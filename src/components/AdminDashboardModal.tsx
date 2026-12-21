import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteCloudReport,
  loadAllAdminReports,
  updateAdminReport,
} from '../utils/cloudSync';
import { type ProviderReport, type ReportStatus } from '../utils/reports';

interface AdminDashboardModalProps {
  open: boolean;
  isAdmin: boolean;
  onClose: () => void;
  onReportsChanged?: () => void;
}

const STATUS_OPTIONS: { id: ReportStatus; label: string }[] = [
  { id: 'pending_review', label: 'Pending Review' },
  { id: 'in_review', label: 'In Review' },
  { id: 'resolved', label: 'Resolved' },
  { id: 'dismissed', label: 'Dismissed' },
];

const STATUS_STYLE: Record<ReportStatus, string> = {
  pending_review: 'bg-amber-50 text-amber-900 border-amber-200',
  in_review: 'bg-sky-50 text-sky-900 border-sky-200',
  resolved: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  dismissed: 'bg-slate-100 text-slate-700 border-slate-200',
};

const STATUS_LABEL: Record<ReportStatus, string> = {
  pending_review: 'Pending',
  in_review: 'In Review',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
};

export function AdminDashboardModal({
  open,
  isAdmin,
  onClose,
  onReportsChanged,
}: AdminDashboardModalProps) {
  const [reports, setReports] = useState<ProviderReport[]>([]);
  const [filter, setFilter] = useState<'all' | ReportStatus>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<Record<string, ReportStatus>>({});
  const [draftNote, setDraftNote] = useState<Record<string, string>>({});

  const fetchReports = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const items = await loadAllAdminReports();
      setReports(items);
      const nextStatus: Record<string, ReportStatus> = {};
      const nextNote: Record<string, string> = {};
      items.forEach((item) => {
        nextStatus[item.id] = item.status;
        nextNote[item.id] = item.adminNote ?? '';
      });
      setDraftStatus(nextStatus);
      setDraftNote(nextNote);
    } catch {
      setError('Unable to load reports from Firestore. Check your admin access and try again.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (open && isAdmin) {
      void fetchReports();
    }
  }, [open, isAdmin, fetchReports]);

  if (!open || !isAdmin) return null;

  const filtered =
    filter === 'all' ? reports : reports.filter((r) => r.status === filter);

  const countByStatus = (status: ReportStatus) =>
    reports.filter((r) => r.status === status).length;

  const handleSave = async (report: ProviderReport) => {
    setBusyId(report.id);
    setSavedId(null);
    setError(null);
    const nextStatus = draftStatus[report.id] ?? report.status;
    const nextNote = draftNote[report.id] ?? '';
    try {
      await updateAdminReport(report.id, nextStatus, nextNote);
      setReports((prev) =>
        prev.map((item) =>
          item.id === report.id
            ? {
                ...item,
                status: nextStatus,
                adminNote: nextNote.trim().slice(0, 400),
                updatedAt: new Date().toISOString(),
              }
            : item
        )
      );
      setSavedId(report.id);
      onReportsChanged?.();
    } catch {
      setError(`Could not update report ${report.id}.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (reportId: string) => {
    setBusyId(reportId);
    setError(null);
    try {
      await deleteCloudReport(reportId);
      setReports((prev) => prev.filter((item) => item.id !== reportId));
      onReportsChanged?.();
    } catch {
      setError(`Could not delete report ${reportId}.`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-dashboard-title"
      className="fixed inset-0 z-[55] flex items-center justify-center bg-[#1B2421]/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-[#FBF9F5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E1D6] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#1B2421] text-[#EEF4FD]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="admin-dashboard-title"
                className="font-display text-[1.2rem] font-semibold text-[#1B2421]"
              >
                Admin Review Dashboard
              </h2>
              <p className="text-[12px] text-[#757F7A]">
                Review and resolve community listing correction reports across Tamil Nadu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                void fetchReports();
              }}
              disabled={loading}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#D8D1C2] bg-white px-3.5 text-xs font-semibold text-[#1B2421] hover:border-[#175CD3] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin dashboard"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E6E1D6] text-[#1B2421] hover:bg-[#EEF4FD] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Summary strip + filters */}
        <div className="border-b border-[#E6E1D6] bg-white px-6 py-3.5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-[#E2ECE9] bg-[#FBF9F5] px-4 py-2.5">
              <p className="text-[11px] font-medium text-[#757F7A]">Total Reports</p>
              <p className="font-mono text-xl font-semibold text-[#1B2421] tabular-nums">
                {reports.length}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5">
              <p className="text-[11px] font-medium text-amber-800">Pending</p>
              <p className="font-mono text-xl font-semibold text-amber-950 tabular-nums">
                {countByStatus('pending_review')}
              </p>
            </div>
            <div className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5">
              <p className="text-[11px] font-medium text-sky-800">In Review</p>
              <p className="font-mono text-xl font-semibold text-sky-950 tabular-nums">
                {countByStatus('in_review')}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5">
              <p className="text-[11px] font-medium text-emerald-800">Resolved</p>
              <p className="font-mono text-xl font-semibold text-emerald-950 tabular-nums">
                {countByStatus('resolved')}
              </p>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {([{ id: 'all', label: 'All' }, ...STATUS_OPTIONS] as const).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1B2421] text-white'
                      : 'border border-[#E6E1D6] bg-white text-[#55605B] hover:text-[#1B2421]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Reports list */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] font-medium text-[#991B1B]"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E6E1D6] bg-white py-14 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#175CD3]" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-[#55605B]">
                Loading submitted reports...
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-[#E6E1D6] bg-white py-14 text-center">
              <p className="font-display text-[1.05rem] font-semibold text-[#1B2421]">
                No reports in this view
              </p>
              <p className="mt-1 text-sm text-[#757F7A]">
                Submitted provider correction reports will appear here for review.
              </p>
            </div>
          ) : (
            filtered.map((report) => {
              const busy = busyId === report.id;
              const currentStatus = draftStatus[report.id] ?? report.status;
              const currentNote = draftNote[report.id] ?? '';
              return (
                <article
                  key={report.id}
                  className="rounded-2xl border border-[#E6E1D6] bg-white p-5 shadow-[0_2px_10px_rgba(11,43,43,0.03)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-[1.05rem] font-semibold text-[#1B2421]">
                          {report.providerName}
                        </h3>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            STATUS_STYLE[report.status]
                          }`}
                        >
                          {STATUS_LABEL[report.status]}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] text-[#757F7A]">
                        Ref <span className="font-mono text-[#1B2421]">{report.id}</span> ·{' '}
                        {report.sourceLabel} · Submitted by{' '}
                        {report.reporterName || 'CareNear User'} ·{' '}
                        {new Date(report.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        void handleDelete(report.id);
                      }}
                      aria-label={`Delete report ${report.id}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] text-[#757F7A] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C] disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 rounded-xl bg-[#FBF9F5] px-3.5 py-2.5 text-[13px] text-[#1B2421]">
                    <p className="font-semibold">{report.reason}</p>
                    {report.note && (
                      <p className="mt-1 text-[#55605B]">{report.note}</p>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <label
                        htmlFor={`status-${report.id}`}
                        className="block text-[11px] font-semibold uppercase tracking-wide text-[#757F7A]"
                      >
                        Triage Status
                      </label>
                      <select
                        id={`status-${report.id}`}
                        value={currentStatus}
                        onChange={(e) =>
                          setDraftStatus((prev) => ({
                            ...prev,
                            [report.id]: e.target.value as ReportStatus,
                          }))
                        }
                        className="mt-1 h-10 w-full rounded-xl border border-[#D8D1C2] bg-white px-3 text-xs font-medium text-[#1B2421]"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-8">
                      <label
                        htmlFor={`note-${report.id}`}
                        className="block text-[11px] font-semibold uppercase tracking-wide text-[#757F7A]"
                      >
                        Admin Resolution Note (Optional)
                      </label>
                      <input
                        id={`note-${report.id}`}
                        type="text"
                        maxLength={400}
                        value={currentNote}
                        onChange={(e) =>
                          setDraftNote((prev) => ({
                            ...prev,
                            [report.id]: e.target.value,
                          }))
                        }
                        placeholder="Add verification note visible to the reporter..."
                        className="mt-1 h-10 w-full rounded-xl border border-[#D8D1C2] bg-white px-3 text-xs text-[#1B2421] placeholder:text-[#757F7A] focus:border-[#175CD3] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-end gap-3">
                    {savedId === report.id && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Saved
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        void handleSave(report);
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#175CD3] px-5 text-xs font-semibold text-white hover:bg-[#1248A8] disabled:opacity-60 cursor-pointer"
                    >
                      {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                      Save Update
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
