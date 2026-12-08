import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  BarChart3,
  BrainCircuit,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Lock,
  Mail,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { SceneScrollRef } from '@/components/landing/ReportFlow3DWorld';
import { FluteCrestEmblem } from '@/components/ui/FluteCrestEmblem';
import { Button, Card } from '@/components/ui/Primitives';
import { RotatingPrismCanvas } from '@/components/ui/RotatingPrismCanvas';
import { useToast } from '@/components/ui/ToastContext';
import { useAuth } from '@/context/AuthContext';

gsap.registerPlugin(ScrollTrigger);

const ReportFlow3DWorld = lazy(() => import('@/components/landing/ReportFlow3DWorld'));

const HERO_STAGES = [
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

const SCROLL_STAGES = [
  {
    id: 0,
    code: 'STAGE 01 · DATA INGESTION',
    title: 'Raw data particles enter the AI Core',
    body: 'Upload any spreadsheet from finance, sales, operations, or research. Column data types, statistical bounds, and data quality scores are profiled automatically without rigid templates.',
  },
  {
    id: 1,
    code: 'STAGE 02 · ANALYTICS & ML CORE',
    title: 'AutoML benchmarking & composable Pandas queries',
    body: 'Scikit-Learn trains RandomForest, Ridge, Logistic Regression, and K-Means PCA segments live while Ask Your Data resolves multi-clause natural language filters cleanly.',
  },
  {
    id: 2,
    code: 'STAGE 03 · 3D DOCUMENT SYNTHESIS',
    title: 'Reports assemble in PDF, Word (.docx), Excel & CSV',
    body: 'Executive narrative paragraphs, feature drivers, anomalies, embedded charts, and color-coded breakdown tables compile directly around your prompt.',
  },
  {
    id: 3,
    code: 'STAGE 04 · REPORT PACKAGING',
    title: 'Tailored briefs seal into delivery packets',
    body: 'Each generated report attaches cleanly with AI-drafted executive summaries formatted for leadership, operational, or coaching tones.',
  },
  {
    id: 4,
    code: 'STAGE 05 · STAKEHOLDER NETWORK',
    title: 'Automated dispatch via Brevo, SMTP & APScheduler',
    body: 'Daily, weekly, and monthly schedules generate fresh outputs and deliver them reliably with Sent/Failed telemetry, 1-click retries, and audit logs.',
  },
  {
    id: 5,
    code: 'STAGE 06 · UNIFIED WORKSPACE',
    title: 'Interactive dashboard & command view ready',
    body: 'Every dataset, KPI trend, What-If simulator, and generated brief stays searchable and exportable in a calm, high-speed React + FastAPI workspace.',
  },
];

export function LoginPage() {
  const { login, register, demoLogin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [industry, setIndustry] = useState('sales');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Top hero prism interactive stage
  const [heroStage, setHeroStage] = useState(0);
  // Lower scroll-driven Three.js story stage
  const [scrollStage, setScrollStage] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  const storyContainerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<SceneScrollRef>({ progress: 0, stage: 0 });

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (!storyContainerRef.current) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: storyContainerRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.6,
        onUpdate: (self) => {
          scrollRef.current.progress = self.progress;
          const idx = Math.min(SCROLL_STAGES.length - 1, Math.floor(self.progress * SCROLL_STAGES.length));
          scrollRef.current.stage = idx;
          setScrollStage(idx);
        },
      });
    }, storyContainerRef);
    return () => ctx.revert();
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

  const scrollTo3DShowcase = () => {
    storyContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToSignIn = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="bg-[#FAF9F6] text-[#111827]">
      {/* ==================== ABOVE THE FOLD: ORIGINAL WARM EDITORIAL SPLIT LOGIN ==================== */}
      <div className="min-h-screen flex flex-col lg:flex-row">
        {/* Left Warm Editorial Stone Panel */}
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
            <button
              type="button"
              onClick={scrollTo3DShowcase}
              className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono px-3 py-1 rounded-full bg-white/80 border border-[#DED7C8] text-[#0F766E] hover:bg-white transition"
            >
              Scroll for 3D pipeline <ArrowDown className="w-3 h-3" />
            </button>
          </div>

          {/* Interactive 3D Prism Viewport + Editorial Headline */}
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
              <div className="w-[260px] h-[260px] sm:w-[290px] sm:h-[290px] rounded-3xl bg-white/45 border border-[#DED7C8] shadow-sm flex items-center justify-center relative">
                <RotatingPrismCanvas stage={heroStage} scrollProgress={heroStage * 0.25} className="w-full h-full" />
                <span className="absolute bottom-3 px-2.5 py-0.5 rounded-full bg-white/90 border border-[#DED7C8] text-[10px] font-semibold text-[#0F766E]">
                  {HERO_STAGES[heroStage]?.tag}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive 4-Stage Story Selector */}
          <div className="relative z-10 space-y-2.5 mb-8">
            {HERO_STAGES.map((st) => {
              const Icon = st.icon;
              const isActive = heroStage === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setHeroStage(st.id)}
                  onMouseEnter={() => setHeroStage(st.id)}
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
            <button
              type="button"
              onClick={scrollTo3DShowcase}
              className="font-mono text-[11px] text-[#0F766E] hover:underline flex items-center gap-1"
            >
              Interactive 3D Architecture <ArrowDown className="w-3 h-3" />
            </button>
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
                        placeholder="Acme Analytics"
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
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-10 pl-9 pr-10 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-navy p-0.5"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" variant="secondary" size="lg" className="w-full" disabled={submitting}>
                {submitting ? 'Signing in...' : mode === 'login' ? 'Sign In' : 'Create Workspace'}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
              <div className="flex-1 h-px bg-[#E6E0D4]" />
              <span>or evaluate immediately</span>
              <div className="flex-1 h-px bg-[#E6E0D4]" />
            </div>

            <Button
              type="button"
              variant="outline"
              size="md"
              className="w-full border-[#0F766E]/30 text-[#0F766E] hover:bg-[#0F766E]/5"
              onClick={handleDemo}
              disabled={submitting}
            >
              <FluteCrestEmblem active={submitting} className="w-4 h-4 shrink-0" />
              Enter Enterprise Demo Workspace
            </Button>
            <p className="text-[11px] text-slate-500 text-center mt-2">
              Demo credentials: <code className="font-mono">demo@reportflow.app</code> /{' '}
              <code className="font-mono">ReportFlow2026!</code>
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

      {/* ==================== BELOW THE FOLD: LIGHT-THEME SCROLLABLE 3D THREE.JS EXPERIENCE ==================== */}
      <section
        ref={storyContainerRef}
        aria-label="Interactive 3D ReportFlow Architecture"
        className="relative border-t border-[#E6E0D4] bg-[#F5F2EA]"
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-14 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Typographic 6-Stage Scroll Narrative (Pure Editorial Typography, No Box Clutter) */}
          <div className="lg:col-span-5 py-16 lg:py-24 space-y-24 lg:space-y-44">
            <div className="space-y-3">
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#0F766E] font-semibold">
                3D Architecture Walkthrough
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] leading-tight">
                How raw spreadsheets turn into delivered intelligence.
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Move your cursor or scroll through all six stages to inspect the AI Core, document assembly, and email
                dispatch paths in real time.
              </p>
            </div>

            {SCROLL_STAGES.map((st) => {
              const active = scrollStage === st.id;
              return (
                <motion.div
                  key={st.id}
                  initial={{ opacity: 0.45 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: false, amount: 0.45 }}
                  className={`pl-5 border-l-2 transition-colors duration-300 ${
                    active ? 'border-[#0F766E]' : 'border-[#DED7C8]'
                  }`}
                >
                  <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0F766E]">
                    {st.code}
                  </div>
                  <h3 className="text-2xl font-bold text-[#111827] mt-1.5">{st.title}</h3>
                  <p className="text-sm text-slate-700 mt-2.5 leading-relaxed">{st.body}</p>
                </motion.div>
              );
            })}

            <div className="pt-4">
              <Button type="button" variant="secondary" size="lg" onClick={scrollToSignIn}>
                Back to Workspace Sign In
              </Button>
            </div>
          </div>

          {/* Right Sticky Light-Theme Three.js 3D Viewport (No Square Card Overlays) */}
          <div className="lg:col-span-7 relative">
            <div className="sticky top-6 h-[62vh] lg:h-[90vh] w-full rounded-3xl overflow-hidden border border-[#DED7C8] bg-[#F5F2EA]">
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">
                    Loading interactive 3D architecture...
                  </div>
                }
              >
                <ReportFlow3DWorld scrollRef={scrollRef} compact={isMobile} />
              </Suspense>

              {/* Minimal Floating Editorial Stage Indicator */}
              <div className="pointer-events-none absolute bottom-5 left-5 right-5 flex items-center justify-between text-xs text-[#111827]">
                <span className="font-mono font-semibold px-3 py-1 rounded-full bg-white/85 border border-[#DED7C8] text-[#0F766E]">
                  {SCROLL_STAGES[scrollStage]?.code}
                </span>
                <span className="hidden sm:inline font-mono text-[11px] text-slate-600 bg-white/75 px-3 py-1 rounded-full border border-[#DED7C8]">
                  Move cursor to orbit · Scroll to advance
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
