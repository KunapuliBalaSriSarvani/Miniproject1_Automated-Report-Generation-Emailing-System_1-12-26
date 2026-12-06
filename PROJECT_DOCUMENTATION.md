# Project Documentation

---

## 1. Title Page

* **Project Title:** ReportFlow — AI-Powered Automated Report Generation, Analytics & Emailing Platform
* **Original Baseline Reference:** Automated Report Generation & Emailing System (CLI-based Python & SQL prototype)
* **Architecture Evolution:** 2-Tier CLI Prototype → Full-Stack 3-Tier Cloud SaaS Web Application
* **Guide / Mentor Name:** Karunakar Eede
* **Technology Stack:** React, TypeScript, Vite, Tailwind CSS, Recharts (Tier 1) · Python FastAPI, Pandas, NumPy, ReportLab, OpenPyXL, APScheduler (Tier 2) · Supabase PostgreSQL & Auth with Row Level Security (Tier 3)
* **Cloud Deployment:** Vercel (Frontend) · Render (Backend API) · Supabase (PostgreSQL & Auth) · Brevo / Resend / Gmail SMTP (Email Delivery)

---

## 2. Abstract

Organizations across education, sales, finance, inventory, and service operations rely heavily on accurate, timely reports to monitor performance and guide decisions. Traditionally, preparing and sharing these reports involves manually exporting spreadsheets, performing repetitive calculations, formatting charts and tables, and emailing attachments to stakeholders. This manual workflow consumes substantial time, introduces human calculation errors, and delays critical actions.

While the baseline prototype addressed this challenge using a Python Command-Line Interface (CLI) connected to a single database, modern organizations require an intuitive, secure, multi-tenant web platform accessible to non-technical stakeholders. **ReportFlow** transforms that baseline CLI concept into a production-ready **3-tier SaaS platform**:

1. **Tier 1 (Presentation Layer):** A responsive React + TypeScript + Vite web application styled with Tailwind CSS and powered by Recharts for interactive executive dashboards, dataset exploration, custom report building, natural-language querying, and email delivery monitoring.
2. **Tier 2 (Application & Intelligence Layer):** A modular Python FastAPI backend preserving the original DAO (`ReportDAO`, `EmailLogDAO`, `DatasetDAO`, `ScheduleDAO`, `TemplateDAO`, `CustomerDAO`, `AuditDAO`) and Service (`ReportService`, `EmailService`, `SchedulerService`, `FormatterService`, `AnalyticsService`, `AIService`) architecture, expanded with 10 grounded AI capabilities, PDF/Excel/CSV generation with embedded charts, APScheduler cron automation, and multi-provider email distribution (Brevo HTTPS API, Resend API, and Gmail SMTP).
3. **Tier 3 (Data & Security Layer):** Supabase PostgreSQL with 10 normalized relational tables, Supabase Authentication, and Row Level Security (RLS) policies enforcing strict organization-level isolation, complemented by an automatic local SQLite fallback mode for offline evaluation.

Demonstrated through the signature **AI Academy Student Performance Analytics** workspace (40 synthetic students) alongside multi-sector datasets for Sales, Finance, Inventory, and Operations, ReportFlow eliminates manual reporting overhead, prevents hallucinated metrics by grounding every AI output in verified Pandas/NumPy computations, and delivers audit-logged intelligence on autopilot.

---

## 3. Introduction

### 3.1 Background of the Domain
Data-driven decision-making depends on converting raw operational records—student grades, sales pipelines, departmental budgets, warehouse stock levels, or service-desk tickets—into structured executive summaries. In practice, analysts and trainers spend hours every week filtering CSV/Excel files, writing formulas, copying charts into documents, and emailing PDFs to leadership. Even small mistakes in formulas, outdated filters, or forgotten email recipients undermine organizational trust.

### 3.2 Motivation for the Project
The original *Automated Report Generation & Emailing System* proved that Python and SQL can automate data extraction, formatting, and email delivery, but its CLI-only interface, lack of visual dashboards, single-user scope, and absence of AI-assisted insights limited adoption by non-technical teams. ReportFlow bridges this gap by upgrading the system into a commercial-grade, multi-sector web platform where administrators, trainers, and managers can upload spreadsheets, explore anomalies, ask plain-English questions, schedule recurring distributions, and verify delivery logs from any browser.

### 3.3 Key Objectives
* **3-Tier Decoupled Architecture:** Maintain strict separation between the React frontend, FastAPI backend, and Supabase PostgreSQL database without exposing privileged credentials to the browser.
* **Automated Data Ingestion & Profiling:** Validate uploaded CSV/Excel spreadsheets, compute column statistics, detect data quality issues, and auto-identify the organizational sector.
* **Grounded AI Intelligence:** Deliver 10 practical AI features—including natural-language Q&A, anomaly detection, executive summaries, report comparison, and natural-language report building—strictly grounded in real calculated numbers with a transparent deterministic rule-based fallback when no LLM API key is configured.
* **Chart-Rich Multi-Format Reporting:** Generate executive-ready PDFs (with ReportLab bar charts, status color-coding, and page footers), 4-sheet Excel workbooks (with native Excel charts), and CSV exports.
* **Reliable Automated Distribution:** Schedule daily, weekly, and monthly report runs via APScheduler and track every email dispatch (`Sent`, `Failed`, `Pending`, `Simulated`) with one-click retry and visible error diagnostics.
* **Multi-Tenant Security:** Protect user data with JWT authentication, bcrypt password hashing / Supabase Auth, and PostgreSQL Row Level Security (RLS).

---

## 4. Problem Statement

Organizations managing recurring reporting workflows face five persistent operational problems:

1. **High Manual Effort & Delay:** Compiling spreadsheets, calculating averages/variances, and exporting formatted summaries takes hours per cycle, delaying interventions (such as identifying at-risk students or low-stock SKUs).
2. **Error-Prone Calculations:** Manual copy-pasting across tabs leads to formula drift, duplicate rows, missing values going unnoticed, and inconsistent formatting across teams.
3. **Lack of Actionable Visibility:** Static tables alone do not highlight statistical outliers, sudden drops, or priority actions—forcing managers to scan hundreds of rows manually.
4. **Unreliable & Untracked Distribution:** Sending reports manually over email offers no centralized delivery audit log, retry mechanism, or automated recurring schedule.
5. **Barriers in CLI-Only Tools:** Command-line reporting scripts exclude non-technical stakeholders (program directors, placement officers, finance controllers) who need interactive dashboards, previews, and self-service filtering.

ReportFlow resolves these issues through an end-to-end automated pipeline: **Upload/Connect → Profile & Audit → Analyze & Query → Build Charted Reports → Schedule & Email with Retry Tracking**.

---

## 5. Scope of the Project

### 5.1 Inclusions (What the System Covers)
* **Interactive Web Application (11 Core Pages + Auth):** Overview Dashboard, Data Sources, Reports Library, Custom & Natural-Language Report Builder, AI Insights, Ask Your Data, Schedules, Email Delivery, Templates, Activity Logs, and Settings.
* **Authentication & Multi-Tenant Organizations:** Registration, login, one-click Demo Workspace evaluation, JWT session handling, role attributes (`admin`, `analyst`, `viewer`), and organization-scoped data isolation via RLS.
* **Data Ingestion, Validation & Profiling:** `.csv`, `.xlsx`, and `.xls` uploads (up to 15 MB) with automated schema profiling, missing-value/duplicate/IQR-outlier detection, search, categorical filtering, and column sorting.
* **Signature & Multi-Sector Workspaces:** Pre-seeded 40-student **AI Academy Student Performance Analytics** workspace plus one-click sample datasets for **Sales**, **Finance**, **Inventory**, and **Operations**.
* **10 Grounded AI Capabilities:** Ask Your Data, AI Executive Summary, Anomaly Detection, Actionable Recommendations, Natural-Language Report Builder, Smart Chart Recommendations, Report Comparison, Data Quality Assistant, AI Email Assistant, and Industry-Specific Analytics—with LLM support (OpenAI-compatible / Google Gemini) and deterministic rule-based fallback.
* **Multi-Format Export Engine:** Branded landscape PDFs with embedded bar charts and color-coded risk cells, 4-tab Excel workbooks with native bar charts, and clean CSV files.
* **Recurring Scheduling & Multi-Provider Emailing:** Daily/weekly/monthly APScheduler jobs, immediate `Run Now` execution, Resend / Brevo HTTPS API / Gmail SMTP / Sandbox delivery, and one-click retry on failed deliveries.
* **Cloud Deployment Readiness:** Configurations for Vercel (`frontend/vercel.json`), Render (`render.yaml`, `backend/Dockerfile`, `backend/.python-version`), Netlify (`netlify.toml`), and Supabase (`supabase/migrations/001_initial_schema.sql`, `supabase/seed.sql`).

### 5.2 Exclusions (Current Boundaries)
* Direct live write-back to external ERP/CRM systems (system operates on ingested tabular datasets and internal relational storage).
* SMS/WhatsApp push notifications (distribution is focused on email delivery and in-app audit logs).
* Real-time streaming ingestion via message brokers such as Kafka (datasets are uploaded or imported as structured batches).

---

## 6. System Requirements

### 6.1 Functional Requirements
* **FR-1 User & Organization Management:** Users can register a new organization, sign in with credentials, or launch the pre-seeded Demo Workspace; administrators can manage stakeholders (`customers`) and organization settings.
* **FR-2 Dataset Management:** Users can upload CSV/Excel files, import 5 built-in sector datasets, activate a workspace, search/filter/sort rows, and inspect automated column profiles.
* **FR-3 Report Builder & Templates:** Users can configure reports manually (category, `group_by` dimension, selected numeric metrics, filters, output format) or via plain-English prompts and reusable templates.
* **FR-4 Multi-Format Generation & Comparison:** The system must calculate real metrics, generate downloadable PDF/Excel/CSV files, preview interactive charts in-app, and compare metric deltas between any two reports.
* **FR-5 Grounded AI Analytics:** Users can ask natural-language questions against specific filtered slices (e.g., *"top performers from cohort B"*), inspect Z-score anomalies, review prioritized recommendations, audit data quality, and draft emails.
* **FR-6 Scheduling & Email Delivery:** Users can create daily/weekly/monthly automated schedules, trigger manual runs, dispatch report attachments via Brevo/Resend/SMTP, view error reasons, and retry failed emails.
* **FR-7 Audit & Error Logging:** All critical user and system actions (`report_generated`, `email_sent`, `email_failed`, `schedule_executed`, `dataset_uploaded`) must be persisted in `activity_logs`.

### 6.2 Non-Functional Requirements
* **Security:** Passwords hashed with `bcrypt` (or managed by Supabase Auth); API endpoints protected by Bearer JWT (`PyJWT`); privileged secrets (`SUPABASE_SERVICE_ROLE_KEY`, `BREVO_API_KEY`, `RESEND_API_KEY`, `AI_API_KEY`) strictly restricted to Tier 2 server environment variables; RLS enforced on all 10 PostgreSQL tables.
* **Accuracy & AI Safety:** Zero fabricated numerical values and zero execution of AI-generated SQL; all computations executed deterministically via Pandas and NumPy.
* **Reliability & Graceful Degradation:** Automatic fallback from Supabase to local SQLite when cloud keys are omitted (`APP_STORAGE_MODE=auto`), from LLM to deterministic rule-based analytics when `AI_API_KEY` is absent, and from live email APIs to `Simulated` sandbox mode when unconfigured.
* **Maintainability:** Clean separation across Routers → Services → DAOs → Database Adapter on the backend, and Pages → Components → Context → Typed API client on the frontend.
* **Usability & Accessibility:** Responsive desktop sidebar and mobile drawer, accessible native `<dialog>` modals, `aria-sort` sortable tables, `role="status"` toast notifications, and clean business typography (`Inter` & `JetBrains Mono`).

### 6.3 Software & Hardware Environment

| Tier / Component | Technology / Version | Purpose |
| :--- | :--- | :--- |
| **Tier 1 (Frontend)** | React 18.3.1, TypeScript 5.7.2, Vite 6.4.6 | SPA UI, routing (`react-router-dom` 7.1.1), type safety |
| **Styling & Charts** | Tailwind CSS 3.4.17, Recharts 2.15.0, Lucide React 0.469.0 | Warm-white executive theme, interactive SVG charts, icons |
| **Tier 2 (Backend)** | Python 3.12.7, FastAPI 0.115.6, Uvicorn 0.34.0 | REST API framework, ASGI server, OpenAPI docs |
| **Data & AI Analytics** | Pandas 2.2.3, NumPy 2.2.1, HTTPX 0.28.1 | Data profiling, aggregations, Z-score/IQR stats, LLM API calls |
| **Report Formatting** | ReportLab 4.2.5, OpenPyXL 3.1.5 | Branded PDFs with bar charts; multi-sheet Excel workbooks |
| **Scheduling & Auth** | APScheduler 3.11.0, PyJWT 2.10.1, bcrypt 4.2.1 | Cron scheduling (`daily`/`weekly`/`monthly`), JWT & hashing |
| **Tier 3 (Database)** | Supabase PostgreSQL (`supabase` 2.11.0) / SQLite | Cloud Postgres + RLS + Auth; local offline fallback |
| **Email Transport** | Brevo HTTPS API, Resend API, Python `smtplib` | Transactional email delivery with binary attachments |
| **Testing** | Pytest 8.3.4, TypeScript (`tsc`), Vite build | Automated backend API integration tests & frontend build checks |

---

## 7. System Analysis

### 7.1 Evolution from Baseline 2-Tier CLI to 3-Tier SaaS Platform

| Capability Area | Original Baseline Project (2-Tier CLI) | Upgraded ReportFlow Platform (3-Tier Web SaaS) |
| :--- | :--- | :--- |
| **User Interface** | Command-Line Interface (CLI) only | 11-page responsive React + TypeScript SaaS web app + interactive Recharts |
| **Data Sources** | Single static database connection | CSV/Excel drag-upload, automated profiling, 5 multi-sector workspaces |
| **Analytics & AI** | Basic predefined SQL queries | 10 grounded AI features (Ask Your Data, Anomaly Detection, NL Builder, etc.) |
| **Report Exports** | Basic PDF / Excel / CSV | Branded PDFs with embedded bar charts, status color-coding, page footers; 4-sheet Excel with native charts |
| **Architecture** | Monolithic Python CLI → DB | Decoupled 3-Tier (Vercel React → Render FastAPI → Supabase PostgreSQL with RLS) |
| **Security & Tenancy** | Basic env-var config, single tenant | Multi-organization schema, JWT auth, Supabase Auth sync, Row Level Security |
| **Email Delivery** | Single Gmail SMTP path | Multi-provider (`Brevo` HTTPS, `Resend` HTTPS, `Gmail SMTP`, `Sandbox`) with error details & 1-click retry |
| **Automation** | Basic interval script | Persistent APScheduler cron jobs (`daily`/`weekly`/`monthly`) with `Run Now` & execution history |

### 7.2 Advantages of the 3-Tier ReportFlow System
* **Zero Credential Exposure:** Database service keys, email API keys, and AI keys reside strictly on Tier 2 (FastAPI on Render), never in Tier 1 (React bundle on Vercel).
* **Domain Agnostic & Ready to Demonstrate:** Works out of the box with any uploaded spreadsheet while providing a complete 40-student **AI Academy** analytics showcase and 4 enterprise sector workspaces.
* **Transparent, Trustworthy AI:** Every insight displays whether it was generated by an LLM or the deterministic rule-based engine (`engine_mode`), and all figures trace directly to computed DataFrame rows.

---

## 8. System Design

### 8.1 Use Case Diagram

```mermaid
flowchart LR
    Admin["Organization Admin / Analyst"]
    Viewer["Stakeholder / Viewer"]
    Scheduler["APScheduler Background Engine"]

    subgraph ReportFlow_System["ReportFlow 3-Tier Platform"]
        UC1(["Sign Up / Login / Demo Workspace"])
        UC2(["Upload CSV or Excel & Profile Dataset"])
        UC3(["Explore Interactive KPIs & Charts"])
        UC4(["Ask Your Data & Inspect AI Insights"])
        UC5(["Build Custom / NL Report & Preview"])
        UC6(["Export PDF / Excel / CSV & Compare"])
        UC7(["Manage Recurring Schedules"])
        UC8(["Dispatch Report Email & Retry Failed"])
        UC9(["Manage Stakeholders, Templates & Logs"])
    end

    Admin --> UC1
    Admin --> UC2
    Admin --> UC3
    Admin --> UC4
    Admin --> UC5
    Admin --> UC6
    Admin --> UC7
    Admin --> UC8
    Admin --> UC9

    Viewer --> UC1
    Viewer --> UC3
    Viewer --> UC6

    Scheduler --> UC5
    Scheduler --> UC8
```

### 8.2 Entity-Relationship (ER) Diagram

The relational schema preserves the original `Customers`, `Reports`, and `EmailLog` core entities while scaling them into a 10-table multi-tenant architecture scoped by `organizations`:

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ USER_PROFILES : "employs"
    ORGANIZATIONS ||--o{ CUSTOMERS : "manages stakeholders"
    ORGANIZATIONS ||--o{ DATASETS : "owns"
    ORGANIZATIONS ||--o{ TEMPLATES : "defines"
    ORGANIZATIONS ||--o{ REPORTS : "generates"
    ORGANIZATIONS ||--o{ SCHEDULES : "automates"
    ORGANIZATIONS ||--o{ EMAIL_LOGS : "tracks"
    ORGANIZATIONS ||--o{ AI_INSIGHTS : "stores"
    ORGANIZATIONS ||--o{ ACTIVITY_LOGS : "audits"

    DATASETS ||--o{ REPORTS : "supplies data to"
    DATASETS ||--o{ SCHEDULES : "scheduled source"
    DATASETS ||--o{ AI_INSIGHTS : "analyzed for"
    TEMPLATES ||--o{ REPORTS : "configures"
    CUSTOMERS ||--o{ REPORTS : "addressed to"
    REPORTS ||--o{ EMAIL_LOGS : "distributed via"
    SCHEDULES ||--o{ EMAIL_LOGS : "triggers"

    ORGANIZATIONS {
        uuid id PK
        text name
        text slug UK
        text industry
        jsonb settings
    }
    USER_PROFILES {
        uuid id PK
        uuid organization_id FK
        text full_name
        text email UK
        text role
    }
    CUSTOMERS {
        uuid id PK
        uuid organization_id FK
        text name
        text email
        text phone_number
        text department
    }
    DATASETS {
        uuid id PK
        uuid organization_id FK
        text name
        text sector
        text source_type
        int row_count
        numeric data_quality_score
        jsonb rows_json
        boolean is_active_workspace
    }
    REPORTS {
        uuid id PK
        uuid organization_id FK
        uuid dataset_id FK
        uuid customer_id FK
        text title
        text report_type
        text format
        jsonb calculated_metrics
        jsonb ai_summary
        int row_count
    }
    EMAIL_LOGS {
        uuid id PK
        uuid organization_id FK
        uuid report_id FK
        uuid schedule_id FK
        text sent_to
        text status
        text provider
        text error_message
        int retry_count
    }
    SCHEDULES {
        uuid id PK
        uuid organization_id FK
        uuid dataset_id FK
        text frequency
        text run_time
        jsonb recipients
        boolean is_active
        timestamptz next_run_at
    }
```

### 8.3 Class Diagram (Backend Service & DAO Layers)

```mermaid
classDiagram
    class DatabaseConnection {
        +str mode
        +connect()
        +disconnect()
        +select(table, filters, order_by)
        +insert(table, data)
        +update(table, filters, updates)
        +delete(table, filters)
    }

    class BaseDAO {
        +str table_name
        +list_by_org(organization_id)
        +get_by_id(record_id, organization_id)
        +create(data)
        +update_by_id(record_id, organization_id, updates)
        +delete_by_id(record_id, organization_id)
    }

    class ReportDAO
    class EmailLogDAO
    class DatasetDAO
    class ScheduleDAO
    class AuditDAO

    BaseDAO <|-- ReportDAO
    BaseDAO <|-- EmailLogDAO
    BaseDAO <|-- DatasetDAO
    BaseDAO <|-- ScheduleDAO
    BaseDAO <|-- AuditDAO
    BaseDAO --> DatabaseConnection

    class ReportService {
        +generate_report(organization_id, dataset_id, title, report_type, fmt, group_by, selected_metrics)
        +export_report_bytes(report, organization_id, fmt)
    }

    class AIService {
        +ask_your_data(dataset, question)
        +executive_summary(dataset, analytics, title)
        +detect_anomalies(dataset)
        +actionable_recommendations(dataset, analytics)
        +nl_report_builder(dataset, prompt)
        +smart_chart_recommendations(dataset)
        +compare_reports(report_a, report_b)
        +data_quality_assistant(dataset)
        +draft_email(report, recipient_name, tone)
        +industry_insights(dataset)
    }

    class FormatterService {
        +format_pdf(report, rows) bytes
        +format_excel(report, rows) bytes
        +format_csv(rows) bytes
        +export_report(report, rows, fmt) bytes
    }

    class EmailService {
        +send_report_email(organization_id, report_id, recipients, subject, body)
        +retry_email(organization_id, email_log_id)
    }

    class SchedulerService {
        +start()
        +register_job(schedule)
        +execute_schedule(schedule_id, organization_id)
    }

    ReportService --> ReportDAO
    ReportService --> DatasetDAO
    ReportService --> AIService
    ReportService --> FormatterService
    EmailService --> EmailLogDAO
    EmailService --> ReportService
    SchedulerService --> ReportService
    SchedulerService --> EmailService
    SchedulerService --> ScheduleDAO
```

### 8.4 Sequence Diagram (Report Generation, Formatting & Email Delivery)

```mermaid
sequenceDiagram
    actor User as Admin / Analyst
    participant UI as Tier 1: React UI (Vercel)
    participant API as Tier 2: FastAPI Router (Render)
    participant RS as ReportService
    participant AI as AIService & Pandas
    participant FMT as FormatterService
    participant ES as EmailService
    participant DB as Tier 3: Supabase Postgres
    participant Mail as Brevo / Resend / SMTP

    User->>UI: Configure report & click Generate
    UI->>API: POST /api/reports/generate (Bearer JWT)
    API->>RS: generate_report(org_id, dataset_id, config)
    RS->>DB: Fetch dataset rows_json via DatasetDAO
    DB-->>RS: Dataset records & schema
    RS->>AI: Compute KPIs, grouped_summary, anomalies, summary
    AI-->>RS: Grounded metrics & executive summary
    RS->>DB: Persist report & audit log
    DB-->>UI: Return completed ReportRecord

    User->>UI: Click Email Report / Draft with AI
    UI->>API: POST /api/emails/send
    API->>ES: send_report_email(report_id, recipients)
    ES->>FMT: export_report(report, rows, format)
    FMT-->>ES: Binary PDF / Excel / CSV with embedded chart
    ES->>Mail: HTTPS POST (Brevo/Resend) or STARTTLS (SMTP)
    Mail-->>ES: Message ID or HTTP error
    ES->>DB: Insert EmailLog (Sent / Failed / Simulated) & AuditLog
    DB-->>UI: Updated Delivery Tracking Log
```

---

## 9. Database Design

Defined in `supabase/migrations/001_initial_schema.sql` and seeded via `supabase/seed.sql`, Tier 3 comprises **10 relational tables** protected by **Row Level Security (RLS)**:

| # | Table Name | Primary Key | Key Columns & Relationships | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `organizations` | `id (UUID)` | `name`, `slug (UNIQUE)`, `industry`, `settings (JSONB)` | Multi-tenant workspace root |
| 2 | `user_profiles` | `id (UUID -> auth.users)` | `organization_id (FK)`, `full_name`, `email (UNIQUE)`, `role` | Authenticated users & role checks |
| 3 | `customers` | `id (UUID)` | `organization_id (FK)`, `name`, `email`, `phone_number`, `department`, `role_title` | Stakeholder directory (evolved from PDF `Customers`) |
| 4 | `datasets` | `id (UUID)` | `organization_id (FK)`, `sector`, `source_type`, `columns_schema`, `profile_summary`, `data_quality_score`, `rows_json`, `is_active_workspace` | Uploaded CSV/Excel & sample datasets |
| 5 | `templates` | `id (UUID)` | `organization_id (FK)`, `name`, `sector`, `report_type`, `default_format`, `config`, `is_system` | Reusable report configurations |
| 6 | `reports` | `id (UUID)` | `organization_id (FK)`, `dataset_id (FK)`, `template_id (FK)`, `customer_id (FK)`, `title`, `report_type`, `format`, `calculated_metrics`, `ai_summary`, `row_count` | Generated reports & computed snapshots |
| 7 | `schedules` | `id (UUID)` | `organization_id (FK)`, `dataset_id (FK)`, `frequency`, `run_time`, `day_of_week`, `day_of_month`, `recipients`, `is_active`, `last_run_at`, `next_run_at` | Daily, weekly, monthly automation rules |
| 8 | `email_logs` | `id (UUID)` | `organization_id (FK)`, `report_id (FK)`, `schedule_id (FK)`, `sent_to`, `subject`, `status`, `provider`, `provider_message_id`, `error_message`, `retry_count` | Email audit trail & retry history |
| 9 | `ai_insights` | `id (UUID)` | `organization_id (FK)`, `dataset_id (FK)`, `insight_type`, `content`, `engine_mode`, `model_name`, `severity` | Persisted AI Q&A and diagnostics |
| 10 | `activity_logs` | `id (UUID)` | `organization_id (FK)`, `user_id (FK)`, `action`, `resource_type`, `level`, `details`, `created_at` | System-wide audit & error logs |

### Security & RLS Enforcement
* RLS is enabled on all 10 tables (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`).
* A `SECURITY DEFINER` SQL helper `public.get_user_organization_id()` resolves `auth.uid()` to the user's `organization_id`, ensuring policies isolate reads and writes strictly to the caller's organization.
* Performance indexes (`idx_reports_org_date`, `idx_email_logs_org_sent`, `idx_activity_logs_org_created`, etc.) accelerate dashboard and audit queries.

---

## 10. System Architecture (3-Tier Cloud Topology)

```mermaid
flowchart TB
    subgraph Tier1["Tier 1: Presentation Layer (Vercel CDN)"]
        React["React 18 + TypeScript + Vite SPA"]
        UI["Tailwind CSS + Recharts + 3D Canvas Hero"]
        API_Client["Typed Fetch Client (VITE_API_URL + Bearer JWT)"]
        React --> UI
        React --> API_Client
    end

    subgraph Tier2["Tier 2: Application & AI Layer (Render Python 3.12.7)"]
        FastAPI["FastAPI REST API (11 Routers + /health)"]
        Security["JWT Auth & Role Guard (PyJWT + bcrypt)"]
        Services["Services: Report, Analytics, AI, Formatter, Email, Scheduler"]
        DAOs["DAO Layer (ReportDAO, EmailLogDAO, DatasetDAO, AuditDAO...)"]
        FastAPI --> Security --> Services --> DAOs
    end

    subgraph Tier3["Tier 3: Data Layer (Supabase Cloud / Local SQLite)"]
        SupaAuth["Supabase Auth (auth.users)"]
        Postgres["Supabase PostgreSQL (10 Tables + RLS)"]
        SQLite["Local SQLite Fallback (Offline / Dev Mode)"]
    end

    subgraph External["External Integrations (Server-Side Only)"]
        EmailAPI["Brevo HTTPS / Resend HTTPS / Gmail SMTP"]
        LLM["Configurable LLM (OpenAI / Gemini) or Rule-Based Fallback"]
    end

    API_Client -->|"HTTPS JSON / Binary Blob (CORS Protected)"| FastAPI
    DAOs -->|"Service Role Key"| Postgres
    Security -->|"Auth Admin / Password Check"| SupaAuth
    DAOs -.->|"When APP_STORAGE_MODE=local"| SQLite
    Services -->|"Server-Side API Keys"| EmailAPI
    Services -->|"Grounded Facts Only"| LLM
```

### Layer-Wise Responsibilities
1. **Tier 1 — Frontend (`frontend/`):** Renders the 11 operational pages, validates forms client-side, animates the landing hero with a 60fps 3D `<canvas>` prism (`RotatingPrismCanvas.tsx`), plots interactive Recharts visualizations (Bar, Radar, Scatter, Pie), and downloads binary report streams (`/api/reports/{id}/export`).
2. **Tier 2 — Backend (`backend/`):** Exposes REST endpoints under `/api/*`, executes Pandas/NumPy data profiling and statistical anomaly detection, enforces category-aware slicing and grouped aggregations, renders binary PDFs and Excel workbooks, runs APScheduler background cron jobs, and dispatches emails securely.
3. **Tier 3 — Database (`supabase/`):** Persists tenant workspaces, datasets, reports, schedules, email delivery statuses, and audit trails under PostgreSQL RLS policies, while `DatabaseConnection` abstracts queries identically across Supabase and local SQLite.

---

## 11. AI Intelligence & Multi-Sector Analytics

### 11.1 The 10 Grounded AI Capabilities
1. **Ask Your Data (`/api/ai/ask`):** Extracts category/entity filters directly from the user's question (e.g., `"from cohort B"` isolates `Cohort-B (Summer)` before ranking), executes deterministic Pandas aggregations/rankings, returns supporting evidence rows, and optionally polishes the narrative via LLM using only computed JSON facts.
2. **AI Executive Summary:** Generates concise briefings summarizing dataset size, quality score, KPIs, and top highlights.
3. **Anomaly Detection (`/api/ai/anomalies/{dataset_id}`):** Flags numeric values with Z-score `|Z| >= 2.0`, sharp negative student progress deltas (`<= -5.0`), and excessive sales discounts (`>= 30%`).
4. **Actionable Recommendations:** Produces High/Medium/Low priority interventions tied directly to entity IDs and measured metrics.
5. **Natural-Language Report Builder (`/api/ai/nl-builder`):** Translates plain-English requests into structured `title`, `report_type`, `format`, `group_by`, `selected_metrics`, and `filters`.
6. **Smart Chart Recommendations (`/api/ai/charts/{dataset_id}`):** Inspects column types and unique counts to suggest optimal Bar, Scatter, and Pie visualizations.
7. **Report Comparison (`/api/reports/compare`):** Calculates exact mean deltas and percentage changes between any two generated reports.
8. **Data Quality Assistant (`/api/ai/data-quality/{dataset_id}`):** Audits missing cells, duplicate rows, and IQR outliers, returning a 0–100% quality score and remediation steps.
9. **AI Email Assistant (`/api/ai/email-draft`):** Drafts tailored subject lines and structured message bodies in `executive`, `coaching`, `urgent`, or `friendly` tones.
10. **Industry-Specific Analytics (`/api/ai/insights/{dataset_id}`):** Automatically detects the dataset domain and computes sector-tailored KPIs and benchmarks.

### 11.2 Signature Demo & Multi-Sector Datasets (`sample_data/`)
* **AI Academy Student Performance Analytics (`ai_academy_students.csv`):** 40 synthetic students across Cohort-A (Spring) and Cohort-B (Summer) in 4 tracks (`Applied GenAI`, `Data Engineering`, `ML Systems`, `Full-Stack AI`), evaluating `attendance_pct`, `assessment_avg`, `technical_skill_score`, `python_score`, `sql_ml_score`, `assignment_completion_pct`, `project_score`, `initiative_score`, `communication_score`, `participation_score`, `improvement_delta`, `internship_readiness_score`, `readiness_tier`, `risk_status`, and `trainer_feedback`.
* **Enterprise Multi-Sector Datasets:** `sales_performance.csv` (60 B2B deals), `finance_ledger.csv` (48 monthly department budget vs. actual rows), `inventory_operations.csv` (45 SKUs across 3 warehouses), and `operations_sla.csv` (50 service-desk SLA tickets).

---

## 12. Automated Reporting, Scheduling & Email Delivery Pipeline

```mermaid
flowchart LR
    Trigger(["Manual Trigger / APScheduler Cron"]) --> Slice["Apply Search, Filters & Category Rules"]
    Slice --> Compute["Compute KPIs, Grouped Rollups, Anomalies & Recommendations"]
    Compute --> Format{"Output Format"}
    Format -->|PDF| PDF["ReportLab Landscape PDF (Header, Chart, Color-Coded Table, Footer)"]
    Format -->|Excel| XLSX["OpenPyXL 4-Sheet Workbook (Summary, Grouped Chart, Data, Stats)"]
    Format -->|CSV| CSV["UTF-8 Clean Tabular Export"]
    PDF & XLSX & CSV --> Dispatch{"Active Email Provider"}
    Dispatch -->|BREVO_API_KEY| Brevo["Brevo HTTPS API -> Any Recipient"]
    Dispatch -->|RESEND_API_KEY| Resend["Resend HTTPS API -> Verified Recipient/Domain"]
    Dispatch -->|SMTP_USER| SMTP["Gmail STARTTLS Port 587 (Local)"]
    Dispatch -->|None| Sandbox["Sandbox Simulated Log"]
    Brevo & Resend & SMTP & Sandbox --> Log["Persist EmailLog (Sent / Failed / Simulated) + 1-Click Retry"]
```

---

## 13. Testing, Verification & Quality Assurance

### 13.1 Backend Automated Test Suite (`backend/tests/test_api.py`)
Executed via `pytest backend\tests\test_api.py -v` (**7/7 test suites passed**):
1. `test_health_and_demo_auth`: Validates `/health`, demo JWT issuance, and `/api/auth/me`.
2. `test_overview_and_40_student_ai_academy_dataset`: Verifies 40-student dataset seeding, education KPIs, and at-risk student extraction.
3. `test_multi_sector_sample_imports_and_csv_upload`: Validates importing Sales, Finance, Inventory, Operations datasets plus custom CSV file upload and profiling.
4. `test_all_ai_features_on_ai_academy`: Verifies Ask Your Data (including verifying `"from cohort B"` returns strictly `Cohort-B` students), anomalies, recommendations, quality score, chart picks, and NL Report Builder.
5. `test_report_generation_exports_compare_and_email_retry`: Verifies PDF, Excel, and CSV binary exports, side-by-side report comparison deltas, AI email drafting, sending, and retry incrementing `retry_count`.
6. `test_schedules_templates_customers_activity_settings`: Verifies recurring schedule creation, immediate `run-now` execution, templates, stakeholders, audit logs, and integration settings.
7. `test_distinct_reports_by_category_and_group_by`: Verifies that `intervention` vs. `audit` categories and `warehouse` vs. `supplier` groupings produce distinct row slices, grouped summaries, and charted exports.

### 13.2 Frontend & Live End-to-End Verification
* **TypeScript & Vite Production Build:** `tsc && vite build` compiled cleanly with **0 errors**.
* **Live UI & Cloud Deployment Verification:** Verified Login/Demo authentication, Overview Dashboard (12 Recharts SVG charts), Ask Your Data, Report Builder blueprints, Report Preview Modal, and live Vercel + Render + Supabase + Brevo transactional email delivery.

---

## 14. Expected Outcomes & Real-World Impact

* **Time Savings:** Eliminates hours of repetitive spreadsheet preparation by automating ingestion, KPI calculation, chart generation, and distribution.
* **Early Risk Intervention:** Surfaces at-risk students, stockout-critical SKUs, overbudget departments, and SLA breaches automatically before deadlines are missed.
* **Executive Clarity:** Delivers standardized, color-coded, chart-backed PDF and Excel briefings tailored to each stakeholder group.
* **Complete Accountability:** Maintains full audit trails in `email_logs` and `activity_logs` with transparent error messages and instant retry recovery.

---

## 15. Future Enhancements

* **Scheduled Cloud Worker / Queue:** Offload long-running report batches to a dedicated worker queue (e.g., Celery/Redis) for high-volume enterprise tenants.
* **Live External Database Connectors:** Add read-only PostgreSQL/MySQL/Snowflake connection strings for automated scheduled pulls directly from external client databases.
* **Multi-Channel Notifications:** Extend `EmailService` notifications to Slack, Microsoft Teams webhooks, or SMS alerts for critical anomalies.
* **Custom Branded White-Labeling:** Allow each organization to upload custom company logos and accent palettes for PDF headers.

---

## 16. Conclusion

**ReportFlow** successfully transforms a single-user CLI reporting concept into a scalable, cloud-deployed, **3-tier AI-powered reporting and analytics platform**. By combining a clean React/TypeScript/Recharts interface (Tier 1), a modular Python FastAPI backend with grounded Pandas/NumPy analytics and multi-provider email/scheduling services (Tier 2), and Supabase PostgreSQL with Row Level Security (Tier 3), the platform solves genuine organizational reporting bottlenecks accurately, securely, and reliably across multiple industries.
