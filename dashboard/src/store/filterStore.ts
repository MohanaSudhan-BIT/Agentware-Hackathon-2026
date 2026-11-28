import { create } from 'zustand'
import { type FilterState } from '@/types/api'

interface FilterStoreState {
  filters: FilterState
  setFilters: (filters: Partial<FilterState>) => void
  resetFilters: () => void
  syncToUrl: () => void
  hydrateFromUrl: () => void
}

const DEFAULT_FILTERS: FilterState = {
  search: '',
  source: 'all',
  score_min: 0.7,
  location: 'all',
  salary_min: 0,
  date_range: '7d',
  status: 'all',
  page: 1,
  page_size: 25,
  sort_by: 'score',
  sort_order: 'desc',
}

export const useFilterStore = create<FilterStoreState>((set, get) => ({
  filters: DEFAULT_FILTERS,

  setFilters: (newFilters) => {
    set({ filters: { ...get().filters, ...newFilters } })
    get().syncToUrl()
  },

  resetFilters: () => {
    set({ filters: DEFAULT_FILTERS })
    get().syncToUrl()
  },

  syncToUrl: () => {
    const { filters } = get()
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== DEFAULT_FILTERS[key as keyof FilterState] && value !== undefined && value !== '') {
        params.set(key, String(value))
      }
    })
    const newUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`
    window.history.replaceState({}, '', newUrl)
  },

  hydrateFromUrl: () => {
    const params = new URLSearchParams(window.location.search)
    const newFilters: Record<string, string | number | boolean> = { ...DEFAULT_FILTERS }
    params.forEach((value, key) => {
      if (key in newFilters) {
        const defaultValue = DEFAULT_FILTERS[key as keyof FilterState]
        if (typeof defaultValue === 'number') {
          newFilters[key] = Number(value)
        } else if (typeof defaultValue === 'boolean') {
          newFilters[key] = value === 'true'
        } else {
          newFilters[key] = value
        }
      }
    })
    set({ filters: newFilters as unknown as FilterState })
  },
}))