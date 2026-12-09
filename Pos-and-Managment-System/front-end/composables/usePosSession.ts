import { storeConfig } from '~/config/store.config'
import type {
  ActivityLog, Adjustment, Category, ColorItem, Product, SaleRecord, StoreSettings, SystemGroup, SystemUser, Unit
} from './usePosState'

const defaultStoreSettings: StoreSettings = {
  nameEn: storeConfig.identity.nameEn,
  nameKh: storeConfig.identity.nameKm,
  tagline: storeConfig.identity.tagline,
  logo: storeConfig.identity.logo,
  address: storeConfig.contact.addressKm,
  phone: storeConfig.contact.phone,
  telegram: storeConfig.contact.telegram,
  taxId: storeConfig.contact.taxId,
  footerNote: storeConfig.invoice.footerNote,
  printFormat: (storeConfig.invoice.defaultFormat.toLowerCase() as 'a5' | '80mm') || 'a5',
  cashierName: 'Staff',
  exchangeRate: 4100
}

export const usePosSession = () => {
  const sessionGeneration = useState('pos_session_generation', () => 0)
  const storeSettings = useState<StoreSettings>('pos_store_settings', () => ({ ...defaultStoreSettings }))
  const activeCompletedInvoice = useState<any>('pos_active_completed_invoice', () => null)
  const currentUser = useState<SystemUser | null>('pos_current_user', () => null)
  const isLoading = useState<boolean>('pos_is_loading', () => false)

  const units = useState<Unit[]>('pos_shared_units', () => [])
  const categories = useState<Category[]>('pos_shared_categories', () => [])
  const colors = useState<ColorItem[]>('pos_shared_colors', () => [])
  const products = useState<Product[]>('pos_shared_products', () => [])
  const sales = useState<SaleRecord[]>('pos_shared_sales', () => [])
  const adjustments = useState<Adjustment[]>('pos_shared_adjustments', () => [])
  const users = useState<SystemUser[]>('pos_shared_users', () => [])
  const groups = useState<SystemGroup[]>('pos_shared_groups', () => [])
  const activityLogs = useState<ActivityLog[]>('pos_shared_activity_logs', () => [])

  function clearSessionData() {
    sessionGeneration.value++
    currentUser.value = null
    units.value = []
    categories.value = []
    colors.value = []
    products.value = []
    users.value = []
    groups.value = []
    activityLogs.value = []
    sales.value = []
    adjustments.value = []
    activeCompletedInvoice.value = null
    storeSettings.value.cashierName = 'Staff'
  }

  return {
    sessionGeneration, clearSessionData, storeSettings, activeCompletedInvoice, currentUser, isLoading,
    units, categories, colors, products, sales, adjustments, users, groups, activityLogs
  }
}
