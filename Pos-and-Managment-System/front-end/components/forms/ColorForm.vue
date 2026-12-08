<template>
  <div class="bg-white dark:bg-[#1C181C] rounded-3xl shadow-xs border border-stone-200/70 dark:border-stone-800/80 p-6 md:p-8 max-w-4xl">
    <form @submit.prevent="handleSubmit" class="space-y-6">
      
      <h2 class="text-base font-bold text-[#8B6A25] dark:text-[#C5A059] border-b border-stone-100 dark:border-stone-800 pb-2">
        {{ $t('form.basic_info') }}
      </h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('form.color_name') }} <span class="text-[#7A1A24]">*</span>
          </label>
          <input 
            v-model="form.name" 
            type="text" 
            class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 text-xs md:text-sm transition" 
            placeholder="e.g. Royal Maroon" 
            required 
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('form.color_hex') }} <span class="text-[#7A1A24]">*</span>
          </label>
          <div class="flex items-center gap-2">
            <input 
              v-model="form.code" 
              type="text" 
              class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 font-mono text-xs md:text-sm transition" 
              placeholder="#7A1A24" 
              required 
            />
            <input 
              v-model="form.code" 
              type="color" 
              class="w-10 h-10 p-0.5 rounded-xl border border-stone-200 dark:border-stone-700 cursor-pointer bg-transparent"
              title="Pick Color"
            />
          </div>
        </div>
        <div class="col-span-1 md:col-span-2">
          <label class="block text-xs md:text-sm font-bold mb-2 text-stone-700 dark:text-stone-300">
            {{ $t('form.description') }}
          </label>
          <textarea 
            v-model="form.description" 
            class="w-full px-4 py-2.5 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059] bg-white dark:bg-stone-800 text-xs md:text-sm transition h-24" 
            placeholder="Brief description of this dye or silk shade..."
          ></textarea>
        </div>
      </div>

      <div class="flex justify-end gap-3 mt-8 pt-6 border-t border-stone-100 dark:border-stone-800">
        <NuxtLink 
          to="/colors" 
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
import { ref, watch } from 'vue'

export interface ColorFormData {
  code: string
  name: string
  description: string
}

const props = withDefaults(defineProps<{
  initialData?: Partial<ColorFormData> & { id?: number }
  isEdit?: boolean
}>(), {
  initialData: () => ({
    code: '#7A1A24',
    name: '',
    description: ''
  }),
  isEdit: false
})

const emit = defineEmits<{
  (e: 'submit', data: ColorFormData): void
}>()

const form = ref<ColorFormData>({
  code: props.initialData?.code || '#7A1A24',
  name: props.initialData?.name || '',
  description: props.initialData?.description || ''
})

watch(() => props.initialData, (newVal) => {
  if (newVal) {
    form.value = {
      code: newVal.code || '#7A1A24',
      name: newVal.name || '',
      description: newVal.description || ''
    }
  }
}, { deep: true })

const handleSubmit = () => {
  if (!form.value.name.trim() || !form.value.code.trim()) return
  emit('submit', {
    ...form.value,
    name: form.value.name.trim(),
    code: form.value.code.trim().toUpperCase()
  })
}
</script>
