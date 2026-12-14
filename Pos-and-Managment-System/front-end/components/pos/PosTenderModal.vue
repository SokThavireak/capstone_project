<template>
  <div 
    v-if="modelValue" 
    role="dialog"
    aria-modal="true"
    aria-labelledby="tenderModalHeading"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 md:p-4 animate-fade-in"
    @click.self="close"
  >
    <div class="bg-white dark:bg-atelier-card rounded-3xl shadow-2xl w-full max-w-5xl overflow-hidden border border-atelier-border dark:border-atelier-borderDark text-stone-900 dark:text-stone-100 flex flex-col max-h-[92vh]">
      
      <!-- Modal Top Header -->
      <div class="px-5 py-3.5 bg-atelier-paper/60 dark:bg-atelier-dark/60 border-b border-atelier-border dark:border-atelier-borderDark flex justify-between items-center shrink-0">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#7A1A24] to-[#C5A059] flex items-center justify-center text-white font-serif font-black text-xs shadow-xs">
            PK
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h3 id="tenderModalHeading" class="font-serif font-bold text-base md:text-lg text-stone-900 dark:text-stone-100">
                Fast Settlement & Receipt Preview
              </h3>
              <span class="text-[10px] font-mono font-bold bg-[#C5A059]/15 text-[#C5A059] px-2 py-0.5 rounded-full border border-[#C5A059]/30">
                {{ completedInvoice?.invoiceNo || 'PK-00001' }}
              </span>
            </div>
            <p class="text-[11px] text-stone-500 dark:text-stone-400">Review invoice, customize logo/info, and print with one click</p>
          </div>
        </div>
        <button 
          type="button" 
          @click="close"
          class="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 p-2 rounded-xl transition cursor-pointer"
          aria-label="Close modal"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- Modal Body: 2 Columns (Payment Mode on Left 5 cols, A5/80mm Live Preview on Right 7 cols) -->
      <div class="p-4 md:p-6 grow overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-5">
        
        <!-- LEFT: PAYMENT ENGINE (md:col-span-5) -->
        <div class="md:col-span-5 flex flex-col justify-between space-y-4">
          
          <div class="space-y-4">
            <!-- Payment Method Toggle -->
            <div>
              <label class="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-2">
                Payment Method
              </label>
              <div class="grid grid-cols-2 gap-2">
                <button 
                  type="button"
                  @click="paymentMethod = 'scan'"
                  :class="paymentMethod === 'scan' 
                    ? 'bg-gradient-to-r from-[#7A1A24] to-[#94222E] text-white font-bold shadow-md ring-2 ring-[#C5A059]/50' 
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200'"
                  class="py-3 px-3 rounded-2xl text-xs flex items-center justify-center gap-2 transition-all btn-press cursor-pointer"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                  </svg>
                  <span>KHQR / Scan</span>
                </button>

                <button 
                  type="button"
                  @click="paymentMethod = 'cash'; setExactCash()"
                  :class="paymentMethod === 'cash' 
                    ? 'bg-gradient-to-r from-[#C5A059] to-[#B58739] text-stone-900 font-bold shadow-md' 
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200'"
                  class="py-3 px-3 rounded-2xl text-xs flex items-center justify-center gap-2 transition-all btn-press cursor-pointer"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <span>Cash Payment</span>
                </button>
              </div>
            </div>

            <!-- Payable Callout -->
            <div class="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/50 border border-stone-200/70 dark:border-stone-700/60 space-y-2">
              <div class="flex justify-between items-baseline">
                <span class="text-xs text-stone-500 font-medium">Payable Amount:</span>
                <div class="text-right">
                  <span class="font-serif font-black text-2xl text-[#7A1A24] dark:text-[#E6C98A] block tabular-nums">
                    ${{ cartTotal.toFixed(2) }}
                  </span>
                  <span class="font-mono font-bold text-xs text-stone-500 tabular-nums">
                    ៛{{ formatKHR(cartTotalKHR) }}
                  </span>
                </div>
              </div>

              <div class="pt-2 border-t border-stone-200/60 dark:border-stone-700/60 flex items-center justify-between text-[11px] text-stone-500">
                <span>Client: <strong class="text-stone-800 dark:text-stone-200">{{ checkoutForm.customer_name || 'Walk-in Client' }}</strong></span>
                <span>Items: <strong class="text-stone-800 dark:text-stone-200">{{ cart.length }} items</strong></span>
              </div>
            </div>

            <!-- Optional Cash Inputs (Only shown if Cash tab is active) -->
            <div v-if="paymentMethod === 'cash'" class="space-y-3 pt-1 animate-fade-in">
              <div class="flex justify-between items-center text-xs">
                <span class="font-bold text-stone-500">Cash Received ($)</span>
                <button type="button" @click="setExactCash" class="text-xs text-[#C5A059] font-bold hover:underline cursor-pointer">
                  Exact Cash (${{ cartTotal.toFixed(2) }})
                </button>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div class="relative">
                  <span class="absolute left-3 top-2.5 text-stone-400 font-bold">$</span>
                  <input 
                    type="number"
                    step="0.01"
                    min="0"
                    v-model.number="cashReceivedUSD"
                    placeholder="0.00"
                    class="w-full pl-7 pr-3 py-2 text-sm font-mono font-bold rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-[#C5A059] tabular-nums"
                  />
                </div>
                <div class="relative">
                  <span class="absolute left-3 top-2.5 text-stone-400 font-bold text-xs">៛</span>
                  <input 
                    type="number"
                    step="100"
                    min="0"
                    v-model.number="cashReceivedKHR"
                    placeholder="0"
                    aria-label="Cash Received (KHR)"
                    class="w-full pl-7 pr-3 py-2 text-sm font-mono font-bold rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-[#C5A059] tabular-nums"
                  />
                </div>
              </div>
              <div class="grid grid-cols-4 gap-1">
                <button type="button" @click="addCashUSD(10)" class="py-1 rounded-lg text-xs bg-stone-100 dark:bg-stone-800 border font-mono font-bold hover:border-[#C5A059] cursor-pointer">+$10</button>
                <button type="button" @click="addCashUSD(20)" class="py-1 rounded-lg text-xs bg-stone-100 dark:bg-stone-800 border font-mono font-bold hover:border-[#C5A059] cursor-pointer">+$20</button>
                <button type="button" @click="addCashUSD(50)" class="py-1 rounded-lg text-xs bg-stone-100 dark:bg-stone-800 border font-mono font-bold hover:border-[#C5A059] cursor-pointer">+$50</button>
                <button type="button" @click="addCashUSD(100)" class="py-1 rounded-lg text-xs bg-stone-100 dark:bg-stone-800 border font-mono font-bold hover:border-[#C5A059] cursor-pointer">+$100</button>
              </div>

              <!-- Change Currency Selector & Change Due -->
              <div class="flex items-center justify-between text-xs pt-1">
                <span class="font-bold text-stone-500">Change Currency:</span>
                <div class="flex gap-1">
                  <button
                    type="button"
                    @click="changeCurrency = 'USD'"
                    :class="changeCurrency === 'USD' ? 'bg-[#7A1A24] text-white' : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300'"
                    class="px-2.5 py-1 rounded-lg font-mono font-bold text-xs cursor-pointer"
                  >USD</button>
                  <button
                    type="button"
                    @click="changeCurrency = 'KHR'"
                    :class="changeCurrency === 'KHR' ? 'bg-[#7A1A24] text-white' : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300'"
                    class="px-2.5 py-1 rounded-lg font-mono font-bold text-xs cursor-pointer"
                  >KHR</button>
                </div>
              </div>
              <div class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs flex justify-between items-center font-bold">
                <span class="text-emerald-800 dark:text-emerald-300">Change Due ({{ changeCurrency }}):</span>
                <span class="font-mono text-emerald-800 dark:text-emerald-300 text-base tabular-nums">
                  <template v-if="changeCurrency === 'USD'">${{ changeDueUSD.toFixed(2) }}</template>
                  <template v-else>៛{{ formatKHR(changeDueKHR) }}</template>
                </span>
              </div>
            </div>

            <!-- Scan Prompt Note -->
            <div v-else class="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/60 text-xs space-y-1">
              <div class="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
                </svg>
                <span>Fast Scan Mode Active</span>
              </div>
              <p class="text-[11px] text-emerald-700 dark:text-emerald-400">
                Check that the payment arrived in your banking app before recording it.
              </p>
              <label class="flex items-center gap-2 pt-1">
                <input v-model="khqrConfirmed" type="checkbox" :disabled="isProcessing" />
                I received the KHQR payment
              </label>
            </div>
          </div>

          <!-- Fast Action Buttons -->
          <div class="space-y-2 pt-2">
            <button 
              id="confirmPrintBtn"
              type="button"
              @click="submit(true)"
              :disabled="isProcessing || !canSubmit"
              class="w-full py-3.5 px-6 rounded-2xl bg-[#7A1A24] hover:bg-[#94222E] text-white font-bold text-sm shadow-md hover:shadow-xl transition-all btn-press flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              <span>Confirm & Print Receipt [Enter]</span>
            </button>

            <div class="flex items-center gap-2">
              <button 
                id="quickCompleteBtn"
                type="button"
                @click="submit(false)"
                :disabled="isProcessing || !canSubmit"
                class="flex-1 py-2.5 px-4 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 font-bold text-xs transition btn-press cursor-pointer text-center disabled:opacity-50"
              >
                Quick Complete (No Print)
              </button>
              <button 
                id="backToOrderBtn"
                type="button"
                @click="close"
                class="py-2.5 px-4 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-500 hover:text-stone-800 text-xs font-bold transition btn-press cursor-pointer"
              >
                Back to Order
              </button>
            </div>
          </div>

        </div>

        <!-- RIGHT: LIVE RECEIPT PREVIEW (md:col-span-7) -->
        <div class="md:col-span-7 flex flex-col">
          
          <!-- Format Switcher & Edit Store Info Header -->
          <div class="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/70 dark:border-stone-800/80 pb-2">
            <div class="flex items-center gap-1.5">
              <span class="text-[11px] font-bold text-stone-400 uppercase tracking-wider">Format:</span>
              <div class="inline-flex rounded-xl p-0.5 bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs font-bold">
                <button 
                  type="button"
                  @click="activePrintFormat = 'a5'"
                  :class="activePrintFormat === 'a5' 
                    ? 'bg-white dark:bg-[#230A0E] text-[#7A1A24] dark:text-[#E6C98A] shadow-xs' 
                    : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'"
                  class="px-3 py-1 rounded-lg transition-all cursor-pointer"
                >
                  A5 Invoice (148×210mm)
                </button>
                <button 
                  type="button"
                  @click="activePrintFormat = '80mm'"
                  :class="activePrintFormat === '80mm' 
                    ? 'bg-white dark:bg-[#230A0E] text-[#7A1A24] dark:text-[#E6C98A] shadow-xs' 
                    : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'"
                  class="px-3 py-1 rounded-lg transition-all cursor-pointer"
                >
                  80mm Thermal Slip
                </button>
              </div>
            </div>
          </div>

          <!-- A5 ROYAL INVOICE PREVIEW -->
          <div 
            v-if="activePrintFormat === 'a5'"
            class="grow bg-stone-100 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 rounded-2xl p-2 md:p-3 overflow-y-auto max-h-[520px] flex justify-center shadow-inner"
          >
            <div class="w-full max-w-[480px] bg-white shadow-md rounded-xl overflow-hidden">
              <InvoiceA5Invoice 
                :invoice-data="previewInvoiceData" 
                :exchange-rate="exchangeRate"
              />
            </div>
          </div>

          <!-- 80mm THERMAL SLIP PREVIEW -->
          <div 
            v-else
            class="grow bg-stone-50 dark:bg-[#151216] border-2 border-dashed border-stone-200 dark:border-stone-700 rounded-2xl p-4 font-mono text-xs text-stone-800 dark:text-stone-200 shadow-inner flex flex-col justify-between overflow-y-auto max-h-[500px]"
          >
            <!-- Thermal Header -->
            <div class="text-center pb-3 border-b border-dashed border-stone-300 dark:border-stone-700">
              <div v-if="storeLogo" class="w-12 h-12 mx-auto mb-1.5 rounded-lg overflow-hidden flex items-center justify-center">
                <img :src="storeLogo" :alt="storeNameEn" class="max-w-full max-h-full object-contain" />
              </div>
              <h4 class="font-serif font-black text-base text-[#7A1A24] dark:text-[#E6C98A] uppercase tracking-wider">
                {{ storeNameEn }}
              </h4>
              <p class="text-[10px] text-stone-500">{{ storeNameKm }}</p>
              <p class="text-[10px] text-stone-400 mt-0.5">{{ storeAddress }}</p>
              <p class="text-[10px] text-stone-400">Tel: {{ storePhone }}</p>
              
              <div class="flex justify-between items-center text-[10px] text-stone-500 mt-2 pt-1 border-t border-dashed border-stone-300 dark:border-stone-700">
                <span>Inv: <strong>{{ completedInvoice?.invoiceNo || 'PK-00001' }}</strong></span>
                <span>{{ completedInvoice?.date || new Date().toLocaleDateString('en-GB') }}</span>
              </div>
              <div class="text-left text-[10px] text-stone-500 mt-0.5">
                Client: <strong>{{ checkoutForm.customer_name || 'Walk-in Client' }}</strong>
              </div>
            </div>

            <!-- Thermal Items -->
            <div class="py-2.5 space-y-2 grow overflow-y-auto my-1">
              <div 
                v-for="(item, idx) in cart" 
                :key="'slip-'+idx"
                class="flex justify-between items-start text-[11px] leading-tight"
              >
                <div class="truncate max-w-[170px]">
                  <div class="font-bold text-stone-900 dark:text-stone-100 truncate">{{ item.name }}</div>
                  <div class="text-[10px] text-stone-400 font-mono">
                    {{ item.quantity }} {{ item.unit }} × ${{ (item.price || 0).toFixed(2) }}
                  </div>
                </div>
                <span class="font-bold text-right font-mono ml-2 tabular-nums">
                  ${{ checkoutLineAmounts(item).gross.toFixed(2) }}
                </span>
              </div>
            </div>

            <!-- Thermal Totals -->
            <div class="pt-2.5 border-t border-dashed border-stone-300 dark:border-stone-700 space-y-1">
              <div class="flex justify-between text-xs">
                <span>Subtotal:</span>
                <span class="font-mono tabular-nums">${{ cartSubtotal.toFixed(2) }}</span>
              </div>

              <div v-if="cartItemDiscounts > 0 || globalDiscountAmount > 0" class="flex justify-between text-[11px] text-rose-500">
                <span>Total Discount:</span>
                <span class="font-mono tabular-nums">-${{ (cartItemDiscounts + globalDiscountAmount).toFixed(2) }}</span>
              </div>

              <div class="flex justify-between font-bold text-sm pt-1 border-t border-stone-200 dark:border-stone-700">
                <span>TOTAL DUE:</span>
                <span class="text-[#7A1A24] dark:text-[#E6C98A] tabular-nums">${{ cartTotal.toFixed(2) }}</span>
              </div>
              <div class="flex justify-between text-[11px] text-stone-500">
                <span>TOTAL KHR:</span>
                <span class="tabular-nums">៛{{ formatKHR(cartTotalKHR) }}</span>
              </div>
              <div class="flex justify-between text-[10px] text-stone-400 pt-1">
                <span>Payment:</span>
                <span>{{ paymentMethod === 'cash' ? 'Cash Tendered' : 'ABA / KHQR (Scan)' }}</span>
              </div>
            </div>

            <!-- Barcode / QR Section -->
            <div class="pt-3 border-t border-dashed border-stone-300 dark:border-stone-700 text-center">
              <ReceiptCode 
                :value="completedInvoice?.invoiceNo || 'PK-00001'" 
                :mode="receiptCodeFormat" 
                :barcode-height="28"
                :qr-size="60"
                caption="Scan for verification"
              />
              <p class="text-[9px] text-stone-400 mt-2">{{ storeSettings?.footerNote }}</p>
            </div>

          </div>

        </div>

      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import Decimal from 'decimal.js'
import { useStoreBranding } from '~/composables/useStoreBranding'
import { checkoutLineAmounts, canSubmitCashTender } from '~/utils/saleWorkflow'

const props = withDefaults(defineProps<{
  modelValue: boolean
  cart: any[]
  cartTotal: number
  cartTotalKHR: number
  cartSubtotal: number
  cartItemDiscounts: number
  globalDiscountAmount: number
  checkoutForm: any
  storeSettings?: any
  completedInvoice?: any
  exchangeRate: number
  receiptCodeFormat?: string
  isProcessing?: boolean
}>(), {
  receiptCodeFormat: 'both',
  isProcessing: false
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'checkout', printFormat: 'a5' | '80mm' | null, tender: { payment_method: 'cash' | 'khqr'; cash_tendered_usd?: number; cash_tendered_khr?: number; change_currency?: 'USD' | 'KHR'; khqr_confirmed?: boolean }): void
}>()

const { storeConfig, storeNameEn, storeNameKm, storeAddress, storePhone, storeLogo } = useStoreBranding()

const activePrintFormat = ref<'a5' | '80mm'>('a5')
const paymentMethod = ref<'scan' | 'cash'>('scan')
const cashReceivedUSD = ref<number | null>(null)
const cashReceivedKHR = ref<number | null>(null)
const changeCurrency = ref<'USD' | 'KHR'>('USD')
const khqrConfirmed = ref(false)
const parseTenderNumber = (value: number | string | null | undefined) => {
  if (value === null || value === undefined || value === '') return 0
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : Number.NaN
}
const totalTenderedKHR = computed(() => {
  const usdVal = parseTenderNumber(cashReceivedUSD.value)
  const khrVal = parseTenderNumber(cashReceivedKHR.value)
  if (!Number.isFinite(usdVal) || !Number.isFinite(khrVal)) return new Decimal(0)
  return new Decimal(usdVal).times(props.exchangeRate).plus(khrVal)
})
const canSubmit = computed(() => {
  if (paymentMethod.value !== 'cash') return khqrConfirmed.value
  return canSubmitCashTender({
    cartTotal: props.cartTotal,
    cartTotalKHR: props.cartTotalKHR,
    exchangeRate: props.exchangeRate,
    cashReceivedUSD: cashReceivedUSD.value,
    cashReceivedKHR: cashReceivedKHR.value
  })
})

function submit(shouldPrint: boolean) {
  if (props.isProcessing || !canSubmit.value) return
  const printFormat = shouldPrint ? activePrintFormat.value : null
  if (paymentMethod.value === 'cash') {
    emit('checkout', printFormat, {
      payment_method: 'cash',
      cash_tendered_usd: Number(cashReceivedUSD.value || 0),
      cash_tendered_khr: Number(cashReceivedKHR.value || 0),
      change_currency: changeCurrency.value
    })
  } else {
    emit('checkout', printFormat, { payment_method: 'khqr', khqr_confirmed: true })
  }
}

defineExpose({ submit })

watch(() => props.modelValue, (open) => {
  if (open) {
    activePrintFormat.value = props.storeSettings?.printFormat === '80mm' ? '80mm' : 'a5'
    paymentMethod.value = 'scan'
    cashReceivedUSD.value = null
    cashReceivedKHR.value = null
    changeCurrency.value = 'USD'
    khqrConfirmed.value = false
  }
})

const previewInvoiceData = computed(() => {
  return {
    reference_no: props.completedInvoice?.invoiceNo || 'POS26/PREVIEW',
    date: props.completedInvoice?.date || new Date().toLocaleDateString('en-GB'),
    time: props.completedInvoice?.time || new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    customer_name: props.checkoutForm?.customer_name || 'Walk-in Client',
    customer_phone: props.checkoutForm?.customer_phone || '',
    payment_method: paymentMethod.value === 'cash' ? 'Cash' : 'ABA / KHQR',
    paid_usd: paymentMethod.value === 'cash' ? (cashReceivedUSD.value || props.cartTotal) : props.cartTotal,
    change_usd: changeDueUSD.value,
    total: props.cartTotal,
    subtotal: props.cartSubtotal,
    itemDiscounts: props.cartItemDiscounts,
    globalDiscount: props.globalDiscountAmount,
    items: props.cart.map(item => {
      const { discount, net } = checkoutLineAmounts(item)
      return {
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        unit: item.unit || 'm',
        discount: discount.toNumber(),
        total: net.toNumber()
      }
    })
  }
})

const setExactCash = () => {
  cashReceivedUSD.value = props.cartTotal
  cashReceivedKHR.value = null
}

const addCashUSD = (amount: number) => {
  cashReceivedUSD.value = new Decimal(cashReceivedUSD.value || 0).plus(amount).toNumber()
}

const rawSurplusKHR = computed(() => {
  if (paymentMethod.value !== 'cash') return new Decimal(0)
  const usdVal = typeof cashReceivedUSD.value === 'number' && Number.isFinite(cashReceivedUSD.value) ? cashReceivedUSD.value : 0
  const khrVal = typeof cashReceivedKHR.value === 'number' && Number.isFinite(cashReceivedKHR.value) ? cashReceivedKHR.value : 0
  if (khrVal === 0) {
    return Decimal.max(0, new Decimal(usdVal).minus(props.cartTotal)).times(props.exchangeRate)
  }
  return Decimal.max(0, totalTenderedKHR.value.minus(props.cartTotalKHR))
})

const changeDueKHR = computed(() => {
  if (paymentMethod.value !== 'cash' || changeCurrency.value !== 'KHR') return 0
  return rawSurplusKHR.value.div(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).times(100).toNumber()
})

const changeDueUSD = computed(() => {
  if (paymentMethod.value !== 'cash' || changeCurrency.value !== 'USD') return 0
  return rawSurplusKHR.value.div(props.exchangeRate).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber()
})

const formatKHR = (val: number) => {
  return new Intl.NumberFormat('km-KH').format(val || 0)
}

const close = () => {
  if (!props.isProcessing) emit('update:modelValue', false)
}
</script>
