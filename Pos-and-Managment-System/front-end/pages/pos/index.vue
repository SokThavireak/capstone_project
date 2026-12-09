<template>
  <div class="h-full flex flex-col bg-atelier-ivory dark:bg-atelier-dark overflow-hidden font-sans select-none">
    
    <!-- TOP BAR: POS HEADER -->
    <PosHeader
      ref="headerRef"
      v-model:search-query="searchQuery"
      :products-count="products.length"
      :exchange-rate="exchangeRate"
      :sales-count="sales.length"
      :staff-name="currentUser?.name"
      @scan="handleScan"
      @toggle-sidebar="toggleSidebar"
      @open-rate-modal="openRateModal"
      @open-history="showHistory = true"
      @open-shortcuts="showShortcutsModal = true"
    />

    <div
      v-if="pendingCheckout"
      class="print:hidden flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-amber-100 dark:bg-amber-950 text-amber-950 dark:text-amber-100 text-sm"
      role="status"
    >
      <span v-if="isProcessing">Saving checkout…</span>
      <span v-else>
        The checkout outcome is unknown. Retry the original
        {{ pendingCheckout.payload.payment_method === 'cash' ? 'cash' : 'KHQR' }}
        checkout for ${{ pendingCheckout.payload.expected_total_usd.toFixed(2) }}.
      </span>
      <button
        v-if="!isProcessing"
        type="button"
        class="rounded-lg bg-amber-900 px-3 py-2 text-xs font-bold text-white cursor-pointer"
        @click="retryCheckout"
      >
        Retry Original Checkout
      </button>
    </div>
    <p v-else-if="orderNotice" role="status" class="print:hidden px-4 py-2 text-xs text-stone-700 dark:text-stone-200">
      {{ orderNotice }}
    </p>

    <!-- Mobile Screen Mode Switcher: Products vs Order Cart -->
    <div class="lg:hidden flex items-center bg-stone-100 dark:bg-atelier-card border-b border-atelier-border dark:border-atelier-borderDark p-1.5 shrink-0 z-20">
      <button 
        type="button"
        @click="activeMobileTab = 'catalog'"
        :class="activeMobileTab === 'catalog' 
          ? 'bg-white dark:bg-atelier-dark text-atelier-red dark:text-atelier-gold font-bold shadow-2xs' 
          : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'"
        class="flex-1 py-1.5 rounded-lg text-xs transition flex items-center justify-center gap-2 cursor-pointer btn-press"
      >
        <span>Silk Catalog</span>
        <span class="text-[10px] px-1.5 py-0.2 rounded-full font-mono" :class="activeMobileTab === 'catalog' ? 'bg-atelier-red/10 text-atelier-red dark:bg-atelier-gold/20 dark:text-atelier-gold' : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'">
          {{ filteredAndSortedProducts.length }}
        </span>
      </button>

      <button 
        type="button"
        @click="activeMobileTab = 'cart'"
        :class="activeMobileTab === 'cart' 
          ? 'bg-white dark:bg-atelier-dark text-atelier-red dark:text-atelier-gold font-bold shadow-2xs' 
          : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'"
        class="flex-1 py-1.5 rounded-lg text-xs transition flex items-center justify-center gap-2 cursor-pointer btn-press"
      >
        <span>Current Order</span>
        <span v-if="cart.length > 0" class="text-[10px] px-1.5 py-0.2 rounded-full bg-atelier-red text-white font-mono font-bold">
          {{ cart.length }}
        </span>
        <span v-if="cartTotal > 0" class="font-bold text-atelier-red dark:text-atelier-gold text-xs tabular-nums">
          ${{ cartTotal.toFixed(2) }}
        </span>
      </button>
    </div>

    <!-- MAIN POS WORKSPACE: 2-COLUMN LUXURY LAYOUT -->
    <div :inert="Boolean(pendingCheckout) || isProcessing" class="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0 print:block relative">
      <!-- LEFT COLUMN: CATALOG -->
      <PosCatalog 
        :products="products"
        :categories="categories"
        :colors="colors"
        :filtered-products="filteredAndSortedProducts"
        v-model:search-query="searchQuery"
        v-model:active-category="activeCategory"
        v-model:active-color-filter="activeColorFilter"
        :exchange-rate="exchangeRate"
        :cart-length="cart.length"
        :cart-total="cartTotal"
        :active-mobile-tab="activeMobileTab"
        @scan="handleScan"
        @toggle-pin="togglePin"
        @open-cutter="openPrecisionCutter"
        @add-cut="addToCartWithCut"
        @go-to-cart="activeMobileTab = 'cart'"
      />

      <!-- RIGHT COLUMN: CURRENT ORDER CART -->
      <PosCart 
        :cart="cart"
        :has-order-details="hasOrderDetails"
        :checkout-form="checkoutForm"
        :cart-subtotal="cartSubtotal"
        :cart-item-discounts="cartItemDiscounts"
        v-model:global-discount="globalDiscount"
        v-model:global-discount-type="globalDiscountType"
        :global-discount-amount="globalDiscountAmount"
        :cart-total="cartTotal"
        :cart-total-k-h-r="cartTotalKHR"
        :active-mobile-tab="activeMobileTab"
        @open-customer-modal="showCustomerModal = true"
        @confirm-clear-cart="confirmClearCart"
        @remove-item="removeCartItem"
        @update-quantity="updateQuantity"
        @set-cut-length="setCutLength"
        @commit-quantity="commitQuantity"
        @open-tender-drawer="openTenderDrawer"
      />
    </div>

    <!-- ==================== MODALS ==================== -->

    <!-- FAST TENDER & CHECKOUT MODAL -->
    <PosTenderModal
      ref="tenderRef"
      v-model="showTenderModal"
      :cart="cart"
      :cart-total="cartTotal"
      :cart-total-k-h-r="cartTotalKHR"
      :cart-subtotal="cartSubtotal"
      :cart-item-discounts="cartItemDiscounts"
      :global-discount-amount="globalDiscountAmount"
      :checkout-form="checkoutForm"
      :store-settings="storeSettings"
      :completed-invoice="completedInvoice"
      :exchange-rate="exchangeRate"
      :receipt-code-format="receiptCodeFormat"
      :is-processing="isProcessing"
      @checkout="processCheckout"
    />

    <!-- PRECISION FABRIC CUTTER DIAL -->
    <PosPrecisionCutterModal
      v-model="showPrecisionCutter"
      :item="precisionItem"
      :available-stock="precisionStockAvailable"
      :exchange-rate="exchangeRate"
      @confirm="confirmPrecisionCut"
    />

    <!-- CLIENT DETAILS MODAL -->
    <PosCustomerModal
      v-model="showCustomerModal"
      v-model:customer-name="checkoutForm.customer_name"
      v-model:customer-phone="checkoutForm.customer_phone"
    />

    <!-- CURRENCY EXCHANGE RATE MODAL -->
    <PosExchangeModal
      v-model="showRateModal"
      :rate="exchangeRate"
      @save="saveExchangeRate"
    />

    <!-- KEYBOARD SHORTCUTS GUIDE -->
    <PosShortcutsModal
      v-model="showShortcutsModal"
    />

    <!-- THERMAL RECEIPT SUCCESS PREVIEW MODAL -->
    <PosReceiptModal
      v-model="showReceiptModal"
      :invoice="completedInvoice"
      :receipt-code-format="receiptCodeFormat"
      @print-a5="triggerPrintA5"
      @print-slip="triggerPrintSlip"
      @new-order="startNewOrder"
    />

    <!-- SALES HISTORY ARCHIVE DRAWER -->
    <PosHistoryDrawer
      v-model="showHistory"
      :sales="sales"
      @reload-sale="editPastSale"
    />

    <!-- UNIVERSAL PRINT ENGINE (PRINT ONLY) -->
    <PosPrintEngine 
      :active-print-format="activePrintFormat"
      :completed-invoice="completedInvoice"
      :cart="cart"
      :cart-total="cartTotal"
      :cart-total-k-h-r="cartTotalKHR"
      :checkout-form="checkoutForm"
      :exchange-rate="exchangeRate"
    />

  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import Decimal from 'decimal.js'
import { useHead } from '#imports'
import { usePosState } from '~/composables/usePosState'
import { useLayoutState } from '~/composables/useLayoutState'
import { useUiAlert } from '~/composables/useUiAlert'

import { checkoutMayHaveSaved, checkoutTotals, parseCartQuantity, remainingCartStock } from '~/utils/saleWorkflow'
import { printA5InvoiceIsolated } from '~/utils/invoicePrint'

useHead({
  title: 'Atelier POS — Pidan Khmer Silk / ពិដានសូត្រខ្មែរ'
})

const { toggleSidebar } = useLayoutState()
const {
  products, categories, colors, sales, createSale, refreshCatalog, recordInvoicePrint,
  receiptCodeFormat, storeSettings, currentUser, activeCompletedInvoice,
  fetchExchangeRate, updateExchangeRate
} = usePosState()
const { showConfirm, showAlert } = useUiAlert()

const PENDING_CHECKOUT_STORAGE_KEY = 'pidan_pending_checkouts_v1'
const loadPersistedAttempts = () => {
  if (!import.meta.client) return {}
  try {
    const raw = sessionStorage.getItem(PENDING_CHECKOUT_STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}
const savePersistedAttempts = (attempts) => {
  if (!import.meta.client) return
  try {
    if (Object.keys(attempts).length === 0) {
      sessionStorage.removeItem(PENDING_CHECKOUT_STORAGE_KEY)
    } else {
      sessionStorage.setItem(PENDING_CHECKOUT_STORAGE_KEY, JSON.stringify(attempts))
    }
  } catch {}
}

const headerRef = ref(null)
const tenderRef = ref(null)
const checkoutAttempts = useState('pos_checkout_attempts', () => loadPersistedAttempts())
const pendingCheckout = computed(() => checkoutAttempts.value[currentUser.value?.id])
const orderNotice = ref('')

// Navigation / Mobile Screen Mode
const activeMobileTab = ref('catalog') // 'catalog' | 'cart'

// POS Filter State
const searchQuery = ref('')
const activeCategory = ref('all')
const activeColorFilter = ref('')

// Exchange Rate (permanently fixed at 1 USD = 4,100 KHR)
const exchangeRate = ref(4100)

// Pinned Products Set
const pinnedProductIds = ref(new Set([1, 2]))

// Modals State
const showTenderModal = ref(false)
const showPrecisionCutter = ref(false)
const precisionItem = ref(null)
const showCustomerModal = ref(false)
const showRateModal = ref(false)
const showShortcutsModal = ref(false)
const showReceiptModal = ref(false)
const showHistory = ref(false)
const isProcessing = ref(false)

// Active Print Format for Thermal Slip Engine
const activePrintFormat = ref('80mm')

// Checkout Form & Order Data
const emptyCheckoutForm = () => ({
  customer_name: '',
  customer_phone: '',
  sale_status_id: 1, // 1: Direct Sale, 2: Custom Tailoring
  pickup_date: '',
  tailoring_note: ''
})
const checkoutForm = ref(emptyCheckoutForm())

// Global Discounts
const globalDiscount = ref(0)
const globalDiscountType = ref('percent') // 'percent' | 'fixed'

// Cart Reactive State
const cart = ref([])
const hasOrderDetails = computed(() => cart.value.length > 0 || globalDiscount.value !== 0 ||
  globalDiscountType.value !== 'percent' || Object.entries(emptyCheckoutForm()).some(
    ([field, defaultValue]) => checkoutForm.value[field] !== defaultValue
  ))
const findProduct = (id) => products.value.find(product => product.id === id)
const precisionStockAvailable = computed(() => {
  if (!precisionItem.value) return null
  const current = findProduct(precisionItem.value.id)
  return current ? remainingCartStock(current, cart.value)?.toNumber() ?? null : 0
})

// Last Completed Invoice
const completedInvoice = ref({
  invoiceNo: '',
  date: '',
  items: [],
  subtotal: 0,
  itemDiscounts: 0,
  globalDiscount: 0,
  globalDiscountType: 'percent',
  total: 0,
  totalKHR: 0,
  paymentMethod: 'ABA / KHQR (Scan)',
  cashTenderedUSD: 0,
  cashTenderedKHR: 0,
  changeUSD: 0,
  changeKHR: 0,
  saleStatus: 'Direct Sale',
  customerName: 'Walk-in Client',
  customerPhone: ''
})

// Computed Filtered & Sorted Products
const filteredAndSortedProducts = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return products.value
    .filter(p => {
      // Category filter
      if (activeCategory.value !== 'all' && p.category_id !== activeCategory.value) {
        return false
      }
      // Color filter
      if (activeColorFilter.value && p.colorName !== activeColorFilter.value) {
        return false
      }
      // Search query
      if (query) {
        const matchName = (p.name || '').toLowerCase().includes(query)
        const matchCode = (p.code || '').toLowerCase().includes(query)
        const matchColor = (p.colorName || '').toLowerCase().includes(query)
        return matchName || matchCode || matchColor
      }
      return true
    })
    .map(p => ({
      ...p,
      isPinned: pinnedProductIds.value.has(p.id)
    }))
    .sort((a, b) => {
      // Pinned items first
      if (a.isPinned && !b.isPinned) return -1
      if (!a.isPinned && b.isPinned) return 1
      return 0
    })
})

// Cart Financial Calculations
const totals = computed(() => checkoutTotals(cart.value, globalDiscount.value, globalDiscountType.value, exchangeRate.value))
const cartSubtotal = computed(() => totals.value.subtotal)
const cartItemDiscounts = computed(() => totals.value.itemDiscounts)
const globalDiscountAmount = computed(() => totals.value.orderDiscount)
const cartTotal = computed(() => totals.value.total)
const cartTotalKHR = computed(() => totals.value.totalKHR)

// Cart & Catalog Handlers
const togglePin = (item) => {
  if (pinnedProductIds.value.has(item.id)) {
    pinnedProductIds.value.delete(item.id)
  } else {
    pinnedProductIds.value.add(item.id)
  }
}

const openPrecisionCutter = (item) => {
  if (pendingCheckout.value) return
  precisionItem.value = item
  showPrecisionCutter.value = true
}

const confirmPrecisionCut = (item, length) => {
  addToCartWithCut(item, length)
}

const addToCartWithCut = (product, cutLength = 1) => {
  if (!product || pendingCheckout.value) return
  const currentProduct = findProduct(product.id)
  if (!currentProduct) {
    orderNotice.value = `"${product.name}" is no longer available.`
    return
  }
  const quantity = parseCartQuantity(cutLength)
  if (!quantity) return
  const available = remainingCartStock(currentProduct, cart.value)
  if (available?.lt(quantity)) {
    orderNotice.value = `"${product.name}" has ${available} ${product.unit} left after the current order.`
    return
  }

  const line = cart.value.find(item => item.id === product.id)
  if (line) {
    line.quantity = new Decimal(line.quantity).plus(quantity).toNumber()
  } else {
    cart.value.push({
      cartItemId: `cart-${product.id}-${Date.now()}`,
      ...currentProduct,
      unit: currentProduct.unit || 'm',
      quantity: quantity.toNumber(),
      discount: 0,
      discountType: 'percent',
      showDiscount: false
    })
  }

  orderNotice.value = `Added ${quantity} ${product.unit || 'm'} of "${product.name}" to the order.`
}

const validateLineStock = (cartItem, quantity) => {
  const product = findProduct(cartItem.id)
  if (!product) {
    orderNotice.value = `"${cartItem.name}" is no longer available.`
    return false
  }
  const available = remainingCartStock(product, cart.value, cartItem.cartItemId)
  if (available?.lt(quantity)) {
    orderNotice.value = `"${cartItem.name}" has ${available} ${cartItem.unit} available for this line.`
    return false
  }
  return true
}

const updateQuantity = (cartItem, delta) => {
  if (pendingCheckout.value) return
  const quantity = new Decimal(cartItem.quantity).plus(delta)
  if (quantity.lte(0)) {
    const idx = cart.value.findIndex(i => i.cartItemId === cartItem.cartItemId)
    if (idx >= 0) removeCartItem(idx)
  } else {
    setCutLength(cartItem, quantity.toNumber())
  }
}

const setCutLength = (cartItem, length) => {
  if (pendingCheckout.value) return
  const quantity = parseCartQuantity(length)
  if (!quantity || !validateLineStock(cartItem, quantity)) return
  cartItem.quantity = quantity.toNumber()
  orderNotice.value = ''
}

const commitQuantity = (cartItem, input) => {
  if (input.validity.badInput) {
    orderNotice.value = 'Enter a positive quantity with up to four decimal places.'
  } else if (input.value.trim() !== '' && input.value !== String(cartItem.quantity)) {
    const quantity = parseCartQuantity(input.value)
    if (quantity) setCutLength(cartItem, quantity.toNumber())
    else orderNotice.value = 'Enter a positive quantity with up to four decimal places.'
  }
  input.value = String(cartItem.quantity)
}

const removeCartItem = (idx) => {
  if (pendingCheckout.value) return
  cart.value.splice(idx, 1)
  orderNotice.value = ''
}

const confirmClearCart = async () => {
  if (pendingCheckout.value) return
  const result = await showConfirm("Are you sure you want to clear the entire current order?", "Clear Order")
  if (result.isConfirmed && !pendingCheckout.value) resetOrder()
}

const openTenderDrawer = () => {
  if (pendingCheckout.value || !cart.value.length || !cart.value.every(item => validateLineStock(item, item.quantity))) return
  for (const item of cart.value) item.price = findProduct(item.id).price
  showTenderModal.value = true
}

const openRateModal = () => {
  showAlert('Exchange rate is permanently fixed at 1 USD = ៛4,100.', 'Fixed Exchange Rate', 'info')
}

const saveExchangeRate = async (newRate) => {
  if (pendingCheckout.value) return
  try {
    const saved = await updateExchangeRate(newRate)
    exchangeRate.value = saved
    showAlert(`Exchange rate set to ៛${saved.toLocaleString()} per $1`, "Updated", "success")
  } catch (err) {
    showAlert(err?.message || 'Only administrators can update the store exchange rate.', 'Exchange Rate Update Failed', 'error')
  }
}

// Barcode Scan Handler
const handleScan = (e) => {
  const code = (e.target?.value || searchQuery.value).trim()
  if (!code) return
  const product = products.value.find(p => p.code.toLowerCase() === code.toLowerCase())
  if (product) {
    addToCartWithCut(product, 1)
  }
  searchQuery.value = ''
}

// Global Keyboard Handler
let scanBuffer = ''
let scanTimer = null
const onGlobalKeydown = (e) => {
  if (e.key === 'F2') {
    e.preventDefault()
    if (e.target?.tagName === 'INPUT') e.target.blur()
    openTenderDrawer()
    return
  }

  if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) {
    e.preventDefault()
    headerRef.value?.focusSearch()
    return
  }

  if (e.key === 'Escape') {
    if (isProcessing.value) return
    showTenderModal.value = false
    showPrecisionCutter.value = false
    showCustomerModal.value = false
    showRateModal.value = false
    showShortcutsModal.value = false
    showHistory.value = false
    return
  }

  if (e.key === 'Enter' && showTenderModal.value) {
    if (e.repeat || e.target?.closest?.('button')) return
    e.preventDefault()
    tenderRef.value?.submit(true)
    return
  }

  // Laser scanner buffer
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return

  if (e.key === 'Enter') {
    if (scanBuffer.length >= 3) {
      const product = products.value.find(p => p.code.toLowerCase() === scanBuffer.toLowerCase())
      if (product) addToCartWithCut(product, 1)
    }
    scanBuffer = ''
    return
  }
  if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
    scanBuffer += e.key
  }
  if (scanTimer) clearTimeout(scanTimer)
  scanTimer = setTimeout(() => { scanBuffer = '' }, 150)
}

onMounted(async () => {
  window.addEventListener('keydown', onGlobalKeydown)
  if (import.meta.client) {
    checkoutAttempts.value = loadPersistedAttempts()
  }
  try {
    exchangeRate.value = await fetchExchangeRate()
  } catch {}
})
onUnmounted(() => window.removeEventListener('keydown', onGlobalKeydown))

// Process Checkout & Settlement
const processCheckout = (printFormat, tender) => {
  const cashierId = currentUser.value?.id
  if (!cashierId || isProcessing.value || pendingCheckout.value || !cart.value.length) return
  if (!cart.value.every(item => validateLineStock(item, item.quantity))) {
    showTenderModal.value = false
    return
  }

  const form = checkoutForm.value
  const payload = {
    items: cart.value.map(item => ({
      product_id: item.id,
      quantity: item.quantity,
      discount: item.discount || 0,
      discountType: item.discountType || 'percent'
    })),
    global_discount: globalDiscount.value || 0,
    global_discount_type: globalDiscountType.value,
    customer_name: form.customer_name.trim(),
    customer_phone: form.customer_phone.trim(),
    order_type: form.sale_status_id === 2 ? 'tailoring' : 'direct',
    pickup_date: form.pickup_date || undefined,
    tailoring_note: form.tailoring_note || undefined,
    exchange_rate: exchangeRate.value,
    expected_total_usd: cartTotal.value,
    ...tender
  }
  const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte =>
    byte.toString(16).padStart(2, '0')
  ).join('')
  const attempt = { key, payload, printFormat }
  checkoutAttempts.value[cashierId] = attempt
  savePersistedAttempts(checkoutAttempts.value)
  return submitCheckout(cashierId, attempt, false)
}

const retryCheckout = () => {
  if (isProcessing.value || !pendingCheckout.value) return
  return submitCheckout(currentUser.value.id, pendingCheckout.value, true)
}

const submitCheckout = async (cashierId, attempt, wasRetry) => {
  isProcessing.value = true
  let sale
  try {
    sale = await createSale(attempt.payload, attempt.key)
    if (!sale?.id || !Array.isArray(sale.items)) throw new Error('The checkout response was incomplete.')
  } catch (error) {
    if (!checkoutMayHaveSaved(error?.statusCode, wasRetry, error?.sessionChanged)) {
      delete checkoutAttempts.value[cashierId]
      savePersistedAttempts(checkoutAttempts.value)
      await refreshCatalog().catch(() => {})
      try {
        exchangeRate.value = await fetchExchangeRate()
      } catch {}
      for (const item of cart.value) {
        const product = findProduct(item.id)
        if (product) item.price = product.price
      }
    }
    showTenderModal.value = false
    orderNotice.value = error?.message || 'Checkout could not be saved.'
    return
  } finally {
    isProcessing.value = false
  }

  delete checkoutAttempts.value[cashierId]
  savePersistedAttempts(checkoutAttempts.value)
  if (currentUser.value?.id !== cashierId) return
  completedInvoice.value = {
    id: sale.id,
    invoiceNo: sale.reference_no,
    staffName: sale.created_by,
    exchangeRate: sale.exchange_rate,
    date: new Date(sale.createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Phnom_Penh' }),
    items: sale.items.map(item => ({ ...item, code: item.product_code })),
    subtotal: sale.subtotal,
    itemDiscounts: sale.itemDiscounts,
    globalDiscount: sale.globalDiscount,
    globalDiscountType: sale.globalDiscountType,
    total: sale.total,
    totalKHR: sale.totalKHR,
    paymentMethod: sale.payment_method === 'cash' ? 'Cash' : 'ABA / KHQR (Scan)',
    cashTenderedUSD: sale.cash_tendered_usd,
    cashTenderedKHR: sale.cash_tendered_khr,
    changeUSD: sale.change_usd,
    changeKHR: sale.change_khr,
    saleStatus: sale.order_type === 'tailoring' ? 'Custom Tailoring Order' : 'Direct Sale',
    customerName: sale.customer_name || 'Walk-in Client',
    customerPhone: sale.customer_phone
  }

  resetOrder()
  activeCompletedInvoice.value = completedInvoice.value
  showReceiptModal.value = true
  if (attempt.printFormat === 'a5') void triggerPrintA5()
  if (attempt.printFormat === '80mm') void triggerPrintSlip()
  void refreshCatalog().catch(() => showAlert(
    'The sale was saved. Reload the page to see current stock.', 'Stock Refresh Failed', 'warning'
  ))
}

const triggerPrintA5 = async () => {
  if (completedInvoice.value?.id) {
    activeCompletedInvoice.value = completedInvoice.value
    void recordInvoicePrint(completedInvoice.value.id).catch(() => {})
    if (!await printA5InvoiceIsolated(completedInvoice.value.id, { from: 'pos' })) {
      await showAlert('Reopen this sale from Sales History to print the invoice.', 'Invoice Could Not Print', 'error')
    }
  }
}

const triggerPrintSlip = async () => {
  if (!completedInvoice.value?.id) return
  void recordInvoicePrint(completedInvoice.value.id).catch(() => {})
  activePrintFormat.value = '80mm'
  await nextTick()
  window.print()
}

const resetOrder = () => {
  cart.value = []
  globalDiscount.value = 0
  globalDiscountType.value = 'percent'
  checkoutForm.value = emptyCheckoutForm()
  orderNotice.value = ''
  showTenderModal.value = false
  showCustomerModal.value = false
  showPrecisionCutter.value = false
  precisionItem.value = null
}

const startNewOrder = () => {
  if (pendingCheckout.value) return
  resetOrder()
  showReceiptModal.value = false
}

const editPastSale = async (pastSale) => {
  if (pendingCheckout.value) return
  if (hasOrderDetails.value) {
    const result = await showConfirm("Current order will be replaced with this past sale. Continue?", "Warning")
    if (!result.isConfirmed) return
  }
  if (pendingCheckout.value) return
  resetOrder()
  cart.value = (pastSale.items || []).map((item, index) => {
    const product = findProduct(item.product_id)
    return {
      ...item,
      id: item.product_id,
      cartItemId: `cart-${item.product_id}-${index}`,
      code: item.product_code,
      price: product?.price ?? item.price
    }
  })
  checkoutForm.value.customer_name = pastSale.customer_name || ''
  checkoutForm.value.customer_phone = pastSale.customer_phone || ''
  checkoutForm.value.sale_status_id = pastSale.order_type === 'tailoring' ? 2 : 1
  showHistory.value = false
  showAlert(`Loaded sale ${pastSale.reference_no} into current order`, "Loaded", "info")
}
</script>
