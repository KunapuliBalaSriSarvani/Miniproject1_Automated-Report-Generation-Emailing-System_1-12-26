import React, { useEffect, useState } from 'react';
import { Mail, RefreshCw, Send, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, Skeleton } from '@/components/ui/Primitives';
import { FluteCrestEmblem } from '@/components/ui/FluteCrestEmblem';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { useToast } from '@/components/ui/ToastContext';
import { api } from '@/lib/api';
import { formatDateTime, formatSectorLabel } from '@/lib/utils';
import type { EmailLogRecord, ReportRecord } from '@/types';

export function EmailDeliveryPage() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<EmailLogRecord[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [reportId, setReportId] = useState('');
  const [recipients, setRecipients] = useState('');
  const [ccRecipients, setCcRecipients] = useState('');
  const [bccRecipients, setBccRecipients] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [eRes, rRes] = await Promise.all([
        api.get<{ email_logs: EmailLogRecord[] }>('/api/emails'),
        api.get<{ reports: ReportRecord[] }>('/api/reports'),
      ]);
      setLogs(eRes.email_logs);
      setReports(rRes.reports);
      if (rRes.reports.length && !reportId) {
        const first = rRes.reports[0];
        setReportId(first.id);
        setSubject(`[ReportFlow] ${first.title} (${first.format.toUpperCase()})`);
        setBody(first.ai_summary?.summary || '');
      }
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const selectedReport = reports.find((r) => r.id === reportId);

  const handleReportSwitch = (newId: string) => {
    setReportId(newId);
    const rep = reports.find((r) => r.id === newId);
    if (rep) {
      setSubject(`[ReportFlow] ${rep.title} (${rep.format.toUpperCase()})`);
      setBody(rep.ai_summary?.summary || '');
    }
  };

  const handleDraftAI = async () => {
    if (!reportId) return;
    try {
      const res = await api.post<{ subject: string; body: string }>('/api/ai/email-draft', {
        report_id: reportId,
        tone: 'executive',
      });
      setSubject(res.subject);
      setBody(res.body);
      toast('Generated email copy with AI Email Assistant.', 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const parseEmails = (raw: string) =>
    raw
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const list = parseEmails(recipients);
    const ccList = parseEmails(ccRecipients);
    const bccList = parseEmails(bccRecipients);
    if (!reportId || !list.length) return;
    setSending(true);
    try {
      const res = await api.post<{ email_logs: EmailLogRecord[] }>('/api/emails/send', {
        report_id: reportId,
        recipients: list,
        cc: ccList,
        bcc: bccList,
        subject: subject || undefined,
        body: body || undefined,
      });
      const failed = res.email_logs.find((l) => l.status === 'Failed');
      if (failed) {
        toast(failed.error_message || 'Email delivery failed. See Delivery Tracking Log.', 'error');
      } else {
        const total = list.length + ccList.length + bccList.length;
        toast(`Dispatched report to ${total} recipient(s) (${res.email_logs[0]?.status || 'Sent'}).`, 'success');
      }
      await loadData();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleRetry = async (logId: string) => {
    setRetryingId(logId);
    try {
      const res = await api.post<{ email_log: EmailLogRecord }>(`/api/emails/${logId}/retry`);
      if (res.email_log.status === 'Failed') {
        toast(res.email_log.error_message || 'Retry failed.', 'error');
      } else {
        toast(`Email retry ${res.email_log.status}.`, 'success');
      }
      await loadData();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setRetryingId(null);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    try {
      await api.del(`/api/emails/${logId}`);
      toast('Email log entry deleted.', 'info');
      await loadData();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const columns: ColumnDef<EmailLogRecord>[] = [
    { key: 'sent_to', label: 'Recipient' },
    { key: 'subject', label: 'Subject' },
    {
      key: 'attachment_format',
      label: 'Format',
      render: (r) => <Badge tone="neutral">{String(r.attachment_format).toUpperCase()}</Badge>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <Badge tone={r.status === 'Sent' ? 'emerald' : r.status === 'Failed' ? 'rose' : r.status === 'Simulated' ? 'blue' : 'amber'}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'error_message',
      label: 'Delivery Details',
      render: (r) => (
        <span className="text-xs text-slate-600 max-w-[260px] block truncate" title={r.error_message || r.provider_message_id || ''}>
          {r.error_message || r.provider_message_id || 'Delivered'}
        </span>
      ),
    },
    { key: 'retry_count', label: 'Retries', type: 'number' },
    {
      key: 'sent_at',
      label: 'Sent At',
      render: (r) => <span className="text-xs text-slate-500">{formatDateTime(r.sent_at)}</span>,
    },
    {
      key: 'actions',
      label: 'Action',
      sortable: false,
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant={r.status === 'Failed' ? 'secondary' : 'outline'}
            disabled={retryingId === r.id}
            onClick={() => handleRetry(r.id)}
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" /> Retry
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Delete log for ${r.sent_to}`}
            onClick={() => handleDeleteLog(r.id)}
          >
            <Trash2 className="w-3.5 h-3.5 text-slate-500 hover:text-rose-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy tracking-tight">Email Delivery &amp; Retry Center</h1>
        <p className="text-sm text-slate-600 mt-1">
          Send generated PDF/Word/Excel/CSV reports via Brevo, Gmail SMTP, or Resend, monitor delivery status, and retry or delete logs.
        </p>
      </div>

      {/* Quick Dispatch Card */}
      <Card>
        <CardHeader
          title="Dispatch Report Email"
          description={
            selectedReport
              ? `Selected source: ${selectedReport.config?.dataset_name || 'Workspace'} (${formatSectorLabel(selectedReport.config?.sector)})`
              : 'Supports AI Email Assistant drafting and multi-recipient attachments'
          }
          action={
            <Button size="sm" variant="outline" onClick={handleDraftAI} disabled={!reportId}>
              Draft with AI Email Assistant
            </Button>
          }
        />
        <form onSubmit={handleSend} className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="em-rep" className="block text-xs font-medium text-slate-700 mb-1">
                Report Attachment
              </label>
              <select
                id="em-rep"
                value={reportId}
                onChange={(e) => handleReportSwitch(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {reports.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} [{r.format.toUpperCase()} · {formatSectorLabel(r.config?.sector)}]
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="em-to" className="block text-xs font-medium text-slate-700 mb-1">
                Recipients (To, comma or semicolon separated)
              </label>
              <input
                id="em-to"
                type="text"
                required
                value={recipients}
                onChange={(e) => setRecipients(e.target.value)}
                placeholder="e.g. colleague@company.com, manager@org.com"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="em-cc" className="block text-xs font-medium text-slate-700 mb-1">
                CC (optional, comma-separated)
              </label>
              <input
                id="em-cc"
                type="text"
                value={ccRecipients}
                onChange={(e) => setCcRecipients(e.target.value)}
                placeholder="e.g. team-lead@company.com"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <div>
              <label htmlFor="em-bcc" className="block text-xs font-medium text-slate-700 mb-1">
                BCC (optional, comma-separated)
              </label>
              <input
                id="em-bcc"
                type="text"
                value={bccRecipients}
                onChange={(e) => setBccRecipients(e.target.value)}
                placeholder="e.g. archive@company.com, director@org.com"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="em-subj" className="block text-xs font-medium text-slate-700 mb-1">
              Subject
            </label>
            <input
              id="em-subj"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Leave blank for auto-generated subject"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>

          <div>
            <label htmlFor="em-body" className="block text-xs font-medium text-slate-700 mb-1">
              Message Body
            </label>
            <textarea
              id="em-body"
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Click 'Draft with AI Email Assistant' or write a custom stakeholder note..."
              className="w-full p-3 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>

          <Button type="submit" variant="primary" disabled={sending || !reportId}>
            <Send className="w-4 h-4" aria-hidden="true" />
            <FluteCrestEmblem active={sending} className="w-4 h-4 shrink-0" />
            {sending ? 'Dispatching...' : 'Send Report Now'}
          </Button>
        </form>
      </Card>

      {/* Delivery Tracking Table */}
      <Card>
        <CardHeader title="Delivery Tracking Log" description="Complete EmailLog audit trail with one-click retry" />
        <div className="p-5">
          {loading ? (
            <Skeleton className="h-40" />
          ) : logs.length === 0 ? (
            <EmptyState
              icon={<Mail className="w-5 h-5" />}
              title="No emails dispatched yet"
              description="Send a report above or run a schedule to see delivery tracking logs."
            />
          ) : (
            <DataTable caption="Email delivery audit log" columns={columns} rows={logs} />
          )}
        </div>
      </Card>
    </div>
  );
}
