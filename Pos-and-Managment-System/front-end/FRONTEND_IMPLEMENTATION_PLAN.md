# FRONTEND IMPLEMENTATION PLAN — FULL-SYSTEM CONSISTENCY ROLLOUT
**Project:** Atelier POS — Pidan Khmer Silk / ពិដានសូត្រខ្មែរ (`Pos and Managment System`)  
**Scope Boundary:** Frontend-Only (Zero API/backend schema alterations)  
**Execution Horizon:** Full-System Rollout Across All 31 Routes  

---

## Stage 1: Critical Consistency Issues
### 1.1 Font & Typography Consolidation
- **Objective:** Eliminate `Playfair Display` (`font-serif`) from `nuxt.config.ts`, `tailwind.config.js`, and all dashboard/header templates.
- **Specification:** Consolidate the entire UI on a single modern, high-readability sans-serif stack:
  - English / System: `Plus Jakarta Sans`, `system-ui`, `sans-serif`
  - Khmer: `Kantumruy Pro`, `Noto Sans Khmer`
  - Chinese: `Noto Sans SC`, `PingFang SC`, `Microsoft YaHei`
  - Financials / Tabular Numbers: `JetBrains Mono` with `tabular-nums`
- **Files Modified:** `nuxt.config.ts`, `tailwind.config.js`, `assets/css/main.css`, `pages/dashboard/index.vue`.

### 1.2 Elimination of Duplicate Titles & Page Structure Normalization
- **Objective:** Fix the stacked double-title bug across all pages.
- **Specification:**
  - In `layouts/default.vue`: Replace the top bar `h1` with a sleek contextual breadcrumb (`Boutique / {{ pageTitle }}`) and utility toolbar.
  - In each page view (`pages/*`): Standardize the page header container:
    - Clean breadcrumb (e.g. `Catalog / Categories`)
    - Single primary `<h1>` with `font-bold tracking-tight text-stone-900 dark:text-stone-100`
    - Supporting subtitle / description
    - Action buttons on the right

### 1.3 Universal Form Control & Dropdown Styling
- **Objective:** Eradicate native unstyled browser `<select>` elements and unify form controls.
- **Specification:**
  - Define `.app-select` in `assets/css/main.css` featuring an embedded SVG chevron, custom padding (`pl-4 pr-10 py-2.5`), `rounded-xl`, `border-stone-200/80 dark:border-stone-800`, and focus ring `#C5A059`.
  - Apply to all `<select>` controls in `components/forms/*`, `pages/inventory`, `pages/activity-logs`, `pages/adjustments/add`, `pages/reports`, and `pages/sales`.
  - Standardize text inputs and textareas with identical focus rings and padding.

### 1.4 Full-System Localization & i18n Dictionary Expansion
- **Objective:** Expand translations from 18 shallow keys to a comprehensive tri-lingual dictionary (`en`, `km`, `zh`).
- **Specification:**
  - Create complete domain dictionaries for:
    - `nav`: Sidebar and topbar routes
    - `actions`: Add, edit, delete, view, save, cancel, export, import, print, filter, apply, reset
    - `table`: Image, name, code, category, color, unit, cost, price, stock, status, payment, actions, date, reference, customer, cashier
    - `form`: Labels, placeholders, and validation prompts
    - `pos`: Cart, tender, precision cutter, receipt, customer modal, discounts, currency conversions
    - `dashboard`: Metrics, periods, charts, replenishment
    - `empty`: Empty state messages and action guidance

---

## Stage 2: Shared Design System Standardization
### 2.1 Reusable Component Token Standardization
- Standardize all cards across all views to use the 3-tier elevation system:
  - `Canvas`: `#F6F3EE` (Light) / `#121013` (Dark)
  - `Card`: `#FFFFFF` (Light) / `#1C181C` (Dark) with `rounded-3xl` and `border border-stone-200/70 dark:border-stone-800/80`
  - `Input / Inset`: `#FBF9F5` / `#262126` with `rounded-xl` and focus ring `#C5A059`
- Standardize button hierarchy:
  - `Primary Action`: `#7A1A24` (`bg-[#7A1A24] hover:bg-[#94222E] text-white rounded-full font-bold shadow-md`)
  - `Secondary / Utility`: `bg-white dark:bg-[#1C181C] text-stone-700 dark:text-stone-200 border border-stone-200/80 dark:border-stone-800 rounded-full font-bold hover:bg-stone-50`)
  - `Accent / Brand`: `#C5A059` (`bg-[#C5A059] hover:bg-[#B58739] text-stone-900 rounded-full font-bold`)
  - `Destructive`: `bg-rose-500/10 text-rose-700 dark:text-rose-400 hover:bg-rose-500/20 rounded-lg`)

### 2.2 Table & Data Grid Standardization
- Sticky headers with `bg-stone-50/70 dark:bg-stone-900/40 text-stone-500 text-[11px] uppercase tracking-wider font-bold`.
- Financial amounts and counts formatted with `font-mono tabular-nums`.
- Responsive horizontal scroll wrappers with no layout clipping.

---

## Stage 3: Full-Page Rollout Across All Routes
Systematic refactor applied to every single page:
1. `pages/dashboard/index.vue`
2. `pages/inventory/index.vue` & `detail.vue`
3. `pages/categories/index.vue`
4. `pages/units/index.vue`
5. `pages/colors/index.vue`
6. `pages/adjustments/index.vue`, `add.vue`, `detail.vue`
7. `pages/sales/index.vue`, `detail.vue`
8. `pages/reports/index.vue`
9. `pages/users/index.vue` (upgrade from legacy styles)
10. `pages/groups/index.vue` (upgrade from legacy styles)
11. `pages/activity-logs/index.vue`
12. `pages/pos/index.vue` and subcomponents
13. `components/forms/` (`CategoryForm`, `UnitForm`, `ColorForm`, `UserForm`, `GroupForm`, `ProductForm`)
14. `layouts/default.vue` and `components/AppSidebar.vue`

---

## Stage 4: Loading, States, and Interaction Polish
- Integrate `SkeletonTable.vue`, `SkeletonCard.vue`, and `SkeletonProductGrid.vue` into async states.
- Standardize empty states with contextual icons and actionable call-to-actions.
- Ensure all form submit buttons display accessible loading indicators and disable duplicate submissions.

---

## Stage 5: QA, Multi-Language Verification & Route Regression Pass
- Verify language switching across all 31 routes in English, Khmer, and Chinese.
- Verify zero duplicate titles on any screen.
- Verify custom select controls render properly in light and dark mode.
- Execute automated HTTP status test suite across all 40 URLs.
- Verify WCAG AA contrast compliance and tabular number alignment.
