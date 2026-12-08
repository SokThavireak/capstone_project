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
          <p class="text-[11px] text-stone-400">Click download to export current reactive data directly to CSV</p>
        </div>
        <span class="text-xs font-mono text-stone-400">
          {{ mockReports.length }} Archives Available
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
            <tr 
              v-for="report in mockReports" 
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
                  <span>{{ getReportTypeName(report.type_id) }}</span>
                </div>
              </td>
              <td class="py-3.5 px-5 text-xs text-stone-600 dark:text-stone-300">
                <div class="flex items-center gap-2">
                  <div class="w-6 h-6 rounded-full bg-[#8B263E] text-white flex items-center justify-center text-[10px] font-bold">
                    {{ getUserInitials(report.generated_by) }}
                  </div>
                  <span>{{ getUserName(report.generated_by) }}</span>
                </div>
              </td>
              <td class="py-3.5 px-5 text-xs text-stone-500 font-mono">
                {{ formatDate(report.generated_at) }}
              </td>
              <td class="py-3.5 px-5 text-right">
                <button 
                  @click="downloadReport(report)" 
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

          <div class="grid grid-cols-2 gap-3 text-xs">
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
            :disabled="!generateForm.type_id" 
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
import { ref } from 'vue'
import { usePosState } from '~/composables/usePosState'
import { useUiAlert } from '~/composables/useUiAlert'

const { sales, products, adjustments } = usePosState()
const showGenerateModal = ref(false)

const generateForm = ref({
  type_id: '',
  start_date: '',
  end_date: ''
})

const reportTypeOptions = computed(() => [
  { value: '', label: '-- Choose a dataset to export --' },
  ...Object.values(mockReportTypes).map(t => ({
    value: t.id,
    label: `${t.name} (Live Data)`
  }))
])

const mockReportTypes = {
  1: { id: 1, name: 'Sales & Invoices Summary' },
  2: { id: 2, name: 'Fabric Inventory & Bolt Stock' },
  3: { id: 3, name: 'Stock Adjustment Audit Logs' }
}

const mockUsers = {
  1: { id: 1, name: 'Admin User' },
  2: { id: 2, name: 'Manager Seng' }
}

const mockReports = ref([
  {
    id: 101,
    type_id: 1,
    generated_by: 1,
    file_path: '/exports/sales_summary.csv',
    generated_at: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: 102,
    type_id: 2,
    generated_by: 1,
    file_path: '/exports/inventory_status.csv',
    generated_at: new Date(Date.now() - 3600000 * 4).toISOString()
  }
])

const getReportTypeName = (typeId) => mockReportTypes[typeId]?.name || 'Custom Report'
const getUserName = (userId) => mockUsers[userId]?.name || 'Admin User'
const getUserInitials = (userId) => {
  const name = getUserName(userId)
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
}

const formatDate = (dateString) => {
  const date = new Date(dateString)
  return date.toLocaleString()
}

const downloadCSV = (filename, csvString) => {
  const blob = new Blob(["\uFEFF" + csvString], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.setAttribute("href", url)
  link.setAttribute("download", filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const buildRealReportCSV = (typeId) => {
  if (Number(typeId) === 1) {
    // Sales Summary
    const header = "Invoice Ref,Date,Time,Customer,Phone,Cashier,Sale Status,Payment Status,Items Count,Total USD\n"
    const rows = sales.value.map(s => {
      const itemsCount = s.items ? s.items.length : 0
      const total = s.grand_total || s.total || 0
      return `"${s.reference_no || ''}","${s.date || ''}","${s.time || ''}","${(s.customer_name || '').replace(/"/g, '""')}","${s.customer_phone || ''}","${s.created_by || 'Admin'}","${s.sale_status || 'Completed'}","${s.payment_status || 'Paid'}",${itemsCount},${total.toFixed(2)}`
    }).join("\n")
    return header + rows
  } else if (Number(typeId) === 2) {
    // Inventory Status
    const header = "SKU,Product Name,Category ID,Color,Cost USD,Price USD,Stock,Unit,Alert Qty\n"
    const rows = products.value.map(p => {
      return `"${p.code || ''}","${(p.name || '').replace(/"/g, '""')}",${p.category_id || 1},"${p.colorName || ''}",${(p.cost || 0).toFixed(2)},${(p.price || 0).toFixed(2)},${p.stock},"${p.unit || 'm'}",${p.alert_quantity || 0}`
    }).join("\n")
    return header + rows
  } else {
    // Adjustment Logs
    const header = "Ref No,Date,Product Code,Product Name,Type,Quantity,Unit,Created By\n"
    const rows = adjustments.value.map(a => {
      return `"${a.reference_no || ''}","${a.date || ''}","${a.product_code || ''}","${(a.product_name || '').replace(/"/g, '""')}","${a.type}",${a.quantity},"${a.unit || 'm'}","${a.created_by || 'Admin'}"`
    }).join("\n")
    return header + rows
  }
}

const handleGenerateReport = () => {
  if (!generateForm.value.type_id) return

  const { showAlert } = useUiAlert()
  const typeId = generateForm.value.type_id
  showAlert("Generating authentic report from active store data...", "Generate Report", "success")
  
  showGenerateModal.value = false

  const newReport = {
    id: Math.floor(Math.random() * 1000) + 200,
    type_id: typeId,
    generated_by: 1,
    file_path: `/exports/report_${typeId}_${Date.now()}.csv`,
    generated_at: new Date().toISOString()
  }
  mockReports.value.unshift(newReport)

  setTimeout(() => {
    const csvData = buildRealReportCSV(typeId)
    const reportName = getReportTypeName(typeId).replace(/\s+/g, '_').toLowerCase()
    downloadCSV(`${reportName}_${newReport.id}.csv`, csvData)
    generateForm.value = { type_id: '', start_date: '', end_date: '' }
  }, 600)
}

const downloadReport = (report) => {
  const csvData = buildRealReportCSV(report.type_id)
  const reportName = getReportTypeName(report.type_id).replace(/\s+/g, '_').toLowerCase()
  downloadCSV(`${reportName}_${report.id}.csv`, csvData)
}
</script>