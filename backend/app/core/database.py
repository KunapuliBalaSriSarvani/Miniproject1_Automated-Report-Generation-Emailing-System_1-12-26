"""
DatabaseConnection & Unified Persistence Adapter.
Supports Tier-3 Supabase PostgreSQL (via supabase-py using service role on server side)
and automatic local SQLite fallback when Supabase credentials are not configured.
"""
import json
import os
import sqlite3
import threading
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.core.config import get_settings

try:
    from supabase import create_client, Client
except ImportError:
    create_client = None
    Client = Any


JSON_COLUMNS = {
    "organizations": {"settings"},
    "datasets": {"columns_schema", "profile_summary", "rows_json"},
    "templates": {"config"},
    "reports": {"config", "calculated_metrics", "ai_summary"},
    "schedules": {"recipients"},
    "ai_insights": {"content"},
    "activity_logs": {"details"},
}


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class DatabaseConnection:
    """Thread-safe dual-mode database connection (Supabase PostgreSQL or Local SQLite)."""

    def __init__(self):
        self.settings = get_settings()
        self._lock = threading.RLock()
        self._supabase: Optional[Any] = None
        self._sqlite_conn: Optional[sqlite3.Connection] = None
        self._mode = "supabase" if self.settings.use_supabase else "local"
        self.connect()

    @property
    def mode(self) -> str:
        return self._mode

    def connect(self) -> None:
        if self._mode == "supabase":
            if create_client is None:
                raise RuntimeError("supabase package not installed")
            self._supabase = create_client(
                self.settings.SUPABASE_URL,
                self.settings.SUPABASE_SERVICE_ROLE_KEY,
            )
        else:
            db_path = self.settings.LOCAL_DB_PATH
            if not os.path.isabs(db_path):
                project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
                db_path = os.path.join(project_root, db_path)
            os.makedirs(os.path.dirname(db_path), exist_ok=True)
            self._sqlite_conn = sqlite3.connect(db_path, check_same_thread=False)
            self._sqlite_conn.row_factory = sqlite3.Row
            self._sqlite_conn.execute("PRAGMA foreign_keys = ON;")
            self._init_sqlite_schema()

    def disconnect(self) -> None:
        if self._sqlite_conn is not None:
            self._sqlite_conn.close()
            self._sqlite_conn = None

    def _init_sqlite_schema(self) -> None:
        assert self._sqlite_conn is not None
        schema_sql = """
        CREATE TABLE IF NOT EXISTS organizations (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            slug TEXT UNIQUE NOT NULL,
            industry TEXT NOT NULL DEFAULT 'education',
            settings TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS user_profiles (
            id TEXT PRIMARY KEY,
            organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'admin',
            avatar_url TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS customers (
            id TEXT PRIMARY KEY,
            organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone_number TEXT,
            department TEXT,
            role_title TEXT,
            is_active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS datasets (
            id TEXT PRIMARY KEY,
            organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
            created_by TEXT REFERENCES user_profiles(id) ON DELETE SET NULL,
            name TEXT NOT NULL,
            description TEXT,
            sector TEXT NOT NULL DEFAULT 'general',
            source_type TEXT NOT NULL DEFAULT 'csv',
            file_name TEXT,
            row_count INTEGER NOT NULL DEFAULT 0,
            column_count INTEGER NOT NULL DEFAULT 0,
            columns_schema TEXT NOT NULL DEFAULT '[]',
            profile_summary TEXT NOT NULL DEFAULT '{}',
            data_quality_score REAL NOT NULL DEFAULT 100.0,
            rows_json TEXT NOT NULL DEFAULT '[]',
            is_active_workspace INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS templates (
            id TEXT PRIMARY KEY,
            organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
            created_by TEXT REFERENCES user_profiles(id) ON DELETE SET NULL,
            name TEXT NOT NULL,
            description TEXT,
            sector TEXT NOT NULL DEFAULT 'general',
            report_type TEXT NOT NULL DEFAULT 'executive',
            default_format TEXT NOT NULL DEFAULT 'pdf',
            config TEXT NOT NULL DEFAULT '{}',
            is_system INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS reports (
            id TEXT PRIMARY KEY,
            organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
            dataset_id TEXT REFERENCES datasets(id) ON DELETE SET NULL,
            template_id TEXT REFERENCES templates(id) ON DELETE SET NULL,
            customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
            created_by TEXT REFERENCES user_profiles(id) ON DELETE SET NULL,
            title TEXT NOT NULL,
            report_type TEXT NOT NULL DEFAULT 'performance',
            format TEXT NOT NULL DEFAULT 'pdf',
            status TEXT NOT NULL DEFAULT 'completed',
            config TEXT NOT NULL DEFAULT '{}',
            calculated_metrics TEXT NOT NULL DEFAULT '{}',
            ai_summary TEXT NOT NULL DEFAULT '{}',
            row_count INTEGER NOT NULL DEFAULT 0,
            generated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS schedules (
            id TEXT PRIMARY KEY,
            organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
            dataset_id TEXT REFERENCES datasets(id) ON DELETE CASCADE,
            template_id TEXT REFERENCES templates(id) ON DELETE SET NULL,
            created_by TEXT REFERENCES user_profiles(id) ON DELETE SET NULL,
            name TEXT NOT NULL,
            report_title TEXT NOT NULL,
            report_type TEXT NOT NULL DEFAULT 'performance',
            format TEXT NOT NULL DEFAULT 'pdf',
            frequency TEXT NOT NULL,
            run_time TEXT NOT NULL DEFAULT '08:00',
            day_of_week TEXT DEFAULT 'monday',
            day_of_month INTEGER DEFAULT 1,
            recipients TEXT NOT NULL DEFAULT '[]',
            include_ai_summary INTEGER NOT NULL DEFAULT 1,
            is_active INTEGER NOT NULL DEFAULT 1,
            last_run_at TEXT,
            next_run_at TEXT,
            last_status TEXT DEFAULT 'scheduled',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS email_logs (
            id TEXT PRIMARY KEY,
            organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
            report_id TEXT REFERENCES reports(id) ON DELETE SET NULL,
            schedule_id TEXT REFERENCES schedules(id) ON DELETE SET NULL,
            sent_to TEXT NOT NULL,
            subject TEXT NOT NULL,
            body_preview TEXT,
            attachment_format TEXT DEFAULT 'pdf',
            status TEXT NOT NULL DEFAULT 'Pending',
            provider TEXT NOT NULL DEFAULT 'resend',
            provider_message_id TEXT,
            error_message TEXT,
            retry_count INTEGER NOT NULL DEFAULT 0,
            sent_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS ai_insights (
            id TEXT PRIMARY KEY,
            organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
            dataset_id TEXT REFERENCES datasets(id) ON DELETE CASCADE,
            report_id TEXT REFERENCES reports(id) ON DELETE SET NULL,
            insight_type TEXT NOT NULL,
            title TEXT NOT NULL,
            content TEXT NOT NULL DEFAULT '{}',
            engine_mode TEXT NOT NULL DEFAULT 'rule_based',
            model_name TEXT,
            severity TEXT DEFAULT 'info',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS activity_logs (
            id TEXT PRIMARY KEY,
            organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
            user_id TEXT REFERENCES user_profiles(id) ON DELETE SET NULL,
            user_email TEXT,
            action TEXT NOT NULL,
            resource_type TEXT NOT NULL,
            resource_id TEXT,
            level TEXT NOT NULL DEFAULT 'info',
            details TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL
        );
        """
        with self._lock:
            self._sqlite_conn.executescript(schema_sql)
            self._sqlite_conn.commit()

    def _serialize_row(self, table: str, data: Dict[str, Any]) -> Dict[str, Any]:
        json_cols = JSON_COLUMNS.get(table, set())
        out = {}
        for k, v in data.items():
            if self._mode == "local":
                if k in json_cols:
                    out[k] = json.dumps(v if v is not None else ({} if k != "recipients" and k != "columns_schema" and k != "rows_json" else []))
                elif isinstance(v, bool):
                    out[k] = 1 if v else 0
                else:
                    out[k] = v
            else:
                out[k] = v
        return out

    def _deserialize_row(self, table: str, row: Any) -> Dict[str, Any]:
        d = dict(row)
        if self._mode == "local":
            json_cols = JSON_COLUMNS.get(table, set())
            for col in json_cols:
                if col in d and isinstance(d[col], str):
                    try:
                        d[col] = json.loads(d[col])
                    except Exception:
                        pass
            for bool_col in ("is_active", "is_active_workspace", "is_system", "include_ai_summary"):
                if bool_col in d and d[bool_col] is not None:
                    d[bool_col] = bool(d[bool_col])
        return d

    def select(
        self,
        table: str,
        filters: Optional[Dict[str, Any]] = None,
        order_by: Optional[str] = None,
        desc: bool = True,
        limit: Optional[int] = None,
        columns: str = "*",
    ) -> List[Dict[str, Any]]:
        filters = filters or {}
        if self._mode == "supabase":
            assert self._supabase is not None
            query = self._supabase.table(table).select(columns)
            for k, v in filters.items():
                query = query.eq(k, v)
            if order_by:
                query = query.order(order_by, desc=desc)
            if limit:
                query = query.limit(limit)
            res = query.execute()
            return res.data or []

        with self._lock:
            assert self._sqlite_conn is not None
            clauses = []
            params = []
            for k, v in filters.items():
                if isinstance(v, bool):
                    v = 1 if v else 0
                clauses.append(f"{k} = ?")
                params.append(v)
            sql = f"SELECT {columns} FROM {table}"
            if clauses:
                sql += " WHERE " + " AND ".join(clauses)
            if order_by:
                sql += f" ORDER BY {order_by} {'DESC' if desc else 'ASC'}"
            if limit:
                sql += f" LIMIT {int(limit)}"
            cur = self._sqlite_conn.execute(sql, params)
            return [self._deserialize_row(table, r) for r in cur.fetchall()]

    def select_one(self, table: str, filters: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        rows = self.select(table, filters=filters, limit=1)
        return rows[0] if rows else None

    def _invalidate_cache(self, org_id: Optional[str]) -> None:
        if org_id:
            from app.core.cache import get_app_cache
            get_app_cache().invalidate_org(str(org_id))

    def insert(self, table: str, data: Dict[str, Any]) -> Dict[str, Any]:
        payload = dict(data)
        self._invalidate_cache(payload.get("organization_id"))
        if "id" not in payload or not payload["id"]:
            payload["id"] = str(uuid.uuid4())
        now = utc_now_iso()
        if table in {"organizations", "user_profiles", "datasets", "templates", "schedules"}:
            payload.setdefault("created_at", now)
            payload.setdefault("updated_at", now)
        elif table in {"customers", "ai_insights", "activity_logs"}:
            payload.setdefault("created_at", now)
        elif table == "reports":
            payload.setdefault("generated_at", now)
        elif table == "email_logs":
            payload.setdefault("sent_at", now)

        if self._mode == "supabase":
            assert self._supabase is not None
            # In Supabase mode, user_profiles has no password_hash column
            clean_payload = {k: v for k, v in payload.items() if not (table == "user_profiles" and k == "password_hash")}
            res = self._supabase.table(table).insert(clean_payload).execute()
            return res.data[0] if res.data else clean_payload

        ser = self._serialize_row(table, payload)
        cols = ", ".join(ser.keys())
        placeholders = ", ".join(["?"] * len(ser))
        with self._lock:
            assert self._sqlite_conn is not None
            self._sqlite_conn.execute(
                f"INSERT INTO {table} ({cols}) VALUES ({placeholders})",
                list(ser.values()),
            )
            self._sqlite_conn.commit()
        return self.select_one(table, {"id": payload["id"]}) or payload

    def update(self, table: str, filters: Dict[str, Any], updates: Dict[str, Any]) -> List[Dict[str, Any]]:
        payload = dict(updates)
        self._invalidate_cache(filters.get("organization_id") or payload.get("organization_id"))
        if table in {"organizations", "user_profiles", "datasets", "templates", "schedules"}:
            payload.setdefault("updated_at", utc_now_iso())

        if self._mode == "supabase":
            assert self._supabase is not None
            query = self._supabase.table(table).update(payload)
            for k, v in filters.items():
                query = query.eq(k, v)
            res = query.execute()
            return res.data or []

        ser = self._serialize_row(table, payload)
        set_clause = ", ".join([f"{k} = ?" for k in ser.keys()])
        where_clauses = []
        where_params = []
        for k, v in filters.items():
            if isinstance(v, bool):
                v = 1 if v else 0
            where_clauses.append(f"{k} = ?")
            where_params.append(v)
        sql = f"UPDATE {table} SET {set_clause}"
        if where_clauses:
            sql += " WHERE " + " AND ".join(where_clauses)
        with self._lock:
            assert self._sqlite_conn is not None
            self._sqlite_conn.execute(sql, list(ser.values()) + where_params)
            self._sqlite_conn.commit()
        return self.select(table, filters=filters)

    def delete(self, table: str, filters: Dict[str, Any]) -> int:
        self._invalidate_cache(filters.get("organization_id"))
        if self._mode == "supabase":
            assert self._supabase is not None
            query = self._supabase.table(table).delete()
            for k, v in filters.items():
                query = query.eq(k, v)
            res = query.execute()
            return len(res.data or [])

        where_clauses = []
        params = []
        for k, v in filters.items():
            if isinstance(v, bool):
                v = 1 if v else 0
            where_clauses.append(f"{k} = ?")
            params.append(v)
        sql = f"DELETE FROM {table} WHERE " + " AND ".join(where_clauses)
        with self._lock:
            assert self._sqlite_conn is not None
            cur = self._sqlite_conn.execute(sql, params)
            self._sqlite_conn.commit()
            return cur.rowcount


_db_instance: Optional[DatabaseConnection] = None


def get_db() -> DatabaseConnection:
    global _db_instance
    if _db_instance is None:
        _db_instance = DatabaseConnection()
    return _db_instance
