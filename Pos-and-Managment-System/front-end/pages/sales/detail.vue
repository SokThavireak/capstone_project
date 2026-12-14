<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200 overflow-y-auto">
    <!-- Header -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 pb-4 border-b border-stone-200/80 dark:border-stone-800 gap-4 print:hidden">
      <div class="flex items-center gap-3">
        <NuxtLink 
          to="/sales" 
          class="w-9 h-9 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-[#8B263E] hover:border-[#8B263E]/40 transition shadow-sm cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </NuxtLink>
        <div>
          <h1 class="text-xl md:text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            Invoice #{{ sale?.reference_no || (loadingSale ? 'Loading?' : loadError || 'Not found') }}
          </h1>
          <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Date: {{ sale?.date || '-' }} | Time: {{ sale?.time || '-' }}
          </p>
        </div>
      </div>
      <div v-if="sale" class="flex flex-wrap items-center gap-2 md:gap-3 w-full md:w-auto">
        <!-- View Mode Switcher -->
        <div class="flex bg-stone-200/60 dark:bg-stone-800/80 p-0.5 rounded-xl text-xs font-medium">
          <button 
            type="button" 
            @click="activeViewTab = 'a5'"
            :class="activeViewTab === 'a5' ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs font-bold' : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'"
            class="px-3 py-1.5 rounded-lg transition cursor-pointer"
          >
            A5 Invoice
          </button>
          <button 
            type="button" 
            @click="activeViewTab = 'breakdown'"
            :class="activeViewTab === 'breakdown' ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs font-bold' : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'"
            class="px-3 py-1.5 rounded-lg transition cursor-pointer"
          >
            Breakdown
          </button>
        </div>

        <button 
          @click="triggerPrint" 
          class="flex-1 md:flex-none bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-800 px-4 py-2 rounded-xl font-medium shadow-sm hover:bg-stone-50 dark:hover:bg-stone-800 transition whitespace-nowrap cursor-pointer flex items-center justify-center gap-2 text-xs"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-[#C5A059]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          <span>{{ $t('actions.print') }}</span>
        </button>
        <button
          v-if="canManageSales && sale.invoice_status !== 'RETURN' && !(sale.returned_total > 0)"
          @click="openExchangeModal"
          class="flex-1 md:flex-none bg-[#8B263E] hover:bg-[#721F32] text-white px-4 py-2 rounded-xl font-medium shadow-sm transition whitespace-nowrap text-xs cursor-pointer"
        >
          Exchange Items
        </button>
      </div>
    </div>

    <!-- MAIN ON-SCREEN CONTENT (PRINT HIDDEN) -->
    <div v-if="sale" class="print:hidden space-y-6">
      
      <!-- TAB 1: A5 PAPER INVOICE PREVIEW -->
      <div v-if="activeViewTab === 'a5'" class="flex justify-center p-2 md:p-6 bg-stone-200/50 dark:bg-black/40 rounded-3xl border border-stone-200/80 dark:border-stone-800/80 overflow-x-auto shadow-inner">
        <div class="shadow-2xl rounded-2xl overflow-hidden border border-stone-300 dark:border-stone-700 bg-white">
          <InvoiceA5Invoice 
            :invoice-data="sale" 
          />
        </div>
      </div>

      <!-- TAB 2: DETAILED SYSTEM BREAKDOWN -->
      <div v-else class="space-y-6">
        <!-- Boutique Official Header -->
        <div class="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200/70 dark:border-stone-800/80 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 class="font-bold text-xl text-[#8B263E] dark:text-[#E6C98A] tracking-wider uppercase">{{ storeNameEn }}</h2>
            <p class="text-xs text-[#C5A059] font-medium mt-0.5">{{ storeNameKm }}</p>
            <p class="text-xs text-stone-500 mt-1">{{ storeAddress }} | Tel: {{ storePhone }}</p>
          </div>
          <div class="text-left sm:text-right">
            <div class="text-xs font-mono uppercase text-stone-400 font-medium">Official Invoice</div>
            <div class="text-lg font-mono font-bold text-stone-900 dark:text-stone-100">#{{ sale.reference_no }}</div>
            <div class="text-xs text-stone-500">{{ sale.date }} {{ sale.time || '' }}</div>
          </div>
        </div>

        <!-- Status Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white dark:bg-stone-900 p-4 rounded-2xl shadow-sm border border-stone-200/70 dark:border-stone-800/80 flex flex-col">
            <span class="text-xs font-medium text-stone-400 uppercase mb-1">Invoice Status</span>
            <span :class="sale.invoice_status === 'RETURN' ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'" class="text-base font-bold uppercase">
              {{ sale.invoice_status || 'NEW' }}
            </span>
            <NuxtLink v-if="sale.replaced_by_sale_id" :to="'/sales/detail?id=' + sale.replaced_by_sale_id" class="text-[11px] text-[#8B263E] dark:text-[#E6C98A] underline mt-0.5">
              Replaced by Invoice #{{ sale.replaced_by_sale_id }}
            </NuxtLink>
            <NuxtLink v-else-if="sale.replaces_sale_id" :to="'/sales/detail?id=' + sale.replaces_sale_id" class="text-[11px] text-stone-500 underline mt-0.5">
              Replaces Invoice #{{ sale.replaces_sale_id }}
            </NuxtLink>
          </div>
          <div class="bg-white dark:bg-stone-900 p-4 rounded-2xl shadow-sm border border-stone-200/70 dark:border-stone-800/80 flex flex-col">
            <span class="text-xs font-medium text-stone-400 uppercase mb-1">{{ $t('table.payment') }}</span>
            <span class="text-base font-bold text-[#C5A059]">{{ sale.payment_status || 'Paid' }}</span>
          </div>
          <div class="bg-white dark:bg-stone-900 p-4 rounded-2xl shadow-sm border border-stone-200/70 dark:border-stone-800/80 flex flex-col">
            <span class="text-xs font-medium text-stone-400 uppercase mb-1">{{ $t('table.cashier') }}</span>
            <span class="text-base font-bold text-stone-800 dark:text-stone-200">{{ sale.created_by || 'SEANG Kimpheng' }}</span>
          </div>
          <div class="bg-white dark:bg-stone-900 p-4 rounded-2xl shadow-sm border border-stone-200/70 dark:border-stone-800/80 flex flex-col">
            <span class="text-xs font-medium text-stone-400 uppercase mb-1">{{ $t('table.customer') }}</span>
            <span class="text-base font-bold text-stone-800 dark:text-stone-200">{{ sale.customer_name || 'General Customer' }}</span>
            <span v-if="sale.customer_phone" class="text-xs text-stone-400 mt-0.5 font-mono">{{ sale.customer_phone }}</span>
          </div>
        </div>

        <!-- Items Table -->
        <div class="bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-200/70 dark:border-stone-800/80 overflow-hidden">
          <div class="p-4 border-b border-stone-200/80 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/60">
            <h2 class="text-sm font-semibold uppercase tracking-wider text-stone-900 dark:text-stone-100">Purchased Items</h2>
          </div>
          <div class="overflow-x-auto w-full">
            <table class="w-full text-left border-collapse whitespace-nowrap min-w-max">
              <thead class="bg-stone-50/80 dark:bg-stone-900/90 text-stone-500 dark:text-stone-400 text-xs uppercase font-semibold border-b border-stone-200/80 dark:border-stone-800">
                <tr>
                  <th class="p-4">{{ $t('table.product_name') }}</th>
                  <th class="p-4">{{ $t('table.price') }}</th>
                  <th class="p-4 text-center">{{ $t('table.quantity') }}</th>
                  <th class="p-4 text-center">Returned</th>
                  <th class="p-4 text-right">{{ $t('table.grand_total') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-stone-100 dark:divide-stone-800/60 text-sm">
                <tr v-for="item in sale.items" :key="item.id" class="hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                  <td class="p-4">
                    <div class="font-medium text-stone-900 dark:text-stone-100">{{ item.name }}</div>
                    <div class="text-xs text-stone-400 font-mono" v-if="item.product_code">{{ item.product_code }}</div>
                  </td>
                  <td class="p-4 font-mono">${{ item.price.toFixed(2) }}</td>
                  <td class="p-4 font-mono text-center">{{ item.quantity }} {{ item.unit }}</td>
                  <td class="p-4 font-mono text-center">
                    <span v-if="item.returned_quantity" class="text-rose-500 font-semibold">{{ item.returned_quantity }} {{ item.unit }}</span>
                    <span v-else class="text-stone-400">-</span>
                  </td>
                  <td class="p-4 font-mono text-right font-medium">
                    ${{ Number(item.net_line_total ?? 0).toFixed(2) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Totals & Barcode -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200/70 dark:border-stone-800/80 shadow-sm flex flex-col justify-center items-center text-center">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-3">Verification Barcode</h3>
            <Barcode128 
              :value="sale.reference_no" 
              :height="40" 
              svg-width="200px" 
              :show-text="true" 
            />
          </div>

          <div class="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200/70 dark:border-stone-800/80 shadow-sm space-y-3">
            <div class="flex justify-between text-sm text-stone-500">
              <span>Subtotal</span>
              <span class="font-mono text-stone-900 dark:text-stone-100">${{ (sale.subtotal || sale.total || 0).toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-sm text-stone-500" v-if="sale.itemDiscounts > 0">
              <span>Item Discounts</span>
              <span class="font-mono text-rose-500">-${{ sale.itemDiscounts.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-sm text-stone-500" v-if="orderDiscount > 0">
              <span>Order Discount</span>
              <span class="font-mono text-rose-500">-${{ orderDiscount.toFixed(2) }}</span>
            </div>
            <div class="pt-3 border-t border-stone-200/80 dark:border-stone-800 flex justify-between items-baseline">
              <span class="font-bold text-stone-900 dark:text-stone-100">Total USD</span>
              <span class="font-mono text-2xl font-bold text-[#8B263E] dark:text-[#E6C98A]">${{ (sale.total || sale.grand_total || 0).toFixed(2) }}</span>
            </div>
            <div class="flex justify-between text-xs text-stone-500 font-mono">
              <span>Total KHR</span>
              <span>៛{{ (sale.totalKHR ?? 0).toLocaleString() }}</span>
            </div>
            <div v-if="sale.replaces_sale_id" class="pt-2 border-t border-stone-200/60 dark:border-stone-800 space-y-1 text-xs font-mono">
              <div class="flex justify-between text-stone-500">
                <span>Transferred Original Payment</span>
                <span>${{ Number(sale.transferred_payment_usd || 0).toFixed(2) }}</span>
              </div>
              <div class="flex justify-between text-emerald-700 dark:text-emerald-400 font-bold">
                <span>Additional Payment Collected</span>
                <span>${{ Number(sale.additional_payment_usd || 0).toFixed(2) }}</span>
              </div>
            </div>
          </div>

          <!-- Refund Approval Requests -->
          <div v-if="refundRequests.length > 0" class="p-5 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200/70 dark:border-stone-800/80 shadow-sm space-y-3">
            <h4 class="text-xs font-semibold uppercase tracking-wider text-stone-500">Refund Requests</h4>
            <div v-for="req in refundRequests" :key="req.id" class="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/70 dark:border-stone-700/60 space-y-2 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono font-bold text-stone-900 dark:text-stone-100">
                  #{{ req.id }} ·
                  <template v-if="req.payout_currency === 'KHR'">៛{{ Number(req.authorized_payout_amount || 0).toLocaleString() }} (USD ${{ Number(req.authorized_amount || 0).toFixed(2) }})</template>
                  <template v-else>${{ Number(req.authorized_amount || 0).toFixed(2) }}</template>
                </span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase" :class="req.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : req.status === 'PENDING_APPROVAL' || req.status === 'STALE' ? 'bg-amber-100 text-amber-800' : req.status === 'COMPLETED' ? 'bg-sky-100 text-sky-800' : 'bg-rose-100 text-rose-800'">
                  {{ req.status }}
                </span>
              </div>
              <p class="text-stone-500">
                {{ req.reason || 'Customer return' }}
                <span v-if="req.payout_currency === 'KHR' && Number(req.refund_rounding_adjustment || 0) !== 0" class="font-mono text-[11px] text-amber-700 dark:text-amber-400 ml-1">
                  (Rounding adj: {{ Number(req.refund_rounding_adjustment) > 0 ? '+' : '' }}{{ Number(req.refund_rounding_adjustment) }} KHR)
                </span>
              </p>
              <div class="flex flex-wrap gap-2 pt-1">
                <button
                  v-if="isAdmin && (req.status === 'PENDING_APPROVAL' || req.status === 'STALE')"
                  type="button"
                  @click="handleApproveRefund(req)"
                  :disabled="submittingReturn"
                  class="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  {{ req.status === 'STALE' ? 'Reauthorize Refund' : 'Approve Refund' }}
                </button>
                <button
                  v-if="isAdmin && (req.status === 'PENDING_APPROVAL' || req.status === 'STALE')"
                  type="button"
                  @click="handleRejectRefund(req)"
                  :disabled="submittingReturn"
                  class="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  Reject
                </button>
                <button
                  v-if="canManageSales && req.status === 'APPROVED'"
                  type="button"
                  @click="handleExecuteRefund(req)"
                  :disabled="submittingReturn"
                  class="px-3 py-1.5 rounded-xl bg-[#8B263E] hover:bg-[#721F32] text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  Execute Approved Refund
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>

    <!-- NOT FOUND -->
    <div v-else class="flex-grow flex items-center justify-center p-8 print:hidden">
      <CommonEntityNotFound
        entity-name="Sale Invoice"
        back-path="/sales"
        back-label="Return to Sales List"
      />
    </div>

    <!-- DEDICATED PRINT CONTAINER (ALWAYS A5 INVOICE ON PRINT) -->
    <div v-if="sale" class="hidden print:block bg-white text-black">
      <InvoiceA5Invoice 
        :invoice-data="sale" 
      />
    </div>

    <!-- Item Return & Exchange Modal (Cashier Direct Authorization, No Cash Refunds) -->
    <div v-if="showExchangeModal && sale" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 print:hidden">
      <div class="bg-white dark:bg-stone-900 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden p-6 border border-stone-200 dark:border-stone-800 animate-fade-in max-h-[90vh] flex flex-col">
        <div class="flex justify-between items-center border-b border-stone-200 dark:border-stone-800 pb-3 mb-4">
          <div>
            <h3 class="text-lg font-bold text-stone-900 dark:text-stone-100">Item Return & Exchange</h3>
            <p class="text-xs text-stone-500 font-mono">
              Original Invoice: {{ sale.reference_no }} · Value: ${{ Number(sale.amount_paid ?? sale.total ?? 0).toFixed(2) }} (No cash refunds)
            </p>
          </div>
          <button @click="showExchangeModal = false" :disabled="submittingExchange" class="text-stone-400 hover:text-stone-600 dark:hover:text-white text-lg cursor-pointer">✕</button>
        </div>

        <div class="space-y-4 overflow-y-auto pr-1 grow">
          <div class="flex gap-2">
            <select
              v-model.number="selectedExchangeProductId"
              class="flex-1 px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs"
            >
              <option :value="null" disabled>Select replacement product…</option>
              <option v-for="p in products" :key="p.id" :value="p.id">
                {{ p.name }} ({{ p.code }}) — ${{ Number(p.price).toFixed(2) }}/{{ p.unit }} (Stock: {{ p.stock }})
              </option>
            </select>
            <button
              type="button"
              @click="addExchangeItem"
              :disabled="!selectedExchangeProductId"
              class="px-4 py-2 rounded-xl bg-stone-900 dark:bg-stone-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              Add Item
            </button>
          </div>

          <div v-if="exchangeItems.length" class="space-y-2">
            <div
              v-for="(item, idx) in exchangeItems"
              :key="item.product_id"
              class="p-3 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 flex items-center justify-between gap-3"
            >
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold truncate">{{ item.name }}</p>
                <p class="text-xs text-stone-500 font-mono">${{ Number(item.price).toFixed(2) }} / {{ item.unit }}</p>
              </div>
              <input
                v-model.number="item.quantity"
                type="number"
                step="any"
                min="0.0001"
                class="w-20 p-1.5 border border-stone-300 dark:border-stone-700 rounded-xl text-center font-mono text-sm bg-white dark:bg-stone-900"
              />
              <button type="button" @click="exchangeItems.splice(idx, 1)" class="text-xs text-rose-600 font-semibold cursor-pointer">Remove</button>
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-stone-500 mb-1">Exchange Reason</label>
            <input
              v-model="exchangeReason"
              type="text"
              placeholder="e.g., Size / color exchange"
              class="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs"
            />
          </div>

          <div class="bg-stone-50 dark:bg-stone-950/60 p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800 space-y-2 text-xs font-mono">
            <div class="flex justify-between">
              <span class="text-stone-500">Original Invoice Value (Transferred):</span>
              <span>${{ exchangeOriginalValue.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-stone-500">Replacement Invoice Value:</span>
              <span class="font-bold">${{ exchangeReplacementTotals.total.toFixed(2) }}</span>
            </div>
            <div v-if="exchangeBelowOriginal" class="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-sans font-semibold">
              Replacement value must be equal to or greater than ${{ exchangeOriginalValue.toFixed(2) }}. Cash refunds are not permitted.
            </div>
            <div v-else class="flex justify-between items-baseline pt-2 border-t border-stone-200 dark:border-stone-800">
              <span class="font-sans font-bold text-stone-800 dark:text-stone-200">Additional Payment Due:</span>
              <span class="text-lg font-bold text-[#8B263E] dark:text-[#E6C98A]">
                ${{ exchangeAdditionalDue.toFixed(2) }} (៛{{ exchangeAdditionalDueKHR.toLocaleString() }})
              </span>
            </div>
          </div>

          <div v-if="!exchangeBelowOriginal && exchangeAdditionalDue > 0" class="space-y-3 p-3 rounded-2xl border border-stone-200 dark:border-stone-800">
            <div class="flex gap-2 text-xs">
              <button type="button" @click="exchangePaymentMethod = 'cash'" :class="exchangePaymentMethod === 'cash' ? 'bg-[#8B263E] text-white' : 'bg-stone-100 dark:bg-stone-800'" class="flex-1 py-2 rounded-xl font-semibold cursor-pointer">Cash Difference</button>
              <button type="button" @click="exchangePaymentMethod = 'khqr'" :class="exchangePaymentMethod === 'khqr' ? 'bg-[#8B263E] text-white' : 'bg-stone-100 dark:bg-stone-800'" class="flex-1 py-2 rounded-xl font-semibold cursor-pointer">KHQR Difference</button>
            </div>
            <div v-if="exchangePaymentMethod === 'cash'" class="grid grid-cols-2 gap-2">
              <input v-model.number="exchangeTenderUSD" type="number" step="0.01" min="0" placeholder="Additional USD" class="px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-mono" />
              <input v-model.number="exchangeTenderKHR" type="number" step="100" min="0" placeholder="Additional KHR (×100)" class="px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-mono" />
            </div>
            <label v-else class="flex items-center gap-2 text-xs">
              <input v-model="exchangeKhqrConfirmed" type="checkbox" />
              I confirmed receipt of ${{ exchangeAdditionalDue.toFixed(2) }} via KHQR
            </label>
          </div>
        </div>

        <div class="flex gap-3 justify-end pt-4 mt-4 border-t border-stone-200 dark:border-stone-800">
          <button @click="showExchangeModal = false" :disabled="submittingExchange" class="px-4 py-2 text-stone-600 dark:text-stone-400 font-medium hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl transition text-xs cursor-pointer">
            {{ $t('actions.cancel') }}
          </button>
          <button
            @click="submitExchange"
            :disabled="submittingExchange || !canSubmitExchange"
            class="px-5 py-2 bg-[#8B263E] hover:bg-[#721F32] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-medium shadow-sm transition text-xs cursor-pointer"
          >
            Confirm Exchange
          </button>
        </div>
      </div>
    </div>

    <!-- Partial Return Modal -->
    <div v-if="showReturnModal && sale" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 print:hidden">
      <div class="bg-white dark:bg-stone-900 rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden p-6 border border-stone-200 dark:border-stone-800 animate-fade-in">
        <div class="flex justify-between items-center border-b border-stone-200 dark:border-stone-800 pb-3 mb-4">
          <div>
            <h3 class="text-lg font-bold text-stone-900 dark:text-stone-100">{{ $t('actions.process_return') }}</h3>
            <p class="text-xs text-stone-500 font-mono">Invoice: {{ sale.reference_no }}</p>
          </div>
          <button @click="showReturnModal = false" :disabled="submittingReturn" class="text-stone-400 hover:text-stone-600 dark:hover:text-white text-lg cursor-pointer">✕</button>
        </div>

        <div class="space-y-3 max-h-64 overflow-y-auto pr-1 mb-4">
          <div 
            v-for="item in returnItemsState" 
            :key="item.id" 
            class="p-3 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 flex items-center justify-between gap-4"
          >
            <div class="flex-1 min-w-0">
              <p class="text-sm font-semibold truncate text-stone-900 dark:text-stone-100">{{ item.name }}</p>
              <p class="text-xs text-stone-500 font-mono">
                ${{ item.price.toFixed(2) }}/{{ item.unit }} • Bought: {{ item.quantity }} {{ item.unit }}
                <span v-if="item.discount > 0" class="text-emerald-600 dark:text-emerald-400 font-medium ml-1">
                  (-{{ item.discountType === 'fixed' ? `$${item.discount.toFixed(2)}` : `${item.discount}%` }})
                </span>
                <span v-if="item.previously_returned > 0" class="text-rose-500 font-medium ml-1">
                  (Returned: {{ item.previously_returned }})
                </span>
              </p>
            </div>

            <div class="flex items-center gap-2">
              <label class="text-xs font-medium text-stone-500">Return Qty:</label>
              <input 
                v-model.number="item.returnQty" 
                type="number" 
                step="any" 
                min="0" 
                :max="item.maxReturnable" 
                class="w-20 p-1.5 border border-stone-300 dark:border-stone-700 rounded-xl text-center font-medium text-sm bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 font-mono"
              />
              <span class="text-xs text-stone-500 font-mono">{{ item.unit }}</span>
            </div>
          </div>
        </div>

        <div class="bg-stone-50 dark:bg-stone-950/60 p-4 rounded-2xl mb-4 flex justify-between items-center border border-stone-200/80 dark:border-stone-800">
          <div>
            <span class="text-xs uppercase font-medium text-stone-500">Refund Amount Due:</span>
            <p class="text-xl font-bold font-mono text-[#8B263E] dark:text-[#E6C98A]">
              <template v-if="returnPayoutCurrency === 'KHR'">៛{{ refund.khr.toLocaleString() }}</template>
              <template v-else>${{ refund.usd.toFixed(2) }}</template>
            </p>
          </div>
          <div class="text-right text-xs text-stone-500 space-y-1">
            <div class="flex items-center justify-end gap-1">
              <span class="mr-1 font-medium">Payout:</span>
              <button
                type="button"
                @click="returnPayoutCurrency = 'USD'"
                :class="returnPayoutCurrency === 'USD' ? 'bg-[#8B263E] text-white' : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-300'"
                class="px-2 py-0.5 rounded-md font-mono font-bold text-[11px] cursor-pointer"
              >USD</button>
              <button
                type="button"
                @click="returnPayoutCurrency = 'KHR'"
                :class="returnPayoutCurrency === 'KHR' ? 'bg-[#8B263E] text-white' : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-300'"
                class="px-2 py-0.5 rounded-md font-mono font-bold text-[11px] cursor-pointer"
              >KHR</button>
            </div>
            <p class="font-mono font-bold text-xs text-[#C5A059]">
              <template v-if="returnPayoutCurrency === 'KHR'">Nominal: ${{ refund.usd.toFixed(2) }}</template>
              <template v-else>In KHR: ៛{{ refund.khr.toLocaleString() }}</template>
            </p>
          </div>
        </div>

        <div class="flex gap-3 justify-end">
          <button @click="showReturnModal = false" :disabled="submittingReturn" class="px-4 py-2 text-stone-600 dark:text-stone-400 font-medium hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl transition text-xs cursor-pointer">
            {{ $t('actions.cancel') }}
          </button>
          <button 
            @click="submitReturn" 
            :disabled="submittingReturn || !canReturn"
            class="px-5 py-2 bg-[#8B263E] hover:bg-[#721F32] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-medium shadow-sm transition text-xs cursor-pointer"
          >
            Confirm Return & Restock
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import Decimal from 'decimal.js'
import { canSubmitCashTender, checkoutTotals, formatRefundCompletionMessage, refundPreview, remainingQuantity, returnLines, roundUSD } from '~/utils/saleWorkflow'
import { useRoute, useRouter } from 'vue-router'
import { usePosState } from '~/composables/usePosState'
import { useStoreBranding } from '~/composables/useStoreBranding'
import { printA5InvoiceIsolated } from '~/utils/invoicePrint'

const route = useRoute()
const router = useRouter()
const {
  products, sales, createSaleExchange, processSaleReturn, requestRefund, fetchRefundRequests,
  approveRefundRequest, rejectRefundRequest, executeRefundRequest,
  fetchSale, refreshCatalog, currentUser, recordInvoicePrint
} = usePosState()
const { showAlert } = useUiAlert()
const { storeNameEn, storeNameKm, storeAddress, storePhone } = useStoreBranding()

const canManageSales = computed(() => ['ADMIN', 'CASHIER'].includes(currentUser.value?.role))
const isAdmin = computed(() => currentUser.value?.role === 'ADMIN')
const activeViewTab = ref('a5')
const saleId = computed(() => route.query.id)
const loadedSale = ref(null)
const refundRequests = ref([])
const loadError = ref('')
const loadingSale = ref(true)

const reloadRefundRequests = async (id) => {
  if (!id || !canManageSales.value) return
  try {
    refundRequests.value = await fetchRefundRequests(id)
  } catch {
    refundRequests.value = []
  }
}

watch(saleId, async (id, _, onCleanup) => {
  let cancelled = false
  onCleanup(() => { cancelled = true })
  loadedSale.value = null
  refundRequests.value = []
  loadError.value = ''
  loadingSale.value = Boolean(id)
  if (!id) return
  try {
    const result = await fetchSale(id)
    if (!cancelled) {
      loadedSale.value = result
      await reloadRefundRequests(result.id)
    }
  } catch (error) {
    if (!cancelled) loadError.value = error?.message || 'Could not load invoice.'
  } finally {
    if (!cancelled) loadingSale.value = false
  }
}, { immediate: true })

const sale = computed(() => {
  if (!saleId.value) return null
  return sales.value.find(s => String(s.id) === String(saleId.value)) ?? loadedSale.value
})

const orderDiscount = computed(() => sale.value
  ? Decimal.max(0, new Decimal(sale.value.subtotal).minus(sale.value.itemDiscounts).minus(sale.value.total)).toDecimalPlaces(2).toNumber()
  : 0
)

const triggerPrint = async () => {
  if (!sale.value?.id) return
  void recordInvoicePrint(sale.value.id).catch(() => {})
  if (!await printA5InvoiceIsolated(sale.value.id, { from: 'sales' })) {
    await showAlert('Check your connection and try again.', 'Invoice Could Not Print', 'error')
  }
}

// Exchange Modal (Cashier Direct Authorization)
const showExchangeModal = ref(false)
const submittingExchange = ref(false)
const selectedExchangeProductId = ref(null)
const exchangeItems = ref([])
const exchangeReason = ref('')
const exchangePaymentMethod = ref('cash')
const exchangeTenderUSD = ref(null)
const exchangeTenderKHR = ref(null)
const exchangeKhqrConfirmed = ref(false)
const exchangeOperationKey = ref('')

const getExchangeStorageKey = (id) => `pidan_pending_exchange_${id}`

const openExchangeModal = () => {
  if (!sale.value) return
  if (import.meta.client) {
    const existingKey = sessionStorage.getItem(getExchangeStorageKey(sale.value.id))
    exchangeOperationKey.value = existingKey || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
    sessionStorage.setItem(getExchangeStorageKey(sale.value.id), exchangeOperationKey.value)
  }
  exchangeItems.value = []
  selectedExchangeProductId.value = null
  exchangeReason.value = ''
  exchangePaymentMethod.value = 'cash'
  exchangeTenderUSD.value = null
  exchangeTenderKHR.value = null
  exchangeKhqrConfirmed.value = false
  showExchangeModal.value = true
}

const addExchangeItem = () => {
  const prod = products.value.find(p => p.id === selectedExchangeProductId.value)
  if (!prod) return
  const existing = exchangeItems.value.find(i => i.product_id === prod.id)
  if (existing) {
    existing.quantity = new Decimal(existing.quantity).plus(1).toNumber()
  } else {
    exchangeItems.value.push({ product_id: prod.id, name: prod.name, price: Number(prod.price), unit: prod.unit || 'm', quantity: 1 })
  }
}

const exchangeOriginalValue = computed(() => sale.value ? roundUSD(sale.value.amount_paid ?? sale.value.total ?? 0).toNumber() : 0)
const exchangeReplacementTotals = computed(() => checkoutTotals(exchangeItems.value, 0, 'percent', 4100))
const exchangeBelowOriginal = computed(() => exchangeItems.value.length > 0 && new Decimal(exchangeReplacementTotals.value.total).lt(exchangeOriginalValue.value))
const exchangeAdditionalDue = computed(() => Decimal.max(0, roundUSD(new Decimal(exchangeReplacementTotals.value.total).minus(exchangeOriginalValue.value))).toNumber())
const exchangeAdditionalDueKHR = computed(() => new Decimal(exchangeAdditionalDue.value).times(4100).div(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).times(100).toNumber())

const canSubmitExchange = computed(() => {
  if (!exchangeItems.value.length || exchangeBelowOriginal.value) return false
  if (exchangeItems.value.some(i => !(Number(i.quantity) > 0))) return false
  if (exchangeAdditionalDue.value === 0) return true
  if (exchangePaymentMethod.value === 'khqr') return exchangeKhqrConfirmed.value
  return canSubmitCashTender({
    cartTotal: exchangeAdditionalDue.value,
    cartTotalKHR: exchangeAdditionalDueKHR.value,
    exchangeRate: 4100,
    cashReceivedUSD: exchangeTenderUSD.value,
    cashReceivedKHR: exchangeTenderKHR.value,
  })
})

const submitExchange = async () => {
  const invoice = sale.value
  if (!invoice || submittingExchange.value || !canSubmitExchange.value) return
  submittingExchange.value = true
  try {
    const payload = {
      items: exchangeItems.value.map(i => ({ product_id: i.product_id, quantity: Number(i.quantity) })),
      reason: exchangeReason.value.trim() || 'Item exchange',
      expected_additional_usd: exchangeAdditionalDue.value,
      exchange_rate: 4100,
      ...(exchangeAdditionalDue.value > 0
        ? exchangePaymentMethod.value === 'khqr'
          ? { payment_method: 'khqr', khqr_confirmed: true }
          : {
              payment_method: 'cash',
              cash_tendered_usd: Number(exchangeTenderUSD.value || 0),
              cash_tendered_khr: Number(exchangeTenderKHR.value || 0),
              change_currency: 'USD',
            }
        : {}),
    }
    const res = await createSaleExchange(invoice.id, payload, exchangeOperationKey.value)
    if (import.meta.client) sessionStorage.removeItem(getExchangeStorageKey(invoice.id))
    exchangeOperationKey.value = ''
    showExchangeModal.value = false
    void refreshCatalog().catch(() => {})
    await showAlert(
      `Exchange completed. New invoice ${res.replacement_sale.reference_no} (Transferred: $${res.transferred_payment_usd.toFixed(2)}, Additional: $${res.additional_payment_usd.toFixed(2)}, Cash Refund: $0.00).`,
      'Exchange Completed',
      'success'
    )
    await router.push(`/sales/detail?id=${res.replacement_sale.id}`)
  } catch (err) {
    if (err?.statusCode === 400 || err?.statusCode === 409) {
      if (import.meta.client) sessionStorage.removeItem(getExchangeStorageKey(invoice.id))
      exchangeOperationKey.value = ''
    }
    await showAlert(err?.message || 'Could not process exchange.', 'Exchange Failed', 'error')
  } finally {
    submittingExchange.value = false
  }
}

// Return Modal
const showReturnModal = ref(false)
const returnItemsState = ref([])
const submittingReturn = ref(false)
const returnOperationKey = ref('')
const returnPayoutCurrency = ref('USD')

const getReturnStorageKey = (id) => `pidan_pending_return_${id}`

const openReturnModal = () => {
  if (!sale.value) return
  returnPayoutCurrency.value = sale.value.settlement_currency === 'KHR' ? 'KHR' : 'USD'
  if (import.meta.client) {
    const existingKey = sessionStorage.getItem(getReturnStorageKey(sale.value.id))
    returnOperationKey.value = existingKey || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
    sessionStorage.setItem(getReturnStorageKey(sale.value.id), returnOperationKey.value)
  }
  returnItemsState.value = sale.value.items.map(item => {
    return {
      ...item,
      previously_returned: item.returned_quantity || 0,
      maxReturnable: remainingQuantity(item),
      returnQty: 0
    }
  })
  showReturnModal.value = true
}

const refund = computed(() => {
  const invoice = sale.value
  return refundPreview(returnItemsState.value, invoice?.exchange_rate ?? 0, invoice ? {
    paid: invoice.amount_paid ?? invoice.total,
    refunded: invoice.returned_total ?? 0
  } : undefined)
})
const canReturn = computed(() => {
  const lines = returnLines(returnItemsState.value)
  return lines.length > 0 && returnItemsState.value.every(item => Number(item.returnQty) <= item.maxReturnable)
})

const submitReturn = async () => {
  const invoice = sale.value
  if (!invoice || submittingReturn.value || !canReturn.value) return

  submittingReturn.value = true
  try {
    if (isAdmin.value) {
      const result = await processSaleReturn(
        invoice.id,
        returnLines(returnItemsState.value),
        undefined,
        returnOperationKey.value || undefined,
        returnPayoutCurrency.value
      )
      if (import.meta.client) {
        sessionStorage.removeItem(getReturnStorageKey(invoice.id))
      }
      returnOperationKey.value = ''
      loadedSale.value = result.sale
      showReturnModal.value = false
      void refreshCatalog().catch(() => {})
      if (result.payout_currency === 'KHR') {
        await showAlert(formatRefundCompletionMessage(result), 'Refund Completed', 'success')
      } else {
        await showAlert(`Refund of $${result.total_refund.toFixed(2)} recorded.`, 'Return Processed', 'success')
      }
    } else {
      const createdReq = await requestRefund(
        invoice.id,
        returnLines(returnItemsState.value),
        'Customer return',
        returnOperationKey.value || undefined,
        returnPayoutCurrency.value
      )
      if (import.meta.client) {
        sessionStorage.removeItem(getReturnStorageKey(invoice.id))
      }
      returnOperationKey.value = ''
      showReturnModal.value = false
      await reloadRefundRequests(invoice.id)
      const reqLabel = createdReq.payout_currency === 'KHR'
        ? `៛${Number(createdReq.authorized_payout_amount ?? 0).toLocaleString()} ($${Number(createdReq.authorized_amount).toFixed(2)})`
        : `$${Number(createdReq.authorized_amount).toFixed(2)}`
      await showAlert(`Refund request #${createdReq.id} (${reqLabel}) submitted for administrator approval.`, 'Refund Request Submitted', 'success')
    }
  } catch (error) {
    if (error?.statusCode === 400 || error?.statusCode === 409) {
      if (import.meta.client) sessionStorage.removeItem(getReturnStorageKey(invoice.id))
      returnOperationKey.value = ''
    }
    await showAlert(error?.message || 'Try again.', 'Return Failed', 'error')
  } finally {
    submittingReturn.value = false
  }
}

const handleApproveRefund = async (req) => {
  if (!sale.value || submittingReturn.value) return
  submittingReturn.value = true
  try {
    await approveRefundRequest(req.id)
    await reloadRefundRequests(sale.value.id)
    await showAlert(`Refund request #${req.id} approved.`, 'Approved', 'success')
  } catch (err) {
    await showAlert(err?.message || 'Could not approve refund request.', 'Approval Failed', 'error')
  } finally {
    submittingReturn.value = false
  }
}

const handleRejectRefund = async (req) => {
  if (!sale.value || submittingReturn.value) return
  submittingReturn.value = true
  try {
    await rejectRefundRequest(req.id, 'Rejected by administrator')
    await reloadRefundRequests(sale.value.id)
    await showAlert(`Refund request #${req.id} rejected.`, 'Rejected', 'info')
  } catch (err) {
    await showAlert(err?.message || 'Could not reject refund request.', 'Rejection Failed', 'error')
  } finally {
    submittingReturn.value = false
  }
}

const handleExecuteRefund = async (req) => {
  if (!sale.value || submittingReturn.value) return
  const execStorageKey = `pidan_exec_refund_${req.id}`
  let execKey = import.meta.client ? sessionStorage.getItem(execStorageKey) : ''
  if (!execKey) {
    execKey = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
    if (import.meta.client) sessionStorage.setItem(execStorageKey, execKey)
  }
  submittingReturn.value = true
  try {
    const res = await executeRefundRequest(req.id, execKey)
    if (import.meta.client) sessionStorage.removeItem(execStorageKey)
    loadedSale.value = res.sale
    await reloadRefundRequests(sale.value.id)
    void refreshCatalog().catch(() => {})
    await showAlert(formatRefundCompletionMessage(res), 'Refund Completed', 'success')
  } catch (err) {
    if (err?.statusCode === 409) {
      if (import.meta.client) sessionStorage.removeItem(execStorageKey)
      await reloadRefundRequests(sale.value.id)
    }
    await showAlert(err?.message || 'Could not execute refund.', 'Execution Failed', 'error')
  } finally {
    submittingReturn.value = false
  }
}
</script>
