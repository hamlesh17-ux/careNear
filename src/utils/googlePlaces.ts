import {
  type HealthcareProvider,
  type ProviderType,
  type SpecialtyId,
} from '../types/healthcare';

export function isQuotaExceededError(err: unknown): boolean {
  if (!err) return false;
  if (typeof err === 'object') {
    const obj = err as {
      status?: unknown;
      code?: unknown;
      message?: unknown;
      name?: unknown;
    };
    if (obj.status === 429 || obj.code === 429) return true;
    const combined = `${String(obj.status ?? '')} ${String(obj.code ?? '')} ${String(
      obj.message ?? ''
    )} ${String(obj.name ?? '')}`.toUpperCase();
    return (
      combined.includes('RESOURCE_EXHAUSTED') ||
      combined.includes('OVER_QUERY_LIMIT') ||
      combined.includes('QUOTAEXCEEDEDERROR') ||
      combined.includes('OVERQUOTAMAPERROR')
    );
  }
  const text = String(err).toUpperCase();
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('QUOTAEXCEEDEDERROR')
  );
}

const SPECIALTY_SEARCH_TERMS: Record<SpecialtyId, string> = {
  'general-physician': 'general physician doctor clinic',
  cardiology: 'cardiologist heart doctor clinic hospital',
  dermatology: 'dermatologist skin doctor clinic',
  dentistry: 'dentist dental clinic doctor',
  neurology: 'neurologist brain doctor clinic hospital',
  orthopedics: 'orthopedic bone doctor clinic hospital',
  ophthalmology: 'ophthalmologist eye doctor hospital clinic',
  pediatrics: 'pediatrician child specialist doctor clinic',
  gynecology: 'gynecologist women doctor clinic hospital',
  ent: 'ENT specialist ear nose throat doctor clinic',
  psychiatry: 'psychiatrist mental health doctor clinic',
  urology: 'urologist doctor clinic hospital',
  gastroenterology: 'gastroenterologist stomach doctor clinic hospital',
};

export function buildLiveSearchTextQuery(
  category: ProviderType | 'all',
  specialty: SpecialtyId | 'all',
  emergency: boolean
): string {
  if (emergency) return '24 hour emergency hospital';
  if (specialty !== 'all') {
    return SPECIALTY_SEARCH_TERMS[specialty] || `${specialty.replace(/-/g, ' ')} doctor`;
  }
  if (category === 'doctor') return 'doctor specialist clinic';
  if (category === 'clinic') return 'medical clinic doctor';
  if (category === 'pharmacy') return 'pharmacy medical store';
  if (category === 'diagnostic') return 'diagnostic center lab scan';
  if (category === 'hospital') return 'hospital';
  return 'doctors clinics hospitals';
}

export function getIncludedPrimaryTypes(
  category: ProviderType | 'all',
  specialty: SpecialtyId | 'all',
  emergency: boolean
): string[] {
  if (emergency) return ['hospital'];
  if (specialty === 'dentistry') return ['dentist', 'dental_clinic'];
  if (category === 'pharmacy') return ['pharmacy', 'drugstore'];
  if (category === 'diagnostic') return ['medical_lab', 'hospital'];
  if (category === 'hospital') return ['hospital'];
  if (category === 'doctor') return ['doctor', 'medical_clinic', 'hospital'];
  if (category === 'clinic') return ['medical_clinic', 'doctor'];
  return ['hospital', 'medical_clinic', 'doctor', 'dentist', 'pharmacy'];
}

export function mapGooglePlaceToProvider(
  place: google.maps.places.Place,
  fallbackCity: string,
  resolvedIsOpen?: boolean
): HealthcareProvider | null {
  if (!place.location || !place.id) return null;

  const lat = place.location.lat();
  const lng = place.location.lng();
  const types = place.types ?? [];

  let providerType: ProviderType = 'clinic';
  let specialty: HealthcareProvider['specialty'] = 'multispecialty';
  let specialtyLabel = 'Healthcare Facility';

  if (types.includes('hospital') || types.includes('emergency_room')) {
    providerType = 'hospital';
    specialty = 'multispecialty';
    specialtyLabel = 'Hospital';
  } else if (types.includes('dentist') || types.includes('dental_clinic')) {
    providerType = 'clinic';
    specialty = 'dentistry';
    specialtyLabel = 'Dentistry';
  } else if (types.includes('pharmacy') || types.includes('drugstore')) {
    providerType = 'pharmacy';
    specialty = 'pharmacy';
    specialtyLabel = 'Pharmacy';
  } else if (types.includes('medical_lab')) {
    providerType = 'diagnostic';
    specialty = 'diagnostics';
    specialtyLabel = 'Diagnostic Center';
  } else if (types.includes('doctor')) {
    providerType = 'doctor';
    specialty = 'general-physician';
    specialtyLabel = 'Doctor';
  } else if (types.includes('medical_clinic')) {
    providerType = 'clinic';
    specialty = 'general-physician';
    specialtyLabel = 'Medical Clinic';
  }

  const address = place.formattedAddress ?? 'Information not available';
  const addressParts = address
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  const area = addressParts.length >= 2 ? addressParts[0] : fallbackCity;
  const city =
    addressParts.length >= 3
      ? addressParts[addressParts.length - 3].replace(/\d{6}/g, '').trim() ||
        fallbackCity
      : fallbackCity;

  const weekdayDescriptions = place.regularOpeningHours?.weekdayDescriptions ?? [];
  const openingHours =
    weekdayDescriptions.length > 0
      ? weekdayDescriptions[0]
      : 'Information not available';
  const is24Hours = weekdayDescriptions.some((line) =>
    line.toLowerCase().includes('open 24 hours')
  );

  const openStatusKnown = is24Hours || typeof resolvedIsOpen === 'boolean';
  const openNow = is24Hours ? true : Boolean(resolvedIsOpen);

  return {
    id: `gplace-${place.id}`,
    placeId: place.id,
    name: place.displayName ?? 'Healthcare Provider',
    type: providerType,
    specialty,
    specialtyLabel,
    districtId: 'live-google-maps',
    city,
    area,
    address,
    coordinates: { lat, lng },
    rating: typeof place.rating === 'number' ? place.rating : null,
    reviewCount:
      typeof place.userRatingCount === 'number' ? place.userRatingCount : null,
    openNow,
    openStatusKnown,
    is24Hours,
    openingHours,
    phone: place.nationalPhoneNumber ?? null,
    website: place.websiteURI ?? null,
    emergencyAvailable: types.includes('emergency_room'),
    services: types
      .filter((t) => !['point_of_interest', 'establishment', 'health'].includes(t))
      .slice(0, 4)
      .map((t) => t.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())),
    languages: ['Information not available'],
    sourceLabel: 'Google Maps',
    isDevelopmentData: false,
    googleMapsUri: place.googleMapsURI ?? null,
    weeklyHours: weekdayDescriptions.length > 0 ? weekdayDescriptions : undefined,
  };
}
