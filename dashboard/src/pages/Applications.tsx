import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { type Application } from '@/types/api'
import { formatRelativeTime, cn } from '@/lib/utils'
import { Clock, CheckCircle, Loader2, XCircle, Award, Eye, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'

const STATUS_CONFIG = {
  pending_approval: { icon: Clock, color: 'text-yellow-500', label: 'Pending', bg: 'bg-yellow-500/10' },
  applied: { icon: Loader2, color: 'text-blue-500', label: 'Applied', bg: 'bg-blue-500/10' },
  screening: { icon: CheckCircle, color: 'text-purple-500', label: 'Screening', bg: 'bg-purple-500/10' },
  interview: { icon: Award, color: 'text-orange-500', label: 'Interview', bg: 'bg-orange-500/10' },
  offer: { icon: Award, color: 'text-green-500', label: 'Offer', bg: 'bg-green-500/10' },
  rejected: { icon: XCircle, color: 'text-red-500', label: 'Rejected', bg: 'bg-red-500/10' },
  accepted: { icon: CheckCircle, color: 'text-green-500', label: 'Accepted', bg: 'bg-green-500/10' },
} as const

const STATUS_ORDER = ['pending_approval', 'applied', 'screening', 'interview', 'offer', 'rejected', 'accepted'] as const

function StatusBadge({ status }: { status: Application['status'] }) {
  const config = STATUS_CONFIG[status]
  const Icon = config.icon
  return (
    <Badge variant="outline" className={cn('gap-1', config.bg, config.color)}>
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  )
}

function ApplicationCard({ app }: { app: Application }) {
  return (
    <div className="bg-card border border-border rounded-lg p-4 hover:border-primary/50 transition-colors">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-mono text-sm font-medium text-foreground truncate">{app.job.title}</h4>
            <span className="text-xs text-muted-foreground">{app.job.company}</span>
            <StatusBadge status={app.status} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground font-mono">{app.job.location} • {formatRelativeTime(app.submitted_at || app.updated_at)}</p>
          {app.job.salary_min && (
            <p className="mt-1 text-xs text-muted-foreground">
              ${(app.job.salary_min / 1000).toFixed(0)}k - {app.job.salary_max ? `$${(app.job.salary_max / 1000).toFixed(0)}k` : 'Negotiable'}
            </p>
          )}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></svg>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem className="gap-2"><Eye className="h-4 w-4" /> View Details</DropdownMenuItem>
            <DropdownMenuItem className="gap-2"><ExternalLink className="h-4 w-4" /> Open Job</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="gap-2 text-destructive">Withdraw Application</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {app.timeline.length > 0 && (
        <div className="mt-4 pt-4 border-t border-border">
          <div className="space-y-2">
            {app.timeline.slice(-3).map((event) => {
              const eventConfig = STATUS_CONFIG[event.status]
              const EventIcon = eventConfig?.icon || Clock
              return (
                <div key={event.id} className="flex items-center gap-3 text-xs">
                  <EventIcon className={cn('h-3 w-3 shrink-0', eventConfig?.color || 'text-muted-foreground')} />
                  <span className="text-muted-foreground">{formatRelativeTime(event.timestamp)}</span>
                  <span className="font-medium text-foreground">{eventConfig?.label || event.status}</span>
                  {event.note && <span className="text-muted-foreground">— {event.note}</span>}
                </div>
              )
            })}
            {app.timeline.length > 3 && (
              <Button variant="ghost" size="sm" className="text-xs h-auto px-2 text-muted-foreground hover:text-foreground">
                View all {app.timeline.length} events
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function PipelineColumn({ status, applications }: { status: Application['status']; applications: Application[] }) {
  const config = STATUS_CONFIG[status]
  const Icon = config.icon

  return (
    <div className="flex-1 min-w-[280px] max-w-[320px]">
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-2">
          <Icon className={cn('h-5 w-5', config.color)} />
          <h3 className="font-medium text-foreground">{config.label}</h3>
          <Badge variant="secondary" className="ml-auto">{applications.length}</Badge>
        </div>
      </div>
      <ScrollArea className="h-[500px]">
        <div className="space-y-3 p-1">
          {applications.length === 0 ? (
            <div className="text-center text-muted-foreground py-8 text-sm">No applications</div>
          ) : (
            applications.map(app => <ApplicationCard key={app.id} app={app} />)
          )}
        </div>
      </ScrollArea>
    </div>
  )
}

function TimelineView({ applications }: { applications: Application[] }) {
  const sortedApps = [...applications].sort((a, b) =>
    new Date(b.submitted_at || b.updated_at).getTime() - new Date(a.submitted_at || a.updated_at).getTime()
  )

  return (
    <ScrollArea className="h-[600px]">
      <div className="space-y-4">
        {sortedApps.length === 0 ? (
          <div className="text-center text-muted-foreground py-12">No applications yet</div>
        ) : (
          sortedApps.map(app => {
            const config = STATUS_CONFIG[app.status]
            return (
              <div key={app.id} className="flex gap-4">
                <div className="flex flex-col items-center shrink-0">
                  <div className={cn('w-3 h-3 rounded-full border-2', config.bg, config.color)} />
                  <div className="w-0.5 h-full bg-border mt-1 flex-1" />
                </div>
                <div className="flex-1 bg-card border border-border rounded-lg p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-mono text-sm font-medium text-foreground truncate">{app.job.title}</h4>
                        <span className="text-xs text-muted-foreground">{app.job.company}</span>
                        <StatusBadge status={app.status} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{app.job.location} • {formatRelativeTime(app.submitted_at || app.updated_at)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground font-mono">{formatRelativeTime(app.submitted_at || app.updated_at)}</span>
                    </div>
                  </div>
                  {app.timeline.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-border">
                      <div className="space-y-1">
                        {app.timeline.slice(-2).map(event => {
                          const eventConfig = STATUS_CONFIG[event.status]
                          const EventIcon = eventConfig?.icon || Clock
                          return (
                            <div key={event.id} className="flex items-center gap-2 text-xs text-muted-foreground">
                              <EventIcon className="h-3 w-3" />
                              <span>{formatRelativeTime(event.timestamp)}</span>
                              <span className="font-medium text-foreground">{eventConfig?.label || event.status}</span>
                              {event.note && <span>— {event.note}</span>}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </ScrollArea>
  )
}

export function Applications() {
  const { data, isLoading } = useQuery({
    queryKey: ['applications'],
    queryFn: () => api.getApplications({ page: 1, page_size: 100 }),
  })

  const applications = data?.items || []

  const pipelineData = STATUS_ORDER.reduce((acc, status) => {
    acc[status] = applications.filter(a => a.status === status)
    return acc
  }, {} as Record<Application['status'], Application[]>)

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <Card><CardContent className="p-6"><Skeleton className="h-8 w-1/4" /></CardContent></Card>
        <Card><CardContent className="p-6"><Skeleton className="h-64 w-full" /></CardContent></Card>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-mono font-bold text-foreground">Applications</h1>
          <p className="text-muted-foreground mt-1">Track your job applications through the pipeline</p>
        </div>
      </div>

      {/* Pipeline View */}
      <Card>
        <CardHeader>
          <CardTitle>Pipeline</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="flex overflow-x-auto pb-4">
            {STATUS_ORDER.map(status => (
              <PipelineColumn key={status} status={status} applications={pipelineData[status]} />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Timeline View */}
      <Card>
        <CardHeader>
          <CardTitle>Timeline</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <TimelineView applications={applications} />
        </CardContent>
      </Card>
    </div>
  )
}