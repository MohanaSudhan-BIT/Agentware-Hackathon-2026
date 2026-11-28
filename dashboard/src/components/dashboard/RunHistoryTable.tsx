import { formatRelativeTime, cn } from '@/lib/utils'
import { Play, CheckCircle, AlertCircle, XCircle, Loader2 } from 'lucide-react'
import { type RunSummary } from '@/types/api'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface RunHistoryTableProps {
  runs: RunSummary[]
  onRunNow?: () => void
  onViewLogs?: (runId: string) => void
  loading?: boolean
}

const STATUS_CONFIG = {
  running: { icon: Loader2, color: 'text-blue-500', label: 'Running', bg: 'bg-blue-500/10' },
  completed: { icon: CheckCircle, color: 'text-green-500', label: 'Completed', bg: 'bg-green-500/10' },
  failed: { icon: AlertCircle, color: 'text-red-500', label: 'Failed', bg: 'bg-red-500/10' },
  killed: { icon: XCircle, color: 'text-orange-500', label: 'Killed', bg: 'bg-orange-500/10' },
} as const

export function RunHistoryTable({ runs, onRunNow, onViewLogs, loading }: RunHistoryTableProps) {
  if (loading) {
    return (
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="p-4 border-b border-border font-medium">Recent Runs</div>
        <div className="divide-y divide-border">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 animate-pulse">
              <div className="h-4 w-1/4 bg-muted rounded mb-2" />
              <div className="h-3 w-1/2 bg-muted rounded" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h3 className="font-medium text-foreground">Recent Runs</h3>
        {onRunNow && (
          <Button size="sm" onClick={onRunNow} className="gap-1">
            <Play className="h-4 w-4" />
            Run Now
          </Button>
        )}
      </div>
      <div className="divide-y divide-border">
        {runs.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            No runs yet. Click "Run Now" to start your first job search.
          </div>
        ) : (
          runs.map((run) => {
            const statusConfig = STATUS_CONFIG[run.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.failed
            const StatusIcon = statusConfig.icon

            return (
              <div
                key={run.id}
                className="p-4 hover:bg-accent/50 transition-colors cursor-pointer"
                onClick={() => onViewLogs?.(run.id)}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <StatusIcon className={cn('h-4 w-4 shrink-0', statusConfig.color)} />
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-medium text-foreground truncate">
                        {run.id.slice(0, 8)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatRelativeTime(run.started_at)} • {run.sources.join(', ')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <Badge variant="outline" className={cn(statusConfig.bg, statusConfig.color)}>
                      {statusConfig.label}
                    </Badge>
                    <div className="hidden sm:flex items-center gap-4 text-xs text-muted-foreground font-mono">
                      <span>Found: <span className="text-foreground">{run.jobs_found}</span></span>
                      <span>Scored: <span className="text-foreground">{run.jobs_scored}</span></span>
                      <span>Applied: <span className="text-foreground">{run.jobs_applied}</span></span>
                    </div>
                    {run.duration_ms && (
                      <span className="text-xs text-muted-foreground font-mono">
                        {Math.round(run.duration_ms / 1000)}s
                      </span>
                    )}
                  </div>
                </div>
                {run.error && (
                  <div className="mt-2 text-xs text-red-500 font-mono truncate" title={run.error}>
                    Error: {run.error}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}