import { computed, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useColorMode } from '#imports'
import { storeConfig, type MasterStoreConfig } from '~/config/store.config'

export function useStoreBranding() {
  const i18n = useI18n()
  const colorMode = useColorMode()

  // Localized store name based on active app language
  const storeName = computed(() => {
    const locale = i18n?.locale?.value || storeConfig.localization.defaultLocale
    if (locale === 'km') {
      return storeConfig.identity.nameKm || storeConfig.identity.nameEn
    }
    if (locale === 'zh' && storeConfig.identity.nameZh) {
      return storeConfig.identity.nameZh
    }
    return storeConfig.identity.nameEn
  })

  // Localized address based on active language
  const storeAddress = computed(() => {
    const locale = i18n?.locale?.value || storeConfig.localization.defaultLocale
    if (locale === 'en' && storeConfig.contact.addressEn) {
      return storeConfig.contact.addressEn
    }
    return storeConfig.contact.addressKm
  })

  const storePhone = computed(() => storeConfig.contact.phone)
  const storeLogo = computed(() => storeConfig.identity.logo)
  const isDarkMode = computed(() => colorMode.value === 'dark')

  // Apply CSS custom properties to document root for dynamic theme propagation
  const applyThemeTokens = () => {
    if (!import.meta.client) return
    const root = document.documentElement
    const theme = storeConfig.theme
    const isDark = colorMode.value === 'dark'

    root.style.setProperty('--brand-primary', theme.primary)
    root.style.setProperty('--brand-accent', theme.accent)
    root.style.setProperty('--brand-primary-foreground', theme.primaryForeground)
    root.style.setProperty('--focus-ring', theme.focusRing)

    if (isDark) {
      root.style.setProperty('--app-background', theme.darkBackground)
      root.style.setProperty('--app-surface', theme.darkSurface)
      root.style.setProperty('--text-primary', theme.darkTextPrimary)
      root.style.setProperty('--text-secondary', theme.darkTextSecondary)
      root.style.setProperty('--border-default', theme.darkBorderDefault)
    } else {
      root.style.setProperty('--app-background', theme.background)
      root.style.setProperty('--app-surface', theme.surface)
      root.style.setProperty('--text-primary', theme.textPrimary)
      root.style.setProperty('--text-secondary', theme.textSecondary)
      root.style.setProperty('--border-default', theme.borderDefault)
    }
  }

  // Automatically sync theme tokens on client mount and color mode changes
  if (import.meta.client) {
    watchEffect(() => {
      applyThemeTokens()
    })
  }

  return {
    storeConfig,
    storeName,
    storeNameEn: computed(() => storeConfig.identity.nameEn),
    storeNameKm: computed(() => storeConfig.identity.nameKm),
    storeAddress,
    storePhone,
    storeLogo,
    theme: computed(() => storeConfig.theme),
    invoiceConfig: computed(() => storeConfig.invoice),
    isDarkMode,
    applyThemeTokens
  }
}
