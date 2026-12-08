import React, { useEffect, useState } from 'react';
import { CalendarClock, Pause, Play, Plus, Trash2, Zap } from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/Primitives';
import { useToast } from '@/components/ui/ToastContext';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import type { Dataset, ScheduleRecord } from '@/types';

export function SchedulesPage() {
  const { toast } = useToast();
  const [schedules, setSchedules] = useState<ScheduleRecord[]>([]);
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [datasetId, setDatasetId] = useState('');
  const [reportTitle, setReportTitle] = useState('');
  const [format, setFormat] = useState<'pdf' | 'docx' | 'excel' | 'csv'>('pdf');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [runTime, setRunTime] = useState('08:30');
  const [dayOfWeek, setDayOfWeek] = useState('monday');
  const [dayOfMonth, setDayOfMonth] = useState(1);
  const [recipients, setRecipients] = useState('');
  const [creating, setCreating] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sRes, dRes] = await Promise.all([
        api.get<{ schedules: ScheduleRecord[] }>('/api/schedules'),
        api.get<{ datasets: Dataset[] }>('/api/datasets'),
      ]);
      setSchedules(sRes.schedules);
      setDatasets(dRes.datasets);
      const active = dRes.datasets.find((d) => d.is_active_workspace) || dRes.datasets[0];
      if (active) setDatasetId((prev) => prev || active.id);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const recList = recipients.split(',').map((s) => s.trim()).filter(Boolean);
    if (!recList.length) {
      toast('Enter at least one recipient email.', 'error');
      return;
    }
    setCreating(true);
    try {
      await api.post('/api/schedules', {
        name,
        dataset_id: datasetId,
        report_title: reportTitle || name,
        format,
        frequency,
        run_time: runTime,
        day_of_week: dayOfWeek,
        day_of_month: dayOfMonth,
        recipients: recList,
        include_ai_summary: true,
      });
      toast('Automated schedule created.', 'success');
      setName('');
      setReportTitle('');
      await loadAll();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleToggle = async (s: ScheduleRecord) => {
    try {
      await api.patch(`/api/schedules/${s.id}`, { is_active: !s.is_active });
      toast(s.is_active ? 'Schedule paused.' : 'Schedule resumed.', 'info');
      await loadAll();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleRunNow = async (s: ScheduleRecord) => {
    try {
      const res = await api.post<{ email_logs: any[] }>(`/api/schedules/${s.id}/run-now`);
      toast(`Schedule executed: report generated & ${res.email_logs.length} email(s) logged.`, 'success');
      await loadAll();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.del(`/api/schedules/${id}`);
      toast('Schedule deleted.', 'info');
      await loadAll();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy tracking-tight">Automated Reporting Schedules</h1>
        <p className="text-sm text-slate-600 mt-1">
          Configure daily, weekly, or monthly automated report generation and email delivery via APScheduler.
        </p>
      </div>

      {/* Create Schedule Form */}
      <Card>
        <CardHeader title="Create Recurring Schedule" description="Automatically compiles fresh metrics and emails stakeholders" />
        <form onSubmit={handleCreate} className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="sch-name" className="block text-xs font-medium text-slate-700 mb-1">
                Schedule Name
              </label>
              <input
                id="sch-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Daily Placement Readiness Brief"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <div>
              <label htmlFor="sch-ds" className="block text-xs font-medium text-slate-700 mb-1">
                Dataset
              </label>
              <select
                id="sch-ds"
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
            <div>
              <label htmlFor="sch-title" className="block text-xs font-medium text-slate-700 mb-1">
                Generated Report Title
              </label>
              <input
                id="sch-title"
                type="text"
                required
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                placeholder="Weekly Cohort Summary"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="sch-freq" className="block text-xs font-medium text-slate-700 mb-1">
                Frequency
              </label>
              <select
                id="sch-freq"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as any)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <div>
              <label htmlFor="sch-time" className="block text-xs font-medium text-slate-700 mb-1">
                Run Time (UTC)
              </label>
              <input
                id="sch-time"
                type="time"
                value={runTime}
                onChange={(e) => setRunTime(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            {frequency === 'weekly' && (
              <div>
                <label htmlFor="sch-dow" className="block text-xs font-medium text-slate-700 mb-1">
                  Day of Week
                </label>
                <select
                  id="sch-dow"
                  value={dayOfWeek}
                  onChange={(e) => setDayOfWeek(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((d) => (
                    <option key={d} value={d}>
                      {d.charAt(0).toUpperCase() + d.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {frequency === 'monthly' && (
              <div>
                <label htmlFor="sch-dom" className="block text-xs font-medium text-slate-700 mb-1">
                  Day of Month (1–28)
                </label>
                <input
                  id="sch-dom"
                  type="number"
                  min={1}
                  max={28}
                  value={dayOfMonth}
                  onChange={(e) => setDayOfMonth(Number(e.target.value))}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
            )}
            <div>
              <label htmlFor="sch-fmt" className="block text-xs font-medium text-slate-700 mb-1">
                Attachment Format
              </label>
              <select
                id="sch-fmt"
                value={format}
                onChange={(e) => setFormat(e.target.value as any)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="pdf">PDF</option>
                <option value="docx">Word (.docx)</option>
                <option value="excel">Excel (.xlsx)</option>
                <option value="csv">CSV</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="sch-rec" className="block text-xs font-medium text-slate-700 mb-1">
              Recipient Emails (comma-separated)
            </label>
            <input
              id="sch-rec"
              type="text"
              required
              value={recipients}
              onChange={(e) => setRecipients(e.target.value)}
              placeholder="e.g. team@company.com, director@org.com"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>

          <Button type="submit" variant="secondary" disabled={creating}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            {creating ? 'Creating...' : 'Create Schedule'}
          </Button>
        </form>
      </Card>

      {/* Active Schedules List */}
      {loading ? (
        <Skeleton className="h-32" />
      ) : schedules.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="w-5 h-5" />}
          title="No active schedules"
          description="Create a daily, weekly, or monthly schedule above to automate stakeholder reporting."
        />
      ) : (
        <div className="space-y-3">
          {schedules.map((s) => (
            <Card key={s.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base font-semibold text-navy">{s.name}</h2>
                  <Badge tone={s.is_active ? 'emerald' : 'neutral'}>{s.is_active ? 'Active' : 'Paused'}</Badge>
                  <Badge tone="blue">
                    {s.frequency} · {s.run_time} UTC
                  </Badge>
                  <Badge tone="neutral">{s.format.toUpperCase()}</Badge>
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  Report: <span className="font-medium">{s.report_title}</span> · Recipients: {s.recipients.join(', ')}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Last run: {formatDateTime(s.last_run_at)} · Next run: {formatDateTime(s.next_run_at)}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="primary" onClick={() => handleRunNow(s)}>
                  <Zap className="w-3.5 h-3.5" aria-hidden="true" /> Run Now
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleToggle(s)}>
                  {s.is_active ? (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" /> Resume
                    </>
                  )}
                </Button>
                <Button size="sm" variant="ghost" aria-label={`Delete ${s.name}`} onClick={() => handleDelete(s.id)}>
                  <Trash2 className="w-3.5 h-3.5 text-slate-500 hover:text-rose-600" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
