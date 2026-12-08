<template>
  <div 
    class="bg-white dark:bg-[#1C181C] rounded-3xl border border-stone-200/70 dark:border-stone-800/80 p-5 shadow-xs flex flex-col justify-between animate-pulse" 
    role="status" 
    aria-busy="true" 
    aria-label="Loading metric..."
  >
    <div class="flex items-center justify-between mb-4">
      <div class="w-10 h-10 rounded-2xl bg-stone-200 dark:bg-stone-800"></div>
      <div class="w-12 h-5 rounded-full bg-stone-200 dark:bg-stone-800"></div>
    </div>
    <div>
      <div class="w-24 h-3.5 bg-stone-200 dark:bg-stone-800 rounded mb-2"></div>
      <div class="w-32 h-7 bg-stone-200 dark:bg-stone-800 rounded"></div>
    </div>
    <span class="sr-only">Loading card data...</span>
  </div>
</template>

<script setup>
</script>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .animate-pulse {
    animation: none;
    opacity: 0.6;
  }
}
</style>
