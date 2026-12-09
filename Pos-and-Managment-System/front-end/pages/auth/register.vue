<template>
  <div class="w-full max-w-xl p-8 md:p-10 bg-white dark:bg-stone-900 rounded-3xl shadow-xl border border-stone-200/80 dark:border-stone-800 my-8">
    <div class="text-center mb-6">
      <div class="w-14 h-14 bg-[#C5A059]/15 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-[#C5A059]/30 text-[#C5A059]">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>
      </div>
      <h1 class="text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">Create Staff Account</h1>
      <p class="text-xs text-[#C5A059] font-medium mt-0.5">{{ storeNameEn }} • {{ storeNameKm }}</p>
    </div>

    <!-- Notification -->
    <div class="bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 p-4 mb-6 rounded-2xl flex gap-3 items-start">
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
      <p class="text-xs text-amber-800 dark:text-amber-300">
        An administrator must approve your staff account before you can sign in.
      </p>
    </div>

    <form @submit.prevent="handleRegister" class="space-y-4">
      <div>
        <label class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">{{ $t('form.full_name') }} <span class="text-rose-500">*</span></label>
        <input type="text" v-model="form.name" required class="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] transition" placeholder="e.g. Sreysros Kong" />
      </div>

      <div>
        <label class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">{{ $t('form.username') }} <span class="text-rose-500">*</span></label>
        <input type="text" v-model="form.username" required class="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] transition" placeholder="e.g. sreysros.k" />
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">{{ $t('form.email') }} <span class="text-rose-500">*</span></label>
          <input type="email" v-model="form.email" required class="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] transition" placeholder="sreysros@pidankhmer.com" />
        </div>
        <div>
          <label class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">{{ $t('form.phone') }}</label>
          <input type="tel" v-model="form.phone" class="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] transition font-mono" placeholder="+855 12 345 678" />
        </div>
      </div>

      <div>
        <label class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">{{ $t('form.password') }} <span class="text-rose-500">*</span></label>
        <input type="password" v-model="form.password" autocomplete="new-password" minlength="6" required class="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] transition font-mono" placeholder="At least 6 characters" />
      </div>

      <p v-if="errorMessage" role="alert" class="text-xs text-rose-700 dark:text-rose-400">{{ errorMessage }}</p>
      <button type="submit" :disabled="isSubmitting" class="w-full py-2.5 mt-4 bg-[#8B263E] hover:bg-[#721F32] text-white font-medium rounded-xl shadow-sm transition text-xs cursor-pointer disabled:opacity-50">
        {{ $t('actions.create_account') }}
      </button>
    </form>

    <div class="mt-6 text-center text-xs text-stone-500 dark:text-stone-400">
      Already have an account? 
      <NuxtLink to="/auth/login" class="font-medium text-[#C5A059] hover:underline ml-1">{{ $t('actions.sign_in') }}</NuxtLink>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { usePosState } from '~/composables/usePosState'
import { useStoreBranding } from '~/composables/useStoreBranding'

definePageMeta({
  layout: 'auth'
})

const router = useRouter()
const { storeNameEn, storeNameKm } = useStoreBranding()
const { register } = usePosState()
const { showAlert } = useUiAlert()
const isSubmitting = ref(false)
const errorMessage = ref('')

const form = reactive({
  name: '',
  username: '',
  email: '',
  phone: '',
  password: ''
})

const handleRegister = async () => {
  if (isSubmitting.value) return
  isSubmitting.value = true
  errorMessage.value = ''
  try {
    const registration = await register({
      name: form.name.trim(),
      username: form.username.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || undefined,
      password: form.password
    })
    await showAlert(registration.message, 'Registration Submitted', 'success')
    await router.replace('/auth/login')
  } catch (error) {
    const fieldErrors = Object.values(error?.errors || {}).flat()
    errorMessage.value = fieldErrors.join(' ') || error?.message || 'Could not submit your registration. Try again.'
  } finally {
    isSubmitting.value = false
  }
}
</script>
