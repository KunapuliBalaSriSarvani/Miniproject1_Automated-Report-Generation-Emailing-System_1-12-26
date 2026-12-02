# ReportFlow — AI-Powered Automated Report Generation, Analytics & Emailing Platform

ReportFlow transforms manual spreadsheet reporting into a modern 3-tier SaaS platform with grounded AI analytics, PDF/Excel/CSV report generation, Resend email delivery tracking, and APScheduler automation.

## 3-Tier Architecture
- **Tier 1 (Frontend):** React 18, TypeScript, Vite, Tailwind CSS, Recharts (`frontend/`)
- **Tier 2 (Backend):** Python FastAPI, Pandas/NumPy, ReportLab (PDF), OpenPyXL (Excel), APScheduler, Resend API (`backend/`)
- **Tier 3 (Database):** Supabase PostgreSQL with Row Level Security (RLS) (`supabase/migrations/001_initial_schema.sql`), plus automatic local SQLite fallback for instant offline evaluation.

## Signature & Multi-Sector Sample Workspaces
Located in `sample_data/`:
1. **AI Academy Student Performance Analytics** (`ai_academy_students.csv` — 40 students, default active workspace)
2. **Sales Performance** (`sales_performance.csv` — 60 deals)
3. **Finance Ledger** (`finance_ledger.csv` — 48 budget vs actual entries)
4. **Inventory Operations** (`inventory_operations.csv` — 45 SKUs)
5. **Operations SLA** (`operations_sla.csv` — 50 tickets)

## Quick Start (Windows PowerShell)

### Terminal 1 — Backend
```powershell
python -m venv backend\.venv
.\backend\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
copy backend\.env.example backend\.env
cd backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Terminal 2 — Frontend
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173` and click **Enter AI Academy Demo Workspace (40 Students)** or sign in with `demo@reportflow.app` / `ReportFlow2026!`.
API docs: `http://localhost:8000/docs`.
