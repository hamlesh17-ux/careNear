import { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  LocateFixed,
  Maximize2,
  Minus,
  Navigation,
  Phone,
  Plus,
  Star,
} from 'lucide-react';
import {
  type Coordinates,
  type HealthcareProvider,
  type ProviderType,
  type SpecialtyId,
} from '../types/healthcare';
import { buildDirectionsUrl, formatDistance } from '../utils/distance';
import {
  buildLiveSearchTextQuery,
  getIncludedPrimaryTypes,
  isQuotaExceededError,
  mapGooglePlaceToProvider,
} from '../utils/googlePlaces';

export interface RankedProvider {
  provider: HealthcareProvider;
  distanceKm: number;
}

interface CareNearMapProps {
  center: Coordinates;
  centerLabel: string;
  results: RankedProvider[];
  selectedProviderId: string | null;
  hasMapsKey: boolean;
  onSelectProvider: (id: string | null) => void;
  onViewDetails: (provider: HealthcareProvider) => void;
  liveSearchTriggerKey: string | null;
  liveSearchParams: {
    category: ProviderType | 'all';
    specialty: SpecialtyId | 'all';
    emergency: boolean;
    openNow?: boolean;
    radiusKm: number;
    fallbackCity: string;
  };
  onLiveResults: (providers: HealthcareProvider[]) => void;
  onLiveLoading: (loading: boolean) => void;
  onLiveError: (message: string | null) => void;
}

interface ProviderMarkerProps {
  item: RankedProvider;
  selected: boolean;
  onSelect: (id: string) => void;
  onClose: () => void;
  onViewDetails: (provider: HealthcareProvider) => void;
}

function ProviderMarker({
  item,
  selected,
  onSelect,
  onClose,
  onViewDetails,
}: ProviderMarkerProps) {
  const { provider, distanceKm } = item;
  const [markerRef, marker] = useAdvancedMarkerRef();

  const background = selected
    ? '#1B2421'
    : provider.emergencyAvailable
    ? '#B91C1C'
    : '#175CD3';
  const borderColor = selected
    ? '#FFFFFF'
    : provider.emergencyAvailable
    ? '#7F1D1D'
    : '#09433B';
  const glyphColor = '#FFFFFF';
  const directionsUrl = buildDirectionsUrl(provider.coordinates, provider.name);
  const safePhoneHref = provider.phone
    ? `tel:${provider.phone.replace(/[^\d+]/g, '')}`
    : null;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={provider.coordinates}
        title={provider.name}
        zIndex={selected ? 100 : provider.emergencyAvailable ? 40 : 10}
        onClick={() => onSelect(provider.id)}
      >
        <Pin
          background={background}
          borderColor={borderColor}
          glyphColor={glyphColor}
          scale={selected ? 1.25 : 1}
        />
      </AdvancedMarker>

      {selected && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={290}
          onCloseClick={onClose}
          headerDisabled
        >
          <div className="p-1 text-[#1B2421]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-medium text-[#55605B]">
                  {provider.specialtyLabel} · {provider.sourceLabel}
                </p>
                <h4 className="mt-0.5 font-display text-[14px] font-semibold leading-snug text-[#1B2421]">
                  {provider.name}
                </h4>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close preview"
                className="rounded-full px-1.5 py-0.5 text-xs text-[#757F7A] hover:bg-[#F1F5F9] cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px]">
              {provider.rating !== null && (
                <span className="inline-flex items-center gap-0.5 font-semibold tabular-nums">
                  <Star className="h-3 w-3 fill-[#D97706] text-[#D97706]" aria-hidden="true" />
                  {provider.rating.toFixed(1)}
                </span>
              )}
              <span className="font-mono text-[11px] text-[#1B2421] tabular-nums">
                {formatDistance(distanceKm)} away
              </span>
              {provider.openStatusKnown !== false && (
                <span
                  className={`font-medium ${
                    provider.openNow ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {provider.is24Hours
                    ? 'Open 24 Hours'
                    : provider.openNow
                    ? 'Open Now'
                    : 'Closed'}
                </span>
              )}
              {provider.emergencyAvailable && (
                <span className="inline-flex items-center gap-0.5 font-semibold text-[#B91C1C]">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Emergency
                </span>
              )}
            </div>

            <p className="mt-1 text-[11px] text-[#757F7A] line-clamp-2">
              {provider.address}
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onViewDetails(provider)}
                className="inline-flex h-7 items-center rounded-full bg-[#175CD3] px-3 text-[11px] font-semibold text-white hover:bg-[#1248A8] cursor-pointer"
              >
                View Details
              </button>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-7 items-center gap-1 rounded-full border border-[#E6E1D6] bg-white px-2.5 text-[11px] font-medium text-[#1B2421] hover:border-[#175CD3]"
              >
                <Navigation className="h-3 w-3" aria-hidden="true" />
                Directions
              </a>
              {safePhoneHref && (
                <a
                  href={safePhoneHref}
                  className="inline-flex h-7 items-center gap-1 rounded-full border border-[#E6E1D6] bg-white px-2.5 text-[11px] font-medium text-[#1B2421] hover:border-[#15803D]"
                >
                  <Phone className="h-3 w-3" aria-hidden="true" />
                  Call
                </a>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface MapControllerProps {
  center: Coordinates;
  results: RankedProvider[];
  selectedProviderId: string | null;
}

function MapController({
  center,
  results,
  selectedProviderId,
}: MapControllerProps) {
  const map = useMap();
  const lastFitKeyRef = useRef<string>('');

  const centerKey = `${center.lat.toFixed(4)},${center.lng.toFixed(4)}`;
  const resultsKey = results.map((r) => r.provider.id).join('|');
  const selectedItem = selectedProviderId
    ? results.find((r) => r.provider.id === selectedProviderId)
    : undefined;
  const selectedKey = selectedItem
    ? `${selectedItem.provider.id}:${selectedItem.provider.coordinates.lat.toFixed(
        4
      )},${selectedItem.provider.coordinates.lng.toFixed(4)}`
    : '';

  // Smoothly pan to selected marker when user selects a card or pin
  useEffect(() => {
    if (!map || !selectedItem) return;
    map.panTo(selectedItem.provider.coordinates);
    const currentZoom = map.getZoom() ?? 12;
    if (currentZoom < 13) {
      map.setZoom(14);
    }
  }, [map, selectedKey]);

  // Fit bounds when center or result set meaningfully changes (and nothing is pinned open)
  useEffect(() => {
    if (!map || selectedItem) return;
    const fitKey = `${centerKey}::${resultsKey}`;
    if (lastFitKeyRef.current === fitKey) return;
    lastFitKeyRef.current = fitKey;

    if (results.length === 0) {
      map.panTo(center);
      map.setZoom(11);
      return;
    }

    if (typeof google === 'undefined' || !google.maps?.LatLngBounds) return;
    const bounds = new google.maps.LatLngBounds();
    bounds.extend(center);
    results.forEach(({ provider }) => {
      bounds.extend(provider.coordinates);
    });
    map.fitBounds(bounds, 56);

    // Clamp overly tight zoom for single close result
    const listener = google.maps.event.addListenerOnce(map, 'idle', () => {
      const z = map.getZoom();
      if (typeof z === 'number' && z > 15) {
        map.setZoom(15);
      }
    });
    return () => {
      google.maps.event.removeListener(listener);
    };
  }, [map, centerKey, resultsKey, Boolean(selectedItem)]);

  const handleZoomIn = () => {
    if (!map) return;
    map.setZoom((map.getZoom() ?? 12) + 1);
  };

  const handleZoomOut = () => {
    if (!map) return;
    map.setZoom(Math.max(5, (map.getZoom() ?? 12) - 1));
  };

  const handleCenterOnUser = () => {
    if (!map) return;
    map.panTo(center);
    map.setZoom(13);
  };

  const handleFitAll = () => {
    if (!map || typeof google === 'undefined' || !google.maps?.LatLngBounds) return;
    const bounds = new google.maps.LatLngBounds();
    bounds.extend(center);
    results.forEach(({ provider }) => bounds.extend(provider.coordinates));
    map.fitBounds(bounds, 56);
  };

  return (
    <div className="pointer-events-none absolute right-3 bottom-4 z-10 flex flex-col gap-1.5">
      <div className="pointer-events-auto flex flex-col overflow-hidden rounded-full border border-[#E6E1D6] bg-white shadow-[0_6px_20px_rgba(11,43,43,0.12)]">
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="Zoom in"
          className="inline-flex h-9 w-9 items-center justify-center text-[#1B2421] hover:bg-[#EEF4FD] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="h-px bg-[#E2E8F0]" />
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label="Zoom out"
          className="inline-flex h-9 w-9 items-center justify-center text-[#1B2421] hover:bg-[#EEF4FD] cursor-pointer"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        onClick={handleCenterOnUser}
        aria-label="Center map on selected location"
        title="Center on location"
        className="pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E6E1D6] bg-white text-[#1B2421] shadow-[0_6px_20px_rgba(11,43,43,0.12)] hover:bg-[#EEF4FD] cursor-pointer"
      >
        <LocateFixed className="h-4 w-4" aria-hidden="true" />
      </button>

      {results.length > 0 && (
        <button
          type="button"
          onClick={handleFitAll}
          aria-label="Fit all visible providers"
          title="Fit all results"
          className="pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E6E1D6] bg-white text-[#1B2421] shadow-[0_6px_20px_rgba(11,43,43,0.12)] hover:bg-[#EEF4FD] cursor-pointer"
        >
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

interface LivePlacesFetcherProps {
  triggerKey: string | null;
  center: Coordinates;
  category: ProviderType | 'all';
  specialty: SpecialtyId | 'all';
  emergency: boolean;
  openNow?: boolean;
  radiusKm: number;
  fallbackCity: string;
  onResults: (providers: HealthcareProvider[]) => void;
  onLoading: (loading: boolean) => void;
  onError: (message: string | null) => void;
}

function LivePlacesFetcher({
  triggerKey,
  center,
  category,
  specialty,
  emergency,
  openNow = false,
  radiusKm,
  fallbackCity,
  onResults,
  onLoading,
  onError,
}: LivePlacesFetcherProps) {
  const placesLib = useMapsLibrary('places');
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);

  // Store callback props in refs to keep useEffect dependencies strictly primitive
  const callbacksRef = useRef({ onResults, onLoading, onError });
  callbacksRef.current = { onResults, onLoading, onError };

  const lat = center.lat;
  const lng = center.lng;

  useEffect(() => {
    if (!triggerKey || !placesLib) return;
    if (lastFetchedKeyRef.current === triggerKey) return;
    if (inFlightRef.current?.key === triggerKey) return;

    let cancelled = false;
    callbacksRef.current.onLoading(true);
    callbacksRef.current.onError(null);

    const requestRadius = Math.min(Math.max(radiusKm * 1000, 1000), 50000);
    const textQuery = buildLiveSearchTextQuery(category, specialty, emergency);
    const includedPrimaryTypes = getIncludedPrimaryTypes(
      category,
      specialty,
      emergency
    );

    const fields = [
      'id',
      'displayName',
      'formattedAddress',
      'location',
      'rating',
      'userRatingCount',
      'regularOpeningHours',
      'nationalPhoneNumber',
      'websiteURI',
      'googleMapsURI',
      'types',
    ];

    const run = async () => {
      try {
        // Prefer Places API (New) Text Search so Indian doctor listings, specialist clinics, and hospitals
        // are all discovered accurately even when primary type is medical_clinic or hospital.
        const useTextSearch =
          emergency || specialty !== 'all' || category !== 'all';

        const response = useTextSearch
          ? await placesLib.Place.searchByText({
              textQuery,
              fields,
              locationBias: {
                center: { lat, lng },
                radius: requestRadius,
              },
              isOpenNow: openNow ? true : undefined,
              region: 'IN',
              maxResultCount: 15,
              internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
            })
          : await placesLib.Place.searchNearby({
              fields,
              locationRestriction: {
                center: { lat, lng },
                radius: requestRadius,
              },
              includedPrimaryTypes,
              maxResultCount: 15,
              internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
            });

        if (cancelled) return;
        const places = response?.places ?? [];
        const mapped = await Promise.all(
          places.map(async (place) => {
            let resolvedIsOpen: boolean | undefined;
            if (place.regularOpeningHours?.periods?.length) {
              try {
                resolvedIsOpen = await place.isOpen();
              } catch {
                resolvedIsOpen = undefined;
              }
            }
            return mapGooglePlaceToProvider(place, fallbackCity, resolvedIsOpen);
          })
        );
        if (cancelled) return;
        lastFetchedKeyRef.current = triggerKey;
        const clean = mapped.filter(
          (item): item is HealthcareProvider => item !== null
        );
        callbacksRef.current.onResults(clean);
      } catch (err: unknown) {
        if (cancelled) return;
        lastFetchedKeyRef.current = triggerKey;
        if (isQuotaExceededError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          callbacksRef.current.onError(
            'Live Google Maps search quota reached. Please try again later.'
          );
        } else {
          callbacksRef.current.onError(
            'Unable to fetch live nearby places right now. Please try refreshing.'
          );
        }
      } finally {
        if (inFlightRef.current?.key === triggerKey) {
          inFlightRef.current = null;
        }
        if (!cancelled) {
          callbacksRef.current.onLoading(false);
        }
      }
    };

    const promise = run();
    inFlightRef.current = { key: triggerKey, promise };

    return () => {
      cancelled = true;
    };
  }, [
    triggerKey,
    placesLib,
    lat,
    lng,
    category,
    specialty,
    emergency,
    openNow,
    radiusKm,
    fallbackCity,
  ]);

  return null;
}

export function CareNearMap({
  center,
  centerLabel,
  results,
  selectedProviderId,
  hasMapsKey,
  onSelectProvider,
  onViewDetails,
  liveSearchTriggerKey,
  liveSearchParams,
  onLiveResults,
  onLiveLoading,
  onLiveError,
}: CareNearMapProps) {
  const [mapLoadError, setMapLoadError] = useState(false);

  useEffect(() => {
    const onQuota = () => setMapLoadError(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  if (!hasMapsKey) {
    return (
      <div className="flex h-full min-h-[380px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#8DBDB4] bg-[#EEF4FD] p-8 text-center">
        <p className="font-display text-[1.1rem] font-semibold text-[#1B2421]">
          Google Maps key not configured
        </p>
        <p className="mt-2 max-w-sm text-[13px] text-[#55605B]">
          Add <code className="font-mono text-[12px]">VITE_GOOGLE_MAPS_API_KEY</code> to
          enable the interactive map centered on {centerLabel}.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[380px] w-full overflow-hidden rounded-none lg:rounded-none bg-[#E6EEEC]">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        defaultCenter={center}
        defaultZoom={12}
        gestureHandling="greedy"
        disableDefaultUI
        clickableIcons={false}
        className="h-full w-full"
      >
        {/* User Location Marker */}
        <AdvancedMarker
          position={center}
          title={`Selected location: ${centerLabel}`}
          zIndex={5}
        >
          <div className="relative flex h-6 w-6 items-center justify-center">
            <span className="h-6 w-6 rounded-full bg-[#175CD3]/20" />
            <span className="absolute h-3.5 w-3.5 rounded-full border-2 border-white bg-[#2563EB] shadow-md" />
          </div>
        </AdvancedMarker>

        {/* Provider Markers */}
        {results.map((item) => (
          <ProviderMarker
            key={item.provider.id}
            item={item}
            selected={selectedProviderId === item.provider.id}
            onSelect={(id) => onSelectProvider(id)}
            onClose={() => onSelectProvider(null)}
            onViewDetails={onViewDetails}
          />
        ))}

        <MapController
          center={center}
          results={results}
          selectedProviderId={selectedProviderId}
        />

        <LivePlacesFetcher
          triggerKey={liveSearchTriggerKey}
          center={center}
          category={liveSearchParams.category}
          specialty={liveSearchParams.specialty}
          emergency={liveSearchParams.emergency}
          openNow={liveSearchParams.openNow}
          radiusKm={liveSearchParams.radiusKm}
          fallbackCity={liveSearchParams.fallbackCity}
          onResults={onLiveResults}
          onLoading={onLiveLoading}
          onError={onLiveError}
        />
      </GoogleMap>

      {/* Subtle legend pill */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 rounded-full border border-[#E6E1D6] bg-white/95 px-3 py-1.5 text-[11px] font-medium text-[#1B2421] shadow-sm backdrop-blur-sm">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#175CD3]" />
          Provider
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#B91C1C]" />
          Emergency
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
          {centerLabel}
        </span>
      </div>

      {mapLoadError && (
        <div className="pointer-events-none absolute bottom-4 left-3 right-14 z-10 rounded-xl border border-amber-200 bg-amber-50/95 px-3 py-2 text-[11px] text-amber-900 shadow-sm">
          Map tile quota reached — provider list and directions links remain available.
        </div>
      )}
    </div>
  );
}
