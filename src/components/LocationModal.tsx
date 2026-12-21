import { useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { ExternalLink, Loader2, LocateFixed, MapPin, Search, X } from 'lucide-react';
import { TRANSLATIONS } from '../data/i18n';
import { TAMIL_NADU_DISTRICTS } from '../data/tamilNaduData';
import { type Coordinates, type Language, type UserLocation } from '../types/healthcare';
import { isQuotaExceededError } from '../utils/googlePlaces';

interface LocationModalProps {
  open: boolean;
  language: Language;
  currentLocation: UserLocation;
  locating: boolean;
  locationError: string | null;
  hasMapsKey: boolean;
  onClose: () => void;
  onUseGps: () => void;
  onSelectDistrict: (districtId: string, area?: string) => void;
  onSelectCustomLocation: (label: string, coordinates: Coordinates) => void;
}

interface PlaceSuggestionItem {
  id: string;
  mainText: string;
  secondaryText: string;
  prediction: google.maps.places.PlacePrediction;
}

const TAMIL_NADU_BOUNDS = {
  south: 8.0,
  west: 76.2,
  north: 13.6,
  east: 80.4,
};

interface GooglePlaceSuggestionsProps {
  query: string;
  language: Language;
  origin: Coordinates;
  onSelect: (label: string, coordinates: Coordinates) => void;
}

function GooglePlaceSuggestions({
  query,
  language,
  origin,
  onSelect,
}: GooglePlaceSuggestionsProps) {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const [suggestions, setSuggestions] = useState<PlaceSuggestionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectingId, setSelectingId] = useState<string | null>(null);

  const trimmed = query.trim();

  useEffect(() => {
    if (!placesLib || trimmed.length < 3) {
      sessionTokenRef.current = null;
      setSuggestions([]);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const request: google.maps.places.AutocompleteRequest = {
          input: trimmed,
          sessionToken: sessionTokenRef.current,
          includedRegionCodes: ['in'],
          locationBias: TAMIL_NADU_BOUNDS,
          origin,
          language,
          region: 'IN',
          internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
        };
        const response =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions(request);
        if (cancelled) return;
        const mapped: PlaceSuggestionItem[] = [];
        for (const item of response?.suggestions ?? []) {
          const pred = item.placePrediction;
          if (!pred) continue;
          const fallbackText = pred.text?.text ?? '';
          const mainText = pred.mainText?.text || fallbackText;
          if (!mainText) continue;
          mapped.push({
            id: pred.placeId,
            mainText,
            secondaryText: pred.secondaryText?.text || '',
            prediction: pred,
          });
        }
        setSuggestions(mapped.slice(0, 5));
      } catch (err: unknown) {
        if (cancelled) return;
        setSuggestions([]);
        if (isQuotaExceededError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setError('Live address lookup quota reached. Select a district below.');
        } else {
          setError('Unable to load live address suggestions right now.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, trimmed, language, origin.lat, origin.lng]);

  const handleChooseSuggestion = async (item: PlaceSuggestionItem) => {
    setSelectingId(item.id);
    setError(null);
    try {
      const place = item.prediction.toPlace();
      await place.fetchFields({
        fields: ['location', 'displayName', 'formattedAddress'],
      });
      // Reset session token after a completed place selection
      sessionTokenRef.current = null;
      if (!place.location) {
        setError('Could not read coordinates for that place. Try another match.');
        return;
      }
      const label = place.displayName || item.mainText;
      onSelect(label, { lat: place.location.lat(), lng: place.location.lng() });
    } catch (err: unknown) {
      if (isQuotaExceededError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        setError('Live address lookup quota reached. Select a district below.');
      } else {
        setError('Could not fetch details for that address.');
      }
    } finally {
      setSelectingId(null);
    }
  };

  if (trimmed.length < 3) return null;

  return (
    <div className="mt-3 rounded-2xl border border-[#C7DAFA] bg-[#FBF9F5] p-2">
      <div className="flex items-center justify-between px-2 py-1">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#175CD3]">
          Matching addresses
        </span>
        {loading && (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#175CD3]" aria-hidden="true" />
        )}
      </div>

      {error && (
        <p className="px-2 py-1.5 text-[12px] text-[#92400E]">{error}</p>
      )}

      {!loading && !error && suggestions.length === 0 && (
        <p className="px-2 py-1.5 text-[12px] text-[#757F7A]">
          No exact Google Maps match found for &ldquo;{trimmed}&rdquo;.
        </p>
      )}

      {suggestions.length > 0 && (
        <div className="divide-y divide-[#E2ECE9]">
          {suggestions.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={selectingId === item.id}
              onClick={() => {
                void handleChooseSuggestion(item);
              }}
              className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-white disabled:opacity-60 cursor-pointer"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[13px] font-semibold text-[#1B2421] truncate">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#175CD3]" aria-hidden="true" />
                  <span className="truncate">{item.mainText}</span>
                </p>
                {item.secondaryText && (
                  <p className="mt-0.5 pl-5 text-[11px] text-[#757F7A] truncate">
                    {item.secondaryText}
                  </p>
                )}
              </div>
              {selectingId === item.id && (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#175CD3]" aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
      )}

      <p className="mt-1 px-2 text-right text-[10px] text-[#757F7A]">
        Powered by Google Maps
      </p>
    </div>
  );
}

export function LocationModal({
  open,
  language,
  currentLocation,
  locating,
  locationError,
  hasMapsKey,
  onClose,
  onUseGps,
  onSelectDistrict,
  onSelectCustomLocation,
}: LocationModalProps) {
  const [filter, setFilter] = useState('');
  const lm = TRANSLATIONS[language].locationModal;

  if (!open) return null;

  const q = filter.trim().toLowerCase();
  const filteredDistricts = TAMIL_NADU_DISTRICTS.filter((d) => {
    if (!q) return true;
    return (
      d.name.toLowerCase().includes(q) ||
      d.tamilName.includes(filter.trim()) ||
      d.pinSample.startsWith(q) ||
      d.areas.some((a) => a.toLowerCase().includes(q))
    );
  });

  const mapsCheckUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${currentLocation.coordinates.lat},${currentLocation.coordinates.lng}`
  )}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
      className="fixed inset-0 z-[55] flex items-center justify-center bg-[#1B2421]/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6E1D6] px-6 py-4">
          <h2
            id="location-modal-title"
            className="font-display text-[1.2rem] font-semibold text-[#1B2421]"
          >
            {lm.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={lm.closeAria}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#55605B] hover:bg-[#F5F2EB] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          <button
            type="button"
            onClick={onUseGps}
            disabled={locating}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#175CD3] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1248A8] disabled:opacity-60 cursor-pointer"
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
            {locating ? lm.locating : lm.useGps}
          </button>

          <p className="mt-2 text-center text-[12px] text-[#757F7A]">
            {lm.privacyCaption}
          </p>

          {currentLocation.source === 'gps' && (
            <div className="mt-4 rounded-xl border border-[#C7DAFA] bg-[#EEF4FD] px-3.5 py-2.5 text-[12px] text-[#1B2421]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                  {lm.gpsFix}:{' '}
                  <span className="font-mono tabular-nums">
                    {currentLocation.coordinates.lat.toFixed(5)},{' '}
                    {currentLocation.coordinates.lng.toFixed(5)}
                  </span>
                </p>
                <a
                  href={mapsCheckUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#175CD3] hover:underline"
                >
                  {lm.checkOnMap}
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
              {typeof currentLocation.accuracyMeters === 'number' && (
                <p className="mt-1 text-[#55605B]">
                  Reported accuracy:{' '}
                  <span className="font-mono font-medium tabular-nums">
                    ±
                    {currentLocation.accuracyMeters >= 1000
                      ? `${(currentLocation.accuracyMeters / 1000).toFixed(1)} km`
                      : `${currentLocation.accuracyMeters} m`}
                  </span>
                  {currentLocation.accuracyMeters > 250
                    ? ' — your browser returned a coarse Wi-Fi/ISP location. Search your exact street or PIN code below.'
                    : ' — high-accuracy GPS fix active.'}
                </p>
              )}
            </div>
          )}

          {locationError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#991B1B]"
            >
              {locationError} Search your exact address or choose a Tamil Nadu district below.
            </div>
          )}

          <div className="mt-6">
            <label htmlFor="district-search" className="text-[13px] font-semibold text-[#1B2421]">
              {hasMapsKey ? lm.searchLabelMaps : lm.searchLabelPlain}
            </label>
            <div className="mt-2 flex items-center gap-2 rounded-lg border border-[#D8D1C2] bg-[#FBF9F5] px-3.5 focus-within:border-[#175CD3] focus-within:bg-white">
              <Search className="h-4 w-4 text-[#757F7A]" aria-hidden="true" />
              <input
                id="district-search"
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder={lm.searchPlaceholder}
                className="h-10 w-full bg-transparent text-sm text-[#1B2421] placeholder:text-[#757F7A] focus:outline-none"
              />
            </div>

            {hasMapsKey && (
              <GooglePlaceSuggestions
                query={filter}
                language={language}
                origin={currentLocation.coordinates}
                onSelect={(label, coords) => {
                  onSelectCustomLocation(label, coords);
                  setFilter('');
                  onClose();
                }}
              />
            )}
          </div>

          <p className="mt-5 text-[11px] font-semibold uppercase tracking-wide text-[#757F7A]">
            {lm.quickDistricts}
          </p>
          <div className="mt-2 divide-y divide-[#EFECE4]">
            {filteredDistricts.length === 0 ? (
              <p className="py-4 text-center text-sm text-[#757F7A]">
                {lm.noMatch}
              </p>
            ) : (
              filteredDistricts.map((district) => {
                const isSelected =
                  currentLocation.source !== 'gps' &&
                  currentLocation.districtId === district.id;
                const displayName =
                  language === 'ta'
                    ? district.tamilName
                    : language === 'hi'
                    ? district.hindiName
                    : district.name;
                return (
                  <button
                    key={district.id}
                    type="button"
                    onClick={() => {
                      onSelectDistrict(district.id);
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-[#FBF9F5] px-3 rounded-xl cursor-pointer ${
                      isSelected ? 'bg-[#EEF4FD]' : ''
                    }`}
                  >
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-[#1B2421]">
                        <MapPin
                          className={`h-3.5 w-3.5 ${
                            isSelected ? 'text-[#175CD3]' : 'text-[#757F7A]'
                          }`}
                          aria-hidden="true"
                        />
                        {displayName}
                      </p>
                      <p className="mt-0.5 pl-5 text-[12px] text-[#64748B]">
                        {district.areas.slice(0, 3).join(', ')}
                      </p>
                    </div>
                    <span className="font-mono text-[12px] text-[#64748B] tabular-nums shrink-0">
                      {district.pinSample}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
