import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Navbar } from './Navbar'
import { cn } from '@/lib/utils'
import { useUIStore } from '@/store/uiStore'

export function Layout() {
  const { sidebarOpen } = useUIStore()

  return (
    <div className="min-h-screen bg-background font-sans">
      <Navbar />
      <div className={cn('transition-all duration-200', 'pt-14')}>
        <div className={cn('flex', sidebarOpen ? 'md:pl-64' : 'md:pl-14')}>
          <Sidebar />
          <main
            className={cn(
              'flex-1 min-w-0 transition-all duration-200',
            )}
            id="main-content"
            role="main"
          >
            <div className="p-4 md:p-6 lg:p-8">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
