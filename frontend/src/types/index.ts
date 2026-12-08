export interface UserProfile {
  id: string;
  organization_id: string;
  full_name: string;
  email: string;
  role: 'admin' | 'analyst' | 'viewer';
  created_at?: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  industry: string;
  settings: Record<string, any>;
}

export interface ColumnSchema {
  name: string;
  type: 'numeric' | 'categorical' | 'text';
  null_count: number;
  unique_count: number;
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  std?: number;
  top_values?: Record<string, number>;
}

export interface Dataset {
  id: string;
  organization_id: string;
  name: string;
  description?: string;
  sector: string;
  source_type: string;
  file_name?: string;
  row_count: number;
  column_count: number;
  columns_schema: ColumnSchema[];
  profile_summary: Record<string, any>;
  data_quality_score: number;
  is_active_workspace: boolean;
  created_at: string;
}

export interface KPIItem {
  label: string;
  value: string | number;
  subtext: string;
  tone: 'positive' | 'warning' | 'critical' | 'neutral';
}

export interface ReportRecord {
  id: string;
  dataset_id?: string;
  template_id?: string;
  customer_id?: string;
  title: string;
  report_type: string;
  format: 'pdf' | 'docx' | 'excel' | 'csv';
  status: string;
  config: Record<string, any>;
  calculated_metrics: {
    kpis?: KPIItem[];
    charts?: Record<string, any[]>;
    highlights?: string[];
    summary_stats?: Record<string, Record<string, number>>;
    grouped_summary?: Record<string, any>[];
    top_performers?: Record<string, any>[];
    at_risk_records?: Record<string, any>[];
    preview_rows?: Record<string, any>[];
  };
  ai_summary: {
    summary?: string;
    key_findings?: string[];
    engine_mode?: 'llm' | 'rule_based';
    model_name?: string;
  };
  row_count: number;
  generated_at: string;
}

export interface ScheduleRecord {
  id: string;
  dataset_id: string;
  template_id?: string;
  name: string;
  report_title: string;
  report_type: string;
  format: 'pdf' | 'docx' | 'excel' | 'csv';
  frequency: 'daily' | 'weekly' | 'monthly';
  run_time: string;
  day_of_week?: string;
  day_of_month?: number;
  recipients: string[];
  include_ai_summary: boolean;
  is_active: boolean;
  last_run_at?: string;
  next_run_at?: string;
  last_status?: string;
}

export interface EmailLogRecord {
  id: string;
  report_id?: string;
  schedule_id?: string;
  sent_to: string;
  subject: string;
  body_preview?: string;
  attachment_format: string;
  status: 'Sent' | 'Failed' | 'Pending' | 'Simulated';
  provider: string;
  provider_message_id?: string;
  error_message?: string;
  retry_count: number;
  sent_at: string;
}

export interface TemplateRecord {
  id: string;
  name: string;
  description?: string;
  sector: string;
  report_type: string;
  default_format: 'pdf' | 'docx' | 'excel' | 'csv';
  config: Record<string, any>;
  is_system: boolean;
  created_at: string;
}

export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  phone_number?: string;
  department?: string;
  role_title?: string;
  is_active: boolean;
  created_at: string;
}

export interface ActivityLogRecord {
  id: string;
  user_email?: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  level: 'info' | 'success' | 'warning' | 'error';
  details: Record<string, any>;
  created_at: string;
}
