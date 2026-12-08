<template>
  <div class="min-h-screen bg-[#ECE7DF] dark:bg-[#0E0C0F] text-stone-900 print:bg-white print:min-h-0 flex flex-col font-sans select-none">
    
    <!-- ON-SCREEN TOP CONTROL BAR (STRICTLY HIDDEN DURING PRINT) -->
    <header class="print:hidden sticky top-0 z-50 bg-white/90 dark:bg-stone-900/90 backdrop-blur-md border-b border-stone-200 dark:border-stone-800 px-4 md:px-8 py-3 flex items-center justify-between shadow-xs">
      <div class="flex items-center gap-3">
        <button 
          type="button"
          @click="handleBack"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 hover:bg-stone-50 dark:hover:bg-stone-700 text-xs font-bold text-stone-700 dark:text-stone-300 transition cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span>{{ backLabel }}</span>
        </button>

        <div class="hidden sm:flex items-center gap-2 text-xs">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span class="font-bold text-stone-800 dark:text-stone-200">
            {{ targetInvoice?.reference_no || 'Invoice Preview' }}
          </span>
          <span class="text-stone-400">• ISO A5 Portrait (148mm × 210mm)</span>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button 
          type="button"
          @click="triggerPrint"
          class="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#8B263E] hover:bg-[#721F32] text-white text-xs font-bold shadow-sm transition btn-press cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-[#C5A059]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          <span>Print A5 Invoice</span>
        </button>
      </div>
    </header>

    <!-- MAIN PREVIEW DESK: ISOLATED A5 SHEET ONLY -->
    <main class="flex-1 flex items-center justify-center p-4 sm:p-8 print:p-0">
      <div 
        v-if="targetInvoice"
        class="bg-white shadow-2xl print:shadow-none rounded-xl print:rounded-none overflow-hidden border border-stone-300 dark:border-stone-800 print:border-none"
      >
        <InvoiceA5Invoice 
          :invoice-data="targetInvoice" 
          :exchange-rate="exchangeRate"
        />
      </div>

      <!-- Not Found Fallback -->
      <div v-else class="text-center p-8 bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-200 dark:border-stone-800 max-w-md print:hidden">
        <h2 class="text-lg font-bold text-stone-900 dark:text-stone-100 mb-1">Invoice Not Found</h2>
        <p class="text-xs text-stone-500 mb-4">No active or archived transaction matches this request.</p>
        <button 
          @click="router.push('/pos')"
          class="px-4 py-2 bg-[#8B263E] text-white text-xs font-bold rounded-xl cursor-pointer"
        >
          Return to POS Terminal
        </button>
      </div>
    </main>

  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePosState } from '~/composables/usePosState'

// CRITICAL ARCHITECTURAL BOUNDARY:
// Disable layout so NO sidebar, topbar, dashboard, or background app elements are loaded!
definePageMeta({
  layout: false
})

useHead({
  title: 'Print A5 Invoice — Atelier POS'
})

const route = useRoute()
const router = useRouter()
const { sales, activeCompletedInvoice, storeSettings } = usePosState()

const exchangeRate = computed(() => storeSettings.value?.exchangeRate || 4050)

// Demo Sample Invoice matching authentic paper receipt for testing and offline verification
const sampleDemoInvoice = {
  id: 'POS26/0030',
  reference_no: 'POS26/0030',
  date: '25/10/2026',
  time: '14:30',
  customer_name: 'General Customer',
  customer_phone: '',
  payment_method: 'ABA / KHQR',
  payment_status: 'Paid',
  created_by: 'SEANG Kimpheng',
  items: [
    {
      id: 1,
      name: 'ជាមួងលាតកជើង',
      product_code: 'OC-11',
      code: 'OC-11',
      quantity: 1,
      unit: 'ក្បិន',
      price: 180.00,
      discount: 18.00,
      total: 162.00
    },
    {
      id: 2,
      name: 'ជាមួងលាតកជើង',
      product_code: 'OC-24',
      code: 'OC-24',
      quantity: 1,
      unit: 'ក្បិន',
      price: 180.00,
      discount: 18.00,
      total: 162.00
    },
    {
      id: 3,
      name: 'ជាមួងលាតកជើង',
      product_code: 'OC-10',
      code: 'OC-10',
      quantity: 1,
      unit: 'ក្បិន',
      price: 180.00,
      discount: 18.00,
      total: 162.00
    }
  ],
  subtotal: 540.00,
  itemDiscounts: 54.00,
  globalDiscount: 0,
  total: 486.00,
  paid_usd: 486.00,
  change_usd: 0,
  balance: 0,
  exchangeRate: 4050
}

// Resolve transaction: check query `id` or `ref`, fallback to `activeCompletedInvoice`, or sample
const targetInvoice = computed(() => {
  const paramId = route.query.id as string | undefined
  const paramRef = route.query.ref as string | undefined

  if (paramId === 'sample' || paramId === 'demo' || paramRef === 'sample') {
    return sampleDemoInvoice
  }

  if (paramId) {
    const found = sales.value.find(s => String(s.id) === String(paramId) || s.reference_no === paramId)
    if (found) return found
    if (paramId === 'POS26/0030') return sampleDemoInvoice
  }

  if (paramRef) {
    const found = sales.value.find(s => s.reference_no === paramRef)
    if (found) return found
    if (paramRef === 'POS26/0030') return sampleDemoInvoice
  }

  // Fallback to active completed invoice from current POS session
  if (activeCompletedInvoice.value) {
    return activeCompletedInvoice.value
  }

  // Fallback to latest sale in memory if available
  if (sales.value.length > 0) {
    return sales.value[0]
  }

  // Default sample for isolated preview
  return sampleDemoInvoice
})

const backLabel = computed(() => {
  return route.query.from === 'sales' ? 'Back to Sales Ledger' : 'Back to POS Terminal'
})

const handleBack = () => {
  if (route.query.from === 'sales') {
    router.push('/sales')
  } else if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/pos')
  }
}

const triggerPrint = () => {
  window.print()
}

// Auto-print support if navigated with `?auto=true`
onMounted(() => {
  if (route.query.auto === 'true') {
    setTimeout(() => {
      window.print()
    }, 300)
  }
})
</script>

<style scoped>
@media print {
  @page {
    size: 148mm 210mm portrait;
    margin: 4mm 6mm;
  }

  body {
    background: #FFFFFF !important;
    color: #000000 !important;
    margin: 0 !important;
    padding: 0 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  header {
    display: none !important;
  }
}
</style>
