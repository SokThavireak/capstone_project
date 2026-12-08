<template>
  <div 
    class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5" 
    role="status" 
    aria-busy="true" 
    aria-label="Loading product catalog..."
  >
    <div 
      v-for="i in count" 
      :key="i" 
      class="bg-white dark:bg-[#1C181C] rounded-2xl border border-stone-200/70 dark:border-stone-800/80 p-3 flex flex-col justify-between animate-pulse aspect-[4/5]"
    >
      <div class="w-full aspect-square rounded-xl bg-stone-200 dark:bg-stone-800 mb-2.5"></div>
      <div class="space-y-1.5">
        <div class="w-3/4 h-3.5 bg-stone-200 dark:bg-stone-800 rounded"></div>
        <div class="flex items-center justify-between">
          <div class="w-12 h-4 bg-stone-200 dark:bg-stone-800 rounded"></div>
          <div class="w-8 h-3 bg-stone-200 dark:bg-stone-800 rounded"></div>
        </div>
      </div>
    </div>
    <span class="sr-only">Loading products, please wait...</span>
  </div>
</template>

<script setup>
defineProps({
  count: {
    type: Number,
    default: 10
  }
})
</script>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .animate-pulse {
    animation: none;
    opacity: 0.6;
  }
}
</style>
