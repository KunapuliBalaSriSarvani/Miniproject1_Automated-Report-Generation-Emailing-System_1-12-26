import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Skeleton } from '@/components/ui/Primitives';
import { ToastProvider } from '@/components/ui/ToastContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { LoginPage } from '@/pages/LoginPage';

const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const DataSourcesPage = lazy(() => import('@/pages/DataSourcesPage').then((m) => ({ default: m.DataSourcesPage })));
const ReportsPage = lazy(() => import('@/pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const ReportBuilderPage = lazy(() => import('@/pages/ReportBuilderPage').then((m) => ({ default: m.ReportBuilderPage })));
const AIInsightsPage = lazy(() => import('@/pages/AIInsightsPage').then((m) => ({ default: m.AIInsightsPage })));
const AskYourDataPage = lazy(() => import('@/pages/AskYourDataPage').then((m) => ({ default: m.AskYourDataPage })));
const SchedulesPage = lazy(() => import('@/pages/SchedulesPage').then((m) => ({ default: m.SchedulesPage })));
const EmailDeliveryPage = lazy(() => import('@/pages/EmailDeliveryPage').then((m) => ({ default: m.EmailDeliveryPage })));
const TemplatesPage = lazy(() => import('@/pages/TemplatesPage').then((m) => ({ default: m.TemplatesPage })));
const ActivityLogsPage = lazy(() => import('@/pages/ActivityLogsPage').then((m) => ({ default: m.ActivityLogsPage })));
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

function PageFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

function ProtectedRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas text-slate-600 text-sm">
        Loading ReportFlow workspace...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <AppShell>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/data-sources" element={<DataSourcesPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/report-builder" element={<ReportBuilderPage />} />
          <Route path="/ai-insights" element={<AIInsightsPage />} />
          <Route path="/ask-data" element={<AskYourDataPage />} />
          <Route path="/schedules" element={<SchedulesPage />} />
          <Route path="/email-delivery" element={<EmailDeliveryPage />} />
          <Route path="/templates" element={<TemplatesPage />} />
          <Route path="/activity-logs" element={<ActivityLogsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppShell>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/*" element={<ProtectedRoutes />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
