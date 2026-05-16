# Imagen oficial de Playwright con Chromium preinstalado (Node 22 incluido).
FROM mcr.microsoft.com/playwright:v1.59.1-noble

WORKDIR /app

ENV NODE_ENV=production \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    PNPM_HOME=/root/.local/share/pnpm \
    PATH=/root/.local/share/pnpm:$PATH

# Habilita pnpm via Corepack (Node 22+ trae Corepack incluido).
RUN corepack enable && corepack prepare pnpm@10.8.1 --activate

# Copia los manifests del monorepo primero para aprovechar el cache de capas.
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json tsconfig.base.json turbo.json ./
COPY apps/api/package.json ./apps/api/
COPY packages/api-contracts/package.json ./packages/api-contracts/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/ui/package.json ./packages/ui/

# Instala solo lo necesario para @grupi/api y sus dependencias del workspace.
RUN pnpm install --frozen-lockfile --filter @grupi/api...

# Copia el código fuente.
COPY apps/api ./apps/api
COPY packages ./packages

# Genera Prisma Client y compila.
RUN pnpm --filter @grupi/api prisma:generate \
 && pnpm --filter @grupi/api build

EXPOSE 4000

# Aplica migraciones pendientes en cada arranque y levanta el servidor.
CMD ["sh", "-c", "pnpm --filter @grupi/api prisma:deploy && pnpm --filter @grupi/api start"]
