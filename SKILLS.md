# SKILLS.md — Agent Skills Reference

> Antigravity agent skills activated during the JanSaarthi development session.  
> Session: Wispr X Scaler Hackathon, 2026-11-30  
> Agent: Antigravity / Gemini 4 Hydrogen

---

## Skills Activated in This Session

### 1. `gemini-api-dev`
Used for structuring multi-role portal architecture decisions, PDF generation logic, and i18n key design.

### 2. `modern-web-guidance`
Triggered for all HTML/CSS and client-side JS decisions:
- Modal/dialog patterns for `PortalLoginPage` (Edwid-style card)
- Form validation for `.gov.in` email domain-lock
- QR display with `qrcode` library
- Responsive services catalog grid
- Empty wallet card state

### 3. `managing-python-dependencies`
Referenced for Docker + Node.js dependency management best practices in `Dockerfile` and `docker-compose.yml`.

### 4. `gemini-api-cli`
Used for research on PDF-1.4 binary generation (Canvas → JPEG → PDF blob without external PDF libraries).

### 5. `agy-customizations`
Referenced for skill discovery and loading priority during session setup.

---

## Skills Available (not activated this session)

The following skills are installed and available for future sessions on this project:

| Skill | Relevant Use Case |
|-------|------------------|
| `chrome-devtools` | Debugging portal routing, QR display, PDF download |
| `a11y-debugging` | Accessibility audit: ARIA labels, focus states, keyboard navigation for kiosk mode |
| `debug-optimize-lcp` | LCP optimization for the citizen portal (hero content) |
| `memory-leak-debugging` | If voice input (Web Speech API) causes memory leaks |
| `cookie-debugging` | Debugging Firebase Auth session persistence |
| `generative_ui` | Adding rich interactive widgets (e.g., live token tracker) |
| `building-data-apps` | If a Streamlit/React analytics dashboard is needed for officer telemetry |

---

## Agent Workflow Summary

### Phase 1 — Architecture Research
- Researched top civic dashboard patterns (UK GOV.UK, e-Estonia, DigiLocker, CPGRAMS)
- Defined 5-portal URL schema: `/citizen`, `/officer`, `/sahayak`, `/pdf`, `/kiosk`
- Defined RBAC matrix (Citizen / Sahayak / Officer)

### Phase 2 — UI Enhancement
- Replaced simple kiosk layout with professional dashboard design
- Added Department & Counter Bottlenecks (CPGRAMS MIS style)
- Added Intake Channel Mix filter
- Added Unified Applications Queue with SLA wait times
- Added Cross-Channel Activity Feed
- Added System, Auth & Lock Health panel

### Phase 3 — Portal Isolation
- Built `PortalLoginPage` (Edwid-style) for Officer and Sahayak
- Built `AuthModal` (Citizen-only, no Staff tabs)
- Implemented `parsePortalPath` / `buildPortalPath` URL helpers
- Citizen data privacy: `ownerLoginId/ownerEmail` scoping
- Officer `.gov.in` domain-lock on Google sign-in

### Phase 4 — PDF + QR
- Built `PdfSlipDownload` route at `/pdf?token=...&download=1`
- Built `pdfSlip.js` Canvas→JPEG→PDF-1.4 generator
- QR in `CitizenIntake` Step 5 and `DeskPortal` encodes PDF-only URL
- No session handoff to mobile — QR triggers download only

### Phase 5 — i18n (5 languages)
- Installed `react-i18next`
- Added translation keys: `portal.*`, `auth.*`, `dashboard.*`, `intake.*`
- Languages: English, Hindi, Tamil, Telugu, Marathi
- Language switcher in header

### Phase 6 — RBAC Server Enforcement
- `POST /api/applications/status` returns HTTP 403 for `role: "Kiosk Sahayak"` + `nextStatus: "APPROVED"`
- Sahayak can only assign counter numbers via unique SAH-ID

### Phase 7 — Verification
- Browser E2E tests via Antigravity browser subagents
- All portal routes verified: `/citizen`, `/officer`, `/sahayak`, `/pdf`
- PDF download verified: 189 KB, valid `%PDF-1.4` ... `%%EOF`
- RBAC 403 verified on Sahayak approve attempt

---

## Project Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite 5 |
| Routing | Custom `parsePortalPath` (no React Router) |
| State | Zustand (`janSaarthiStore`) |
| i18n | react-i18next (5 languages) |
| Auth | Firebase Auth (Google, demo mode) |
| Backend | Node.js + Express (`server.js`) |
| Database | In-memory + JSON file (`data/applications.json`) |
| PDF | Canvas API → JPEG → PDF-1.4 binary (no external PDF lib) |
| QR | `qrcode` npm library |
| Containerization | Docker + docker-compose |
| Hosting | Firebase Hosting (SPA rewrite) |
| Mobile | Android Kotlin + Jetpack Compose |
| Voice | Web Speech API (browser-native) |
