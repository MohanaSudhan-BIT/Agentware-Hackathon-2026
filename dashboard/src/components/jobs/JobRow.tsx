import { forwardRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { type Job } from '@/types/api'
import { formatRelativeTime, truncate } from '@/lib/utils'
import { Check, X, Eye, ExternalLink, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'

const SOURCE_COLORS = {
  linkedin: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  indeed: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
  greenhouse: 'bg-green-500/10 text-green-500 border-green-500/20',
  lever: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
  wellfound: 'bg-pink-500/10 text-pink-500 border-pink-500/20',
  company: 'bg-gray-500/10 text-gray-500 border-gray-500/20',
}

interface JobRowProps {
  job: Job
  selected: boolean
  onSelect: (id: string, selected: boolean) => void
  onView: (job: Job) => void
  onApprove: (job: Job) => void
  onReject: (job: Job) => void
  disabled?: boolean
}

export const JobRow = forwardRef<HTMLTableRowElement, JobRowProps>(
  ({ job, selected, onSelect, onView, onApprove, onReject, disabled }, ref) => {
    const [expanded, setExpanded] = useState(false)

    const sourceClass = SOURCE_COLORS[job.source] || SOURCE_COLORS.company

    const handleClick = (e: React.MouseEvent) => {
      if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement || (e.target as Element).closest('button') || (e.target as Element).closest('a')) {
        return
      }
      setExpanded(!expanded)
      onSelect(job.id, !selected)
    }

    return (
      <>
        <tr
          ref={ref}
          className={cn(
            'border-b border-border/50 transition-colors',
            selected && 'bg-primary/5',
            disabled && 'opacity-50 cursor-not-allowed',
            !disabled && 'hover:bg-accent/30 cursor-pointer'
          )}
          onClick={handleClick}
        >
          <td className="px-4 py-3 w-10">
            <Checkbox
              checked={selected}
              onCheckedChange={(checked) => onSelect(job.id, checked as boolean)}
              disabled={disabled}
              className="h-4 w-4"
            />
          </td>
          <td className="px-4 py-3">
            <div className="font-mono text-sm font-medium text-foreground truncate max-w-xs" title={job.title}>
              {job.title}
            </div>
            <div className="text-xs text-muted-foreground truncate max-w-xs" title={job.company}>
              {job.company}
            </div>
          </td>
          <td className="px-4 py-3 hidden md:table-cell">
            <span className="text-sm text-foreground">{job.location}</span>
          </td>
          <td className="px-4 py-3 hidden lg:table-cell">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-medium text-foreground">
                {(job.score * 100).toFixed(0)}%
              </span>
              <div className="h-1.5 w-16 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-300"
                  style={{ width: `${job.score * 100}%` }}
                />
              </div>
            </div>
          </td>
          <td className="px-4 py-3 hidden md:table-cell">
            <Badge variant="outline" className={cn('text-xs font-mono', sourceClass)}>
              {job.source}
            </Badge>
          </td>
          <td className="px-4 py-3 hidden lg:table-cell">
            <span className="text-xs text-muted-foreground font-mono">
              {formatRelativeTime(job.posted_at)}
            </span>
          </td>
          <td className="px-4 py-3 w-40">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" disabled={disabled}>
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="1" />
                    <circle cx="19" cy="12" r="1" />
                    <circle cx="5" cy="12" r="1" />
                  </svg>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onView(job)} className="gap-2">
                  <Eye className="h-4 w-4" />
                  View Details
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => window.open(job.url, '_blank')} className="gap-2">
                  <ExternalLink className="h-4 w-4" />
                  Open Original
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {job.status === 'new' && (
                  <>
                    <DropdownMenuItem onClick={() => onApprove(job)} className="gap-2 text-green-600">
                      <Check className="h-4 w-4" />
                      Approve & Apply
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onReject(job)} className="gap-2 text-red-600">
                      <X className="h-4 w-4" />
                      Reject
                    </DropdownMenuItem>
                  </>
                )}
                {job.status === 'approved' && (
                  <DropdownMenuItem className="gap-2 text-green-600">
                    <Check className="h-4 w-4" />
                    Approved - Ready to Apply
                  </DropdownMenuItem>
                )}
                {job.status === 'applied' && (
                  <DropdownMenuItem className="gap-2 text-blue-600">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Applied
                  </DropdownMenuItem>
                )}
                {job.status === 'rejected' && (
                  <DropdownMenuItem className="gap-2 text-muted-foreground">
                    <X className="h-4 w-4" />
                    Rejected
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </td>
        </tr>
        {expanded && (
          <tr className="bg-muted/50">
            <td colSpan={7} className="px-4 py-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Description</p>
                  <p className="font-mono text-foreground line-clamp-3">{truncate(job.description, 300)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Salary Range</p>
                  <p className="font-mono text-foreground">
                    {job.salary_min ? `$${(job.salary_min / 1000).toFixed(0)}k` : '—'}{' '}
                    {job.salary_max ? `– $${(job.salary_max / 1000).toFixed(0)}k` : ''}
                    {job.currency}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Score Breakdown</p>
                  {job.score_breakdown && (
                    <div className="space-y-1 font-mono text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Keywords</span>
                        <span>{Math.round(job.score_breakdown.keyword_match * 100)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Location</span>
                        <span>{Math.round(job.score_breakdown.location_match * 100)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Salary</span>
                        <span>{Math.round(job.score_breakdown.salary_match * 100)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Recency</span>
                        <span>{Math.round(job.score_breakdown.recency * 100)}%</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </td>
          </tr>
        )}
      </>
    )
  }
)

JobRow.displayName = 'JobRow'