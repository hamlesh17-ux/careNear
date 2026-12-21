import {
  Bookmark,
  Flag,
  LogIn,
  LogOut,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { type User } from 'firebase/auth';
import { type HealthcareProvider } from '../types/healthcare';
import { type ProviderReport, type ReportStatus } from '../utils/reports';

interface InfoModalProps {
  mode: null | 'auth-preview' | 'privacy' | 'terms';
  user: User | null;
  isAdmin: boolean;
  authBusy: boolean;
  authError: string | null;
  syncError?: string | null;
  favorites: string[];
  recentSearches: string[];
  reports?: ProviderReport[];
  extraProviders?: HealthcareProvider[];
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenAdmin?: () => void;
  onClearHistory: () => void;
  onClearReports?: () => void;
  onRunSearch: (query: string) => void;
  onSelectProvider: (provider: HealthcareProvider) => void;
}

const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  pending_review: 'Pending review',
  in_review: 'In review',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
};

export function InfoModal({
  mode,
  user,
  isAdmin,
  authBusy,
  authError,
  syncError = null,
  favorites,
  recentSearches,
  reports = [],
  extraProviders = [],
  onClose,
  onSignIn,
  onSignOut,
  onOpenAdmin,
  onClearHistory,
  onClearReports,
  onRunSearch,
  onSelectProvider,
}: InfoModalProps) {
  if (!mode) return null;

  const allKnown = extraProviders;
  const seenIds = new Set<string>();
  const savedProviders = allKnown.filter((p) => {
    if (!favorites.includes(p.id) || seenIds.has(p.id)) return false;
    seenIds.add(p.id);
    return true;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[55] flex items-center justify-center bg-[#1B2421]/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6E1D6] px-6 py-4">
          <h2 className="font-display text-[1.15rem] font-semibold text-[#1B2421]">
            {mode === 'auth-preview'
              ? 'Account, Saved & History'
              : mode === 'privacy'
              ? 'Privacy Policy'
              : 'Terms of Service'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#475569] hover:bg-[#F1F5F9] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6 text-sm text-[#55605B]">
          {mode === 'auth-preview' && (
            <>
              <div className="rounded-2xl border border-[#C7DAFA] bg-[#EEF4FD] p-4">
                {user ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1B2421] truncate">
                        {user.displayName || 'CareNear User'}
                      </p>
                      <p className="text-[12px] text-[#1248A8] truncate">
                        {user.email} · Synced with your account
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {isAdmin && onOpenAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenAdmin();
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#175CD3] px-4 text-xs font-semibold text-white hover:bg-[#1248A8] cursor-pointer"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Admin Review
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={onSignOut}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#8DBDB4] bg-white px-3.5 text-xs font-semibold text-[#1B2421] hover:border-[#175CD3] disabled:opacity-60 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <ShieldCheck
                        className="h-5 w-5 shrink-0 text-[#175CD3] mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-semibold text-[#1B2421]">
                          Sign in to sync across devices
                        </p>
                        <p className="mt-1 text-[13px] text-[#1248A8]">
                          Use your Google account to save favorites, search history, and track
                          provider correction reports securely.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={onSignIn}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#1B2421] px-5 text-sm font-semibold text-white hover:bg-[#175CD3] disabled:opacity-60 cursor-pointer"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      {authBusy ? 'Signing in...' : 'Continue with Google'}
                    </button>
                  </div>
                )}

                {authError && (
                  <p role="alert" className="mt-3 text-[12px] font-medium text-[#B91C1C]">
                    {authError}
                  </p>
                )}
                {syncError && (
                  <p role="alert" className="mt-2 text-[12px] font-medium text-amber-900">
                    {syncError}
                  </p>
                )}
              </div>

              <div>
                <h3 className="flex items-center gap-2 font-display text-[1.05rem] font-semibold text-[#1B2421]">
                  <Bookmark className="h-4 w-4 text-[#175CD3]" aria-hidden="true" />
                  Saved Healthcare ({savedProviders.length})
                </h3>
                {savedProviders.length === 0 ? (
                  <p className="mt-2 text-[13px] text-[#64748B]">
                    You haven&rsquo;t saved any healthcare providers yet.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-[#F1F5F9] rounded-2xl border border-[#E6E1D6]">
                    {savedProviders.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectProvider(p);
                        }}
                        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-[#FBF9F5] cursor-pointer"
                      >
                        <div className="min-w-0 pr-3">
                          <p className="font-medium text-[#1B2421] truncate">{p.name}</p>
                          <p className="text-[12px] text-[#64748B] truncate">
                            {p.specialtyLabel} · {p.city}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#175CD3] shrink-0">
                          View
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[1rem] font-semibold text-[#1B2421]">
                    Recent Searches
                  </h3>
                  {recentSearches.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearHistory}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Clear History
                    </button>
                  )}
                </div>
                {recentSearches.length === 0 ? (
                  <p className="mt-2 text-[13px] text-[#64748B]">No recent searches.</p>
                ) : (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {recentSearches.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => {
                          onClose();
                          onRunSearch(q);
                        }}
                        className="rounded-full border border-[#E6E1D6] bg-[#FBF9F5] px-3.5 py-1.5 text-xs font-medium text-[#1B2421] hover:border-[#175CD3] cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-display text-[1rem] font-semibold text-[#1B2421]">
                    <Flag className="h-4 w-4 text-[#175CD3]" aria-hidden="true" />
                    Submitted Reports ({reports.length})
                  </h3>
                  {!user && reports.length > 0 && onClearReports && (
                    <button
                      type="button"
                      onClick={onClearReports}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Clear Local
                    </button>
                  )}
                </div>
                {reports.length === 0 ? (
                  <p className="mt-2 text-[13px] text-[#757F7A]">
                    No correction reports submitted yet.
                  </p>
                ) : (
                  <div className="mt-2.5 divide-y divide-[#F0ECE2] rounded-2xl border border-[#E6E1D6]">
                    {reports.map((report) => (
                      <div key={report.id} className="px-4 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[13px] font-semibold text-[#1B2421]">
                            {report.providerName}
                          </p>
                          <span className="font-mono text-[11px] text-[#757F7A]">
                            {report.id}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#55605B]">
                          {report.reason} · {REPORT_STATUS_LABELS[report.status]}
                        </p>
                        {report.note && (
                          <p className="mt-1 text-[12px] text-[#757F7A]">{report.note}</p>
                        )}
                        {report.adminNote && (
                          <p className="mt-1.5 rounded-lg bg-[#EEF4FD] px-2.5 py-1.5 text-[12px] text-[#1248A8]">
                            Admin note: {report.adminNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {mode === 'privacy' && (
            <div className="space-y-4 leading-relaxed">
              <p>
                CareNear requests browser location only when you choose to find nearby healthcare
                services. Coordinates are used strictly to compute distance and center the map, and
                are not permanently stored by default.
              </p>
              <p>
                Do not enter sensitive personal medical records into the search bar. CareNear only
                needs facility types or specialties (for example, &ldquo;dentist near me&rdquo;).
              </p>
              <p>
                CareNear integrates Google Maps Platform features, which are subject to the{' '}
                <a
                  href="https://policies.google.com/privacy?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#175CD3] underline"
                >
                  Google Privacy Policy
                </a>
                .
              </p>
              <p>
                When you sign in with Google, your profile, saved providers, search history, and
                correction reports are stored securely under your account in Firebase Firestore and
                can be removed at any time.
              </p>
            </div>
          )}

          {mode === 'terms' && (
            <div className="space-y-4 leading-relaxed">
              <p>
                CareNear is a healthcare discovery and navigation service. It does not diagnose
                medical conditions, prescribe medications, or replace licensed medical
                professionals.
              </p>
              <p>
                In a life-threatening emergency, always contact local emergency services (108 or
                112 in Tamil Nadu / India) immediately instead of relying on map or search results.
              </p>
              <p>
                Interactive maps and optional live place search use Google Maps Platform and are
                subject to the{' '}
                <a
                  href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#175CD3] underline"
                >
                  Google Maps End User Additional Terms of Service
                </a>
                .
              </p>
              <p>
                Nearby healthcare listings are fetched live from Google Maps based on your
                selected or searched location. Please verify hours, emergency availability, and
                contact numbers directly with providers before traveling.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
