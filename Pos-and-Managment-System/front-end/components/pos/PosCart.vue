<template>
  <aside 
    :class="activeMobileTab === 'cart' ? 'flex' : 'hidden lg:flex'"
    class="w-full lg:w-[420px] xl:w-[450px] bg-white dark:bg-atelier-card flex-col print:hidden shrink-0 h-full overflow-hidden border-l border-t lg:border-t-0 border-atelier-border dark:border-atelier-borderDark shadow-lg z-20"
  >
    <!-- Order Header: Client & Order Details -->
    <div class="p-3.5 border-b border-atelier-border dark:border-atelier-borderDark bg-atelier-paper/60 dark:bg-atelier-dark/60 flex flex-col gap-2.5 shrink-0">
      
      <!-- Top Row: Section Title, Items Badge, Clear Action -->
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <h2 class="font-serif font-bold text-sm text-stone-900 dark:text-stone-100 uppercase tracking-wider">
            Current Order
          </h2>
          <span v-if="cart.length > 0" class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-atelier-gold/20 text-atelier-goldDark dark:text-atelier-gold border border-atelier-gold/30 font-mono">
            {{ cart.length }} {{ cart.length === 1 ? 'Item' : 'Items' }}
          </span>
        </div>

        <div class="flex items-center gap-1.5">
          <button 
            v-if="hasOrderDetails"
            type="button"
            @click="$emit('confirmClearCart')" 
            class="px-2 py-1 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs transition cursor-pointer flex items-center gap-1 btn-press" 
            title="Clear current order"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            <span class="text-[10px] font-bold">Clear</span>
          </button>
        </div>
      </div>

      <!-- Customer Bar -->
      <div class="flex items-center gap-2">
        <button 
          type="button"
          @click="$emit('openCustomerModal')"
          class="flex-1 flex items-center justify-between px-3 py-1.5 rounded-xl border border-atelier-border dark:border-atelier-borderDark bg-white dark:bg-atelier-card hover:border-atelier-gold transition cursor-pointer text-xs group text-left btn-press"
          aria-label="Edit Client Information"
        >
          <div class="flex items-center gap-2 min-w-0">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-stone-400 group-hover:text-atelier-gold transition shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <div class="truncate">
              <span class="font-bold text-stone-800 dark:text-stone-200">
                {{ checkoutForm.customer_name || 'Walk-in Client' }}
              </span>
              <span v-if="checkoutForm.customer_phone" class="text-[10px] text-stone-400 ml-1.5 font-mono">
                ({{ checkoutForm.customer_phone }})
              </span>
            </div>
          </div>
          <span class="text-[10px] text-atelier-gold font-bold">Edit</span>
        </button>

        <!-- Fulfillment Selector -->
        <div class="flex rounded-xl border border-atelier-border dark:border-atelier-borderDark p-0.5 bg-stone-100 dark:bg-atelier-dark text-xs font-semibold">
          <button 
            type="button"
            @click="checkoutForm.sale_status_id = 1"
            :class="checkoutForm.sale_status_id === 1 
              ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 shadow-2xs font-bold' 
              : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'"
            class="px-2.5 py-1 rounded-lg transition cursor-pointer"
            title="Immediate purchase and fabric cut handed to customer"
          >
            Direct Sale
          </button>
          <button 
            type="button"
            @click="checkoutForm.sale_status_id = 2"
            :class="checkoutForm.sale_status_id === 2 
              ? 'bg-atelier-gold text-stone-950 shadow-2xs font-bold' 
              : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'"
            class="px-2.5 py-1 rounded-lg transition cursor-pointer"
            title="Custom order for tailoring / pickup later"
          >
            Custom Tailoring
          </button>
        </div>
      </div>

      <!-- Optional Tailoring Deadline Note -->
      <div v-if="checkoutForm.sale_status_id === 2" class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-2 animate-fade-in">
        <div class="flex items-center justify-between">
          <span class="font-bold text-amber-900 dark:text-amber-200 text-[11px]">Tailoring / Pickup Details:</span>
          <span class="text-[10px] text-stone-400">Pending Handover</span>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <input 
            type="date" 
            v-model="checkoutForm.pickup_date" 
            class="w-full px-2 py-1 text-xs rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-atelier-dark focus:outline-none text-stone-900 dark:text-white"
          />
          <input 
            type="text" 
            v-model="checkoutForm.tailoring_note" 
            placeholder="Measurements / Pattern..." 
            class="w-full px-2 py-1 text-xs rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-atelier-dark focus:outline-none text-stone-900 dark:text-white"
          />
        </div>
      </div>

    </div>

    <!-- Order Items Scroll Area -->
    <div class="grow overflow-y-auto p-3 space-y-2.5 bg-atelier-paper/40 dark:bg-atelier-dark/40">
      
      <!-- Empty State -->
      <div v-if="cart.length === 0" class="flex flex-col items-center justify-center h-full py-16 text-center text-stone-400 px-6">
        <div class="w-16 h-16 rounded-2xl bg-stone-100 dark:bg-stone-800 text-stone-400 flex items-center justify-center mb-3 border border-stone-200 dark:border-stone-700">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
        </div>
        <h3 class="font-serif font-bold text-base text-stone-700 dark:text-stone-300">
          Order is Empty
        </h3>
        <p class="text-xs text-stone-500 mt-1 max-w-xs leading-relaxed">
          Select silk fabrics or scan barcode to add items to the order.
        </p>
      </div>

      <!-- Active Order Items -->
      <div 
        v-for="(cartItem, index) in cart" 
        :key="cartItem.cartItemId || index"
        class="p-3 bg-white dark:bg-atelier-card rounded-2xl border border-atelier-border dark:border-atelier-borderDark hover:border-atelier-gold/60 transition shadow-2xs flex flex-col gap-2"
      >
        <!-- Product Item Row: Name, Code & Remove -->
        <div class="flex items-start gap-2.5">
          <!-- Swatch Indicator -->
          <div class="w-10 h-10 rounded-xl overflow-hidden shrink-0 border border-atelier-border dark:border-atelier-borderDark flex items-center justify-center bg-stone-100 dark:bg-atelier-dark">
            <img v-if="cartItem.image" :src="cartItem.image" :alt="cartItem.name" class="w-full h-full object-cover" />
            <div v-else class="w-5 h-5 rounded-full border border-black/10" :style="{ backgroundColor: cartItem.colorCode || '#C5A059' }"></div>
          </div>

          <div class="grow min-w-0">
            <div class="flex items-start justify-between">
              <h4 class="font-bold text-stone-900 dark:text-stone-100 text-xs leading-snug truncate pr-2" :title="cartItem.name">
                {{ cartItem.name }}
              </h4>
              <button 
                type="button"
                @click="$emit('removeItem', index)" 
                class="text-stone-400 hover:text-red-500 p-0.5 rounded transition cursor-pointer" 
                title="Remove item"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
                </svg>
              </button>
            </div>

            <div class="flex items-center gap-2 mt-0.5">
              <span class="text-[10px] font-mono font-bold px-1 rounded bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300">
                {{ cartItem.code }}
              </span>
              <span class="text-[10px] text-stone-500 font-bold uppercase">{{ cartItem.colorName }}</span>
              <span class="text-[10px] font-mono text-stone-400 tabular-nums">
                ${{ (cartItem.price || 0).toFixed(2) }}/{{ cartItem.unit }}
              </span>
            </div>
          </div>
        </div>

        <!-- Stepper Controls & Line Total -->
        <div class="flex items-center justify-between pt-1">
          <!-- Stepper: 36-40px targets for better touch usability -->
          <div class="flex items-center gap-1.5">
            <div class="flex items-center border border-atelier-border dark:border-atelier-borderDark rounded-xl overflow-hidden bg-stone-50 dark:bg-atelier-dark shadow-2xs">
              <button 
                type="button"
                @click="$emit('updateQuantity', cartItem, -0.5)"
                class="w-9 h-9 flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-800 font-bold transition text-sm active:scale-90 cursor-pointer"
                title="Decrease by 0.5"
              >
                -
              </button>
              <input 
                type="number" 
                step="0.0001"
                min="0.0001"
                :value="cartItem.quantity"
                :aria-label="`Quantity for ${cartItem.name}`"
                @blur="$emit('commitQuantity', cartItem, $event.target as HTMLInputElement)"
                @keydown.enter.prevent.stop="($event.target as HTMLInputElement).blur()"
                class="w-14 h-9 text-center font-mono font-bold bg-white dark:bg-atelier-card text-stone-900 dark:text-stone-100 text-xs focus:outline-none tabular-nums"
              />
              <button 
                type="button"
                @click="$emit('updateQuantity', cartItem, 0.5)"
                class="w-9 h-9 flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-800 font-bold transition text-sm active:scale-90 cursor-pointer"
                title="Increase by 0.5"
              >
                +
              </button>
            </div>
            <span class="text-xs font-bold text-stone-400">{{ cartItem.unit }}</span>
          </div>

          <!-- Line Price -->
          <div class="text-right">
            <div v-if="checkoutLineAmounts(cartItem).discount.gt(0)" class="text-[10px] text-stone-400 line-through font-mono tabular-nums">
              ${{ checkoutLineAmounts(cartItem).gross.toFixed(2) }}
            </div>
            <div class="font-serif font-bold text-sm text-atelier-red dark:text-atelier-gold tabular-nums">
              ${{ checkoutLineAmounts(cartItem).net.toFixed(2) }}
            </div>
          </div>
        </div>

        <!-- Preset Chips & Discount Action -->
        <div class="flex items-center justify-between pt-1 border-t border-stone-100 dark:border-stone-800/80 text-[10px]">
          <div class="flex items-center gap-1">
            <span class="text-stone-400">Presets:</span>
            <button 
              type="button"
              v-for="preset in [1, 1.5, 2, 3]" 
              :key="preset"
              @click="$emit('setCutLength', cartItem, preset)"
              :class="cartItem.quantity === preset 
                ? 'bg-atelier-gold text-stone-950 font-bold border-atelier-gold' 
                : 'bg-stone-100 dark:bg-atelier-dark text-stone-600 dark:text-stone-400 border-stone-200 dark:border-stone-800 hover:border-atelier-gold'"
              class="px-1.5 py-0.5 rounded border transition cursor-pointer font-mono"
            >
              {{ preset }}m
            </button>
          </div>

          <button 
            type="button"
            @click="cartItem.showDiscount = !cartItem.showDiscount"
            class="text-atelier-gold hover:underline font-bold cursor-pointer"
          >
            {{ cartItem.discount > 0 ? `-${cartItem.discount}${cartItem.discountType === 'percent' ? '%' : '$'}` : '+ Discount' }}
          </button>
        </div>

        <!-- Expandable Line Discount Input -->
        <div v-if="cartItem.showDiscount" class="flex items-center gap-2 pt-1 border-t border-dashed border-stone-200 dark:border-stone-800 animate-fade-in">
          <span class="text-[10px] text-stone-400 font-semibold">Item Discount:</span>
          <div class="flex rounded-md border border-stone-300 dark:border-stone-600 overflow-hidden text-[10px]">
            <button
              type="button"
              @click="cartItem.discountType = 'percent'"
              :class="!cartItem.discountType || cartItem.discountType === 'percent' ? 'bg-atelier-red text-white font-bold' : 'bg-stone-100 dark:bg-stone-800 text-stone-500'"
              class="px-2 py-0.5 transition cursor-pointer"
            >%</button>
            <button
              type="button"
              @click="cartItem.discountType = 'fixed'"
              :class="cartItem.discountType === 'fixed' ? 'bg-atelier-red text-white font-bold' : 'bg-stone-100 dark:bg-stone-800 text-stone-500'"
              class="px-2 py-0.5 transition cursor-pointer"
            >$</button>
          </div>
          <input
            type="number"
            v-model.number="cartItem.discount"
            min="0"
            step="0.01"
            class="w-16 text-[10px] px-2 py-0.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-atelier-dark text-stone-900 dark:text-white focus:outline-none font-mono"
            placeholder="0"
          />
        </div>

      </div>

    </div>

    <!-- Order Summary & Tender Button -->
    <div class="p-4 bg-white dark:bg-atelier-card border-t border-atelier-border dark:border-atelier-borderDark shrink-0 shadow-xl space-y-3">
      
      <div class="space-y-1.5 text-xs">
        <div class="flex justify-between text-stone-500 font-medium">
          <span>Subtotal</span>
          <span class="font-mono tabular-nums">${{ cartSubtotal.toFixed(2) }}</span>
        </div>

        <div v-if="cartItemDiscounts > 0" class="flex justify-between text-atelier-red dark:text-red-400 font-medium">
          <span>Item Discounts</span>
          <span class="font-mono tabular-nums">-${{ cartItemDiscounts.toFixed(2) }}</span>
        </div>

        <!-- Global Order Discount -->
        <div class="flex items-center justify-between">
          <span class="text-stone-500 font-medium">Order Discount</span>
          <div class="flex items-center gap-1.5">
            <div class="flex rounded-md border border-stone-300 dark:border-stone-700 overflow-hidden text-[10px]">
              <button
                type="button"
                @click="$emit('update:globalDiscountType', 'percent')"
                :class="globalDiscountType === 'percent' ? 'bg-atelier-gold text-stone-950 font-bold' : 'bg-stone-100 dark:bg-atelier-dark text-stone-500'"
                class="px-1.5 py-0.5 transition cursor-pointer"
              >%</button>
              <button
                type="button"
                @click="$emit('update:globalDiscountType', 'fixed')"
                :class="globalDiscountType === 'fixed' ? 'bg-atelier-gold text-stone-950 font-bold' : 'bg-stone-100 dark:bg-atelier-dark text-stone-500'"
                class="px-1.5 py-0.5 transition cursor-pointer"
              >$</button>
            </div>
            <input
              type="number"
              :value="globalDiscount"
              @input="$emit('update:globalDiscount', Number(($event.target as HTMLInputElement).value))"
              min="0"
              step="0.01"
              class="w-14 text-[10px] px-1.5 py-0.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-atelier-dark text-stone-900 dark:text-white focus:outline-none font-mono"
              placeholder="0"
            />
            <span v-if="globalDiscount > 0" class="text-atelier-red font-mono font-bold tabular-nums">
              -${{ globalDiscountAmount.toFixed(2) }}
            </span>
          </div>
        </div>
      </div>

      <!-- Total Calculation -->
      <div class="pt-2 border-t border-dashed border-atelier-border dark:border-atelier-borderDark flex items-baseline justify-between">
        <div>
          <span class="font-serif font-bold text-sm text-stone-900 dark:text-stone-100 uppercase tracking-wider block">
            Total Due
          </span>
          <span class="text-[10px] text-stone-400">
            Tax inclusive (USD & KHR)
          </span>
        </div>
        <div class="text-right">
          <div class="font-serif font-bold text-2xl text-atelier-red dark:text-atelier-gold leading-none tabular-nums">
            ${{ cartTotal.toFixed(2) }}
          </div>
          <div class="font-mono font-bold text-xs text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
            ៛{{ formatKHR(cartTotalKHR) }}
          </div>
        </div>
      </div>

      <!-- Primary Checkout CTA Button -->
      <button 
        id="proceedToPaymentBtn"
        type="button"
        @click="$emit('openTenderDrawer')"
        :disabled="cart.length === 0"
        :class="cart.length === 0 
          ? 'opacity-40 cursor-not-allowed bg-stone-300 dark:bg-stone-800 text-stone-500' 
          : 'bg-atelier-red hover:bg-atelier-redDark text-white shadow-md hover:shadow-lg cursor-pointer active:scale-[0.99] btn-press'"
        class="w-full py-3.5 px-4 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2"
      >
        <span>Proceed to Payment</span>
        <span v-if="cart.length > 0" class="text-xs opacity-90 font-mono tabular-nums">
          • ${{ cartTotal.toFixed(2) }}
        </span>
        <kbd class="ml-2 hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-mono bg-black/20 rounded">
          F2
        </kbd>
      </button>

    </div>

  </aside>
</template>

<script setup lang="ts">
import { checkoutLineAmounts } from '~/utils/saleWorkflow'

defineProps<{
  cart: any[]
  hasOrderDetails: boolean
  checkoutForm: any
  cartSubtotal: number
  cartItemDiscounts: number
  globalDiscount: number
  globalDiscountType: string
  globalDiscountAmount: number
  cartTotal: number
  cartTotalKHR: number
  activeMobileTab: string
}>()

defineEmits<{
  (e: 'openCustomerModal'): void
  (e: 'confirmClearCart'): void
  (e: 'removeItem', idx: number): void
  (e: 'updateQuantity', item: any, delta: number): void
  (e: 'setCutLength', item: any, len: number): void
  (e: 'commitQuantity', item: any, input: HTMLInputElement): void
  (e: 'update:globalDiscount', val: number): void
  (e: 'update:globalDiscountType', val: string): void
  (e: 'openTenderDrawer'): void
}>()

const formatKHR = (val: number) => {
  return new Intl.NumberFormat('km-KH').format(val || 0)
}
</script>
