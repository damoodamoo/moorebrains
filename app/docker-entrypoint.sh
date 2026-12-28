#!/bin/sh
set -e
CONFIG=/app/litestream.yml

# No storage account (e.g. a local `docker run`): just run the app.
if [ -z "$AZURE_STORAGE_ACCOUNT" ]; then
  echo "AZURE_STORAGE_ACCOUNT not set - running without Litestream (data is not persisted)"
  exec node server.js
fi

# Restore the latest copy from Blob Storage (no-op on the very first start).
litestream restore -config "$CONFIG" -if-db-not-exists -if-replica-exists "$SPELLING_DB"

# Litestream runs the app as a child, forwards SIGTERM, then does a final sync.
exec litestream replicate -config "$CONFIG" -exec "node server.js"
