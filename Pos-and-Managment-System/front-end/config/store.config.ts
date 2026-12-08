/**
 * Master Store Information & Visual Branding Configuration
 * 
 * Single source of truth for developer-managed store identity,
 * visual theme, physical contact details, invoice formatting, and localization.
 * 
 * Rebranding instructions:
 * To configure this application for a different boutique or retail store,
 * modify the values in this file, place your brand logo asset in
 * `/public/brands/<store-id>/`, and rebuild the application.
 */

export interface StoreIdentityConfig {
  id: string
  nameEn: string
  nameKm: string
  nameZh: string | null
  tagline: string | null
  businessType: string
  logo: string
  compactLogo?: string
  favicon: string
}

export interface StoreContactConfig {
  phone: string
  addressKm: string
  addressEn: string | null
  email: string | null
  website: string | null
  telegram: string | null
  taxId: string | null
}

export interface StoreThemeConfig {
  primary: string
  accent: string
  primaryForeground: string
  background: string
  surface: string
  textPrimary: string
  textSecondary: string
  borderDefault: string
  focusRing: string
  // Dark mode tokens
  darkBackground: string
  darkSurface: string
  darkTextPrimary: string
  darkTextSecondary: string
  darkBorderDefault: string
}

export interface PaymentQrItem {
  id: string
  labelKm: string
  labelEn: string
  accountNumber: string
  accountName: string
  provider: string
  qrAssetUrl?: string
  isVerified: boolean
}

export interface StoreInvoiceBrandingConfig {
  defaultFormat: 'A5' | '80mm'
  paperSize: 'A5' | '80mm'
  margins: {
    top: string
    right: string
    bottom: string
    left: string
  }
  showBuyerSignature: boolean
  showSellerSignature: boolean
  footerNote: string | null
  paymentQrCodes: PaymentQrItem[]
}

export interface StoreLocalizationConfig {
  defaultLocale: 'en' | 'km' | 'zh'
  supportedLocales: string[]
}

export interface MasterStoreConfig {
  identity: StoreIdentityConfig
  contact: StoreContactConfig
  theme: StoreThemeConfig
  invoice: StoreInvoiceBrandingConfig
  localization: StoreLocalizationConfig
}

export const storeConfig: MasterStoreConfig = {
  identity: {
    id: 'pidan-khmer-silk',
    nameEn: 'PIDAN KHMER SILK',
    nameKm: 'ពិដានសូត្រខ្មែរ',
    nameZh: null,
    tagline: null,
    businessType: 'Boutique Khmer Silk & Haute Textiles',
    logo: '/brands/pidan-khmer-silk/logo.png',
    favicon: '/favicon.ico'
  },

  contact: {
    phone: '089616363',
    addressKm: 'បុរីវិមានភ្នំពេញ អគារ215D ជាន់ទី1 ផ្លូវ777 ភូមិខ1 សង្កាត់ច្រាំងចំរេះទី1 ខណ្ឌឫស្សីកែវ រាជធានីភ្នំពេញ.',
    addressEn: null, // Strict: No invented translation without approved source
    email: null,
    website: null,
    telegram: null,
    taxId: null
  },

  theme: {
    primary: '#8B263E', // Atelier Ruby / Burgundy
    accent: '#C5A059', // Atelier Champagne Gold
    primaryForeground: '#FFFFFF',
    background: '#F6F3EE',
    surface: '#FFFFFF',
    textPrimary: '#1C1917',
    textSecondary: '#78716C',
    borderDefault: '#E7E5E4',
    focusRing: '#C5A059',
    darkBackground: '#121013',
    darkSurface: '#1C181C',
    darkTextPrimary: '#F5F5F4',
    darkTextSecondary: '#A8A29E',
    darkBorderDefault: '#2E272F'
  },

  invoice: {
    defaultFormat: 'A5',
    paperSize: 'A5',
    margins: {
      top: '5mm',
      right: '6mm',
      bottom: '5mm',
      left: '6mm'
    },
    showBuyerSignature: true,
    showSellerSignature: true,
    footerNote: null,
    paymentQrCodes: [
      // Approved payment QR codes will be listed here when verified merchant assets are provided.
      // Strict security: No unverified QR codes or arbitrary URLs constructed from account numbers.
    ]
  },

  localization: {
    defaultLocale: 'en',
    supportedLocales: ['en', 'km', 'zh']
  }
}
