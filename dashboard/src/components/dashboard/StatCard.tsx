import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface StatCardProps {
  label: string
  value: string | number
  trend?: number
  icon?: React.ReactNode
  description?: string
}

export function StatCard({ label, value, trend, icon, description }: StatCardProps) {
  const trendColor = trend
    ? trend > 0
      ? 'text-green-500'
      : trend < 0
      ? 'text-red-500'
      : 'text-muted-foreground'
    : 'text-muted-foreground'

  const TrendIcon = trend
    ? trend > 0
      ? TrendingUp
      : trend < 0
      ? TrendingDown
      : Minus
    : null

  return (
    <div className="bg-card border border-border rounded-lg p-4 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
          <p className="mt-1 text-2xl md:text-3xl font-mono font-bold text-foreground">{value}</p>
          {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
        </div>
        <div className={cn('flex items-center gap-1 shrink-0', trendColor)}>
          {icon && <span className="text-muted-foreground">{icon}</span>}
          {trend !== undefined && trend !== 0 && TrendIcon && (
            <span className="flex items-center gap-1 text-xs font-medium">
              <TrendIcon className="h-3 w-3" />
              {Math.abs(trend)}%
            </span>
          )}
        </div>
      </div>
    </div>
  )
}