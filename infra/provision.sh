#!/usr/bin/env bash
# One-off (re-runnable) Azure setup for The Spelling Maze.
# Container Apps (consumption, scale 0-1) + Blob Storage for Litestream + GitHub OIDC deploy identity.
set -euo pipefail

RG=${RG:-moorebrains-rg}
LOC=${LOC:-uksouth}
ENV_NAME=${ENV_NAME:-moorebrains-env}
APP=${APP:-moorebrains}
REPO=${REPO:-damoodamoo/moorebrains}
IMAGE=${IMAGE:-mcr.microsoft.com/k8se/quickstart:latest}   # CI swaps in the real image
SUB=$(az account show --query id -o tsv)

az group create -n "$RG" -l "$LOC" -o none

# Storage for the Litestream replica (name must be globally unique; derived from the subscription).
SA=${SA:-moorebrains$(echo "$SUB" | tr -d '-' | cut -c1-8)}
az storage account create -n "$SA" -g "$RG" -l "$LOC" --sku Standard_LRS --kind StorageV2 \
  --min-tls-version TLS1_2 --allow-blob-public-access false -o none
SA_ID=$(az storage account show -n "$SA" -g "$RG" --query id -o tsv)
az storage container create --account-name "$SA" -n litestream --auth-mode login -o none 2>/dev/null \
  || az storage container create --account-name "$SA" -n litestream -o none

# Container Apps environment with no Log Analytics workspace (avoids log ingestion charges).
az containerapp env show -n "$ENV_NAME" -g "$RG" -o none 2>/dev/null \
  || az containerapp env create -n "$ENV_NAME" -g "$RG" -l "$LOC" --logs-destination none -o none

if ! az containerapp show -n "$APP" -g "$RG" -o none 2>/dev/null; then
  : "${APP_PASSWORD:?set APP_PASSWORD for the first run}"
  az containerapp create -n "$APP" -g "$RG" --environment "$ENV_NAME" --image "$IMAGE" \
    --ingress external --target-port 3000 --cpu 0.25 --memory 0.5Gi --min-replicas 0 --max-replicas 1 \
    --system-assigned --secrets app-password="$APP_PASSWORD" \
    --env-vars APP_PASSWORD=secretref:app-password AZURE_STORAGE_ACCOUNT="$SA" -o none
fi

# Scale rules: wake on HTTP, plus stay awake during play hours (UK time). See scale.json.
# Applied via ARM PATCH because `az containerapp update` replaces the rule list one rule at a time.
APP_ID=$(az containerapp show -n "$APP" -g "$RG" --query id -o tsv)
az rest --method patch --url "https://management.azure.com$APP_ID?api-version=2025-01-01" \
  --headers Content-Type=application/json --body @"$(dirname "$0")/scale.json" -o none

# Let the app's managed identity write the Litestream replica.
PRINCIPAL=$(az containerapp show -n "$APP" -g "$RG" --query identity.principalId -o tsv)
az role assignment create --assignee-object-id "$PRINCIPAL" --assignee-principal-type ServicePrincipal \
  --role "Storage Blob Data Contributor" --scope "$SA_ID" -o none 2>/dev/null || true

# GitHub Actions deploy identity (OIDC, no stored secrets), scoped to this resource group.
AAD_APP=$(az ad app list --display-name "$APP-github" --query "[0].appId" -o tsv)
if [ -z "$AAD_APP" ]; then
  AAD_APP=$(az ad app create --display-name "$APP-github" --query appId -o tsv)
  az ad sp create --id "$AAD_APP" -o none
  # GitHub's OIDC subject uses immutable IDs: repo:owner@ownerId/name@repoId:ref:...
  SUBJECT=$(gh api "repos/$REPO" --jq '"repo:\(.owner.login)@\(.owner.id)/\(.name)@\(.id):ref:refs/heads/main"')
  az ad app federated-credential create --id "$AAD_APP" --parameters "{
    \"name\": \"github-main\", \"issuer\": \"https://token.actions.githubusercontent.com\",
    \"subject\": \"$SUBJECT\", \"audiences\": [\"api://AzureADTokenExchange\"] }" -o none
fi
SP_ID=$(az ad sp show --id "$AAD_APP" --query id -o tsv)
az role assignment create --assignee-object-id "$SP_ID" --assignee-principal-type ServicePrincipal \
  --role Contributor --scope "$(az group show -n "$RG" --query id -o tsv)" -o none 2>/dev/null || true

FQDN=$(az containerapp show -n "$APP" -g "$RG" --query properties.configuration.ingress.fqdn -o tsv)
cat <<OUT

Done.
  App URL:          https://$FQDN
  Storage account:  $SA
  GitHub variables: AZURE_CLIENT_ID=$AAD_APP AZURE_TENANT_ID=$(az account show --query tenantId -o tsv) AZURE_SUBSCRIPTION_ID=$SUB
OUT
