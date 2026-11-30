# Tarang — Voice-First Daily & Safety Companion for Indian Seniors

> **Live Demo:** [https://tarang-qfcq.onrender.com/](https://tarang-qfcq.onrender.com/) *(Hosted on Render Free Tier — allow ~45s cold start if sleeping; works 100% offline/zero-API as well)*

**Tarang** is a calm-tech, voice-first progressive web companion built for Indian senior citizens (60+) living independently with weak eyesight, shaky hands, and mild memory loss — featuring a live family safety bridge for caregivers.

---

## Quick Start with Docker Compose (Zero-Key Ready)

Tarang boots cleanly out-of-the-box with **no `.env` file and zero API keys**:

```bash
git clone https://github.com/Apd108/Tarang.git
cd Tarang
docker compose up --build
```

Open `http://localhost:3000`.
- **Demo Login:** Mobile `9876543210`, OTP `1111` (one-tap quick-fill helpers included on screen).

---

## Local Development Setup

```bash
npm install
cp .env.example .env
npm run build && npm start
```

Or run frontend + backend in watch mode:

```bash
npm run dev:all
```

---

## Environment Variables & API Keys

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `3000` | HTTP port bound on `0.0.0.0` for Express + built Vite `dist/` bundle |
| `GEMINI_API_KEY` | No | *(empty)* | Enables live Gemini multimodal speech-to-intent, document OCR, and neural TTS. When omitted, Tarang falls back deterministically to its built-in 7-language offline NLU & Edge/Browser TTS. |
| `SARVAM_API_KEY` | No | *(empty)* | Optional regional Indian STT (`saaras:v4`) & voice enhancement (`bulbul:v3`) |
| `VITE_YOUTUBE_API_KEY` | No | *(empty)* | Optional YouTube Data API v3 key for embedded bhajan resolution with `onError` auto-recovery |

---

## Architecture & Resilience Overview

- **8-Language Native Support:** Full voice & native-script UI across **हिन्दी (`hi-IN`)**, **ଓଡ଼ିଆ (`or-IN`)**, **తెలుగు (`te-IN`)**, **മലയാളം (`ml-IN`)**, **தமிழ் (`ta-IN`)**, **বাংলা (`bn-IN`)**, **मराठी (`mr-IN`)**, and **English (`en-IN`)**, with Warm Heritage (Light) and Warm Obsidian (Dark) themes plus `.ultra-large` accessibility mode.
- **Local-First IndexedDB Storage:** Voice memories (raw `ArrayBuffer` + `Blob` cache), daily medicine dose logs, prescription schedules, and hydration tracking persist locally in IndexedDB.
- **Tiered AI Failover:** Cloud classification cascades cleanly across `gemini-3.8-flash` → `gemini-3.6-flash` → `gemini-3.5-flash-lite` → deterministic `detective.ts` rescue & client `offlineNlp.ts`.
- **Own-Voice Memory Recall:** Saves spoken locations (*"Chaabi drawer mein hai"*) with Yes/No confirmation and replays the senior's **own recorded voice clip** on recall.
- **7-Language Bedtime & Double-Dose Medicine Guardian:** Evaluates active prescriptions (`1-0-0`, `1-0-1`, `0-0-1`, `1-1-1`) against today's logs for bedtime/daily queries (`evaluateFullPrescriptionSchedule`) and blocks accidental double-dosing within 6 hours.
- **Zero-Recall Caregiver Voice Nudge:** From **Priya's Phone**, caregivers can send an incoming **Evening Medicine Check-In** or **Hydration / Hello Nudge** that speaks aloud on Maa's screen in her active language with one-tap voice reply.
- **Vernacular Scam Shield & Calm SOS:** Analyzes suspicious SMS/calls for Digital Arrest, KYC, and OTP traps with high-contrast alerts, and triggers instant **Calm SOS** (`Call Priya`, `108 Ambulance`, `Cancel SOS`) on distress phrases.
- **Judge Quick-Test:** Triple-tap the **Tarang** wordmark in the header anytime to open the **System Inspector**, or tap **Demo** to seed localized sample memories, prescriptions, and medicine logs.
