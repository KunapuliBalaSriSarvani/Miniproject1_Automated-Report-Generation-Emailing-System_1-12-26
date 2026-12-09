"""Data Sources Router: Upload CSV/Excel, Preview, Profile, Query/Filter/Sort/Search, Sample Sector Imports."""
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile

from app.core.cache import get_app_cache
from app.core.security import get_current_user
from app.dao.daos import AuditDAO, DatasetDAO
from app.schemas.models import DatasetImportSampleRequest
from app.services.analytics_service import (
    apply_query_operations,
    compute_domain_analytics,
    dataframe_to_records,
    parse_tabular_file,
    profile_dataframe,
)
from app.services.seed_service import SAMPLE_CATALOG, import_sample_into_org

router = APIRouter(prefix="/api/datasets", tags=["Data Sources"])

MAX_UPLOAD_BYTES = 15 * 1024 * 1024  # 15 MB


@router.get("")
def list_datasets(user=Depends(get_current_user)):
    org_id = user["organization_id"]

    def _compute() -> dict:
        rows = DatasetDAO().list_metadata_by_org(org_id, limit=100)
        return {
            "datasets": rows,
            "sample_catalog": [
                {"key": k, **{m: v for m, v in info.items() if m != "file"}}
                for k, info in SAMPLE_CATALOG.items()
            ],
        }

    return get_app_cache().get_or_compute(org_id, "datasets", "list", _compute, ttl_seconds=60)


@router.post("/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    name: Optional[str] = Form(None),
    sector: Optional[str] = Form("general"),
    description: Optional[str] = Form(""),
    make_active: bool = Form(True),
    user=Depends(get_current_user),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing filename.")
    content = await file.read()
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds 15 MB upload limit.")

    try:
        df = parse_tabular_file(content, file.filename)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    profile = profile_dataframe(df, sector_hint=sector)
    records = dataframe_to_records(df)

    dao = DatasetDAO()
    org_id = user["organization_id"]
    if make_active:
        dao.db.update("datasets", {"organization_id": org_id}, {"is_active_workspace": False})

    ds_name = (name or file.filename.rsplit(".", 1)[0]).strip()
    ds = dao.create(
        {
            "organization_id": org_id,
            "created_by": user["id"],
            "name": ds_name,
            "description": description or f"Uploaded from {file.filename}",
            "sector": profile["sector"],
            "source_type": "excel" if file.filename.lower().endswith((".xlsx", ".xls")) else "csv",
            "file_name": file.filename,
            "row_count": len(records),
            "column_count": len(df.columns),
            "columns_schema": profile["columns_schema"],
            "profile_summary": profile["profile_summary"],
            "data_quality_score": profile["data_quality_score"],
            "rows_json": records,
            "is_active_workspace": make_active,
        }
    )

    AuditDAO().log(
        organization_id=org_id,
        action="dataset_uploaded",
        resource_type="dataset",
        resource_id=ds["id"],
        user_id=user["id"],
        user_email=user["email"],
        level="success",
        details={"filename": file.filename, "rows": len(records), "sector": profile["sector"]},
    )

    return {"dataset": {k: v for k, v in ds.items() if k != "rows_json"}, "preview_rows": records[:20]}


@router.post("/import-sample")
def import_sample(payload: DatasetImportSampleRequest, user=Depends(get_current_user)):
    try:
        ds = import_sample_into_org(payload.sample_key, user["organization_id"], user["id"], make_active=True)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    AuditDAO().log(
        organization_id=user["organization_id"],
        action="sample_dataset_imported",
        resource_type="dataset",
        resource_id=ds["id"],
        user_id=user["id"],
        user_email=user["email"],
        level="info",
        details={"sample_key": payload.sample_key, "rows": ds["row_count"]},
    )
    return {"dataset": {k: v for k, v in ds.items() if k != "rows_json"}}


@router.post("/{dataset_id}/activate")
def activate_dataset(dataset_id: str, user=Depends(get_current_user)):
    dao = DatasetDAO()
    ds = dao.set_active_workspace(dataset_id, user["organization_id"])
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    return {"dataset": {k: v for k, v in ds.items() if k != "rows_json"}}


@router.get("/{dataset_id}")
def get_dataset(
    dataset_id: str,
    search: Optional[str] = Query(None),
    sort_by: Optional[str] = Query(None),
    sort_desc: bool = Query(True),
    filter_col: Optional[str] = Query(None),
    filter_val: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    user=Depends(get_current_user),
):
    org_id = user["organization_id"]
    is_default_view = not search and not sort_by and not filter_col and offset == 0 and limit == 100
    if is_default_view:
        cached = get_app_cache().get(org_id, "dataset_view", dataset_id)
        if cached is not None:
            return cached

    dao = DatasetDAO()
    ds = dao.get_by_id(dataset_id, org_id)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found.")

    raw_rows = ds.get("rows_json") or []
    filters = {filter_col: filter_val} if (filter_col and filter_val and filter_val != "All") else None

    if not search and not sort_by and not filters:
        # Fast path: zero full-DataFrame scan/sort required on unfiltered default preview
        payload = {
            "dataset": {k: v for k, v in ds.items() if k != "rows_json"},
            "total_filtered": len(raw_rows),
            "rows": raw_rows[offset : offset + limit],
            "analytics": compute_domain_analytics(raw_rows[:2500], ds.get("sector", "general")),
        }
        if is_default_view:
            get_app_cache().set(org_id, "dataset_view", dataset_id, payload, ttl_seconds=90)
        return payload

    df = apply_query_operations(
        raw_rows,
        search=search,
        filters=filters,
        sort_by=sort_by,
        sort_desc=sort_desc,
    )
    filtered_records = dataframe_to_records(df)
    analytics = compute_domain_analytics(filtered_records[:2500], ds.get("sector", "general"))

    return {
        "dataset": {k: v for k, v in ds.items() if k != "rows_json"},
        "total_filtered": len(filtered_records),
        "rows": filtered_records[offset : offset + limit],
        "analytics": analytics,
    }


@router.delete("/{dataset_id}")
def delete_dataset(dataset_id: str, user=Depends(get_current_user)):
    dao = DatasetDAO()
    ok = dao.delete_by_id(dataset_id, user["organization_id"])
    if not ok:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    AuditDAO().log(
        organization_id=user["organization_id"],
        action="dataset_deleted",
        resource_type="dataset",
        resource_id=dataset_id,
        user_id=user["id"],
        user_email=user["email"],
        level="warning",
    )
    return {"deleted": True}
