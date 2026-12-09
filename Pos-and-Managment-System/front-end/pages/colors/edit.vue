<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200">
    <div v-if="colorNotFound" class="my-auto">
      <CommonEntityNotFound
        title="Color Not Found"
        message="The requested silk dye/color definition does not exist, may have been removed, or an invalid ID was provided."
        backRoute="/colors"
        backText="Return to Color Palette"
      />
    </div>

    <div v-else>
      <div class="flex items-center justify-between mb-6 pb-4 border-b border-stone-200/80 dark:border-stone-800">
        <div class="flex items-center gap-3">
          <NuxtLink 
            to="/colors" 
            class="w-9 h-9 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-[#8B263E] hover:border-[#8B263E]/40 transition shadow-sm cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </NuxtLink>
          <div>
            <h1 class="text-xl md:text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
              {{ $t('actions.edit') }} {{ $t('nav.colors') }}
            </h1>
            <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
              Update color {{ initialData.name }} and hex code
            </p>
          </div>
        </div>
      </div>

      <FormsColorForm 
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
const { colors, updateColor } = usePosState()
const { showAlert } = useUiAlert()

const colorId = computed(() => Number(route.query.id))
const colorNotFound = ref(false)

const initialData = ref({
  name: '',
  code: '#8B0000'
})

onMounted(() => {
  if (!colorId.value) {
    colorNotFound.value = true
    return
  }
  const found = colors.value.find(c => c.id === colorId.value)
  if (found) {
    initialData.value = {
      name: found.name,
      code: found.code
    }
  } else {
    colorNotFound.value = true
  }
})

const saving = ref(false)

const handleUpdate = async (data) => {
  if (saving.value) return
  saving.value = true
  try {
    await updateColor(colorId.value, data)
    await router.push('/colors')
    await showAlert(`Color "${data.name}" updated successfully.`, 'Saved', 'success')
  } catch (error) {
    if (error?.statusCode !== 401) {
      await showAlert(error?.message || 'Try again.', 'Could Not Update Color', 'error')
    }
  } finally {
    saving.value = false
  }
}
</script>
