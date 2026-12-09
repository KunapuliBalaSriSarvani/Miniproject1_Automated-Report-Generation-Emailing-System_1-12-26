"""Reusable Report Templates Router."""
from fastapi import APIRouter, Depends, HTTPException

from app.core.security import get_current_user
from app.dao.daos import AuditDAO, TemplateDAO
from app.schemas.models import TemplateCreateRequest

router = APIRouter(prefix="/api/templates", tags=["Templates"])


@router.get("")
def list_templates(user=Depends(get_current_user)):
    items = TemplateDAO().list_by_org(user["organization_id"], limit=100)
    return {"templates": items}


@router.post("")
def create_template(payload: TemplateCreateRequest, user=Depends(get_current_user)):
    tpl_payload = {
        "organization_id": user["organization_id"],
        "created_by": user["id"],
        "name": payload.name,
        "description": payload.description,
        "sector": payload.sector,
        "report_type": payload.report_type,
        "default_format": payload.default_format,
        "config": {**payload.config, "requested_format": payload.default_format},
        "is_system": False,
    }
    try:
        tpl = TemplateDAO().create(tpl_payload)
    except Exception as exc:
        if payload.default_format == "docx" and any(k in str(exc).lower() for k in ("check", "23514", "templates_default_format_check")):
            tpl = TemplateDAO().create({**tpl_payload, "default_format": "pdf"})
        else:
            raise
    AuditDAO().log(
        organization_id=user["organization_id"],
        action="template_created",
        resource_type="template",
        resource_id=tpl["id"],
        user_id=user["id"],
        user_email=user["email"],
        level="success",
        details={"name": payload.name},
    )
    return {"template": tpl}


@router.delete("/{template_id}")
def delete_template(template_id: str, user=Depends(get_current_user)):
    ok = TemplateDAO().delete_by_id(template_id, user["organization_id"])
    if not ok:
        raise HTTPException(status_code=404, detail="Template not found.")
    return {"deleted": True}
