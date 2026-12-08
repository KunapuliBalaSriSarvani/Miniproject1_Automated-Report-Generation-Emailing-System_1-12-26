"""AI Router: Ask Your Data, Insights, Anomalies, Recommendations, NL Report Builder, Quality, Charts, Email Draft."""
from fastapi import APIRouter, Depends, HTTPException

from app.core.cache import get_app_cache
from app.core.security import get_current_user
from app.dao.daos import AIInsightDAO, AuditDAO, DatasetDAO, ReportDAO
from app.schemas.models import (
    AskDataRequest,
    AutoMLRequest,
    EmailDraftRequest,
    KMeansRequest,
    NLReportBuilderRequest,
    WhatIfPredictRequest,
)
from app.services.ai_service import AIService
from app.services.ml_service import MLService

router = APIRouter(prefix="/api/ai", tags=["AI Intelligence"])


@router.post("/ask")
def ask_your_data(payload: AskDataRequest, user=Depends(get_current_user)):
    ds = DatasetDAO().get_by_id(payload.dataset_id, user["organization_id"])
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    result = AIService().ask_your_data(ds, payload.question)

    AIInsightDAO().create(
        {
            "organization_id": user["organization_id"],
            "dataset_id": ds["id"],
            "insight_type": "ask_data",
            "title": payload.question[:120],
            "content": result,
            "engine_mode": result.get("engine_mode", "rule_based"),
            "model_name": result.get("model_name"),
            "severity": "info",
        }
    )
    return result


@router.get("/insights/{dataset_id}")
def get_industry_insights(dataset_id: str, user=Depends(get_current_user)):
    org_id = user["organization_id"]
    ds = DatasetDAO().get_by_id(dataset_id, org_id)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    cache_key = f"{dataset_id}:{ds.get('row_count', 0)}:{ds.get('updated_at', '')}"
    return get_app_cache().get_or_compute(org_id, "ai_insights", cache_key, lambda: AIService().industry_insights(ds), ttl_seconds=60)


@router.get("/anomalies/{dataset_id}")
def get_anomalies(dataset_id: str, user=Depends(get_current_user)):
    ds = DatasetDAO().get_by_id(dataset_id, user["organization_id"])
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    return AIService().detect_anomalies(ds)


@router.get("/data-quality/{dataset_id}")
def get_data_quality(dataset_id: str, user=Depends(get_current_user)):
    ds = DatasetDAO().get_by_id(dataset_id, user["organization_id"])
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    return AIService().data_quality_assistant(ds)


@router.get("/charts/{dataset_id}")
def get_chart_recommendations(dataset_id: str, user=Depends(get_current_user)):
    ds = DatasetDAO().get_by_id(dataset_id, user["organization_id"])
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    return AIService().smart_chart_recommendations(ds)


@router.post("/nl-builder")
def nl_report_builder(payload: NLReportBuilderRequest, user=Depends(get_current_user)):
    ds = DatasetDAO().get_by_id(payload.dataset_id, user["organization_id"])
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    res = AIService().nl_report_builder(ds, payload.prompt)
    AuditDAO().log(
        organization_id=user["organization_id"],
        action="nl_report_configured",
        resource_type="dataset",
        resource_id=ds["id"],
        user_id=user["id"],
        user_email=user["email"],
        level="info",
        details={"prompt": payload.prompt},
    )
    return res


@router.post("/email-draft")
def draft_email(payload: EmailDraftRequest, user=Depends(get_current_user)):
    rep = ReportDAO().get_by_id(payload.report_id, user["organization_id"])
    if not rep:
        raise HTTPException(status_code=404, detail="Report not found.")
    return AIService().draft_email(rep, payload.recipient_name, payload.tone)


@router.get("/history")
def list_ai_history(user=Depends(get_current_user)):
    items = AIInsightDAO().list_by_org(user["organization_id"], limit=50)
    return {"history": items}


@router.post("/automl")
def run_automl_benchmark(payload: AutoMLRequest, user=Depends(get_current_user)):
    org_id = user["organization_id"]
    ds = DatasetDAO().get_by_id(payload.dataset_id, org_id)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    cache_key = f"{payload.dataset_id}:{ds.get('row_count', 0)}:{payload.target_column or ''}"
    return get_app_cache().get_or_compute(
        org_id,
        "automl",
        cache_key,
        lambda: MLService().run_automl(ds, target_column=payload.target_column),
        ttl_seconds=120,
    )


@router.post("/predict")
def predict_what_if(payload: WhatIfPredictRequest, user=Depends(get_current_user)):
    ds = DatasetDAO().get_by_id(payload.dataset_id, user["organization_id"])
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    return MLService().predict_what_if(ds, target_column=payload.target_column, inputs=payload.inputs)


@router.post("/clusters")
def run_kmeans_clusters(payload: KMeansRequest, user=Depends(get_current_user)):
    org_id = user["organization_id"]
    ds = DatasetDAO().get_by_id(payload.dataset_id, org_id)
    if not ds:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    cache_key = f"{payload.dataset_id}:{ds.get('row_count', 0)}:{payload.n_clusters}"
    return get_app_cache().get_or_compute(
        org_id,
        "kmeans",
        cache_key,
        lambda: MLService().run_kmeans_segments(ds, n_clusters=payload.n_clusters),
        ttl_seconds=120,
    )
