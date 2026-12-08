<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200 space-y-6">
    <!-- Header with Action -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200/80 dark:border-stone-800">
      <div>
        <h1 class="text-xl md:text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
          {{ $t('nav.reports') }}
        </h1>
        <p class="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
          {{ $t('subtitles.reports') }}
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button 
          @click="showGenerateModal = true" 
          class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#8B263E] hover:bg-[#721F32] text-white text-xs sm:text-sm font-medium shadow-sm transition cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          <span>{{ $t('actions.generate_report') }}</span>
        </button>
      </div>
    </div>

    <!-- Main Card Container -->
    <div class="bg-white dark:bg-stone-900 rounded-3xl border border-stone-200/70 dark:border-stone-800/80 shadow-sm overflow-hidden flex-grow flex flex-col">
      <!-- Toolbar & Title -->
      <div class="p-4 sm:p-5 border-b border-stone-200/70 dark:border-stone-800/80 flex items-center justify-between">
        <div>
          <h2 class="font-semibold text-sm text-stone-900 dark:text-stone-100">
            Export History & Generated Documents
          </h2>
          <p class="text-[11px] text-stone-400">Download a saved CSV or generate a new report.</p>
        </div>
        <span class="text-xs font-mono text-stone-400">
          {{ reports.length }} Archives Available
        </span>
      </div>

      <!-- Table View -->
      <div class="overflow-x-auto flex-grow">
        <table class="w-full text-left border-collapse whitespace-nowrap">
          <thead class="bg-stone-50/80 dark:bg-stone-900/90 text-stone-500 dark:text-stone-400 border-b border-stone-200/80 dark:border-stone-800 text-xs font-semibold uppercase tracking-wider sticky top-0 z-10">
            <tr>
              <th class="py-3.5 px-5 w-20">ID</th>
              <th class="py-3.5 px-5">{{ $t('table.report_type') }}</th>
              <th class="py-3.5 px-5">{{ $t('table.generated_by') }}</th>
              <th class="py-3.5 px-5">{{ $t('table.generated_date') }}</th>
              <th class="py-3.5 px-5 text-right">{{ $t('table.actions') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100 dark:divide-stone-800/60 text-sm">
            <tr v-if="loading || loadError || !reports.length">
              <td colspan="5" class="p-5 text-center text-stone-500">
                {{ loading ? 'Loading reports?' : loadError || 'No saved reports yet.' }}
                <button v-if="loadError" type="button" class="ml-2 underline" @click="loadReports">Retry</button>
              </td>
            </tr>
            <tr
              v-for="report in reports"
              :key="report.id" 
              class="hover:bg-stone-50/80 dark:hover:bg-stone-800/40 transition"
            >
              <td class="py-3.5 px-5 font-mono text-xs text-stone-400">
                #{{ report.id }}
              </td>
              <td class="py-3.5 px-5 font-medium text-xs sm:text-sm text-stone-800 dark:text-stone-100">
                <div class="flex items-center gap-2">
                  <div class="w-7 h-7 rounded-lg bg-[#C5A059]/15 text-[#C5A059] flex items-center justify-center font-bold text-[10px]">
                    CSV
                  </div>
                  <span>{{ reportLabels[report.report_type] }}</span>
                </div>
              </td>
              <td class="py-3.5 px-5 text-xs text-stone-600 dark:text-stone-300">
                <div class="flex items-center gap-2">
                  <div class="w-6 h-6 rounded-full bg-[#8B263E] text-white flex items-center justify-center text-[10px] font-bold">
                    {{ getUserInitials(report.actor_name) }}
                  </div>
                  <span>{{ report.actor_name || 'Staff' }}</span>
                </div>
              </td>
              <td class="py-3.5 px-5 text-xs text-stone-500 font-mono">
                {{ formatDate(report.created_at) }}
              </td>
              <td class="py-3.5 px-5 text-right">
                <button 
                  @click="downloadReport(report)" :disabled="downloadingId !== null"
                  class="px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-[#C5A059] hover:text-stone-950 text-stone-700 dark:text-stone-300 text-xs font-medium transition inline-flex items-center gap-1.5 cursor-pointer ml-auto"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>{{ $t('actions.download_csv') }}</span>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Generate Report Modal -->
    <div 
      v-if="showGenerateModal" 
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in"
      @click.self="showGenerateModal = false"
    >
      <div class="bg-white dark:bg-stone-900 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden p-6 border border-stone-200/70 dark:border-stone-800/80 space-y-4">
        <div class="flex justify-between items-center border-b border-stone-200/70 dark:border-stone-800/80 pb-3">
          <h3 class="font-bold text-base text-stone-900 dark:text-stone-100">
            {{ $t('actions.generate_report') }}
          </h3>
          <button 
            type="button" 
            @click="showGenerateModal = false" 
            class="text-stone-400 hover:text-stone-600 dark:hover:text-white cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div class="space-y-4">
          <div>
            <label class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">
              Select Report Dataset <span class="text-rose-500">*</span>
            </label>
            <AppSelect 
              v-model="generateForm.type_id" 
              :options="reportTypeOptions" 
              placeholder="-- Choose a dataset to export --" 
            />
          </div>

          <div v-if="generateForm.type_id !== 'inventory'" class="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label class="block text-stone-500 font-medium mb-1">Start Date</label>
              <input 
                type="date" 
                v-model="generateForm.start_date" 
                class="w-full p-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40" 
              />
            </div>
            <div>
              <label class="block text-stone-500 font-medium mb-1">End Date</label>
              <input 
                type="date" 
                v-model="generateForm.end_date" 
                class="w-full p-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40" 
              />
            </div>
          </div>
        </div>

        <div class="flex gap-2 justify-end pt-3 border-t border-stone-200/70 dark:border-stone-800/80">
          <button 
            type="button" 
            @click="showGenerateModal = false" 
            class="px-4 py-2 text-stone-500 text-xs font-medium hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl transition cursor-pointer"
          >
            {{ $t('actions.cancel') }}
          </button>
          <button 
            type="button" 
            @click="handleGenerateReport" 
            :disabled="!generateForm.type_id || isGenerating"
            class="px-5 py-2 bg-[#8B263E] hover:bg-[#721F32] disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs font-medium transition cursor-pointer shadow-sm"
          >
            {{ $t('actions.download_csv') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useApi } from '~/composables/useApi'

const api = useApi()
const { showAlert } = useUiAlert()
const showGenerateModal = ref(false)
const generateForm = ref({ type_id: '', start_date: '', end_date: '' })
const reports = ref([])
const loading = ref(true)
const loadError = ref('')
const isGenerating = ref(false)
const downloadingId = ref(null)

const reportLabels = {
  sales: 'Sales & Invoices Summary',
  inventory: 'Fabric Inventory & Bolt Stock',
  adjustments: 'Stock Adjustment Audit Logs'
}
const reportTypeOptions = Object.entries(reportLabels).map(([value, label]) => ({ value, label }))

const getUserInitials = (name) => (name || 'Staff').trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
const formatDate = (date) => new Date(date).toLocaleString('en-GB', { timeZone: 'Asia/Phnom_Penh' })

async function loadReports() {
  loading.value = true
  loadError.value = ''
  try {
    reports.value = await api.get('/reports/exports')
  } catch (error) {
    loadError.value = error?.message || 'Could not load report history.'
  } finally {
    loading.value = false
  }
}

onMounted(loadReports)

function downloadCSV(filename, content) {
  const url = URL.createObjectURL(new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8;' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function handleGenerateReport() {
  const { type_id: type, start_date: from, end_date: to } = generateForm.value
  if (!type || isGenerating.value) return

  const query = new URLSearchParams()
  if (type !== 'inventory') {
    if (from && to && from > to) {
      await showAlert('Choose an end date on or after the start date.', 'Invalid Date Range', 'warning')
      return
    }
    if (from) query.set('from', `${from}T00:00:00.000+07:00`)
    if (to) query.set('to', `${to}T23:59:59.999+07:00`)
  }

  isGenerating.value = true
  try {
    const report = await api.post(`/reports/export/${type}?${query}`)
    showGenerateModal.value = false
    generateForm.value = { type_id: '', start_date: '', end_date: '' }
    downloadCSV(report.filename, report.csv_content)
    await loadReports()
  } catch (error) {
    await showAlert(error?.message || 'Try again.', 'Report Export Failed', 'error')
  } finally {
    isGenerating.value = false
  }
}

async function downloadReport(report) {
  if (downloadingId.value !== null) return
  downloadingId.value = report.id
  try {
    const csv = await api.get(`/reports/exports/${report.id}/download`)
    downloadCSV(report.filename, csv)
  } catch (error) {
    await showAlert(error?.message || 'Try again.', 'Download Failed', 'error')
  } finally {
    downloadingId.value = null
  }
}
</script>
