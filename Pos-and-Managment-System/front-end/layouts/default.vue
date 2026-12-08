<template>
  <div
    class="h-screen w-screen print:h-auto print:w-auto flex print:block bg-[#F6F3EE] dark:bg-[#121013] text-stone-900 dark:text-stone-100 font-sans transition-colors duration-300 overflow-hidden print:overflow-visible relative"
  >
    <AppSidebar v-model:isOpen="isSidebarOpen" />

    <!-- MAIN WRAPPER -->
    <main
      class="flex-grow flex flex-col min-w-0 bg-[#F6F3EE] dark:bg-[#121013] print:block print:overflow-visible"
    >
      <!-- MODERN TOP HEADER (Matches screenshot top bar) -->
      <header
        v-if="!isPosPage"
        class="relative z-30 h-20 bg-transparent flex items-center justify-between px-4 md:px-8 flex-shrink-0 print:hidden pt-2"
      >
        <!-- LEFT: MOBILE TOGGLE & BREADCRUMB CONTEXT -->
        <div class="flex items-center gap-3">
          <!-- MOBILE DRAWER BUTTON -->
          <button
            type="button"
            @click="isSidebarOpen = true"
            class="md:hidden w-10 h-10 rounded-full bg-white dark:bg-[#1C181C] border border-stone-200/80 dark:border-stone-800 flex items-center justify-center shadow-xs text-stone-700 dark:text-stone-200 btn-press cursor-pointer"
            aria-label="Open sidebar menu"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <!-- CONTEXT BREADCRUMB (Clean & Non-Duplicate) -->
          <div class="flex items-center gap-2 text-xs md:text-sm">
            <span class="text-stone-400 font-medium tracking-wide">{{ $t('nav.atelier') }}</span>
            <span class="text-stone-300 dark:text-stone-700">/</span>
            <span class="font-bold text-stone-800 dark:text-stone-200">{{ localizedPageTitle }}</span>
          </div>
        </div>

        <!-- RIGHT: SEARCH PILL, NOTIFICATIONS, SETTINGS & USER PROFILE -->
        <div class="flex items-center gap-2 md:gap-3.5">
          <!-- SEARCH PILL (Matches Screenshot Pill - Context Aware) -->
          <div class="relative hidden sm:flex items-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="absolute left-3.5 h-4 w-4 text-stone-400 pointer-events-none"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              v-model="searchQuery"
              :placeholder="placeholder"
              class="bg-white dark:bg-[#1C181C] border border-stone-200/80 dark:border-stone-800 rounded-full pl-9.5 pr-8 py-2 text-xs md:text-sm text-stone-800 dark:text-stone-200 placeholder-stone-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#C5A059] focus:border-transparent w-48 md:w-64 focus:w-80 transition-all duration-300"
            />
            <button
              v-if="searchQuery"
              type="button"
              @click="clearSearch"
              class="absolute right-3 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 cursor-pointer"
              title="Clear search"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
              </svg>
            </button>
          </div>

          <!-- NOTIFICATION BELL & CUSTOM ANIMATED POPOVER -->
          <div class="relative header-dropdown-container">
            <button
              type="button"
              @click.stop="toggleNotifications"
              :class="isNotificationOpen ? 'ring-2 ring-[#C5A059]' : ''"
              class="relative w-10 h-10 rounded-full bg-white dark:bg-[#1C181C] border border-stone-200/80 dark:border-stone-800 shadow-xs flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white transition-all btn-press cursor-pointer"
              aria-label="Notifications"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <!-- Unread Notification Indicator -->
              <span v-if="unreadCount > 0" class="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#7A1A24] ring-2 ring-white dark:ring-[#1C181C]"></span>
            </button>

            <!-- Notification Popover Tray -->
            <Transition name="dropdown-pop">
              <div
                v-if="isNotificationOpen"
                class="absolute right-0 mt-2 w-80 sm:w-88 bg-white dark:bg-[#1C181C] border border-stone-200/90 dark:border-stone-800 rounded-2xl shadow-2xl z-50 overflow-hidden text-stone-800 dark:text-stone-100"
              >
                <div class="px-4 py-3 border-b border-stone-100 dark:border-stone-800/80 flex items-center justify-between bg-stone-50/50 dark:bg-stone-900/30">
                  <div class="flex items-center gap-2">
                    <span class="font-bold text-xs uppercase tracking-wider text-stone-900 dark:text-white">Notifications</span>
                    <span v-if="unreadCount > 0" class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#7A1A24] text-white">
                      {{ unreadCount }}
                    </span>
                  </div>
                  <button
                    v-if="unreadCount > 0"
                    type="button"
                    @click="markAllNotificationsRead"
                    class="text-[11px] font-semibold text-[#C5A059] hover:text-[#9C7A35] transition cursor-pointer"
                  >
                    Mark all read
                  </button>
                </div>

                <div class="max-h-72 overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800/50">
                  <div
                    v-for="item in notifications"
                    :key="item.id"
                    class="p-3.5 hover:bg-stone-50 dark:hover:bg-stone-800/50 transition cursor-pointer flex gap-3 items-start"
                    @click="item.unread = false"
                  >
                    <div
                      :class="[
                        'w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-xs shadow-xs',
                        item.type === 'alert' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : (item.type === 'sale' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-blue-500/10 text-blue-600 dark:text-blue-400')
                      ]"
                    >
                      <span v-if="item.type === 'alert'">⚠️</span>
                      <span v-else-if="item.type === 'sale'">💳</span>
                      <span v-else>🧵</span>
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="flex items-center justify-between gap-1">
                        <h4 class="text-xs font-bold text-stone-900 dark:text-white truncate">{{ item.title }}</h4>
                        <span class="text-[10px] text-stone-400 font-mono flex-shrink-0">{{ item.time }}</span>
                      </div>
                      <p class="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 line-clamp-2 leading-relaxed">
                        {{ item.message }}
                      </p>
                    </div>
                    <span v-if="item.unread" class="w-1.5 h-1.5 rounded-full bg-[#7A1A24] flex-shrink-0 mt-1.5"></span>
                  </div>
                </div>

                <div class="p-2 border-t border-stone-100 dark:border-stone-800/80 bg-stone-50/50 dark:bg-stone-900/30 text-center">
                  <NuxtLink
                    to="/activity-logs"
                    @click="isNotificationOpen = false"
                    class="text-xs font-bold text-stone-700 dark:text-stone-300 hover:text-[#C5A059] dark:hover:text-[#E6C98A] transition inline-flex items-center gap-1.5"
                  >
                    <span>View all activity logs</span>
                    <span>→</span>
                  </NuxtLink>
                </div>
              </div>
            </Transition>
          </div>

          <!-- DARK / LIGHT MODE SWITCH -->
          <button
            type="button"
            @click.stop="toggleColorMode"
            class="w-10 h-10 rounded-full bg-white dark:bg-[#1C181C] border border-stone-200/80 dark:border-stone-800 shadow-xs flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white transition-all btn-press cursor-pointer"
            aria-label="Toggle dark mode"
          >
            <svg v-if="colorMode.preference === 'dark'" xmlns="http://www.w3.org/2000/svg" class="h-4.5 w-4.5 text-[#E6C98A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4.5 w-4.5 text-stone-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          </button>

          <!-- LANGUAGE SELECTOR PILL & CUSTOM ANIMATED DROPDOWN -->
          <div class="relative header-dropdown-container hidden md:block">
            <button
              type="button"
              @click.stop="toggleLang"
              :class="isLangOpen ? 'border-[#C5A059] ring-2 ring-[#C5A059]/30' : ''"
              class="bg-white dark:bg-[#1C181C] text-stone-800 dark:text-stone-200 border border-stone-200/80 dark:border-stone-800 text-xs font-bold rounded-full px-3.5 py-2 shadow-xs hover:border-stone-400 dark:hover:border-stone-600 transition-all cursor-pointer btn-press flex items-center gap-2"
              aria-label="Select display language"
            >
              <span>{{ locale.toUpperCase() }}</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-3.5 w-3.5 text-stone-400 transition-transform duration-200"
                :class="isLangOpen ? 'rotate-180 text-[#C5A059]' : ''"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2.5"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            <!-- Custom Animated Dropdown Menu -->
            <Transition name="dropdown-pop">
              <div
                v-if="isLangOpen"
                class="absolute right-0 mt-2 w-44 bg-white dark:bg-[#1C181C] border border-stone-200/90 dark:border-stone-800 rounded-2xl shadow-2xl z-50 p-1.5 text-stone-800 dark:text-stone-100 overflow-hidden"
              >
                <button
                  type="button"
                  @click="selectLanguage('en')"
                  :class="[
                    'w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition cursor-pointer',
                    locale === 'en'
                      ? 'bg-[#7A1A24] text-white shadow-xs'
                      : 'hover:bg-stone-100 dark:hover:bg-stone-800/70 text-stone-700 dark:text-stone-200'
                  ]"
                >
                  <span class="flex items-center gap-2">
                    <span class="text-sm">🇬🇧</span>
                    <span>English (EN)</span>
                  </span>
                  <span v-if="locale === 'en'" class="text-[#E6C98A] text-xs font-black">✓</span>
                </button>

                <button
                  type="button"
                  @click="selectLanguage('km')"
                  :class="[
                    'w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition cursor-pointer',
                    locale === 'km'
                      ? 'bg-[#7A1A24] text-white shadow-xs font-khmer'
                      : 'hover:bg-stone-100 dark:hover:bg-stone-800/70 text-stone-700 dark:text-stone-200 font-khmer'
                  ]"
                >
                  <span class="flex items-center gap-2">
                    <span class="text-sm">🇰🇭</span>
                    <span>ភាសាខ្មែរ (KM)</span>
                  </span>
                  <span v-if="locale === 'km'" class="text-[#E6C98A] text-xs font-black">✓</span>
                </button>

                <button
                  type="button"
                  @click="selectLanguage('zh')"
                  :class="[
                    'w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition cursor-pointer',
                    locale === 'zh'
                      ? 'bg-[#7A1A24] text-white shadow-xs'
                      : 'hover:bg-stone-100 dark:hover:bg-stone-800/70 text-stone-700 dark:text-stone-200'
                  ]"
                >
                  <span class="flex items-center gap-2">
                    <span class="text-sm">🇨🇳</span>
                    <span>中文 (ZH)</span>
                  </span>
                  <span v-if="locale === 'zh'" class="text-[#E6C98A] text-xs font-black">✓</span>
                </button>
              </div>
            </Transition>
          </div>

          <!-- USER PROFILE PILL & ANIMATED DROPDOWN -->
          <div class="relative header-dropdown-container">
            <button
              type="button"
              @click.stop="toggleProfile"
              :class="isProfileOpen ? 'border-[#C5A059] ring-2 ring-[#C5A059]/30' : ''"
              class="bg-white dark:bg-[#1C181C] border border-stone-200/80 dark:border-stone-800 rounded-full px-2.5 py-1.5 flex items-center gap-2.5 shadow-xs hover:shadow-md transition-all cursor-pointer btn-press"
            >
              <!-- User Avatar -->
              <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-[#7A1A24] to-[#C5A059] flex items-center justify-center text-white font-bold text-xs shadow-xs">
                AD
              </div>
              <!-- Name & Role -->
              <div class="hidden sm:flex flex-col text-left pr-1">
                <span class="text-xs font-bold text-stone-900 dark:text-stone-100 leading-tight">
                  Admin User
                </span>
                <span class="text-[10px] text-stone-400 font-medium leading-none mt-0.5">
                  Boutique Cashier
                </span>
              </div>
              <!-- Dropdown Chevron -->
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-3.5 w-3.5 text-stone-400 transition-transform duration-200"
                :class="isProfileOpen ? 'rotate-180 text-[#C5A059]' : ''"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2.5"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            <!-- User Menu Popover -->
            <Transition name="dropdown-pop">
              <div
                v-if="isProfileOpen"
                class="absolute right-0 mt-2 w-64 bg-white dark:bg-[#1C181C] border border-stone-200/90 dark:border-stone-800 rounded-2xl shadow-2xl z-50 p-2 text-stone-800 dark:text-stone-100 overflow-hidden"
              >
                <!-- Profile Header -->
                <div class="p-3 bg-stone-50 dark:bg-stone-900/60 rounded-xl mb-1 border border-stone-100 dark:border-stone-800/70">
                  <div class="flex items-center gap-2.5">
                    <div class="w-9 h-9 rounded-full bg-gradient-to-tr from-[#7A1A24] to-[#C5A059] flex items-center justify-center text-white font-bold text-xs shadow-xs flex-shrink-0">
                      AD
                    </div>
                    <div class="min-w-0">
                      <h4 class="text-xs font-bold text-stone-900 dark:text-white truncate">Admin User</h4>
                      <p class="text-[10px] text-stone-400 truncate">{{ currentUser?.email }}</p>
                    </div>
                  </div>
                  <div class="mt-2 flex items-center justify-between">
                    <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#7A1A24]/10 dark:bg-[#7A1A24]/30 text-[#7A1A24] dark:text-[#E6C98A] border border-[#7A1A24]/20">
                      Super Administrator
                    </span>
                    <span class="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Online
                    </span>
                  </div>
                </div>

                <!-- Navigation Shortcuts -->
                <div class="space-y-0.5 py-1 text-xs">
                  <NuxtLink
                    to="/pos"
                    @click="isProfileOpen = false"
                    class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800/70 font-semibold text-stone-700 dark:text-stone-200 transition"
                  >
                    <span>🛍️</span>
                    <span>Point of Sale Terminal</span>
                  </NuxtLink>
                  <NuxtLink
                    to="/inventory"
                    @click="isProfileOpen = false"
                    class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800/70 font-semibold text-stone-700 dark:text-stone-200 transition"
                  >
                    <span>📦</span>
                    <span>Inventory Catalog</span>
                  </NuxtLink>
                  <NuxtLink
                    to="/activity-logs"
                    @click="isProfileOpen = false"
                    class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800/70 font-semibold text-stone-700 dark:text-stone-200 transition"
                  >
                    <span>📋</span>
                    <span>Audit & Activity Logs</span>
                  </NuxtLink>
                  <NuxtLink
                    to="/users"
                    @click="isProfileOpen = false"
                    class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800/70 font-semibold text-stone-700 dark:text-stone-200 transition"
                  >
                    <span>👥</span>
                    <span>Staff & Cashier Accounts</span>
                  </NuxtLink>
                </div>

                <!-- Divider & Logout -->
                <div class="pt-1 mt-1 border-t border-stone-100 dark:border-stone-800/80">
                  <button
                    type="button"
                    @click="handleLogout"
                    class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-bold transition cursor-pointer"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </Transition>
          </div>
        </div>
      </header>

      <!-- PAGE CONTENT AREA -->
      <div ref="contentArea" class="flex-grow overflow-auto relative print:overflow-visible">
        <div v-if="workspaceError" role="alert" class="m-6 p-4 rounded-xl bg-white dark:bg-stone-900">
          <p>{{ workspaceError }}</p>
          <button type="button" class="mt-2 underline" @click="loadWorkspace">Retry</button>
        </div>
        <div v-else-if="!workspaceReady || loadingStaff" role="status" class="p-6">Loading store data?</div>
        <div v-else-if="accessDenied" role="alert" class="p-6">Your staff role cannot open this page.</div>
        <slot v-else />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'

const route = useRoute()
const router = useRouter()
const { fetchMe, refreshCatalog, refreshSales, refreshAdjustments, refreshUsers, logout, currentUser } = usePosState()
const workspaceReady = ref(false)
const workspaceError = ref('')
const loadingStaff = ref(false)
const isAdminPage = (path: string) => /^\/(users|groups|activity-logs)(\/|$)/.test(path)
const accessDenied = computed(() =>
  (isAdminPage(route.path) && currentUser.value?.role !== 'ADMIN')
  || (route.path === '/pos' && currentUser.value?.role === 'AUDITOR')
  || (route.path === '/adjustments/add' && currentUser.value?.role === 'CASHIER')
)

async function loadWorkspace() {
  workspaceError.value = ''
  try {
    const user = await fetchMe()
    if (!user) {
      await router.replace('/auth/login')
      return
    }
    await Promise.all([refreshCatalog(), refreshSales(), refreshAdjustments()])
    if (user.role === 'ADMIN' && /^\/(users|groups)(\/|$)/.test(route.path)) await refreshUsers()
    workspaceReady.value = true
  } catch (error) {
    workspaceError.value = (error as Error)?.message || 'Could not load store data.'
  }
}

onMounted(loadWorkspace)
watch(() => route.path, async path => {
  if (!workspaceReady.value) return
  if (/^\/(users|groups)(\/|$)/.test(path)) {
    if (currentUser.value?.role === 'ADMIN') {
      loadingStaff.value = true
      try {
        await refreshUsers()
      } catch (error) {
        workspaceError.value = (error as Error)?.message || 'Could not load staff data.'
      } finally {
        loadingStaff.value = false
      }
    }
  }
})
const isPosPage = computed(() => route.path === '/pos')
const contentArea = ref<HTMLElement | null>(null)

// Dropdown states
const isNotificationOpen = ref(false)
const isLangOpen = ref(false)
const isProfileOpen = ref(false)

const toggleNotifications = () => {
  isNotificationOpen.value = !isNotificationOpen.value
  isLangOpen.value = false
  isProfileOpen.value = false
}

const toggleLang = () => {
  isLangOpen.value = !isLangOpen.value
  isNotificationOpen.value = false
  isProfileOpen.value = false
}

const toggleProfile = () => {
  isProfileOpen.value = !isProfileOpen.value
  isNotificationOpen.value = false
  isLangOpen.value = false
}

watch(() => route.path, () => {
  if (contentArea.value) {
    contentArea.value.scrollTop = 0
  }
  isNotificationOpen.value = false
  isLangOpen.value = false
  isProfileOpen.value = false
})

const colorMode = useColorMode()
const { locale, setLocale, t } = useI18n()
const { isSidebarOpen } = useLayoutState()
const { searchQuery, placeholder, clear: clearSearch } = useGlobalSearch()

// Sample boutique live notifications
const notifications = ref([
  {
    id: 1,
    title: 'Low Silk Stock Alert',
    message: 'Pidan Gold Silk (#PK-SLK-04) has 3.5m remaining.',
    time: '10m ago',
    type: 'alert',
    unread: true
  },
  {
    id: 2,
    title: 'POS Order Completed',
    message: 'Order #POS26/0030 ($185.00) paid via ABA PAY.',
    time: '25m ago',
    type: 'sale',
    unread: true
  },
  {
    id: 3,
    title: 'Inventory Adjustment',
    message: 'Added 50.00m Handwoven Royal Ikat Silk.',
    time: '2h ago',
    type: 'stock',
    unread: true
  }
])

const unreadCount = computed(() => notifications.value.filter(n => n.unread).length)

const markAllNotificationsRead = () => {
  notifications.value.forEach(n => { n.unread = false })
}

const selectLanguage = async (code: 'en' | 'km' | 'zh') => {
  await setLocale(code)
  isLangOpen.value = false
}

const handleLogout = async () => {
  isProfileOpen.value = false
  try {
    await logout()
    await router.replace('/auth/login')
  } catch {
    await useUiAlert().showAlert('Try signing out again.', 'Sign Out Failed', 'error')
  }
}

// Global click outside listener
const handleGlobalClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement | null
  if (target && typeof target.closest === 'function' && !target.closest('.header-dropdown-container')) {
    isNotificationOpen.value = false
    isLangOpen.value = false
    isProfileOpen.value = false
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('click', handleGlobalClick)
  }
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('click', handleGlobalClick)
  }
})

const localizedPageTitle = computed(() => {
  const path = route.path
  if (path === '/dashboard' || path === '/') return t('nav.dashboard')
  if (path.startsWith('/inventory')) return t('nav.inventory')
  if (path.startsWith('/categories')) return t('nav.categories')
  if (path.startsWith('/units')) return t('nav.units')
  if (path.startsWith('/colors')) return t('nav.colors')
  if (path.startsWith('/adjustments')) return t('nav.adjustments')
  if (path.startsWith('/sales')) return t('nav.sales')
  if (path.startsWith('/reports')) return t('nav.reports')
  if (path.startsWith('/users')) return t('nav.users')
  if (path.startsWith('/groups')) return t('nav.roles_groups')
  if (path.startsWith('/activity-logs')) return t('nav.activity_logs')
  return t('nav.dashboard')
})

const toggleColorMode = () => {
  colorMode.preference = colorMode.preference === 'dark' ? 'light' : 'dark'
}
</script>