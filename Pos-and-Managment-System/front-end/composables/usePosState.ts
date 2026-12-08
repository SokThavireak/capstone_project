import { watch } from 'vue'
import { storeConfig } from '~/config/store.config'

// Simple debounce helper — avoids @vueuse/core dependency
const debounce = <T extends (...args: any[]) => any>(fn: T, delay: number): T => {
  let timer: ReturnType<typeof setTimeout> | null = null
  return ((...args: any[]) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }) as T
}

export interface Unit {
  id: number
  name: string
  code: string
  base_unit?: number | null
}

export interface Category {
  id: number
  code: string
  name: string
  status: string
  parent_id?: number | null
}

export interface ColorItem {
  id: number
  name: string
  code: string
}

export interface Product {
  id: number
  name: string
  price: number
  cost: number
  unit: string
  code: string
  colorName: string
  colorCode: string
  image: string
  isPinned: boolean
  stock: number
  alert_quantity: number
  category_id?: number
  is_service?: number
  barcode_type_id?: number
  color_id?: number | null
  purchase_unit?: number
  sale_unit?: number
}

export type DiscountType = 'percent' | 'fixed'

export interface SaleItem {
  id: number
  product_id?: number
  product_code?: string
  name: string
  price: number
  quantity: number
  discount?: number
  discountType?: DiscountType  // 'percent' (default) or 'fixed' dollar amount
  unit: string
  colorName?: string
  colorCode?: string
  image?: string
  returned_quantity?: number
}

export interface SaleRecord {
  id: number | string
  reference_no?: string
  date: string
  createdAt?: string          // ISO 8601 timestamp (preferred over date string)
  time?: string
  items: SaleItem[]
  total: number
  totalKHR?: number
  subtotal: number
  itemDiscounts: number
  globalDiscount: number
  globalDiscountType?: DiscountType  // 'percent' (default) or 'fixed' dollar amount
  sale_status_id?: number
  sale_status?: string
  payment_status_id?: number
  payment_status?: string
  payment_method_id?: number
  payment_method?: string
  customer_name: string
  customer_phone: string
  created_by?: string
  grand_total?: number
  cash_tendered_usd?: number
  cash_tendered_khr?: number
  change_usd?: number
  change_khr?: number
  returned_total?: number
}

export interface Adjustment {
  id: number
  reference_no: string
  date: string
  product_id: number
  product_name: string
  product_code: string
  type: 'addition' | 'damage' | 'loss'
  quantity: number
  unit: string
  note?: string
  created_by: string
}

export interface SystemUser {
  id: number
  group_id: number
  name: string
  username: string
  email: string
  phone: string
  status_id: number
}

export interface SystemGroup {
  id: number
  name: string
  description: string
  status: number
}

export interface ActivityLog {
  id: number
  user_name: string
  action: string
  description: string
  created_at: string
}

// Default Seeds - Pidan Khmer Silk authentic catalog
const defaultUnits: Unit[] = [
  { id: 1, name: 'Meter', code: 'm' },
  { id: 2, name: 'Kben', code: 'kben' },
  { id: 3, name: 'Piece', code: 'pcs' },
  { id: 4, name: 'Roll', code: 'roll' }
]

const defaultCategories: Category[] = [
  { id: 1, code: 'CAT-HOL', name: 'Ikat & Hol Silk', status: 'Active' },
  { id: 2, code: 'CAT-PIDAN', name: 'Pidan Sacred Silk', status: 'Active' },
  { id: 3, code: 'CAT-PHAMUNG', name: 'Phamung Brocade', status: 'Active' },
  { id: 4, code: 'CAT-RAW', name: 'Raw & Organza', status: 'Active' },
  { id: 5, code: 'CAT-SRV', name: 'Tailoring Services', status: 'Active' }
]

const defaultColors: ColorItem[] = [
  { id: 1, name: 'Gold', code: '#E5A93C' },
  { id: 2, name: 'Crimson', code: '#8B1E2B' },
  { id: 3, name: 'Natural Ecru', code: '#F4EDE0' },
  { id: 4, name: 'Emerald', code: '#0F6B42' },
  { id: 5, name: 'Royal Indigo', code: '#1E2B58' },
  { id: 6, name: 'Pure Ivory', code: '#FAF7F2' },
  { id: 7, name: 'Charcoal', code: '#2C282C' }
]

const defaultProducts: Product[] = [
  {
    id: 101,
    name: 'Golden Pidan Silk / ពិដានសូត្រមាស',
    code: 'PK-001',
    price: 45.00,
    cost: 25.00,
    unit: 'm',
    category_id: 2,
    colorName: 'Gold',
    colorCode: '#E5A93C',
    color_id: 1,
    image: '',
    isPinned: true,
    stock: 45.5,
    alert_quantity: 10,
    sale_unit: 1
  },
  {
    id: 102,
    name: 'Ikat Hol Silk Crimson / ហូលសូត្រប្រណិត',
    code: 'PK-002',
    price: 38.00,
    cost: 20.00,
    unit: 'm',
    category_id: 1,
    colorName: 'Crimson',
    colorCode: '#8B1E2B',
    color_id: 2,
    image: '',
    isPinned: true,
    stock: 32.0,
    alert_quantity: 8,
    sale_unit: 1
  },
  {
    id: 103,
    name: 'Wild Raw Silk Ecru / សូត្រឆៅធម្មជាតិ',
    code: 'PK-003',
    price: 24.00,
    cost: 12.00,
    unit: 'm',
    category_id: 4,
    colorName: 'Natural Ecru',
    colorCode: '#F4EDE0',
    color_id: 3,
    image: '',
    isPinned: false,
    stock: 60.0,
    alert_quantity: 15,
    sale_unit: 1
  },
  {
    id: 104,
    name: 'Sampot Chang Kben Emerald / ចងក្បិនសូត្របៃតង',
    code: 'PK-004',
    price: 32.00,
    cost: 18.00,
    unit: 'm',
    category_id: 1,
    colorName: 'Emerald',
    colorCode: '#0F6B42',
    color_id: 4,
    image: '',
    isPinned: false,
    stock: 7.25,
    alert_quantity: 10,
    sale_unit: 1
  },
  {
    id: 105,
    name: 'Phamung Brocade Royal Indigo / ផាមួងសូត្រអំបោះមាស',
    code: 'PK-005',
    price: 42.00,
    cost: 22.00,
    unit: 'm',
    category_id: 3,
    colorName: 'Royal Indigo',
    colorCode: '#1E2B58',
    color_id: 5,
    image: '',
    isPinned: false,
    stock: 28.5,
    alert_quantity: 5,
    sale_unit: 1
  },
  {
    id: 106,
    name: 'Silk Organza Ivory / អ័រប៉ង់ហ្សាសូត្រ',
    code: 'PK-006',
    price: 28.00,
    cost: 14.00,
    unit: 'm',
    category_id: 4,
    colorName: 'Pure Ivory',
    colorCode: '#FAF7F2',
    color_id: 6,
    image: '',
    isPinned: false,
    stock: 18.75,
    alert_quantity: 5,
    sale_unit: 1
  },
  {
    id: 107,
    name: 'Bespoke Tailoring Service / សេវាកាត់ដេរតាមទំហំ',
    code: 'SRV-001',
    price: 25.00,
    cost: 10.00,
    unit: 'pcs',
    category_id: 5,
    colorName: 'Standard',
    colorCode: '#2C282C',
    color_id: 7,
    image: '',
    isPinned: false,
    is_service: 1,
    stock: 999,
    alert_quantity: 0,
    sale_unit: 3
  }
]

export interface StoreSettings {
  nameEn: string
  nameKh: string
  tagline: string
  logo: string
  address: string
  phone: string
  telegram: string
  taxId: string
  footerNote: string
  printFormat: 'a5' | '80mm'
  cashierName?: string
  abaAccount1?: string
  abaName1?: string
  abaAccount2?: string
  abaName2?: string
}

export const defaultStoreSettings: StoreSettings = {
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
  cashierName: 'SEANG Kimpheng',
  exchangeRate: 4050
}

// Initial sales: starts empty; records are added dynamically as transactions are completed
const defaultSales: SaleRecord[] = []
const defaultAdjustments: Adjustment[] = []

const defaultUsers: SystemUser[] = [
  {
    id: 1,
    group_id: 1,
    name: 'Admin User',
    username: 'admin',
    email: 'admin@pidankhmersilk.com',
    phone: '+855 12 345 678',
    status_id: 1
  },
  {
    id: 2,
    group_id: 2,
    name: 'SEANG Kimpheng',
    username: 'kimpheng',
    email: 'kimpheng@pidankhmersilk.com',
    phone: '+855 98 765 432',
    status_id: 1
  }
]

const defaultGroups: SystemGroup[] = [
  {
    id: 1,
    name: 'Super Administrator',
    description: 'Full system management, POS terminal, catalog, and store settings',
    status: 1
  },
  {
    id: 2,
    name: 'Boutique Cashier',
    description: 'POS sales terminal, customer orders, returns, and receipt printing',
    status: 1
  },
  {
    id: 3,
    name: 'Inventory Auditor',
    description: 'Stock adjustments, bolt measurements, fabric receiving and counts',
    status: 1
  }
]

const defaultActivityLogs: ActivityLog[] = [
  {
    id: 1,
    user_name: 'Admin User',
    action: 'SALE_COMPLETED',
    description: 'Completed POS order #PK-00001 ($85.00 via ABA Pay)',
    created_at: 'Today, 10:30 AM'
  },
  {
    id: 2,
    user_name: 'Admin User',
    action: 'ADJUSTMENT',
    description: 'Stock addition: +50.0m Golden Pidan Silk',
    created_at: 'Today, 09:15 AM'
  },
  {
    id: 3,
    user_name: 'Admin User',
    action: 'LOGIN',
    description: 'Cashier session started at Terminal 01',
    created_at: 'Today, 08:30 AM'
  }
]

const getInitialData = <T>(key: string, defaults: T): T => {
  if (import.meta.client) {
    try {
      const saved = localStorage.getItem(`bpas_${key}`)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(defaults)) {
          if (Array.isArray(parsed) && parsed.length > 0) return parsed as T
        } else if (typeof defaults === 'object' && defaults !== null) {
          return { ...defaults, ...parsed } as T
        }
      }
    } catch (e) {
      console.warn(`Failed to parse localStorage for ${key}`, e)
    }
  }
  return defaults
}

export const usePosState = () => {
  // Developer-managed store identity & branding sourced directly from config/store.config.ts
  const storeSettings = useState<StoreSettings>('pos_store_settings', () => ({ ...defaultStoreSettings }))
  const activeCompletedInvoice = useState<any>('pos_active_completed_invoice', () => null)
  const units = useState<Unit[]>('pos_shared_units', () => getInitialData('units', defaultUnits))
  const categories = useState<Category[]>('pos_shared_categories', () => getInitialData('categories', defaultCategories))
  const colors = useState<ColorItem[]>('pos_shared_colors', () => getInitialData('colors', defaultColors))
  const products = useState<Product[]>('pos_shared_products', () => getInitialData('products', defaultProducts))
  const sales = useState<SaleRecord[]>('pos_shared_sales', () => getInitialData('sales', defaultSales))
  const adjustments = useState<Adjustment[]>('pos_shared_adjustments', () => getInitialData('adjustments', defaultAdjustments))
  const users = useState<SystemUser[]>('pos_shared_users', () => getInitialData('users', defaultUsers))
  const groups = useState<SystemGroup[]>('pos_shared_groups', () => getInitialData('groups', defaultGroups))
  const activityLogs = useState<ActivityLog[]>('pos_shared_activity_logs', () => getInitialData('activity_logs', defaultActivityLogs))

  // Global Receipt Code Format preference ('barcode' | 'qr' | 'both')
  const receiptCodeFormat = useState<'barcode' | 'qr' | 'both'>('pos_receipt_code_format', () => {
    if (import.meta.client) {
      const saved = localStorage.getItem('bpas_receipt_code_format')
      if (saved && ['barcode', 'qr', 'both'].includes(saved)) {
        return saved as 'barcode' | 'qr' | 'both'
      }
    }
    return 'both'
  })

  // Persistence Sync
  const persist = (key: string, val: any) => {
    if (import.meta.client) {
      try {
        localStorage.setItem(`bpas_${key}`, JSON.stringify(val))
      } catch (e) {
        console.warn(`Failed to save localStorage for ${key}`, e)
      }
    }
  }

  if (import.meta.client) {
    // Client-side hydration sync: ensure data persisted in localStorage is loaded even after hard page reloads
    const syncFromStorage = (key: string, stateRef: any) => {
      try {
        const saved = localStorage.getItem(`bpas_${key}`)
        if (saved) {
          const parsed = JSON.parse(saved)
          if (Array.isArray(stateRef.value)) {
            if (Array.isArray(parsed) && parsed.length > 0) {
              stateRef.value = parsed
            }
          } else if (typeof stateRef.value === 'object' && stateRef.value !== null) {
            stateRef.value = { ...stateRef.value, ...parsed }
          }
        }
      } catch (e) {
        console.warn(`Failed to sync localStorage for ${key}`, e)
      }
    }

    // Immediately hydrate on first client load
    if (sales.value.length === 0) syncFromStorage('sales', sales)
    if (adjustments.value.length === 0) syncFromStorage('adjustments', adjustments)
    if (activityLogs.value.length === 0) syncFromStorage('activity_logs', activityLogs)
    syncFromStorage('products', products)
    syncFromStorage('categories', categories)
    syncFromStorage('units', units)
    syncFromStorage('colors', colors)
    syncFromStorage('users', users)
    syncFromStorage('groups', groups)
    // Purge obsolete runtime store branding from localStorage to prevent stale overrides
    try {
      localStorage.removeItem('bpas_store_settings')
      localStorage.removeItem('bpas_storeSettings')
    } catch (e) {}

    // Debounced watchers — reduces GC pressure on low-end tablets (300ms window)
    watch(units, debounce((v) => persist('units', v), 300), { deep: true })
    watch(categories, debounce((v) => persist('categories', v), 300), { deep: true })
    watch(colors, debounce((v) => persist('colors', v), 300), { deep: true })
    watch(products, debounce((v) => persist('products', v), 300), { deep: true })
    watch(sales, debounce((v) => persist('sales', v), 300), { deep: true })
    watch(adjustments, debounce((v) => persist('adjustments', v), 300), { deep: true })
    watch(users, debounce((v) => persist('users', v), 300), { deep: true })
    watch(groups, debounce((v) => persist('groups', v), 300), { deep: true })
    watch(activityLogs, debounce((v) => persist('activity_logs', v), 300), { deep: true })
    watch(receiptCodeFormat, (v) => {
      if (import.meta.client) localStorage.setItem('bpas_receipt_code_format', v)
    })
  }

  // Activity Logger
  const logActivity = (action: string, description: string, userName = 'Admin User') => {
    const now = new Date()
    const timeStr = now.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    const newLog: ActivityLog = {
      id: Date.now(),
      action,
      description,
      user_name: userName,
      created_at: timeStr
    }
    activityLogs.value.unshift(newLog)
    persist('activity_logs', activityLogs.value)
  }

  // Clear all data utility
  const clearAllData = () => {
    units.value = []
    categories.value = []
    colors.value = []
    products.value = []
    sales.value = []
    adjustments.value = []
    users.value = []
    groups.value = []
    activityLogs.value = []
    if (import.meta.client) {
      ['units', 'categories', 'colors', 'products', 'sales', 'adjustments', 'users', 'groups', 'activity_logs'].forEach(k => {
        localStorage.removeItem(`bpas_${k}`)
      })
      localStorage.setItem('bpas_clean_reset_done', 'yes')
    }
  }

  // Unit Methods
  const addUnit = (unit: Unit) => {
    units.value.push(unit)
    persist('units', units.value)
  }

  const updateUnit = (id: number, updated: Partial<Unit>): boolean => {
    const idx = units.value.findIndex(u => u.id === Number(id))
    if (idx !== -1) {
      units.value[idx] = { ...units.value[idx], ...updated }
      persist('units', units.value)
      return true
    }
    return false
  }

  const deleteUnit = (unitId: number) => {
    units.value = units.value.filter(u => u.id !== Number(unitId))
    persist('units', units.value)
  }

  // Category Methods
  const addCategory = (category: Category) => {
    categories.value.push(category)
    persist('categories', categories.value)
  }

  const updateCategory = (id: number, updated: Partial<Category>): boolean => {
    const idx = categories.value.findIndex(c => c.id === Number(id))
    if (idx !== -1) {
      categories.value[idx] = { ...categories.value[idx], ...updated }
      persist('categories', categories.value)
      return true
    }
    return false
  }

  const deleteCategory = (categoryId: number) => {
    categories.value = categories.value.filter(c => c.id !== Number(categoryId))
    persist('categories', categories.value)
  }

  // Color Methods
  const addColor = (color: ColorItem) => {
    colors.value.push(color)
    persist('colors', colors.value)
  }

  const updateColor = (id: number, updated: Partial<ColorItem>): boolean => {
    const idx = colors.value.findIndex(c => c.id === Number(id))
    if (idx !== -1) {
      colors.value[idx] = { ...colors.value[idx], ...updated }
      persist('colors', colors.value)
      return true
    }
    return false
  }

  const deleteColor = (colorId: number) => {
    colors.value = colors.value.filter(c => c.id !== Number(colorId))
    persist('colors', colors.value)
  }

  // Product Methods
  const addProduct = (product: Product) => {
    products.value.push(product)
    persist('products', products.value)
    logActivity('CREATE_PRODUCT', `Added new fabric/service: ${product.name} (${product.code})`)
  }

  const updateProduct = (id: number, updated: Partial<Product>): boolean => {
    const idx = products.value.findIndex(p => p.id === Number(id))
    if (idx !== -1) {
      products.value[idx] = { ...products.value[idx], ...updated }
      persist('products', products.value)
      logActivity('UPDATE_PRODUCT', `Updated specifications for ${products.value[idx].name} (${products.value[idx].code})`)
      return true
    }
    return false
  }

  const deleteProduct = (productId: number) => {
    const p = products.value.find(prod => prod.id === Number(productId))
    const name = p ? p.name : `#${productId}`
    products.value = products.value.filter(prod => prod.id !== Number(productId))
    persist('products', products.value)
    logActivity('DELETE_PRODUCT', `Removed ${name} from inventory catalog`)
  }

  const decrementStock = (cartItems: { id: number; quantity: number }[]) => {
    cartItems.forEach(cartItem => {
      const product = products.value.find(p => p.id === cartItem.id)
      if (product && !product.is_service) {
        product.stock = Math.max(0, Math.round((product.stock - cartItem.quantity) * 100) / 100)
      }
    })
    persist('products', products.value)
  }

  const restockProducts = (items: { id: number; quantity: number }[]) => {
    items.forEach(item => {
      const product = products.value.find(p => p.id === item.id)
      if (product && !product.is_service) {
        product.stock = Math.round((product.stock + item.quantity) * 100) / 100
      }
    })
    persist('products', products.value)
  }

  // Sales Methods
  const addSale = (sale: SaleRecord) => {
    sales.value.unshift(sale)
    persist('sales', sales.value)
    logActivity('SALE_COMPLETED', `Completed invoice #${sale.reference_no} ($${Number(sale.grand_total ?? sale.total).toFixed(2)}) for ${sale.customer_name || 'Walk-in'}`, sale.created_by || 'Admin User')
  }

  const updateSale = (id: number | string, updated: Partial<SaleRecord>): boolean => {
    const idx = sales.value.findIndex(s => String(s.id) === String(id))
    if (idx !== -1) {
      sales.value[idx] = { ...sales.value[idx], ...updated }
      persist('sales', sales.value)
      logActivity('SALE_UPDATE', `Updated status of invoice #${sales.value[idx].reference_no} to ${updated.sale_status || sales.value[idx].sale_status}`)
      return true
    }
    return false
  }

  const processSaleReturn = (
    saleId: number | string,
    returnedItems: { itemId: number; productId?: number; quantity: number; refundAmount: number }[]
  ) => {
    const sale = sales.value.find(s => String(s.id) === String(saleId))
    if (!sale) return false

    // 1. Restock returned items to product catalog
    returnedItems.forEach(ret => {
      if (ret.productId) {
        const product = products.value.find(p => p.id === ret.productId)
        if (product && !product.is_service) {
          product.stock = Math.round((product.stock + ret.quantity) * 100) / 100
        }
      }

      // Mark item returned in the sale
      const saleItem = sale.items.find(i => i.id === ret.itemId)
      if (saleItem) {
        saleItem.returned_quantity = (saleItem.returned_quantity || 0) + ret.quantity
      }
    })

    // 2. Calculate total refund
    const totalRefund = returnedItems.reduce((sum, r) => sum + r.refundAmount, 0)
    sale.returned_total = (sale.returned_total || 0) + totalRefund

    // FIX: Subtract refund from sale.total & grand_total so dashboards don't over-count revenue
    sale.total = Math.max(0, Math.round((sale.total - totalRefund) * 100) / 100)
    if (sale.grand_total !== undefined) {
      sale.grand_total = Math.max(0, Math.round(((sale.grand_total || 0) - totalRefund) * 100) / 100)
    }

    // 3. Check if all items are fully returned
    const totalOriginalQty = sale.items.reduce((sum, i) => sum + i.quantity, 0)
    const totalReturnedQty = sale.items.reduce((sum, i) => sum + (i.returned_quantity || 0), 0)

    if (totalReturnedQty >= totalOriginalQty) {
      sale.sale_status = 'Returned (Full)'
      sale.payment_status = 'Refunded'
    } else {
      sale.sale_status = 'Returned (Partial)'
      sale.payment_status = 'Partially Refunded'
    }

    persist('sales', sales.value)
    persist('products', products.value)
    logActivity('SALE_RETURN', `Processed refund of $${totalRefund.toFixed(2)} on invoice #${sale.reference_no}`)

    return true
  }

  // Stock Adjustments Methods
  const addAdjustment = (adjustment: Adjustment) => {
    adjustments.value.unshift(adjustment)

    // Adjust product stock immediately
    const product = products.value.find(p => p.id === adjustment.product_id)
    if (product && !product.is_service) {
      if (adjustment.type === 'addition') {
        product.stock = Math.round((product.stock + adjustment.quantity) * 100) / 100
      } else {
        // damage or loss
        product.stock = Math.max(0, Math.round((product.stock - adjustment.quantity) * 100) / 100)
      }
    }
    persist('adjustments', adjustments.value)
    persist('products', products.value)
    logActivity('ADJUSTMENT', `Stock ${adjustment.type}: ${adjustment.type === 'addition' ? '+' : '-'}${adjustment.quantity}${adjustment.unit} on ${adjustment.product_name} (${adjustment.reference_no})`, adjustment.created_by)
  }

  const deleteAdjustment = (id: number) => {
    // FIX: Reverse the stock mutation before deleting the record
    const adj = adjustments.value.find(a => a.id === Number(id))
    if (adj) {
      const product = products.value.find(p => p.id === adj.product_id)
      if (product && !product.is_service) {
        if (adj.type === 'addition') {
          // Reverse addition: subtract back
          product.stock = Math.max(0, Math.round((product.stock - adj.quantity) * 100) / 100)
        } else {
          // Reverse damage/loss: add back
          product.stock = Math.round((product.stock + adj.quantity) * 100) / 100
        }
      }
    }
    adjustments.value = adjustments.value.filter(a => a.id !== Number(id))
    persist('adjustments', adjustments.value)
    persist('products', products.value)
  }

  // User Methods
  const addUser = (user: SystemUser) => {
    users.value.push(user)
    persist('users', users.value)
    logActivity('CREATE_USER', `Created staff account for ${user.name} (@${user.username})`)
  }

  const updateUser = (id: number, updated: Partial<SystemUser>): boolean => {
    const idx = users.value.findIndex(u => u.id === Number(id))
    if (idx !== -1) {
      users.value[idx] = { ...users.value[idx], ...updated }
      persist('users', users.value)
      logActivity('UPDATE_USER', `Updated staff profile for ${users.value[idx].name}`)
      return true
    }
    return false
  }

  const deleteUser = (id: number) => {
    const u = users.value.find(user => user.id === Number(id))
    users.value = users.value.filter(user => user.id !== Number(id))
    persist('users', users.value)
    if (u) logActivity('DELETE_USER', `Removed staff account ${u.name}`)
  }

  // Group Methods
  const addGroup = (group: SystemGroup) => {
    groups.value.push(group)
    persist('groups', groups.value)
  }

  const updateGroup = (id: number, updated: Partial<SystemGroup>): boolean => {
    const idx = groups.value.findIndex(g => g.id === Number(id))
    if (idx !== -1) {
      groups.value[idx] = { ...groups.value[idx], ...updated }
      persist('groups', groups.value)
      return true
    }
    return false
  }

  const deleteGroup = (id: number) => {
    groups.value = groups.value.filter(g => g.id !== Number(id))
    persist('groups', groups.value)
  }

  return {
    storeSettings,
    activeCompletedInvoice,
    units,
    categories,
    colors,
    products,
    sales,
    adjustments,
    users,
    groups,
    activityLogs,
    logActivity,
    addUnit,
    updateUnit,
    deleteUnit,
    addCategory,
    updateCategory,
    deleteCategory,
    addColor,
    updateColor,
    deleteColor,
    addProduct,
    updateProduct,
    deleteProduct,
    decrementStock,
    restockProducts,
    addSale,
    updateSale,
    processSaleReturn,
    addAdjustment,
    deleteAdjustment,
    addUser,
    updateUser,
    deleteUser,
    addGroup,
    updateGroup,
    deleteGroup,
    clearAllData,
    receiptCodeFormat
  }
}
