import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, FileText, GitCompare, Mail, Plus, Send, Trash2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge, Button, Card, CardHeader, EmptyState, Modal, Skeleton } from '@/components/ui/Primitives';
import { FluteCrestEmblem } from '@/components/ui/FluteCrestEmblem';
import { useToast } from '@/components/ui/ToastContext';
import { api } from '@/lib/api';
import { formatDateTime, formatSectorLabel } from '@/lib/utils';
import type { ReportRecord } from '@/types';

export function ReportsPage() {
  const { toast } = useToast();
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [previewReport, setPreviewReport] = useState<ReportRecord | null>(null);
  const [emailReport, setEmailReport] = useState<ReportRecord | null>(null);
  const [recipients, setRecipients] = useState('');
  const [ccRecipients, setCcRecipients] = useState('');
  const [bccRecipients, setBccRecipients] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailTone, setEmailTone] = useState<'executive' | 'coaching' | 'urgent' | 'friendly'>('executive');
  const [sending, setSending] = useState(false);

  // Report Comparison
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');
  const [comparison, setComparison] = useState<any>(null);

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ reports: ReportRecord[] }>('/api/reports');
      setReports(res.reports);
      if (res.reports.length >= 2) {
        setCompareA((p) => p || res.reports[0].id);
        setCompareB((p) => p || res.reports[1].id);
      }
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleExport = async (rep: ReportRecord, fmt: 'pdf' | 'docx' | 'excel' | 'csv') => {
    try {
      const ext = fmt === 'excel' ? 'xlsx' : fmt;
      const safe = rep.title.replace(/[^a-z0-9_-]+/gi, '_').slice(0, 40);
      await api.downloadReport(rep.id, fmt, `${safe}.${ext}`);
      toast(`Downloaded ${fmt.toUpperCase()} report.`, 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDraftEmail = async (rep: ReportRecord, tone = emailTone) => {
    try {
      const res = await api.post<{ subject: string; body: string }>('/api/ai/email-draft', {
        report_id: rep.id,
        tone,
      });
      setEmailSubject(res.subject);
      setEmailBody(res.body);
      toast('AI Email Assistant drafted subject and message.', 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const openPreview = async (rep: ReportRecord) => {
    setPreviewReport(rep);
    try {
      const res = await api.get<{ report: ReportRecord }>(`/api/reports/${rep.id}`);
      setPreviewReport(res.report);
    } catch {
      // keep initial summary view if fetch fails
    }
  };

  const openEmailModal = async (rep: ReportRecord) => {
    setEmailReport(rep);
    setEmailSubject(`[ReportFlow] ${rep.title} (${rep.format.toUpperCase()})`);
    setEmailBody(rep.ai_summary?.summary || `Please find attached "${rep.title}".`);
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailReport) return;
    const parseList = (raw: string) => raw.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
    const list = parseList(recipients);
    const ccList = parseList(ccRecipients);
    const bccList = parseList(bccRecipients);
    if (!list.length) {
      toast('Enter at least one recipient email.', 'error');
      return;
    }
    setSending(true);
    try {
      const res = await api.post<{ email_logs: any[] }>('/api/emails/send', {
        report_id: emailReport.id,
        recipients: list,
        cc: ccList,
        bcc: bccList,
        subject: emailSubject,
        body: emailBody,
      });
      const statuses = res.email_logs.map((l) => l.status).join(', ');
      const total = list.length + ccList.length + bccList.length;
      toast(`Dispatched to ${total} recipient(s) (${statuses}).`, 'success');
      setEmailReport(null);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleCompare = async () => {
    if (!compareA || !compareB || compareA === compareB) {
      toast('Select two distinct reports to compare.', 'error');
      return;
    }
    try {
      const res = await api.post<{ comparison: any }>('/api/reports/compare', {
        report_a_id: compareA,
        report_b_id: compareB,
      });
      setComparison(res.comparison);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.del(`/api/reports/${id}`);
      toast('Report deleted.', 'info');
      await loadReports();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const previewGrouped = previewReport?.calculated_metrics?.grouped_summary || [];
  const previewGroupCol = previewReport?.config?.group_by;
  const previewChartMetrics = previewGrouped.length
    ? Object.keys(previewGrouped[0]).filter((k) => k !== previewGroupCol && k !== 'record_count').slice(0, 2)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy tracking-tight">Reports Library</h1>
          <p className="text-sm text-slate-600 mt-1">
            Preview calculated reports with grouped charts, export PDF/Word/Excel/CSV, compare periods, and email stakeholders.
          </p>
        </div>
        <Link to="/report-builder">
          <Button variant="secondary">
            <Plus className="w-4 h-4" aria-hidden="true" />
            Build New Report
          </Button>
        </Link>
      </div>

      {/* Reports List */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : reports.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-5 h-5" />}
          title="No reports generated yet"
          description="Use the Report Builder or Natural-Language Report Builder to generate your first calculated report."
          action={
            <Link to="/report-builder">
              <Button variant="secondary">Open Report Builder</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {reports.map((rep) => {
            const dsName = rep.config?.dataset_name || (rep.calculated_metrics as any)?.dataset_name;
            const sector = rep.config?.sector || (rep.calculated_metrics as any)?.sector;
            return (
              <Card key={rep.id} className="p-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base font-semibold text-navy">{rep.title}</h2>
                      <Badge tone="blue">{rep.format.toUpperCase()}</Badge>
                      <Badge tone="emerald">{rep.report_type}</Badge>
                      {sector && <Badge tone="neutral">{formatSectorLabel(sector)}</Badge>}
                      {rep.config?.group_by && <Badge tone="neutral">by {rep.config.group_by}</Badge>}
                      <span className="text-xs text-slate-500">{rep.row_count} records</span>
                    </div>
                    {dsName && <div className="text-xs text-slate-500 mt-1">Source: {dsName}</div>}
                    {rep.ai_summary?.summary && (
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{rep.ai_summary.summary}</p>
                    )}
                    <div className="text-[11px] text-slate-400 mt-1.5">
                      Generated {formatDateTime(rep.generated_at)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => openPreview(rep)}>
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" /> Preview
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleExport(rep, 'pdf')}>
                      <Download className="w-3.5 h-3.5" aria-hidden="true" /> PDF
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleExport(rep, 'docx')}>
                      <Download className="w-3.5 h-3.5" aria-hidden="true" /> Word
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleExport(rep, 'excel')}>
                      <Download className="w-3.5 h-3.5" aria-hidden="true" /> Excel
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleExport(rep, 'csv')}>
                      <Download className="w-3.5 h-3.5" aria-hidden="true" /> CSV
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => openEmailModal(rep)}>
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" /> Email
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Delete ${rep.title}`}
                      onClick={() => handleDelete(rep.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-slate-500 hover:text-rose-600" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Report Comparison Card */}
      {reports.length >= 2 && (
        <Card>
          <CardHeader
            title="AI Report Comparison"
            description="Compare calculated averages and deltas between any two reports"
          />
          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[200px]">
                <label htmlFor="cmp-a" className="block text-xs font-medium text-slate-700 mb-1">
                  Baseline Report (A)
                </label>
                <select
                  id="cmp-a"
                  value={compareA}
                  onChange={(e) => setCompareA(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {reports.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.row_count} rows)
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[200px]">
                <label htmlFor="cmp-b" className="block text-xs font-medium text-slate-700 mb-1">
                  Target Report (B)
                </label>
                <select
                  id="cmp-b"
                  value={compareB}
                  onChange={(e) => setCompareB(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {reports.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.row_count} rows)
                    </option>
                  ))}
                </select>
              </div>
              <Button variant="primary" onClick={handleCompare}>
                <GitCompare className="w-4 h-4" aria-hidden="true" /> Compare Reports
              </Button>
            </div>

            {comparison && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-sm text-navy font-medium">{comparison.narrative}</p>
                {comparison.metric_deltas?.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {comparison.metric_deltas.map((d: any) => (
                      <div key={d.metric} className="p-3 bg-white rounded-lg border border-slate-200">
                        <div className="text-xs text-slate-500">{d.metric.replace(/_/g, ' ')}</div>
                        <div className="text-sm font-semibold text-navy mt-1 font-mono">
                          {d.report_a_mean} → {d.report_b_mean}
                        </div>
                        <div className={`text-xs font-medium mt-0.5 ${d.delta >= 0 ? 'text-emerald' : 'text-rose-600'}`}>
                          {d.delta >= 0 ? '+' : ''}
                          {d.delta} ({d.pct_change >= 0 ? '+' : ''}
                          {d.pct_change}%)
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Rich Report Preview Modal with Interactive Chart & Grouped Breakdown */}
      <Modal
        open={Boolean(previewReport)}
        onClose={() => setPreviewReport(null)}
        title={previewReport?.title || 'Report Preview'}
        maxWidth="max-w-5xl"
      >
        {previewReport && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <Badge tone="blue">{previewReport.report_type}</Badge>
              {previewReport.config?.group_by && <Badge tone="neutral">Grouped by {previewReport.config.group_by}</Badge>}
              <span>{previewReport.row_count} records analyzed</span>
              {(previewReport.config?.dataset_name || (previewReport.calculated_metrics as any)?.dataset_name) && (
                <span>· Source: {previewReport.config?.dataset_name || (previewReport.calculated_metrics as any)?.dataset_name}</span>
              )}
            </div>

            {previewReport.ai_summary?.summary && (
              <div className="p-4 rounded-xl bg-accent-soft/60 border border-blue-200">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-semibold text-accent uppercase tracking-wide">AI Executive Summary</span>
                  <Badge tone="neutral">
                    {previewReport.ai_summary.engine_mode === 'llm' ? 'LLM Grounded' : 'Rule-Based Analytics'}
                  </Badge>
                </div>
                <p className="text-sm text-navy leading-relaxed">{previewReport.ai_summary.summary}</p>
              </div>
            )}

            {(previewReport.calculated_metrics as any)?.narrative_sections && (
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2 text-xs text-slate-700 leading-relaxed">
                <h3 className="text-xs font-semibold text-navy uppercase tracking-wide">
                  Written Analytical Narrative
                </h3>
                {['question_prose', 'overview_prose', 'drivers_prose', 'segment_prose', 'risk_prose'].map((key) => {
                  const txt = (previewReport.calculated_metrics as any).narrative_sections[key];
                  return txt ? <p key={key}>{txt}</p> : null;
                })}
              </div>
            )}

            {(previewReport.calculated_metrics?.kpis || []).length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {previewReport.calculated_metrics.kpis!.map((k) => (
                  <div key={k.label} className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                    <div className="text-xs text-slate-500">{k.label}</div>
                    <div className="text-lg font-bold text-navy font-mono mt-0.5">{k.value}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{k.subtext}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Grouped Breakdown Chart + Table */}
            {previewGrouped.length > 0 && previewGroupCol && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {previewChartMetrics.length > 0 && (
                  <div className="p-4 rounded-xl border border-slate-200 bg-white">
                    <h3 className="text-xs font-semibold text-navy uppercase tracking-wide mb-3">
                      Chart: {previewChartMetrics[0].replace(/_/g, ' ')} by {previewGroupCol.replace(/_/g, ' ')}
                    </h3>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={previewGrouped}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey={previewGroupCol} tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey={previewChartMetrics[0]} fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                          {previewChartMetrics[1] && (
                            <Bar dataKey={previewChartMetrics[1]} fill="#059669" radius={[4, 4, 0, 0]} />
                          )}
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-xl border border-slate-200 bg-white overflow-auto">
                  <h3 className="text-xs font-semibold text-navy uppercase tracking-wide mb-3">
                    Grouped Summary ({previewGroupCol})
                  </h3>
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50">
                      <tr>
                        {Object.keys(previewGrouped[0]).map((k) => (
                          <th key={k} className="px-2.5 py-2 border-b border-slate-200 font-semibold text-slate-600">
                            {k.replace(/_/g, ' ')}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewGrouped.map((row, idx) => (
                        <tr key={idx} className="border-b border-slate-100">
                          {Object.keys(previewGrouped[0]).map((k) => (
                            <td key={k} className="px-2.5 py-2 text-navy font-mono">
                              {row[k] ?? '—'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {(previewReport.calculated_metrics as any)?.recommendations?.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                  <h3 className="text-xs font-semibold text-navy uppercase tracking-wide">
                    Prioritized Recommendations
                  </h3>
                  {(previewReport.calculated_metrics as any).recommendations.map((rec: any, i: number) => (
                    <div key={i} className="text-xs border-l-2 border-accent pl-2.5 py-0.5">
                      <span className="font-semibold text-navy">[{rec.priority}] {rec.title}:</span>{' '}
                      <span className="text-slate-600">{rec.rationale}</span>
                    </div>
                  ))}
                </div>
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                  <h3 className="text-xs font-semibold text-navy uppercase tracking-wide">
                    Detected Risk Alerts &amp; Anomalies
                  </h3>
                  {((previewReport.calculated_metrics as any)?.anomalies || []).length === 0 ? (
                    <p className="text-xs text-slate-500">No statistical outliers detected in this report slice.</p>
                  ) : (
                    (previewReport.calculated_metrics as any).anomalies.map((anom: any, i: number) => (
                      <div key={i} className="text-xs border-l-2 border-rose-500 pl-2.5 py-0.5">
                        <span className="font-semibold text-navy">{anom.entity}:</span>{' '}
                        <span className="text-slate-600">{anom.description}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {(previewReport.calculated_metrics?.preview_rows || []).length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-navy uppercase tracking-wide mb-2">
                  Filtered Records Preview (Showing {Math.min(15, previewReport.calculated_metrics.preview_rows!.length)} of {previewReport.row_count})
                </h3>
                <div className="overflow-auto max-h-64 border border-slate-200 rounded-lg">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 sticky top-0">
                      <tr>
                        {Object.keys(previewReport.calculated_metrics.preview_rows![0])
                          .slice(0, 8)
                          .map((col) => (
                            <th key={col} className="px-3 py-2 border-b border-slate-200 font-semibold text-slate-600">
                              {col}
                            </th>
                          ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewReport.calculated_metrics.preview_rows!.slice(0, 15).map((row, idx) => (
                        <tr key={idx} className="border-b border-slate-100">
                          {Object.keys(previewReport.calculated_metrics.preview_rows![0])
                            .slice(0, 8)
                            .map((col) => (
                              <td key={col} className="px-3 py-2 text-slate-700 whitespace-nowrap">
                                {String(row[col] ?? '—').slice(0, 36)}
                              </td>
                            ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Send Email Modal with AI Email Assistant */}
      <Modal
        open={Boolean(emailReport)}
        onClose={() => setEmailReport(null)}
        title="Distribute Report via Email"
      >
        <form onSubmit={handleSendEmail} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2">
              <label htmlFor="email-tone" className="text-xs font-medium text-slate-700">
                Tone:
              </label>
              <select
                id="email-tone"
                value={emailTone}
                onChange={(e) => setEmailTone(e.target.value as any)}
                className="h-8 px-2 rounded-md border border-slate-300 text-xs bg-white"
              >
                <option value="executive">Executive</option>
                <option value="coaching">Coaching / Academy</option>
                <option value="urgent">Urgent Alert</option>
                <option value="friendly">Friendly Digest</option>
              </select>
            </div>
            {emailReport && (
              <Button size="sm" variant="outline" onClick={() => handleDraftEmail(emailReport)}>
                Draft with AI Email Assistant
              </Button>
            )}
          </div>

          <div>
            <label htmlFor="email-to" className="block text-xs font-medium text-slate-700 mb-1">
              Recipient Email(s) (To, comma or semicolon separated)
            </label>
            <input
              id="email-to"
              type="text"
              required
              value={recipients}
              onChange={(e) => setRecipients(e.target.value)}
              placeholder="e.g. colleague@company.com, lead@org.com"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="email-cc" className="block text-xs font-medium text-slate-700 mb-1">
                CC (optional)
              </label>
              <input
                id="email-cc"
                type="text"
                value={ccRecipients}
                onChange={(e) => setCcRecipients(e.target.value)}
                placeholder="e.g. manager@org.com"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <div>
              <label htmlFor="email-bcc" className="block text-xs font-medium text-slate-700 mb-1">
                BCC (optional)
              </label>
              <input
                id="email-bcc"
                type="text"
                value={bccRecipients}
                onChange={(e) => setBccRecipients(e.target.value)}
                placeholder="e.g. audit@org.com"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="email-subject" className="block text-xs font-medium text-slate-700 mb-1">
              Subject
            </label>
            <input
              id="email-subject"
              type="text"
              required
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>

          <div>
            <label htmlFor="email-body" className="block text-xs font-medium text-slate-700 mb-1">
              Message Body
            </label>
            <textarea
              id="email-body"
              rows={6}
              required
              value={emailBody}
              onChange={(e) => setEmailBody(e.target.value)}
              className="w-full p-3 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEmailReport(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary" disabled={sending}>
              <FluteCrestEmblem active={sending} className="w-4 h-4 shrink-0" />
              <Send className="w-4 h-4" aria-hidden="true" />
              {sending ? 'Sending...' : 'Send Report Attachment'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
