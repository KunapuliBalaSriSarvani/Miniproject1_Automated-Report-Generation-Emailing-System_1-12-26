"""Overview Dashboard Router."""
from fastapi import APIRouter, Depends

from app.core.security import get_current_user
from app.dao.daos import DatasetDAO, EmailLogDAO, ReportDAO, ScheduleDAO
from app.services.ai_service import AIService
from app.services.analytics_service import compute_domain_analytics

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/overview")
def get_overview(user=Depends(get_current_user)):
    org_id = user["organization_id"]
    dataset_dao = DatasetDAO()
    report_dao = ReportDAO()
    email_dao = EmailLogDAO()
    schedule_dao = ScheduleDAO()

    datasets = dataset_dao.list_by_org(org_id, limit=20)
    active_ds = dataset_dao.get_active_workspace(org_id)
    reports = report_dao.list_reports(org_id, limit=10)
    emails = email_dao.list_logs(org_id, limit=25)
    schedules = schedule_dao.list_by_org(org_id, limit=20)

    analytics = {}
    anomalies = []
    if active_ds:
        analytics = compute_domain_analytics(active_ds.get("rows_json") or [], active_ds.get("sector", "general"))
        anomalies = AIService().detect_anomalies(active_ds).get("anomalies", [])[:5]
        # Avoid sending full rows_json blob twice in overview
        active_ds_meta = {k: v for k, v in active_ds.items() if k != "rows_json"}
    else:
        active_ds_meta = None

    sent_count = sum(1 for e in emails if e.get("status") in ("Sent", "Simulated"))
    failed_count = sum(1 for e in emails if e.get("status") == "Failed")
    active_sched_count = sum(1 for s in schedules if s.get("is_active"))

    return {
        "active_dataset": active_ds_meta,
        "dataset_count": len(datasets),
        "analytics": analytics,
        "anomalies_preview": anomalies,
        "stats": {
            "total_reports": len(reports),
            "active_schedules": active_sched_count,
            "emails_dispatched": sent_count,
            "emails_failed": failed_count,
        },
        "recent_reports": [
            {k: v for k, v in r.items() if k != "calculated_metrics"} for r in reports[:5]
        ],
        "recent_emails": emails[:5],
    }
