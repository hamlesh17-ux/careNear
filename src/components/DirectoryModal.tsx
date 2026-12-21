import { useState, useMemo, useEffect } from 'react';
import {
  AlertTriangle,
  Building2,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  RotateCw,
  Search,
  Star,
  Stethoscope,
  X,
} from 'lucide-react';
import { type Translations } from '../data/i18n';
import { ALL_SPECIALTIES } from '../data/tamilNaduData';
import {
  type HealthcareProvider,
  type SpecialtyId,
  type UserLocation,
} from '../types/healthcare';
import {
  buildDirectionsUrl,
  calculateDistanceKm,
  formatDistance,
} from '../utils/distance';
import { useLivePlaces } from '../utils/useLivePlaces';

interface DirectoryModalProps {
  mode: null | 'doctors' | 'hospitals';
  t: Translations;
  location: UserLocation;
  hasMapsKey: boolean;
  onSwitchMode: (mode: 'doctors' | 'hospitals') => void;
  onClose: () => void;
  onViewDetails: (provider: HealthcareProvider) => void;
  onSearchLive: (query: string, initialView?: 'list' | 'map') => void;
  onLiveProvidersLoaded?: (providers: HealthcareProvider[]) => void;
}

export function DirectoryModal({
  mode,
  t,
  location,
  hasMapsKey,
  onSwitchMode,
  onClose,
  onViewDetails,
  onSearchLive,
  onLiveProvidersLoaded,
}: DirectoryModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState<SpecialtyId | 'all'>('all');
  const [emergencyOnly, setEmergencyOnly] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'distance' | 'rating'>('distance');

  useEffect(() => {
    if (!mode) return;
    setSearchTerm('');
    setSpecialtyFilter('all');
    setEmergencyOnly(false);
    setOpenOnly(false);
    setSortBy('distance');
  }, [mode]);

  const isDoctors = mode === 'doctors';
  const trimmedSearch = searchTerm.trim();
  const customTextQuery = trimmedSearch
    ? `${trimmedSearch} ${isDoctors ? 'doctor' : 'hospital'}`
    : undefined;

  const { providers, loading, error, refetch } = useLivePlaces({
    enabled: Boolean(mode) && hasMapsKey,
    center: location.coordinates,
    fallbackCity: location.label,
    category: isDoctors ? 'doctor' : 'hospital',
    specialty: isDoctors ? specialtyFilter : 'all',
    emergency: !isDoctors && emergencyOnly,
    openNow: openOnly,
    radiusKm: 25,
    maxResults: 15,
    customTextQuery,
    onLoaded: onLiveProvidersLoaded,
  });

  const items = useMemo(() => {
    if (!mode) return [];
    return providers
      .map((provider) => ({
        provider,
        distanceKm: calculateDistanceKm(location.coordinates, provider.coordinates),
      }))
      .filter(({ provider }) => {
        if (openOnly && provider.openStatusKnown !== false && !provider.openNow) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') {
          return (b.provider.rating ?? 0) - (a.provider.rating ?? 0);
        }
        return a.distanceKm - b.distanceKm;
      });
  }, [mode, providers, location.coordinates, openOnly, sortBy]);

  if (!mode) return null;

  const liveQuery = isDoctors
    ? specialtyFilter !== 'all'
      ? `${ALL_SPECIALTIES.find((s) => s.id === specialtyFilter)?.label || 'Doctor'} near me`
      : trimmedSearch || 'Doctor near me'
    : emergencyOnly
    ? 'Emergency hospital open now'
    : trimmedSearch || 'Hospital near me';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isDoctors ? 'Doctors directory' : 'Hospitals directory'}
      className="fixed inset-0 z-50 flex flex-col bg-[#FBF9F5]"
    >
      {/* Header */}
      <div className="border-b border-[#E6E1D6] bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="font-display text-[1.4rem] font-semibold tracking-[-0.02em] text-[#1B2421]">
              {isDoctors ? 'Doctors Near You' : 'Hospitals Near You'}
            </h2>

            <div className="inline-flex rounded-lg border border-[#E6E1D6] bg-[#FBF9F5] p-0.5">
              <button
                type="button"
                onClick={() => onSwitchMode('doctors')}
                aria-pressed={isDoctors}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                  isDoctors ? 'bg-[#1B2421] text-white' : 'text-[#55605B] hover:text-[#1B2421]'
                }`}
              >
                <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                Doctors
              </button>
              <button
                type="button"
                onClick={() => onSwitchMode('hospitals')}
                aria-pressed={!isDoctors}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                  !isDoctors ? 'bg-[#1B2421] text-white' : 'text-[#55605B] hover:text-[#1B2421]'
                }`}
              >
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Hospitals
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onSearchLive(liveQuery, 'map');
              }}
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#C7DAFA] bg-[#EEF4FD] px-4 text-xs font-semibold text-[#175CD3] hover:bg-[#DFEBFB] cursor-pointer"
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Open on Map
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close directory"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E1D6] text-[#1B2421] hover:bg-[#EEF4FD] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable directory body */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-[1320px]">
          <p className="text-sm text-[#55605B]">
            Showing live Google Maps results within 25 km of{' '}
            <span className="font-semibold text-[#1B2421]">{location.label}</span>.
          </p>

          {/* Filters */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5 rounded-xl border border-[#E6E1D6] bg-white p-3.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#757F7A]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  isDoctors
                    ? 'Search specialty, doctor, or area...'
                    : 'Search hospital name or service...'
                }
                className="h-9 w-full rounded-lg border border-[#D8D1C2] bg-[#FBF9F5] pr-3 pl-9 text-xs text-[#1B2421] focus:border-[#175CD3] focus:bg-white focus:outline-none"
              />
            </div>

            {isDoctors && (
              <select
                aria-label="Filter by specialty"
                value={specialtyFilter}
                onChange={(e) => setSpecialtyFilter(e.target.value as SpecialtyId | 'all')}
                className="h-9 rounded-lg border border-[#D8D1C2] bg-white px-3 text-xs font-medium text-[#1B2421]"
              >
                <option value="all">All Specialties</option>
                {ALL_SPECIALTIES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            )}

            <select
              aria-label="Sort directory"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'distance' | 'rating')}
              className="h-9 rounded-lg border border-[#D8D1C2] bg-white px-3 text-xs font-medium text-[#1B2421]"
            >
              <option value="distance">Nearest First</option>
              <option value="rating">Highest Rated</option>
            </select>

            {!isDoctors && (
              <button
                type="button"
                onClick={() => setEmergencyOnly((prev) => !prev)}
                aria-pressed={emergencyOnly}
                className={`h-9 rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                  emergencyOnly
                    ? 'border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]'
                    : 'border-[#D8D1C2] bg-white text-[#55605B]'
                }`}
              >
                24/7 Emergency
              </button>
            )}

            <button
              type="button"
              onClick={() => setOpenOnly((prev) => !prev)}
              aria-pressed={openOnly}
              className={`h-9 rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                openOnly
                  ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                  : 'border-[#D8D1C2] bg-white text-[#55605B]'
              }`}
            >
              Open Now
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-[#55605B] tabular-nums">
              {loading
                ? `Searching near ${location.label}…`
                : `${items.length} ${isDoctors ? (items.length === 1 ? 'doctor' : 'doctors') : (items.length === 1 ? 'hospital' : 'hospitals')} · Google Maps`}
            </p>
            {hasMapsKey && (
              <button
                type="button"
                onClick={refetch}
                disabled={loading}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E6E1D6] bg-white px-3 text-xs font-medium text-[#175CD3] hover:border-[#175CD3] disabled:opacity-60 cursor-pointer"
              >
                <RotateCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                Refresh
              </button>
            )}
          </div>

          {!hasMapsKey ? (
            <div className="mt-5 rounded-xl border border-[#E6E1D6] bg-white p-10 text-center">
              <p className="font-display text-lg font-semibold text-[#1B2421]">
                Google Maps API key needed
              </p>
              <p className="mt-2 text-sm text-[#757F7A]">
                Add <code className="font-mono text-xs">VITE_GOOGLE_MAPS_API_KEY</code> to search live {isDoctors ? 'doctors' : 'hospitals'}.
              </p>
            </div>
          ) : loading ? (
            <div className="mt-5 flex items-center justify-center gap-2.5 rounded-xl border border-[#E6E1D6] bg-white p-12 text-sm text-[#55605B]">
              <Loader2 className="h-5 w-5 animate-spin text-[#175CD3]" aria-hidden="true" />
              <span>Searching live {isDoctors ? 'doctors' : 'hospitals'} near {location.label}…</span>
            </div>
          ) : error ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
              <span>{error}</span>
              <button
                type="button"
                onClick={refetch}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 text-xs font-semibold text-amber-950 cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="mt-5 rounded-xl border border-[#E6E1D6] bg-white p-10 text-center">
              <p className="font-display text-lg font-semibold text-[#1B2421]">
                No matching {isDoctors ? 'doctors' : 'hospitals'} found near {location.label}
              </p>
              <p className="mt-2 text-sm text-[#757F7A]">
                Try clearing filters or opening the full map search.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSearchLive(liveQuery, 'map');
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#175CD3] px-5 text-xs font-semibold text-white hover:bg-[#1248A8] cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  Search on Map
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSpecialtyFilter('all');
                    setEmergencyOnly(false);
                    setOpenOnly(false);
                  }}
                  className="inline-flex h-10 items-center rounded-lg border border-[#D8D1C2] bg-white px-5 text-xs font-medium text-[#1B2421] cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-5 pb-10 md:grid-cols-2 lg:grid-cols-3">
              {items.map(({ provider, distanceKm }) => {
                const directionsUrl = buildDirectionsUrl(provider.coordinates, provider.name);
                const phoneHref = provider.phone
                  ? `tel:${provider.phone.replace(/[^\d+]/g, '')}`
                  : null;
                return (
                  <article
                    key={provider.id}
                    className="flex h-full flex-col justify-between rounded-xl border border-[#E6E1D6] bg-white p-5 transition-all hover:border-[#B6CBF0] hover:shadow-[0_6px_20px_rgba(27,36,33,0.05)]"
                  >
                    <div>
                      <p className="flex flex-wrap items-center gap-1.5 text-[12px] font-medium text-[#55605B]">
                        <span className="text-[#175CD3]">{provider.specialtyLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{provider.city}</span>
                        {provider.emergencyAvailable && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-semibold text-[#B91C1C]">
                              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                              Emergency
                            </span>
                          </>
                        )}
                      </p>

                      <h3 className="mt-1.5 font-display text-[1.15rem] font-semibold leading-snug text-[#1B2421]">
                        {provider.name}
                      </h3>

                      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
                        {provider.rating !== null && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#1B2421] tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" aria-hidden="true" />
                            {provider.rating.toFixed(1)}
                          </span>
                        )}
                        <span aria-hidden="true" className="text-[#D8D1C2]">·</span>
                        <span className="font-mono text-[12px] font-medium text-[#1B2421] tabular-nums">
                          {formatDistance(distanceKm)}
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

                      <p className="mt-2.5 text-[12.5px] text-[#757F7A]">
                        {provider.area} · {provider.openingHours}
                      </p>
                      {provider.services.length > 0 && (
                        <p className="mt-2 text-[12px] text-[#757F7A]">
                          {provider.services.slice(0, 4).join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 border-t border-[#F0ECE2] pt-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onViewDetails(provider)}
                          className="inline-flex h-9 items-center rounded-lg bg-[#175CD3] px-3.5 text-xs font-semibold text-white hover:bg-[#1248A8] cursor-pointer"
                        >
                          {isDoctors ? 'View Profile' : t.nearby.viewDetails}
                        </button>
                        <a
                          href={directionsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E6E1D6] bg-white px-3 text-xs font-medium text-[#1B2421] hover:border-[#175CD3] hover:text-[#175CD3]"
                        >
                          <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.nearby.directions}
                        </a>
                        {phoneHref && (
                          <a
                            href={phoneHref}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E6E1D6] bg-white px-3 text-xs font-medium text-[#1B2421] hover:border-[#15803D] hover:text-[#15803D]"
                          >
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                            {t.nearby.call}
                          </a>
                        )}
                      </div>
                      <p className="mt-2 text-[11px] text-[#757F7A]">
                        Source: {provider.sourceLabel}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
