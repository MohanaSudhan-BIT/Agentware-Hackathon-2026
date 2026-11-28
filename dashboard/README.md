# JobAgent Dashboard

A modern, developer-focused dashboard for the autonomous job search agent built for Agentware 2026.

## Features

- **Top Navigation Bar** - Fixed header with logo, navigation, connection status, theme toggle, and user menu
- **Collapsible Sidebar** - Icon-only when collapsed, full labels when expanded
- **Dashboard Page** - Stats overview, recent runs, agent status, company charts
- **Jobs Page** - Virtualized table with filters, search, bulk actions, inline score visualization
- **Applications Page** - Pipeline (Kanban) and Timeline views for tracking applications
- **Safety Page** - Guardrails toggles, kill switch, live monitor, audit trail viewer
- **Settings Page** - Profile, API keys (OpenRouter), preferences, agent configuration

## Design System

- **Dark mode default** with light mode support
- **Developer/technical aesthetic** - dense tables, monospace fonts, terminal-inspired
- **Colors**: Terminal green accent (`#3fb950`), slate backgrounds
- **Fonts**: JetBrains Mono (monospace), IBM Plex Sans (UI)
- **Responsive** - mobile hamburger menu, stacked layouts

## Tech Stack

- React 18 + TypeScript + Vite
- Tailwind CSS + shadcn/ui (Radix primitives)
- React Router v6
- TanStack Query (React Query) for server state
- Zustand for client state
- Recharts for data visualization
- Lucide React for icons

## Getting Started

### Prerequisites

- Node.js 18+
- Python agent backend running on `http://localhost:8000`

### Installation

```bash
cd dashboard
npm install
```

### Development

```bash
npm run dev
```

The dashboard will be available at `http://localhost:5173`

### Build

```bash
npm run build
```

Output in `dist/`

### Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000/ws
VITE_OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
VITE_ENABLE_WEBSOCKET=true
VITE_ENABLE_EXPORT=true
```

## Project Structure

```
dashboard/
├── src/
│   ├── components/
│   │   ├── ui/           # shadcn/ui components
│   │   ├── layout/       # Navbar, Sidebar, Layout
│   │   ├── dashboard/    # StatCard, RunHistoryTable, AgentStatusCard, CompanyChart
│   │   ├── jobs/         # JobRow, JobsTable
│   │   ├── applications/
│   │   ├── safety/
│   │   └── settings/
│   ├── pages/            # Dashboard, Jobs, Applications, Safety, Settings
│   ├── hooks/            # useTheme, useWebSocket, useKeyboardShortcuts, useLocalStorage
│   ├── store/            # uiStore, filterStore (Zustand)
│   ├── lib/              # api.ts, utils.ts
│   ├── types/            # api.ts (TypeScript interfaces)
│   ├── App.tsx           # Routing setup
│   └── main.tsx          # Entry point
├── index.html
├── vite.config.ts
├── tailwind.config.js
└── tsconfig.json
```

## Keyboard Shortcuts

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

## API Integration

The dashboard expects a Python FastAPI backend with these endpoints:

- `GET /api/stats` - Dashboard statistics
- `GET /api/runs` - Run history
- `GET /api/jobs` - Paginated job listings
- `POST /api/jobs/{id}/approve` - Approve job
- `POST /api/jobs/{id}/reject` - Reject job
- `POST /api/jobs/bulk-approve` - Bulk approve
- `GET /api/applications` - Applications
- `GET /api/safety/guardrails` - Guardrails
- `POST /api/safety/kill-switch` - Trigger kill switch
- `GET /api/safety/audit` - Audit trail
- `GET /api/profile` - User profile
- `GET /api/config` - Agent configuration
- `WS /ws` - WebSocket for live updates

## License

MIT