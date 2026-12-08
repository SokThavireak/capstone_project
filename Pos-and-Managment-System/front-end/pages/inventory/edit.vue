<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200">
    <div v-if="productNotFound" class="my-auto">
      <CommonEntityNotFound
        title="Product Not Found"
        message="The requested fabric or boutique product does not exist, may have been deleted, or an invalid ID was provided."
        backRoute="/inventory"
        backText="Return to Inventory Catalog"
      />
    </div>

    <div v-else>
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
              {{ $t('actions.edit') }} {{ $t('nav.inventory') }}
            </h1>
            <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
              Modify {{ initialData.name || 'product' }} details (SKU: {{ initialData.code }})
            </p>
          </div>
        </div>
      </div>

      <FormsProductForm 
        :initial-data="initialData" 
        :is-edit="true" 
        @submit="handleUpdate" 
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { usePosState } from '~/composables/usePosState'

const router = useRouter()
const route = useRoute()
const { products, categories, units, colors, updateProduct } = usePosState()
const { showAlert } = useUiAlert()

const productId = computed(() => Number(route.query.id))
const productNotFound = ref(false)

const initialData = ref({
  name: '',
  code: '',
  category_id: '',
  barcode_type_id: 1,
  is_service: false,
  sale_unit: 1,
  purchase_unit: 1,
  stock: 0,
  cost: 0,
  price: 0,
  alert_quantity: 5,
  color_id: '',
  image: ''
})

onMounted(() => {
  if (!productId.value) {
    productNotFound.value = true
    return
  }

  const product = products.value.find(p => p.id === productId.value)
  if (product) {
    initialData.value = {
      name: product.name,
      code: product.code,
      category_id: product.category_id || '',
      barcode_type_id: product.barcode_type_id || 1,
      is_service: !!product.is_service,
      sale_unit: product.sale_unit || 1,
      purchase_unit: product.purchase_unit || product.sale_unit || 1,
      stock: product.stock,
      cost: product.cost || 0,
      price: product.price || 0,
      alert_quantity: product.alert_quantity || 5,
      color_id: product.color_id || '',
      image: product.image || ''
    }
  } else {
    productNotFound.value = true
  }
})

const handleUpdate = (data) => {
  const selectedUnit = units.value.find(u => u.id === Number(data.sale_unit))
  const selectedCat = categories.value.find(c => c.id === Number(data.category_id))
  const selectedClr = data.color_id ? colors.value.find(c => c.id === Number(data.color_id)) : null

  const updated = {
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

  const success = updateProduct(productId.value, updated)
  if (success) {
    showAlert(`"${updated.name}" updated successfully!`, "Updated", "success")
    router.push('/inventory')
  } else {
    showAlert("Could not update product. The record may no longer exist.", "Error", "error")
  }
}
</script>