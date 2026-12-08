import { computed } from 'vue'

export const useGlobalSearch = () => {
  const searchQuery = useState<string>('globalSearchQuery', () => '')
  const route = useRoute()

  const placeholder = computed(() => {
    const path = route.path
    if (path === '/dashboard' || path === '/') {
      return 'Search metrics, fabrics, quick actions...'
    }
    if (path.startsWith('/inventory')) {
      return 'Search fabrics, SKU, color or silk patterns...'
    }
    if (path.startsWith('/sales')) {
      return 'Search invoices, customers, receipts...'
    }
    if (path.startsWith('/reports')) {
      return 'Search sales reports, revenue, analytics...'
    }
    if (path.startsWith('/users')) {
      return 'Search staff members, cashiers, roles...'
    }
    if (path.startsWith('/groups')) {
      return 'Search permission groups & roles...'
    }
    if (path.startsWith('/activity-logs')) {
      return 'Search audit logs, actions, dates...'
    }
    if (path.startsWith('/categories')) {
      return 'Search silk & fabric categories...'
    }
    if (path.startsWith('/colors')) {
      return 'Search silk color palette swatches & codes...'
    }
    if (path.startsWith('/units')) {
      return 'Search measurement units (meter, kben...)...'
    }
    if (path.startsWith('/adjustments')) {
      return 'Search stock adjustments & notes...'
    }
    return 'Search fabrics, invoices, customers...'
  })

  const clear = () => {
    searchQuery.value = ''
  }

  return {
    searchQuery,
    placeholder,
    clear
  }
}
