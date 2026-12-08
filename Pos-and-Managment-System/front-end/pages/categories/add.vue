<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200">
    <div class="flex items-center justify-between mb-6 pb-4 border-b border-stone-200/80 dark:border-stone-800">
      <div class="flex items-center gap-3">
        <NuxtLink 
          to="/categories" 
          class="w-9 h-9 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-[#8B263E] hover:border-[#8B263E]/40 transition shadow-sm cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </NuxtLink>
        <div>
          <h1 class="text-xl md:text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            {{ $t('actions.add') }} {{ $t('nav.categories') }}
          </h1>
          <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            {{ $t('subtitles.categories') }}
          </p>
        </div>
      </div>
    </div>

    <FormsCategoryForm @submit="handleCreate" />
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { usePosState } from '~/composables/usePosState'

const router = useRouter()
const { addCategory } = usePosState()
const { showAlert } = useUiAlert()

const handleCreate = (data) => {
  const newCategory = {
    id: Date.now(),
    name: data.name,
    code: data.code,
    parent_id: data.parent_id,
    status: data.status
  }

  addCategory(newCategory)
  showAlert(`Category "${data.name}" created successfully!`, "Success", "success")
  router.push('/categories')
}
</script>