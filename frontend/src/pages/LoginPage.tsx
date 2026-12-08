import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Layers,
  Lock,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { SceneScrollRef } from '@/components/landing/ReportFlow3DWorld';
import { FluteCrestEmblem } from '@/components/ui/FluteCrestEmblem';
import { useToast } from '@/components/ui/ToastContext';
import { useAuth } from '@/context/AuthContext';

gsap.registerPlugin(ScrollTrigger);

const ReportFlow3DWorld = lazy(() => import('@/components/landing/ReportFlow3DWorld'));

interface StageMeta {
  id: number;
  code: string;
  label: string;
  headline: string;
  subtext: string;
  accent: string;
  metrics: { k: string; v: string }[];
}

const STAGES: StageMeta[] = [
  {
    id: 0,
    code: '01 / INGESTION',
    label: 'Raw Data Core',
    headline: 'Drop any raw spreadsheet. Watch intelligence ignite.',
    subtext:
      'CSV and Excel data cubes stream straight into the AI Core—automatically profiling column schemas, numeric distributions, anomalies, and data completeness in milliseconds.',
    accent: 'from-sky-400 to-teal-400',
    metrics: [
      { k: 'Schema Profiling', v: 'Zero Config' },
      { k: 'Supported Files', v: 'CSV · XLSX · XLS' },
      { k: 'Integrity Check', v: '100% Grounded' },
    ],
  },
  {
    id: 1,
    code: '02 / AI PROCESSING',
    label: 'Holographic ML',
    headline: 'Scikit-Learn AutoML & composable Query Planner.',
    subtext:
      'RandomForest, Ridge, Logistic Regression, and K-Means PCA clustering evaluate drivers live while Ask Your Data resolves multi-clause natural language queries in exact Pandas operations.',
    accent: 'from-teal-400 to-blue-400',
    metrics: [
      { k: 'ML Models', v: 'RF · Ridge · LogReg' },
      { k: 'Segmentation', v: 'K-Means + PCA 2D' },
      { k: 'Fabricated Stats', v: '0.00%' },
    ],
  },
  {
    id: 2,
    code: '03 / SYNTHESIS',
    label: '3D Report Assembly',
    headline: 'Executive reports assemble in PDF, Word, Excel & CSV.',
    subtext:
      'Narrative prose findings, color-coded KPI tables, statistical anomaly alerts, and high-DPI embedded visualizations compile seamlessly for any technical or leadership audience.',
    accent: 'from-blue-400 to-emerald-400',
    metrics: [
      { k: 'Export Suite', v: 'PDF · DOCX · XLSX · CSV' },
      { k: 'Visual Charts', v: 'Embedded HD PNG' },
      { k: 'What-If Simulator', v: 'Interactive' },
    ],
  },
  {
    id: 3,
    code: '04 / PACKAGING',
    label: 'Email Packaging',
    headline: 'Reports seal into tailored stakeholder packages.',
    subtext:
      'Each generated document wraps automatically with AI-drafted executive summaries, recipient-aware subject lines, and verified dataset attachments ready for dispatch.',
    accent: 'from-emerald-400 to-teal-300',
    metrics: [
      { k: 'AI Email Draft', v: '4 Executive Tones' },
      { k: 'Attachments', v: 'Multi-Format Sync' },
      { k: 'Audit Readiness', v: 'Logged' },
    ],
  },
  {
    id: 4,
    code: '05 / DISTRIBUTION',
    label: 'Network Dispatch',
    headline: 'Zero-touch delivery across your stakeholder network.',
    subtext:
      'APScheduler cron pipelines run daily, weekly, and monthly dispatches via Brevo, Gmail SMTP, or Resend—with real-time Sent/Failed tracking, retry recovery, and log management.',
    accent: 'from-cyan-400 to-emerald-400',
    metrics: [
      { k: 'Cron Engine', v: 'APScheduler UTC' },
      { k: 'Mail Transport', v: 'Brevo · SMTP · Resend' },
      { k: 'Resilience', v: '1-Click Retry' },
    ],
  },
  {
    id: 5,
    code: '06 / COMMAND OS',
    label: 'Live Dashboard',
    headline: 'Your entire analytics operating system, unified.',
    subtext:
      'Explore live AutoML leaderboards, Ask Your Data, Report Builder, Schedules, and Delivery Logs in a fast enterprise workspace—ready to evaluate immediately.',
    accent: 'from-emerald-400 to-amber-300',
    metrics: [
      { k: 'Multi-Sector', v: 'Sales · Fin · Ops · Edu' },
      { k: 'Latency', v: 'GZip + Lazy Chunks' },
      { k: 'Access', v: 'Instant Demo' },
    ],
  },
];

/**
 * Interactive Ripple Button with smooth radial ink burst on click.
 */
function RippleButton({
  children,
  onClick,
  type = 'button',
  disabled = false,
  variant = 'primary',
  className = '',
}: {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  variant?: 'primary' | 'glass';
  className?: string;
}) {
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev, { id, x: e.clientX - rect.left, y: e.clientY - rect.top }]);
    setTimeout(() => setRipples((prev) => prev.filter((r) => r.id !== id)), 650);
    onClick?.(e);
  };

  const styles =
    variant === 'primary'
      ? 'bg-gradient-to-r from-[#0F766E] via-[#0D9488] to-[#2563EB] text-white shadow-[0_0_28px_rgba(20,184,166,0.35)] hover:shadow-[0_0_38px_rgba(37,99,235,0.55)]'
      : 'bg-white/10 hover:bg-white/18 text-white border border-white/20 backdrop-blur-xl';

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      whileHover={{ y: -2, scale: 1.015 }}
      whileTap={{ scale: 0.98 }}
      className={`relative overflow-hidden rounded-xl font-semibold transition-all disabled:opacity-60 inline-flex items-center justify-center gap-2 ${styles} ${className}`}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          style={{ left: r.x, top: r.y }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white/40 animate-ping"
        />
      ))}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </motion.button>
  );
}

export function LoginPage() {
  const { login, register, demoLogin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [industry, setIndustry] = useState('sales');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [activeStage, setActiveStage] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const authSectionRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<SceneScrollRef>({ progress: 0, stage: 0 });

  // Smooth spring mouse parallax for glassmorphism floating HUD widgets
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 90, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 90, damping: 20 });
  const floatTiltX = useTransform(smoothY, [-0.5, 0.5], [6, -6]);
  const floatTiltY = useTransform(smoothX, [-0.5, 0.5], [-7, 7]);
  const parallaxX = useTransform(smoothX, [-0.5, 0.5], [-18, 18]);
  const parallaxY = useTransform(smoothY, [-0.5, 0.5], [-14, 14]);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.65,
        onUpdate: (self) => {
          scrollRef.current.progress = self.progress;
          const idx = Math.min(STAGES.length - 1, Math.floor(self.progress * STAGES.length));
          scrollRef.current.stage = idx;
          setActiveStage(idx);
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const jumpToStage = (idx: number) => {
    const targetEl = document.getElementById(`rf-stage-${idx}`);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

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
        toast('Workspace created with sample datasets', 'success');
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
      toast('Signed in to ReportFlow Demo Workspace', 'success');
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Demo sign-in unavailable');
    } finally {
      setSubmitting(false);
    }
  };

  const renderAuthCard = (isModal = false) => (
    <div className="w-full max-w-md rounded-2xl border border-white/20 bg-slate-950/75 backdrop-blur-2xl p-6 sm:p-7 text-white shadow-[0_24px_80px_rgba(0,0,0,0.65)] relative">
      {isModal && (
        <button
          type="button"
          onClick={() => setAuthModalOpen(false)}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      )}
      <div className="mb-5">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-teal-300 mb-1.5">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          Workspace Access
        </div>
        <h2 className="text-xl font-bold text-white">
          {mode === 'login' ? 'Sign in to ReportFlow' : 'Create organization workspace'}
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          {mode === 'login'
            ? 'Access AutoML diagnostics, natural-language querying, and scheduled delivery.'
            : 'Preloaded with multi-sector analytics datasets for instant reporting.'}
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'register' && (
          <>
            <div>
              <label htmlFor={isModal ? 'm-reg-name' : 'reg-name'} className="block text-xs font-medium text-slate-300 mb-1">
                Full Name
              </label>
              <input
                id={isModal ? 'm-reg-name' : 'reg-name'}
                name="full_name"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Ananya Sharma"
                className="w-full h-10 px-3 rounded-xl border border-white/15 bg-white/5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor={isModal ? 'm-reg-org' : 'reg-org'} className="block text-xs font-medium text-slate-300 mb-1">
                  Organization
                </label>
                <input
                  id={isModal ? 'm-reg-org' : 'reg-org'}
                  name="organization"
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="Acme Analytics"
                  className="w-full h-10 px-3 rounded-xl border border-white/15 bg-white/5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
                />
              </div>
              <div>
                <label htmlFor={isModal ? 'm-reg-ind' : 'reg-industry'} className="block text-xs font-medium text-slate-300 mb-1">
                  Primary Sector
                </label>
                <select
                  id={isModal ? 'm-reg-ind' : 'reg-industry'}
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-white/15 bg-slate-900 text-sm text-white focus:outline-none focus:border-teal-400"
                >
                  <option value="sales">Sales &amp; Revenue</option>
                  <option value="finance">Finance</option>
                  <option value="inventory">Inventory</option>
                  <option value="operations">Operations</option>
                  <option value="education">Education</option>
                </select>
              </div>
            </div>
          </>
        )}

        <div>
          <label htmlFor={isModal ? 'm-auth-email' : 'auth-email'} className="block text-xs font-medium text-slate-300 mb-1">
            Work Email
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" aria-hidden="true" />
            <input
              id={isModal ? 'm-auth-email' : 'auth-email'}
              name="email"
              type="email"
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="demo@reportflow.app"
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-white/15 bg-white/5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>
        </div>

        <div>
          <label htmlFor={isModal ? 'm-auth-pw' : 'auth-password'} className="block text-xs font-medium text-slate-300 mb-1">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" aria-hidden="true" />
            <input
              id={isModal ? 'm-auth-pw' : 'auth-password'}
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-10 pl-9 pr-10 rounded-xl border border-white/15 bg-white/5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
            />
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white p-0.5"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <RippleButton type="submit" disabled={submitting} className="w-full h-11 text-sm">
          {submitting ? 'Authenticating...' : mode === 'login' ? 'Sign In to Workspace' : 'Create Workspace'}
        </RippleButton>
      </form>

      <div className="my-4 flex items-center gap-3 text-xs text-slate-500">
        <div className="flex-1 h-px bg-white/10" />
        <span>instant evaluation</span>
        <div className="flex-1 h-px bg-white/10" />
      </div>

      <RippleButton
        variant="glass"
        onClick={handleDemo}
        disabled={submitting}
        className="w-full h-10 text-xs"
      >
        <FluteCrestEmblem active={submitting} className="w-4 h-4 shrink-0" />
        Launch Demo Workspace (Full Preloaded Suite)
      </RippleButton>

      <p className="text-[11px] text-slate-400 text-center mt-2">
        Demo: <code className="font-mono text-teal-300">demo@reportflow.app</code> /{' '}
        <code className="font-mono text-teal-300">ReportFlow2026!</code>
      </p>

      <div className="mt-4 text-center text-xs text-slate-400">
        {mode === 'login' ? (
          <>
            New to ReportFlow?{' '}
            <button
              type="button"
              onClick={() => setMode('register')}
              className="text-teal-300 font-semibold hover:underline"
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
              className="text-teal-300 font-semibold hover:underline"
            >
              Sign in
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="relative bg-[#050914] text-white selection:bg-teal-500/30 selection:text-teal-200 overflow-x-hidden"
    >
      {/* Fixed Lazy-Loaded Full-Viewport 3D Three.js World */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <Suspense
          fallback={
            <div className="w-full h-full bg-[radial-gradient(circle_at_50%_45%,rgba(20,184,166,0.18),#050914_70%)]" />
          }
        >
          <ReportFlow3DWorld scrollRef={scrollRef} compact={isMobile} />
        </Suspense>
        {/* Atmospheric Radial Glow & Vignette */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(20,184,166,0.06) 0%, rgba(5,9,20,0.48) 65%, rgba(5,9,20,0.86) 100%)',
          }}
        />
      </div>

      {/* Fixed Minimal Apple/Linear-Grade Glass Top Navbar */}
      <header className="fixed top-0 inset-x-0 z-40 px-4 sm:px-8 py-3.5 flex items-center justify-between border-b border-white/10 bg-[#050914]/55 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-blue-600 flex items-center justify-center shadow-[0_0_20px_rgba(20,184,166,0.4)]">
            <BarChart3 className="w-4 h-4 text-white" aria-hidden="true" />
          </div>
          <div>
            <div className="text-sm sm:text-base font-bold tracking-tight text-white flex items-center gap-1.5">
              ReportFlow
              <FluteCrestEmblem className="w-4 h-4" />
            </div>
            <div className="text-[11px] text-slate-400">Automated Reporting &amp; ML Analytics</div>
          </div>
        </div>

        {/* Live Scroll Stage Pill (Desktop) */}
        <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 backdrop-blur-md">
          {STAGES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => jumpToStage(st.id)}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-all ${
                activeStage === st.id
                  ? 'bg-teal-500/25 text-teal-200 border border-teal-400/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setAuthModalOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-200 border border-white/15 bg-white/[0.06] hover:bg-white/12 transition"
          >
            Sign In
          </button>
          <RippleButton onClick={handleDemo} disabled={submitting} className="px-4 py-2 text-xs">
            {submitting ? 'Opening...' : 'Launch Demo'}
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </RippleButton>
        </div>
      </header>

      {/* Right Edge Vertical 6-Stage Progress Dots */}
      <nav
        aria-label="3D pipeline stages"
        className="hidden md:flex fixed right-6 top-1/2 -translate-y-1/2 z-30 flex-col gap-3"
      >
        {STAGES.map((st) => {
          const active = activeStage === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => jumpToStage(st.id)}
              className="group flex items-center justify-end gap-2.5"
              title={st.label}
            >
              <span
                className={`text-[10px] font-mono uppercase tracking-wider transition-all ${
                  active ? 'text-teal-300 opacity-100' : 'text-slate-500 opacity-0 group-hover:opacity-100'
                }`}
              >
                {st.label}
              </span>
              <span
                className={`block rounded-full transition-all ${
                  active
                    ? 'w-2.5 h-6 bg-gradient-to-b from-teal-400 to-blue-500 shadow-[0_0_12px_rgba(20,184,166,0.8)]'
                    : 'w-2 h-2 bg-white/25 group-hover:bg-white/60'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* ==================== SCROLL EXPERIENCE (6 CINEMATIC STAGES) ==================== */}
      <main className="relative z-10 pt-16">
        {/* STAGE 1 HERO (First 5 Seconds WOW Viewport) */}
        <section
          id="rf-stage-0"
          className="min-h-screen flex flex-col justify-between px-5 sm:px-10 lg:px-16 py-12 relative"
        >
          <div className="my-auto max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/10 border border-teal-400/30 backdrop-blur-xl text-xs font-mono text-teal-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {STAGES[0].code} · INTELLIGENCE OPERATING SYSTEM
              </div>

              <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.05] text-white">
                Automated reports,{' '}
                <span className="bg-gradient-to-r from-teal-300 via-sky-300 to-blue-400 bg-clip-text text-transparent">
                  engineered in 3D motion.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Upload any CSV or Excel dataset. The ReportFlow AI Core runs verified Scikit-Learn AutoML, assembles
                executive PDF, Word (.docx), and Excel reports, and dispatches them across your stakeholder network.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <RippleButton onClick={handleDemo} disabled={submitting} className="px-6 py-3.5 text-sm">
                  <FluteCrestEmblem active={submitting} className="w-4 h-4 shrink-0" />
                  Launch Live Demo Workspace
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </RippleButton>
                <RippleButton
                  variant="glass"
                  onClick={() => {
                    setMode('login');
                    setAuthModalOpen(true);
                  }}
                  className="px-5 py-3.5 text-sm"
                >
                  Sign In / Create Account
                </RippleButton>
              </div>
            </motion.div>

            {/* Floating Spatial Glassmorphism Widget Cluster (Cursor Reactive Parallax) */}
            <motion.div
              style={{ x: parallaxX, y: parallaxY, rotateX: floatTiltX, rotateY: floatTiltY }}
              className="lg:col-span-6 grid grid-cols-2 gap-4 perspective-[1200px]"
            >
              <motion.div
                whileHover={{ y: -8, scale: 1.03 }}
                className="p-4 rounded-2xl border border-white/15 bg-slate-950/55 backdrop-blur-2xl shadow-[0_16px_45px_rgba(0,0,0,0.45)]"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-300 flex items-center justify-center">
                    <FileText className="w-4 h-4" />
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200">
                    PDF · DOCX
                  </span>
                </div>
                <div className="text-sm font-semibold text-white">Executive Briefs</div>
                <p className="text-xs text-slate-400 mt-1">Narrative prose + KPI strips + HD embedded charts</p>
              </motion.div>

              <motion.div
                whileHover={{ y: -8, scale: 1.03 }}
                className="p-4 rounded-2xl border border-white/15 bg-slate-950/55 backdrop-blur-2xl shadow-[0_16px_45px_rgba(0,0,0,0.45)] mt-6"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-300 flex items-center justify-center">
                    <BrainCircuit className="w-4 h-4" />
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-200">
                    AutoML
                  </span>
                </div>
                <div className="text-sm font-semibold text-white">Scikit-Learn Core</div>
                <p className="text-xs text-slate-400 mt-1">RandomForest, Ridge &amp; K-Means PCA clustering</p>
              </motion.div>

              <motion.div
                whileHover={{ y: -8, scale: 1.03 }}
                className="p-4 rounded-2xl border border-white/15 bg-slate-950/55 backdrop-blur-2xl shadow-[0_16px_45px_rgba(0,0,0,0.45)]"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-300 flex items-center justify-center">
                    <FileSpreadsheet className="w-4 h-4" />
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-200">
                    Pandas Q&amp;A
                  </span>
                </div>
                <div className="text-sm font-semibold text-white">Ask Any Dataset</div>
                <p className="text-xs text-slate-400 mt-1">Multi-clause filtering &amp; verified natural language answers</p>
              </motion.div>

              <motion.div
                whileHover={{ y: -8, scale: 1.03 }}
                className="p-4 rounded-2xl border border-white/15 bg-slate-950/55 backdrop-blur-2xl shadow-[0_16px_45px_rgba(0,0,0,0.45)] mt-6"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                    <Send className="w-4 h-4" />
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200">
                    Brevo · SMTP
                  </span>
                </div>
                <div className="text-sm font-semibold text-white">Auto-Delivery</div>
                <p className="text-xs text-slate-400 mt-1">Cron schedules, delivery logs &amp; 1-click retries</p>
              </motion.div>
            </motion.div>
          </div>

          <div className="flex items-center justify-center pb-2">
            <button
              type="button"
              onClick={() => jumpToStage(1)}
              className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-teal-300 transition animate-bounce"
            >
              <span>Scroll to enter the AI Pipeline</span>
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* STAGES 2 TO 5 (Continuous Spatial Story Sections) */}
        {STAGES.slice(1, 5).map((stage, idx) => {
          const isRightAligned = idx % 2 === 0;
          return (
            <section
              key={stage.id}
              id={`rf-stage-${stage.id}`}
              className="min-h-[92vh] flex items-center px-5 sm:px-10 lg:px-16 py-16"
            >
              <div className={`max-w-6xl mx-auto w-full flex ${isRightAligned ? 'justify-end' : 'justify-start'}`}>
                <motion.div
                  initial={{ opacity: 0, y: 36 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.35 }}
                  transition={{ duration: 0.65, ease: 'easeOut' }}
                  whileHover={{ y: -6 }}
                  className="w-full max-w-xl rounded-3xl border border-white/15 bg-slate-950/60 backdrop-blur-2xl p-7 sm:p-9 shadow-[0_24px_70px_rgba(0,0,0,0.55)]"
                >
                  <div
                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r ${stage.accent} bg-opacity-15 text-[11px] font-mono font-bold text-slate-950 mb-4`}
                  >
                    {stage.code} · {stage.label.toUpperCase()}
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                    {stage.headline}
                  </h2>
                  <p className="text-sm sm:text-base text-slate-300 mt-4 leading-relaxed">{stage.subtext}</p>

                  <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/10">
                    {stage.metrics.map((m) => (
                      <div key={m.k} className="rounded-xl bg-white/[0.04] border border-white/10 p-3">
                        <div className="text-[10px] font-mono uppercase text-slate-400">{m.k}</div>
                        <div className="text-xs sm:text-sm font-bold text-teal-300 mt-1">{m.v}</div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </div>
            </section>
          );
        })}

        {/* STAGE 6: COMPLETED COMMAND DASHBOARD EMERGES + EMBEDDED WORKSPACE ACCESS */}
        <section
          id="rf-stage-5"
          ref={authSectionRef}
          className="min-h-screen flex items-center px-5 sm:px-10 lg:px-16 py-20"
        >
          <div className="max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <motion.div
              initial={{ opacity: 0, y: 36 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.25 }}
              transition={{ duration: 0.7 }}
              className="lg:col-span-7 space-y-5"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-xs font-mono text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {STAGES[5].code} · WORKSPACE READY
              </div>

              <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08]">
                {STAGES[5].headline}
              </h2>
              <p className="text-slate-300 text-base leading-relaxed max-w-xl">{STAGES[5].subtext}</p>

              {/* Vision Pro Spatial Mini-Dashboard Preview */}
              <div className="rounded-2xl border border-white/15 bg-slate-950/65 backdrop-blur-2xl p-5 space-y-4 shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
                <div className="flex items-center justify-between text-xs border-b border-white/10 pb-3">
                  <span className="font-semibold text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-teal-400" />
                    ReportFlow Command Telemetry
                  </span>
                  <span className="font-mono text-emerald-300">60 FPS · Verified Pipeline</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Cpu className="w-3 h-3 text-teal-400" /> AutoML Best
                    </div>
                    <div className="text-sm sm:text-base font-bold text-white mt-1">RandomForest</div>
                    <div className="text-[10px] text-emerald-300 mt-0.5">Live Feature Weights</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      <FileText className="w-3 h-3 text-sky-400" /> Output Suite
                    </div>
                    <div className="text-sm sm:text-base font-bold text-white mt-1">PDF · DOCX</div>
                    <div className="text-[10px] text-sky-300 mt-0.5">+ Excel &amp; CSV</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-400" /> Guardrail
                    </div>
                    <div className="text-sm sm:text-base font-bold text-white mt-1">100% Grounded</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Pandas Verified</div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Right Embedded Glassmorphism Sign-In Card */}
            <motion.div
              initial={{ opacity: 0, y: 36 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.25 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="lg:col-span-5 flex justify-center lg:justify-end"
            >
              {renderAuthCard(false)}
            </motion.div>
          </div>
        </section>
      </main>

      {/* Instant Sign-In Overlay Modal (Accessible from Top Bar in First 5 Seconds) */}
      <AnimatePresence>
        {authModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.94, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 16 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              className="w-full max-w-md"
            >
              {renderAuthCard(true)}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
