<template>
  <div class="invoice-print-page min-h-screen bg-[#ECE7DF] dark:bg-[#0E0C0F] text-stone-900 print:bg-white print:min-h-0 flex flex-col font-sans select-none">
    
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
          <span class="text-stone-400">
            • {{ activeFormat === '80mm' ? '80mm Thermal Receipt' : 'ISO A5 Portrait (148mm × 210mm)' }}
          </span>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <div class="inline-flex rounded-xl p-0.5 bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs font-bold">
          <button
            type="button"
            @click="activeFormat = 'a5'"
            :class="activeFormat === 'a5' ? 'bg-white dark:bg-stone-900 text-[#8B263E] shadow-xs' : 'text-stone-500'"
            class="px-3 py-1 rounded-lg cursor-pointer"
          >
            A5
          </button>
          <button
            type="button"
            @click="activeFormat = '80mm'"
            :class="activeFormat === '80mm' ? 'bg-white dark:bg-stone-900 text-[#8B263E] shadow-xs' : 'text-stone-500'"
            class="px-3 py-1 rounded-lg cursor-pointer"
          >
            80mm
          </button>
        </div>
        <button 
          type="button"
          @click="triggerPrint" :disabled="!targetInvoice"
          class="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#8B263E] hover:bg-[#721F32] text-white text-xs font-bold shadow-sm transition btn-press cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-[#C5A059]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          <span>{{ activeFormat === '80mm' ? 'Print 80mm Receipt' : 'Print A5 Invoice' }}</span>
        </button>
      </div>
    </header>

    <!-- MAIN PREVIEW DESK: ISOLATED A5 OR 80MM SHEET -->
    <main class="flex-1 flex items-center justify-center p-4 sm:p-8 print:p-0">
      <div 
        v-if="targetInvoice" data-invoice-ready
        class="bg-white shadow-2xl print:shadow-none rounded-xl print:rounded-none overflow-hidden border border-stone-300 dark:border-stone-800 print:border-none"
      >
        <InvoiceThermal80mmReceipt
          v-if="activeFormat === '80mm'"
          :invoice-data="targetInvoice"
          :exchange-rate="exchangeRate"
        />
        <InvoiceA5Invoice 
          v-else
          :invoice-data="targetInvoice" 
          :exchange-rate="exchangeRate"
        />
      </div>

      <p v-else-if="loading" role="status" class="print:hidden">Loading invoice?</p>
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
import { computed, nextTick, ref, watch } from 'vue'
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
const { fetchSale, lookupSale, storeSettings, recordInvoicePrint } = usePosState()

const exchangeRate = computed(() => storeSettings.value?.exchangeRate || 4100)
const activeFormat = ref<'a5' | '80mm'>(route.query.format === '80mm' ? '80mm' : 'a5')
watch(() => route.query.format, (fmt) => {
  activeFormat.value = fmt === '80mm' ? '80mm' : 'a5'
})

const targetInvoice = ref<Awaited<ReturnType<typeof fetchSale>> | null>(null)
const loading = ref(true)

watch(() => [route.query.id, route.query.ref], async ([id, reference], _, onCleanup) => {
  if (!import.meta.client) return
  let cancelled = false
  onCleanup(() => { cancelled = true })
  loading.value = true
  targetInvoice.value = null
  try {
    const key = String(reference || id || '')
    if (key) {
      const invoice = /^\d+$/.test(key) && !reference ? await fetchSale(key) : await lookupSale(key)
      if (!cancelled) targetInvoice.value = invoice
    }
  } catch {
    // An unavailable invoice stays blank so it cannot print as a different sale.
  } finally {
    if (!cancelled) loading.value = false
  }
  if (!cancelled && targetInvoice.value && route.query.auto === 'true') {
    await nextTick()
    if (!cancelled) triggerPrint()
  }
}, { immediate: true })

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
  if (typeof targetInvoice.value?.id === 'number') void recordInvoicePrint(targetInvoice.value.id).catch(() => {})
  window.print()
}

</script>

<style scoped>
@media print {
  @page a5-invoice {
    size: 148mm 210mm;
    margin: 4mm 6mm;
  }

  .invoice-print-page {
    page: a5-invoice;
    print-color-adjust: exact;
  }
}
</style>
