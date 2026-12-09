<template>
  <div 
    v-if="modelValue && item" 
    role="dialog"
    aria-modal="true"
    aria-labelledby="precisionModalHeading"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in"
    @click.self="close"
  >
    <div class="bg-white dark:bg-atelier-card rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-atelier-border dark:border-atelier-borderDark text-stone-900 dark:text-stone-100 flex flex-col">
      
      <!-- Header -->
      <div class="p-4 bg-atelier-paper/60 dark:bg-atelier-dark/60 border-b border-atelier-border dark:border-atelier-borderDark flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl overflow-hidden border border-atelier-border dark:border-atelier-borderDark bg-stone-100 dark:bg-atelier-dark flex items-center justify-center">
            <img v-if="item.image" :src="item.image" :alt="item.name" class="w-full h-full object-cover" />
            <div v-else class="w-5 h-5 rounded-full" :style="{ backgroundColor: item.colorCode || '#C5A059' }"></div>
          </div>
          <div>
            <div class="text-[10px] font-mono font-bold text-atelier-gold uppercase">{{ item.code }}</div>
            <h3 id="precisionModalHeading" class="font-serif font-bold text-sm leading-tight">{{ item.name }}</h3>
            <p class="text-[10px] text-stone-400 font-mono">
              ${{ (item.price || 0).toFixed(2) }} / {{ item.unit }}
              <template v-if="availableStock !== null"> • {{ availableStock }} {{ item.unit }} available</template>
            </p>
          </div>
        </div>
        <button 
          type="button"
          @click="close" 
          class="text-stone-400 hover:text-stone-600 p-1 cursor-pointer"
          aria-label="Close cut dial"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- Cutter Dial & Presets -->
      <div class="p-5 space-y-4">
        <!-- Display of Selected Cut Length -->
        <div class="p-4 rounded-2xl bg-stone-50 dark:bg-atelier-dark border border-atelier-border dark:border-atelier-borderDark text-center">
          <span class="text-[10px] uppercase font-bold tracking-widest text-stone-400 block mb-1">
            Length to Cut from Bolt
          </span>
          <div class="flex items-baseline justify-center gap-2">
            <span class="font-serif font-black text-4xl text-atelier-red dark:text-atelier-gold tabular-nums">
              {{ cutLength }}
            </span>
            <span class="font-bold text-lg text-stone-500">{{ item.unit }}</span>
          </div>
          <div class="text-xs font-mono text-stone-500 mt-1">
            Subtotal: <span class="font-bold text-stone-900 dark:text-stone-100">${{ totals.total.toFixed(2) }}</span> (៛{{ formatKHR(totals.totalKHR) }})
          </div>
        </div>

        <!-- Quick Cut Presets -->
        <div>
          <label class="block text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-2">Standard Cutting Presets</label>
          <div class="grid grid-cols-4 gap-2">
            <button 
              type="button"
              v-for="preset in [0.5, 1, 1.25, 1.5, 2, 2.5, 3, 5]" 
              :key="preset"
              :disabled="availableStock !== null && preset > availableStock"
              @click="cutLength = preset"
              :class="cutLength === preset 
                ? 'bg-atelier-gold text-stone-950 font-bold border-atelier-gold shadow-xs' 
                : 'bg-stone-50 dark:bg-atelier-dark text-stone-700 dark:text-stone-300 border-atelier-border dark:border-atelier-borderDark hover:border-atelier-gold'"
              class="py-2 rounded-xl border text-xs transition cursor-pointer font-mono disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {{ preset }}{{ item.unit }}
            </button>
          </div>
        </div>

        <!-- Fine Tuning Stepper -->
        <div class="flex items-center justify-between pt-2">
          <span class="text-xs font-bold text-stone-500">Fine Tune:</span>
          <div class="flex items-center gap-1.5 font-mono">
            <button
              v-for="step in [-0.25, -0.1, 0.1, 0.25]"
              :key="step"
              type="button"
              @click="changeLength(step)"
              class="px-2 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 text-xs font-bold hover:bg-stone-200 cursor-pointer"
            >{{ step > 0 ? '+' : '' }}{{ step }}</button>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="p-4 bg-atelier-paper/60 dark:bg-atelier-dark/60 border-t border-atelier-border dark:border-atelier-borderDark flex items-center gap-2">
        <button type="button" @click="close" class="py-2.5 px-4 rounded-xl border border-atelier-border dark:border-atelier-borderDark bg-white dark:bg-atelier-card text-xs font-bold cursor-pointer">
          Cancel
        </button>
        <button 
          type="button"
          :disabled="!canAdd"
          @click="confirmCut"
          class="flex-1 py-2.5 px-4 rounded-xl bg-atelier-red hover:bg-atelier-redDark text-white font-bold text-xs transition cursor-pointer shadow-sm btn-press disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Add {{ cutLength }} {{ item.unit }} to Order
        </button>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Decimal from 'decimal.js'
import { checkoutTotals } from '~/utils/saleWorkflow'

const props = withDefaults(defineProps<{
  modelValue: boolean
  item: any
  availableStock: number | null
  exchangeRate?: number
}>(), {
  exchangeRate: 4100
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'confirm', item: any, length: number): void
}>()

const cutLength = ref(1.0)
const totals = computed(() => checkoutTotals(
  [{ price: props.item?.price ?? 0, quantity: cutLength.value }], 0, 'percent', props.exchangeRate
))
const canAdd = computed(() => cutLength.value > 0 &&
  (props.availableStock === null || cutLength.value <= props.availableStock))

watch(() => props.modelValue, (open) => {
  if (open) cutLength.value = Math.min(1, props.availableStock ?? 1)
})

const changeLength = (step: number) => {
  const quantity = Decimal.max('0.0001', new Decimal(cutLength.value).plus(step))
  cutLength.value = props.availableStock === null ? quantity.toNumber() : Decimal.min(quantity, props.availableStock).toNumber()
}

const formatKHR = (val: number) => {
  return new Intl.NumberFormat('km-KH').format(val || 0)
}

const close = () => {
  emit('update:modelValue', false)
}

const confirmCut = () => {
  if (!props.item || !canAdd.value) return
  emit('confirm', props.item, cutLength.value)
  close()
}
</script>
