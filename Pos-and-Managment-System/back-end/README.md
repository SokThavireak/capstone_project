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

For an HTTPS deployment, use a TLS-terminating reverse proxy and configure `APP_ORIGIN`, `CORS_ORIGIN`, and `NUXT_PUBLIC_API_BASE` for your public HTTPS URLs. Set `ENFORCE_HTTPS=true` and `COOKIE_SECURE=true`.

## Local Development

1. Copy `.env.example` to `.env` and adjust credentials if needed.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run database migrations:
   ```bash
   npm run migration:run
   ```
4. Create the first administrator:
   ```bash
   npm run create-admin
   ```
   (Uses `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_NAME` from env or defaults to `admin` / `Admin@12345`.)
5. Start the API:
   ```bash
   npm run start:dev
   ```

## End-to-end test

Run `npm run test:e2e` from `back-end/` using a local test PostgreSQL instance. The configured database account needs permission to create databases. The test creates a uniquely named temporary database, runs the compiled migrations, exercises the HTTP API, and removes the temporary database afterward. It covers checkout replay, concurrent returns, stock adjustments and one-time reversal, print audit requests, archived exports, role change and session revocation, and sign-out.

## API Overview (`/api/v1`)

- **Auth**: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- **Staff & Groups (`ADMIN`)**: `GET/POST/PUT/DELETE /users`, `GET/POST/PUT /groups`
- **Catalog (`ADMIN`, `AUDITOR`; read for all)**: `/units`, `/categories`, `/colors`, `/products`, `/products/import/template`, `/products/import/preview`, `/products/import/apply`
- **Sales & Returns (`ADMIN`, `CASHIER`)**: `POST /sales` (supports `Idempotency-Key`), `GET /sales`, `GET /sales/lookup/:ref`, `GET /sales/:id`, `PATCH /sales/:id/fulfillment`, `POST /sales/:id/returns`
- **Stock Adjustments (`ADMIN`, `AUDITOR`)**: `GET /adjustments`, `GET /adjustments/:id`, `POST /adjustments`, `DELETE /adjustments/:id` (single reversal)
- **Reports & Audit**: `GET /reports/dashboard`, `POST /reports/export/:type`, `GET /reports/exports`, `GET /reports/exports/:id/download`, `GET /activity-logs`
