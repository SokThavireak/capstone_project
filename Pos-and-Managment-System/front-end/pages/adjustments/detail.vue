<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200">
    <div v-if="!currentAdj" class="my-auto">
      <CommonEntityNotFound
        title="Adjustment Record Not Found"
        message="The requested inventory adjustment record does not exist, may have been removed, or an invalid audit ID was provided."
        backRoute="/adjustments"
        backText="Return to Stock Adjustments"
      />
    </div>

    <div v-else>
      <div class="flex items-center justify-between mb-6 pb-4 border-b border-stone-200/80 dark:border-stone-800">
        <div class="flex items-center gap-3">
          <NuxtLink 
            to="/adjustments" 
            class="w-9 h-9 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-[#8B263E] hover:border-[#8B263E]/40 transition shadow-sm cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </NuxtLink>
          <div>
            <h1 class="text-xl md:text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
              {{ $t('nav.adjustments') }}
            </h1>
            <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
              Audit Record: <span class="font-mono font-medium text-[#8B263E] dark:text-[#E6C98A]">{{ currentAdj.reference_no }}</span>
            </p>
          </div>
        </div>
      </div>

      <div class="bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-200/70 dark:border-stone-800/80 p-6 md:p-8 max-w-3xl">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p class="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-1">{{ $t('table.reference_no') }}</p>
            <p class="text-lg font-mono font-bold text-[#8B263E] dark:text-[#E6C98A]">{{ currentAdj.reference_no }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-1">{{ $t('table.date') }}</p>
            <p class="text-base font-semibold text-stone-900 dark:text-stone-100">{{ currentAdj.date }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-1">{{ $t('table.product_name') }}</p>
            <p class="text-base font-semibold text-stone-900 dark:text-stone-100">{{ currentAdj.product_name }}</p>
            <p class="text-xs text-stone-500 font-mono">{{ currentAdj.product_code }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-1">{{ $t('table.type') }} & {{ $t('table.quantity') }}</p>
            <div class="flex items-center gap-2 mt-1">
              <span 
                :class="currentAdj.type === 'addition' 
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60' 
                  : 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'"
                class="px-2.5 py-0.5 rounded-full text-xs font-medium uppercase border"
              >
                {{ currentAdj.type }}
              </span>
              <span class="text-lg font-bold font-mono">
                {{ currentAdj.type === 'addition' ? '+' : '-' }}{{ currentAdj.quantity }} {{ currentAdj.unit }}
              </span>
            </div>
          </div>
          <div>
            <p class="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-1">{{ $t('table.auditor') }}</p>
            <p class="text-sm font-medium text-stone-800 dark:text-stone-200">{{ currentAdj.created_by }}</p>
          </div>
          <div class="md:col-span-2 pt-4 border-t border-stone-200/80 dark:border-stone-800">
            <p class="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-2">{{ $t('form.note_reason') }}</p>
            <p class="text-sm p-4 rounded-xl bg-stone-50 dark:bg-stone-950/50 border border-stone-200/80 dark:border-stone-800 text-stone-700 dark:text-stone-300 font-medium">
              {{ currentAdj.note || 'No note provided for this adjustment.' }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { usePosState } from '~/composables/usePosState'

const route = useRoute()
const { adjustments } = usePosState()

const adjId = computed(() => Number(route.query.id))
const currentAdj = computed(() => {
  if (!adjId.value) return null
  return adjustments.value.find(a => a.id === adjId.value) || null
})
</script>