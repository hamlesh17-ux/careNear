import { type Coordinates } from '../types/healthcare';

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Calculates great-circle distance in kilometers using the Haversine formula. */
export function calculateDistanceKm(from: Coordinates, to: Coordinates): number {
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) *
      Math.cos(toRadians(to.lat)) *
      Math.sin(dLng / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/** Formats distances for display: "450 m" under 1 km, "2.4 km" at or above 1 km. */
export function formatDistance(km: number): string {
  if (!Number.isFinite(km) || km < 0) return '—';
  if (km < 1) {
    const meters = Math.max(50, Math.round((km * 1000) / 10) * 10);
    return `${meters} m`;
  }
  return `${km.toFixed(1)} km`;
}

export type TravelMode = 'driving' | 'walking' | 'transit';

export function buildDirectionsUrl(
  destination: Coordinates,
  label: string,
  travelMode: TravelMode = 'driving'
): string {
  const query = encodeURIComponent(`${destination.lat},${destination.lng}`);
  const destLabel = encodeURIComponent(label);
  return `https://www.google.com/maps/dir/?api=1&destination=${query}&travelmode=${travelMode}&destination_name=${destLabel}`;
}
