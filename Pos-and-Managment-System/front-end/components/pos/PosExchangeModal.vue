<template>
  <div 
    v-if="modelValue" 
    role="dialog"
    aria-modal="true"
    aria-labelledby="rateModalHeading"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in"
    @click.self="close"
  >
    <form @submit.prevent="handleSave" class="bg-white dark:bg-atelier-card rounded-3xl shadow-2xl w-full max-w-xs overflow-hidden border border-atelier-border dark:border-atelier-borderDark p-5 space-y-3 text-stone-900 dark:text-stone-100">
      <h3 id="rateModalHeading" class="font-serif font-bold text-sm text-stone-900 dark:text-stone-100">
        Set Currency Exchange Rate
      </h3>
      <p id="rateModalHint" class="text-[11px] text-stone-500 dark:text-stone-400">Enter 3,500 to 5,000 KHR per USD.</p>
      <div class="relative">
        <span class="absolute left-3 top-2.5 text-xs font-mono font-bold text-stone-400">៛</span>
        <input 
          type="number" 
          v-model.number="tempRate" 
          aria-label="Exchange Rate KHR per 1 USD"
          aria-describedby="rateModalHint"
          :min="minRate"
          :max="maxRate"
          step="any"
          required
          class="w-full pl-7 pr-3 py-2 rounded-xl border border-atelier-border dark:border-atelier-borderDark bg-white dark:bg-atelier-dark font-mono font-bold text-sm focus:outline-none focus:border-atelier-gold text-stone-900 dark:text-white"
        />
      </div>
      <div class="flex gap-2 pt-2">
        <button 
          type="button" 
          @click="close" 
          class="flex-1 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-bold hover:bg-stone-50 dark:hover:bg-stone-800 transition cursor-pointer"
        >
          Cancel
        </button>
        <button 
          type="submit"
          :disabled="!isValidRate"
          class="flex-1 py-2 rounded-xl bg-atelier-red hover:bg-atelier-redDark text-white text-xs font-bold transition cursor-pointer shadow-xs btn-press disabled:opacity-50"
        >
          Save Rate
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = defineProps<{
  modelValue: boolean
  rate: number
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'save', newRate: number): void
}>()

const minRate = 3500
const maxRate = 5000
const tempRate = ref(props.rate)
const isValidRate = computed(() => Number.isFinite(tempRate.value)
  && tempRate.value >= minRate && tempRate.value <= maxRate)

watch(() => [props.modelValue, props.rate], () => {
  tempRate.value = props.rate
})

const close = () => {
  emit('update:modelValue', false)
}

const handleSave = () => {
  if (isValidRate.value) {
    emit('save', tempRate.value)
    close()
  }
}
</script>
