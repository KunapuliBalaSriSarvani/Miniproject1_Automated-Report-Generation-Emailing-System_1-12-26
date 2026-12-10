"""Email Delivery Router: Dispatch Reports via Resend, View Delivery Logs, Retry Failed Emails."""
from fastapi import APIRouter, Depends, HTTPException

from app.core.security import get_current_user
from app.dao.daos import EmailLogDAO
from app.schemas.models import SendReportEmailRequest
from app.services.email_service import EmailService

router = APIRouter(prefix="/api/emails", tags=["Email Delivery"])


@router.get("")
def list_email_logs(user=Depends(get_current_user)):
    logs = EmailLogDAO().list_logs(user["organization_id"], limit=200)
    return {"email_logs": logs}


@router.post("/send")
def send_report_email(payload: SendReportEmailRequest, user=Depends(get_current_user)):
    svc = EmailService()
    try:
        logs = svc.send_report_email(
            organization_id=user["organization_id"],
            report_id=payload.report_id,
            recipients=[str(r) for r in payload.recipients],
            cc=[str(c) for c in payload.cc],
            bcc=[str(b) for b in payload.bcc],
            subject=payload.subject,
            body=payload.body,
            fmt=payload.format,
            user_id=user["id"],
        )
        return {"email_logs": logs}
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post("/{email_log_id}/retry")
def retry_email(email_log_id: str, user=Depends(get_current_user)):
    svc = EmailService()
    try:
        new_log = svc.retry_email(user["organization_id"], email_log_id, user_id=user["id"])
        return {"email_log": new_log}
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.delete("/{email_log_id}")
def delete_email_log(email_log_id: str, user=Depends(get_current_user)):
    ok = EmailLogDAO().delete_by_id(email_log_id, user["organization_id"])
    if not ok:
        raise HTTPException(status_code=404, detail="Email log entry not found.")
    return {"deleted": True}
