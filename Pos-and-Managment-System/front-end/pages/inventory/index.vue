<template>
  <div class="p-4 md:p-8 h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-900 dark:text-stone-100">
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 md:mb-8 pb-2 gap-4">
      <div>
        <h1 class="text-2xl md:text-3xl font-extrabold text-stone-900 dark:text-white tracking-tight">{{ $t('nav.inventory') }}</h1>
        <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">{{ $t('subtitles.inventory') }}</p>
      </div>
      <div class="flex flex-col sm:flex-row w-full md:w-auto gap-2">
        <div class="flex relative gap-2 w-full sm:w-auto">
          <input type="text" v-model="searchQuery" :placeholder="$t('actions.search') + '...'" class="w-full px-5 py-2.5 border border-stone-200/80 dark:border-stone-800 rounded-full focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-[#1C181C] text-xs md:text-sm shadow-xs" />
          <button @click="showFilter = !showFilter" class="w-10 h-10 bg-white dark:bg-[#1C181C] border border-stone-200/80 dark:border-stone-800 rounded-full flex items-center justify-center hover:bg-stone-100 dark:hover:bg-stone-800 transition btn-press cursor-pointer shadow-xs" :title="$t('actions.filter')">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-stone-600 dark:text-stone-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
          </button>
          
          <!-- Smart Filter Dropdown -->
          <div v-if="showFilter" class="absolute top-full right-0 mt-2 w-64 bg-white dark:bg-[#1C181C] rounded-2xl shadow-xl border border-stone-200/80 dark:border-stone-800 z-50 p-4 animate-fade-in">
            <h3 class="text-sm font-bold border-b border-stone-100 dark:border-stone-800 pb-2 mb-3 text-[#C5A059]">{{ $t('actions.filter') }}</h3>
            <div class="space-y-3 text-left">
              <div>
                <label class="block text-xs font-bold text-stone-500 mb-1">{{ $t('table.category') }}</label>
                <AppSelect 
                  v-model="filterCategory" 
                  :options="categoryFilterOptions" 
                  size="sm" 
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-stone-500 mb-1">{{ $t('table.status') }}</label>
                <AppSelect 
                  v-model="filterStock" 
                  :options="stockFilterOptions" 
                  size="sm" 
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-stone-500 mb-1">{{ $t('table.type') }}</label>
                <AppSelect 
                  v-model="filterType" 
                  :options="typeFilterOptions" 
                  size="sm" 
                />
              </div>
              <div class="pt-2">
                <button @click="showFilter = false" class="w-full bg-[#7A1A24] text-white py-2 rounded-xl text-xs font-bold hover:bg-[#94222E] transition btn-press cursor-pointer">{{ $t('actions.apply') }}</button>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Action Buttons -->
        <div class="flex flex-wrap gap-2">
          <button type="button" @click="handleExport" :disabled="exporting" class="flex-1 sm:flex-none px-4 py-2 bg-white dark:bg-[#1C181C] text-stone-700 dark:text-stone-200 border border-stone-200/80 dark:border-stone-800 rounded-full hover:bg-stone-50 font-bold shadow-xs transition-all btn-press flex items-center justify-center gap-1.5 text-xs cursor-pointer disabled:opacity-50" title="Export inventory CSV">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-[#C5A059]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            <span>{{ $t('actions.export') }}</span>
          </button>
          
          <button v-if="canManageProducts" type="button" @click="showImport = !showImport" :aria-expanded="showImport" aria-controls="inventory-import" :disabled="importBusy" class="flex-1 sm:flex-none px-4 py-2 bg-white dark:bg-[#1C181C] text-stone-700 dark:text-stone-200 border border-stone-200/80 dark:border-stone-800 rounded-full hover:bg-stone-50 font-bold shadow-xs transition-all btn-press flex items-center justify-center gap-1.5 text-xs cursor-pointer disabled:opacity-50" :title="$t('actions.import')">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-[#C5A059]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            <span>{{ $t('actions.import') }}</span>
          </button>

          <button v-if="selectedProductsToPrint.length > 0" @click="showQrModal = true" class="flex-1 sm:flex-none px-4 py-2 bg-[#C5A059] hover:bg-[#B58739] text-stone-900 rounded-full font-bold shadow-md transition-all btn-press flex items-center justify-center gap-1.5 text-xs whitespace-nowrap cursor-pointer">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            <span>{{ $t('actions.print_labels') }} ({{ selectedProductsToPrint.length }})</span>
          </button>

          <NuxtLink v-if="canManageProducts" to="/inventory/add" class="flex-1 sm:flex-none bg-[#7A1A24] hover:bg-[#94222E] text-white px-5 py-2 rounded-full font-bold shadow-md hover:shadow-lg transition-all btn-press whitespace-nowrap text-xs text-center flex items-center justify-center gap-1.5 cursor-pointer">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" /></svg>
            <span>{{ $t('actions.add') }}</span>
          </NuxtLink>
        </div>
      </div>
    </div>

    <section v-if="showImport && canManageProducts" id="inventory-import" aria-labelledby="inventory-import-title" class="mb-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C181C] p-4 md:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 id="inventory-import-title" class="font-bold">Import product CSV</h2>
        <button type="button" class="text-xs font-bold underline underline-offset-2 cursor-pointer" @click="downloadTemplate">Download CSV template</button>
      </div>
      <p class="mt-1 text-xs text-stone-600 dark:text-stone-300">Stock values in the CSV set opening stock for new SKUs. Use stock adjustments to change stock for existing products.</p>
      <input aria-label="Product CSV file" type="file" accept=".csv,text/csv" :disabled="importBusy" @change="previewImport" class="mt-3 block max-w-full text-sm" />
      <p v-if="importBusy" role="status" class="mt-3 text-sm">{{ importBusy === 'apply' ? 'Applying import…' : 'Validating CSV…' }}</p>
      <p v-if="importError" role="alert" class="mt-3 text-sm font-semibold text-rose-700 dark:text-rose-400">{{ importError }}</p>

      <div v-if="importPreview" class="mt-4">
        <p role="status" class="text-sm font-semibold">{{ importPreview.validRows }} ready, {{ importPreview.invalidRows }} with errors</p>
        <div class="my-3 max-h-56 overflow-auto rounded-lg border border-stone-200 dark:border-stone-800">
          <table class="w-full text-left text-xs">
            <thead class="bg-stone-50 dark:bg-stone-900">
              <tr><th class="p-2">Row</th><th class="p-2">SKU / Product</th><th class="p-2">Stock</th><th class="p-2">Result</th></tr>
            </thead>
            <tbody class="divide-y divide-stone-100 dark:divide-stone-800">
              <tr v-for="row in importPreview.rows" :key="row.row">
                <td class="p-2">{{ row.row }}</td>
                <td class="p-2">{{ row.code }} {{ row.name }}</td>
                <td class="p-2 tabular-nums">{{ row.stock }} {{ row.unit }}</td>
                <td class="p-2">
                  <span v-if="row.errors.length" class="text-rose-700 dark:text-rose-400">{{ row.errors.join(' · ') }}</span>
                  <span v-else>{{ row.action === 'create' ? 'Create product' : 'Update product' }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <button type="button" :disabled="!!importBusy || importPreview.invalidRows > 0" @click="applyImport" class="rounded-full bg-[#7A1A24] px-4 py-2 text-xs font-bold text-white disabled:opacity-50">Apply import</button>
      </div>
    </section>

    <!-- Table Card -->
    <div class="bg-white dark:bg-[#1C181C] rounded-3xl shadow-xs border border-stone-200/70 dark:border-stone-800/80 flex-grow overflow-hidden flex flex-col">
      <div class="overflow-x-auto h-full">
        <table class="w-full text-left border-collapse whitespace-nowrap">
          <thead class="bg-stone-50/70 dark:bg-stone-900/40 text-stone-500 dark:text-stone-400 border-b border-stone-200/60 dark:border-stone-800/60 sticky top-0 z-10">
            <tr>
              <th class="p-4 w-10">
                <input 
                  type="checkbox" 
                  @change="toggleAll" 
                  :checked="selectedProductsToPrint.length === filteredProducts.length && filteredProducts.length > 0" 
                  class="w-4 h-4 rounded text-[#7A1A24] border-stone-300 focus:ring-[#7A1A24]" 
                  aria-label="Select all products"
                />
              </th>
              <th class="p-3 md:p-4 font-bold uppercase tracking-wider text-[11px]">{{ $t('table.image') }}</th>
              <th class="p-3 md:p-4 font-bold uppercase tracking-wider text-[11px]">{{ $t('table.product_name') }}</th>
              <th class="p-3 md:p-4 font-bold uppercase tracking-wider text-[11px]">{{ $t('table.code') }}</th>
              <th class="p-3 md:p-4 font-bold uppercase tracking-wider text-[11px]">{{ $t('table.category') }}</th>
              <th class="p-3 md:p-4 font-bold uppercase tracking-wider text-[11px]">{{ $t('table.color') }}</th>
              <th class="p-4 font-bold uppercase tracking-wider text-[11px]">{{ $t('table.cost') }}</th>
              <th class="p-4 font-bold uppercase tracking-wider text-[11px]">{{ $t('table.price') }}</th>
              <th class="p-4 font-bold uppercase tracking-wider text-[11px]">{{ $t('table.stock') }}</th>
              <th class="p-4 font-bold uppercase tracking-wider text-[11px] text-right">{{ $t('table.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredProducts.length === 0">
              <td colspan="10" class="p-10 text-center text-stone-400">
                <div class="flex flex-col items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-stone-400 mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                  <p class="font-bold text-sm text-stone-600 dark:text-stone-300">{{ $t('empty.no_products') }}</p>
                  <p class="text-xs text-stone-400 mt-1">{{ $t('empty.no_products_sub') }}</p>
                </div>
              </td>
            </tr>
            <tr v-for="product in filteredProducts" :key="product.id" class="border-b border-gray-100 dark:border-gray-800 hover:bg-red-50 dark:hover:bg-red-900/10 transition" :class="{'bg-red-50/50 dark:bg-red-900/20': selectedProductsToPrint.some(p => p.id === product.id)}">
              <td class="p-4">
                <input 
                  type="checkbox" 
                  :value="product" 
                  v-model="selectedProductsToPrint" 
                  class="w-4 h-4 rounded text-themeRed border-gray-300 focus:ring-themeRed" 
                  :aria-label="'Select ' + product.name + ' for printing'"
                />
              </td>
              <td class="p-4">
                <div v-if="product.image" class="w-12 h-12 rounded-lg border border-gray-300 dark:border-gray-600 overflow-hidden shadow-2xs">
                  <img :src="product.image" :alt="product.name" class="w-full h-full object-cover" />
                </div>
                <div v-else class="w-12 h-12 rounded-lg border border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center shadow-2xs relative overflow-hidden" :style="{ backgroundColor: mockColors[product.color_id]?.code ? `${mockColors[product.color_id]?.code}22` : '#FAF7F2' }">
                  <span class="w-4 h-4 rounded-full border border-black/10 shadow-2xs" :style="{ backgroundColor: mockColors[product.color_id]?.code || product.colorCode || '#C5A059' }"></span>
                  <span class="text-[9px] font-mono font-bold text-gray-500 dark:text-gray-400 mt-0.5 uppercase tracking-wider">{{ (product.code || 'PK').slice(0, 3) }}</span>
                </div>
              </td>
              <td class="p-4">
                <div class="font-bold text-md dark:text-white flex items-center gap-2">
                  {{ product.name }}
                  <span v-if="product.is_service" class="bg-blue-100 text-blue-800 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">Service</span>
                </div>
              </td>
              <td class="p-4 font-mono text-sm font-bold text-gray-700 dark:text-gray-300">
                <div class="inline-block px-2 py-0.5 bg-gray-100 dark:bg-[#252936] rounded border border-gray-200 dark:border-gray-700 text-xs">{{ product.code }}</div>
                <div class="text-[11px] text-gray-400 mt-0.5">{{ mockBarcodeTypes[product.barcode_type_id]?.name }}</div>
              </td>
              <td class="p-4 text-sm text-gray-600 dark:text-gray-300">
                <span class="bg-gray-100 dark:bg-[#252936] border border-gray-200 dark:border-gray-700 px-2 py-1 rounded text-xs">
                  {{ mockCategories[product.category_id]?.name || 'Fabrics' }}
                </span>
              </td>
              <td class="p-4">
                <div class="flex items-center gap-2">
                  <span class="w-4 h-4 rounded-full border border-gray-300 dark:border-gray-600" :style="{ backgroundColor: mockColors[product.color_id]?.code || product.colorCode || '#ccc' }"></span>
                  <span class="text-xs font-semibold">{{ mockColors[product.color_id]?.name || product.colorName || 'Standard' }}</span>
                </div>
              </td>
              <td class="p-3 md:p-4 font-medium text-stone-600 dark:text-stone-300">
                <div class="font-mono tabular-nums text-xs font-semibold text-stone-700 dark:text-stone-300">${{ (product.cost || 0).toFixed(2) }}</div>
                <div class="text-[11px] text-stone-400">Per {{ mockUnits[product.purchase_unit]?.name || product.unit }}</div>
              </td>
              <td class="p-3 md:p-4">
                <div class="font-mono tabular-nums text-sm font-extrabold text-[#7A1A24] dark:text-[#E6C98A]">${{ product.price.toFixed(2) }}</div>
                <div class="text-[11px] text-stone-400">Per {{ mockUnits[product.sale_unit]?.name || product.unit }}</div>
              </td>
              <td class="p-3 md:p-4">
                <div class="flex flex-col">
                  <span class="font-mono tabular-nums text-xs font-bold" :class="product.stock <= product.alert_quantity ? 'text-[#7A1A24] dark:text-rose-400' : 'text-stone-800 dark:text-stone-200'">
                    {{ product.stock }} {{ mockUnits[product.sale_unit]?.code || product.unit }}
                  </span>
                  <span v-if="product.stock <= product.alert_quantity" class="text-[10px] font-bold text-[#7A1A24] dark:text-rose-400 uppercase tracking-wider">Alert: &le; {{ product.alert_quantity }}</span>
                </div>
              </td>
              <td class="p-3 md:p-4 text-right">
                <div class="flex items-center justify-end gap-1.5">
                  <button @click="openQrModal(product)" class="px-2.5 py-1 text-xs font-bold rounded-lg bg-[#C5A059]/10 text-[#8B6A25] dark:text-[#C5A059] hover:bg-[#C5A059]/20 border border-[#C5A059]/20 transition inline-flex items-center gap-1 uppercase tracking-wider cursor-pointer" :title="$t('actions.print_labels')">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm14 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" /></svg>
                    <span>{{ $t('actions.print') }}</span>
                  </button>
                  <NuxtLink :to="'/inventory/detail?id=' + product.id" class="px-2.5 py-1 text-xs font-bold rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 border border-sky-500/20 transition inline-flex items-center gap-1 uppercase tracking-wider" :title="$t('actions.view')">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    <span>{{ $t('actions.view') }}</span>
                  </NuxtLink>
                  <NuxtLink v-if="canManageProducts" :to="'/inventory/edit?id=' + product.id" class="px-2.5 py-1 text-xs font-bold rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 transition inline-flex items-center gap-1 uppercase tracking-wider" :title="$t('actions.edit')">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    <span>{{ $t('actions.edit') }}</span>
                  </NuxtLink>
                  <button v-if="canManageProducts" @click="deleteProduct(product)" class="px-2.5 py-1 text-xs font-bold rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 transition inline-flex items-center gap-1 uppercase tracking-wider cursor-pointer" :title="$t('actions.delete')">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    <span>{{ $t('actions.delete') }}</span>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Print Label Modal (Supports Barcode, QR Code, or Both) -->
    <div v-if="showQrModal" class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div class="bg-white dark:bg-[#1A181C] p-6 md:p-8 rounded-3xl shadow-2xl max-w-4xl w-full border border-stone-200 dark:border-stone-800 flex flex-col max-h-[90vh] animate-fade-in">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 pb-3 border-b border-stone-200 dark:border-stone-800">
          <div>
            <h2 class="text-xl md:text-2xl font-bold text-stone-900 dark:text-stone-100">
              Print Labels ({{ selectedProductsToPrint.length }})
            </h2>
            <p class="text-xs text-stone-500 dark:text-stone-400 mt-0.5">Generate 1D Barcode, 2D QR Code, or Dual format stickers</p>
          </div>

          <!-- Format Picker -->
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-bold text-stone-500">Format:</span>
            <div class="inline-flex rounded-full border border-stone-300 dark:border-stone-700 p-0.5 bg-stone-100 dark:bg-stone-800 text-xs">
              <button 
                type="button" 
                @click="labelFormat = 'barcode'" 
                :class="labelFormat === 'barcode' ? 'bg-[#7A1A24] text-white font-bold' : 'text-stone-600 dark:text-stone-400'" 
                class="px-3 py-1 rounded-full transition cursor-pointer"
              >
                1D Barcode
              </button>
              <button 
                type="button" 
                @click="labelFormat = 'qr'" 
                :class="labelFormat === 'qr' ? 'bg-[#7A1A24] text-white font-bold' : 'text-stone-600 dark:text-stone-400'" 
                class="px-3 py-1 rounded-full transition cursor-pointer"
              >
                2D QR
              </button>
              <button 
                type="button" 
                @click="labelFormat = 'both'" 
                :class="labelFormat === 'both' ? 'bg-[#7A1A24] text-white font-bold' : 'text-stone-600 dark:text-stone-400'" 
                class="px-3 py-1 rounded-full transition cursor-pointer"
              >
                Both
              </button>
            </div>
            <button @click="closeQrModal" class="text-stone-400 hover:text-stone-600 dark:hover:text-white p-1 text-lg">✕</button>
          </div>
        </div>
        
        <!-- Options Bar -->
        <div class="flex items-center gap-4 mb-4 text-xs font-semibold text-stone-600 dark:text-stone-400">
          <label class="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" v-model="includePrice" class="rounded text-[#7A1A24] focus:ring-[#7A1A24]" />
            <span>Include Price</span>
          </label>
          <label class="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" v-model="includeCode" class="rounded text-[#7A1A24] focus:ring-[#7A1A24]" />
            <span>Include SKU Code</span>
          </label>
        </div>

        <div class="overflow-y-auto flex-grow p-4 md:p-6 bg-gray-50 dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 mb-6">
          <div id="print-area" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 justify-items-center">
            <div 
              v-for="prod in selectedProductsToPrint" 
              :key="prod.id + Math.random()" 
              class="bg-white p-3 border border-dashed border-gray-400 rounded-xl flex flex-col items-center justify-between text-black break-inside-avoid shadow-sm print:shadow-none w-44 min-h-[140px] label-card text-center"
            >
              <div class="text-[11px] font-bold text-gray-900 mb-1 uppercase tracking-wider line-clamp-2 w-full leading-tight">
                {{ prod.name }}
              </div>

              <!-- Barcode / QR / Both -->
              <div class="my-auto py-1 w-full flex flex-col items-center justify-center">
                <!-- Barcode Only -->
                <Barcode128 
                  v-if="labelFormat === 'barcode'" 
                  :value="prod.code" 
                  :height="36" 
                  :show-text="false" 
                />

                <!-- QR Only -->
                <qrcode-vue 
                  v-else-if="labelFormat === 'qr'" 
                  :value="prod.code || ''" 
                  :size="75" 
                  level="M" 
                  render-as="svg" 
                  class="mx-auto" 
                />

                <!-- Both -->
                <div v-else class="flex flex-col items-center gap-1 w-full">
                  <Barcode128 :value="prod.code" :height="26" :show-text="false" />
                  <qrcode-vue :value="prod.code || ''" :size="48" level="M" render-as="svg" class="mx-auto" />
                </div>
              </div>

              <div v-if="includeCode" class="text-[10px] font-mono font-bold text-gray-700 tracking-wider">
                {{ prod.code }}
              </div>
              <div v-if="includePrice" class="text-xs font-black mt-0.5 font-sans text-themeRed">
                ${{ prod.price?.toFixed(2) }}
              </div>
            </div>
          </div>
        </div>

        <div class="flex justify-end gap-3 w-full">
          <button @click="closeQrModal" class="px-5 py-2 border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 transition font-bold text-xs cursor-pointer">Cancel</button>
          <button @click="printQr" class="px-6 py-2 bg-[#7A1A24] text-white rounded-full hover:bg-[#94222E] transition font-bold shadow-md flex items-center justify-center gap-2 text-xs cursor-pointer btn-press">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            <span>Print {{ selectedProductsToPrint.length }} Labels</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import QrcodeVue from 'qrcode.vue'
import Barcode128 from '~/components/Barcode128.vue'

const showQrModal = ref(false)
const showFilter = ref(false)
const selectedProductsToPrint = ref([])
const labelFormat = ref('both') // 'barcode' | 'qr' | 'both'
const includePrice = ref(true)
const includeCode = ref(true)

// Search & filter state connected to global search
const { searchQuery: globalSearch } = useGlobalSearch()
const searchQuery = ref('')
const filterCategory = ref('')
const filterStock = ref('')
const filterType = ref('')

const categoryFilterOptions = computed(() => [
  { value: '', label: 'All Collections' },
  ...categoriesList.value.map(c => ({ value: c.id, label: c.name }))
])

const stockFilterOptions = [
  { value: '', label: 'All Stock Levels' },
  { value: 'low', label: 'Low Stock' },
  { value: 'out', label: 'Out of Stock' }
]

const typeFilterOptions = [
  { value: '', label: 'All Types' },
  { value: '0', label: 'Physical Product' },
  { value: '1', label: 'Service' }
]

watch(globalSearch, (val) => {
  if (searchQuery.value !== val) {
    searchQuery.value = val
  }
}, { immediate: true })

watch(searchQuery, (val) => {
  if (globalSearch.value !== val) {
    globalSearch.value = val
  }
})

const { products, categories, units, colors, currentUser, refreshCatalog, deleteProduct: stateDeleteProduct } = usePosState()
const canManageProducts = computed(() => ['ADMIN', 'AUDITOR'].includes(currentUser.value?.role))
const api = useApi()
const { showAlert } = useUiAlert()
const exporting = ref(false)
const showImport = ref(false)
const importBusy = ref('')
const importError = ref('')
const importCsv = ref('')
const importPreview = ref(null)

// filteredProducts: replaces unbound mockInventory alias — fully reactive to search + Smart Filter
const filteredProducts = computed(() => {
  let list = products.value

  if (searchQuery.value.trim()) {
    const q = searchQuery.value.trim().toLowerCase()
    list = list.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      (p.colorName || '').toLowerCase().includes(q)
    )
  }

  if (filterCategory.value) {
    list = list.filter(p => String(p.category_id) === String(filterCategory.value))
  }

  if (filterStock.value === 'low') {
    list = list.filter(p => !p.is_service && p.stock > 0 && p.stock <= p.alert_quantity)
  } else if (filterStock.value === 'out') {
    list = list.filter(p => !p.is_service && p.stock <= 0)
  }

  if (filterType.value === '0') {
    list = list.filter(p => !p.is_service)
  } else if (filterType.value === '1') {
    list = list.filter(p => !!p.is_service)
  }

  return list
})

const toggleAll = (e) => {
  if (e.target.checked) {
    selectedProductsToPrint.value = [...filteredProducts.value]
  } else {
    selectedProductsToPrint.value = []
  }
}

const openQrModal = (product) => {
  selectedProductsToPrint.value = [product]
  showQrModal.value = true
}

const closeQrModal = () => {
  showQrModal.value = false
}

const printQr = () => {
  const printContents = document.getElementById('print-area').innerHTML;
  const printWindow = window.open('', '', 'height=650,width=850');
  printWindow.document.write('<html><head><title>Print Product Labels</title>');
  printWindow.document.write('<style>');
  printWindow.document.write('body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 20px; color: black; background: white; }');
  printWindow.document.write('.grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; justify-items: center; }');
  printWindow.document.write('.label-card { display: flex; flex-direction: column; align-items: center; justify-content: space-between; width: 44mm; min-height: 35mm; text-align: center; border: 1px dashed #bbb; padding: 6px; page-break-inside: avoid; }');
  printWindow.document.write('.text-center { text-align: center; }');
  printWindow.document.write('.text-\\[10px\\] { font-size: 10px; }');
  printWindow.document.write('.text-\\[11px\\] { font-size: 11px; font-weight: bold; }');
  printWindow.document.write('.text-xs { font-size: 12px; font-weight: bold; }');
  printWindow.document.write('.font-mono { font-family: monospace; }');
  printWindow.document.write('.uppercase { text-transform: uppercase; }');
  printWindow.document.write('.tracking-wider { letter-spacing: 0.05em; }');
  printWindow.document.write('.line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }');
  printWindow.document.write('svg { max-width: 100%; display: block; margin: 2px auto; }');
  printWindow.document.write('@media print { .label-card { border: none !important; margin: 2mm; } }');
  printWindow.document.write('</style>');
  printWindow.document.write('</head><body>');
  printWindow.document.write('<div>' + printContents + '</div>');
  printWindow.document.write('</body></html>');
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
    printWindow.close();
  }, 250);
}

const downloadCsv = (filename, content) => {
  const url = URL.createObjectURL(new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const handleExport = async () => {
  if (exporting.value) return
  exporting.value = true
  try {
    const report = await api.post('/reports/export/inventory')
    downloadCsv(report.filename, report.csv_content)
  } catch (error) {
    if (error?.statusCode !== 401) {
      await showAlert(error?.message || 'Try again.', 'Could Not Export Inventory', 'error')
    }
  } finally {
    exporting.value = false
  }
}

const downloadTemplate = async () => {
  try {
    const csv = await api.get('/products/import/template')
    downloadCsv('product-import-template.csv', csv)
  } catch (error) {
    if (error?.statusCode !== 401) {
      await showAlert(error?.message || 'Try again.', 'Could Not Download Template', 'error')
    }
  }
}

const previewImport = async (event) => {
  const file = event.target.files?.[0]
  if (!file || importBusy.value) return
  event.target.value = ''
  importPreview.value = null
  importCsv.value = ''
  importError.value = ''
  importBusy.value = 'preview'
  try {
    const csv = await file.text()
    importPreview.value = await api.post('/products/import/preview', { csv })
    importCsv.value = csv
  } catch (error) {
    importError.value = error?.message || 'Could not preview the CSV.'
  } finally {
    importBusy.value = ''
  }
}

const applyImport = async () => {
  if (importBusy.value || !importPreview.value || importPreview.value.invalidRows > 0) return
  importError.value = ''
  importBusy.value = 'apply'
  try {
    const result = await api.post('/products/import/apply', { csv: importCsv.value })
    importPreview.value = null
    importCsv.value = ''
    showImport.value = false
    selectedProductsToPrint.value = []
    try {
      await refreshCatalog()
    } catch {
      await showAlert('The import succeeded. Reload the page to see the updated inventory.', 'Inventory Refresh Failed', 'warning')
      return
    }
    await showAlert(`${result.created} created, ${result.updated} updated.`, 'Inventory Imported', 'success')
  } catch (error) {
    importError.value = error?.message || 'Could not apply the CSV.'
  } finally {
    importBusy.value = ''
  }
}

const categoriesList = computed(() => categories.value)

const mockCategories = computed(() => {
  // Returns array for filter dropdown; also used as map by table cells via mockCategories[id]
  const arr = categories.value
  // Attach index-by-id access so template expressions like mockCategories[cat_id]?.name still work
  const result = Object.assign([...arr], {})
  arr.forEach(c => { result[c.id] = c })
  return result
})

const mockUnits = computed(() => {
  const map = {}
  units.value.forEach(u => { map[u.id] = u })
  return map
})

const mockColors = computed(() => {
  const map = {}
  colors.value.forEach(c => { map[c.id] = c })
  return map
})

const mockBarcodeTypes = {
  1: { id: 1, name: 'CODE128' },
  2: { id: 2, name: 'EAN13' },
  3: { id: 3, name: 'UPC-A' },
  4: { id: 4, name: 'QR' }
};

const deleteProduct = async (product) => {
  const { showConfirm, showAlert } = useUiAlert()
  const result = await showConfirm(`Are you sure you want to delete ${product.name}?`, "Delete Product")
  if (result.isConfirmed) {
    try {
      await stateDeleteProduct(product.id)
      await showAlert(`Product "${product.name}" deleted successfully!`, "Deleted", "success")
    } catch (error) {
      if (error?.statusCode !== 401) {
        await showAlert(error?.message || 'Try again.', 'Could Not Delete Product', 'error')
      }
    }
  }
}
</script>
