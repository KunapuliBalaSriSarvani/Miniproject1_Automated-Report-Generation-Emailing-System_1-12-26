import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, BrainCircuit, Eye, EyeOff, FileSpreadsheet, Lock, Mail, Send, ShieldCheck } from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';
import { RotatingPrismCanvas } from '@/components/ui/RotatingPrismCanvas';
import { FluteCrestEmblem } from '@/components/ui/FluteCrestEmblem';
import { useToast } from '@/components/ui/ToastContext';
import { useAuth } from '@/context/AuthContext';

const PIPELINE_STAGES = [
  {
    id: 0,
    tag: '01 · Schema Ingest',
    title: 'Upload Any Raw Spreadsheet',
    desc: 'Automatic schema detection, quality scoring & numeric/category profiling on unseen CSV or Excel files.',
    icon: FileSpreadsheet,
  },
  {
    id: 1,
    tag: '02 · ML & Query Engine',
    title: 'AutoML Benchmarks & Ask Data',
    desc: 'Scikit-Learn RandomForest vs Ridge/LogisticRegression, K-Means PCA clusters, and composable Pandas NL queries.',
    icon: BrainCircuit,
  },
  {
    id: 2,
    tag: '03 · Multi-Format Prism',
    title: 'PDF, Word (.docx), Excel & CSV',
    desc: 'Executive prose narratives paired with embedded charts, KPI matrices, anomalies, and styled data tables.',
    icon: BarChart3,
  },
  {
    id: 3,
    tag: '04 · Automated Dispatch',
    title: 'Brevo & APScheduler Delivery',
    desc: 'Recurring daily, weekly, and monthly report generation with live delivery logs, retry, and cancellation controls.',
    icon: Send,
  },
];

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
  const [activeStage, setActiveStage] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const prog = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      setScrollProgress(prog);
      if (window.scrollY > 40) {
        const computed = Math.min(3, Math.floor(prog * 3.99));
        setActiveStage(computed);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
      {/* Left Warm Editorial Stone Panel with Interactive Scroll-Linked 3D Pipeline */}
      <div
        className="lg:w-[55%] text-[#111827] p-8 sm:p-12 lg:p-14 flex flex-col justify-between relative border-b lg:border-b-0 lg:border-r border-[#E6E0D4]"
        style={{
          background:
            'radial-gradient(circle at 72% 38%, rgba(15, 118, 110, 0.09) 0%, rgba(244, 240, 232, 0) 62%), linear-gradient(155deg, #F6F3EC 0%, #ECE6DA 100%)',
        }}
      >
        {/* Top Brand Wordmark */}
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0F766E] flex items-center justify-center shadow-sm">
              <BarChart3 className="w-4 h-4 text-white" aria-hidden="true" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-[#111827] flex items-center gap-1.5">
                ReportFlow <FluteCrestEmblem className="w-4 h-4" />
              </div>
              <div className="text-[11px] text-slate-600">Automated Reporting &amp; ML Analytics</div>
            </div>
          </div>
          <span className="hidden sm:inline-flex text-[11px] font-mono px-2.5 py-1 rounded-full bg-white/80 border border-[#DED7C8] text-[#0F766E]">
            Scroll or select stage
          </span>
        </div>

        {/* Interactive 3D Stage Viewport + Editorial Headline */}
        <div className="relative z-10 my-10 grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
          <div className="xl:col-span-7 bg-[#F3EFE6]/75 backdrop-blur-[2px] rounded-2xl p-2 sm:p-3">
            <p className="text-xs uppercase tracking-[0.2em] text-[#0F766E] font-semibold mb-3">
              Intelligence on Autopilot
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-[#111827]">
              Automated reports for teams that move fast.
            </h1>
            <p className="text-slate-700 mt-4 text-base leading-relaxed">
              Turn any raw spreadsheet into narrative-rich PDF, Microsoft Word (.docx), Excel, and CSV reports powered
              by Scikit-Learn AutoML, PCA clustering, and scheduled email dispatch.
            </p>
          </div>
          <div className="xl:col-span-5 flex flex-col items-center justify-center">
            <div className="w-[260px] h-[260px] sm:w-[300px] sm:h-[300px] rounded-3xl bg-white/45 border border-[#DED7C8] shadow-sm flex items-center justify-center relative">
              <RotatingPrismCanvas
                stage={activeStage}
                scrollProgress={scrollProgress}
                className="w-full h-full"
              />
              <span className="absolute bottom-3 px-2.5 py-0.5 rounded-full bg-white/90 border border-[#DED7C8] text-[10px] font-semibold text-[#0F766E]">
                {PIPELINE_STAGES[activeStage]?.tag}
              </span>
            </div>
          </div>
        </div>

        {/* Interactive 4-Stage Scroll Story Cards */}
        <div className="relative z-10 space-y-2.5 mb-8">
          {PIPELINE_STAGES.map((st) => {
            const Icon = st.icon;
            const isActive = activeStage === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setActiveStage(st.id)}
                onMouseEnter={() => setActiveStage(st.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                  isActive
                    ? 'bg-white/95 border-[#0F766E] shadow-sm'
                    : 'bg-white/45 border-[#DED7C8] hover:bg-white/75'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    isActive ? 'bg-[#0F766E] text-white' : 'bg-[#E6E0D4] text-[#111827]'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-semibold text-[#0F766E]">{st.tag}</span>
                    <span className="text-sm font-bold text-[#111827]">{st.title}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{st.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Minimal Footer */}
        <div className="relative z-10 pt-5 border-t border-[#DED7C8] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
            <span>Verified Pandas &amp; Scikit-Learn metrics. Zero fabricated data.</span>
          </span>
          <span className="font-mono text-[11px] text-slate-500">FastAPI · React · Scikit-Learn · Word</span>
        </div>
      </div>

      {/* Right Sticky Sign-In Card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-12 bg-[#FAF9F6] lg:sticky lg:top-0 lg:h-screen">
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
