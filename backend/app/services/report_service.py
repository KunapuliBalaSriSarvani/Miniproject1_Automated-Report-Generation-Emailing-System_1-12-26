"""
ReportService: Core business logic for report generation, metric calculation,
category-specific slicing, grouped rollups, export formatting, and comparison.
"""
from typing import Any, Dict, List, Optional

import pandas as pd

from app.dao.daos import AuditDAO, DatasetDAO, ReportDAO
from app.services.ai_service import AIService
from app.services.analytics_service import apply_query_operations, compute_domain_analytics, dataframe_to_records
from app.services.formatter_service import FormatterService


class ReportService:
    def __init__(self):
        self.report_dao = ReportDAO()
        self.dataset_dao = DatasetDAO()
        self.audit_dao = AuditDAO()
        self.ai_service = AIService()
        self.formatter = FormatterService()

    def _auto_intervention_filters(self, df: pd.DataFrame) -> Dict[str, Any]:
        if df.empty:
            return {}
        if "risk_status" in df.columns:
            return {"risk_status": {"op": "in", "value": ["At Risk", "Watchlist"]}}
        if "stock_status" in df.columns:
            return {"stock_status": {"op": "in", "value": ["Critical Low", "Reorder Needed"]}}
        if "approval_status" in df.columns:
            return {"approval_status": {"op": "eq", "value": "Flagged Overbudget"}}
        if "sla_met" in df.columns:
            return {"sla_met": {"op": "eq", "value": "No"}}
        if "deal_stage" in df.columns:
            return {"deal_stage": {"op": "in", "value": ["Negotiation", "Closed Lost"]}}
        return {}

    def generate_report(
        self,
        organization_id: str,
        dataset_id: str,
        title: str,
        report_type: str = "performance",
        fmt: str = "pdf",
        template_id: Optional[str] = None,
        customer_id: Optional[str] = None,
        created_by: Optional[str] = None,
        group_by: Optional[str] = None,
        selected_metrics: Optional[List[str]] = None,
        filters: Optional[Dict[str, Any]] = None,
        sort_by: Optional[str] = None,
        sort_desc: bool = True,
        search_query: Optional[str] = None,
        include_ai_summary: bool = True,
        notes: Optional[str] = None,
    ) -> Dict[str, Any]:
        dataset = self.dataset_dao.get_by_id(dataset_id, organization_id)
        if not dataset:
            raise ValueError("Dataset not found for organization.")

        raw_rows = dataset.get("rows_json") or []
        raw_df = pd.DataFrame(raw_rows)
        effective_filters = dict(filters or {})
        if report_type == "intervention" and not effective_filters and not search_query:
            effective_filters = self._auto_intervention_filters(raw_df)

        filtered_df = apply_query_operations(
            raw_rows,
            search=search_query,
            filters=effective_filters,
            sort_by=sort_by,
            sort_desc=sort_desc,
        )
        # Fallback if auto-intervention matched 0 rows
        if filtered_df.empty and not filters and effective_filters:
            effective_filters = {}
            filtered_df = apply_query_operations(raw_rows, search=search_query, sort_by=sort_by, sort_desc=sort_desc)

        filtered_rows = dataframe_to_records(filtered_df)
        sector = dataset.get("sector", "general")

        # Real calculated domain analytics on the filtered slice
        analytics = compute_domain_analytics(filtered_rows, sector)

        # Numeric summary stats strictly on selected_metrics (or default numeric cols)
        num_cols = [c for c in filtered_df.columns if pd.api.types.is_numeric_dtype(filtered_df[c])] if not filtered_df.empty else []
        target_metrics = [m for m in (selected_metrics or num_cols[:5]) if m in num_cols]
        if not target_metrics and num_cols:
            target_metrics = num_cols[:5]

        summary_stats: Dict[str, Any] = {}
        for col in target_metrics:
            s = pd.to_numeric(filtered_df[col], errors="coerce").dropna()
            if not s.empty:
                summary_stats[col] = {
                    "mean": round(float(s.mean()), 2),
                    "median": round(float(s.median()), 2),
                    "min": round(float(s.min()), 2),
                    "max": round(float(s.max()), 2),
                    "sum": round(float(s.sum()), 2),
                }

        # Group-by breakdown across selected metrics
        grouped_summary: List[Dict[str, Any]] = []
        custom_highlights: List[str] = []
        custom_kpis: List[Dict[str, Any]] = []

        if group_by and not filtered_df.empty and group_by in filtered_df.columns and target_metrics:
            grp = filtered_df.groupby(group_by, as_index=False)[target_metrics[:5]].mean().round(2)
            grp["record_count"] = filtered_df.groupby(group_by).size().values
            primary_m = target_metrics[0]
            grp = grp.sort_values(by=primary_m, ascending=False)
            grouped_summary = grp.to_dict(orient="records")

            if grouped_summary:
                top_g = grouped_summary[0]
                low_g = grouped_summary[-1]
                custom_highlights.append(
                    f"Grouped by {group_by.replace('_', ' ')}: highest {primary_m.replace('_', ' ')} is "
                    f"{top_g[group_by]} ({top_g[primary_m]}), lowest is {low_g[group_by]} ({low_g[primary_m]})."
                )
                custom_kpis.append({
                    "label": f"Top {group_by.replace('_', ' ').title()}",
                    "value": str(top_g[group_by]),
                    "subtext": f"{primary_m.replace('_', ' ')}: {top_g[primary_m]}",
                    "tone": "positive",
                })

        # Add metric-specific KPIs from selected_metrics so changing metrics visibly changes KPIs
        for m in target_metrics[:3]:
            if m in summary_stats:
                st = summary_stats[m]
                custom_kpis.append({
                    "label": f"Avg {m.replace('_', ' ').title()}",
                    "value": st["mean"],
                    "subtext": f"Min {st['min']} · Max {st['max']}",
                    "tone": "neutral",
                })

        if report_type == "intervention":
            custom_highlights.insert(
                0,
                f"Intervention focus: {len(filtered_rows)} flagged/at-risk record(s) isolated out of {len(raw_rows)} total records.",
            )
        elif report_type == "audit":
            custom_highlights.insert(
                0,
                f"Data Audit ({dataset.get('data_quality_score', 100)}% quality score): verified {len(target_metrics)} metrics across {len(filtered_rows)} records.",
            )

        merged_highlights = custom_highlights + [h for h in analytics.get("highlights", []) if h not in custom_highlights]
        merged_kpis = custom_kpis if (custom_kpis and (group_by or selected_metrics)) else analytics.get("kpis", [])
        if report_type in ("executive", "performance") and analytics.get("kpis"):
            # Blend domain headline KPIs with group_by/selected metric KPIs cleanly (max 5)
            seen_labels = {k["label"] for k in custom_kpis}
            for k in analytics.get("kpis", []):
                if k["label"] not in seen_labels and len(merged_kpis) < 5:
                    merged_kpis.append(k)
                    seen_labels.add(k["label"])

        ai_summary = {}
        if include_ai_summary:
            ai_summary = self.ai_service.executive_summary(
                {**dataset, "row_count": len(filtered_rows)},
                {"kpis": merged_kpis[:5], "highlights": merged_highlights[:5]},
                title,
            )

        slice_ds = {**dataset, "rows_json": filtered_rows, "row_count": len(filtered_rows)}
        anomalies_res = self.ai_service.detect_anomalies(slice_ds)
        recs_res = self.ai_service.actionable_recommendations(slice_ds, analytics)
        anomalies_list = anomalies_res.get("anomalies", [])[:5]
        recs_list = recs_res.get("recommendations", [])[:4]

        narrative_sections = self.ai_service.generate_narrative_sections(
            dataset=dataset,
            df=filtered_df,
            summary_stats=summary_stats,
            grouped_summary=grouped_summary,
            anomalies=anomalies_list,
            recommendations=recs_list,
            title=title,
            report_type=report_type,
            group_by=group_by,
            focus_question=notes,
        )

        correlations: List[Dict[str, Any]] = []
        if not filtered_df.empty and len(target_metrics) >= 2:
            correlations = self.ai_service.compute_correlations(filtered_df, target_metrics[-1], target_metrics)

        calculated_metrics = {
            "dataset_name": dataset.get("name"),
            "sector": sector,
            "report_type": report_type,
            "group_by": group_by,
            "selected_metrics": target_metrics,
            "kpis": merged_kpis[:5],
            "charts": analytics.get("charts", {}),
            "highlights": merged_highlights[:5],
            "narrative_sections": narrative_sections,
            "correlations": correlations,
            "anomalies": anomalies_list,
            "recommendations": recs_list,
            "summary_stats": summary_stats,
            "grouped_summary": grouped_summary,
            "top_performers": analytics.get("top_performers", []),
            "at_risk_records": analytics.get("at_risk_records", []),
            "preview_rows": filtered_rows[:50],
        }

        config = {
            "dataset_name": dataset.get("name"),
            "sector": sector,
            "group_by": group_by,
            "selected_metrics": target_metrics,
            "filters": effective_filters,
            "sort_by": sort_by,
            "sort_desc": sort_desc,
            "search_query": search_query,
            "notes": notes,
        }

        report_payload = {
            "organization_id": organization_id,
            "dataset_id": dataset_id,
            "template_id": template_id,
            "customer_id": customer_id,
            "created_by": created_by,
            "title": title,
            "report_type": report_type,
            "format": fmt,
            "status": "completed",
            "config": {**config, "requested_format": fmt},
            "calculated_metrics": calculated_metrics,
            "ai_summary": ai_summary,
            "row_count": len(filtered_rows),
        }
        try:
            report = self.report_dao.create(report_payload)
        except Exception as exc:
            # Graceful fallback if Supabase PostgreSQL still has 001_initial_schema format CHECK constraint ('pdf'|'excel'|'csv')
            if fmt == "docx" and any(k in str(exc).lower() for k in ("check", "23514", "reports_format_check")):
                report = self.report_dao.create({**report_payload, "format": "pdf"})
                report["format"] = "docx"
            else:
                raise

        self.audit_dao.log(
            organization_id=organization_id,
            action="report_generated",
            resource_type="report",
            resource_id=report["id"],
            user_id=created_by,
            level="success",
            details={"title": title, "format": fmt, "report_type": report_type, "group_by": group_by, "row_count": len(filtered_rows)},
        )
        return report

    def export_report_bytes(self, report: Dict[str, Any], organization_id: str, fmt: Optional[str] = None) -> bytes:
        target_fmt = (fmt or report.get("format") or "pdf").lower()
        dataset_id = report.get("dataset_id")
        rows: List[Dict[str, Any]] = []
        if dataset_id:
            dataset = self.dataset_dao.get_by_id(dataset_id, organization_id)
            if dataset:
                cfg = report.get("config") or {}
                df = apply_query_operations(
                    dataset.get("rows_json") or [],
                    search=cfg.get("search_query"),
                    filters=cfg.get("filters"),
                    sort_by=cfg.get("sort_by"),
                    sort_desc=cfg.get("sort_desc", True),
                )
                rows = dataframe_to_records(df)
        if not rows:
            rows = (report.get("calculated_metrics") or {}).get("preview_rows", [])
        return self.formatter.export_report(report, rows, target_fmt)
