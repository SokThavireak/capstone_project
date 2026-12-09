<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200 overflow-y-auto">
    <div class="flex items-center justify-between mb-6 pb-4 border-b border-stone-200/80 dark:border-stone-800">
      <div class="flex items-center gap-3">
        <NuxtLink 
          to="/inventory" 
          class="w-9 h-9 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-[#8B263E] hover:border-[#8B263E]/40 transition shadow-sm cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </NuxtLink>
        <div>
          <h1 class="text-xl md:text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            {{ currentProduct?.name || 'Product Details' }}
          </h1>
          <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5 font-mono">
            SKU: {{ currentProduct?.code || 'PK-000' }}
          </p>
        </div>
      </div>
      <NuxtLink 
        v-if="currentProduct && canManageProducts"
        :to="'/inventory/edit?id=' + currentProduct.id" 
        class="bg-[#8B263E] hover:bg-[#721F32] text-white px-4 py-2 rounded-xl font-medium text-xs shadow-sm transition inline-flex items-center gap-2 cursor-pointer"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
        <span>{{ $t('actions.edit') }}</span>
      </NuxtLink>
    </div>

    <div v-if="currentProduct" class="bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-200/70 dark:border-stone-800/80 p-6 md:p-8">
      <div class="flex flex-col md:flex-row gap-8">
        
        <!-- Image & Barcode -->
        <div class="w-full md:w-1/3 flex flex-col items-center border-r-0 md:border-r border-stone-200/80 dark:border-stone-800 pr-0 md:pr-8">
          <div v-if="currentProduct.image" class="w-48 h-48 rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 shadow-sm mb-6">
            <img :src="currentProduct.image" :alt="currentProduct.name" class="w-full h-full object-cover" />
          </div>
          <div v-else class="w-48 h-48 rounded-2xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 flex flex-col items-center justify-center mb-6 shadow-sm relative overflow-hidden" :style="{ backgroundColor: currentProduct.colorCode ? `${currentProduct.colorCode}22` : undefined }">
            <div class="w-16 h-16 rounded-full border border-black/10 shadow-sm flex items-center justify-center font-bold text-sm text-white" :style="{ backgroundColor: currentProduct.colorCode || '#C5A059' }">
              {{ (currentProduct.code || 'PK').slice(0, 3) }}
            </div>
            <span class="text-xs font-medium uppercase tracking-wider text-stone-600 dark:text-stone-300 mt-2">{{ currentProduct.colorName || 'Silk Swatch' }}</span>
          </div>
          
          <div class="w-full text-center p-4 bg-stone-50/50 dark:bg-stone-950/50 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
            <div class="flex items-center justify-between pb-2 border-b border-stone-200 dark:border-stone-800">
              <span class="font-medium text-stone-500 uppercase text-xs tracking-wider">Code / Barcode</span>
              <div class="inline-flex rounded-lg border border-stone-200 dark:border-stone-800 p-0.5 bg-white dark:bg-stone-900 text-[11px]">
                <button type="button" @click="codeView = 'barcode'" :class="codeView === 'barcode' ? 'bg-[#8B263E] text-white font-medium' : 'text-stone-500'" class="px-2 py-0.5 rounded cursor-pointer transition">Barcode</button>
                <button type="button" @click="codeView = 'qr'" :class="codeView === 'qr' ? 'bg-[#8B263E] text-white font-medium' : 'text-stone-500'" class="px-2 py-0.5 rounded cursor-pointer transition">QR</button>
                <button type="button" @click="codeView = 'both'" :class="codeView === 'both' ? 'bg-[#8B263E] text-white font-medium' : 'text-stone-500'" class="px-2 py-0.5 rounded cursor-pointer transition">Both</button>
              </div>
            </div>

            <!-- Visual Barcode & QR Code -->
            <div class="py-2 flex flex-col items-center bg-white dark:bg-stone-900 p-3 rounded-xl border border-stone-200 dark:border-stone-800">
              <ReceiptCode 
                :value="currentProduct.code" 
                :mode="codeView" 
                :barcode-height="42" 
                :qr-size="85"
                caption="Scan for fast checkout on POS"
              />
            </div>

            <button 
              type="button" 
              @click="printLabel" 
              class="w-full py-2 bg-stone-100 hover:bg-[#C5A059] hover:text-stone-950 dark:bg-stone-800 dark:hover:bg-[#C5A059] text-stone-700 dark:text-stone-200 font-medium rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              <span>{{ $t('actions.print') }}</span>
            </button>
          </div>
        </div>

        <!-- Details -->
        <div class="w-full md:w-2/3 space-y-6">
          <div>
            <div class="flex items-center gap-3">
              <h2 class="text-xl font-bold text-stone-900 dark:text-stone-100">{{ currentProduct.name }}</h2>
              <span v-if="currentProduct.is_service" class="bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300 text-xs px-2.5 py-0.5 rounded-full font-medium uppercase tracking-wider border border-sky-200 dark:border-sky-800/60">Service</span>
            </div>
            
            <div class="flex flex-wrap items-center gap-2 mt-3">
              <span class="bg-[#8B263E] text-white px-3 py-1 rounded-full text-xs font-medium uppercase shadow-sm">
                {{ categoryName }}
              </span>
              <div v-if="currentProduct.colorName || currentProduct.colorCode" class="flex items-center gap-1.5 border border-stone-200 dark:border-stone-800 px-3 py-1 rounded-full bg-white dark:bg-stone-900">
                <span class="w-3 h-3 rounded-full border border-stone-300" :style="{ backgroundColor: currentProduct.colorCode || '#ccc' }"></span>
                <span class="text-xs font-medium text-stone-700 dark:text-stone-300">{{ currentProduct.colorName || 'Custom Color' }}</span>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-4 border-t border-stone-200/80 dark:border-stone-800">
            <div>
              <p class="text-xs text-stone-400 font-medium uppercase tracking-wider mb-1">{{ $t('table.cost') }}</p>
              <p class="text-lg font-mono font-bold text-stone-800 dark:text-stone-200">${{ (currentProduct.cost || 0).toFixed(2) }}</p>
            </div>
            <div>
              <p class="text-xs text-stone-400 font-medium uppercase tracking-wider mb-1">{{ $t('table.price') }}</p>
              <p class="text-lg font-mono font-bold text-[#8B263E] dark:text-[#E6C98A]">${{ (currentProduct.price || 0).toFixed(2) }}</p>
            </div>
            <div>
              <p class="text-xs text-stone-400 font-medium uppercase tracking-wider mb-1">{{ $t('table.stock') }}</p>
              <p :class="currentProduct.stock <= currentProduct.alert_quantity ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'" class="text-lg font-mono font-bold">
                {{ currentProduct.stock }} {{ currentProduct.unit }}
              </p>
            </div>
            
            <div>
              <p class="text-xs text-stone-400 font-medium uppercase tracking-wider mb-1">{{ $t('table.base_unit') }}</p>
              <p class="font-medium text-sm text-stone-800 dark:text-stone-200">{{ baseUnitName }}</p>
            </div>
            <div>
              <p class="text-xs text-stone-400 font-medium uppercase tracking-wider mb-1">Purchase Unit</p>
              <p class="font-medium text-sm text-stone-800 dark:text-stone-200">{{ purchaseUnitName }}</p>
            </div>
            <div>
              <p class="text-xs text-stone-400 font-medium uppercase tracking-wider mb-1">Stock Threshold</p>
              <p class="font-medium text-sm text-stone-800 dark:text-stone-200">Alert at &le; {{ currentProduct.alert_quantity }} {{ currentProduct.unit }}</p>
            </div>
          </div>
          
          <div class="pt-4 border-t border-stone-200/80 dark:border-stone-800 flex justify-between items-center text-xs text-stone-500">
            <span>POS Fast-Pin Status:</span>
            <span :class="currentProduct.isPinned ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-stone-400'">
              {{ currentProduct.isPinned ? 'Pinned to POS Catalog Top' : 'Standard Grid Order' }}
            </span>
          </div>
        </div>

      </div>
    </div>
    
    <div v-else class="my-auto">
      <CommonEntityNotFound
        title="Product Not Found"
        message="The requested fabric or boutique product does not exist, may have been removed, or an invalid SKU/ID was provided."
        backRoute="/inventory"
        backText="Return to Inventory Catalog"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { usePosState } from '~/composables/usePosState'

const route = useRoute()
const { products, categories, units, currentUser } = usePosState()
const canManageProducts = computed(() => ['ADMIN', 'AUDITOR'].includes(currentUser.value?.role))

const productId = computed(() => Number(route.query.id))

const currentProduct = computed(() => {
  if (productId.value && !isNaN(productId.value)) {
    const found = products.value.find(p => p.id === productId.value)
    if (found) return found
  }
  return null
})

const categoryName = computed(() => {
  if (!currentProduct.value) return 'Fabrics'
  const cat = categories.value.find(c => c.id === currentProduct.value.category_id)
  return cat ? cat.name : currentProduct.value.category || 'Fabrics'
})

const baseUnitName = computed(() => {
  if (!currentProduct.value) return 'm'
  const u = units.value.find(u => u.id === currentProduct.value.sale_unit)
  return u ? `${u.name} (${u.code})` : currentProduct.value.unit
})

const purchaseUnitName = computed(() => {
  if (!currentProduct.value) return 'm'
  const u = units.value.find(u => u.id === currentProduct.value.purchase_unit)
  return u ? `${u.name} (${u.code})` : currentProduct.value.unit
})

const codeView = ref('both')
const printLabel = () => {
  window.print()
}
</script>
