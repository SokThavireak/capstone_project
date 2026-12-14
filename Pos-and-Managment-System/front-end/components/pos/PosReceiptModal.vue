<template>
  <div 
    v-if="modelValue" 
    role="dialog"
    aria-modal="true"
    aria-labelledby="receiptModalHeading"
    class="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto"
  >
    <div class="bg-white dark:bg-atelier-card rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-atelier-border dark:border-atelier-borderDark text-stone-900 dark:text-stone-100 animate-fade-in my-auto">
      
      <!-- Top Status Bar -->
      <div class="p-4 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-100 dark:border-emerald-900/50 flex justify-between items-center">
        <div class="flex items-center gap-2">
          <div class="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <h3 id="receiptModalHeading" class="text-xs font-bold text-emerald-900 dark:text-emerald-200">Sale Completed Successfully</h3>
            <p class="text-[10px] text-emerald-700 dark:text-emerald-400">Transaction recorded • Choose print format</p>
          </div>
        </div>
        <button 
          type="button"
          @click="handleNewOrder" 
          class="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 p-1 cursor-pointer"
          aria-label="Close modal"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- Receipt Content Simulation -->
      <div class="p-5 space-y-3 font-mono text-xs">
        <div class="text-center pb-3 border-b border-dashed border-stone-300 dark:border-stone-700">
          <h4 class="font-serif font-black text-lg text-atelier-red dark:text-atelier-gold tracking-widest uppercase">
            {{ storeNameEn }}
          </h4>
          <p class="text-[10px] text-stone-500 font-khmer">{{ storeNameKm }}</p>
          <p class="text-[9.5px] text-stone-500 font-khmer line-clamp-1 mt-0.5">{{ storeAddress }}</p>
          <p class="text-[10px] text-stone-500 font-mono">Tel: {{ storePhone }}</p>
          <div class="text-[10px] text-stone-700 dark:text-stone-300 mt-1 font-bold">
            Invoice: {{ invoice?.reference_no || invoice?.invoiceNo }}
          </div>
          <div class="text-[10px] text-stone-400">{{ invoiceDate }}</div>
          <div v-if="invoice?.customerName || invoice?.customer_name" class="text-[10px] text-stone-600 dark:text-stone-300 font-sans mt-0.5">
            Client: <strong>{{ invoice?.customerName || invoice?.customer_name }}</strong>
          </div>
        </div>

        <!-- Items list -->
        <div class="space-y-1.5 py-1 max-h-40 overflow-y-auto">
          <div 
            v-for="(item, recIdx) in (invoice?.items || [])" 
            :key="'rec-'+(item.cartItemId || item.id || recIdx)+'-'+recIdx" 
            class="flex justify-between items-baseline"
          >
            <div class="truncate max-w-[210px]">
              <div class="font-bold">{{ item.name }}</div>
              <div class="text-[10px] text-stone-400">
                <span v-if="item.code">SKU: {{ item.code }} • </span>
                {{ item.quantity }}{{ item.unit }}
              </div>
            </div>
            <span class="font-bold tabular-nums">${{ Number(item.net_line_total ?? item.price * item.quantity).toFixed(2) }}</span>
          </div>
        </div>

        <!-- Total Summary -->
        <div class="pt-2 border-t border-dashed border-stone-300 dark:border-stone-700 space-y-1">
          <div class="flex justify-between font-bold text-sm">
            <span>TOTAL (USD):</span>
            <span class="text-atelier-red dark:text-atelier-gold tabular-nums">${{ (invoice?.total || invoice?.grand_total || 0).toFixed(2) }}</span>
          </div>
          <div class="flex justify-between text-xs text-stone-500">
            <span>TOTAL (KHR):</span>
            <span class="tabular-nums">៛{{ formatKHR(invoice?.totalKHR || ((invoice?.total || invoice?.grand_total || 0) * 4100)) }}</span>
          </div>
          <template v-if="invoice?.replaces_sale_id || Number(invoice?.transferred_payment_usd || 0) > 0">
            <div class="flex justify-between text-[11px] text-stone-500 pt-1">
              <span>Transferred Original Value:</span>
              <span class="tabular-nums">${{ Number(invoice?.transferred_payment_usd || 0).toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-[11px] text-stone-500">
              <span>Additional Payment:</span>
              <span class="tabular-nums">${{ Number(invoice?.additional_payment_usd || 0).toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
              <span>Total Settled (PAID):</span>
              <span class="tabular-nums">${{ Number(invoice?.amount_paid ?? invoice?.total ?? 0).toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-[11px] text-stone-500">
              <span>Balance Due:</span>
              <span class="tabular-nums">$0.00</span>
            </div>
          </template>
          <div class="flex justify-between text-[11px] text-stone-500 pt-1">
            <span>Payment Mode:</span>
            <span>{{ invoice?.paymentMethod || invoice?.payment_method || 'ABA / KHQR' }}</span>
          </div>
        </div>

        <!-- Barcode Verification -->
        <div class="pt-3 border-t border-dashed border-stone-300 dark:border-stone-700 text-center">
          <Barcode128 
            v-if="invoice?.reference_no || invoice?.invoiceNo"
            :value="invoice?.reference_no || invoice?.invoiceNo" 
            :height="28" 
            svg-width="150px"
            :show-text="true"
          />
        </div>
      </div>

      <!-- Action Buttons: Dedicated A5 Print vs 80mm Slip vs New Order -->
      <div class="p-4 bg-atelier-paper/60 dark:bg-atelier-dark/60 border-t border-atelier-border dark:border-atelier-borderDark flex flex-wrap items-center gap-2">
        <button 
          type="button"
          @click="$emit('printA5')"
          class="flex-1 py-2.5 px-3 bg-[#8B263E] hover:bg-[#721F32] text-white font-bold rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer btn-press"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-[#C5A059]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          <span>Print A5 Invoice</span>
        </button>

        <button 
          type="button"
          @click="$emit('printSlip')"
          class="py-2.5 px-3 bg-white dark:bg-stone-800 hover:bg-stone-50 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700 font-bold rounded-xl text-xs transition shadow-2xs cursor-pointer btn-press"
          title="Print 80mm Thermal Receipt Slip"
        >
          80mm Slip
        </button>

        <button 
          type="button"
          @click="handleNewOrder"
          class="w-full sm:w-auto py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs transition shadow-xs cursor-pointer btn-press"
        >
          Start New Order
        </button>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStoreBranding } from '~/composables/useStoreBranding'

const props = withDefaults(defineProps<{
  modelValue: boolean
  invoice: any
  receiptCodeFormat?: string
}>(), {
  receiptCodeFormat: 'both'
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'printA5'): void
  (e: 'printSlip'): void
  (e: 'newOrder'): void
}>()

const { storeNameEn, storeNameKm, storeAddress, storePhone } = useStoreBranding()

const invoiceDate = computed(() => {
  if (props.invoice?.date) return props.invoice.date
  return new Date().toLocaleDateString('en-GB')
})

const formatKHR = (val: number) => {
  return new Intl.NumberFormat('km-KH').format(Math.round(val || 0))
}

const handleNewOrder = () => {
  emit('newOrder')
}
</script>
