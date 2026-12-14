<template>
  <div class="a5-invoice-root bg-white text-stone-900 font-sans select-none">
    <!-- Standalone A5 Page Container: 148mm x 210mm (ISO A5 portrait) -->
    <div class="a5-page-sheet mx-auto bg-white flex flex-col justify-between text-[11px] leading-normal text-stone-900">
      
      <!-- TOP SECTION -->
      <div>
        <!-- 1. Header: Authentic Logo, Bilingual Store Name & Document Title -->
        <header class="flex items-start justify-between pb-3.5 border-b-2 border-stone-900">
          <div class="flex items-start gap-3.5">
            <!-- Authentic Store Logo -->
            <div class="w-14 h-14 shrink-0 flex items-center justify-center">
              <img 
                v-if="storeLogo" 
                :src="storeLogo" 
                :alt="storeNameEn" 
                class="max-w-full max-h-full object-contain"
              />
              <div v-else class="w-12 h-12 rounded-xl bg-stone-900 text-white flex items-center justify-center font-bold text-xs">
                PK
              </div>
            </div>

            <!-- Store Details -->
            <div class="space-y-0.5 max-w-[280px]">
              <h1 class="text-base font-bold text-stone-950 font-serif leading-tight">
                {{ storeNameKm }}
              </h1>
              <p class="text-[11px] font-bold text-[#8B263E] tracking-wider uppercase font-sans">
                {{ storeNameEn }}
              </p>
              <p class="text-[9.5px] text-stone-600 leading-snug font-khmer mt-0.5">
                {{ storeAddress }}
              </p>
              <p class="text-[9.5px] text-stone-600 font-mono">
                Tel: {{ storePhone }}
              </p>
            </div>
          </div>

          <!-- Document Tag & Scannable Code 128 Barcode -->
          <div class="text-right flex flex-col items-end">
            <span class="inline-block px-2 py-0.5 bg-stone-100 text-stone-900 font-black text-[11px] tracking-wider uppercase rounded">
              វិក្កយបត្រ / INVOICE
            </span>

            <!-- Scannable Code 128 Barcode: Encodes the real transaction invoice ID -->
            <div class="mt-1.5 flex flex-col items-end">
              <Barcode128 
                v-if="invoiceId"
                :value="invoiceId" 
                :height="26" 
                svg-width="135px" 
                :show-text="false" 
              />
              <span class="font-mono font-bold text-[10px] tracking-widest text-stone-900 mt-0.5">
                #{{ invoiceId }}
              </span>
            </div>
          </div>
        </header>

        <!-- 2. Invoice Metadata Grid -->
        <div class="grid grid-cols-2 gap-4 py-2.5 border-b border-stone-200 text-[10px]">
          <!-- Customer Info -->
          <div class="space-y-0.5">
            <div class="flex">
              <span class="w-24 text-stone-500 font-medium">អតិថិជន / Client:</span>
              <span class="font-bold text-stone-900 truncate">{{ customerName }}</span>
            </div>
            <div v-if="customerPhone" class="flex">
              <span class="w-24 text-stone-500 font-medium">ទូរស័ព្ទ / Phone:</span>
              <span class="font-mono text-stone-800">{{ customerPhone }}</span>
            </div>
            <div class="flex">
              <span class="w-24 text-stone-500 font-medium">ការទូទាត់ / Mode:</span>
              <span class="font-medium text-stone-800">{{ paymentMethodLabel }}</span>
            </div>
          </div>

          <!-- Transaction Info -->
          <div class="space-y-0.5 text-right sm:text-left">
            <div class="flex sm:justify-start justify-end">
              <span class="w-24 text-stone-500 font-medium">កាលបរិច្ឆេទ / Date:</span>
              <span class="font-mono text-stone-800">{{ invoiceDate }} {{ invoiceTime }}</span>
            </div>
            <div class="flex sm:justify-start justify-end">
              <span class="w-24 text-stone-500 font-medium">អ្នកគិតលុយ / Staff:</span>
              <span class="font-medium text-stone-900">{{ cashierName }}</span>
            </div>
            <div class="flex sm:justify-start justify-end">
              <span class="w-24 text-stone-500 font-medium">អត្រាប្តូរ / Rate:</span>
              <span class="font-mono text-stone-800">$1 = ៛{{ formattedExchangeRate }}</span>
            </div>
          </div>
        </div>

        <!-- 3. Minimal Professional Product Table -->
        <div class="mt-2.5">
          <table class="w-full border-collapse text-[10px]">
            <thead>
              <tr class="border-b-2 border-stone-900 text-stone-900 font-bold uppercase tracking-wider text-[9px]">
                <th class="py-1.5 px-1 text-center w-6">#</th>
                <th class="py-1.5 px-2 text-left">បរិយាយ / Description</th>
                <th class="py-1.5 px-2 text-center w-14">ចំនួន / Qty</th>
                <th class="py-1.5 px-2 text-right w-16">តំលៃ / Price</th>
                <th class="py-1.5 px-2 text-right w-16">បញ្ចុះ / Disc</th>
                <th class="py-1.5 px-2 text-right w-20">សរុប / Total</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stone-200 text-[10px]">
              <tr 
                v-for="(item, idx) in lineItems" 
                :key="'item-'+idx" 
                class="align-top"
              >
                <td class="py-1.5 px-1 text-center font-mono text-stone-500">
                  {{ idx + 1 }}
                </td>
                <td class="py-1.5 px-2">
                  <span class="font-bold text-stone-950 block leading-tight font-khmer">
                    {{ item.name }}
                  </span>
                  <div class="text-[8.5px] font-mono text-stone-500 flex items-center gap-1.5 mt-0.5">
                    <span v-if="item.code">SKU: {{ item.code }}</span>
                    <span v-if="item.colorName">• {{ item.colorName }}</span>
                  </div>
                </td>
                <td class="py-1.5 px-2 text-center font-mono whitespace-nowrap text-stone-800 tabular-nums">
                  {{ item.formattedQty }} <span class="font-khmer text-[9px]">{{ item.unitLabel }}</span>
                </td>
                <td class="py-1.5 px-2 text-right font-mono whitespace-nowrap text-stone-800 tabular-nums">
                  ${{ item.price.toFixed(2) }}
                </td>
                <td class="py-1.5 px-2 text-right font-mono whitespace-nowrap text-stone-600 tabular-nums">
                  {{ item.discountDisplay }}
                </td>
                <td class="py-1.5 px-2 text-right font-mono font-bold text-stone-950 whitespace-nowrap tabular-nums">
                  ${{ item.subtotal.toFixed(2) }}
                </td>
              </tr>

              <!-- Fallback if no items -->
              <tr v-if="lineItems.length === 0">
                <td colspan="6" class="py-4 text-center text-stone-400 italic">
                  No line items recorded for this invoice.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- BOTTOM SECTION: FINANCIAL SUMMARY, VERIFIED QR (IF ANY), & SIGNATURES -->
      <div class="mt-4 pt-3 border-t-2 border-stone-900">
        <div class="grid grid-cols-12 gap-4 items-start">
          
          <!-- LEFT COLUMN: Payment Security Note & Verified QR Codes (if configured) -->
          <div class="col-span-7 pr-2">
            <!-- If approved payment QR codes are configured in store.config.ts -->
            <div v-if="verifiedPaymentQrs.length > 0" class="flex gap-2 items-start mb-2">
              <div 
                v-for="qr in verifiedPaymentQrs" 
                :key="qr.id"
                class="p-2 border border-stone-200 rounded-xl bg-stone-50/50 flex flex-col items-center text-center flex-1"
              >
                <span class="text-[8.5px] font-bold text-stone-900 font-khmer">{{ qr.labelKm }}</span>
                <span class="text-[7.5px] text-stone-500 uppercase">{{ qr.labelEn }}</span>
                
                <img 
                  v-if="qr.qrAssetUrl" 
                  :src="qr.qrAssetUrl" 
                  :alt="qr.accountName" 
                  class="w-16 h-16 object-contain my-1 bg-white p-0.5 rounded border border-stone-200"
                />
                
                <span class="font-mono font-bold text-[8.5px] text-stone-900">{{ qr.accountNumber }}</span>
                <span class="text-[7.5px] text-stone-600 uppercase">{{ qr.accountName }}</span>
              </div>
            </div>

            <!-- Standard Clean Boutique Notice (When no unverified QR codes are injected) -->
            <div class="space-y-1">
              <p class="text-[10px] font-bold text-stone-900 font-serif">
                {{ storeConfig.invoice.footerNote || 'Thank you for your valued patronage! សូមអរគុណ!' }}
              </p>
              <p class="text-[8.5px] text-stone-500 leading-relaxed font-khmer">
                ទំនិញដែលបានទិញរួច អាចប្តូរបានក្នុងរយៈពេល ៣ថ្ងៃ ដោយភ្ជាប់មកជាមួយវិក្កយបត្រនេះ។
              </p>
              <p class="text-[8px] text-stone-400 font-mono">
                Authentic Cambodian Sacred Silk • Handcrafted Heritage
              </p>
            </div>
          </div>

          <!-- RIGHT COLUMN: Financial Totals Breakdown -->
          <div class="col-span-5 bg-stone-50/80 p-2.5 rounded-xl border border-stone-200 space-y-1.5 text-[10px]">
            <div class="flex justify-between text-stone-600">
              <span>សរុបរង / Subtotal:</span>
              <span class="font-mono tabular-nums font-medium text-stone-900">${{ subtotalUSD.toFixed(2) }}</span>
            </div>
            
            <div v-if="discountTotalUSD > 0" class="flex justify-between text-[#8B263E]">
              <span>បញ្ចុះតំលៃ / Discount:</span>
              <span class="font-mono tabular-nums font-medium">-${{ discountTotalUSD.toFixed(2) }}</span>
            </div>

            <div class="pt-1.5 border-t border-stone-300 flex justify-between items-baseline font-bold text-stone-950">
              <span class="text-[10.5px]">សរុប / Total (USD):</span>
              <span class="font-mono text-sm tabular-nums text-stone-950">${{ totalUSD.toFixed(2) }}</span>
            </div>

            <div class="flex justify-between text-stone-600 text-[9.5px]">
              <span>ជារៀល / Total (KHR):</span>
              <span class="font-mono font-bold text-stone-900 tabular-nums">៛{{ formattedTotalKHR }}</span>
            </div>

            <template v-if="settlement.isExchange">
              <div v-if="invoiceData?.replaces_reference_no" class="pt-1 border-t border-dashed border-stone-300 flex justify-between text-stone-500 text-[9px]">
                <span>Original Invoice:</span>
                <span class="font-mono font-bold">{{ invoiceData.replaces_reference_no }}</span>
              </div>
              <div class="pt-1 border-t border-dashed border-stone-300 flex justify-between text-stone-600 text-[9.5px]">
                <span>Transferred Value:</span>
                <span class="font-mono tabular-nums">${{ settlement.transferredUSD.toFixed(2) }}</span>
              </div>
              <div class="flex justify-between text-stone-600 text-[9.5px]">
                <span>Additional Payment:</span>
                <span class="font-mono tabular-nums">${{ settlement.additionalUSD.toFixed(2) }}</span>
              </div>
              <div class="flex justify-between text-emerald-700 font-bold text-[9.5px]">
                <span>Total Settled ({{ settlement.paymentStatus }}):</span>
                <span class="font-mono tabular-nums">${{ settlement.totalSettledUSD.toFixed(2) }}</span>
              </div>
            </template>
            <div v-else class="pt-1 border-t border-dashed border-stone-300 flex justify-between text-stone-600 text-[9.5px]">
              <span>ប្រាក់បានបង់ / Paid:</span>
              <span class="font-mono tabular-nums">${{ paidUSD.toFixed(2) }}</span>
            </div>

            <div v-if="changeUSD > 0" class="flex justify-between text-emerald-700 font-medium text-[9.5px]">
              <span>ប្រាក់អាប់ / Change:</span>
              <span class="font-mono tabular-nums">${{ changeUSD.toFixed(2) }}</span>
            </div>

            <div class="flex justify-between text-stone-600 text-[9.5px]">
              <span>នៅសល់ / Balance:</span>
              <span class="font-mono tabular-nums font-bold" :class="balanceUSD > 0 ? 'text-[#8B263E]' : 'text-stone-900'">
                ${{ balanceUSD.toFixed(2) }}
              </span>
            </div>
          </div>
        </div>

        <!-- 4. Restrained Signature Lines -->
        <div v-if="storeConfig.invoice.showSellerSignature || storeConfig.invoice.showBuyerSignature" class="mt-6 pt-2 flex justify-between items-end text-[9.5px] text-stone-700">
          <div v-if="storeConfig.invoice.showSellerSignature" class="text-left w-36">
            <p class="font-bold text-stone-900 font-khmer mb-6">អ្នកលក់ / Seller</p>
            <div class="border-b border-stone-300 w-32"></div>
          </div>
          <div v-if="storeConfig.invoice.showBuyerSignature" class="text-right w-36 ml-auto">
            <p class="font-bold text-stone-900 font-khmer mb-6">អ្នកទិញ / Customer</p>
            <div class="border-b border-stone-300 w-32 ml-auto"></div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import Decimal from 'decimal.js'
import { computed } from 'vue'
import { storeConfig } from '~/config/store.config'
import { receiptSettlementSummary } from '~/utils/saleWorkflow'

const props = withDefaults(defineProps<{
  invoiceData?: any
  exchangeRate?: number
}>(), {
  invoiceData: () => ({}),
  exchangeRate: 4100
})

// Brand Details from Master Configuration
const storeNameEn = computed(() => storeConfig.identity.nameEn)
const storeNameKm = computed(() => storeConfig.identity.nameKm)
const storePhone = computed(() => storeConfig.contact.phone)
const storeAddress = computed(() => storeConfig.contact.addressKm)
const storeLogo = computed(() => storeConfig.identity.logo)

// Verified Payment QR Assets from Master Configuration
const verifiedPaymentQrs = computed(() => {
  return (storeConfig.invoice.paymentQrCodes || []).filter(qr => qr.isVerified)
})

// Invoice Metadata: strictly derived from the passed real transaction
const invoiceId = computed(() => {
  return props.invoiceData?.reference_no || props.invoiceData?.invoiceNo || props.invoiceData?.id || ''
})

const invoiceDate = computed(() => {
  if (props.invoiceData?.createdAt) {
    try {
      return new Date(props.invoiceData.createdAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Phnom_Penh' })
    } catch (e) {}
  }
  return props.invoiceData?.date || new Date().toLocaleDateString('en-GB', { timeZone: 'Asia/Phnom_Penh' })
})

const invoiceTime = computed(() => {
  if (props.invoiceData?.createdAt) {
    return new Date(props.invoiceData.createdAt).toLocaleTimeString('en-GB', { timeZone: 'Asia/Phnom_Penh', hour: '2-digit', minute: '2-digit' })
  }
  return props.invoiceData?.time || ''
})

const customerName = computed(() => {
  return props.invoiceData?.customer_name || props.invoiceData?.customerName || 'Walk-in Client'
})

const customerPhone = computed(() => {
  return props.invoiceData?.customer_phone || props.invoiceData?.customerPhone || ''
})

const cashierName = computed(() => {
  return props.invoiceData?.created_by || props.invoiceData?.cashierName || 'Staff'
})

const paymentMethodLabel = computed(() => {
  return props.invoiceData?.payment_method || props.invoiceData?.paymentMethod || 'Cash'
})

// Dynamic Exchange Rate (Sale-specific or global rate)
const currentExchangeRate = computed(() => {
  return Number(props.invoiceData?.exchange_rate ?? props.invoiceData?.exchangeRate) || Number(props.exchangeRate) || 4100
})

const formattedExchangeRate = computed(() => {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(currentExchangeRate.value)
})

// Line Items: Formatted from real transaction records
const lineItems = computed(() => {
  const items = props.invoiceData?.items || []
  return items.map((item: any) => {
    const qty = Number(item.quantity) || 1
    const price = Number(item.price) || 0
    let discountAmount = 0
    let discountDisplay = '—'

    if (item.discount && item.discount > 0) {
      if (item.discountType === 'percent') {
        discountAmount = (price * qty * item.discount) / 100
        discountDisplay = `-${item.discount}%`
      } else {
        discountAmount = Math.min(price * qty, Number(item.discount))
        discountDisplay = `-$${discountAmount.toFixed(2)}`
      }
    }

    const subtotal = Number(item.net_line_total ?? Math.max(0, (price * qty) - discountAmount))

    // Unit label in Khmer
    let unitLabel = item.unit || 'm'
    if (unitLabel === 'kben') unitLabel = 'ក្បិន'
    else if (unitLabel === 'm' || unitLabel === 'Meter') unitLabel = 'ម៉ែត្រ'
    else if (unitLabel === 'pcs' || unitLabel === 'Piece') unitLabel = 'ដុំ'
    else if (unitLabel === 'roll' || unitLabel === 'Roll') unitLabel = 'រមូរ'

    return {
      name: item.name || 'Silk Fabric',
      code: item.code || item.product_code || '',
      colorName: item.colorName || '',
      price,
      quantity: qty,
      formattedQty: qty.toFixed(2),
      unitLabel,
      discountDisplay,
      subtotal
    }
  })
})

// Financial Calculations
const subtotalUSD = computed(() => {
  if (props.invoiceData?.subtotal !== undefined) return Number(props.invoiceData.subtotal)
  return lineItems.value.reduce((acc, it) => acc + (it.price * it.quantity), 0)
})

const discountTotalUSD = computed(() => {
  if (props.invoiceData?.exchange_rate && props.invoiceData?.total !== undefined) {
    return Decimal.max(0, new Decimal(subtotalUSD.value).minus(props.invoiceData.total)).toDecimalPlaces(2).toNumber()
  }
  if (props.invoiceData?.itemDiscounts !== undefined || props.invoiceData?.globalDiscount !== undefined) {
    return (Number(props.invoiceData.itemDiscounts) || 0) + (Number(props.invoiceData.globalDiscount) || 0)
  }
  const gross = lineItems.value.reduce((acc, it) => acc + (it.price * it.quantity), 0)
  const net = lineItems.value.reduce((acc, it) => acc + it.subtotal, 0)
  return Math.max(0, gross - net)
})

const totalUSD = computed(() => {
  if (props.invoiceData?.total !== undefined) return Number(props.invoiceData.total)
  if (props.invoiceData?.grand_total !== undefined) return Number(props.invoiceData.grand_total)
  return Math.max(0, subtotalUSD.value - discountTotalUSD.value)
})

const formattedTotalKHR = computed(() => {
  const riel = props.invoiceData?.totalKHR ?? new Decimal(totalUSD.value).times(currentExchangeRate.value).toDecimalPlaces(0).toNumber()
  return new Intl.NumberFormat('km-KH').format(riel)
})

const settlement = computed(() => receiptSettlementSummary({
  ...props.invoiceData,
  total: totalUSD.value,
}))

const paidUSD = computed(() => settlement.value.paidDisplayUSD)

const changeUSD = computed(() => settlement.value.changeUSD)

const balanceUSD = computed(() => settlement.value.balanceDueUSD)
</script>

<style scoped>
/* ISO A5 Dimensions: 148mm x 210mm portrait */
.a5-page-sheet {
  width: 148mm;
  min-height: 205mm;
  padding: 5mm 6mm;
  box-sizing: border-box;
}

@media print {
  .a5-invoice-root {
    background: #FFFFFF !important;
    print-color-adjust: exact;
  }

  .a5-page-sheet {
    width: 100% !important;
    min-height: 100% !important;
    padding: 0 !important;
    margin: 0 !important;
  }
}
</style>
