<template>
  <div class="w-full max-w-md p-8 md:p-10 bg-white dark:bg-stone-900 rounded-3xl shadow-xl border border-stone-200/80 dark:border-stone-800">
    <div class="text-center mb-8">
      <!-- Store Brand Logo / Emblem -->
      <div class="w-16 h-16 bg-[#8B263E]/10 dark:bg-[#8B263E]/20 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-[#8B263E]/20 text-[#8B263E] dark:text-[#E6C98A] shadow-xs overflow-hidden p-1.5">
        <img v-if="storeLogo" :src="storeLogo" :alt="storeNameEn" class="max-w-full max-h-full object-contain" />
        <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      </div>
      <h1 class="text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">{{ storeNameEn }}</h1>
      <p class="text-xs text-[#C5A059] font-medium mt-0.5">{{ storeNameKm }}</p>
      <p class="text-xs text-stone-400 mt-2">Sign in to your boutique management session</p>
    </div>

    <form @submit.prevent="handleLogin" class="space-y-4">
      <div>
        <label class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">{{ $t('form.username') }}</label>
        <input 
          type="text" 
          v-model="form.username" 
          required 
          class="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-white text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] transition" 
          placeholder="admin or cashier" 
        />
      </div>

      <div>
        <label class="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">{{ $t('form.password') }}</label>
        <input 
          type="password" 
          v-model="form.password" 
          required 
          class="w-full px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-white text-xs md:text-sm focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] transition font-mono" 
          placeholder="••••••••" 
        />
      </div>

      <div class="flex items-center justify-between pt-1">
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" class="rounded text-[#8B263E] focus:ring-[#8B263E]" />
          <span class="text-xs text-stone-500 dark:text-stone-400">Remember me</span>
        </label>
        <a href="#" class="text-xs font-medium text-[#C5A059] hover:underline">Forgot Password?</a>
      </div>

      <button 
        type="submit" 
        class="w-full py-2.5 bg-[#8B263E] hover:bg-[#721F32] text-white font-medium rounded-xl shadow-sm transition text-xs cursor-pointer mt-2"
      >
        {{ $t('actions.sign_in') }}
      </button>
    </form>

    <div class="mt-8 text-center text-xs text-stone-500 dark:text-stone-400">
      Need boutique staff access? 
      <NuxtLink to="/auth/register" class="font-medium text-[#C5A059] hover:underline ml-1">{{ $t('actions.create_account') }}</NuxtLink>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useStoreBranding } from '~/composables/useStoreBranding'
import { usePosState } from '~/composables/usePosState'

definePageMeta({
  layout: 'auth'
})

const router = useRouter()
const { storeNameEn, storeNameKm, storeLogo } = useStoreBranding()
const { login } = usePosState()
const isSubmitting = ref(false)
const form = reactive({
  username: '',
  password: ''
})

const handleLogin = async () => {
  const { showAlert } = useUiAlert()
  if (isSubmitting.value) return
  isSubmitting.value = true
  try {
    await login(form.username, form.password)
    router.push('/dashboard')
  } catch (err) {
    const msg =
      err?.statusCode === 429
        ? 'Too many login attempts. Please wait a minute and try again.'
        : err?.message || 'Invalid username or password'
    await showAlert(msg, 'Sign In Failed', 'error')
  } finally {
    isSubmitting.value = false
  }
}
</script>