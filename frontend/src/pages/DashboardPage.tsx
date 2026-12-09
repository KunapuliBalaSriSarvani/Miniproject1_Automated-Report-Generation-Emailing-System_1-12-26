import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Database,
  FileText,
  Mail,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, Button, Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/Primitives';
import { api } from '@/lib/api';
import { formatDateTime, formatSectorLabel } from '@/lib/utils';

const CHART_COLORS = ['#1D4ED8', '#059669', '#0F172A', '#D97706', '#64748B'];

export function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [automl, setAutoml] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get<any>('/api/dashboard/overview');
        setData(res);
        if (res?.active_dataset?.id) {
          api
            .post('/api/ai/automl', { dataset_id: res.active_dataset.id })
            .then((ml) => setAutoml(ml))
            .catch(() => {});
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="p-6 border-rose-200 bg-rose-50/40">
        <p className="text-sm text-rose-700 font-medium">{error}</p>
      </Card>
    );
  }

  const ds = data?.active_dataset;
  const analytics = data?.analytics || {};
  const kpis = analytics.kpis || [];
  const charts = analytics.charts || {};
  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-navy">Executive Overview</h1>
            {ds && (
              <Badge tone="blue">
                {formatSectorLabel(ds.sector)} · {ds.row_count} records
              </Badge>
            )}
          </div>
          <p className="text-sm text-slate-600 mt-1">
            {ds
              ? `Active workspace: ${ds.name} (Data Quality: ${ds.data_quality_score}%)`
              : 'Import or upload a dataset to unlock live analytics.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/ask-data">
            <Button variant="outline">Ask Your Data</Button>
          </Link>
          <Link to="/report-builder">
            <Button variant="secondary">New Report</Button>
          </Link>
        </div>
      </div>

      {/* Platform Pulse Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-accent flex items-center justify-center">
            <Database className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Data Sources</div>
            <div className="text-lg font-bold text-navy">{data?.dataset_count ?? 0}</div>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald flex items-center justify-center">
            <FileText className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Generated Reports</div>
            <div className="text-lg font-bold text-navy">{stats.total_reports ?? 0}</div>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-100 text-navy flex items-center justify-center">
            <CalendarClock className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Active Schedules</div>
            <div className="text-lg font-bold text-navy">{stats.active_schedules ?? 0}</div>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald flex items-center justify-center">
            <Mail className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Emails Dispatched</div>
            <div className="text-lg font-bold text-navy">
              {stats.emails_dispatched ?? 0}
              {stats.emails_failed > 0 && (
                <span className="ml-2 text-xs font-medium text-rose-600">({stats.emails_failed} failed)</span>
              )}
            </div>
          </div>
        </Card>
      </div>

      {!ds ? (
        <EmptyState
          icon={<Database className="w-5 h-5" />}
          title="No active dataset selected"
          description="Upload a CSV or Excel file, or import one of the ready-to-run sector workspaces."
          action={
            <Link to="/data-sources">
              <Button variant="secondary">Go to Data Sources</Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* Calculated Domain KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {kpis.map((kpi: any) => (
              <Card key={kpi.label} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                  {kpi.tone === 'positive' && <CheckCircle2 className="w-4 h-4 text-emerald shrink-0" aria-hidden="true" />}
                  {kpi.tone === 'critical' && <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />}
                  {kpi.tone === 'warning' && <TrendingUp className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />}
                </div>
                <div className="text-2xl font-bold text-navy mt-1.5 font-mono">{kpi.value}</div>
                <div className="text-xs text-slate-500 mt-1">{kpi.subtext}</div>
              </Card>
            ))}
          </div>

          {/* Interactive Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Education Track Chart or Generic Group Chart */}
            {(charts.by_track || charts.by_group) && (
              <Card>
                <CardHeader
                  title={charts.by_track ? 'Performance & Attendance by Track' : 'Primary Segment Breakdown'}
                  description="Calculated directly from active workspace records"
                />
                <div className="p-5 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.by_track || charts.by_group}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        dataKey={charts.by_track ? 'track' : Object.keys((charts.by_group || [{}])[0])[0]}
                        tick={{ fontSize: 11, fill: '#475569' }}
                      />
                      <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                      <Tooltip />
                      <Legend />
                      {charts.by_track ? (
                        <>
                          <Bar dataKey="avg_readiness" name="Readiness Score" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="avg_attendance" name="Attendance %" fill="#059669" radius={[4, 4, 0, 0]} />
                        </>
                      ) : (
                        <Bar
                          dataKey={
                            Object.keys((charts.by_group || [{}])[0]).find((k) =>
                              ['revenue', 'actual', 'stock', 'avg_resolution', 'value'].includes(k),
                            ) || Object.keys((charts.by_group || [{}])[0])[1]
                          }
                          fill="#1D4ED8"
                          radius={[4, 4, 0, 0]}
                        />
                      )}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}

            {/* Skill Profile Radar (AI Academy) or Distribution Pie */}
            {charts.skill_profile ? (
              <Card>
                <CardHeader
                  title="Cohort Competency & Skill-Gap Profile"
                  description="Average score vs 82% industry internship benchmark"
                />
                <div className="p-5 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={charts.skill_profile}>
                      <PolarGrid stroke="#CBD5E1" />
                      <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11, fill: '#334155' }} />
                      <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                      <Radar name="Cohort Average" dataKey="average" stroke="#1D4ED8" fill="#1D4ED8" fillOpacity={0.28} />
                      <Radar name="Target Benchmark" dataKey="benchmark" stroke="#059669" fill="#059669" fillOpacity={0.08} />
                      <Legend />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            ) : charts.distribution || charts.tier_distribution ? (
              <Card>
                <CardHeader title="Category Distribution" description="Share of records by status or segment" />
                <div className="p-5 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts.distribution || charts.tier_distribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                      >
                        {(charts.distribution || charts.tier_distribution).map((_: any, idx: number) => (
                          <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            ) : null}

            {/* Scatter Plot (Attendance vs Readiness) when AI Academy */}
            {charts.attendance_vs_readiness && (
              <Card>
                <CardHeader
                  title="Attendance vs. Internship Readiness (40 Students)"
                  description="Identifies high-potential candidates and at-risk attendance drops"
                />
                <div className="p-5 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis type="number" dataKey="attendance" name="Attendance %" domain={[40, 100]} tick={{ fontSize: 11 }} />
                      <YAxis type="number" dataKey="readiness" name="Readiness Score" domain={[40, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                      <Scatter name="Students" data={charts.attendance_vs_readiness} fill="#1D4ED8" />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}

            {/* Tier Distribution Donut for AI Academy */}
            {charts.tier_distribution && (
              <Card>
                <CardHeader
                  title="Internship Readiness Tiers"
                  description="Evidence-based classification across cohorts"
                />
                <div className="p-5 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts.tier_distribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                      >
                        {charts.tier_distribution.map((_: any, idx: number) => (
                          <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}
          </div>

          {/* At-Risk / Anomaly Alerts + Recent Reports */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader
                title={analytics.at_risk_records?.length ? 'At-Risk & Watchlist Students' : 'Detected Statistical Anomalies'}
                description="Actionable entities flagged from verified calculations"
                action={
                  <Link to="/ai-insights" className="text-xs font-medium text-accent hover:underline flex items-center gap-1">
                    Full AI Insights <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                }
              />
              <div className="p-5 space-y-3">
                {analytics.at_risk_records?.length ? (
                  analytics.at_risk_records.slice(0, 5).map((st: any) => (
                    <div key={st.student_id} className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-navy">{st.full_name}</span>
                          <Badge tone={st.risk_status === 'At Risk' ? 'rose' : 'amber'}>{st.risk_status}</Badge>
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          {st.track} · Attendance {st.attendance_pct}% · Readiness {st.internship_readiness_score}% ({st.improvement_delta >= 0 ? `+${st.improvement_delta}` : st.improvement_delta} delta)
                        </div>
                        <div className="text-xs text-slate-500 mt-1">{st.trainer_feedback}</div>
                      </div>
                    </div>
                  ))
                ) : (data?.anomalies_preview || []).length > 0 ? (
                  data.anomalies_preview.map((a: any, i: number) => (
                    <div key={i} className="p-3 rounded-lg border border-slate-200 bg-slate-50/70">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-navy">{a.entity}</span>
                        <Badge tone={a.severity === 'critical' ? 'rose' : 'amber'}>{a.severity}</Badge>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{a.description}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500">No critical anomalies detected in the active dataset.</p>
                )}
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Recent Generated Reports"
                description="Ready for PDF, Word, Excel, CSV export and stakeholder delivery"
                action={
                  <Link to="/reports" className="text-xs font-medium text-accent hover:underline flex items-center gap-1">
                    All Reports <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                }
              />
              <div className="p-5 space-y-3">
                {(data?.recent_reports || []).length === 0 ? (
                  <p className="text-xs text-slate-500">No reports generated yet.</p>
                ) : (
                  data.recent_reports.map((rep: any) => (
                    <div key={rep.id} className="p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-navy truncate">{rep.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {rep.row_count} records · {formatDateTime(rep.generated_at)}
                        </div>
                      </div>
                      <Badge tone="blue">{String(rep.format).toUpperCase()}</Badge>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Predictive Intelligence Snapshot Card */}
          {automl && !automl.error && (
            <Card>
              <CardHeader
                title={`Predictive Drivers & Forecast Confidence · ${automl.target_column}`}
                description={`Evaluated ${automl.train_rows + automl.test_rows} records to surface primary performance drivers`}
                action={
                  <Link to="/ai-insights" className="text-xs font-medium text-accent hover:underline flex items-center gap-1">
                    Open Scenario Calculator &amp; Record Grouping <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                }
              />
              <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                <div className="md:col-span-5 grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                    <div className="text-xs text-slate-500">Best Fit Engine</div>
                    <div className="text-sm font-bold text-navy mt-0.5">{automl.best_model}</div>
                    <Badge tone="emerald" className="mt-1.5">Verified Model</Badge>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                    {(() => {
                      const bm = automl.best_metrics || {};
                      const r2Val = bm.r2 ?? bm.r2_score;
                      const rmseVal = bm.rmse;
                      const accVal = bm.accuracy ?? (typeof bm.accuracy_pct === 'number' ? bm.accuracy_pct / 100 : undefined);
                      const f1Val = bm.f1 ?? bm.f1_score;
                      const isReg = typeof r2Val === 'number' && Number.isFinite(r2Val);
                      return (
                        <>
                          <div className="text-xs text-slate-500">
                            {isReg ? 'Prediction Fit (R²)' : 'Forecast Accuracy'}
                          </div>
                          <div className="text-xl font-bold text-navy mt-0.5">
                            {isReg
                              ? Number(r2Val).toFixed(3)
                              : Number.isFinite(Number(accVal))
                                ? `${(Number(accVal) * 100).toFixed(1)}%`
                                : '—'}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {isReg
                              ? Number.isFinite(Number(rmseVal))
                                ? `Error Margin ±${rmseVal}`
                                : 'Regression Fit'
                              : Number.isFinite(Number(f1Val))
                                ? `Precision Fit ${(Number(f1Val) * 100).toFixed(1)}%`
                                : 'Classification Fit'}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
                <div className="md:col-span-7 space-y-2">
                  <div className="text-xs font-semibold text-slate-700">Top Outcome Drivers</div>
                  <div className="space-y-1.5">
                    {(automl.feature_importances || []).slice(0, 4).map((f: any) => (
                      <div key={f.feature} className="flex items-center gap-3 text-xs">
                        <span className="w-36 truncate font-medium text-navy">{f.feature}</span>
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-accent rounded-full"
                            style={{ width: `${Math.min(100, Math.max(4, f.importance_pct))}%` }}
                          />
                        </div>
                        <span className="w-12 text-right font-mono text-slate-600">{f.importance_pct}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
