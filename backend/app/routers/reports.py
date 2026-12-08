"""Reports Router: Generate, Preview, Compare, Export (PDF/Excel/CSV), Delete."""
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response

from app.core.security import get_current_user
from app.dao.daos import AuditDAO, ReportDAO
from app.schemas.models import ReportCompareRequest, ReportGenerateRequest
from app.services.ai_service import AIService
from app.services.report_service import ReportService

router = APIRouter(prefix="/api/reports", tags=["Reports"])


@router.get("")
def list_reports(user=Depends(get_current_user)):
    reports = ReportDAO().list_reports(user["organization_id"], limit=100)
    # Strip heavy preview_rows in list endpoint for fast low-latency responses
    slim = []
    for r in reports:
        cm = dict(r.get("calculated_metrics") or {})
        cm.pop("preview_rows", None)
        slim.append({**r, "calculated_metrics": cm})
    return {"reports": slim}


@router.post("/generate")
def generate_report(payload: ReportGenerateRequest, user=Depends(get_current_user)):
    svc = ReportService()
    try:
        report = svc.generate_report(
            organization_id=user["organization_id"],
            dataset_id=payload.dataset_id,
            title=payload.title,
            report_type=payload.report_type,
            fmt=payload.format,
            template_id=payload.template_id,
            customer_id=payload.customer_id,
            created_by=user["id"],
            group_by=payload.group_by,
            selected_metrics=payload.selected_metrics,
            filters=payload.filters,
            sort_by=payload.sort_by,
            sort_desc=payload.sort_desc,
            search_query=payload.search_query,
            include_ai_summary=payload.include_ai_summary,
            notes=payload.notes,
        )
        return {"report": report}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/compare")
def compare_reports(payload: ReportCompareRequest, user=Depends(get_current_user)):
    dao = ReportDAO()
    rep_a = dao.get_by_id(payload.report_a_id, user["organization_id"])
    rep_b = dao.get_by_id(payload.report_b_id, user["organization_id"])
    if not rep_a or not rep_b:
        raise HTTPException(status_code=404, detail="One or both reports not found.")
    comparison = AIService().compare_reports(rep_a, rep_b)
    return {"comparison": comparison}


@router.get("/{report_id}")
def get_report(report_id: str, user=Depends(get_current_user)):
    report = ReportDAO().get_by_id(report_id, user["organization_id"])
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")
    return {"report": report}


@router.get("/{report_id}/export")
def export_report(
    report_id: str,
    format: Optional[str] = Query(None, pattern="^(pdf|docx|excel|csv)$"),
    user=Depends(get_current_user),
):
    dao = ReportDAO()
    report = dao.get_by_id(report_id, user["organization_id"])
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")

    fmt = (format or report.get("format") or "pdf").lower()
    content = ReportService().export_report_bytes(report, user["organization_id"], fmt)

    ext = "xlsx" if fmt == "excel" else fmt
    media_type = {
        "pdf": "application/pdf",
        "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "excel": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "csv": "text/csv",
    }[fmt]
    safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in report["title"])[:50]

    AuditDAO().log(
        organization_id=user["organization_id"],
        action="report_exported",
        resource_type="report",
        resource_id=report_id,
        user_id=user["id"],
        user_email=user["email"],
        level="info",
        details={"format": fmt},
    )

    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{safe_name}.{ext}"'},
    )


@router.delete("/{report_id}")
def delete_report(report_id: str, user=Depends(get_current_user)):
    ok = ReportDAO().delete_by_id(report_id, user["organization_id"])
    if not ok:
        raise HTTPException(status_code=404, detail="Report not found.")
    return {"deleted": True}
