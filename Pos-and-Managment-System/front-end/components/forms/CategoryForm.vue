<template>
  <div class="bg-white dark:bg-[#1C181C] rounded-3xl shadow-xs border border-stone-200/70 dark:border-stone-800/80 p-6 md:p-8 max-w-4xl">
    <form @submit.prevent="handleSubmit" class="space-y-6">
      
      <h2 class="text-base font-bold text-[#8B6A25] dark:text-[#C5A059] border-b border-stone-100 dark:border-stone-800 pb-2">
        {{ $t('form.basic_info') }}
      </h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('form.category_code') }} <span class="text-[#7A1A24]">*</span>
          </label>
          <input 
            v-model="form.code" 
            type="text" 
            class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 font-mono uppercase text-xs md:text-sm transition" 
            placeholder="e.g. SILK-RAW" 
            required 
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('form.category_name') }} <span class="text-[#7A1A24]">*</span>
          </label>
          <input 
            v-model="form.name" 
            type="text" 
            class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 text-xs md:text-sm transition" 
            placeholder="e.g. Raw Golden Silk" 
            required 
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('table.parent_category') }}
          </label>
          <AppSelect 
            v-model="form.parent_id" 
            :options="parentCategoryOptions"
            :placeholder="`- ${$t('table.parent_category')} -`"
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('form.status') }}
          </label>
          <AppSelect 
            v-model="form.status" 
            :options="statusOptions"
          />
        </div>
        <div class="col-span-1 md:col-span-2">
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('form.description') }}
          </label>
          <textarea 
            v-model="form.description" 
            class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 text-xs md:text-sm transition h-24" 
            placeholder="Brief description of this boutique category..."
          ></textarea>
        </div>
      </div>

      <div class="flex justify-end gap-3 mt-8 pt-6 border-t border-stone-100 dark:border-stone-800">
        <NuxtLink 
          to="/categories" 
          class="px-6 py-2.5 rounded-full font-bold text-xs md:text-sm border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition btn-press text-center cursor-pointer"
        >
          {{ $t('actions.cancel') }}
        </NuxtLink>
        <button 
          type="submit" 
          class="bg-[#7A1A24] hover:bg-[#94222E] text-white px-8 py-2.5 rounded-full font-bold text-xs md:text-sm shadow-md transition-all btn-press cursor-pointer"
        >
          {{ isEdit ? $t('actions.save_changes') : $t('actions.save') }}
        </button>
      </div>

    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { usePosState } from '~/composables/usePosState'

export interface CategoryFormData {
  code: string
  name: string
  parent_id: number | null
  description: string
  status: 'Active' | 'Inactive'
}

const props = withDefaults(defineProps<{
  initialData?: Partial<CategoryFormData> & { id?: number }
  isEdit?: boolean
}>(), {
  initialData: () => ({
    code: '',
    name: '',
    parent_id: null,
    description: '',
    status: 'Active'
  }),
  isEdit: false
})

const emit = defineEmits<{
  (e: 'submit', data: CategoryFormData): void
}>()

const { categories } = usePosState()

const parentCategoryOptions = computed(() => [
  { value: null, label: '- None (Top Level) -' },
  ...availableParentCategories.value.map(c => ({
    value: c.id,
    label: `${c.name} (${c.code})`
  }))
])

const statusOptions = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' }
]

const form = ref<CategoryFormData>({
  code: props.initialData?.code || '',
  name: props.initialData?.name || '',
  parent_id: props.initialData?.parent_id ?? null,
  description: props.initialData?.description || '',
  status: props.initialData?.status || 'Active'
})

watch(() => props.initialData, (newVal) => {
  if (newVal) {
    form.value = {
      code: newVal.code || '',
      name: newVal.name || '',
      parent_id: newVal.parent_id ?? null,
      description: newVal.description || '',
      status: newVal.status || 'Active'
    }
  }
}, { deep: true })

const availableParentCategories = computed(() => {
  if (!props.isEdit || !props.initialData?.id) return categories.value
  return categories.value.filter(c => c.id !== props.initialData!.id)
})

const handleSubmit = () => {
  if (!form.value.name.trim() || !form.value.code.trim()) return
  emit('submit', {
    ...form.value,
    name: form.value.name.trim(),
    code: form.value.code.trim().toUpperCase(),
    description: form.value.description.trim()
  })
}
</script>
