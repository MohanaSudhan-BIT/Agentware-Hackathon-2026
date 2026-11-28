from starlette.routing import Route, Router
from starlette.responses import JSONResponse
from starlette.requests import Request
import json
from datetime import datetime
import httpx
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass
from src.storage.database import (
    get_dashboard_stats, get_company_stats, list_runs,
    list_jobs, get_job, approve_job, reject_job,
    list_applications, get_application,
    list_guardrails, update_guardrail, list_trace_entries,
    get_profile, update_profile, get_agent_config, update_agent_config
)
from src.config import settings

def _ts_to_iso(ts):
    if not ts:
        return None
    try:
        return datetime.utcfromtimestamp(int(ts)).strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        return None

def _serialize(model, ts_fields):
    data = model.dict()
    for field in ts_fields:
        if field in data:
            data[field] = _ts_to_iso(data[field])
    return data

_JOB_TS = ("posted_at", "applied_at", "created_at", "updated_at")
_APP_TS = ("submitted_at", "updated_at")
_RUN_TS = ("started_at", "completed_at")
_TRACE_TS = ("timestamp",)

async def get_stats(request: Request):
    stats = get_dashboard_stats()
    return JSONResponse(stats.dict())

async def get_companies(request: Request):
    companies = get_company_stats()
    return JSONResponse([c.dict() for c in companies])

async def get_runs_endpoint(request: Request):
    try:
        page = int(request.query_params.get("page", 1))
    except ValueError:
        page = 1
    try:
        page_size = int(request.query_params.get("page_size", 10))
    except ValueError:
        page_size = 10
    result = list_runs(page, page_size)
    return JSONResponse({
        "items": [_serialize(r, _RUN_TS) for r in result["items"]],
        "total": result["total"],
        "page": result["page"],
        "page_size": result["page_size"],
        "total_pages": result["total_pages"]
    })

async def get_jobs_endpoint(request: Request):
    filters = {k: v for k, v in request.query_params.items()}
    # Extract pagination params separately so list_jobs receives them correctly
    try:
        page = int(filters.pop("page", 1))
    except (ValueError, TypeError):
        page = 1
    try:
        page_size = int(filters.pop("page_size", 25))
    except (ValueError, TypeError):
        page_size = 25
    # Convert numeric filter values
    if "score_min" in filters:
        try:
            filters["score_min"] = float(filters["score_min"])
        except ValueError:
            filters.pop("score_min")
    if "salary_min" in filters:
        try:
            filters["salary_min"] = int(filters["salary_min"])
        except ValueError:
            filters.pop("salary_min")

    result = list_jobs(filters, page, page_size)
    return JSONResponse({
        "items": [_serialize(j, _JOB_TS) for j in result["items"]],
        "total": result["total"],
        "page": result["page"],
        "page_size": result["page_size"],
        "total_pages": result["total_pages"]
    })

async def get_job_endpoint(request: Request):
    job_id = request.path_params["job_id"]
    job = get_job(job_id)
    if not job:
        return JSONResponse({"detail": "Job not found"}, status_code=404)
    return JSONResponse(_serialize(job, _JOB_TS))

async def approve_job_endpoint(request: Request):
    job_id = request.path_params["job_id"]
    job = approve_job(job_id)
    if not job:
        return JSONResponse({"detail": "Job not found"}, status_code=404)
    return JSONResponse(_serialize(job, _JOB_TS))

async def reject_job_endpoint(request: Request):
    job_id = request.path_params["job_id"]
    job = reject_job(job_id)
    if not job:
        return JSONResponse({"detail": "Job not found"}, status_code=404)
    return JSONResponse(_serialize(job, _JOB_TS))

async def bulk_approve_endpoint(request: Request):
    data = await request.json()
    job_ids = data.get("ids", [])
    success = 0
    failed = 0
    for job_id in job_ids:
        job = approve_job(job_id)
        if job:
            success += 1
        else:
            failed += 1
    return JSONResponse({"success": success, "failed": failed})

async def bulk_reject_endpoint(request: Request):
    data = await request.json()
    job_ids = data.get("ids", [])
    success = 0
    failed = 0
    for job_id in job_ids:
        job = reject_job(job_id)
        if job:
            success += 1
        else:
            failed += 1
    return JSONResponse({"success": success, "failed": failed})

async def get_applications_endpoint(request: Request):
    status = request.query_params.get("status")
    try:
        page = int(request.query_params.get("page", 1))
    except ValueError:
        page = 1
    try:
        page_size = int(request.query_params.get("page_size", 100))
    except ValueError:
        page_size = 100

    filters = {"status": status} if status else {}
    result = list_applications(filters, page, page_size)
    return JSONResponse({
        "items": [_serialize(a, _APP_TS) for a in result["items"]],
        "total": result["total"],
        "page": result["page"],
        "page_size": result["page_size"],
        "total_pages": result["total_pages"]
    })

async def get_application_endpoint(request: Request):
    app_id = request.path_params["app_id"]
    app = get_application(app_id)
    if not app:
        return JSONResponse({"detail": "Application not found"}, status_code=404)
    return JSONResponse(_serialize(app, _APP_TS))

async def get_guardrails_endpoint(request: Request):
    guardrails = list_guardrails()
    return JSONResponse([g.dict() for g in guardrails])

async def update_guardrail_endpoint(request: Request):
    guardrail_id = request.path_params["guardrail_id"]
    data = await request.json()
    guardrail = update_guardrail(guardrail_id, data)
    if not guardrail:
        return JSONResponse({"detail": "Guardrail not found"}, status_code=404)
    return JSONResponse(guardrail.dict())

async def trigger_kill_switch(request: Request):
    settings.kill_switch_active = True
    return JSONResponse({"success": True, "message": "Kill switch triggered"})

async def get_audit_trail(request: Request):
    run_id = request.query_params.get("run_id")
    try:
        limit = int(request.query_params.get("limit", 100))
    except ValueError:
        limit = 100
    try:
        offset = int(request.query_params.get("offset", 0))
    except ValueError:
        offset = 0
    result = list_trace_entries(run_id if run_id else None, limit, offset)
    return JSONResponse({
        "items": [_serialize(t, _TRACE_TS) for t in result["items"]],
        "total": result["total"],
        "page": result["page"],
        "page_size": result["page_size"],
        "total_pages": result["total_pages"]
    })

async def get_profile_endpoint(request: Request):
    profile = get_profile()
    return JSONResponse(profile.dict())

async def update_profile_endpoint(request: Request):
    data = await request.json()
    profile = update_profile(data)
    return JSONResponse(profile.dict())

async def get_agent_config_endpoint(request: Request):
    config = get_agent_config()
    return JSONResponse(config.dict())

async def update_agent_config_endpoint(request: Request):
    data = await request.json()
    config = update_agent_config(data)
    return JSONResponse(config.dict())

async def test_openrouter_endpoint(request: Request):
    data = await request.json()
    key = data.get("key")
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
                json={"model": "gpt-4o-mini", "messages": [{"role": "user", "content": "Hello"}], "max_tokens": 10},
                timeout=10.0
            )
            response.raise_for_status()
            result = response.json()
            return JSONResponse({"success": True, "model": result.get("model", "gpt-4o-mini")})
    except Exception as e:
        return JSONResponse({"success": False, "model": "", "error": str(e)}, status_code=400)

def setup_routes():
    return Router(routes=[
        # Dashboard
        Route("/stats", get_stats, methods=["GET"]),
        Route("/stats/companies", get_companies, methods=["GET"]),

        # Runs
        Route("/runs", get_runs_endpoint, methods=["GET"]),

        # Jobs — bulk routes MUST come before parameterised {job_id} route
        Route("/jobs/bulk-approve", bulk_approve_endpoint, methods=["POST"]),
        Route("/jobs/bulk-reject", bulk_reject_endpoint, methods=["POST"]),
        Route("/jobs", get_jobs_endpoint, methods=["GET"]),
        Route("/jobs/{job_id}", get_job_endpoint, methods=["GET"]),
        Route("/jobs/{job_id}/approve", approve_job_endpoint, methods=["POST"]),
        Route("/jobs/{job_id}/reject", reject_job_endpoint, methods=["POST"]),

        # Applications
        Route("/applications", get_applications_endpoint, methods=["GET"]),
        Route("/applications/{app_id}", get_application_endpoint, methods=["GET"]),

        # Safety
        Route("/safety/guardrails", get_guardrails_endpoint, methods=["GET"]),
        Route("/safety/guardrails/{guardrail_id}", update_guardrail_endpoint, methods=["PATCH"]),
        Route("/safety/kill-switch", trigger_kill_switch, methods=["POST"]),
        Route("/safety/audit", get_audit_trail, methods=["GET"]),

        # Settings
        Route("/profile", get_profile_endpoint, methods=["GET"]),
        Route("/profile", update_profile_endpoint, methods=["PATCH"]),
        Route("/config", get_agent_config_endpoint, methods=["GET"]),
        Route("/config", update_agent_config_endpoint, methods=["PATCH"]),
        Route("/llm/test", test_openrouter_endpoint, methods=["POST"]),
    ])
