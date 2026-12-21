import { useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  type Coordinates,
  type HealthcareProvider,
  type ProviderType,
  type SpecialtyId,
} from '../types/healthcare';
import {
  buildLiveSearchTextQuery,
  getIncludedPrimaryTypes,
  isQuotaExceededError,
  mapGooglePlaceToProvider,
} from './googlePlaces';

interface UseLivePlacesOptions {
  enabled: boolean;
  center: Coordinates;
  fallbackCity: string;
  category?: ProviderType | 'all';
  specialty?: SpecialtyId | 'all';
  emergency?: boolean;
  openNow?: boolean;
  radiusKm?: number;
  maxResults?: number;
  customTextQuery?: string;
  onLoaded?: (providers: HealthcareProvider[]) => void;
}

export function useLivePlaces({
  enabled,
  center,
  fallbackCity,
  category = 'all',
  specialty = 'all',
  emergency = false,
  openNow = false,
  radiusKm = 15,
  maxResults = 12,
  customTextQuery,
  onLoaded,
}: UseLivePlacesOptions) {
  const placesLib = useMapsLibrary('places');
  const [providers, setProviders] = useState<HealthcareProvider[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastKeyRef = useRef<string | null>(null);
  const onLoadedRef = useRef(onLoaded);
  onLoadedRef.current = onLoaded;

  const lat = center.lat;
  const lng = center.lng;
  const trimmedCustom = (customTextQuery ?? '').trim();
  const requestKey = `${lat.toFixed(3)},${lng.toFixed(
    3
  )}|${category}|${specialty}|${emergency ? 1 : 0}|${openNow ? 1 : 0}|${radiusKm}|${maxResults}|${trimmedCustom}`;

  useEffect(() => {
    if (!enabled || !placesLib) return;
    if (lastKeyRef.current === requestKey) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    const requestRadius = Math.min(Math.max(radiusKm * 1000, 1000), 50000);
    const textQuery =
      trimmedCustom || buildLiveSearchTextQuery(category, specialty, emergency);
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
        const useTextSearch =
          Boolean(trimmedCustom) ||
          emergency ||
          specialty !== 'all' ||
          category !== 'all';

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
              maxResultCount: maxResults,
              internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
            })
          : await placesLib.Place.searchNearby({
              fields,
              locationRestriction: {
                center: { lat, lng },
                radius: requestRadius,
              },
              includedPrimaryTypes,
              maxResultCount: maxResults,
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

        lastKeyRef.current = requestKey;
        const clean = mapped.filter(
          (item): item is HealthcareProvider => item !== null
        );
        setProviders(clean);
        onLoadedRef.current?.(clean);
      } catch (err: unknown) {
        if (cancelled) return;
        lastKeyRef.current = requestKey;
        setProviders([]);
        if (isQuotaExceededError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setError('Google Maps search quota reached. Please try again later.');
        } else {
          setError('Could not load live places near this location right now.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [
    enabled,
    placesLib,
    requestKey,
    lat,
    lng,
    category,
    specialty,
    emergency,
    openNow,
    radiusKm,
    maxResults,
    trimmedCustom,
    fallbackCity,
  ]);

  const refetch = () => {
    lastKeyRef.current = null;
    setLoading(true);
    setError(null);
    setProviders([]);
    // Trigger re-run by gently toggling error/loading isn't enough if requestKey unchanged,
    // so run direct imperative fetch when needed.
    if (!enabled || !placesLib) {
      setLoading(false);
      return;
    }
    const requestRadius = Math.min(Math.max(radiusKm * 1000, 1000), 50000);
    const textQuery =
      trimmedCustom || buildLiveSearchTextQuery(category, specialty, emergency);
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
    const useTextSearch =
      Boolean(trimmedCustom) ||
      emergency ||
      specialty !== 'all' ||
      category !== 'all';

    void (async () => {
      try {
        const response = useTextSearch
          ? await placesLib.Place.searchByText({
              textQuery,
              fields,
              locationBias: { center: { lat, lng }, radius: requestRadius },
              isOpenNow: openNow ? true : undefined,
              region: 'IN',
              maxResultCount: maxResults,
              internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
            })
          : await placesLib.Place.searchNearby({
              fields,
              locationRestriction: { center: { lat, lng }, radius: requestRadius },
              includedPrimaryTypes,
              maxResultCount: maxResults,
              internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
            });
        const mapped = await Promise.all(
          (response?.places ?? []).map(async (place) => {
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
        lastKeyRef.current = requestKey;
        const clean = mapped.filter(
          (item): item is HealthcareProvider => item !== null
        );
        setProviders(clean);
        onLoadedRef.current?.(clean);
      } catch (err: unknown) {
        if (isQuotaExceededError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setError('Google Maps search quota reached. Please try again later.');
        } else {
          setError('Could not load live places near this location right now.');
        }
      } finally {
        setLoading(false);
      }
    })();
  };

  return { providers, loading, error, refetch };
}
