export type Language = 'en' | 'ta' | 'hi';

export type ProviderType =
  | 'hospital'
  | 'clinic'
  | 'doctor'
  | 'pharmacy'
  | 'diagnostic';

export type SpecialtyId =
  | 'general-physician'
  | 'cardiology'
  | 'dermatology'
  | 'dentistry'
  | 'neurology'
  | 'orthopedics'
  | 'ophthalmology'
  | 'pediatrics'
  | 'gynecology'
  | 'ent'
  | 'psychiatry'
  | 'urology'
  | 'gastroenterology';

export type SortOption = 'recommended' | 'distance' | 'rating' | 'openNow';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface TamilNaduDistrict {
  id: string;
  name: string;
  tamilName: string;
  hindiName: string;
  region: 'North' | 'West' | 'Central' | 'South' | 'East';
  pinSample: string;
  areas: string[];
  coordinates: Coordinates;
}

export interface UserLocation {
  label: string;
  districtId: string | null;
  coordinates: Coordinates;
  source: 'gps' | 'manual' | 'default';
  accuracyMeters?: number | null;
}

export interface HealthcareProvider {
  id: string;
  name: string;
  type: ProviderType;
  specialty: SpecialtyId | 'multispecialty' | 'emergency' | 'diagnostics' | 'pharmacy';
  specialtyLabel: string;
  districtId: string;
  city: string;
  area: string;
  address: string;
  coordinates: Coordinates;
  rating: number | null;
  reviewCount: number | null;
  openNow: boolean;
  is24Hours: boolean;
  openingHours: string;
  phone: string | null;
  website: string | null;
  emergencyAvailable: boolean;
  services: string[];
  languages: string[];
  qualifications?: string | null;
  experienceYears?: number | null;
  hospitalName?: string | null;
  sourceLabel: string;
  isDevelopmentData: boolean;
  placeId?: string | null;
  googleMapsUri?: string | null;
  openStatusKnown?: boolean;
  weeklyHours?: string[];
}

export interface SearchQueryIntent {
  rawQuery: string;
  category: ProviderType | 'all';
  specialty: SpecialtyId | null;
  specialtyLabel: string | null;
  emergency: boolean;
  openNow: boolean;
  radiusKm: number;
  sortBy: SortOption;
  safetyState: 'normal' | 'diagnosis_blocked' | 'emergency_detected' | 'unrecognized';
  explanation: string;
  detectedDistrictId: string | null;
  aiSource?: 'gemini' | 'fallback';
  suggestedQueries?: string[];
}

export interface AutocompleteSuggestion {
  label: string;
  query: string;
  kind: 'specialty' | 'provider' | 'emergency';
}

export type ActiveModal =
  | null
  | { type: 'location' }
  | { type: 'emergency-confirm' }
  | { type: 'auth-preview' }
  | { type: 'legal'; doc: 'privacy' | 'terms' }
  | { type: 'provider-detail'; provider: HealthcareProvider }
  | { type: 'search-results'; emergencyMode?: boolean };
