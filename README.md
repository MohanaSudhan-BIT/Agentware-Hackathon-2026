# Agentware 2026 — Job Search Agent & Dashboard

An autonomous job search agent with a developer-focused web dashboard for monitoring runs, reviewing and approving discovered jobs, tracking applications, managing safety guardrails, and configuring agent/LLM settings.

## Repository Structure

```text
Agentware 2026/
├── backend/       # Python (Starlette + SQLite + WebSockets) API & agent backend
│   ├── src/
│   │   ├── main.py              # ASGI entry point, CORS, health & WebSocket endpoints
│   │   ├── config.py            # Environment-based settings
│   │   ├── api/                 # REST API routes (/api/*)
│   │   ├── agent/               # Agent logic
│   │   ├── models/              # Pydantic models
│   │   ├── storage/             # SQLite database initialization & queries
│   │   └── tools/               # Agent tools
│   ├── data/                    # SQLite database (agent.db)
│   ├── requirements.txt
│   └── README.md
└── dashboard/     # React + TypeScript + Vite frontend
    ├── src/
    │   ├── components/          # UI, layout, dashboard, jobs, applications, safety, settings
    │   ├── pages/               # Dashboard, Jobs, Applications, Safety, Settings
    │   ├── hooks/               # Theme, WebSocket, keyboard shortcuts, localStorage
    │   ├── store/               # Zustand stores (uiStore, filterStore)
    │   ├── lib/                 # API client and utilities
    │   └── types/               # TypeScript API interfaces
    ├── .env.example
    ├── package.json
    └── README.md
```

For component-specific details, see [backend/README.md](./backend/README.md) and [dashboard/README.md](./dashboard/README.md).

## Features

- **Dashboard Overview**: Real-time stats, recent agent run history, agent status, and top company charts.
- **Job Review Queue**: Filterable, searchable job listings with inline match scores and single or bulk approve/reject actions.
- **Application Tracking**: Pipeline (Kanban) and Timeline views for submitted applications.
- **Safety & Audit**: Configurable guardrails, an emergency kill switch, and an audit trail viewer.
- **Settings & LLM Integration**: User profile, agent scheduling/thresholds, and OpenRouter LLM connection testing.
- **Real-Time Updates**: Live WebSocket (`ws://localhost:8000/ws`) updates between backend and dashboard.

## Tech Stack

- **Backend**: Python, Starlette, Uvicorn, Pydantic, APScheduler, httpx, WebSockets, SQLite
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix UI), React Router v6, TanStack Query v5, Zustand, Recharts, Lucide React

## Getting Started

### Prerequisites

- **Python** 3.10+
- **Node.js** 18+ and `npm`

### 1. Start the Backend

```bash
cd backend
pip install -r requirements.txt
python -m src.main
```

The backend API runs at `http://localhost:8000` (health check at `http://localhost:8000/health`, WebSocket at `ws://localhost:8000/ws`).

> You can also run with auto-reload during development:
> ```bash
> uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
> ```

### 2. Start the Dashboard

In a second terminal:

```bash
cd dashboard
npm install
cp .env.example .env
npm run dev
```

The dashboard runs at `http://localhost:5173`.

To create a production build of the frontend:

```bash
cd dashboard
npm run build
```

## Configuration

### Backend (`backend/.env`)

Key environment variables read by `backend/src/config.py`:

| Variable | Default | Description |
|----------|---------|-------------|
| `HOST` | `0.0.0.0` | Server bind host |
| `PORT` | `8000` | Server port |
| `DATABASE_URL` | `sqlite:///./data/agent.db` | SQLite database path |
| `OPENROUTER_API_KEY` | — | OpenRouter API key for LLM calls |
| `OPENROUTER_BASE_URL` | `https://openrouter.ai/api/v1` | OpenRouter API base URL |
| `DEFAULT_MODEL` | `gpt-4o-mini` | Default LLM model |
| `PLAYWRIGHT_HEADLESS` | `true` | Run browser automation headless |
| `PLAYWRIGHT_SLOW_MO` | `100` | Browser action delay (ms) |
| `SCORE_THRESHOLD` | `0.7` | Minimum job match score |
| `MAX_JOBS_PER_RUN` | `10` | Max jobs processed per run |
| `SCHEDULE_CRON` | `0 9,13,17 * * 1-5` | Agent run cron schedule |
| `KILL_SWITCH_ACTIVE` | `false` | Emergency stop flag |

### Dashboard (`dashboard/.env`)

Configured via `dashboard/.env.example`:

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:8000` | Backend REST API URL |
| `VITE_WS_URL` | `ws://localhost:8000/ws` | Backend WebSocket URL |
| `VITE_OPENROUTER_BASE_URL` | `https://openrouter.ai/api/v1` | OpenRouter base URL |
| `VITE_ENABLE_WEBSOCKET` | `true` | Enable live WebSocket updates |
| `VITE_ENABLE_EXPORT` | `true` | Enable data export |

## API Endpoints

All REST endpoints are mounted under `/api`:

- **Dashboard**: `GET /api/stats`, `GET /api/stats/companies`
- **Runs**: `GET /api/runs`
- **Jobs**: `GET /api/jobs`, `GET /api/jobs/{id}`, `POST /api/jobs/{id}/approve`, `POST /api/jobs/{id}/reject`, `POST /api/jobs/bulk-approve`, `POST /api/jobs/bulk-reject`
- **Applications**: `GET /api/applications`, `GET /api/applications/{id}`
- **Safety**: `GET /api/safety/guardrails`, `PATCH /api/safety/guardrails/{id}`, `POST /api/safety/kill-switch`, `GET /api/safety/audit`
- **Settings**: `GET /api/profile`, `PATCH /api/profile`, `GET /api/config`, `PATCH /api/config`, `POST /api/llm/test`
- **WebSocket & Health**: `WS /ws`, `GET /health`

## Keyboard Shortcuts (Dashboard)

| Shortcut | Action |
|----------|--------|
| `g d` | Go to Dashboard |
| `g j` | Go to Jobs |
| `g a` | Go to Applications |
| `g s` | Go to Safety |
| `g ,` | Go to Settings |
| `/` | Focus search (Jobs page) |
| `?` | Show shortcuts help |
| `Esc` | Close modal/dropdown |

## License

MIT
