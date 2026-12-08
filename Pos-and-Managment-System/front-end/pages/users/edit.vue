<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200">
    <div v-if="userNotFound" class="my-auto">
      <CommonEntityNotFound
        title="User Not Found"
        message="The requested user profile does not exist, may have been removed, or an invalid ID was provided."
        backRoute="/users"
        backText="Return to User Accounts"
      />
    </div>

    <div v-else>
      <div class="flex items-center justify-between mb-6 pb-4 border-b border-stone-200/80 dark:border-stone-800">
        <div class="flex items-center gap-3">
          <NuxtLink 
            to="/users" 
            class="w-9 h-9 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-[#8B263E] hover:border-[#8B263E]/40 transition shadow-sm cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </NuxtLink>
          <div>
            <h1 class="text-xl md:text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
              {{ $t('actions.edit') }} {{ $t('nav.users') }}
            </h1>
            <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
              Modify profile & permissions for {{ initialData.name }}
            </p>
          </div>
        </div>
      </div>

      <FormsUserForm 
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
const { users, updateUser } = usePosState()
const { showAlert } = useUiAlert()

const userId = computed(() => Number(route.query.id))
const userNotFound = ref(false)

const initialData = ref({
  name: '',
  username: '',
  group_id: 2,
  email: '',
  phone: '',
  status_id: 1
})

onMounted(() => {
  if (!userId.value) {
    userNotFound.value = true
    return
  }
  const user = users.value.find(u => u.id === userId.value)
  if (user) {
    initialData.value = {
      name: user.name,
      username: user.username,
      group_id: user.group_id,
      email: user.email,
      phone: user.phone,
      status_id: user.status_id
    }
  } else {
    userNotFound.value = true
  }
})

const saving = ref(false)
const handleUpdate = async (data) => {
  if (saving.value) return
  saving.value = true
  try {
    await updateUser(userId.value, data)
    await router.push('/users')
    await showAlert('Staff account updated.', 'Saved', 'success')
  } catch (error) {
    await showAlert(error?.message || 'Try again.', 'Could Not Update Staff Account', 'error')
  } finally {
    saving.value = false
  }
}
</script>
