<template>
  <div 
    v-if="modelValue" 
    role="dialog"
    aria-modal="true"
    aria-labelledby="historyModalHeading"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in" 
    @click.self="close"
  >
    <div class="bg-white dark:bg-atelier-card rounded-3xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[80vh] border border-atelier-border dark:border-atelier-borderDark text-stone-900 dark:text-stone-100">
      <div class="p-4 border-b border-atelier-border dark:border-atelier-borderDark flex justify-between items-center bg-atelier-paper/60 dark:bg-atelier-dark/60">
        <div class="flex items-center gap-2">
          <div class="w-7 h-7 rounded-lg bg-atelier-red/10 text-atelier-red dark:text-atelier-gold flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h2 id="historyModalHeading" class="font-serif font-bold text-base">Recent Sales Archive</h2>
        </div>
        <button 
          type="button" 
          @click="close" 
          class="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 p-1 cursor-pointer" 
          aria-label="Close sales archive"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="overflow-y-auto p-4 flex-grow space-y-2.5">
        <div v-if="!sales || sales.length === 0" class="text-center text-stone-400 py-12 text-xs">
          No sales recorded yet today.
        </div>
        <div 
          v-for="(sale, saleIdx) in sales" 
          :key="'hist-'+sale.id+'-'+saleIdx" 
          class="border border-atelier-border dark:border-atelier-borderDark rounded-2xl p-3 bg-stone-50/50 dark:bg-atelier-dark/50 space-y-2 hover:border-atelier-gold/50 transition"
        >
          <div class="flex justify-between items-start">
            <div>
              <p class="font-mono font-bold text-xs text-stone-900 dark:text-stone-100">{{ sale.reference_no }}</p>
              <p class="text-[10px] text-stone-400">{{ sale.date }} • {{ sale.customer_name || 'Walk-in Client' }}</p>
            </div>
            <div class="text-right">
              <p class="font-bold text-atelier-red dark:text-atelier-gold text-xs tabular-nums">${{ (sale.total || 0).toFixed(2) }}</p>
              <p class="text-[9px] font-mono text-stone-400 tabular-nums">៛{{ formatKHR(sale.totalKHR) }}</p>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button 
              type="button"
              @click="$emit('reloadSale', sale)" 
              class="flex-1 py-1.5 bg-white dark:bg-atelier-card border border-atelier-gold/60 rounded-xl text-[10px] font-bold text-atelier-goldDark dark:text-atelier-gold hover:bg-atelier-gold/10 transition cursor-pointer btn-press"
            >
              Reload Into Order
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  modelValue: boolean
  sales: any[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'reloadSale', sale: any): void
}>()

const formatKHR = (val: number) => {
  return new Intl.NumberFormat('km-KH').format(val || 0)
}

const close = () => {
  emit('update:modelValue', false)
}
</script>
