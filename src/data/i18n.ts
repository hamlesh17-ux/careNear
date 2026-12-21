import { type Language } from '../types/healthcare';

export interface Translations {
  nav: {
    home: string;
    findDoctors: string;
    hospitals: string;
    emergency: string;
    howItWorks: string;
    about: string;
    signIn: string;
  };
  mobileNav: {
    home: string;
    search: string;
    map: string;
    favorites: string;
    profile: string;
  };
  hero: {
    regionNote: string;
    headline: string;
    subtitle: string;
    searchPlaceholder: string;
    useLocation: string;
    searchButton: string;
    privacyNote: string;
    examplesLabel: string;
  };
  categories: {
    title: string;
    subtitle: string;
  };
  emergency: {
    title: string;
    description: string;
    cta: string;
    disclaimer: string;
    confirmTitle: string;
    confirmBody: string;
    confirmYes: string;
    confirmCancel: string;
    nearestHeading: string;
  };
  howItWorks: {
    title: string;
    subtitle: string;
    steps: { num: string; title: string; body: string }[];
    popularSpecialties: string;
    popularSpecialtiesSub: string;
    allDistrictsTitle: string;
    allDistrictsSub: string;
  };
  nearby: {
    title: string;
    subtitle: string;
    dataNotice: string;
    allTypes: string;
    viewDetails: string;
    directions: string;
    call: string;
    openNow: string;
    closed: string;
    open24Hours: string;
    notAvailable: string;
    emergencyDept: string;
  };
  locationModal: {
    title: string;
    closeAria: string;
    useGps: string;
    locating: string;
    privacyCaption: string;
    gpsFix: string;
    checkOnMap: string;
    searchLabelMaps: string;
    searchLabelPlain: string;
    searchPlaceholder: string;
    quickDistricts: string;
    noMatch: string;
  };
  providerDetail: {
    closeAria: string;
    reviews: string;
    away: string;
    hoursNotListed: string;
    save: string;
    saved: string;
    share: string;
    copied: string;
    whatsapp: string;
    routeBy: string;
    driving: string;
    walking: string;
    transit: string;
    openInMaps: string;
    address: string;
    openingHours: string;
    viewAllHours: string;
    hideHours: string;
    phone: string;
    website: string;
    qualifications: string;
    experience: string;
    years: string;
    affiliatedHospital: string;
    languages: string;
    services: string;
    reportIncorrect: string;
    submitReport: string;
    cancel: string;
    reportPlaceholder: string;
    reportSaved: string;
    reportSavedNote: string;
  };
  trust: {
    title: string;
    body: string;
    points: { title: string; detail: string }[];
  };
  footer: {
    tagline: string;
    privacy: string;
    terms: string;
    disclaimer: string;
    copyright: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    nav: {
      home: 'Home',
      findDoctors: 'Find Doctors',
      hospitals: 'Hospitals',
      emergency: 'Emergency',
      howItWorks: 'How It Works',
      about: 'About',
      signIn: 'Sign In',
    },
    mobileNav: {
      home: 'Home',
      search: 'Search',
      map: 'Map',
      favorites: 'Saved',
      profile: 'Account',
    },
    hero: {
      regionNote: 'Across Tamil Nadu’s 38 districts',
      headline: 'Good care, closer than you think.',
      subtitle:
        'Find trusted doctors, hospitals, clinics, pharmacies, and labs near you — in English, Tamil, or Hindi.',
      searchPlaceholder: 'Try “pediatrician nearby” or “24-hour pharmacy”…',
      useLocation: 'Use My Location',
      searchButton: 'Search',
      privacyNote: 'Your location stays private and is only used to show nearby care.',
      examplesLabel: 'Popular:',
    },
    categories: {
      title: 'Browse by specialty',
      subtitle: 'Choose what you need to see nearby options at a glance.',
    },
    emergency: {
      title: 'Need urgent care right now?',
      description:
        'Find the closest 24/7 hospitals with emergency rooms, ordered from nearest to you.',
      cta: 'View Emergency Care',
      disclaimer:
        'For a life-threatening emergency, call local emergency services right away (108 / 112).',
      confirmTitle: 'Are you looking for emergency medical care?',
      confirmBody:
        'We will show nearby 24/7 hospitals and emergency rooms closest to you. This app does not replace emergency dispatch.',
      confirmYes: 'Yes, Show Emergency Care',
      confirmCancel: 'Cancel',
      nearestHeading: 'Nearest Emergency Facilities',
    },
    howItWorks: {
      title: 'Here whenever you need care',
      subtitle: 'Straightforward navigation with no confusing jargon or guesswork.',
      steps: [
        {
          num: '1',
          title: 'Ask in your own words',
          body: 'Type or speak what you are looking for in English, Tamil, or Hindi.',
        },
        {
          num: '2',
          title: 'See what is closest',
          body: 'Pick a Tamil Nadu area or share your location to sort options from nearest to farthest.',
        },
        {
          num: '3',
          title: 'Go with confidence',
          body: 'Check opening hours, specialties, directions, and phone numbers before you step out.',
        },
      ],
      popularSpecialties: 'Popular specialties',
      popularSpecialtiesSub: 'Jump straight to the department you need.',
      allDistrictsTitle: 'All 38 Tamil Nadu districts',
      allDistrictsSub: 'Select any district to find nearby doctors, hospitals, and pharmacies.',
    },
    nearby: {
      title: 'Care near you',
      subtitle: 'Sorted from closest to your selected area',
      dataNotice: 'Live results from Google Maps based on your location',
      allTypes: 'All',
      viewDetails: 'View Details',
      directions: 'Directions',
      call: 'Call',
      openNow: 'Open now',
      closed: 'Closed',
      open24Hours: 'Open 24 hours',
      notAvailable: 'Not listed',
      emergencyDept: 'Emergency care',
    },
    locationModal: {
      title: 'Choose your location',
      closeAria: 'Close location selector',
      useGps: 'Use exact GPS location',
      locating: 'Getting exact GPS location...',
      privacyCaption: 'Your location is only used to calculate distances to nearby healthcare services.',
      gpsFix: 'GPS fix',
      checkOnMap: 'Check on Map',
      searchLabelMaps: 'Search exact address, area, town, or PIN code',
      searchLabelPlain: 'Enter city, area, or PIN code',
      searchPlaceholder: 'e.g., Pollachi, RS Puram, Tambaram, 641004...',
      quickDistricts: 'All 38 Tamil Nadu districts',
      noMatch: 'No matching district. Pick an exact address from the Google Maps matches above.',
    },
    providerDetail: {
      closeAria: 'Close provider details',
      reviews: 'reviews',
      away: 'away',
      hoursNotListed: 'Hours not listed',
      save: 'Save',
      saved: 'Saved',
      share: 'Share',
      copied: 'Copied',
      whatsapp: 'WhatsApp',
      routeBy: 'Route by:',
      driving: 'Driving',
      walking: 'Walking',
      transit: 'Transit',
      openInMaps: 'Open in Google Maps',
      address: 'Address',
      openingHours: 'Opening hours',
      viewAllHours: 'View all hours',
      hideHours: 'Hide hours',
      phone: 'Phone',
      website: 'Website',
      qualifications: 'Qualifications',
      experience: 'Experience',
      years: 'years',
      affiliatedHospital: 'Affiliated Hospital',
      languages: 'Languages',
      services: 'Services',
      reportIncorrect: 'Report incorrect information',
      submitReport: 'Submit Report',
      cancel: 'Cancel',
      reportPlaceholder: 'Optional details (avoid sharing personal medical records)...',
      reportSaved: 'Report saved · Ref',
      reportSavedNote: 'View your submitted reports inside Account & Saved while our team reviews it.',
    },
    trust: {
      title: 'Built to help, never to overwhelm.',
      body: 'CareNear helps you find and reach healthcare services — it does not diagnose illness or replace medical advice. Smart search simply organises what you type into clear local filters so you spend less time searching and more time feeling looked after.',
      points: [
        {
          title: 'Navigation only, never diagnosis',
          detail: 'We never diagnose conditions, suggest medicines, or take the place of a qualified doctor.',
        },
        {
          title: 'Your privacy comes first',
          detail: 'Your location is only checked when you ask, and you control what gets saved.',
        },
        {
          title: 'Honest, clear labels',
          detail: 'All listings come live from Google Maps, and missing details simply say “Not listed.”',
        },
      ],
    },
    footer: {
      tagline: 'Calm, practical healthcare discovery across Tamil Nadu.',
      privacy: 'Privacy Policy',
      terms: 'Terms of Service',
      disclaimer:
        'CareNear does not provide medical advice, diagnosis, or treatment. For emergencies, call 108 or 112 immediately.',
      copyright: '© 2026 CareNear',
    },
  },
  ta: {
    nav: {
      home: 'முகப்பு',
      findDoctors: 'மருத்துவர்கள்',
      hospitals: 'மருத்துவமனைகள்',
      emergency: 'அவசர உதவி',
      howItWorks: 'செயல்முறை',
      about: 'பற்றி',
      signIn: 'உள்நுழைய',
    },
    mobileNav: {
      home: 'முகப்பு',
      search: 'தேடு',
      map: 'வரைபடம்',
      favorites: 'சேமித்தவை',
      profile: 'கணக்கு',
    },
    hero: {
      regionNote: 'தமிழ்நாட்டின் 38 மாவட்டங்களிலும்',
      headline: 'நல்ல மருத்துவ சேவை, உங்கள் அருகிலேயே.',
      subtitle:
        'உங்களுக்கு அருகிலுள்ள மருத்துவர்கள், மருத்துவமனைகள், மருந்தகங்கள் மற்றும் பரிசோதனை மையங்களைத் தமிழ், ஆங்கிலம் அல்லது இந்தியில் எளிதாகக் கண்டறியுங்கள்.',
      searchPlaceholder: '“அருகில் குழந்தைகள் மருத்துவர்” அல்லது “24 மணி நேர மருந்தகம்”…',
      useLocation: 'என் இருப்பிடம்',
      searchButton: 'தேடு',
      privacyNote: 'உங்கள் இருப்பிடம் பாதுகாப்பாக வைக்கப்பட்டு அருகிலுள்ள சேவைகளைக் காட்ட மட்டுமே பயன்படும்.',
      examplesLabel: 'பரவலானவை:',
    },
    categories: {
      title: 'மருத்துவப் பிரிவுகள்',
      subtitle: 'உங்கள் தேவைக்கு ஏற்ப ஒரு பிரிவைத் தேர்ந்தெடுங்கள்.',
    },
    emergency: {
      title: 'உடனடி அவசர உதவி தேவையா?',
      description: 'அருகிலுள்ள 24/7 அவசர சிகிச்சை மருத்துவமனைகளை தூரத்தின் வரிசையில் உடனே பாருங்கள்.',
      cta: 'அவசர மையங்களைப் பார்',
      disclaimer: 'உயிருக்கு ஆபத்தான அவசர நிலையில் உடனடியாக 108 / 112 எண்ணை அழைக்கவும்.',
      confirmTitle: 'நீங்கள் அவசர மருத்துவ சேவையைத் தேடுகிறீர்களா?',
      confirmBody: 'அருகிலுள்ள 24/7 அவசர மருத்துவமனைகளைக் காட்டுவோம். இது அவசர உதவி சேவைக்கு மாற்று அல்ல.',
      confirmYes: 'ஆம், அவசர மையங்களைக் காட்டு',
      confirmCancel: 'ரத்து செய்',
      nearestHeading: 'அருகிலுள்ள அவசர மருத்துவமனைகள்',
    },
    howItWorks: {
      title: 'தேவைப்படும்போது எப்போதும் உங்களுடன்',
      subtitle: 'குழப்பமின்றி எளிமையாகப் பயன்படுத்தக்கூடிய வழிகாட்டி.',
      steps: [
        {
          num: '1',
          title: 'உங்கள் மொழியில் கேளுங்கள்',
          body: 'தமிழ், ஆங்கிலம் அல்லது இந்தியில் உங்களுக்கு வேண்டியதை இயல்பாகத் தட்டச்சு செய்யுங்கள்.',
        },
        {
          num: '2',
          title: 'அருகிலுள்ளதைப் பாருங்கள்',
          body: 'உங்கள் ஊர் அல்லது இருப்பிடத்தின் அடிப்படையில் மிக அருகிலுள்ள மையங்கள் முன்னால் வரும்.',
        },
        {
          num: '3',
          title: 'நம்பிக்கையுடன் செல்லுங்கள்',
          body: 'கிளம்பும் முன் நேரம், வழித்தடம் மற்றும் தொலைபேசி எண்ணைச் சரிபார்த்துக் கொள்ளுங்கள்.',
        },
      ],
      popularSpecialties: 'முக்கிய மருத்துவப் பிரிவுகள்',
      popularSpecialtiesSub: 'உங்களுக்குத் தேவையான பிரிவை நேரடியாகத் தேர்ந்தெடுங்கள்.',
      allDistrictsTitle: 'தமிழ்நாட்டின் 38 மாவட்டங்கள்',
      allDistrictsSub: 'எந்த மாவட்டத்தையும் தேர்ந்தெடுத்து அருகிலுள்ள மருத்துவர்கள், மருத்துவமனைகளைக் காணுங்கள்.',
    },
    nearby: {
      title: 'உங்களுக்கு அருகிலுள்ள சேவைகள்',
      subtitle: 'தேர்ந்தெடுக்கப்பட்ட பகுதியிலிருந்து தூரத்தின் வரிசையில்',
      dataNotice: 'உங்கள் இருப்பிடத்திற்கு ஏற்ப Google Maps நேரடி முடிவுகள்',
      allTypes: 'அனைத்தும்',
      viewDetails: 'விவரங்கள்',
      directions: 'வழித்தடம்',
      call: 'அழைக்க',
      openNow: 'இப்போது திறந்துள்ளது',
      closed: 'மூடப்பட்டுள்ளது',
      open24Hours: '24 மணி நேரம் திறந்திருக்கும்',
      notAvailable: 'குறிப்பிடப்படவில்லை',
      emergencyDept: 'அவசர சிகிச்சை',
    },
    locationModal: {
      title: 'உங்கள் இருப்பிடத்தைத் தேர்ந்தெடுக்கவும்',
      closeAria: 'இருப்பிடத் தேர்வை மூடு',
      useGps: 'துல்லியமான GPS இருப்பிடத்தைப் பயன்படுத்து',
      locating: 'GPS இருப்பிடம் பெறப்படுகிறது...',
      privacyCaption: 'அருகிலுள்ள மருத்துவ சேவைகளின் தூரத்தைக் கணக்கிட மட்டுமே உங்கள் இருப்பிடம் பயன்படும்.',
      gpsFix: 'GPS நிலை',
      checkOnMap: 'வரைபடத்தில் சரிபார்',
      searchLabelMaps: 'துல்லியமான முகவரி, பகுதி, நகரம் அல்லது PIN குறியீட்டைத் தேடுங்கள்',
      searchLabelPlain: 'நகரம், பகுதி அல்லது PIN குறியீட்டை உள்ளிடவும்',
      searchPlaceholder: 'எ.கா. பொள்ளாச்சி, தாம்பரம், ஆர்.எஸ். புரம், 641004...',
      quickDistricts: 'தமிழ்நாட்டின் 38 மாவட்டங்கள்',
      noMatch: 'பொருந்தும் மாவட்டம் இல்லை. மேலே உள்ள Google Maps முகவரியைத் தேர்ந்தெடுக்கவும்.',
    },
    providerDetail: {
      closeAria: 'விவரங்களை மூடு',
      reviews: 'மதிப்புரைகள்',
      away: 'தூரம்',
      hoursNotListed: 'நேரம் குறிப்பிடப்படவில்லை',
      save: 'சேமி',
      saved: 'சேமிக்கப்பட்டது',
      share: 'பகிர்',
      copied: 'நகலெடுக்கப்பட்டது',
      whatsapp: 'WhatsApp',
      routeBy: 'பயண முறை:',
      driving: 'வாகனம்',
      walking: 'நடை',
      transit: 'பொதுப் போக்குவரத்து',
      openInMaps: 'Google Maps-இல் திற',
      address: 'முகவரி',
      openingHours: 'திறக்கும் நேரம்',
      viewAllHours: 'முழு வார நேரத்தைக் காண்க',
      hideHours: 'நேரத்தை மறை',
      phone: 'தொலைபேசி',
      website: 'இணையதளம்',
      qualifications: 'தகுதிகள்',
      experience: 'அனுபவம்',
      years: 'ஆண்டுகள்',
      affiliatedHospital: 'இணைந்த மருத்துவமனை',
      languages: 'மொழிகள்',
      services: 'சேவைகள்',
      reportIncorrect: 'தவறான தகவலைப் புகாரளிக்கவும்',
      submitReport: 'புகாரை அனுப்பு',
      cancel: 'ரத்து செய்',
      reportPlaceholder: 'கூடுதல் விவரங்கள் (தனிப்பட்ட மருத்துவப் பதிவுகளைப் பகிர வேண்டாம்)...',
      reportSaved: 'புகார் சேமிக்கப்பட்டது · எண்',
      reportSavedNote: 'கணக்கு & சேமித்தவை பகுதியில் உங்கள் புகாரின் நிலையைப் பார்க்கலாம்.',
    },
    trust: {
      title: 'உதவ மட்டுமே, குழப்ப அல்ல.',
      body: 'CareNear மருத்துவ சேவைகளைக் கண்டறிய உதவும் வழிகாட்டி மட்டுமே; இது நோயைக் கண்டறியவோ சிகிச்சை அளிக்கவோ செய்யாது.',
      points: [
        {
          title: 'வழிகாட்டல் மட்டுமே, நோய் கண்டறிதல் இல்லை',
          detail: 'CareNear நோய்களைக் கண்டறியாது, மருந்து பரிந்துரைக்காது, மருத்துவருக்கு மாற்றாகாது.',
        },
        {
          title: 'உங்கள் தனியுரிமைக்கு முன்னுரிமை',
          detail: 'நீங்கள் அனுமதிக்கும்போது மட்டுமே உங்கள் இருப்பிடம் பார்க்கப்படும்.',
        },
        {
          title: 'நேர்மையான, தெளிவான தகவல்கள்',
          detail: 'அனைத்து முடிவுகளும் Google Maps இலிருந்து நேரடியாகக் காட்டப்படுகின்றன.',
        },
      ],
    },
    footer: {
      tagline: 'தமிழ்நாடு முழுவதும் எளிமையான, நம்பகமான மருத்துவ வழிகாட்டி.',
      privacy: 'தனியுரிமைக் கொள்கை',
      terms: 'சேவை விதிமுறைகள்',
      disclaimer: 'மருத்துவ அவசரத்திற்கு உடனடியாக 108 அல்லது 112 அழைக்கவும்.',
      copyright: '© 2026 CareNear',
    },
  },
  hi: {
    nav: {
      home: 'होम',
      findDoctors: 'डॉक्टर खोजें',
      hospitals: 'अस्पताल',
      emergency: 'आपातकाल',
      howItWorks: 'कैसे काम करता है',
      about: 'परिचय',
      signIn: 'साइन इन',
    },
    mobileNav: {
      home: 'होम',
      search: 'खोजें',
      map: 'मैप',
      favorites: 'सेव किए',
      profile: 'खाता',
    },
    hero: {
      regionNote: 'तमिलनाडु के सभी 38 जिलों में',
      headline: 'अच्छी देखभाल, आपके और करीब।',
      subtitle:
        'अपने आसपास भरोसेमंद डॉक्टर, अस्पताल, क्लिनिक, फ़ार्मेसी और लैब खोजें — हिंदी, तमिल या अंग्रेज़ी में।',
      searchPlaceholder: 'जैसे “पास में बाल रोग विशेषज्ञ” या “24 घंटे की फ़ार्मेसी”…',
      useLocation: 'मेरा स्थान उपयोग करें',
      searchButton: 'खोजें',
      privacyNote: 'आपका स्थान निजी रहता है और केवल नजदीकी सेवाएं दिखाने के लिए उपयोग होता है।',
      examplesLabel: 'लोकप्रिय:',
    },
    categories: {
      title: 'विशेषता के अनुसार देखें',
      subtitle: 'अपनी ज़रूरत चुनें और आसपास के विकल्प आसानी से देखें।',
    },
    emergency: {
      title: 'क्या अभी तुरंत देखभाल चाहिए?',
      description: 'अपने सबसे नजदीक 24/7 आपातकालीन अस्पतालों को दूरी के क्रम में तुरंत देखें।',
      cta: 'आपातकालीन केंद्र देखें',
      disclaimer:
        'जानलेवा आपातकाल में तुरंत स्थानीय आपातकालीन सेवाओं (108 / 112) पर कॉल करें।',
      confirmTitle: 'क्या आप आपातकालीन चिकित्सा सहायता खोज रहे हैं?',
      confirmBody:
        'हम आपके सबसे नज़दीकी 24/7 आपातकालीन अस्पताल दिखाएंगे। यह आपातकालीन सेवाओं का विकल्प नहीं है।',
      confirmYes: 'हाँ, आपातकालीन केंद्र दिखाएं',
      confirmCancel: 'रद्द करें',
      nearestHeading: 'सबसे नज़दीकी आपातकालीन अस्पताल',
    },
    howItWorks: {
      title: 'जब भी ज़रूरत हो, हम साथ हैं',
      subtitle: 'बिना उलझन के, आसान और भरोसेमंद मार्गदर्शन।',
      steps: [
        {
          num: '1',
          title: 'अपनी भाषा में पूछें',
          body: 'हिंदी, तमिल या अंग्रेज़ी में सामान्य तरह से लिखें या बोलकर खोजें।',
        },
        {
          num: '2',
          title: 'सबसे नज़दीकी विकल्प देखें',
          body: 'अपना क्षेत्र चुनें या स्थान साझा करें ताकि पास के केंद्र सबसे पहले दिखें।',
        },
        {
          num: '3',
          title: 'भरोसे के साथ जाएं',
          body: 'निकलने से पहले खुलने का समय, दिशा-निर्देश और फ़ोन नंबर देख लें।',
        },
      ],
      popularSpecialties: 'प्रमुख विशेषज्ञताएँ',
      popularSpecialtiesSub: 'सीधे अपनी ज़रूरत के विभाग पर जाएँ।',
      allDistrictsTitle: 'तमिलनाडु के सभी 38 जिले',
      allDistrictsSub: 'आसपास के डॉक्टर, अस्पताल और फ़ार्मेसी खोजने के लिए कोई भी जिला चुनें।',
    },
    nearby: {
      title: 'आपके पास की सेवाएं',
      subtitle: 'चयनित स्थान से दूरी के क्रम में',
      dataNotice: 'आपके स्थान के अनुसार Google Maps से लाइव परिणाम',
      allTypes: 'सभी',
      viewDetails: 'विवरण देखें',
      directions: 'दिशा-निर्देश',
      call: 'कॉल करें',
      openNow: 'अभी खुला है',
      closed: 'बंद',
      open24Hours: '24 घंटे खुला',
      notAvailable: 'उल्लेखित नहीं',
      emergencyDept: 'आपातकालीन सेवा',
    },
    locationModal: {
      title: 'अपना स्थान चुनें',
      closeAria: 'स्थान चयनकर्ता बंद करें',
      useGps: 'सटीक GPS स्थान का उपयोग करें',
      locating: 'सटीक GPS स्थान प्राप्त हो रहा है...',
      privacyCaption: 'आपका स्थान केवल आसपास की स्वास्थ्य सेवाओं की दूरी निकालने के लिए उपयोग होता है।',
      gpsFix: 'GPS स्थान',
      checkOnMap: 'मैप पर देखें',
      searchLabelMaps: 'सटीक पता, क्षेत्र, शहर या पिन कोड खोजें',
      searchLabelPlain: 'शहर, क्षेत्र या पिन कोड दर्ज करें',
      searchPlaceholder: 'जैसे पोल्लाची, तांबरम, आरएस पुरम, 641004...',
      quickDistricts: 'तमिलनाडु के सभी 38 जिले',
      noMatch: 'कोई मिलता-जुलता जिला नहीं मिला। ऊपर Google Maps सुझाव चुनें।',
    },
    providerDetail: {
      closeAria: 'विवरण बंद करें',
      reviews: 'समीक्षाएँ',
      away: 'दूर',
      hoursNotListed: 'समय उल्लेखित नहीं',
      save: 'सेव करें',
      saved: 'सेव किया गया',
      share: 'शेयर',
      copied: 'कॉपी हुआ',
      whatsapp: 'WhatsApp',
      routeBy: 'यात्रा माध्यम:',
      driving: 'ड्राइविंग',
      walking: 'पैदल',
      transit: 'ट्रांज़िट',
      openInMaps: 'Google Maps में खोलें',
      address: 'पता',
      openingHours: 'खुलने का समय',
      viewAllHours: 'पूरे सप्ताह का समय देखें',
      hideHours: 'समय छिपाएँ',
      phone: 'फ़ोन',
      website: 'वेबसाइट',
      qualifications: 'योग्यता',
      experience: 'अनुभव',
      years: 'वर्ष',
      affiliatedHospital: 'संबद्ध अस्पताल',
      languages: 'भाषाएँ',
      services: 'सेवाएँ',
      reportIncorrect: 'गलत जानकारी की रिपोर्ट करें',
      submitReport: 'रिपोर्ट भेजें',
      cancel: 'रद्द करें',
      reportPlaceholder: 'वैकल्पिक विवरण (निजी मेडिकल रिकॉर्ड साझा न करें)...',
      reportSaved: 'रिपोर्ट सेव हुई · संदर्भ',
      reportSavedNote: 'हमारी टीम समीक्षा कर रही है; आप खाता और सेव अनुभाग में रिपोर्ट देख सकते हैं।',
    },
    trust: {
      title: 'मदद के लिए बनाया गया, बोझ बढ़ाने के लिए नहीं।',
      body: 'CareNear केवल स्वास्थ्य सेवाओं तक पहुंचने में मदद करता है—यह बीमारी का निदान या इलाज नहीं करता।',
      points: [
        {
          title: 'सिर्फ़ मार्गदर्शन, कोई निदान नहीं',
          detail: 'हम बीमारियों का निदान नहीं करते, दवा नहीं सुझाते और डॉक्टर का विकल्प नहीं हैं।',
        },
        {
          title: 'आपकी गोपनीयता सबसे पहले',
          detail: 'आपका स्थान तभी लिया जाता है जब आप अनुरोध करते हैं।',
        },
        {
          title: 'ईमानदार और साफ़ जानकारी',
          detail: 'सभी परिणाम Google Maps से लाइव लिए जाते हैं और अनुपलब्ध विवरण स्पष्ट दिखते हैं।',
        },
      ],
    },
    footer: {
      tagline: 'पूरे तमिलनाडु में शांत, सरल और व्यावहारिक स्वास्थ्य सेवा खोज।',
      privacy: 'गोपनीयता नीति',
      terms: 'सेवा की शर्तें',
      disclaimer: 'आपातकाल के लिए तुरंत 108 या 112 पर कॉल करें।',
      copyright: '© 2026 CareNear',
    },
  },
};
