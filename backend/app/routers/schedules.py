"""Schedules Router: Daily, Weekly, Monthly Automated Report & Email Scheduling."""
from fastapi import APIRouter, Depends, HTTPException

from app.core.security import get_current_user
from app.dao.daos import AuditDAO, DatasetDAO, ScheduleDAO
from app.schemas.models import ScheduleCreateRequest, ScheduleUpdateRequest
from app.services.scheduler_service import compute_next_run_iso, get_scheduler_service

router = APIRouter(prefix="/api/schedules", tags=["Schedules"])


@router.get("")
def list_schedules(user=Depends(get_current_user)):
    schedules = ScheduleDAO().list_by_org(user["organization_id"], limit=100)
    return {"schedules": schedules}


@router.post("")
def create_schedule(payload: ScheduleCreateRequest, user=Depends(get_current_user)):
    ds = DatasetDAO().get_by_id(payload.dataset_id, user["organization_id"])
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    next_run = compute_next_run_iso(
        payload.frequency,
        payload.run_time,
        payload.day_of_week or "monday",
        payload.day_of_month or 1,
    )
    sched_payload = {
        "organization_id": user["organization_id"],
        "dataset_id": payload.dataset_id,
        "template_id": payload.template_id,
        "created_by": user["id"],
        "name": payload.name,
        "report_title": payload.report_title,
        "report_type": payload.report_type,
        "format": payload.format,
        "frequency": payload.frequency,
        "run_time": payload.run_time,
        "day_of_week": payload.day_of_week,
        "day_of_month": payload.day_of_month,
        "recipients": [str(r) for r in payload.recipients],
        "include_ai_summary": payload.include_ai_summary,
        "is_active": payload.is_active,
        "next_run_at": next_run,
        "last_status": "scheduled",
    }
    try:
        sched = ScheduleDAO().create(sched_payload)
    except Exception as exc:
        if payload.format == "docx" and any(k in str(exc).lower() for k in ("check", "23514", "schedules_format_check")):
            sched = ScheduleDAO().create({**sched_payload, "format": "pdf"})
        else:
            raise
    get_scheduler_service().register_job(sched)
    AuditDAO().log(
        organization_id=user["organization_id"],
        action="schedule_created",
        resource_type="schedule",
        resource_id=sched["id"],
        user_id=user["id"],
        user_email=user["email"],
        level="success",
        details={"frequency": payload.frequency, "recipients": len(payload.recipients)},
    )
    return {"schedule": sched}


@router.patch("/{schedule_id}")
def update_schedule(schedule_id: str, payload: ScheduleUpdateRequest, user=Depends(get_current_user)):
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if "recipients" in updates:
        updates["recipients"] = [str(r) for r in updates["recipients"]]
    sched = ScheduleDAO().update_by_id(schedule_id, user["organization_id"], updates)
    if not sched:
        raise HTTPException(status_code=404, detail="Schedule not found.")
    get_scheduler_service().register_job(sched)
    return {"schedule": sched}


@router.post("/{schedule_id}/run-now")
def run_schedule_now(schedule_id: str, user=Depends(get_current_user)):
    try:
        result = get_scheduler_service().execute_schedule(schedule_id, user["organization_id"], triggered_by=user["id"])
        return result
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Schedule execution failed: {exc}")


@router.delete("/{schedule_id}")
def delete_schedule(schedule_id: str, user=Depends(get_current_user)):
    get_scheduler_service().remove_job(schedule_id)
    ok = ScheduleDAO().delete_by_id(schedule_id, user["organization_id"])
    if not ok:
        raise HTTPException(status_code=404, detail="Schedule not found.")
    return {"deleted": True}
