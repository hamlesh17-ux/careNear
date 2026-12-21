import { useState, useMemo } from 'react';
import { ArrowRight, Info, Loader2, MapPin, RotateCw } from 'lucide-react';
import { type Translations } from '../data/i18n';
import {
  type HealthcareProvider,
  type ProviderType,
  type UserLocation,
} from '../types/healthcare';
import { calculateDistanceKm } from '../utils/distance';
import { useLivePlaces } from '../utils/useLivePlaces';
import { ProviderCard } from './ProviderCard';

interface NearbyPreviewProps {
  t: Translations;
  location: UserLocation;
  hasMapsKey: boolean;
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onViewDetails: (provider: HealthcareProvider) => void;
  onViewAllResults: () => void;
  onOpenMap?: () => void;
  onLiveProvidersLoaded?: (providers: HealthcareProvider[]) => void;
}

const FILTER_TABS: { id: ProviderType | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'hospital', label: 'Hospitals' },
  { id: 'doctor', label: 'Doctors' },
  { id: 'clinic', label: 'Clinics' },
  { id: 'pharmacy', label: 'Pharmacies' },
  { id: 'diagnostic', label: 'Diagnostics' },
];

export function NearbyPreview({
  t,
  location,
  hasMapsKey,
  favorites,
  onToggleFavorite,
  onViewDetails,
  onViewAllResults,
  onOpenMap,
  onLiveProvidersLoaded,
}: NearbyPreviewProps) {
  const [selectedType, setSelectedType] = useState<ProviderType | 'all'>('all');

  const { providers, loading, error, refetch } = useLivePlaces({
    enabled: hasMapsKey,
    center: location.coordinates,
    fallbackCity: location.label,
    category: selectedType,
    radiusKm: 15,
    maxResults: 9,
    onLoaded: onLiveProvidersLoaded,
  });

  const ranked = useMemo(() => {
    return providers
      .map((provider) => ({
        provider,
        distanceKm: calculateDistanceKm(location.coordinates, provider.coordinates),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 6);
  }, [providers, location.coordinates]);

  return (
    <section
      id="nearby"
      className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 lg:py-20"
    >
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <h2
            className="font-display font-semibold tracking-[-0.02em] text-[#1B2421]"
            style={{ fontSize: 'clamp(1.85rem, 3vw, 2.35rem)' }}
          >
            {t.nearby.title}
          </h2>
          <p className="mt-1.5 text-[15px] text-[#55605B]">
            {t.nearby.subtitle} ·{' '}
            <span className="font-medium text-[#1B2421]">{location.label}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onOpenMap && (
            <button
              type="button"
              onClick={onOpenMap}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#C7DAFA] bg-[#EEF4FD] px-4 text-[13px] font-semibold text-[#175CD3] transition-colors hover:bg-[#DFEBFB] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Open Live Map
            </button>
          )}
          <button
            type="button"
            onClick={onViewAllResults}
            className="inline-flex h-10 items-center gap-1.5 text-[13px] font-semibold text-[#1B2421] transition-colors hover:text-[#175CD3] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Full search &amp; filters
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Editorial underline tabs */}
      <div className="mt-7 flex flex-col justify-between gap-4 border-b border-[#E6E1D6] sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label="Filter nearby care by facility type"
          className="flex items-center gap-6 overflow-x-auto"
        >
          {FILTER_TABS.map((tab) => {
            const active = selectedType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedType(tab.id)}
                className={`-mb-px border-b-2 pb-3 text-[14px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#175CD3] text-[#175CD3]'
                    : 'border-transparent text-[#55605B] hover:text-[#1B2421]'
                }`}
              >
                {tab.id === 'all' ? t.nearby.allTypes : tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-4 flex items-center gap-2 text-[12px] text-[#757F7A]">
        <Info className="h-3.5 w-3.5 shrink-0 text-[#175CD3]" aria-hidden="true" />
        <span>{t.nearby.dataNotice}</span>
      </p>

      {!hasMapsKey ? (
        <div className="mt-6 rounded-xl border border-[#E6E1D6] bg-white p-8 text-center">
          <p className="font-display text-lg font-semibold text-[#1B2421]">
            Google Maps API key required
          </p>
          <p className="mt-1.5 text-sm text-[#757F7A]">
            Configure <code className="font-mono text-xs">VITE_GOOGLE_MAPS_API_KEY</code> to show real nearby listings.
          </p>
        </div>
      ) : loading ? (
        <div className="mt-6 flex items-center justify-center gap-2.5 rounded-xl border border-[#E6E1D6] bg-white p-10 text-sm text-[#55605B]">
          <Loader2 className="h-5 w-5 animate-spin text-[#175CD3]" aria-hidden="true" />
          <span>Finding live places near {location.label}…</span>
        </div>
      ) : error ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          <span>{error}</span>
          <button
            type="button"
            onClick={refetch}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer"
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : ranked.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#E6E1D6] bg-white p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#1B2421]">
            No nearby places found within 15 km.
          </p>
          <p className="mt-1.5 text-sm text-[#757F7A]">
            Open full search to widen the radius or try a different location.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {ranked.map(({ provider, distanceKm }) => (
            <ProviderCard
              key={provider.id}
              t={t}
              provider={provider}
              distanceKm={distanceKm}
              isFavorite={favorites.includes(provider.id)}
              onToggleFavorite={onToggleFavorite}
              onViewDetails={onViewDetails}
            />
          ))}
        </div>
      )}
    </section>
  );
}
