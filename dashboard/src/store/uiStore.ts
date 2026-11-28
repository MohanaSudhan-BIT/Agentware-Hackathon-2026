import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { toast as shadcnToast } from '@/hooks/use-toast'

interface UIState {
  theme: 'dark' | 'light'
  sidebarOpen: boolean
  density: 'compact' | 'comfortable'
  toasts: Toast[]
  setTheme: (theme: 'dark' | 'light') => void
  toggleTheme: () => void
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  setDensity: (density: 'compact' | 'comfortable') => void
  addToast: (toast: Omit<Toast, 'id'>) => string
  removeToast: (id: string) => void
}

interface Toast {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message?: string
  duration?: number
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      sidebarOpen: true,
      density: 'compact',
      toasts: [],

      setTheme: (theme) => {
        set({ theme })
        document.documentElement.classList.toggle('light', theme === 'light')
      },

      toggleTheme: () => {
        const newTheme = get().theme === 'dark' ? 'light' : 'dark'
        get().setTheme(newTheme)
      },

      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      toggleSidebar: () => set({ sidebarOpen: !get().sidebarOpen }),

      setDensity: (density) => set({ density }),

      addToast: (toast) => {
        const id = Math.random().toString(36).substring(2, 15)
        const newToast = { ...toast, id }
        set({ toasts: [...get().toasts, newToast] })
        shadcnToast({
          title: toast.title,
          description: toast.message,
          variant: toast.type === 'error' ? 'destructive' : 'default',
        })
        if (toast.duration !== 0) {
          setTimeout(() => get().removeToast(id), toast.duration || 5000)
        }
        return id
      },

      removeToast: (id) => set({ toasts: get().toasts.filter(t => t.id !== id) }),
    }),
    {
      name: 'ui-store',
      partialize: (state) => ({
        theme: state.theme,
        sidebarOpen: state.sidebarOpen,
        density: state.density,
      }),
    }
  )
)