"""Activity & Error Audit Logs Router."""
from typing import Optional
from fastapi import APIRouter, Depends, Query

from app.core.security import get_current_user
from app.dao.daos import AuditDAO

router = APIRouter(prefix="/api/activity", tags=["Activity Logs"])


@router.get("")
def list_activity_logs(
    level: Optional[str] = Query(None),
    limit: int = Query(150, ge=1, le=500),
    user=Depends(get_current_user),
):
    extra = {"level": level} if level and level != "all" else None
    logs = AuditDAO().list_by_org(user["organization_id"], order_by="created_at", desc=True, limit=limit, extra_filters=extra)
    return {"logs": logs}
