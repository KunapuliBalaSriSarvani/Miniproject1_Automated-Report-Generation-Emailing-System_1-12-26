"""Comprehensive Backend API & AI Engine Test Suite."""
import io
import os
import sys
import pytest
from fastapi.testclient import TestClient

# Force isolated local test DB before importing app
os.environ["APP_STORAGE_MODE"] = "local"
os.environ["LOCAL_DB_PATH"] = "backend/data/test_reportflow.db"

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    test_db = os.path.abspath(os.path.join(BACKEND_DIR, "data", "test_reportflow.db"))
    if os.path.exists(test_db):
        os.remove(test_db)
    with TestClient(app) as c:
        yield c
    if os.path.exists(test_db):
        os.remove(test_db)


def _auth_headers(client: TestClient) -> dict:
    resp = client.post("/api/auth/demo")
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_and_demo_auth(client):
    h = client.get("/health")
    assert h.status_code == 200
    assert h.json()["status"] == "ok"

    headers = _auth_headers(client)
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["user"]["email"] == "demo@reportflow.app"


def test_overview_and_40_student_ai_academy_dataset(client):
    headers = _auth_headers(client)
    ov = client.get("/api/dashboard/overview", headers=headers)
    assert ov.status_code == 200
    data = ov.json()
    assert data["active_dataset"]["row_count"] == 40
    assert data["active_dataset"]["sector"] == "education"
    assert len(data["analytics"]["kpis"]) >= 4
    assert len(data["analytics"]["at_risk_records"]) > 0


def test_multi_sector_sample_imports_and_csv_upload(client):
    headers = _auth_headers(client)
    for key in ["sales", "finance", "inventory", "operations"]:
        r = client.post("/api/datasets/import-sample", json={"sample_key": key}, headers=headers)
        assert r.status_code == 200
        assert r.json()["dataset"]["row_count"] > 0

    # Upload custom CSV
    csv_bytes = b"region,revenue,units,margin\nNorth,12000,10,45\nSouth,18500,15,52\nWest,9400,8,39\n"
    up = client.post(
        "/api/datasets/upload",
        files={"file": ("custom_sales.csv", io.BytesIO(csv_bytes), "text/csv")},
        data={"name": "Custom Upload Test", "sector": "sales", "make_active": "false"},
        headers=headers,
    )
    assert up.status_code == 200
    assert up.json()["dataset"]["row_count"] == 3


def test_all_ai_features_on_ai_academy(client):
    headers = _auth_headers(client)
    ds_list = client.get("/api/datasets", headers=headers).json()["datasets"]
    academy_ds = next(d for d in ds_list if "AI Academy" in d["name"])
    ds_id = academy_ds["id"]

    # 1. Ask Your Data (including Cohort-B entity filtering)
    ask = client.post("/api/ai/ask", json={"dataset_id": ds_id, "question": "Which students are at risk?"}, headers=headers)
    assert ask.status_code == 200
    assert len(ask.json()["evidence_rows"]) > 0
    assert ask.json()["engine_mode"] in ("llm", "rule_based")

    ask_cohort_b = client.post(
        "/api/ai/ask",
        json={"dataset_id": ds_id, "question": "Who are the top performers by internship readiness from cohort B?"},
        headers=headers,
    )
    assert ask_cohort_b.status_code == 200
    b_rows = ask_cohort_b.json()["evidence_rows"]
    assert len(b_rows) > 0
    assert all("Cohort-B" in r["cohort"] for r in b_rows)

    # 2. Industry Insights + Anomalies + Recommendations + Quality + Charts
    ins = client.get(f"/api/ai/insights/{ds_id}", headers=headers)
    assert ins.status_code == 200
    body = ins.json()
    assert len(body["anomalies"]) > 0
    assert len(body["recommendations"]) > 0
    assert body["data_quality"]["quality_score"] > 0
    assert len(body["chart_recommendations"]) > 0

    # 3. NL Report Builder
    nl = client.post(
        "/api/ai/nl-builder",
        json={"dataset_id": ds_id, "prompt": "Create an Excel report for at risk students grouped by track"},
        headers=headers,
    )
    assert nl.status_code == 200
    assert nl.json()["config"]["format"] == "excel"


def test_report_generation_exports_compare_and_email_retry(client):
    headers = _auth_headers(client)
    ds_list = client.get("/api/datasets", headers=headers).json()["datasets"]
    academy_ds = next(d for d in ds_list if "AI Academy" in d["name"])
    ds_id = academy_ds["id"]

    r1 = client.post(
        "/api/reports/generate",
        json={
            "dataset_id": ds_id,
            "title": "Cohort A & B Full Review",
            "report_type": "performance",
            "format": "pdf",
            "group_by": "track",
        },
        headers=headers,
    )
    assert r1.status_code == 200
    rep1_id = r1.json()["report"]["id"]

    r2 = client.post(
        "/api/reports/generate",
        json={
            "dataset_id": ds_id,
            "title": "At-Risk Watchlist Slice",
            "report_type": "intervention",
            "format": "excel",
            "filters": {"risk_status": {"op": "in", "value": ["At Risk", "Watchlist"]}},
        },
        headers=headers,
    )
    assert r2.status_code == 200
    rep2_id = r2.json()["report"]["id"]

    # Export PDF, Excel, CSV
    for fmt in ("pdf", "excel", "csv"):
        exp = client.get(f"/api/reports/{rep1_id}/export?format={fmt}", headers=headers)
        assert exp.status_code == 200
        assert len(exp.content) > 100

    # Compare Reports
    cmp = client.post("/api/reports/compare", json={"report_a_id": rep1_id, "report_b_id": rep2_id}, headers=headers)
    assert cmp.status_code == 200
    assert len(cmp.json()["comparison"]["metric_deltas"]) > 0

    # AI Email Draft + Send + Retry
    draft = client.post("/api/ai/email-draft", json={"report_id": rep1_id, "recipient_name": "Karunakar", "tone": "executive"}, headers=headers)
    assert draft.status_code == 200
    assert "subject" in draft.json()

    send = client.post(
        "/api/emails/send",
        json={"report_id": rep1_id, "recipients": ["stakeholder@aiacademy.edu"], "subject": draft.json()["subject"], "body": draft.json()["body"]},
        headers=headers,
    )
    assert send.status_code == 200
    log_id = send.json()["email_logs"][0]["id"]

    retry = client.post(f"/api/emails/{log_id}/retry", headers=headers)
    assert retry.status_code == 200
    assert retry.json()["email_log"]["retry_count"] == 1

    del_log = client.delete(f"/api/emails/{log_id}", headers=headers)
    assert del_log.status_code == 200
    assert del_log.json()["deleted"] is True


def test_schedules_templates_customers_activity_settings(client):
    headers = _auth_headers(client)
    ds_list = client.get("/api/datasets", headers=headers).json()["datasets"]
    ds_id = ds_list[0]["id"]

    sched = client.post(
        "/api/schedules",
        json={
            "name": "Daily Morning Ops",
            "dataset_id": ds_id,
            "report_title": "Daily Automated Digest",
            "report_type": "performance",
            "format": "pdf",
            "frequency": "daily",
            "run_time": "09:00",
            "recipients": ["ops@reportflow.app"],
        },
        headers=headers,
    )
    assert sched.status_code == 200
    sched_id = sched.json()["schedule"]["id"]

    run_now = client.post(f"/api/schedules/{sched_id}/run-now", headers=headers)
    assert run_now.status_code == 200

    assert client.get("/api/templates", headers=headers).status_code == 200
    assert client.get("/api/customers", headers=headers).status_code == 200
    assert client.get("/api/activity", headers=headers).status_code == 200
    assert client.get("/api/settings", headers=headers).status_code == 200


def test_distinct_reports_by_category_and_group_by(client):
    headers = _auth_headers(client)
    inv_res = client.post("/api/datasets/import-sample", json={"sample_key": "inventory"}, headers=headers)
    assert inv_res.status_code == 200
    inv_id = inv_res.json()["dataset"]["id"]

    r_int = client.post(
        "/api/reports/generate",
        json={
            "dataset_id": inv_id,
            "title": "Warehouse Stockout Intervention",
            "report_type": "intervention",
            "format": "pdf",
            "group_by": "warehouse",
            "selected_metrics": ["stock_on_hand", "reorder_point"],
        },
        headers=headers,
    )
    assert r_int.status_code == 200
    rep_int = r_int.json()["report"]

    r_aud = client.post(
        "/api/reports/generate",
        json={
            "dataset_id": inv_id,
            "title": "Supplier Defect Audit",
            "report_type": "audit",
            "format": "excel",
            "group_by": "supplier",
            "selected_metrics": ["defect_rate_pct", "lead_time_days"],
        },
        headers=headers,
    )
    assert r_aud.status_code == 200
    rep_aud = r_aud.json()["report"]

    assert rep_int["row_count"] < rep_aud["row_count"]
    assert "warehouse" in rep_int["calculated_metrics"]["grouped_summary"][0]
    assert "supplier" in rep_aud["calculated_metrics"]["grouped_summary"][0]
    assert client.get(f"/api/reports/{rep_int['id']}/export?format=pdf", headers=headers).status_code == 200
    assert client.get(f"/api/reports/{rep_aud['id']}/export?format=excel", headers=headers).status_code == 200


def test_house_prices_correlation_qa_and_narrative_report(client):
    headers = _auth_headers(client)
    csv_bytes = (
        b"Age,Area,Price,Bedrooms,Location,Bathrooms\n"
        b"5,1922,7471000,3,Vijayawada,4\n"
        b"8,2920,19180000,4,Bengaluru,4\n"
        b"15,2318,12780000,4,Chennai,4\n"
        b"3,1325,6736000,3,Visakhapatnam,3\n"
        b"2,1116,5815000,2,Hyderabad,2\n"
        b"27,2020,10363000,3,Hyderabad,2\n"
    )
    up = client.post(
        "/api/datasets/upload",
        files={"file": ("house_prices_500.csv", io.BytesIO(csv_bytes), "text/csv")},
        data={"name": "house_prices_500", "sector": "sales", "make_active": "false"},
        headers=headers,
    )
    assert up.status_code == 200
    ds_id = up.json()["dataset"]["id"]

    ask = client.post(
        "/api/ai/ask",
        json={
            "dataset_id": ds_id,
            "question": "Which features have the strongest correlation with SalePrice? Does overall quality (OverallQual) affect house prices?",
        },
        headers=headers,
    )
    assert ask.status_code == 200
    body = ask.json()
    assert "Price" in body["answer"]
    assert "Area" in body["answer"]
    assert "OverallQual" in body["answer"]
    assert body["evidence_rows"][0]["feature"] == "Area"

    rep = client.post(
        "/api/reports/generate",
        json={
            "dataset_id": ds_id,
            "title": "House Prices Regression Drivers",
            "report_type": "audit",
            "format": "pdf",
            "group_by": "Location",
            "notes": "Which features correlate strongest with Price?",
        },
        headers=headers,
    )
    assert rep.status_code == 200
    cm = rep.json()["report"]["calculated_metrics"]
    assert cm["narrative_sections"]["drivers_prose"]
    assert cm["narrative_sections"]["question_prose"]
    assert client.get(f"/api/reports/{rep.json()['report']['id']}/export?format=pdf", headers=headers).status_code == 200


def test_word_docx_export_automl_whatif_kmeans_and_composable_qa(client):
    headers = _auth_headers(client)
    csv_bytes = (
        b"Age,Area,Price,Bedrooms,Location,Bathrooms\n"
        b"5,1922,7471000,3,Vijayawada,4\n"
        b"8,2920,19180000,4,Bengaluru,4\n"
        b"15,2318,12780000,4,Chennai,4\n"
        b"3,1325,6736000,3,Visakhapatnam,3\n"
        b"2,1116,5815000,2,Hyderabad,2\n"
        b"27,2020,10363000,3,Hyderabad,2\n"
        b"6,1850,9200000,3,Chennai,3\n"
        b"4,2600,16500000,4,Bengaluru,4\n"
        b"9,1450,6950000,3,Vijayawada,2\n"
        b"12,1700,8250000,3,Hyderabad,3\n"
    )
    up = client.post(
        "/api/datasets/upload",
        files={"file": ("unseen_real_estate.csv", io.BytesIO(csv_bytes), "text/csv")},
        data={"name": "unseen_real_estate", "sector": "sales", "make_active": "false"},
        headers=headers,
    )
    assert up.status_code == 200
    ds_id = up.json()["dataset"]["id"]

    # 1. Composable multi-clause Ask Data queries on unseen CSV
    q1 = client.post(
        "/api/ai/ask",
        json={"dataset_id": ds_id, "question": "average Price by Location where Bedrooms >= 3"},
        headers=headers,
    )
    assert q1.status_code == 200
    b1 = q1.json()
    assert b1["computed_facts"]["grouped_by"] == "Location"
    assert b1["computed_facts"]["matching_rows"] == 9  # excludes the 1 row with Bedrooms=2

    q2 = client.post(
        "/api/ai/ask",
        json={"dataset_id": ds_id, "question": "top 2 most expensive properties"},
        headers=headers,
    )
    assert q2.status_code == 200
    assert len(q2.json()["evidence_rows"]) == 2
    assert q2.json()["evidence_rows"][0]["Location"] == "Bengaluru"

    # 2. Scikit-Learn AutoML Benchmark + What-If Predictor
    ml = client.post("/api/ai/automl", json={"dataset_id": ds_id, "target_column": "Price"}, headers=headers)
    assert ml.status_code == 200
    ml_data = ml.json()
    assert ml_data["target_column"] == "Price"
    assert ml_data["task_type"] == "regression"
    assert len(ml_data["model_comparison"]) == 2
    assert len(ml_data["feature_importances"]) > 0

    pred = client.post(
        "/api/ai/predict",
        json={
            "dataset_id": ds_id,
            "target_column": "Price",
            "inputs": {"Area": 2500, "Bedrooms": 4, "Bathrooms": 3, "Age": 5, "Location": "Bengaluru"},
        },
        headers=headers,
    )
    assert pred.status_code == 200
    assert isinstance(pred.json()["predicted_value"], (int, float))
    assert pred.json()["predicted_value"] > 0

    # 3. Unsupervised K-Means + PCA 2D Segmentation
    cl = client.post("/api/ai/clusters", json={"dataset_id": ds_id, "n_clusters": 3}, headers=headers)
    assert cl.status_code == 200
    assert len(cl.json()["clusters"]) == 3
    assert len(cl.json()["points"]) == 10

    # 4. Generate Word (.docx) Report & Export + Email Attachment
    wrep = client.post(
        "/api/reports/generate",
        json={
            "dataset_id": ds_id,
            "title": "Unseen Real Estate Word Brief",
            "report_type": "executive",
            "format": "docx",
            "group_by": "Location",
            "notes": "Compare property prices across Bengaluru and Hyderabad.",
        },
        headers=headers,
    )
    assert wrep.status_code == 200
    wrep_id = wrep.json()["report"]["id"]

    exp = client.get(f"/api/reports/{wrep_id}/export?format=docx", headers=headers)
    assert exp.status_code == 200
    assert "wordprocessingml.document" in exp.headers["content-type"]
    assert exp.content[:2] == b"PK"  # Valid .docx OpenXML archive

    mail = client.post(
        "/api/emails/send",
        json={
            "report_id": wrep_id,
            "recipients": ["reviewer@company.com", "director@company.com"],
            "cc": ["manager@company.com"],
            "bcc": ["archive@company.com"],
            "format": "docx",
        },
        headers=headers,
    )
    assert mail.status_code == 200
    assert mail.json()["email_logs"][0]["attachment_format"] == "docx"
    assert "CC: manager@company.com" in mail.json()["email_logs"][0]["sent_to"]
    assert "BCC: 1" in mail.json()["email_logs"][0]["sent_to"]


def test_top_performers_filtered_cohort_and_large_6500_row_speed(client):
    import time

    headers = _auth_headers(client)
    ds_list = client.get("/api/datasets", headers=headers).json()["datasets"]
    academy_ds = next(d for d in ds_list if "AI Academy" in d["name"])

    # Exact regression test for screenshot question: must return ranked students inside Cohort A, not a 1-row groupby!
    ask = client.post(
        "/api/ai/ask",
        json={"dataset_id": academy_ds["id"], "question": "Who are the top performers by internship readiness from cohort A?"},
        headers=headers,
    )
    assert ask.status_code == 200
    body = ask.json()
    assert body["computed_facts"].get("ranked_by") == "internship_readiness_score"
    assert len(body["evidence_rows"]) > 1
    assert all("Cohort-A" in r.get("cohort", "") for r in body["evidence_rows"])

    # Benchmark 6,500+ row CSV upload + dataset preview + predictive ML + segmentation speed
    lines = ["id,segment,units,price,margin\n"]
    for i in range(6600):
        seg = ("North", "South", "East", "West")[i % 4]
        units = 10 + (i % 50)
        price = 500 + units * 25 + (i % 7) * 15
        margin = round(18.5 + (i % 15) * 0.8, 2)
        lines.append(f"ROW-{i},{seg},{units},{price},{margin}\n")
    big_csv = "".join(lines).encode("utf-8")

    t0 = time.monotonic()
    up = client.post(
        "/api/datasets/upload",
        files={"file": ("enterprise_6600.csv", io.BytesIO(big_csv), "text/csv")},
        data={"name": "enterprise_6600", "sector": "sales", "make_active": "false"},
        headers=headers,
    )
    assert up.status_code == 200
    big_id = up.json()["dataset"]["id"]

    # Default view, ML forecast & segmentation must run fast thanks to 1,200-row sampling & cache
    view = client.get(f"/api/datasets/{big_id}", headers=headers)
    assert view.status_code == 200
    assert view.json()["total_filtered"] == 6600

    ml = client.post("/api/ai/automl", json={"dataset_id": big_id, "target_column": "price"}, headers=headers)
    assert ml.status_code == 200
    assert "r2" in ml.json()["best_metrics"]

    cl = client.post("/api/ai/clusters", json={"dataset_id": big_id, "n_clusters": 3}, headers=headers)
    assert cl.status_code == 200
    assert cl.json()["clusters"][0]["size"] > 0
    elapsed = time.monotonic() - t0
    assert elapsed < 12.0  # Full 6,600-row upload + view + ML + segments completes cleanly under 12s
