<template>
  <header class="h-16 px-4 md:px-6 bg-white/95 dark:bg-atelier-card/95 backdrop-blur-md border-b border-atelier-border dark:border-atelier-borderDark flex items-center justify-between z-30 shrink-0 print:hidden shadow-2xs">
    <!-- Brand & Terminal Info -->
    <div class="flex items-center gap-2.5 md:gap-3">
      <!-- Mobile Sidebar Toggle -->
      <button
        type="button"
        @click="$emit('toggleSidebar')"
        class="md:hidden p-2 rounded-xl border border-atelier-border dark:border-atelier-borderDark bg-white dark:bg-atelier-card text-stone-700 dark:text-stone-300 hover:border-atelier-gold transition cursor-pointer shadow-2xs"
        title="Open Navigation Menu"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div class="w-10 h-10 rounded-xl bg-atelier-red text-atelier-gold flex items-center justify-center font-serif font-black text-sm shadow-sm border border-atelier-gold/40 shrink-0">
        PK
      </div>
      <div class="min-w-0">
        <div class="flex items-center gap-1.5 md:gap-2">
          <h1 class="font-serif font-bold text-sm sm:text-base md:text-lg tracking-wider text-atelier-red dark:text-atelier-gold uppercase leading-tight truncate">
            Pidan Khmer Silk
          </h1>
          <span class="hidden sm:inline-block text-[10px] font-medium px-2 py-0.5 rounded-full bg-atelier-gold/15 text-atelier-goldDark dark:text-atelier-gold border border-atelier-gold/30">
            ពិដានសូត្រខ្មែរ
          </span>
        </div>
        <div class="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] text-stone-500 dark:text-stone-400">
          <span class="inline-block w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0"></span>
          <span class="truncate">Terminal 01</span>
          <span v-if="staffName" class="truncate" :title="staffName">{{ staffName }}</span>
          <span class="hidden sm:inline text-stone-300 dark:text-stone-700">|</span>
          <span class="hidden sm:inline font-mono text-[10px]">Catalog: {{ productsCount }}</span>
        </div>
      </div>
    </div>

    <!-- Center Search & Omnibar -->
    <div class="hidden lg:flex items-center flex-1 max-w-md mx-6">
      <div class="relative w-full">
        <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input 
          ref="searchInputRef"
          type="text" 
          :value="searchQuery"
          @input="$emit('update:searchQuery', ($event.target as HTMLInputElement).value)"
          placeholder="Search by silk name, code (PK-001) or barcode... ('/' to focus)" 
          class="w-full pl-9 pr-12 py-2 rounded-xl border border-atelier-border dark:border-atelier-borderDark bg-atelier-paper/80 dark:bg-atelier-dark/80 text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-atelier-gold focus:border-atelier-gold text-xs transition font-sans"
          @keyup.enter="$emit('scan', $event)"
        />
        <div class="absolute inset-y-0 right-0 pr-2.5 flex items-center gap-1">
          <button 
            v-if="searchQuery" 
            type="button"
            @click="$emit('update:searchQuery', '')" 
            class="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 text-xs p-1 cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
            </svg>
          </button>
          <kbd class="hidden md:inline-block px-1.5 py-0.5 text-[9px] font-mono text-stone-400 bg-white dark:bg-atelier-card border border-stone-200 dark:border-stone-700 rounded shadow-2xs">
            /
          </kbd>
        </div>
      </div>
    </div>

    <!-- Right Utility Actions -->
    <div class="flex items-center gap-2 md:gap-3">
      <!-- Exchange Rate Button -->
      <button 
        type="button"
        @click="$emit('openRateModal')" 
        class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-atelier-border dark:border-atelier-borderDark bg-white dark:bg-atelier-card hover:border-atelier-gold text-xs font-mono font-bold text-stone-700 dark:text-stone-300 transition shadow-2xs cursor-pointer btn-press"
        title="Click to change exchange rate"
      >
        <span class="text-atelier-gold font-sans">$1.00</span>
        <span class="text-stone-400">⇄</span>
        <span>៛{{ formatKHR(exchangeRate) }}</span>
      </button>

      <!-- Invoices Archive Button -->
      <button 
        type="button"
        @click="$emit('openHistory')" 
        class="relative p-2 rounded-xl border border-atelier-border dark:border-atelier-borderDark bg-white dark:bg-atelier-card hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 transition shadow-2xs cursor-pointer btn-press"
        title="Sales History & Invoices"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
        <span v-if="salesCount > 0" class="absolute -top-1 -right-1 w-4 h-4 bg-atelier-red text-white text-[9px] font-bold rounded-full flex items-center justify-center font-mono">
          {{ salesCount }}
        </span>
      </button>

      <!-- Shortcuts Modal Trigger -->
      <button 
        type="button"
        @click="$emit('openShortcuts')"
        class="hidden sm:flex p-2 rounded-xl border border-atelier-border dark:border-atelier-borderDark bg-white dark:bg-atelier-card hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 transition shadow-2xs cursor-pointer btn-press"
        title="Keyboard Shortcuts"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref } from 'vue'

defineProps<{
  searchQuery: string
  productsCount: number
  exchangeRate: number
  salesCount: number
  staffName?: string
}>()

defineEmits<{
  (e: 'update:searchQuery', val: string): void
  (e: 'scan', evt: Event): void
  (e: 'toggleSidebar'): void
  (e: 'openRateModal'): void
  (e: 'openHistory'): void
  (e: 'openShortcuts'): void
}>()

const searchInputRef = ref<HTMLInputElement | null>(null)

const focusSearch = () => {
  searchInputRef.value?.focus()
}

defineExpose({
  focusSearch
})

const formatKHR = (val: number) => {
  return new Intl.NumberFormat('km-KH').format(val || 0)
}
</script>
