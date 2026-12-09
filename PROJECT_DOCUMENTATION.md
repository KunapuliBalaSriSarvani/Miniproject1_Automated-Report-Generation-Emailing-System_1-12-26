# MINI PROJECT DOCUMENTATION

## AI-POWERED AUTOMATED REPORT GENERATION, ANALYTICS & EMAILING SYSTEM

**A 3-Tier Cloud Web Application built on Python, SQL and React**

| Item | Details |
| :--- | :--- |
| **Architecture** | 3-Tier: React web frontend → Python FastAPI backend → Supabase PostgreSQL |
| **Frontend (Tier 1)** | React 18.3, TypeScript 5.7, Vite 6, Tailwind CSS 3.4, Recharts 2.15, Three.js / React Three Fiber, Framer Motion, GSAP ScrollTrigger |
| **Backend (Tier 2)** | Python 3.12.7 FastAPI, Pandas, NumPy, Scikit-Learn 1.6.1, ReportLab, python-docx, OpenPyXL, Pillow, APScheduler, OrgTTLCache |
| **Database (Tier 3)** | Supabase PostgreSQL & Auth with Row Level Security (`001_initial_schema.sql`, `002_add_docx_format.sql`); SQLite local fallback |
| **AI & Predictive Engine** | 10 grounded AI features (composable Query Planner + narrative synthesis) + Predictive Drivers, What-If Calculator & Smart Record Grouping |
| **Report Formats** | PDF, Microsoft Word (`.docx`), Excel (`.xlsx`) and CSV with embedded charts and narrative prose |
| **Email Delivery** | Brevo / Resend / Gmail SMTP with delivery tracking, retry and log deletion |
| **Cloud Deployment** | Vercel (frontend) · Render (backend) · Supabase (database) · SEO-ready (`robots.txt`, `sitemap.xml`, JSON-LD) |

---

## TABLE OF CONTENTS

1. Abstract
2. Introduction
   - 2.1 Background of the Domain
   - 2.2 Motivation for the Project
   - 2.3 Key Objectives
3. Problem Statement
   - 3.1 Proposed Solution
4. Scope of the Project
   - 4.1 Inclusions
   - 4.2 Exclusions
5. System Requirements
   - 5.1 Functional Requirements
   - 5.2 Non-Functional Requirements
   - 5.3 Software Environment
   - 5.4 Hardware Requirements
6. System Analysis
   - 6.1 Existing System
   - 6.2 Conventional 2-Tier Approach
   - 6.3 Proposed System (3-Tier)
   - 6.4 Why 3-Tier Instead of 2-Tier
   - 6.5 Advantages of the Proposed System
7. System Design
   - 7.1 Use Case Diagram
   - 7.2 ER Diagram
   - 7.3 Class Diagram
   - 7.4 Sequence Diagram
   - 7.5 Data Ingestion Flowchart
8. Database Design
   - 8.1 Core Entity Evolution
   - 8.2 Security and Performance
9. System Architecture
   - 9.1 3-Tier Cloud Topology
   - 9.2 Layer-wise Responsibilities
   - 9.3 Project Folder Structure
10. Module Description
    - 10.1 Frontend Pages
    - 10.2 Backend API Routers
11. AI Intelligence & Multi-Sector Analytics
    - 11.1 Grounding Principle
    - 11.2 The 10 AI Capabilities & Predictive Intelligence Suite
    - 11.3 Sample Datasets
12. Reporting, Scheduling & Email Pipeline
    - 12.1 Report Generation Flow
    - 12.2 Email Provider Selection
    - 12.3 Scheduling
13. Security Implementation
14. Deployment
    - 14.1 Running Locally
15. Testing & Verification
    - 15.1 Backend Automated Tests
    - 15.2 Frontend and End-to-End Verification
    - 15.3 Sample Test Cases
16. Results & Expected Outcomes
    - 16.1 Generated Report Outputs
17. Future Enhancements
18. Conclusion

---

## 1. Abstract

Organizations in education, sales, finance, inventory and service operations depend on accurate and timely reports. Preparing them by hand — exporting spreadsheets, repeating calculations, formatting charts and emailing attachments — is slow, error-prone and delays decisions.

A conventional approach to this problem is a 2-tier, command-line (CLI) Python & SQL tool that connects to a database, generates reports and emails them. This project goes further and is built and deployed as a **3-tier SaaS web application (ReportFlow)**:

- **Tier 1 – Presentation:** a responsive React + TypeScript + Vite single-page app styled with Tailwind CSS, featuring a warm-editorial Sign-In experience paired with a scroll-driven interactive **Three.js 3D Architecture Walkthrough** (`@react-three/fiber`, Framer Motion, GSAP ScrollTrigger), interactive Recharts dashboards, dataset exploration, a report builder, natural-language querying, business-friendly predictive forecasting & record grouping, and email delivery monitoring.
- **Tier 2 – Application & Intelligence:** a modular Python FastAPI backend that keeps the original DAO and Service design, and adds 10 grounded AI features (upgraded with a two-tier composable Query Planner), Scikit-Learn predictive modeling & K-Means/PCA segmentation, PDF / **Microsoft Word (`.docx`)** / Excel / CSV generation with embedded charts and narrative prose, APScheduler automation, GZip compression, `OrgTTLCache` performance caching, and multi-provider email delivery.
- **Tier 3 – Data & Security:** Supabase PostgreSQL with 10 normalized tables, Supabase Authentication and Row Level Security (RLS) for organization-level isolation, SQL column projections for fast 6,500+ row datasets, plus an automatic local SQLite fallback.

The system is demonstrated on an Enterprise Analytics & Ops demo workspace covering Education/Cohort performance (40 records) alongside sample datasets for Sales, Finance, Inventory and Operations — as well as arbitrary unseen user CSV uploads (tested up to 6,600+ rows). Every AI output is grounded in numbers computed by Pandas/NumPy/Scikit-Learn, so no metric is invented, and every action is audit-logged.

**Keywords:** Automated reporting, 3-tier architecture, FastAPI, React, Three.js, Supabase, Row Level Security, APScheduler, Microsoft Word export, predictive intelligence, grounded AI analytics, email automation.

---

## 2. Introduction

### 2.1 Background of the Domain

Data-driven decisions require converting raw operational records — student grades, real-estate pricing, sales pipelines, budgets, stock levels, service tickets — into structured summaries. Analysts and managers often spend hours every week filtering CSV/Excel files, writing formulas, pasting charts into PDF or Word documents and emailing attachments. Small mistakes in formulas, stale filters or forgotten recipients reduce trust in the reports.

### 2.2 Motivation for the Project

A 2-tier CLI design shows that Python and SQL can automate extraction, formatting and emailing. However, a CLI-only tool with a single database, no dashboards, a single user and no analytical insight is hard for non-technical teams to adopt. Meanwhile, generic classroom dashboards show only static quality scores or expose confusing technical ML jargon (`RMSE`, `PCA`, `RandomForest`) to finance or operations staff. The proposed system closes these gaps with a fast, browser-based, multi-tenant platform presenting intuitive business intelligence, What-If calculators, natural-language Q&A, multi-format PDF/Word/Excel/CSV reports, and tracked email delivery without touching a terminal.

### 2.3 Key Objectives

- **3-tier decoupled architecture:** strict separation of frontend, backend and database, with zero privileged credentials or plaintext demo passwords exposed in the browser UI.
- **Automated ingestion & high-speed profiling:** validate CSV/Excel uploads up to 15 MB, compute column statistics, detect quality issues, identify sector, and handle 6,500+ row datasets with column projection and server-side caching (`OrgTTLCache`).
- **Grounded AI & Predictive Intelligence:** 10 practical AI capabilities (including multi-clause natural-language querying across arbitrary unseen schemas) plus plain-English **Predictive Intelligence & Key Drivers**, **What-If Scenario Calculator**, and **Smart Audience & Record Grouping**.
- **Narrative & chart-rich multi-format reports:** branded landscape PDFs, editable **Microsoft Word (`.docx`)** briefs with embedded Pillow PNG charts, 4-sheet Excel workbooks with native charts, and clean CSV exports.
- **Reliable automated distribution:** daily/weekly/monthly schedules and tracked email delivery (`Sent` / `Failed` / `Pending` / `Simulated`) with one-click retry and log deletion.
- **Multi-tenant security & SEO discoverability:** JWT authentication, bcrypt / Supabase Auth, PostgreSQL Row Level Security, and search-engine metadata (`sitemap.xml`, `robots.txt`, JSON-LD).

---

## 3. Problem Statement

Organizations running recurring reporting workflows face five persistent problems:

| # | Problem | Impact |
| :--- | :--- | :--- |
| 1 | High manual effort & delay | Compiling spreadsheets and calculations takes hours per cycle, delaying action on at-risk students, low-stock items, or budget overruns. |
| 2 | Error-prone calculations | Copy-paste across tabs causes formula drift, duplicates, unnoticed missing values and inconsistent formatting. |
| 3 | Lack of actionable visibility | Static tables do not highlight outliers, outcome drivers, natural customer segments, or What-If scenarios. |
| 4 | Untracked distribution & rigid exports | Manual emailing lacks delivery logs, retry, and Word (`.docx`) editorial flexibility alongside PDF/Excel. |
| 5 | CLI-only or slow large-dataset UX | Command-line tools exclude business teams, while uncached multi-thousand-row datasets stall dashboards and trigger UI timeouts. |

### 3.1 Proposed Solution

The proposed system addresses these through one end-to-end, low-latency pipeline:
**Upload / Connect Data → Profile & Cache Schema → Analyze, Forecast & Query with Grounded AI → Build Narrative + Charted PDF / Word / Excel / CSV Reports → Schedule & Email with Retry and Deletion Controls.**

---

## 4. Scope of the Project

### 4.1 Inclusions

- Web application with 11 core workspace pages + scroll-interactive 3D landing/login page: **Overview Dashboard**, **Data Sources**, **Reports Library**, **Report Builder** (custom & natural-language), **AI Insights** (including Predictive Drivers, What-If Calculator & Smart Record Grouping), **Ask Your Data**, **Schedules**, **Email Delivery**, **Templates**, **Activity Logs**, and **Settings**.
- Authentication & multi-tenancy: registration, login, one-click Sandbox Demo Workspace (without printing raw passwords in UI), JWT sessions, roles (`admin`, `analyst`, `viewer`), and organization-scoped data via RLS.
- Data ingestion & profiling: `.csv`, `.xlsx`, `.xls` uploads up to 15 MB with schema profiling, missing-value/duplicate/IQR-outlier detection, search, filtering, sorting, and column-projected fast loading for 6,500+ row datasets.
- Built-in workspaces: 40-record Education/Cohort workspace (`Kiran Deshmukh` replacing legacy test records) plus Sales, Finance, Inventory, and Operations sample datasets, plus full support for unseen reviewer CSVs.
- Grounded AI + Predictive Engine: 10 AI capabilities (upgraded two-tier LLM JSON Query Planner + composable deterministic filter/groupby/ranking engine) + Scikit-Learn regression/classification benchmarking (`RandomForest` / `Ridge` / `LogisticRegression` surfaced with business-friendly labels), What-If forecasting, and K-Means/PCA audience grouping.
- Export engine: branded PDFs with charts and status colour-coding, **Microsoft Word (`.docx`)** briefs with narrative prose and embedded PNG charts, 4-tab Excel workbooks with native charts, and UTF-8 CSV.
- Scheduling & email: daily/weekly/monthly APScheduler jobs, "Run Now", Brevo / Resend / Gmail SMTP / Sandbox delivery, error diagnostics, retry, and delivery log deletion (with no hardcoded personal recipient default).
- Cloud deployment & SEO: configurations for Vercel, Render (`PYTHON_VERSION=3.12.7`), Netlify, Supabase (`001_initial_schema.sql`, `002_add_docx_format.sql`), `robots.txt`, `sitemap.xml`, and JSON-LD structured data.

### 4.2 Exclusions

- Direct write-back to external ERP/CRM systems.
- SMS / WhatsApp notifications (delivery is by email plus in-app audit logs).
- Real-time streaming ingestion (e.g., Kafka); data is uploaded or imported in batches.

---

## 5. System Requirements

### 5.1 Functional Requirements

| ID | Requirement | Description |
| :--- | :--- | :--- |
| **FR-1** | User & Organization Management | Register an organization, sign in securely, or launch the Sandbox Demo Workspace; admins manage stakeholders (`customers`) and settings without exposed UI passwords. |
| **FR-2** | Dataset Management | Upload CSV/Excel (including 6,500+ row files), import 5 built-in datasets, switch active workspace, search/filter/sort, and view column profiles rapidly via cached metadata projection. |
| **FR-3** | Report Builder & Templates | Configure reports manually (category, `group_by`, metrics, filters, format, focus question notes) or by plain-English prompt and reusable templates. |
| **FR-4** | Generation, Word Export & Comparison | Compute real metrics and written narrative sections, generate **PDF, Word (`.docx`), Excel, and CSV**, preview charts in-app, and compare metric deltas between two reports. |
| **FR-5** | Grounded AI & Predictive Intelligence | Ask multi-clause natural-language questions on unseen datasets, view Z-score anomalies, recommendations, data quality, AI email drafts, Predictive Key Drivers, What-If Calculator, and Smart Record Segments. |
| **FR-6** | Scheduling & Email Delivery | Create recurring schedules (`pdf`/`docx`/`excel`/`csv`), run on demand, dispatch attachments via Brevo/Resend/SMTP, inspect errors, retry failed dispatches, and delete logs. |
| **FR-7** | Audit & Error Logging | Persist key actions (`report_generated`, `report_exported`, `email_sent`, `email_failed`, `schedule_executed`, `dataset_uploaded`) in `activity_logs`. |

### 5.2 Non-Functional Requirements

| Attribute | How the system meets it |
| :--- | :--- |
| **Security** | bcrypt hashing / Supabase Auth; Bearer JWT on API endpoints; service-role, email, and AI keys isolated in backend environment variables; RLS on all 10 tables; no exposed demo passwords on login UI. |
| **Accuracy & AI Safety** | Zero fabricated figures and zero unsafe AI-generated SQL; all calculations and whitelisted JSON query plans execute deterministically in Pandas/NumPy/Scikit-Learn. |
| **Low Latency & Scalability** | Column projections omitting `rows_json` / `calculated_metrics` on list calls, server-side `OrgTTLCache` with auto-invalidation on writes, frontend in-memory GET caching, GZip compression, lazy-loaded 3D chunks, and 1,200-row deterministic sampling for 6,500+ row ML tasks. |
| **Reliability** | Graceful degradation: Supabase → SQLite (`APP_STORAGE_MODE=auto`), LLM → composable rule-based engine, live email → "Simulated" sandbox, defensive frontend stats normalization preventing `NaN%`. |
| **Maintainability** | Routers → Services → DAOs → Database adapter on the backend; Pages → Components → Context → cached typed API client on the frontend. |
| **Usability & Accessibility** | Plain business terminology for ML insights, responsive sidebar & mobile drawer, native `<dialog>` modals, `aria-sort` tables, `role="status"` toasts, scroll-linked 3D walkthrough below the editorial login fold. |

### 5.3 Software Environment

| Layer | Technology / Version | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18.3.1, TypeScript 5.7, Vite 6.0, `react-router-dom` 7.1 | SPA, lazy-split routing, type safety |
| **Styling, 3D & Motion** | Tailwind CSS 3.4, Recharts 2.15, Lucide React, Three.js 0.170, `@react-three/fiber` 8.17, Framer Motion 11.15, GSAP 3.12 | Theme, SVG charts, icons, interactive 3D architecture walkthrough |
| **Backend** | Python 3.12.7, FastAPI 0.115.6, Uvicorn 0.34, GZipMiddleware | REST API, ASGI server, OpenAPI docs, compressed payloads |
| **Analytics & ML** | Pandas 2.2.3, NumPy 2.2.1, Scikit-Learn 1.6.1, HTTPX 0.28.1 | Profiling, aggregation, regression/classification, K-Means/PCA, LLM calls |
| **Report Formatting** | ReportLab 4.2.5, **python-docx 1.1.2**, OpenPyXL 3.1.5, Pillow | PDF, editable Word (`.docx`) with PNG charts, and Excel generation |
| **Scheduling & Auth** | APScheduler 3.11, PyJWT 2.10.1, bcrypt 4.2.1 | Cron jobs, JWT, password hashing |
| **Database** | Supabase PostgreSQL (`supabase` 2.11) / SQLite | Cloud DB + RLS + Auth; offline fallback |
| **Email** | Brevo API, Resend API, Python `smtplib` | Transactional email with PDF/DOCX/XLSX/CSV attachments |
| **Testing** | Pytest 8.3.4, `tsc`, Vite build | 10 API integration & performance tests, static & bundle checks |

### 5.4 Hardware Requirements

- **Development:** any modern PC/laptop (4 GB+ RAM) with Python 3.12 and Node.js.
- **Production:** managed cloud services (Vercel CDN, Render web service, Supabase) — no dedicated hardware.
- **Client:** any modern WebGL-capable browser on desktop or mobile.

---

## 6. System Analysis

### 6.1 Existing System

Reports are commonly prepared with manual registers or Excel sheets, where data is entered, calculated, formatted and emailed by hand. Existing tools and basic classroom dashboards are often limited to static charts, lack predictive What-If exploration or natural-language accuracy on custom schemas, lack Microsoft Word outputs, and fail to optimize for thousands of rows.

### 6.2 Conventional 2-Tier Approach

In a 2-tier design, a CLI application containing the services and DAO classes talks directly to the database, typically with three tables — `Customers`, `Reports`, `EmailLog`. It has no GUI, no analytical or ML insight, a single database connection and no role-based security.

### 6.3 Proposed System (3-Tier)

| Capability | 2-Tier CLI Approach | Proposed (3-Tier Cloud Web Platform) |
| :--- | :--- | :--- |
| **User interface** | Command line only | 11-page responsive React web app + warm editorial login & scroll-driven Three.js 3D showcase |
| **Data sources** | Single static database | CSV/Excel upload (tested 6,600+ rows), auto profiling, 5 sector workspaces, fast cached views |
| **Analytics & ML** | Predefined SQL queries | Composable NLP/LLM Query Planner, Predictive Drivers, What-If Calculator, Smart Record Grouping |
| **Report exports** | Basic PDF / Excel / CSV | Branded PDFs with charts & narratives, **Word (`.docx`)** reports with PNG charts, 4-sheet Excel, CSV |
| **Architecture** | Monolithic CLI → DB | Vercel React → Render FastAPI (+ `OrgTTLCache`) → Supabase PostgreSQL |
| **Security & tenancy** | Env-var config, single tenant | Multi-organization, JWT, Supabase Auth, RLS, masked login demo handling |
| **Email delivery** | Single Gmail SMTP path | Brevo, Resend, Gmail SMTP, Sandbox + error details, retry, and log deletion |
| **Automation** | Basic interval script | Persistent APScheduler jobs with Run Now and history |
| **Database** | 3 tables | 10 normalized tables with indexes, format migrations (`002_add_docx_format.sql`), and RLS |

### 6.4 Why 3-Tier Instead of 2-Tier

- **Security:** in 2-tier, the client holds database credentials; in 3-tier, only the backend holds secrets and the browser receives a JWT.
- **Scalability:** each tier is deployed and scaled independently (CDN, web service, managed database).
- **Maintainability & Speed:** UI, business/ML logic, and persistence evolve behind a stable cached REST API.
- **Accessibility:** any non-technical employee or stakeholder can use dashboards, Word/PDF exports, and forecasts from a browser.

### 6.5 Advantages of the Proposed System

- Zero credential exposure — database, email, and AI keys never reach the browser bundle.
- High-speed handling of 6,500+ row datasets via column projections, server-side TTL caching, deterministic ML sampling, and frontend GET caching.
- Accessible to finance, operations, sales, and education teams without technical ML jargon.
- Transparent, verifiable answers — every Ask Your Data reply traces directly to filtered/grouped/ranked DataFrame evidence rows.
- Full accountability — every report, Word/PDF/Excel export, email, delete, and schedule run is audit-logged.

---

## 7. System Design

### 7.1 Use Case Diagram

| Actor | Use cases |
| :--- | :--- |
| **Organization Admin / Analyst** | Sign up / login / sandbox demo; upload & profile 6,500+ row CSVs; explore KPIs & predictive drivers; run What-If scenarios & smart segment grouping; Ask Your Data; build custom / NL reports; export PDF/Word/Excel/CSV & compare; manage schedules; send, retry & delete emails; manage stakeholders, templates & logs. |
| **Stakeholder / Viewer** | Login; explore KPIs & charts; view and export PDF/Word/Excel/CSV reports. |
| **APScheduler (system actor)** | Generate scheduled reports; dispatch scheduled email attachments. |

### 7.2 ER Diagram

All entities are scoped by `organizations`. The core `Customers`, `Reports`, and `EmailLog` entities extend into a 10-table multi-tenant design:

| Parent | Relationship | Child |
| :--- | :--- | :--- |
| `organizations` | `1 : N` | `user_profiles`, `customers`, `datasets`, `templates`, `reports`, `schedules`, `email_logs`, `ai_insights`, `activity_logs` |
| `datasets` | `1 : N` | `reports`, `schedules`, `ai_insights` |
| `templates` | `1 : N` | `reports` |
| `customers` | `1 : N` | `reports` (addressed to) |
| `reports` | `1 : N` | `email_logs` (distributed via) |
| `schedules` | `1 : N` | `email_logs` (triggers) |

### 7.3 Class Diagram

| Class | Layer | Key methods / responsibility |
| :--- | :--- | :--- |
| `DatabaseConnection` | Adapter | `connect`, `select` (with SQL column projection), `insert`, `update`, `delete` (auto-invalidating `OrgTTLCache`) over Supabase and SQLite |
| `OrgTTLCache` | Core Cache | Thread-safe `get`, `set`, `get_or_compute`, `invalidate_org` for instant overview, dataset, and ML retrieval |
| `BaseDAO` | DAO | `list_by_org`, `get_by_id`, `create`, `update_by_id`, `delete_by_id` (always org-scoped) |
| `ReportDAO`, `EmailLogDAO`, `DatasetDAO`, `ScheduleDAO`, `TemplateDAO`, `CustomerDAO`, `AIInsightDAO`, `AuditDAO` | DAO | `list_metadata_by_org` (omits `rows_json`), `list_metadata_reports` (omits `calculated_metrics`), `get_active_workspace`, cached `get_by_id`, `list_logs`, `AuditDAO.log` |
| `ReportService` | Service | `generate_report` (narrative + metrics), `export_report_bytes` |
| `AnalyticsService` | Service | Profiling, sector detection, KPIs, grouped summaries, statistics |
| `AIService` | Service | `_plan_query_with_llm`, `_execute_query_plan`, composable `ask_your_data`, `generate_narrative_sections`, `executive_summary`, `detect_anomalies`, `recommendations`, `nl_report_builder`, chart picks, `compare_reports`, data quality, `draft_email`, `industry_insights` |
| `MLService` | Service | `run_automl` (Adaptive Pattern / Linear Trend Forecaster & Multi-Factor / Probability Classifier), `predict_what_if`, `run_kmeans_segments` (Smart Record Grouping + 2D projection) |
| `FormatterService` | Service | `format_pdf`, `format_docx` (Word + Pillow PNG chart), `format_excel`, `format_csv` |
| `EmailService` | Service | `send_report_email`, `retry_email` (supports `pdf`, `docx`, `xlsx`, `csv` across Brevo/Resend/SMTP) |
| `SchedulerService` | Service | `start`, `register_job`, `execute_schedule`, compute next run |

### 7.4 Sequence Diagram

**Step-by-step generate, export & email flow:**

1. User configures a report (choosing `PDF`, `Word (.docx)`, `Excel`, or `CSV` plus optional focus question notes) and clicks **Generate Report** in the React UI.
2. UI sends `POST /api/reports/generate` with a Bearer JWT to FastAPI on Render.
3. Router validates the token and calls `ReportService.generate_report(org_id, dataset_id, config)`.
4. `ReportService` fetches dataset rows through `DatasetDAO` (hitting `OrgTTLCache` or Supabase/SQLite).
5. `AIService` / `AnalyticsService` compute KPIs, grouped summary, anomalies, correlation drivers, and narrative prose tailored to focus questions with Pandas.
6. The report and an audit entry are saved; `DatabaseConnection` invalidates stale org cache and returns the completed record to the UI.
7. User clicks **Export Word / PDF / Excel / CSV** or **Email Report** (`POST /api/emails/send`).
8. `EmailService` requests formatted bytes (`format_docx`, `format_pdf`, `format_excel`, or `format_csv`) from `FormatterService` (generating a crisp Pillow chart for `.docx` or ReportLab drawing for `.pdf`).
9. `EmailService` posts to Brevo/Resend over HTTPS or sends via SMTP STARTTLS.
10. Outcome (`Sent` / `Failed` / `Simulated`) is saved in `email_logs` and `activity_logs` and displayed on the Email Delivery page with 1-click Retry and Delete controls.

### 7.5 Data Ingestion Flowchart

`Upload CSV / Excel (up to 15 MB)` → `Valid file? (CSV/XLSX/XLS)` → `Parse with Pandas` → `Profile columns, missing values, duplicates, IQR outliers` → `Compute data quality score & detect sector` → `Persist to datasets table & refresh OrgTTLCache` → `Serve lightweight metadata list (without rows_json) across Dashboard, Ask Data, Insights & Builder`.

---

## 8. Database Design

Defined in `supabase/migrations/001_initial_schema.sql`, `supabase/migrations/002_add_docx_format.sql`, and seeded by `supabase/seed.sql`. Contains 10 normalized tables with UUID primary keys and Row Level Security.

| # | Table | Key columns | Purpose |
| :--- | :--- | :--- | :--- |
| 1 | `organizations` | `id`, `name`, `slug` (unique), `industry`, `settings` (`jsonb`) | Multi-tenant workspace root |
| 2 | `user_profiles` | `id → auth.users`, `organization_id`, `full_name`, `email` (unique), `role` | Users and role checks |
| 3 | `customers` | `organization_id`, `name`, `email`, `phone_number`, `department`, `role_title` | Stakeholder directory |
| 4 | `datasets` | `organization_id`, `sector`, `source_type`, `columns_schema`, `profile_summary`, `data_quality_score`, `rows_json`, `is_active_workspace` | Uploaded and sample datasets |
| 5 | `templates` | `organization_id`, `name`, `sector`, `report_type`, `default_format` (`pdf`/`docx`/`excel`/`csv`), `config`, `is_system` | Reusable report configurations |
| 6 | `reports` | `organization_id`, `dataset_id`, `template_id`, `customer_id`, `title`, `report_type`, `format` (`pdf`/`docx`/`excel`/`csv`), `calculated_metrics`, `ai_summary`, `row_count` | Generated reports |
| 7 | `schedules` | `organization_id`, `dataset_id`, `frequency`, `run_time`, `day_of_week`, `day_of_month`, `recipients`, `is_active`, `last_run_at`, `next_run_at` | Daily / weekly / monthly automation |
| 8 | `email_logs` | `organization_id`, `report_id`, `schedule_id`, `sent_to`, `subject`, `attachment_format`, `status`, `provider`, `provider_message_id`, `error_message`, `retry_count` | Email audit trail |
| 9 | `ai_insights` | `organization_id`, `dataset_id`, `insight_type`, `content`, `engine_mode`, `model_name`, `severity` | Persisted AI Q&A and diagnostics |
| 10 | `activity_logs` | `organization_id`, `user_id`, `action`, `resource_type`, `level`, `details`, `created_at` | System-wide audit and error log |

### 8.1 Core Entity Evolution

| Core entity | New table | Enhancements |
| :--- | :--- | :--- |
| `Customers` | `customers` | Organization scope, department, role title |
| `Reports` | `reports` | Links to dataset & template, Word/PDF/Excel/CSV support, narrative prose & AI summary |
| `EmailLog` | `email_logs` | Provider, message ID, error message, retry count, delete action, schedule link |

### 8.2 Security and Performance

- RLS enabled on all 10 tables (`ALTER TABLE … ENABLE ROW LEVEL SECURITY`) using `SECURITY DEFINER` function `public.get_user_organization_id()`.
- `002_add_docx_format.sql` updates `CHECK` constraints on `templates`, `reports`, and `schedules` to permit `'docx'`.
- Database indexes plus selective SQL column projection (`list_metadata_by_org`, `list_metadata_reports`) prevent pulling megabytes of `rows_json` during overview and listing operations.

---

## 9. System Architecture

### 9.1 3-Tier Cloud Topology

Users in Browser → **Tier 1 (Vercel React + Three.js + Recharts)** → HTTPS/JSON (GZip + JWT) → **Tier 2 (Render FastAPI + `OrgTTLCache` + Pandas/Scikit-Learn + `python-docx`/ReportLab + APScheduler)** → **Tier 3 (Supabase PostgreSQL RLS / Local SQLite Fallback)** & External Providers (Brevo/Resend/SMTP, Optional LLM API).

### 9.2 Layer-wise Responsibilities

- **Tier 1 — Frontend (`frontend/`):** Renders 11 workspace pages plus the editorial Sign-In & below-the-fold interactive Three.js 3D walkthrough, protects routes via `AuthContext`, deduplicates/caches API `GET` reads (`api.ts`), renders Recharts SVG visualizations, and downloads PDF/DOCX/XLSX/CSV streams.
- **Tier 2 — Backend (`backend/`):** Exposes REST endpoints under `/api/*`, executes Pandas/NumPy profiling & composable Q&A, fits Scikit-Learn forecasts/segments with deterministic large-dataset sampling (`1,200` rows max), generates `.pdf`/`.docx`/`.xlsx`/`.csv` bytes, manages APScheduler cron runs, and dispatches emails.
- **Tier 3 — Database (`supabase/`):** Persists multi-tenant workspaces, datasets, reports, schedules, email logs, and activity trails under RLS; `DatabaseConnection` abstracts identical operations across Supabase and SQLite and clears org cache on mutations.

### 9.3 Project Folder Structure

```text
project-root/
├── backend/
│   ├── app/
│   │   ├── core/        cache.py, config.py, database.py, security.py
│   │   ├── dao/         base_dao.py, daos.py
│   │   ├── routers/     auth, dashboard, datasets, reports, ai, schedules,
│   │   │                emails, templates, customers, activity, settings
│   │   ├── schemas/     models.py (Pydantic)
│   │   ├── services/    report, analytics, ai, ml_service, formatter, email,
│   │   │                scheduler, seed
│   │   └── main.py      FastAPI entry point + GZip + /health
│   ├── tests/test_api.py
│   ├── Dockerfile, requirements.txt, .python-version
├── frontend/
│   ├── public/          robots.txt, sitemap.xml
│   ├── src/pages/       11 workspace pages + LoginPage
│   ├── src/components/  layout/AppShell, landing/ReportFlow3DWorld, ui/*
│   ├── src/context/     AuthContext.tsx
│   ├── src/lib/         api.ts, sectorPrompts.ts, utils.ts
│   └── index.html, vercel.json, vite.config.ts, tailwind.config.js
├── supabase/migrations/ 001_initial_schema.sql, 002_add_docx_format.sql, seed.sql
├── sample_data/         5 sector CSV datasets
└── render.yaml, netlify.toml, README.md
```

---

## 10. Module Description

### 10.1 Frontend Pages

| Page | Route | Function |
| :--- | :--- | :--- |
| **Login & 3D Walkthrough** | `/login` | Warm-editorial Sign-In / Registration / Sandbox Demo above the fold + light-theme 6-stage Three.js 3D pipeline on scroll |
| **Overview Dashboard** | `/` | KPI cards, interactive Recharts visuals, anomaly alerts, recent reports, and Predictive Drivers snapshot |
| **Data Sources** | `/data-sources` | Upload CSV/Excel (6,500+ rows supported), import samples, profile, search, filter, sort |
| **Reports Library** | `/reports` | List, preview narrative + charts, export **PDF / Word / Excel / CSV**, compare periods, email, delete |
| **Report Builder** | `/report-builder` | Manual and natural-language report configuration with **Word (`.docx`)** & PDF/Excel/CSV support |
| **AI Insights** | `/ai-insights` | Predictive Intelligence & Key Drivers, What-If Scenario Calculator, Smart Audience Grouping, anomalies, recommendations, quality, chart picks |
| **Ask Your Data** | `/ask-data` | Composable plain-English Q&A on any dataset with verified answers & evidence tables |
| **Schedules** | `/schedules` | Create, toggle, and run daily/weekly/monthly schedules (`pdf`, `docx`, `excel`, `csv`) |
| **Email Delivery** | `/email-delivery` | Delivery log (`Sent`/`Failed`/`Simulated`) with errors, 1-click retry, and delete |
| **Templates** | `/templates` | Reusable report blueprints with customizable default format |
| **Activity Logs** | `/activity-logs` | Audit trail of all workspace actions |
| **Settings** | `/settings` | Organization, stakeholders directory, and integration status |

### 10.2 Backend API Routers

| Router | Main endpoints |
| :--- | :--- |
| `auth` | `register`, `login`, `demo login`, `/api/auth/me` |
| `dashboard` | `GET /api/dashboard/overview` (cached KPIs, active dataset metadata, chart data) |
| `datasets` | `upload`, `list` (metadata only), `sample import`, `activate workspace`, fast cached preview `/{id}` |
| `reports` | `GET /api/reports`, `POST /generate`, `POST /compare`, `GET /{id}`, `GET /{id}/export?format=pdf|docx|excel|csv`, `DELETE /{id}` |
| `ai` | `POST /ask`, `POST /automl`, `POST /predict`, `POST /clusters`, `GET /insights/{id}`, `/anomalies/{id}`, `/data-quality/{id}`, `/charts/{id}`, `POST /nl-builder`, `POST /email-draft`, `GET /history` |
| `schedules` | CRUD and `run-now` |
| `emails` | `send`, `retry`, `DELETE /api/emails/{log_id}` |
| `templates`, `customers`, `activity`, `settings` | Organization resource management endpoints |
| `/health` | System status, database mode, AI mode, active email provider |

---

## 11. AI Intelligence & Multi-Sector Analytics

### 11.1 Grounding Principle

All metrics are calculated first by Pandas, NumPy, and Scikit-Learn (`MLService`). An optional LLM (`AI_API_KEY`) only emits a strictly whitelisted JSON Query Plan (verified against actual column names with zero SQL/code execution) or writes narrative summaries directly from verified computed JSON facts. Without an LLM key, the deterministic rule-based engine resolves queries accurately and marks every response clearly.

### 11.2 The 10 AI Capabilities & Predictive Intelligence Suite

| # | Feature | What it does |
| :--- | :--- | :--- |
| 1 | **Ask Your Data (Composable Q&A)** | Resolves simultaneous filters (`>=`, `<=`, `between`, categorical slices), `groupby`, aggregations (`mean`, `median`, `sum`, `count`, `std`), paired superlatives (`highest discount or lowest margin`), `top N` rankings, ratios, and Pearson correlations across arbitrary unseen CSVs. |
| 2 | **Executive Summary & Prose Narratives** | Generates multi-paragraph written executive briefings covering dataset scope, user question focus, metric distributions, feature drivers, and segment leaders. |
| 3 | **Anomaly Detection** | Flags `|Z| >= 2.0`, momentum drops `<= -5.0`, and high-discount outliers `>= 30%`. |
| 4 | **Actionable Recommendations** | High/Medium/Low priority actions tied to entity IDs, thresholds, and expected impact. |
| 5 | **NL Report Builder** | Converts plain-English requests into structured title, type, format, `group_by`, metrics, and filters. |
| 6 | **Smart Chart Recommendations** | Suggests bar, scatter, and pie visualizations tailored to column types and cardinality. |
| 7 | **Report Comparison** | Exact mean deltas and percentage changes across common metrics between two reports. |
| 8 | **Data Quality Assistant** | Audits missing cells, duplicates, IQR outliers, 0–100% score, and remediation actions. |
| 9 | **AI Email Assistant** | Drafts executive, coaching, urgent, or friendly subject lines and email bodies from computed findings. |
| 10 | **Industry-Specific Analytics** | Auto-detects domain/sector and computes domain KPIs, breakdowns, and risk lists. |
| 11 | **Predictive Intelligence & Key Drivers** | Automatically detects numeric regression targets vs. categorical classification targets (`Adaptive Pattern Forecaster` vs. `Linear Trend Forecaster` / `Multi-Factor Classifier` vs. `Probability Trend Model`), ranks outcome driver percentages, and uses `1,200`-row sampling for speed on 6,500+ row CSVs. |
| 12 | **What-If Scenario Calculator** | Generates custom slider/dropdown fields per dataset schema so any business user can simulate outcomes instantaneously. |
| 13 | **Smart Audience & Record Grouping** | Runs standardized clustering + 2D pattern projection (`2–5` selectable business segments) summarizing each group's size, share, and signature metrics without technical jargon. |

### 11.3 Sample Datasets

| Dataset | File | Records | Highlights |
| :--- | :--- | :--- | :--- |
| **Education & Cohort Performance** | `ai_academy_students.csv` | 40 | 2 cohorts (`Cohort-A`, `Cohort-B`), 4 tracks, attendance, skills, readiness tiers, risk status (`Kiran Deshmukh` updated test record) |
| **Sales Performance** | `sales_performance.csv` | 60 | Regional B2B deals, discounts, revenue, profit margins |
| **Finance Ledger** | `finance_ledger.csv` | 48 | Monthly department budgets vs. actual spend, variance % |
| **Inventory Operations** | `inventory_operations.csv` | 45 | Hardware SKUs across 3 warehouses, stockout risk, supplier defects |
| **Operations SLA** | `operations_sla.csv` | 50 | Service-desk tickets, response mins, resolution hours, CSAT |

---

## 12. Reporting, Scheduling & Email Pipeline

### 12.1 Report Generation Flow

1. **Trigger:** manual generation or APScheduler cron job.
2. **Slice:** apply search query, categorical/numeric filters, and report category slicing.
3. **Compute:** calculate KPIs, grouped roll-ups, correlations, anomalies, recommendations, and prose narrative sections.
4. **Format:** generate landscape **PDF** (ReportLab chart + table + footer), editable **Microsoft Word (`.docx`)** (`python-docx` + embedded Pillow bar chart PNG + narrative + KPI strip + color-coded table), 4-sheet **Excel** (`OpenPyXL` + native BarChart), or UTF-8 **CSV**.
5. **Dispatch:** send through configured email provider with attachment.
6. **Log & Manage:** persist `Sent` / `Failed` / `Simulated` status in `email_logs` with 1-click **Retry** and **Delete**.

### 12.2 Email Provider Selection

| Configured key | Provider | Notes |
| :--- | :--- | :--- |
| `BREVO_API_KEY` | Brevo HTTPS API | Any recipient; active in live cloud deployment |
| `RESEND_API_KEY` | Resend HTTPS API | Verified recipient/domain |
| `SMTP_USER` | Gmail SMTP (STARTTLS, port 587) | Local / custom SMTP |
| None | Sandbox | Logged as `Simulated`, no live email sent |

### 12.3 Scheduling

`SchedulerService` loads active schedules at startup and registers APScheduler jobs for `daily`, `weekly`, or `monthly` execution at a configured UTC time, supporting `pdf`, `docx`, `excel`, and `csv` attachments plus immediate **Run Now** triggers.

---

## 13. Security Implementation

- **Authentication:** JWT Bearer tokens (`PyJWT`); passwords hashed with `bcrypt` or managed via Supabase Auth; zero plaintext demo credentials printed in the UI.
- **Authorization:** role attributes (`admin` / `analyst` / `viewer`) and strict `organization_id` scoping on every DAO call.
- **Database Isolation:** PostgreSQL Row Level Security policies on all 10 tables.
- **Secret Management:** Supabase service-role, Brevo, Resend, and AI keys kept strictly in backend environment variables; frontend communicates solely through `VITE_API_URL`.
- **Safe AI:** strictly whitelisted Pandas execution; zero dynamically generated SQL or `eval`.

---

## 14. Deployment

| Component | Platform | Configuration |
| :--- | :--- | :--- |
| **Frontend** | Vercel | `frontend/vercel.json` (SPA rewrites); `VITE_API_URL`; `index.html` SEO + `sitemap.xml` + `robots.txt` |
| **Backend** | Render web service | `render.yaml`: `rootDir: backend`, `uvicorn app.main:app`, health check `/health`, `PYTHON_VERSION=3.12.7` |
| **Container (optional)** | Docker | `backend/Dockerfile` |
| **Database & Auth** | Supabase | `migrations/001_initial_schema.sql`, `002_add_docx_format.sql`, `seed.sql` |
| **Email** | Brevo / Resend / Gmail | Configured via Render environment variables |

### 14.1 Running Locally

```powershell
# Terminal 1 – Backend
python -m venv backend\.venv
.\backend\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
cd backend
uvicorn app.main:app --reload --port 8000

# Terminal 2 – Frontend
cd frontend
npm install
npm run dev        # http://localhost:5173
```

---

## 15. Testing & Verification

### 15.1 Backend Automated Tests

Run with `pytest backend/tests/test_api.py -v` — **10 of 10 test suites passed (`52.60s`)**.

| # | Test | Verifies |
| :--- | :--- | :--- |
| 1 | `test_health_and_demo_auth` | `/health`, demo JWT issuance, `/api/auth/me` |
| 2 | `test_overview_and_40_student_ai_academy_dataset` | 40-record seeding, education KPIs, at-risk extraction |
| 3 | `test_multi_sector_sample_imports_and_csv_upload` | Sector imports, CSV upload and schema profiling |
| 4 | `test_all_ai_features_on_ai_academy` | Ask Your Data (cohort-B filter), anomalies, recommendations, quality, charts, NL builder |
| 5 | `test_report_generation_exports_compare_and_email_retry` | PDF/Excel/CSV export, comparison, AI draft, send, `retry_count` increment, email log delete |
| 6 | `test_schedules_templates_customers_activity_settings` | Schedules, run-now, templates, stakeholders, logs, settings |
| 7 | `test_distinct_reports_by_category_and_group_by` | Category slicing & charted exports |
| 8 | `test_house_prices_correlation_qa_and_narrative_report` | Unseen real-estate CSV Pearson correlation Q&A and narrative report prose generation |
| 9 | `test_word_docx_export_automl_whatif_kmeans_and_composable_qa` | Valid Word `.docx` binary generation + email attachment, predictive forecasting, What-If prediction, 2D record grouping, and multi-clause Q&A |
| 10 | `test_top_performers_filtered_cohort_and_large_6500_row_speed` | Cohort-A ranked top performers accuracy + 6,600-row upload, preview, forecast & segmentation speed benchmark |

### 15.2 Frontend and End-to-End Verification

- `tsc && vite build` compiled cleanly with **0 TypeScript errors** (`22.39s`), properly code-splitting `ReportFlow3DWorld` into its own lazy bundle.
- Verified end-to-end flows across `Login` (+ scroll-driven Three.js 3D architecture walkthrough), `Dashboard`, `Ask Your Data` (25-question sector audit + 9-case edge-case verification), `AI Insights` (predictive forecasts, What-If Calculator, Smart Record Grouping with zero `NaN%`), `Report Builder` (`PDF`/`Word`/`Excel`/`CSV`), `Schedules`, and `Email Delivery` (`Sent` / `Retry` / `Delete`).

### 15.3 Sample Test Cases

| ID | Scenario | Expected result | Status |
| :--- | :--- | :--- | :--- |
| **TC-01** | Sandbox workspace login | JWT issued, dashboard loads active records rapidly | Pass |
| **TC-02** | Upload a 6,600-row CSV | Profiled with quality score; preview & predictive models load without timeout | Pass |
| **TC-03** | Ask `"top performers by internship readiness from cohort B"` | Returns top 10 Cohort-B records sorted descending (not 1-row groupby) | Pass |
| **TC-04** | Export report as Microsoft Word (`.docx`) | Valid `.docx` archive with narrative prose, KPI table, and embedded PNG chart | Pass |
| **TC-05** | Run What-If Scenario Calculator & Grouping | Displays real numeric prediction / probabilities and segment breakdowns (no `NaN%`) | Pass |
| **TC-06** | Send, retry & delete email log | `Sent`/`Simulated` logged, retry increments `retry_count`, delete removes record | Pass |
| **TC-07** | Run recurring schedule now | Report generated and `schedule_executed` logged | Pass |

---

## 16. Results & Expected Outcomes

- **Significant time savings & speed:** ingestion, KPI calculation, narrative writing, charting, formatting, and emailing run end-to-end cleanly even on 6,500+ row datasets.
- **Decision accuracy:** multi-clause natural-language querying, risk detection, paired superlatives, and business-friendly outcome drivers surface critical findings reliably on any sector spreadsheet.
- **Document versatility:** teams can export executive read-only **PDFs**, editable stakeholder-ready **Microsoft Word (`.docx`)** briefs, multi-tab **Excel** workbooks, or **CSV** tables.
- **Accountability & Security:** full trails in `email_logs` and `activity_logs` paired with RLS multi-tenancy and credential isolation.

### 16.1 Generated Report Outputs

The system generates structured landscape PDFs, editable Microsoft Word (`.docx`) briefs with embedded chart images, 4-tab styled Excel workbooks, and clean UTF-8 CSV files tailored to cohort reviews, real-estate driver analyses, stock-out alerts, budget variance audits, and weekly executive digests.

---

## 17. Future Enhancements

- Background worker queue (e.g., Celery/Redis) for massive multi-hundred-thousand-row batch exports.
- Live database connectors for external PostgreSQL, MySQL, and Snowflake warehouses.
- Multi-channel webhook alerts via Slack or Microsoft Teams for critical statistical anomalies.
- Self-serve custom white-label organization branding (logos and colour palettes in PDF & Word headers).

---

## 18. Conclusion

**ReportFlow** transforms a 2-tier CLI reporting prototype into a fast, deployed, 3-tier AI-assisted analytics and automated reporting SaaS platform. Pairing a React/TypeScript/Recharts/Three.js frontend with a modular FastAPI backend featuring composable grounded Q&A, business-friendly predictive forecasting & record grouping, PDF/Word/Excel/CSV formatting, APScheduler cron automation, and Supabase PostgreSQL RLS delivers executive-grade speed, accuracy, and versatility across any industry sector.
