import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layers, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/Primitives';
import { useToast } from '@/components/ui/ToastContext';
import { api } from '@/lib/api';
import type { TemplateRecord } from '@/types';

export function TemplatesPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sector, setSector] = useState('education');
  const [reportType, setReportType] = useState('performance');
  const [defaultFormat, setDefaultFormat] = useState<'pdf' | 'docx' | 'excel' | 'csv'>('pdf');

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ templates: TemplateRecord[] }>('/api/templates');
      setTemplates(res.templates);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/templates', {
        name,
        description,
        sector,
        report_type: reportType,
        default_format: defaultFormat,
        config: { include_ai_summary: true },
      });
      toast('Template saved.', 'success');
      setName('');
      setDescription('');
      await loadTemplates();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.del(`/api/templates/${id}`);
      toast('Template deleted.', 'info');
      await loadTemplates();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy tracking-tight">Reusable Report Templates</h1>
        <p className="text-sm text-slate-600 mt-1">
          Standardize metrics, formatting, and groupings across departments and cohorts.
        </p>
      </div>

      <Card>
        <CardHeader title="Create New Template" description="Save reusable configurations for one-click reporting" />
        <form onSubmit={handleCreate} className="p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="md:col-span-2">
            <label htmlFor="tpl-name" className="block text-xs font-medium text-slate-700 mb-1">
              Template Name
            </label>
            <input
              id="tpl-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Monthly Placement Readiness Brief"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>
          <div>
            <label htmlFor="tpl-sector" className="block text-xs font-medium text-slate-700 mb-1">
              Sector
            </label>
            <select
              id="tpl-sector"
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="education">Education / AI Academy</option>
              <option value="sales">Sales</option>
              <option value="finance">Finance</option>
              <option value="inventory">Inventory</option>
              <option value="operations">Operations</option>
            </select>
          </div>
          <div>
            <label htmlFor="tpl-fmt" className="block text-xs font-medium text-slate-700 mb-1">
              Default Format
            </label>
            <select
              id="tpl-fmt"
              value={defaultFormat}
              onChange={(e) => setDefaultFormat(e.target.value as any)}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="pdf">PDF</option>
              <option value="docx">Word (.docx)</option>
              <option value="excel">Excel</option>
              <option value="csv">CSV</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label htmlFor="tpl-desc" className="block text-xs font-medium text-slate-700 mb-1">
              Description
            </label>
            <input
              id="tpl-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What KPIs and stakeholders this template serves..."
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>
          <Button type="submit" variant="secondary">
            <Plus className="w-4 h-4" aria-hidden="true" /> Save Template
          </Button>
        </form>
      </Card>

      {loading ? (
        <Skeleton className="h-36" />
      ) : templates.length === 0 ? (
        <EmptyState
          icon={<Layers className="w-5 h-5" />}
          title="No templates found"
          description="Create a template above to standardize report output."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((tpl) => (
            <Card key={tpl.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-sm font-semibold text-navy">{tpl.name}</h2>
                  {!tpl.is_system && (
                    <button
                      type="button"
                      aria-label={`Delete ${tpl.name}`}
                      onClick={() => handleDelete(tpl.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-1.5">{tpl.description || 'Reusable report blueprint.'}</p>
                <div className="flex items-center gap-2 mt-3">
                  <Badge tone="neutral">{tpl.sector}</Badge>
                  <Badge tone="blue">{tpl.default_format.toUpperCase()}</Badge>
                  {tpl.is_system && <Badge tone="emerald">System Preset</Badge>}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100">
                <Button size="sm" variant="outline" className="w-full" onClick={() => navigate('/report-builder')}>
                  Use in Report Builder
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
