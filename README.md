# CareNear — Tamil Nadu Healthcare Finder

**CareNear** is a multilingual, full-stack healthcare discovery and navigation web app for finding live nearby hospitals, clinics, doctors, pharmacies, diagnostic centers, and 24/7 emergency care across **all 38 official districts of Tamil Nadu**.

Built with **English, Tamil (தமிழ்), and Hindi (हिंदी)** support, voice input, natural AI read-aloud speech, and strict non-diagnostic safety guardrails.

---

## Features

- **Live Healthcare Discovery (No Mock Data):** Powered by Google Maps Platform (Maps JavaScript API & Places API New) with real-time ratings, distance calculations, open/closed status, weekly opening hours, phone links, WhatsApp sharing, and Driving/Walking/Transit directions.
- **All 38 Tamil Nadu Districts & Town Aliases:** Instant and AI-assisted search covers every official district plus common local aliases (e.g., *Ooty, Hosur, Trichy, Kovai, Nellai, Tambaram, Kumbakonam, Nagercoil, Tuticorin, Sivakasi, Rameswaram, Kodaikanal*).
- **Multilingual Symptom-to-Care Assistant (Voice + Text):**
  - Users can type or speak symptoms using browser speech recognition (`en-IN`, `ta-IN`, `hi-IN`).
  - Independent chatbot language switcher (**English | தமிழ் | हिंदी**) that changes only the assistant without altering the rest of the website.
  - Natural AI **Listen / Stop** read-aloud playback (`audio/wav`) in Tamil, Hindi, and English with script-aware voice routing and caching.
- **Safety & Privacy by Design:**
  - Strictly care navigation — **never diagnoses diseases or recommends medicines**.
  - Hard emergency escalation backstop (EN/TA/HI) directing urgent cases to **108 / 112** and 24/7 emergency hospitals.
  - Stateless Gemini API calls (`store: false`); symptom conversations remain in browser memory only and are **never** saved to Firestore or `localStorage`.
- **Accounts, Bookmarks & Community Reports:** Google Sign-In via Firebase Auth with owner-isolated Cloud Firestore sync for user profiles, saved hospitals/clinics, search history, and admin-reviewed correction reports.
- **Installable PWA & SEO:** Offline indicator, Web App Manifest, service worker caching, OpenGraph/Twitter meta tags, and Schema.org `WebApplication` JSON-LD.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, `@vis.gl/react-google-maps`, `vite-plugin-pwa` |
| **Backend** | Node.js (v22+), Express 4, `@google/genai` (Interactions API) |
| **AI Models** | `gemini-3.5-flash-lite` (search & chat), `gemini-3.8-flash-lite-tts` (natural TTS on `v1beta`) |
| **Auth & Database** | Firebase Authentication (Google Sign-In) & Cloud Firestore with hardened `firestore.rules` |

---

## Project Structure

```text
├── server.ts                  # Express server, API routes, split rate limits, Vite middleware
├── server/
│   ├── geminiSearch.ts        # AI natural-language search across 38 TN districts
│   ├── geminiChat.ts          # Symptom-to-care chatbot + emergency safety backstop
│   └── geminiTts.ts           # Natural EN/TA/HI TTS + hashed TTL-bounded LRU cache
├── src/
│   ├── components/            # Map, Navbar, Search Drawer, Care Assistant, Modals, PWA UI
│   ├── contexts/              # Firebase Auth context & React ErrorBoundary
│   ├── data/                  # All 38 districts & EN/TA/HI localization dictionaries
│   ├── hooks/                 # PWA install prompt hook
│   ├── utils/                 # Google Places mapper, distance/directions, cloud sync, AI clients
│   └── firebase.ts            # Firebase SDK initialization & error reporting helpers
├── firestore.rules            # Default-deny, owner-isolated Firestore security rules
├── firebase-blueprint.json    # Firestore entity schemas & collection definitions
└── .env.example               # Required environment variable names
```

---

## API Endpoints

| Method | Path | Purpose | Rate Limit |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Server health and AI key status check | — |
| `POST` | `/api/ai/search` | Parses natural-language care queries across Tamil Nadu | 30 req/min/IP |
| `POST` | `/api/ai/chat` | Non-diagnostic symptom navigation with `108/112` escalation | 20 req/min/IP |
| `POST` | `/api/ai/tts` | Generates natural `audio/wav` speech (`X-TTS-Cache: HIT \| MISS`) | 40 req/min/IP |

---

## Getting Started Locally

### Prerequisites
- **Node.js 22+** (or `tsx` for development)
- A **Gemini API key**
- A **Google Maps Platform API key** with **Maps JavaScript API** and **Places API (New)** enabled
- A **Firebase project** with Google Sign-In and Cloud Firestore enabled

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and fill in your values:
```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
VITE_GOOGLE_MAPS_API_KEY="YOUR_GOOGLE_MAPS_API_KEY"
APP_URL="http://localhost:3000"
```

### 3. Configure Firebase
Update `firebase-applet-config.json` with your own Firebase web app configuration, then deploy `firestore.rules` to your Firestore database. Make sure your local and production domains are listed under **Firebase Console → Authentication → Settings → Authorized domains**.

### 4. Run in development
```bash
npm run dev
```
Open `http://localhost:3000`.

### 5. Build and run in production
```bash
npm run build
npm run start
```

---

## Limitations

- Live listings come from Google Maps Platform and do not include real-time hospital bed availability, consultation fees, or doctor queue times.
- In-memory rate limits and the TTS LRU cache are scoped to a single Node server instance and reset on restart.
- Always restrict your Google Maps API key to your production HTTP referrers and required APIs in Google Cloud Console.

---

## Medical Disclaimer

CareNear is strictly a **healthcare discovery and navigation tool**. It does not provide medical diagnoses, clinical advice, or prescriptions. In any life-threatening emergency in India, call **108** or **112** immediately or visit the nearest 24/7 emergency department.
