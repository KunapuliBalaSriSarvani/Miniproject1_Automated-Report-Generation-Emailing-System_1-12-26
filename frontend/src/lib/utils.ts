import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatSectorLabel(sector?: string): string {
  const map: Record<string, string> = {
    education: 'Education & Cohort Ops',
    sales: 'Sales & Revenue',
    finance: 'Finance & Budget',
    inventory: 'Inventory & Supply',
    operations: 'Operations & SLA',
    general: 'General Analytics',
  };
  return map[sector || 'general'] || (sector || 'General');
}
