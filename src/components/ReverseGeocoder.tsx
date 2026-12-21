import { useEffect, useRef } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { type UserLocation } from '../types/healthcare';

interface ReverseGeocoderProps {
  location: UserLocation;
  onResolved: (label: string) => void;
}

/**
 * Resolves raw GPS coordinates into a human-readable neighborhood/city name
 * via Google Maps Geocoding API so the Navbar and Hero clearly confirm the fetched location.
 */
export function ReverseGeocoder({ location, onResolved }: ReverseGeocoderProps) {
  const geocodingLib = useMapsLibrary('geocoding');
  const lastCoordKeyRef = useRef<string | null>(null);
  const onResolvedRef = useRef(onResolved);
  onResolvedRef.current = onResolved;

  const isRawGpsLabel =
    location.source === 'gps' &&
    (location.label === 'GPS location' || location.label === 'Approx. GPS');
  const coordKey = `${location.coordinates.lat.toFixed(4)},${location.coordinates.lng.toFixed(4)}`;

  useEffect(() => {
    if (!geocodingLib || !isRawGpsLabel) return;
    if (lastCoordKeyRef.current === coordKey) return;
    lastCoordKeyRef.current = coordKey;

    let cancelled = false;
    const geocoder = new geocodingLib.Geocoder();

    geocoder
      .geocode({ location: location.coordinates })
      .then(({ results }) => {
        if (cancelled || !results?.length) return;
        const components = results[0].address_components ?? [];
        const pick = (types: string[]) =>
          components.find((c) => types.some((t) => c.types.includes(t)))?.long_name;

        const neighborhood = pick([
          'sublocality_level_1',
          'sublocality',
          'neighborhood',
        ]);
        const city = pick([
          'locality',
          'administrative_area_level_2',
          'administrative_area_level_1',
        ]);

        const label =
          neighborhood && city && neighborhood !== city
            ? `${neighborhood}, ${city}`
            : neighborhood || city;

        if (label) {
          onResolvedRef.current(label);
        }
      })
      .catch(() => {
        // Keep clean GPS fallback label if geocoding fails or quota is limited
      });

    return () => {
      cancelled = true;
    };
  }, [geocodingLib, isRawGpsLabel, coordKey, location.coordinates]);

  return null;
}
