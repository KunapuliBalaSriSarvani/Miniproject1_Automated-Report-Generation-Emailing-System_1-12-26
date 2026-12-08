"""Base DAO class wrapping DatabaseConnection CRUD operations."""
from typing import Any, Dict, List, Optional
from app.core.database import DatabaseConnection, get_db


class BaseDAO:
    table_name: str = ""

    def __init__(self, db: Optional[DatabaseConnection] = None):
        self.db = db or get_db()

    def list_by_org(
        self,
        organization_id: str,
        order_by: Optional[str] = "created_at",
        desc: bool = True,
        limit: Optional[int] = None,
        extra_filters: Optional[Dict[str, Any]] = None,
        columns: str = "*",
    ) -> List[Dict[str, Any]]:
        filters = {"organization_id": organization_id}
        if extra_filters:
            filters.update(extra_filters)
        return self.db.select(
            self.table_name,
            filters=filters,
            order_by=order_by,
            desc=desc,
            limit=limit,
            columns=columns,
        )

    def get_by_id(self, record_id: str, organization_id: Optional[str] = None) -> Optional[Dict[str, Any]]:
        filters: Dict[str, Any] = {"id": record_id}
        if organization_id:
            filters["organization_id"] = organization_id
        return self.db.select_one(self.table_name, filters)

    def create(self, data: Dict[str, Any]) -> Dict[str, Any]:
        return self.db.insert(self.table_name, data)

    def update_by_id(self, record_id: str, organization_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        rows = self.db.update(self.table_name, {"id": record_id, "organization_id": organization_id}, updates)
        return rows[0] if rows else None

    def delete_by_id(self, record_id: str, organization_id: str) -> bool:
        return self.db.delete(self.table_name, {"id": record_id, "organization_id": organization_id}) > 0
