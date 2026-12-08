<template>
  <div class="p-6 md:p-12 flex flex-col items-center justify-center text-center max-w-lg mx-auto">
    <div class="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/60 dark:border-rose-900/40 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-4 shadow-xs">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    </div>

    <h2 class="text-xl md:text-2xl font-bold text-stone-900 dark:text-stone-100 tracking-tight">
      {{ title }}
    </h2>
    
    <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-2 mb-6 leading-relaxed max-w-md">
      {{ message }}
    </p>

    <NuxtLink
      :to="backRoute"
      class="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#7A1A24] hover:bg-[#94222E] text-white text-xs md:text-sm font-bold shadow-md hover:shadow-lg transition-all btn-press cursor-pointer"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
        <path stroke-linecap="round" stroke-linejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
      </svg>
      <span>{{ backText }}</span>
    </NuxtLink>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  title?: string
  message?: string
  backRoute?: string
  backText?: string
}>(), {
  title: 'Record Not Found',
  message: 'The requested record does not exist, may have been removed, or an invalid ID was supplied.',
  backRoute: '/dashboard',
  backText: 'Return to Dashboard'
})
</script>
