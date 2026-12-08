<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200 space-y-6">
    <!-- Header -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-stone-200/80 dark:border-stone-800 gap-4 print:hidden">
      <div>
        <h1 class="text-xl md:text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
          {{ $t('nav.sales') }}
        </h1>
        <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
          {{ $t('subtitles.sales') }}
        </p>
      </div>
      <div class="flex relative w-full md:w-auto gap-2 md:gap-4">
        <NuxtLink 
          to="/pos" 
          class="w-full md:w-auto bg-[#8B263E] hover:bg-[#721F32] text-white px-5 py-2.5 rounded-xl font-medium text-xs md:text-sm shadow-sm transition whitespace-nowrap text-center inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          <span>{{ $t('actions.add') }}</span>
        </NuxtLink>
      </div>
    </div>

    <!-- Table Card -->
    <div class="bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-200/70 dark:border-stone-800/80 flex-grow overflow-hidden flex flex-col print:hidden">
      <div class="overflow-x-auto flex-grow h-full">
        <table class="w-full text-left border-collapse whitespace-nowrap">
          <thead class="bg-stone-50/80 dark:bg-stone-900/90 text-stone-500 dark:text-stone-400 border-b border-stone-200/80 dark:border-stone-800 text-xs font-semibold uppercase tracking-wider sticky top-0 z-10">
            <tr>
              <th class="p-4">{{ $t('table.reference_no') }}</th>
              <th class="p-4">{{ $t('table.date_time') }}</th>
              <th class="p-4">{{ $t('table.customer') }}</th>
              <th class="p-4">{{ $t('table.cashier') }}</th>
              <th class="p-4">{{ $t('table.status') }}</th>
              <th class="p-4">{{ $t('table.payment') }}</th>
              <th class="p-4 text-right">{{ $t('table.grand_total') }}</th>
              <th class="p-4 text-center">{{ $t('table.actions') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100 dark:divide-stone-800/60 text-sm">
            <tr v-if="filteredSales.length === 0">
              <td colspan="8" class="p-12 text-center text-stone-400 dark:text-stone-500">
                <div class="flex flex-col items-center justify-center max-w-sm mx-auto">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-stone-400 mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p class="font-medium text-sm text-stone-700 dark:text-stone-300">
                    <span v-if="searchQuery">No transactions matching "{{ searchQuery }}"</span>
                    <span v-else>{{ $t('empty.no_sales') }}</span>
                  </p>
                  <p class="text-xs text-stone-400 mt-1">
                    <span v-if="searchQuery">Try adjusting your search query or clear the filter</span>
                    <span v-else>{{ $t('empty.no_sales_sub') }}</span>
                  </p>
                </div>
              </td>
            </tr>
            <tr 
              v-for="sale in filteredSales" 
              :key="sale.id" 
              class="hover:bg-stone-50/80 dark:hover:bg-stone-800/40 transition"
            >
              <td class="p-4 font-mono font-medium text-xs text-[#8B263E] dark:text-[#E6C98A]">{{ sale.reference_no }}</td>
              <td class="p-4 text-xs text-stone-600 dark:text-stone-300">
                <div class="font-medium">{{ sale.date }}</div>
                <div class="text-[11px] text-stone-400">{{ sale.time || '' }}</div>
              </td>
              <td class="p-4 text-xs text-stone-600 dark:text-stone-300">
                <div class="font-medium text-stone-900 dark:text-stone-100">{{ sale.customer_name || 'Walk-in Customer' }}</div>
                <div v-if="sale.customer_phone" class="text-[11px] text-stone-400 font-mono">{{ sale.customer_phone }}</div>
              </td>
              <td class="p-4 text-xs font-medium text-stone-700 dark:text-stone-300">{{ sale.created_by || 'Admin User' }}</td>
              <td class="p-4">
                <span 
                  :class="sale.sale_status?.includes('Returned') 
                    ? 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-800/60' 
                    : (sale.sale_status === 'Completed' || sale.sale_status === 'Handed Over' || sale.sale_status === 'Completed (Handed Over)' 
                      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60' 
                      : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800/60')" 
                  class="px-2.5 py-0.5 rounded-full text-[11px] font-medium border"
                >
                  {{ sale.sale_status || 'Completed' }}
                </span>
              </td>
              <td class="p-4">
                <span :class="{
                  'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60': sale.payment_status === 'Paid',
                  'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-800/60': sale.payment_status === 'Refunded',
                  'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800/60': sale.payment_status?.includes('Partial')
                }" class="px-2.5 py-0.5 rounded-full text-[11px] font-medium border">
                  {{ sale.payment_status || 'Paid' }}
                </span>
                <div class="text-[11px] text-stone-400 mt-0.5">{{ sale.payment_method || 'ABA / KHQR' }}</div>
              </td>
              <td class="p-4 text-right">
                <div class="font-mono tabular-nums font-bold text-sm text-[#8B263E] dark:text-[#E6C98A]">${{ (sale.grand_total || sale.total || 0).toFixed(2) }}</div>
                <div v-if="sale.returned_total" class="font-mono tabular-nums text-xs text-rose-500 font-medium">Ref: -${{ sale.returned_total.toFixed(2) }}</div>
              </td>
              <td class="p-4 text-center">
                <div class="flex items-center justify-center gap-1.5">
                  <NuxtLink 
                    :to="'/sales/detail?id=' + sale.id" 
                    class="px-2.5 py-1 text-xs font-medium rounded-lg text-stone-600 dark:text-stone-300 hover:text-[#C5A059] hover:bg-stone-100 dark:hover:bg-stone-800 transition inline-flex items-center gap-1 cursor-pointer" 
                    title="View Invoice"
                  >
                    {{ $t('actions.view') }}
                  </NuxtLink>
                  <button 
                    @click="openUpdateModal(sale)" 
                    class="px-2.5 py-1 text-xs font-medium rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 transition inline-flex items-center gap-1 cursor-pointer" 
                    title="Update Status"
                  >
                    {{ $t('actions.update_status') }}
                  </button>
                  <button 
                    @click="openReturnModal(sale)" 
                    class="px-2.5 py-1 text-xs font-medium rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition inline-flex items-center gap-1 cursor-pointer" 
                    title="Return / Exchange"
                  >
                    {{ $t('actions.process_return') }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Partial Return Modal -->
    <div v-if="showReturnModal && returnSale" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div class="bg-white dark:bg-stone-900 rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden p-6 border border-stone-200 dark:border-stone-800 animate-fade-in">
        <div class="flex justify-between items-center border-b border-stone-200 dark:border-stone-800 pb-3 mb-4">
          <div>
            <h3 class="text-lg font-bold text-stone-900 dark:text-stone-100">{{ $t('actions.process_return') }}</h3>
            <p class="text-xs text-stone-500 font-mono">Invoice: {{ returnSale.reference_no }}</p>
          </div>
          <button @click="showReturnModal = false" class="text-stone-400 hover:text-stone-600 dark:hover:text-white text-lg cursor-pointer">✕</button>
        </div>

        <p class="text-xs text-stone-500 mb-4">
          Select the items and quantities to return. Returned fabric will be <strong>restocked to inventory</strong> automatically.
        </p>

        <div class="space-y-3 max-h-64 overflow-y-auto pr-1 mb-4">
          <div 
            v-for="item in returnItemsState" 
            :key="item.id" 
            class="p-3 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 flex items-center justify-between gap-4"
          >
            <div class="flex-1 min-w-0">
              <p class="text-sm font-semibold truncate text-stone-900 dark:text-stone-100">{{ item.name }}</p>
              <p class="text-xs text-stone-500 font-mono tabular-nums">
                ${{ item.price.toFixed(2) }}/{{ item.unit }} • Bought: {{ item.quantity }} {{ item.unit }}
                <span v-if="item.previously_returned > 0" class="text-rose-500 font-semibold ml-1">
                  (Returned: {{ item.previously_returned }})
                </span>
              </p>
            </div>

            <div class="flex items-center gap-2">
              <label class="text-xs font-medium text-stone-500">Return Qty:</label>
              <input 
                v-model.number="item.returnQty" 
                type="number" 
                step="any" 
                min="0" 
                :max="item.maxReturnable" 
                class="w-20 p-1.5 border border-stone-300 dark:border-stone-700 rounded-xl text-center font-medium text-sm bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40"
              />
              <span class="text-xs text-stone-500 font-mono">{{ item.unit }}</span>
            </div>
          </div>
        </div>

        <div class="bg-stone-50 dark:bg-stone-950/60 p-4 rounded-2xl mb-5 flex justify-between items-center border border-stone-200/80 dark:border-stone-800">
          <div>
            <span class="text-xs uppercase font-medium text-stone-500">Refund Amount Due:</span>
            <p class="text-xl font-bold font-mono tabular-nums text-[#8B263E] dark:text-[#E6C98A]">${{ calculatedRefundTotal.toFixed(2) }}</p>
          </div>
          <div class="text-right text-xs text-stone-500">
            <span>In KHR (approx):</span>
            <p class="font-bold text-sm font-mono tabular-nums text-[#C5A059]">៛{{ (calculatedRefundTotal * 4100).toLocaleString() }}</p>
          </div>
        </div>

        <div class="flex gap-3 justify-end">
          <button @click="showReturnModal = false" class="px-4 py-2 text-stone-600 dark:text-stone-400 font-medium hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl transition text-xs cursor-pointer">
            {{ $t('actions.cancel') }}
          </button>
          <button 
            @click="submitReturn" 
            :disabled="calculatedRefundTotal <= 0" 
            class="px-5 py-2 bg-[#8B263E] hover:bg-[#721F32] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-medium shadow-sm transition text-xs cursor-pointer"
          >
            Confirm Return & Restock
          </button>
        </div>
      </div>
    </div>

    <!-- Update Status Modal -->
    <div v-if="showUpdateModal && editingSale" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div class="bg-white dark:bg-stone-900 rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden p-6 border border-stone-200 dark:border-stone-800">
        <h3 class="text-base font-bold mb-4 text-stone-900 dark:text-stone-100 border-b border-stone-200 dark:border-stone-800 pb-2">
          Update Sale: <span class="font-mono text-[#8B263E] dark:text-[#E6C98A]">{{ editingSale.reference_no }}</span>
        </h3>
        
        <div class="space-y-4 mb-6">
          <div>
            <label class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">{{ $t('table.status') }}</label>
            <AppSelect 
              v-model="updateForm.sale_status" 
              :options="saleStatusOptions" 
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">{{ $t('table.payment') }}</label>
            <AppSelect 
              v-model="updateForm.payment_status" 
              :options="paymentStatusOptions" 
            />
          </div>
        </div>

        <div class="flex gap-2.5 justify-end">
          <button @click="showUpdateModal = false; editingSale = null" class="px-4 py-2 text-stone-600 dark:text-stone-400 font-medium hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl transition text-xs cursor-pointer">
            {{ $t('actions.cancel') }}
          </button>
          <button @click="saveUpdateStatus" class="px-5 py-2 bg-[#8B263E] hover:bg-[#721F32] text-white rounded-xl font-medium transition text-xs cursor-pointer shadow-sm">
            {{ $t('actions.save') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { usePosState } from '~/composables/usePosState'

const { sales, updateSale, processSaleReturn } = usePosState()
const { showAlert } = useUiAlert()
const { searchQuery } = useGlobalSearch()

const filteredSales = computed(() => {
  if (!searchQuery.value.trim()) return sales.value
  const q = searchQuery.value.toLowerCase().trim()
  return sales.value.filter(s => 
    (s.reference_no && s.reference_no.toLowerCase().includes(q)) ||
    (s.customer_name && s.customer_name.toLowerCase().includes(q)) ||
    (s.customer_phone && s.customer_phone.includes(q)) ||
    (s.created_by && s.created_by.toLowerCase().includes(q)) ||
    (s.sale_status && s.sale_status.toLowerCase().includes(q)) ||
    (s.payment_status && s.payment_status.toLowerCase().includes(q))
  )
})

const showUpdateModal = ref(false)
const editingSale = ref(null)
const saleStatusOptions = [
  { value: 'Completed', label: 'Completed' },
  { value: 'Handed Over', label: 'Handed Over' },
  { value: 'Pick up later', label: 'Pick up later' },
  { value: 'Cancelled', label: 'Cancelled' }
]

const paymentStatusOptions = [
  { value: 'Paid', label: 'Paid' },
  { value: 'Partial', label: 'Partial' },
  { value: 'Unpaid', label: 'Unpaid' },
  { value: 'Refunded', label: 'Refunded' }
]

const updateForm = ref({
  sale_status: '',
  payment_status: ''
})

const openUpdateModal = (sale) => {
  editingSale.value = sale
  updateForm.value.sale_status = sale.sale_status || 'Completed'
  updateForm.value.payment_status = sale.payment_status || 'Paid'
  showUpdateModal.value = true
}

const saveUpdateStatus = () => {
  if (editingSale.value) {
    updateSale(editingSale.value.id, {
      sale_status: updateForm.value.sale_status,
      payment_status: updateForm.value.payment_status
    })
    showAlert("Sale status updated!", "Success", "success")
    showUpdateModal.value = false
    editingSale.value = null
  }
}

// Partial Return Modal
const showReturnModal = ref(false)
const returnSale = ref(null)
const returnItemsState = ref([])

const openReturnModal = (sale) => {
  returnSale.value = sale
  returnItemsState.value = sale.items.map(item => {
    const prevReturned = item.returned_quantity || 0
    const maxReturnable = Math.max(0, item.quantity - prevReturned)
    return {
      id: item.id,
      productId: item.product_id,
      name: item.name,
      price: item.price,
      discount: item.discount || 0,
      discountType: item.discountType || 'percent',
      quantity: item.quantity,
      unit: item.unit,
      previously_returned: prevReturned,
      maxReturnable,
      returnQty: 0
    }
  })
  showReturnModal.value = true
}

const calculatedRefundTotal = computed(() => {
  return returnItemsState.value.reduce((sum, item) => {
    const qty = Math.min(item.maxReturnable, Math.max(0, Number(item.returnQty) || 0))
    const effectiveUnitPrice = item.discountType === 'fixed'
      ? Math.max(0, item.price - (item.discount || 0))
      : item.price * (1 - ((item.discount || 0) / 100))
    return sum + (qty * effectiveUnitPrice)
  }, 0)
})

const submitReturn = () => {
  if (!returnSale.value) return

  const itemsToReturn = returnItemsState.value
    .filter(item => Number(item.returnQty) > 0)
    .map(item => {
      const effectiveUnitPrice = item.discountType === 'fixed'
        ? Math.max(0, item.price - (item.discount || 0))
        : item.price * (1 - ((item.discount || 0) / 100))
      return {
        itemId: item.id,
        productId: item.productId,
        quantity: Number(item.returnQty),
        refundAmount: Number(item.returnQty) * effectiveUnitPrice
      }
    })

  if (itemsToReturn.length === 0) {
    showAlert("Please enter a return quantity greater than 0.", "Warning", "warning")
    return
  }

  processSaleReturn(returnSale.value.id, itemsToReturn)
  showAlert(`Refund of $${calculatedRefundTotal.value.toFixed(2)} recorded. Fabric items restocked to inventory!`, "Return Processed", "success")
  showReturnModal.value = false
  returnSale.value = null
}
</script>