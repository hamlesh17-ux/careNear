import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  AlertTriangle,
  List,
  Loader2,
  Map as MapIcon,
  Phone,
  RotateCw,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { type Translations } from '../data/i18n';
import { ALL_SPECIALTIES, TAMIL_NADU_DISTRICTS } from '../data/tamilNaduData';
import {
  type HealthcareProvider,
  type ProviderType,
  type SearchQueryIntent,
  type SortOption,
  type SpecialtyId,
  type UserLocation,
} from '../types/healthcare';
import { calculateDistanceKm } from '../utils/distance';
import { CareNearMap } from './CareNearMap';
import { ProviderCard } from './ProviderCard';

interface SearchResultsDrawerProps {
  open: boolean;
  t: Translations;
  intent: SearchQueryIntent;
  location: UserLocation;
  favorites: string[];
  hasMapsKey: boolean;
  aiLoading?: boolean;
  aiError?: string | null;
  initialMobileView?: 'list' | 'map';
  onClose: () => void;
  onNewSearch: (query: string) => void;
  onRetryAi?: () => void;
  onToggleFavorite: (id: string) => void;
  onViewDetails: (provider: HealthcareProvider) => void;
  onLiveProvidersLoaded?: (providers: HealthcareProvider[]) => void;
  onOpenEmergency: () => void;
}

const RADIUS_OPTIONS = [1, 5, 10, 15, 25, 50];

export function SearchResultsDrawer({
  open,
  t,
  intent,
  location,
  favorites,
  hasMapsKey,
  aiLoading = false,
  aiError = null,
  initialMobileView = 'list',
  onClose,
  onNewSearch,
  onRetryAi,
  onToggleFavorite,
  onViewDetails,
  onLiveProvidersLoaded,
  onOpenEmergency,
}: SearchResultsDrawerProps) {
  const [searchInput, setSearchInput] = useState(intent.rawQuery);
  const [typeFilter, setTypeFilter] = useState<ProviderType | 'all'>(intent.category);
  const [specialtyFilter, setSpecialtyFilter] = useState<SpecialtyId | 'all'>(
    intent.specialty || 'all'
  );
  const [openOnly, setOpenOnly] = useState(intent.openNow);
  const [radiusKm, setRadiusKm] = useState(Math.min(intent.radiusKm || 15, 50));
  const [sortBy, setSortBy] = useState<SortOption>(intent.sortBy);

  const [mobileView, setMobileView] = useState<'list' | 'map'>(initialMobileView);
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);

  const [liveProviders, setLiveProviders] = useState<HealthcareProvider[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveSearchTriggerKey, setLiveSearchTriggerKey] = useState<string | null>(null);
  const [liveSearchSeq, setLiveSearchSeq] = useState(0);

  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const lastAutoKeyRef = useRef<string | null>(null);

  useEffect(() => {
    setSearchInput(intent.rawQuery);
    setTypeFilter(intent.category);
    setSpecialtyFilter(intent.specialty || 'all');
    setOpenOnly(intent.openNow);
    setRadiusKm(Math.min(intent.radiusKm || 15, 50));
    setSortBy(intent.sortBy);
    setSelectedProviderId(null);
  }, [intent, open]);

  useEffect(() => {
    if (open) {
      setMobileView(initialMobileView);
    }
  }, [open, initialMobileView]);

  const effectiveCenter = useMemo(() => {
    if (intent.detectedDistrictId) {
      const found = TAMIL_NADU_DISTRICTS.find((d) => d.id === intent.detectedDistrictId);
      if (found) return { label: found.name, coordinates: found.coordinates };
    }
    return { label: location.label, coordinates: location.coordinates };
  }, [intent.detectedDistrictId, location]);

  const results = useMemo(() => {
    return liveProviders
      .map((provider) => ({
        provider,
        distanceKm: calculateDistanceKm(effectiveCenter.coordinates, provider.coordinates),
      }))
      .filter(({ provider }) => {
        if (openOnly && provider.openStatusKnown === false) return false;
        if (openOnly && !provider.openNow) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'distance') return a.distanceKm - b.distanceKm;
        if (sortBy === 'rating') return (b.provider.rating ?? 0) - (a.provider.rating ?? 0);
        const rankOpen = (p: HealthcareProvider) =>
          p.openStatusKnown === false ? 1 : p.openNow ? 0 : 2;
        const openDiff = rankOpen(a.provider) - rankOpen(b.provider);
        if (openDiff !== 0) return openDiff;
        return a.distanceKm - b.distanceKm;
      });
  }, [liveProviders, effectiveCenter.coordinates, openOnly, sortBy]);

  const buildLiveKey = useCallback(
    (seq: number) => {
      const cappedKm = Math.min(radiusKm, 50);
      return `${seq}:${effectiveCenter.coordinates.lat.toFixed(
        3
      )},${effectiveCenter.coordinates.lng.toFixed(3)}:${typeFilter}:${specialtyFilter}:${
        intent.emergency ? 1 : 0
      }:${openOnly ? 1 : 0}:${cappedKm}`;
    },
    [
      radiusKm,
      effectiveCenter.coordinates.lat,
      effectiveCenter.coordinates.lng,
      typeFilter,
      specialtyFilter,
      intent.emergency,
      openOnly,
    ]
  );

  // Always search live Google Maps automatically when opened or filters/location change
  useEffect(() => {
    if (!open || !hasMapsKey || aiLoading) return;
    if (intent.safetyState === 'diagnosis_blocked') return;

    const baseKey = buildLiveKey(0).slice(2);
    if (lastAutoKeyRef.current === baseKey) return;
    lastAutoKeyRef.current = baseKey;

    setLiveProviders([]);
    setSelectedProviderId(null);
    setLiveError(null);
    setLiveSearchTriggerKey(`auto:${baseKey}`);
  }, [open, hasMapsKey, aiLoading, intent.safetyState, buildLiveKey]);

  const handleRefreshLive = useCallback(() => {
    if (!hasMapsKey) {
      setLiveError('Google Maps API key is not configured for live nearby search.');
      return;
    }
    const nextSeq = liveSearchSeq + 1;
    setLiveSearchSeq(nextSeq);
    setLiveProviders([]);
    setSelectedProviderId(null);
    setLiveError(null);
    const key = buildLiveKey(nextSeq);
    lastAutoKeyRef.current = key.slice(key.indexOf(':') + 1);
    setLiveSearchTriggerKey(key);
  }, [hasMapsKey, liveSearchSeq, buildLiveKey]);

  const handleLiveResults = useCallback(
    (providers: HealthcareProvider[]) => {
      setLiveProviders(providers);
      onLiveProvidersLoaded?.(providers);
      if (providers.length === 0) {
        setLiveError('No live Google Maps places found within this radius and category.');
      }
    },
    [onLiveProvidersLoaded]
  );

  const handleSelectFromMap = useCallback((id: string | null) => {
    setSelectedProviderId(id);
    if (id) {
      const cardEl = cardRefs.current[id];
      if (cardEl) {
        cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, []);

  const handleLocateOnMap = useCallback((provider: HealthcareProvider) => {
    setSelectedProviderId(provider.id);
    setMobileView('map');
  }, []);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search results"
      className="fixed inset-0 z-50 flex flex-col bg-[#FBF9F5]"
    >
      {/* Top search bar */}
      <div className="border-b border-[#E6E1D6] bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onNewSearch(searchInput);
            }}
            className="flex flex-1 items-center gap-2 rounded-xl border border-[#D8D1C2] bg-[#FBF9F5] px-4 focus-within:border-[#175CD3] focus-within:bg-white"
          >
            <Search className="h-4 w-4 text-[#757F7A] shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search doctors, hospitals, specialties..."
              className="h-10 w-full bg-transparent text-sm text-[#1B2421] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#175CD3] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1248A8] whitespace-nowrap cursor-pointer"
            >
              Search
            </button>
          </form>

          {/* Mobile List / Map toggle */}
          <div className="inline-flex shrink-0 items-center rounded-lg border border-[#E6E1D6] bg-[#FBF9F5] p-0.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView('list')}
              aria-pressed={mobileView === 'list'}
              className={`inline-flex h-8 items-center gap-1 rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer ${
                mobileView === 'list'
                  ? 'bg-[#1B2421] text-white'
                  : 'text-[#55605B]'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              List
            </button>
            <button
              type="button"
              onClick={() => setMobileView('map')}
              aria-pressed={mobileView === 'map'}
              className={`inline-flex h-8 items-center gap-1 rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer ${
                mobileView === 'map'
                  ? 'bg-[#1B2421] text-white'
                  : 'text-[#55605B]'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Map
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close search results"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E6E1D6] text-[#1B2421] hover:bg-[#EEF4FD] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main split layout: Map | Results */}
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
        {/* Left column: Live Google Maps Platform */}
        <div
          className={`${
            mobileView === 'map' ? 'flex' : 'hidden'
          } h-full min-h-[420px] flex-col border-r border-[#E6E1D6] bg-[#E6EEEC] lg:col-span-6 lg:flex`}
        >
          <CareNearMap
            center={effectiveCenter.coordinates}
            centerLabel={effectiveCenter.label}
            results={results}
            selectedProviderId={selectedProviderId}
            hasMapsKey={hasMapsKey}
            onSelectProvider={handleSelectFromMap}
            onViewDetails={onViewDetails}
            liveSearchTriggerKey={liveSearchTriggerKey}
            liveSearchParams={{
              category: typeFilter,
              specialty: specialtyFilter,
              emergency: intent.emergency,
              openNow: openOnly,
              radiusKm,
              fallbackCity: effectiveCenter.label,
            }}
            onLiveResults={handleLiveResults}
            onLiveLoading={setLiveLoading}
            onLiveError={setLiveError}
          />
        </div>

        {/* Right column: Filters + structured intent + live results */}
        <div
          className={`${
            mobileView === 'list' ? 'flex' : 'hidden'
          } flex-col overflow-y-auto p-4 sm:p-6 lg:col-span-6 lg:flex`}
        >
          {/* Safety / Search Explanation Banner */}
          {aiLoading ? (
            <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-[#C7DAFA] bg-[#EEF4FD] px-4 py-3 text-[13px] text-[#1B2421]">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#175CD3]" aria-hidden="true" />
              <p className="font-medium">
                Understanding your request&hellip;
              </p>
            </div>
          ) : intent.safetyState === 'emergency_detected' ? (
            <div className="mb-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0 text-[#B91C1C] mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-[#7F1D1D]">{intent.explanation}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href="tel:108"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#B91C1C] px-4 text-xs font-semibold text-white hover:bg-[#991B1B]"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      Call 108 Emergency
                    </a>
                    <button
                      type="button"
                      onClick={onOpenEmergency}
                      className="inline-flex h-9 items-center rounded-lg border border-[#FCA5A5] bg-white px-4 text-xs font-semibold text-[#991B1B] cursor-pointer"
                    >
                      Find Emergency Hospital
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : intent.safetyState === 'diagnosis_blocked' ? (
            <div className="mb-4 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
              <div className="flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 shrink-0 text-[#B45309] mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-[#78350F]">{intent.explanation}</p>
                  <button
                    type="button"
                    onClick={() => onNewSearch('General physician near me')}
                    className="mt-3 inline-flex h-9 items-center rounded-lg bg-[#175CD3] px-4 text-xs font-semibold text-white hover:bg-[#1248A8] cursor-pointer"
                  >
                    Find a Doctor
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mb-4 rounded-xl border border-[#C7DAFA] bg-[#EEF4FD] px-4 py-3 text-[13px] text-[#1B2421]">
              <div className="flex items-start gap-2.5">
                <Sparkles className="h-4 w-4 shrink-0 text-[#175CD3] mt-0.5" aria-hidden="true" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="font-medium">{intent.explanation}</p>
                  <p className="text-[12px] text-[#175CD3]">
                    Near {effectiveCenter.label}
                    {intent.category !== 'all' ? ` · ${intent.category}` : ''}
                    {intent.specialtyLabel ? ` · ${intent.specialtyLabel}` : ''}
                    {radiusKm < 50 ? ` · ${radiusKm} km` : ' · 50 km'}
                    {openOnly ? ' · Open now' : ''}
                  </p>
                  {intent.suggestedQueries && intent.suggestedQueries.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {intent.suggestedQueries.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => onNewSearch(suggestion)}
                          className="rounded-lg border border-[#C7DAFA] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1248A8] hover:border-[#175CD3] cursor-pointer"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {aiError && !aiLoading && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12px] text-amber-900">
              <span>{aiError} Showing keyword filters below.</span>
              {onRetryAi && intent.rawQuery.trim() && (
                <button
                  type="button"
                  onClick={onRetryAi}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 py-1 text-[11px] font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer"
                >
                  <RotateCw className="h-3 w-3" aria-hidden="true" />
                  Retry
                </button>
              )}
            </div>
          )}

          {liveError && !liveLoading && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[12px] font-medium text-amber-900">
              {liveError}
            </div>
          )}

          {/* Filters row */}
          <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-[#E6E1D6]">
            <select
              aria-label="Filter by provider type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as ProviderType | 'all')}
              className="h-9 rounded-lg border border-[#D8D1C2] bg-white px-3 text-xs font-medium text-[#1B2421]"
            >
              <option value="all">All Types</option>
              <option value="hospital">Hospital</option>
              <option value="clinic">Clinic</option>
              <option value="doctor">Doctor</option>
              <option value="pharmacy">Pharmacy</option>
              <option value="diagnostic">Diagnostic Center</option>
            </select>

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

            <select
              aria-label="Search radius"
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="h-9 rounded-lg border border-[#D8D1C2] bg-white px-3 text-xs font-medium text-[#1B2421]"
            >
              {Array.from(new Set([...RADIUS_OPTIONS, Math.min(radiusKm, 50)]))
                .sort((a, b) => a - b)
                .map((km) => (
                  <option key={km} value={km}>
                    Within {km} km
                  </option>
                ))}
            </select>

            <select
              aria-label="Sort results"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-9 rounded-lg border border-[#D8D1C2] bg-white px-3 text-xs font-medium text-[#1B2421]"
            >
              <option value="recommended">Recommended</option>
              <option value="distance">Nearest</option>
              <option value="rating">Highest Rated</option>
              <option value="openNow">Open Now</option>
            </select>

            <button
              type="button"
              onClick={() => setOpenOnly((prev) => !prev)}
              aria-pressed={openOnly}
              className={`h-9 rounded-lg border px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                openOnly
                  ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                  : 'border-[#D8D1C2] bg-white text-[#55605B]'
              }`}
            >
              Open Now
            </button>
          </div>

          {/* Count + refresh */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-[#55605B] tabular-nums">
              {liveLoading
                ? `Searching near ${effectiveCenter.label}…`
                : `${results.length} ${results.length === 1 ? 'place' : 'places'} found near ${effectiveCenter.label}`}
            </p>
            {hasMapsKey && (
              <button
                type="button"
                onClick={handleRefreshLive}
                disabled={liveLoading}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E6E1D6] bg-white px-3 text-xs font-medium text-[#175CD3] hover:border-[#175CD3] disabled:opacity-60 cursor-pointer"
              >
                <RotateCw
                  className={`h-3.5 w-3.5 ${liveLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                Refresh
              </button>
            )}
          </div>

          {/* Cards or Loading / Empty State */}
          {!hasMapsKey ? (
            <div className="mt-6 rounded-xl border border-[#E6E1D6] bg-white p-10 text-center">
              <p className="font-display text-[1.1rem] font-semibold text-[#1B2421]">
                Google Maps API key needed
              </p>
              <p className="mt-2 text-sm text-[#757F7A]">
                Add <code className="font-mono text-xs">VITE_GOOGLE_MAPS_API_KEY</code> to load live healthcare listings near your location.
              </p>
            </div>
          ) : liveLoading && results.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-[#E6E1D6] bg-white p-10 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#175CD3]" aria-hidden="true" />
              <p className="mt-3 font-display text-[1.05rem] font-semibold text-[#1B2421]">
                Finding care near {effectiveCenter.label}…
              </p>
              <p className="mt-1 text-sm text-[#757F7A]">
                Loading live Google Maps listings within {radiusKm} km.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="mt-6 rounded-xl border border-[#E6E1D6] bg-white p-10 text-center">
              <p className="font-display text-[1.1rem] font-semibold text-[#1B2421]">
                No live places matched this search.
              </p>
              <p className="mt-2 text-sm text-[#757F7A]">
                Try increasing your search radius or clearing one of the filters.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setRadiusKm(50)}
                  className="inline-flex h-10 items-center rounded-lg bg-[#175CD3] px-5 text-xs font-semibold text-white hover:bg-[#1248A8] cursor-pointer"
                >
                  Expand to 50 km
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTypeFilter('all');
                    setSpecialtyFilter('all');
                    setOpenOnly(false);
                    setRadiusKm(25);
                  }}
                  className="inline-flex h-10 items-center rounded-lg border border-[#D8D1C2] bg-white px-4 text-xs font-medium text-[#1B2421] cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 pb-8 xl:grid-cols-2">
              {results.map(({ provider, distanceKm }) => (
                <div
                  key={provider.id}
                  ref={(el) => {
                    cardRefs.current[provider.id] = el;
                  }}
                >
                  <ProviderCard
                    t={t}
                    provider={provider}
                    distanceKm={distanceKm}
                    isFavorite={favorites.includes(provider.id)}
                    isSelected={selectedProviderId === provider.id}
                    onToggleFavorite={onToggleFavorite}
                    onViewDetails={onViewDetails}
                    onLocateOnMap={handleLocateOnMap}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
