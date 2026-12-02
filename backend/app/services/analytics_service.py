"""
Data Profiling, Filtering, Sorting, Quality Auditing, and Industry-Specific Analytics Service.
All metrics are strictly computed from real DataFrame values — never mocked or fabricated.
"""
import io
import math
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd


def _safe_float(val: Any, digits: int = 2) -> Optional[float]:
    if val is None or (isinstance(val, float) and (math.isnan(val) or math.isinf(val))):
        return None
    try:
        return round(float(val), digits)
    except Exception:
        return None


def parse_tabular_file(content: bytes, filename: str) -> pd.DataFrame:
    lower = filename.lower()
    if lower.endswith(".csv"):
        df = pd.read_csv(io.BytesIO(content))
    elif lower.endswith((".xlsx", ".xls")):
        df = pd.read_excel(io.BytesIO(content))
    else:
        raise ValueError("Unsupported file type. Please upload .csv or .xlsx/.xls files.")
    if df.empty or len(df.columns) == 0:
        raise ValueError("Uploaded file contains no data rows or columns.")
    # Normalize column headers gently while keeping readability
    df.columns = [str(c).strip() for c in df.columns]
    return df


def dataframe_to_records(df: pd.DataFrame) -> List[Dict[str, Any]]:
    cleaned = df.replace({np.nan: None})
    records: List[Dict[str, Any]] = []
    for row in cleaned.to_dict(orient="records"):
        clean_row = {}
        for k, v in row.items():
            if isinstance(v, (np.integer,)):
                clean_row[k] = int(v)
            elif isinstance(v, (np.floating,)):
                clean_row[k] = None if math.isnan(float(v)) else round(float(v), 4)
            elif isinstance(v, pd.Timestamp):
                clean_row[k] = v.isoformat()
            else:
                clean_row[k] = v
        records.append(clean_row)
    return records


def detect_sector(df: pd.DataFrame, hint: Optional[str] = None) -> str:
    if hint and hint != "general":
        return hint
    cols = " ".join(c.lower() for c in df.columns)
    if any(k in cols for k in ("student_id", "internship_readiness", "attendance_pct", "trainer_feedback", "cohort")):
        return "education"
    if any(k in cols for k in ("deal_id", "revenue_usd", "sales_rep", "profit_margin", "units_sold")):
        return "sales"
    if any(k in cols for k in ("budget_usd", "actual_spend", "variance_usd", "cost_center")):
        return "finance"
    if any(k in cols for k in ("sku_id", "stock_on_hand", "reorder_point", "warehouse")):
        return "inventory"
    if any(k in cols for k in ("ticket_id", "sla_target", "resolution_hours", "csat_score")):
        return "operations"
    return "general"


def profile_dataframe(df: pd.DataFrame, sector_hint: Optional[str] = None) -> Dict[str, Any]:
    row_count = int(len(df))
    col_count = int(len(df.columns))
    columns_schema: List[Dict[str, Any]] = []
    missing_total = 0
    quality_issues: List[Dict[str, Any]] = []

    for col in df.columns:
        series = df[col]
        null_count = int(series.isna().sum())
        missing_total += null_count
        unique_count = int(series.nunique(dropna=True))

        if pd.api.types.is_numeric_dtype(series):
            col_type = "numeric"
            non_null = series.dropna()
            stats = {
                "min": _safe_float(non_null.min()) if len(non_null) else None,
                "max": _safe_float(non_null.max()) if len(non_null) else None,
                "mean": _safe_float(non_null.mean()) if len(non_null) else None,
                "median": _safe_float(non_null.median()) if len(non_null) else None,
                "std": _safe_float(non_null.std()) if len(non_null) > 1 else 0.0,
            }
        else:
            col_type = "categorical" if unique_count <= max(20, int(row_count * 0.4)) else "text"
            top_vals = series.dropna().astype(str).value_counts().head(5).to_dict()
            stats = {"top_values": {str(k): int(v) for k, v in top_vals.items()}}

        if null_count > 0:
            pct = round((null_count / max(1, row_count)) * 100, 1)
            quality_issues.append(
                {
                    "issue_type": "missing_values",
                    "severity": "critical" if pct > 20 else "warning",
                    "column": col,
                    "count": null_count,
                    "message": f"Column '{col}' has {null_count} missing value(s) ({pct}% of rows).",
                    "remediation": f"Impute missing '{col}' values with median/mode or drop incomplete rows before distribution.",
                }
            )

        columns_schema.append(
            {
                "name": col,
                "type": col_type,
                "null_count": null_count,
                "unique_count": unique_count,
                **stats,
            }
        )

    dup_count = int(df.duplicated().sum())
    if dup_count > 0:
        quality_issues.append(
            {
                "issue_type": "duplicate_rows",
                "severity": "warning",
                "column": "*",
                "count": dup_count,
                "message": f"Detected {dup_count} exact duplicate row(s).",
                "remediation": "Deduplicate rows on primary identifier before aggregating KPIs.",
            }
        )

    # Check numeric IQR outliers for quality & anomalies
    numeric_cols = [c["name"] for c in columns_schema if c["type"] == "numeric"]
    for col in numeric_cols:
        s = pd.to_numeric(df[col], errors="coerce").dropna()
        if len(s) >= 8:
            q1, q3 = s.quantile(0.25), s.quantile(0.75)
            iqr = q3 - q1
            if iqr > 0:
                outliers = s[(s < q1 - 1.5 * iqr) | (s > q3 + 1.5 * iqr)]
                if len(outliers) > 0:
                    quality_issues.append(
                        {
                            "issue_type": "statistical_outliers",
                            "severity": "info",
                            "column": col,
                            "count": int(len(outliers)),
                            "message": f"'{col}' contains {len(outliers)} statistical outlier(s) outside [Q1-1.5*IQR, Q3+1.5*IQR].",
                            "remediation": "Review outlier records in AI Insights to determine whether they are genuine extremes or entry errors.",
                        }
                    )

    total_cells = max(1, row_count * col_count)
    completeness = 100.0 * (1.0 - (missing_total / total_cells))
    dup_penalty = min(20.0, (dup_count / max(1, row_count)) * 50.0)
    quality_score = round(max(0.0, min(100.0, completeness - dup_penalty)), 2)

    sector = detect_sector(df, sector_hint)
    summary = {
        "row_count": row_count,
        "column_count": col_count,
        "numeric_columns": numeric_cols,
        "categorical_columns": [c["name"] for c in columns_schema if c["type"] == "categorical"],
        "missing_cells": missing_total,
        "duplicate_rows": dup_count,
        "quality_score": quality_score,
        "quality_issues": quality_issues,
        "sector": sector,
    }
    return {
        "columns_schema": columns_schema,
        "profile_summary": summary,
        "data_quality_score": quality_score,
        "sector": sector,
    }


def apply_query_operations(
    rows: List[Dict[str, Any]],
    search: Optional[str] = None,
    filters: Optional[Dict[str, Any]] = None,
    sort_by: Optional[str] = None,
    sort_desc: bool = True,
) -> pd.DataFrame:
    df = pd.DataFrame(rows)
    if df.empty:
        return df

    if filters:
        for col, cond in filters.items():
            if col not in df.columns or cond is None or cond == "" or cond == "All":
                continue
            if isinstance(cond, dict):
                op = cond.get("op", "eq")
                val = cond.get("value")
                if op == "in" and isinstance(val, list) and val:
                    df = df[df[col].isin(val)]
                elif op == "lt" and val is not None:
                    df = df[pd.to_numeric(df[col], errors="coerce") < float(val)]
                elif op == "lte" and val is not None:
                    df = df[pd.to_numeric(df[col], errors="coerce") <= float(val)]
                elif op == "gt" and val is not None:
                    df = df[pd.to_numeric(df[col], errors="coerce") > float(val)]
                elif op == "gte" and val is not None:
                    df = df[pd.to_numeric(df[col], errors="coerce") >= float(val)]
                elif op == "eq" and val is not None:
                    df = df[df[col].astype(str) == str(val)]
            else:
                df = df[df[col].astype(str) == str(cond)]

    if search and search.strip():
        q = search.strip().lower()
        mask = df.apply(lambda r: any(q in str(v).lower() for v in r.values if v is not None), axis=1)
        df = df[mask]

    if sort_by and sort_by in df.columns:
        df = df.sort_values(by=sort_by, ascending=not sort_desc, na_position="last")

    return df


def compute_domain_analytics(rows: List[Dict[str, Any]], sector: str) -> Dict[str, Any]:
    """Compute grounded KPIs, distributions, and visualizations directly from dataset rows."""
    df = pd.DataFrame(rows)
    if df.empty:
        return {"kpis": [], "charts": {}, "highlights": [], "sector": sector}

    if sector == "education" and "internship_readiness_score" in df.columns:
        return _compute_ai_academy_analytics(df)
    if sector == "sales" and "revenue_usd" in df.columns:
        return _compute_sales_analytics(df)
    if sector == "finance" and "actual_spend_usd" in df.columns:
        return _compute_finance_analytics(df)
    if sector == "inventory" and "stock_on_hand" in df.columns:
        return _compute_inventory_analytics(df)
    if sector == "operations" and "resolution_hours" in df.columns:
        return _compute_operations_analytics(df)
    return _compute_generic_analytics(df, sector)


def _compute_ai_academy_analytics(df: pd.DataFrame) -> Dict[str, Any]:
    total = int(len(df))
    avg_readiness = round(float(df["internship_readiness_score"].mean()), 1)
    avg_att = round(float(df["attendance_pct"].mean()), 1)
    avg_tech = round(float(df["technical_skill_score"].mean()), 1)
    ready_count = int((df["readiness_tier"] == "Internship Ready").sum()) if "readiness_tier" in df.columns else 0
    at_risk_df = df[df["risk_status"].isin(["At Risk", "Watchlist"])] if "risk_status" in df.columns else df[df["attendance_pct"] < 75]
    strict_at_risk = df[df["risk_status"] == "At Risk"] if "risk_status" in df.columns else df[df["attendance_pct"] < 65]

    kpis = [
        {"label": "Total Students", "value": total, "subtext": "Enrolled across active cohorts", "tone": "neutral"},
        {"label": "Avg Readiness Index", "value": f"{avg_readiness}%", "subtext": f"Tech avg {avg_tech}%", "tone": "positive" if avg_readiness >= 75 else "warning"},
        {"label": "Internship Ready", "value": f"{ready_count} ({round(ready_count/max(1,total)*100)}%)", "subtext": "Score ≥ 85 & Attendance ≥ 85%", "tone": "positive"},
        {"label": "At-Risk / Watchlist", "value": f"{len(strict_at_risk)} / {len(at_risk_df)}", "subtext": "Students needing intervention", "tone": "critical" if len(strict_at_risk) > 0 else "positive"},
        {"label": "Mean Attendance", "value": f"{avg_att}%", "subtext": "Cohort attendance benchmark 85%", "tone": "neutral"},
    ]

    # Track breakdown
    track_stats = (
        df.groupby("track", as_index=False)
        .agg(
            students=("student_id", "count"),
            avg_readiness=("internship_readiness_score", "mean"),
            avg_attendance=("attendance_pct", "mean"),
            avg_tech=("technical_skill_score", "mean"),
            avg_project=("project_score", "mean"),
        )
        .round(1)
        .to_dict(orient="records")
    )

    # Cohort comparison
    cohort_stats = (
        df.groupby("cohort", as_index=False)
        .agg(
            students=("student_id", "count"),
            avg_readiness=("internship_readiness_score", "mean"),
            avg_attendance=("attendance_pct", "mean"),
            avg_assessment=("assessment_avg", "mean"),
            avg_delta=("improvement_delta", "mean"),
        )
        .round(1)
        .to_dict(orient="records")
    )

    # Readiness tier distribution
    tier_counts = df["readiness_tier"].value_counts().to_dict() if "readiness_tier" in df.columns else {}
    tier_distribution = [{"name": str(k), "value": int(v)} for k, v in tier_counts.items()]

    # Skill radar / gap profile
    skill_cols = [
        ("Attendance", "attendance_pct"),
        ("Assessments", "assessment_avg"),
        ("Python", "python_score"),
        ("SQL & ML", "sql_ml_score"),
        ("Projects", "project_score"),
        ("Initiative", "initiative_score"),
        ("Communication", "communication_score"),
    ]
    skill_profile = [
        {"skill": label, "average": round(float(df[col].mean()), 1), "benchmark": 82.0}
        for label, col in skill_cols
        if col in df.columns
    ]

    # Scatter: Attendance vs Readiness
    scatter_data = [
        {
            "name": r.get("full_name"),
            "attendance": r.get("attendance_pct"),
            "readiness": r.get("internship_readiness_score"),
            "tier": r.get("readiness_tier"),
            "track": r.get("track"),
        }
        for r in df.to_dict(orient="records")
    ]

    top_students = df.sort_values("internship_readiness_score", ascending=False).head(5)[
        ["student_id", "full_name", "track", "cohort", "internship_readiness_score", "attendance_pct", "improvement_delta"]
    ].to_dict(orient="records")

    at_risk_students = at_risk_df.sort_values("internship_readiness_score", ascending=True)[
        ["student_id", "full_name", "track", "cohort", "attendance_pct", "internship_readiness_score", "improvement_delta", "risk_status", "trainer_feedback"]
    ].to_dict(orient="records")

    return {
        "sector": "education",
        "kpis": kpis,
        "charts": {
            "by_track": track_stats,
            "by_cohort": cohort_stats,
            "tier_distribution": tier_distribution,
            "skill_profile": skill_profile,
            "attendance_vs_readiness": scatter_data,
        },
        "top_performers": top_students,
        "at_risk_records": at_risk_students,
        "highlights": [
            f"{ready_count} of {total} students ({round(ready_count/max(1,total)*100,1)}%) meet Internship Ready criteria.",
            f"{len(strict_at_risk)} students are critically At Risk with negative improvement momentum.",
            f"Lowest cohort skill average: {min(skill_profile, key=lambda x: x['average'])['skill']} ({min(skill_profile, key=lambda x: x['average'])['average']}%).",
        ],
    }


def _compute_sales_analytics(df: pd.DataFrame) -> Dict[str, Any]:
    total_rev = round(float(df["revenue_usd"].sum()), 2)
    avg_margin = round(float(df["profit_margin_pct"].mean()), 1)
    won = df[df["deal_stage"] == "Closed Won"] if "deal_stage" in df.columns else df
    win_rate = round(len(won) / max(1, len(df)) * 100, 1)
    total_units = int(df["units_sold"].sum()) if "units_sold" in df.columns else 0

    by_region = df.groupby("region", as_index=False).agg(revenue=("revenue_usd", "sum"), deals=("deal_id", "count"), margin=("profit_margin_pct", "mean")).round(1).to_dict(orient="records")
    by_month = df.groupby("month", as_index=False).agg(revenue=("revenue_usd", "sum"), units=("units_sold", "sum")).sort_values("month").round(1).to_dict(orient="records")
    by_product = df.groupby("product", as_index=False).agg(value=("revenue_usd", "sum")).rename(columns={"product": "name"}).round(1).to_dict(orient="records")

    return {
        "sector": "sales",
        "kpis": [
            {"label": "Total Pipeline Revenue", "value": f"${total_rev:,.0f}", "subtext": f"{len(df)} deals tracked", "tone": "positive"},
            {"label": "Closed-Won Rate", "value": f"{win_rate}%", "subtext": f"{len(won)} won deals", "tone": "positive" if win_rate >= 50 else "warning"},
            {"label": "Avg Profit Margin", "value": f"{avg_margin}%", "subtext": "Across all regions", "tone": "neutral"},
            {"label": "Total Units Sold", "value": total_units, "subtext": "License & connector volume", "tone": "neutral"},
        ],
        "charts": {"by_group": by_region, "trend": by_month, "distribution": by_product},
        "highlights": [
            f"Top revenue region: {max(by_region, key=lambda x: x['revenue'])['region']} (${max(by_region, key=lambda x: x['revenue'])['revenue']:,.0f}).",
            f"Average profit margin stands at {avg_margin}% with {win_rate}% deal win rate.",
        ],
    }


def _compute_finance_analytics(df: pd.DataFrame) -> Dict[str, Any]:
    total_budget = round(float(df["budget_usd"].sum()), 2)
    total_actual = round(float(df["actual_spend_usd"].sum()), 2)
    net_var = round(total_actual - total_budget, 2)
    var_pct = round((net_var / max(1.0, total_budget)) * 100, 2)
    flagged = int((df["approval_status"] == "Flagged Overbudget").sum()) if "approval_status" in df.columns else 0

    by_dept = df.groupby("department", as_index=False).agg(budget=("budget_usd", "sum"), actual=("actual_spend_usd", "sum"), variance=("variance_usd", "sum")).round(1).to_dict(orient="records")
    by_month = df.groupby("month", as_index=False).agg(budget=("budget_usd", "sum"), actual=("actual_spend_usd", "sum")).sort_values("month").round(1).to_dict(orient="records")

    return {
        "sector": "finance",
        "kpis": [
            {"label": "Total Budget", "value": f"${total_budget:,.0f}", "subtext": "Allocated period budget", "tone": "neutral"},
            {"label": "Actual Spend", "value": f"${total_actual:,.0f}", "subtext": f"Net variance {var_pct:+.1f}%", "tone": "warning" if var_pct > 5 else "positive"},
            {"label": "Net Variance", "value": f"${net_var:+,.0f}", "subtext": "Actual minus budget", "tone": "critical" if net_var > 0 else "positive"},
            {"label": "Overbudget Flags", "value": flagged, "subtext": "Entries > 15% variance", "tone": "critical" if flagged > 0 else "positive"},
        ],
        "charts": {"by_group": by_dept, "trend": by_month},
        "highlights": [
            f"Total actual spend is ${total_actual:,.0f} against ${total_budget:,.0f} budget ({var_pct:+.2f}%).",
            f"{flagged} department-month entries exceeded the 15% variance threshold.",
        ],
    }


def _compute_inventory_analytics(df: pd.DataFrame) -> Dict[str, Any]:
    total_skus = int(len(df))
    total_units = int(df["stock_on_hand"].sum())
    crit = int((df["stock_status"] == "Critical Low").sum()) if "stock_status" in df.columns else 0
    reorder = int((df["stock_status"] == "Reorder Needed").sum()) if "stock_status" in df.columns else 0
    avg_defect = round(float(df["defect_rate_pct"].mean()), 2)

    by_wh = df.groupby("warehouse", as_index=False).agg(stock=("stock_on_hand", "sum"), demand=("monthly_demand", "sum"), skus=("sku_id", "count")).round(1).to_dict(orient="records")
    by_status = [{"name": str(k), "value": int(v)} for k, v in df["stock_status"].value_counts().to_dict().items()]

    return {
        "sector": "inventory",
        "kpis": [
            {"label": "Active SKUs", "value": total_skus, "subtext": f"{total_units:,} total units on hand", "tone": "neutral"},
            {"label": "Critical Low SKUs", "value": crit, "subtext": "Immediate stockout risk", "tone": "critical" if crit > 0 else "positive"},
            {"label": "Reorder Queue", "value": reorder, "subtext": "At or below reorder point", "tone": "warning" if reorder > 0 else "positive"},
            {"label": "Avg Defect Rate", "value": f"{avg_defect}%", "subtext": "Supplier quality average", "tone": "neutral"},
        ],
        "charts": {"by_group": by_wh, "distribution": by_status},
        "highlights": [
            f"{crit} SKUs are critically low (<50% of reorder point) and {reorder} additional SKUs need replenishment.",
        ],
    }


def _compute_operations_analytics(df: pd.DataFrame) -> Dict[str, Any]:
    total = int(len(df))
    met = int((df["sla_met"] == "Yes").sum()) if "sla_met" in df.columns else 0
    sla_rate = round(met / max(1, total) * 100, 1)
    avg_res = round(float(df["resolution_hours"].mean()), 1)
    avg_csat = round(float(df["csat_score"].mean()), 2)

    by_team = df.groupby("team", as_index=False).agg(tickets=("ticket_id", "count"), avg_resolution=("resolution_hours", "mean"), avg_csat=("csat_score", "mean")).round(2).to_dict(orient="records")
    by_prio = [{"name": str(k), "value": int(v)} for k, v in df["priority"].value_counts().to_dict().items()]

    return {
        "sector": "operations",
        "kpis": [
            {"label": "Total Tickets", "value": total, "subtext": "Operational queue volume", "tone": "neutral"},
            {"label": "SLA Compliance", "value": f"{sla_rate}%", "subtext": f"{met}/{total} within target", "tone": "positive" if sla_rate >= 85 else "warning"},
            {"label": "Avg Resolution", "value": f"{avg_res}h", "subtext": "Mean time to resolve", "tone": "neutral"},
            {"label": "Mean CSAT", "value": f"{avg_csat}/5.0", "subtext": "Customer satisfaction", "tone": "positive" if avg_csat >= 4.2 else "warning"},
        ],
        "charts": {"by_group": by_team, "distribution": by_prio},
        "highlights": [
            f"Overall SLA compliance is {sla_rate}% with {avg_csat}/5.0 average CSAT.",
        ],
    }


def _compute_generic_analytics(df: pd.DataFrame, sector: str) -> Dict[str, Any]:
    num_cols = [c for c in df.columns if pd.api.types.is_numeric_dtype(df[c])]
    cat_cols = [c for c in df.columns if not pd.api.types.is_numeric_dtype(df[c]) and df[c].nunique() <= 20]
    kpis = [
        {"label": "Total Records", "value": int(len(df)), "subtext": f"{len(df.columns)} columns", "tone": "neutral"},
    ]
    for col in num_cols[:3]:
        kpis.append(
            {
                "label": f"Avg {col.replace('_', ' ').title()}",
                "value": round(float(df[col].mean()), 2),
                "subtext": f"Range: {round(float(df[col].min()), 1)} – {round(float(df[col].max()), 1)}",
                "tone": "neutral",
            }
        )
    charts: Dict[str, Any] = {}
    if cat_cols and num_cols:
        grp_col = cat_cols[0]
        val_col = num_cols[0]
        charts["by_group"] = (
            df.groupby(grp_col, as_index=False)[val_col]
            .mean()
            .round(2)
            .rename(columns={grp_col: "group", val_col: "value"})
            .head(12)
            .to_dict(orient="records")
        )
        charts["distribution"] = [
            {"name": str(k), "value": int(v)}
            for k, v in df[grp_col].value_counts().head(8).to_dict().items()
        ]
    return {"sector": sector, "kpis": kpis, "charts": charts, "highlights": [f"Dataset profiled with {len(df)} records across {len(df.columns)} attributes."]}
