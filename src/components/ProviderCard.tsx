import {
  AlertTriangle,
  Bookmark,
  MapPin,
  Navigation,
  Phone,
  Star,
} from 'lucide-react';
import { type Translations } from '../data/i18n';
import { type HealthcareProvider } from '../types/healthcare';
import { buildDirectionsUrl, formatDistance } from '../utils/distance';

interface ProviderCardProps {
  t: Translations;
  provider: HealthcareProvider;
  distanceKm: number;
  isFavorite?: boolean;
  isSelected?: boolean;
  onViewDetails: (provider: HealthcareProvider) => void;
  onToggleFavorite?: (providerId: string) => void;
  onLocateOnMap?: (provider: HealthcareProvider) => void;
  compact?: boolean;
}

const TYPE_LABELS: Record<HealthcareProvider['type'], string> = {
  hospital: 'Hospital',
  clinic: 'Clinic',
  doctor: 'Doctor',
  pharmacy: 'Pharmacy',
  diagnostic: 'Diagnostic Center',
};

export function ProviderCard({
  t,
  provider,
  distanceKm,
  isFavorite = false,
  isSelected = false,
  onViewDetails,
  onToggleFavorite,
  onLocateOnMap,
  compact = false,
}: ProviderCardProps) {
  const directionsUrl = buildDirectionsUrl(provider.coordinates, provider.name);
  const safePhoneHref = provider.phone ? `tel:${provider.phone.replace(/[^\d+]/g, '')}` : null;
  const safeMapsUri =
    provider.googleMapsUri && /^https?:\/\//i.test(provider.googleMapsUri)
      ? provider.googleMapsUri
      : null;

  return (
    <article
      className={`flex h-full flex-col justify-between rounded-xl border bg-white p-5 transition-all duration-150 ${
        isSelected
          ? 'border-[#175CD3] ring-2 ring-[#175CD3]/15 shadow-[0_10px_26px_rgba(23,92,211,0.1)]'
          : 'border-[#E6E1D6] hover:border-[#B6CBF0] hover:shadow-[0_6px_20px_rgba(27,36,33,0.05)]'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-1.5 text-[12px] font-medium text-[#55605B]">
              <span className="text-[#175CD3]">{TYPE_LABELS[provider.type]}</span>
              <span aria-hidden="true" className="text-[#CBC4B6]">·</span>
              <span>{provider.specialtyLabel}</span>
              {provider.emergencyAvailable && (
                <>
                  <span aria-hidden="true" className="text-[#CBC4B6]">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#B91C1C]">
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    {t.nearby.emergencyDept}
                  </span>
                </>
              )}
            </p>
            <h3 className="mt-1.5 font-display text-[1.15rem] font-semibold leading-snug tracking-[-0.01em] text-[#1B2421]">
              {provider.name}
            </h3>
          </div>

          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(provider.id)}
              aria-label={isFavorite ? `Remove ${provider.name} from saved` : `Save ${provider.name}`}
              aria-pressed={isFavorite}
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                isFavorite
                  ? 'border-[#C7DAFA] bg-[#EEF4FD] text-[#175CD3]'
                  : 'border-[#E6E1D6] text-[#757F7A] hover:border-[#175CD3] hover:text-[#175CD3]'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
          {provider.rating !== null ? (
            <span className="inline-flex items-center gap-1 font-semibold text-[#1B2421] tabular-nums">
              <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" aria-hidden="true" />
              {provider.rating.toFixed(1)}
              {provider.reviewCount !== null && (
                <span className="font-normal text-[#757F7A]">({provider.reviewCount})</span>
              )}
            </span>
          ) : (
            <span className="text-[#757F7A]">{t.nearby.notAvailable}</span>
          )}

          <span aria-hidden="true" className="text-[#D8D1C2]">·</span>

          <span className="font-mono text-[12px] font-medium text-[#1B2421] tabular-nums">
            {formatDistance(distanceKm)} away
          </span>

          <span aria-hidden="true" className="text-[#D8D1C2]">·</span>

          {provider.openStatusKnown === false ? (
            <span className="text-[#757F7A]">Hours not listed</span>
          ) : (
            <span
              className={`font-medium ${
                provider.openNow ? 'text-[#15803D]' : 'text-[#B91C1C]'
              }`}
            >
              {provider.is24Hours
                ? t.nearby.open24Hours
                : provider.openNow
                ? t.nearby.openNow
                : t.nearby.closed}
            </span>
          )}
        </div>

        <p className="mt-2.5 text-[13px] leading-relaxed text-[#55605B]">
          {provider.area}, {provider.city} · {provider.openingHours}
        </p>

        {!compact && provider.services.length > 0 && (
          <p className="mt-2.5 text-[12px] text-[#757F7A]">
            {provider.services.slice(0, 4).join(' · ')}
          </p>
        )}
      </div>

      <div className="mt-5 border-t border-[#F0ECE2] pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onViewDetails(provider)}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[#175CD3] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1248A8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.nearby.viewDetails}
          </button>

          {onLocateOnMap && (
            <button
              type="button"
              onClick={() => onLocateOnMap(provider)}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3 text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? 'border-[#1B2421] bg-[#1B2421] text-white'
                  : 'border-[#E6E1D6] bg-white text-[#1B2421] hover:border-[#175CD3] hover:text-[#175CD3]'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              On Map
            </button>
          )}

          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#E6E1D6] bg-white px-3 text-[12px] font-medium text-[#1B2421] transition-colors hover:border-[#175CD3] hover:text-[#175CD3] whitespace-nowrap shrink-0"
          >
            <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
            {t.nearby.directions}
          </a>

          {safePhoneHref && (
            <a
              href={safePhoneHref}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#E6E1D6] bg-white px-3 text-[12px] font-medium text-[#1B2421] transition-colors hover:border-[#15803D] hover:text-[#15803D] whitespace-nowrap shrink-0"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              {t.nearby.call}
            </a>
          )}
        </div>

        <p className="mt-2.5 text-[11px] text-[#757F7A]">
          Source:{' '}
          {safeMapsUri ? (
            <a
              href={safeMapsUri}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#175CD3] underline hover:text-[#1248A8]"
            >
              {provider.sourceLabel}
            </a>
          ) : (
            provider.sourceLabel
          )}
        </p>
      </div>
    </article>
  );
}
