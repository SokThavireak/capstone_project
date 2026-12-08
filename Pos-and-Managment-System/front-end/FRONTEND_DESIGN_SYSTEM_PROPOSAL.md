# FRONTEND DESIGN SYSTEM SPECIFICATION — MODERN PRODUCT ATELIER
**System Name:** Atelier Design System (Pidan Khmer Silk / ពិដានសូត្រខ្មែរ)  
**Target:** High-Productivity POS & Boutique Inventory Management  
**Design Philosophy:** Clean, Modern, Restrained, High-Readability Product UI (Zero AI-Slop, No Overly Fancy Editorial Serif Displays)  

---

## 1. Unified Typography Stack

### Font Stack Definition
```css
/* Primary UI Sans-Serif (English, Khmer, Chinese, System) */
font-sans: 'Plus Jakarta Sans', 'Kantumruy Pro', 'Noto Sans Khmer', 'Noto Sans SC', 'PingFang SC', system-ui, -apple-system, sans-serif;

/* Numeric, SKU, Barcode, Currency & Tabular Data */
font-mono: 'JetBrains Mono', monospace;
```

### Type Scale Rules
| Role | Class | Size / Line-Height | Weight | Tracking | Usage |
|---|---|---|---|---|---|
| **Page Title** | `text-2xl sm:text-3xl` | 24px-30px / 1.25 | Extra Bold (`font-extrabold`) | Tight (`tracking-tight`) | Primary view title in page content area |
| **Section Title** | `text-lg sm:text-xl` | 18px-20px / 1.3 | Bold (`font-bold`) | Normal | Card / Drawer / Modal header |
| **Card / Form Label** | `text-xs sm:text-sm` | 12px-14px / 1.4 | Bold / Semibold (`font-bold`) | Normal | Form field label, KPI card subtitle |
| **Body / Input Text** | `text-xs sm:text-sm` | 12px-14px / 1.5 | Medium / Regular (`font-medium`) | Normal | Standard table text, input text |
| **Table Header / Badges** | `text-[11px]` | 11px / 1.2 | Bold (`font-bold`) | Wider (`tracking-wider`, uppercase) | Table column headers, status badges |
| **Monospace Values** | `text-xs sm:text-sm` | 12px-14px | Bold (`font-bold font-mono tabular-nums`) | Normal | Prices, subtotals, SKU codes, dimensions |

> [!IMPORTANT]
> `Playfair Display` and decorative serifs are completely banned from administrative and product UI. Clean sans-serif ensures maximum legibility across dense data tables and multilingual screens.

---

## 2. Page Header & Layout Hierarchy (Anti-Duplication Rule)

To eliminate duplicate page titles across the application:
1. **Top Bar Header (`layouts/default.vue`):**
   - The top navigation bar owns **global utilities**: Mobile Drawer Toggle, Context Breadcrumb (`Boutique / [Page Name]`), Global Search Pill, Language Switcher, Notifications, and Profile Pill.
   - **It must NEVER render a standalone `<h1 class="text-3xl...">` title.**
2. **Page Content Header (`pages/*`):**
   - The page content area owns the **single authoritative page header**:
     ```html
     <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 md:mb-8 pb-2">
       <div>
         <div class="flex items-center gap-2 text-xs text-stone-400 mb-1">
           <span>Atelier</span>
           <span>/</span>
           <span class="text-stone-700 dark:text-stone-300 font-medium">{{ $t('nav.inventory') }}</span>
         </div>
         <h1 class="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
           {{ $t('inventory.title') }}
         </h1>
         <p class="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
           {{ $t('inventory.subtitle') }}
         </p>
       </div>
       <div class="flex items-center gap-2">
         <!-- Action Buttons: + Add Product, Export, etc. -->
       </div>
     </div>
     ```

---

## 3. Form Controls & Dropdown Specifications

### The `.app-select` Standard
All `<select>` dropdowns must use `.app-select` to replace default browser dropdowns with custom styled SVG chevrons:
```css
.app-select {
  appearance: none;
  background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%23888888' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e");
  background-position: right 0.75rem center;
  background-repeat: no-repeat;
  background-size: 1.25em 1.25em;
  padding-right: 2.5rem;
}
```

### Form Input Classes
All text inputs, numeric inputs, and textareas share:
```html
class="w-full px-4 py-2.5 rounded-xl border border-stone-200/80 dark:border-stone-800 bg-white dark:bg-[#1C181C] text-xs md:text-sm text-stone-800 dark:text-stone-200 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C5A059] focus:border-transparent transition"
```

---

## 4. Color Palette & 3-Tier Elevation

### Elevation System
- **Tier 1 (Canvas):** `#F6F3EE` (Light) / `#121013` (Dark)
- **Tier 2 (Cards / Panels):** `#FFFFFF` (Light) / `#1C181C` (Dark) with `rounded-3xl` and `border border-stone-200/70 dark:border-stone-800/80`
- **Tier 3 (Inputs / Insets):** `#FFFFFF` (Light) / `#252026` (Dark) with `rounded-xl` and `border border-stone-200/80 dark:border-stone-700/80`

### Brand Semantic Colors
- **Royal Maroon (`#7A1A24`):** Primary actions, active highlights, checkout submission
- **Champagne Gold (`#C5A059` / `#8B6A25` text):** Accent highlights, brand indicators, focus rings
- **Obsidian Velvet (`#121013` / `#1C181C`):** Dark mode backgrounds and high-contrast surfaces

---

## 5. Multilingual Localization Guidelines (Khmer & Chinese Safe)
- **Line Heights:** Khmer script requires a minimum line-height of `1.5` to prevent diacritic subscript clipping.
- **Dynamic Flex Wrapping:** German, Khmer, and Chinese translations can expand or contract string lengths by up to 40%. All button groups, toolbars, and table headers must use `flex-wrap` or responsive truncation to avoid layout overflow.
- **Translation Keys:** No user-facing text may be hardcoded. Every string must resolve via `$t('domain.key')`.
