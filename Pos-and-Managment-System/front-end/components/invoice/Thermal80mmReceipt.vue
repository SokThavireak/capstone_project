<template>
  <div
    class="thermal-80mm-root w-[80mm] max-w-full mx-auto bg-white text-stone-950 font-mono text-xs p-4 print:p-2 leading-snug"
    data-testid="thermal-80mm-receipt"
  >
    <!-- Store Header -->
    <header class="text-center pb-2.5 border-b border-dashed border-stone-400">
      <div v-if="storeLogo" class="w-11 h-11 mx-auto mb-1 rounded overflow-hidden flex items-center justify-center">
        <img :src="storeLogo" :alt="storeNameEn" class="max-w-full max-h-full object-contain" />
      </div>
      <h2 class="font-serif font-black text-base text-[#7A1A24] uppercase tracking-wider">
        {{ storeNameEn }}
      </h2>
      <p class="text-[10px] text-stone-600 font-khmer">{{ storeNameKm }}</p>
      <p class="text-[10px] text-stone-500 mt-0.5">{{ storeAddress }}</p>
      <p class="text-[10px] text-stone-500">Tel: {{ storePhone }}</p>
    </header>

    <!-- Transaction Metadata -->
    <div class="py-2 border-b border-dashed border-stone-400 space-y-0.5 text-[11px]">
      <div class="flex justify-between">
        <span class="text-stone-500">Invoice:</span>
        <strong class="text-stone-950">{{ invoiceRef }}</strong>
      </div>
      <div class="flex justify-between">
        <span class="text-stone-500">Status:</span>
        <strong class="uppercase">{{ invoiceStatus }}</strong>
      </div>
      <div v-if="originalInvoiceRef" class="flex justify-between">
        <span class="text-stone-500">Original Invoice:</span>
        <strong>{{ originalInvoiceRef }}</strong>
      </div>
      <div class="flex justify-between">
        <span class="text-stone-500">Date:</span>
        <span>{{ formattedDate }} {{ formattedTime }}</span>
      </div>
      <div class="flex justify-between">
        <span class="text-stone-500">Cashier:</span>
        <span>{{ cashierName }}</span>
      </div>
      <div class="flex justify-between">
        <span class="text-stone-500">Customer:</span>
        <span>{{ customerName }}</span>
      </div>
    </div>

    <!-- Line Items -->
    <div class="py-2 border-b border-dashed border-stone-400 space-y-2">
      <div
        v-for="(item, idx) in lineItems"
        :key="'80mm-item-' + (item.id || idx) + '-' + idx"
        class="flex justify-between items-start gap-2 text-[11px]"
      >
        <div class="min-w-0 flex-1">
          <div class="font-bold text-stone-950 break-words">{{ item.name }}</div>
          <div class="text-[10px] text-stone-500">
            {{ item.quantity }} {{ item.unit }} × ${{ item.price.toFixed(2) }}
          </div>
        </div>
        <span class="font-bold tabular-nums shrink-0">${{ item.total.toFixed(2) }}</span>
      </div>
    </div>

    <!-- Financial Settlement Breakdown -->
    <div class="py-2 border-b border-dashed border-stone-400 space-y-1 text-[11px]">
      <div class="flex justify-between text-stone-600">
        <span>Subtotal:</span>
        <span class="tabular-nums">${{ subtotalUSD.toFixed(2) }}</span>
      </div>
      <div v-if="discountTotalUSD > 0" class="flex justify-between text-rose-700">
        <span>Discount:</span>
        <span class="tabular-nums">-${{ discountTotalUSD.toFixed(2) }}</span>
      </div>
      <div class="flex justify-between font-bold text-sm pt-1 border-t border-stone-300">
        <span>TOTAL (USD):</span>
        <span class="tabular-nums">${{ settlement.totalUSD.toFixed(2) }}</span>
      </div>
      <div class="flex justify-between text-stone-600">
        <span>TOTAL (KHR):</span>
        <span class="tabular-nums">៛{{ formattedTotalKHR }}</span>
      </div>

      <template v-if="settlement.isExchange">
        <div class="pt-1 border-t border-dashed border-stone-300 flex justify-between">
          <span>Transferred Payment:</span>
          <span class="tabular-nums">${{ settlement.transferredUSD.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between">
          <span>Additional Payment:</span>
          <span class="tabular-nums">${{ settlement.additionalUSD.toFixed(2) }}</span>
        </div>
        <div class="flex justify-between font-bold text-emerald-800">
          <span>Total Settled:</span>
          <span class="tabular-nums">${{ settlement.totalSettledUSD.toFixed(2) }}</span>
        </div>
      </template>
      <div v-else class="pt-1 border-t border-dashed border-stone-300 flex justify-between">
        <span>Paid:</span>
        <span class="tabular-nums">${{ settlement.paidDisplayUSD.toFixed(2) }}</span>
      </div>

      <div v-if="settlement.changeUSD > 0" class="flex justify-between text-emerald-800">
        <span>Change (USD):</span>
        <span class="tabular-nums">${{ settlement.changeUSD.toFixed(2) }}</span>
      </div>
      <div v-if="changeKHR > 0" class="flex justify-between text-emerald-800">
        <span>Change (KHR):</span>
        <span class="tabular-nums">៛{{ formatKHR(changeKHR) }}</span>
      </div>

      <div class="flex justify-between font-bold">
        <span>Balance Due:</span>
        <span class="tabular-nums">${{ settlement.balanceDueUSD.toFixed(2) }}</span>
      </div>
      <div class="flex justify-between">
        <span>Payment Status:</span>
        <strong class="uppercase">{{ settlement.paymentStatus }}</strong>
      </div>
      <div class="flex justify-between text-[10px] text-stone-500">
        <span>Payment Method:</span>
        <span class="uppercase">{{ paymentMethodLabel }}</span>
      </div>
    </div>

    <!-- Verification Code & Footer -->
    <div class="pt-3 text-center">
      <ReceiptCode
        v-if="invoiceRef"
        :value="invoiceRef"
        mode="both"
        :barcode-height="28"
        :qr-size="60"
        caption="Scan for verification"
      />
      <p class="text-[9.5px] text-stone-500 mt-2">
        {{ storeConfig.invoice.footerNote || 'Thank you for your valued patronage!' }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import Decimal from 'decimal.js'
import { computed } from 'vue'
import { storeConfig } from '~/config/store.config'
import { useStoreBranding } from '~/composables/useStoreBranding'
import { receiptSettlementSummary } from '~/utils/saleWorkflow'

const props = withDefaults(defineProps<{
  invoiceData?: any
  exchangeRate?: number
}>(), {
  invoiceData: () => ({}),
  exchangeRate: 4100
})

const { storeNameEn, storeNameKm, storeAddress, storePhone, storeLogo } = useStoreBranding()

const invoiceRef = computed(() => props.invoiceData?.reference_no || props.invoiceData?.invoiceNo || '')
const invoiceStatus = computed(() => props.invoiceData?.invoice_status || 'NEW')
const originalInvoiceRef = computed(() => {
  if (props.invoiceData?.replaces_reference_no) return props.invoiceData.replaces_reference_no
  if (props.invoiceData?.replaces_sale_id) return `#${props.invoiceData.replaces_sale_id}`
  return ''
})

const formattedDate = computed(() => {
  if (props.invoiceData?.createdAt) {
    try {
      return new Date(props.invoiceData.createdAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Phnom_Penh' })
    } catch {}
  }
  return props.invoiceData?.date || ''
})

const formattedTime = computed(() => {
  if (props.invoiceData?.createdAt) {
    try {
      return new Date(props.invoiceData.createdAt).toLocaleTimeString('en-GB', {
        timeZone: 'Asia/Phnom_Penh',
        hour: '2-digit',
        minute: '2-digit'
      })
    } catch {}
  }
  return props.invoiceData?.time || ''
})

const cashierName = computed(() => props.invoiceData?.created_by || props.invoiceData?.cashierName || 'Staff')
const customerName = computed(() => props.invoiceData?.customer_name || props.invoiceData?.customerName || 'Walk-in Client')
const paymentMethodLabel = computed(() => props.invoiceData?.payment_method || props.invoiceData?.paymentMethod || 'cash')
const currentExchangeRate = computed(() => Number(props.invoiceData?.exchange_rate ?? props.invoiceData?.exchangeRate) || props.exchangeRate || 4100)

const lineItems = computed(() => {
  return (props.invoiceData?.items || []).map((item: any) => {
    const qty = Number(item.quantity) || 0
    const price = Number(item.price) || 0
    const total = Number(item.net_line_total ?? (price * qty))
    return {
      id: item.id,
      name: item.name || 'Item',
      unit: item.unit || 'm',
      quantity: qty,
      price,
      total
    }
  })
})

const subtotalUSD = computed(() => {
  if (props.invoiceData?.subtotal !== undefined) return Number(props.invoiceData.subtotal)
  return lineItems.value.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0)
})

const totalUSD = computed(() => Number(props.invoiceData?.total ?? props.invoiceData?.grand_total ?? subtotalUSD.value))

const discountTotalUSD = computed(() => {
  return Decimal.max(0, new Decimal(subtotalUSD.value).minus(totalUSD.value)).toDecimalPlaces(2).toNumber()
})

const settlement = computed(() => receiptSettlementSummary({
  ...props.invoiceData,
  total: totalUSD.value,
}))

const changeKHR = computed(() => Number(props.invoiceData?.change_khr || 0))

const formatKHR = (val: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(val || 0))

const formattedTotalKHR = computed(() => {
  const riel = props.invoiceData?.totalKHR ?? new Decimal(totalUSD.value).times(currentExchangeRate.value).div(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).times(100).toNumber()
  return formatKHR(riel)
})
</script>
