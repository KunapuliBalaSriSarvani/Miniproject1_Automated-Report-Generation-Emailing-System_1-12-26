-- ============================================================================
-- ReportFlow: Supabase Seed Data
-- ============================================================================
-- Run this AFTER 001_initial_schema.sql in Supabase SQL Editor.
-- Note: User profiles link to auth.users(id). Create a demo user via Supabase
-- Auth (or register via the ReportFlow UI), or use the backend seed endpoint.
-- ============================================================================

INSERT INTO public.organizations (id, name, slug, industry, settings)
VALUES (
    '11111111-1111-1111-1111-111111111111',
    'AI Academy & Enterprise Ops',
    'ai-academy-ops',
    'education',
    '{"brand_name": "ReportFlow", "default_sender": "reports@reportflow.app", "timezone": "Asia/Kolkata"}'::jsonb
)
ON CONFLICT (slug) DO NOTHING;

-- Customers / Stakeholders (Original PDF entity)
INSERT INTO public.customers (id, organization_id, name, email, phone_number, department, role_title)
VALUES
    ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111111', 'Karunakar Eede', 'karunakar.eede@aiacademy.edu', '+91-98480-11223', 'Academic Leadership', 'Program Guide & Director'),
    ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111111', 'Dr. Kavita Rao', 'kavita.rao@aiacademy.edu', '+91-98480-33445', 'Placement Cell', 'Head of Internships'),
    ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111111', 'Arvind Mehta', 'arvind.mehta@enterprise.io', '+91-98480-55667', 'Revenue Operations', 'VP of Sales'),
    ('22222222-2222-2222-2222-222222222204', '11111111-1111-1111-1111-111111111111', 'Meenakshi Iyer', 'meenakshi.iyer@enterprise.io', '+91-98480-77889', 'Finance & Risk', 'Financial Controller')
ON CONFLICT (id) DO NOTHING;

-- Reusable System Templates
INSERT INTO public.templates (id, organization_id, name, description, sector, report_type, default_format, config, is_system)
VALUES
    (
        '33333333-3333-3333-3333-333333333301',
        '11111111-1111-1111-1111-111111111111',
        'AI Academy Cohort & Internship Readiness Brief',
        'Comprehensive cohort performance, at-risk student alerts, technical skill breakdown, and internship readiness tiers.',
        'education',
        'performance',
        'pdf',
        '{"metrics": ["attendance_pct", "assessment_avg", "technical_skill_score", "project_score", "internship_readiness_score"], "group_by": "cohort", "charts": ["bar", "pie", "scatter"], "include_ai_summary": true, "include_anomalies": true}'::jsonb,
        TRUE
    ),
    (
        '33333333-3333-3333-3333-333333333302',
        '11111111-1111-1111-1111-111111111111',
        'At-Risk Student Early Intervention Report',
        'Focused watchlist for students below 75% attendance or 65 readiness score with trainer recommendations.',
        'education',
        'intervention',
        'excel',
        '{"metrics": ["attendance_pct", "assignment_completion_pct", "internship_readiness_score", "improvement_delta"], "filter": {"column": "risk_status", "op": "in", "value": ["At Risk", "Watchlist"]}, "group_by": "track", "charts": ["bar"], "include_ai_summary": true}'::jsonb,
        TRUE
    ),
    (
        '33333333-3333-3333-3333-333333333303',
        '11111111-1111-1111-1111-111111111111',
        'Executive Revenue & Margin Summary',
        'Regional revenue, product mix, discount anomalies, and profit margin KPIs for leadership.',
        'sales',
        'sales',
        'pdf',
        '{"metrics": ["revenue_usd", "units_sold", "profit_margin_pct", "discount_pct"], "group_by": "region", "charts": ["bar", "line"], "include_ai_summary": true}'::jsonb,
        TRUE
    ),
    (
        '33333333-3333-3333-3333-333333333304',
        '11111111-1111-1111-1111-111111111111',
        'Department Budget Variance & Spend Audit',
        'Monthly actual vs budget variance analysis flagging overbudget departments.',
        'finance',
        'finance',
        'excel',
        '{"metrics": ["budget_usd", "actual_spend_usd", "variance_usd", "variance_pct"], "group_by": "department", "charts": ["bar"], "include_ai_summary": true}'::jsonb,
        TRUE
    ),
    (
        '33333333-3333-3333-3333-333333333305',
        '11111111-1111-1111-1111-111111111111',
        'Warehouse Stockout & Reorder Alert',
        'Inventory health across warehouses highlighting critical low SKUs and lead times.',
        'inventory',
        'inventory',
        'csv',
        '{"metrics": ["stock_on_hand", "reorder_point", "monthly_demand", "defect_rate_pct"], "group_by": "warehouse", "charts": ["bar", "pie"], "include_ai_summary": true}'::jsonb,
        TRUE
    ),
    (
        '33333333-3333-3333-3333-333333333306',
        '11111111-1111-1111-1111-111111111111',
        'Operations SLA & Escalation Digest',
        'Service desk SLA compliance rates, average resolution hours, and CSAT tracking.',
        'operations',
        'operations',
        'pdf',
        '{"metrics": ["response_time_mins", "resolution_hours", "csat_score"], "group_by": "team", "charts": ["bar", "line"], "include_ai_summary": true}'::jsonb,
        TRUE
    )
ON CONFLICT (id) DO NOTHING;
