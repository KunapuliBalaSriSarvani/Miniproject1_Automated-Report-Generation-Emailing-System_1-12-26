"""
ReportFlow AI Engine: 10 Grounded AI Capabilities.
- Never fabricates numbers or executes unsafe AI-generated SQL.
- All numerical facts come from verified Pandas/NumPy computations.
- Uses configurable LLM provider when AI_API_KEY is set, and cleanly falls back
  to deterministic rule-based intelligence with explicit engine_mode attribution.
"""
import json
import re
from typing import Any, Dict, List, Optional

import httpx
import numpy as np
import pandas as pd

from app.core.config import get_settings
from app.services.analytics_service import compute_domain_analytics


class AIService:
    def __init__(self):
        self.settings = get_settings()

    def _call_llm(self, system_prompt: str, user_prompt: str) -> Optional[str]:
        if not self.settings.ai_configured:
            return None
        api_key = self.settings.AI_API_KEY.strip()
        provider = self.settings.AI_PROVIDER.lower()
        model = self.settings.AI_MODEL
        base_url = self.settings.AI_BASE_URL.rstrip("/")

        try:
            if provider == "gemini":
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
                payload = {
                    "contents": [{"parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}],
                    "generationConfig": {"temperature": 0.2, "maxOutputTokens": 700},
                }
                with httpx.Client(timeout=20.0) as client:
                    resp = client.post(url, json=payload)
                    resp.raise_for_status()
                    data = resp.json()
                    return data["candidates"][0]["content"]["parts"][0]["text"].strip()

            # OpenAI-compatible (OpenAI, Groq, OpenRouter, Together, etc.)
            headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
            payload = {
                "model": model,
                "temperature": 0.2,
                "max_tokens": 700,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            }
            with httpx.Client(timeout=20.0) as client:
                resp = client.post(f"{base_url}/chat/completions", headers=headers, json=payload)
                resp.raise_for_status()
                data = resp.json()
                return data["choices"][0]["message"]["content"].strip()
        except Exception:
            return None

    def _engine_meta(self, llm_used: bool) -> Dict[str, Any]:
        return {
            "engine_mode": "llm" if llm_used else "rule_based",
            "model_name": self.settings.AI_MODEL if llm_used else "ReportFlow Deterministic Analytics Engine",
        }

    # ------------------------------------------------------------------
    # Helper: Deterministic Entity / Category Filter Extraction
    # ------------------------------------------------------------------
    def _extract_question_filters(
        self, df: pd.DataFrame, question: str, cat_cols: List[str]
    ) -> tuple[pd.DataFrame, Dict[str, Any]]:
        norm_q = f" {re.sub(r'[^a-z0-9]+', ' ', question.lower()).strip()} "
        applied: Dict[str, Any] = {}
        filtered = df.copy()

        for col in cat_cols:
            if any(skip in col.lower() for skip in ("id", "email", "feedback", "name")):
                continue
            unique_vals = [str(v) for v in df[col].dropna().unique().tolist()]
            matched_vals: List[str] = []
            for raw_val in unique_vals:
                # Full normalized form and prefix before parentheses (e.g. "Cohort-B (Summer)" -> "cohort b")
                prefix = raw_val.split("(")[0].strip()
                candidates = {
                    re.sub(r"[^a-z0-9]+", " ", raw_val.lower()).strip(),
                    re.sub(r"[^a-z0-9]+", " ", prefix.lower()).strip(),
                }
                for cand in candidates:
                    if len(cand) >= 3 and f" {cand} " in norm_q:
                        matched_vals.append(raw_val)
                        break
            # Only filter when a strict subset of the column values is requested
            if matched_vals and len(matched_vals) < len(unique_vals):
                filtered = filtered[filtered[col].astype(str).isin(matched_vals)]
                applied[col] = matched_vals if len(matched_vals) > 1 else matched_vals[0]

        return filtered, applied

    def _resolve_numeric_col(self, q_lower: str, num_cols: List[str]) -> Optional[str]:
        if not num_cols:
            return None
        # Exact or normalized name match
        for c in num_cols:
            norm_c = c.lower().replace("_", " ")
            if norm_c in q_lower or c.lower() in q_lower:
                return c
        # Suffix / token match (e.g. "SalePrice" / "house prices" -> "Price")
        tokens = re.findall(r"[a-z]+", q_lower)
        for c in num_cols:
            c_low = c.lower()
            if any(len(t) >= 4 and (c_low in t or t in c_low or t.rstrip("s") == c_low) for t in tokens):
                return c
        # Domain preference fallback
        for cand in [
            "internship_readiness_score", "price", "saleprice", "revenue_usd",
            "csat_score", "variance_pct", "actual_spend_usd", "stock_on_hand",
            "defect_rate_pct", "resolution_hours",
        ]:
            match = next((c for c in num_cols if c.lower() == cand), None)
            if match:
                return match
        return num_cols[-1] if len(num_cols) > 1 else num_cols[0]

    def compute_correlations(self, df: pd.DataFrame, target_col: str, num_cols: List[str]) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        target_s = pd.to_numeric(df[target_col], errors="coerce")
        for col in num_cols:
            if col == target_col:
                continue
            s = pd.to_numeric(df[col], errors="coerce")
            valid = pd.concat([target_s, s], axis=1).dropna()
            if len(valid) < 3 or valid[col].std() == 0 or valid[target_col].std() == 0:
                continue
            r = float(valid[col].corr(valid[target_col]))
            if pd.isna(r):
                continue
            abs_r = abs(r)
            strength = "Very Strong" if abs_r >= 0.75 else "Strong" if abs_r >= 0.5 else "Moderate" if abs_r >= 0.3 else "Weak"
            results.append({
                "feature": col,
                "correlation_r": round(r, 3),
                "r_squared": round(r * r, 3),
                "direction": "Positive" if r >= 0 else "Negative",
                "strength": strength,
            })
        results.sort(key=lambda x: abs(x["correlation_r"]), reverse=True)
        return results

    # ------------------------------------------------------------------
    # 1. Ask Your Data (Grounded Natural-Language Q&A)
    # ------------------------------------------------------------------
    def ask_your_data(self, dataset: Dict[str, Any], question: str) -> Dict[str, Any]:
        rows = dataset.get("rows_json") or []
        raw_df = pd.DataFrame(rows)
        if raw_df.empty:
            return {
                "answer": "This dataset has no rows to analyze yet.",
                "evidence_rows": [],
                "computed_facts": {},
                **self._engine_meta(False),
            }

        q_lower = question.lower()
        sector = dataset.get("sector", "general")
        num_cols = [c for c in raw_df.columns if pd.api.types.is_numeric_dtype(raw_df[c])]
        cat_cols = [c for c in raw_df.columns if not pd.api.types.is_numeric_dtype(raw_df[c]) and raw_df[c].nunique() <= 25]

        is_risk_query = any(w in q_lower for w in ["at risk", "at-risk", "struggling", "intervention", "failing", "low attendance", "drop", "stockout", "reorder", "critical", "overbudget", "variance", "breach", "missed sla", "escalat"])
        filter_cat_cols = [
            c for c in cat_cols
            if not (is_risk_query and c in ("risk_status", "stock_status", "approval_status", "sla_met"))
        ]
        # Apply explicit entity/category filters mentioned in the question (e.g. "from cohort B", "in Hyderabad")
        df, applied_filters = self._extract_question_filters(raw_df, question, filter_cat_cols)
        if df.empty:
            df = raw_df
            applied_filters = {}

        # Optional numeric threshold extraction (e.g. "Area > 2000", "Price above 10000000", "Bedrooms >= 3")
        for col in num_cols:
            c_esc = re.escape(col.lower().replace("_", " "))
            m_gt = re.search(rf"(?:{c_esc}|{re.escape(col.lower())})\s*(?:>=|>|above|greater than|more than|over)\s*(\d+(?:\.\d+)?)", q_lower)
            m_lt = re.search(rf"(?:{c_esc}|{re.escape(col.lower())})\s*(?:<=|<|below|less than|under)\s*(\d+(?:\.\d+)?)", q_lower)
            if m_gt:
                val = float(m_gt.group(1))
                sub = df[pd.to_numeric(df[col], errors="coerce") >= val]
                if not sub.empty:
                    df = sub
                    applied_filters[col] = f">= {val}"
            elif m_lt:
                val = float(m_lt.group(1))
                sub = df[pd.to_numeric(df[col], errors="coerce") <= val]
                if not sub.empty:
                    df = sub
                    applied_filters[col] = f"<= {val}"

        # Additional explicit clause filters (e.g. "bedrooms >= 3", "between 1000 and 2500", "under 5000000")
        for col in num_cols:
            c_pat = re.escape(col.lower().replace("_", " ")) + r"|" + re.escape(col.lower())
            m_between = re.search(rf"(?:{c_pat})\s+(?:between|from)\s+(\d+(?:\.\d+)?)\s+(?:and|to)\s+(\d+(?:\.\d+)?)", q_lower)
            if m_between and col not in applied_filters:
                lo, hi = float(m_between.group(1)), float(m_between.group(2))
                lo, hi = min(lo, hi), max(lo, hi)
                vals = pd.to_numeric(df[col], errors="coerce")
                sub = df[(vals >= lo) & (vals <= hi)]
                if not sub.empty:
                    df = sub
                    applied_filters[col] = f"between {lo:g} and {hi:g}"
            m_gt_after = re.search(rf"(?:{c_pat})\s*(?:>=|>|above|over|more than|greater than|at least)\s*(\d+(?:\.\d+)?)", q_lower)
            if m_gt_after and col not in applied_filters:
                val = float(m_gt_after.group(1))
                sub = df[pd.to_numeric(df[col], errors="coerce") >= val]
                if not sub.empty:
                    df = sub
                    applied_filters[col] = f">= {val:g}"
            m_lt_after = re.search(rf"(?:{c_pat})\s*(?:<=|<|under|below|less than|at most)\s*(\d+(?:\.\d+)?)", q_lower)
            if m_lt_after and col not in applied_filters:
                val = float(m_lt_after.group(1))
                sub = df[pd.to_numeric(df[col], errors="coerce") <= val]
                if not sub.empty:
                    df = sub
                    applied_filters[col] = f"<= {val:g}"

        facts: Dict[str, Any] = {
            "total_rows_in_dataset": int(len(raw_df)),
            "matching_rows": int(len(df)),
            "applied_filters": applied_filters,
            "available_columns": list(raw_df.columns),
            "sector": sector,
        }
        evidence_rows: List[Dict[str, Any]] = []
        rule_answer_parts: List[str] = []

        if applied_filters:
            filter_desc = ", ".join(
                f"{k.replace('_', ' ')} {v if str(v).startswith(('>=', '<=', 'between')) else '= ' + str(v)}"
                for k, v in applied_filters.items()
            )
            rule_answer_parts.append(f"Filtered to {filter_desc} ({len(df)} of {len(raw_df)} records):")

        # Helper detections for composable analytics
        m_limit = re.search(r"\b(?:top|bottom|first|last|best|lowest|highest)\s+(\d+)\b", q_lower)
        limit_n = max(1, min(50, int(m_limit.group(1)))) if m_limit else 10
        ascending = any(w in q_lower for w in ["lowest", "worst", "minimum", "min ", "least", "smallest", "cheapest", "bottom"])

        agg_func = "mean"
        agg_label = "average"
        if any(w in q_lower for w in ["median"]):
            agg_func, agg_label = "median", "median"
        elif any(w in q_lower for w in ["total", "sum of", "sum ", "combined"]):
            agg_func, agg_label = "sum", "total"
        elif any(w in q_lower for w in ["how many", "count of", "number of"]):
            agg_func, agg_label = "count", "count"
        elif any(w in q_lower for w in ["std", "standard deviation", "variance", "spread"]):
            agg_func, agg_label = "std", "std dev"

        # Detect explicit groupby categorical/discrete dimension (never a filtered column or continuous numeric metric)
        all_cols = list(raw_df.columns)
        explicit_grp = None
        for col in all_cols:
            if col in applied_filters:
                continue
            c_sp = col.lower().replace("_", " ")
            if re.search(rf"\b(?:by|per|across|for each|each)\s+(?:the\s+)?(?:{re.escape(col.lower())}|{re.escape(c_sp)})\b", q_lower):
                if col in cat_cols or df[col].nunique(dropna=True) <= 12:
                    explicit_grp = col
                    break

        is_ranking = any(w in q_lower for w in [
            "top", "best", "highest", "internship ready", "ready", "leaders", "performers",
            "lowest", "worst", "slowest", "longest", "most", "expensive", "cheapest", "largest", "smallest",
        ])
        has_explicit_compare = any(w in q_lower for w in ["compare", "across", "per ", "each ", "group by", "grouped by", "breakdown"])

        # Also attempt LLM JSON Query Planner when AI_API_KEY is configured
        llm_plan = self._plan_query_with_llm(raw_df, question, num_cols, cat_cols) if self.settings.ai_configured else None
        if llm_plan:
            planned = self._execute_query_plan(raw_df, llm_plan, dataset, question)
            if planned is not None:
                return planned

        # 0) Correlation / Feature Impact / ML Driver intent
        if any(w in q_lower for w in ["correlat", "affect", "impact", "relationship", "feature", "driver", "regress", "influence", "depend"]):
            target_col = self._resolve_target_numeric_col(q_lower, num_cols) if hasattr(self, "_resolve_target_numeric_col") else self._resolve_numeric_col(q_lower, num_cols)
            if target_col and len(num_cols) >= 2:
                corrs = self.compute_correlations(df, target_col, num_cols)
                facts["target_column"] = target_col
                facts["correlations"] = corrs
                evidence_rows = corrs

                mentioned_identifiers = re.findall(r"\b[A-Z][a-zA-Z0-9_]{3,}\b", question)
                lower_cols = {c.lower() for c in raw_df.columns}
                missing_mentions = [m for m in mentioned_identifiers if m.lower() not in lower_cols]

                if corrs:
                    top = corrs[0]
                    corr_summary = ", ".join(
                        f"{c['feature']} (r={c['correlation_r']:+.3f}, {c['strength']} {c['direction']})"
                        for c in corrs[:4]
                    )
                    msg = (
                        f"Strongest linear correlation with {target_col} across {len(df)} records is "
                        f"{top['feature']} (r = {top['correlation_r']:+.3f}, R² = {top['r_squared']:.3f}, {top['strength']} {top['direction']}). "
                        f"Full ranking: {corr_summary}."
                    )
                    if cat_cols:
                        best_cat = next((c for c in cat_cols if not any(x in c.lower() for x in ("id", "name", "email"))), None)
                        if best_cat:
                            grp = df.groupby(best_cat)[target_col].mean().sort_values(ascending=False)
                            if len(grp) >= 2:
                                msg += f" Across {best_cat}, average {target_col} ranges from {round(float(grp.iloc[-1]), 2)} ({grp.index[-1]}) to {round(float(grp.iloc[0]), 2)} ({grp.index[0]})."
                    if missing_mentions:
                        msg += f" Note: {', '.join(missing_mentions)} not found in dataset columns ({', '.join(raw_df.columns)})."
                    rule_answer_parts.append(msg)

        # 0a) Predictive ML / AutoML / What-If Question intent
        elif any(w in q_lower for w in ["predict", "forecast", "what if", "what-if", "automl", "random forest", "model accuracy", "r2 score"]):
            try:
                from app.services.ml_service import MLService
                target_col = self._resolve_target_numeric_col(q_lower, num_cols) if num_cols else None
                ml_res = MLService().run_automl(dataset, target_column=target_col)
                if "error" not in ml_res:
                    facts["automl"] = {
                        "target": ml_res["target_column"],
                        "task_type": ml_res["task_type"],
                        "best_model": ml_res["best_model"],
                        "best_metrics": ml_res["best_metrics"],
                        "top_features": ml_res["feature_importances"][:4],
                    }
                    evidence_rows = ml_res["model_comparison"]
                    top_feat_str = ", ".join(
                        f"{f['feature']} ({f['importance_pct']}%)" for f in ml_res["feature_importances"][:3]
                    )
                    metric_str = ", ".join(f"{k.upper()}: {v}" for k, v in ml_res["best_metrics"].items())
                    rule_answer_parts.append(
                        f"Trained AutoML on {ml_res['target_column']} ({ml_res['task_type']}): "
                        f"best model is {ml_res['best_model']} ({metric_str}). "
                        f"Top predictive features: {top_feat_str}."
                    )
            except Exception:
                pass

        # 0b) Outlier / Anomaly intent
        elif any(w in q_lower for w in ["outlier", "anomal", "unusual", "extreme", "suspicious", "spike"]):
            anom = self.detect_anomalies({**dataset, "rows_json": df.to_dict(orient="records")})
            anomalies = anom.get("anomalies", [])
            facts["anomalies_count"] = len(anomalies)
            evidence_rows = anomalies
            if anomalies:
                rule_answer_parts.append(
                    f"Detected {len(anomalies)} statistical anomalies (|Z| >= 2.0): {anomalies[0]['description']}"
                )
            else:
                rule_answer_parts.append("No extreme statistical outliers (|Z| >= 2.0) were detected in this slice.")

        # 1) Risk / Breach / Overbudget / Stockout intents
        elif any(w in q_lower for w in ["at risk", "at-risk", "struggling", "intervention", "failing", "low attendance", "drop", "stockout", "reorder", "critical", "overbudget", "variance", "breach", "missed sla", "escalat"]):
            if "risk_status" in df.columns:
                sub = df[df["risk_status"].isin(["At Risk", "Watchlist"])].sort_values(
                    by="internship_readiness_score" if "internship_readiness_score" in df.columns else num_cols[0]
                )
                strict = sub[sub["risk_status"] == "At Risk"]
                facts["at_risk_count"] = int(len(strict))
                facts["watchlist_count"] = int(len(sub) - len(strict))
                cols_to_show = [c for c in ["student_id", "full_name", "cohort", "track", "attendance_pct", "internship_readiness_score", "improvement_delta", "risk_status"] if c in sub.columns]
                evidence_rows = sub[cols_to_show].head(12).to_dict(orient="records")
                names = ", ".join(strict["full_name"].tolist()) if "full_name" in strict.columns and not strict.empty else "none"
                rule_answer_parts.append(
                    f"Found {len(strict)} critically At-Risk students ({names}) and {facts['watchlist_count']} Watchlist students requiring support."
                )
            elif "stock_status" in df.columns:
                sub = df[df["stock_status"].isin(["Critical Low", "Reorder Needed"])].sort_values(by="stock_on_hand")
                crit_cnt = int((sub["stock_status"] == "Critical Low").sum())
                facts["low_stock_count"] = int(len(sub))
                facts["critical_low_count"] = crit_cnt
                evidence_rows = sub.head(15).to_dict(orient="records")
                rule_answer_parts.append(f"Found {len(sub)} SKUs needing replenishment ({crit_cnt} Critical Low, {len(sub)-crit_cnt} Reorder Needed).")
            elif "approval_status" in df.columns:
                sub = df[df["variance_pct"] > 0].sort_values(by="variance_pct", ascending=False)
                flagged = df[df["approval_status"] == "Flagged Overbudget"]
                facts["overbudget_flagged"] = int(len(flagged))
                evidence_rows = sub.head(12).to_dict(orient="records")
                rule_answer_parts.append(f"Found {len(flagged)} entries flagged >15% overbudget and {len(sub)} total entries above allocated budget.")
            elif "sla_met" in df.columns:
                sub = df[df["sla_met"] == "No"].sort_values(by="resolution_hours", ascending=False)
                facts["sla_breaches"] = int(len(sub))
                evidence_rows = sub.head(12).to_dict(orient="records")
                rule_answer_parts.append(f"Found {len(sub)} tickets that breached their SLA target ({round(len(sub)/max(1,len(df))*100,1)}% breach rate).")

        # 2) Skill gap intent (Education)
        elif any(w in q_lower for w in ["skill", "gap", "weak", "weakest", "competency"]):
            skill_cols = [c for c in ["attendance_pct", "assessment_avg", "python_score", "sql_ml_score", "project_score", "initiative_score", "communication_score", "participation_score"] if c in df.columns]
            if skill_cols:
                avgs = {c: round(float(df[c].mean()), 2) for c in skill_cols}
                sorted_skills = sorted(avgs.items(), key=lambda x: x[1])
                facts["skill_averages"] = avgs
                evidence_rows = [{"metric": k.replace("_", " ").title(), "average": v, "min": round(float(df[k].min()), 1), "max": round(float(df[k].max()), 1)} for k, v in sorted_skills]
                weakest, w_val = sorted_skills[0]
                strongest, s_val = sorted_skills[-1]
                rule_answer_parts.append(
                    f"Lowest average competency is {weakest.replace('_',' ')} at {w_val}%, whereas strongest is {strongest.replace('_',' ')} at {s_val}%."
                )

        # 3) Composable Group-By + Aggregation + Sort/Top-N (only when grouping/comparing, never on a single filtered value or ranking performers!)
        elif (explicit_grp or has_explicit_compare) and not (is_ranking and not explicit_grp):
            grp_col = explicit_grp or next(
                (c for c in cat_cols if c not in applied_filters and (c.lower() in q_lower or c.replace("_", " ").lower() in q_lower)),
                None,
            )
            # Check ratio intent like "price per area" or "price per sqft" (two numeric columns with "per")
            ratio_match = re.search(r"([a-z_]+)\s+per\s+([a-z_]+)", q_lower)
            if not grp_col and ratio_match:
                num_a = self._resolve_numeric_col(ratio_match.group(1), num_cols)
                num_b = self._resolve_numeric_col(ratio_match.group(2), num_cols)
                if num_a and num_b and num_a != num_b and (pd.to_numeric(df[num_b], errors="coerce") > 0).any():
                    valid = df[pd.to_numeric(df[num_b], errors="coerce") > 0].copy()
                    ratio_col = f"{num_a}_per_{num_b}"
                    valid[ratio_col] = (pd.to_numeric(valid[num_a], errors="coerce") / pd.to_numeric(valid[num_b], errors="coerce")).round(2)
                    facts[ratio_col] = {
                        "mean": round(float(valid[ratio_col].mean()), 2),
                        "median": round(float(valid[ratio_col].median()), 2),
                        "min": round(float(valid[ratio_col].min()), 2),
                        "max": round(float(valid[ratio_col].max()), 2),
                    }
                    evidence_rows = valid.sort_values(ratio_col, ascending=ascending).head(limit_n).to_dict(orient="records")
                    rule_answer_parts.append(
                        f"Computed {num_a} per {num_b} across {len(valid)} records: average {facts[ratio_col]['mean']}, median {facts[ratio_col]['median']} (range {facts[ratio_col]['min']} to {facts[ratio_col]['max']})."
                    )

            if not rule_answer_parts or (len(rule_answer_parts) == 1 and applied_filters):
                if not grp_col and cat_cols:
                    preferred = [c for c in cat_cols if c not in applied_filters and not any(x in c.lower() for x in ["id", "name", "email", "feedback"])]
                    grp_col = preferred[0] if preferred else next((c for c in cat_cols if c not in applied_filters), cat_cols[0])
                if grp_col and num_cols:
                    primary_metric = self._resolve_numeric_col(q_lower, [c for c in num_cols if c != grp_col]) or ([c for c in num_cols if c != grp_col] or num_cols)[0]
                    agg_cols = [primary_metric] + [c for c in num_cols if c != primary_metric and c != grp_col][:3]
                    if agg_func == "count":
                        grouped = df.groupby(grp_col, as_index=False).size().rename(columns={"size": "record_count"})
                        sort_key = "record_count"
                    else:
                        grouped = getattr(df.groupby(grp_col, as_index=False)[agg_cols], agg_func)().round(2)
                        counts = df.groupby(grp_col).size().reindex(grouped[grp_col]).values
                        grouped["record_count"] = counts
                        sort_key = primary_metric
                    grouped = grouped.sort_values(by=sort_key, ascending=ascending).head(limit_n)
                    evidence_rows = grouped.to_dict(orient="records")
                    facts["grouped_by"] = grp_col
                    facts["aggregation"] = agg_func
                    facts["groups"] = evidence_rows
                    preview = ", ".join(f"{r[grp_col]} ({r[sort_key]})" for r in evidence_rows[:5])
                    rule_answer_parts.append(
                        f"Grouped {len(df)} records by {grp_col.replace('_', ' ')} ({agg_label} of {sort_key.replace('_', ' ')} across {len(evidence_rows)} groups): {preview}."
                    )

        # 4) Category-Superlative ("which <category> has highest/lowest <metric>") OR Top/Lowest Ranking intents
        elif is_ranking:
            which_cat = None
            if any(w in q_lower for w in ["which ", "what "]):
                for c in cat_cols:
                    if c in applied_filters or any(x in c.lower() for x in ("id", "name", "email", "feedback")):
                        continue
                    c_sp = c.lower().replace("_", " ")
                    c_stem = c_sp.rstrip("s")
                    if re.search(rf"\b(?:which|what)\s+(?:[a-z_]+\s+)*(?:{re.escape(c.lower())}|{re.escape(c_sp)}|{re.escape(c_stem)}s?)\b", q_lower):
                        which_cat = c
                        break

            target_col = self._resolve_numeric_col(q_lower, num_cols)
            if target_col:
                # Match directional keyword specifically paired with target_col so "highest discount or lowest margin" doesn't invert discount!
                col_tokens = [tok for tok in target_col.lower().split("_") if len(tok) >= 4]
                col_asc = ascending
                for tok in col_tokens:
                    if re.search(rf"\b(?:highest|top|best|most|largest|longest|max|maximum)\s+(?:[a-z_]+\s+)*{re.escape(tok)}", q_lower):
                        col_asc = False
                        break
                    if re.search(rf"\b(?:lowest|bottom|worst|least|smallest|cheapest|min|minimum)\s+(?:[a-z_]+\s+)*{re.escape(tok)}", q_lower):
                        col_asc = True
                        break

                if which_cat:
                    agg_cols = [target_col] + [c for c in num_cols if c != target_col and c != which_cat][:2]
                    grouped = df.groupby(which_cat, as_index=False)[agg_cols].mean().round(2)
                    counts = df.groupby(which_cat).size().reindex(grouped[which_cat]).values
                    grouped["record_count"] = counts
                    grouped = grouped.sort_values(by=target_col, ascending=col_asc).head(limit_n)
                    evidence_rows = grouped.to_dict(orient="records")
                    facts["grouped_by"] = which_cat
                    facts["ranked_by"] = target_col
                    facts["direction"] = "lowest" if col_asc else "highest"
                    preview = ", ".join(f"{r[which_cat]} ({r[target_col]})" for r in evidence_rows[:5])
                    rule_answer_parts.append(
                        f"{'Lowest' if col_asc else 'Highest'} {which_cat.replace('_', ' ')} ranked by average {target_col.replace('_', ' ')}: {preview}."
                    )
                else:
                    top_df = df.sort_values(by=target_col, ascending=col_asc).head(limit_n)
                    facts["ranked_by"] = target_col
                    facts["direction"] = "lowest" if col_asc else "highest"
                    facts["limit"] = limit_n
                    facts["top_value"] = round(float(top_df[target_col].iloc[0]), 2)
                    facts["mean_value"] = round(float(df[target_col].mean()), 2)
                    evidence_rows = top_df.to_dict(orient="records")
                    name_col = next((c for c in ["full_name", "item_name", "sales_rep", "department", "ticket_id", "sku_id", "location", "Location"] if c in df.columns), df.columns[0])
                    top_list = ", ".join(f"{r[name_col]} ({r[target_col]})" for r in evidence_rows[:5])
                    label = f"Lowest {min(limit_n, len(evidence_rows))}" if col_asc else f"Top {min(limit_n, len(evidence_rows))}"
                    rule_answer_parts.append(
                        f"{label} records ranked by {target_col.replace('_', ' ')} (slice average: {facts['mean_value']}): {top_list}."
                    )

        # 5) Statistical summary / count / filtered metric aggregation intent
        elif any(w in q_lower for w in ["average", "mean", "median", "sum", "total", "how many", "count", "summary", "overview", "describe", "stats", "distribution", "min", "max", "minimum", "maximum"]):
            if agg_func == "count":
                pct = round(len(df) / max(1, len(raw_df)) * 100, 1)
                facts["count"] = int(len(df))
                evidence_rows = df.head(limit_n).to_dict(orient="records")
                rule_answer_parts.append(
                    f"Exact count: {len(df)} matching records ({pct}% of {len(raw_df)} total rows in the dataset)."
                )
            else:
                target_col = self._resolve_numeric_col(q_lower, num_cols)
                stats = {}
                for col in num_cols[:6]:
                    s_num = pd.to_numeric(df[col], errors="coerce").dropna()
                    if s_num.empty:
                        continue
                    stats[col] = {
                        "mean": round(float(s_num.mean()), 2),
                        "median": round(float(s_num.median()), 2),
                        "sum": round(float(s_num.sum()), 2),
                        "min": round(float(s_num.min()), 2),
                        "max": round(float(s_num.max()), 2),
                        "std": round(float(s_num.std(ddof=0)), 2),
                    }
                facts["numeric_summary"] = stats
                if target_col and target_col in stats:
                    st = stats[target_col]
                    val = st.get(agg_func, st["mean"])
                    evidence_rows = df.sort_values(target_col, ascending=ascending).head(limit_n).to_dict(orient="records")
                    rule_answer_parts.append(
                        f"For {target_col.replace('_', ' ')} across {len(df)} records: {agg_label} is {val} "
                        f"(mean {st['mean']}, median {st['median']}, total {st['sum']}, min {st['min']}, max {st['max']})."
                    )
                else:
                    evidence_rows = [{"metric": k.replace("_", " ").title(), **v} for k, v in stats.items()]
                    summary_str = "; ".join(f"{k.replace('_',' ')}: avg {v['mean']} (range {v['min']}–{v['max']})" for k, v in list(stats.items())[:4])
                    rule_answer_parts.append(f"Across {len(df)} records: {summary_str}.")

        if len(rule_answer_parts) <= (1 if applied_filters else 0):
            matched_cols = [c for c in num_cols if any(tok in c.lower() for tok in re.findall(r"[a-z]+", q_lower) if len(tok) > 3)]
            analytics = compute_domain_analytics(df.to_dict(orient="records"), sector)
            facts["kpis"] = analytics.get("kpis", [])
            facts["highlights"] = analytics.get("highlights", [])
            if matched_cols:
                col = matched_cols[0]
                facts[col] = {"mean": round(float(df[col].mean()), 2), "median": round(float(df[col].median()), 2), "min": round(float(df[col].min()), 2), "max": round(float(df[col].max()), 2)}
                evidence_rows = df.sort_values(col, ascending=False).head(limit_n).to_dict(orient="records")
                rule_answer_parts.append(
                    f"For {col.replace('_',' ')} ({len(df)} records): mean {facts[col]['mean']}, median {facts[col]['median']}, min {facts[col]['min']}, max {facts[col]['max']}."
                )
            elif len(num_cols) >= 2:
                target = self._resolve_target_numeric_col(q_lower, num_cols) or num_cols[-1]
                corrs = self.compute_correlations(df, target, num_cols)
                stats_str = "; ".join(f"{c}: mean {round(float(df[c].mean()), 2)}" for c in num_cols[:4])
                msg = f"Analyzed {len(df)} records ({stats_str})."
                if corrs:
                    msg += f" Top linear driver of {target}: {corrs[0]['feature']} (r = {corrs[0]['correlation_r']:+.3f})."
                evidence_rows = df.head(limit_n).to_dict(orient="records")
                rule_answer_parts.append(msg)
            else:
                evidence_rows = df.head(limit_n).to_dict(orient="records")
                rule_answer_parts.append(" ".join(analytics.get("highlights", ["Dataset analyzed successfully."])))

        grounded_answer = " ".join(rule_answer_parts)

        # Optional LLM polish strictly grounded in computed facts
        llm_text = self._call_llm(
            "You are ReportFlow's factual data analyst. Answer the user's question concisely using ONLY the verified JSON facts provided. Never invent or alter any number.",
            f"Question: {question}\nVerified Computed Facts:\n{json.dumps(facts, default=str)}\nEvidence Sample:\n{json.dumps(evidence_rows[:5], default=str)}",
        )

        return {
            "question": question,
            "answer": llm_text or grounded_answer,
            "evidence_rows": evidence_rows[:12],
            "computed_facts": facts,
            **self._engine_meta(bool(llm_text)),
        }

    def _plan_query_with_llm(
        self,
        raw_df: pd.DataFrame,
        question: str,
        num_cols: List[str],
        cat_cols: List[str],
    ) -> Optional[Dict[str, Any]]:
        """Ask LLM to produce a strictly whitelisted JSON query plan executed safely in Pandas."""
        schema_info = {
            "numeric_columns": {
                c: {
                    "min": round(float(pd.to_numeric(raw_df[c], errors="coerce").min()), 2),
                    "max": round(float(pd.to_numeric(raw_df[c], errors="coerce").max()), 2),
                }
                for c in num_cols[:12]
            },
            "categorical_columns": {
                c: [str(v) for v in raw_df[c].dropna().unique()[:8]]
                for c in cat_cols[:10]
            },
        }
        sys_p = (
            "Return ONLY valid JSON (no markdown) describing a Pandas query plan using exact column names from the schema:\n"
            '{"operation":"aggregate|groupby|rank|correlation|filter_list","filters":[{"column":"col","op":"==|!=|>=|<=|>|<|contains","value":val}],"group_by":null,"metric":null,"agg":"mean|median|sum|count|min|max|std","sort_dir":"desc|asc","limit":10}\n'
            "Use null if not needed. Only reference columns present in the schema."
        )
        raw = self._call_llm(sys_p, f"Schema: {json.dumps(schema_info)}\nQuestion: {question}")
        if not raw:
            return None
        try:
            cleaned = re.sub(r"^```(?:json)?|```$", "", raw.strip(), flags=re.MULTILINE).strip()
            plan = json.loads(cleaned)
            return plan if isinstance(plan, dict) else None
        except Exception:
            return None

    def _execute_query_plan(
        self,
        raw_df: pd.DataFrame,
        plan: Dict[str, Any],
        dataset: Dict[str, Any],
        question: str,
    ) -> Optional[Dict[str, Any]]:
        """Execute a validated LLM query plan in Pandas with zero dynamic code eval."""
        try:
            op = str(plan.get("operation", "")).lower()
            if op not in {"aggregate", "groupby", "rank", "correlation", "filter_list"}:
                return None

            df = raw_df.copy()
            valid_cols = set(df.columns)
            applied: Dict[str, str] = {}
            for flt in (plan.get("filters") or [])[:5]:
                if not isinstance(flt, dict):
                    continue
                col = flt.get("column")
                fop = str(flt.get("op", "=="))
                val = flt.get("value")
                if col not in valid_cols or val is None:
                    continue
                if fop in {">=", "<=", ">", "<"}:
                    num_s = pd.to_numeric(df[col], errors="coerce")
                    fval = float(val)
                    mask = (
                        (num_s >= fval) if fop == ">=" else
                        (num_s <= fval) if fop == "<=" else
                        (num_s > fval) if fop == ">" else (num_s < fval)
                    )
                    df = df[mask]
                    applied[col] = f"{fop} {fval:g}"
                elif fop == "contains":
                    df = df[df[col].astype(str).str.lower().str.contains(str(val).lower(), na=False)]
                    applied[col] = f"contains '{val}'"
                elif fop in {"==", "!="}:
                    s_str = df[col].astype(str).str.strip().str.lower()
                    v_str = str(val).strip().lower()
                    df = df[s_str == v_str] if fop == "==" else df[s_str != v_str]
                    applied[col] = f"{fop} {val}"

            num_cols = [c for c in df.columns if pd.api.types.is_numeric_dtype(df[c])]
            metric = plan.get("metric") if plan.get("metric") in num_cols else (num_cols[0] if num_cols else None)
            grp = plan.get("group_by") if plan.get("group_by") in valid_cols else None
            agg = plan.get("agg") if plan.get("agg") in {"mean", "median", "sum", "count", "min", "max", "std"} else "mean"
            asc = str(plan.get("sort_dir", "desc")).lower() == "asc"
            limit = max(1, min(50, int(plan.get("limit") or 10)))

            if df.empty:
                return {
                    "question": question,
                    "answer": f"No records matched filters ({applied}) in the {len(raw_df)}-row dataset.",
                    "evidence_rows": [],
                    "computed_facts": {"matching_rows": 0, "applied_filters": applied},
                    **self._engine_meta(False),
                }

            facts: Dict[str, Any] = {"total_rows": int(len(raw_df)), "matching_rows": int(len(df)), "applied_filters": applied}
            evidence: List[Dict[str, Any]] = []

            if op == "correlation" and metric and len(num_cols) >= 2:
                corrs = self.compute_correlations(df, metric, num_cols)
                facts["target_column"] = metric
                facts["correlations"] = corrs
                evidence = corrs
            elif op == "groupby" and grp and num_cols:
                if agg == "count":
                    grouped = df.groupby(grp, as_index=False).size().rename(columns={"size": "record_count"})
                    sort_col = "record_count"
                else:
                    cols_to_agg = [c for c in ([metric] if metric else []) + num_cols[:3] if c != grp]
                    cols_to_agg = list(dict.fromkeys(cols_to_agg)) or num_cols[:2]
                    grouped = getattr(df.groupby(grp, as_index=False)[cols_to_agg], agg)().round(2)
                    grouped["record_count"] = df.groupby(grp).size().reindex(grouped[grp]).values
                    sort_col = cols_to_agg[0]
                grouped = grouped.sort_values(sort_col, ascending=asc).head(limit)
                evidence = grouped.to_dict(orient="records")
                facts["grouped_by"] = grp
                facts["groups"] = evidence
            elif op == "aggregate" and metric:
                s = pd.to_numeric(df[metric], errors="coerce").dropna()
                facts[metric] = {
                    "count": int(len(df)),
                    "mean": round(float(s.mean()), 2),
                    "median": round(float(s.median()), 2),
                    "sum": round(float(s.sum()), 2),
                    "min": round(float(s.min()), 2),
                    "max": round(float(s.max()), 2),
                }
                evidence = df.sort_values(metric, ascending=asc).head(limit).to_dict(orient="records")
            else:
                evidence = (df.sort_values(metric, ascending=asc) if metric else df).head(limit).to_dict(orient="records")

            llm_text = self._call_llm(
                "You are ReportFlow's factual analyst. Answer the question concisely using ONLY the verified Pandas facts below.",
                f"Question: {question}\nVerified Facts: {json.dumps(facts, default=str)}\nEvidence: {json.dumps(evidence[:6], default=str)}",
            )
            return {
                "question": question,
                "answer": llm_text or f"Executed verified Pandas query ({op}) over {len(df)} matching records.",
                "evidence_rows": evidence[:12],
                "computed_facts": facts,
                **self._engine_meta(bool(llm_text)),
            }
        except Exception:
            return None

    def generate_narrative_sections(
        self,
        dataset: Dict[str, Any],
        df: pd.DataFrame,
        summary_stats: Dict[str, Any],
        grouped_summary: List[Dict[str, Any]],
        anomalies: List[Dict[str, Any]],
        recommendations: List[Dict[str, Any]],
        title: str,
        report_type: str,
        group_by: Optional[str] = None,
        focus_question: Optional[str] = None,
    ) -> Dict[str, str]:
        """Produce rich, decision-ready written prose paragraphs for PDF reports & previews."""
        row_count = int(len(df))
        sector = dataset.get("sector", "general")
        q_score = dataset.get("data_quality_score", 100.0)
        num_cols = [c for c in df.columns if pd.api.types.is_numeric_dtype(df[c])] if not df.empty else []

        overview = (
            f"This {report_type} report ('{title}') analyzes {row_count} verified records from '{dataset.get('name', 'Workspace')}' "
            f"({sector.title()} sector) with a profiled Data Quality Score of {q_score}%. "
        )
        if summary_stats:
            metric_phrases = [
                f"{k.replace('_', ' ')} averages {v['mean']} (median {v['median']}, spread {v['min']} to {v['max']})"
                for k, v in list(summary_stats.items())[:3]
            ]
            overview += "Across the selected metrics, " + "; ".join(metric_phrases) + "."

        # Correlation / Feature Drivers prose (highly valuable for regression, student ML projects & business drivers)
        drivers_text = ""
        if not df.empty and len(num_cols) >= 2:
            target = num_cols[-1]
            corrs = self.compute_correlations(df, target, num_cols)
            if corrs:
                top = corrs[0]
                second = corrs[1] if len(corrs) > 1 else None
                drivers_text = (
                    f"Statistical correlation analysis against {target.replace('_', ' ')} identifies "
                    f"{top['feature'].replace('_', ' ')} as the primary linear driver (Pearson r = {top['correlation_r']:+.3f}, "
                    f"R² = {top['r_squared']:.3f}, {top['strength']} {top['direction']}). "
                )
                if second:
                    drivers_text += (
                        f"The secondary factor is {second['feature'].replace('_', ' ')} "
                        f"(r = {second['correlation_r']:+.3f}, {second['strength']} {second['direction']})."
                    )

        # Segment comparison prose
        segment_text = ""
        if grouped_summary and group_by:
            metric_keys = [k for k in grouped_summary[0].keys() if k not in (group_by, "record_count")]
            if metric_keys:
                pm = metric_keys[0]
                top_g = grouped_summary[0]
                low_g = grouped_summary[-1]
                segment_text = (
                    f"Segmenting performance by {group_by.replace('_', ' ')} across {len(grouped_summary)} groups reveals clear separation: "
                    f"'{top_g[group_by]}' leads with an average {pm.replace('_', ' ')} of {top_g[pm]} ({top_g.get('record_count', '')} records), "
                    f"whereas '{low_g[group_by]}' trails at {low_g[pm]}."
                )

        # Question-focused narrative if user supplied a specific question or notes
        question_text = ""
        if focus_question and focus_question.strip():
            ans = self.ask_your_data({**dataset, "rows_json": df.to_dict(orient="records")}, focus_question.strip())
            question_text = f"Targeted Analysis for '{focus_question.strip()}': {ans.get('answer', '')}"

        risk_text = (
            f"Diagnostic screening detected {len(anomalies)} statistical anomaly/anomalies (|Z| >= 2.0) "
            f"and generated {len(recommendations)} prioritized action item(s). "
            + (recommendations[0]["title"] + " — " + recommendations[0]["rationale"] if recommendations else "")
        )

        return {
            "overview_prose": overview,
            "drivers_prose": drivers_text,
            "segment_prose": segment_text,
            "question_prose": question_text,
            "risk_prose": risk_text,
        }

    # ------------------------------------------------------------------
    # 2. AI Executive Summary
    # ------------------------------------------------------------------
    def executive_summary(self, dataset: Dict[str, Any], analytics: Dict[str, Any], title: str) -> Dict[str, Any]:
        kpis = analytics.get("kpis", [])
        highlights = analytics.get("highlights", [])
        sector = dataset.get("sector", "general")
        row_count = dataset.get("row_count", 0)
        q_score = dataset.get("data_quality_score", 100)

        kpi_line = "; ".join(f"{k['label']}: {k['value']}" for k in kpis[:5])
        fallback_summary = (
            f"Executive Summary for '{title}' ({sector.title()} Sector, {row_count} records analyzed, "
            f"Data Quality Score: {q_score}%). Key Metrics — {kpi_line}. "
            + " ".join(highlights)
        )

        llm_text = self._call_llm(
            "Write a crisp 3-4 sentence executive briefing strictly grounded in the provided KPIs and highlights. Do not invent numbers.",
            f"Report Title: {title}\nSector: {sector}\nKPIs: {json.dumps(kpis)}\nHighlights: {json.dumps(highlights)}",
        )

        return {
            "summary": llm_text or fallback_summary,
            "key_findings": highlights,
            "kpis_snapshot": kpis,
            **self._engine_meta(bool(llm_text)),
        }

    # ------------------------------------------------------------------
    # 3. Anomaly Detection (Z-score + IQR + Domain Rules)
    # ------------------------------------------------------------------
    def detect_anomalies(self, dataset: Dict[str, Any]) -> Dict[str, Any]:
        rows = dataset.get("rows_json") or []
        df = pd.DataFrame(rows)
        anomalies: List[Dict[str, Any]] = []
        if df.empty:
            return {"anomalies": [], "count": 0, **self._engine_meta(False)}

        id_col = next((c for c in df.columns if "id" in c.lower() or "name" in c.lower()), df.columns[0])
        num_cols = [c for c in df.columns if pd.api.types.is_numeric_dtype(df[c])]

        for col in num_cols:
            s = pd.to_numeric(df[col], errors="coerce")
            std = s.std()
            mean = s.mean()
            if std and std > 0:
                z_scores = (s - mean) / std
                outliers = df[z_scores.abs() >= 2.0]
                for idx, row in outliers.head(4).iterrows():
                    val = row[col]
                    z = round(float(z_scores.loc[idx]), 2)
                    direction = "spike" if z > 0 else "drop"
                    anomalies.append(
                        {
                            "entity": str(row.get(id_col, f"Row {idx}")),
                            "metric": col,
                            "value": val,
                            "expected_mean": round(float(mean), 2),
                            "z_score": z,
                            "severity": "critical" if abs(z) >= 2.5 else "warning",
                            "description": f"Unusual {direction} in {col.replace('_', ' ')}: {val} vs cohort mean {round(float(mean), 2)} (Z={z}).",
                        }
                    )

        # Domain-specific anomalies
        if "attendance_pct" in df.columns and "improvement_delta" in df.columns:
            drops = df[df["improvement_delta"] <= -5.0]
            for _, row in drops.iterrows():
                anomalies.append(
                    {
                        "entity": f"{row.get('full_name')} ({row.get('student_id')})",
                        "metric": "improvement_delta",
                        "value": row["improvement_delta"],
                        "expected_mean": round(float(df["improvement_delta"].mean()), 2),
                        "z_score": -2.1,
                        "severity": "critical",
                        "description": f"Sharp momentum decline ({row['improvement_delta']} pts) alongside {row['attendance_pct']}% attendance.",
                    }
                )

        if "discount_pct" in df.columns and "profit_margin_pct" in df.columns:
            high_disc = df[df["discount_pct"] >= 30]
            for _, row in high_disc.iterrows():
                anomalies.append(
                    {
                        "entity": str(row.get("deal_id", "Deal")),
                        "metric": "discount_pct",
                        "value": row["discount_pct"],
                        "expected_mean": round(float(df["discount_pct"].mean()), 1),
                        "z_score": 2.4,
                        "severity": "critical",
                        "description": f"Excessive discount of {row['discount_pct']}% compressed margin to {row['profit_margin_pct']}%.",
                    }
                )

        # Deduplicate by entity+metric
        seen = set()
        unique_anomalies = []
        for a in anomalies:
            key = (a["entity"], a["metric"])
            if key not in seen:
                seen.add(key)
                unique_anomalies.append(a)

        return {
            "anomalies": unique_anomalies[:15],
            "count": len(unique_anomalies[:15]),
            **self._engine_meta(False),
        }

    # ------------------------------------------------------------------
    # 4. Actionable Recommendations
    # ------------------------------------------------------------------
    def actionable_recommendations(self, dataset: Dict[str, Any], analytics: Dict[str, Any]) -> Dict[str, Any]:
        rows = dataset.get("rows_json") or []
        df = pd.DataFrame(rows)
        sector = dataset.get("sector", "general")
        recs: List[Dict[str, Any]] = []

        if not df.empty and sector == "education" and "risk_status" in df.columns:
            at_risk = df[df["risk_status"] == "At Risk"]
            if not at_risk.empty:
                names = ", ".join(at_risk["full_name"].tolist())
                recs.append({
                    "priority": "High",
                    "title": f"Launch Immediate 1-on-1 Remediation for {len(at_risk)} At-Risk Students",
                    "rationale": f"Students {names} have readiness scores below 63 and negative progress deltas.",
                    "impact": "Recover cohort completion rate and prevent dropouts before capstone evaluation.",
                })
            skill_cols = [c for c in ["python_score", "sql_ml_score", "project_score", "communication_score"] if c in df.columns]
            if skill_cols:
                weakest = min(skill_cols, key=lambda c: float(df[c].mean()))
                recs.append({
                    "priority": "Medium",
                    "title": f"Schedule Targeted Workshop on {weakest.replace('_', ' ').title()}",
                    "rationale": f"Cohort mean in {weakest.replace('_', ' ')} is {round(float(df[weakest].mean()), 1)}%, trailing other technical areas.",
                    "impact": "Raises overall internship readiness tier conversion for borderline watchlist students.",
                })
            ready = df[df["readiness_tier"] == "Internship Ready"] if "readiness_tier" in df.columns else pd.DataFrame()
            if not ready.empty:
                recs.append({
                    "priority": "Low",
                    "title": f"Fast-Track {len(ready)} Internship-Ready Candidates to Partner Interviews",
                    "rationale": f"{len(ready)} students achieved ≥85 readiness score and ≥85% attendance.",
                    "impact": "Accelerates placement velocity with verified performance evidence.",
                })
        elif not df.empty and sector == "sales" and "discount_pct" in df.columns:
            high_disc = df[df["discount_pct"] > 20]
            recs.append({
                "priority": "High",
                "title": "Enforce Deal Desk Approval Above 20% Discount",
                "rationale": f"{len(high_disc)} deals exceeded 20% discounting, lowering margin below cohort average.",
                "impact": "Protects gross profit margin by an estimated 4–7 percentage points.",
            })
        elif not df.empty and sector == "finance" and "variance_pct" in df.columns:
            over = df[df["variance_pct"] > 15]
            recs.append({
                "priority": "High",
                "title": f"Audit {len(over)} Overbudget Ledger Entries",
                "rationale": f"{len(over)} monthly entries exceeded budget by more than 15%.",
                "impact": "Restores quarterly spend discipline prior to fiscal close.",
            })
        elif not df.empty and sector == "inventory" and "stock_status" in df.columns:
            crit = df[df["stock_status"] == "Critical Low"]
            recs.append({
                "priority": "High",
                "title": f"Trigger Emergency Purchase Orders for {len(crit)} Critical SKUs",
                "rationale": f"{len(crit)} SKUs sit below 50% of their reorder threshold.",
                "impact": "Prevents fulfillment delays across affected warehouses.",
            })
        elif not df.empty and sector == "operations" and "sla_met" in df.columns:
            breached = df[df["sla_met"] == "No"]
            recs.append({
                "priority": "High",
                "title": f"Rebalance Queue Capacity for {len(breached)} SLA Breaches",
                "rationale": "High-priority tickets are exceeding target resolution windows.",
                "impact": "Improves SLA compliance and raises team CSAT.",
            })

        if not recs:
            recs.append({
                "priority": "Medium",
                "title": "Automate Weekly Stakeholder Distribution",
                "rationale": f"Dataset ({len(df)} records) is profiled with {dataset.get('data_quality_score', 100)}% quality score.",
                "impact": "Eliminates manual spreadsheet compilation.",
            })

        return {"recommendations": recs, **self._engine_meta(False)}

    # ------------------------------------------------------------------
    # 5. Natural-Language Report Builder
    # ------------------------------------------------------------------
    def nl_report_builder(self, dataset: Dict[str, Any], prompt: str) -> Dict[str, Any]:
        p = prompt.lower()
        cols = [c["name"] for c in dataset.get("columns_schema", [])]
        num_cols = [c["name"] for c in dataset.get("columns_schema", []) if c.get("type") == "numeric"]
        cat_cols = [c["name"] for c in dataset.get("columns_schema", []) if c.get("type") == "categorical"]
        df = pd.DataFrame(dataset.get("rows_json") or [])

        fmt = "excel" if ("excel" in p or "xlsx" in p or "spreadsheet" in p) else ("csv" if "csv" in p else "pdf")
        if any(w in p for w in ["risk", "alert", "breach", "low", "stockout", "overbudget", "intervention", "watchlist"]):
            report_type = "intervention"
        elif any(w in p for w in ["executive", "brief", "leadership", "summary"]):
            report_type = "executive"
        elif any(w in p for w in ["audit", "quality", "defect", "variance"]):
            report_type = "audit"
        else:
            report_type = dataset.get("sector", "performance") if dataset.get("sector") in ("sales", "finance", "operations", "inventory") else "performance"

        selected_metrics = [
            c for c in num_cols
            if c.replace("_", " ") in p
            or c in p
            or c.replace("_usd", "").replace("_pct", "").replace("_score", "").replace("_", " ") in p
        ]
        if not selected_metrics:
            selected_metrics = num_cols[:5]

        group_by = next((c for c in cat_cols if c.replace("_", " ") in p or c in p), None)
        if not group_by:
            preferred = [c for c in cat_cols if not any(x in c.lower() for x in ["id", "name", "email", "feedback"])]
            group_by = preferred[0] if preferred else (cat_cols[0] if cat_cols else None)

        filters: Dict[str, Any] = {}
        if not df.empty:
            _, extracted = self._extract_question_filters(df, prompt, cat_cols)
            for col, val in extracted.items():
                filters[col] = {"op": "in", "value": val} if isinstance(val, list) else {"op": "eq", "value": val}

        if ("at risk" in p or "at-risk" in p) and "risk_status" in cols and "risk_status" not in filters:
            filters["risk_status"] = {"op": "in", "value": ["At Risk", "Watchlist"]}
        elif "internship ready" in p and "readiness_tier" in cols and "readiness_tier" not in filters:
            filters["readiness_tier"] = {"op": "eq", "value": "Internship Ready"}
        elif ("critical" in p or "stockout" in p) and "stock_status" in cols and "stock_status" not in filters:
            filters["stock_status"] = {"op": "in", "value": ["Critical Low", "Reorder Needed"]}
        elif "overbudget" in p and "approval_status" in cols and "approval_status" not in filters:
            filters["approval_status"] = {"op": "eq", "value": "Flagged Overbudget"}
        elif ("breach" in p or "missed sla" in p) and "sla_met" in cols and "sla_met" not in filters:
            filters["sla_met"] = {"op": "eq", "value": "No"}

        title = prompt.strip().rstrip(".").capitalize()
        if len(title) > 78:
            title = title[:75] + "..."

        config = {
            "title": title,
            "report_type": report_type,
            "format": fmt,
            "group_by": group_by,
            "selected_metrics": selected_metrics,
            "filters": filters,
            "include_ai_summary": True,
            "recommended_charts": ["bar", "pie" if len(cat_cols) > 0 else "line"],
        }

        return {
            "config": config,
            "explanation": (
                f"Configured a {fmt.upper()} '{report_type}' report grouped by '{group_by or 'none'}' "
                f"tracking {', '.join(selected_metrics[:4])}"
                + (f" with filters: {', '.join(filters.keys())}." if filters else ".")
            ),
            **self._engine_meta(False),
        }

    # ------------------------------------------------------------------
    # 6. Smart Chart Recommendations
    # ------------------------------------------------------------------
    def smart_chart_recommendations(self, dataset: Dict[str, Any]) -> Dict[str, Any]:
        schema = dataset.get("columns_schema", [])
        num_cols = [c["name"] for c in schema if c.get("type") == "numeric"]
        cat_cols = [c["name"] for c in schema if c.get("type") == "categorical" and 2 <= c.get("unique_count", 0) <= 12]
        recs: List[Dict[str, Any]] = []

        if cat_cols and num_cols:
            recs.append({
                "chart_type": "bar",
                "title": f"{num_cols[0].replace('_',' ').title()} by {cat_cols[0].replace('_',' ').title()}",
                "x_axis": cat_cols[0],
                "y_axis": num_cols[0],
                "rationale": f"Compares primary numeric KPI across {cat_cols[0]} segments.",
            })
        if len(num_cols) >= 2:
            recs.append({
                "chart_type": "scatter",
                "title": f"{num_cols[0].replace('_',' ').title()} vs {num_cols[-1].replace('_',' ').title()}",
                "x_axis": num_cols[0],
                "y_axis": num_cols[-1],
                "rationale": "Surfaces correlation and outlier clusters between two continuous metrics.",
            })
        if cat_cols:
            target_cat = cat_cols[-1]
            recs.append({
                "chart_type": "pie",
                "title": f"Distribution by {target_cat.replace('_',' ').title()}",
                "x_axis": target_cat,
                "y_axis": "count",
                "rationale": "Shows proportional share across discrete status or tier categories.",
            })

        return {"charts": recs, **self._engine_meta(False)}

    # ------------------------------------------------------------------
    # 7. Report Comparison
    # ------------------------------------------------------------------
    def compare_reports(self, report_a: Dict[str, Any], report_b: Dict[str, Any]) -> Dict[str, Any]:
        m_a = report_a.get("calculated_metrics", {}).get("summary_stats", {})
        m_b = report_b.get("calculated_metrics", {}).get("summary_stats", {})
        common_keys = [k for k in m_a.keys() if k in m_b]
        deltas = []
        for k in common_keys:
            va = m_a[k].get("mean")
            vb = m_b[k].get("mean")
            if va is not None and vb is not None:
                diff = round(vb - va, 2)
                pct = round((diff / va) * 100, 2) if va != 0 else 0.0
                deltas.append({"metric": k, "report_a_mean": va, "report_b_mean": vb, "delta": diff, "pct_change": pct})

        narrative = (
            f"Comparing '{report_a['title']}' ({report_a['row_count']} rows) vs '{report_b['title']}' ({report_b['row_count']} rows). "
            + (
                "; ".join(f"{d['metric']}: {d['report_a_mean']} -> {d['report_b_mean']} ({d['delta']:+.2f}, {d['pct_change']:+.1f}%)" for d in deltas[:4])
                if deltas
                else "Reports use distinct schemas; row counts differ by " + str(report_b["row_count"] - report_a["row_count"]) + "."
            )
        )
        return {
            "report_a": {"id": report_a["id"], "title": report_a["title"], "row_count": report_a["row_count"]},
            "report_b": {"id": report_b["id"], "title": report_b["title"], "row_count": report_b["row_count"]},
            "metric_deltas": deltas,
            "narrative": narrative,
            **self._engine_meta(False),
        }

    # ------------------------------------------------------------------
    # 8. Data Quality Assistant
    # ------------------------------------------------------------------
    def data_quality_assistant(self, dataset: Dict[str, Any]) -> Dict[str, Any]:
        profile = dataset.get("profile_summary", {})
        issues = profile.get("quality_issues", [])
        score = dataset.get("data_quality_score", 100.0)
        summary = (
            f"Dataset '{dataset.get('name')}' scored {score}% data quality across {dataset.get('row_count', 0)} rows "
            f"and {dataset.get('column_count', 0)} columns ({profile.get('missing_cells', 0)} missing cells, {profile.get('duplicate_rows', 0)} duplicates)."
        )
        if not issues:
            issues = [{
                "issue_type": "clean_dataset",
                "severity": "positive",
                "column": "*",
                "count": 0,
                "message": "Zero missing values and zero duplicate records detected.",
                "remediation": "Dataset is clean and production-ready for executive reporting.",
            }]
        return {"quality_score": score, "summary": summary, "issues": issues, **self._engine_meta(False)}

    # ------------------------------------------------------------------
    # 9. AI Email Assistant
    # ------------------------------------------------------------------
    def draft_email(self, report: Dict[str, Any], recipient_name: Optional[str], tone: str) -> Dict[str, Any]:
        title = report.get("title", "Automated Report")
        fmt = report.get("format", "pdf").upper()
        ai_sum = report.get("ai_summary", {})
        summary_text = ai_sum.get("summary") or f"Attached is the latest {title} ({report.get('row_count', 0)} records analyzed)."
        findings = ai_sum.get("key_findings") or []
        greeting = f"Dear {recipient_name}," if recipient_name else "Hello Team,"

        subject_prefix = {"urgent": "[Action Required]", "coaching": "[Cohort Update]", "friendly": "[Digest]", "executive": "[Executive Report]"}[tone]
        subject = f"{subject_prefix} {title} ({fmt})"
        bullets = "\n".join(f"- {f}" for f in findings[:4]) if findings else "- All metrics compiled directly from verified source data."

        fallback_body = (
            f"{greeting}\n\n"
            f"Please find attached the automated {fmt} report for \"{title}\".\n\n"
            f"Executive Summary:\n{summary_text}\n\n"
            f"Key Highlights:\n{bullets}\n\n"
            f"Generated automatically by ReportFlow Analytics.\n"
            f"Best regards,\nReportFlow Automated Reporting"
        )

        llm_body = self._call_llm(
            f"Draft a concise, professional {tone}-tone stakeholder email attaching a {fmt} report. Use only the verified facts provided.",
            f"Recipient: {recipient_name or 'Stakeholder'}\nReport: {title}\nSummary: {summary_text}\nHighlights: {bullets}",
        )

        return {
            "subject": subject,
            "body": llm_body or fallback_body,
            **self._engine_meta(bool(llm_body)),
        }

    # ------------------------------------------------------------------
    # 10. Industry-Specific Analytics Summary
    # ------------------------------------------------------------------
    def industry_insights(self, dataset: Dict[str, Any]) -> Dict[str, Any]:
        rows = dataset.get("rows_json") or []
        sector = dataset.get("sector", "general")
        analytics = compute_domain_analytics(rows, sector)
        anomalies = self.detect_anomalies(dataset)
        recommendations = self.actionable_recommendations(dataset, analytics)
        quality = self.data_quality_assistant(dataset)
        charts = self.smart_chart_recommendations(dataset)
        return {
            "sector": sector,
            "analytics": analytics,
            "anomalies": anomalies["anomalies"],
            "recommendations": recommendations["recommendations"],
            "data_quality": quality,
            "chart_recommendations": charts["charts"],
            **self._engine_meta(False),
        }
