<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200">
    <div class="flex items-center justify-between mb-6 pb-4 border-b border-stone-200/80 dark:border-stone-800">
      <div class="flex items-center gap-3">
        <NuxtLink 
          to="/adjustments" 
          class="w-9 h-9 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-[#8B263E] hover:border-[#8B263E]/40 transition shadow-sm cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </NuxtLink>
        <div>
          <h1 class="text-xl md:text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            {{ $t('actions.add') }} {{ $t('nav.adjustments') }}
          </h1>
          <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            {{ $t('subtitles.adjustments') }}
          </p>
        </div>
      </div>
    </div>

    <div class="bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-200/70 dark:border-stone-800/80 p-6 md:p-8 max-w-4xl">
      <form @submit.prevent="submitForm" class="space-y-6">
        
        <div class="border-b border-stone-200/80 dark:border-stone-800 pb-3">
          <h2 class="text-sm font-semibold tracking-wider uppercase text-stone-900 dark:text-stone-100">Audit Details</h2>
          <p class="text-xs text-stone-500 dark:text-stone-400 mt-0.5">Physical count verification and stock reconciliation</p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">
              {{ $t('form.reference_number') }}
            </label>
            <input 
              :value="refNo" 
              type="text" 
              class="w-full px-4 py-2.5 bg-stone-100/70 dark:bg-stone-950/70 border border-stone-200 dark:border-stone-800 rounded-xl font-mono text-xs text-stone-600 dark:text-stone-400" 
              readonly 
            />
            <p class="text-[11px] text-stone-400 mt-1">Auto-generated audit reference</p>
          </div>
          <div>
            <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">
              {{ $t('form.date') }} <span class="text-rose-500">*</span>
            </label>
            <input 
              v-model="form.date" 
              type="date" 
              class="w-full px-4 py-2.5 bg-stone-50/50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] text-stone-900 dark:text-stone-100 text-xs transition" 
              required 
            />
          </div>
          <div>
            <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">
              {{ $t('form.select_product') }} <span class="text-rose-500">*</span>
            </label>
            <AppSelect 
              v-model="form.product_id" 
              :options="productOptions" 
              placeholder="-- Choose Fabric / Item --"
              required 
            />
          </div>
          <div>
            <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">
              {{ $t('form.adjustment_type') }} <span class="text-rose-500">*</span>
            </label>
            <AppSelect 
              v-model="form.type" 
              :options="typeOptions" 
              required 
            />
          </div>
          <div>
            <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">
              {{ $t('form.quantity') }} <span class="text-rose-500">*</span>
            </label>
            <input 
              v-model.number="form.quantity" 
              type="number" 
              step="any" 
              min="0.01" 
              class="w-full px-4 py-2.5 bg-stone-50/50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] text-stone-900 dark:text-stone-100 font-mono tabular-nums text-xs transition" 
              placeholder="e.g. 2.5" 
              required 
            />
            <p v-if="selectedProduct" class="text-[11px] text-stone-400 mt-1">
              Unit: {{ selectedProduct.unit }}. Current stock is {{ selectedProduct.stock }} {{ selectedProduct.unit }}.
            </p>
          </div>
          <div>
            <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">
              {{ $t('form.audited_by') }}
            </label>
            <input 
              v-model="form.created_by" 
              type="text" 
              class="w-full px-4 py-2.5 bg-stone-50/50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] text-stone-900 dark:text-stone-100 text-xs transition" 
            />
          </div>
          <div class="md:col-span-2">
            <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">
              {{ $t('form.note_reason') }} <span class="text-rose-500">*</span>
            </label>
            <textarea 
              v-model="form.note" 
              class="w-full px-4 py-2.5 bg-stone-50/50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] text-stone-900 dark:text-stone-100 text-xs h-24 transition" 
              placeholder="Explanation for audit log (e.g. Fabric remnant cutting, weaving defect damage, stocktake discrepancy)" 
              required
            ></textarea>
          </div>
        </div>

        <div class="flex items-center justify-end gap-3 mt-8 pt-6 border-t border-stone-200/80 dark:border-stone-800">
          <NuxtLink 
            to="/adjustments" 
            class="px-5 py-2.5 rounded-xl font-medium border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition text-xs cursor-pointer"
          >
            {{ $t('actions.cancel') }}
          </NuxtLink>
          <button 
            type="submit" 
            class="bg-[#8B263E] hover:bg-[#721F32] text-white px-6 py-2.5 rounded-xl font-medium shadow-sm transition text-xs cursor-pointer"
          >
            {{ $t('actions.save') }}
          </button>
        </div>

      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { usePosState } from '~/composables/usePosState'

const router = useRouter()
const { products, addAdjustment } = usePosState()
const { showAlert } = useUiAlert()

const refNo = ref(`ADJ-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`)

const productOptions = computed(() => [
  { value: '', label: '-- Choose Fabric / Item --' },
  ...products.value.map(p => ({
    value: p.id,
    label: `${p.name} (${p.code}) - Stock: ${p.stock} ${p.unit}`
  }))
])

const typeOptions = [
  { value: 'addition', label: 'Addition (+ Increase Stock)' },
  { value: 'damage', label: 'Damage (- Decrease Stock)' },
  { value: 'loss', label: 'Loss (- Decrease Stock)' }
]

const form = ref({
  date: new Date().toISOString().split('T')[0],
  product_id: '',
  type: 'damage',
  quantity: 1,
  note: '',
  created_by: 'Admin User'
})

const selectedProduct = computed(() => {
  return products.value.find(p => p.id === Number(form.value.product_id))
})

const submitForm = () => {
  if (!form.value.product_id || !form.value.quantity) return

  const prod = selectedProduct.value
  if (!prod) return

  const adjustment = {
    id: Date.now(),
    reference_no: refNo.value,
    date: form.value.date,
    product_id: prod.id,
    product_name: prod.name,
    product_code: prod.code,
    type: form.value.type,
    quantity: Number(form.value.quantity),
    unit: prod.unit,
    note: form.value.note.trim(),
    created_by: form.value.created_by.trim()
  }

  addAdjustment(adjustment)
  showAlert(`Adjustment ${adjustment.reference_no} saved. Stock updated!`, "Adjustment Saved", "success")
  router.push('/adjustments')
}
</script>