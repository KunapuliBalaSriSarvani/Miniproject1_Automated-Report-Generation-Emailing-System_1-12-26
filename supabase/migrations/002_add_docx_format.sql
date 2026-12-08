-- Expand format CHECK constraints to allow Word (.docx) reports, templates, and schedules
ALTER TABLE public.templates DROP CONSTRAINT IF EXISTS templates_default_format_check;
ALTER TABLE public.templates
    ADD CONSTRAINT templates_default_format_check CHECK (default_format IN ('pdf', 'docx', 'excel', 'csv'));

ALTER TABLE public.reports DROP CONSTRAINT IF EXISTS reports_format_check;
ALTER TABLE public.reports
    ADD CONSTRAINT reports_format_check CHECK (format IN ('pdf', 'docx', 'excel', 'csv'));

ALTER TABLE public.schedules DROP CONSTRAINT IF EXISTS schedules_format_check;
ALTER TABLE public.schedules
    ADD CONSTRAINT schedules_format_check CHECK (format IN ('pdf', 'docx', 'excel', 'csv'));
