# AGENTS.md — Pidan Khmer Silk POS (`SokThavireak/capstone_project`)

This file gives AI coding assistants (Antigravity, Claude Code, Cursor, etc.) immediate context on the architecture, rules, and commands for this project.

## 1. Repository Structure
- `Pos-and-Managment-System/front-end` — Nuxt 4 + Tailwind CSS POS & management UI.
- `Pos-and-Managment-System/back-end` — NestJS + TypeORM + PostgreSQL REST API (`/api/v1`).
- `Pos-and-Managment-System/docker-compose.yml` — Runs PostgreSQL 16 (`pidan_pg_data`), NestJS (`:4000`), and Nuxt (`:3000`).
- `.env` / `.env.example` — Database credentials (never commit `.env`).

## 2. Core Architecture & Rules
- **Database & Migrations:** TypeORM `synchronize` is **disabled** (`synchronize: false`). Always use forward migrations in `back-end/src/database/migrations/`.
- **Exact Decimal Math:** Always use `Decimal.js` for quantities, prices, discounts, exchange rates, and refunds. Round USD to 2 decimals and KHR to whole riel (`0` decimals).
- **Timezone & Currency:** Business timezone is `Asia/Phnom_Penh` (`+07:00`). Accounting currency is `USD`; `KHR` is displayed using the exchange rate saved on each invoice.
- **Auth & RBAC:** HTTP-only session cookie (`pidan_session`) validated by `SessionGuard`. Roles: `ADMIN`, `CASHIER`, `AUDITOR`. Always derive the acting user from the session (`@CurrentUser()`), never from request bodies.
- **Request Validation:** Global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`) rejects unknown/forged fields with field-level errors.
- **Checkout & Stock:** `POST /api/v1/sales` locks products (`pessimistic_write`), validates stock, supports `Idempotency-Key`, decrements non-service stock, and logs `SALE_COMPLETED` in one transaction. Services (`is_service = true`) never generate stock movements.
- **Returns & Adjustments:** Refunds are by `sale_line_id` (final return absorbs rounding remainder). Stock adjustments (`addition`, `damage`, `loss`) can be reversed **exactly once** (`reversed_movement_id` unique).
- **Audit Logs (`activity_logs`):** Admin-only (`@Roles('ADMIN')` on API and `/activity-logs` page). Never store passwords, hashes, session tokens, cookies, images, CSVs, or customer phone numbers in audit metadata.

## 3. Essential Commands (Windows: use `npm.cmd` in PowerShell if scripts are blocked)
From `Pos-and-Managment-System/back-end`:
- `npm run build` — Build NestJS API
- `npm test` — Run Jest unit tests
- `npm run migration:run` — Apply pending TypeORM migrations
- `npm run create-admin` — Create the first `ADMIN` user
- `npm run seed` — Optional development seed (units, categories, colors, sample products)

From `Pos-and-Managment-System`:
- `docker compose up -d --build` — Start PostgreSQL, NestJS, and Nuxt
