<template>
  <div 
    ref="selectRef" 
    class="relative inline-block w-full text-left font-sans select-none"
    @keydown="onKeyDown"
  >
    <!-- Hidden native input for native form validation or form submission if needed -->
    <input 
      v-if="name" 
      type="hidden" 
      :name="name" 
      :value="modelValue" 
      :required="required"
    />

    <!-- Trigger Button -->
    <button
      :id="triggerId"
      ref="triggerRef"
      type="button"
      role="combobox"
      :aria-haspopup="'listbox'"
      :aria-expanded="isOpen"
      :aria-controls="listboxId"
      :aria-label="ariaLabel || placeholder"
      :disabled="disabled"
      @click="toggleDropdown"
      class="w-full flex items-center justify-between gap-2.5 transition-all duration-200 outline-none text-left cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
      :class="[
        sizeClasses,
        variantClasses,
        isOpen ? 'border-[#C5A059] ring-2 ring-[#C5A059]/20 shadow-sm' : 'border-stone-200 dark:border-stone-700/80 hover:border-stone-300 dark:hover:border-stone-600',
        error ? 'border-rose-500 focus:border-rose-500 ring-rose-500/20' : '',
        triggerClass
      ]"
    >
      <!-- Selected Display -->
      <div class="flex items-center gap-2.5 min-w-0 flex-1 truncate">
        <!-- Optional Color Swatch -->
        <span 
          v-if="selectedOption?.colorCode" 
          class="w-3.5 h-3.5 rounded-full border border-stone-300/80 dark:border-stone-600/80 shrink-0 shadow-2xs"
          :style="{ backgroundColor: selectedOption.colorCode }"
        />
        
        <!-- Optional Icon -->
        <component 
          :is="selectedOption.icon" 
          v-else-if="selectedOption?.icon" 
          class="w-4 h-4 shrink-0 text-stone-500 dark:text-stone-400" 
        />

        <!-- Label / Placeholder -->
        <span 
          class="truncate block"
          :class="[
            selectedOption && selectedOption.value !== '' && selectedOption.value !== null && selectedOption.value !== undefined
              ? 'text-stone-900 dark:text-stone-100 font-medium' 
              : 'text-stone-400 dark:text-stone-500'
          ]"
        >
          {{ displayLabel }}
        </span>

        <!-- Optional Sublabel in Trigger -->
        <span 
          v-if="selectedOption?.sublabel" 
          class="text-[11px] text-stone-400 dark:text-stone-500 font-mono truncate"
        >
          ({{ selectedOption.sublabel }})
        </span>
      </div>

      <!-- Trailing Chevron -->
      <span class="shrink-0 flex items-center text-stone-400 dark:text-stone-500 transition-transform duration-200" :class="{ 'rotate-180 text-[#C5A059] dark:text-[#E6C98A]': isOpen }">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </span>
    </button>

    <!-- Dropdown Menu / Option Panel -->
    <transition
      enter-active-class="transition ease-out duration-150"
      enter-from-class="transform opacity-0 scale-95"
      enter-to-class="transform opacity-100 scale-100"
      leave-active-class="transition ease-in duration-100"
      leave-from-class="transform opacity-100 scale-100"
      leave-to-class="transform opacity-0 scale-95"
    >
      <div
        v-if="isOpen"
        :id="listboxId"
        ref="listboxRef"
        role="listbox"
        tabindex="-1"
        :aria-labelledby="triggerId"
        class="absolute z-50 w-full min-w-[160px] rounded-2xl bg-white dark:bg-[#1C181D] border border-stone-200/90 dark:border-stone-800 shadow-xl overflow-hidden py-1.5 focus:outline-none"
        :class="[
          openDirection === 'up' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
          menuClass
        ]"
      >
        <!-- Search Input (if searchable or options > 8) -->
        <div v-if="searchable && normalizedOptions.length > 6" class="p-2 border-b border-stone-100 dark:border-stone-800/80">
          <div class="relative">
            <svg xmlns="http://www.w3.org/2000/svg" class="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input 
              ref="searchInputRef"
              v-model="searchQuery" 
              type="text" 
              placeholder="Search..." 
              class="w-full pl-8 pr-3 py-1.5 text-xs bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-none focus:border-[#C5A059]"
              @click.stop
            />
          </div>
        </div>

        <!-- Options List -->
        <div 
          ref="optionsContainerRef"
          class="max-h-60 overflow-y-auto overflow-x-hidden p-1 space-y-0.5 custom-select-scroll"
        >
          <!-- Empty State -->
          <div 
            v-if="filteredOptions.length === 0" 
            class="px-3 py-4 text-center text-xs text-stone-400 dark:text-stone-500 italic"
          >
            No options available
          </div>

          <!-- Option Items -->
          <div
            v-for="(option, idx) in filteredOptions"
            :id="`${listboxId}-option-${idx}`"
            :key="option.key"
            role="option"
            :aria-selected="isSelected(option)"
            :aria-disabled="option.disabled"
            @mouseenter="highlightedIndex = idx"
            @click.stop="selectOption(option)"
            class="group relative flex items-center justify-between px-3 py-2 rounded-xl text-xs md:text-sm font-medium transition cursor-pointer"
            :class="[
              option.disabled ? 'opacity-40 cursor-not-allowed pointer-events-none' : '',
              isSelected(option)
                ? 'bg-[#C5A059]/15 text-[#8B263E] dark:text-[#E6C98A] font-semibold'
                : highlightedIndex === idx
                  ? 'bg-stone-100 dark:bg-stone-800/80 text-stone-900 dark:text-stone-100'
                  : 'text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800/50'
            ]"
          >
            <div class="flex items-center gap-2.5 min-w-0 flex-1">
              <!-- Swatch Dot -->
              <span 
                v-if="option.colorCode" 
                class="w-3.5 h-3.5 rounded-full border border-stone-300/80 dark:border-stone-600/80 shrink-0 shadow-2xs"
                :style="{ backgroundColor: option.colorCode }"
              />

              <!-- Label -->
              <span class="truncate">{{ option.label }}</span>

              <!-- Sublabel -->
              <span 
                v-if="option.sublabel" 
                class="text-[11px] font-mono opacity-60 truncate ml-1"
              >
                {{ option.sublabel }}
              </span>
            </div>

            <!-- Custom Checkmark for Selected State (Never OS-native blue!) -->
            <span 
              v-if="isSelected(option)" 
              class="shrink-0 ml-2 text-[#8B263E] dark:text-[#E6C98A]"
              aria-hidden="true"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
              </svg>
            </span>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'

export interface SelectOption {
  value: any
  label: string
  sublabel?: string
  colorCode?: string
  disabled?: boolean
  icon?: any
  key?: string | number
}

const props = withDefaults(defineProps<{
  modelValue?: any
  options?: any[]
  placeholder?: string
  disabled?: boolean
  required?: boolean
  id?: string
  name?: string
  size?: 'sm' | 'md' | 'lg'
  variant?: 'default' | 'surface' | 'ghost'
  error?: string | boolean
  searchable?: boolean
  ariaLabel?: string
  triggerClass?: string
  menuClass?: string
  valueKey?: string
  labelKey?: string
  sublabelKey?: string
  colorKey?: string
}>(), {
  modelValue: undefined,
  options: () => [],
  placeholder: 'Select...',
  disabled: false,
  required: false,
  size: 'md',
  variant: 'default',
  error: false,
  searchable: false,
  triggerClass: '',
  menuClass: '',
  valueKey: 'value',
  labelKey: 'label',
  sublabelKey: 'sublabel',
  colorKey: 'colorCode'
})

const emit = defineEmits<{
  (e: 'update:modelValue', val: any): void
  (e: 'change', val: any): void
}>()

// Internal Unique IDs
const uniqueId = `app-select-${Math.random().toString(36).substring(2, 9)}`
const triggerId = computed(() => props.id || `${uniqueId}-trigger`)
const listboxId = `${uniqueId}-listbox`

// State
const isOpen = ref(false)
const searchQuery = ref('')
const openDirection = ref<'down' | 'up'>('down')
const highlightedIndex = ref(-1)

// DOM Refs
const selectRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLButtonElement | null>(null)
const listboxRef = ref<HTMLElement | null>(null)
const searchInputRef = ref<HTMLInputElement | null>(null)
const optionsContainerRef = ref<HTMLElement | null>(null)

// Normalize options to unified format
const normalizedOptions = computed<SelectOption[]>(() => {
  if (!Array.isArray(props.options)) return []

  return props.options.map((opt, index) => {
    if (opt === null || opt === undefined) {
      return { value: '', label: '', key: index }
    }
    if (typeof opt === 'string' || typeof opt === 'number' || typeof opt === 'boolean') {
      return {
        value: opt,
        label: String(opt),
        key: `${opt}-${index}`
      }
    }
    // Object format
    const val = opt[props.valueKey] !== undefined ? opt[props.valueKey] : opt.value !== undefined ? opt.value : opt.id
    const lbl = opt[props.labelKey] !== undefined ? opt[props.labelKey] : opt.label !== undefined ? opt.label : (opt.name || String(val))
    const sublbl = opt[props.sublabelKey] !== undefined ? opt[props.sublabelKey] : (opt.sublabel || opt.code)
    const color = opt[props.colorKey] !== undefined ? opt[props.colorKey] : (opt.colorCode || opt.code?.startsWith('#') ? opt.code : undefined)

    return {
      value: val,
      label: String(lbl ?? ''),
      sublabel: sublbl ? String(sublbl) : undefined,
      colorCode: color,
      disabled: Boolean(opt.disabled),
      icon: opt.icon,
      key: `${val}-${index}`
    }
  })
})

// Filtered options based on search query
const filteredOptions = computed(() => {
  if (!props.searchable || !searchQuery.value.trim()) {
    return normalizedOptions.value
  }
  const q = searchQuery.value.toLowerCase().trim()
  return normalizedOptions.value.filter(opt => 
    opt.label.toLowerCase().includes(q) || (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
  )
})

// Find current selected option
const selectedOption = computed<SelectOption | undefined>(() => {
  return normalizedOptions.value.find(opt => isSelected(opt))
})

const displayLabel = computed(() => {
  if (selectedOption.value && selectedOption.value.value !== '' && selectedOption.value.value !== null && selectedOption.value.value !== undefined) {
    return selectedOption.value.label
  }
  return props.placeholder
})

const isSelected = (opt: SelectOption) => {
  if (props.modelValue === undefined || props.modelValue === null) {
    return opt.value === '' || opt.value === null || opt.value === undefined
  }
  return String(opt.value) === String(props.modelValue)
}

// Styling Classes
const sizeClasses = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'px-3 py-1.5 text-xs rounded-xl h-8'
    case 'lg':
      return 'px-4 py-3 text-base rounded-2xl h-12'
    case 'md':
    default:
      return 'px-3.5 py-2.5 text-xs md:text-sm rounded-xl h-10'
  }
})

const variantClasses = computed(() => {
  switch (props.variant) {
    case 'surface':
      return 'bg-stone-50/80 dark:bg-stone-900/80 border text-stone-900 dark:text-stone-100'
    case 'ghost':
      return 'bg-transparent border border-transparent hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-900 dark:text-stone-100'
    case 'default':
    default:
      return 'bg-white dark:bg-[#1E1B20] border text-stone-900 dark:text-stone-100 shadow-2xs'
  }
})

// Flip placement calculation
const checkPlacement = () => {
  if (!triggerRef.value) return
  const rect = triggerRef.value.getBoundingClientRect()
  const spaceBelow = window.innerHeight - rect.bottom
  const spaceAbove = rect.top
  
  if (spaceBelow < 250 && spaceAbove > spaceBelow) {
    openDirection.value = 'up'
  } else {
    openDirection.value = 'down'
  }
}

const toggleDropdown = () => {
  if (props.disabled) return
  if (isOpen.value) {
    closeDropdown()
  } else {
    openDropdown()
  }
}

const openDropdown = () => {
  if (props.disabled) return
  checkPlacement()
  isOpen.value = true
  searchQuery.value = ''
  
  // Set initial highlighted index to current selection
  const selectedIdx = filteredOptions.value.findIndex(opt => isSelected(opt))
  highlightedIndex.value = selectedIdx >= 0 ? selectedIdx : 0

  nextTick(() => {
    if (props.searchable && searchInputRef.value) {
      searchInputRef.value.focus()
    }
    scrollHighlightedIntoView()
  })
}

const closeDropdown = () => {
  isOpen.value = false
  highlightedIndex.value = -1
  searchQuery.value = ''
}

const selectOption = (opt: SelectOption) => {
  if (opt.disabled) return
  emit('update:modelValue', opt.value)
  emit('change', opt.value)
  closeDropdown()
  triggerRef.value?.focus()
}

const scrollHighlightedIntoView = () => {
  if (!optionsContainerRef.value || highlightedIndex.value < 0) return
  const container = optionsContainerRef.value
  const target = container.children[highlightedIndex.value] as HTMLElement
  if (target) {
    const containerTop = container.scrollTop
    const containerBottom = containerTop + container.clientHeight
    const elemTop = target.offsetTop
    const elemBottom = elemTop + target.clientHeight

    if (elemTop < containerTop) {
      container.scrollTop = elemTop
    } else if (elemBottom > containerBottom) {
      container.scrollTop = elemBottom - container.clientHeight
    }
  }
}

// Keyboard Navigation
let typeaheadBuffer = ''
let typeaheadTimer: any = null

const onKeyDown = (e: KeyboardEvent) => {
  if (props.disabled) return

  switch (e.key) {
    case 'Enter':
    case ' ':
      if (!isOpen.value) {
        e.preventDefault()
        openDropdown()
      } else if (highlightedIndex.value >= 0 && highlightedIndex.value < filteredOptions.value.length) {
        e.preventDefault()
        selectOption(filteredOptions.value[highlightedIndex.value])
      }
      break

    case 'ArrowDown':
      e.preventDefault()
      if (!isOpen.value) {
        openDropdown()
      } else {
        if (highlightedIndex.value < filteredOptions.value.length - 1) {
          highlightedIndex.value++
          scrollHighlightedIntoView()
        }
      }
      break

    case 'ArrowUp':
      e.preventDefault()
      if (!isOpen.value) {
        openDropdown()
      } else {
        if (highlightedIndex.value > 0) {
          highlightedIndex.value--
          scrollHighlightedIntoView()
        }
      }
      break

    case 'Escape':
      if (isOpen.value) {
        e.preventDefault()
        closeDropdown()
        triggerRef.value?.focus()
      }
      break

    case 'Tab':
      if (isOpen.value) {
        closeDropdown()
      }
      break

    case 'Home':
      if (isOpen.value) {
        e.preventDefault()
        highlightedIndex.value = 0
        scrollHighlightedIntoView()
      }
      break

    case 'End':
      if (isOpen.value) {
        e.preventDefault()
        highlightedIndex.value = filteredOptions.value.length - 1
        scrollHighlightedIntoView()
      }
      break

    default:
      // Typeahead for fast single-letter or search selection
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        clearTimeout(typeaheadTimer)
        typeaheadBuffer += e.key.toLowerCase()
        typeaheadTimer = setTimeout(() => {
          typeaheadBuffer = ''
        }, 500)

        const matchIdx = filteredOptions.value.findIndex(opt => 
          opt.label.toLowerCase().startsWith(typeaheadBuffer)
        )
        if (matchIdx >= 0) {
          if (!isOpen.value) {
            selectOption(filteredOptions.value[matchIdx])
          } else {
            highlightedIndex.value = matchIdx
            scrollHighlightedIntoView()
          }
        }
      }
      break
  }
}

// Click outside handler
const handleClickOutside = (event: MouseEvent) => {
  if (selectRef.value && !selectRef.value.contains(event.target as Node)) {
    closeDropdown()
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
  window.addEventListener('resize', checkPlacement)
  window.addEventListener('scroll', checkPlacement, true)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  window.removeEventListener('resize', checkPlacement)
  window.removeEventListener('scroll', checkPlacement, true)
})
</script>

<style scoped>
.custom-select-scroll::-webkit-scrollbar {
  width: 5px;
}
.custom-select-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.custom-select-scroll::-webkit-scrollbar-thumb {
  background: rgba(150, 150, 150, 0.25);
  border-radius: 9999px;
}
.custom-select-scroll::-webkit-scrollbar-thumb:hover {
  background: rgba(150, 150, 150, 0.45);
}
</style>
