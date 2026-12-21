import { useState, useCallback, useEffect, useRef } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { QuickCategories } from './components/QuickCategories';
import { EmergencyBanner } from './components/EmergencyBanner';
import { HowItWorks } from './components/HowItWorks';
import { NearbyPreview } from './components/NearbyPreview';
import { TrustPrivacy } from './components/TrustPrivacy';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { LocationModal } from './components/LocationModal';
import { EmergencyModal } from './components/EmergencyModal';
import { ProviderDetailModal } from './components/ProviderDetailModal';
import { SearchResultsDrawer } from './components/SearchResultsDrawer';
import { DirectoryModal } from './components/DirectoryModal';
import { InfoModal } from './components/InfoModal';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ReverseGeocoder } from './components/ReverseGeocoder';
import { SymptomChatbot } from './components/SymptomChatbot';
import { useFirebaseAuth } from './contexts/FirebaseContext';
import { TAMIL_NADU_DISTRICTS } from './data/tamilNaduData';
import { TRANSLATIONS } from './data/i18n';
import {
  type HealthcareProvider,
  type Language,
  type SearchQueryIntent,
  type SpecialtyId,
  type UserLocation,
} from './types/healthcare';
import {
  clearCloudHistory,
  loadCloudFavorites,
  loadCloudHistory,
  loadUserCloudReports,
  removeCloudFavorite,
  saveCloudFavorite,
  saveCloudHistoryEntry,
  submitCloudReport,
  syncUserProfile,
  type CloudHistoryItem,
} from './utils/cloudSync';
import { calculateDistanceKm } from './utils/distance';
import { requestAiSearch } from './utils/aiSearchClient';
import {
  loadProviderReports,
  saveProviderReports,
  type ProviderReport,
} from './utils/reports';
import { parseSearchPreview } from './utils/searchPreview';

const FAVORITES_KEY = 'carenear_l1_favorites';
const HISTORY_KEY = 'carenear_l1_history';

const DEFAULT_LOCATION: UserLocation = {
  label: 'Chennai',
  districtId: 'chennai',
  coordinates: { lat: 13.0827, lng: 80.2707 },
  source: 'default',
};

export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [location, setLocation] = useState<UserLocation>(DEFAULT_LOCATION);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [liveProviderCache, setLiveProviderCache] = useState<Record<string, HealthcareProvider>>({});

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const {
    user,
    authReady,
    isAdmin,
    authBusy,
    authError,
    signInWithGoogle,
    signOutUser,
  } = useFirebaseAuth();

  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [infoModalMode, setInfoModalMode] = useState<null | 'auth-preview' | 'privacy' | 'terms'>(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<HealthcareProvider | null>(null);
  const [searchDrawerOpen, setSearchDrawerOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [directoryMode, setDirectoryMode] = useState<null | 'doctors' | 'hospitals'>(null);
  const [reports, setReports] = useState<ProviderReport[]>(() => loadProviderReports());
  const [cloudHistoryItems, setCloudHistoryItems] = useState<CloudHistoryItem[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [drawerMobileView, setDrawerMobileView] = useState<'list' | 'map'>('list');
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const aiAbortRef = useRef<AbortController | null>(null);
  const [activeIntent, setActiveIntent] = useState<SearchQueryIntent>(() =>
    parseSearchPreview('')
  );

  const mapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
  const hasMapsKey = Boolean(mapsApiKey);
  const t = TRANSLATIONS[language];

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage errors
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(recentSearches));
    } catch {
      // Ignore storage errors
    }
  }, [recentSearches]);

  useEffect(() => {
    saveProviderReports(reports);
  }, [reports]);

  // Sync authenticated user's profile, favorites, search history, and reports with Firestore
  useEffect(() => {
    if (!authReady || !user) {
      setCloudHistoryItems([]);
      setSyncError(null);
      return;
    }

    let cancelled = false;
    const hydrateCloudState = async () => {
      try {
        setSyncError(null);
        await syncUserProfile(user, language);
        const [cloudFavs, cloudHist, cloudReps] = await Promise.all([
          loadCloudFavorites(user.uid),
          loadCloudHistory(user.uid),
          loadUserCloudReports(user.uid),
        ]);
        if (cancelled) return;

        if (cloudFavs.providers.length > 0) {
          setLiveProviderCache((prev) => {
            const next = { ...prev };
            for (const p of cloudFavs.providers) {
              if (!next[p.id]) next[p.id] = p;
            }
            return next;
          });
        }
        setFavorites((prev) => Array.from(new Set([...cloudFavs.ids, ...prev])));

        setCloudHistoryItems(cloudHist);
        if (cloudHist.length > 0) {
          const uniqueCloud = Array.from(
            new Set(cloudHist.map((item) => item.query).filter(Boolean))
          ).slice(0, 8);
          setRecentSearches(uniqueCloud);
        }

        if (cloudReps.length > 0) {
          setReports(cloudReps);
        }
      } catch {
        if (!cancelled) {
          setSyncError('Cloud sync paused — changes remain saved locally for now.');
        }
      }
    };

    void hydrateCloudState();
    return () => {
      cancelled = true;
    };
    // Intentionally sync on auth user transition rather than every language toggle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  const recordSearch = useCallback(
    (query: string) => {
      const trimmed = query.trim();
      if (!trimmed) return;
      setRecentSearches((prev) =>
        [trimmed, ...prev.filter((item) => item !== trimmed)].slice(0, 8)
      );
      if (user) {
        void saveCloudHistoryEntry(user.uid, trimmed)
          .then((saved) => {
            if (saved) {
              setCloudHistoryItems((prev) => [saved, ...prev].slice(0, 20));
            }
          })
          .catch(() => {
            setSyncError('Could not save that search to your account right now.');
          });
      }
    },
    [user]
  );

  const handleClearHistory = useCallback(() => {
    setRecentSearches([]);
    if (user && cloudHistoryItems.length > 0) {
      const idsToClear = cloudHistoryItems.map((item) => item.id);
      setCloudHistoryItems([]);
      void clearCloudHistory(user.uid, idsToClear).catch(() => {
        setSyncError('Could not clear cloud search history right now.');
      });
    }
  }, [user, cloudHistoryItems]);

  const refreshUserReports = useCallback(() => {
    if (!user) return;
    void loadUserCloudReports(user.uid)
      .then((cloudReps) => setReports(cloudReps))
      .catch(() => {
        // Leave existing state visible if refresh fails
      });
  }, [user]);

  const runAiParse = useCallback(
    async (query: string) => {
      aiAbortRef.current?.abort();
      const trimmed = query.trim();
      if (!trimmed) {
        setAiLoading(false);
        setAiError(null);
        return;
      }

      const controller = new AbortController();
      aiAbortRef.current = controller;
      setAiLoading(true);
      setAiError(null);

      try {
        const aiIntent = await requestAiSearch(
          trimmed,
          language,
          location.label,
          controller.signal
        );
        if (controller.signal.aborted) return;
        setActiveIntent(aiIntent);
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to reach CareNear AI search right now.';
        setAiError(message);
      } finally {
        if (aiAbortRef.current === controller) {
          aiAbortRef.current = null;
          setAiLoading(false);
        }
      }
    },
    [language, location.label]
  );

  useEffect(() => {
    return () => {
      aiAbortRef.current?.abort();
    };
  }, []);

  const handleSearch = useCallback(
    (query: string, initialView: 'list' | 'map' = 'list') => {
      const previewIntent: SearchQueryIntent = {
        ...parseSearchPreview(query),
        aiSource: 'fallback',
      };
      setActiveIntent(previewIntent);
      setDrawerMobileView(initialView);
      if (query.trim()) recordSearch(query);
      setSearchDrawerOpen(true);
      void runAiParse(query);
    },
    [recordSearch, runAiParse]
  );

  const handleSelectSpecialty = useCallback(
    (_id: SpecialtyId, label: string) => {
      handleSearch(`${label} near me`);
    },
    [handleSearch]
  );

  const handleSelectDistrict = useCallback((districtId: string) => {
    const district = TAMIL_NADU_DISTRICTS.find((d) => d.id === districtId);
    if (!district) return;
    setLocation({
      label: district.name,
      districtId: district.id,
      coordinates: district.coordinates,
      source: 'manual',
    });
    setLocationError(null);
  }, []);

  const handleSelectCustomLocation = useCallback(
    (label: string, coordinates: { lat: number; lng: number }) => {
      setLocation({
        label,
        districtId: null,
        coordinates,
        source: 'manual',
        accuracyMeters: null,
      });
      setLocationError(null);
    },
    []
  );

  const applyGpsPosition = useCallback((pos: GeolocationPosition) => {
    const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    const accuracyMeters =
      typeof pos.coords.accuracy === 'number' && Number.isFinite(pos.coords.accuracy)
        ? Math.round(pos.coords.accuracy)
        : null;
    const isExact = accuracyMeters !== null && accuracyMeters <= 250;

    // Preserve exact GPS coordinates and immediately confirm fetched location in Navbar & Hero
    setLocation({
      label: isExact ? 'GPS location' : 'Approx. GPS',
      districtId: null,
      coordinates: coords,
      source: 'gps',
      accuracyMeters,
    });
    setLocating(false);
    setLocationModalOpen(false);
  }, []);

  const handleResolvedGpsLabel = useCallback((resolvedLabel: string) => {
    setLocation((prev) => {
      if (prev.source !== 'gps') return prev;
      return { ...prev, label: resolvedLabel };
    });
  }, []);

  const handleUseGps = useCallback(() => {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError('Location access is not supported by this browser.');
      setLocationModalOpen(true);
      return;
    }

    setLocating(true);

    const handleFailure = (err: GeolocationPositionError) => {
      setLocating(false);
      if (err.code === err.PERMISSION_DENIED) {
        setLocationError(
          'Location permission is blocked. Allow location access in your browser site settings (or open CareNear in a standalone tab if viewing an embedded preview).'
        );
      } else if (err.code === err.TIMEOUT) {
        setLocationError(
          'GPS location timed out. Move near a window or retry on a device with GPS enabled.'
        );
      } else {
        setLocationError(
          'Your device could not determine a location fix right now. Check Wi-Fi/GPS settings and try again.'
        );
      }
      setLocationModalOpen(true);
    };

    // Request exact high-accuracy GPS first (fresh fix, no stale cache)
    navigator.geolocation.getCurrentPosition(
      applyGpsPosition,
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          handleFailure(err);
          return;
        }
        // Fallback once to standard network/Wi-Fi positioning if high-accuracy GPS fails or times out
        navigator.geolocation.getCurrentPosition(
          applyGpsPosition,
          handleFailure,
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, [applyGpsPosition]);

  const handleToggleFavorite = useCallback(
    (id: string) => {
      const removing = favorites.includes(id);
      setFavorites((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
      if (!user) return;

      if (removing) {
        void removeCloudFavorite(user.uid, id).catch(() => {
          setSyncError('Could not remove saved provider from your account right now.');
        });
      } else {
        const provider =
          liveProviderCache[id] ||
          (selectedProvider?.id === id ? selectedProvider : null);
        if (provider) {
          void saveCloudFavorite(user.uid, provider).catch(() => {
            setSyncError('Could not save provider to your account right now.');
          });
        }
      }
    },
    [favorites, user, liveProviderCache, selectedProvider]
  );

  const handleSubmitReport = useCallback(
    (report: ProviderReport) => {
      setReports((prev) => [report, ...prev]);
      if (!user) return;
      void submitCloudReport(user, report)
        .then((saved) => {
          setReports((prev) =>
            prev.map((item) => (item.id === report.id ? saved : item))
          );
        })
        .catch(() => {
          setSyncError('Report saved locally, but could not upload to your account.');
        });
    },
    [user]
  );

  const handleViewDetails = useCallback((provider: HealthcareProvider) => {
    if (!provider.isDevelopmentData) {
      setLiveProviderCache((prev) => ({ ...prev, [provider.id]: provider }));
    }
    setSelectedProvider(provider);
  }, []);

  const handleKnownLiveProviders = useCallback((providers: HealthcareProvider[]) => {
    if (providers.length === 0) return;
    setLiveProviderCache((prev) => {
      const next = { ...prev };
      for (const p of providers) {
        next[p.id] = p;
      }
      return next;
    });
  }, []);

  // Single prioritized Escape key handler so closing a top modal never closes drawers behind it
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selectedProvider) {
        setSelectedProvider(null);
      } else if (locationModalOpen) {
        setLocationModalOpen(false);
      } else if (emergencyModalOpen) {
        setEmergencyModalOpen(false);
      } else if (adminModalOpen) {
        setAdminModalOpen(false);
      } else if (infoModalMode) {
        setInfoModalMode(null);
      } else if (directoryMode) {
        setDirectoryMode(null);
      } else if (chatOpen) {
        setChatOpen(false);
      } else if (searchDrawerOpen) {
        aiAbortRef.current?.abort();
        setAiLoading(false);
        setSearchDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    selectedProvider,
    locationModalOpen,
    emergencyModalOpen,
    adminModalOpen,
    infoModalMode,
    directoryMode,
    chatOpen,
    searchDrawerOpen,
  ]);

  const selectedProviderDistance = selectedProvider
    ? calculateDistanceKm(location.coordinates, selectedProvider.coordinates)
    : 0;

  const appContent = (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1B2421]">
      {hasMapsKey && (
        <ReverseGeocoder location={location} onResolved={handleResolvedGpsLabel} />
      )}
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-[70] shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar
        t={t}
        location={location}
        userLabel={user ? user.displayName?.split(' ')[0] || 'Account' : null}
        savedCount={favorites.length}
        isAdmin={isAdmin}
        onOpenLocation={() => setLocationModalOpen(true)}
        onOpenEmergency={() => setEmergencyModalOpen(true)}
        onOpenDoctors={() => setDirectoryMode('doctors')}
        onOpenHospitals={() => setDirectoryMode('hospitals')}
        onOpenAuth={() => setInfoModalMode('auth-preview')}
        onOpenAdmin={() => setAdminModalOpen(true)}
      />

      <main>
        <HeroSection
          t={t}
          language={language}
          onLanguageChange={setLanguage}
          location={location}
          locating={locating}
          onUseMyLocation={handleUseGps}
          onOpenLocation={() => setLocationModalOpen(true)}
          onSearch={handleSearch}
        />

        <QuickCategories
          t={t}
          language={language}
          onSelectSpecialty={handleSelectSpecialty}
        />

        <NearbyPreview
          t={t}
          location={location}
          hasMapsKey={hasMapsKey}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          onViewDetails={handleViewDetails}
          onViewAllResults={() => handleSearch('', 'list')}
          onOpenMap={() => handleSearch('', 'map')}
          onLiveProvidersLoaded={handleKnownLiveProviders}
        />

        <EmergencyBanner
          t={t}
          onOpenEmergency={() => setEmergencyModalOpen(true)}
        />

        <HowItWorks
          t={t}
          language={language}
          onSelectSpecialty={handleSelectSpecialty}
          onSelectDistrict={(districtId) => {
            handleSelectDistrict(districtId);
            const target = document.getElementById('nearby');
            target?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        <TrustPrivacy t={t} />
      </main>

      <Footer
        t={t}
        language={language}
        onLanguageChange={setLanguage}
        onOpenLegal={(doc) => setInfoModalMode(doc)}
        onOpenEmergency={() => setEmergencyModalOpen(true)}
      />

      <MobileBottomNav
        t={t}
        onHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onSearch={() => handleSearch('', 'list')}
        onMap={() => handleSearch('', 'map')}
        onFavorites={() => setInfoModalMode('auth-preview')}
        onProfile={() => setInfoModalMode('auth-preview')}
      />

      <OfflineIndicator />

      <DirectoryModal
        mode={directoryMode}
        t={t}
        location={location}
        hasMapsKey={hasMapsKey}
        onSwitchMode={setDirectoryMode}
        onClose={() => setDirectoryMode(null)}
        onViewDetails={handleViewDetails}
        onSearchLive={(query, view) => handleSearch(query, view ?? 'map')}
        onLiveProvidersLoaded={handleKnownLiveProviders}
      />

      <SearchResultsDrawer
        open={searchDrawerOpen}
        t={t}
        intent={activeIntent}
        location={location}
        favorites={favorites}
        hasMapsKey={hasMapsKey}
        aiLoading={aiLoading}
        aiError={aiError}
        initialMobileView={drawerMobileView}
        onClose={() => {
          aiAbortRef.current?.abort();
          setAiLoading(false);
          setSearchDrawerOpen(false);
        }}
        onNewSearch={(query) => handleSearch(query, 'list')}
        onRetryAi={() => {
          void runAiParse(activeIntent.rawQuery);
        }}
        onToggleFavorite={handleToggleFavorite}
        onViewDetails={handleViewDetails}
        onLiveProvidersLoaded={handleKnownLiveProviders}
        onOpenEmergency={() => {
          setSearchDrawerOpen(false);
          setEmergencyModalOpen(true);
        }}
      />

      <LocationModal
        open={locationModalOpen}
        language={language}
        currentLocation={location}
        locating={locating}
        locationError={locationError}
        hasMapsKey={hasMapsKey}
        onClose={() => setLocationModalOpen(false)}
        onUseGps={handleUseGps}
        onSelectDistrict={handleSelectDistrict}
        onSelectCustomLocation={handleSelectCustomLocation}
      />

      <EmergencyModal
        open={emergencyModalOpen}
        t={t}
        location={location}
        hasMapsKey={hasMapsKey}
        onClose={() => setEmergencyModalOpen(false)}
        onOpenEmergencyMap={() => handleSearch('Emergency hospital open now', 'map')}
        onViewDetails={handleViewDetails}
        onLiveProvidersLoaded={handleKnownLiveProviders}
      />

      <InfoModal
        mode={infoModalMode}
        user={user}
        isAdmin={isAdmin}
        authBusy={authBusy}
        authError={authError}
        syncError={syncError}
        favorites={favorites}
        recentSearches={recentSearches}
        reports={reports}
        extraProviders={Object.values(liveProviderCache)}
        onClose={() => setInfoModalMode(null)}
        onSignIn={() => {
          void signInWithGoogle();
        }}
        onSignOut={() => {
          void signOutUser();
        }}
        onOpenAdmin={() => setAdminModalOpen(true)}
        onClearHistory={handleClearHistory}
        onClearReports={() => setReports([])}
        onRunSearch={(query) => handleSearch(query, 'list')}
        onSelectProvider={handleViewDetails}
      />

      <AdminDashboardModal
        open={adminModalOpen}
        isAdmin={isAdmin}
        onClose={() => setAdminModalOpen(false)}
        onReportsChanged={refreshUserReports}
      />

      <SymptomChatbot
        open={chatOpen}
        onOpenChange={setChatOpen}
        language={language}
        location={location}
        hasMapsKey={hasMapsKey}
        onViewDetails={handleViewDetails}
        onOpenSearch={(query, view) => handleSearch(query, view)}
        onOpenEmergency={() => setEmergencyModalOpen(true)}
        onLiveProvidersLoaded={handleKnownLiveProviders}
      />

      <ProviderDetailModal
        t={t}
        provider={selectedProvider}
        distanceKm={selectedProviderDistance}
        isFavorite={selectedProvider ? favorites.includes(selectedProvider.id) : false}
        onToggleFavorite={handleToggleFavorite}
        onSubmitReport={handleSubmitReport}
        onClose={() => setSelectedProvider(null)}
      />
    </div>
  );

  if (!hasMapsKey) {
    return appContent;
  }

  return (
    <APIProvider apiKey={mapsApiKey} language={language} region="IN">
      {appContent}
    </APIProvider>
  );
}
