import {
  ALL_SPECIALTIES,
  QUICK_CATEGORIES,
  TAMIL_NADU_DISTRICTS,
} from '../data/tamilNaduData';
import {
  type AutocompleteSuggestion,
  type ProviderType,
  type SearchQueryIntent,
  type SpecialtyId,
} from '../types/healthcare';

const DIAGNOSIS_PATTERNS = [
  /what disease/i,
  /do i have/i,
  /diagnose/i,
  /prescribe/i,
  /what medicine/i,
  /what tablet/i,
  /treatment for/i,
  /cure for/i,
  /என்ன நோய்/,
  /மருந்து சொல்லு/,
  /कौन सी बीमारी/,
  /दवा बताओ/,
];

const EMERGENCY_SYMPTOM_PATTERNS = [
  /severe chest pain/i,
  /chest pain/i,
  /can'?t breathe/i,
  /difficulty breathing/i,
  /unconscious/i,
  /heart attack/i,
  /stroke/i,
  /heavy bleeding/i,
  /நெஞ்சு வலி/,
  /மூச்சு திணறல்/,
  /सीने में दर्द/,
  /सांस नहीं/,
];

const EMERGENCY_SEARCH_PATTERNS = [
  /emergency/i,
  /urgent/i,
  /ambulance/i,
  /24\/7/i,
  /24 hour/i,
  /trauma/i,
  /அவசர/,
  /आपातकाल/,
  /इमरजेंसी/,
];

const OPEN_NOW_PATTERNS = [/open now/i, /open today/i, /open right now/i, /திறந்த/, /अभी खुला/, /खुला है/];

/**
 * Instant client-side keyword parser used for immediate UI filtering while
 * the server-side Gemini AI endpoint processes the query, or when AI is unavailable.
 */
export function parseSearchPreview(rawInput: string): SearchQueryIntent {
  const cleaned = rawInput.trim();
  const lower = cleaned.toLowerCase();

  if (!cleaned) {
    return {
      rawQuery: '',
      category: 'all',
      specialty: null,
      specialtyLabel: null,
      emergency: false,
      openNow: false,
      radiusKm: 25,
      sortBy: 'recommended',
      safetyState: 'normal',
      explanation: 'Showing nearby healthcare providers across Tamil Nadu.',
      detectedDistrictId: null,
    };
  }

  // Emergency symptom guard — never delay the user or diagnose
  if (EMERGENCY_SYMPTOM_PATTERNS.some((rx) => rx.test(cleaned))) {
    return {
      rawQuery: cleaned,
      category: 'hospital',
      specialty: null,
      specialtyLabel: 'Emergency Care',
      emergency: true,
      openNow: true,
      radiusKm: 50,
      sortBy: 'distance',
      safetyState: 'emergency_detected',
      explanation:
        "I can't assess medical emergencies. If you may be experiencing a medical emergency, seek immediate emergency assistance (108 / 112). Showing nearest emergency facilities.",
      detectedDistrictId: detectDistrict(lower),
    };
  }

  // Non-diagnostic guard
  if (DIAGNOSIS_PATTERNS.some((rx) => rx.test(cleaned))) {
    return {
      rawQuery: cleaned,
      category: 'doctor',
      specialty: null,
      specialtyLabel: null,
      emergency: false,
      openNow: false,
      radiusKm: 25,
      sortBy: 'recommended',
      safetyState: 'diagnosis_blocked',
      explanation:
        "I can't diagnose medical conditions or recommend medications. I can help you find an appropriate healthcare professional near you.",
      detectedDistrictId: detectDistrict(lower),
    };
  }

  const emergency = EMERGENCY_SEARCH_PATTERNS.some((rx) => rx.test(cleaned));
  const openNow = OPEN_NOW_PATTERNS.some((rx) => rx.test(cleaned)) || emergency;
  const detectedDistrictId = detectDistrict(lower);

  // Extract radius like "within 5 km" or "10km"
  const radiusMatch = lower.match(/(\d+)\s*km/);
  const parsedRadius = radiusMatch ? Number(radiusMatch[1]) : emergency ? 50 : 25;
  const radiusKm = Math.min(250, Math.max(1, Number.isFinite(parsedRadius) ? parsedRadius : 25));

  // Detect category
  let category: ProviderType | 'all' = 'all';
  if (emergency || /hospital|மருத்துவமனை|अस्पताल/i.test(cleaned)) {
    category = 'hospital';
  } else if (/pharmacy|medical shop|chemist|மருந்தகம்|फ़ार्मेसी/i.test(cleaned)) {
    category = 'pharmacy';
  } else if (/diagnostic|scan|lab|x-ray|blood test|பரிசோதனை|लैब/i.test(cleaned)) {
    category = 'diagnostic';
  } else if (/clinic|கிளினிக்|क्लिनिक/i.test(cleaned)) {
    category = 'clinic';
  } else if (/doctor|specialist|physician|மருத்துவர்|डॉक्टर/i.test(cleaned)) {
    category = 'doctor';
  }

  // Detect specialty
  let matchedSpecialty: SpecialtyId | null = null;
  let specialtyLabel: string | null = null;

  for (const cat of QUICK_CATEGORIES) {
    if (cat.keywords.some((kw) => lower.includes(kw.toLowerCase()) || cleaned.includes(kw))) {
      matchedSpecialty = cat.id;
      specialtyLabel = cat.label.en;
      break;
    }
  }

  if (!matchedSpecialty) {
    const extraMatch: { id: SpecialtyId; label: string; keys: string[] }[] = [
      { id: 'gynecology', label: 'Gynecology', keys: ['gynecolog', 'women', 'maternity', 'மகளிர்'] },
      { id: 'ent', label: 'ENT', keys: ['ent', 'ear', 'nose', 'throat', 'காது', 'மூக்கு', 'गला', 'कान'] },
      { id: 'psychiatry', label: 'Psychiatry', keys: ['psychiat', 'mental', 'anxiety', 'மனநலம்'] },
      { id: 'urology', label: 'Urology', keys: ['urolog', 'kidney', 'சிறுநீரக'] },
      { id: 'gastroenterology', label: 'Gastroenterology', keys: ['gastro', 'stomach', 'digest', 'வயிறு', 'पेट'] },
    ];
    for (const item of extraMatch) {
      if (item.keys.some((k) => lower.includes(k) || cleaned.includes(k))) {
        matchedSpecialty = item.id;
        specialtyLabel = item.label;
        break;
      }
    }
  }

  if (matchedSpecialty === null && category === 'all' && !emergency && !detectedDistrictId && !openNow) {
    return {
      rawQuery: cleaned,
      category: 'all',
      specialty: null,
      specialtyLabel: null,
      emergency: false,
      openNow: false,
      radiusKm: 25,
      sortBy: 'recommended',
      safetyState: 'unrecognized',
      explanation: "I couldn't clearly identify the healthcare service you're looking for. Try searching for a specialty or facility type.",
      detectedDistrictId: null,
    };
  }

  const label = emergency
    ? 'Emergency Hospitals'
    : specialtyLabel || ALL_SPECIALTIES.find((s) => s.id === matchedSpecialty)?.label || null;

  let explanation = 'Showing relevant nearby healthcare providers.';
  if (emergency) {
    explanation = 'Prioritizing 24/7 emergency hospitals sorted by distance.';
  } else if (label) {
    explanation = `Based on your request, you may want to look for ${label}.`;
  } else if (openNow) {
    explanation = 'Filtering healthcare providers currently open near you.';
  }

  return {
    rawQuery: cleaned,
    category,
    specialty: matchedSpecialty,
    specialtyLabel: label,
    emergency,
    openNow,
    radiusKm,
    sortBy: emergency ? 'distance' : 'recommended',
    safetyState: 'normal',
    explanation,
    detectedDistrictId,
  };
}

function detectDistrict(lowerQuery: string): string | null {
  const aliases: Record<string, string[]> = {
    chengalpattu: ['tambaram', 'chromepet', 'pallavaram', 'mahabalipuram', 'chengalpet'],
    chennai: ['chennai', 'madras', 'சென்னை', 'चेन्नई'],
    coimbatore: ['coimbatore', 'kovai', 'pollachi', 'கோயம்புத்தூர்', 'கோவை', 'कोयंबटूर'],
    cuddalore: ['neyveli', 'chidambaram', 'panruti'],
    dindigul: ['palani', 'kodaikanal'],
    kancheepuram: ['kanchipuram', 'kancheepuram', 'sriperumbudur'],
    kanyakumari: ['kanyakumari', 'nagercoil', 'marthandam', 'கன்னியாகுமரி', 'நாகர்கோவில்'],
    krishnagiri: ['hosur', 'krishnagiri'],
    nilgiris: ['ooty', 'udhagamandalam', 'coonoor', 'kotagiri', 'nilgiri'],
    ramanathapuram: ['rameswaram', 'paramakudi', 'ramnad'],
    sivagangai: ['karaikudi', 'sivaganga', 'sivagangai'],
    thanjavur: ['thanjavur', 'tanjore', 'kumbakonam', 'தஞ்சாவூர்'],
    thoothukudi: ['thoothukudi', 'tuticorin', 'kovilpatti', 'தூத்துக்குடி'],
    tiruchirappalli: ['trichy', 'tiruchirappalli', 'tiruchi', 'srirangam', 'திருச்சி', 'तिरुचिरापल्ली'],
    tirunelveli: ['tirunelveli', 'nellai', 'திருநெல்வேலி'],
    tirupathur: ['tirupattur', 'tirupathur', 'vaniyambadi', 'ambur'],
    tiruppur: ['tirupur', 'tiruppur', 'udumalpet', 'avinashi'],
    tiruvallur: ['tiruvallur', 'thiruvallur', 'avadi', 'ambattur', 'poonamallee'],
    viluppuram: ['villupuram', 'viluppuram', 'tindivanam', 'gingee'],
    virudhunagar: ['sivakasi', 'rajapalayam', 'aruppukkottai'],
  };

  for (const [id, names] of Object.entries(aliases)) {
    if (names.some((n) => lowerQuery.includes(n))) return id;
  }

  for (const d of TAMIL_NADU_DISTRICTS) {
    if (
      lowerQuery.includes(d.id) ||
      lowerQuery.includes(d.name.toLowerCase()) ||
      lowerQuery.includes(d.tamilName.toLowerCase()) ||
      lowerQuery.includes(d.hindiName.toLowerCase())
    ) {
      return d.id;
    }
  }

  return null;
}

const STATIC_AUTOCOMPLETE: AutocompleteSuggestion[] = [
  { label: 'Cardiologist', query: 'Find a cardiologist near me', kind: 'specialty' },
  { label: 'Cardiology hospital', query: 'Cardiology hospital open now', kind: 'provider' },
  { label: 'Dentist', query: 'I need a dentist near me', kind: 'specialty' },
  { label: 'Dental clinic', query: 'Dental clinic near me', kind: 'provider' },
  { label: 'Pediatrician', query: 'Pediatrician within 5 km', kind: 'specialty' },
  { label: "Children's hospital", query: 'Pediatric hospital near me', kind: 'provider' },
  { label: 'Dermatologist', query: 'I need a dermatologist near me', kind: 'specialty' },
  { label: 'Ophthalmologist', query: 'I need an eye doctor near me', kind: 'specialty' },
  { label: 'Orthopedic specialist', query: 'Orthopedic doctor near me', kind: 'specialty' },
  { label: 'Neurologist', query: 'Neurologist near me', kind: 'specialty' },
  { label: 'General Physician', query: 'General physician open now', kind: 'specialty' },
  { label: '24/7 Emergency hospital', query: 'Find the nearest emergency hospital', kind: 'emergency' },
  { label: '24-hour Pharmacy', query: 'Pharmacy open now near me', kind: 'provider' },
  { label: 'Diagnostic center', query: 'Diagnostic lab near me', kind: 'provider' },
];

export function getAutocompleteSuggestions(input: string): AutocompleteSuggestion[] {
  const q = input.trim().toLowerCase();
  if (!q || q.length < 2) return [];

  if (q.includes('cardio') || q.includes('heart')) {
    return STATIC_AUTOCOMPLETE.filter((s) => /cardio/i.test(s.label));
  }
  if (q.includes('tooth') || q.includes('dent')) {
    return STATIC_AUTOCOMPLETE.filter((s) => /dent/i.test(s.label));
  }
  if (q.includes('child') || q.includes('kid') || q.includes('ped')) {
    return STATIC_AUTOCOMPLETE.filter((s) => /pediatric|children/i.test(s.label));
  }
  if (q.includes('skin') || q.includes('derm')) {
    return STATIC_AUTOCOMPLETE.filter((s) => /derm/i.test(s.label));
  }
  if (q.includes('eye') || q.includes('ophthal')) {
    return STATIC_AUTOCOMPLETE.filter((s) => /ophthal/i.test(s.label));
  }

  const districtMatches = TAMIL_NADU_DISTRICTS.filter((d) =>
    d.name.toLowerCase().includes(q)
  ).map<AutocompleteSuggestion>((d) => ({
    label: `Hospitals in ${d.name}`,
    query: `Emergency hospital in ${d.name}`,
    kind: 'provider',
  }));

  const labelMatches = STATIC_AUTOCOMPLETE.filter(
    (s) => s.label.toLowerCase().includes(q) || s.query.toLowerCase().includes(q)
  );

  return [...labelMatches, ...districtMatches].slice(0, 5);
}
