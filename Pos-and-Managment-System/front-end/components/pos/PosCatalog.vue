<template>
  <section 
    :class="activeMobileTab === 'catalog' ? 'flex' : 'hidden lg:flex'"
    class="flex-1 flex-col bg-atelier-paper/40 dark:bg-atelier-dark border-r border-atelier-border dark:border-atelier-borderDark p-3 md:p-5 print:hidden overflow-hidden h-full min-h-0"
  >
    <!-- Filter Controls: Search (Mobile), Categories, and Colors -->
    <div class="space-y-3 mb-4 shrink-0">
      
      <!-- Mobile Search Input -->
      <div class="lg:hidden relative">
        <input 
          type="text" 
          :value="searchQuery"
          @input="$emit('update:searchQuery', ($event.target as HTMLInputElement).value)"
          placeholder="Search silk or code (e.g. PK-001)..." 
          class="w-full pl-9 pr-3 py-2 rounded-xl border border-atelier-border dark:border-atelier-borderDark bg-white dark:bg-atelier-card text-xs text-stone-900 dark:text-stone-100"
          @keyup.enter="$emit('scan', $event)"
        />
        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
      </div>

      <!-- Category Filter Pills -->
      <div class="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-hide">
        <button 
          type="button"
          @click="$emit('update:activeCategory', 'all')"
          :class="activeCategory === 'all' 
            ? 'bg-atelier-red text-white shadow-xs font-bold border-atelier-red' 
            : 'bg-white dark:bg-atelier-card text-stone-600 dark:text-stone-300 hover:border-atelier-gold border-atelier-border dark:border-atelier-borderDark font-medium'"
          class="px-3.5 py-1.5 rounded-xl border text-xs whitespace-nowrap transition cursor-pointer flex items-center gap-2 btn-press"
        >
          <span>All Collections</span>
          <span class="text-[10px] px-1.5 py-0.2 rounded-full font-mono" :class="activeCategory === 'all' ? 'bg-white/20 text-white' : 'bg-stone-100 dark:bg-stone-800 text-stone-500'">
            {{ products.length }}
          </span>
        </button>

        <button 
          type="button"
          v-for="cat in categories"
          :key="cat.id"
          @click="$emit('update:activeCategory', cat.id)"
          :class="activeCategory === cat.id 
            ? 'bg-atelier-red text-white shadow-xs font-bold border-atelier-red' 
            : 'bg-white dark:bg-atelier-card text-stone-600 dark:text-stone-300 hover:border-atelier-gold border-atelier-border dark:border-atelier-borderDark font-medium'"
          class="px-3.5 py-1.5 rounded-xl border text-xs whitespace-nowrap transition cursor-pointer flex items-center gap-2 btn-press"
        >
          <span>{{ cat.name }}</span>
          <span class="text-[10px] px-1.5 py-0.2 rounded-full font-mono" :class="activeCategory === cat.id ? 'bg-white/20 text-white' : 'bg-stone-100 dark:bg-stone-800 text-stone-500'">
            {{ getCategoryProductCount(cat.id) }}
          </span>
        </button>
      </div>

      <!-- Color Swatch Quick Filter -->
      <div class="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-hide">
        <span class="text-[10px] uppercase font-bold tracking-wider text-stone-400 mr-1 shrink-0">
          Color Filter:
        </span>
        <button 
          type="button"
          @click="$emit('update:activeColorFilter', '')"
          :class="activeColorFilter === '' 
            ? 'border-atelier-gold bg-atelier-gold/15 text-atelier-goldDark dark:text-atelier-gold font-bold' 
            : 'border-transparent text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800'"
          class="px-2.5 py-0.5 rounded-lg border text-xs whitespace-nowrap transition cursor-pointer"
        >
          All Colors
        </button>
        <button 
          type="button"
          v-for="clr in colors" 
          :key="clr.id"
          @click="$emit('update:activeColorFilter', activeColorFilter === clr.name ? '' : clr.name)"
          :class="activeColorFilter === clr.name ? 'ring-2 ring-atelier-gold ring-offset-1 dark:ring-offset-atelier-dark font-bold' : 'hover:scale-105 opacity-80 hover:opacity-100'"
          class="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border border-atelier-border dark:border-atelier-borderDark bg-white dark:bg-atelier-card text-xs whitespace-nowrap transition cursor-pointer shrink-0"
          :title="`Filter by ${clr.name}`"
        >
          <span class="w-2.5 h-2.5 rounded-full border border-black/10 shadow-2xs" :style="{ backgroundColor: clr.code }"></span>
          <span class="text-stone-700 dark:text-stone-300">{{ clr.name }}</span>
        </button>
      </div>

    </div>

    <!-- Product Grid Catalog -->
    <div class="flex-1 min-h-0 overflow-y-auto pr-1">
      <!-- Empty State -->
      <div v-if="filteredProducts.length === 0" class="flex flex-col items-center justify-center h-full py-16 text-center">
        <div class="w-16 h-16 rounded-2xl bg-stone-100 dark:bg-stone-800 text-stone-400 flex items-center justify-center mb-3">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        </div>
        <h3 class="font-serif font-bold text-base text-stone-800 dark:text-stone-200">No Silk Fabrics Found</h3>
        <p class="text-xs text-stone-500 max-w-sm mt-1">
          No products match "{{ searchQuery }}" in this category or color filter.
        </p>
        <button 
          type="button"
          @click="$emit('update:searchQuery', ''); $emit('update:activeColorFilter', ''); $emit('update:activeCategory', 'all')"
          class="mt-3 px-3 py-1.5 rounded-xl bg-atelier-red text-white text-xs font-bold hover:bg-atelier-redDark transition cursor-pointer btn-press"
        >
          Reset Filters
        </button>
      </div>

      <!-- Product Grid -->
      <div v-else class="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-2.5 sm:gap-3.5 pb-4">
        <div 
          v-for="item in filteredProducts" 
          :key="item.id"
          class="group bg-white dark:bg-atelier-card rounded-2xl border border-atelier-border dark:border-atelier-borderDark hover:border-atelier-gold dark:hover:border-atelier-gold transition-all duration-300 shadow-2xs card-hover hover:-translate-y-1 hover:shadow-lg active:scale-[0.98] flex flex-col overflow-hidden relative cursor-pointer"
        >
          <!-- Pin Toggle Button -->
          <button 
            type="button"
            @click.stop="$emit('togglePin', item)" 
            class="absolute top-2 left-2 z-10 p-1.5 rounded-full backdrop-blur-md transition cursor-pointer" 
            :class="item.isPinned ? 'bg-atelier-gold text-white shadow-2xs' : 'bg-white/85 dark:bg-black/75 text-stone-400 hover:text-atelier-gold opacity-0 group-hover:opacity-100'"
            :title="item.isPinned ? 'Unpin' : 'Pin to top'"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="currentColor" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
          </button>

          <!-- Image with Fallback Pattern + Prominent SKU Code -->
          <div 
            @click="$emit('openCutter', item)"
            @keydown.enter="$emit('openCutter', item)"
            role="button"
            tabindex="0"
            :aria-label="'Custom cut or view ' + item.name"
            class="aspect-[4/3] w-full bg-stone-100 dark:bg-atelier-dark overflow-hidden relative cursor-pointer focus:outline-none focus:ring-2 focus:ring-atelier-gold"
          >
            <!-- Render Product Image if available -->
            <img 
              v-if="item.image" 
              :src="item.image" 
              :alt="item.name" 
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out" 
            />
            <!-- Elegant Silk Swatch Texture Fallback when image is empty -->
            <div 
              v-else 
              class="w-full h-full flex items-center justify-center relative group-hover:scale-105 transition-transform duration-500"
              :style="{ backgroundColor: item.colorCode ? `${item.colorCode}18` : '#FAF7F2' }"
            >
              <div 
                class="w-12 h-12 rounded-full border-2 border-white/80 dark:border-white/20 shadow-sm flex items-center justify-center transition-transform group-hover:scale-110"
                :style="{ backgroundColor: item.colorCode || '#C5A059' }"
              >
                <!-- Silk Weave / Spool Icon -->
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-white drop-shadow-xs" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
              </div>
            </div>
            
            <!-- Prominent Code / SKU Badge (Top Right) -->
            <div class="absolute top-2 right-2 bg-stone-950/80 backdrop-blur-md text-[10px] font-mono font-bold px-2 py-0.5 rounded-md text-white z-10 shadow-2xs border border-white/10">
              {{ item.code }}
            </div>

            <!-- Stock Remaining Badge -->
            <div class="absolute bottom-2 left-2 z-10 max-w-[calc(100%-16px)]">
              <div 
                v-if="item.stock <= 0 && !item.is_service" 
                class="bg-red-700/90 backdrop-blur-md text-white text-[9px] font-bold px-2 py-0.5 rounded shadow-2xs uppercase tracking-wider truncate"
              >
                Sold Out
              </div>
              <div 
                v-else-if="item.stock <= item.alert_quantity && !item.is_service" 
                class="bg-amber-600/90 backdrop-blur-md text-white text-[9px] font-bold px-2 py-0.5 rounded shadow-2xs truncate font-mono"
              >
                Low: {{ item.stock }}{{ item.unit }}
              </div>
              <div 
                v-else-if="!item.is_service" 
                class="bg-stone-900/75 backdrop-blur-md text-white text-[9px] font-medium px-2 py-0.5 rounded shadow-2xs border border-white/10 truncate font-mono"
              >
                {{ item.stock }} {{ item.unit }} in stock
              </div>
            </div>

            <!-- Visual Roll Meter Indicator -->
            <div v-if="!item.is_service && item.stock > 0" class="absolute bottom-0 inset-x-0 h-1 bg-black/20">
              <div 
                class="h-full bg-atelier-gold transition-all duration-300"
                :style="{ width: `${Math.min(100, (item.stock / 50) * 100)}%` }"
              ></div>
            </div>
          </div>

          <!-- Product Details -->
          <div class="p-2.5 sm:p-3 flex flex-col grow">
            <!-- Primary Product Name -->
            <div class="mb-1">
              <h4 
                @click="$emit('openCutter', item)"
                @keydown.enter="$emit('openCutter', item)"
                role="button"
                tabindex="0"
                class="font-bold text-stone-900 dark:text-stone-100 text-xs sm:text-[13px] leading-snug cursor-pointer hover:text-atelier-red dark:hover:text-atelier-gold transition line-clamp-2 focus:outline-none focus:ring-1 focus:ring-atelier-gold rounded" 
                :title="item.name"
              >
                {{ item.name }}
              </h4>
            </div>

            <!-- Color & Type -->
            <div class="flex items-center justify-between gap-1 mb-2">
              <div class="flex items-center gap-1.5 min-w-0">
                <span class="w-2.5 h-2.5 rounded-full border border-stone-300 dark:border-stone-600 shadow-2xs shrink-0" :style="{ backgroundColor: item.colorCode }"></span>
                <span class="text-[10px] text-stone-500 font-semibold uppercase tracking-wider truncate">{{ item.colorName }}</span>
              </div>
              <span v-if="item.is_service" class="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 shrink-0">
                Service
              </span>
            </div>

            <!-- Price Row -->
            <div class="flex items-baseline justify-between gap-1 pt-2 border-t border-stone-100 dark:border-stone-800/80 mb-2 flex-wrap">
              <div class="flex items-baseline gap-0.5">
                <span class="text-atelier-red dark:text-atelier-gold font-bold text-sm sm:text-base leading-none tabular-nums">
                  ${{ (item.price || 0).toFixed(2) }}
                </span>
                <span class="text-[10px] text-stone-400 font-normal">
                  /{{ item.unit }}
                </span>
              </div>
              <span class="text-[10px] font-mono text-stone-400 dark:text-stone-400 whitespace-nowrap tabular-nums">
                ៛{{ formatKHR(Math.round((item.price || 0) * exchangeRate)) }}
              </span>
            </div>

            <!-- Action Controls: Direct Cut & Precision Dialog -->
            <div class="mt-auto flex items-center gap-1.5 pt-1">
              <!-- Default 1m Cut Button -->
              <button 
                :id="'add-product-' + item.code"
                type="button"
                @click="$emit('addCut', item, 1)"
                :disabled="item.stock <= 0 && !item.is_service"
                class="flex-1 min-w-0 py-1.5 px-2 rounded-xl bg-atelier-red hover:bg-atelier-redDark text-white text-xs font-bold transition flex items-center justify-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-2xs active:scale-95 btn-press"
                :title="`Add 1 ${item.unit} directly`"
              >
                <span class="truncate">+1{{ item.unit }}</span>
              </button>

              <!-- Quick 0.5m cut (for physical goods) -->
              <button 
                type="button"
                v-if="!item.is_service"
                @click="$emit('addCut', item, 0.5)"
                :disabled="item.stock < 0.5"
                class="w-11 shrink-0 py-1.5 px-1 rounded-xl border border-atelier-border dark:border-atelier-borderDark hover:border-atelier-gold bg-stone-50 dark:bg-atelier-card text-stone-700 dark:text-stone-300 text-xs font-bold transition disabled:opacity-40 cursor-pointer active:scale-95 text-center btn-press"
                title="Add 0.5 meter"
              >
                +0.5
              </button>

              <!-- Precision Cut Dialog Trigger (Ruler Icon) -->
              <button 
                type="button"
                @click="$emit('openCutter', item)"
                class="w-9 shrink-0 py-1.5 rounded-xl border border-atelier-border dark:border-atelier-borderDark hover:border-atelier-gold bg-stone-50 dark:bg-atelier-card text-atelier-goldDark dark:text-atelier-gold text-xs font-bold transition cursor-pointer active:scale-95 flex items-center justify-center btn-press"
                :class="item.is_service ? 'flex-1' : ''"
                :title="item.is_service ? 'Select Service' : 'Custom Cut Length Dial'"
                :aria-label="'Custom cut dial for ' + item.name"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>

    <!-- Mobile Quick Floating Cart Indicator -->
    <div 
      v-if="cartLength > 0 && activeMobileTab === 'catalog'"
      class="lg:hidden sticky bottom-1 z-30 pt-2"
    >
      <button
        type="button"
        @click="$emit('goToCart')"
        class="w-full py-3 px-4 rounded-xl bg-atelier-red hover:bg-atelier-redDark text-white shadow-xl transition flex items-center justify-between font-bold text-xs cursor-pointer border border-white/20 active:scale-[0.99] btn-press"
      >
        <div class="flex items-center gap-2">
          <span class="w-5 h-5 rounded-full bg-white/20 text-white flex items-center justify-center text-[10px] font-mono">
            {{ cartLength }}
          </span>
          <span>Review Order & Checkout</span>
        </div>
        <div class="flex items-center gap-1.5 font-mono text-sm">
          <span class="text-atelier-goldLight font-bold">${{ cartTotal.toFixed(2) }}</span>
          <span>→</span>
        </div>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
const props = defineProps<{
  products: any[]
  categories: any[]
  colors: any[]
  filteredProducts: any[]
  searchQuery: string
  activeCategory: string | number
  activeColorFilter: string
  exchangeRate: number
  cartLength: number
  cartTotal: number
  activeMobileTab: string
}>()

defineEmits<{
  (e: 'update:searchQuery', val: string): void
  (e: 'update:activeCategory', val: any): void
  (e: 'update:activeColorFilter', val: string): void
  (e: 'scan', evt: Event): void
  (e: 'togglePin', item: any): void
  (e: 'openCutter', item: any): void
  (e: 'addCut', item: any, len: number): void
  (e: 'goToCart'): void
}>()

const getCategoryProductCount = (catId: number) => {
  return props.products.filter(p => p.category_id === catId).length
}

const formatKHR = (val: number) => {
  return new Intl.NumberFormat('km-KH').format(val || 0)
}
</script>
