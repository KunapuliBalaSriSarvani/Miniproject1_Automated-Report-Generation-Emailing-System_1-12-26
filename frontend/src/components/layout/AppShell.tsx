import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  CalendarClock,
  Database,
  FileSpreadsheet,
  FileText,
  Layers,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Mail,
  Menu,
  MessageSquareText,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/', label: 'Overview Dashboard', icon: LayoutDashboard },
  { to: '/data-sources', label: 'Data Sources', icon: Database },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/report-builder', label: 'Report Builder', icon: FileSpreadsheet },
  { to: '/ai-insights', label: 'AI Insights', icon: Lightbulb },
  { to: '/ask-data', label: 'Ask Your Data', icon: MessageSquareText },
  { to: '/schedules', label: 'Schedules', icon: CalendarClock },
  { to: '/email-delivery', label: 'Email Delivery', icon: Mail },
  { to: '/templates', label: 'Templates', icon: Layers },
  { to: '/activity-logs', label: 'Activity Logs', icon: Activity },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, organization, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const currentNav = NAV_ITEMS.find((n) => n.to === location.pathname) || NAV_ITEMS[0];

  React.useEffect(() => {
    document.title = `${currentNav.label} | ReportFlow`;
  }, [currentNav.label]);

  const navContent = (
    <nav aria-label="Primary" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-accent-soft text-accent border border-blue-200/70'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-navy',
              )
            }
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-canvas text-navy">
      <a href="#main-content" className="skip-link visually-hidden focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-navy focus:text-white focus:px-4 focus:py-2 focus:rounded-lg">
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-surface border-r border-slate-200">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-200">
          <div className="w-8 h-8 rounded-lg bg-navy text-white flex items-center justify-center">
            <BarChart3 className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-navy">ReportFlow</div>
            <div className="text-[11px] text-slate-500 truncate">
              {organization?.name && !organization.name.toLowerCase().includes('ai academy')
                ? organization.name
                : 'Automated Reporting & ML'}
            </div>
          </div>
        </div>
        {navContent}
        <div className="p-3 border-t border-slate-200 bg-slate-50/70">
          <div className="flex items-center justify-between gap-2 px-2 py-1.5">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-navy truncate">{user?.full_name}</div>
              <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              aria-label="Sign out"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-navy"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-navy/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-surface h-full flex flex-col border-r border-slate-200 shadow-elevated">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-navy text-white flex items-center justify-center">
                  <BarChart3 className="w-4 h-4" aria-hidden="true" />
                </div>
                <span className="font-bold text-sm">ReportFlow</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-surface/90 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-navy truncate">{currentNav.label}</div>
              <div className="text-xs text-slate-500 hidden sm:block">
                Automated Reporting, Data Analytics &amp; Stakeholder Delivery
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald" />
              Active Workspace
            </span>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
