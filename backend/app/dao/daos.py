"""Domain-specific Data Access Objects preserving PDF DAO architecture."""
from typing import Any, Dict, List, Optional
from app.core.cache import get_app_cache
from app.dao.base_dao import BaseDAO


class ReportDAO(BaseDAO):
    table_name = "reports"

    def list_reports(self, organization_id: str, limit: int = 100) -> List[Dict[str, Any]]:
        return self.list_by_org(organization_id, order_by="generated_at", desc=True, limit=limit)

    def list_metadata_reports(self, organization_id: str, limit: int = 100) -> List[Dict[str, Any]]:
        cols = (
            "id, organization_id, dataset_id, template_id, customer_id, title, "
            "report_type, format, status, config, ai_summary, row_count, generated_at"
        )
        return self.list_by_org(organization_id, order_by="generated_at", desc=True, limit=limit, columns=cols)

    def fetch_dataset_rows(self, dataset_id: str, organization_id: str) -> Optional[Dict[str, Any]]:
        return self.db.select_one("datasets", {"id": dataset_id, "organization_id": organization_id})


class EmailLogDAO(BaseDAO):
    table_name = "email_logs"

    def list_logs(self, organization_id: str, limit: int = 200) -> List[Dict[str, Any]]:
        return self.list_by_org(organization_id, order_by="sent_at", desc=True, limit=limit)


class DatasetDAO(BaseDAO):
    table_name = "datasets"

    def list_metadata_by_org(self, organization_id: str, limit: int = 100) -> List[Dict[str, Any]]:
        cols = (
            "id, organization_id, created_by, name, description, sector, source_type, file_name, "
            "row_count, column_count, columns_schema, profile_summary, data_quality_score, "
            "is_active_workspace, created_at, updated_at"
        )
        return self.list_by_org(organization_id, limit=limit, columns=cols)

    def get_by_id(self, record_id: str, organization_id: Optional[str] = None) -> Optional[Dict[str, Any]]:
        if organization_id:
            cached = get_app_cache().get(organization_id, "dataset_full", record_id)
            if cached is not None:
                return cached
        res = super().get_by_id(record_id, organization_id)
        if res and organization_id:
            get_app_cache().set(organization_id, "dataset_full", record_id, res, ttl_seconds=90)
        return res

    def get_active_workspace(self, organization_id: str) -> Optional[Dict[str, Any]]:
        cached = get_app_cache().get(organization_id, "dataset_active", "active")
        if cached is not None:
            return cached
        active = self.db.select("datasets", {"organization_id": organization_id, "is_active_workspace": True}, limit=1)
        if active:
            res = active[0]
        else:
            all_ds = self.list_by_org(organization_id, order_by="created_at", desc=True, limit=1)
            res = all_ds[0] if all_ds else None
        if res:
            get_app_cache().set(organization_id, "dataset_active", "active", res, ttl_seconds=90)
        return res

    def set_active_workspace(self, dataset_id: str, organization_id: str) -> Optional[Dict[str, Any]]:
        self.db.update("datasets", {"organization_id": organization_id}, {"is_active_workspace": False})
        return self.update_by_id(dataset_id, organization_id, {"is_active_workspace": True})


class ScheduleDAO(BaseDAO):
    table_name = "schedules"


class TemplateDAO(BaseDAO):
    table_name = "templates"


class CustomerDAO(BaseDAO):
    table_name = "customers"


class AIInsightDAO(BaseDAO):
    table_name = "ai_insights"


class AuditDAO(BaseDAO):
    table_name = "activity_logs"

    def log(
        self,
        organization_id: str,
        action: str,
        resource_type: str,
        resource_id: Optional[str] = None,
        user_id: Optional[str] = None,
        user_email: Optional[str] = None,
        level: str = "info",
        details: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        return self.create(
            {
                "organization_id": organization_id,
                "user_id": user_id,
                "user_email": user_email,
                "action": action,
                "resource_type": resource_type,
                "resource_id": resource_id,
                "level": level,
                "details": details or {},
            }
        )
