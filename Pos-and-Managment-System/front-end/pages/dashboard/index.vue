<template>
  <div class="p-4 md:p-8 space-y-8 bg-[#F6F3EE] dark:bg-[#121013] text-stone-900 dark:text-stone-100 min-h-full">
    
    <!-- TOP SECTION: OVERVIEW TITLE & PERIOD FILTER -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 class="text-2xl md:text-3xl font-extrabold text-stone-900 dark:text-white tracking-tight">
          {{ $t('nav.dashboard') }} {{ $t('dashboard.overview') }}
        </h1>
        <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
          {{ $t('subtitles.dashboard') }}
        </p>
      </div>

      <!-- PERIOD SELECTOR PILL & OPEN POS -->
      <div class="flex items-center gap-2">
        <div class="relative dashboard-dropdown-container">
          <button
            type="button"
            @click.stop="isPeriodDropdownOpen = !isPeriodDropdownOpen"
            :class="isPeriodDropdownOpen ? 'border-[#C5A059] ring-2 ring-[#C5A059]/30' : ''"
            class="bg-white dark:bg-[#1C181C] text-stone-800 dark:text-stone-200 border border-stone-200/80 dark:border-stone-800 rounded-full pl-5 pr-4 py-2.5 text-xs md:text-sm font-bold shadow-xs hover:border-stone-400 dark:hover:border-stone-600 transition-all btn-press cursor-pointer flex items-center gap-2.5"
            aria-label="Select reporting period"
          >
            <span>{{ currentPeriodLabel }}</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="h-3.5 w-3.5 text-stone-400 transition-transform duration-200"
              :class="isPeriodDropdownOpen ? 'rotate-180 text-[#C5A059]' : ''"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2.5"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          <!-- Custom Animated Period Dropdown Menu -->
          <Transition name="dropdown-pop">
            <div
              v-if="isPeriodDropdownOpen"
              class="absolute right-0 mt-2 w-44 bg-white dark:bg-[#1C181C] border border-stone-200/90 dark:border-stone-800 rounded-2xl shadow-2xl z-50 p-1.5 text-stone-800 dark:text-stone-100 overflow-hidden"
            >
              <button
                v-for="opt in periodOptions"
                :key="opt.value"
                type="button"
                @click="selectedPeriod = opt.value; isPeriodDropdownOpen = false"
                :class="[
                  'w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition cursor-pointer',
                  selectedPeriod === opt.value
                    ? 'bg-[#7A1A24] text-white shadow-xs'
                    : 'hover:bg-stone-100 dark:hover:bg-stone-800/70 text-stone-700 dark:text-stone-200'
                ]"
              >
                <span>{{ opt.label }}</span>
                <span v-if="selectedPeriod === opt.value" class="text-[#E6C98A] text-xs font-black">✓</span>
              </button>
            </div>
          </Transition>
        </div>

        <NuxtLink
          to="/pos"
          class="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 bg-[#7A1A24] hover:bg-[#94222E] text-white rounded-full text-xs md:text-sm font-bold shadow-md hover:shadow-lg transition-all btn-press"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          <span>Open POS</span>
        </NuxtLink>
      </div>
    </div>

    <p v-if="periodStatus === 'error'" role="alert" class="text-sm text-rose-600 dark:text-rose-400">
      Dashboard totals could not be loaded.
    </p>

    <!-- STORE METRIC STAT CARDS -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 md:gap-6">
      
      <!-- CARD 1: ACTIVE SALES (NEW INVOICES ONLY) -->
      <NuxtLink
        to="/sales"
        data-testid="dashboard-active-sales"
        class="bg-white dark:bg-[#1C181C] p-6 rounded-3xl border border-stone-200/70 dark:border-stone-800/80 shadow-xs hover:shadow-xl hover:-translate-y-1.5 active:scale-[0.98] transition-all duration-300 group block relative overflow-hidden"
      >
        <div class="w-12 h-12 rounded-full bg-[#7A1A24]/10 dark:bg-[#7A1A24]/30 text-[#7A1A24] dark:text-[#E6C98A] flex items-center justify-center mb-5 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-xs">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>

        <p class="text-xs font-semibold text-stone-500 dark:text-stone-400 tracking-wide mb-1.5">
          Active Sales (NEW)
        </p>
        <p class="text-2xl md:text-3xl font-black text-stone-900 dark:text-white tracking-tight mb-3 tabular-nums font-mono">
          {{ periodReport ? formatUsd(periodReport.net_revenue) : '—' }}
        </p>

        <div class="flex items-center gap-1.5 text-xs font-bold text-[#7A1A24] dark:text-[#E6C98A]">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
          <span>Excludes RETURN invoices</span>
        </div>
      </NuxtLink>

      <!-- CARD 2: ACTUAL COLLECTIONS (ORIGINAL + EXCHANGE TOP-UPS) -->
      <NuxtLink
        to="/sales"
        data-testid="dashboard-actual-collections"
        class="bg-white dark:bg-[#1C181C] p-6 rounded-3xl border border-emerald-200/80 dark:border-emerald-900/60 shadow-xs hover:shadow-xl hover:-translate-y-1.5 active:scale-[0.98] transition-all duration-300 group block relative overflow-hidden"
      >
        <div class="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mb-5 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-xs">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
        </div>

        <p class="text-xs font-semibold text-stone-500 dark:text-stone-400 tracking-wide mb-1.5">
          Actual Collections
        </p>
        <p class="text-2xl md:text-3xl font-black text-emerald-700 dark:text-emerald-300 tracking-tight mb-2 tabular-nums font-mono">
          {{ periodReport ? formatUsd(periodReport.actual_collections_usd ?? periodReport.additional_payments_total ?? 0) : '—' }}
        </p>

        <div class="space-y-0.5 text-[11px] font-mono text-stone-600 dark:text-stone-300">
          <div data-testid="dashboard-exchange-topups">
            Exchange Top-Ups: <strong>{{ periodReport ? formatUsd(periodReport.exchange_topup_collections_usd ?? 0) : '—' }}</strong>
          </div>
          <div class="text-[10px] text-stone-500 dark:text-stone-400">
            USD {{ periodReport ? formatUsd(periodReport.settlement_summary?.usd_settled_total ?? 0) : '—' }} · KHR ៛{{ periodReport ? formatKhr(periodReport.settlement_summary?.khr_settled_total ?? 0) : '—' }}
          </div>
        </div>
      </NuxtLink>

      <!-- CARD 3: REAL ESTIMATED PROFIT & MARGIN (ADMIN / AUDITOR ONLY) -->
      <NuxtLink
        v-if="periodReport && periodReport.margin !== undefined"
        to="/sales"
        class="bg-white dark:bg-[#1C181C] p-6 rounded-3xl border border-stone-200/70 dark:border-stone-800/80 shadow-xs hover:shadow-xl hover:-translate-y-1.5 active:scale-[0.98] transition-all duration-300 group block relative overflow-hidden"
      >
        <div class="w-12 h-12 rounded-full bg-[#C5A059]/15 dark:bg-[#C5A059]/30 text-[#C5A059] dark:text-[#E6C98A] flex items-center justify-center mb-5 group-hover:scale-110 group-hover:-rotate-6 transition-all duration-300 shadow-xs">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        </div>

        <p class="text-xs font-semibold text-stone-500 dark:text-stone-400 capitalize tracking-wide mb-1.5">
          Gross Profit
        </p>
        <p class="text-2xl md:text-3xl font-black text-stone-900 dark:text-white tracking-tight mb-3 tabular-nums font-mono">
          {{ formatUsd(periodReport.margin) }}
        </p>

        <div class="flex items-center gap-1.5 text-xs font-bold text-stone-600 dark:text-stone-300">
          <span class="text-[#C5A059] font-mono font-bold tabular-nums">
            {{ `${periodReport.margin_percentage}%` }}
          </span>
          <span>Gross margin</span>
        </div>
      </NuxtLink>

      <!-- CARD 4: ACTIVE INVOICES -->
      <NuxtLink
        to="/sales"
        data-testid="dashboard-active-invoices"
        class="bg-white dark:bg-[#1C181C] p-6 rounded-3xl border border-stone-200/70 dark:border-stone-800/80 shadow-xs hover:shadow-xl hover:-translate-y-1.5 active:scale-[0.98] transition-all duration-300 group block relative overflow-hidden"
      >
        <div class="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 flex items-center justify-center mb-5 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-xs">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
        </div>

        <p class="text-xs font-semibold text-stone-500 dark:text-stone-400 tracking-wide mb-1.5">
          Active Invoices (NEW)
        </p>
        <p class="text-2xl md:text-3xl font-black text-stone-900 dark:text-white tracking-tight mb-3 tabular-nums font-mono">
          {{ totalInvoicesCount }}
        </p>

        <div class="flex items-center gap-1.5 text-xs font-bold text-stone-600 dark:text-stone-300">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{{ periodReport?.returned_invoices_count ? `${periodReport.returned_invoices_count} RETURN excluded` : 'Completed Orders' }}</span>
        </div>
      </NuxtLink>

      <!-- CARD 4: CATALOG PRODUCTS -->
      <NuxtLink
        to="/inventory"
        class="bg-white dark:bg-[#1C181C] p-6 rounded-3xl border border-stone-200/70 dark:border-stone-800/80 shadow-xs hover:shadow-xl hover:-translate-y-1.5 active:scale-[0.98] transition-all duration-300 group block relative overflow-hidden"
      >
        <div class="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center mb-5 group-hover:scale-110 group-hover:-rotate-6 transition-all duration-300 shadow-xs">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        </div>

        <p class="text-xs font-semibold text-stone-500 dark:text-stone-400 capitalize tracking-wide mb-1.5">
          Fabric & Product SKUs
        </p>
        <p class="text-2xl md:text-3xl font-black text-stone-900 dark:text-white tracking-tight mb-3 tabular-nums font-mono">
          {{ totalProductsCount }}
        </p>

        <div class="flex items-center gap-1.5 text-xs font-bold text-stone-600 dark:text-stone-300">
          <span class="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
          <span>Active SKU Catalog</span>
        </div>
      </NuxtLink>

    </div>

    <!-- MIDDLE SECTION: RECENT SALES TRANSACTIONS & STOCK REPLENISHMENT HEALTH -->
    <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
      
      <!-- LEFT WIDE CARD: RECENT SALES TRANSACTIONS -->
      <div class="xl:col-span-2 bg-white dark:bg-[#1C181C] rounded-3xl p-6 md:p-7 border border-stone-200/70 dark:border-stone-800/80 shadow-xs flex flex-col justify-between">
        
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h3 class="text-lg md:text-xl font-bold text-stone-900 dark:text-white tracking-tight">
              Recent Sales Transactions
            </h3>
            <p class="text-xs text-stone-400 mt-0.5">Real-time receipts and boutique customer orders</p>
          </div>

          <NuxtLink
            to="/sales"
            class="px-4 py-1.5 rounded-full bg-stone-100 dark:bg-stone-800/70 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 text-xs font-bold transition-all btn-press flex items-center gap-1"
          >
            <span>View All</span>
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </NuxtLink>
        </div>

        <div class="overflow-x-auto -mx-6 px-6">
          <div v-if="sales.length === 0" class="py-12 flex flex-col items-center justify-center text-center">
            <div class="w-14 h-14 rounded-full bg-[#7A1A24]/10 dark:bg-[#7A1A24]/20 flex items-center justify-center text-[#7A1A24] dark:text-[#E6C98A] mb-3 shadow-xs">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a2 2 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p class="text-sm font-bold text-stone-800 dark:text-stone-200">No Sales Transactions Recorded Yet</p>
            <p class="text-xs text-stone-400 mt-1 max-w-sm">Completed sales and orders made at the POS terminal will automatically appear here.</p>
            <NuxtLink
              to="/pos"
              class="mt-4 px-5 py-2 bg-[#7A1A24] hover:bg-[#94222E] text-white rounded-full text-xs font-bold shadow-md hover:shadow-lg transition-all btn-press inline-flex items-center gap-1.5"
            >
              <span>+ Make First Sale</span>
            </NuxtLink>
          </div>

          <table v-else class="w-full text-left border-collapse min-w-[620px]">
            <thead>
              <tr class="border-b border-stone-100 dark:border-stone-800/60 text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                <th class="pb-3.5 font-bold">Reference</th>
                <th class="pb-3.5 font-bold">Customer</th>
                <th class="pb-3.5 font-bold">Date & Time</th>
                <th class="pb-3.5 font-bold">Status</th>
                <th class="pb-3.5 font-bold text-right">Total</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stone-100/80 dark:divide-stone-800/50 text-xs md:text-sm">
              <tr
                v-for="sale in recentSales"
                :key="sale.id"
                class="hover:bg-stone-50/70 dark:hover:bg-stone-800/30 transition-colors group cursor-pointer"
                @click="navigateTo('/sales')"
              >
                <td class="py-4 pr-4 font-mono font-bold text-[#7A1A24] dark:text-[#E6C98A]">
                  {{ sale.reference_no }}
                </td>

                <td class="py-4 pr-4 font-semibold text-stone-800 dark:text-stone-200">
                  {{ sale.customer_name || 'Walk-in Customer' }}
                </td>

                <td class="py-4 pr-4 text-stone-500 dark:text-stone-400 whitespace-nowrap">
                  <span>{{ sale.date }}</span>
                  <span v-if="sale.time" class="text-[11px] ml-1 text-stone-400 font-mono">({{ sale.time }})</span>
                </td>

                <td class="py-4 pr-4 whitespace-nowrap">
                  <span
                    :class="[
                      'inline-block px-3 py-1 rounded-full text-xs font-bold capitalize text-center shadow-2xs',
                      sale.sale_status === 'Completed' || sale.sale_status === 'Handed Over'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50'
                        : 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/50'
                    ]"
                  >
                    {{ sale.sale_status || 'Completed' }}
                  </span>
                </td>

                <td class="py-4 text-right font-bold text-stone-900 dark:text-white whitespace-nowrap font-mono tabular-nums">
                  ${{ (Number(sale.grand_total ?? sale.total) || 0).toFixed(2) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pt-4 border-t border-stone-100 dark:border-stone-800/60 flex justify-between items-center text-xs">
          <span class="text-stone-400 font-medium">Boutique POS Records</span>
          <NuxtLink
            to="/sales"
            class="text-[#7A1A24] dark:text-[#C5A059] font-bold hover:underline flex items-center gap-1 btn-press"
          >
            <span>View Full Sales History</span>
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </NuxtLink>
        </div>
      </div>

      <!-- RIGHT CARD: HIGH-DENSITY INVENTORY REPLENISHMENT HEALTH -->
      <div class="bg-white dark:bg-[#1C181C] rounded-3xl p-6 md:p-7 border border-stone-200/70 dark:border-stone-800/80 shadow-xs flex flex-col justify-between">
        
        <div class="flex justify-between items-center mb-4">
          <div>
            <h3 class="text-lg md:text-xl font-bold text-stone-900 dark:text-white tracking-tight">
              Inventory Health
            </h3>
            <p class="text-xs text-stone-400 mt-0.5">Catalog replenishment & stock status</p>
          </div>
          <span 
            :class="lowStockProducts.length === 0 ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'"
            class="px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 font-mono"
          >
            <span class="w-1.5 h-1.5 rounded-full" :class="lowStockProducts.length === 0 ? 'bg-emerald-500' : 'bg-rose-500'"></span>
            {{ stockHealthPercent }}% Optimal
          </span>
        </div>

        <!-- Inventory Replenishment Progress & Quick Breakdown -->
        <div class="space-y-4 my-2">
          <!-- Summary Bar -->
          <div class="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200/60 dark:border-stone-800 space-y-2">
            <div class="flex justify-between text-xs font-bold">
              <span class="text-stone-600 dark:text-stone-400">Optimal Stock Ratio</span>
              <span class="font-mono text-[#7A1A24] dark:text-[#E6C98A]">{{ stockProducts.length - lowStockProducts.length }} / {{ stockProducts.length }} SKUs</span>
            </div>
            <div class="w-full bg-stone-200 dark:bg-stone-800 h-2 rounded-full overflow-hidden flex">
              <div 
                class="bg-emerald-500 transition-all duration-500" 
                :style="{ width: `${stockHealthPercent}%` }"
              ></div>
              <div 
                class="bg-rose-500 transition-all duration-500" 
                :style="{ width: `${100 - stockHealthPercent}%` }"
              ></div>
            </div>
          </div>

          <!-- Replenishment Critical List (Top 3 Needing Action) -->
          <div class="space-y-2">
            <div class="text-[11px] font-bold uppercase tracking-wider text-stone-400">Priority Replenishment</div>
            <div v-if="lowStockProducts.length === 0" class="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 text-center text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
              ✓ All silk bolts and accessories are above minimum threshold.
            </div>
            <div 
              v-else 
              v-for="item in lowStockProducts.slice(0, 3)" 
              :key="'health-'+item.id"
              class="p-2.5 rounded-xl border border-rose-200/60 dark:border-rose-900/40 bg-rose-50/40 dark:bg-rose-950/20 flex items-center justify-between text-xs"
            >
              <div class="min-w-0 pr-2">
                <p class="font-bold text-stone-900 dark:text-stone-100 truncate">{{ item.name }}</p>
                <p class="text-[10px] text-stone-400 font-mono">{{ item.code }}</p>
              </div>
              <div class="text-right shrink-0">
                <span class="font-bold font-mono text-rose-600 dark:text-rose-400">{{ item.stock }} {{ item.unit }}</span>
                <span class="block text-[9px] text-stone-400 font-mono">Alert: {{ item.alert_quantity }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 4 Metrics Breakdown -->
        <div class="grid grid-cols-4 gap-2 pt-4 border-t border-stone-100 dark:border-stone-800/60 text-center">
          <div>
            <p class="text-base font-black text-stone-800 dark:text-white font-mono tabular-nums">{{ totalProductsCount }}</p>
            <p class="text-[10px] font-semibold text-stone-400 uppercase">Catalog</p>
          </div>
          <div>
            <p class="text-base font-black text-emerald-500 font-mono tabular-nums">{{ stockProducts.length - lowStockProducts.length }}</p>
            <p class="text-[10px] font-semibold text-stone-400 uppercase">Optimal</p>
          </div>
          <div>
            <p class="text-base font-black text-rose-500 font-mono tabular-nums">{{ lowStockProducts.length }}</p>
            <p class="text-[10px] font-semibold text-stone-400 uppercase">Alerts</p>
          </div>
          <div>
            <p class="text-base font-black text-[#C5A059] font-mono tabular-nums">{{ totalInvoicesCount }}</p>
            <p class="text-[10px] font-semibold text-stone-400 uppercase">Sales</p>
          </div>
        </div>

      </div>

    </div>

    <!-- LOWER SECTION: ANALYTICAL SALES REVENUE CHART & LOW STOCK ALERTS -->
    <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
      
      <!-- SALES REVENUE CHART -->
      <div class="xl:col-span-2 bg-white dark:bg-[#1C181C] rounded-3xl p-6 md:p-7 border border-stone-200/70 dark:border-stone-800/80 shadow-xs flex flex-col">
        <div class="flex justify-between items-center mb-6">
          <div>
            <h3 class="text-lg md:text-xl font-bold text-stone-900 dark:text-white tracking-tight">
              Net Sales, Last 7 Days
            </h3>
          </div>
        </div>

        <div class="grow relative h-72 w-full">
          <ClientOnly>
            <Line v-if="weekStatus === 'success'" :data="chartData" :options="chartOptions" />
            <p v-else-if="weekStatus === 'error'" role="alert" class="text-sm text-rose-600 dark:text-rose-400">
              Weekly net sales could not be loaded.
            </p>
          </ClientOnly>
        </div>
      </div>

      <!-- LOW STOCK ALERTS CARD -->
      <div class="bg-white dark:bg-[#1C181C] rounded-3xl p-6 md:p-7 border border-stone-200/70 dark:border-stone-800/80 shadow-xs flex flex-col justify-between">
        <div class="flex justify-between items-center mb-5">
          <div>
            <h3 class="text-lg md:text-xl font-bold text-stone-900 dark:text-white tracking-tight">
              Low Stock Alerts
            </h3>
            <p class="text-xs text-stone-400 mt-0.5">Items needing replenishment</p>
          </div>
          <span class="bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 px-3 py-1 rounded-full text-xs font-bold font-mono">
            {{ lowStockProducts.length }} Items
          </span>
        </div>

        <div v-if="lowStockProducts.length === 0" class="grow flex flex-col items-center justify-center p-6 text-center text-stone-400">
          <div class="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 mb-2">
            <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p class="text-sm font-bold text-stone-800 dark:text-stone-200">Stock Levels Optimal</p>
          <p class="text-xs text-stone-400 mt-0.5">All fabrics and boutique inventory are well stocked.</p>
        </div>

        <div v-else class="grow overflow-y-auto space-y-3 pr-1 max-h-72">
          <div
            v-for="item in lowStockProducts"
            :key="item.id"
            class="flex justify-between items-center p-3 rounded-2xl border border-rose-100 dark:border-rose-950/40 bg-rose-50/40 dark:bg-rose-950/20 hover:scale-[1.01] transition-transform"
          >
            <div class="flex items-center gap-3">
              <div
                class="w-10 h-10 rounded-xl border border-stone-200/60 dark:border-stone-700 flex items-center justify-center shrink-0 shadow-2xs"
                :style="{ backgroundColor: item.colorCode ? `${item.colorCode}22` : '#FAF7F2' }"
              >
                <span class="w-3.5 h-3.5 rounded-full border border-black/10 shadow-2xs" :style="{ backgroundColor: item.colorCode || '#C5A059' }"></span>
              </div>
              <div>
                <p class="text-xs font-bold text-stone-900 dark:text-stone-100 truncate max-w-[140px]">{{ item.name }}</p>
                <p class="text-[10px] text-stone-400 font-mono">{{ item.code }}</p>
              </div>
            </div>
            <div class="text-right">
              <p class="text-xs text-rose-600 dark:text-rose-400 font-black font-mono">{{ item.stock }} {{ item.unit }}</p>
              <p class="text-[10px] text-stone-400 font-mono">Min: {{ item.alert_quantity }}</p>
            </div>
          </div>
        </div>

        <NuxtLink
          to="/inventory"
          class="block text-center w-full mt-4 py-2.5 rounded-2xl bg-stone-100 dark:bg-stone-800 hover:bg-[#7A1A24] hover:text-white text-stone-700 dark:text-stone-200 font-bold transition text-xs btn-press"
        >
          Manage Inventory Stock
        </NuxtLink>
      </div>

    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import Decimal from 'decimal.js'
import { useApi } from '~/composables/useApi'
import { usePosState } from '~/composables/usePosState'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
  Filler
} from 'chart.js'
import { Line } from 'vue-chartjs'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  ChartTooltip,
  Legend,
  Filler
)

const { t } = useI18n()

const selectedPeriod = ref('today')
const isPeriodDropdownOpen = ref(false)

const periodOptions = computed(() => [
  { value: 'today', label: t('dashboard.period_today') },
  { value: '7days', label: t('dashboard.period_week') },
  { value: '30days', label: t('dashboard.period_month') },
  { value: 'year', label: t('dashboard.period_year') }
])

const currentPeriodLabel = computed(() => {
  return periodOptions.value.find(o => o.value === selectedPeriod.value)?.label || t('dashboard.period_today')
})

const handlePeriodClickOutside = (e) => {
  const target = e && e.target
  if (target && typeof target.closest === 'function' && !target.closest('.dashboard-dropdown-container')) {
    isPeriodDropdownOpen.value = false
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('click', handlePeriodClickOutside)
  }
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('click', handlePeriodClickOutside)
  }
})

const { products, sales } = usePosState()
const api = useApi()

const businessDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Phnom_Penh' })
const today = businessDate.format(new Date())
const priorDay = (days) => {
  const date = new Date(`${today}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() - days)
  return date.toISOString().slice(0, 10)
}
const periodStart = computed(() => ({
  today,
  '7days': priorDay(6),
  '30days': priorDay(29),
  year: `${today.slice(0, 4)}-01-01`
})[selectedPeriod.value])
const week = Array.from({ length: 7 }, (_, index) => priorDay(6 - index))
const fetchDashboard = (from) => {
  const query = new URLSearchParams({ from, to: today })
  return api.get(`/reports/dashboard?${query}`)
}
const { data: periodData, status: periodStatus } = useLazyAsyncData(
  'dashboard-period',
  () => fetchDashboard(periodStart.value),
  { server: false, watch: [periodStart] }
)
const { data: weekReport, status: weekStatus } = useLazyAsyncData(
  'dashboard-week',
  () => fetchDashboard(week[0]),
  { server: false }
)
const periodReport = computed(() => periodStatus.value === 'success' ? periodData.value : null)
const formatUsd = (amount) => `$${Number(amount).toFixed(2)}`
const formatKhr = (amount) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(Number(amount) || 0))

const totalInvoicesCount = computed(() => periodReport.value?.sales_count ?? '—')
const totalProductsCount = computed(() => products.value.length)
const stockProducts = computed(() => products.value.filter(product => !product.is_service))
const lowStockProducts = computed(() => stockProducts.value.filter(product =>
  new Decimal(product.stock).lte(product.alert_quantity ?? 0)
))
const recentSales = computed(() => sales.value.slice(0, 5))
const weeklyRevenue = computed(() => {
  const totals = new Map(weekReport.value?.daily_sales.map(day => [day.date, day.net_revenue]))
  return week.map(day => totals.get(day) ?? 0)
})

// Dynamic Stock Health Percentage
const stockHealthPercent = computed(() => {
  if (!stockProducts.value.length) return 0
  const optimalCount = stockProducts.value.length - lowStockProducts.value.length
  return Math.round((optimalCount / stockProducts.value.length) * 100)
})

// Chart.js Configuration with Theme Red & Gold
const chartData = computed(() => ({
  labels: week.map(day => day.slice(5)),
  datasets: [
    {
      label: 'Store Sales ($)',
      backgroundColor: (context) => {
        const chart = context.chart
        const { ctx, chartArea } = chart
        if (!chartArea) return 'rgba(122, 26, 36, 0.2)'
        const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom)
        gradient.addColorStop(0, 'rgba(122, 26, 36, 0.35)')
        gradient.addColorStop(1, 'rgba(122, 26, 36, 0.0)')
        return gradient
      },
      borderColor: '#7A1A24',
      borderWidth: 2.5,
      pointBackgroundColor: '#FFFFFF',
      pointBorderColor: '#7A1A24',
      pointBorderWidth: 2,
      pointRadius: 4,
      pointHoverRadius: 6,
      fill: true,
      tension: 0.4,
      data: weeklyRevenue.value
    }
  ]
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: false
    },
    tooltip: {
      backgroundColor: '#1C181C',
      titleColor: '#E6C98A',
      bodyColor: '#FFFFFF',
      padding: 12,
      borderColor: '#3E0B11',
      borderWidth: 1,
      displayColors: false,
      callbacks: {
        label: (context) => ` Revenue: $${context.parsed.y.toLocaleString()}`
      }
    }
  },
  scales: {
    x: {
      grid: {
        display: false
      },
      ticks: {
        color: '#A8A29E',
        font: {
          family: 'Plus Jakarta Sans',
          size: 11
        }
      }
    },
    y: {
      grid: {
        color: 'rgba(168, 162, 158, 0.1)'
      },
      ticks: {
        color: '#A8A29E',
        font: {
          family: 'JetBrains Mono',
          size: 11
        },
        callback: (val) => `$${val}`
      }
    }
  }
}
</script>
