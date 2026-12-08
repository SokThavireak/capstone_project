# FRONTEND COMPREHENSIVE AUDIT REPORT
**Product:** Atelier POS — Pidan Khmer Silk / ពិដានសូត្រខ្មែរ (`Pos and Managment System`)  
**Scope:** Frontend-Only Boundary (Nuxt 3 / Vue 3 / Tailwind CSS / `@nuxtjs/i18n`)  
**Audit Date:** November 2026  
**Auditor Role:** Principal Frontend Engineer, Senior UI/UX Architect, Design Systems & Accessibility Specialist  

---

## 1. Executive Summary

This comprehensive audit was initiated after initial localized refactors left the system in an inconsistent, fragmented state. While individual screens had received selective updates, the majority of secondary management screens (`/users`, `/groups`, `/categories`, `/units`, `/colors`, `/adjustments`, detail/edit views, and shared form components) were left behind with mismatched color tokens, divergent border radiuses, unstyled native select menus, and broken internationalization.

### Core Critical Deficiencies Uncovered:
1. **Typography Fragmentation & Overly Fancy Styling:** Headings on the Dashboard and selected headers used `Playfair Display` (`font-serif`), creating an incongruous editorial poster aesthetic that clashed with a data-dense inventory management software product.
2. **Duplicate Page Titles Across All Routes:** A structural defect in `layouts/default.vue` rendered an `h1` displaying `pageTitle` in the top header, while each page view rendered its own `h1` 30px beneath it, resulting in every screen repeating its title twice (e.g., "INVENTORY CATALOG" stacked directly above "Inventory Catalog").
3. **Unstyled Native Dropdowns & Form Controls:** Select controls throughout `/inventory`, `/reports`, `/sales`, `/adjustments`, and all 6 domain forms in `components/forms/` used unstyled browser defaults with native Windows arrow glyphs, lacking consistent padding, focus rings, and dark mode backgrounds.
4. **Severe Localization Gaps (Only 18 Keys Total):** `i18n.config.ts` defined only 18 shallow translation keys. Over 95% of the user interface—including table column headers, form inputs, button actions, status pills, filter options, empty states, and modal dialogs—was hardcoded in English. When users toggled to Khmer (`km`) or Chinese (`zh`), only the sidebar links and top title translated, leaving the application in an unusable bilingual hybrid state.
5. **Partial / Incomplete Redesign Rollout:** Pages such as `/users/index.vue` and `/groups/index.vue` still utilized deprecated classes (`bg-themeWhite`, `dark:bg-[#0F1117]`, `border-b-2 border-themeGold`, `rounded-xl`), directly violating the 3-tier elevation token system (`Canvas` -> `Card` -> `Input`).

---

## 2. Complete Frontend Screen Inventory (31 Routes)

| # | Route | File Path | Current Status | Issues Identified |
|---|---|---|---|---|
| 1 | `/` (Home redirect) | `pages/index.vue` | Redirect | Redirects to `/dashboard`. |
| 2 | `/dashboard` | `pages/dashboard/index.vue` | Needs Alignment | Uses `font-serif` (`Playfair Display`); duplicate title; period selector unlocalized. |
| 3 | `/pos` | `pages/pos/index.vue` | Modular | Decomposed into 12 components; requires localization of cart & tender modals. |
| 4 | `/inventory` | `pages/inventory/index.vue` | Partial | Duplicate header title; unstyled `<select>` in Smart Filter; table headers hardcoded in EN. |
| 5 | `/inventory/add` | `pages/inventory/add.vue` | Needs Alignment | Consumes `ProductForm.vue`; form labels hardcoded; unstyled selects. |
| 6 | `/inventory/detail` | `pages/inventory/detail.vue` | Partial | Protected by `CommonEntityNotFound`; KPI badges hardcoded in EN. |
| 7 | `/inventory/edit` | `pages/inventory/edit.vue` | Needs Alignment | Consumes `ProductForm.vue`; form labels hardcoded in EN. |
| 8 | `/categories` | `pages/categories/index.vue` | Partial | Duplicate title; breadcrumb hardcoded; table headers hardcoded in EN. |
| 9 | `/categories/add` | `pages/categories/add.vue` | Needs Alignment | Consumes `CategoryForm.vue`; unstyled selects. |
| 10 | `/categories/edit` | `pages/categories/edit.vue` | Needs Alignment | Consumes `CategoryForm.vue`; unstyled selects. |
| 11 | `/units` | `pages/units/index.vue` | Partial | Duplicate title; table headers hardcoded in EN. |
| 12 | `/units/add` | `pages/units/add.vue` | Needs Alignment | Consumes `UnitForm.vue`; unstyled selects. |
| 13 | `/units/edit` | `pages/units/edit.vue` | Needs Alignment | Consumes `UnitForm.vue`; unstyled selects. |
| 14 | `/colors` | `pages/colors/index.vue` | Partial | Duplicate title; table headers hardcoded in EN. |
| 15 | `/colors/add` | `pages/colors/add.vue` | Needs Alignment | Consumes `ColorForm.vue`. |
| 16 | `/colors/edit` | `pages/colors/edit.vue` | Needs Alignment | Consumes `ColorForm.vue`. |
| 17 | `/adjustments` | `pages/adjustments/index.vue` | Partial | Duplicate title; breadcrumb hardcoded; search bar placeholder unlocalized. |
| 18 | `/adjustments/add` | `pages/adjustments/add.vue` | Partial | Duplicate title; 2 unstyled `<select>` elements; labels hardcoded in EN. |
| 19 | `/adjustments/detail` | `pages/adjustments/detail.vue` | Partial | Protected by `CommonEntityNotFound`; status pills hardcoded in EN. |
| 20 | `/sales` | `pages/sales/index.vue` | Partial | Duplicate title; return modal and status modal hardcoded in EN; table headers hardcoded. |
| 21 | `/sales/detail` | `pages/sales/detail.vue` | Partial | Protected by `CommonEntityNotFound`; invoice headers hardcoded in EN. |
| 22 | `/reports` | `pages/reports/index.vue` | Partial | Duplicate title; generator modal has unstyled `<select>`; dates & titles hardcoded. |
| 23 | `/users` | `pages/users/index.vue` | Legacy Styles | Uses deprecated `bg-themeWhite`, `border-themeGold`; duplicate title; hardcoded EN. |
| 24 | `/users/add` | `pages/users/add.vue` | Legacy Styles | Consumes `UserForm.vue`; unstyled `<select>`. |
| 25 | `/users/edit` | `pages/users/edit.vue` | Legacy Styles | Consumes `UserForm.vue`; unstyled `<select>`. |
| 26 | `/groups` | `pages/groups/index.vue` | Legacy Styles | Uses deprecated `bg-themeWhite`, `border-themeGold`; duplicate title; hardcoded EN. |
| 27 | `/groups/add` | `pages/groups/add.vue` | Legacy Styles | Consumes `GroupForm.vue`; unstyled `<select>`. |
| 28 | `/groups/edit` | `pages/groups/edit.vue` | Legacy Styles | Consumes `GroupForm.vue`; unstyled `<select>`. |
| 29 | `/activity-logs` | `pages/activity-logs/index.vue` | Partial | Duplicate title; filter `<select>` controls unstyled; table headers hardcoded. |
| 30 | `/auth/login` | `pages/auth/login.vue` | Modernized | Clean Atelier tokens; requires full i18n support. |
| 31 | `/auth/register` | `pages/auth/register.vue` | Modernized | Clean Atelier tokens; requires full i18n support. |

---

## 3. High-Priority Issues Matrix

| ID | Issue Category | Severity | Location | Evidence / Description | Recommended Fix | Effort |
|---|---|---|---|---|---|---|
| **ISS-01** | Typography | High | `dashboard/index.vue`, `tailwind.config.js`, `nuxt.config.ts` | Headings use `font-serif` (`Playfair Display`), looking like a decorative luxury poster rather than an administrative POS tool. | Remove `Playfair Display` from Google Fonts and `tailwind.config.js`. Consolidate all UI headings to `Plus Jakarta Sans` / `Kantumruy Pro` / `Noto Sans SC`. | Medium |
| **ISS-02** | Page Structure | High | `layouts/default.vue` + All 11 listing pages | `layouts/default.vue` renders an `h1` in the top bar, and each page view renders its own `h1`, causing stacked double titles on all screens. | Strip the duplicate `h1` from `layouts/default.vue`. Keep topbar as a sleek utility bar (breadcrumb + search + lang + user), and let the page view own the primary title & action toolbar. | Medium |
| **ISS-03** | Form Controls | High | `components/forms/*`, `pages/inventory`, `pages/adjustments/add`, `pages/reports` | `<select>` elements use native OS styling without custom arrows, inconsistent border radiuses, and poor dark mode styling. | Implement global `.app-select` with embedded SVG chevron, consistent `rounded-xl`, `border-stone-200/80 dark:border-stone-800`, and focus rings. | High |
| **ISS-04** | Localization | Critical | `i18n.config.ts`, all pages & components | Only 18 translation keys exist. 95% of the UI (table headers, buttons, form labels, dialogs, empty states) is hardcoded in English. | Expand `i18n.config.ts` with comprehensive dictionaries for `en`, `km`, and `zh` across all domain modules. Replace hardcoded strings with `$t('...')`. | High |
| **ISS-05** | Consistency | High | `pages/users/index.vue`, `pages/groups/index.vue` | Uses old palette (`bg-themeWhite`, `border-themeGold`, `rounded-xl`), not updated during previous refactor. | Upgrade both screens to the standardized 3-tier elevation (`bg-[#F6F3EE] dark:bg-[#121013]`, `rounded-3xl` cards, pill buttons). | Medium |
| **ISS-06** | Topbar Title i18n | Medium | `layouts/default.vue` | `pageTitle` computed property returns hardcoded English strings instead of calling `t(...)`. | Use `t('nav.' + routeName)` or localized breadcrumb context. | Low |
| **ISS-07** | Number Alignment | Medium | Tables in `/inventory`, `/sales`, `/adjustments`, `/reports` | Financial figures, SKUs, and stock quantities lack `font-mono tabular-nums`, causing visual jitter in columns. | Standardize all numeric and currency table cells with `font-mono tabular-nums`. | Low |

---

## 4. Backend Team Coordination Required
The following architectural observations are noted for backend alignment without modifying any frontend contracts:
1. **Dynamic Currency Exchange Rates:** The exchange rate `1 USD = 4,100 KHR` is currently hardcoded in `usePosState.ts`. The backend team should expose a `/api/settings/exchange-rate` endpoint for live NBC (National Bank of Cambodia) daily rates.
2. **Activity Log Persistence:** Activity logs are currently captured reactively in local state. The backend team should provide `POST /api/activity-logs` to persist audit records in database table `bpas_activity_logs`.
3. **Product Image Storage:** Product images are stored as Base64/mock paths. A multi-part upload endpoint (`POST /api/upload`) should be provisioned for CDN asset hosting.
