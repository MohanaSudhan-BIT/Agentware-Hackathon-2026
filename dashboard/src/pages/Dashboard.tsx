import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { StatCard } from '@/components/dashboard/StatCard'
import { RunHistoryTable } from '@/components/dashboard/RunHistoryTable'
import { AgentStatusCard } from '@/components/dashboard/AgentStatusCard'
import { CompanyChart } from '@/components/dashboard/CompanyChart'
import { Zap, Search, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-3 w-1/4 mb-2" />
              <Skeleton className="h-8 w-1/2" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card><CardContent className="p-6 h-80"><Skeleton className="h-full w-full" /></CardContent></Card>
        <Card className="lg:col-span-2"><CardContent className="p-6 h-80"><Skeleton className="h-full w-full" /></CardContent></Card>
      </div>
    </div>
  )
}

function ApiErrorMessage({ message }: { message: string }) {
  return (
    <Alert variant="destructive" className="mb-6">
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>Unable to connect to agent backend</AlertTitle>
      <AlertDescription>
        {message}. Make sure the Python agent API is running at <code className="font-mono bg-muted px-1 rounded">http://localhost:8000</code>.
      </AlertDescription>
    </Alert>
  )
}

export function Dashboard() {
  const { data: stats, isLoading: statsLoading, isError: statsError, error: statsErr } = useQuery({
    queryKey: ['stats'],
    queryFn: api.getStats,
    refetchInterval: 30000,
    retry: 1,
  })

  const { data: runs, isLoading: runsLoading, isError: runsError } = useQuery({
    queryKey: ['runs', { page: 1, page_size: 10 }],
    queryFn: () => api.getRuns({ page: 1, page_size: 10 }),
    refetchInterval: 30000,
    retry: 1,
  })

  const { data: companies, isLoading: companiesLoading, isError: companiesError } = useQuery({
    queryKey: ['company-stats'],
    queryFn: api.getCompanyStats,
    refetchInterval: 60000,
    retry: 1,
  })

  const loading = statsLoading || runsLoading || companiesLoading
  const hasError = statsError || runsError || companiesError

  if (loading) {
    return <DashboardSkeleton />
  }

  if (hasError) {
    return (
      <div className="space-y-6 animate-in">
        <ApiErrorMessage message={String(statsErr || 'Connection refused')} />
        <DashboardSkeleton />
      </div>
    )
  }

  const handleRunNow = async () => {
    console.log('Run now clicked')
  }

  const handleViewLogs = (runId: string) => {
    console.log('View logs for run:', runId)
  }

  return (
    <div className="space-y-6 animate-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-mono font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of your job search agent activity</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1">
            <Search className="h-4 w-4" />
            Search Jobs
          </Button>
          <Button onClick={handleRunNow} className="gap-1">
            <Zap className="h-4 w-4" />
            Run Now
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Jobs Found"
          value={stats?.total_jobs_found || 0}
          trend={stats?.avg_jobs_per_run && stats?.runs_today > 0 ? Math.round(((stats.total_jobs_found / stats.runs_today) - stats.avg_jobs_per_run) / stats.avg_jobs_per_run * 100) : undefined}
          description="Total discovered this session"
        />
        <StatCard
          label="Applied"
          value={stats?.total_applied || 0}
          trend={5}
          description="Applications submitted"
        />
        <StatCard
          label="Pending Approval"
          value={stats?.pending_approval || 0}
          description="Awaiting your review"
        />
        <StatCard
          label="Success Rate"
          value={`${(stats?.success_rate || 0).toFixed(1)}%`}
          trend={2}
          description="Applications → Interviews"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Agent Status + Company Chart */}
        <div className="space-y-6 lg:col-span-1">
          <AgentStatusCard
            status="idle"
            lastRun={runs?.items[0]?.started_at}
            nextRun={undefined}
            queueLength={0}
            onRunNow={handleRunNow}
            onViewLogs={() => console.log('View logs')}
          />

          <CompanyChart data={companies || []} />
        </div>

        {/* Right Column: Recent Runs */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Runs</CardTitle>
              <Button variant="ghost" size="sm" onClick={handleRunNow} className="gap-1">
                <Zap className="h-4 w-4" />
                Run Now
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <RunHistoryTable
                runs={runs?.items || []}
                onRunNow={handleRunNow}
                onViewLogs={handleViewLogs}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}