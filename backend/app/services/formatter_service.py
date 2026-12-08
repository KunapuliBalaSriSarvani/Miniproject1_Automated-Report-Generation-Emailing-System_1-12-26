"""
Formatter Service (PDF / Excel / CSV) — preserves PDF Formatter class responsibility.
Produces executive-ready PDF (branded header, page numbers, embedded charts,
grouped rollups, recommendations, anomalies, and status color-coding),
multi-sheet styled Excel (.xlsx with native Excel BarChart), and clean CSV exports.
"""
import io
from datetime import datetime, timezone
from typing import Any, Dict, List

from docx import Document as DocxDocument
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Inches as DocxInches, Pt as DocxPt, RGBColor as DocxRGB
import openpyxl
from openpyxl.chart import BarChart as ExcelBarChart, Reference
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
import pandas as pd
from PIL import Image, ImageDraw
from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.graphics.shapes import Drawing
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

CRITICAL_STATUSES = {"At Risk", "Critical Low", "Flagged Overbudget", "Intervention Required", "Closed Lost", "No"}
WARNING_STATUSES = {"Watchlist", "Reorder Needed", "Needs Targeted Support", "Negotiation"}
POSITIVE_STATUSES = {"Internship Ready", "On Track", "Healthy", "Approved", "Closed Won", "Yes"}


class FormatterService:
    NAVY = colors.HexColor("#0F172A")
    BLUE = colors.HexColor("#1D4ED8")
    EMERALD = colors.HexColor("#059669")
    SLATE = colors.HexColor("#475569")
    BORDER = colors.HexColor("#CBD5E1")
    WARM_BG = colors.HexColor("#F8FAFC")
    ROSE_BG = colors.HexColor("#FEE2E2")
    AMBER_BG = colors.HexColor("#FEF3C7")
    EMERALD_BG = colors.HexColor("#D1FAE5")

    def _ordered_columns(self, df: pd.DataFrame, report: Dict[str, Any]) -> List[str]:
        cfg = report.get("config") or {}
        selected = cfg.get("selected_metrics") or []
        group_by = cfg.get("group_by")
        ordered: List[str] = []

        for c in df.columns:
            if any(k in c.lower() for k in ("id", "name", "sku", "ticket", "deal")) and c not in ordered:
                ordered.append(c)
                if len(ordered) >= 2:
                    break
        if group_by and group_by in df.columns and group_by not in ordered:
            ordered.append(group_by)
        for c in df.columns:
            if any(k in c.lower() for k in ("status", "tier", "stage", "sla_met")) and c not in ordered:
                ordered.append(c)
                break
        for c in selected:
            if c in df.columns and c not in ordered:
                ordered.append(c)
        for c in df.columns:
            if len(ordered) >= 9:
                break
            if c not in ordered:
                ordered.append(c)
        return ordered[:9]

    def format_csv(self, rows: List[Dict[str, Any]]) -> bytes:
        df = pd.DataFrame(rows)
        return df.to_csv(index=False).encode("utf-8")

    def format_excel(self, report: Dict[str, Any], rows: List[Dict[str, Any]]) -> bytes:
        wb = openpyxl.Workbook()
        header_fill = PatternFill("solid", fgColor="0F172A")
        accent_fill = PatternFill("solid", fgColor="EFF6FF")
        rose_fill = PatternFill("solid", fgColor="FEE2E2")
        amber_fill = PatternFill("solid", fgColor="FEF3C7")
        emerald_fill = PatternFill("solid", fgColor="D1FAE5")
        header_font = Font(color="FFFFFF", bold=True, size=11)
        title_font = Font(color="0F172A", bold=True, size=15)

        calc = report.get("calculated_metrics") or {}
        cfg = report.get("config") or {}

        # Sheet 1: Executive Summary, KPIs & Recommendations
        ws_sum = wb.active
        ws_sum.title = "Executive Summary"
        ws_sum["A1"] = report.get("title", "ReportFlow Report")
        ws_sum["A1"].font = title_font
        ws_sum["A2"] = (
            f"Dataset: {calc.get('dataset_name', 'Workspace')} | "
            f"Category: {report.get('report_type', 'performance').title()} | "
            f"Group By: {cfg.get('group_by') or 'None'} | "
            f"Generated: {report.get('generated_at', '')[:19]}"
        )
        ws_sum["A2"].font = Font(color="475569", size=10)

        ai_sum = report.get("ai_summary") or {}
        ws_sum["A4"] = "Executive Summary"
        ws_sum["A4"].font = Font(color="1D4ED8", bold=True, size=12)
        ws_sum["A5"] = ai_sum.get("summary", "Calculated metrics summary.")
        ws_sum["A5"].alignment = Alignment(wrap_text=True)
        ws_sum.merge_cells("A5:E5")
        ws_sum.row_dimensions[5].height = 48

        ws_sum["A7"] = "Metric"
        ws_sum["B7"] = "Value"
        ws_sum["C7"] = "Context"
        for col_idx in range(1, 4):
            cell = ws_sum.cell(row=7, column=col_idx)
            cell.fill = header_fill
            cell.font = header_font

        row_cursor = 8
        for kpi in calc.get("kpis", []):
            ws_sum.cell(row=row_cursor, column=1, value=str(kpi.get("label", "")))
            ws_sum.cell(row=row_cursor, column=2, value=str(kpi.get("value", "")))
            ws_sum.cell(row=row_cursor, column=3, value=str(kpi.get("subtext", "")))
            if row_cursor % 2 == 0:
                for c in range(1, 4):
                    ws_sum.cell(row=row_cursor, column=c).fill = accent_fill
            row_cursor += 1

        recs = calc.get("recommendations") or []
        if recs:
            row_cursor += 1
            ws_sum.cell(row=row_cursor, column=1, value="Actionable Recommendations").font = Font(color="1D4ED8", bold=True, size=12)
            row_cursor += 1
            for col_idx, h in enumerate(["Priority", "Recommendation", "Rationale & Expected Impact"], start=1):
                c = ws_sum.cell(row=row_cursor, column=col_idx, value=h)
                c.fill = header_fill
                c.font = header_font
            row_cursor += 1
            for rec in recs:
                ws_sum.cell(row=row_cursor, column=1, value=rec.get("priority", ""))
                ws_sum.cell(row=row_cursor, column=2, value=rec.get("title", ""))
                ws_sum.cell(row=row_cursor, column=3, value=f"{rec.get('rationale', '')} Impact: {rec.get('impact', '')}")
                ws_sum.cell(row=row_cursor, column=3).alignment = Alignment(wrap_text=True)
                row_cursor += 1

        ws_sum.column_dimensions["A"].width = 30
        ws_sum.column_dimensions["B"].width = 28
        ws_sum.column_dimensions["C"].width = 56

        # Sheet 2: Grouped Breakdown + Embedded Excel Chart
        grouped = calc.get("grouped_summary") or []
        if grouped:
            ws_grp = wb.create_sheet("Grouped Breakdown")
            g_cols = list(grouped[0].keys())
            for c_idx, col_name in enumerate(g_cols, start=1):
                cell = ws_grp.cell(row=1, column=c_idx, value=col_name.replace("_", " ").title())
                cell.fill = header_fill
                cell.font = header_font
            for r_idx, row in enumerate(grouped, start=2):
                for c_idx, col_name in enumerate(g_cols, start=1):
                    ws_grp.cell(row=r_idx, column=c_idx, value=row.get(col_name))
            for c_idx in range(1, len(g_cols) + 1):
                ws_grp.column_dimensions[get_column_letter(c_idx)].width = 20

            if len(g_cols) >= 2 and len(grouped) >= 2:
                chart = ExcelBarChart()
                chart.title = f"Comparison by {(cfg.get('group_by') or g_cols[0]).replace('_', ' ').title()}"
                data_ref = Reference(ws_grp, min_col=2, min_row=1, max_col=min(3, len(g_cols)), max_row=len(grouped) + 1)
                cats_ref = Reference(ws_grp, min_col=1, min_row=2, max_row=len(grouped) + 1)
                chart.add_data(data_ref, titles_from_data=True)
                chart.set_categories(cats_ref)
                chart.width = 18
                chart.height = 10
                ws_grp.add_chart(chart, f"A{len(grouped) + 4}")

        # Sheet 3: Filtered & Ordered Data Records with Status Color-Coding
        ws_data = wb.create_sheet("Report Data")
        df = pd.DataFrame(rows)
        if not df.empty:
            cols = self._ordered_columns(df, report)
            for c_idx, col_name in enumerate(cols, start=1):
                cell = ws_data.cell(row=1, column=c_idx, value=str(col_name))
                cell.fill = header_fill
                cell.font = header_font
            for r_idx, row in enumerate(df[cols].to_dict(orient="records"), start=2):
                for c_idx, col_name in enumerate(cols, start=1):
                    val = row.get(col_name)
                    cell = ws_data.cell(row=r_idx, column=c_idx, value="" if val is None else val)
                    s_val = str(val)
                    if s_val in CRITICAL_STATUSES:
                        cell.fill = rose_fill
                    elif s_val in WARNING_STATUSES:
                        cell.fill = amber_fill
                    elif s_val in POSITIVE_STATUSES:
                        cell.fill = emerald_fill
            for c_idx, col_name in enumerate(cols, start=1):
                max_len = max([len(str(col_name))] + [len(str(r.get(col_name, ""))) for r in df.head(50).to_dict(orient="records")])
                ws_data.column_dimensions[get_column_letter(c_idx)].width = min(38, max(12, max_len + 3))

        # Sheet 4: Metric Statistics
        summary_stats = calc.get("summary_stats", {})
        if summary_stats:
            ws_stats = wb.create_sheet("Numeric Statistics")
            stat_headers = ["Column", "Mean", "Median", "Min", "Max", "Sum"]
            for c_idx, h in enumerate(stat_headers, start=1):
                cell = ws_stats.cell(row=1, column=c_idx, value=h)
                cell.fill = header_fill
                cell.font = header_font
            for r_idx, (col_name, st) in enumerate(summary_stats.items(), start=2):
                ws_stats.cell(row=r_idx, column=1, value=col_name)
                ws_stats.cell(row=r_idx, column=2, value=st.get("mean"))
                ws_stats.cell(row=r_idx, column=3, value=st.get("median"))
                ws_stats.cell(row=r_idx, column=4, value=st.get("min"))
                ws_stats.cell(row=r_idx, column=5, value=st.get("max"))
                ws_stats.cell(row=r_idx, column=6, value=st.get("sum"))
            for c_idx in range(1, 7):
                ws_stats.column_dimensions[get_column_letter(c_idx)].width = 20

        buf = io.BytesIO()
        wb.save(buf)
        return buf.getvalue()

    def _build_pdf_bar_chart(self, grouped: List[Dict[str, Any]], group_col: str, metric_col: str) -> Drawing:
        drawing = Drawing(680, 170)
        chart = VerticalBarChart()
        chart.x = 50
        chart.y = 30
        chart.height = 122
        chart.width = 580
        labels = [str(r.get(group_col, ""))[:18] for r in grouped[:8]]
        values = [float(r.get(metric_col) or 0) for r in grouped[:8]]
        chart.data = [values]
        chart.categoryAxis.categoryNames = labels
        chart.categoryAxis.labels.fontSize = 7.5
        chart.valueAxis.labels.fontSize = 7.5
        chart.valueAxis.valueMin = 0
        chart.bars[0].fillColor = self.BLUE
        drawing.add(chart)
        return drawing

    def _draw_footer(self, canvas, doc):
        canvas.saveState()
        canvas.setStrokeColor(self.BORDER)
        canvas.line(0.5 * inch, 0.38 * inch, 11.19 * inch, 0.38 * inch)
        canvas.setFont("Helvetica", 7.5)
        canvas.setFillColor(self.SLATE)
        canvas.drawString(0.5 * inch, 0.24 * inch, "ReportFlow Executive Intelligence · Grounded Automated Reporting")
        canvas.drawRightString(11.19 * inch, 0.24 * inch, f"Page {doc.page}")
        canvas.restoreState()

    def format_pdf(self, report: Dict[str, Any], rows: List[Dict[str, Any]]) -> bytes:
        buf = io.BytesIO()
        doc = SimpleDocTemplate(
            buf,
            pagesize=landscape(A4),
            leftMargin=0.5 * inch,
            rightMargin=0.5 * inch,
            topMargin=0.45 * inch,
            bottomMargin=0.52 * inch,
        )
        styles = getSampleStyleSheet()
        banner_title = ParagraphStyle("RFBannerTitle", parent=styles["Heading1"], fontSize=16, textColor=colors.white, spaceAfter=2)
        banner_sub = ParagraphStyle("RFBannerSub", parent=styles["Normal"], fontSize=8.5, textColor=colors.HexColor("#CBD5E1"))
        h2_style = ParagraphStyle("RFH2", parent=styles["Heading2"], fontSize=11.5, textColor=self.BLUE, spaceBefore=10, spaceAfter=5)
        body_style = ParagraphStyle("RFBody", parent=styles["Normal"], fontSize=9.2, leading=13, textColor=self.NAVY)
        bullet_style = ParagraphStyle("RFBullet", parent=styles["Normal"], fontSize=8.8, leading=12, textColor=self.NAVY, leftIndent=10)
        cell_style = ParagraphStyle("RFCell", parent=styles["Normal"], fontSize=7.5, leading=9.5, textColor=self.NAVY)

        calc = report.get("calculated_metrics") or {}
        cfg = report.get("config") or {}
        group_col = cfg.get("group_by")
        gen_time = report.get("generated_at", datetime.now(timezone.utc).isoformat())[:19].replace("T", " ")

        # Branded Navy Executive Header Card
        banner_tbl = Table(
            [[
                [
                    Paragraph(report.get("title", "ReportFlow Automated Report"), banner_title),
                    Paragraph(
                        f"ReportFlow Analytics &nbsp;|&nbsp; Dataset: {calc.get('dataset_name', 'Workspace')} &nbsp;|&nbsp; "
                        f"Category: {report.get('report_type', 'performance').title()} &nbsp;|&nbsp; "
                        f"Group By: {group_col or 'None'} &nbsp;|&nbsp; Records: {len(rows)} &nbsp;|&nbsp; {gen_time} UTC",
                        banner_sub,
                    ),
                ]
            ]],
            colWidths=[10.69 * inch],
        )
        banner_tbl.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, -1), self.NAVY),
                    ("LEFTPADDING", (0, 0), (-1, -1), 14),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 14),
                    ("TOPPADDING", (0, 0), (-1, -1), 10),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
                ]
            )
        )

        elements: List[Any] = [banner_tbl, Spacer(1, 8)]

        ai_sum = report.get("ai_summary") or {}
        narrative = calc.get("narrative_sections") or {}
        if ai_sum.get("summary") or narrative:
            elements.append(Paragraph("Executive Summary & Analytical Narrative", h2_style))
            if ai_sum.get("summary"):
                elements.append(Paragraph(ai_sum["summary"], body_style))
                elements.append(Spacer(1, 4))
            for para_key, label in [
                ("question_prose", "Targeted Question Analysis"),
                ("overview_prose", "Scope & Statistical Overview"),
                ("drivers_prose", "Key Drivers & Correlation Findings"),
                ("segment_prose", "Segment Comparison Insights"),
                ("risk_prose", "Risk & Operational Outlook"),
            ]:
                text = narrative.get(para_key)
                if text:
                    elements.append(Paragraph(f"<b>{label}:</b> {text}", body_style))
                    elements.append(Spacer(1, 3))
            for hl in (calc.get("highlights") or [])[:4]:
                elements.append(Paragraph(f"&bull; {hl}", bullet_style))
            elements.append(Spacer(1, 6))

        kpis = calc.get("kpis", [])
        if kpis:
            elements.append(Paragraph("Calculated Key Performance Indicators", h2_style))
            kpi_data = [["Metric", "Calculated Value", "Context"]]
            for k in kpis[:6]:
                kpi_data.append([str(k.get("label", "")), str(k.get("value", "")), str(k.get("subtext", ""))])
            kpi_tbl = Table(kpi_data, colWidths=[2.8 * inch, 2.2 * inch, 5.69 * inch])
            kpi_tbl.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), self.NAVY),
                        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                        ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, self.WARM_BG]),
                        ("GRID", (0, 0), (-1, -1), 0.5, self.BORDER),
                        ("PADDING", (0, 0), (-1, -1), 5),
                    ]
                )
            )
            elements.append(kpi_tbl)
            elements.append(Spacer(1, 8))

        grouped = calc.get("grouped_summary") or []
        if grouped and group_col:
            g_cols = list(grouped[0].keys())[:6]
            elements.append(Paragraph(f"Grouped Breakdown by {group_col.replace('_', ' ').title()}", h2_style))
            grp_rows = [[Paragraph(f"<b>{c.replace('_', ' ').title()}</b>", ParagraphStyle("GH", parent=cell_style, textColor=colors.white)) for c in g_cols]]
            for rec in grouped[:12]:
                grp_rows.append([Paragraph(str(rec.get(c, ""))[:32], cell_style) for c in g_cols])
            gw = (10.69 * inch) / max(1, len(g_cols))
            grp_tbl = Table(grp_rows, colWidths=[gw] * len(g_cols), repeatRows=1)
            grp_tbl.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), self.EMERALD),
                        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, self.WARM_BG]),
                        ("GRID", (0, 0), (-1, -1), 0.4, self.BORDER),
                        ("PADDING", (0, 0), (-1, -1), 4),
                    ]
                )
            )
            elements.append(grp_tbl)

            numeric_g = [c for c in g_cols if c != group_col and c != "record_count"]
            if numeric_g and len(grouped) >= 2:
                elements.append(Spacer(1, 6))
                elements.append(Paragraph(f"Visual Chart: {numeric_g[0].replace('_', ' ').title()} by {group_col.replace('_', ' ').title()}", h2_style))
                elements.append(self._build_pdf_bar_chart(grouped, group_col, numeric_g[0]))

        # Actionable Recommendations & Anomaly Callouts
        recs = calc.get("recommendations") or []
        anomalies = calc.get("anomalies") or []
        if recs or anomalies:
            elements.append(Paragraph("Prioritized Recommendations & Risk Alerts", h2_style))
            insight_rows = [["Category / Priority", "Insight / Action", "Details & Expected Impact"]]
            for rec in recs[:3]:
                insight_rows.append([
                    Paragraph(f"<b>{rec.get('priority', 'Action')} Priority</b>", cell_style),
                    Paragraph(str(rec.get("title", "")), cell_style),
                    Paragraph(f"{rec.get('rationale', '')} Impact: {rec.get('impact', '')}", cell_style),
                ])
            for anom in anomalies[:3]:
                insight_rows.append([
                    Paragraph(f"<b>Anomaly ({anom.get('severity', 'warning')})</b>", cell_style),
                    Paragraph(str(anom.get("entity", "")), cell_style),
                    Paragraph(str(anom.get("description", "")), cell_style),
                ])
            ins_tbl = Table(insight_rows, colWidths=[1.6 * inch, 3.3 * inch, 5.79 * inch], repeatRows=1)
            ins_tbl.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), self.SLATE),
                        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, self.WARM_BG]),
                        ("GRID", (0, 0), (-1, -1), 0.4, self.BORDER),
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                        ("PADDING", (0, 0), (-1, -1), 5),
                    ]
                )
            )
            elements.append(ins_tbl)
            elements.append(Spacer(1, 8))

        # Detailed Data Breakdown with conditional status coloring (concise 25-row executive sample)
        if rows:
            elements.append(Paragraph(f"Representative Data Records (Showing {min(len(rows), 25)} of {len(rows)} records)", h2_style))
            df = pd.DataFrame(rows)
            display_cols = self._ordered_columns(df, report)
            table_rows = [[Paragraph(f"<b>{c.replace('_', ' ').title()}</b>", ParagraphStyle("H", parent=cell_style, textColor=colors.white)) for c in display_cols]]
            cell_styles: List[Any] = [
                ("BACKGROUND", (0, 0), (-1, 0), self.BLUE),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, self.WARM_BG]),
                ("GRID", (0, 0), (-1, -1), 0.4, self.BORDER),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 4),
            ]
            for r_idx, rec in enumerate(df[display_cols].head(25).to_dict(orient="records"), start=1):
                row_cells = []
                for c_idx, c in enumerate(display_cols):
                    val_str = str(rec.get(c, ""))
                    row_cells.append(Paragraph(val_str[:44], cell_style))
                    if val_str in CRITICAL_STATUSES:
                        cell_styles.append(("BACKGROUND", (c_idx, r_idx), (c_idx, r_idx), self.ROSE_BG))
                    elif val_str in WARNING_STATUSES:
                        cell_styles.append(("BACKGROUND", (c_idx, r_idx), (c_idx, r_idx), self.AMBER_BG))
                    elif val_str in POSITIVE_STATUSES:
                        cell_styles.append(("BACKGROUND", (c_idx, r_idx), (c_idx, r_idx), self.EMERALD_BG))
                table_rows.append(row_cells)

            col_width = (10.69 * inch) / max(1, len(display_cols))
            data_tbl = Table(table_rows, colWidths=[col_width] * len(display_cols), repeatRows=1)
            data_tbl.setStyle(TableStyle(cell_styles))
            elements.append(data_tbl)

        doc.build(elements, onFirstPage=self._draw_footer, onLaterPages=self._draw_footer)
        return buf.getvalue()

    @staticmethod
    def _set_docx_cell_bg(cell: Any, hex_color: str) -> None:
        shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
        cell._tc.get_or_add_tcPr().append(shading)

    @staticmethod
    def _set_docx_cell_margins(cell: Any, top: int = 80, bottom: int = 80, left: int = 120, right: int = 120) -> None:
        tcPr = cell._tc.get_or_add_tcPr()
        tcMar = OxmlElement("w:tcMar")
        for m, val in (("top", top), ("bottom", bottom), ("left", left), ("right", right)):
            node = OxmlElement(f"w:{m}")
            node.set(qn("w:w"), str(val))
            node.set(qn("w:type"), "dxa")
            tcMar.append(node)
        tcPr.append(tcMar)

    def _build_docx_chart_png(self, report: Dict[str, Any], rows: List[Dict[str, Any]]) -> bytes | None:
        """Render a crisp 2x resolution executive bar chart PNG for Word embedding."""
        calc = report.get("calculated_metrics") or {}
        grouped = calc.get("grouped_summary") or []
        labels: List[str] = []
        values: List[float] = []
        metric_name = "Metric"

        if grouped:
            keys = [k for k in grouped[0].keys() if k != "group" and isinstance(grouped[0][k], (int, float))]
            metric_name = keys[0].replace("_", " ").title() if keys else "Count"
            for item in grouped[:7]:
                labels.append(str(item.get("group", ""))[:14])
                values.append(float(item.get(keys[0], 0)) if keys else 0.0)
        elif rows:
            df = pd.DataFrame(rows)
            num_cols = [c for c in df.columns if pd.api.types.is_numeric_dtype(df[c])]
            if num_cols:
                metric_name = "Mean across numeric metrics"
                for c in num_cols[:6]:
                    labels.append(c.replace("_", " ").title()[:14])
                    values.append(round(float(df[c].mean()), 2))

        if not values or max(abs(v) for v in values) == 0:
            return None

        w, h = 920, 380
        img = Image.new("RGB", (w, h), (250, 249, 246))
        draw = ImageDraw.Draw(img)

        # Title + plot box
        draw.text((36, 18), f"{metric_name} Overview", fill=(15, 23, 42))
        px0, py0, px1, py1 = 64, 52, w - 36, h - 68
        draw.rectangle([px0, py0, px1, py1], fill=(255, 255, 255), outline=(226, 232, 240), width=2)

        max_v = max(max(values), 1e-6) * 1.15
        for g in range(5):
            gy = int(py1 - (py1 - py0) * (g / 4.0))
            draw.line([(px0, gy), (px1, gy)], fill=(241, 245, 249), width=1)
            tick = round(max_v * (g / 4.0), 1)
            draw.text((10, gy - 6), str(tick), fill=(100, 116, 139))

        n = len(values)
        slot_w = (px1 - px0 - 24) / max(1, n)
        bar_w = min(64, max(22, int(slot_w * 0.56)))
        palette = [(15, 118, 110), (29, 78, 216), (5, 150, 105), (15, 23, 42), (217, 119, 6), (71, 85, 105), (3, 105, 161)]

        for idx, (lbl, val) in enumerate(zip(labels, values)):
            cx = int(px0 + 12 + slot_w * idx + slot_w / 2)
            bh = int((max(0.0, val) / max_v) * (py1 - py0 - 16))
            x0, x1 = int(cx - bar_w / 2), int(cx + bar_w / 2)
            y0, y1 = py1 - bh, py1
            draw.rectangle([x0, y0, x1, y1], fill=palette[idx % len(palette)])
            val_txt = f"{val:,.1f}" if abs(val) < 10000 else f"{val:,.0f}"
            draw.text((x0, max(py0 + 4, y0 - 16)), val_txt, fill=(15, 23, 42))
            draw.text((max(px0 + 2, x0 - 6), py1 + 10), lbl, fill=(51, 65, 85))

        out = io.BytesIO()
        img.save(out, format="PNG")
        return out.getvalue()

    def format_docx(self, report: Dict[str, Any], rows: List[Dict[str, Any]]) -> bytes:
        doc = DocxDocument()
        for sec in doc.sections:
            sec.top_margin = DocxInches(0.65)
            sec.bottom_margin = DocxInches(0.65)
            sec.left_margin = DocxInches(0.7)
            sec.right_margin = DocxInches(0.7)

        normal_style = doc.styles["Normal"]
        normal_style.font.name = "Calibri"
        normal_style.font.size = DocxPt(10.5)
        normal_style.font.color.rgb = DocxRGB(15, 23, 42)

        # Branded header strip
        hdr = doc.add_paragraph()
        hdr_run = hdr.add_run("REPORTFLOW INTELLIGENCE BRIEF")
        hdr_run.bold = True
        hdr_run.font.size = DocxPt(9)
        hdr_run.font.color.rgb = DocxRGB(15, 118, 110)

        title_p = doc.add_paragraph()
        title_p.paragraph_format.space_before = DocxPt(2)
        title_p.paragraph_format.space_after = DocxPt(4)
        tr = title_p.add_run(report.get("title", "Executive Report"))
        tr.bold = True
        tr.font.size = DocxPt(20)
        tr.font.color.rgb = DocxRGB(15, 23, 42)

        cfg = report.get("config") or {}
        sector_lbl = str(cfg.get("sector") or "general").replace("_", " ").title()
        meta_p = doc.add_paragraph()
        meta_p.paragraph_format.space_after = DocxPt(10)
        mr = meta_p.add_run(
            f"Type: {str(report.get('report_type', 'performance')).title()}   |   "
            f"Domain: {sector_lbl}   |   Records: {report.get('row_count', len(rows))}   |   "
            f"Generated: {datetime.now(timezone.utc).strftime('%d %b %Y %H:%M UTC')}"
        )
        mr.font.size = DocxPt(9.5)
        mr.font.color.rgb = DocxRGB(100, 116, 139)

        def add_section_heading(text: str) -> None:
            p = doc.add_paragraph()
            p.paragraph_format.space_before = DocxPt(12)
            p.paragraph_format.space_after = DocxPt(4)
            r = p.add_run(text)
            r.bold = True
            r.font.size = DocxPt(13)
            r.font.color.rgb = DocxRGB(29, 78, 216)

        # User Focus / Question Brief if present
        notes_text = str(cfg.get("notes") or "").strip()
        if notes_text:
            add_section_heading("Report Scope & Focus Question")
            np_p = doc.add_paragraph(notes_text)
            np_p.paragraph_format.space_after = DocxPt(6)

        # Executive Summary Narrative
        ai_sum = report.get("ai_summary") or {}
        if ai_sum.get("summary"):
            add_section_heading("Executive Narrative & Summary")
            sp = doc.add_paragraph(str(ai_sum["summary"]))
            sp.paragraph_format.line_spacing = 1.2
            for f in (ai_sum.get("key_findings") or [])[:6]:
                fp = doc.add_paragraph(str(f), style="List Bullet")
                fp.paragraph_format.space_after = DocxPt(2)

        # Executive KPI Strip Table
        calc = report.get("calculated_metrics") or {}
        kpis = calc.get("kpis") or []
        if kpis:
            add_section_heading("Verified Key Performance Indicators")
            ktbl = doc.add_table(rows=2, cols=min(4, len(kpis)))
            ktbl.autofit = True
            for i, kpi in enumerate(kpis[:4]):
                c0 = ktbl.cell(0, i)
                c1 = ktbl.cell(1, i)
                self._set_docx_cell_bg(c0, "0F172A")
                self._set_docx_cell_bg(c1, "F8FAFC")
                self._set_docx_cell_margins(c0)
                self._set_docx_cell_margins(c1)
                p0 = c0.paragraphs[0]
                r0 = p0.add_run(str(kpi.get("label", "")))
                r0.bold = True
                r0.font.size = DocxPt(9)
                r0.font.color.rgb = DocxRGB(255, 255, 255)

                p1 = c1.paragraphs[0]
                rv = p1.add_run(f"{kpi.get('value', '')}\n")
                rv.bold = True
                rv.font.size = DocxPt(13)
                rv.font.color.rgb = DocxRGB(15, 23, 42)
                rs = p1.add_run(str(kpi.get("subtext", "")))
                rs.font.size = DocxPt(8)
                rs.font.color.rgb = DocxRGB(100, 116, 139)

        # Visual Chart Image
        chart_png = self._build_docx_chart_png(report, rows)
        if chart_png:
            add_section_heading("Visual Distribution Analysis")
            pic_p = doc.add_paragraph()
            pic_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            pic_p.add_run().add_picture(io.BytesIO(chart_png), width=DocxInches(6.6))

        # Recommendations & Anomalies
        recs = ai_sum.get("recommendations") or []
        anoms = ai_sum.get("anomalies") or []
        if recs or anoms:
            add_section_heading("AI Recommendations & Risk Anomalies")
            for rec in recs[:5]:
                rp = doc.add_paragraph(style="List Bullet")
                rr1 = rp.add_run(f"[{rec.get('priority', 'Action')}] {rec.get('title', '')}: ")
                rr1.bold = True
                rp.add_run(f"{rec.get('rationale', '')} (Expected impact: {rec.get('impact', 'Measurable lift')})")
            for anom in anoms[:4]:
                ap = doc.add_paragraph(style="List Bullet")
                ar1 = ap.add_run(f"[Anomaly | Z={anom.get('z_score', '')}] {anom.get('entity', '')}: ")
                ar1.bold = True
                ar1.font.color.rgb = DocxRGB(185, 28, 28)
                ap.add_run(str(anom.get("description", "")))

        # Detailed Data Table (top 25 representative rows)
        if rows:
            df = pd.DataFrame(rows)
            display_cols = self._ordered_columns(df, report)
            add_section_heading(f"Supporting Data Records (Showing {min(len(rows), 25)} of {len(rows)})")
            dtbl = doc.add_table(rows=1, cols=len(display_cols))
            dtbl.autofit = True
            hdr_cells = dtbl.rows[0].cells
            for c_idx, col_name in enumerate(display_cols):
                self._set_docx_cell_bg(hdr_cells[c_idx], "1D4ED8")
                self._set_docx_cell_margins(hdr_cells[c_idx], 60, 60, 80, 80)
                hp = hdr_cells[c_idx].paragraphs[0]
                hr = hp.add_run(col_name.replace("_", " ").title())
                hr.bold = True
                hr.font.size = DocxPt(8.5)
                hr.font.color.rgb = DocxRGB(255, 255, 255)

            for r_idx, rec in enumerate(df[display_cols].head(25).to_dict(orient="records")):
                row_cells = dtbl.add_row().cells
                for c_idx, col_name in enumerate(display_cols):
                    val_str = str(rec.get(col_name, ""))[:44]
                    bg = "F8FAFC" if r_idx % 2 == 1 else "FFFFFF"
                    if val_str in CRITICAL_STATUSES:
                        bg = "FEE2E2"
                    elif val_str in WARNING_STATUSES:
                        bg = "FEF3C7"
                    elif val_str in POSITIVE_STATUSES:
                        bg = "D1FAE5"
                    self._set_docx_cell_bg(row_cells[c_idx], bg)
                    self._set_docx_cell_margins(row_cells[c_idx], 50, 50, 80, 80)
                    cp = row_cells[c_idx].paragraphs[0]
                    cr = cp.add_run(val_str)
                    cr.font.size = DocxPt(8.5)

        out_buf = io.BytesIO()
        doc.save(out_buf)
        return out_buf.getvalue()

    def export_report(self, report: Dict[str, Any], rows: List[Dict[str, Any]], fmt: str) -> bytes:
        fmt = fmt.lower()
        if fmt == "csv":
            return self.format_csv(rows)
        if fmt in ("excel", "xlsx"):
            return self.format_excel(report, rows)
        if fmt in ("docx", "word"):
            return self.format_docx(report, rows)
        return self.format_pdf(report, rows)
