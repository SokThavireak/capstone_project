<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200">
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
            {{ $t('actions.add') }} {{ $t('nav.inventory') }}
          </h1>
          <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            {{ $t('subtitles.inventory') }}
          </p>
        </div>
      </div>
    </div>

    <FormsProductForm @submit="handleCreate" />
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { usePosState } from '~/composables/usePosState'

const router = useRouter()
const { categories, units, colors, addProduct } = usePosState()
const { showAlert } = useUiAlert()

const handleCreate = (data) => {
  const selectedUnit = units.value.find(u => u.id === Number(data.sale_unit))
  const selectedCat = categories.value.find(c => c.id === Number(data.category_id))
  const selectedClr = data.color_id ? colors.value.find(c => c.id === Number(data.color_id)) : null

  const newProduct = {
    id: Date.now(),
    name: data.name,
    code: data.code,
    category_id: data.category_id,
    category: selectedCat ? selectedCat.name : 'Fabrics',
    unit: selectedUnit ? selectedUnit.code : 'm',
    sale_unit: data.sale_unit,
    purchase_unit: data.purchase_unit,
    stock: data.stock,
    cost: data.cost,
    price: data.price,
    alert_quantity: data.alert_quantity,
    barcode_type_id: data.barcode_type_id,
    is_service: data.is_service ? 1 : 0,
    color_id: selectedClr ? selectedClr.id : null,
    colorName: selectedClr ? selectedClr.name : '',
    colorCode: selectedClr ? selectedClr.code : '',
    image: data.image || ''
  }

  addProduct(newProduct)
  showAlert(`"${newProduct.name}" added successfully!`, "Success", "success")
  router.push('/inventory')
}
</script>