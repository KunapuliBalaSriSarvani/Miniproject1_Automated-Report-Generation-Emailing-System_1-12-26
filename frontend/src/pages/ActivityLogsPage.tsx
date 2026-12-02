import React, { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { Badge, Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/Primitives';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { useToast } from '@/components/ui/ToastContext';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import type { ActivityLogRecord } from '@/types';

export function ActivityLogsPage() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<ActivityLogRecord[]>([]);
  const [level, setLevel] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get<{ logs: ActivityLogRecord[] }>(`/api/activity?level=${level}`)
      .then((res) => setLogs(res.logs))
      .catch((err) => toast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [level]);

  const columns: ColumnDef<ActivityLogRecord>[] = [
    {
      key: 'level',
      label: 'Level',
      render: (r) => (
        <Badge tone={r.level === 'error' ? 'rose' : r.level === 'warning' ? 'amber' : r.level === 'success' ? 'emerald' : 'neutral'}>
          {r.level.toUpperCase()}
        </Badge>
      ),
    },
    { key: 'action', label: 'Action', render: (r) => <span className="font-mono text-xs">{r.action}</span> },
    { key: 'resource_type', label: 'Resource' },
    { key: 'user_email', label: 'Actor' },
    {
      key: 'details',
      label: 'Details',
      sortable: false,
      render: (r) => <span className="text-xs text-slate-500 font-mono">{JSON.stringify(r.details || {})}</span>,
    },
    {
      key: 'created_at',
      label: 'Timestamp',
      render: (r) => <span className="text-xs text-slate-500">{formatDateTime(r.created_at)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy tracking-tight">Activity &amp; Error Audit Logs</h1>
          <p className="text-sm text-slate-600 mt-1">
            Full operational audit trail for report generation, exports, schedules, emails, and errors.
          </p>
        </div>
        <div className="w-44">
          <label htmlFor="log-level" className="visually-hidden">
            Filter by log level
          </label>
          <select
            id="log-level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="all">All Levels</option>
            <option value="success">Success</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="error">Error</option>
          </select>
        </div>
      </div>

      <Card>
        <CardHeader title="System Audit Trail" description={`${logs.length} event(s) recorded`} />
        <div className="p-5">
          {loading ? (
            <Skeleton className="h-44" />
          ) : logs.length === 0 ? (
            <EmptyState
              icon={<Activity className="w-5 h-5" />}
              title="No activity logs found"
              description="System events will appear here as reports, schedules, and emails run."
            />
          ) : (
            <DataTable caption="System activity and error audit log" columns={columns} rows={logs} />
          )}
        </div>
      </Card>
    </div>
  );
}
