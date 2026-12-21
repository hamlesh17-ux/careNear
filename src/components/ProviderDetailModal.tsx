import { useState, useEffect, useRef, type FormEvent } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flag,
  Footprints,
  MessageCircle,
  Navigation,
  Phone,
  Share2,
  Star,
  TrainFront,
  X,
} from 'lucide-react';
import { type Translations } from '../data/i18n';
import { type HealthcareProvider } from '../types/healthcare';
import { buildDirectionsUrl, formatDistance } from '../utils/distance';
import { createProviderReport, type ProviderReport } from '../utils/reports';

interface ProviderDetailModalProps {
  t: Translations;
  provider: HealthcareProvider | null;
  distanceKm: number;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onSubmitReport?: (report: ProviderReport) => void;
  onClose: () => void;
}

const REPORT_REASONS = [
  'Wrong phone number',
  'Wrong address',
  'Incorrect opening hours',
  'Provider no longer exists',
  'Incorrect specialty',
  'Other',
];

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function ProviderDetailModal({
  t,
  provider,
  distanceKm,
  isFavorite,
  onToggleFavorite,
  onSubmitReport,
  onClose,
}: ProviderDetailModalProps) {
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportNote, setReportNote] = useState('');
  const [submittedReportId, setSubmittedReportId] = useState<string | null>(null);
  const [showAllHours, setShowAllHours] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setShowReport(false);
    setSubmittedReportId(null);
    setReportNote('');
    setShowAllHours(false);
    setCopiedShare(false);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, [provider]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!provider) return null;

  const drivingUrl = buildDirectionsUrl(provider.coordinates, provider.name, 'driving');
  const walkingUrl = buildDirectionsUrl(provider.coordinates, provider.name, 'walking');
  const transitUrl = buildDirectionsUrl(provider.coordinates, provider.name, 'transit');

  const safePhoneHref = provider.phone ? `tel:${provider.phone.replace(/[^\d+]/g, '')}` : null;
  const safeWebsite =
    provider.website && /^https?:\/\//i.test(provider.website) ? provider.website : null;
  const safeMapsUri =
    provider.googleMapsUri && /^https?:\/\//i.test(provider.googleMapsUri)
      ? provider.googleMapsUri
      : null;

  const mapLinkForShare = safeMapsUri || drivingUrl;
  const shareLines = [
    provider.name,
    `${provider.specialtyLabel} · ${provider.city}`,
    `Address: ${provider.address}`,
    ...(provider.phone ? [`Phone: ${provider.phone}`] : []),
    ...(Number.isFinite(distanceKm) && distanceKm >= 0
      ? [`Distance: ${formatDistance(distanceKm)} away`]
      : []),
    `Map: ${mapLinkForShare}`,
  ];
  const shareText = shareLines.join('\n');
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const todayName = WEEKDAY_NAMES[new Date().getDay()];
  const hasWeeklyHours = Boolean(provider.weeklyHours && provider.weeklyHours.length > 0);
  const canExpandWeeklyHours = Boolean(provider.weeklyHours && provider.weeklyHours.length > 1);

  const triggerCopiedFeedback = () => {
    setCopiedShare(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedShare(false);
      copyTimerRef.current = null;
    }, 2000);
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: provider.name,
          text: shareText,
          url: mapLinkForShare,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareText);
        triggerCopiedFeedback();
      } catch {
        // Ignore clipboard errors in restricted iframes.
      }
    }
  };

  const handleReportSubmit = (e: FormEvent) => {
    e.preventDefault();
    const report = createProviderReport(provider, reportReason, reportNote);
    onSubmitReport?.(report);
    setSubmittedReportId(report.id);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="provider-detail-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1B2421]/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E6E1D6] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E1D6] bg-[#FBF9F5] px-6 py-4">
          <div>
            <p className="text-[12px] font-medium text-[#55605B]">
              {provider.specialtyLabel} · {provider.city} · {provider.sourceLabel}
            </p>
            <h2
              id="provider-detail-title"
              className="mt-1 font-display text-[1.4rem] font-semibold leading-snug text-[#1B2421]"
            >
              {provider.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.providerDetail.closeAria}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#55605B] hover:bg-[#EFECE4] hover:text-[#1B2421] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {/* Quick stats row */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[14px]">
            {provider.rating !== null ? (
              <span className="inline-flex items-center gap-1 font-semibold text-[#1B2421] tabular-nums">
                <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                {provider.rating.toFixed(1)}
                {provider.reviewCount !== null && (
                  <span className="font-normal text-[#757F7A]">
                    ({provider.reviewCount} {t.providerDetail.reviews})
                  </span>
                )}
              </span>
            ) : (
              <span className="text-[#757F7A]">{t.nearby.notAvailable}</span>
            )}
            <span aria-hidden="true" className="text-[#D8D1C2]">
              ·
            </span>
            <span className="font-mono text-[13px] font-medium text-[#1B2421] tabular-nums">
              {formatDistance(distanceKm)} {t.providerDetail.away}
            </span>
            <span aria-hidden="true" className="text-[#D8D1C2]">
              ·
            </span>
            {provider.openStatusKnown === false ? (
              <span className="text-[#757F7A]">{t.providerDetail.hoursNotListed}</span>
            ) : (
              <span
                className={`font-semibold ${provider.openNow ? 'text-[#15803D]' : 'text-[#DC2626]'}`}
              >
                {provider.is24Hours
                  ? t.nearby.open24Hours
                  : provider.openNow
                  ? t.nearby.openNow
                  : t.nearby.closed}
              </span>
            )}
            {provider.emergencyAvailable && (
              <>
                <span aria-hidden="true" className="text-[#D8D1C2]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#DC2626]">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.nearby.emergencyDept}
                </span>
              </>
            )}
          </div>

          {/* Primary actions */}
          <div className="mt-5 flex flex-wrap gap-2">
            <a
              href={drivingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#175CD3] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1248A8]"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              {t.nearby.directions}
            </a>

            {safePhoneHref && (
              <a
                href={safePhoneHref}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D8D1C2] bg-white px-4 text-sm font-medium text-[#1B2421] transition-colors hover:border-[#15803D] hover:text-[#15803D]"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                {t.nearby.call}
              </a>
            )}

            <button
              type="button"
              onClick={() => onToggleFavorite(provider.id)}
              className={`inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors cursor-pointer ${
                isFavorite
                  ? 'border-[#175CD3]/40 bg-[#EEF4FD] text-[#175CD3]'
                  : 'border-[#D8D1C2] bg-white text-[#1B2421] hover:border-[#175CD3] hover:text-[#175CD3]'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
              {isFavorite ? t.providerDetail.saved : t.providerDetail.save}
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D8D1C2] bg-white px-4 text-sm font-medium text-[#1B2421] transition-colors hover:border-[#175CD3] hover:text-[#175CD3] cursor-pointer"
            >
              {copiedShare ? (
                <>
                  <Check className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                  <span className="text-[#15803D]">{t.providerDetail.copied}</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  {t.providerDetail.share}
                </>
              )}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D8D1C2] bg-white px-4 text-sm font-medium text-[#1B2421] transition-colors hover:border-[#15803D] hover:text-[#15803D]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {t.providerDetail.whatsapp}
            </a>
          </div>

          {/* Travel modes & Maps link */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-[#55605B]">
            <span className="font-medium text-[#757F7A]">{t.providerDetail.routeBy}</span>
            <a
              href={drivingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[#1B2421] hover:text-[#175CD3]"
            >
              <Car className="h-3.5 w-3.5 text-[#55605B]" aria-hidden="true" />
              {t.providerDetail.driving}
            </a>
            <a
              href={walkingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[#1B2421] hover:text-[#175CD3]"
            >
              <Footprints className="h-3.5 w-3.5 text-[#55605B]" aria-hidden="true" />
              {t.providerDetail.walking}
            </a>
            <a
              href={transitUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[#1B2421] hover:text-[#175CD3]"
            >
              <TrainFront className="h-3.5 w-3.5 text-[#55605B]" aria-hidden="true" />
              {t.providerDetail.transit}
            </a>
            {safeMapsUri && (
              <>
                <span aria-hidden="true" className="hidden text-[#D8D1C2] sm:inline">
                  |
                </span>
                <a
                  href={safeMapsUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#175CD3] hover:text-[#1248A8]"
                >
                  {t.providerDetail.openInMaps}
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </>
            )}
          </div>

          {/* Detail table */}
          <div className="mt-6 divide-y divide-[#E6E1D6] border-t border-b border-[#E6E1D6] text-[14px]">
            <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
              <span className="font-medium text-[#757F7A]">{t.providerDetail.address}</span>
              <span className="sm:col-span-2 text-[#1B2421]">{provider.address}</span>
            </div>
            <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
              <span className="font-medium text-[#757F7A]">{t.providerDetail.openingHours}</span>
              <div className="sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#1B2421]">{provider.openingHours}</span>
                  {canExpandWeeklyHours && (
                    <button
                      type="button"
                      onClick={() => setShowAllHours((prev) => !prev)}
                      aria-expanded={showAllHours}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#175CD3] hover:text-[#1248A8] cursor-pointer"
                    >
                      {showAllHours ? t.providerDetail.hideHours : t.providerDetail.viewAllHours}
                      {showAllHours ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>

                {hasWeeklyHours && showAllHours && (
                  <ul className="mt-2.5 space-y-1.5 rounded-xl border border-[#E6E1D6] bg-[#FBF9F5] p-3 text-[13px]">
                    {provider.weeklyHours!.map((line) => {
                      const isToday = line.toLowerCase().startsWith(todayName.toLowerCase());
                      return (
                        <li
                          key={line}
                          className={
                            isToday
                              ? 'font-semibold text-[#1B2421]'
                              : 'text-[#55605B]'
                          }
                        >
                          {line}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
              <span className="font-medium text-[#757F7A]">{t.providerDetail.phone}</span>
              <span className="sm:col-span-2 font-mono text-[13px] text-[#1B2421] tabular-nums">
                {provider.phone || t.nearby.notAvailable}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
              <span className="font-medium text-[#757F7A]">{t.providerDetail.website}</span>
              <span className="sm:col-span-2 text-[#757F7A]">
                {safeWebsite ? (
                  <a
                    href={safeWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#175CD3] underline hover:text-[#1248A8] break-all"
                  >
                    {safeWebsite}
                  </a>
                ) : (
                  provider.website || t.nearby.notAvailable
                )}
              </span>
            </div>
            {provider.type === 'doctor' && (
              <>
                <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
                  <span className="font-medium text-[#757F7A]">{t.providerDetail.qualifications}</span>
                  <span className="sm:col-span-2 text-[#55605B]">
                    {provider.qualifications || t.nearby.notAvailable}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
                  <span className="font-medium text-[#757F7A]">{t.providerDetail.experience}</span>
                  <span className="sm:col-span-2 text-[#55605B]">
                    {provider.experienceYears
                      ? `${provider.experienceYears} ${t.providerDetail.years}`
                      : t.nearby.notAvailable}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
                  <span className="font-medium text-[#757F7A]">{t.providerDetail.affiliatedHospital}</span>
                  <span className="sm:col-span-2 text-[#1B2421]">
                    {provider.hospitalName || t.nearby.notAvailable}
                  </span>
                </div>
              </>
            )}
            <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
              <span className="font-medium text-[#757F7A]">{t.providerDetail.languages}</span>
              <span className="sm:col-span-2 text-[#1B2421]">{provider.languages.join(', ')}</span>
            </div>
            <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
              <span className="font-medium text-[#757F7A]">{t.providerDetail.services}</span>
              <span className="sm:col-span-2 text-[#1B2421]">
                {provider.services.join(' · ')}
              </span>
            </div>
          </div>

          {/* Report incorrect information */}
          <div className="mt-6">
            {!showReport ? (
              <button
                type="button"
                onClick={() => setShowReport(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#757F7A] hover:text-[#DC2626] cursor-pointer"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                {t.providerDetail.reportIncorrect}
              </button>
            ) : submittedReportId ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm text-[#166534]">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    {t.providerDetail.reportSaved} <span className="font-mono">{submittedReportId}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#15803D]">
                    {t.providerDetail.reportSavedNote}
                  </p>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleReportSubmit}
                className="space-y-3 rounded-xl border border-[#E6E1D6] bg-[#FBF9F5] p-4"
              >
                <p className="text-sm font-semibold text-[#1B2421]">{t.providerDetail.reportIncorrect}</p>
                <select
                  aria-label="Issue reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#D8D1C2] bg-white px-3 text-sm text-[#1B2421]"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={reportNote}
                  onChange={(e) => setReportNote(e.target.value)}
                  placeholder={t.providerDetail.reportPlaceholder}
                  className="w-full rounded-lg border border-[#D8D1C2] bg-white p-3 text-sm text-[#1B2421] placeholder:text-[#757F7A]"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="h-9 rounded-lg bg-[#1B2421] px-4 text-xs font-semibold text-white hover:bg-[#175CD3] cursor-pointer"
                  >
                    {t.providerDetail.submitReport}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowReport(false)}
                    className="h-9 px-3 text-xs font-medium text-[#55605B] hover:text-[#1B2421] cursor-pointer"
                  >
                    {t.providerDetail.cancel}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
