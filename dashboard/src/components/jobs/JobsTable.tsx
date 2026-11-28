import { useState } from 'react'
import { cn } from '@/lib/utils'
import { type Job } from '@/types/api'
import { Search, Filter, ChevronDown, ChevronUp, Download, RefreshCw } from 'lucide-react'
import { JobRow } from './JobRow'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { Skeleton } from '@/components/ui/skeleton'
import { useFilterStore } from '@/store/filterStore'

const COLUMNS = [
  { key: 'select', header: '', width: 50 },
  { key: 'title', header: 'Title', width: 300 },
  { key: 'location', header: 'Location', width: 150 },
  { key: 'score', header: 'Score', width: 120 },
  { key: 'source', header: 'Source', width: 100 },
  { key: 'date', header: 'Posted', width: 100 },
  { key: 'actions', header: 'Actions', width: 100 },
] as const

interface JobsTableProps {
  jobs: Job[]
  total: number
  page: number
  pageSize: number
  loading: boolean
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  onSort: (key: string, order: 'asc' | 'desc') => void
  sortBy: string
  sortOrder: 'asc' | 'desc'
  onView: (job: Job) => void
  onApprove: (job: Job) => void
  onReject: (job: Job) => void
  onBulkApprove: (ids: string[]) => void
  onBulkReject: (ids: string[]) => void
  onExport: () => void
}

export function JobsTable({
  jobs,
  total,
  page,
  pageSize,
  loading,
  onPageChange,
  onPageSizeChange,
  onSort,
  sortBy,
  sortOrder,
  onView,
  onApprove,
  onReject,
  onBulkApprove,
  onBulkReject,
  onExport,
}: JobsTableProps) {
  const { filters, setFilters } = useFilterStore()
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [showFilters, setShowFilters] = useState(false)

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(jobs.map(j => j.id)))
    } else {
      setSelectedIds(new Set())
    }
  }

  const handleSelect = (id: string, checked: boolean) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const handleSort = (key: string) => {
    if (sortBy === key) {
      onSort(key, sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      onSort(key, 'desc')
    }
  }

  const SortIcon = ({ columnKey }: { columnKey: string }) => {
    if (sortBy !== columnKey) return <ChevronDown className="h-4 w-4 text-muted-foreground" />
    return sortOrder === 'asc' ? <ChevronUp className="h-4 w-4 text-primary" /> : <ChevronDown className="h-4 w-4 text-primary" />
  }

  if (loading) {
    return (
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full" role="grid">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                {COLUMNS.map(col => (
                  <th key={col.key} className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <Skeleton className="h-4 w-full" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...Array(10)].map((_, i) => (
                <tr key={i} className="border-b border-border/50 animate-pulse">
                  {COLUMNS.map(col => (
                    <td key={col.key} className="px-4 py-3">
                      <Skeleton className="h-4 w-full" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      {/* Toolbar */}
      <div className="border-b border-border p-4">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex items-center gap-2 flex-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="gap-1 hidden sm:flex"
            >
              <Filter className="h-4 w-4" />
              Filters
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
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="sm" onClick={onExport} className="gap-1">
                  <Download className="h-4 w-4" />
                  Export
                </Button>
              </TooltipTrigger>
              <TooltipContent>Export as CSV</TooltipContent>
            </Tooltip>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1">
                  <RefreshCw className="h-4 w-4" />
                  Refresh
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => setFilters({ ...filters, page: 1 })}>
                  Refresh Data
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onBulkApprove(Array.from(selectedIds))} disabled={selectedIds.size === 0}>
                  Approve Selected ({selectedIds.size})
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onBulkReject(Array.from(selectedIds))} disabled={selectedIds.size === 0} className="text-destructive">
                  Reject Selected ({selectedIds.size})
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Collapsible Filters */}
        {showFilters && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-3 bg-muted/30 rounded-lg border border-border animate-in">
            <Select value={filters.source} onValueChange={(v) => setFilters({ source: v, page: 1 })}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All Sources" />
              </SelectTrigger>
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
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All Locations" />
              </SelectTrigger>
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
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Min Score" />
              </SelectTrigger>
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
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Date Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1d">Last 24h</SelectItem>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="all">All Time</SelectItem>
              </SelectContent>
            </Select>

            <Select value={String(filters.salary_min)} onValueChange={(v) => setFilters({ salary_min: Number(v), page: 1 })}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Min Salary" />
              </SelectTrigger>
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
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full" role="grid">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 w-10">
                <Checkbox
                  checked={selectedIds.size === jobs.length && jobs.length > 0}
                  onCheckedChange={handleSelectAll}
                  aria-label="Select all"
                  className="h-4 w-4"
                />
              </th>
              {COLUMNS.slice(1, -1).map(col => (
                <th
                  key={col.key}
                  className={cn(
                    'px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider',
                    col.key !== 'select' && 'cursor-pointer hover:text-foreground select-none'
                  )}
                  onClick={() => col.key !== 'actions' && handleSort(col.key)}
                  style={{ width: col.width, minWidth: col.width }}
                >
                  <div className="flex items-center gap-1">
                    <span>{col.header}</span>
                    <SortIcon columnKey={col.key} />
                  </div>
                </th>
              ))}
              <th className="px-4 py-3 w-40 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {jobs.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="px-4 py-12 text-center text-muted-foreground">
                  No jobs found. Adjust your filters or run a new search.
                </td>
              </tr>
            ) : (
              jobs.map((job) => (
                <JobRow
                  key={job.id}
                  job={job}
                  selected={selectedIds.has(job.id)}
                  onSelect={handleSelect}
                  onView={onView}
                  onApprove={onApprove}
                  onReject={onReject}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="border-t border-border p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>
            Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total} jobs
          </span>
          {selectedIds.size > 0 && (
            <Badge variant="secondary" className="gap-1">
              <Checkbox checked={true} disabled className="h-3 w-3" />
              {selectedIds.size} selected
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Select value={String(pageSize)} onValueChange={(v) => onPageSizeChange(Number(v))}>
            <SelectTrigger className="w-[100px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10 per page</SelectItem>
              <SelectItem value="25">25 per page</SelectItem>
              <SelectItem value="50">50 per page</SelectItem>
              <SelectItem value="100">100 per page</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="h-8 w-8 p-0"
            aria-label="Previous page"
          >
            <ChevronDown className="h-4 w-4 rotate-90" />
          </Button>
          <span className="text-sm text-muted-foreground w-16 text-center">
            Page {page} of {Math.ceil(total / pageSize)}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= Math.ceil(total / pageSize)}
            className="h-8 w-8 p-0"
            aria-label="Next page"
          >
            <ChevronDown className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}