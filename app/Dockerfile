# syntax=docker/dockerfile:1
# Build: compile better-sqlite3 for linux and build the SvelteKit app.
FROM node:24-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json .npmrc ./
RUN npm ci --ignore-scripts && npm rebuild better-sqlite3
COPY . .
RUN npx svelte-kit sync && npm run build && npm prune --omit=dev

# Runtime: Node + Litestream. SQLite lives on local disk; Litestream streams it to Blob Storage.
FROM node:24-slim
ARG LITESTREAM_VERSION=0.5.21
ADD https://github.com/benbjohnson/litestream/releases/download/v${LITESTREAM_VERSION}/litestream-${LITESTREAM_VERSION}-linux-x86_64.tar.gz /tmp/ls.tgz
RUN tar -xzf /tmp/ls.tgz -C /usr/local/bin litestream && rm /tmp/ls.tgz
WORKDIR /app
ENV NODE_ENV=production PORT=3000 SPELLING_DB=/data/spelling.db PROTOCOL_HEADER=x-forwarded-proto HOST_HEADER=x-forwarded-host
COPY --from=build /app/build ./build
COPY --from=build /app/node_modules ./node_modules
COPY package.json server.js run.mjs litestream.yml ./
# the SATs question bank (read from ./data/sats; the live database is /data/spelling.db)
COPY --from=build /app/data/sats ./data/sats
RUN mkdir -p /data
EXPOSE 3000
ENTRYPOINT ["node", "run.mjs"]
