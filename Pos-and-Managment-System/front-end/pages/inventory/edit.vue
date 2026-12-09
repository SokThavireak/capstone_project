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
        :saving="saving"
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
const { products, updateProduct } = usePosState()
const { showAlert } = useUiAlert()

const productId = computed(() => Number(route.query.id))
const productNotFound = ref(false)

const initialData = ref({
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
      sale_unit: product.sale_unit ?? '',
      purchase_unit: product.purchase_unit ?? '',
      stock: product.stock,
      cost: product.cost || 0,
      price: product.price || 0,
      alert_quantity: product.alert_quantity ?? 5,
      color_id: product.color_id || '',
      image: product.image || ''
    }
  } else {
    productNotFound.value = true
  }
})

const saving = ref(false)

const handleUpdate = async (data) => {
  if (saving.value) return
  saving.value = true
  try {
    await updateProduct(productId.value, data)
    await router.push('/inventory')
    await showAlert(`Product "${data.name}" updated successfully.`, 'Saved', 'success')
  } catch (error) {
    if (error?.statusCode !== 401) {
      await showAlert(error?.message || 'Try again.', 'Could Not Update Product', 'error')
    }
  } finally {
    saving.value = false
  }
}
</script>
