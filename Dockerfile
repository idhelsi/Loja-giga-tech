# syntax=docker/dockerfile:1
# Giga Tech (loja de tecnologia) — imagem para Oracle Cloud (ARM64 A1) e x86_64.
# Build na própria VM (Coolify) gera a arquitetura certa automaticamente.
# Para build multi-arch a partir de outra máquina:
#   docker buildx build --platform linux/arm64,linux/amd64 -t giga-tech .
# Nenhum segredo entra na imagem: variáveis só em runtime (Coolify/compose),
# exceto NEXT_PUBLIC_APP_URL, que é pública e embutida no build do Next.

# ---------- dependências ----------
FROM node:22-bookworm-slim AS deps
WORKDIR /app
# openssl: exigido pelos engines do Prisma; ca-certificates: TLS (Neon/APIs)
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY prisma ./prisma
# postinstall roda "prisma generate" (precisa do schema acima).
# DATABASE_URL fictícia só para o generate não reclamar; não é segredo
# e não vai para a imagem final.
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npm ci --no-audit --no-fund

# ---------- build ----------
FROM node:22-bookworm-slim AS builder
WORKDIR /app
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# public/ pode não existir num clone limpo (pasta vazia não vai pro git)
RUN mkdir -p public
# NEXT_PUBLIC_* é embutido no bundle: no Coolify marque como variável de
# build. Sem valor, o build usa o padrão do código.
ARG NEXT_PUBLIC_APP_URL=""
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL
# Ativa output:'standalone' no next.config.ts só neste build Docker.
# Na Vercel a variável não existe e o comportamento fica idêntico ao atual.
ENV NEXT_OUTPUT_STANDALONE=1
ENV NEXT_TELEMETRY_DISABLED=1
# Páginas são force-dynamic; a URL fictícia evita erro de build sem banco.
# Ela NÃO é usada em runtime (a real vem do Coolify/compose).
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npm run build

# ---------- migrations (rodar separado, nunca no start do app) ----------
# Uso: docker compose --profile migrate run --rm migrate
#      ou no Coolify, como comando avulso antes de trocar a versão.
# Roda "prisma migrate deploy" (só aplica migrations já versionadas;
# nunca "migrate dev" nem "db push" em produção).
FROM node:22-bookworm-slim AS migrator
WORKDIR /app
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY prisma ./prisma
USER node
CMD ["npx", "prisma", "migrate", "deploy"]

# ---------- runtime ----------
FROM node:22-bookworm-slim AS runner
WORKDIR /app
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs nextjs
COPY --from=builder /app/public ./public
# standalone: server.js + node_modules rastreados pelo Next
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# Engines do Prisma (garante o binário da arquitetura mesmo se o tracing
# do Next não incluí-lo)
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/@prisma/client ./node_modules/@prisma/client
USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
