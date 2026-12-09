<template>
  <div class="bg-white dark:bg-[#1C181C] rounded-3xl shadow-xs border border-stone-200/70 dark:border-stone-800/80 p-6 md:p-8 max-w-4xl">
    <form @submit.prevent="handleSubmit" class="space-y-6">
      
      <!-- Basic Information -->
      <h2 class="text-base font-bold text-[#8B6A25] dark:text-[#C5A059] border-b border-stone-100 dark:border-stone-800 pb-2">{{ $t('form.basic_info') }}</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('form.product_name') }} <span class="text-[#7A1A24]">*</span>
          </label>
          <input 
            v-model="form.name" 
            type="text" 
            class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 text-xs md:text-sm transition" 
            placeholder="e.g. Royal Golden Pidan Silk" 
            required 
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('form.category') }} <span class="text-[#7A1A24]">*</span>
          </label>
          <AppSelect 
            v-model="form.category_id" 
            :options="categoryOptions"
            :placeholder="`${$t('actions.filter')} ${$t('form.category')}`"
            required
          />
        </div>
        <div>
          <div class="flex items-center justify-between mb-2">
            <label class="block text-xs md:text-sm font-bold text-stone-700 dark:text-stone-300">
              {{ $t('form.sku_code') }} <span class="text-[#7A1A24]">*</span>
            </label>
            <button 
              type="button" 
              @click="generateRandomSku" 
              class="text-xs text-[#8B6A25] dark:text-[#C5A059] hover:underline font-bold cursor-pointer inline-flex items-center gap-1"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
              <span>{{ $t('form.auto_generate') }}</span>
            </button>
          </div>
          <input 
            v-model="form.code" 
            type="text" 
            class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 font-mono uppercase text-xs md:text-sm transition" 
            placeholder="e.g. FAB-1001" 
            required 
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">{{ $t('form.barcode_type') }}</label>
          <AppSelect 
            v-model="form.barcode_type_id" 
            :options="barcodeTypeOptions"
          />
        </div>
        <div class="col-span-1 md:col-span-2 mt-1 flex items-center gap-2">
          <input 
            type="checkbox" 
            id="product_form_is_service" 
            v-model="form.is_service" 
            class="w-4 h-4 text-[#7A1A24] border-stone-300 rounded focus:ring-[#7A1A24]" 
          />
          <label for="product_form_is_service" class="text-xs md:text-sm font-bold text-stone-700 dark:text-stone-300 cursor-pointer">
            This is a Service (e.g. Tailoring, Custom Cutting, Hemming)
          </label>
        </div>
      </div>

      <!-- Units & Pricing -->
      <h2 class="text-base font-bold text-[#8B6A25] dark:text-[#C5A059] border-b border-stone-100 dark:border-stone-800 pb-2 mt-8">Units, Stock & Pricing</h2>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            Sale Base Unit <span class="text-[#7A1A24]">*</span>
          </label>
          <AppSelect 
            v-model="form.sale_unit" 
            :options="unitOptions"
            placeholder="Select Unit"
            required
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">Purchase Unit</label>
          <AppSelect 
            v-model="form.purchase_unit" 
            :options="purchaseUnitOptions"
            placeholder="Same as Base Unit"
          />
        </div>
        <div>
          <label for="product-stock" class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ isEdit ? $t('form.current_stock') : 'Opening stock' }} <span v-if="!isEdit" class="text-[#7A1A24]">*</span>
          </label>
          <input 
            id="product-stock"
            v-model.number="form.stock" 
            type="number" 
            min="0"
            step="0.0001"
            :readonly="isEdit"
            :aria-describedby="isEdit ? 'product-stock-help' : undefined"
            class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 font-mono tabular-nums text-xs md:text-sm transition" 
            placeholder="e.g. 50.5" 
            :required="!isEdit"
          />
          <p v-if="isEdit" id="product-stock-help" class="mt-1 text-xs text-stone-500 dark:text-stone-400">
            Change stock through <NuxtLink to="/adjustments/add" class="underline">{{ $t('nav.adjustments') }}</NuxtLink>.
          </p>
        </div>
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('form.purchase_cost') }} <span class="text-[#7A1A24]">*</span>
          </label>
          <input 
            v-model.number="form.cost" 
            type="number" 
            step="0.01" 
            class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 font-mono tabular-nums text-xs md:text-sm transition" 
            placeholder="0.00" 
            required 
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('form.sale_price') }} <span class="text-[#7A1A24]">*</span>
          </label>
          <input 
            v-model.number="form.price" 
            type="number" 
            step="0.01" 
            class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 font-mono tabular-nums text-xs md:text-sm transition" 
            placeholder="0.00" 
            required 
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">{{ $t('form.alert_quantity') }}</label>
          <input 
            v-model.number="form.alert_quantity" 
            type="number" 
            step="any" 
            class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 font-mono tabular-nums text-xs md:text-sm transition" 
            placeholder="5" 
          />
        </div>
      </div>

      <!-- Color Swatch -->
      <h2 class="text-base font-bold text-[#8B6A25] dark:text-[#C5A059] border-b border-stone-100 dark:border-stone-800 pb-2 mt-8">{{ $t('form.color') }}</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">{{ $t('form.color') }}</label>
          <AppSelect 
            v-model="form.color_id" 
            :options="colorOptions"
            placeholder="No Color / Default"
          />
        </div>
        <div v-if="selectedColorObject" class="flex items-center gap-3 bg-stone-50 dark:bg-stone-800/50 p-3 rounded-xl border border-stone-200 dark:border-stone-700">
          <div class="w-10 h-10 rounded-full border border-stone-300 dark:border-stone-600 shadow-xs shrink-0" :style="{ backgroundColor: selectedColorObject.code }"></div>
          <div>
            <p class="text-sm font-bold">{{ selectedColorObject.name }}</p>
            <p class="text-xs text-stone-400 font-mono">{{ selectedColorObject.code }}</p>
          </div>
        </div>
      </div>

      <!-- Photo Upload -->
      <h2 class="text-lg font-bold text-themeGold border-b border-stone-200 dark:border-stone-800 pb-2 mt-8">Product Picture</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">Fabric Photo</label>
          <div 
            class="border-2 border-dashed border-stone-300 dark:border-stone-700 hover:border-themeGold dark:hover:border-themeGold rounded-2xl p-6 text-center transition cursor-pointer relative bg-stone-50/50 dark:bg-stone-900/30"
            @dragover.prevent
            @drop.prevent="handleFileDrop"
            @click="triggerFileInput"
          >
            <input 
              type="file" 
              ref="fileInputRef"
              accept="image/*" 
              class="hidden" 
              @change="handleFileUpload" 
            />
            <div class="space-y-2 pointer-events-none">
              <svg class="mx-auto h-10 w-10 text-stone-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <div class="text-xs text-stone-500">
                <span class="font-bold text-themeRed dark:text-red-400">Click to upload</span> or drag and drop
              </div>
              <p class="text-[10px] text-stone-400">PNG, JPG, WebP up to 5MB</p>
            </div>
          </div>
        </div>

        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">Image Preview</label>
          <div class="w-full h-44 rounded-2xl border border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800/40 flex items-center justify-center overflow-hidden relative group">
            <img 
              v-if="form.image" 
              :src="form.image" 
              alt="Product Preview" 
              class="w-full h-full object-cover"
            />
            <div v-else class="text-stone-400 text-xs flex flex-col items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>No image selected</span>
            </div>
            <button 
              v-if="form.image" 
              type="button" 
              @click.stop="form.image = ''" 
              class="absolute top-2 right-2 bg-rose-600 hover:bg-rose-700 text-white p-1.5 rounded-full shadow-md text-xs cursor-pointer opacity-90 hover:opacity-100 transition" 
              title="Remove Image"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex justify-end gap-3 mt-8 pt-6 border-t border-stone-200 dark:border-stone-800">
        <NuxtLink 
          to="/inventory" 
          class="px-6 py-2.5 rounded-full font-bold text-xs md:text-sm border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition btn-press text-center cursor-pointer"
        >
          {{ $t('actions.cancel') }}
        </NuxtLink>
        <button 
          type="submit" :disabled="saving"
          class="disabled:opacity-50 bg-[#7A1A24] hover:bg-[#94222E] text-white px-8 py-2.5 rounded-full font-bold text-xs md:text-sm shadow-md transition-all btn-press cursor-pointer"
        >
          {{ isEdit ? $t('actions.save_changes') : $t('actions.save') }}
        </button>
      </div>

    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { usePosState, type Product } from '~/composables/usePosState'

export interface ProductFormData {
  name: string
  code: string
  category_id: number | string
  barcode_type_id: number
  is_service: boolean
  sale_unit: number | string
  purchase_unit: number | string
  stock: number
  cost: number
  price: number
  alert_quantity: number
  color_id: number | string
  image: string
}

const props = withDefaults(defineProps<{
  initialData?: Partial<ProductFormData>
  isEdit?: boolean
  saving?: boolean
}>(), {
  initialData: () => ({
    name: '',
    code: '',
    category_id: '',
    barcode_type_id: 1,
    is_service: false,
    sale_unit: '',
    purchase_unit: '',
    stock: 0,
    cost: 0,
    price: 0,
    alert_quantity: 5,
    color_id: '',
    image: ''
  }),
  isEdit: false
})

type ProductInput = Pick<Product,
  'name' | 'code' | 'category_id' | 'unit' | 'sale_unit' | 'purchase_unit' |
  'stock' | 'cost' | 'price' | 'alert_quantity' | 'barcode_type_id' |
  'is_service' | 'color_id' | 'image'
>

const emit = defineEmits<{
  (e: 'submit', data: Omit<ProductInput, 'unit' | 'stock'> & { unit?: string; stock?: number }): void
}>()

const { categories, units, colors } = usePosState()

const categoryOptions = computed(() => [
  { value: '', label: 'Select Category' },
  ...categories.value.map(cat => ({
    value: cat.id,
    label: `${cat.name} (${cat.code})`
  }))
])

const barcodeTypeOptions = [
  { value: 1, label: 'CODE128' },
  { value: 2, label: 'EAN13' },
  { value: 3, label: 'UPC-A' },
  { value: 4, label: 'QR Code' }
]

const unitOptions = computed(() => [
  { value: '', label: 'Select Unit' },
  ...units.value.map(u => ({
    value: u.id,
    label: `${u.name} (${u.code})`
  }))
])

const purchaseUnitOptions = computed(() => [
  { value: '', label: 'Same as Base Unit' },
  ...units.value.map(u => ({
    value: u.id,
    label: `${u.name} (${u.code})`
  }))
])

const colorOptions = computed(() => [
  { value: '', label: 'No Color / Default' },
  ...colors.value.map(c => ({
    value: c.id,
    label: `${c.name} (${c.code})`,
    colorCode: c.code
  }))
])

const fileInputRef = ref<HTMLInputElement | null>(null)

const form = ref<ProductFormData>({
  name: props.initialData?.name || '',
  code: props.initialData?.code || '',
  category_id: props.initialData?.category_id ?? '',
  barcode_type_id: props.initialData?.barcode_type_id ?? 1,
  is_service: !!props.initialData?.is_service,
  sale_unit: props.initialData?.sale_unit ?? '',
  purchase_unit: props.initialData?.purchase_unit ?? '',
  stock: props.initialData?.stock ?? 0,
  cost: props.initialData?.cost ?? 0,
  price: props.initialData?.price ?? 0,
  alert_quantity: props.initialData?.alert_quantity ?? 5,
  color_id: props.initialData?.color_id ?? '',
  image: props.initialData?.image || ''
})

watch(() => props.initialData, (newVal) => {
  if (newVal) {
    form.value = {
      name: newVal.name || '',
      code: newVal.code || '',
      category_id: newVal.category_id ?? '',
      barcode_type_id: newVal.barcode_type_id ?? 1,
      is_service: !!newVal.is_service,
      sale_unit: newVal.sale_unit ?? '',
      purchase_unit: newVal.purchase_unit ?? '',
      stock: newVal.stock ?? 0,
      cost: newVal.cost ?? 0,
      price: newVal.price ?? 0,
      alert_quantity: newVal.alert_quantity ?? 5,
      color_id: newVal.color_id ?? '',
      image: newVal.image || ''
    }
  }
}, { deep: true })

const selectedColorObject = computed(() => {
  if (!form.value.color_id) return null
  return colors.value.find(c => c.id === Number(form.value.color_id)) || null
})

const generateRandomSku = () => {
  const prefix = form.value.is_service ? 'SRV' : 'SILK'
  const rand = Math.floor(1000 + Math.random() * 9000)
  form.value.code = `${prefix}-${rand}`
}

const triggerFileInput = () => {
  fileInputRef.value?.click()
}

const handleFileUpload = (e: Event) => {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    readFile(file)
  }
}

const handleFileDrop = (e: DragEvent) => {
  const file = e.dataTransfer?.files?.[0]
  if (file && file.type.startsWith('image/')) {
    readFile(file)
  }
}

const readFile = (file: File) => {
  const reader = new FileReader()
  reader.onload = (e) => {
    form.value.image = e.target?.result as string
  }
  reader.readAsDataURL(file)
}

const handleSubmit = () => {
  if (!form.value.name.trim() || !form.value.code.trim()) return
  const saleUnit = units.value.find(unit => unit.id === Number(form.value.sale_unit))
  emit('submit', {
    name: form.value.name.trim(),
    code: form.value.code.trim().toUpperCase(),
    category_id: Number(form.value.category_id) || null,
    unit: saleUnit?.code,
    sale_unit: Number(form.value.sale_unit) || null,
    purchase_unit: Number(form.value.purchase_unit) || saleUnit?.id || null,
    ...(!props.isEdit && { stock: Number(form.value.stock) || 0 }),
    cost: Number(form.value.cost) || 0,
    price: Number(form.value.price) || 0,
    alert_quantity: Number(form.value.alert_quantity) || 0,
    barcode_type_id: Number(form.value.barcode_type_id) || 1,
    is_service: form.value.is_service ? 1 : 0,
    color_id: Number(form.value.color_id) || null,
    image: form.value.image || ''
  })
}
</script>
