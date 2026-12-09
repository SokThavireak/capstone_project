<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200">
    <!-- Header -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 pb-4 border-b border-stone-200/80 dark:border-stone-800 gap-4">
      <div>
        <h1 class="text-xl md:text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
          {{ $t('nav.roles_groups') }}
        </h1>
        <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
          {{ $t('subtitles.roles_groups') }}
        </p>
      </div>
      <NuxtLink 
        to="/groups/add" 
        class="w-full md:w-auto bg-[#8B263E] hover:bg-[#721F32] text-white px-5 py-2.5 rounded-xl font-medium text-xs md:text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        <span>{{ $t('actions.add') }}</span>
      </NuxtLink>
    </div>

    <!-- Table Card -->
    <div class="bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-200/70 dark:border-stone-800/80 flex-grow overflow-hidden">
      <div class="overflow-x-auto h-full">
        <table class="w-full text-left border-collapse whitespace-nowrap">
          <thead class="bg-stone-50/80 dark:bg-stone-900/90 text-stone-500 dark:text-stone-400 border-b border-stone-200/80 dark:border-stone-800 text-xs font-semibold uppercase tracking-wider sticky top-0 z-10">
            <tr>
              <th class="p-3.5 md:p-4 w-1/4">{{ $t('table.name') }}</th>
              <th class="p-3.5 md:p-4">{{ $t('table.description') }}</th>
              <th class="p-3.5 md:p-4 w-32">{{ $t('table.status') }}</th>
              <th class="p-3.5 md:p-4 text-right w-48">{{ $t('table.actions') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100 dark:divide-stone-800/60 text-sm">
            <tr v-if="groups.length === 0">
              <td colspan="4" class="p-12 text-center text-stone-400 dark:text-stone-500">
                <div class="max-w-xs mx-auto">
                  <p class="font-medium text-stone-600 dark:text-stone-300">{{ $t('empty.no_groups') }}</p>
                </div>
              </td>
            </tr>
            <tr 
              v-for="group in groups" 
              :key="group.id" 
              class="hover:bg-stone-50/80 dark:hover:bg-stone-800/40 transition"
            >
              <td class="p-3.5 md:p-4 font-semibold text-stone-900 dark:text-stone-100">{{ group.name }}</td>
              <td class="p-3.5 md:p-4 text-xs md:text-sm text-stone-600 dark:text-stone-300">{{ group.description }}</td>
              <td class="p-3.5 md:p-4">
                <span 
                  :class="group.status === 1 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50' 
                    : 'bg-stone-100 text-stone-600 border-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:border-stone-700'" 
                  class="px-2.5 py-1 rounded-full text-[11px] font-medium border"
                >
                  {{ group.status === 1 ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td class="p-3.5 md:p-4 text-right">
                <div class="flex items-center justify-end gap-1.5">
                  <NuxtLink 
                    :to="'/groups/edit?id=' + group.id" 
                    class="px-2.5 py-1 text-xs font-medium rounded-lg text-stone-600 dark:text-stone-300 hover:text-[#C5A059] hover:bg-stone-100 dark:hover:bg-stone-800 transition inline-flex items-center gap-1 cursor-pointer"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    <span>{{ $t('actions.edit') }}</span>
                  </NuxtLink>
                  <button 
                    v-if="!protectedGroupCodes.has(group.code)"
                    @click="handleDeleteGroup(group)" 
                    class="px-2.5 py-1 text-xs font-medium rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition inline-flex items-center gap-1 cursor-pointer"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    <span>{{ $t('actions.delete') }}</span>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { usePosState } from '~/composables/usePosState'

const { groups, deleteGroup } = usePosState()
const { showConfirm, showAlert } = useUiAlert()
const protectedGroupCodes = new Set(['ADMIN', 'CASHIER', 'AUDITOR'])

const handleDeleteGroup = async (group) => {
  const result = await showConfirm(`Are you sure you want to delete role "${group.name}"?`, "Delete Group")
  if (result.isConfirmed) {
    try {
      await deleteGroup(group.id)
      await showAlert(`Role "${group.name}" deleted successfully!`, "Deleted", "success")
    } catch (error) {
      if (error?.statusCode !== 401) {
        await showAlert(error?.message || 'Try again.', 'Could Not Delete Role Group', 'error')
      }
    }
  }
}
</script>