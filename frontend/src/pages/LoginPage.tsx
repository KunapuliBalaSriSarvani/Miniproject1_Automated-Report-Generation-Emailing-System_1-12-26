import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';
import { RotatingPrismCanvas } from '@/components/ui/RotatingPrismCanvas';
import { useToast } from '@/components/ui/ToastContext';
import { useAuth } from '@/context/AuthContext';

export function LoginPage() {
  const { login, register, demoLogin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [industry, setIndustry] = useState('education');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        toast('Signed in to ReportFlow', 'success');
      } else {
        await register({
          full_name: fullName,
          email,
          password,
          organization_name: orgName || 'My Organization',
          industry,
        });
        toast('Workspace created with AI Academy demo data', 'success');
      }
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setSubmitting(true);
    try {
      await demoLogin();
      toast('Signed in to AI Academy & Enterprise Ops Demo Workspace', 'success');
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Demo sign-in unavailable');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col lg:flex-row">
      {/* Left Warm Editorial Stone Panel with Continuous 60fps 3D Rotating Prism */}
      <div
        className="lg:w-[54%] text-[#111827] p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden border-b lg:border-b-0 lg:border-r border-[#E6E0D4]"
        style={{
          background:
            'radial-gradient(circle at 72% 48%, rgba(15, 118, 110, 0.08) 0%, rgba(244, 240, 232, 0) 60%), linear-gradient(155deg, #F6F3EC 0%, #ECE6DA 100%)',
        }}
      >
        {/* Continuous 3D Rotating Geometric Prism in Background */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-6">
          <RotatingPrismCanvas className="w-[340px] h-[340px] sm:w-[440px] sm:h-[440px] opacity-90" />
        </div>

        {/* Top Brand Wordmark */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#0F766E] flex items-center justify-center shadow-sm">
            <BarChart3 className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-[#111827]">ReportFlow</div>
            <div className="text-[11px] text-slate-600">Automated Reporting &amp; Analytics</div>
          </div>
        </div>

        {/* Clean Editorial Headline (Zero Dashboard Cards or Tables) */}
        <div className="relative z-10 my-16 lg:my-0 max-w-md bg-[#F3EFE6]/70 backdrop-blur-[2px] rounded-2xl p-2 sm:p-3">
          <p className="text-xs uppercase tracking-[0.2em] text-[#0F766E] font-semibold mb-3">
            Intelligence on Autopilot
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.1] text-[#111827]">
            Automated reports for teams that move fast.
          </h1>
          <p className="text-slate-700 mt-5 text-base leading-relaxed">
            Turn raw spreadsheets into calculated PDF, Excel, and CSV reports with grounded AI insights and scheduled
            stakeholder delivery.
          </p>
        </div>

        {/* Minimal Footer */}
        <div className="relative z-10 pt-6 border-t border-[#DED7C8] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
            <span>Verified calculations. Zero fabricated data.</span>
          </span>
          <span className="font-mono text-[11px] text-slate-500">FastAPI · React · Supabase</span>
        </div>
      </div>

      {/* Right Sign-In Card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-[#FAF9F6]">
        <Card className="w-full max-w-md p-6 sm:p-8 rf-fade-slide border-[#E6E0D4]">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-[#111827]">
              {mode === 'login' ? 'Sign in to your workspace' : 'Create organization account'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {mode === 'login'
                ? 'Access live dashboards, scheduled reports, and AI insights.'
                : 'Includes automatic sample dataset setup for instant evaluation.'}
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    name="full_name"
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ananya Sharma"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-org" className="block text-xs font-medium text-slate-700 mb-1">
                      Organization
                    </label>
                    <input
                      id="reg-org"
                      name="organization"
                      type="text"
                      required
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="AI Academy"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-industry" className="block text-xs font-medium text-slate-700 mb-1">
                      Primary Sector
                    </label>
                    <select
                      id="reg-industry"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      <option value="education">Education / Academy</option>
                      <option value="sales">Sales &amp; Revenue</option>
                      <option value="finance">Finance</option>
                      <option value="inventory">Inventory</option>
                      <option value="operations">Operations</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1">
                Work Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" aria-hidden="true" />
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="demo@reportflow.app"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" aria-hidden="true" />
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 pl-9 pr-10 rounded-lg border border-slate-300 text-sm bg-white"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2.5 top-2.5 p-1 text-slate-400 hover:text-navy"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full bg-[#0F766E] hover:bg-[#0D625B] text-white" size="lg" disabled={submitting}>
              {submitting ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs text-slate-400">or evaluate immediately</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full border-[#0F766E]/30 bg-[#0F766E]/5 text-[#0F766E] hover:bg-[#0F766E]/10"
            onClick={handleDemo}
            disabled={submitting}
          >
            Enter AI Academy Demo Workspace (40 Students)
          </Button>
          <p className="text-[11px] text-slate-500 text-center mt-2">
            Demo credentials: <code className="font-mono">demo@reportflow.app</code> / <code className="font-mono">ReportFlow2026!</code>
          </p>

          <div className="mt-6 text-center text-xs text-slate-600">
            {mode === 'login' ? (
              <>
                New to ReportFlow?{' '}
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="text-[#0F766E] font-semibold hover:underline"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-[#0F766E] font-semibold hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
