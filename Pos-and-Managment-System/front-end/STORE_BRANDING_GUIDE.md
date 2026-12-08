# MASTER STORE CONFIGURATION & WHITE-LABEL BRANDING GUIDE
**Atelier POS & Enterprise Retail Management Platform**

---

## 1. Overview & Architecture

The Atelier POS system is engineered with a **centralized, code-managed master configuration system** designed for rapid white-labeling and rebranding. 

Store identity, visual themes, typography tokens, contact coordinates, invoice layouts, and payment QR assets are **no longer configured through runtime cashier modals or volatile browser `localStorage`**. Instead, they are defined in a single, strongly-typed source of truth:

```
config/
└── store.config.ts          <-- Master Store Configuration (Single Source of Truth)
composables/
└── useStoreBranding.ts      <-- Reactive Composable & Theme Token Injector
public/
└── brands/                  <-- Brand Assets Directory
    └── pidan-khmer-silk/
        └── logo.png         <-- Brand Logo Asset
```

### Why Code-Managed Configuration?
1. **Zero Cashier Tampering:** Cashiers and staff cannot accidentally misconfigure official tax IDs, legal addresses, or bank QR codes during checkout.
2. **Deterministic Multi-Environment Deployments:** Staging, production, and white-labeled client instances use version-controlled configurations matching their exact brand guidelines.
3. **Instant Global Theme Propagation:** Changing a brand color or logo in `store.config.ts` dynamically updates the sidebar, login screens, POS header, A5 invoices, and 80mm thermal receipts across light and dark modes.

---

## 2. Master Configuration Schema (`config/store.config.ts`)

The configuration file is written in TypeScript and exports the `storeConfig` object adhering to the `MasterStoreConfig` interface.

```typescript
export interface StoreIdentity {
  id: string              // Unique slug, e.g., 'pidan-khmer-silk'
  nameEn: string          // Official English name, e.g., 'PIDAN KHMER SILK'
  nameKm: string          // Official Khmer name, e.g., 'ពិដានសូត្រខ្មែរ'
  nameZh?: string         // Optional Chinese name
  tagline?: string        // Optional marketing tagline
  logo: string            // Absolute path in /public, e.g., '/brands/pidan-khmer-silk/logo.png'
  favicon?: string
}

export interface StoreContact {
  addressKm: string       // Official Khmer physical address
  addressEn?: string      // Optional English address (leave undefined if no official English translation)
  phone: string           // Primary customer & invoice phone number, e.g., '089616363'
  email?: string          // Optional official email
  website?: string        // Optional website URL
  telegram?: string       // Optional Telegram handle
  taxId?: string          // Optional VAT / TIN number
}

export interface StoreTheme {
  primary: string             // Primary brand color, e.g., Royal Crimson '#7A1A24'
  primaryHover: string        // Darker shade for button hover states
  accent: string              // Secondary accent, e.g., Temple Gold '#C5A059'
  primaryForeground: string   // Text color on primary buttons (e.g., '#FFFFFF')
  focusRing: string           // Tailwind focus ring color
  background: string          // Light mode app canvas
  surface: string             // Light mode card surface
  textPrimary: string         // Light mode primary typography
  textSecondary: string       // Light mode secondary typography
  borderDefault: string       // Light mode border color
  darkBackground: string      // Dark mode canvas
  darkSurface: string         // Dark mode card surface
  darkTextPrimary: string     // Dark mode typography
  darkTextSecondary: string   // Dark mode muted text
  darkBorderDefault: string   // Dark mode border color
}

export interface StoreInvoiceConfig {
  showSellerSignature: boolean
  showBuyerSignature: boolean
  defaultCurrency: 'USD' | 'KHR'
  exchangeRateKHR: number     // Default KHR exchange rate per 1 USD (e.g., 4050)
  barcodeType: 'code128' | 'qr' | 'both'
  notes?: string              // Invoice footer thank you note
  returnPolicyKm?: string     // Policy note in Khmer
  paymentQrCodes?: PaymentQrAsset[] // Verified static QR image assets only
}
```

---

## 3. How to Rebrand the System for a New Store (Step-by-Step)

Follow this 3-step procedure to rebrand the entire application:

### Step 1: Add Brand Assets
Create a new folder in `public/brands/<store-slug>/` and place your transparent PNG or SVG logo:
```bash
public/brands/le-boutique-paris/logo.png
```

### Step 2: Update `config/store.config.ts`
Edit `config/store.config.ts` with the new boutique identity:

```typescript
import type { MasterStoreConfig } from './store.config'

export const storeConfig: MasterStoreConfig = {
  identity: {
    id: 'le-boutique-paris',
    nameEn: 'LE BOUTIQUE PARIS',
    nameKm: 'ឡឺ ប៊ូទិក ប៉ារីស',
    logo: '/brands/le-boutique-paris/logo.png'
  },
  contact: {
    addressKm: 'ផ្ទះលេខ 45 មហាវិថីព្រះនរោត្តម សង្កាត់ជ័យជំនះ ខណ្ឌដូនពេញ រាជធានីភ្នំពេញ',
    phone: '012345678'
  },
  theme: {
    primary: '#1E3A8A',          // Deep Indigo
    primaryHover: '#172554',
    accent: '#D97706',           // Warm Amber
    primaryForeground: '#FFFFFF',
    focusRing: '#3B82F6',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    textPrimary: '#0F172A',
    textSecondary: '#64748B',
    borderDefault: '#E2E8F0',
    darkBackground: '#0B0F19',
    darkSurface: '#131B2E',
    darkTextPrimary: '#F8FAFC',
    darkTextSecondary: '#94A3B8',
    darkBorderDefault: '#1E293B'
  },
  invoice: {
    showSellerSignature: true,
    showBuyerSignature: true,
    defaultCurrency: 'USD',
    exchangeRateKHR: 4050,
    barcodeType: 'code128',
    notes: 'Thank you for your business! / សូមអរគុណ!',
    paymentQrCodes: [] // Only add verified images here
  },
  localization: {
    defaultLocale: 'en',
    supportedLocales: ['en', 'km', 'zh']
  }
}
```

### Step 3: Rebuild the Application
```bash
npm run build
```
Done! The whole product is now rebranded with new logos, colors, invoice headers, and contact details.

---

## 4. Payment QR Security Protocol (Strict Policy)

> [!CAUTION]
> **Zero Unverified Banking URL / Payload Generation:**
> The POS frontend **must never** attempt to synthesize unverified bank URLs or proprietary payment payloads (e.g. `https://link.payway.com.kh/aba?id=...` or custom deep-links) from raw account numbers. Unverified QR payloads risk customer loss-of-funds or banking app rejections.

To safely display banking QR codes on invoices:
1. Obtain the **official, verified static KHQR or bank QR image** from the merchant's financial institution.
2. Place the verified image file into `public/brands/<store-id>/qr/`.
3. Configure it in `config/store.config.ts`:
   ```typescript
   paymentQrCodes: [
     {
       bankName: 'ABA Bank',
       accountNumber: '168 388 886',
       accountName: 'PIDAN KHMER SILK',
       currency: 'USD',
       qrImageUrl: '/brands/pidan-khmer-silk/qr/aba-usd.png',
       isVerified: true
     }
   ]
   ```
4. If no verified QR asset is supplied, leave `paymentQrCodes: []`. The A5 invoice gracefully omits the QR box without leaving awkward empty gaps.

---

## 5. UI Integration Map

The following components and pages consume `useStoreBranding()`:

| Component / File | Bound Brand Properties | Role |
| :--- | :--- | :--- |
| `components/invoice/A5Invoice.vue` | `storeNameEn`, `storeNameKm`, `storeAddress`, `storePhone`, `storeLogo`, `invoiceConfig` | Official A5 standalone print document |
| `components/pos/PosPrintEngine.vue` | `storeNameEn`, `storeNameKm`, `storeAddress`, `storePhone`, `storeLogo` | 80mm thermal receipt engine |
| `components/pos/PosTenderModal.vue` | `storeNameEn`, `storeNameKm`, `storeAddress`, `storePhone`, `storeLogo` | Live tender checkout preview (A5 & 80mm) |
| `components/pos/PosReceiptModal.vue` | `storeNameEn`, `storeNameKm`, `storeAddress`, `storePhone` | Post-sale completion modal & print trigger |
| `components/AppSidebar.vue` | `storeNameEn`, `storeNameKm`, `storeLogo` | Navigation sidebar brand emblem & title |
| `pages/auth/login.vue` | `storeNameEn`, `storeNameKm`, `storeLogo` | Staff authentication screen |
| `pages/auth/register.vue` | `storeNameEn`, `storeNameKm` | Staff onboarding screen |
| `pages/sales/detail.vue` | `storeNameEn`, `storeNameKm`, `storeAddress`, `storePhone` | Sales ledger invoice breakdown |
| `pages/print/invoice.vue` | All brand tokens via `A5Invoice.vue` | Dedicated isolated print route |

---

## 6. Verification Checklist for Developers

When onboarding a new store, verify the following:
- [ ] Brand logo renders cleanly without pixelation or aspect ratio distortion in `A5Invoice.vue`.
- [ ] Khmer and English names display without truncation in `AppSidebar.vue` (both expanded and rail mode).
- [ ] Phone number matches the client's official customer line.
- [ ] Physical address in Khmer accurately displays on printed documents.
- [ ] Light and dark mode colors adapt cleanly according to the defined theme tokens.
- [ ] Exporting an invoice via `/print/invoice` produces an isolated 1-page A5 document.
