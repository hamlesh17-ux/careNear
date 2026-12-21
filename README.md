# CareNear — AI-Powered Tamil Nadu Healthcare Finder

**Find care. Find help. Find it nearby.**

CareNear is a multilingual, AI-powered healthcare discovery and navigation platform designed to connect people with nearby healthcare facilities across all **38 official districts of Tamil Nadu, India**.

From hospitals and clinics to pharmacies, diagnostic laboratories, specialist doctors, and emergency care facilities, CareNear makes healthcare discovery faster, simpler, and more accessible.

Powered by **Google Maps Platform, Gemini AI, React, Node.js, and Firebase**, CareNear combines real-world healthcare listings with intelligent natural-language search, multilingual voice interaction, and location-aware navigation.

**Live Application:** https://carenear.ai.studio

> **Emergency Notice:** In any life-threatening emergency in India, call **108 or 112** immediately, or visit the nearest emergency department. Do not wait for an AI response.

---



## Overview

Finding the right healthcare facility can be challenging, especially when users are unfamiliar with their surroundings or need assistance in their preferred language.

CareNear addresses this problem by providing a centralized platform for discovering healthcare facilities using real-world location data and AI-powered search.

Users can describe their healthcare needs in natural language, explore nearby facilities, compare available information, and navigate to their chosen destination.

The platform is designed around three core principles:

- **Accessibility:** Multilingual interaction through text and voice.
- **Reliability:** Real-world healthcare listings powered by Google Maps Platform.
- **Safety:** Strict non-diagnostic AI behavior and emergency escalation safeguards.

CareNear is a healthcare discovery and navigation platform, not a medical diagnosis or treatment application.

---

## Features

### 1. Live Healthcare Discovery

Powered by Google Maps Platform, including Maps JavaScript API and Places API (New).

Users can discover real-world healthcare facilities based on their location and requirements.

Supported healthcare categories include:

- Hospitals and emergency departments
- Clinics and specialist doctors
- Pharmacies
- Diagnostic laboratories and testing centers
- Emergency healthcare facilities

**Discovery capabilities:**

- Live Google Places listings.
- Location-based healthcare discovery.
- Distance calculations.
- Ratings and reviews.
- Open and closed status.
- Weekly opening hours.
- Click-to-call phone links.
- WhatsApp sharing.
- Driving, walking, and transit directions.
- Interactive Google Maps integration.

Listings and availability depend on information provided by Google Maps and individual healthcare providers.

### 2. Complete Tamil Nadu District Coverage

CareNear is designed to support healthcare discovery across all **38 official districts of Tamil Nadu**.

The search system recognizes district names, popular towns, and commonly used regional aliases.

Examples include:

- Coimbatore (Kovai)
- Tiruchirappalli (Trichy)
- Tirunelveli (Nellai)
- Ooty
- Hosur
- Tambaram
- Kumbakonam
- Nagercoil
- Thoothukudi (Tuticorin)
- Sivakasi
- Rameswaram
- Kodaikanal

Users can search for healthcare facilities using natural language without needing to know exact facility names or complicated search filters.

### 3. AI-Powered Healthcare Navigation

CareNear integrates Google Gemini to provide an intelligent conversational assistant that helps users discover appropriate healthcare facilities based on their stated needs.

Instead of navigating through multiple filters, users can describe what they are looking for.

**Example queries:**

- Find a nearby hospital for a fever consultation.
- Show me cardiology clinics in Coimbatore.
- Where can I find a 24-hour pharmacy?
- Find diagnostic laboratories near Tiruppur.
- I need an emergency hospital near me.

**AI capabilities:**

- Natural-language understanding.
- Context-aware healthcare search.
- Healthcare category identification.
- Location-aware search assistance.
- Multilingual conversational interaction.
- Emergency escalation safeguards.

The AI assistant is strictly limited to healthcare discovery and navigation. It does not diagnose diseases, provide clinical advice, or recommend medicines.

### 4. Multilingual Voice Interaction

CareNear supports three languages to make healthcare discovery more accessible.

| Language | Speech Recognition | AI Responses | Text-to-Speech |
|---|---|---|---|
| English | en-IN | English | Supported |
| Tamil | ta-IN | தமிழ் | Supported |
| Hindi | hi-IN | हिंदी | Supported |

**Voice capabilities:**

- Voice input using browser speech recognition.
- Text-based conversations.
- Independent chatbot language selector.
- Natural AI-generated speech.
- Listen and Stop playback controls.
- Script-aware voice routing.
- Audio response caching.

Users can independently change the assistant's language without changing the language of the entire website.

### 5. Emergency Detection and Safety Escalation

Healthcare navigation must prioritize user safety.

CareNear incorporates an emergency escalation backstop designed to recognize potentially urgent language in English, Tamil, and Hindi.

When emergency-related language is detected, the assistant prioritizes immediate emergency assistance rather than continuing an ordinary conversation.

**Safety mechanisms:**

- Emergency keyword and language detection.
- Emergency escalation messaging.
- Immediate 108 and 112 contact guidance.
- Direction to nearby emergency departments.
- Non-diagnostic response restrictions.
- Safety-focused conversational instructions.

Emergency detection cannot guarantee recognition of every urgent situation, including informal expressions and mixed-language queries. Users must never rely on the AI assistant for emergency triage.

### 6. Authentication and Personalization

CareNear uses Firebase Authentication and Cloud Firestore to provide personalized user experiences.

Users can sign in using Google and access their saved information.

**Account features:**

- Google Sign-In.
- Personal user profiles.
- Saved hospitals and clinics.
- Search history synchronization.
- Healthcare bookmarks.
- Community correction reports.
- Owner-isolated cloud data.

Firestore security rules follow a default-deny approach, restricting users to their own authorized records.

### 7. Privacy-First Architecture

CareNear is designed to minimize the storage of sensitive conversational information.

**Privacy principles:**

- Symptom conversations remain in browser memory during the active session.
- Symptom conversations are not persisted in Firestore.
- Symptom conversations are not saved in localStorage.
- AI requests are processed through the CareNear backend.
- Gemini requests use `store: false`.
- Generated speech is temporarily cached in server memory.
- Firestore access is restricted through security rules.

Browser speech recognition may involve processing by the browser provider's own infrastructure.

### 8. Progressive Web Application

CareNear supports an installable web application experience through Progressive Web App technologies.

**PWA capabilities:**

- Web App Manifest.
- Service worker integration.
- Installable application experience.
- Offline connectivity indicator.
- Asset caching.
- Responsive mobile interface.
- OpenGraph and Twitter metadata.
- Schema.org WebApplication structured data.

---

## Supported Languages

CareNear currently supports three languages across its AI assistant and voice interaction features.

| Feature | English | Tamil | Hindi |
|---|---|---|---|
| Text Input | Yes | Yes | Yes |
| Voice Input | Yes | Yes | Yes |
| AI Responses | Yes | Yes | Yes |
| Speech Output | Yes | Yes | Yes |
| Emergency Messaging | Yes | Yes | Yes |

Speech recognition uses the browser's supported speech recognition capabilities.

---

## System Architecture

CareNear follows a full-stack client-server architecture that integrates external mapping services, AI processing, authentication, and cloud database services.

```text
                       USER
                         |
                         v
               React + TypeScript UI
                         |
              +----------+----------+
              |                     |
              v                     v
        Google Maps API        Express Backend
              |                     |
              v              +------+------+
        Google Places         |      |      |
              |               v      v      v
              v            Gemini Gemini Gemini
        Healthcare          Search  Chat   TTS
        Discovery             |      |      |
                              +------+------+
                                     |
                                     v
                               AI Responses
                                     |
                                     v
                              React Frontend


                 Firebase Authentication
                            |
                            v
                      Cloud Firestore
                     (User-specific data)
```

### Architecture Principles

- Separation of frontend and backend responsibilities.
- Server-side handling of AI API requests.
- External real-world healthcare data integration.
- Secure authentication and database access.
- Independent AI search, chat, and speech services.
- Privacy-conscious conversational architecture.

---

## Technology Stack

CareNear uses a modern technology stack combining frontend development, backend services, artificial intelligence, mapping, and cloud infrastructure.

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite 8 |
| Styling | Tailwind CSS v4 |
| Icons | Lucide Icons |
| Maps | Google Maps JavaScript API, Places API (New) |
| Maps Integration | `@vis.gl/react-google-maps` |
| Backend | Node.js 22+, Express 4 |
| AI Integration | Google Gemini API, `@google/genai` |
| AI Search and Chat | `gemini-3.5-flash-lite` |
| AI Text-to-Speech | `gemini-3.8-flash-lite-tts` |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |
| PWA | `vite-plugin-pwa` |

---

## Project Structure

```text
CareNear/
│
├── server.ts
│
├── server/
│   ├── geminiSearch.ts
│   ├── geminiChat.ts
│   └── geminiTts.ts
│
├── src/
│   ├── components/
│   │   ├── Map
│   │   ├── Navbar
│   │   ├── SearchDrawer
│   │   ├── CareAssistant
│   │   ├── Modals
│   │   └── PWA UI
│   │
│   ├── contexts/
│   │   ├── Firebase Auth Context
│   │   └── ErrorBoundary
│   │
│   ├── data/
│   │   ├── Districts
│   │   └── Localization
│   │
│   ├── hooks/
│   │   └── PWA Install Hook
│   │
│   ├── utils/
│   │   ├── Google Places Mapper
│   │   ├── Distance and Directions
│   │   ├── Cloud Sync
│   │   └── AI Clients
│   │
│   └── firebase.ts
│
├── firestore.rules
├── firebase-blueprint.json
├── package.json
└── README.md
```

---

## API Documentation

CareNear exposes dedicated backend endpoints for AI search, conversational assistance, speech generation, and server health monitoring.

| Method | Endpoint | Description | Rate Limit |
|---|---|---|---|
| GET | `/api/health` | Server health and AI key status | No limit specified |
| POST | `/api/ai/search` | Natural-language healthcare search | 30 requests/min/IP |
| POST | `/api/ai/chat` | Non-diagnostic healthcare navigation | 20 requests/min/IP |
| POST | `/api/ai/tts` | AI-generated multilingual speech | 40 requests/min/IP |

### 1. Healthcare Search

**Endpoint:** `POST /api/ai/search`

Processes natural-language queries and identifies healthcare search intent across Tamil Nadu.

### 2. AI Care Assistant

**Endpoint:** `POST /api/ai/chat`

Handles multilingual healthcare navigation conversations with emergency escalation safeguards.

### 3. Text-to-Speech

**Endpoint:** `POST /api/ai/tts`

Generates natural-sounding speech in supported languages.

**Response characteristics:**

- WAV audio output.
- `X-TTS-Cache: HIT` or `MISS` response header.
- Temporary server-side audio caching.

### 4. Health Check

**Endpoint:** `GET /api/health`

Provides server health information and AI configuration status.

---

## Privacy and Security

Healthcare-related information deserves special protection.

CareNear follows a privacy-conscious architecture designed to minimize unnecessary data collection and restrict access to personal information.

| Area | Implementation |
|---|---|
| Symptom conversations | Browser memory only |
| Firestore storage | No symptom conversation persistence |
| Browser storage | No symptom conversation persistence in localStorage |
| AI requests | Backend-mediated Gemini requests |
| Gemini retention setting | `store: false` |
| Authentication | Firebase Google Sign-In |
| Database security | Default-deny Firestore rules |
| User data access | Owner-isolated access |
| TTS caching | Temporary server-memory cache |

**Voice privacy:** Voice input uses browser speech recognition. Depending on the browser implementation, audio processing may involve the browser provider's infrastructure.

**Important:** These protections describe the application's intended architecture and do not guarantee that external providers or infrastructure never process associated data. Users should review relevant third-party privacy policies.

---




## Medical Disclaimer

CareNear is strictly a **healthcare discovery and navigation platform**.

It does not provide medical diagnoses, clinical advice, prescriptions, or treatment recommendations.

Information provided by third-party healthcare listings and AI-generated responses may be inaccurate or outdated. Always verify critical information directly with the healthcare provider.

In any life-threatening emergency in India, call **108 or 112 immediately** or visit the nearest emergency department.

---



