import sqlite3
import json
import os
import uuid
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass
from src.models import (
    Job, Application, RunSummary, DashboardStats, CompanyStat,
    Guardrail, TraceEntry, UserProfile, AgentConfig,
    JobStatus, ApplicationStatus, RunStatus
)

DB_PATH = os.getenv("DATABASE_URL", "sqlite:///./data/agent.db").replace("sqlite:///", "")

def get_db():
    os.makedirs(os.path.dirname(DB_PATH) or ".", exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS jobs (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            company TEXT NOT NULL,
            location TEXT,
            salary_min INTEGER DEFAULT 0,
            salary_max INTEGER DEFAULT 0,
            currency TEXT DEFAULT 'USD',
            description TEXT,
            url TEXT NOT NULL,
            source TEXT NOT NULL,
            posted_at INTEGER DEFAULT 0,
            score REAL DEFAULT 0.0,
            score_breakdown TEXT,
            status TEXT DEFAULT 'new',
            applied_at INTEGER DEFAULT 0,
            created_at INTEGER DEFAULT 0,
            updated_at INTEGER DEFAULT 0
        )
    """)
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS applications (
            id TEXT PRIMARY KEY,
            job_id TEXT NOT NULL,
            job_data TEXT NOT NULL,
            status TEXT DEFAULT 'pending_approval',
            cover_letter TEXT,
            resume_url TEXT,
            submitted_at INTEGER DEFAULT 0,
            updated_at INTEGER DEFAULT 0,
            timeline TEXT,
            FOREIGN KEY (job_id) REFERENCES jobs (id)
        )
    """)
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS runs (
            id TEXT PRIMARY KEY,
            started_at INTEGER DEFAULT 0,
            completed_at INTEGER DEFAULT 0,
            status TEXT DEFAULT 'running',
            sources TEXT,
            jobs_found INTEGER DEFAULT 0,
            jobs_scored INTEGER DEFAULT 0,
            jobs_approved INTEGER DEFAULT 0,
            jobs_applied INTEGER DEFAULT 0,
            error TEXT,
            duration_ms INTEGER
        )
    """)
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS guardrails (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT,
            enabled INTEGER DEFAULT 1,
            type TEXT NOT NULL,
            config TEXT
        )
    """)
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS trace_entries (
            id TEXT PRIMARY KEY,
            run_id TEXT NOT NULL,
            step TEXT NOT NULL,
            action TEXT NOT NULL,
            input TEXT,
            output TEXT,
            duration_ms INTEGER DEFAULT 0,
            success INTEGER DEFAULT 1,
            error TEXT,
            timestamp INTEGER DEFAULT 0
        )
    """)
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS profile (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )
    """)
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS agent_config (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )
    """)
    
    # Insert default guardrails
    default_guardrails = [
        {"id": "approval_required", "name": "Require Approval", "description": "All applications require explicit human approval before submission", "enabled": 1, "type": "approval", "config": "{}"},
        {"id": "max_apps_per_run", "name": "Max Applications Per Run", "description": "Limit applications per run to prevent spam", "enabled": 1, "type": "limit", "config": '{"max": 10}'},
        {"id": "salary_floor", "name": "Salary Floor", "description": "Reject jobs below minimum salary", "enabled": 1, "type": "filter", "config": '{"min_salary": 150000}'},
        {"id": "no_external_messages", "name": "No External Messages", "description": "Prevent agent from sending unsolicited messages", "enabled": 1, "type": "custom", "config": "{}"},
    ]
    
    for gr in default_guardrails:
        cursor.execute("""
            INSERT OR IGNORE INTO guardrails (id, name, description, enabled, type, config)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (gr["id"], gr["name"], gr["description"], gr["enabled"], gr["type"], gr["config"]))
    
    # Insert default profile
    default_profile = {
        "name": "", "email": "", "phone": "", "linkedin": "", "github": "",
        "resume_path": "", "skills": [], "experience_years": 0,
        "preferred_locations": [], "salary_min": 0,
        "keywords": [], "exclude_keywords": [],
        "cover_letter_template": ""
    }
    for key, value in default_profile.items():
        cursor.execute("INSERT OR IGNORE INTO profile (key, value) VALUES (?, ?)", 
                      (key, json.dumps(value) if isinstance(value, (list, dict)) else value))
    
    # Insert default agent config
    default_config = {
        "model": "gpt-4o-mini", "temperature": 0.3, "max_tokens": 4096,
        "score_threshold": 0.7, "max_jobs_per_run": 10,
        "schedule_cron": "0 9,13,17 * * 1-5"
    }
    for key, value in default_config.items():
        cursor.execute("INSERT OR IGNORE INTO agent_config (key, value) VALUES (?, ?)",
                      (key, json.dumps(value) if isinstance(value, (list, dict)) else value))
    
    conn.commit()
    conn.close()

def _ts_to_iso(ts: Optional[int]) -> Optional[str]:
    """Convert a Unix timestamp (seconds) to an ISO-8601 string, or None."""
    if not ts:
        return None
    try:
        return datetime.utcfromtimestamp(int(ts)).strftime('%Y-%m-%dT%H:%M:%SZ')
    except Exception:
        return None

def now_ts() -> int:
    return int(datetime.utcnow().timestamp())

# Job operations
def create_job(job: Job) -> Job:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO jobs (id, title, company, location, salary_min, salary_max, currency, description, url, source, posted_at, score, score_breakdown, status, applied_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        job.id, job.title, job.company, job.location, job.salary_min, job.salary_max,
        job.currency, job.description, job.url, job.source.value, job.posted_at,
        job.score, json.dumps(job.score_breakdown), job.status.value,
        job.applied_at, job.created_at, job.updated_at
    ))
    conn.commit()
    conn.close()
    return job

def get_job(job_id: str) -> Optional[Job]:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM jobs WHERE id = ?", (job_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        return None
    return row_to_job(row)

def list_jobs(filters: Dict[str, Any] = None, page: int = 1, page_size: int = 25) -> Dict[str, Any]:
    conn = get_db()
    cursor = conn.cursor()
    
    where_clauses = []
    params = []
    
    # Allowlist for SQL injection prevention
    _SORT_BY_ALLOWED = {'title', 'company', 'location', 'score', 'source', 'posted_at', 'created_at', 'date'}
    _SORT_ORDER_ALLOWED = {'asc', 'desc'}
    _SORT_BY_MAP = {'date': 'posted_at'}
    
    if filters:
        if filters.get("search"):
            where_clauses.append("(title LIKE ? OR company LIKE ? OR description LIKE ?)")
            search_term = f"%{filters['search']}%"
            params.extend([search_term, search_term, search_term])
        if filters.get("source") and filters["source"] != "all":
            where_clauses.append("source = ?")
            params.append(filters["source"])
        if filters.get("location") and filters["location"] != "all":
            where_clauses.append("location LIKE ?")
            params.append(f"%{filters['location']}%")
        if filters.get("score_min"):
            where_clauses.append("score >= ?")
            params.append(filters["score_min"])
        if filters.get("salary_min"):
            where_clauses.append("salary_min >= ?")
            params.append(filters["salary_min"])
        if filters.get("status") and filters["status"] != "all":
            where_clauses.append("status = ?")
            params.append(filters["status"])
        # Date range filter
        date_range = filters.get("date_range")
        if date_range and date_range != "all":
            days_map = {"1d": 1, "7d": 7, "30d": 30}
            days = days_map.get(date_range)
            if days:
                cutoff = now_ts() - days * 86400
                where_clauses.append("posted_at >= ?")
                params.append(cutoff)
    
    where_sql = "WHERE " + " AND ".join(where_clauses) if where_clauses else ""
    
    cursor.execute(f"SELECT COUNT(*) FROM jobs {where_sql}", params)
    total = cursor.fetchone()[0]
    
    # Safe sort_by and sort_order with allowlist
    raw_sort_by = (filters.get("sort_by", "score") if filters else "score") or "score"
    raw_sort_order = (filters.get("sort_order", "desc") if filters else "desc") or "desc"
    sort_by = _SORT_BY_MAP.get(raw_sort_by, raw_sort_by) if raw_sort_by in _SORT_BY_ALLOWED else "score"
    sort_order = raw_sort_order if raw_sort_order in _SORT_ORDER_ALLOWED else "desc"
    
    page_size = max(1, page_size)
    offset = (page - 1) * page_size
    
    cursor.execute(f"""
        SELECT * FROM jobs {where_sql}
        ORDER BY {sort_by} {sort_order}
        LIMIT ? OFFSET ?
    """, params + [page_size, offset])
    
    rows = cursor.fetchall()
    conn.close()
    
    jobs = [row_to_job(row) for row in rows]
    
    return {
        "items": jobs,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_job(job_id: str, updates: Dict[str, Any]) -> Optional[Job]:
    conn = get_db()
    cursor = conn.cursor()
    
    allowed_fields = {"title", "company", "location", "salary_min", "salary_max", "currency", "description", "url", "source", "posted_at", "score", "score_breakdown", "status", "applied_at", "updated_at"}
    set_clauses = []
    params = []
    
    for key, value in updates.items():
        if key in allowed_fields:
            if key == "score_breakdown" and value is not None:
                value = json.dumps(value)
            elif key == "source" and hasattr(value, 'value'):
                value = value.value
            elif key == "status" and hasattr(value, 'value'):
                value = value.value
            set_clauses.append(f"{key} = ?")
            params.append(value)
    
    if not set_clauses:
        conn.close()
        return get_job(job_id)
    
    params.append(job_id)
    cursor.execute(f"UPDATE jobs SET {', '.join(set_clauses)} WHERE id = ?", params)
    conn.commit()
    conn.close()
    return get_job(job_id)

def approve_job(job_id: str) -> Optional[Job]:
    return update_job(job_id, {"status": JobStatus.APPROVED.value, "updated_at": now_ts()})

def reject_job(job_id: str) -> Optional[Job]:
    return update_job(job_id, {"status": JobStatus.REJECTED.value, "updated_at": now_ts()})

# Application operations
def create_application(app: Application) -> Application:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO applications (id, job_id, job_data, status, cover_letter, resume_url, submitted_at, updated_at, timeline)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        app.id, app.job_id, json.dumps(app.job), app.status.value,
        app.cover_letter, app.resume_url, app.submitted_at,
        app.updated_at, json.dumps(app.timeline)
    ))
    conn.commit()
    conn.close()
    return app

def get_application(app_id: str) -> Optional[Application]:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM applications WHERE id = ?", (app_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        return None
    return row_to_application(row)

def list_applications(filters: Dict[str, Any] = None, page: int = 1, page_size: int = 100) -> Dict[str, Any]:
    conn = get_db()
    cursor = conn.cursor()
    
    where_clauses = []
    params = []
    
    if filters:
        if filters.get("status") and filters["status"] != "all":
            where_clauses.append("status = ?")
            params.append(filters["status"])
    
    where_sql = "WHERE " + " AND ".join(where_clauses) if where_clauses else ""
    
    cursor.execute(f"SELECT COUNT(*) FROM applications {where_sql}", params)
    total = cursor.fetchone()[0]
    
    offset = (page - 1) * page_size
    cursor.execute(f"SELECT * FROM applications {where_sql} ORDER BY updated_at DESC LIMIT ? OFFSET ?", params + [page_size, offset])
    
    rows = cursor.fetchall()
    conn.close()
    
    apps = [row_to_application(row) for row in rows]
    
    return {
        "items": apps,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

# Run operations
def create_run(run: RunSummary) -> RunSummary:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO runs (id, started_at, completed_at, status, sources, jobs_found, jobs_scored, jobs_approved, jobs_applied, error, duration_ms)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        run.id, run.started_at, run.completed_at, run.status.value,
        json.dumps(run.sources), run.jobs_found, run.jobs_scored,
        run.jobs_approved, run.jobs_applied, run.error, run.duration_ms
    ))
    conn.commit()
    conn.close()
    return run

def update_run(run_id: str, updates: Dict[str, Any]) -> Optional[RunSummary]:
    conn = get_db()
    cursor = conn.cursor()
    
    allowed_fields = {"completed_at", "status", "sources", "jobs_found", "jobs_scored", "jobs_approved", "jobs_applied", "error", "duration_ms"}
    set_clauses = []
    params = []
    
    for key, value in updates.items():
        if key in allowed_fields:
            if key == "completed_at" and value is not None:
                value = value
            elif key == "status" and hasattr(value, 'value'):
                value = value.value
            elif key == "sources":
                value = json.dumps(value)
            set_clauses.append(f"{key} = ?")
            params.append(value)
    
    if set_clauses:
        params.append(run_id)
        cursor.execute(f"UPDATE runs SET {', '.join(set_clauses)} WHERE id = ?", params)
        conn.commit()
    
    cursor.execute("SELECT * FROM runs WHERE id = ?", (run_id,))
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        return None
    return row_to_run(row)

def list_runs(page: int = 1, page_size: int = 10) -> Dict[str, Any]:
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("SELECT COUNT(*) FROM runs")
    total = cursor.fetchone()[0]
    
    offset = (page - 1) * page_size
    cursor.execute("SELECT * FROM runs ORDER BY started_at DESC LIMIT ? OFFSET ?", (page_size, offset))
    
    rows = cursor.fetchall()
    conn.close()
    
    runs = [row_to_run(row) for row in rows]
    
    return {
        "items": runs,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

# Guardrails
def list_guardrails() -> List[Guardrail]:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM guardrails ORDER BY id")
    rows = cursor.fetchall()
    conn.close()
    
    return [Guardrail(
        id=row["id"], name=row["name"], description=row["description"],
        enabled=bool(row["enabled"]), type=row["type"],
        config=json.loads(row["config"]) if row["config"] else {}
    ) for row in rows]

def update_guardrail(guardrail_id: str, updates: Dict[str, Any]) -> Optional[Guardrail]:
    conn = get_db()
    cursor = conn.cursor()
    
    allowed = {"name", "description", "enabled", "type", "config"}
    set_clauses = []
    params = []
    
    for key, value in updates.items():
        if key in allowed:
            if key == "config":
                value = json.dumps(value)
            elif key == "enabled":
                value = int(value)
            set_clauses.append(f"{key} = ?")
            params.append(value)
    
    if set_clauses:
        params.append(guardrail_id)
        cursor.execute(f"UPDATE guardrails SET {', '.join(set_clauses)} WHERE id = ?", params)
        conn.commit()
    
    cursor.execute("SELECT * FROM guardrails WHERE id = ?", (guardrail_id,))
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        return None
    return Guardrail(
        id=row["id"], name=row["name"], description=row["description"],
        enabled=bool(row["enabled"]), type=row["type"],
        config=json.loads(row["config"]) if row["config"] else {}
    )

# Trace entries
def create_trace_entry(entry: TraceEntry) -> TraceEntry:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO trace_entries (id, run_id, step, action, input, output, duration_ms, success, error, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        entry.id, entry.run_id, entry.step, entry.action,
        json.dumps(entry.input), json.dumps(entry.output),
        entry.duration_ms, int(entry.success), entry.error, entry.timestamp
    ))
    conn.commit()
    conn.close()
    return entry

def list_trace_entries(run_id: Optional[str] = None, limit: int = 100, offset: int = 0) -> Dict[str, Any]:
    conn = get_db()
    cursor = conn.cursor()
    
    if run_id:
        cursor.execute("SELECT COUNT(*) FROM trace_entries WHERE run_id = ?", (run_id,))
    else:
        cursor.execute("SELECT COUNT(*) FROM trace_entries")
    total = cursor.fetchone()[0]
    
    if run_id:
        cursor.execute("SELECT * FROM trace_entries WHERE run_id = ? ORDER BY timestamp DESC LIMIT ? OFFSET ?", (run_id, limit, offset))
    else:
        cursor.execute("SELECT * FROM trace_entries ORDER BY timestamp DESC LIMIT ? OFFSET ?", (limit, offset))
    
    rows = cursor.fetchall()
    conn.close()
    
    entries = [TraceEntry(
        id=row["id"], run_id=row["run_id"], step=row["step"], action=row["action"],
        input=json.loads(row["input"]) if row["input"] else {},
        output=json.loads(row["output"]) if row["output"] else {},
        duration_ms=row["duration_ms"], success=bool(row["success"]),
        error=row["error"], timestamp=row["timestamp"]
    ) for row in rows]
    
    return {
        "items": entries,
        "total": total,
        "page": max(1, offset // max(1, limit) + 1),
        "page_size": limit,
        "total_pages": (total + limit - 1) // limit
    }

# Profile
def get_profile() -> UserProfile:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM profile")
    rows = cursor.fetchall()
    conn.close()
    
    data = {}
    for row in rows:
        key = row["key"]
        value = row["value"]
        try:
            data[key] = json.loads(value)
        except:
            data[key] = value
    
    return UserProfile(**data)

def update_profile(updates: Dict[str, Any]) -> UserProfile:
    conn = get_db()
    cursor = conn.cursor()
    
    for key, value in updates.items():
        if key in UserProfile.__fields__:
            json_value = json.dumps(value) if isinstance(value, (list, dict)) else value
            cursor.execute("INSERT OR REPLACE INTO profile (key, value) VALUES (?, ?)", (key, json_value))
    
    conn.commit()
    conn.close()
    return get_profile()

# Agent Config
def get_agent_config() -> AgentConfig:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM agent_config")
    rows = cursor.fetchall()
    conn.close()
    
    data = {}
    for row in rows:
        key = row["key"]
        value = row["value"]
        try:
            data[key] = json.loads(value)
        except:
            data[key] = value
    
    return AgentConfig(**data)

def update_agent_config(updates: Dict[str, Any]) -> AgentConfig:
    conn = get_db()
    cursor = conn.cursor()
    
    for key, value in updates.items():
        if key in AgentConfig.__fields__:
            json_value = json.dumps(value) if isinstance(value, (list, dict)) else value
            cursor.execute("INSERT OR REPLACE INTO agent_config (key, value) VALUES (?, ?)", (key, json_value))
    
    conn.commit()
    conn.close()
    return get_agent_config()

# Stats
def get_dashboard_stats() -> DashboardStats:
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("SELECT COUNT(*) FROM jobs")
    total_jobs = cursor.fetchone()[0]
    
    cursor.execute("SELECT COUNT(*) FROM applications WHERE status NOT IN ('pending_approval', 'rejected')")
    total_applied = cursor.fetchone()[0]
    
    cursor.execute("SELECT COUNT(*) FROM applications WHERE status = 'pending_approval'")
    pending_approval = cursor.fetchone()[0]
    
    cursor.execute("SELECT COUNT(*) FROM applications WHERE status IN ('interview', 'offer', 'accepted')")
    successful = cursor.fetchone()[0]
    success_rate = (successful / total_applied * 100) if total_applied > 0 else 0
    
    cursor.execute("SELECT COUNT(*) FROM runs WHERE started_at >= ?", (int(datetime.utcnow().replace(hour=0, minute=0, second=0).timestamp()),))
    runs_today = cursor.fetchone()[0]
    
    cursor.execute("SELECT AVG(jobs_found) FROM runs WHERE status = 'completed'")
    avg_jobs = cursor.fetchone()[0] or 0
    
    conn.close()
    
    return DashboardStats(
        total_jobs_found=total_jobs,
        total_applied=total_applied,
        pending_approval=pending_approval,
        success_rate=round(success_rate, 1),
        runs_today=runs_today,
        avg_jobs_per_run=round(avg_jobs, 1)
    )

def get_company_stats() -> List[CompanyStat]:
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT company, COUNT(*) as count FROM jobs
        GROUP BY company
        ORDER BY count DESC
        LIMIT 20
    """)
    rows = cursor.fetchall()
    conn.close()
    
    return [CompanyStat(name=row["company"], count=row["count"]) for row in rows]

# Helpers
def row_to_job(row: sqlite3.Row) -> Job:
    return Job(
        id=row["id"], title=row["title"], company=row["company"], location=row["location"],
        salary_min=row["salary_min"], salary_max=row["salary_max"], currency=row["currency"],
        description=row["description"], url=row["url"], source=JobSource(row["source"]),
        posted_at=row["posted_at"], score=row["score"],
        score_breakdown=json.loads(row["score_breakdown"]) if row["score_breakdown"] else {},
        status=JobStatus(row["status"]), applied_at=row["applied_at"],
        created_at=row["created_at"], updated_at=row["updated_at"]
    )

def row_to_application(row: sqlite3.Row) -> Application:
    return Application(
        id=row["id"], job_id=row["job_id"], job=json.loads(row["job_data"]),
        status=ApplicationStatus(row["status"]), cover_letter=row["cover_letter"],
        resume_url=row["resume_url"], submitted_at=row["submitted_at"],
        updated_at=row["updated_at"], timeline=json.loads(row["timeline"]) if row["timeline"] else []
    )

def row_to_run(row: sqlite3.Row) -> RunSummary:
    return RunSummary(
        id=row["id"], started_at=row["started_at"],
        completed_at=row["completed_at"] if row["completed_at"] else 0,
        status=RunStatus(row["status"]), sources=json.loads(row["sources"]) if row["sources"] else [],
        jobs_found=row["jobs_found"], jobs_scored=row["jobs_scored"],
        jobs_approved=row["jobs_approved"], jobs_applied=row["jobs_applied"],
        error=row["error"], duration_ms=row["duration_ms"]
    )