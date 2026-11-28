# Smriti — Voice-First Companion for Indian Seniors (60+)

Smriti is a calm-tech, voice-first progressive web companion built for Indian senior citizens living independently with weak eyesight, shaky hands, and mild memory loss — featuring a live family safety bridge for caregivers.

## Key Capabilities
- **7 Native Indian Languages**: Full voice & native-script UI in **हिन्दी (Hindi)**, **தமிழ் (Tamil)**, **తెలుగు (Telugu)**, **বাংলা (Bengali)**, **मराठी (Marathi)**, **ଓଡ଼ିଆ (Odia)**, and **മലയാളം (Malayalam)**.
- **Voice Memory Vault (IndexedDB Audio Playback)**: Saves spoken locations (*"Chaabi drawer mein hai"*) with Yes/No confirmation and replays the senior's **own recorded voice clip** on recall.
- **Double-Dose Medicine Guardian + Two-Way Priya Bridge**:
  - Logs daily medicines (`bp_tablet`, `sugar_tablet`, `thyroid_tablet`, `heart_tablet`, `general_medicine`) and prevents accidental repeat doses within 6 hours by vibrating, playing an urgent native warning + Maa's earlier recording, and alerting Priya.
  - Collapsible **Priya's Phone** drawer includes today's medicine status tracker, 4 one-tap gentle voice reminder chips to Maa's screen, and a live safety/activity feed.
- **Voice-First Prescription, Bill & Medicine Strip Explainer (`/api/explain-document`)**:
  - Supports real camera/photo uploads (`GEMINI_API_KEY`) plus **3 realistic Indian sample documents** (*Amlong-5 Medicine Strip*, *Dr. Mohanty Rx Prescription*, *TPCODL/BESCOM Electricity Bill*) that work completely offline too.
- **Mother-Tongue Scam Shield**: Analyzes suspicious SMS messages with high-contrast red/amber/green overlays, native spoken warnings, and real-time caregiver alerts.
- **Calm Voice SOS**: Instant distress detection (*"I fell"*, *"feeling dizzy"*, *"ମୋତେ ଭଲ ଲାଗୁନି"*, *"തല കറങ്ങുന്നു"*) triggers Priya alert + calm high-contrast SOS screen with giant dial links (`Call Priya`, `108 Ambulance`, `Cancel SOS`).
- **Voice-Controlled Accessibility & Daily Recap**: Say *"Speak slower"*, *"Make text bigger"*, or *"What did I tell you today?"* with persisted preferences, Web Audio earcon chimes, and an in-memory server LRU TTS cache (`X-TTS-Cache: HIT/MISS`).

---

## Quick Start (One-Command Docker — Zero API Keys Needed!)

```bash
docker compose up --build
```

Open `http://localhost:3000`.

### Zero-Key Offline Mode vs Cloud AI Mode
- **Zero-Key Offline Mode (no `.env` or API keys)**: Boots cleanly on port `3000`. Uses built-in multilingual offline NLP (`offlineNlp.ts`), heuristic scam scoring, pre-localized Indian sample documents (`medicine_strip`, `prescription`, `electricity_bill`), browser speech fallback (strictly matching device voices only), and Edge/Google TTS where available.
- **Cloud AI Mode**: Add keys to `.env` (see `.env.example`):
  - `GEMINI_API_KEY`: Enables Gemini multimodal audio STT (`gemini-audio`), Gemini 3.8 Native TTS (`gemini-3.8-tts`), Gemini scam analysis, and custom photo reading for prescriptions/bills.
  - `SARVAM_API_KEY` *(optional)*: Enables Sarvam AI `saaras:v4` codemix STT and `bulbul:v3` native TTS (`od-IN` / Indic voices).

---

## Judge Quick-Test Flows
1. Tap **Demo Data** in the top bar to load localized memories + a morning BP tablet logged ~2 hours ago.
2. Open the bottom 3-tab dock (**Priya's Phone**, **Test Inbox**, **Demo Docs**):
   - Try **Demo Docs** → tap *Amlong-5 Medicine Strip* → hear spoken native explanation → tap **Log This Medicine Now** to test the **Double-Dose Guardian** warning & earlier audio/time recall.
   - Try **Priya's Phone** → tap *Send BP Reminder* to watch a live gentle reminder arrive on Maa's screen.
   - Try **Test Inbox** → select the SBI KYC SMS → tap the mic and say *"Check this message"*.
   - Triple-tap the **Smriti** logo anytime to open the **Hidden System Inspector** (STT/TTS engines, `X-TTS-Cache` HIT/MISS, confidence, slots, speech rate, large text, and data reset).
