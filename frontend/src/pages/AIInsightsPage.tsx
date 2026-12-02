import React, { useEffect, useState } from 'react';
import { AlertTriangle, BarChart2, CheckCircle2, Lightbulb, ShieldAlert } from 'lucide-react';
import { Badge, Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/Primitives';
import { useToast } from '@/components/ui/ToastContext';
import { api } from '@/lib/api';
import { formatSectorLabel } from '@/lib/utils';
import type { Dataset } from '@/types';

export function AIInsightsPage() {
  const { toast } = useToast();
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [datasetId, setDatasetId] = useState('');
  const [insights, setInsights] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get<{ datasets: Dataset[] }>('/api/datasets');
        setDatasets(res.datasets);
        const active = res.datasets.find((d) => d.is_active_workspace) || res.datasets[0];
        if (active) setDatasetId(active.id);
        else setLoading(false);
      } catch (err: any) {
        toast(err.message, 'error');
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!datasetId) return;
    setLoading(true);
    api
      .get(`/api/ai/insights/${datasetId}`)
      .then((res) => setInsights(res))
      .catch((err) => toast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [datasetId]);

  const currentDs = datasets.find((d) => d.id === datasetId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-navy tracking-tight">AI Insights &amp; Diagnostics</h1>
            {insights && (
              <Badge tone={insights.engine_mode === 'llm' ? 'emerald' : 'blue'}>
                {insights.engine_mode === 'llm' ? 'LLM Grounded' : 'Rule-Based Analytics Engine'}
              </Badge>
            )}
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Statistical anomaly detection, data quality diagnostics, smart chart picks, and actionable recommendations.
          </p>
        </div>
        {datasets.length > 0 && (
          <div className="w-72">
            <label htmlFor="ai-ds" className="visually-hidden">
              Select Dataset
            </label>
            <select
              id="ai-ds"
              value={datasetId}
              onChange={(e) => setDatasetId(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      ) : !insights ? (
        <EmptyState
          icon={<Lightbulb className="w-5 h-5" />}
          title="No dataset available"
          description="Upload or import a dataset in Data Sources to generate AI diagnostics."
        />
      ) : (
        <>
          {/* Industry-Specific Analytics Summary */}
          <Card>
            <CardHeader
              title={`Industry-Specific Analytics (${formatSectorLabel(currentDs?.sector)})`}
              description="Calculated highlights and benchmark metrics"
            />
            <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-3">
              {(insights.analytics?.highlights || []).map((h: string, i: number) => (
                <div key={i} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-navy">
                  {h}
                </div>
              ))}
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Anomaly Detection */}
            <Card>
              <CardHeader
                title={`Anomaly Detection (${insights.anomalies?.length || 0})`}
                description="Z-score outliers (|Z| >= 2.0) and sudden performance drops"
              />
              <div className="p-5 space-y-3 max-h-[420px] overflow-y-auto">
                {(insights.anomalies || []).length === 0 ? (
                  <p className="text-xs text-slate-500">No statistical anomalies detected.</p>
                ) : (
                  insights.anomalies.map((a: any, i: number) => (
                    <div key={i} className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-start gap-3">
                      <AlertTriangle
                        className={`w-4 h-4 shrink-0 mt-0.5 ${a.severity === 'critical' ? 'text-rose-600' : 'text-amber-600'}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-navy">{a.entity}</span>
                          <Badge tone={a.severity === 'critical' ? 'rose' : 'amber'}>Z = {a.z_score}</Badge>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{a.description}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* Actionable Recommendations */}
            <Card>
              <CardHeader
                title="Actionable Recommendations"
                description="Prioritized next steps grounded in dataset evidence"
              />
              <div className="p-5 space-y-3">
                {(insights.recommendations || []).map((r: any, i: number) => (
                  <div key={i} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-navy">{r.title}</span>
                      <Badge tone={r.priority === 'High' ? 'rose' : r.priority === 'Medium' ? 'amber' : 'emerald'}>
                        {r.priority} Priority
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5">{r.rationale}</p>
                    <p className="text-xs text-emerald font-medium mt-1">Expected impact: {r.impact}</p>
                  </div>
                ))}
              </div>
            </Card>

            {/* Data Quality Assistant */}
            <Card>
              <CardHeader
                title="Data Quality Assistant"
                description={`Overall Completeness & Integrity Score: ${insights.data_quality?.quality_score ?? 100}%`}
              />
              <div className="p-5 space-y-3">
                <p className="text-xs text-slate-600">{insights.data_quality?.summary}</p>
                {(insights.data_quality?.issues || []).map((iss: any, i: number) => (
                  <div key={i} className="p-3 rounded-lg border border-slate-200 flex items-start gap-2.5">
                    {iss.severity === 'positive' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <div>
                      <div className="text-xs font-semibold text-navy">{iss.message}</div>
                      <div className="text-xs text-slate-500 mt-0.5">Remediation: {iss.remediation}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Smart Chart Recommendations */}
            <Card>
              <CardHeader
                title="Smart Chart Recommendations"
                description="Recommended visualizations tailored to column types and cardinality"
              />
              <div className="p-5 space-y-3">
                {(insights.chart_recommendations || []).map((c: any, i: number) => (
                  <div key={i} className="p-3.5 rounded-xl border border-slate-200 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                      <BarChart2 className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-navy">{c.title}</span>
                        <Badge tone="blue">{c.chart_type}</Badge>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{c.rationale}</p>
                      <div className="text-[11px] font-mono text-slate-500 mt-1">
                        X: {c.x_axis} · Y: {c.y_axis}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
