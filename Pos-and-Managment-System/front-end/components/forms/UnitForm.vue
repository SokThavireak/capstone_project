<template>
  <div class="bg-white dark:bg-[#1C181C] rounded-3xl shadow-xs border border-stone-200/70 dark:border-stone-800/80 p-6 md:p-8 max-w-4xl">
    <form @submit.prevent="handleSubmit" class="space-y-6">
      
      <h2 class="text-base font-bold text-[#8B6A25] dark:text-[#C5A059] border-b border-stone-100 dark:border-stone-800 pb-2">
        {{ $t('form.basic_info') }}
      </h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('form.unit_code') }} <span class="text-[#7A1A24]">*</span>
          </label>
          <input 
            v-model="form.code" 
            type="text" 
            class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 font-mono uppercase text-xs md:text-sm transition" 
            placeholder="e.g. MTR" 
            required 
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('form.unit_name') }} <span class="text-[#7A1A24]">*</span>
          </label>
          <input 
            v-model="form.name" 
            type="text" 
            class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 text-xs md:text-sm transition" 
            placeholder="e.g. Meter" 
            required 
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('table.base_unit') }}
          </label>
          <AppSelect 
            v-model="form.base_unit" 
            :options="baseUnitOptions"
            placeholder="- Fundamental Unit -"
          />
        </div>
        <div v-if="form.base_unit">
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            Conversion Operator Value <span class="text-[#7A1A24]">*</span>
          </label>
          <input 
            v-model.number="form.operator_value" 
            type="number" 
            step="any"
            class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 font-mono tabular-nums text-xs md:text-sm transition" 
            placeholder="e.g. 50" 
            required 
          />
        </div>
      </div>

      <div class="flex justify-end gap-3 mt-8 pt-6 border-t border-stone-100 dark:border-stone-800">
        <NuxtLink 
          to="/units" 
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

export interface UnitFormData {
  code: string
  name: string
  base_unit: number | null
  operator: string
  operator_value: number
}

const props = withDefaults(defineProps<{
  initialData?: Partial<UnitFormData> & { id?: number }
  isEdit?: boolean
}>(), {
  initialData: () => ({
    code: '',
    name: '',
    base_unit: null,
    operator: '*',
    operator_value: 1
  }),
  isEdit: false
})

const emit = defineEmits<{
  (e: 'submit', data: UnitFormData): void
}>()

const { units } = usePosState()

const baseUnitOptions = computed(() => [
  { value: null, label: '- Fundamental Unit -' },
  ...availableBaseUnits.value.map(u => ({
    value: u.id,
    label: `${u.name} (${u.code})`
  }))
])

const form = ref<UnitFormData>({
  code: props.initialData?.code || '',
  name: props.initialData?.name || '',
  base_unit: props.initialData?.base_unit ?? null,
  operator: props.initialData?.operator || '*',
  operator_value: props.initialData?.operator_value ?? 1
})

watch(() => props.initialData, (newVal) => {
  if (newVal) {
    form.value = {
      code: newVal.code || '',
      name: newVal.name || '',
      base_unit: newVal.base_unit ?? null,
      operator: newVal.operator || '*',
      operator_value: newVal.operator_value ?? 1
    }
  }
}, { deep: true })

const availableBaseUnits = computed(() => {
  if (!props.isEdit || !props.initialData?.id) return units.value
  return units.value.filter(u => u.id !== props.initialData!.id)
})

const handleSubmit = () => {
  if (!form.value.name.trim() || !form.value.code.trim()) return
  emit('submit', {
    ...form.value,
    name: form.value.name.trim(),
    code: form.value.code.trim().toUpperCase(),
    operator_value: form.value.base_unit ? Number(form.value.operator_value) || 1 : 1
  })
}
</script>
