import { useState, useMemo, useEffect } from 'react';
import { AlertTriangle, Loader2, MapPin, Navigation, Phone, X } from 'lucide-react';
import { type Translations } from '../data/i18n';
import { type HealthcareProvider, type UserLocation } from '../types/healthcare';
import {
  buildDirectionsUrl,
  calculateDistanceKm,
  formatDistance,
} from '../utils/distance';
import { useLivePlaces } from '../utils/useLivePlaces';

interface EmergencyModalProps {
  open: boolean;
  t: Translations;
  location: UserLocation;
  hasMapsKey: boolean;
  onClose: () => void;
  onOpenEmergencyMap: () => void;
  onViewDetails: (provider: HealthcareProvider) => void;
  onLiveProvidersLoaded?: (providers: HealthcareProvider[]) => void;
}

const HELPLINES = [
  { number: '108', label: 'Ambulance (TN)' },
  { number: '112', label: 'National Emergency' },
  { number: '104', label: 'TN Health Helpline' },
];

export function EmergencyModal({
  open,
  t,
  location,
  hasMapsKey,
  onClose,
  onOpenEmergencyMap,
  onViewDetails,
  onLiveProvidersLoaded,
}: EmergencyModalProps) {
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmed(false);
    }
  }, [open]);

  const { providers, loading, error } = useLivePlaces({
    enabled: open && confirmed && hasMapsKey,
    center: location.coordinates,
    fallbackCity: location.label,
    category: 'hospital',
    emergency: true,
    radiusKm: 25,
    maxResults: 8,
    onLoaded: onLiveProvidersLoaded,
  });

  const emergencyFacilities = useMemo(() => {
    return providers
      .map((p) => ({
        provider: p,
        distanceKm: calculateDistanceKm(location.coordinates, p.coordinates),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 6);
  }, [providers, location.coordinates]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-modal-title"
      className="fixed inset-0 z-[55] flex items-center justify-center bg-[#1B2421]/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#FECACA] bg-[#FEF2F2] px-6 py-4">
          <div className="flex items-center gap-2.5 text-[#991B1B]">
            <AlertTriangle className="h-5 w-5 text-[#B91C1C]" aria-hidden="true" />
            <h2
              id="emergency-modal-title"
              className="font-display text-[1.15rem] font-semibold"
            >
              {confirmed ? t.emergency.nearestHeading : t.emergency.confirmTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close emergency dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#7F1D1D] hover:bg-[#FEE2E2] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          <p className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] font-medium text-[#991B1B]">
            {t.emergency.disclaimer}
          </p>

          {/* Emergency quick-dial numbers */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            {HELPLINES.map((line) => (
              <a
                key={line.number}
                href={`tel:${line.number}`}
                className="flex flex-col items-center justify-center rounded-xl border border-[#FECACA] bg-white px-2 py-2.5 text-center transition-colors hover:bg-[#FEF2F2]"
              >
                <span className="font-mono text-base font-bold text-[#B91C1C] tabular-nums">
                  {line.number}
                </span>
                <span className="mt-0.5 text-[11px] font-medium text-[#55605B]">
                  {line.label}
                </span>
              </a>
            ))}
          </div>

          {!confirmed ? (
            <div className="mt-5">
              <p className="text-[15px] leading-relaxed text-[#55605B]">
                {t.emergency.confirmBody}
              </p>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <a
                  href="tel:108"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#FCA5A5] bg-white px-5 text-sm font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Dial 108 Ambulance
                </a>
                <button
                  type="button"
                  onClick={() => setConfirmed(true)}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-lg bg-[#B91C1C] px-5 text-sm font-semibold text-white hover:bg-[#991B1B] cursor-pointer"
                >
                  {t.emergency.confirmYes}
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="mt-3 w-full py-2 text-sm font-medium text-[#55605B] hover:text-[#1B2421] cursor-pointer"
              >
                {t.emergency.confirmCancel}
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12px] text-[#757F7A]">
                  Sorted from {location.label} · Live Google Maps
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenEmergencyMap();
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#C7DAFA] bg-[#EEF4FD] px-3 text-xs font-semibold text-[#175CD3] hover:bg-[#DFEBFB] cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  View All on Map
                </button>
              </div>

              {loading ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-[#E6E1D6] bg-[#FBF9F5] p-8 text-sm text-[#55605B]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#B91C1C]" aria-hidden="true" />
                  Finding nearest emergency hospitals…
                </div>
              ) : error ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  {error} Call <strong>108</strong> or <strong>112</strong> immediately if this is urgent.
                </div>
              ) : emergencyFacilities.length === 0 ? (
                <div className="rounded-xl border border-[#E6E1D6] bg-[#FBF9F5] p-6 text-center text-sm text-[#55605B]">
                  No emergency hospitals returned within 25 km. Call <strong>108</strong> or open the full map view.
                </div>
              ) : (
                emergencyFacilities.map(({ provider, distanceKm }) => {
                  const directionsUrl = buildDirectionsUrl(provider.coordinates, provider.name);
                  const phoneHref = provider.phone
                    ? `tel:${provider.phone.replace(/[^\d+]/g, '')}`
                    : null;
                  return (
                    <div
                      key={provider.id}
                      className="rounded-xl border border-[#E6E1D6] bg-[#FBF9F5] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-[1rem] font-semibold text-[#1B2421]">
                            {provider.name}
                          </h3>
                          <p className="mt-0.5 text-[13px] text-[#55605B]">
                            {provider.area}, {provider.city}
                            {provider.openStatusKnown !== false && (
                              <>
                                {' '}
                                ·{' '}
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
                              </>
                            )}
                          </p>
                        </div>
                        <span className="font-mono text-[13px] font-semibold text-[#B91C1C] tabular-nums shrink-0">
                          {formatDistance(distanceKm)}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {phoneHref && (
                          <a
                            href={phoneHref}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#B91C1C] px-4 text-xs font-semibold text-white hover:bg-[#991B1B]"
                          >
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                            {t.nearby.call}
                          </a>
                        )}
                        <a
                          href={directionsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D8D1C2] bg-white px-4 text-xs font-medium text-[#1B2421] hover:border-[#175CD3] hover:text-[#175CD3]"
                        >
                          <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.nearby.directions}
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onViewDetails(provider);
                          }}
                          className="inline-flex h-9 items-center rounded-lg border border-[#D8D1C2] bg-white px-4 text-xs font-medium text-[#1B2421] hover:border-[#175CD3] cursor-pointer"
                        >
                          {t.nearby.viewDetails}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
