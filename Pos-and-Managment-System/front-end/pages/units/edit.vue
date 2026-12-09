<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200">
    <div v-if="unitNotFound" class="my-auto">
      <CommonEntityNotFound
        title="Unit Not Found"
        message="The requested measurement unit does not exist, may have been removed, or an invalid ID was provided."
        backRoute="/units"
        backText="Return to Measurement Units"
      />
    </div>

    <div v-else>
      <div class="flex items-center justify-between mb-6 pb-4 border-b border-stone-200/80 dark:border-stone-800">
        <div class="flex items-center gap-3">
          <NuxtLink 
            to="/units" 
            class="w-9 h-9 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-[#8B263E] hover:border-[#8B263E]/40 transition shadow-sm cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </NuxtLink>
          <div>
            <h1 class="text-xl md:text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
              {{ $t('actions.edit') }} {{ $t('nav.units') }}
            </h1>
            <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
              Modify unit {{ initialData.name }}
            </p>
          </div>
        </div>
      </div>

      <FormsUnitForm 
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
const { units, updateUnit } = usePosState()
const { showAlert } = useUiAlert()

const unitId = computed(() => Number(route.query.id))
const unitNotFound = ref(false)

const initialData = ref({
  name: '',
  code: '',
  base_unit: null,
  conversion_factor: 1
})

onMounted(() => {
  if (!unitId.value) {
    unitNotFound.value = true
    return
  }
  const found = units.value.find(u => u.id === unitId.value)
  if (found) {
    initialData.value = {
      id: found.id,
      name: found.name,
      code: found.code,
      base_unit: found.base_unit ?? null,
      conversion_factor: found.conversion_factor ?? 1
    }
  } else {
    unitNotFound.value = true
  }
})

const saving = ref(false)

const handleUpdate = async (data) => {
  if (saving.value) return
  saving.value = true
  try {
    await updateUnit(unitId.value, data)
    await router.push('/units')
    await showAlert(`Measurement Unit "${data.name}" updated successfully.`, 'Saved', 'success')
  } catch (error) {
    if (error?.statusCode !== 401) {
      await showAlert(error?.message || 'Try again.', 'Could Not Update Measurement Unit', 'error')
    }
  } finally {
    saving.value = false
  }
}
</script>
