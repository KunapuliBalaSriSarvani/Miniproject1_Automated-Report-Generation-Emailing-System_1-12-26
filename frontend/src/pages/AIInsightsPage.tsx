import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart2,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Lightbulb,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { Badge, Button, Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/Primitives';
import { useToast } from '@/components/ui/ToastContext';
import { api } from '@/lib/api';
import { formatSectorLabel } from '@/lib/utils';
import type { Dataset } from '@/types';

const CLUSTER_COLORS = ['#0F766E', '#1D4ED8', '#D97706', '#059669', '#DC2626', '#475569'];

const FRIENDLY_MODEL_NAME: Record<string, string> = {
  'Random Forest Regressor': 'Adaptive Pattern Forecaster',
  'Ridge Regression (Linear)': 'Linear Trend Forecaster',
  'Random Forest Classifier': 'Multi-Factor Classifier',
  'Logistic Regression': 'Probability Trend Model',
};

function friendlyModelLabel(name?: string): string {
  if (!name) return 'Forecast Engine';
  return FRIENDLY_MODEL_NAME[name] || name;
}

function normalizeModelStats(m: any) {
  const modelName = friendlyModelLabel(m?.model || m?.model_name);
  const r2 = m?.r2 ?? m?.metrics?.r2_score;
  const rmse = m?.rmse ?? m?.metrics?.rmse;
  const mae = m?.mae ?? m?.metrics?.mae;
  const acc = m?.accuracy ?? (typeof m?.metrics?.accuracy_pct === 'number' ? m.metrics.accuracy_pct / 100 : undefined);
  const f1 = m?.f1 ?? m?.metrics?.f1_score;
  const isReg = typeof r2 === 'number' && Number.isFinite(r2);
  return { modelName, isReg, r2, rmse, mae, acc, f1, rawName: m?.model || m?.model_name };
}

export function AIInsightsPage() {
  const { toast } = useToast();
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [datasetId, setDatasetId] = useState('');
  const [insights, setInsights] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // AutoML, What-If & Clustering state
  const [automl, setAutoml] = useState<any>(null);
  const [targetCol, setTargetCol] = useState<string>('');
  const [mlLoading, setMlLoading] = useState(false);

  const [simInputs, setSimInputs] = useState<Record<string, any>>({});
  const [simResult, setSimResult] = useState<any>(null);
  const [simLoading, setSimLoading] = useState(false);

  const [clusters, setClusters] = useState<any>(null);
  const [kClusters, setKClusters] = useState<number>(3);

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

  const runMLWorkbench = async (dsId: string, chosenTarget?: string, chosenK: number = kClusters) => {
    setMlLoading(true);
    try {
      const [mlRes, clRes] = await Promise.all([
        api.post<any>('/api/ai/automl', { dataset_id: dsId, target_column: chosenTarget || null }),
        api.post<any>('/api/ai/clusters', { dataset_id: dsId, n_clusters: chosenK }),
      ]);
      setAutoml(mlRes);
      if (mlRes?.target_column) setTargetCol(mlRes.target_column);
      const defaults: Record<string, any> = {};
      (mlRes?.simulator_fields || []).forEach((f: any) => {
        defaults[f.name] = f.default;
      });
      setSimInputs(defaults);
      setSimResult(null);
      setClusters(clRes);
    } catch {
      // Non-fatal if a tiny dataset has too few numeric columns
      setAutoml(null);
      setClusters(null);
    } finally {
      setMlLoading(false);
    }
  };

  useEffect(() => {
    if (!datasetId) return;
    setLoading(true);
    setTargetCol('');
    api
      .get(`/api/ai/insights/${datasetId}`)
      .then((res) => setInsights(res))
      .catch((err) => toast(err.message, 'error'))
      .finally(() => setLoading(false));
    runMLWorkbench(datasetId, undefined, kClusters);
  }, [datasetId]);

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datasetId) return;
    setSimLoading(true);
    try {
      const res = await api.post('/api/ai/predict', {
        dataset_id: datasetId,
        target_column: targetCol || automl?.target_column,
        inputs: simInputs,
      });
      setSimResult(res);
    } catch (err: any) {
      toast(err.message || 'Prediction failed', 'error');
    } finally {
      setSimLoading(false);
    }
  };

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

          {/* Predictive Intelligence + What-If Calculator */}
          {automl && !automl.error && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <Card className="xl:col-span-7">
                <CardHeader
                  title="Predictive Intelligence & Key Drivers"
                  description={`Validated forecast drivers for '${automl.target_column}' (${automl.train_rows + automl.test_rows} analyzed records)`}
                  action={
                    <div className="flex items-center gap-2">
                      <select
                        aria-label="Target Metric"
                        value={targetCol || automl.target_column}
                        onChange={(e) => {
                          setTargetCol(e.target.value);
                          runMLWorkbench(datasetId, e.target.value, kClusters);
                        }}
                        className="h-8 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        {(automl.candidate_targets || [automl.target_column]).map((t: string) => (
                          <option key={t} value={t}>
                            Metric: {t}
                          </option>
                        ))}
                      </select>
                      <Badge tone="emerald">{friendlyModelLabel(automl.best_model)}</Badge>
                    </div>
                  }
                />
                <div className="p-5 space-y-5">
                  {/* Forecast Model Comparison */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(automl.model_comparison || []).map((m: any) => {
                      const stats = normalizeModelStats(m);
                      const isWinner = stats.rawName === automl.best_model || stats.modelName === friendlyModelLabel(automl.best_model);
                      return (
                        <div
                          key={stats.modelName}
                          className={`p-3.5 rounded-xl border ${
                            isWinner ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-navy flex items-center gap-1.5">
                              <Cpu className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                              {stats.modelName}
                            </span>
                            {isWinner && <Badge tone="emerald">Recommended</Badge>}
                          </div>
                          <div className="grid grid-cols-3 gap-2 mt-2.5 text-xs">
                            {stats.isReg ? (
                              <>
                                <div>
                                  <div className="text-slate-500">Fit Score (R²)</div>
                                  <div className="font-semibold text-navy">{Number(stats.r2).toFixed(3)}</div>
                                </div>
                                <div>
                                  <div className="text-slate-500">Avg Error</div>
                                  <div className="font-semibold text-navy">
                                    {Number.isFinite(Number(stats.rmse)) ? stats.rmse : '—'}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-slate-500">Typical Gap</div>
                                  <div className="font-semibold text-navy">
                                    {Number.isFinite(Number(stats.mae)) ? stats.mae : '—'}
                                  </div>
                                </div>
                              </>
                            ) : (
                              <>
                                <div>
                                  <div className="text-slate-500">Accuracy</div>
                                  <div className="font-semibold text-navy">
                                    {Number.isFinite(Number(stats.acc)) ? `${(Number(stats.acc) * 100).toFixed(1)}%` : '—'}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-slate-500">Precision Fit</div>
                                  <div className="font-semibold text-navy">
                                    {Number.isFinite(Number(stats.f1)) ? `${(Number(stats.f1) * 100).toFixed(1)}%` : '—'}
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Driver Influence Chart */}
                  {automl.feature_importances?.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold text-slate-700 mb-2">
                        Top Factors Influencing {automl.target_column.replace(/_/g, ' ')} (%)
                      </div>
                      <div className="h-52">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={automl.feature_importances.slice(0, 7)}
                            layout="vertical"
                            margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                            <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} unit="%" />
                            <YAxis
                              type="category"
                              dataKey="feature"
                              width={120}
                              tick={{ fontSize: 11, fill: '#0F172A' }}
                            />
                            <Tooltip formatter={(val: any) => [`${val}%`, 'Importance']} />
                            <Bar dataKey="importance_pct" fill="#0F766E" radius={[0, 4, 4, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}
                </div>
              </Card>

              {/* Live What-If Scenario Calculator */}
              <Card className="xl:col-span-5">
                <CardHeader
                  title="What-If Scenario Calculator"
                  description={`Estimate '${automl.target_column}' for custom business inputs`}
                  action={<SlidersHorizontal className="w-4 h-4 text-accent" aria-hidden="true" />}
                />
                <form onSubmit={handlePredict} className="p-5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[270px] overflow-y-auto pr-1">
                    {(automl.simulator_fields || []).map((field: any) => (
                      <div key={field.name}>
                        <label
                          htmlFor={`sim-${field.name}`}
                          className="block text-[11px] font-medium text-slate-700 mb-1 truncate"
                        >
                          {field.name.replace(/_/g, ' ')}
                        </label>
                        {field.type === 'categorical' ? (
                          <select
                            id={`sim-${field.name}`}
                            value={simInputs[field.name] ?? field.default}
                            onChange={(e) => setSimInputs((p) => ({ ...p, [field.name]: e.target.value }))}
                            className="w-full h-8 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                          >
                            {(field.options || []).map((opt: string) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id={`sim-${field.name}`}
                            type="number"
                            step="any"
                            value={simInputs[field.name] ?? field.default}
                            onChange={(e) =>
                              setSimInputs((p) => ({
                                ...p,
                                [field.name]: e.target.value === '' ? '' : Number(e.target.value),
                              }))
                            }
                            className="w-full h-8 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                        )}
                      </div>
                    ))}
                  </div>

                  <Button type="submit" disabled={simLoading || mlLoading} className="w-full">
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    {simLoading ? 'Calculating Forecast...' : `Estimate ${automl.target_column.replace(/_/g, ' ')}`}
                  </Button>

                  {simResult && (
                    <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2">
                      <div className="text-[11px] uppercase tracking-wider font-semibold text-emerald-800">
                        Estimated {simResult.target_column}
                      </div>
                      <div className="text-2xl font-bold text-navy">{String(simResult.predicted_value)}</div>
                      {simResult.probabilities && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {Object.entries(simResult.probabilities).map(([cls, prob]: any) => (
                            <Badge key={cls} tone="blue">
                              {cls}: {Number(prob).toFixed(1)}%
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </form>
              </Card>
            </div>
          )}

          {/* Smart Audience & Record Grouping */}
          {clusters && !clusters.error && (
            <Card>
              <CardHeader
                title="Smart Audience & Record Grouping"
                description={`Automatically discovers distinct behavioral groups across ${(clusters.features_used || []).join(', ')}`}
                action={
                  <div className="flex items-center gap-2">
                    <BrainCircuit className="w-4 h-4 text-accent" aria-hidden="true" />
                    <select
                      aria-label="Number of Segments"
                      value={kClusters}
                      onChange={(e) => {
                        const nk = Number(e.target.value);
                        setKClusters(nk);
                        runMLWorkbench(datasetId, targetCol, nk);
                      }}
                      className="h-8 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      {[2, 3, 4, 5].map((k) => (
                        <option key={k} value={k}>
                          {k} Business Segments
                        </option>
                      ))}
                    </select>
                  </div>
                }
              />
              <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                <div className="lg:col-span-7 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis type="number" dataKey="pca_x" name="Pattern Axis 1" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis type="number" dataKey="pca_y" name="Pattern Axis 2" tick={{ fontSize: 11, fill: '#475569' }} />
                      <ZAxis range={[45, 45]} />
                      <Tooltip
                        cursor={{ strokeDasharray: '3 3' }}
                        formatter={(val: any, name: any) => [val, name]}
                        labelFormatter={(_: any, payload: any) =>
                          payload?.[0]?.payload?.label ? `Record: ${payload[0].payload.label}` : ''
                        }
                      />
                      <Scatter
                        name="Record Segments"
                        data={(clusters.points || []).map((pt: any) => ({
                          pca_x: pt.pca_x ?? pt.x ?? 0,
                          pca_y: pt.pca_y ?? pt.y ?? 0,
                          cluster: typeof pt.cluster === 'number' ? pt.cluster : 0,
                          label: pt.label ?? pt.name ?? '',
                        }))}
                      >
                        {(clusters.points || []).map((pt: any, idx: number) => {
                          const cid = typeof pt.cluster === 'number' ? pt.cluster : idx % 3;
                          return <Cell key={idx} fill={CLUSTER_COLORS[cid % CLUSTER_COLORS.length]} />;
                        })}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
                <div className="lg:col-span-5 space-y-2.5">
                  {(clusters.clusters || []).map((c: any) => {
                    const rowCount = c.size ?? c.count ?? 0;
                    const profileObj = c.profile ?? c.averages ?? {};
                    return (
                    <div key={c.cluster_id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full inline-block"
                            style={{ backgroundColor: CLUSTER_COLORS[c.cluster_id % CLUSTER_COLORS.length] }}
                          />
                          <span className="text-sm font-semibold text-navy">{c.label}</span>
                        </div>
                        <Badge tone="neutral">
                          {rowCount} rows{c.share_pct !== undefined ? ` (${c.share_pct}%)` : ''}
                        </Badge>
                      </div>
                      <div className="text-xs text-slate-600 mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5">
                        {Object.entries(profileObj)
                          .slice(0, 3)
                          .map(([k, v]: any) => (
                            <span key={k}>
                              {k.replace(/_/g, ' ')}: <strong className="text-navy">{v}</strong>
                            </span>
                          ))}
                      </div>
                    </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          )}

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
