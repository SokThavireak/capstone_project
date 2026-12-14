# Dependency Security & Advisory Disposition

Last audited: `2026-12-14` via `npm audit --omit=dev` and runtime Docker image inspection (`node:22-alpine`).

## 1. Production Audit Summary (`npm audit --omit=dev`)

| Application | Critical | High | Moderate | Total |
|---|---:|---:|---:|---:|
| **Back End (`back-end`)** | 0 | 0 | 3 | 3 |
| **Front End (`front-end`)** | 0 | 5 | 9 | 14 |

---

## 2. Back-End Production Advisories (0 Critical, 0 High, 3 Moderate)

- **Packages & Advisories:**
  - `glob <=14.0.5`: `GHSA-3g3m-2fjr-6pw4`, `GHSA-c6wh-w8c3-cv3g`
  - `minimatch 7.0.0 - 11.0.7`: `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`
- **Resolved Dependency Path:** `typeorm@0.3.31` (lockfile) > `glob` / `minimatch`.
- **Exposure & Mitigation:** Used only by TypeORM during startup/CLI entity and migration file discovery against static local filesystem paths (`dist/database/migrations/*.js`). Never invoked on untrusted HTTP input or user-supplied glob patterns.
- **Disposition:** Accepted risk for current `typeorm@0.3.x` release line; upgrade deferred to a planned major migration to `typeorm@1.x`.

---

## 3. Front-End Production Advisories (0 Critical, 5 High, 9 Moderate)

### 3.1 Intlify / Vue I18n Nested Extension Dependencies (High)

- **Audited Packages, Ranges & Exact Dependency Paths:**
  1. `@intlify/core-base` (`=10.0.8`) at `node_modules/@intlify/vue-i18n-extensions/node_modules/@intlify/core-base`:
     - `GHSA-83rm-6c8r-g728`
     - `GHSA-9qc3-h48f-7h96`
  2. `@intlify/shared` (`=10.0.8`) at `node_modules/@intlify/vue-i18n-extensions/node_modules/@intlify/shared`:
     - `GHSA-83rm-6c8r-g728`
     - `GHSA-9qc3-h48f-7h96`
  3. `vue-i18n` (`=10.0.8` / `>=9.0.0 <=11.4.13`) at `node_modules/@intlify/vue-i18n-extensions/node_modules/vue-i18n`:
     - `GHSA-83rm-6c8r-g728`
     - `GHSA-mp7h-j8pr-w35w`
     - `GHSA-9qc3-h48f-7h96`
- **Runtime Image Verification:**
  - In the built Nuxt Nitro runtime image (`Pos-and-Managment-System/front-end/Dockerfile`), standalone `@intlify/core`, `@intlify/core-base`, `@intlify/message-compiler`, and `@intlify/shared` are at patched version **`11.4.27`**.
  - `@intlify/vue-i18n-extensions` and `vue-i18n` (`10.0.8`) are absent as standalone runtime packages in the Nitro output. Inspection of generated bundle/source-map files found no explicit `10.0.8` package markers (though minified code inspection alone does not constitute a formal proof of zero inlined code).
- **Exposure & Mitigation:**
  - All translation catalogs are static developer-authored dictionaries (`i18n.config.ts`).
  - Untrusted user input is never passed into `v-html`, `escapeParameter`, or `sanitizeTranslatedHtml`.
  - Strict Content Security Policy (CSP) headers are enforced on both Nuxt HTML and NestJS API responses.
- **Disposition:** Mitigated at runtime; monitor `@nuxtjs/i18n` for an upstream release that drops the nested `@intlify/vue-i18n-extensions` `10.0.8` sub-tree.

### 3.2 `tar` Archive Extraction Advisories (High)

- **Audited Package, Ranges & Exact Dependency Paths:**
  - Application tree: `node_modules/tar` (`<8.0.2`, build/CLI transitive dependency; absent from the Nitro runtime `.output/server/node_modules` directory).
  - Container base image: `npm`'s vendored `tar@7.5.22` inside `/usr/local/lib/node_modules/npm` in `node:22-alpine`.
- **Complete List of Audited High Advisories (21 GHSA IDs):**
  - `GHSA-25mm-r35j-6hgm` (`>=7.5.22 <8.0.0`)
  - `GHSA-mhqm-9wj8-w7r4` (`<8.0.0`)
  - `GHSA-jmj2-9c5q-vw73` (`>=7.5.5 <8.0.0`)
  - `GHSA-hqgx-p3r3-2cfg` (`<8.0.0`)
  - `GHSA-gvrf-jx37-rjv5` (`<8.0.0`)
  - `GHSA-6wwr-g865-f46r` (`>=7.5.22 <8.0.0`)
  - `GHSA-4pf9-5fpx-xmr6` (`>=7.5.5 <8.0.0`)
  - `GHSA-3wwj-8j6r-q339` (`>=7.5.5 <8.0.0`)
  - `GHSA-98v3-7xjr-fg83` (`>=7.5.22 <8.0.0`)
  - `GHSA-wpwg-r92p-fjjh` (`<8.0.0`)
  - `GHSA-rgjp-p5j7-w36x` (`>=7.5.0 <8.0.0`)
  - `GHSA-qv2w-fc3h-pm27` (`<8.0.0`)
  - `GHSA-mpg7-vg3p-wc3m` (`<8.0.0`)
  - `GHSA-ffhw-4r4q-5cwv` (`<8.0.0`)
  - `GHSA-7c32-79xj-j3jp` (`<8.0.2`)
  - `GHSA-72fp-85cc-g945` (`>=7.5.22 <8.0.0`)
  - `GHSA-xm6h-2993-3ch9` (`<8.0.0`)
  - `GHSA-9hmx-4f52-v64x` (`<8.0.0`)
  - `GHSA-9239-v992-p74f` (`<8.0.0`)
  - `GHSA-5qxq-cgm8-6j7r` (`<8.0.0`)
  - `GHSA-343g-5v7x-x325` (`<8.0.0`)
- **Exposure & Mitigation:**
  - The Nuxt Nitro production server (`node .output/server/index.mjs`) runs as non-root user `node` and does not accept, unpack, or invoke `tar` / `npm` on user-supplied archives at runtime.
  - Application `tar` is only present in the build stage (`builder`), not in the runtime `.output` bundle.
  - The `node:22-alpine` base image's vendored `npm/tar@7.5.22` is not reachable from any HTTP route or application code path; it will be updated automatically as newer `node:22-alpine` base images ship npm with `tar >= 8.0.2`.
- **Disposition:** Mitigated; no runtime attack surface.

### 3.3 `minimatch` (Moderate)

- **Advisories:** `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4` (`minimatch 7.0.0 - 11.0.7`).
- **Path:** `nuxt@4.7.1 > @nuxt/nitro-server > nitropack > archiver > readdir-glob > minimatch`.
- **Exposure & Mitigation:** Build-time asset bundling only; not invoked on untrusted runtime HTTP input.
- **Disposition:** Accepted risk until upstream Nitro/Nuxt updates `archiver`/`readdir-glob`.
