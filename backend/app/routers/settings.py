"""Settings & Integration Status Router."""
from fastapi import APIRouter, Depends

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.dao.daos import AuditDAO
from app.schemas.models import SettingsUpdateRequest

router = APIRouter(prefix="/api/settings", tags=["Settings"])


@router.get("")
def get_system_settings(user=Depends(get_current_user)):
    settings = get_settings()
    db = get_db()
    org = db.select_one("organizations", {"id": user["organization_id"]})
    return {
        "organization": org,
        "integrations": {
            "database_mode": db.mode,
            "supabase_configured": settings.use_supabase,
            "ai_configured": settings.ai_configured,
            "ai_provider": settings.AI_PROVIDER if settings.ai_configured else "rule_based_fallback",
            "ai_model": settings.AI_MODEL if settings.ai_configured else "ReportFlow Deterministic Engine",
            "resend_configured": settings.resend_configured,
            "smtp_configured": settings.smtp_configured,
            "brevo_configured": settings.brevo_configured,
            "email_provider": settings.active_email_provider,
            "sender_email": (
                settings.BREVO_FROM_EMAIL
                if settings.active_email_provider == "brevo"
                else (settings.SMTP_FROM_EMAIL or settings.SMTP_USER)
                if settings.active_email_provider == "smtp"
                else settings.RESEND_FROM_EMAIL
            ),
        },
    }


@router.patch("")
def update_settings(payload: SettingsUpdateRequest, user=Depends(get_current_user)):
    db = get_db()
    org = db.select_one("organizations", {"id": user["organization_id"]})
    if not org:
        return {"updated": False}

    org_updates = {}
    if payload.organization_name:
        org_updates["name"] = payload.organization_name
    if payload.industry:
        org_updates["industry"] = payload.industry

    current_settings = dict(org.get("settings") or {})
    if payload.default_sender:
        current_settings["default_sender"] = payload.default_sender
    if payload.timezone:
        current_settings["timezone"] = payload.timezone
    org_updates["settings"] = current_settings

    updated = db.update("organizations", {"id": user["organization_id"]}, org_updates)
    AuditDAO(db).log(
        organization_id=user["organization_id"],
        action="settings_updated",
        resource_type="organization",
        resource_id=user["organization_id"],
        user_id=user["id"],
        user_email=user["email"],
        level="info",
    )
    return {"organization": updated[0] if updated else org}
