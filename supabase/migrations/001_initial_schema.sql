-- ============================================================================
-- ReportFlow: Supabase PostgreSQL Schema & Row Level Security (RLS)
-- ============================================================================
-- Preserves and extends the original Automated Report Generation & Emailing
-- System relational model (Customers, Reports, EmailLog) into a multi-tenant,
-- organization-scoped SaaS schema.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Organizations
CREATE TABLE IF NOT EXISTS public.organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    industry TEXT NOT NULL DEFAULT 'education',
    settings JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. User Profiles (linked to Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'analyst', 'viewer')),
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Customers / Stakeholders (from original ER diagram: CustomerID, Name, Email, PhoneNumber, CreatedAt)
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone_number TEXT,
    department TEXT,
    role_title TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Datasets (Uploaded CSV/Excel, Sample Sector Datasets, or External DB Connectors)
CREATE TABLE IF NOT EXISTS public.datasets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    created_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    description TEXT,
    sector TEXT NOT NULL DEFAULT 'general',
    source_type TEXT NOT NULL DEFAULT 'csv' CHECK (source_type IN ('csv', 'excel', 'database', 'sample')),
    file_name TEXT,
    row_count INTEGER NOT NULL DEFAULT 0,
    column_count INTEGER NOT NULL DEFAULT 0,
    columns_schema JSONB NOT NULL DEFAULT '[]'::jsonb,
    profile_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    data_quality_score NUMERIC(5,2) NOT NULL DEFAULT 100.00,
    rows_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active_workspace BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Report Templates (Reusable report blueprints)
CREATE TABLE IF NOT EXISTS public.templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    created_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    description TEXT,
    sector TEXT NOT NULL DEFAULT 'general',
    report_type TEXT NOT NULL DEFAULT 'executive',
    default_format TEXT NOT NULL DEFAULT 'pdf' CHECK (default_format IN ('pdf', 'docx', 'excel', 'csv')),
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Reports (from original ER diagram: ReportID, CustomerID, Date, Type, Title, Format + SaaS fields)
CREATE TABLE IF NOT EXISTS public.reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    dataset_id UUID REFERENCES public.datasets(id) ON DELETE SET NULL,
    template_id UUID REFERENCES public.templates(id) ON DELETE SET NULL,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    created_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    report_type TEXT NOT NULL DEFAULT 'performance',
    format TEXT NOT NULL DEFAULT 'pdf' CHECK (format IN ('pdf', 'docx', 'excel', 'csv')),
    status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'generating', 'completed', 'failed')),
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    calculated_metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
    ai_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    row_count INTEGER NOT NULL DEFAULT 0,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Schedules (Daily, Weekly, Monthly automated reporting)
CREATE TABLE IF NOT EXISTS public.schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    dataset_id UUID REFERENCES public.datasets(id) ON DELETE CASCADE,
    template_id UUID REFERENCES public.templates(id) ON DELETE SET NULL,
    created_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    report_title TEXT NOT NULL,
    report_type TEXT NOT NULL DEFAULT 'performance',
    format TEXT NOT NULL DEFAULT 'pdf' CHECK (format IN ('pdf', 'docx', 'excel', 'csv')),
    frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
    run_time TEXT NOT NULL DEFAULT '08:00',
    day_of_week TEXT DEFAULT 'monday',
    day_of_month INTEGER DEFAULT 1,
    recipients JSONB NOT NULL DEFAULT '[]'::jsonb,
    include_ai_summary BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_run_at TIMESTAMPTZ,
    next_run_at TIMESTAMPTZ,
    last_status TEXT DEFAULT 'scheduled',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Email Logs (from original ER diagram: EmailID, ReportID, SentTo, Status, SentAt + retry/provider tracking)
CREATE TABLE IF NOT EXISTS public.email_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    report_id UUID REFERENCES public.reports(id) ON DELETE SET NULL,
    schedule_id UUID REFERENCES public.schedules(id) ON DELETE SET NULL,
    sent_to TEXT NOT NULL,
    subject TEXT NOT NULL,
    body_preview TEXT,
    attachment_format TEXT DEFAULT 'pdf',
    status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Sent', 'Failed', 'Pending', 'Simulated')),
    provider TEXT NOT NULL DEFAULT 'resend',
    provider_message_id TEXT,
    error_message TEXT,
    retry_count INTEGER NOT NULL DEFAULT 0,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. AI Insights (Persisted AI findings, anomalies, recommendations, Q&A history)
CREATE TABLE IF NOT EXISTS public.ai_insights (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    dataset_id UUID REFERENCES public.datasets(id) ON DELETE CASCADE,
    report_id UUID REFERENCES public.reports(id) ON DELETE SET NULL,
    insight_type TEXT NOT NULL CHECK (insight_type IN (
        'executive_summary', 'anomaly', 'recommendation', 'data_quality',
        'chart_recommendation', 'comparison', 'industry_analytics', 'ask_data'
    )),
    title TEXT NOT NULL,
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    engine_mode TEXT NOT NULL DEFAULT 'rule_based' CHECK (engine_mode IN ('llm', 'rule_based')),
    model_name TEXT,
    severity TEXT DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical', 'positive')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Activity & Audit Logs (Error logging & system activity tracking)
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    user_email TEXT,
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id TEXT,
    level TEXT NOT NULL DEFAULT 'info' CHECK (level IN ('info', 'success', 'warning', 'error')),
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_customers_org ON public.customers(organization_id);
CREATE INDEX IF NOT EXISTS idx_datasets_org ON public.datasets(organization_id);
CREATE INDEX IF NOT EXISTS idx_reports_org_date ON public.reports(organization_id, generated_at DESC);
CREATE INDEX IF NOT EXISTS idx_schedules_org_active ON public.schedules(organization_id, is_active);
CREATE INDEX IF NOT EXISTS idx_email_logs_org_sent ON public.email_logs(organization_id, sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_insights_org_dataset ON public.ai_insights(organization_id, dataset_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_org_created ON public.activity_logs(organization_id, created_at DESC);

-- ============================================================================
-- Row Level Security (RLS) Policies
-- ============================================================================
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.datasets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to look up the authenticated user's organization_id
CREATE OR REPLACE FUNCTION public.get_user_organization_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
    SELECT organization_id FROM public.user_profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- Policies per table (scoped to user's organization)
CREATE POLICY "org_select_own" ON public.organizations
    FOR SELECT USING (id = public.get_user_organization_id());

CREATE POLICY "profile_select_org" ON public.user_profiles
    FOR SELECT USING (organization_id = public.get_user_organization_id());

CREATE POLICY "profile_update_own" ON public.user_profiles
    FOR UPDATE USING (id = auth.uid());

CREATE POLICY "customers_org_all" ON public.customers
    FOR ALL USING (organization_id = public.get_user_organization_id())
    WITH CHECK (organization_id = public.get_user_organization_id());

CREATE POLICY "datasets_org_all" ON public.datasets
    FOR ALL USING (organization_id = public.get_user_organization_id())
    WITH CHECK (organization_id = public.get_user_organization_id());

CREATE POLICY "templates_org_all" ON public.templates
    FOR ALL USING (organization_id = public.get_user_organization_id() OR is_system = TRUE)
    WITH CHECK (organization_id = public.get_user_organization_id());

CREATE POLICY "reports_org_all" ON public.reports
    FOR ALL USING (organization_id = public.get_user_organization_id())
    WITH CHECK (organization_id = public.get_user_organization_id());

CREATE POLICY "schedules_org_all" ON public.schedules
    FOR ALL USING (organization_id = public.get_user_organization_id())
    WITH CHECK (organization_id = public.get_user_organization_id());

CREATE POLICY "email_logs_org_all" ON public.email_logs
    FOR ALL USING (organization_id = public.get_user_organization_id())
    WITH CHECK (organization_id = public.get_user_organization_id());

CREATE POLICY "ai_insights_org_all" ON public.ai_insights
    FOR ALL USING (organization_id = public.get_user_organization_id())
    WITH CHECK (organization_id = public.get_user_organization_id());

CREATE POLICY "activity_logs_org_all" ON public.activity_logs
    FOR ALL USING (organization_id = public.get_user_organization_id())
    WITH CHECK (organization_id = public.get_user_organization_id());
