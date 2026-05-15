# Grupi Price Monitor

Monorepo para una plataforma interna de monitoreo de precios en supermercados chilenos. Incluye una API REST en NestJS + Prisma y una interfaz operativa en Next.js conectada a esa API.

## Stack

- Backend: NestJS + TypeScript + Prisma ORM
- Base de datos: PostgreSQL, lista para Supabase
- Frontend: Next.js App Router + TypeScript + Tailwind CSS
- Monorepo: pnpm workspaces

## Workspaces

- `apps/api`: API REST, modulos de dominio, Prisma, seeds y adaptadores
- `apps/web`: dashboard interno, formularios, tablas, historico y flujos CRUD
- `packages/api-contracts`: espacio para contratos compartidos
- `packages/shared-types`: tipos de dominio reutilizables
- `packages/ui`: componentes base reutilizables

## Autenticacion

Acceso restringido al Workspace `grupi.cl` via Google OAuth. La API maneja el flow completo y emite JWT en cookies HttpOnly con rotacion de refresh tokens. El primer usuario que ingresa queda automaticamente con rol `admin` y status `active`; los siguientes quedan `pending` hasta que un admin los habilite en `/settings/users`.

Setup Google OAuth:

1. Google Cloud Console > APIs & Services > Credentials > Create OAuth Client ID (Web application).
2. OAuth consent screen: tipo **Internal** (restringe automaticamente al Workspace).
3. Authorized redirect URIs:
   - `http://localhost:4000/api/v1/auth/google/callback` (dev)
   - `https://gpm.grupi.cl/api/v1/auth/google/callback` (prod)
4. Pega `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` en `apps/api/.env`.

Endpoints relevantes (todos bajo `/api/v1/auth`): `GET /google`, `GET /google/callback`, `POST /refresh`, `POST /logout`, `GET /me`. Todas las rutas no marcadas con `@Public()` quedan protegidas por el `JwtAuthGuard` global.

## Variables de entorno

### API

Crea `apps/api/.env` a partir de [`apps/api/.env.example`](./apps/api/.env.example).

Variables principales:

- `DATABASE_URL`: conexion Prisma para runtime. En Supabase conviene usar el pooler.
- `DIRECT_URL`: conexion directa para migraciones Prisma.
- `PORT`: puerto local de la API. Default sugerido: `4000`.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `ALLOWED_HD` (default `grupi.cl`).
- `JWT_SECRET` (string aleatorio 64+ chars), `JWT_ACCESS_TTL` (default `15m`), `JWT_REFRESH_TTL_DAYS` (default `7`).
- `WEB_URL` (default `http://localhost:4001`), `COOKIE_DOMAIN` (vacio en dev, `.grupi.cl` en prod).

### Web

Crea `apps/web/.env.local` a partir de [`apps/web/.env.example`](/D:/Proyectos/GPM/apps/web/.env.example).

Variables principales:

- `NEXT_PUBLIC_API_URL`: base URL de la API versionada.

Ejemplo:

```env
NEXT_PUBLIC_API_URL="http://localhost:4000/api/v1"
```

## Desarrollo local

### 1. Instalar dependencias

```bash
pnpm install
```

### 2. Configurar entorno

- Copia `apps/api/.env.example` a `apps/api/.env`
- Copia `apps/web/.env.example` a `apps/web/.env.local`
- Ajusta las credenciales de PostgreSQL o Supabase

### 3. Preparar base de datos

Si usas Docker local:

```bash
docker compose -f infra/docker/docker-compose.yml up -d
```

Si usas Supabase:

- crea un proyecto Postgres
- toma la URL pooler para `DATABASE_URL`
- toma la URL directa para `DIRECT_URL`

### 4. Generar cliente Prisma y correr migraciones

```bash
pnpm --filter @grupi/api prisma:generate
pnpm --filter @grupi/api prisma:migrate
```

### 5. Cargar seeds iniciales

```bash
pnpm --filter @grupi/api prisma:seed
```

Esto crea o actualiza los supermercados base:

- Lider
- Jumbo
- Tottus
- Unimarc
- Santa Isabel

### 6. Levantar frontend y backend

Modo monorepo:

```bash
pnpm dev
```

Comandos por separado:

```bash
pnpm --filter @grupi/api dev
pnpm --filter @grupi/web dev
```

## URLs locales

- Web: [http://localhost:4001](http://localhost:4001)
- API: [http://localhost:4000/api/v1](http://localhost:4000/api/v1)
- Swagger: [http://localhost:4000/api/docs](http://localhost:4000/api/docs)
- Health: [http://localhost:4000/api/v1/health](http://localhost:4000/api/v1/health)

## Flujos ya integrados

- CRUD completo de supermercados
- CRUD completo de productos monitoreados
- Asociacion de productos con supermercados
- Busqueda manual con el boton `Buscar ahora`
- Resultados actuales por producto
- Historico por producto
- Dashboard consolidado para consumo interno
- Persistencia de `rawPayload` para depuracion

## Seeds iniciales

El seed vive en [`apps/api/prisma/seed.ts`](/D:/Proyectos/GPM/apps/api/prisma/seed.ts) y usa `upsert`, por lo que se puede ejecutar varias veces sin duplicar supermercados.

## Scripts utiles

Raiz:

```bash
pnpm dev
pnpm build
pnpm lint
```

API:

```bash
pnpm --filter @grupi/api dev
pnpm --filter @grupi/api build
pnpm --filter @grupi/api lint
pnpm --filter @grupi/api prisma:generate
pnpm --filter @grupi/api prisma:migrate
pnpm --filter @grupi/api prisma:seed
```

Web:

```bash
pnpm --filter @grupi/web dev
pnpm --filter @grupi/web build
pnpm --filter @grupi/web lint
```

## Notas de arquitectura

- El frontend no contiene logica de scraping
- La UI consume una capa cliente centralizada en [`apps/web/src/lib/api/client.ts`](/D:/Proyectos/GPM/apps/web/src/lib/api/client.ts)
- Los adaptadores del backend quedan desacoplados para conectar scraping real despues
- La base de datos ya queda preparada para crecer con corridas, resultados e historico
