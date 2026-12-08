<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200 space-y-6">
    <!-- Header with Action -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-stone-200/80 dark:border-stone-800 gap-4">
      <div>
        <h1 class="text-xl md:text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
          {{ $t('nav.activity_logs') }}
        </h1>
        <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
          {{ $t('subtitles.activity_logs') }}
        </p>
      </div>

      <div class="flex gap-2.5 w-full md:w-auto">
        <div class="relative w-full md:w-64">
          <input 
            v-model="searchQuery"
            type="text" 
            :placeholder="$t('actions.search') + '...'" 
            class="w-full pl-9 pr-4 py-2 bg-stone-50/50 dark:bg-stone-950/50 border border-stone-200/80 dark:border-stone-800 rounded-xl focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] outline-none transition text-xs text-stone-800 dark:text-stone-200 placeholder-stone-400"
          />
          <svg class="w-4 h-4 absolute left-3 top-2.5 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <div class="relative">
          <button 
            type="button"
            @click="showFilter = !showFilter" 
            class="h-full bg-white dark:bg-stone-900 hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 px-3.5 py-2 rounded-xl transition font-medium flex items-center gap-2 border border-stone-200/80 dark:border-stone-800 text-xs shadow-sm cursor-pointer" 
            title="Filter Activity"
          >
            <svg class="w-3.5 h-3.5 text-[#C5A059]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            <span>{{ $t('actions.filter') }}</span>
            <span v-if="filterAction || filterDate" class="w-1.5 h-1.5 rounded-full bg-[#8B263E]"></span>
          </button>
          
          <!-- Filter Dropdown -->
          <div v-if="showFilter" class="absolute top-full right-0 mt-2 w-64 bg-white dark:bg-stone-900 rounded-2xl shadow-xl border border-stone-200 dark:border-stone-800 z-50 p-4 animate-fade-in">
            <div class="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-2 mb-3">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-stone-900 dark:text-stone-100">{{ $t('actions.filter') }}</h3>
              <button 
                v-if="filterAction || filterDate" 
                type="button" 
                @click="clearFilters" 
                class="text-xs text-[#8B263E] hover:underline cursor-pointer"
              >
                {{ $t('actions.reset') }}
              </button>
            </div>
            <div class="space-y-3 text-left">
              <div>
                <label class="block text-xs font-medium text-stone-500 mb-1">Action Type</label>
                <AppSelect 
                  v-model="filterAction" 
                  :options="actionFilterOptions" 
                  size="sm" 
                />
              </div>
              <div>
                <label class="block text-xs font-medium text-stone-500 mb-1">Date Range</label>
                <AppSelect 
                  v-model="filterDate" 
                  :options="dateFilterOptions" 
                  size="sm" 
                />
              </div>
              <div class="pt-2">
                <button type="button" @click="showFilter = false" class="w-full bg-[#8B263E] hover:bg-[#721F32] text-white py-1.5 rounded-xl text-xs font-medium transition cursor-pointer shadow-sm">
                  {{ $t('actions.close') }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Admin-only guard -->
    <div v-if="!isAdmin" class="bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-rose-200 dark:border-rose-900/50 p-10 text-center space-y-2">
      <p class="text-base font-semibold text-rose-700 dark:text-rose-400">Administrator Access Required</p>
      <p class="text-xs text-stone-500 dark:text-stone-400">Only administrators can view staff activity history.</p>
    </div>

    <!-- Table Card -->
    <div v-else class="bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-200/70 dark:border-stone-800/80 overflow-hidden flex-grow flex flex-col">
      <div class="overflow-x-auto flex-grow">
        <table class="w-full text-left border-collapse">
          <thead class="bg-stone-50/80 dark:bg-stone-900/90 border-b border-stone-200/80 dark:border-stone-800 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 sticky top-0 z-10">
            <tr>
              <th class="py-3.5 px-6">{{ $t('table.date_time') }}</th>
              <th class="py-3.5 px-6">{{ $t('table.user') }}</th>
              <th class="py-3.5 px-6">{{ $t('table.action') }}</th>
              <th class="py-3.5 px-6">{{ $t('table.description') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100 dark:divide-stone-800/60 text-sm">
            <tr v-if="filteredLogs.length === 0">
              <td colspan="4" class="p-12 text-center text-stone-400 dark:text-stone-500 text-xs">
                <div class="max-w-xs mx-auto space-y-2">
                  <p class="font-medium text-sm text-stone-700 dark:text-stone-300">{{ $t('empty.no_logs') }}</p>
                  <p class="text-xs text-stone-400">
                    {{ searchQuery || filterAction || filterDate ? 'Try adjusting your search or clearing active filters.' : $t('empty.no_logs_sub') }}
                  </p>
                  <button 
                    v-if="searchQuery || filterAction || filterDate" 
                    type="button"
                    @click="clearFilters" 
                    class="mt-2 text-xs font-medium text-[#8B263E] hover:underline cursor-pointer"
                  >
                    {{ $t('actions.reset') }}
                  </button>
                </div>
              </td>
            </tr>
            <tr v-for="log in filteredLogs" :key="log.id" class="hover:bg-stone-50/60 dark:hover:bg-stone-800/40 transition">
              <td class="py-3.5 px-6 text-xs text-stone-500 dark:text-stone-400 whitespace-nowrap font-mono">{{ log.created_at }}</td>
              <td class="py-3.5 px-6 font-medium text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <div class="w-7 h-7 rounded-full bg-[#8B263E]/10 text-[#8B263E] dark:text-[#E6C98A] flex items-center justify-center text-xs font-bold border border-[#8B263E]/20">
                  {{ (log.user_name || 'U').charAt(0).toUpperCase() }}
                </div>
                <span class="text-xs font-medium">{{ log.user_name || 'System' }}</span>
              </td>
              <td class="py-3.5 px-6">
                <span :class="getActionBadgeClass(log.action)" class="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium tracking-wide border">
                  {{ log.action }}
                </span>
              </td>
              <td class="py-3.5 px-6 text-xs text-stone-600 dark:text-stone-300">{{ log.description }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <!-- Footer -->
      <div v-if="filteredLogs.length > 0" class="py-3.5 px-6 border-t border-stone-200/80 dark:border-stone-800 flex items-center justify-between text-xs text-stone-400">
        <div>Showing {{ filteredLogs.length }} of {{ activityLogs.length }} logged events</div>
        <div class="flex gap-2">
          <button class="px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800 disabled:opacity-40 transition cursor-not-allowed" disabled>Previous</button>
          <button class="px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800 disabled:opacity-40 transition cursor-not-allowed" disabled>Next</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useHead } from '#imports'
import { usePosState } from '~/composables/usePosState'

useHead({
  title: 'Activity Logs - Pidan Khmer Silk'
})

const { activityLogs, currentUser, fetchMe, refreshActivityLogs } = usePosState()
const isAdmin = computed(() => currentUser.value?.role === 'ADMIN')

onMounted(async () => {
  if (!currentUser.value) {
    await fetchMe()
  }
  if (isAdmin.value) {
    await refreshActivityLogs()
  }
})

const showFilter = ref(false)
const searchQuery = ref('')
const filterAction = ref('')
const filterDate = ref('')

const actionFilterOptions = [
  { value: '', label: 'All Actions' },
  { value: 'SALE', label: 'Sales & Invoices' },
  { value: 'CREATE', label: 'Creation (Products / Adjustments)' },
  { value: 'UPDATE', label: 'Updates' },
  { value: 'DELETE', label: 'Deletions' },
  { value: 'RETURN', label: 'Sales Returns' },
  { value: 'LOGIN', label: 'Auth & Sessions' }
]

const dateFilterOptions = [
  { value: '', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Past 7 Days' }
]

const clearFilters = () => {
  searchQuery.value = ''
  filterAction.value = ''
  filterDate.value = ''
}

const filteredLogs = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  const actionPrefix = filterAction.value.toUpperCase()

  return (activityLogs.value || []).filter(log => {
    // Search match
    if (query) {
      const matchDesc = (log.description || '').toLowerCase().includes(query)
      const matchUser = (log.user_name || '').toLowerCase().includes(query)
      const matchAction = (log.action || '').toLowerCase().includes(query)
      if (!matchDesc && !matchUser && !matchAction) return false
    }

    // Action match
    if (actionPrefix) {
      if (!log.action.toUpperCase().includes(actionPrefix)) return false
    }

    // Date range match
    if (filterDate.value === 'today') {
      const todayStr = new Date().toISOString().slice(0, 10)
      if (!log.created_at || !log.created_at.startsWith(todayStr)) return false
    } else if (filterDate.value === 'week') {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      const logDate = new Date(log.created_at)
      if (isNaN(logDate.getTime()) || logDate < sevenDaysAgo) return false
    }

    return true
  })
})

const getActionBadgeClass = (action) => {
  const a = (action || '').toUpperCase()
  if (a.includes('LOGIN') || a.includes('LOGOUT')) {
    return 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300 border-stone-200 dark:border-stone-700'
  }
  if (a.includes('SALE') || a.includes('CHECKOUT')) {
    return 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
  }
  if (a.includes('DELETE')) {
    return 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
  }
  if (a.includes('RETURN')) {
    return 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
  }
  if (a.includes('CREATE') || a.includes('ADD')) {
    return 'bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300 border-sky-200 dark:border-sky-800/60'
  }
  if (a.includes('UPDATE') || a.includes('EDIT')) {
    return 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/60'
  }
  return 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300 border-stone-200 dark:border-stone-700'
}
</script>