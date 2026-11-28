import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { type Job } from '@/types/api'
import { Search, Filter, ChevronDown, ChevronUp, Download, RefreshCw, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { useFilterStore } from '@/store/filterStore'
import { formatRelativeTime, cn } from '@/lib/utils'
import { Check, X, Eye, ExternalLink, Loader2 } from 'lucide-react'

const SOURCE_COLORS = {
  linkedin: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  indeed: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
  greenhouse: 'bg-green-500/10 text-green-500 border-green-500/20',
  lever: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
  wellfound: 'bg-pink-500/10 text-pink-500 border-pink-500/20',
  company: 'bg-gray-500/10 text-gray-500 border-gray-500/20',
}

function JobRowComponent({
  job,
  selected,
  onSelect,
  onView,
  onApprove,
  onReject,
}: {
  job: Job
  selected: boolean
  onSelect: (id: string, selected: boolean) => void
  onView: (job: Job) => void
  onApprove: (job: Job) => void
  onReject: (job: Job) => void
}) {
  const sourceClass = SOURCE_COLORS[job.source] || SOURCE_COLORS.company

  return (
    <tr className={selected ? 'bg-primary/5' : ''}>
      <td className="px-4 py-3 w-10">
        <Checkbox checked={selected} onCheckedChange={(c) => onSelect(job.id, c as boolean)} className="h-4 w-4" />
      </td>
      <td className="px-4 py-3">
        <div className="font-mono text-sm font-medium text-foreground truncate max-w-xs" title={job.title}>{job.title}</div>
        <div className="text-xs text-muted-foreground truncate max-w-xs" title={job.company}>{job.company}</div>
      </td>
      <td className="px-4 py-3 hidden md:table-cell text-sm">{job.location}</td>
      <td className="px-4 py-3 hidden lg:table-cell">
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-medium text-foreground">{(job.score * 100).toFixed(0)}%</span>
          <div className="h-1.5 w-16 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full" style={{ width: `${job.score * 100}%` }} />
          </div>
        </div>
      </td>
      <td className="px-4 py-3 hidden md:table-cell">
        <Badge variant="outline" className={cn('text-xs font-mono', sourceClass)}>{job.source}</Badge>
      </td>
      <td className="px-4 py-3 hidden lg:table-cell text-xs text-muted-foreground font-mono">{formatRelativeTime(job.posted_at)}</td>
      <td className="px-4 py-3 w-40">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></svg>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onView(job)} className="gap-2"><Eye className="h-4 w-4" /> View Details</DropdownMenuItem>
            <DropdownMenuItem onClick={() => window.open(job.url, '_blank')} className="gap-2"><ExternalLink className="h-4 w-4" /> Open Original</DropdownMenuItem>
            <DropdownMenuSeparator />
            {job.status === 'new' && (
              <>
                <DropdownMenuItem onClick={() => onApprove(job)} className="gap-2 text-green-600"><Check className="h-4 w-4" /> Approve & Apply</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onReject(job)} className="gap-2 text-red-600"><X className="h-4 w-4" /> Reject</DropdownMenuItem>
              </>
            )}
            {job.status === 'approved' && <DropdownMenuItem className="gap-2 text-green-600"><Check className="h-4 w-4" /> Approved - Ready to Apply</DropdownMenuItem>}
            {job.status === 'applied' && <DropdownMenuItem className="gap-2 text-blue-600"><Loader2 className="h-4 w-4 animate-spin" /> Applied</DropdownMenuItem>}
            {job.status === 'rejected' && <DropdownMenuItem className="gap-2 text-muted-foreground"><X className="h-4 w-4" /> Rejected</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  )
}

const COLUMNS = [
  { key: 'select', header: '', width: 50 },
  { key: 'title', header: 'Title', width: 300 },
  { key: 'location', header: 'Location', width: 150 },
  { key: 'score', header: 'Score', width: 120 },
  { key: 'source', header: 'Source', width: 100 },
  { key: 'date', header: 'Posted', width: 100 },
  { key: 'actions', header: 'Actions', width: 100 },
] as const

export function Jobs() {
  const queryClient = useQueryClient()
  const { filters, setFilters } = useFilterStore()
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [showFilters, setShowFilters] = useState(false)

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['jobs', filters],
    queryFn: () => api.getJobs(filters),
    placeholderData: (previous) => previous,
    retry: 1,
  })

  const approveMutation = useMutation({
    mutationFn: (id: string) => api.approveJob(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['jobs'] }),
  })

  const rejectMutation = useMutation({
    mutationFn: (id: string) => api.rejectJob(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['jobs'] }),
  })

  const bulkApproveMutation = useMutation({
    mutationFn: (ids: string[]) => api.bulkApprove(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] })
      setSelectedIds(new Set())
    },
  })

  const bulkRejectMutation = useMutation({
    mutationFn: (ids: string[]) => api.bulkReject(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] })
      setSelectedIds(new Set())
    },
  })

  const handleSelectAll = (checked: boolean) => {
    if (checked && data?.items) {
      setSelectedIds(new Set(data.items.map(j => j.id)))
    } else {
      setSelectedIds(new Set())
    }
  }

  const handleSelect = (id: string, checked: boolean) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (checked) next.add(id); else next.delete(id)
      return next
    })
  }

  const handleSort = (key: string) => {
    if (filters.sort_by === key) {
      setFilters({ sort_by: key, sort_order: filters.sort_order === 'asc' ? 'desc' : 'asc' })
    } else {
      setFilters({ sort_by: key, sort_order: 'desc' })
    }
  }

  const SortIcon = ({ columnKey }: { columnKey: string }) => {
    if (filters.sort_by !== columnKey) return <ChevronDown className="h-4 w-4 text-muted-foreground" />
    return filters.sort_order === 'asc' ? <ChevronUp className="h-4 w-4 text-primary" /> : <ChevronDown className="h-4 w-4 text-primary" />
  }

  const jobs = data?.items || []
  const total = data?.total || 0
  const page = filters.page
  const pageSize = filters.page_size
  const totalPages = data?.total_pages || 1

  if (isLoading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <Card><CardContent className="p-6"><Skeleton className="h-8 w-1/4" /></CardContent></Card>
        <Card><CardContent className="p-6"><Skeleton className="h-64 w-full" /></CardContent></Card>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="space-y-6 animate-in">
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Unable to load jobs</AlertTitle>
          <AlertDescription>
            {String(error)}. Make sure the Python agent API is running at <code className="font-mono bg-muted px-1 rounded">http://localhost:8000</code>.
          </AlertDescription>
        </Alert>
        <div className="space-y-6 animate-pulse">
          <Card><CardContent className="p-6"><Skeleton className="h-8 w-1/4" /></CardContent></Card>
          <Card><CardContent className="p-6"><Skeleton className="h-64 w-full" /></CardContent></Card>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-mono font-bold text-foreground">Jobs</h1>
          <p className="text-muted-foreground mt-1">Discovered job listings - review, approve, and apply</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setFilters({ ...filters, page: 1 })} className="gap-1">
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
          <Button variant="outline" size="sm" className="gap-1"><Download className="h-4 w-4" /> Export</Button>
        </div>
      </div>

      {/* Toolbar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex items-center gap-2 flex-1">
              <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)} className="gap-1 hidden sm:flex">
                <Filter className="h-4 w-4" /> Filters
              </Button>
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search jobs..."
                  value={filters.search}
                  onChange={(e) => setFilters({ search: e.target.value, page: 1 })}
                  className="pl-9 pr-4"
                  aria-label="Search jobs"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1">
                    <RefreshCw className="h-4 w-4" /> Actions
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Bulk Actions</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => bulkApproveMutation.mutate(Array.from(selectedIds))} disabled={selectedIds.size === 0 || bulkApproveMutation.isPending}>
                    Approve Selected ({selectedIds.size})
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => bulkRejectMutation.mutate(Array.from(selectedIds))} disabled={selectedIds.size === 0 || bulkRejectMutation.isPending} className="text-destructive">
                    Reject Selected ({selectedIds.size})
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {showFilters && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-3 bg-muted/30 rounded-lg border border-border animate-in">
              <Select value={filters.source} onValueChange={(v) => setFilters({ source: v, page: 1 })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="All Sources" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sources</SelectItem>
                  <SelectItem value="linkedin">LinkedIn</SelectItem>
                  <SelectItem value="indeed">Indeed</SelectItem>
                  <SelectItem value="greenhouse">Greenhouse</SelectItem>
                  <SelectItem value="lever">Lever</SelectItem>
                  <SelectItem value="wellfound">Wellfound</SelectItem>
                  <SelectItem value="company">Company Sites</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filters.location} onValueChange={(v) => setFilters({ location: v, page: 1 })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="All Locations" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  <SelectItem value="remote">Remote</SelectItem>
                  <SelectItem value="san francisco">San Francisco</SelectItem>
                  <SelectItem value="new york">New York</SelectItem>
                  <SelectItem value="seattle">Seattle</SelectItem>
                  <SelectItem value="austin">Austin</SelectItem>
                  <SelectItem value="london">London</SelectItem>
                </SelectContent>
              </Select>

              <Select value={String(filters.score_min)} onValueChange={(v) => setFilters({ score_min: Number(v), page: 1 })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Min Score" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Any Score</SelectItem>
                  <SelectItem value="0.5">50%+</SelectItem>
                  <SelectItem value="0.6">60%+</SelectItem>
                  <SelectItem value="0.7">70%+</SelectItem>
                  <SelectItem value="0.8">80%+</SelectItem>
                  <SelectItem value="0.9">90%+</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filters.date_range} onValueChange={(v) => setFilters({ date_range: v, page: 1 })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Date Range" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1d">Last 24h</SelectItem>
                  <SelectItem value="7d">Last 7 days</SelectItem>
                  <SelectItem value="30d">Last 30 days</SelectItem>
                  <SelectItem value="all">All Time</SelectItem>
                </SelectContent>
              </Select>

              <Select value={String(filters.salary_min)} onValueChange={(v) => setFilters({ salary_min: Number(v), page: 1 })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Min Salary" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Any Salary</SelectItem>
                  <SelectItem value="100000">$100k+</SelectItem>
                  <SelectItem value="150000">$150k+</SelectItem>
                  <SelectItem value="200000">$200k+</SelectItem>
                  <SelectItem value="250000">$250k+</SelectItem>
                  <SelectItem value="300000">$300k+</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Jobs Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full" role="grid">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 w-10">
                    <Checkbox checked={selectedIds.size === jobs.length && jobs.length > 0} onCheckedChange={handleSelectAll} aria-label="Select all" className="h-4 w-4" />
                  </th>
                  {COLUMNS.slice(1, -1).map(col => (
                    <th key={col.key} className={`px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground select-none`} onClick={() => col.key !== 'actions' && handleSort(col.key)} style={{ width: col.width, minWidth: col.width }}>
                      <div className="flex items-center gap-1"><span>{col.header}</span> <SortIcon columnKey={col.key} /></div>
                    </th>
                  ))}
                  <th className="px-4 py-3 w-40 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.length === 0 ? (
                  <tr><td colSpan={COLUMNS.length} className="px-4 py-12 text-center text-muted-foreground">No jobs found. Adjust your filters or run a new search.</td></tr>
                ) : (
                  jobs.map(job => (
                    <JobRowComponent
                      key={job.id}
                      job={job}
                      selected={selectedIds.has(job.id)}
                      onSelect={handleSelect}
                      onView={() => console.log('View', job.id)}
                      onApprove={() => approveMutation.mutate(job.id)}
                      onReject={() => rejectMutation.mutate(job.id)}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="border-t border-border p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              {total > 0 && (
                <span>Showing {Math.max(1, (page - 1) * pageSize + 1)} to {Math.min(page * pageSize, total)} of {total} jobs</span>
              )}
              {total === 0 && <span>No jobs found</span>}
              {selectedIds.size > 0 && <Badge variant="secondary" className="gap-1"><Checkbox checked disabled className="h-3 w-3" /> {selectedIds.size} selected</Badge>}
            </div>
            <div className="flex items-center gap-2">
              <Select value={String(pageSize)} onValueChange={(v) => setFilters({ page_size: Number(v), page: 1 })}>
                <SelectTrigger className="w-[100px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10 per page</SelectItem>
                  <SelectItem value="25">25 per page</SelectItem>
                  <SelectItem value="50">50 per page</SelectItem>
                  <SelectItem value="100">100 per page</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={() => setFilters({ page: page - 1 })} disabled={page <= 1} className="h-8 w-8 p-0" aria-label="Previous page"><ChevronDown className="h-4 w-4 rotate-90" /></Button>
              <span className="text-sm text-muted-foreground w-16 text-center">Page {page} of {totalPages}</span>
              <Button variant="outline" size="sm" onClick={() => setFilters({ page: page + 1 })} disabled={page >= totalPages} className="h-8 w-8 p-0" aria-label="Next page"><ChevronDown className="h-4 w-4" /></Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}