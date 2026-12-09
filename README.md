# Pidan Khmer Silk POS

The point-of-sale and inventory system uses a Nuxt frontend, a NestJS API, and PostgreSQL 16. The application lives in [Pos-and-Managment-System](Pos-and-Managment-System).

## Start with Docker Compose

1. In `Pos-and-Managment-System/`, create `.env` from `.env.example` if you need a new configuration. Set `DATABASE_PASSWORD`. If you already have a database volume, use its existing credentials.
2. Run `docker compose up -d --build`. The API applies pending migrations before it starts.
3. Set `ADMIN_PASSWORD` in your terminal environment, then run `docker compose exec -e ADMIN_PASSWORD backend npm run create-admin:prod` to create the first administrator. The default username is `admin`.
4. Open [the POS](http://localhost:3000) and sign in. Check [API health](http://localhost:4000/api/v1/health) if the frontend cannot connect.

Compose publishes the frontend and API on localhost. The [backend guide](Pos-and-Managment-System/back-end/README.md) covers HTTPS configuration, backups, development, and PostgreSQL integration tests.

## Development checks

Use Node.js 24.15 or newer in the Node 24 release line and install dependencies with `npm ci` in each package. In PowerShell, use `npm.cmd` if script execution is restricted.

| Directory | Commands |
| --- | --- |
| [back-end](Pos-and-Managment-System/back-end) | `npm test -- --runInBand` and `npm run test:e2e` with a dedicated PostgreSQL test instance |
| [front-end](Pos-and-Managment-System/front-end) | `node --test tests/*.test.mjs` and `npm run build` |

The [CI workflow](.github/workflows/ci.yml) runs both sets of checks, builds both Alpine images, and runs a Chromium smoke test with separate cashier and owner sessions. The browser test provisions a fresh, temporary Compose project on loopback ports 43170 and 43171 and removes its volumes afterward.

To run the browser test locally, build the images with `docker compose build` from `Pos-and-Managment-System/`. Install `playwright-core@1.65.2` in a temporary npm prefix and set `PIDAN_BROWSER_DIR` to that prefix. Set `PIDAN_CHROME_PATH` to a Chrome executable or install Chromium with Playwright. Run `node test/run-pos-browser-smoke.cjs`. Set `PIDAN_DOCKER` to the Docker executable if it is missing from your PATH.
