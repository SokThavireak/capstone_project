<template>
  <div class="h-full flex flex-col bg-atelier-ivory dark:bg-atelier-dark overflow-hidden font-sans select-none">
    
    <!-- TOP BAR: POS HEADER -->
    <PosHeader
      ref="headerRef"
      v-model:search-query="searchQuery"
      :products-count="products.length"
      :exchange-rate="exchangeRate"
      :sales-count="sales.length"
      @scan="handleScan"
      @toggle-sidebar="toggleSidebar"
      @open-rate-modal="openRateModal"
      @open-history="showHistory = true"
      @open-shortcuts="showShortcutsModal = true"
    />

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
    <div class="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0 print:block relative">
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
        @open-tender-drawer="openTenderDrawer"
      />
    </div>

    <!-- ==================== MODALS ==================== -->

    <!-- FAST TENDER & CHECKOUT MODAL -->
    <PosTenderModal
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
      :store-settings="storeSettings"
      :exchange-rate="exchangeRate"
    />

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useHead } from '#imports'
import { usePosState } from '~/composables/usePosState'
import { useLayoutState } from '~/composables/useLayoutState'
import { useUiAlert } from '~/composables/useUiAlert'

import { printA5InvoiceIsolated } from '~/utils/invoicePrint'

useHead({
  title: 'Atelier POS — Pidan Khmer Silk / ពិដានសូត្រខ្មែរ'
})

const { toggleSidebar } = useLayoutState()
const { products, categories, colors, sales, decrementStock, addSale, receiptCodeFormat, storeSettings, activeCompletedInvoice } = usePosState()
const { showConfirm, showAlert } = useUiAlert()

const headerRef = ref(null)

// Navigation / Mobile Screen Mode
const activeMobileTab = ref('catalog') // 'catalog' | 'cart'

// POS Filter State
const searchQuery = ref('')
const activeCategory = ref('all')
const activeColorFilter = ref('')

// Exchange Rate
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
const checkoutForm = ref({
  customer_name: '',
  customer_phone: '',
  sale_status_id: 1, // 1: Direct Sale, 2: Custom Tailoring
  pickup_date: '',
  tailoring_note: ''
})

// Global Discounts
const globalDiscount = ref(0)
const globalDiscountType = ref('percent') // 'percent' | 'fixed'

// Cart Reactive State
const cart = ref([])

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
const cartSubtotal = computed(() => {
  return cart.value.reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 1)), 0)
})

const cartItemDiscounts = computed(() => {
  return cart.value.reduce((sum, item) => {
    if (!item.discount || item.discount <= 0) return sum
    const gross = (item.price || 0) * (item.quantity || 1)
    if (item.discountType === 'percent') {
      return sum + (gross * item.discount) / 100
    }
    return sum + Math.min(gross, item.discount)
  }, 0)
})

const subtotalAfterItemDiscounts = computed(() => {
  return Math.max(0, cartSubtotal.value - cartItemDiscounts.value)
})

const globalDiscountAmount = computed(() => {
  if (!globalDiscount.value || globalDiscount.value <= 0) return 0
  if (globalDiscountType.value === 'percent') {
    return (subtotalAfterItemDiscounts.value * globalDiscount.value) / 100
  }
  return Math.min(subtotalAfterItemDiscounts.value, globalDiscount.value)
})

const cartTotal = computed(() => {
  return Math.max(0, subtotalAfterItemDiscounts.value - globalDiscountAmount.value)
})

const cartTotalKHR = computed(() => {
  return Math.round(cartTotal.value * exchangeRate.value)
})

// Cart & Catalog Handlers
const togglePin = (item) => {
  if (pinnedProductIds.value.has(item.id)) {
    pinnedProductIds.value.delete(item.id)
  } else {
    pinnedProductIds.value.add(item.id)
  }
}

const openPrecisionCutter = (item) => {
  precisionItem.value = item
  showPrecisionCutter.value = true
}

const confirmPrecisionCut = (item, length) => {
  addToCartWithCut(item, length)
}

const addToCartWithCut = (product, cutLength = 1) => {
  if (!product) return
  if (product.stock <= 0 && !product.is_service) {
    showAlert(`"${product.name}" is currently sold out.`, "Out of Stock", "error")
    return
  }

  const existingIdx = cart.value.findIndex(ci => ci.id === product.id)
  if (existingIdx >= 0) {
    cart.value[existingIdx].quantity = Math.round((cart.value[existingIdx].quantity + cutLength) * 100) / 100
  } else {
    cart.value.push({
      cartItemId: `cart-${product.id}-${Date.now()}`,
      id: product.id,
      name: product.name,
      code: product.code,
      price: product.price,
      stock: product.stock,
      unit: product.unit || 'm',
      colorName: product.colorName,
      colorCode: product.colorCode,
      image: product.image,
      quantity: cutLength,
      discount: 0,
      discountType: 'percent',
      showDiscount: false
    })
  }

  showAlert(`Added ${cutLength}${product.unit || 'm'} of "${product.name}" to order`, "Added", "success", 1200)
}

const updateQuantity = (cartItem, delta) => {
  const newQty = Math.round((cartItem.quantity + delta) * 100) / 100
  if (newQty <= 0) {
    const idx = cart.value.findIndex(i => i.cartItemId === cartItem.cartItemId)
    if (idx >= 0) cart.value.splice(idx, 1)
  } else {
    cartItem.quantity = newQty
  }
}

const setCutLength = (cartItem, length) => {
  cartItem.quantity = length
}

const removeCartItem = (idx) => {
  cart.value.splice(idx, 1)
}

const confirmClearCart = async () => {
  const result = await showConfirm("Are you sure you want to clear the entire current order?", "Clear Order")
  if (result.isConfirmed) {
    cart.value = []
    globalDiscount.value = 0
  }
}

const openTenderDrawer = () => {
  if (cart.value.length === 0) return
  showTenderModal.value = true
}

const openRateModal = () => {
  showRateModal.value = true
}

const saveExchangeRate = (newRate) => {
  exchangeRate.value = newRate
  showAlert(`Exchange rate set to ៛${newRate.toLocaleString()} per $1`, "Updated", "success")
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
    if (cart.value.length > 0) showTenderModal.value = true
    return
  }

  if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) {
    e.preventDefault()
    headerRef.value?.focusSearch()
    return
  }

  if (e.key === 'Escape') {
    showTenderModal.value = false
    showPrecisionCutter.value = false
    showCustomerModal.value = false
    showRateModal.value = false
    showShortcutsModal.value = false
    showHistory.value = false
    showStoreSettingsModal.value = false
    return
  }

  if (e.key === 'Enter' && showTenderModal.value) {
    processCheckout(true)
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

onMounted(() => window.addEventListener('keydown', onGlobalKeydown))
onUnmounted(() => window.removeEventListener('keydown', onGlobalKeydown))

// Process Checkout & Settlement
const processCheckout = (shouldPrint = true) => {
  if (isProcessing.value || cart.value.length === 0) return

  isProcessing.value = true

  const storedCounter = parseInt(localStorage.getItem('bpas_invoice_counter') || '0')
  const newCounter = storedCounter + 1
  localStorage.setItem('bpas_invoice_counter', String(newCounter))
  const invoiceNo = `PK-${String(newCounter).padStart(5, '0')}`
  const createdAt = new Date().toISOString()
  const saleDate = new Date().toLocaleString()
  const custName = checkoutForm.value.customer_name.trim() || 'Walk-in Client'
  const custPhone = checkoutForm.value.customer_phone.trim() || ''
  const isTailoring = checkoutForm.value.sale_status_id === 2

  const finalTotalUSD = cartTotal.value
  const finalTotalKHR = cartTotalKHR.value
  const frozenItems = JSON.parse(JSON.stringify(cart.value))

  // 1. Decrement Stock
  decrementStock(cart.value)

  // 2. Add Sale record
  const saleRecord = {
    id: Date.now(),
    reference_no: invoiceNo,
    date: saleDate,
    createdAt,
    items: frozenItems,
    total: finalTotalUSD,
    totalKHR: finalTotalKHR,
    subtotal: cartSubtotal.value,
    itemDiscounts: cartItemDiscounts.value,
    globalDiscount: globalDiscount.value,
    globalDiscountType: globalDiscountType.value,
    sale_status_id: checkoutForm.value.sale_status_id,
    sale_status: isTailoring ? 'Custom Tailoring Order' : 'Direct Sale (Handed Over)',
    payment_status_id: 1,
    payment_status: 'Paid',
    payment_method_id: 2,
    payment_method: 'ABA / KHQR (Scan)',
    customer_name: custName,
    customer_phone: custPhone,
    pickup_date: checkoutForm.value.pickup_date || '',
    tailoring_note: checkoutForm.value.tailoring_note || '',
    created_by: 'Admin User',
    grand_total: finalTotalUSD
  }

  addSale(saleRecord)

  // 3. Receipt modal data
  completedInvoice.value = {
    invoiceNo,
    date: saleDate,
    items: frozenItems,
    subtotal: cartSubtotal.value,
    itemDiscounts: cartItemDiscounts.value,
    globalDiscount: globalDiscount.value,
    globalDiscountType: globalDiscountType.value,
    total: finalTotalUSD,
    totalKHR: finalTotalKHR,
    paymentMethod: 'ABA / KHQR (Scan)',
    cashTenderedUSD: finalTotalUSD,
    cashTenderedKHR: 0,
    changeUSD: 0,
    changeKHR: 0,
    saleStatus: isTailoring ? 'Custom Tailoring Order' : 'Direct Sale',
    customerName: custName,
    customerPhone: custPhone
  }

  showTenderModal.value = false

  // Clear current active cart
  cart.value = []
  globalDiscount.value = 0
  globalDiscountType.value = 'percent'
  checkoutForm.value.customer_name = ''
  checkoutForm.value.customer_phone = ''
  checkoutForm.value.sale_status_id = 1
  checkoutForm.value.pickup_date = ''
  checkoutForm.value.tailoring_note = ''
  isProcessing.value = false

  // Save reference for standalone print route
  activeCompletedInvoice.value = completedInvoice.value

  // Show receipt modal
  showReceiptModal.value = true

  if (shouldPrint) {
    setTimeout(() => {
      triggerPrintA5()
    }, 250)
  }
}

const triggerPrintA5 = () => {
  if (completedInvoice.value) {
    activeCompletedInvoice.value = completedInvoice.value
    printA5InvoiceIsolated(completedInvoice.value.id || completedInvoice.value.invoiceNo, { from: 'pos' })
  }
}

const triggerPrintSlip = () => {
  activePrintFormat.value = '80mm'
  setTimeout(() => {
    window.print()
  }, 100)
}

const startNewOrder = () => {
  isProcessing.value = false
  cart.value = []
  globalDiscount.value = 0
  globalDiscountType.value = 'percent'
  checkoutForm.value.customer_name = ''
  checkoutForm.value.customer_phone = ''
  checkoutForm.value.sale_status_id = 1
  checkoutForm.value.pickup_date = ''
  checkoutForm.value.tailoring_note = ''
  showReceiptModal.value = false
  showTenderModal.value = false
}

const editPastSale = async (pastSale) => {
  if (cart.value.length > 0) {
    const result = await showConfirm("Current order will be replaced with this past sale. Continue?", "Warning")
    if (!result.isConfirmed) return
  }
  cart.value = JSON.parse(JSON.stringify(pastSale.items || []))
  checkoutForm.value.customer_name = pastSale.customer_name || ''
  checkoutForm.value.customer_phone = pastSale.customer_phone || ''
  checkoutForm.value.sale_status_id = pastSale.sale_status_id || 1
  showHistory.value = false
  showAlert(`Loaded sale ${pastSale.reference_no} into current order`, "Loaded", "info")
}
</script>
