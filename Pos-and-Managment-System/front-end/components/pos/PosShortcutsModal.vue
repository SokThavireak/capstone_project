<template>
  <div 
    v-if="modelValue" 
    role="dialog"
    aria-modal="true"
    aria-labelledby="shortcutsModalHeading"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in"
    @click.self="close"
  >
    <div class="bg-white dark:bg-atelier-card rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden border border-atelier-border dark:border-atelier-borderDark p-5 space-y-3 text-stone-900 dark:text-stone-100">
      <div class="flex justify-between items-center border-b border-stone-200 dark:border-stone-800 pb-2">
        <h3 id="shortcutsModalHeading" class="font-serif font-bold text-sm">Keyboard Shortcuts</h3>
        <button type="button" @click="close" class="text-stone-400 hover:text-stone-600 p-1 cursor-pointer" aria-label="Close shortcuts modal">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div class="space-y-2 text-xs">
        <div class="flex justify-between items-center py-1.5 border-b border-stone-100 dark:border-stone-800/50">
          <span class="text-stone-600 dark:text-stone-400">Focus Catalog Search</span>
          <kbd class="px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 font-mono font-bold border border-stone-200 dark:border-stone-700">/</kbd>
        </div>
        <div class="flex justify-between items-center py-1.5 border-b border-stone-100 dark:border-stone-800/50">
          <span class="text-stone-600 dark:text-stone-400">Proceed to Payment</span>
          <kbd class="px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 font-mono font-bold border border-stone-200 dark:border-stone-700">F2</kbd>
        </div>
        <div class="flex justify-between items-center py-1.5 border-b border-stone-100 dark:border-stone-800/50">
          <span class="text-stone-600 dark:text-stone-400">Confirm & Print Sale</span>
          <kbd class="px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 font-mono font-bold border border-stone-200 dark:border-stone-700">Enter</kbd>
        </div>
        <div class="flex justify-between items-center py-1.5 border-b border-stone-100 dark:border-stone-800/50">
          <span class="text-stone-600 dark:text-stone-400">Close Open Modal</span>
          <kbd class="px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 font-mono font-bold border border-stone-200 dark:border-stone-700">Esc</kbd>
        </div>
        <div class="flex justify-between items-center py-1.5">
          <span class="text-stone-600 dark:text-stone-400">Barcode Scanner</span>
          <span class="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
            Always Active
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

const close = () => {
  emit('update:modelValue', false)
}
</script>
