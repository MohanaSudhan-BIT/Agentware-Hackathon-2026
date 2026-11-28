import type { PaginatedResponse, FilterState, Job, Application, RunSummary, DashboardStats, Guardrail, TraceEntry, UserProfile, AgentConfig, CompanyStat } from '@/types/api'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

async function fetchJson<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }))
    throw new Error(error.message || `HTTP ${response.status}`)
  }

  return response.json()
}

function buildQueryString(params: Record<string, unknown>): string {
  const searchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value))
    }
  })
  const query = searchParams.toString()
  return query ? `?${query}` : ''
}

export const api = {
  // Dashboard
  getStats: () => fetchJson<DashboardStats>('/api/stats'),
  getRuns: (params?: Partial<FilterState>) => fetchJson<PaginatedResponse<RunSummary>>(`/api/runs${buildQueryString(params || {})}`),

  // Jobs
  getJobs: (filters?: Partial<FilterState>) => fetchJson<PaginatedResponse<Job>>(`/api/jobs${buildQueryString(filters || {})}`),
  getJob: (id: string) => fetchJson<Job>(`/api/jobs/${id}`),
  approveJob: (id: string) => fetchJson<Job>(`/api/jobs/${id}/approve`, { method: 'POST' }),
  rejectJob: (id: string) => fetchJson<Job>(`/api/jobs/${id}/reject`, { method: 'POST' }),
  bulkApprove: (ids: string[]) => fetchJson<{ success: number; failed: number }>('/api/jobs/bulk-approve', {
    method: 'POST',
    body: JSON.stringify({ ids }),
  }),
  bulkReject: (ids: string[]) => fetchJson<{ success: number; failed: number }>('/api/jobs/bulk-reject', {
    method: 'POST',
    body: JSON.stringify({ ids }),
  }),

  // Applications
  getApplications: (params?: Partial<FilterState>) => fetchJson<PaginatedResponse<Application>>(`/api/applications${buildQueryString(params || {})}`),
  getApplication: (id: string) => fetchJson<Application>(`/api/applications/${id}`),

  // Safety
  getGuardrails: () => fetchJson<Guardrail[]>('/api/safety/guardrails'),
  updateGuardrail: (id: string, data: Partial<Guardrail>) => fetchJson<Guardrail>(`/api/safety/guardrails/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  }),
  triggerKillSwitch: () => fetchJson<{ success: boolean; message: string }>('/api/safety/kill-switch', { method: 'POST' }),
  getAuditTrail: (params?: { run_id?: string; limit?: number; offset?: number }) => fetchJson<PaginatedResponse<TraceEntry>>(`/api/safety/audit${buildQueryString(params || {})}`),

  // Settings
  getProfile: () => fetchJson<UserProfile>('/api/profile'),
  updateProfile: (data: Partial<UserProfile>) => fetchJson<UserProfile>('/api/profile', {
    method: 'PATCH',
    body: JSON.stringify(data),
  }),
  getAgentConfig: () => fetchJson<AgentConfig>('/api/config'),
  updateAgentConfig: (data: Partial<AgentConfig>) => fetchJson<AgentConfig>('/api/config', {
    method: 'PATCH',
    body: JSON.stringify(data),
  }),
  testOpenRouter: (key: string) => fetchJson<{ success: boolean; model: string }>('/api/llm/test', {
    method: 'POST',
    body: JSON.stringify({ key }),
  }),

  // Company stats
  getCompanyStats: () => fetchJson<CompanyStat[]>('/api/stats/companies'),
}

export function getWebSocketUrl(): string {
  const wsBase = (import.meta.env.VITE_WS_URL || API_BASE.replace(/^http/, 'ws')).replace(/\/+$/, '')
  return wsBase.endsWith('/ws') ? wsBase : `${wsBase}/ws`
}