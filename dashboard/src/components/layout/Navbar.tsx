import { useState, useEffect } from 'react'
import { Link, useLocation, NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Search,
  FileText,
  Shield,
  Settings,
  Sun,
  Moon,
  Menu,
  X,
  Wifi,
  WifiOff,
  User,
  LogOut,
  ChevronDown,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUIStore } from '@/store/uiStore'
import { useWebSocket } from '@/hooks/useWebSocket'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/jobs', label: 'Jobs', icon: Search },
  { path: '/applications', label: 'Applications', icon: FileText },
  { path: '/safety', label: 'Safety', icon: Shield },
  { path: '/settings', label: 'Settings', icon: Settings },
] as const

export function Navbar() {
  const location = useLocation()
  const { theme, toggleTheme, toggleSidebar, sidebarOpen, addToast } = useUIStore()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const ws = useWebSocket()

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location])

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
      <div className="flex h-full items-center justify-between px-4 gap-4">
        {/* Left: Logo + Desktop Nav */}
        <div className="flex items-center gap-6 hidden md:flex">
          <Link to="/" className="flex items-center gap-2 font-mono font-bold text-lg text-foreground hover:opacity-80 transition-opacity">
            <Shield className="h-5 w-5 text-primary" />
            <span>JobAgent</span>
          </Link>

          <nav className="flex items-center gap-1" role="navigation" aria-label="Main navigation">
            {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  )
                }
                aria-current={location.pathname === path ? 'page' : undefined}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Mobile: Hamburger + Logo */}
        <div className="flex items-center gap-4 md:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
          <Link to="/" className="flex items-center gap-2 font-mono font-bold text-lg text-foreground">
            <Shield className="h-5 w-5 text-primary" />
            <span>JobAgent</span>
          </Link>
        </div>

        {/* Right: Status + Theme + User */}
        <div className="flex items-center gap-2">
          {/* Connection Status */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" disabled>
                {ws.isConnected ? (
                  <Wifi className="h-4 w-4 text-green-500" aria-hidden="true" />
                ) : (
                  <WifiOff className="h-4 w-4 text-destructive" aria-hidden="true" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" align="start">
              {ws.isConnected ? 'Connected to agent' : 'Disconnected - reconnecting...'}
            </TooltipContent>
          </Tooltip>

          {/* Theme Toggle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="h-8 w-8"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" align="end">
              {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </TooltipContent>
          </Tooltip>

          {/* Sidebar Toggle (Desktop) */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={toggleSidebar} className="h-8 w-8 hidden md:flex">
                <ChevronDown className={cn('h-4 w-4 transition-transform', sidebarOpen ? 'rotate-180' : '')} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" align="end">
              Toggle sidebar
            </TooltipContent>
          </Tooltip>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 rounded-full" onClick={() => setUserMenuOpen(!userMenuOpen)}>
                <Avatar className="h-8 w-8">
                  <AvatarImage src="/avatar.png" alt="User" />
                  <AvatarFallback className="bg-primary text-primary-foreground">JD</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-mono text-xs">Account</DropdownMenuLabel>
              <DropdownMenuItem asChild>
                <Link to="/settings" className="flex items-center gap-2" onClick={() => setUserMenuOpen(false)}>
                  <User className="h-4 w-4" />
                  Profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/settings" className="flex items-center gap-2" onClick={() => setUserMenuOpen(false)}>
                  <Settings className="h-4 w-4" />
                  Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => addToast({ type: 'info', title: 'Signed out', duration: 3000 })}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-background animate-in">
          <nav className="px-4 py-3 space-y-1" role="navigation" aria-label="Mobile navigation">
            {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg text-base font-medium transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                  )
                }
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
  )
}