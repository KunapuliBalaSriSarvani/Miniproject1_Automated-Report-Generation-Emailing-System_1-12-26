import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ToastProvider } from '@/components/ui/ToastContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ActivityLogsPage } from '@/pages/ActivityLogsPage';
import { AIInsightsPage } from '@/pages/AIInsightsPage';
import { AskYourDataPage } from '@/pages/AskYourDataPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { DataSourcesPage } from '@/pages/DataSourcesPage';
import { EmailDeliveryPage } from '@/pages/EmailDeliveryPage';
import { LoginPage } from '@/pages/LoginPage';
import { ReportBuilderPage } from '@/pages/ReportBuilderPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SchedulesPage } from '@/pages/SchedulesPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { TemplatesPage } from '@/pages/TemplatesPage';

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
