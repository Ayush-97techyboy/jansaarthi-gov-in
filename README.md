# JanSaarthi (`jansaarthi.gov.in`)

Voice-first civic services assistant for Indian government departments, built for the **Wispr × Scaler Build for Bharat** hackathon.

## Components
1. **Dashboard, Web App & Shared API (`server.js` + `src/`):**
   - **Operations Dashboard (`/`):** Real-time queue of applications across all channels, search/status filters, 20-min edit-lock monitor, activity trail, and Firebase Google Auth login/logout (with zero-key Demo Google Account fallback).
   - **Citizen Mobile App (`/app`) & Self-Service Lobby Kiosk (`/kiosk`):** Hindi/Hinglish voice intake via Web Speech API (with voice presets, Wispr Flow dictation input, lobby-noise simulation, Sahayak Staff Override PIN `1234`, spoken + printable 6-digit token, and 15-second Kiosk idle auto-wipe).
   - **Unified Desk Portal (`/desk`):** Live scannable Session QR Code + rate-limited 6-digit OTP lookup (pre-seeded demo token `482915`), open print-only mode for Jan Seva Kendras / cyber cafés (auto-wiped after print), and Counter Officer Login (`0000`) for `Approve` / `Forward to Next Counter`.
   - **Shared Backend Conflict-Lock Store (`server.js`):** Enforces two-layer locking on `(aadhaar_hash, service_type)` (20-min simultaneous edit lock + persistent `DRAFT → SUBMITTED → UNDER_REVIEW → APPROVED` state), Representative/Family Code (`REP-XXXX`), and 5-attempt OTP rate limiting.
2. **Native Android Studio App (`android-app/`):**
   - Built with **Jetpack Compose + Material 3**, native Android `SpeechRecognizer` + `TextToSpeech` (`hi-IN`), Sahayak Staff Override, and live sync to `server.js` (`http://10.0.2.2:3000` on Android Emulator).

## Option 1: Run with Docker Compose (Recommended — Zero Keys Needed)

```bash
docker compose up --build
```

Open `http://localhost:3000` in your browser. No `.env` file or secret API keys are required (see `.env.example` for optional Firebase/Voice variables).

## Option 2: Run Locally with `npm run dev` (Zero Keys Needed)

```bash
npm install
npm run dev
```

This starts both the backend API (`http://localhost:3000`) and Vite frontend (`http://localhost:5173`). Open `http://localhost:5173` in your browser.
*(Optional: to enable live Firebase Google OAuth locally, copy `.env.example` to `.env` and fill in your `VITE_FIREBASE_*` values.)*

## Run Native Android App in Android Studio
1. Open `android-app/` in **Android Studio**.
2. Start an Android Emulator (AVD) or connect a phone via USB.
3. Click **Run 'app'** (or build `android-app/app/build/outputs/apk/debug/app-debug.apk` with `./gradlew assembleDebug`).
