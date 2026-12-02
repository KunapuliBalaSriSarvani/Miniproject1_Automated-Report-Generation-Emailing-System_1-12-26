import type { Dataset } from '@/types';

export interface SectorReportPreset {
  label: string;
  prompt: string;
  report_type: string;
  format: 'pdf' | 'excel' | 'csv';
  group_by?: string;
  metrics: string[];
  filters?: Record<string, any>;
}

const ASK_QUESTIONS_BY_SECTOR: Record<string, string[]> = {
  education: [
    'Which students are at risk and why?',
    'Who are the top performers by internship readiness from cohort B?',
    'What is our lowest average skill gap across cohorts?',
    'Compare performance across tracks',
    'Give me a statistical average summary of all metrics',
  ],
  inventory: [
    'Which SKUs are critical low or need reorder?',
    'Compare stock on hand and demand across warehouses',
    'Which suppliers have the highest defect rate?',
    'What are the top SKUs by monthly demand?',
    'Give me a statistical average summary of all metrics',
  ],
  sales: [
    'Compare revenue and profit margin across regions',
    'Who are the top performers by revenue?',
    'Which deals have the highest discount or lowest margin?',
    'Compare performance across products',
    'Give me a statistical average summary of all metrics',
  ],
  finance: [
    'Which departments are flagged overbudget or have high variance?',
    'Compare budget vs actual spend across departments',
    'Which months had the highest actual spend?',
    'What is our average revenue attributed by department?',
    'Give me a statistical average summary of all metrics',
  ],
  operations: [
    'Which tickets missed SLA target or breached resolution hours?',
    'Compare resolution hours and CSAT score across teams',
    'Which priority level has the highest response time?',
    'Who or which team has the highest CSAT score?',
    'Give me a statistical average summary of all metrics',
  ],
};

const REPORT_PRESETS_BY_SECTOR: Record<string, SectorReportPreset[]> = {
  education: [
    {
      label: 'Cohort & Track Readiness Review',
      prompt: 'Generate a PDF performance report comparing tracks on attendance, technical skill, project score, and internship readiness',
      report_type: 'performance',
      format: 'pdf',
      group_by: 'track',
      metrics: ['attendance_pct', 'technical_skill_score', 'project_score', 'internship_readiness_score'],
    },
    {
      label: 'At-Risk Student Intervention Brief',
      prompt: 'Create an Excel intervention report for at risk students grouped by cohort with attendance and assignment completion',
      report_type: 'intervention',
      format: 'excel',
      group_by: 'cohort',
      metrics: ['attendance_pct', 'assignment_completion_pct', 'internship_readiness_score', 'improvement_delta'],
      filters: { risk_status: { op: 'in', value: ['At Risk', 'Watchlist'] } },
    },
    {
      label: 'Cohort B Placement Shortlist',
      prompt: 'Create a PDF executive report for Cohort B ranking python, sql ml, communication, and internship readiness',
      report_type: 'executive',
      format: 'pdf',
      group_by: 'track',
      metrics: ['python_score', 'sql_ml_score', 'communication_score', 'internship_readiness_score'],
      filters: { cohort: { op: 'eq', value: 'Cohort-B (Summer)' } },
    },
    {
      label: 'Skill-Gap & Competency Audit',
      prompt: 'Generate an audit report grouped by readiness_tier tracking python, sql ml, initiative, and communication scores',
      report_type: 'audit',
      format: 'pdf',
      group_by: 'readiness_tier',
      metrics: ['python_score', 'sql_ml_score', 'initiative_score', 'communication_score'],
    },
  ],
  inventory: [
    {
      label: 'Critical Stockout & Reorder Alert',
      prompt: 'Create a PDF intervention report for critical low SKUs grouped by warehouse with stock on hand, reorder point, and lead time',
      report_type: 'intervention',
      format: 'pdf',
      group_by: 'warehouse',
      metrics: ['stock_on_hand', 'reorder_point', 'monthly_demand', 'lead_time_days'],
      filters: { stock_status: { op: 'in', value: ['Critical Low', 'Reorder Needed'] } },
    },
    {
      label: 'Supplier Defect & Lead-Time Audit',
      prompt: 'Create an Excel audit report grouped by supplier comparing defect rate, lead time days, and unit cost',
      report_type: 'audit',
      format: 'excel',
      group_by: 'supplier',
      metrics: ['defect_rate_pct', 'lead_time_days', 'unit_cost_usd', 'stock_on_hand'],
    },
    {
      label: 'Warehouse Demand vs Stock Balance',
      prompt: 'Generate a PDF performance report grouped by warehouse comparing stock on hand and monthly demand',
      report_type: 'performance',
      format: 'pdf',
      group_by: 'warehouse',
      metrics: ['stock_on_hand', 'monthly_demand', 'reorder_point'],
    },
    {
      label: 'Category Capital Exposure Summary',
      prompt: 'Create an executive PDF report grouped by category tracking unit cost, stock on hand, and monthly demand',
      report_type: 'executive',
      format: 'pdf',
      group_by: 'category',
      metrics: ['unit_cost_usd', 'stock_on_hand', 'monthly_demand'],
    },
  ],
  sales: [
    {
      label: 'Regional Revenue & Margin Executive Brief',
      prompt: 'Create an executive PDF report grouped by region tracking revenue, profit margin, and discount pct',
      report_type: 'executive',
      format: 'pdf',
      group_by: 'region',
      metrics: ['revenue_usd', 'profit_margin_pct', 'discount_pct', 'units_sold'],
    },
    {
      label: 'Sales Rep Leaderboard & Deal Volume',
      prompt: 'Generate an Excel performance report grouped by sales_rep comparing revenue, units sold, and profit margin',
      report_type: 'performance',
      format: 'excel',
      group_by: 'sales_rep',
      metrics: ['revenue_usd', 'units_sold', 'profit_margin_pct'],
    },
    {
      label: 'Product Mix & Pricing Discount Audit',
      prompt: 'Create an audit PDF report grouped by product analyzing unit price, discount pct, and profit margin',
      report_type: 'audit',
      format: 'pdf',
      group_by: 'product',
      metrics: ['unit_price_usd', 'discount_pct', 'profit_margin_pct', 'revenue_usd'],
    },
    {
      label: 'At-Risk & Lost Pipeline Review',
      prompt: 'Create an intervention report grouped by region for negotiation or closed lost deals',
      report_type: 'intervention',
      format: 'pdf',
      group_by: 'region',
      metrics: ['revenue_usd', 'discount_pct', 'profit_margin_pct'],
    },
  ],
  finance: [
    {
      label: 'Overbudget Variance Intervention Report',
      prompt: 'Create a PDF intervention report for flagged overbudget entries grouped by department tracking budget, actual spend, and variance pct',
      report_type: 'intervention',
      format: 'pdf',
      group_by: 'department',
      metrics: ['budget_usd', 'actual_spend_usd', 'variance_usd', 'variance_pct'],
      filters: { approval_status: { op: 'eq', value: 'Flagged Overbudget' } },
    },
    {
      label: 'Department Spend & ROI Summary',
      prompt: 'Generate an executive Excel report grouped by department comparing actual spend, budget, and revenue attributed',
      report_type: 'executive',
      format: 'excel',
      group_by: 'department',
      metrics: ['budget_usd', 'actual_spend_usd', 'revenue_attributed_usd'],
    },
    {
      label: 'Monthly Cashflow Trend & Variance',
      prompt: 'Create a PDF performance report grouped by month tracking actual spend, variance usd, and variance pct',
      report_type: 'performance',
      format: 'pdf',
      group_by: 'month',
      metrics: ['budget_usd', 'actual_spend_usd', 'variance_usd', 'variance_pct'],
    },
    {
      label: 'Cost Center Compliance Audit',
      prompt: 'Create an audit report grouped by cost_center analyzing variance pct and actual spend',
      report_type: 'audit',
      format: 'excel',
      group_by: 'cost_center',
      metrics: ['budget_usd', 'actual_spend_usd', 'variance_pct'],
    },
  ],
  operations: [
    {
      label: 'SLA Breach & Escalation Action Report',
      prompt: 'Create a PDF intervention report for missed SLA tickets grouped by team tracking response time, resolution hours, and csat score',
      report_type: 'intervention',
      format: 'pdf',
      group_by: 'team',
      metrics: ['response_time_mins', 'resolution_hours', 'sla_target_hours', 'csat_score'],
      filters: { sla_met: { op: 'eq', value: 'No' } },
    },
    {
      label: 'Team Throughput & CSAT Scorecard',
      prompt: 'Generate an executive PDF report grouped by team comparing resolution hours and csat score',
      report_type: 'executive',
      format: 'pdf',
      group_by: 'team',
      metrics: ['response_time_mins', 'resolution_hours', 'csat_score'],
    },
    {
      label: 'Priority-Level Response Audit',
      prompt: 'Create an Excel audit report grouped by priority analyzing response time, resolution hours, and SLA target',
      report_type: 'audit',
      format: 'excel',
      group_by: 'priority',
      metrics: ['response_time_mins', 'resolution_hours', 'sla_target_hours'],
    },
    {
      label: 'Regional Operations SLA Digest',
      prompt: 'Generate a PDF performance report grouped by region tracking resolution hours and csat score',
      report_type: 'performance',
      format: 'pdf',
      group_by: 'region',
      metrics: ['resolution_hours', 'csat_score', 'response_time_mins'],
    },
  ],
};

export function getAskQuestionsForDataset(dataset?: Dataset | null): string[] {
  if (!dataset) return ASK_QUESTIONS_BY_SECTOR.education;
  if (ASK_QUESTIONS_BY_SECTOR[dataset.sector]) {
    return ASK_QUESTIONS_BY_SECTOR[dataset.sector];
  }
  const numCols = dataset.columns_schema.filter((c) => c.type === 'numeric').map((c) => c.name);
  const catCols = dataset.columns_schema
    .filter((c) => c.type === 'categorical' && !c.name.toLowerCase().includes('id') && !c.name.toLowerCase().includes('name'))
    .map((c) => c.name);
  const q: string[] = [];
  if (numCols[0]) q.push(`Who are the top performers by ${numCols[0].replace(/_/g, ' ')}?`);
  if (catCols[0]) q.push(`Compare metrics across ${catCols[0].replace(/_/g, ' ')}`);
  if (numCols[1]) q.push(`Which records have the lowest ${numCols[1].replace(/_/g, ' ')}?`);
  q.push('Give me a statistical average summary of all metrics');
  return q;
}

export function getReportPresetsForDataset(dataset?: Dataset | null): SectorReportPreset[] {
  if (!dataset) return [];
  if (REPORT_PRESETS_BY_SECTOR[dataset.sector]) {
    return REPORT_PRESETS_BY_SECTOR[dataset.sector];
  }
  const numCols = dataset.columns_schema.filter((c) => c.type === 'numeric').map((c) => c.name);
  const catCols = dataset.columns_schema
    .filter((c) => c.type === 'categorical' && !c.name.toLowerCase().includes('id') && !c.name.toLowerCase().includes('name'))
    .map((c) => c.name);
  const g1 = catCols[0];
  const g2 = catCols[1] || catCols[0];
  return [
    {
      label: `${dataset.name} Executive Summary`,
      prompt: `Create an executive PDF report${g1 ? ` grouped by ${g1}` : ''} tracking ${numCols.slice(0, 3).join(', ')}`,
      report_type: 'executive',
      format: 'pdf',
      group_by: g1,
      metrics: numCols.slice(0, 4),
    },
    {
      label: `${dataset.name} Detailed Workbook`,
      prompt: `Generate an Excel audit report${g2 ? ` grouped by ${g2}` : ''} across all numeric metrics`,
      report_type: 'audit',
      format: 'excel',
      group_by: g2,
      metrics: numCols.slice(0, 5),
    },
  ];
}

export function buildDefaultReportTitle(dataset: Dataset, reportType: string, groupBy?: string): string {
  const baseName = dataset.name.split('(')[0].trim();
  const typeLabel: Record<string, string> = {
    performance: 'Performance Report',
    intervention: 'Risk & Intervention Alert',
    executive: 'Executive Briefing',
    audit: 'Data & Metric Audit',
    sales: 'Sales & Margin Report',
    finance: 'Budget & Variance Report',
    operations: 'Operations & SLA Report',
    inventory: 'Inventory Health Report',
  };
  const suffix = typeLabel[reportType] || 'Analytics Report';
  return groupBy ? `${baseName} — ${suffix} (by ${groupBy.replace(/_/g, ' ')})` : `${baseName} — ${suffix}`;
}
