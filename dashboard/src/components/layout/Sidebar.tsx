import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Search,
  FileText,
  Shield,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUIStore } from '@/store/uiStore'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'

const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/jobs', label: 'Jobs', icon: Search },
  { path: '/applications', label: 'Applications', icon: FileText },
  { path: '/safety', label: 'Safety', icon: Shield },
  { path: '/settings', label: 'Settings', icon: Settings },
] as const

export function Sidebar() {
  const location = useLocation()
  const { sidebarOpen, toggleSidebar } = useUIStore()

  if (!sidebarOpen) {
    return (
      <aside
        className={cn(
          'fixed left-0 top-14 z-40 h-[calc(100vh-3.5rem)] w-14 bg-card border-r border-border transition-all duration-200 flex flex-col items-center',
          'md:translate-x-0'
        )}
        aria-label="Collapsed sidebar"
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10"
              onClick={toggleSidebar}
              aria-label="Expand sidebar"
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">Expand sidebar</TooltipContent>
        </Tooltip>
        <nav className="flex-1 flex flex-col items-center gap-1 px-2 py-4" aria-label="Navigation">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
            <Tooltip key={path}>
              <TooltipTrigger asChild>
                <NavLink
                  to={path}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center justify-center h-10 w-10 rounded-lg transition-colors',
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                    )
                  }
                  aria-current={location.pathname === path ? 'page' : undefined}
                  aria-label={label}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </NavLink>
              </TooltipTrigger>
              <TooltipContent side="right">{label}</TooltipContent>
            </Tooltip>
          ))}
        </nav>
      </aside>
    )
  }

  return (
    <aside
      className={cn(
        'fixed left-0 top-14 z-40 h-[calc(100vh-3.5rem)] w-64 bg-card border-r border-border transition-all duration-200 flex flex-col',
        'md:translate-x-0'
      )}
      aria-label="Sidebar navigation"
    >
      <div className="flex h-12 items-center justify-between px-4 border-b border-border">
        <span className="font-mono font-bold text-sm text-foreground">JobAgent</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={toggleSidebar}
          aria-label="Collapse sidebar"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent'
              )
            }
            aria-current={location.pathname === path ? 'page' : undefined}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-t border-border">
        <p className="text-xs text-muted-foreground font-mono text-center">
          v0.1.0 • Agentware 2026
        </p>
      </div>
    </aside>
  )
}