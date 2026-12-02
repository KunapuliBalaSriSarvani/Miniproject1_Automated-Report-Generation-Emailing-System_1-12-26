import React, { useEffect, useState } from 'react';
import { Plus, Save, ShieldCheck, Trash2, Users } from 'lucide-react';
import { Badge, Button, Card, CardHeader, Skeleton } from '@/components/ui/Primitives';
import { useToast } from '@/components/ui/ToastContext';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import type { CustomerRecord } from '@/types';

export function SettingsPage() {
  const { user, refreshMe } = useAuth();
  const { toast } = useToast();
  const [integrations, setIntegrations] = useState<any>(null);
  const [orgName, setOrgName] = useState('');
  const [industry, setIndustry] = useState('education');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Add stakeholder form
  const [custName, setCustName] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custDept, setCustDept] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sRes, cRes] = await Promise.all([
        api.get<{ organization: any; integrations: any }>('/api/settings'),
        api.get<{ customers: CustomerRecord[] }>('/api/customers'),
      ]);
      setIntegrations(sRes.integrations);
      setOrgName(sRes.organization?.name || '');
      setIndustry(sRes.organization?.industry || 'education');
      setTimezone(sRes.organization?.settings?.timezone || 'UTC');
      setCustomers(cRes.customers);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.patch('/api/settings', { organization_name: orgName, industry, timezone });
      await refreshMe();
      toast('Organization settings updated.', 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/customers', {
        name: custName,
        email: custEmail,
        phone_number: custPhone || undefined,
        department: custDept || undefined,
      });
      toast('Stakeholder added to directory.', 'success');
      setCustName('');
      setCustEmail('');
      setCustPhone('');
      setCustDept('');
      await loadAll();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    try {
      await api.del(`/api/customers/${id}`);
      toast('Stakeholder removed.', 'info');
      await loadAll();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  if (loading) return <Skeleton className="h-64" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy tracking-tight">Settings &amp; Stakeholder Directory</h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage organization profile, tier integration status, and stakeholder recipient directory.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Organization Profile */}
        <Card>
          <CardHeader title="Organization Settings" description={`Signed in as ${user?.email} (${user?.role})`} />
          <form onSubmit={handleSaveOrg} className="p-5 space-y-4">
            <div>
              <label htmlFor="set-org" className="block text-xs font-medium text-slate-700 mb-1">
                Organization Name
              </label>
              <input
                id="set-org"
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="set-ind" className="block text-xs font-medium text-slate-700 mb-1">
                  Primary Sector
                </label>
                <select
                  id="set-ind"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="education">Education / AI Academy</option>
                  <option value="sales">Sales &amp; Revenue</option>
                  <option value="finance">Finance</option>
                  <option value="inventory">Inventory</option>
                  <option value="operations">Operations</option>
                  <option value="general">Multi-Sector</option>
                </select>
              </div>
              <div>
                <label htmlFor="set-tz" className="block text-xs font-medium text-slate-700 mb-1">
                  Timezone
                </label>
                <input
                  id="set-tz"
                  type="text"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
            </div>
            <Button type="submit" variant="primary">
              <Save className="w-4 h-4" aria-hidden="true" /> Save Changes
            </Button>
          </form>
        </Card>

        {/* 3-Tier Integration Health */}
        <Card>
          <CardHeader
            title="3-Tier Integration Status"
            description="Credentials are securely managed server-side via environment variables"
          />
          <div className="p-5 space-y-3 text-sm">
            <div className="p-3 rounded-lg border border-slate-200 flex items-center justify-between">
              <div>
                <div className="font-semibold text-navy">Database Tier (Tier 3)</div>
                <div className="text-xs text-slate-500">
                  {integrations?.supabase_configured ? 'Supabase PostgreSQL + RLS' : 'Local SQLite Demo Store (Set SUPABASE_URL in backend/.env for cloud Postgres)'}
                </div>
              </div>
              <Badge tone={integrations?.supabase_configured ? 'emerald' : 'blue'}>
                {integrations?.database_mode}
              </Badge>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 flex items-center justify-between">
              <div>
                <div className="font-semibold text-navy">AI Engine</div>
                <div className="text-xs text-slate-500">{integrations?.ai_model}</div>
              </div>
              <Badge tone={integrations?.ai_configured ? 'emerald' : 'amber'}>
                {integrations?.ai_configured ? 'LLM Active' : 'Rule-Based Fallback'}
              </Badge>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 flex items-center justify-between">
              <div>
                <div className="font-semibold text-navy">
                  Email Distribution ({integrations?.email_provider === 'brevo' ? 'Brevo API' : integrations?.email_provider === 'smtp' ? 'Gmail / SMTP' : integrations?.email_provider === 'resend' ? 'Resend' : 'Sandbox'})
                </div>
                <div className="text-xs text-slate-500">{integrations?.sender_email}</div>
              </div>
              <Badge tone={['brevo', 'smtp', 'resend'].includes(integrations?.email_provider) ? 'emerald' : 'amber'}>
                {integrations?.email_provider === 'brevo'
                  ? 'Brevo Live'
                  : integrations?.email_provider === 'smtp'
                    ? 'SMTP Live'
                    : integrations?.email_provider === 'resend'
                      ? 'Resend Live'
                      : 'Sandbox Mode'}
              </Badge>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald" aria-hidden="true" />
              <span>Service role keys and API secrets never leave the FastAPI backend.</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Stakeholders / Customers Directory */}
      <Card>
        <CardHeader
          title="Stakeholder Directory (Customers)"
          description="Manage predefined report recipients from the relational schema"
        />
        <div className="p-5 space-y-5">
          <form onSubmit={handleAddCustomer} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label htmlFor="c-name" className="block text-xs font-medium text-slate-700 mb-1">
                Name
              </label>
              <input
                id="c-name"
                type="text"
                required
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                placeholder="Stakeholder name"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <div>
              <label htmlFor="c-email" className="block text-xs font-medium text-slate-700 mb-1">
                Email
              </label>
              <input
                id="c-email"
                type="email"
                required
                value={custEmail}
                onChange={(e) => setCustEmail(e.target.value)}
                placeholder="email@org.com"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <div>
              <label htmlFor="c-phone" className="block text-xs font-medium text-slate-700 mb-1">
                Phone
              </label>
              <input
                id="c-phone"
                type="text"
                value={custPhone}
                onChange={(e) => setCustPhone(e.target.value)}
                placeholder="+91-..."
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <div>
              <label htmlFor="c-dept" className="block text-xs font-medium text-slate-700 mb-1">
                Department
              </label>
              <input
                id="c-dept"
                type="text"
                value={custDept}
                onChange={(e) => setCustDept(e.target.value)}
                placeholder="e.g. Leadership"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <Button type="submit" variant="secondary">
              <Plus className="w-4 h-4" aria-hidden="true" /> Add Stakeholder
            </Button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {customers.map((c) => (
              <div key={c.id} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-slate-100 text-navy flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-navy truncate">{c.name}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {c.email} {c.department ? `· ${c.department}` : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${c.name}`}
                  onClick={() => handleDeleteCustomer(c.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
