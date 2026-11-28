# Job Search Agent - Backend API

FastAPI backend for the Job Search Agent Dashboard.

## Quick Start

```bash
cd backend
pip install -r requirements.txt
playwright install chromium
python -m src.main
```

Server runs at `http://localhost:8000`
API docs at `http://localhost:8000/docs`

## Environment Variables

Copy `.env` and configure:

```env
# API
HOST=0.0.0.0
PORT=8000
DATABASE_URL=sqlite:///./data/agent.db

# OpenRouter (for LLM testing in dashboard Settings)
OPENROUTER_API_KEY=your-key-here
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
DEFAULT_MODEL=gpt-4o-mini

# Browser automation
PLAYWRIGHT_HEADLESS=true
PLAYWRIGHT_SLOW_MO=100

# Agent behavior
SCORE_THRESHOLD=0.7
MAX_JOBS_PER_RUN=10
SCHEDULE_CRON=0 9,13,17 * * 1-5

# Safety
KILL_SWITCH_ACTIVE=false
```

## API Endpoints

### Dashboard
- `GET /api/stats` - Dashboard statistics
- `GET /api/stats/companies` - Top companies by job count

### Runs
- `GET /api/runs` - Paginated run history

### Jobs
- `GET /api/jobs` - Paginated job listings with filters
- `GET /api/jobs/{id}` - Single job
- `POST /api/jobs/{id}/approve` - Approve job
- `POST /api/jobs/{id}/reject` - Reject job
- `POST /api/jobs/bulk-approve` - Bulk approve
- `POST /api/jobs/bulk-reject` - Bulk reject

### Applications
- `GET /api/applications` - Paginated applications
- `GET /api/applications/{id}` - Single application

### Safety
- `GET /api/safety/guardrails` - List guardrails
- `PATCH /api/safety/guardrails/{id}` - Update guardrail
- `POST /api/safety/kill-switch` - Trigger kill switch
- `GET /api/safety/audit` - Audit trail

### Settings
- `GET /api/profile` - User profile
- `PATCH /api/profile` - Update profile
- `GET /api/config` - Agent configuration
- `PATCH /api/config` - Update config
- `POST /api/llm/test` - Test OpenRouter connection

### WebSocket
- `WS /ws` - Real-time updates

## Database

SQLite database at `./data/agent.db` with tables:
- `jobs` - Discovered job listings
- `applications` - Submitted applications
- `runs` - Agent run history
- `guardrails` - Safety rules
- `trace_entries` - Audit log
- `profile` - User profile
- `agent_config` - Agent settings

## Project Structure

```
backend/
├── src/
│   ├── main.py              # FastAPI app entry point
│   ├── config.py            # Settings management
│   ├── models/__init__.py   # Pydantic models
│   ├── api/routes.py        # API endpoints
│   └── storage/database.py  # SQLite operations
├── requirements.txt
├── .env
└── data/                    # SQLite database (auto-created)
```

## Development

```bash
# Run with auto-reload
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000

# Or directly
python -m src.main
```

## Dashboard Integration

The frontend dashboard (in `../dashboard`) expects this API at `http://localhost:8000`.

Start both:
```bash
# Terminal 1 - Backend
cd backend && python -m src.main

# Terminal 2 - Frontend
cd dashboard && npm run dev
```