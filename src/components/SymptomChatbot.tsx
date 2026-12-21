import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  MapPin,
  MessageCircle,
  Mic,
  MicOff,
  Navigation,
  Phone,
  RotateCcw,
  Send,
  Square,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import {
  type HealthcareProvider,
  type Language,
  type UserLocation,
} from '../types/healthcare';
import {
  requestSymptomChat,
  type SymptomChatResponse,
  type SymptomChatTurn,
} from '../utils/aiChatClient';
import { requestSpeechAudio } from '../utils/aiTtsClient';
import { buildDirectionsUrl, calculateDistanceKm, formatDistance } from '../utils/distance';
import { isQuotaExceededError, mapGooglePlaceToProvider } from '../utils/googlePlaces';

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  inputMode?: 'voice' | 'text';
  meta?: SymptomChatResponse;
  providers?: HealthcareProvider[];
  providersLoading?: boolean;
  providersError?: string | null;
}

interface SymptomChatbotProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  language: Language;
  location: UserLocation;
  hasMapsKey: boolean;
  onViewDetails: (provider: HealthcareProvider) => void;
  onOpenSearch: (query: string, initialView: 'list' | 'map') => void;
  onOpenEmergency: () => void;
  onLiveProvidersLoaded: (providers: HealthcareProvider[]) => void;
}

const LANGUAGE_OPTIONS: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'hi', label: 'हिंदी' },
];

const SPECIALTY_LABELS_BY_LANG: Record<Language, Record<string, string>> = {
  en: {
    'general-physician': 'General Physician',
    cardiology: 'Cardiology',
    dermatology: 'Dermatology',
    dentistry: 'Dentistry',
    neurology: 'Neurology',
    orthopedics: 'Orthopedics',
    ophthalmology: 'Ophthalmology',
    pediatrics: 'Pediatrics',
    gynecology: 'Gynecology',
    ent: 'ENT',
    psychiatry: 'Psychiatry',
    urology: 'Urology',
    gastroenterology: 'Gastroenterology',
  },
  ta: {
    'general-physician': 'பொது மருத்துவம்',
    cardiology: 'இதய மருத்துவம்',
    dermatology: 'தோல் மருத்துவம்',
    dentistry: 'பல் மருத்துவம்',
    neurology: 'நரம்பியல் மருத்துவம்',
    orthopedics: 'எலும்பு மருத்துவம்',
    ophthalmology: 'கண் மருத்துவம்',
    pediatrics: 'குழந்தைகள் மருத்துவம்',
    gynecology: 'மகளிர் மருத்துவம்',
    ent: 'காது மூக்கு தொண்டை',
    psychiatry: 'மனநல மருத்துவம்',
    urology: 'சிறுநீரக மருத்துவம்',
    gastroenterology: 'வயிறு குடல் மருத்துவம்',
  },
  hi: {
    'general-physician': 'सामान्य चिकित्सा',
    cardiology: 'हृदय रोग विभाग',
    dermatology: 'त्वचा रोग विभाग',
    dentistry: 'दंत चिकित्सा',
    neurology: 'न्यूरोलॉजी विभाग',
    orthopedics: 'हड्डी रोग विभाग',
    ophthalmology: 'नेत्र रोग विभाग',
    pediatrics: 'बाल रोग विभाग',
    gynecology: 'स्त्री रोग विभाग',
    ent: 'कान नाक गला (ENT)',
    psychiatry: 'मानसिक स्वास्थ्य विभाग',
    urology: 'मूत्र रोग विभाग',
    gastroenterology: 'पेट व पाचन विभाग',
  },
};

const COPY: Record<
  Language,
  {
    fabLabel: string;
    title: string;
    subtitle: string;
    disclaimer: string;
    greeting: string;
    placeholder: string;
    listening: string;
    searchingPlaces: string;
    seeAllMap: string;
    call108: string;
    call112: string;
    emergencyAlert: string;
    emergencyGuide: string;
    suggestedDept: string;
    checkingNear: string;
    starters: string[];
    noVoice: string;
    voiceDenied: string;
    voiceFailed: string;
    noMapsKey: string;
    mapStillLoading: string;
    quotaReached: string;
    placesLoadFailed: string;
    noPlacesFound: string;
    newChat: string;
    directions: string;
    details: string;
    call: string;
    openNow: string;
    closed: string;
    open24: string;
    voiceTag: string;
    openAssistantAria: string;
    closeAssistantAria: string;
    stopVoiceAria: string;
    startVoiceAria: string;
    sendAria: string;
    languageAria: string;
    readAloud: string;
    loadingAloud: string;
    stopAloud: string;
    ttsFailed: string;
  }
> = {
  en: {
    fabLabel: 'Care Assistant',
    title: 'CareNear Assistant',
    subtitle: 'Describe symptoms by voice or text',
    disclaimer:
      'Care navigation only — not a medical diagnosis. Emergencies: call 108 or 112.',
    greeting:
      'Hello! Tell me what symptoms you or a family member are experiencing, by typing or tapping the mic. I will point you to suitable nearby hospitals or clinics.',
    placeholder: 'Describe symptoms, e.g. fever for 2 days...',
    listening: 'Listening... speak your symptoms',
    searchingPlaces: 'Finding nearby hospitals & clinics...',
    seeAllMap: 'See all on map',
    call108: 'Call 108',
    call112: 'Call 112',
    emergencyAlert: 'Emergency Alert',
    emergencyGuide: 'Emergency guide',
    suggestedDept: 'Suggested department',
    checkingNear: 'Checking care options near',
    starters: [
      'I have tooth pain since morning',
      'Fever and cough for 2 days',
      'Blurred vision in one eye',
      'Skin rash on my arm',
    ],
    noVoice:
      'Voice input is not supported in this browser. Please type your symptoms instead.',
    voiceDenied:
      'Microphone permission is blocked. Allow microphone access in your browser settings or type below.',
    voiceFailed: 'Could not capture voice input clearly. Please try again or type below.',
    noMapsKey: 'Live nearby lookup requires Google Maps setup. Try the main search drawer.',
    mapStillLoading: 'Live map search is still loading. Try "See all on map".',
    quotaReached: 'Google Maps search quota reached. Please try again later.',
    placesLoadFailed: 'Could not load nearby hospitals right now. Try "See all on map".',
    noPlacesFound: 'No matching live places were found close by. Try expanding on the map.',
    newChat: 'New chat',
    directions: 'Directions',
    details: 'Details',
    call: 'Call',
    openNow: 'Open now',
    closed: 'Closed',
    open24: '24/7',
    voiceTag: 'Voice',
    openAssistantAria: 'Open CareNear symptom assistant',
    closeAssistantAria: 'Close assistant',
    stopVoiceAria: 'Stop voice input',
    startVoiceAria: 'Speak symptoms',
    sendAria: 'Send message',
    languageAria: 'Chatbot language',
    readAloud: 'Listen',
    loadingAloud: 'Loading...',
    stopAloud: 'Stop',
    ttsFailed: 'Could not play voice right now. Please try again.',
  },
  ta: {
    fabLabel: 'உதவியாளர்',
    title: 'CareNear உதவியாளர்',
    subtitle: 'குரல் அல்லது உரை மூலம் அறிகுறிகளைக் கூறுங்கள்',
    disclaimer:
      'வழிகாட்டல் மட்டுமே — நோய் கண்டறிதல் அல்ல. அவசரத்திற்கு 108 / 112 ஐ அழைக்கவும்.',
    greeting:
      'வணக்கம்! உங்களுக்கு அல்லது குடும்பத்தினருக்கு உள்ள அறிகுறிகளை தட்டச்சு செய்தோ மைக் பொத்தானை அழுத்திப் பேசியோ கூறுங்கள். அருகிலுள்ள மருத்துவமனைகள் அல்லது கிளினிக்குகளைக் காட்டுகிறேன்.',
    placeholder: 'அறிகுறிகளைக் கூறுங்கள், எ.கா. 2 நாளாக காய்ச்சல்...',
    listening: 'கேட்கிறது... உங்கள் அறிகுறிகளைப் பேசுங்கள்',
    searchingPlaces: 'அருகிலுள்ள மருத்துவமனைகளைத் தேடுகிறது...',
    seeAllMap: 'அனைத்தையும் வரைபடத்தில் காண்க',
    call108: '108 அழைக்க',
    call112: '112 அழைக்க',
    emergencyAlert: 'அவசர எச்சரிக்கை',
    emergencyGuide: 'அவசர வழிகாட்டி',
    suggestedDept: 'பரிந்துரைக்கப்படும் பிரிவு',
    checkingNear: 'அருகிலுள்ள விருப்பங்களைப் பார்க்கிறது:',
    starters: [
      'காலையில் இருந்து பல் வலி',
      'இரண்டு நாளாக காய்ச்சல் மற்றும் இருமல்',
      'தோலில் அரிப்பு மற்றும் தடிப்பு',
      'கண் பார்வை மங்கலாக உள்ளது',
    ],
    noVoice: 'இந்த உலாவியில் குரல் உள்ளீடு இல்லை. தயவுசெய்து தட்டச்சு செய்யவும்.',
    voiceDenied:
      'மைக்ரோஃபோன் அனுமதி தடுக்கப்பட்டுள்ளது. அமைப்புகளில் அனுமதிக்கவும் அல்லது தட்டச்சு செய்யவும்.',
    voiceFailed: 'குரல் தெளிவாகப் பதிவாகவில்லை. மீண்டும் முயற்சிக்கவும்.',
    noMapsKey: 'நேரடி இடத் தேடலுக்கு Google Maps அமைப்பு தேவை.',
    mapStillLoading: 'நேரடி வரைபடத் தேடல் ஏற்றப்படுகிறது. "அனைத்தையும் வரைபடத்தில் காண்க" என முயலவும்.',
    quotaReached: 'Google Maps தேடல் வரம்பு முடிந்துவிட்டது. சிறிது நேரம் கழித்து முயலவும்.',
    placesLoadFailed: 'அருகிலுள்ள மருத்துவமனைகளைப் பெற முடியவில்லை. வரைபடத்தில் பார்க்கவும்.',
    noPlacesFound: 'அருகில் பொருந்திய இடங்கள் கிடைக்கவில்லை. வரைபடத்தில் விரிவாகத் தேடுங்கள்.',
    newChat: 'புதிய உரையாடல்',
    directions: 'வழித்தடம்',
    details: 'விவரம்',
    call: 'அழைக்க',
    openNow: 'திறந்துள்ளது',
    closed: 'மூடப்பட்டுள்ளது',
    open24: '24/7',
    voiceTag: 'குரல்',
    openAssistantAria: 'CareNear அறிகுறி உதவியாளரைத் திற',
    closeAssistantAria: 'உதவியாளரை மூடு',
    stopVoiceAria: 'குரல் உள்ளீட்டை நிறுத்து',
    startVoiceAria: 'அறிகுறிகளைப் பேசுங்கள்',
    sendAria: 'செய்தி அனுப்பு',
    languageAria: 'உரையாடல் மொழி',
    readAloud: 'கேள்',
    loadingAloud: 'தயாராகிறது...',
    stopAloud: 'நிறுத்து',
    ttsFailed: 'தற்போது குரல் இயக்க முடியவில்லை. மீண்டும் முயலவும்.',
  },
  hi: {
    fabLabel: 'सहायक',
    title: 'CareNear सहायक',
    subtitle: 'आवाज़ या टेक्स्ट से अपने लक्षण बताएं',
    disclaimer:
      'केवल मार्गदर्शन — निदान नहीं। इमरजेंसी में 108 या 112 पर कॉल करें।',
    greeting:
      'नमस्ते! अपने या परिवार के सदस्य के लक्षण लिखकर या माइक दबाकर बताएं। मैं आपके पास के उपयुक्त अस्पताल या क्लिनिक सुझाऊँगा।',
    placeholder: 'लक्षण लिखें, जैसे 2 दिन से बुखार...',
    listening: 'सुन रहा है... अपने लक्षण बोलें',
    searchingPlaces: 'पास के अस्पताल और क्लिनिक खोज रहे हैं...',
    seeAllMap: 'मैप पर सभी देखें',
    call108: '108 कॉल करें',
    call112: '112 कॉल करें',
    emergencyAlert: 'इमरजेंसी अलर्ट',
    emergencyGuide: 'इमरजेंसी गाइड',
    suggestedDept: 'सुझाया गया विभाग',
    checkingNear: 'पास के विकल्प देख रहे हैं:',
    starters: [
      'सुबह से दांत में दर्द है',
      'दो दिन से बुखार और खांसी है',
      'हाथ पर त्वचा में चकत्ते हैं',
      'आंखों में धुंधला दिख रहा है',
    ],
    noVoice: 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। कृपया टाइप करें।',
    voiceDenied: 'माइक्रोफ़ोन अनुमति बंद है। ब्राउज़र सेटिंग्स में अनुमति दें या टाइप करें।',
    voiceFailed: 'आवाज़ स्पष्ट रूप से रिकॉर्ड नहीं हुई। कृपया फिर कोशिश करें।',
    noMapsKey: 'लाइव स्थान खोजने के लिए Google Maps सेटअप आवश्यक है।',
    mapStillLoading: 'लाइव मैप खोज लोड हो रही है। "मैप पर सभी देखें" पर टैप करें।',
    quotaReached: 'Google Maps खोज सीमा पूरी हो गई है। कृपया बाद में प्रयास करें।',
    placesLoadFailed: 'पास के अस्पताल अभी लोड नहीं हो पाए। मैप पर देखें।',
    noPlacesFound: 'पास में कोई मिलता-जुलता अस्पताल या क्लिनिक नहीं मिला। मैप पर देखें।',
    newChat: 'नई चैट',
    directions: 'रास्ता',
    details: 'विवरण',
    call: 'कॉल',
    openNow: 'खुला है',
    closed: 'बंद',
    open24: '24/7',
    voiceTag: 'आवाज़',
    openAssistantAria: 'CareNear लक्षण सहायक खोलें',
    closeAssistantAria: 'सहायक बंद करें',
    stopVoiceAria: 'वॉइस इनपुट रोकें',
    startVoiceAria: 'लक्षण बोलकर बताएं',
    sendAria: 'संदेश भेजें',
    languageAria: 'चैटबॉट की भाषा',
    readAloud: 'सुनें',
    loadingAloud: 'लोड हो रहा है...',
    stopAloud: 'रोकें',
    ttsFailed: 'अभी आवाज़ चलाना संभव नहीं है। कृपया फिर कोशिश करें।',
  },
};

function makeMessageId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function detectSpeechLanguage(text: string, fallback: Language): Language {
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  return fallback;
}

interface PlacesBridgeProps {
  onReady: (
    searchFn: (query: string, openNow: boolean) => Promise<HealthcareProvider[]>
  ) => void;
  location: UserLocation;
}

/**
 * Only mounted when APIProvider is active (`hasMapsKey === true`) so calling
 * `useMapsLibrary('places')` never throws outside APIProvider.
 */
function PlacesSearchBridge({ onReady, location }: PlacesBridgeProps) {
  const placesLib = useMapsLibrary('places');
  const locationRef = useRef(location);
  locationRef.current = location;

  useEffect(() => {
    if (!placesLib) return;

    const searchFn = async (
      query: string,
      openNow: boolean
    ): Promise<HealthcareProvider[]> => {
      const loc = locationRef.current;
      const response = await placesLib.Place.searchByText({
        textQuery: query,
        fields: [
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
        ],
        locationBias: {
          center: { lat: loc.coordinates.lat, lng: loc.coordinates.lng },
          radius: 25000,
        },
        isOpenNow: openNow ? true : undefined,
        region: 'IN',
        maxResultCount: 6,
        internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
      });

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
          return mapGooglePlaceToProvider(place, loc.label, resolvedIsOpen);
        })
      );

      const clean = mapped.filter((p): p is HealthcareProvider => p !== null);
      return clean
        .sort(
          (a, b) =>
            calculateDistanceKm(loc.coordinates, a.coordinates) -
            calculateDistanceKm(loc.coordinates, b.coordinates)
        )
        .slice(0, 4);
    };

    onReady(searchFn);
  }, [placesLib, onReady]);

  return null;
}

export function SymptomChatbot({
  open,
  onOpenChange,
  language,
  location,
  hasMapsKey,
  onViewDetails,
  onOpenSearch,
  onOpenEmergency,
  onLiveProvidersLoaded,
}: SymptomChatbotProps) {
  const [chatLanguage, setChatLanguage] = useState<Language>(language);
  const c = COPY[chatLanguage];
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: c.greeting,
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const placesSearchRef = useRef<
    ((query: string, openNow: boolean) => Promise<HealthcareProvider[]>) | null
  >(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const finalTranscriptRef = useRef('');

  const handlePlacesReady = useCallback(
    (searchFn: (query: string, openNow: boolean) => Promise<HealthcareProvider[]>) => {
      placesSearchRef.current = searchFn;
    },
    []
  );

  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [loadingSpeechId, setLoadingSpeechId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());

  const stopSpeaking = useCallback(() => {
    ttsAbortRef.current?.abort();
    ttsAbortRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current = null;
    }
    setLoadingSpeechId(null);
    setSpeakingMessageId(null);
  }, []);

  const clearAudioCache = useCallback(() => {
    for (const url of audioCacheRef.current.values()) {
      URL.revokeObjectURL(url);
    }
    audioCacheRef.current.clear();
  }, []);

  const handleToggleSpeak = useCallback(
    async (msg: ChatMessage) => {
      if (speakingMessageId === msg.id || loadingSpeechId === msg.id) {
        stopSpeaking();
        return;
      }

      stopSpeaking();
      setVoiceNotice(null);

      const speechLang = detectSpeechLanguage(msg.text, chatLanguage);
      const cacheKey = `${msg.id}:${speechLang}`;
      const playUrl = (url: string) => {
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          if (audioRef.current === audio) {
            audioRef.current = null;
          }
          setSpeakingMessageId(null);
        };
        audio.onerror = () => {
          if (audioRef.current === audio) {
            audioRef.current = null;
          }
          setSpeakingMessageId(null);
          setVoiceNotice(COPY[chatLanguage].ttsFailed);
        };
        setSpeakingMessageId(msg.id);
        void audio.play().catch(() => {
          if (audioRef.current === audio) {
            audioRef.current = null;
          }
          setSpeakingMessageId(null);
          setVoiceNotice(COPY[chatLanguage].ttsFailed);
        });
      };

      const cachedUrl = audioCacheRef.current.get(cacheKey);
      if (cachedUrl) {
        playUrl(cachedUrl);
        return;
      }

      const controller = new AbortController();
      ttsAbortRef.current = controller;
      setLoadingSpeechId(msg.id);

      try {
        const blob = await requestSpeechAudio(msg.text, speechLang, controller.signal);
        if (controller.signal.aborted) return;
        const objectUrl = URL.createObjectURL(blob);
        audioCacheRef.current.set(cacheKey, objectUrl);
        setLoadingSpeechId(null);
        playUrl(objectUrl);
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        setLoadingSpeechId(null);
        const msgText = err instanceof Error ? err.message : COPY[chatLanguage].ttsFailed;
        setVoiceNotice(msgText || COPY[chatLanguage].ttsFailed);
      } finally {
        if (ttsAbortRef.current === controller) {
          ttsAbortRef.current = null;
        }
      }
    },
    [speakingMessageId, loadingSpeechId, stopSpeaking, chatLanguage]
  );

  // Keep welcome message synced whenever chatbot language changes
  useEffect(() => {
    stopSpeaking();
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome' ? { ...m, text: COPY[chatLanguage].greeting } : m
      )
    );
    setVoiceNotice(null);
  }, [chatLanguage, stopSpeaking]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, sending, open]);

  // Focus text input when opened on desktop; stop voice/speech when closed
  useEffect(() => {
    if (open && window.innerWidth >= 768) {
      window.setTimeout(() => inputRef.current?.focus(), 80);
    }
    if (!open) {
      recognitionRef.current?.stop();
      setListening(false);
      stopSpeaking();
    }
  }, [open, stopSpeaking]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      abortRef.current?.abort();
      stopSpeaking();
      clearAudioCache();
    };
  }, [stopSpeaking, clearAudioCache]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  const sendMessage = useCallback(
    async (rawText: string, inputMode: 'voice' | 'text' = 'text') => {
      const trimmed = rawText.trim();
      if (!trimmed || sending) return;

      setChatError(null);
      setVoiceNotice(null);
      setInput('');

      const userMsg: ChatMessage = {
        id: makeMessageId(),
        role: 'user',
        text: trimmed,
        inputMode,
      };

      const nextHistory: SymptomChatTurn[] = [
        ...messages
          .filter((m) => m.id !== 'welcome')
          .map((m) => ({ role: m.role, text: m.text })),
        { role: 'user' as const, text: trimmed },
      ].slice(-8);

      setMessages((prev) => [...prev, userMsg]);
      setSending(true);

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const reply = await requestSymptomChat(
          nextHistory,
          chatLanguage,
          location.label,
          controller.signal
        );
        if (controller.signal.aborted) return;

        const assistantId = makeMessageId();
        const shouldLookup = reply.shouldSuggestPlaces && Boolean(reply.searchQuery);

        const assistantMsg: ChatMessage = {
          id: assistantId,
          role: 'assistant',
          text: reply.reply,
          meta: reply,
          providers: [],
          providersLoading: shouldLookup && hasMapsKey,
          providersError: shouldLookup && !hasMapsKey ? c.noMapsKey : null,
        };

        setMessages((prev) => [...prev, assistantMsg]);
        setSending(false);

        if (shouldLookup && hasMapsKey) {
          const searchFn = placesSearchRef.current;
          if (!searchFn) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      providersLoading: false,
                      providersError: c.mapStillLoading,
                    }
                  : m
              )
            );
            return;
          }

          try {
            const liveProviders = await searchFn(reply.searchQuery, reply.openNow);
            if (controller.signal.aborted) return;
            if (liveProviders.length > 0) {
              onLiveProvidersLoaded(liveProviders);
            }
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      providers: liveProviders,
                      providersLoading: false,
                      providersError:
                        liveProviders.length === 0 ? c.noPlacesFound : null,
                    }
                  : m
              )
            );
          } catch (err: unknown) {
            if (controller.signal.aborted) return;
            if (isQuotaExceededError(err)) {
              window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        providersLoading: false,
                        providersError: c.quotaReached,
                      }
                    : m
                )
              );
            } else {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        providersLoading: false,
                        providersError: c.placesLoadFailed,
                      }
                    : m
                )
              );
            }
          }
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to reach CareNear Assistant right now.';
        setChatError(message);
        setSending(false);
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [
      sending,
      messages,
      chatLanguage,
      location.label,
      hasMapsKey,
      c.noMapsKey,
      c.noPlacesFound,
      onLiveProvidersLoaded,
    ]
  );

  const handleToggleVoice = () => {
    setVoiceNotice(null);
    stopSpeaking();
    if (listening) {
      stopListening();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNotice(c.noVoice);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang =
        chatLanguage === 'ta' ? 'ta-IN' : chatLanguage === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      finalTranscriptRef.current = '';

      let liveTranscript = '';
      recognition.onresult = (event) => {
        let interim = '';
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const res = event.results[i];
          const text = res?.[0]?.transcript ?? '';
          if (res?.isFinal) {
            finalText += text;
          } else {
            interim += text;
          }
        }
        if (finalText.trim()) {
          finalTranscriptRef.current = `${finalTranscriptRef.current} ${finalText}`.trim();
        }
        liveTranscript = `${finalTranscriptRef.current} ${interim}`.trim();
        setInput(liveTranscript);
      };

      recognition.onerror = (event) => {
        setListening(false);
        const code = event?.error;
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setVoiceNotice(c.voiceDenied);
        } else if (code !== 'aborted') {
          setVoiceNotice(c.voiceFailed);
        }
      };

      recognition.onend = () => {
        setListening(false);
        const transcript = (finalTranscriptRef.current || liveTranscript).trim();
        finalTranscriptRef.current = '';
        liveTranscript = '';
        if (transcript) {
          void sendMessage(transcript, 'voice');
        }
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setVoiceNotice(c.voiceFailed);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (listening) {
      stopListening();
      return;
    }
    void sendMessage(input, 'text');
  };

  const handleReset = () => {
    abortRef.current?.abort();
    stopListening();
    stopSpeaking();
    clearAudioCache();
    setSending(false);
    setChatError(null);
    setVoiceNotice(null);
    setInput('');
    setMessages([{ id: 'welcome', role: 'assistant', text: c.greeting }]);
  };

  const hasUserMessages = messages.some((m) => m.role === 'user');

  return (
    <>
      {hasMapsKey && (
        <PlacesSearchBridge onReady={handlePlacesReady} location={location} />
      )}

      {/* Floating trigger button */}
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label={c.openAssistantAria}
          className="fixed right-4 bottom-20 z-40 inline-flex h-12 items-center gap-2.5 rounded-2xl bg-[#175CD3] px-4 text-sm font-semibold text-white shadow-lg shadow-[#175CD3]/25 transition-all hover:bg-[#1248A8] hover:-translate-y-0.5 cursor-pointer md:right-6 md:bottom-6"
        >
          <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{c.fabLabel}</span>
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="carenear-chat-title"
          className="fixed inset-x-3 top-14 bottom-3 z-[55] flex flex-col overflow-hidden rounded-2xl border border-[#E6E1D6] bg-[#FBF9F5] shadow-2xl md:inset-x-auto md:top-auto md:right-6 md:bottom-6 md:h-[min(640px,calc(100vh-3rem))] md:w-[410px]"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#E6E1D6] bg-white px-4 py-3.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FD] text-[#175CD3]">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2
                  id="carenear-chat-title"
                  className="truncate font-display text-[1.05rem] font-semibold text-[#1B2421]"
                >
                  {c.title}
                </h2>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-[12px] text-[#55605B]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#175CD3]" aria-hidden="true" />
                <span className="truncate">
                  {location.label} · {c.subtitle}
                </span>
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {hasUserMessages && (
                <button
                  type="button"
                  onClick={handleReset}
                  title={c.newChat}
                  aria-label={c.newChat}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#55605B] hover:bg-[#F5F2EB] hover:text-[#1B2421] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label={c.closeAssistantAria}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#55605B] hover:bg-[#F5F2EB] hover:text-[#1B2421] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Language selector bar: English / Tamil / Hindi */}
          <div
            role="group"
            aria-label={c.languageAria}
            className="flex items-center gap-1.5 border-b border-[#E6E1D6] bg-white px-4 py-2"
          >
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = chatLanguage === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    if (listening) stopListening();
                    setChatLanguage(opt.code);
                  }}
                  aria-pressed={active}
                  className={`flex-1 rounded-lg px-2 py-1 text-[12px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EEF4FD] text-[#175CD3] ring-1 ring-inset ring-[#175CD3]/25'
                      : 'text-[#55605B] hover:bg-[#F5F2EB] hover:text-[#1B2421]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Non-diagnostic disclaimer bar */}
          <div className="border-b border-[#E6E1D6] bg-[#F4F1EA] px-4 py-2 text-[11.5px] leading-snug text-[#55605B]">
            {c.disclaimer}
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={
                  msg.role === 'user' ? 'flex justify-end' : 'flex flex-col items-start gap-2.5'
                }
              >
                {/* Bubble */}
                <div
                  className={
                    msg.role === 'user'
                      ? 'max-w-[85%] rounded-2xl rounded-tr-sm bg-[#175CD3] px-3.5 py-2.5 text-[14px] leading-relaxed text-white shadow-sm'
                      : msg.meta?.emergency
                      ? 'w-full rounded-2xl border border-[#F5C2C0] bg-[#FDF3F2] px-3.5 py-3 text-[14px] leading-relaxed text-[#7A271A]'
                      : 'max-w-[92%] rounded-2xl rounded-tl-sm border border-[#E6E1D6] bg-white px-3.5 py-2.5 text-[14px] leading-relaxed text-[#1B2421] shadow-xs'
                  }
                >
                  {msg.role === 'user' && msg.inputMode === 'voice' && (
                    <span className="mb-1 inline-flex items-center gap-1 text-[10.5px] font-medium uppercase tracking-wide text-white/80">
                      <Mic className="h-3 w-3" aria-hidden="true" />
                      {c.voiceTag}
                    </span>
                  )}

                  {msg.meta?.emergency && (
                    <div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-[#B42318]">
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {c.emergencyAlert}
                    </div>
                  )}

                  <p>{msg.text}</p>

                  {msg.meta?.emergency && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a
                        href="tel:108"
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#D92D20] px-3 text-xs font-semibold text-white hover:bg-[#B42318]"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        {c.call108}
                      </a>
                      <a
                        href="tel:112"
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#F5C2C0] bg-white px-3 text-xs font-semibold text-[#B42318] hover:bg-[#FEE4E2]"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        {c.call112}
                      </a>
                      <button
                        type="button"
                        onClick={onOpenEmergency}
                        className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#B42318] underline underline-offset-2 hover:text-[#7A271A] cursor-pointer"
                      >
                        {c.emergencyGuide}
                      </button>
                    </div>
                  )}

                  {(msg.meta?.specialty || msg.meta?.specialtyLabel) && !msg.meta.emergency && (
                    <p className="mt-2 text-[12px] font-medium text-[#175CD3]">
                      {c.suggestedDept}:{' '}
                      {(msg.meta.specialty &&
                        SPECIALTY_LABELS_BY_LANG[chatLanguage][msg.meta.specialty]) ||
                        msg.meta.specialtyLabel}
                    </p>
                  )}

                  {msg.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => void handleToggleSpeak(msg)}
                      aria-label={
                        loadingSpeechId === msg.id
                          ? c.loadingAloud
                          : speakingMessageId === msg.id
                          ? c.stopAloud
                          : c.readAloud
                      }
                      className={`mt-2 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
                        msg.meta?.emergency
                          ? 'text-[#B42318] hover:bg-[#FEE4E2]'
                          : speakingMessageId === msg.id || loadingSpeechId === msg.id
                          ? 'bg-[#EEF4FD] text-[#175CD3]'
                          : 'text-[#55605B] hover:bg-[#F5F2EB] hover:text-[#1B2421]'
                      }`}
                    >
                      {loadingSpeechId === msg.id ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          {c.loadingAloud}
                        </>
                      ) : speakingMessageId === msg.id ? (
                        <>
                          <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                          {c.stopAloud}
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {c.readAloud}
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Live hospital/clinic suggestions */}
                {msg.role === 'assistant' && msg.providersLoading && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-[#E6E1D6] bg-white px-3 py-2 text-[12.5px] text-[#55605B]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#175CD3]" aria-hidden="true" />
                    {c.searchingPlaces}
                  </div>
                )}

                {msg.role === 'assistant' && msg.providers && msg.providers.length > 0 && (
                  <div className="w-full space-y-2">
                    {msg.providers.map((provider) => {
                      const dist = calculateDistanceKm(
                        location.coordinates,
                        provider.coordinates
                      );
                      const dirUrl = buildDirectionsUrl(provider.coordinates, provider.name);
                      const phoneHref = provider.phone
                        ? `tel:${provider.phone.replace(/[^\d+]/g, '')}`
                        : null;

                      return (
                        <div
                          key={provider.id}
                          className="rounded-xl border border-[#E6E1D6] bg-white p-3 transition-colors hover:border-[#C9D6EA]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-[13.5px] font-semibold text-[#1B2421]">
                                {provider.name}
                              </p>
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#55605B]">
                                <span>{provider.specialtyLabel}</span>
                                <span aria-hidden="true" className="text-[#D8D1C2]">
                                  ·
                                </span>
                                <span className="font-mono text-[11.5px] tabular-nums text-[#1B2421]">
                                  {formatDistance(dist)}
                                </span>
                                {provider.rating !== null && (
                                  <>
                                    <span aria-hidden="true" className="text-[#D8D1C2]">
                                      ·
                                    </span>
                                    <span className="inline-flex items-center gap-0.5 tabular-nums">
                                      <Star
                                        className="h-3 w-3 fill-[#F59E0B] text-[#F59E0B]"
                                        aria-hidden="true"
                                      />
                                      {provider.rating.toFixed(1)}
                                    </span>
                                  </>
                                )}
                                {provider.openStatusKnown !== false && (
                                  <>
                                    <span aria-hidden="true" className="text-[#D8D1C2]">
                                      ·
                                    </span>
                                    <span
                                      className={`font-medium ${
                                        provider.openNow
                                          ? 'text-[#15803D]'
                                          : 'text-[#DC2626]'
                                      }`}
                                    >
                                      {provider.is24Hours
                                        ? c.open24
                                        : provider.openNow
                                        ? c.openNow
                                        : c.closed}
                                    </span>
                                  </>
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewDetails(provider)}
                              className="inline-flex h-7 items-center rounded-lg border border-[#D8D1C2] bg-[#FBF9F5] px-2.5 text-[11.5px] font-medium text-[#1B2421] hover:border-[#175CD3] hover:text-[#175CD3] cursor-pointer"
                            >
                              {c.details}
                            </button>
                            <a
                              href={dirUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#175CD3] px-2.5 text-[11.5px] font-semibold text-white hover:bg-[#1248A8]"
                            >
                              <Navigation className="h-3 w-3" aria-hidden="true" />
                              {c.directions}
                            </a>
                            {phoneHref && (
                              <a
                                href={phoneHref}
                                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#D8D1C2] bg-white px-2.5 text-[11.5px] font-medium text-[#1B2421] hover:border-[#15803D] hover:text-[#15803D]"
                              >
                                <Phone className="h-3 w-3" aria-hidden="true" />
                                {c.call}
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {msg.meta?.searchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenSearch(msg.meta!.searchQuery, 'map');
                          onOpenChange(false);
                        }}
                        className="inline-flex items-center gap-1 pt-0.5 text-[12px] font-semibold text-[#175CD3] hover:text-[#1248A8] cursor-pointer"
                      >
                        {c.seeAllMap}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}

                {msg.role === 'assistant' && !msg.providersLoading && msg.providersError && (
                  <div className="w-full rounded-xl border border-[#E6E1D6] bg-white px-3 py-2 text-[12px] text-[#55605B]">
                    <p>{msg.providersError}</p>
                    {msg.meta?.searchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenSearch(msg.meta!.searchQuery, 'list');
                          onOpenChange(false);
                        }}
                        className="mt-1 inline-flex items-center gap-1 font-semibold text-[#175CD3] hover:text-[#1248A8] cursor-pointer"
                      >
                        {c.seeAllMap}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}

                {/* AI follow-up quick prompts */}
                {msg.role === 'assistant' &&
                  msg.meta?.followUpPrompts &&
                  msg.meta.followUpPrompts.length > 0 &&
                  msg.id === messages[messages.length - 1]?.id &&
                  !sending && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {msg.meta.followUpPrompts.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void sendMessage(prompt, 'text')}
                          className="rounded-lg border border-[#D8D1C2] bg-white px-2.5 py-1.5 text-left text-[12px] font-medium text-[#37433E] transition-colors hover:border-[#175CD3] hover:text-[#175CD3] cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            ))}

            {/* Initial starter prompts */}
            {!hasUserMessages && !sending && (
              <div className="space-y-1.5 pt-1">
                {c.starters.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => void sendMessage(starter, 'text')}
                    className="block w-full rounded-xl border border-[#E6E1D6] bg-white px-3.5 py-2 text-left text-[13px] font-medium text-[#37433E] transition-colors hover:border-[#175CD3] hover:bg-[#EEF4FD]/50 hover:text-[#175CD3] cursor-pointer"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            )}

            {sending && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-[#E6E1D6] bg-white px-3.5 py-2.5 text-[13px] text-[#55605B]">
                <Loader2 className="h-4 w-4 animate-spin text-[#175CD3]" aria-hidden="true" />
                {c.checkingNear} {location.label}...
              </div>
            )}

            {chatError && (
              <div className="rounded-xl border border-[#F5C2C0] bg-[#FDF3F2] px-3.5 py-2.5 text-[12.5px] text-[#B42318]">
                {chatError}
              </div>
            )}
          </div>

          {/* Voice notice / active listening bar */}
          {(listening || voiceNotice) && (
            <div
              className={`border-t px-4 py-2 text-[12px] ${
                listening
                  ? 'border-[#C7DBFA] bg-[#EEF4FD] text-[#175CD3]'
                  : 'border-[#E6E1D6] bg-[#FFFBEB] text-[#92400E]'
              }`}
            >
              {listening ? (
                <span className="inline-flex items-center gap-2 font-medium">
                  <span className="h-2 w-2 rounded-full bg-[#D92D20] animate-pulse" />
                  {c.listening}
                </span>
              ) : (
                voiceNotice
              )}
            </div>
          )}

          {/* Input composer */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#E6E1D6] bg-white p-3"
          >
            <button
              type="button"
              onClick={handleToggleVoice}
              aria-label={listening ? c.stopVoiceAria : c.startVoiceAria}
              title={listening ? c.stopVoiceAria : c.startVoiceAria}
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                listening
                  ? 'border-[#D92D20] bg-[#D92D20] text-white'
                  : 'border-[#D8D1C2] bg-[#FBF9F5] text-[#1B2421] hover:border-[#175CD3] hover:text-[#175CD3]'
              }`}
            >
              {listening ? (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={500}
              placeholder={c.placeholder}
              disabled={sending}
              className="h-10 min-w-0 flex-1 rounded-xl border border-[#D8D1C2] bg-[#FBF9F5] px-3.5 text-[14px] text-[#1B2421] placeholder:text-[#757F7A] focus:border-[#175CD3] focus:bg-white focus:outline-none disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={sending || (!listening && !input.trim())}
              aria-label={c.sendAria}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#175CD3] text-white transition-colors hover:bg-[#1248A8] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
