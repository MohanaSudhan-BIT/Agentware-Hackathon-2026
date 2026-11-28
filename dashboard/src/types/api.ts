export interface Job {
  id: string
  title: string
  company: string
  location: string
  salary_min?: number
  salary_max?: number
  currency: string
  description: string
  url: string
  source: 'linkedin' | 'indeed' | 'greenhouse' | 'lever' | 'wellfound' | 'company'
  posted_at: string
  score: number
  score_breakdown?: ScoreBreakdown
  status: 'new' | 'approved' | 'rejected' | 'applied' | 'archived'
  applied_at?: string
  created_at: string
  updated_at: string
}

export interface ScoreBreakdown {
  keyword_match: number
  location_match: number
  salary_match: number
  recency: number
  experience_match: number
}

export interface Application {
  id: string
  job_id: string
  job: Job
  status: 'pending_approval' | 'applied' | 'screening' | 'interview' | 'offer' | 'rejected' | 'accepted'
  cover_letter?: string
  resume_url?: string
  submitted_at?: string
  updated_at: string
  timeline: ApplicationTimelineEvent[]
}

export interface ApplicationTimelineEvent {
  id: string
  status: Application['status']
  timestamp: string
  note?: string
}

export interface RunSummary {
  id: string
  started_at: string
  completed_at?: string
  status: 'running' | 'completed' | 'failed' | 'killed'
  sources: string[]
  jobs_found: number
  jobs_scored: number
  jobs_approved: number
  jobs_applied: number
  error?: string
  duration_ms?: number
}

export interface DashboardStats {
  total_jobs_found: number
  total_applied: number
  pending_approval: number
  success_rate: number
  runs_today: number
  avg_jobs_per_run: number
}

export interface CompanyStat {
  name: string
  count: number
}

export interface Guardrail {
  id: string
  name: string
  description: string
  enabled: boolean
  type: 'approval' | 'limit' | 'filter' | 'custom'
  config?: Record<string, unknown>
}

export interface TraceEntry {
  id: string
  run_id: string
  step: string
  action: string
  input?: Record<string, unknown>
  output?: Record<string, unknown>
  duration_ms: number
  success: boolean
  error?: string
  timestamp: string
}

export interface UserProfile {
  name: string
  email: string
  phone: string
  linkedin: string
  github: string
  resume_path?: string
  skills: string[]
  experience_years: number
  preferred_locations: string[]
  salary_min: number
  keywords: string[]
  exclude_keywords: string[]
  cover_letter_template: string
}

export interface AgentConfig {
  model: string
  temperature: number
  max_tokens: number
  score_threshold: number
  max_jobs_per_run: number
  schedule_cron: string
}

export interface ApiResponse<T> {
  data: T
  meta?: {
    page: number
    page_size: number
    total: number
    total_pages: number
  }
}

export interface PaginatedResponse<T> {
  items: T[]
  page: number
  page_size: number
  total: number
  total_pages: number
}

export interface FilterState {
  search: string
  source: string
  score_min: number
  location: string
  salary_min: number
  date_range: string
  status: string
  page: number
  page_size: number
  sort_by: string
  sort_order: 'asc' | 'desc'
}