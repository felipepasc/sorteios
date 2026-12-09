# syntax=docker/dockerfile:1
# Contexto de build: a RAIZ do repo (workspace pnpm).
#   docker build -f api/Dockerfile -t sorteios-api .
# A api vai empacotada (esbuild, `api/bundle.mjs`): a imagem final é Alpine + o binário do Node + `dist/` + migrações +
# o `sharp` (nativo, fora do pacote), sem npm, yarn nem pnpm.

ARG NODE_VERSION=24
ARG ALPINE_VERSION=3.24

FROM node:${NODE_VERSION}-alpine${ALPINE_VERSION} AS node

# ─── Build: dependências, common e o pacote da api ──────────────────
FROM node AS build
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY api/package.json api/package.json
COPY common/package.json common/package.json
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter api...

COPY tsconfig.base.json tsconfig.json ./
COPY common common
RUN pnpm --filter @sorteios/common build

COPY api api
RUN pnpm --filter api bundle

# ─── sharp: só ele, com o binário para Alpine (musl) ────────────────
FROM node AS sharp
WORKDIR /sharp
COPY api/package.json /tmp/api-package.json
RUN SHARP_VERSION=$(node -p "require('/tmp/api-package.json').dependencies.sharp.replace(/^[^0-9]*/, '')") \
    && npm install --no-save --no-package-lock --omit=dev --no-audit --no-fund "sharp@${SHARP_VERSION}"

# ─── Imagem final ───────────────────────────────────────────────────
FROM alpine:${ALPINE_VERSION} AS runtime
RUN apk add --no-cache libstdc++ \
    && addgroup -g 1000 node \
    && adduser -u 1000 -G node -s /bin/sh -D node
COPY --from=node /usr/local/bin/node /usr/local/bin/node

ENV NODE_ENV=production
ENV PORT=10010
# Erro no log aponta o arquivo .ts e a linha, pelos .map do pacote.
ENV NODE_OPTIONS=--enable-source-maps
WORKDIR /app/api

COPY --from=sharp /sharp/node_modules ./node_modules
COPY --from=build /app/api/dist ./dist
COPY api/drizzle ./drizzle
COPY --chmod=755 api/docker-entrypoint.sh ./docker-entrypoint.sh

USER node
EXPOSE 10010

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||10010)+'/api/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/app/api/docker-entrypoint.sh"]
