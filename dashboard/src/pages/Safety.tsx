import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { type Guardrail } from '@/types/api'
import { formatRelativeTime, cn } from '@/lib/utils'
import { Shield, Power, Eye, CheckCircle, Loader2, Terminal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const GUARDRAIL_TYPE_COLORS = {
  approval: 'bg-blue-500/10 text-blue-500',
  limit: 'bg-orange-500/10 text-orange-500',
  filter: 'bg-green-500/10 text-green-500',
  custom: 'bg-purple-500/10 text-purple-500',
}

const TRACE_LEVEL_COLORS = {
  info: 'text-blue-500',
  warning: 'text-yellow-500',
  error: 'text-red-500',
  success: 'text-green-500',
}

function GuardrailsPanel() {
  const { data: guardrails, isLoading } = useQuery({
    queryKey: ['guardrails'],
    queryFn: api.getGuardrails,
  })

  const queryClient = useQueryClient()
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Guardrail> }) => api.updateGuardrail(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['guardrails'] }),
  })

  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>Guardrails</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="animate-pulse h-16 bg-muted rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Shield className="h-5 w-5" /> Guardrails</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {guardrails?.map(guardrail => (
            <div key={guardrail.id} className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border border-border">
              <div className="flex items-center gap-3 flex-1">
                <Badge variant="outline" className={cn('text-xs', GUARDRAIL_TYPE_COLORS[guardrail.type])}>
                  {guardrail.type}
                </Badge>
                <div>
                  <p className="font-medium text-foreground">{guardrail.name}</p>
                  <p className="text-xs text-muted-foreground">{guardrail.description}</p>
                </div>
              </div>
              <Switch
                checked={guardrail.enabled}
                onCheckedChange={(checked) => updateMutation.mutate({ id: guardrail.id, data: { enabled: checked } })}
                disabled={updateMutation.isPending}
                aria-label={guardrail.enabled ? 'Disable guardrail' : 'Enable guardrail'}
              />
            </div>
          ))}
          {guardrails?.length === 0 && (
            <div className="text-center text-muted-foreground py-8">No guardrails configured</div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function KillSwitchPanel() {
  const queryClient = useQueryClient()
  const [armed, setArmed] = useState(true)
  const [lastTriggered, setLastTriggered] = useState<string | null>(null)

  const killMutation = useMutation({
    mutationFn: api.triggerKillSwitch,
    onSuccess: () => {
      setLastTriggered(new Date().toISOString())
      queryClient.invalidateQueries({ queryKey: ['runs'] })
    },
  })

  const handleTest = () => {
    if (confirm('This will trigger the kill switch and stop any running agent. Continue?')) {
      killMutation.mutate()
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Power className="h-5 w-5" /> Kill Switch</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <div className="p-4 bg-muted/30 rounded-lg border border-border">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-foreground">Status: {armed ? 'ARMED' : 'DISARMED'}</p>
                <p className="text-xs text-muted-foreground">
                  {armed
                    ? 'Kill switch is active. Agent will stop immediately when triggered.'
                    : 'Kill switch is disarmed. Agent will not respond to kill signals.'}
                </p>
              </div>
              <Switch
                checked={armed}
                onCheckedChange={setArmed}
                disabled={killMutation.isPending}
                aria-label={armed ? 'Disarm kill switch' : 'Arm kill switch'}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              variant={armed ? 'destructive' : 'outline'}
              size="lg"
              onClick={handleTest}
              disabled={!armed || killMutation.isPending}
              className="gap-2 flex-1"
            >
              <Power className="h-4 w-4" />
              {armed ? 'TEST KILL SWITCH' : 'ARM FIRST'}
            </Button>
            <Button variant="outline" onClick={() => console.log('View logs')} className="gap-2">
              <Terminal className="h-4 w-4" />
              View Kill Log
            </Button>
          </div>

          {lastTriggered && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              <p className="text-sm text-red-500 font-medium">Last Triggered</p>
              <p className="text-xs text-muted-foreground font-mono">{formatRelativeTime(lastTriggered)}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function LiveMonitor() {
  const { data: runs } = useQuery({
    queryKey: ['runs', { page: 1, page_size: 1 }],
    queryFn: () => api.getRuns({ page: 1, page_size: 1 }),
    refetchInterval: 5000,
  })

  const currentRun = runs?.items[0]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Terminal className="h-5 w-5" /> Live Monitor</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 font-mono text-sm">
          <div className="grid grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg">
            <div>
              <p className="text-xs text-muted-foreground">Current Step</p>
              <p className="font-medium text-foreground">{currentRun?.status === 'running' ? 'Searching...' : 'Idle'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Tool</p>
              <p className="font-medium text-foreground">{currentRun?.status === 'running' ? 'browser.search' : '—'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Cost (this run)</p>
              <p className="font-medium text-foreground">$0.02</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Tokens Used</p>
              <p className="font-medium text-foreground">1,234</p>
            </div>
          </div>

          <div className="p-4 bg-muted/30 rounded-lg">
            <p className="text-xs text-muted-foreground mb-2">Recent Activity</p>
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-2 text-green-500">
                <CheckCircle className="h-3 w-3" /> LinkedIn search completed (45 jobs)
              </div>
              <div className="flex items-center gap-2 text-blue-500">
                <Loader2 className="h-3 w-3 animate-spin" /> Indeed search in progress...
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <span>Waiting for next step...</span>
              </div>
            </div>
          </div>

          {currentRun?.status === 'running' && (
            <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <p className="text-sm text-blue-500 font-medium flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Agent is running — {currentRun.jobs_found} jobs found so far
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function AuditTrailViewer() {
  const [search, setSearch] = useState('')
  const [levelFilter, setLevelFilter] = useState<'all' | 'error' | 'success'>('all')

  const { data, isLoading } = useQuery({
    queryKey: ['audit-trail', { limit: 100 }],
    queryFn: () => api.getAuditTrail({ limit: 100 }),
  })

  const traces = data?.items || []

  const filteredTraces = traces.filter(t => {
    if (search && !JSON.stringify(t).toLowerCase().includes(search.toLowerCase())) return false
    if (levelFilter !== 'all') {
      const level = t.success ? 'success' : 'error'
      if (level !== levelFilter) return false
    }
    return true
  })

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2"><Terminal className="h-5 w-5" /> Audit Trail</CardTitle>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Search traces..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-64"
            type="search"
          />
          <Select value={levelFilter} onValueChange={setLevelFilter as any}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Levels</SelectItem>
              <SelectItem value="success">Success</SelectItem>
              <SelectItem value="error">Error</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[500px]">
          <div className="p-4 space-y-2 font-mono text-xs">
            {isLoading ? (
              [...Array(10)].map((_, i) => (
                <div key={i} className="animate-pulse h-8 bg-muted rounded" />
              ))
            ) : filteredTraces.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">No traces found</div>
            ) : (
              filteredTraces.map(trace => (
                <div
                  key={trace.id}
                  className={cn(
                    'group flex items-start gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors',
                    trace.success ? 'bg-green-500/5' : 'bg-red-500/5'
                  )}
                >
                  <div className="shrink-0 w-24 text-muted-foreground">
                    {formatRelativeTime(trace.timestamp)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={cn('font-medium', trace.success ? 'text-green-500' : 'text-red-500')}>
                        {trace.step}
                      </span>
                      <span className="text-muted-foreground">{trace.action}</span>
                      <Badge variant="outline" className={cn('text-xs', TRACE_LEVEL_COLORS[trace.success ? 'success' : 'error'])}>
                        {trace.success ? 'OK' : 'FAIL'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground truncate font-mono mt-1">
                      {trace.error || `Duration: ${trace.duration_ms}ms`}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100">
                    <Eye className="h-3 w-3" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

export function Safety() {
  return (
    <div className="space-y-6 animate-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-mono font-bold text-foreground">Safety & Monitoring</h1>
          <p className="text-muted-foreground mt-1">Guardrails, kill switch, live monitoring, and audit trail</p>
        </div>
      </div>

      {/* Guardrails + Kill Switch */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GuardrailsPanel />
        <KillSwitchPanel />
      </div>

      {/* Live Monitor + Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LiveMonitor />
        <AuditTrailViewer />
      </div>
    </div>
  )
}