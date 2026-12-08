<template>
  <div class="bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-200/70 dark:border-stone-800/80 p-6 md:p-8 max-w-4xl">
    <form @submit.prevent="handleSubmit" class="space-y-6">
      
      <div class="border-b border-stone-200/80 dark:border-stone-800 pb-3">
        <h2 class="text-sm font-semibold tracking-wider uppercase text-stone-900 dark:text-stone-100">{{ $t('form.basic_info') }}</h2>
        <p class="text-xs text-stone-500 dark:text-stone-400 mt-0.5">Staff credentials and security authorization</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="col-span-1 md:col-span-2">
          <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">
            {{ $t('form.full_name') }} <span class="text-rose-500">*</span>
          </label>
          <input 
            v-model="form.name" 
            type="text" 
            class="w-full px-4 py-2.5 bg-stone-50/50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] text-stone-900 dark:text-stone-100 text-sm transition" 
            placeholder="e.g. Sok Chea" 
            required 
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">
            {{ $t('form.username') }} <span class="text-rose-500">*</span>
          </label>
          <input 
            v-model="form.username" 
            type="text" 
            class="w-full px-4 py-2.5 bg-stone-50/50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] font-mono text-stone-900 dark:text-stone-100 text-sm transition" 
            placeholder="e.g. sokchea" 
            required 
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">
            {{ $t('form.role_group') }} <span class="text-rose-500">*</span>
          </label>
          <AppSelect 
            v-model="form.group_id" 
            :options="groupOptions"
            placeholder="Select Role / Group"
            required
          />
        </div>
      </div>

      <div v-if="!isEdit">
        <label for="staff-password" class="block text-xs md:text-sm font-medium mb-1.5">{{ $t('form.password') }}</label>
        <input
          id="staff-password"
          v-model="password"
          type="password"
          autocomplete="new-password"
          minlength="6"
          required
          class="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950"
        />
      </div>

      <div class="border-b border-stone-200/80 dark:border-stone-800 pb-3 mt-8">
        <h2 class="text-sm font-semibold tracking-wider uppercase text-stone-900 dark:text-stone-100">Contact & Access</h2>
        <p class="text-xs text-stone-500 dark:text-stone-400 mt-0.5">Reachability and active login status</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">{{ $t('form.email') }}</label>
          <input 
            v-model="form.email" 
            type="email" required
            class="w-full px-4 py-2.5 bg-stone-50/50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] text-stone-900 dark:text-stone-100 text-sm transition" 
            placeholder="e.g. user@atelierpos.kh"
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">{{ $t('form.phone') }}</label>
          <input 
            v-model="form.phone" 
            type="tel" 
            class="w-full px-4 py-2.5 bg-stone-50/50 dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] font-mono text-stone-900 dark:text-stone-100 text-sm transition" 
            placeholder="e.g. +855 12 345 678"
          />
        </div>
        <div>
          <label class="block text-xs md:text-sm font-medium mb-1.5 text-stone-700 dark:text-stone-300">
            {{ $t('form.status') }} <span class="text-rose-500">*</span>
          </label>
          <AppSelect 
            v-model="form.status_id" 
            :options="userStatusOptions"
            required
          />
        </div>
      </div>

      <div class="flex items-center justify-end gap-3 mt-8 pt-6 border-t border-stone-200/80 dark:border-stone-800">
        <NuxtLink 
          to="/users" 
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
import { ref, computed, watch } from 'vue'
import { usePosState } from '~/composables/usePosState'

interface UserFormData {
  name: string
  username: string
  group_id: number
  email: string
  phone: string
  status_id: number
  password?: string
}

const props = withDefaults(defineProps<{
  initialData?: Partial<UserFormData>
  isEdit?: boolean
  saving?: boolean
}>(), {
  initialData: () => ({
    name: '',
    username: '',
    group_id: 2,
    email: '',
    phone: '',
    status_id: 1
  }),
  isEdit: false
})

const emit = defineEmits<{
  (e: 'submit', data: UserFormData): void
}>()

const { groups } = usePosState()
const password = ref('')

const groupOptions = computed(() => 
  groups.value.map(g => ({
    value: g.id,
    label: g.name
  }))
)

const userStatusOptions = [
  { value: 1, label: 'Active' },
  { value: 2, label: 'Pending Approval' },
  { value: 0, label: 'Inactive' }
]

const form = ref<UserFormData>({
  name: props.initialData?.name || '',
  username: props.initialData?.username || '',
  group_id: props.initialData?.group_id ?? 2,
  email: props.initialData?.email || '',
  phone: props.initialData?.phone || '',
  status_id: props.initialData?.status_id ?? 1
})

watch(() => props.initialData, (newVal) => {
  if (newVal) {
    form.value = {
      name: newVal.name || '',
      username: newVal.username || '',
      group_id: newVal.group_id ?? 2,
      email: newVal.email || '',
      phone: newVal.phone || '',
      status_id: newVal.status_id ?? 1
    }
  }
}, { deep: true })

const handleSubmit = () => {
  if (!form.value.name.trim() || !form.value.username.trim()) return
  emit('submit', {
    name: form.value.name.trim(),
    username: form.value.username.trim().toLowerCase(),
    group_id: Number(form.value.group_id),
    email: form.value.email.trim(),
    phone: form.value.phone.trim(),
    status_id: Number(form.value.status_id),
    ...(!props.isEdit ? { password: password.value } : {})
  })
}
</script>