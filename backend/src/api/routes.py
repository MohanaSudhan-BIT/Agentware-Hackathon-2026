from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List
from src.models import (
    Job, Application, RunSummary, DashboardStats, CompanyStat,
    Guardrail, TraceEntry, UserProfile, AgentConfig,
    LLMTestRequest, LLMTestResponse, JobStatus, ApplicationStatus
)
from src.storage.database import (
    get_job, list_jobs, update_job, approve_job, reject_job,
    get_application, list_applications,
    list_runs, get_dashboard_stats, get_company_stats,
    list_guardrails, update_guardrail, list_trace_entries,
    get_profile, update_profile, get_agent_config, update_agent_config
)
import uuid
from datetime import datetime

router = APIRouter()

# Dashboard
@router.get("/stats", response_model=DashboardStats)
async def get_stats():
    return get_dashboard_stats()

@router.get("/stats/companies", response_model=List[CompanyStat])
async def get_company_stats():
    return get_company_stats()

# Runs
@router.get("/runs", response_model=dict)
async def get_runs(page: int = 1, page_size: int = 10):
    return list_runs(page, page_size)

# Jobs
@router.get("/jobs", response_model=dict)
async def get_jobs(
    search: Optional[str] = None,
    source: Optional[str] = None,
    score_min: Optional[float] = None,
    location: Optional[str] = None,
    salary_min: Optional[int] = None,
    date_range: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 25,
    sort_by: str = "score",
    sort_order: str = "desc"
):
    filters = {
        "search": search,
        "source": source,
        "score_min": score_min,
        "location": location,
        "salary_min": salary_min,
        "date_range": date_range,
        "status": status,
        "sort_by": sort_by,
        "sort_order": sort_order
    }
    return list_jobs(filters, page, page_size)

@router.get("/jobs/{job_id}", response_model=Job)
async def get_job_endpoint(job_id: str):
    job = get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@router.post("/jobs/{job_id}/approve", response_model=Job)
async def approve_job_endpoint(job_id: str):
    job = approve_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@router.post("/jobs/{job_id}/reject", response_model=Job)
async def reject_job_endpoint(job_id: str):
    job = reject_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@router.post("/jobs/bulk-approve")
async def bulk_approve(job_ids: List[str]):
    success = 0
    failed = 0
    for job_id in job_ids:
        job = approve_job(job_id)
        if job:
            success += 1
        else:
            failed += 1
    return {"success": success, "failed": failed}

@router.post("/jobs/bulk-reject")
async def bulk_reject(job_ids: List[str]):
    success = 0
    failed = 0
    for job_id in job_ids:
        job = reject_job(job_id)
        if job:
            success += 1
        else:
            failed += 1
    return {"success": success, "failed": failed}

# Applications
@router.get("/applications", response_model=dict)
async def get_applications(
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 100
):
    filters = {"status": status} if status else {}
    return list_applications(filters, page, page_size)

@router.get("/applications/{app_id}", response_model=Application)
async def get_application_endpoint(app_id: str):
    app = get_application(app_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app

# Safety - Guardrails
@router.get("/safety/guardrails", response_model=List[Guardrail])
async def get_guardrails():
    return list_guardrails()

@router.patch("/safety/guardrails/{guardrail_id}", response_model=Guardrail)
async def update_guardrail_endpoint(guardrail_id: str, updates: dict):
    guardrail = update_guardrail(guardrail_id, updates)
    if not guardrail:
        raise HTTPException(status_code=404, detail="Guardrail not found")
    return guardrail

# Safety - Kill Switch
@router.post("/safety/kill-switch")
async def trigger_kill_switch():
    from src.config import settings
    settings.kill_switch_active = True
    return {"success": True, "message": "Kill switch triggered"}

# Safety - Audit Trail
@router.get("/safety/audit", response_model=dict)
async def get_audit_trail(run_id: Optional[str] = None, limit: int = 100, offset: int = 0):
    return list_trace_entries(run_id, limit, offset)

# Profile
@router.get("/profile", response_model=UserProfile)
async def get_profile_endpoint():
    return get_profile()

@router.patch("/profile", response_model=UserProfile)
async def update_profile_endpoint(updates: UserProfile):
    return update_profile(updates.model_dump(exclude_unset=True))

# Agent Config
@router.get("/config", response_model=AgentConfig)
async def get_agent_config_endpoint():
    return get_agent_config()

@router.patch("/config", response_model=AgentConfig)
async def update_agent_config_endpoint(updates: AgentConfig):
    return update_agent_config(updates.model_dump(exclude_unset=True))

# LLM Test
@router.post("/llm/test", response_model=LLMTestResponse)
async def test_openrouter(request: LLMTestRequest):
    try:
        import openai
        client = openai.OpenAI(
            api_key=request.key,
            base_url="https://openrouter.ai/api/v1"
        )
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": "Hello"}],
            max_tokens=10
        )
        return LLMTestResponse(success=True, model=response.model)
    except Exception as e:
        return LLMTestResponse(success=False, model="", error=str(e))