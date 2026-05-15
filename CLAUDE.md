# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Grupi Price Monitor — internal price-monitoring platform for Chilean supermarkets (Lider, Jumbo, Tottus, Unimarc, Santa Isabel). Spanish-language UI and docs; code identifiers are English.

Monorepo via pnpm workspaces + Turborepo. Two apps (`@grupi/api`, `@grupi/web`) plus three shared packages (`@grupi/api-contracts`, `@grupi/shared-types`, `@grupi/ui`).

## Commands

Run from the repo root unless noted. `pnpm` 10.8.1 is pinned via `packageManager`.

```bash
pnpm install
pnpm dev                  # runs api (4000) and web (4001) in parallel
pnpm build                # builds all workspaces
pnpm lint                 # see "lint actually means typecheck" below
pnpm format               # prettier --write .
```

API-specific (filter to avoid running every workspace):

```bash
pnpm --filter @grupi/api dev
pnpm --filter @grupi/api build
pnpm --filter @grupi/api prisma:generate
pnpm --filter @grupi/api prisma:migrate     # dev migration (interactive)
pnpm --filter @grupi/api prisma:deploy      # apply migrations non-interactively
pnpm --filter @grupi/api prisma:seed        # idempotent supermercados upsert
pnpm --filter @grupi/api test:e2e           # runs a pre-compiled .js (see below)
```

Web-specific:

```bash
pnpm --filter @grupi/web dev                # Next.js on port 4001
pnpm --filter @grupi/web build
```

Local Postgres (alternative to Supabase):

```bash
docker compose -f infra/docker/docker-compose.yml up -d   # exposes :5433
```

### Critical conventions for scripts

- **`lint` is `tsc --noEmit`**, not ESLint. There is no linter configured. CI runs `pnpm lint` only — no tests, no build.
- **`test` scripts are placeholders** in both apps (`node -e "console.log('… tests pending')"`). Do not assume a working test runner exists. The single e2e file `apps/api/test/e2e/app.e2e-spec.js` is checked in as compiled JavaScript and runs via `node` directly — there is no `.ts` source and no jest config.
- **API build flattens nested dist**: `nest build` emits to `dist/apps/api/src/...` because of the workspace root. `scripts/sync-dist.js` then copies entries back up to `dist/`, so `node dist/main.js` works. If you change the build, keep that sync step or update `package.json` `start`.
- The API `dev` command is `nest start --watch`; it relies on `nest-cli.json` (`sourceRoot: "src"`) and the explicit `include` list in `apps/api/tsconfig.json`.

## Architecture

### Backend (`apps/api`) — NestJS + Prisma

`src/main.ts` bootstraps with:
- Global prefix `api`, URI versioning defaulting to `1` → all routes live under `/api/v1/*`.
- Swagger at `/api/docs`.
- Global `ValidationPipe` with `whitelist`, `transform`, `forbidNonWhitelisted`.
- Global `HttpExceptionFilter` that wraps errors in the standard envelope.

**Wired modules** (`src/app.module.ts`): `PrismaModule`, `AuthModule`, `UsersModule`, `AdaptersModule` (global), `StoresModule`, `TrackedProductsModule`, `PriceSearchModule`, `PriceResultsModule`, `DashboardModule`, `HealthModule`.

**Unwired modules exist on disk**: `src/modules/{settings,supermarkets,monitored-products,monitoring-runs}` are present but **not** imported in `AppModule` and **not** listed in `apps/api/tsconfig.json` `include`. They appear to be scaffolds / alternate naming for endpoints described in `docs/api/endpoints.md`. Treat them as inactive — wiring them up requires touching both files. When adding a real module, mirror the active pattern (`stores`, `tracked-products`) and add the path to `tsconfig.json` include.

**Response envelope** (`src/common/api-response.ts`): every successful service returns `successResponse(data, meta?)` → `{ success: true, data, meta? }`. Errors go through `HttpExceptionFilter` → `{ success: false, error, timestamp, path }`. The web client (`apps/web/src/lib/api/client.ts`) mirrors these types — keep them in sync.

### Authentication (`src/modules/auth`)

Google OAuth restringido al Workspace `grupi.cl`. `AuthModule` registra dos global guards (`JwtAuthGuard`, `RolesGuard`) vía `APP_GUARD`, así que **toda ruta queda protegida por defecto**. Para exponer una ruta sin auth marcarla con `@Public()` (`decorators/public.decorator.ts`); para restringir por rol usar `@Roles("admin")` (`decorators/roles.decorator.ts`).

Flujo:
1. Web redirige a `GET /api/v1/auth/google` (decorada `@Public`, dispara `GoogleAuthGuard`).
2. `GoogleStrategy` valida con Google, normaliza el perfil y entrega `GoogleOAuthProfile` a la ruta.
3. `GET /api/v1/auth/google/callback` llama `AuthService.signInWithGoogle`: valida `hd === "grupi.cl"` y `email_verified`, upsertea el `User` (primer usuario → `role=admin, status=active`; resto → `role=viewer, status=pending`), y vuelve a la web con cookies `gpm_access` (JWT, ~15m) y `gpm_refresh` (32-byte hex, hash en DB) o redirige a `/login?reason=...` cuando falla.
4. `JwtStrategy` lee `gpm_access` desde la cookie y rehidrata el `User` desde DB, rechazando cualquier estado distinto a `active`.
5. `POST /api/v1/auth/refresh` rota el refresh token (revoca el viejo, emite uno nuevo). Si se reutiliza uno ya revocado, revoca **todos** los tokens del usuario (detección de reuso).
6. `POST /api/v1/auth/logout` revoca el refresh y limpia cookies.

Cookies en dev usan `SameSite=Lax` sin `Secure`; en prod (subdominio bajo `grupi.cl`) setear `COOKIE_DOMAIN=.grupi.cl` y `NODE_ENV=production` para habilitar `Secure`.

### Adapter layer (`apps/api/src/adapters`)

Each supermarket implements `StoreAdapter` (`contracts/supermarket-adapter.interface.ts`): `code`, `supports(storeCode)`, `search(input)`, `healthCheck()`. Adapters return `NormalizedSearchResult[]` so the domain never sees HTML/JSON specifics.

- `BaseAdapter` → `HtmlStoreAdapter` (uses `ScrapingHttpClient` + structured-data extraction + `rankCandidate` scoring) is the default base. Lider currently overrides `search` to combine structured-data candidates with a visible-anchor parser.
- `AdaptersRegistry` is a simple in-memory list. **Adding a new supermarket requires three edits**: implement the adapter class, register it in `AdaptersRegistry` constructor, and add it to the providers in `AdaptersModule`. `AdaptersModule` is `@Global()` so any module can inject the registry.
- Browser-based scraping uses Playwright via `BrowserScrapingClient`. Env vars: `BROWSER_SCRAPER_HEADLESS`, `BROWSER_SCRAPER_CHANNEL`, `BROWSER_SCRAPER_EXECUTABLE_PATH` (for system Chrome/Edge instead of bundled Chromium).

### Price-search flow

`POST /api/v1/...` triggered manually from the web `Buscar ahora` button. `PriceSearchService.runManualSearch` (`modules/price-search/price-search.service.ts`):
1. Loads the `TrackedProduct` with its active `TrackedProductStore` assignments (optionally filtered by `storeIds`).
2. Creates a `PriceSearchRun` row with status `running`.
3. For each assignment, resolves the adapter by `store.code`, calls `adapter.search(...)`, and persists the first result as a `PriceResult` linked to the run.
4. Closes the run with status `completed | partial | failed` based on per-store outcomes and writes a `summaryJson` summary.

Final status logic: `failedCount === 0 → completed`; `successCount === 0 → failed`; otherwise `partial`.

### Database (`apps/api/prisma/schema.prisma`)

Postgres. Five models: `Store`, `TrackedProduct`, `TrackedProductStore` (M:N join with `customQuery`), `PriceSearchRun`, `PriceResult` (snapshots, with `rawPayload` JSON preserved for debugging). Enums: `PriceSearchRunStatus`, `AvailabilityStatus`. History is modeled as immutable snapshots per run — do not mutate `PriceResult` rows; create new ones.

Two connection URLs by design:
- `DATABASE_URL` — pooled connection (Supabase pgbouncer) used at runtime.
- `DIRECT_URL` — direct connection used by Prisma migrations.

Seed (`prisma/seed.ts`) `upsert`s the five base supermercados and is safe to re-run.

### Frontend (`apps/web`) — Next.js App Router

- Runs on port 4001 (`next dev --port 4001`).
- Single API client at `src/lib/api/client.ts` mirrors the backend envelope/types. **All UI calls go through this client** — no scraping or domain logic lives in the frontend.
- Tailwind CSS; fonts loaded via `next/font` in `src/app/layout.tsx`.
- Feature folders under `src/features/` parallel the route folders under `src/app/`. UI primitives live in `packages/ui` (`SurfaceCard` etc.) and shared types in `packages/shared-types` / `packages/api-contracts` — both surfaced via the path aliases in `tsconfig.base.json`.
- **Auth en el front**: `src/middleware.ts` redirige a `/login` cualquier ruta sin la cookie `gpm_access`. `client.ts` reenvía las cookies del request a la API en server components (`buildServerCookieHeader` con `next/headers`) y agrega `credentials: "include"` en el browser, por lo que las pages server-rendered y los forms client-side ven la sesión transparentemente. Un 401 hace `redirect("/login?reason=expired")` server-side o `window.location` en el navegador. `AppShell` carga el usuario actual via `getCurrentUserSafe()` y enseña `UserMenu` con logout; `/settings/users` aparece sólo para admin.

### Shared packages

`tsconfig.base.json` defines path aliases (`@grupi/shared-types`, `@grupi/api-contracts`, `@grupi/ui`) that point at `src/`. The `packages/*` workspaces also ship a `dist/` and a compiled `src/index.js` — when changing a shared package, update both the `.ts` source and rebuild, or rely on the TS path alias during dev.

## Env files

- `apps/api/.env` ← copy from `apps/api/.env.example`:
  - `DATABASE_URL`, `DIRECT_URL`, `PORT`
  - Google OAuth: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `ALLOWED_HD` (default `grupi.cl`)
  - Sesión: `JWT_SECRET` (mínimo 64 chars random), `JWT_ACCESS_TTL` (default `15m`), `JWT_REFRESH_TTL_DAYS` (default `7`)
  - Front: `WEB_URL` (default `http://localhost:4001`), `COOKIE_DOMAIN` (vacío en dev, `.grupi.cl` en prod)
  - Opcional: `BROWSER_SCRAPER_*`.
- `apps/web/.env.local` ← copy from `apps/web/.env.example` (`NEXT_PUBLIC_API_URL`, default `http://localhost:4000/api/v1`).

## Local URLs

- Web: http://localhost:4001
- API: http://localhost:4000/api/v1
- Swagger: http://localhost:4000/api/docs
- Health: http://localhost:4000/api/v1/health
