import { useState, useRef, useEffect, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  LocateFixed,
  Mic,
  MicOff,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { type Translations } from '../data/i18n';
import { SEARCH_EXAMPLES } from '../data/tamilNaduData';
import { type Language, type UserLocation } from '../types/healthcare';
import { getAutocompleteSuggestions } from '../utils/searchPreview';

interface HeroSectionProps {
  t: Translations;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  location: UserLocation;
  locating: boolean;
  onUseMyLocation: () => void;
  onOpenLocation?: () => void;
  onSearch: (query: string) => void;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

const LANGUAGES: { id: Language; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'ta', label: 'தமிழ்' },
  { id: 'hi', label: 'हिन्दी' },
];

export function HeroSection({
  t,
  language,
  onLanguageChange,
  location,
  locating,
  onUseMyLocation,
  onOpenLocation,
  onSearch,
}: HeroSectionProps) {
  const [query, setQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const inputWrapRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const suggestions = getAutocompleteSuggestions(query);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (inputWrapRef.current && !inputWrapRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setShowSuggestions(false);
    onSearch(query);
  };

  const handleVoiceSearch = () => {
    setVoiceNotice(null);
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNotice('Voice search is not supported in this browser. Please type your request instead.');
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = language === 'ta' ? 'ta-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setQuery(transcript);
          setShowSuggestions(false);
          onSearch(transcript);
        }
      };
      recognition.onerror = () => {
        setListening(false);
        setVoiceNotice('Could not capture voice input. Please try typing your search.');
      };
      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setVoiceNotice('Voice search is unavailable right now. Please type your search.');
    }
  };

  const examples = SEARCH_EXAMPLES[language];

  return (
    <section
      id="home"
      className="bg-[#FBF9F5] px-5 pt-12 pb-16 sm:px-8 sm:pt-18 sm:pb-20"
    >
      <div className="mx-auto max-w-[820px] text-center">
        {/* Quiet top context row */}
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <p className="text-[13px] font-medium text-[#55605B]">
            {t.hero.regionNote}
          </p>
          <span aria-hidden="true" className="hidden h-3 w-px bg-[#D8D1C2] sm:inline-block" />
          <div
            role="group"
            aria-label="Select display language"
            className="inline-flex items-center gap-3 text-[13px]"
          >
            {LANGUAGES.map((lang) => {
              const active = language === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => onLanguageChange(lang.id)}
                  className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'font-semibold text-[#175CD3] underline underline-offset-4 decoration-[#175CD3]'
                      : 'font-medium text-[#757F7A] hover:text-[#1B2421]'
                  }`}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Display headline (no image, pure typographic warmth) */}
        <h1
          className="mt-7 font-display font-semibold tracking-[-0.025em] leading-[1.06] text-[#1B2421]"
          style={{ fontSize: 'clamp(2.5rem, 5.4vw, 4.25rem)', textWrap: 'balance' }}
        >
          {t.hero.headline}
        </h1>

        <p className="mx-auto mt-5 max-w-[54ch] text-[16px] leading-[1.65] text-[#55605B] sm:text-[18px]">
          {t.hero.subtitle}
        </p>

        {/* Single dominant search bar */}
        <div ref={inputWrapRef} className="relative mx-auto mt-10 max-w-[740px] text-left">
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[#D8D1C2] bg-white p-2 shadow-[0_8px_30px_rgba(27,36,33,0.06)] transition-all focus-within:border-[#175CD3] focus-within:shadow-[0_10px_36px_rgba(23,92,211,0.12)]"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-2.5 px-3">
                <Search className="h-5 w-5 shrink-0 text-[#757F7A]" aria-hidden="true" />
                <label htmlFor="carenear-ai-search" className="sr-only">
                  {t.hero.searchPlaceholder}
                </label>
                <input
                  id="carenear-ai-search"
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowSuggestions(true);
                    if (voiceNotice) setVoiceNotice(null);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder={t.hero.searchPlaceholder}
                  autoComplete="off"
                  className="h-12 w-full bg-transparent text-[15px] text-[#1B2421] placeholder:text-[#757F7A] focus:outline-none sm:text-[16px]"
                />
                <button
                  type="button"
                  onClick={handleVoiceSearch}
                  aria-label={listening ? 'Stop voice search' : 'Search by voice'}
                  title={listening ? 'Stop voice search' : 'Voice search'}
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    listening
                      ? 'bg-[#B91C1C] text-white'
                      : 'text-[#55605B] hover:bg-[#EEF4FD] hover:text-[#175CD3]'
                  }`}
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
              </div>

              <div className="flex items-center gap-2 border-t border-[#F0ECE2] pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-2">
                <button
                  type="button"
                  onClick={onUseMyLocation}
                  disabled={locating}
                  aria-live="polite"
                  className={`inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-medium transition-colors disabled:opacity-70 sm:flex-none whitespace-nowrap shrink-0 cursor-pointer ${
                    !locating && location.source === 'gps'
                      ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#15803D] hover:border-[#15803D]'
                      : !locating && location.source === 'manual'
                      ? 'border-[#C7DAFA] bg-[#EEF4FD] text-[#175CD3] hover:border-[#175CD3]'
                      : 'border-[#E6E1D6] bg-[#FBF9F5] text-[#1B2421] hover:border-[#175CD3] hover:bg-white'
                  }`}
                >
                  {locating ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#175CD3]" aria-hidden="true" />
                  ) : location.source === 'gps' ? (
                    <CheckCircle2 className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                  ) : (
                    <LocateFixed className="h-4 w-4 text-[#175CD3]" aria-hidden="true" />
                  )}
                  {locating
                    ? 'Locating…'
                    : location.source === 'gps'
                    ? 'Location fetched'
                    : t.hero.useLocation}
                </button>

                <button
                  type="submit"
                  className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#175CD3] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#1248A8] sm:flex-none whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.hero.searchButton}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </form>

          {/* Autocomplete dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <ul
              role="listbox"
              aria-label="Search suggestions"
              className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-xl border border-[#DDD7C9] bg-white shadow-xl"
            >
              {suggestions.map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery(item.query);
                      setShowSuggestions(false);
                      onSearch(item.query);
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-[#F7F5EF] cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 font-medium text-[#1B2421]">
                      {item.kind === 'emergency' ? (
                        <AlertTriangle className="h-4 w-4 text-[#B91C1C]" aria-hidden="true" />
                      ) : (
                        <Search className="h-4 w-4 text-[#757F7A]" aria-hidden="true" />
                      )}
                      {item.label}
                    </span>
                    <span className="max-w-[180px] truncate text-xs text-[#757F7A]">
                      {item.query}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {voiceNotice && (
            <p role="status" className="mt-3 text-center text-xs font-medium text-[#B45309]">
              {voiceNotice}
            </p>
          )}
        </div>

        {/* Plain quick links under search */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <span className="text-[13px] text-[#757F7A]">{t.hero.examplesLabel}</span>
          {examples.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setQuery(example);
                setShowSuggestions(false);
                onSearch(example);
              }}
              className="text-[13px] font-medium text-[#175CD3] underline underline-offset-4 decoration-[#175CD3]/30 transition-colors hover:text-[#1248A8] hover:decoration-[#1248A8] cursor-pointer"
            >
              {example}
            </button>
          ))}
        </div>

        {/* Clear live location status & privacy line */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2 text-[12px] text-[#757F7A]">
          {locating ? (
            <span role="status" className="inline-flex items-center gap-1.5 font-medium text-[#175CD3]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Fetching your current location…
            </span>
          ) : location.source === 'gps' ? (
            <span role="status" className="inline-flex flex-wrap items-center justify-center gap-1.5 font-medium text-[#15803D]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Location fetched: <strong className="text-[#166534]">{location.label}</strong>
                {typeof location.accuracyMeters === 'number'
                  ? ` (±${
                      location.accuracyMeters >= 1000
                        ? `${(location.accuracyMeters / 1000).toFixed(1)} km`
                        : `${location.accuracyMeters} m`
                    })`
                  : ''}
              </span>
              {onOpenLocation && (
                <button
                  type="button"
                  onClick={onOpenLocation}
                  className="ml-1 underline underline-offset-2 text-[#175CD3] hover:text-[#1248A8] cursor-pointer"
                >
                  Change
                </button>
              )}
            </span>
          ) : location.source === 'manual' ? (
            <span role="status" className="inline-flex items-center gap-1.5 font-medium text-[#175CD3]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Showing results near <strong className="text-[#1B2421]">{location.label}</strong>
              </span>
              {onOpenLocation && (
                <button
                  type="button"
                  onClick={onOpenLocation}
                  className="ml-1 underline underline-offset-2 text-[#175CD3] hover:text-[#1248A8] cursor-pointer"
                >
                  Change
                </button>
              )}
            </span>
          ) : (
            <>
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
              <span>{t.hero.privacyNote}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#55605B]">
                Default area: {location.label}
              </span>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
