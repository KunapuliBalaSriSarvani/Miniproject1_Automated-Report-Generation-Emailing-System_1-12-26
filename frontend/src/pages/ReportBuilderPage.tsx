import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileSpreadsheet, Sparkles, Wand2 } from 'lucide-react';
import { Badge, Button, Card, CardHeader } from '@/components/ui/Primitives';
import { FluteCrestEmblem } from '@/components/ui/FluteCrestEmblem';
import { useToast } from '@/components/ui/ToastContext';
import { api } from '@/lib/api';
import { buildDefaultReportTitle, getReportPresetsForDataset, type SectorReportPreset } from '@/lib/sectorPrompts';
import { formatSectorLabel } from '@/lib/utils';
import type { CustomerRecord, Dataset, TemplateRecord } from '@/types';

export function ReportBuilderPage() {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);

  const [datasetId, setDatasetId] = useState('');
  const [title, setTitle] = useState('');
  const [titleEdited, setTitleEdited] = useState(false);
  const [reportType, setReportType] = useState('performance');
  const [format, setFormat] = useState<'pdf' | 'docx' | 'excel' | 'csv'>('pdf');
  const [groupBy, setGroupBy] = useState('');
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>([]);
  const [activeFilters, setActiveFilters] = useState<Record<string, any>>({});
  const [customerId, setCustomerId] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [focusQuestion, setFocusQuestion] = useState('');
  const [includeAi, setIncludeAi] = useState(true);
  const [nlPrompt, setNlPrompt] = useState('');
  const [nlExplanation, setNlExplanation] = useState('');
  const [generating, setGenerating] = useState(false);

  const initForDataset = (ds: Dataset, nextType = 'performance') => {
    const nums = ds.columns_schema.filter((c) => c.type === 'numeric').map((c) => c.name);
    const cats = ds.columns_schema.filter((c) => c.type === 'categorical').map((c) => c.name);
    const defaultGroup = cats.find((c) => !c.includes('id') && !c.includes('name') && !c.includes('email')) || cats[0] || '';
    setSelectedMetrics(nums.slice(0, 4));
    setGroupBy(defaultGroup);
    setActiveFilters({});
    setSearchQuery('');
    setFocusQuestion('');
    setNlPrompt('');
    setNlExplanation('');
    setTemplateId('');
    setTitleEdited(false);
    setTitle(buildDefaultReportTitle(ds, nextType, defaultGroup));
  };

  useEffect(() => {
    (async () => {
      try {
        const [dsRes, tplRes, custRes] = await Promise.all([
          api.get<{ datasets: Dataset[] }>('/api/datasets'),
          api.get<{ templates: TemplateRecord[] }>('/api/templates'),
          api.get<{ customers: CustomerRecord[] }>('/api/customers'),
        ]);
        setDatasets(dsRes.datasets);
        setTemplates(tplRes.templates);
        setCustomers(custRes.customers);
        const active = dsRes.datasets.find((d) => d.is_active_workspace) || dsRes.datasets[0];
        if (active) {
          setDatasetId(active.id);
          initForDataset(active, 'performance');
        }
      } catch (err: any) {
        toast(err.message, 'error');
      }
    })();
  }, []);

  const currentDataset = datasets.find((d) => d.id === datasetId);
  const numericCols = (currentDataset?.columns_schema || []).filter((c) => c.type === 'numeric').map((c) => c.name);
  const categoricalCols = (currentDataset?.columns_schema || []).filter((c) => c.type === 'categorical').map((c) => c.name);
  const sectorPresets = getReportPresetsForDataset(currentDataset);

  const handleDatasetChange = (newId: string) => {
    setDatasetId(newId);
    const ds = datasets.find((d) => d.id === newId);
    if (ds) initForDataset(ds, reportType);
  };

  const handleCategoryChange = (nextType: string) => {
    setReportType(nextType);
    if (currentDataset && !titleEdited) {
      setTitle(buildDefaultReportTitle(currentDataset, nextType, groupBy));
    }
  };

  const handleGroupChange = (nextGroup: string) => {
    setGroupBy(nextGroup);
    if (currentDataset && !titleEdited) {
      setTitle(buildDefaultReportTitle(currentDataset, reportType, nextGroup));
    }
  };

  const applyPreset = (preset: SectorReportPreset) => {
    setNlPrompt(preset.prompt);
    setReportType(preset.report_type);
    setFormat(preset.format);
    if (preset.group_by && categoricalCols.includes(preset.group_by)) {
      setGroupBy(preset.group_by);
    }
    const validMetrics = preset.metrics.filter((m) => numericCols.includes(m));
    if (validMetrics.length) setSelectedMetrics(validMetrics);
    setActiveFilters(preset.filters || {});
    setTitle(`${currentDataset ? currentDataset.name.split('(')[0].trim() + ': ' : ''}${preset.label}`);
    setTitleEdited(true);
    setNlExplanation(
      `Loaded "${preset.label}" (${preset.format.toUpperCase()}, ${preset.report_type}, grouped by ${preset.group_by || 'none'}) with metrics: ${validMetrics.join(', ')}.`,
    );
  };

  const applyTemplate = (tplId: string) => {
    setTemplateId(tplId);
    const tpl = templates.find((t) => t.id === tplId);
    if (!tpl) return;
    setTitle(tpl.name);
    setTitleEdited(true);
    setReportType(tpl.report_type);
    setFormat(tpl.default_format);
    if (tpl.config?.group_by) setGroupBy(tpl.config.group_by);
    if (tpl.config?.selected_metrics) setSelectedMetrics(tpl.config.selected_metrics);
    setActiveFilters(tpl.config?.filters || {});
    toast(`Applied template "${tpl.name}"`, 'info');
  };

  const handleNLBuild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datasetId || !nlPrompt.trim()) return;
    try {
      const res = await api.post<{ config: any; explanation: string }>('/api/ai/nl-builder', {
        dataset_id: datasetId,
        prompt: nlPrompt,
      });
      const cfg = res.config;
      if (cfg.title) {
        setTitle(cfg.title);
        setTitleEdited(true);
      }
      if (cfg.report_type) setReportType(cfg.report_type);
      if (cfg.format) setFormat(cfg.format);
      if (cfg.group_by) setGroupBy(cfg.group_by);
      if (cfg.selected_metrics) setSelectedMetrics(cfg.selected_metrics);
      setActiveFilters(cfg.filters || {});
      setNlExplanation(res.explanation);
      toast('Report configuration populated from your request.', 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const toggleMetric = (m: string) => {
    setSelectedMetrics((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datasetId) {
      toast('Select a data source first.', 'error');
      return;
    }
    setGenerating(true);
    try {
      await api.post('/api/reports/generate', {
        dataset_id: datasetId,
        title,
        report_type: reportType,
        format,
        template_id: templateId || undefined,
        customer_id: customerId || undefined,
        group_by: groupBy || undefined,
        selected_metrics: selectedMetrics,
        filters: Object.keys(activeFilters).length ? activeFilters : undefined,
        search_query: searchQuery.trim() || undefined,
        notes: focusQuestion.trim() || undefined,
        include_ai_summary: includeAi,
      });
      toast('Report generated with verified calculations & charts!', 'success');
      navigate('/reports');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy tracking-tight">Custom &amp; Natural-Language Report Builder</h1>
          <p className="text-sm text-slate-600 mt-1">
            Pick a sample report blueprint for the active sector or describe the exact metrics, filters, and grouping you need.
          </p>
        </div>
        {currentDataset && <Badge tone="blue">{formatSectorLabel(currentDataset.sector)}</Badge>}
      </div>

      {/* Natural-Language Report Builder + Sector Sample Prompts */}
      <Card className="border-blue-200 bg-accent-soft/30">
        <CardHeader
          title="Natural-Language Report Builder & Sector Blueprints"
          description={
            currentDataset
              ? `Sample report prompts & recommended metrics for ${currentDataset.name}`
              : 'Describe your report in plain English'
          }
        />
        <div className="p-5 space-y-4">
          <form onSubmit={handleNLBuild} className="flex flex-col sm:flex-row gap-3">
            <label htmlFor="nl-prompt" className="visually-hidden">
              Describe your report
            </label>
            <input
              id="nl-prompt"
              type="text"
              value={nlPrompt}
              onChange={(e) => setNlPrompt(e.target.value)}
              placeholder={sectorPresets[0]?.prompt || 'Describe the report, metrics, filters, and format you need...'}
              className="flex-1 h-10 px-3.5 rounded-lg border border-slate-300 text-sm bg-white"
            />
            <Button type="submit" variant="secondary">
              <Wand2 className="w-4 h-4" aria-hidden="true" /> Auto-Configure
            </Button>
          </form>

          {sectorPresets.length > 0 && (
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Recommended Reports &amp; Metrics for {formatSectorLabel(currentDataset?.sector)} (Click to Load)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {sectorPresets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="text-left p-3 rounded-xl border border-blue-200/80 bg-white hover:border-accent hover:bg-blue-50/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-navy flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                        {preset.label}
                      </span>
                      <div className="flex items-center gap-1">
                        <Badge tone="neutral">{preset.report_type}</Badge>
                        <Badge tone="blue">{preset.format.toUpperCase()}</Badge>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">{preset.prompt}</p>
                    <div className="text-[11px] text-slate-500 mt-1.5 font-mono truncate">
                      Group: {preset.group_by || 'none'} · Metrics: {preset.metrics.join(', ')}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {nlExplanation && (
            <div className="p-2.5 rounded-lg bg-white border border-blue-200 text-xs text-accent font-medium">
              {nlExplanation}
            </div>
          )}
        </div>
      </Card>

      {/* Manual Report Configuration Form */}
      <Card>
        <CardHeader title="Report Configuration" description="All numbers, grouped charts, and breakdowns are computed strictly from the chosen dataset" />
        <form onSubmit={handleGenerate} className="p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rb-ds" className="block text-xs font-medium text-slate-700 mb-1">
                Data Source
              </label>
              <select
                id="rb-ds"
                value={datasetId}
                onChange={(e) => handleDatasetChange(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {datasets.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.row_count} rows · {formatSectorLabel(d.sector)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rb-tpl" className="block text-xs font-medium text-slate-700 mb-1">
                Load Reusable Template (Optional)
              </label>
              <select
                id="rb-tpl"
                value={templateId}
                onChange={(e) => applyTemplate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="">Custom configuration</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.sector})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="rb-title" className="block text-xs font-medium text-slate-700 mb-1">
                Report Title
              </label>
              <input
                id="rb-title"
                type="text"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setTitleEdited(true);
                }}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <div>
              <label htmlFor="rb-format" className="block text-xs font-medium text-slate-700 mb-1">
                Output Format
              </label>
              <select
                id="rb-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as any)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="pdf">PDF Document with Chart (.pdf)</option>
                <option value="docx">Word Report with Embedded Chart (.docx)</option>
                <option value="excel">Styled Excel Workbook with Chart (.xlsx)</option>
                <option value="csv">CSV Data Export (.csv)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="rb-type" className="block text-xs font-medium text-slate-700 mb-1">
                Report Category
              </label>
              <select
                id="rb-type"
                value={reportType}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="performance">Performance Analytics (Full Dataset)</option>
                <option value="intervention">Risk &amp; Intervention (Focuses At-Risk / Flagged Rows)</option>
                <option value="executive">Executive Briefing (KPI &amp; Top/Bottom Summary)</option>
                <option value="audit">Data &amp; Metric Audit (Quality &amp; Variance Stats)</option>
              </select>
            </div>
            <div>
              <label htmlFor="rb-group" className="block text-xs font-medium text-slate-700 mb-1">
                Group By Dimension
              </label>
              <select
                id="rb-group"
                value={groupBy}
                onChange={(e) => handleGroupChange(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="">No grouping</option>
                {categoricalCols.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rb-cust" className="block text-xs font-medium text-slate-700 mb-1">
                Primary Stakeholder
              </label>
              <select
                id="rb-cust"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="">All stakeholders</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.department || c.email})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rb-search" className="block text-xs font-medium text-slate-700 mb-1">
                Optional Row Filter / Search Slice (e.g. "Cohort-B", "WH-East", "Hyderabad")
              </label>
              <input
                id="rb-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Leave blank to include all rows (or automatic intervention slice)..."
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <div>
              <label htmlFor="rb-focus" className="block text-xs font-medium text-slate-700 mb-1">
                Target Question for Report Narrative (Optional)
              </label>
              <input
                id="rb-focus"
                type="text"
                value={focusQuestion}
                onChange={(e) => setFocusQuestion(e.target.value)}
                placeholder="e.g. Which features correlate strongest with Price?"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
          </div>

          {Object.keys(activeFilters).length > 0 && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <span>Active Blueprint Filter: {JSON.stringify(activeFilters)}</span>
              <button type="button" onClick={() => setActiveFilters({})} className="font-semibold underline">
                Clear Filter
              </button>
            </div>
          )}

          {numericCols.length > 0 && (
            <fieldset>
              <legend className="text-xs font-medium text-slate-700 mb-2">
                Included Calculated Metrics ({selectedMetrics.length} selected)
              </legend>
              <div className="flex flex-wrap gap-2">
                {numericCols.map((col) => {
                  const active = selectedMetrics.includes(col);
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => toggleMetric(col)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-navy text-white border-navy'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {col.replace(/_/g, ' ')}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div className="flex items-center gap-2">
            <input
              id="rb-ai"
              type="checkbox"
              checked={includeAi}
              onChange={(e) => setIncludeAi(e.target.checked)}
              className="w-4 h-4 accent-accent"
            />
            <label htmlFor="rb-ai" className="text-sm text-navy">
              Include Grounded AI Executive Summary &amp; Key Findings
            </label>
          </div>

          <div className="pt-2 flex items-center justify-between gap-4 border-t border-slate-100">
            <Badge tone="emerald">Real Calculated Output · Charts Included</Badge>
            <Button type="submit" variant="primary" size="lg" disabled={generating}>
              <FluteCrestEmblem active={generating} className="w-4 h-4 shrink-0" />
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              {generating ? 'Generating Report...' : 'Generate Report'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
