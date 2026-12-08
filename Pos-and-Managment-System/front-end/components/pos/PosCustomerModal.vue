<template>
  <div 
    v-if="modelValue" 
    role="dialog"
    aria-modal="true"
    aria-labelledby="customerModalHeading"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in"
    @click.self="close"
  >
    <div class="bg-white dark:bg-atelier-card rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden border border-atelier-border dark:border-atelier-borderDark p-5 space-y-4">
      <div class="flex items-center justify-between border-b border-atelier-border dark:border-atelier-borderDark pb-3">
        <h3 id="customerModalHeading" class="font-serif font-bold text-base text-stone-900 dark:text-stone-100">
          Client Information
        </h3>
        <button 
          type="button" 
          @click="close" 
          class="text-stone-400 hover:text-stone-600 p-1 cursor-pointer"
          aria-label="Close client modal"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      
      <div class="space-y-3 text-xs">
        <div>
          <label for="posCustomerName" class="block text-[11px] font-bold text-stone-500 mb-1">Client Full Name</label>
          <input 
            id="posCustomerName"
            type="text" 
            :value="customerName"
            @input="$emit('update:customerName', ($event.target as HTMLInputElement).value)"
            placeholder="e.g. Lok Chumteav Srey Mom" 
            class="w-full p-2.5 rounded-xl border border-atelier-border dark:border-atelier-borderDark bg-white dark:bg-atelier-dark text-stone-900 dark:text-white focus:outline-none focus:border-atelier-gold text-xs transition"
          />
        </div>

        <div>
          <label for="posCustomerPhone" class="block text-[11px] font-bold text-stone-500 mb-1">Phone / Telegram Contact</label>
          <input 
            id="posCustomerPhone"
            type="text" 
            :value="customerPhone"
            @input="$emit('update:customerPhone', ($event.target as HTMLInputElement).value)"
            placeholder="e.g. 012 345 678 or @client" 
            class="w-full p-2.5 rounded-xl border border-atelier-border dark:border-atelier-borderDark bg-white dark:bg-atelier-dark text-stone-900 dark:text-white focus:outline-none focus:border-atelier-gold font-mono text-xs transition"
          />
        </div>
      </div>

      <button 
        type="button"
        @click="close" 
        class="w-full py-2.5 rounded-xl bg-atelier-gold hover:bg-atelier-goldDark text-stone-950 font-bold text-xs transition cursor-pointer shadow-xs btn-press"
      >
        Done
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  modelValue: boolean
  customerName: string
  customerPhone: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'update:customerName', value: string): void
  (e: 'update:customerPhone', value: string): void
}>()

const close = () => {
  emit('update:modelValue', false)
}
</script>
