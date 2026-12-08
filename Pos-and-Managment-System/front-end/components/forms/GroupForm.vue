<template>
  <div class="bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-200/70 dark:border-stone-800/80 p-6 md:p-8 max-w-3xl">
    <form @submit.prevent="handleSubmit" class="space-y-6">
      
      <div>
        <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">
          {{ $t('table.name') }} <span class="text-rose-500">*</span>
        </label>
        <input 
          v-model="form.name" 
          type="text" 
          class="w-full px-4 py-2.5 bg-stone-50/50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] text-stone-900 dark:text-stone-100 text-sm transition" 
          placeholder="e.g. Master Tailor, Inventory Manager, Cashier" 
          required 
        />
      </div>

      <div>
        <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">
          {{ $t('table.description') }}
        </label>
        <textarea 
          v-model="form.description" 
          class="w-full px-4 py-2.5 bg-stone-50/50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] text-stone-900 dark:text-stone-100 h-24 text-sm transition" 
          placeholder="Define permissions and operational scope for this role..."
        ></textarea>
      </div>

      <div>
        <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">
          {{ $t('table.status') }} <span class="text-rose-500">*</span>
        </label>
        <AppSelect 
          v-model="form.status" 
          :options="statusOptions"
          required
        />
      </div>

      <div class="flex items-center justify-end gap-3 mt-8 pt-6 border-t border-stone-200/80 dark:border-stone-800">
        <NuxtLink 
          to="/groups" 
          class="px-5 py-2.5 rounded-xl font-medium text-xs md:text-sm border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 transition text-center cursor-pointer"
        >
          {{ $t('actions.cancel') }}
        </NuxtLink>
        <button 
          type="submit" :disabled="saving"
          class="bg-[#8B263E] hover:bg-[#721F32] text-white px-6 py-2.5 rounded-xl font-medium text-xs md:text-sm shadow-sm transition cursor-pointer"
        >
          {{ isEdit ? $t('actions.save_changes') : $t('actions.save') }}
        </button>
      </div>

    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

interface GroupFormData {
  name: string
  description: string
  status: number
}

const props = withDefaults(defineProps<{
  initialData?: Partial<GroupFormData>
  isEdit?: boolean
  saving?: boolean
}>(), {
  initialData: () => ({ name: '', description: '', status: 1 }),
  isEdit: false
})

const emit = defineEmits<{
  (e: 'submit', data: GroupFormData): void
}>()

const statusOptions = [
  { value: 1, label: 'Active' },
  { value: 0, label: 'Inactive' }
]

const form = ref<GroupFormData>({
  name: props.initialData?.name || '',
  description: props.initialData?.description || '',
  status: props.initialData?.status ?? 1
})

watch(() => props.initialData, (newVal) => {
  if (newVal) {
    form.value = {
      name: newVal.name || '',
      description: newVal.description || '',
      status: newVal.status ?? 1
    }
  }
}, { deep: true })

const handleSubmit = () => {
  if (!form.value.name.trim()) return
  emit('submit', {
    name: form.value.name.trim(),
    description: form.value.description.trim(),
    status: Number(form.value.status)
  })
}
</script>