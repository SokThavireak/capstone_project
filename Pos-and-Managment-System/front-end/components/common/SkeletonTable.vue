<template>
  <div class="w-full bg-white dark:bg-[#1C181C] rounded-3xl border border-stone-200/70 dark:border-stone-800/80 overflow-hidden shadow-xs" role="status" aria-busy="true" aria-label="Loading table data...">
    <!-- Table Header Skeleton -->
    <div class="bg-stone-50/70 dark:bg-stone-900/40 border-b border-stone-200/60 dark:border-stone-800/60 px-5 py-3.5 flex items-center justify-between">
      <div class="h-4 w-36 bg-stone-200 dark:bg-stone-800 rounded-md animate-pulse"></div>
      <div class="h-4 w-20 bg-stone-200 dark:bg-stone-800 rounded-md animate-pulse"></div>
    </div>

    <!-- Rows Skeleton -->
    <div class="divide-y divide-stone-100 dark:divide-stone-800/60">
      <div 
        v-for="r in rows" 
        :key="r" 
        class="px-5 py-4 flex items-center gap-4 animate-pulse"
      >
        <div v-for="c in cols" :key="c" :class="getCellWidthClass(c)" class="h-4 bg-stone-200 dark:bg-stone-800/70 rounded-md"></div>
      </div>
    </div>
    <span class="sr-only">Loading content, please wait...</span>
  </div>
</template>

<script setup>
const props = defineProps({
  rows: {
    type: Number,
    default: 5
  },
  cols: {
    type: Number,
    default: 5
  }
})

const getCellWidthClass = (colIndex) => {
  if (colIndex === 1) return 'w-16 shrink-0'
  if (colIndex === 2) return 'w-48 flex-grow'
  if (colIndex === 3) return 'w-24'
  if (colIndex === 4) return 'w-20'
  return 'w-28'
}
</script>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .animate-pulse {
    animation: none;
    opacity: 0.6;
  }
}
</style>
