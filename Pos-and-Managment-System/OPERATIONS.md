# Operational Runbook — Pidan Khmer Silk POS

## 1. Database Backup & Restoration
- **Backup (Docker Compose PostgreSQL):**
  ```bash
  docker compose exec -T postgres pg_dump -U "$DATABASE_USER" -d "$DATABASE_NAME" -F c > backup_$(date +%Y%m%d_%H%M%S).dump
  ```
- **Restore to a fresh/disposable PostgreSQL database:**
  ```bash
  docker compose exec -T postgres pg_restore -U "$DATABASE_USER" -d "$DATABASE_NAME" --clean --if-exists < backup_YYYYMMDD_HHMMSS.dump
  ```

## 2. Upgrading a Populated Pre-RC Database
1. Take a full `pg_dump` backup before running migrations.
2. Run forward migrations (`npm run migration:run:prod` in `backend`). All migrations (`1700000000000` through `1700000000006`) are non-destructive and preserve historical `sales`, `sale_lines`, `products`, `stock_movements`, and `activity_logs`.
3. **PostgreSQL sequence initialization:** Migrations `0002` and `0005` initialize `sales_reference_seq` and `adjustment_reference_seq` from existing `MAX` `PK-` / `ADJ-` numbers so new invoices never collide with historical references.
4. **One-way session token hashing (`0004`):** Migration `1700000000004-HashSessionTokens` hashes/invalidates legacy plaintext session IDs; existing staff must sign in again once after upgrading.

## 3. Application Rollback
- Check out the target commit, rebuild/restart containers (`docker compose up -d --build`), and if reverting schema changes, run `npm run migration:revert` in reverse order (`0006` → `0002`) before starting the older container image.

## 4. Production HTTPS, Cookies & Reverse Proxy
- Set `ENFORCE_HTTPS=true`, `APP_ORIGIN=https://pos.yourdomain.com`, `COOKIE_SECURE=true`, and `TRUST_PROXY=true` behind your TLS-terminating reverse proxy (Nginx / Caddy / Cloudflare).
- Startup fails fast if `ENFORCE_HTTPS=true` without `https://` `APP_ORIGIN` and `COOKIE_SECURE=true`.
- Keep PostgreSQL (`5432`) and internal API ports private on the Docker network.

## 5. Hardware & KHQR Settlement
- **Receipt Printer & Barcode Scanner:** Verify 80mm thermal and A5 print output and USB/Bluetooth HID barcode scanner input on physical store hardware before go-live.
- **KHQR Settlement:** Current KHQR flow is **manual cashier-confirmed** (cashier confirms payment received on the store's bank app/terminal); live bank webhook settlement is not integrated.
