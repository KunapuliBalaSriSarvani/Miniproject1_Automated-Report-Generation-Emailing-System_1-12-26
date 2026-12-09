"""
Seed Service: Initializes the demo organization, demo admin user,
stakeholders, templates, and loads the 40-student AI Academy signature workspace
plus multi-sector sample datasets.
"""
import os
from typing import Any, Dict

from app.core.database import get_db
from app.core.security import hash_password
from app.dao.daos import AuditDAO, CustomerDAO, DatasetDAO, ScheduleDAO, TemplateDAO
from app.services.analytics_service import dataframe_to_records, parse_tabular_file, profile_dataframe
from app.services.report_service import ReportService
from app.services.scheduler_service import compute_next_run_iso

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
SAMPLE_DIR = os.path.join(PROJECT_ROOT, "sample_data")

SAMPLE_CATALOG = {
    "ai_academy": {
        "file": "ai_academy_students.csv",
        "name": "AI Academy Student Performance Analytics (40 Students)",
        "description": "Signature multi-cohort student analytics covering attendance, assessments, Python/SQL/ML skills, projects, initiative, communication, and internship readiness.",
        "sector": "education",
    },
    "sales": {
        "file": "sales_performance.csv",
        "name": "Enterprise B2B Sales Pipeline & Margins",
        "description": "60 regional B2B deals across products, discount bands, deal stages, and profit margins.",
        "sector": "sales",
    },
    "finance": {
        "file": "finance_ledger.csv",
        "name": "Department Budget vs Actual Spend Ledger",
        "description": "48 monthly department budget allocations, actual spend, variance %, and revenue attribution.",
        "sector": "finance",
    },
    "inventory": {
        "file": "inventory_operations.csv",
        "name": "Multi-Warehouse Inventory & Stockout Risk",
        "description": "45 hardware SKUs across 3 warehouses tracking stock on hand, reorder thresholds, and supplier defect rates.",
        "sector": "inventory",
    },
    "operations": {
        "file": "operations_sla.csv",
        "name": "Service Operations SLA & CSAT Tracker",
        "description": "50 operational service tickets measuring response time, resolution hours, SLA compliance, and CSAT.",
        "sector": "operations",
    },
}

DEMO_ORG_ID = "11111111-1111-1111-1111-111111111111"
DEMO_USER_ID = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"


def ensure_initial_seed() -> None:
    db = get_db()

    # 1. Organization
    org = db.select_one("organizations", {"id": DEMO_ORG_ID})
    if not org:
        db.insert(
            "organizations",
            {
                "id": DEMO_ORG_ID,
                "name": "Enterprise Analytics & Ops",
                "slug": "ai-academy-ops",
                "industry": "education",
                "settings": {
                    "brand_name": "ReportFlow",
                    "default_sender": "reports@reportflow.app",
                    "timezone": "Asia/Kolkata",
                },
            },
        )
    elif org.get("name") == "AI Academy & Enterprise Ops":
        try:
            db.update("organizations", {"id": DEMO_ORG_ID}, {"name": "Enterprise Analytics & Ops"})
        except Exception:
            pass

    # 2. Demo user (works in both Local SQLite and Supabase Auth modes)
    existing_user = db.select_one("user_profiles", {"email": "demo@reportflow.app"})
    if not existing_user:
        if db.mode == "local":
            db.insert(
                "user_profiles",
                {
                    "id": DEMO_USER_ID,
                    "organization_id": DEMO_ORG_ID,
                    "full_name": "Sarvani Admin",
                    "email": "demo@reportflow.app",
                    "password_hash": hash_password("ReportFlow2026!"),
                    "role": "admin",
                },
            )
        else:
            try:
                assert db._supabase is not None
                supa_uid = None
                try:
                    created = db._supabase.auth.admin.create_user(
                        {
                            "email": "demo@reportflow.app",
                            "password": "ReportFlow2026!",
                            "email_confirm": True,
                        }
                    )
                    supa_uid = str(created.user.id)
                except Exception:
                    users_resp = db._supabase.auth.admin.list_users()
                    for u in users_resp:
                        if getattr(u, "email", "") == "demo@reportflow.app":
                            supa_uid = str(u.id)
                            break
                if supa_uid:
                    db.insert(
                        "user_profiles",
                        {
                            "id": supa_uid,
                            "organization_id": DEMO_ORG_ID,
                            "full_name": "Sarvani Admin",
                            "email": "demo@reportflow.app",
                            "role": "admin",
                        },
                    )
            except Exception:
                pass

    # 3. Customers / Stakeholders
    customer_dao = CustomerDAO(db)
    if not customer_dao.list_by_org(DEMO_ORG_ID, limit=1):
        for cid, name, email, phone, dept, role in [
            ("22222222-2222-2222-2222-222222222201", "Karunakar Eede", "karunakar.eede@aiacademy.edu", "+91-98480-11223", "Academic Leadership", "Program Guide & Director"),
            ("22222222-2222-2222-2222-222222222202", "Dr. Kavita Rao", "kavita.rao@aiacademy.edu", "+91-98480-33445", "Placement Cell", "Head of Internships"),
            ("22222222-2222-2222-2222-222222222203", "Arvind Mehta", "arvind.mehta@enterprise.io", "+91-98480-55667", "Revenue Operations", "VP of Sales"),
            ("22222222-2222-2222-2222-222222222204", "Meenakshi Iyer", "meenakshi.iyer@enterprise.io", "+91-98480-77889", "Finance & Risk", "Financial Controller"),
        ]:
            customer_dao.create(
                {
                    "id": cid,
                    "organization_id": DEMO_ORG_ID,
                    "name": name,
                    "email": email,
                    "phone_number": phone,
                    "department": dept,
                    "role_title": role,
                    "is_active": True,
                }
            )

    # 4. Templates
    template_dao = TemplateDAO(db)
    if not template_dao.list_by_org(DEMO_ORG_ID, limit=1):
        templates = [
            (
                "33333333-3333-3333-3333-333333333301",
                "AI Academy Cohort & Internship Readiness Brief",
                "Comprehensive cohort performance, at-risk alerts, technical skill breakdown, and internship readiness tiers.",
                "education",
                "performance",
                "pdf",
                {"selected_metrics": ["attendance_pct", "assessment_avg", "technical_skill_score", "project_score", "internship_readiness_score"], "group_by": "cohort"},
            ),
            (
                "33333333-3333-3333-3333-333333333302",
                "At-Risk Student Early Intervention Report",
                "Focused watchlist for students needing attendance or lab remediation.",
                "education",
                "intervention",
                "excel",
                {"selected_metrics": ["attendance_pct", "assignment_completion_pct", "internship_readiness_score", "improvement_delta"], "filters": {"risk_status": {"op": "in", "value": ["At Risk", "Watchlist"]}}, "group_by": "track"},
            ),
            (
                "33333333-3333-3333-3333-333333333303",
                "Executive Revenue & Margin Summary",
                "Regional revenue, product mix, discount anomalies, and profit margin KPIs.",
                "sales",
                "sales",
                "pdf",
                {"selected_metrics": ["revenue_usd", "units_sold", "profit_margin_pct", "discount_pct"], "group_by": "region"},
            ),
            (
                "33333333-3333-3333-3333-333333333304",
                "Department Budget Variance & Spend Audit",
                "Monthly actual vs budget variance analysis flagging overbudget departments.",
                "finance",
                "finance",
                "excel",
                {"selected_metrics": ["budget_usd", "actual_spend_usd", "variance_usd", "variance_pct"], "group_by": "department"},
            ),
            (
                "33333333-3333-3333-3333-333333333305",
                "Warehouse Stockout & Reorder Alert",
                "Inventory health highlighting critical low SKUs and lead times.",
                "inventory",
                "inventory",
                "csv",
                {"selected_metrics": ["stock_on_hand", "reorder_point", "monthly_demand", "defect_rate_pct"], "group_by": "warehouse"},
            ),
            (
                "33333333-3333-3333-3333-333333333306",
                "Operations SLA & Escalation Digest",
                "Service desk SLA compliance rates, average resolution hours, and CSAT tracking.",
                "operations",
                "operations",
                "pdf",
                {"selected_metrics": ["response_time_mins", "resolution_hours", "csat_score"], "group_by": "team"},
            ),
        ]
        for tid, name, desc, sector, rtype, fmt, cfg in templates:
            template_dao.create(
                {
                    "id": tid,
                    "organization_id": DEMO_ORG_ID,
                    "name": name,
                    "description": desc,
                    "sector": sector,
                    "report_type": rtype,
                    "default_format": fmt,
                    "config": cfg,
                    "is_system": True,
                }
            )

    # 5. Signature AI Academy Dataset + Initial Report + Initial Schedule
    dataset_dao = DatasetDAO(db)
    existing_datasets = dataset_dao.list_by_org(DEMO_ORG_ID, limit=1)
    if not existing_datasets:
        ds = import_sample_into_org("ai_academy", DEMO_ORG_ID, DEMO_USER_ID if db.mode == "local" else None, make_active=True)

        # Generate initial signature report
        report_svc = ReportService()
        rep = report_svc.generate_report(
            organization_id=DEMO_ORG_ID,
            dataset_id=ds["id"],
            title="AI Academy Cohort A & B — Internship Readiness Report",
            report_type="performance",
            fmt="pdf",
            customer_id="22222222-2222-2222-2222-222222222201",
            created_by=DEMO_USER_ID if db.mode == "local" else None,
            group_by="track",
            include_ai_summary=True,
        )

        # Seed a default schedule
        sched_dao = ScheduleDAO(db)
        sched_dao.create(
            {
                "organization_id": DEMO_ORG_ID,
                "dataset_id": ds["id"],
                "template_id": "33333333-3333-3333-3333-333333333301",
                "name": "Weekly AI Academy Mentor Digest",
                "report_title": "Weekly AI Academy Cohort & At-Risk Digest",
                "report_type": "performance",
                "format": "pdf",
                "frequency": "weekly",
                "run_time": "08:30",
                "day_of_week": "monday",
                "day_of_month": 1,
                "recipients": ["karunakar.eede@aiacademy.edu", "kavita.rao@aiacademy.edu"],
                "include_ai_summary": True,
                "is_active": True,
                "next_run_at": compute_next_run_iso("weekly", "08:30", "monday"),
                "last_status": "scheduled",
            }
        )

        # Seed one historical simulated email log + one failed log so Retry Failed Email can be tested immediately
        db.insert(
            "email_logs",
            {
                "organization_id": DEMO_ORG_ID,
                "report_id": rep["id"],
                "sent_to": "karunakar.eede@aiacademy.edu",
                "subject": "[Executive Report] AI Academy Cohort A & B — Internship Readiness Report (PDF)",
                "body_preview": "Executive briefing attached with 40-student cohort metrics and at-risk intervention list.",
                "attachment_format": "pdf",
                "status": "Simulated",
                "provider": "sandbox",
                "retry_count": 0,
            },
        )
        db.insert(
            "email_logs",
            {
                "organization_id": DEMO_ORG_ID,
                "report_id": rep["id"],
                "sent_to": "placement-alerts@aiacademy.edu",
                "subject": "[Action Required] At-Risk Watchlist Notification",
                "body_preview": "Automated intervention alert for 4 critical at-risk students.",
                "attachment_format": "pdf",
                "status": "Failed",
                "provider": "resend",
                "error_message": "Simulated transient SMTP timeout (click Retry to re-dispatch).",
                "retry_count": 0,
            },
        )

        AuditDAO(db).log(
            organization_id=DEMO_ORG_ID,
            action="workspace_seeded",
            resource_type="dataset",
            resource_id=ds["id"],
            level="info",
            details={"dataset": ds["name"], "rows": ds["row_count"]},
        )
    else:
        # Automatically scrub legacy sample student record in existing cloud/local datasets
        try:
            all_demo_ds = dataset_dao.list_by_org(DEMO_ORG_ID, limit=25)
            for ds_item in all_demo_ds:
                rows = ds_item.get("rows_json") or []
                changed = False
                cleaned_rows = []
                for row in rows:
                    if isinstance(row, dict) and (
                        row.get("full_name") == "Yashwant Kumar"
                        or row.get("email") == "yashwant.kumar@aiacademy.edu"
                    ):
                        new_row = dict(row)
                        if new_row.get("full_name") == "Yashwant Kumar":
                            new_row["full_name"] = "Kiran Deshmukh"
                        if new_row.get("email") == "yashwant.kumar@aiacademy.edu":
                            new_row["email"] = "kiran.deshmukh@enterpriseops.io"
                        cleaned_rows.append(new_row)
                        changed = True
                    else:
                        cleaned_rows.append(row)
                if changed:
                    db.update(
                        "datasets",
                        {"id": ds_item["id"], "organization_id": DEMO_ORG_ID},
                        {"rows_json": cleaned_rows},
                    )
        except Exception:
            pass


def import_sample_into_org(
    sample_key: str,
    organization_id: str,
    user_id: str | None = None,
    make_active: bool = True,
) -> Dict[str, Any]:
    if sample_key not in SAMPLE_CATALOG:
        raise ValueError(f"Unknown sample key: {sample_key}")
    meta = SAMPLE_CATALOG[sample_key]
    file_path = os.path.join(SAMPLE_DIR, meta["file"])
    with open(file_path, "rb") as f:
        content = f.read()

    df = parse_tabular_file(content, meta["file"])
    profile = profile_dataframe(df, sector_hint=meta["sector"])
    records = dataframe_to_records(df)

    dao = DatasetDAO()
    if make_active:
        dao.db.update("datasets", {"organization_id": organization_id}, {"is_active_workspace": False})

    ds = dao.create(
        {
            "organization_id": organization_id,
            "created_by": user_id,
            "name": meta["name"],
            "description": meta["description"],
            "sector": profile["sector"],
            "source_type": "sample",
            "file_name": meta["file"],
            "row_count": len(records),
            "column_count": len(df.columns),
            "columns_schema": profile["columns_schema"],
            "profile_summary": profile["profile_summary"],
            "data_quality_score": profile["data_quality_score"],
            "rows_json": records,
            "is_active_workspace": make_active,
        }
    )
    return ds
