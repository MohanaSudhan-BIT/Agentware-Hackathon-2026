import { cn } from '@/lib/utils'
import { Zap, Clock, Calendar, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

interface AgentStatusCardProps {
  status: 'idle' | 'running' | 'error'
  lastRun?: string
  nextRun?: string
  queueLength: number
  onRunNow?: () => void
  onKillSwitch?: () => void
  onViewLogs?: () => void
}

const STATUS_CONFIG = {
  idle: { icon: CheckCircle, color: 'text-green-500', label: 'Idle', bg: 'bg-green-500/10' },
  running: { icon: Loader2, color: 'text-blue-500', label: 'Running', bg: 'bg-blue-500/10' },
  error: { icon: AlertCircle, color: 'text-red-500', label: 'Error', bg: 'bg-red-500/10' },
}

export function AgentStatusCard({
  status,
  lastRun,
  nextRun,
  queueLength,
  onRunNow,
  onKillSwitch,
  onViewLogs,
}: AgentStatusCardProps) {
  const statusConfig = STATUS_CONFIG[status]
  const StatusIcon = statusConfig.icon

  return (
    <div className="bg-card border border-border rounded-lg p-4 md:p-6">
      <h3 className="font-medium text-foreground mb-4">Agent Status</h3>

      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <StatusIcon className={cn('h-5 w-5', statusConfig.color)} />
          <div>
            <p className="font-mono text-lg font-semibold text-foreground">{statusConfig.label}</p>
            <p className="text-xs text-muted-foreground">
              {status === 'running' ? 'Processing job search...' : 'Ready to search'}
            </p>
          </div>
          <Badge variant="outline" className={cn('ml-auto', statusConfig.bg, statusConfig.color)}>
            {statusConfig.label}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
          <div className="flex items-center gap-3">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Last Run</p>
              <p className="font-mono text-sm text-foreground">
                {lastRun ? formatRelativeTime(lastRun) : 'Never'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Next Run</p>
              <p className="font-mono text-sm text-foreground">
                {nextRun ? formatRelativeTime(nextRun) : 'Manual only'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Zap className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Queue</p>
              <p className="font-mono text-sm text-foreground">{queueLength} pending</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Status</p>
              <p className="font-mono text-sm text-foreground">{status === 'idle' ? 'Healthy' : 'Active'}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-4 border-t border-border">
          {onRunNow && (
            <Button onClick={onRunNow} className="gap-1 flex-1 sm:flex-none">
              <Zap className="h-4 w-4" />
              Run Now
            </Button>
          )}
          {onViewLogs && (
            <Button variant="outline" onClick={onViewLogs} className="gap-1 flex-1 sm:flex-none">
              View Logs
            </Button>
          )}
          {onKillSwitch && status === 'running' && (
            <Button variant="destructive" onClick={onKillSwitch} className="gap-1 flex-1 sm:flex-none">
              Kill Switch
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

function formatRelativeTime(date: string): string {
  const d = new Date(date)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return d.toLocaleDateString()
}