import { type HealthcareProvider } from '../types/healthcare';

export type ReportStatus = 'pending_review' | 'in_review' | 'resolved' | 'dismissed';

export interface ProviderReport {
  id: string;
  providerId: string;
  providerName: string;
  sourceLabel: string;
  reason: string;
  note: string;
  createdAt: string;
  updatedAt?: string;
  status: ReportStatus;
  adminNote?: string;
  ownerId?: string;
  reporterName?: string;
  isCloudSynced?: boolean;
}

const REPORTS_KEY = 'carenear_provider_reports';

export function loadProviderReports(): ProviderReport[] {
  try {
    const raw = localStorage.getItem(REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ProviderReport[]) : [];
  } catch {
    return [];
  }
}

export function saveProviderReports(reports: ProviderReport[]): void {
  try {
    localStorage.setItem(REPORTS_KEY, JSON.stringify(reports.slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
}

export function createProviderReport(
  provider: HealthcareProvider,
  reason: string,
  note: string
): ProviderReport {
  const shortId = Math.random().toString(36).slice(2, 8).toUpperCase();
  return {
    id: `CN-${shortId}`,
    providerId: provider.id,
    providerName: provider.name,
    sourceLabel: provider.sourceLabel,
    reason: reason.trim().slice(0, 80),
    note: note.trim().slice(0, 400),
    createdAt: new Date().toISOString(),
    status: 'pending_review',
    adminNote: '',
  };
}
