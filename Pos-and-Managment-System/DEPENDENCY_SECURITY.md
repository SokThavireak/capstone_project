# Dependency Security & Advisory Disposition

Last audited: `2026-12-14` via `npm audit --omit=dev --json` on both `Pos-and-Managment-System/back-end` and `Pos-and-Managment-System/front-end`.

Runtime images use **`node:24-alpine`** (defined in both `Pos-and-Managment-System/front-end/Dockerfile` and `Pos-and-Managment-System/back-end/Dockerfile`). Reproducible runtime image inspection (base digest, Node/npm/vendored-`tar` versions, shipped `.output` `@intlify/*` versions, and TypeORM version) is executed automatically on every commit in `.github/workflows/ci.yml` (`Inspect runtime Docker images and security headers`).

## 1. Production Audit Summary (`npm audit --omit=dev`)

| Application | Critical | High | Moderate | Low | Total |
|---|---:|---:|---:|---:|---:|
| **Back End (`back-end`)** | 0 | 0 | 3 | 0 | 3 |
| **Front End (`front-end`)** | 0 | 5 | 9 | 0 | 14 |

*(Note: npm's summary aggregates nested advisories by package node; individual advisories of low/moderate/high severity attached to those nodes are enumerated in full below.)*

---

## 2. Back-End Production Advisories (0 Critical, 0 High, 3 Moderate)

### 2.1 `glob` (`<=14.0.5`) — `GHSA-3g3m-2fjr-6pw4`, `GHSA-c6wh-w8c3-cv3g`
- **Package & Affected Version:** `glob <=14.0.5`
- **Dependency Path:** `typeorm@0.3.31 > glob`
- **Severity:** Moderate
- **Shipped Runtime Presence:** Present in back-end `node_modules` for TypeORM migration/entity discovery.
- **Bundled-Code Exposure:** Invoked only at startup/CLI on static filesystem patterns (`dist/database/migrations/*.js`); never called with user-controlled input.
- **Available Patch:** Requires breaking major upgrade to `typeorm@1.x`.
- **Mitigation Evidence:** All HTTP endpoints validate inputs via NestJS `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`) and never pass request parameters to `glob`.
- **Remaining Risk:** Low; deferred until planned TypeORM 1.x migration.

### 2.2 `minimatch` (`7.0.0 - 11.0.7`) — `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`
- **Package & Affected Version:** `minimatch 7.0.0 - 11.0.7`
- **Dependency Path:** `typeorm@0.3.31 > glob > minimatch`
- **Severity:** Moderate
- **Shipped Runtime Presence:** Present in back-end `node_modules` as transitive dependency of `glob`.
- **Bundled-Code Exposure:** Startup/CLI static glob matching only; not reachable from HTTP routes.
- **Available Patch:** Requires breaking major upgrade to `typeorm@1.x`.
- **Mitigation Evidence:** No user-supplied glob expressions reach `minimatch`.
- **Remaining Risk:** Low; deferred until TypeORM 1.x upgrade.

---

## 3. Front-End Production Advisories (0 Critical, 5 High, 9 Moderate)

### 3.1 Intlify / Vue I18n Nested Extension Tree
Affected packages share the nested build-time path under `@nuxtjs/i18n > @intlify/vue-i18n-extensions`:
- `@intlify/core-base@10.0.8` (`node_modules/@intlify/vue-i18n-extensions/node_modules/@intlify/core-base`)
- `@intlify/shared@10.0.8` (`node_modules/@intlify/vue-i18n-extensions/node_modules/@intlify/shared`)
- `vue-i18n@10.0.8` (`node_modules/@intlify/vue-i18n-extensions/node_modules/vue-i18n`)

#### Advisory `GHSA-8rc2-428q-7ww3`
- **Package & Affected Version:** `@intlify/core-base` (`>=9.0.0-beta.12 <11.4.14`), `vue-i18n` (`>=9.0.0-beta.5 <11.4.14`) — nested `10.0.8`.
- **Dependency Path:** `node_modules/@intlify/vue-i18n-extensions/node_modules/@intlify/core-base` and `.../vue-i18n`.
- **Severity:** Low (attached to high-severity package nodes).
- **Shipped Runtime Presence:** Top-level runtime `@intlify/*` packages in the Nitro output are `11.4.27`; `@intlify/vue-i18n-extensions` is not installed as a standalone runtime package in `.output/server/node_modules`.
- **Bundled-Code Exposure:** Static developer-authored translations in `i18n.config.ts`; the application does not combine named and list parameters in `escapeParameter` calls.
- **Available Patch:** Fixed in `>=11.4.14` (top-level `@intlify/*` is `11.4.27`; nested copy is pinned by `@intlify/vue-i18n-extensions`).
- **Mitigation Evidence:** Static translation catalogs only; Nuxt serves `Content-Security-Policy` via `front-end/server/middleware/security-headers.ts` (`object-src 'none'`, `frame-ancestors 'self'`, `base-uri 'self'`).
- **Remaining Risk:** Low; requires upstream `@nuxtjs/i18n` release removing the nested `10.0.8` extension sub-tree.

#### Advisory `GHSA-786j-gfwp-vhm5`
- **Package & Affected Version:** `@intlify/core-base` (`=10.0.8`), `@intlify/shared` (`=10.0.8`), `vue-i18n` (`=10.0.8`).
- **Dependency Path:** `node_modules/@intlify/vue-i18n-extensions/node_modules/{@intlify/core-base,@intlify/shared,vue-i18n}`.
- **Severity:** Moderate (HTML sanitizer leaving elements open during SSR translation rendering).
- **Shipped Runtime Presence:** Top-level Nitro runtime `@intlify/*` packages are `11.4.27`; nested `10.0.8` sub-tree is absent as standalone runtime packages.
- **Bundled-Code Exposure:** No untrusted user input is passed to `v-html`, `escapeParameter`, or HTML translation keys.
- **Available Patch:** Fixed in `>=11.4.22` (top-level is `11.4.27`; nested copy awaits upstream `@nuxtjs/i18n`).
- **Mitigation Evidence:** Static translation dictionaries only; Nuxt SSR responses include `Content-Security-Policy` and `X-Content-Type-Options: nosniff` from `front-end/server/middleware/security-headers.ts`.
- **Remaining Risk:** Low.

#### Advisories `GHSA-83rm-6c8r-g728`, `GHSA-9qc3-h48f-7h96`, `GHSA-mp7h-j8pr-w35w`
- **Package & Affected Version:**
  - `GHSA-83rm-6c8r-g728` (High): `@intlify/core-base@10.0.8`, `@intlify/shared@10.0.8`, `vue-i18n@10.0.8` (`escapeParameter` srcdoc XSS).
  - `GHSA-9qc3-h48f-7h96` (High): `@intlify/core-base@10.0.8`, `@intlify/shared@10.0.8`, `vue-i18n@10.0.8` (`sanitizeTranslatedHtml` bypass).
  - `GHSA-mp7h-j8pr-w35w` (High): `vue-i18n` (`>=9.0.0 <=11.4.13`, nested `10.0.8` — Prototype Pollution via `locale` argument of `mergeLocaleMessage`, `mergeDateTimeFormat`, `mergeNumberFormat`).
- **Dependency Path:** `node_modules/@intlify/vue-i18n-extensions/node_modules/{@intlify/core-base,@intlify/shared,vue-i18n}`.
- **Severity:** High.
- **Shipped Runtime Presence:** Standalone `@intlify/core`, `@intlify/core-base`, `@intlify/message-compiler`, `@intlify/shared` in the built Nitro image are at `11.4.27`; `@intlify/vue-i18n-extensions` and `vue-i18n@10.0.8` are absent as standalone runtime packages. (Minified bundle inspection does not mathematically prove zero inlined helpers.)
- **Bundled-Code Exposure:** Application restricts locales to static `['en', 'km', 'zh']` in `nuxt.config.ts`, never calls `mergeLocaleMessage` / `mergeDateTimeFormat` / `mergeNumberFormat` with user-supplied locale strings, and never renders untrusted HTML via `v-html` or `escapeParameter`.
- **Available Patch:** Patched in `vue-i18n >=11.4.14` / `@intlify/* 11.4.27`; nested copy awaits upstream `@nuxtjs/i18n`.
- **Mitigation Evidence:** Static locale allowlist (`en`, `km`, `zh`), zero dynamic locale message merging, and verified `Content-Security-Policy` headers served by `front-end/server/middleware/security-headers.ts` on all Nuxt routes.
- **Remaining Risk:** Low at runtime; tracked for upstream `@nuxtjs/i18n` update.

---

### 3.2 `tar` (`<=8.0.1`) — 21 High Advisories + `GHSA-p96f-8xj2-g85p` (Moderate)
- **Package & Affected Version:** `tar <=8.0.1` (`node_modules/tar` in build tree; `npm`'s vendored `tar` in the `node:24-alpine` base image).
- **Dependency Path:** `node_modules/tar` (build/CLI transitive dependency); `/usr/local/lib/node_modules/npm/node_modules/tar` (base image toolchain).
- **Severity:** High (21 advisories) and Moderate (`GHSA-p96f-8xj2-g85p`).
- **Complete Enumerated Advisory List:**
  - **Moderate:** `GHSA-p96f-8xj2-g85p` (`>=7.0.0 <8.0.0` — `ReadEntry` pending PAX size reapplication permits metadata-body file smuggling).
  - **High (21):** `GHSA-25mm-r35j-6hgm`, `GHSA-mhqm-9wj8-w7r4`, `GHSA-jmj2-9c5q-vw73`, `GHSA-hqgx-p3r3-2cfg`, `GHSA-gvrf-jx37-rjv5`, `GHSA-6wwr-g865-f46r`, `GHSA-4pf9-5fpx-xmr6`, `GHSA-3wwj-8j6r-q339`, `GHSA-98v3-7xjr-fg83`, `GHSA-wpwg-r92p-fjjh`, `GHSA-rgjp-p5j7-w36x`, `GHSA-qv2w-fc3h-pm27`, `GHSA-mpg7-vg3p-wc3m`, `GHSA-ffhw-4r4q-5cwv`, `GHSA-7c32-79xj-j3jp`, `GHSA-72fp-85cc-g945`, `GHSA-xm6h-2993-3ch9`, `GHSA-9hmx-4f52-v64x`, `GHSA-9239-v992-p74f`, `GHSA-5qxq-cgm8-6j7r`, `GHSA-343g-5v7x-x325`.
- **Shipped Runtime Presence:** Application `node_modules/tar` is absent from the Nitro runtime `.output/server/node_modules` directory. The `node:24-alpine` runtime base image ships `npm`'s vendored `tar` inside `/usr/local/lib/node_modules/npm` (exact version recorded by CI runtime image inspection).
- **Bundled-Code Exposure:** None. Neither the Nuxt Nitro server (`node .output/server/index.mjs`) nor any API route accepts, reads, or extracts `.tar` archives or invokes `npm` at runtime.
- **Available Patch:** `tar >=8.0.2` (for build tree) and newer `node:24-alpine` base images bundling updated `npm`.
- **Mitigation Evidence:** Non-root runtime user (`node`), zero archive-extraction endpoints, and `tar` excluded from `.output` runtime bundle.
- **Remaining Risk:** Negligible runtime risk; base image toolchain updates automatically on `node:24-alpine` refresh.

---

### 3.3 `minimatch` (`7.0.0 - 11.0.7`) — `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`
- **Package & Affected Version:** `minimatch 7.0.0 - 11.0.7`
- **Dependency Path:** `nuxt@4.7.1 > @nuxt/nitro-server > nitropack > archiver > readdir-glob > minimatch`
- **Severity:** Moderate
- **Shipped Runtime Presence:** Build-time Nitro bundler dependency only; not shipped in `.output` runtime server.
- **Bundled-Code Exposure:** None at runtime.
- **Available Patch:** Upstream Nitro/Nuxt update (npm's suggested fix downgrades Nuxt to `4.6.3`, which is rejected).
- **Mitigation Evidence:** Only invoked during `nuxt build`, never on runtime HTTP requests.
- **Remaining Risk:** Negligible runtime risk.

---

## 4. Browser Security Headers & CSP Inline-Script Allowance

Served on all Nuxt SSR/HTML responses via `Pos-and-Managment-System/front-end/server/middleware/security-headers.ts` and verified live on `/auth/login`:

- `Content-Security-Policy`: `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: http://localhost:4000 http://127.0.0.1:4000; connect-src 'self' http://localhost:4000 http://127.0.0.1:4000; frame-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'`
- `X-Frame-Options: SAMEORIGIN` (preserves same-origin A5 print iframe while blocking external framing)
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains` (enabled when `COOKIE_SECURE=true`)

### Inline-Script Allowance Review (`'unsafe-inline'`)
- **Why present:** Nuxt 4 emits inline `<script>` hydration payload tags and Vue/Tailwind scoped styles during SSR.
- **Security implication:** `'unsafe-inline'` in `script-src` weakens CSP defense-in-depth against DOM/stored XSS if an injection sink existed.
- **Compensating mitigations:** Session tokens are stored strictly in `HttpOnly` cookies (`pidan_session`, unreadable from JS), all user-supplied text is rendered via Vue's auto-escaped template interpolation (no `v-html` on untrusted data), i18n messages are static developer-authored dictionaries, and `object-src 'none'`, `base-uri 'self'`, and `frame-ancestors 'self'` remain strictly enforced. Nonce-based CSP (`nuxt-security`) is tracked as a future hardening enhancement.
