# syntax=docker/dockerfile:1
# Contexto de build: a RAIZ do repo (workspace pnpm).
#   docker build -f app/Dockerfile -t sorteios-web .
# O Next grava o destino do rewrite de /api no build: API_ORIGIN é um ARG (em produção o Traefik já manda /api à api
# por caminho; o rewrite só atende chamadas feitas de dentro do servidor do site).
# A imagem final é Alpine + o binário do Node + o standalone do Next (sem npm, yarn nem pnpm).

ARG NODE_VERSION=24
ARG ALPINE_VERSION=3.24

FROM node:${NODE_VERSION}-alpine${ALPINE_VERSION} AS node

# ─── Build ──────────────────────────────────────────────────────────
FROM node AS build
ARG API_ORIGIN=http://sorteios-api:10010
ENV API_ORIGIN=$API_ORIGIN
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY app/package.json app/package.json
COPY common/package.json common/package.json
COPY ui/package.json ui/package.json
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter app...

COPY tsconfig.base.json tsconfig.json ./
COPY common common
RUN pnpm --filter @sorteios/common build

COPY ui ui
COPY app app
RUN pnpm --filter app build

# O sharp (e a libvips) só serve à otimização de imagem do Next, desligada (`images.unoptimized`).
RUN rm -rf app/.next/standalone/node_modules/.pnpm/sharp@* app/.next/standalone/node_modules/.pnpm/@img+*

# ─── Imagem final (standalone do Next) ──────────────────────────────
FROM alpine:${ALPINE_VERSION} AS runtime
RUN apk add --no-cache libstdc++ \
    && addgroup -g 1000 node \
    && adduser -u 1000 -G node -s /bin/sh -D node
COPY --from=node /usr/local/bin/node /usr/local/bin/node

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=6550
WORKDIR /app

COPY --from=build /app/app/.next/standalone ./
COPY --from=build /app/app/.next/static ./app/.next/static
COPY --from=build /app/app/public ./app/public

USER node
EXPOSE 6550

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||6550)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "app/server.js"]
