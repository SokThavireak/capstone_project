<template>
  <div id="printInvoiceContainer" class="hidden print:block text-black bg-white">
    <!-- FORMAT A: TRUE AUTHENTIC ATELIER A5 INVOICE (148mm x 210mm) -->
    <div v-if="activePrintFormat === 'a5'" class="a5-print-wrapper mx-auto bg-white">
      <InvoiceA5Invoice 
        :invoice-data="preparedInvoiceData" 
        :store-settings="storeSettings" 
        :exchange-rate="exchangeRate" 
      />
    </div>

    <!-- FORMAT B: 80mm THERMAL SLIP -->
    <div v-else class="w-[80mm] mx-auto p-4 font-mono text-xs bg-white text-stone-900">
      <div class="text-center mb-3">
        <div v-if="storeLogo" class="w-12 h-12 mx-auto mb-1 rounded flex items-center justify-center">
          <img :src="storeLogo" :alt="storeNameEn" class="max-w-full max-h-full object-contain" />
        </div>
        <h2 class="font-bold text-base mb-0.5 font-serif">{{ storeNameEn }}</h2>
        <p class="text-xs">{{ storeNameKm }}</p>
        <p class="text-[10px] text-stone-600">{{ storeAddress }}</p>
        <p class="text-[10px] text-stone-600">Tel: {{ storePhone }}</p>
        <div class="border-b-2 border-dashed border-stone-400 my-2"></div>
        <p class="text-xs text-left">Date: {{ completedInvoice?.date || new Date().toLocaleString() }}</p>
        <p class="text-xs text-left">Invoice: {{ completedInvoice?.invoiceNo || 'POS26/0030' }}</p>
        <p class="text-xs text-left">Client: {{ completedInvoice?.customerName || checkoutForm?.customer_name || 'General Customer' }}</p>
        <div class="border-b-2 border-dashed border-stone-400 my-2"></div>
      </div>
      
      <div class="mb-3 space-y-1">
        <div 
          v-for="(item, printIdx) in (completedInvoice?.items?.length ? completedInvoice.items : cart)" 
          :key="'print-80-'+(item.cartItemId || item.id || printIdx)+'-'+printIdx" 
          class="flex justify-between text-xs"
        >
          <div class="w-3/5">
            <div class="truncate font-bold">{{ item.name }}</div>
            <div class="text-[10px] text-stone-600">({{ item.code }}) • {{ item.quantity }}{{ item.unit }}</div>
          </div>
          <span class="tabular-nums">${{ Number(item.net_line_total ?? item.price * item.quantity).toFixed(2) }}</span>
        </div>
      </div>

      <div class="border-t-2 border-dashed border-stone-400 pt-2 mb-3">
        <div class="flex justify-between font-bold text-sm">
          <span>TOTAL:</span>
          <span class="tabular-nums">${{ (completedInvoice?.total ?? cartTotal).toFixed(2) }}</span>
        </div>
        <div class="flex justify-between font-bold text-xs mt-0.5">
          <span>TOTAL KHR:</span>
          <span class="tabular-nums">៛{{ formatKHR(completedInvoice?.totalKHR ?? cartTotalKHR) }}</span>
        </div>
        <div class="text-[11px] text-stone-600 mt-1">
          Payment: {{ completedInvoice?.paymentMethod || (paymentMethod === 'cash' ? 'Cash' : 'Scan') }}
        </div>
      </div>

      <div class="text-center mt-3 pt-2 border-t border-dashed border-stone-300">
        <ReceiptCode 
          :value="completedInvoice?.invoiceNo || 'POS26/0030'" 
          mode="both" 
          :barcode-height="30"
          :qr-size="65"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStoreBranding } from '~/composables/useStoreBranding'

const props = withDefaults(defineProps<{
  activePrintFormat?: 'a5' | '80mm'
  completedInvoice?: any
  cart?: any[]
  cartTotal?: number
  cartTotalKHR?: number
  checkoutForm?: any
  storeSettings?: any
  exchangeRate?: number
  paymentMethod?: string
}>(), {
  activePrintFormat: 'a5',
  cart: () => [],
  cartTotal: 0,
  cartTotalKHR: 0,
  exchangeRate: 4050,
  paymentMethod: 'scan'
})

const { storeNameEn, storeNameKm, storeAddress, storePhone, storeLogo } = useStoreBranding()

const preparedInvoiceData = computed(() => {
  const items = props.completedInvoice?.items?.length ? props.completedInvoice.items : props.cart
  return {
    reference_no: props.completedInvoice?.invoiceNo || 'POS26/0030',
    date: props.completedInvoice?.date,
    customer_name: props.completedInvoice?.customerName || props.checkoutForm?.customer_name || 'General Customer',
    customer_phone: props.completedInvoice?.customerPhone || props.checkoutForm?.customer_phone || '',
    customer_address: props.checkoutForm?.customer_address || '',
    items: items || [],
    total: props.completedInvoice?.total ?? props.cartTotal,
    grand_total: props.completedInvoice?.total ?? props.cartTotal,
    paidAmount: props.completedInvoice?.total ?? props.cartTotal,
    payment_status: 'Paid',
    created_by: props.storeSettings?.cashierName || 'SEANG Kimpheng',
    exchangeRate: props.exchangeRate || 4050
  }
})

const formatKHR = (val: number) => {
  return new Intl.NumberFormat('km-KH').format(val || 0)
}
</script>
