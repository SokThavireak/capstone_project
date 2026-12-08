<template>
  <div 
    role="status" 
    aria-busy="true" 
    aria-label="Loading content..."
    class="app-skeleton"
  >
    <!-- VARIANT: TEXT LINE -->
    <div 
      v-if="variant === 'text'"
      class="bg-stone-200 dark:bg-stone-800/80 rounded-md animate-pulse"
      :class="[widthClass, heightClass, customClass]"
    />

    <!-- VARIANT: CIRCLE / AVATAR -->
    <div 
      v-else-if="variant === 'circle'"
      class="bg-stone-200 dark:bg-stone-800/80 rounded-full animate-pulse shrink-0"
      :class="[widthClass, heightClass, customClass]"
    />

    <!-- VARIANT: BUTTON / PILL -->
    <div 
      v-else-if="variant === 'button'"
      class="bg-stone-200 dark:bg-stone-800/80 rounded-xl animate-pulse"
      :class="[widthClass || 'w-24', heightClass || 'h-9', customClass]"
    />

    <!-- VARIANT: CARD / STAT -->
    <div 
      v-else-if="variant === 'card'"
      class="p-5 rounded-3xl bg-white dark:bg-[#1C181C] border border-stone-200/70 dark:border-stone-800/80 shadow-xs space-y-3"
      :class="customClass"
    >
      <div class="flex items-center justify-between">
        <div class="h-3 w-24 bg-stone-200 dark:bg-stone-800 rounded-md animate-pulse" />
        <div class="h-8 w-8 rounded-xl bg-stone-200 dark:bg-stone-800 animate-pulse" />
      </div>
      <div class="h-7 w-32 bg-stone-200 dark:bg-stone-800 rounded-lg animate-pulse" />
      <div class="h-3 w-40 bg-stone-200 dark:bg-stone-800/60 rounded-md animate-pulse" />
    </div>

    <!-- VARIANT: TABLE -->
    <div 
      v-else-if="variant === 'table'"
      class="w-full bg-white dark:bg-[#1C181C] rounded-3xl border border-stone-200/70 dark:border-stone-800/80 overflow-hidden shadow-xs"
      :class="customClass"
    >
      <!-- Header -->
      <div class="bg-stone-50/70 dark:bg-stone-900/40 border-b border-stone-200/60 dark:border-stone-800/60 px-5 py-3.5 flex items-center justify-between">
        <div class="h-4 w-32 bg-stone-200 dark:bg-stone-800 rounded-md animate-pulse" />
        <div class="h-4 w-24 bg-stone-200 dark:bg-stone-800 rounded-md animate-pulse" />
      </div>
      <!-- Rows -->
      <div class="divide-y divide-stone-100 dark:divide-stone-800/60">
        <div 
          v-for="r in count" 
          :key="r" 
          class="px-5 py-3.5 flex items-center gap-4 animate-pulse"
        >
          <div class="h-4 w-12 bg-stone-200 dark:bg-stone-800 rounded shrink-0" />
          <div class="h-4 w-48 bg-stone-200 dark:bg-stone-800 rounded flex-1" />
          <div class="h-4 w-20 bg-stone-200 dark:bg-stone-800 rounded shrink-0" />
          <div class="h-4 w-24 bg-stone-200 dark:bg-stone-800 rounded shrink-0" />
          <div class="h-4 w-16 bg-stone-200 dark:bg-stone-800 rounded shrink-0" />
        </div>
      </div>
    </div>

    <!-- VARIANT: GRID / PRODUCT -->
    <div 
      v-else-if="variant === 'grid'"
      class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
      :class="customClass"
    >
      <div 
        v-for="g in count" 
        :key="g"
        class="bg-white dark:bg-[#1C181C] rounded-2xl border border-stone-200/70 dark:border-stone-800/80 p-3.5 space-y-3"
      >
        <div class="w-full aspect-square rounded-xl bg-stone-200 dark:bg-stone-800 animate-pulse" />
        <div class="space-y-1.5">
          <div class="h-3.5 w-3/4 bg-stone-200 dark:bg-stone-800 rounded animate-pulse" />
          <div class="h-3 w-1/2 bg-stone-200 dark:bg-stone-800/60 rounded animate-pulse" />
        </div>
        <div class="flex justify-between items-center pt-2 border-t border-stone-100 dark:border-stone-800">
          <div class="h-4 w-16 bg-stone-200 dark:bg-stone-800 rounded animate-pulse" />
          <div class="h-7 w-7 rounded-lg bg-stone-200 dark:bg-stone-800 animate-pulse" />
        </div>
      </div>
    </div>

    <span class="sr-only">Loading content, please wait...</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  variant?: 'text' | 'circle' | 'button' | 'card' | 'table' | 'grid'
  width?: string
  height?: string
  count?: number
  customClass?: string
}>(), {
  variant: 'text',
  count: 5,
  customClass: ''
})

const widthClass = computed(() => {
  if (props.width) return props.width
  switch (props.variant) {
    case 'circle': return 'w-10'
    case 'button': return 'w-24'
    default: return 'w-full'
  }
})

const heightClass = computed(() => {
  if (props.height) return props.height
  switch (props.variant) {
    case 'circle': return 'h-10'
    case 'button': return 'h-9'
    default: return 'h-4'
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
