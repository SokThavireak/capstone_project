# Pidan Khmer Silk POS — Back End (NestJS + TypeORM + PostgreSQL)

## Quick Start (Docker Compose)

From `Pos-and-Managment-System/`, copy `.env.example` to `.env` if you need a new file. Set `DATABASE_PASSWORD` to the password for the Compose PostgreSQL instance. For an existing database volume, use its current credentials.

```bash
docker compose up -d --build
```

The API applies compiled migrations before it starts. PostgreSQL is available on the internal Compose network, and the API and frontend publish only on localhost.

After startup, set `ADMIN_PASSWORD` in your terminal environment and create the first administrator:

```bash
docker compose exec -e ADMIN_PASSWORD backend npm run create-admin:prod
```

Open `http://localhost:3000`. The API health endpoint is `http://localhost:4000/api/v1/health`.

## HTTPS deployment

Keep both application ports on localhost and route public traffic through a TLS-terminating reverse proxy. For a single public host, route `/api/v1` to the API on port 4000 and all other paths to the frontend on port 3000. Set these values in the Compose `.env` before rebuilding.

```dotenv
APP_ORIGIN=https://pos.example.com
CORS_ORIGIN=https://pos.example.com
NUXT_PUBLIC_API_BASE=https://pos.example.com/api/v1
ENFORCE_HTTPS=true
COOKIE_SECURE=true
TRUST_PROXY=true
```

Set `TRUST_PROXY=true` when requests reach the API through exactly one trusted proxy hop. Configure that proxy to set the forwarded client address and protocol. Keep the default `TRUST_PROXY=false` for direct connections.

Use exact browser origins without trailing slashes. `CORS_ORIGIN` accepts a comma-separated list of additional approved origins. Both CORS and the API's write-request origin check use that list and `APP_ORIGIN`. Write requests with an unapproved `Origin` receive HTTP 403. Clients that omit the header continue through the normal API authentication and authorization checks. The session cookie uses `SameSite=Lax`, so the browser frontend and API must share a site when deployed on separate hosts.

## Database backups and upgrades

Before applying migrations to an existing installation, create a backup. Run these commands from `Pos-and-Managment-System/`.

```bash
docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -f /tmp/pidan-pos.dump'
docker compose cp postgres:/tmp/pidan-pos.dump ./pidan-pos.dump
```

Store the dump securely outside the project and verify it by restoring to a separate PostgreSQL instance with `pg_restore`. Start the upgraded services with `docker compose up -d --build` and check the API health endpoint after migrations finish. Preserve the `pidan_pg_data` volume when stopping the stack.

## Local Development

1. Use Node.js 24.15 or newer in the Node 24 release line. Copy `.env.example` to `.env` and set the credentials for your local PostgreSQL instance.
2. Install dependencies:
   ```bash
   npm ci
   ```
3. Run database migrations:
   ```bash
   npm run migration:run
   ```
4. Create the first administrator:
   ```bash
   npm run create-admin
   ```
   Set `ADMIN_PASSWORD` in your terminal or `.env`. You can also set `ADMIN_USERNAME`, `ADMIN_EMAIL`, and `ADMIN_NAME`.
5. Start the API:
   ```bash
   npm run start:dev
   ```

## End-to-end test

Run `npm test -- --runInBand` for unit tests. Use a dedicated PostgreSQL 16 test instance for `npm run test:e2e`. Set `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USER`, `DATABASE_PASSWORD`, and `DATABASE_NAME` in the terminal for that instance. Use a role with permission to create databases and set `DATABASE_NAME=postgres` for its initial connection. The suite creates a randomly named temporary database, runs the compiled migrations, exercises the HTTP API, and drops the temporary database on teardown. GitHub Actions provisions a fresh service for each run.

## API Overview (`/api/v1`)

- **Auth**: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- **Staff & Groups (`ADMIN`)**: `GET/POST/PUT/DELETE /users`, `GET/POST/PUT /groups`
- **Catalog (`ADMIN`, `AUDITOR`; read for all)**: `/units`, `/categories`, `/colors`, `/products`, `/products/import/template`, `/products/import/preview`, `/products/import/apply`
- **Sales & Returns (`ADMIN`, `CASHIER`)**: `POST /sales` (supports `Idempotency-Key`), `GET /sales`, `GET /sales/lookup/:ref`, `GET /sales/:id`, `PATCH /sales/:id/fulfillment`, `POST /sales/:id/returns`
- **Stock Adjustments (`ADMIN`, `AUDITOR`)**: `GET /adjustments`, `GET /adjustments/:id`, `POST /adjustments`, `DELETE /adjustments/:id` (single reversal)
- **Reports & Audit**: `GET /reports/dashboard`, `POST /reports/export/:type`, `GET /reports/exports`, `GET /reports/exports/:id/download`, `GET /activity-logs`
