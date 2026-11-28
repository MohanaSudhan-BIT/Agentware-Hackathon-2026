from pydantic import BaseModel, Field
from typing import List, Dict, Any
from datetime import datetime
from enum import Enum

class JobSource(str, Enum):
    LINKEDIN = "linkedin"
    INDEED = "indeed"
    GREENHOUSE = "greenhouse"
    LEVER = "lever"
    WELLFOUND = "wellfound"
    COMPANY = "company"

class JobStatus(str, Enum):
    NEW = "new"
    APPROVED = "approved"
    REJECTED = "rejected"
    APPLIED = "applied"
    ARCHIVED = "archived"

class ApplicationStatus(str, Enum):
    PENDING_APPROVAL = "pending_approval"
    APPLIED = "applied"
    SCREENING = "screening"
    INTERVIEW = "interview"
    OFFER = "offer"
    REJECTED = "rejected"
    ACCEPTED = "accepted"

class RunStatus(str, Enum):
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    KILLED = "killed"

class ScoreBreakdown(BaseModel):
    keyword_match: float = 0.0
    location_match: float = 0.0
    salary_match: float = 0.0
    recency: float = 0.0
    experience_match: float = 0.0

class Job(BaseModel):
    id: str = ""
    title: str = ""
    company: str = ""
    location: str = ""
    salary_min: int = 0
    salary_max: int = 0
    currency: str = "USD"
    description: str = ""
    url: str = ""
    source: JobSource = JobSource.COMPANY
    posted_at: int = 0
    score: float = 0.0
    score_breakdown: Dict[str, float] = {}
    status: JobStatus = JobStatus.NEW
    applied_at: int = 0
    created_at: int = 0
    updated_at: int = 0

    class Config:
        use_enum_values = True

class Application(BaseModel):
    id: str = ""
    job_id: str = ""
    job: Dict[str, Any] = {}
    status: ApplicationStatus = ApplicationStatus.PENDING_APPROVAL
    cover_letter: str = ""
    resume_url: str = ""
    submitted_at: int = 0
    updated_at: int = 0
    timeline: List[Dict[str, Any]] = []

    class Config:
        use_enum_values = True

class RunSummary(BaseModel):
    id: str = ""
    started_at: int = 0
    completed_at: int = 0
    status: RunStatus = RunStatus.RUNNING
    sources: List[str] = []
    jobs_found: int = 0
    jobs_scored: int = 0
    jobs_approved: int = 0
    jobs_applied: int = 0
    error: str = ""
    duration_ms: int = 0

    class Config:
        use_enum_values = True

class DashboardStats(BaseModel):
    total_jobs_found: int = 0
    total_applied: int = 0
    pending_approval: int = 0
    success_rate: float = 0.0
    runs_today: int = 0
    avg_jobs_per_run: float = 0.0

class CompanyStat(BaseModel):
    name: str = ""
    count: int = 0

class Guardrail(BaseModel):
    id: str = ""
    name: str = ""
    description: str = ""
    enabled: bool = True
    type: str = ""
    config: Dict[str, Any] = {}

class TraceEntry(BaseModel):
    id: str = ""
    run_id: str = ""
    step: str = ""
    action: str = ""
    input: Dict[str, Any] = {}
    output: Dict[str, Any] = {}
    duration_ms: int = 0
    success: bool = True
    error: str = ""
    timestamp: int = 0

class UserProfile(BaseModel):
    name: str = ""
    email: str = ""
    phone: str = ""
    linkedin: str = ""
    github: str = ""
    resume_path: str = ""
    skills: List[str] = []
    experience_years: int = 0
    preferred_locations: List[str] = []
    salary_min: int = 0
    keywords: List[str] = []
    exclude_keywords: List[str] = []
    cover_letter_template: str = ""

class AgentConfig(BaseModel):
    model: str = "gpt-4o-mini"
    temperature: float = 0.3
    max_tokens: int = 4096
    score_threshold: float = 0.7
    max_jobs_per_run: int = 10
    schedule_cron: str = "0 9,13,17 * * 1-5"

class LLMTestRequest(BaseModel):
    key: str = ""

class LLMTestResponse(BaseModel):
    success: bool = False
    model: str = ""
    error: str = ""