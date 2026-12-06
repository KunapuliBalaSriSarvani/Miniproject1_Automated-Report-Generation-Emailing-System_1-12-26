import React, { useEffect, useState } from 'react';
import { CheckCircle2, Database, FileSpreadsheet, Search, Trash2, Upload } from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/Primitives';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { useToast } from '@/components/ui/ToastContext';
import { api } from '@/lib/api';
import { formatSectorLabel } from '@/lib/utils';
import type { Dataset } from '@/types';

export function DataSourcesPage() {
  const { toast } = useToast();
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [sampleCatalog, setSampleCatalog] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [rows, setRows] = useState<Record<string, any>[]>([]);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  // Filters & upload form
  const [search, setSearch] = useState('');
  const [filterCol, setFilterCol] = useState('');
  const [filterVal, setFilterVal] = useState('All');
  const [uploadName, setUploadName] = useState('');
  const [uploadSector, setUploadSector] = useState('general');
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  const loadList = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ datasets: Dataset[]; sample_catalog: any[] }>('/api/datasets');
      setDatasets(res.datasets);
      setSampleCatalog(res.sample_catalog);
      const active = res.datasets.find((d) => d.is_active_workspace) || res.datasets[0];
      if (active) setSelectedId((prev) => prev || active.id);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList();
  }, []);

  const loadRows = async (id: string) => {
    if (!id) return;
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (search.trim()) params.set('search', search.trim());
      if (filterCol && filterVal !== 'All') {
        params.set('filter_col', filterCol);
        params.set('filter_val', filterVal);
      }
      const res = await api.get<{ dataset: Dataset; rows: Record<string, any>[]; total_filtered: number }>(
        `/api/datasets/${id}?${params.toString()}`,
      );
      setRows(res.rows);
      setTotalFiltered(res.total_filtered);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  useEffect(() => {
    if (!selectedId) return;
    const handle = window.setTimeout(() => {
      loadRows(selectedId);
    }, search ? 250 : 0);
    return () => window.clearTimeout(handle);
  }, [selectedId, search, filterCol, filterVal]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      toast('Please select a CSV or Excel file first.', 'error');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      if (uploadName.trim()) fd.append('name', uploadName.trim());
      fd.append('sector', uploadSector);
      fd.append('make_active', 'true');
      const res = await api.post<{ dataset: Dataset }>('/api/datasets/upload', fd);
      toast(`Uploaded "${res.dataset.name}" (${res.dataset.row_count} rows)`, 'success');
      setUploadFile(null);
      setUploadName('');
      setSelectedId(res.dataset.id);
      await loadList();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleImportSample = async (sampleKey: string) => {
    try {
      const res = await api.post<{ dataset: Dataset }>('/api/datasets/import-sample', { sample_key: sampleKey });
      toast(`Imported "${res.dataset.name}" and set as active workspace.`, 'success');
      setSelectedId(res.dataset.id);
      await loadList();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleActivate = async (id: string) => {
    try {
      await api.post(`/api/datasets/${id}/activate`);
      toast('Active workspace switched.', 'success');
      setSelectedId(id);
      await loadList();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.del(`/api/datasets/${id}`);
      toast('Dataset deleted.', 'info');
      if (selectedId === id) setSelectedId('');
      await loadList();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const selectedDataset = datasets.find((d) => d.id === selectedId);
  const categoricalCols = (selectedDataset?.columns_schema || []).filter((c) => c.type === 'categorical');
  const activeFilterSchema = categoricalCols.find((c) => c.name === filterCol);
  const filterOptions = activeFilterSchema?.top_values ? Object.keys(activeFilterSchema.top_values) : [];

  const tableColumns: ColumnDef<Record<string, any>>[] = (selectedDataset?.columns_schema || []).map((col) => ({
    key: col.name,
    label: col.name.replace(/_/g, ' '),
    type: col.type === 'numeric' ? 'number' : 'text',
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy tracking-tight">Data Sources &amp; Profiling</h1>
        <p className="text-sm text-slate-600 mt-1">
          Upload CSV or Excel spreadsheets with automated validation, or load multi-sector datasets.
        </p>
      </div>

      {/* Upload + Sample Sector Switcher */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Upload CSV / Excel File" description="Supports .csv, .xlsx, and .xls up to 15 MB" />
          <form onSubmit={handleUpload} className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ds-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Dataset Name (optional)
                </label>
                <input
                  id="ds-name"
                  type="text"
                  value={uploadName}
                  onChange={(e) => setUploadName(e.target.value)}
                  placeholder="e.g. Q4 Regional Revenue"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label htmlFor="ds-sector" className="block text-xs font-medium text-slate-700 mb-1">
                  Sector Hint
                </label>
                <select
                  id="ds-sector"
                  value={uploadSector}
                  onChange={(e) => setUploadSector(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="general">Auto-Detect</option>
                  <option value="education">Education / AI Academy</option>
                  <option value="sales">Sales &amp; Revenue</option>
                  <option value="finance">Finance &amp; Budget</option>
                  <option value="inventory">Inventory &amp; Supply</option>
                  <option value="operations">Operations &amp; SLA</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="ds-file" className="block text-xs font-medium text-slate-700 mb-1">
                Spreadsheet File
              </label>
              <input
                id="ds-file"
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-accent-soft file:text-accent hover:file:bg-blue-100"
              />
            </div>

            <Button type="submit" variant="secondary" disabled={uploading}>
              <Upload className="w-4 h-4" aria-hidden="true" />
              {uploading ? 'Validating & Profiling...' : 'Upload & Profile Dataset'}
            </Button>
          </form>
        </Card>

        <Card>
          <CardHeader
            title="Multi-Sector Sample Datasets"
            description="One-click synthetic organizational datasets for immediate analytics testing"
          />
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {sampleCatalog.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => handleImportSample(item.key)}
                className="text-left p-3 rounded-xl border border-slate-200 hover:border-accent hover:bg-accent-soft/40 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-navy">{item.name.split('(')[0]}</span>
                  <Badge tone="neutral">{item.sector}</Badge>
                </div>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{item.description}</p>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Dataset Selector List */}
      <Card>
        <CardHeader title="Connected Datasets" description="Select a dataset to inspect its schema, quality profile, and rows" />
        <div className="p-5">
          {loading ? (
            <Skeleton className="h-24" />
          ) : datasets.length === 0 ? (
            <EmptyState
              icon={<Database className="w-5 h-5" />}
              title="No datasets yet"
              description="Upload a CSV/Excel spreadsheet or import a sample workspace above."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {datasets.map((ds) => {
                const isSelected = ds.id === selectedId;
                return (
                  <div
                    key={ds.id}
                    className={`p-4 rounded-xl border transition-colors ${
                      isSelected ? 'border-accent bg-accent-soft/30' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(ds.id);
                          setFilterCol('');
                          setFilterVal('All');
                        }}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <FileSpreadsheet className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                          <span className="text-sm font-semibold text-navy truncate">{ds.name}</span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          {ds.row_count} rows · {ds.column_count} cols · Quality {ds.data_quality_score}%
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${ds.name}`}
                        onClick={() => handleDelete(ds.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <Badge tone="neutral">{formatSectorLabel(ds.sector)}</Badge>
                      {ds.is_active_workspace ? (
                        <Badge tone="emerald">
                          <CheckCircle2 className="w-3 h-3" /> Active Workspace
                        </Badge>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => handleActivate(ds.id)}>
                          Set Active
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {/* Column Profile & Interactive Explorer */}
      {selectedDataset && (
        <Card>
          <CardHeader
            title={`Dataset Explorer — ${selectedDataset.name}`}
            description={`Showing ${rows.length} of ${totalFiltered} matching records · Quality Score ${selectedDataset.data_quality_score}%`}
          />
          <div className="p-5 space-y-5">
            {/* Search & Filter Toolbar */}
            <search className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[220px]">
                <label htmlFor="explorer-search" className="block text-xs font-medium text-slate-700 mb-1">
                  Search Records
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
                  <input
                    id="explorer-search"
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search student, track, SKU, region..."
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                </div>
              </div>
              <div className="w-48">
                <label htmlFor="filter-col" className="block text-xs font-medium text-slate-700 mb-1">
                  Filter Column
                </label>
                <select
                  id="filter-col"
                  value={filterCol}
                  onChange={(e) => {
                    setFilterCol(e.target.value);
                    setFilterVal('All');
                  }}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="">None</option>
                  {categoricalCols.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              {filterCol && (
                <div className="w-48">
                  <label htmlFor="filter-val" className="block text-xs font-medium text-slate-700 mb-1">
                    Filter Value
                  </label>
                  <select
                    id="filter-val"
                    value={filterVal}
                    onChange={(e) => setFilterVal(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="All">All</option>
                    {filterOptions.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </search>

            <DataTable
              caption={`Records in ${selectedDataset.name}`}
              columns={tableColumns}
              rows={rows}
            />

            {/* Column Profiling Summary */}
            <div>
              <h3 className="text-sm font-semibold text-navy mb-2">Automated Column Profile</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {selectedDataset.columns_schema.slice(0, 12).map((col) => (
                  <div key={col.name} className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-navy truncate">{col.name}</span>
                      <Badge tone={col.type === 'numeric' ? 'blue' : 'neutral'}>{col.type}</Badge>
                    </div>
                    <div className="text-slate-500 mt-1">
                      {col.type === 'numeric'
                        ? `Mean: ${col.mean ?? '—'} · Range: ${col.min ?? '—'}–${col.max ?? '—'}`
                        : `${col.unique_count} unique · ${col.null_count} nulls`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
