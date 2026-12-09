# Dependency Security & Advisory Disposition

Last audited: `2026-12-09` via `npm audit --omit=dev`.

## 1. Summary

| Application | Critical | High | Moderate | Total (`--omit=dev`) |
|---|---:|---:|---:|---:|
| **Back End (`back-end`)** | 0 | 0 | 3 | 3 |
| **Front End (`front-end`)** | 0 | 5 | 9 | 14 |

## 2. Back-End Production Advisories (3 Moderate)

- **Packages:** `glob <=14.0.5` (`GHSA-3g3m-2fjr-6pw4`, `GHSA-c6wh-w8c3-cv3g`), `minimatch 7.0.0 - 11.0.7` (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`).
- **Path:** `typeorm@0.3.28 > glob / minimatch`.
- **Exposure & Mitigation:** Used by TypeORM CLI/globbing during migration discovery; never exposed to untrusted user input at runtime. Upgrading requires a breaking major jump to `typeorm@1.1.4`, so we defer until TypeORM 1.x migration is planned.

## 3. Front-End Production Advisories (5 High, 9 Moderate)

1. **`@intlify/core-base <=11.4.13` / `@intlify/shared 10.0.8` / `vue-i18n` (High):**
   - **Advisories:** `GHSA-8rc2-428q-7ww3`, `GHSA-83rm-6c8r-g728`, `GHSA-786j-gfwp-vhm5`, `GHSA-9qc3-h48f-7h96` (HTML/srcdoc sanitization in `escapeParameter` / `sanitizeTranslatedHtml`).
   - **Path:** `@nuxtjs/i18n > @intlify/vue-i18n-extensions > @intlify/core-base` (nested copy inside `@intlify/vue-i18n-extensions`, while top-level `vue-i18n` is patched).
   - **Exposure & Mitigation:** Application uses static developer-authored translation dictionaries in `i18n.config.ts` and does not pass untrusted HTML into `v-html` or `escapeParameter`.

2. **`tar <=8.0.1` (High):**
   - **Advisories:** `node-tar` symlink/PAX extraction advisories (`GHSA-25mm-r35j-6hgm` et al.).
   - **Path:** Build/CLI dependency (and `npm`'s own vendored `tar` inside the Node base image).
   - **Exposure & Mitigation:** The Nuxt Nitro production server (`node .output/server/index.mjs`) does not extract user-supplied `.tar` archives at runtime.

3. **`minimatch 7.0.0 - 11.0.7` (Moderate):**
   - **Advisories:** `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`.
   - **Path:** `nuxt@4.7.1 > @nuxt/nitro-server > nitropack > archiver > readdir-glob > minimatch`.
   - **Exposure & Mitigation:** Used during build-time asset bundling, not on untrusted runtime HTTP input.
