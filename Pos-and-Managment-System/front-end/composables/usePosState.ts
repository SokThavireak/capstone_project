import { useApi } from './useApi'
import { usePosSession } from './usePosSession'


export interface Unit {
  id: number
  name: string
  code: string
  base_unit?: number | null
  conversion_factor?: number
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
  category_id?: number | null
  is_service?: number
  barcode_type_id?: number | null
  color_id?: number | null
  purchase_unit?: number | null
  sale_unit?: number | null
}

export type DiscountType = 'percent' | 'fixed'

export interface SaleItem {
  id: number
  saleLineId?: number
  product_id?: number
  product_code?: string
  name: string
  price: number
  quantity: number
  discount?: number
  discountType?: DiscountType
  unit: string
  colorName?: string
  colorCode?: string
  image?: string
  returned_quantity?: number
  refunded_amount?: number
  net_line_total?: number
}

export interface SaleRecord {
  id: number | string
  reference_no?: string
  date: string
  createdAt?: string
  time?: string
  items: SaleItem[]
  total: number
  totalKHR?: number
  subtotal: number
  itemDiscounts: number
  globalDiscount: number
  globalDiscountType?: DiscountType
  order_type?: 'direct' | 'tailoring'
  pickup_date?: string | null
  exchange_rate?: number
  sale_status_id?: number
  sale_status?: string
  fulfillment_status?: string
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
  net_total?: number
}

export interface Adjustment {
  id: number
  reference_no: string
  date: string
  product_id: number
  product_name: string
  product_code: string
  type: 'addition' | 'damage' | 'loss' | 'reversal'
  quantity: number
  signed_quantity?: number
  unit: string
  note?: string
  created_by: string
  is_reversed?: boolean
}

export interface SystemUser {
  id: number
  group_id: number
  role?: string
  group_name?: string
  name: string
  username: string
  email: string
  phone: string
  status_id: number
}

export interface SystemGroup {
  id: number
  name: string
  code?: string
  description: string
  status: number
}

export interface ActivityLog {
  id: number
  event_id?: string | null
  actor_id?: number | null
  user_name: string
  actor_role?: string | null
  action: string
  entity_type?: string | null
  entity_id?: string | null
  outcome?: 'success' | 'denied' | 'failed'
  reason_code?: string | null
  request_id?: string | null
  description: string
  metadata?: Record<string, any> | null
  created_at: string
}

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
  exchangeRate: number
  printFormat: 'a5' | '80mm'
  cashierName?: string
  abaAccount1?: string
  abaName1?: string
  abaAccount2?: string
  abaName2?: string
}

export const usePosState = () => {
  const api = useApi()

  const {
    clearSessionData, storeSettings, activeCompletedInvoice, currentUser, isLoading,
    units, categories, colors, products, sales, adjustments, users, groups, activityLogs
  } = usePosSession()

  const receiptCodeFormat = useState<'barcode' | 'qr' | 'both'>('pos_receipt_code_format', () => {
    if (import.meta.client) {
      const saved = localStorage.getItem('bpas_receipt_code_format')
      if (saved && ['barcode', 'qr', 'both'].includes(saved)) {
        return saved as 'barcode' | 'qr' | 'both'
      }
    }
    return 'both'
  })

  if (import.meta.client) {
    watch(receiptCodeFormat, (v) => {
      localStorage.setItem('bpas_receipt_code_format', v)
    })
  }

  // --- Auth ---
  const fetchMe = async () => {
    try {
      const res = await api.get<{ user: SystemUser }>('/auth/me')
      if (currentUser.value?.id !== res.user.id) clearSessionData()
      currentUser.value = res.user
      storeSettings.value.cashierName = res.user.name
      return res.user
    } catch (error) {
      if ((error as { statusCode?: number }).statusCode !== 401) throw error
      return null
    }
  }

  const login = async (username: string, password: string) => {
    const res = await api.post<{ user: SystemUser }>('/auth/login', { username, password })
    clearSessionData()
    currentUser.value = res.user
    storeSettings.value.cashierName = res.user.name
    return res.user
  }

  const register = async (payload: {
    name: string
    username: string
    email: string
    phone?: string
    password: string
  }) => {
    return await api.post<{ message: string }>('/auth/register', payload)
  }

  const logout = async () => {
    await api.post('/auth/logout')
    clearSessionData()
  }

  // --- Data Loaders ---
  const refreshCatalog = async () => {
    isLoading.value = true
    try {
      const [u, c, col, p] = await Promise.all([
        api.get<Unit[]>('/units'),
        api.get<Category[]>('/categories'),
        api.get<ColorItem[]>('/colors'),
        api.get<Product[]>('/products')
      ])
      units.value = u
      categories.value = c
      colors.value = col
      products.value = p
    } finally {
      isLoading.value = false
    }
  }

  const refreshSales = async (params?: { search?: string; status?: string; from?: string; to?: string }) => {
    const qs = new URLSearchParams()
    if (params?.search) qs.set('search', params.search)
    if (params?.status) qs.set('status', params.status)
    if (params?.from) qs.set('from', params.from)
    if (params?.to) qs.set('to', params.to)
    const query = qs.toString() ? `?${qs.toString()}` : ''
    sales.value = await api.get<SaleRecord[]>(`/sales${query}`)
  }

  const refreshAdjustments = async () => {
    adjustments.value = await api.get<Adjustment[]>('/adjustments')
  }

  const refreshUsers = async () => {
    const [u, g] = await Promise.all([
      api.get<SystemUser[]>('/users'),
      api.get<SystemGroup[]>('/groups')
    ])
    users.value = u
    groups.value = g
  }

  const refreshActivityLogs = async (params?: {
    actor?: string
    action?: string
    entityType?: string
    entityId?: string
    outcome?: string
    from?: string
    to?: string
    page?: number
    limit?: number
  }) => {
    const qs = new URLSearchParams()
    if (params?.actor) qs.set('actor', params.actor)
    if (params?.action) qs.set('action', params.action)
    if (params?.entityType) qs.set('entityType', params.entityType)
    if (params?.entityId) qs.set('entityId', params.entityId)
    if (params?.outcome) qs.set('outcome', params.outcome)
    if (params?.from) qs.set('from', params.from)
    if (params?.to) qs.set('to', params.to)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.limit) qs.set('limit', String(params.limit))
    const query = qs.toString() ? `?${qs.toString()}` : ''
    const res = await api.get<{
      items: ActivityLog[]
      total: number
      page: number
      limit: number
      totalPages: number
    }>(`/activity-logs${query}`)
    activityLogs.value = res.items
    return res
  }

  // --- Units ---
  const addUnit = async (unit: Partial<Unit>) => {
    const created = await api.post<Unit>('/units', unit)
    units.value.push(created)
    return created
  }

  const updateUnit = async (id: number, updated: Partial<Unit>) => {
    const saved = await api.put<Unit>(`/units/${id}`, updated)
    const idx = units.value.findIndex((u) => u.id === Number(id))
    if (idx !== -1) units.value[idx] = saved
    return true
  }

  const deleteUnit = async (unitId: number) => {
    await api.del(`/units/${unitId}`)
    units.value = units.value.filter((u) => u.id !== Number(unitId))
  }

  // --- Categories ---
  const addCategory = async (category: Partial<Category>) => {
    const created = await api.post<Category>('/categories', category)
    categories.value.push(created)
    return created
  }

  const updateCategory = async (id: number, updated: Partial<Category>) => {
    const saved = await api.put<Category>(`/categories/${id}`, updated)
    const idx = categories.value.findIndex((c) => c.id === Number(id))
    if (idx !== -1) categories.value[idx] = saved
    return true
  }

  const deleteCategory = async (categoryId: number) => {
    await api.del(`/categories/${categoryId}`)
    categories.value = categories.value.filter((c) => c.id !== Number(categoryId))
  }

  // --- Colors ---
  const addColor = async (color: Partial<ColorItem>) => {
    const created = await api.post<ColorItem>('/colors', color)
    colors.value.push(created)
    return created
  }

  const updateColor = async (id: number, updated: Partial<ColorItem>) => {
    const saved = await api.put<ColorItem>(`/colors/${id}`, updated)
    const idx = colors.value.findIndex((c) => c.id === Number(id))
    if (idx !== -1) colors.value[idx] = saved
    return true
  }

  const deleteColor = async (colorId: number) => {
    await api.del(`/colors/${colorId}`)
    colors.value = colors.value.filter((c) => c.id !== Number(colorId))
  }

  // --- Products ---
  const addProduct = async (product: Partial<Product>) => {
    const created = await api.post<Product>('/products', product)
    products.value.push(created)
    return created
  }

  const updateProduct = async (id: number, updated: Partial<Product>) => {
    const saved = await api.put<Product>(`/products/${id}`, updated)
    const idx = products.value.findIndex((p) => p.id === Number(id))
    if (idx !== -1) products.value[idx] = saved
    return true
  }

  const deleteProduct = async (productId: number) => {
    await api.del(`/products/${productId}`)
    products.value = products.value.filter((prod) => prod.id !== Number(productId))
  }

  // --- Sales & Checkout ---
  const createSale = async (payload: any, idempotencyKey?: string) => {
    const headers: Record<string, string> = {}
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey
    const created = await api.post<SaleRecord>('/sales', payload, headers)
    sales.value = [created, ...sales.value.filter(sale => sale.id !== created.id)]
    return created
  }

  const recordInvoicePrint = (id: number | string) => api.post(`/sales/${encodeURIComponent(id)}/print-request`)

  const fetchSale = (id: number | string) => api.get<SaleRecord>(`/sales/${encodeURIComponent(id)}`)

  const lookupSale = async (ref: string) => {
    return await api.get<SaleRecord>(`/sales/lookup/${encodeURIComponent(ref)}`)
  }

  const updateFulfillment = async (id: number | string, fulfillmentStatus: string) => {
    const updated = await api.patch<SaleRecord>(`/sales/${id}/fulfillment`, {
      fulfillment_status: fulfillmentStatus
    })
    const idx = sales.value.findIndex((s) => String(s.id) === String(id))
    if (idx !== -1) sales.value[idx] = updated
    return updated
  }

  const fetchExchangeRate = async () => {
    const res = await api.get<{ exchange_rate: number }>('/settings/exchange-rate')
    storeSettings.value.exchangeRate = res.exchange_rate
    return res.exchange_rate
  }

  const updateExchangeRate = async (exchangeRate: number) => {
    const res = await api.put<{ exchange_rate: number }>('/settings/exchange-rate', {
      exchange_rate: exchangeRate
    })
    storeSettings.value.exchangeRate = res.exchange_rate
    return res.exchange_rate
  }

  const requestRefund = async (
    saleId: number | string,
    items: { sale_line_id: number; quantity: number }[],
    reason?: string,
    idempotencyKey?: string,
    payoutCurrency?: 'USD' | 'KHR'
  ) => {
    const headers: Record<string, string> = {}
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey
    const body: Record<string, any> = { items, reason }
    if (payoutCurrency) body.payout_currency = payoutCurrency
    return await api.post<any>(`/sales/${saleId}/refund-requests`, body, headers)
  }

  const fetchRefundRequests = async (saleId: number | string) => {
    return await api.get<any[]>(`/sales/${saleId}/refund-requests`)
  }

  const approveRefundRequest = async (reqId: number | string) => {
    return await api.post<any>(`/refund-requests/${reqId}/approve`)
  }

  const rejectRefundRequest = async (reqId: number | string, reason?: string) => {
    return await api.post<any>(`/refund-requests/${reqId}/reject`, { reason })
  }

  const executeRefundRequest = async (reqId: number | string, idempotencyKey: string) => {
    return await api.post<{
      sale: SaleRecord
      return_id: number
      total_refund: number
      payout_currency?: 'USD' | 'KHR'
      payout_amount?: number
      refund_rounding_adjustment?: number
      refund_request: any
    }>(
      `/refund-requests/${reqId}/execute`,
      undefined,
      { 'Idempotency-Key': idempotencyKey }
    )
  }

  const createSaleExchange = async (
    saleId: number | string,
    payload: {
      items: { product_id: number; quantity: number; discount?: number; discountType?: 'percent' | 'fixed' }[]
      reason?: string
      payment_method?: 'cash' | 'khqr' | 'card'
      khqr_confirmed?: boolean
      card_confirmed?: boolean
      expected_additional_usd?: number
      cash_tendered_usd?: number
      cash_tendered_khr?: number
      change_currency?: 'USD' | 'KHR'
      exchange_rate?: number
    },
    idempotencyKey: string
  ) => {
    const res = await api.post<{
      original_sale: SaleRecord
      replacement_sale: SaleRecord
      transferred_payment_usd: number
      additional_payment_usd: number
      cash_refund: number
    }>(
      `/sales/${saleId}/exchange`,
      payload,
      { 'Idempotency-Key': idempotencyKey }
    )
    const idx = sales.value.findIndex((s) => String(s.id) === String(saleId))
    if (idx !== -1 && res.original_sale) sales.value[idx] = res.original_sale
    if (res.replacement_sale && !sales.value.some((s) => s.id === res.replacement_sale.id)) {
      sales.value.unshift(res.replacement_sale)
    }
    return res
  }

  const processSaleReturn = async (
    saleId: number | string,
    returnedItems: { sale_line_id: number; quantity: number }[],
    reason?: string,
    idempotencyKey?: string,
    payoutCurrency?: 'USD' | 'KHR'
  ) => {
    const headers: Record<string, string> = {}
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey
    const body: Record<string, any> = { items: returnedItems, reason }
    if (payoutCurrency) body.payout_currency = payoutCurrency
    const res = await api.post<{
      sale: SaleRecord
      return_id: number
      total_refund: number
      payout_currency?: 'USD' | 'KHR'
      payout_amount?: number
      refund_rounding_adjustment?: number
    }>(
      `/sales/${saleId}/returns`,
      body,
      headers
    )
    const idx = sales.value.findIndex((s) => String(s.id) === String(saleId))
    if (idx !== -1) sales.value[idx] = res.sale
    return res
  }

  // --- Adjustments ---
  const addAdjustment = async (payload: {
    product_id: number
    type: 'addition' | 'damage' | 'loss'
    quantity: number
    note?: string
  }) => {
    const created = await api.post<Adjustment>('/adjustments', payload)
    adjustments.value.unshift(created)
    return created
  }

  const reverseAdjustment = async (id: number) => {
    const reversal = await api.post<Adjustment>(`/adjustments/${id}/reverse`)
    adjustments.value = [reversal, ...adjustments.value.map(adjustment =>
      adjustment.id === id ? { ...adjustment, is_reversed: true } : adjustment
    )]
    return reversal
  }

  // --- Users & Groups ---
  const addUser = async (user: any) => {
    const created = await api.post<SystemUser>('/users', user)
    users.value.push(created)
    return created
  }

  const updateUser = async (id: number, updated: any) => {
    const saved = await api.put<SystemUser>(`/users/${id}`, updated)
    const idx = users.value.findIndex((u) => u.id === Number(id))
    if (idx !== -1) users.value[idx] = saved
    return true
  }

  const deleteUser = async (id: number) => {
    await api.del(`/users/${id}`)
    await refreshUsers()
  }

  const addGroup = async (group: any) => {
    const created = await api.post<SystemGroup>('/groups', group)
    groups.value.push(created)
    return created
  }

  const updateGroup = async (id: number, updated: any) => {
    const saved = await api.put<SystemGroup>(`/groups/${id}`, updated)
    const idx = groups.value.findIndex((g) => g.id === Number(id))
    if (idx !== -1) groups.value[idx] = saved
    return true
  }

  const deleteGroup = async (id: number) => {
    await api.del(`/groups/${id}`)
    groups.value = groups.value.filter(group => group.id !== id)
  }

  const logActivity = async (_action: string, _description: string) => {
    // Activity logs are recorded server-side per write; no-op on client
  }

  return {
    storeSettings,
    activeCompletedInvoice,
    currentUser,
    isLoading,
    units,
    categories,
    colors,
    products,
    sales,
    adjustments,
    users,
    groups,
    activityLogs,
    receiptCodeFormat,
    fetchMe,
    login,
    register,
    logout,
    refreshCatalog,
    refreshSales,
    refreshAdjustments,
    refreshUsers,
    refreshActivityLogs,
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
    createSale,
    lookupSale,
    fetchSale,
    recordInvoicePrint,
    updateFulfillment,
    fetchExchangeRate,
    updateExchangeRate,
    requestRefund,
    fetchRefundRequests,
    approveRefundRequest,
    rejectRefundRequest,
    executeRefundRequest,
    createSaleExchange,
    processSaleReturn,
    addAdjustment,
    reverseAdjustment,
    addUser,
    updateUser,
    deleteUser,
    addGroup,
    updateGroup,
    deleteGroup
  }
}
