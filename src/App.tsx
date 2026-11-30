import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  AcousticMeta,
  AppState,
  ClassificationResult,
  CloudContextPayload,
  Contact,
  ConversationTurn,
  DebugInfo,
  DocumentExplanation,
  DocumentPresetId,
  FamilyAlert,
  HydrationSettings,
  HydrationSummary,
  InboxMessage,
  LanguageCode,
  MedicineDoseLog,
  MedicineKey,
  MemoryItem,
  PrescriptionRule,
  SmritiPrefs,
  SpeechRatePref,
  ThemeMode
} from './types';
import { LANGUAGES, LanguageConfig } from './data/languages';
import {
  Bhajan,
  CaregiverReminderPreset,
  CURATED_BHAJANS,
  DEMO_CONTACTS,
  DEMO_INBOX,
  getLocalizedDemoMemories
} from './data/demoData';
import {
  getActiveTtsEngine,
  getLastTtsCache,
  getLastTtsError,
  getLastTtsLatencyMs,
  isAudioCaptureSupported,
  isSpeechRecognitionSupported,
  listen,
  playUserVoiceClip,
  speak,
  speakAndPlayClip,
  stopSpeaking
} from './lib/voice';
import {
  canonicalToItemKey,
  clearAllMemories,
  clearHydrationLogs,
  clearMedicineLogs,
  clearPrescriptionRules,
  findMemory,
  getAllMemories,
  getAllPrescriptionRules,
  getCanonicalItem,
  getHydrationSettings,
  getLastMedicineDose,
  getMedicineDisplayName,
  getPrescriptionRule,
  getRecentMedicineDose,
  getTodayHydration,
  getTodayMedicineLogs,
  getTodayMemories,
  logMedicineDose,
  logWaterGlass,
  saveHydrationSettings,
  saveMemory,
  savePrescriptionRules,
  seedDemoHydration,
  seedDemoMedicineLogs,
  seedDemoMemories,
  seedDemoPrescriptions,
  sortMemoriesByPriority
} from './lib/memoryDb';
import {
  computeNextDose,
  DEFAULT_DEMO_PRESCRIPTIONS,
  evaluateFullPrescriptionSchedule,
  formatScheduleSpeech,
  formatSlotClock,
  FullPrescriptionScheduleEvaluation,
  getDoctorRxHeaderLabel,
  NextDoseComputation
} from './lib/prescriptionSchedule';
import {
  checkScam,
  checkServerHealth,
  classifyIntent,
  explainDocument,
  transcribeAndClassify
} from './lib/api';
import { classifyOffline, parseMemoryItemAndPlace } from './lib/offlineNlp';
import { playAlertChime, playSuccessChime, playWaterChime } from './lib/earcons';
import { SampleDocumentArtwork } from './components/SampleDocumentArtwork';
import { CaregiverDrawers } from './components/CaregiverDrawers';
import { BhajanMusicPlayer } from './components/BhajanMusicPlayer';
import { AuthSession, OnboardingFlow } from './components/OnboardingFlow';
import {
  formatClientMusicConfirm,
  getClientClassicMusicAction,
  toMusicLanguageCode
} from './lib/musicIntent';

const LANGUAGE_STORAGE_KEY = 'smriti_language';
const SELECTED_LANG_KEY = 'tarang_selected_lang';
const AUTH_SESSION_KEY = 'tarang_auth_session';
const PREFS_STORAGE_KEY = 'smriti_prefs';
const THEME_STORAGE_KEY = 'smriti_theme';

function loadAuthSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.phone === 'string') return parsed as AuthSession;
  } catch {
    // Ignore storage error
  }
  return null;
}

function loadSavedSelectedLang(): LanguageCode | null {
  try {
    const primary = localStorage.getItem(SELECTED_LANG_KEY) as LanguageCode | null;
    if (primary && LANGUAGES[primary]) return primary;
    const legacy = localStorage.getItem(LANGUAGE_STORAGE_KEY) as LanguageCode | null;
    if (legacy && LANGUAGES[legacy]) return legacy;
  } catch {
    // Ignore storage error
  }
  return null;
}

function loadSavedTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage error
  }
  return 'light';
}

function getBhajanForLanguage(lang: LanguageCode): Bhajan {
  const short = toMusicLanguageCode(lang);
  return (
    CURATED_BHAJANS.find((b) => b.language === short) ||
    CURATED_BHAJANS[0]
  );
}

function loadSavedPrefs(): SmritiPrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        speechRate: parsed.speechRate === 'slow' ? 'slow' : 'normal',
        largeText: Boolean(parsed.largeText)
      };
    }
  } catch {
    // Ignore
  }
  return { speechRate: 'normal', largeText: false };
}

function formatRelativeTime(ts: number, language: LanguageCode): string {
  const diffMs = Math.max(0, Date.now() - ts);
  const diffMins = Math.max(0, Math.round(diffMs / 60000));
  const diffHours = Math.max(1, Math.round(diffMs / 3600000));

  if (diffMins < 2) {
    switch (language) {
      case 'ml-IN':
        return 'ഇപ്പോൾ';
      case 'or-IN':
        return 'ଏବେ';
      case 'ta-IN':
        return 'இப்போது';
      case 'te-IN':
        return 'ఇప్పుడే';
      case 'bn-IN':
        return 'এইমাত্র';
      case 'mr-IN':
        return 'आत्ताच';
      case 'hi-IN':
      default:
        return 'अभी';
    }
  }

  if (diffMins < 60) {
    switch (language) {
      case 'ml-IN':
        return `${diffMins} മിനിറ്റ് മുമ്പ്`;
      case 'or-IN':
        return `${diffMins} ମିନିଟ୍ ପୂର୍ବରୁ`;
      case 'ta-IN':
        return `${diffMins} நிமிடம் முன்`;
      case 'te-IN':
        return `${diffMins} నిమిషాల క్రితం`;
      case 'bn-IN':
        return `${diffMins} মিনিট আগে`;
      case 'mr-IN':
        return `${diffMins} मिनिटांपूर्वी`;
      case 'hi-IN':
      default:
        return `${diffMins} मिनट पहले`;
    }
  }

  switch (language) {
    case 'ml-IN':
      return `${diffHours} മണിക്കൂർ മുമ്പ്`;
    case 'or-IN':
      return `${diffHours} ଘଣ୍ଟା ପୂର୍ବରୁ`;
    case 'ta-IN':
      return `${diffHours} மணி முன்`;
    case 'te-IN':
      return `${diffHours} గంటల క్రితం`;
    case 'bn-IN':
      return `${diffHours} ঘণ্টা আগে`;
    case 'mr-IN':
      return `${diffHours} तासांपूर्वी`;
    case 'hi-IN':
    default:
      return `${diffHours} घंटे पहले`;
  }
}

function formatClockAndAgo(ts: number, language: LanguageCode): string {
  const timeStr = new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return `${timeStr} (${formatRelativeTime(ts, language)})`;
}

function formatTime(ts: number, language: LanguageCode): string {
  const diffHours = (Date.now() - ts) / (1000 * 3600);
  if (diffHours < 6) {
    return formatRelativeTime(ts, language);
  }
  return new Date(ts).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function cleanBadgeText(raw: string): string {
  return raw.replace(/^[\u{1F300}-\u{1FAFF}\u2600-\u27BF✓✕]\s*/u, '').trim();
}

const SvgCheck: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const SvgClose: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const SvgSpeaker: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </svg>
);

const SvgPill: React.FC<{ size?: number }> = ({ size = 17 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
    <path d="m8.5 8.5 7 7" />
  </svg>
);

const SvgWater: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
  </svg>
);

const SvgClock: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const SvgAlert: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const SvgPhone: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
);

const SvgShield: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);

const SvgDoc: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="8" y1="13" x2="16" y2="13" />
    <line x1="8" y1="17" x2="13" y2="17" />
  </svg>
);

const SvgKey: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="7.5" cy="15.5" r="5.5" />
    <path d="m21 2-9.6 9.6" />
    <path d="m15.5 7.5 3 3L22 7l-3-3" />
  </svg>
);

const SvgHeart: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  </svg>
);

const SvgSun: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2" />
    <path d="M12 20v2" />
    <path d="m4.93 4.93 1.41 1.41" />
    <path d="m17.66 17.66 1.41 1.41" />
    <path d="M2 12h2" />
    <path d="M20 12h2" />
    <path d="m6.34 17.66-1.41 1.41" />
    <path d="m19.07 4.93-1.41 1.41" />
  </svg>
);

const SvgMoon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
);

const SvgBulb: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
    <path d="M9 18h6" />
    <path d="M10 22h4" />
  </svg>
);

const SvgChevronRight: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m9 18 6-6-6-6" />
  </svg>
);

export const App: React.FC = () => {
  const initialPrefs = loadSavedPrefs();

  const [theme, setTheme] = useState<ThemeMode>(() => loadSavedTheme());
  const [authSession, setAuthSession] = useState<AuthSession | null>(() => loadAuthSession());
  const [hasConfirmedLang, setHasConfirmedLang] = useState<boolean>(() =>
    Boolean(loadSavedSelectedLang())
  );
  const [onboardingJustFinished, setOnboardingJustFinished] = useState<boolean>(false);
  const [language, setLanguage] = useState<LanguageCode>(
    () => loadSavedSelectedLang() || 'hi-IN'
  );
  const [showLanguageOverlay, setShowLanguageOverlay] = useState<boolean>(false);
  const [showLanguageMenu, setShowLanguageMenu] = useState<boolean>(false);
  const [showHintsDrawer, setShowHintsDrawer] = useState<boolean>(false);
  const [showQuickTypeInput, setShowQuickTypeInput] = useState<boolean>(false);
  const [quickTypeText, setQuickTypeText] = useState<string>('');
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', theme === 'dark' ? '#161412' : '#F9F5EC');
      }
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage error
    }
    setDebugInfo((prev) => ({ ...prev, theme }));
  }, [theme]);

  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const [speechRate, setSpeechRate] = useState<SpeechRatePref>(initialPrefs.speechRate);
  const [largeText, setLargeText] = useState<boolean>(initialPrefs.largeText);
  const speechRateRef = useRef<SpeechRatePref>(initialPrefs.speechRate);

  const [appState, setAppState] = useState<AppState>('idle');
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [assistantText, setAssistantText] = useState<string>('');
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [browserSupportError, setBrowserSupportError] = useState<string | null>(null);

  const [cloudVoiceReady, setCloudVoiceReady] = useState<boolean>(false);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean>(false);
  const [sarvamConfigured, setSarvamConfigured] = useState<boolean>(false);
  const [serverModel, setServerModel] = useState<string>('offline');

  // Pending Memory Confirmation (preserves Turn-1 voice clip through Turn-2 confirmation)
  const [pendingMemory, setPendingMemory] = useState<{
    itemKey?: string;
    item: string;
    place: string;
    capturedAudioBlob: Blob | null;
    transcript: string;
  } | null>(null);

  // Recall Playback
  const [activeRecall, setActiveRecall] = useState<{ item: MemoryItem } | null>(null);
  const [ambiguousMatches, setAmbiguousMatches] = useState<MemoryItem[] | null>(null);

  // Local in-place playback state so replay buttons never reset view to homepage
  const [playingClipId, setPlayingClipId] = useState<string | null>(null);
  const clipPlaybackTokenRef = useRef<number>(0);

  // Feature 1: Double-Dose Medicine Guardian + Priya Bridge
  const [pendingMedicine, setPendingMedicine] = useState<{
    medicineKey: MedicineKey;
    displayName: string;
    capturedAudioBlob: Blob | null;
    transcript: string;
  } | null>(null);

  const [doubleDoseWarning, setDoubleDoseWarning] = useState<{
    medicineKey: MedicineKey;
    displayName: string;
    earlierDose: MedicineDoseLog;
    timeDesc: string;
    incomingAudioBlob: Blob | null;
    incomingTranscript: string;
  } | null>(null);

  const [checkMedicineResult, setCheckMedicineResult] = useState<{
    medicineKey: MedicineKey;
    displayName: string;
    dose: MedicineDoseLog | null;
    scheduleInfo?: NextDoseComputation | null;
    askingSchedule?: boolean;
    fullSchedule?: FullPrescriptionScheduleEvaluation | null;
  } | null>(null);

  const [priyaReminder, setPriyaReminder] = useState<{
    preset: CaregiverReminderPreset;
    text: string;
  } | null>(null);

  const [proactiveCheckIn, setProactiveCheckIn] = useState<{
    kind: 'medicine' | 'hydration_hello' | 'custom';
    eyebrow: string;
    promptText: string;
    spokenText: string;
  } | null>(null);

  // Feature 2: Document Explainer
  const [activeDocument, setActiveDocument] = useState<{
    presetId?: DocumentPresetId;
    imageDataUrl?: string | null;
    explanation: DocumentExplanation | null;
    loading: boolean;
  } | null>(null);

  // Feature 3: Calm Voice SOS
  const [sosActive, setSosActive] = useState<boolean>(false);
  const [sosCallBanner, setSosCallBanner] = useState<string | null>(null);

  // Feature 4: Daily Recap Card
  const [dailyRecapData, setDailyRecapData] = useState<{
    memories: MemoryItem[];
    medLogs: MedicineDoseLog[];
    hydration: HydrationSummary;
    spokenText: string;
  } | null>(null);

  // Feature 5: Calm Hydration Reminder ("Drink Water")
  const [hydrationSettings, setHydrationSettings] = useState<HydrationSettings>(() =>
    getHydrationSettings()
  );
  const [todayHydration, setTodayHydration] = useState<HydrationSummary>({
    todayCount: 0,
    lastDrankAt: null,
    targetGlasses: 8
  });
const GENTLE_WATER_REMINDERS: Record<LanguageCode, string[]> = {
  'en-IN': [
    "Maa, take a gentle sip of water whenever you're comfortable.",
    "It's been a little while—would you like a glass of water now?",
    'A quick sip of water keeps you fresh, Maa.',
    'Whenever you feel ready, please have a little water, Maa.'
  ],
  'or-IN': [
    'ମାଆ, ଧୀରେ ଧୀରେ ଟିକେ ପାଣି ପିଇଦିଅନ୍ତୁ।',
    'ବହୁତ ସମୟ ହେଲାଣି—ଏବେ ଗୋଟିଏ ଗ୍ଲାସ୍ ପାଣି ପିଇବେ କି?',
    'ଟିକେ ପାଣି ପିଇଦେଲେ ଭଲ ଲାଗିବ, ମାଆ।',
    'ଆପଣଙ୍କ ସୁବିଧା ଅନୁସାରେ ଟିକେ ପାଣି ପିଇନିଅନ୍ତୁ, ମାଆ।'
  ],
  'hi-IN': [
    'माँ, आराम से थोड़ा पानी पी लीजिए।',
    'काफ़ी देर हो गई है—अभी एक गिलास पानी पिएँगी?',
    'थोड़ा पानी पी लें माँ, अच्छा लगेगा।',
    'जब मन करे माँ, एक घूँट ताज़ा पानी पी लीजिए।'
  ],
  'te-IN': [
    'అమ్మా, మీకు వీలైనప్పుడు కొంచెం నీళ్ళు తాగండి.',
    'చాలా సేపైంది—ఇప్పుడు ఒక గ్లాసు నీళ్ళు తాగుతారా అమ్మా?',
    'కొంచెం నీళ్ళు తాగితే హాయిగా ఉంటుంది అమ్మా.',
    'అమ్మా, మెల్లగా ఒక గుక్క మంచినీళ్ళు తాగండి.'
  ],
  'ml-IN': [
    'അമ്മേ, സൗകര്യപ്പെടുമ്പോൾ അല്പം വെള്ളം കുടിക്കൂ.',
    'കുറച്ചു സമയമായി—ഇപ്പോൾ ഒരു ഗ്ലാസ് വെള്ളം കുടിക്കാമോ അമ്മേ?',
    'അല്പം വെള്ളം കുടിച്ചാൽ നല്ല ഉന്മേഷം തോന്നും അമ്മേ.',
    'അമ്മേ, പതുക്കെ ഒരിറക്ക് വെള്ളം കുടിക്കൂ.'
  ],
  'ta-IN': [
    'அம்மா, சௌகரியமாக இருக்கும்போது கொஞ்சம் தண்ணீர் குடியுங்கள்.',
    'சற்று நேரமாகிவிட்டது—இப்போது ஒரு கிளாஸ் தண்ணீர் குடிக்கலாமா அம்மா?',
    'கொஞ்சம் தண்ணீர் குடித்தால் புத்துணர்ச்சியாக இருக்கும் அம்மா.',
    'அம்மா, மெதுவாக ஒரு மிடறு தண்ணீர் குடியுங்கள்.'
  ],
  'bn-IN': [
    'মা, আরাম করে একটু জল খেয়ে নিন।',
    'অনেকক্ষণ হয়েছে—এখন একটু জল খাবেন মা?',
    'একটু জল খেলে ভালো লাগবে, মা।',
    'মা, আপনার সুবিধামতো একটু জল খেয়ে নিন।'
  ],
  'mr-IN': [
    'आई, सवडीने थोडे पाणी पिऊन घ्या.',
    'बराच वेळ झाला आहे—आता थोडे पाणी पिणार का आई?',
    'थोडं पाणी प्यायल्याने छान ताजंतवानं वाटेल, आई.',
    'आई, आरामात एखादा घोट पाणी पिऊन घ्या.'
  ]
};

const GENTLE_WATER_LOGGED_REPLIES: Record<LanguageCode, string> = {
  'en-IN': "Okay Maa, I've noted that you drank water. Well done!",
  'or-IN': 'ଠିକ୍ ଅଛି ମାଆ, ଆପଣ ପାଣି ପିଇଛନ୍ତି ବୋଲି ମୁଁ ମନେ ରଖିଲି। ବହୁତ ଭଲ!',
  'hi-IN': 'ठीक है माँ, मैंने ध्यान रख लिया कि आपने पानी पी लिया। बहुत अच्छा!',
  'te-IN': 'సరే అమ్మా, మీరు నీళ్ళు తాగారని గుర్తుంచుకున్నాను. చాలా మంచిది!',
  'ml-IN': 'ശരി അമ്മേ, അമ്മ വെള്ളം കുടിച്ചതായി ഞാൻ ഓർത്തു വെച്ചു. വളരെ നല്ലത്!',
  'ta-IN': 'சரி அம்மா, நீங்கள் தண்ணீர் குடித்ததைப் பதிவு செய்துவிட்டேன். மிகவும் நல்லது!',
  'bn-IN': 'ঠিক আছে মা, আপনি জল খেয়েছেন তা মনে রাখলাম। খুব ভালো!',
  'mr-IN': 'ठीक आहे आई, तुम्ही पाणी प्यायल्याची नोंद केली आहे. खूप छान!'
};

const HYDRATION_PILL_LABELS: Record<LanguageCode, string> = {
  'en-IN': 'Hydration',
  'or-IN': 'ପାଣି ମନେପକାଇବା',
  'hi-IN': 'पानी की याद',
  'te-IN': 'నీటి గుర్తు',
  'ml-IN': 'വെള്ളം കുടിക്കൂ',
  'ta-IN': 'தண்ணீர் நினைவூட்டல்',
  'bn-IN': 'জলের মনে করানো',
  'mr-IN': 'पाण्याची आठवण'
};

function pickRandomWaterReminder(language: LanguageCode): string {
  const pool = GENTLE_WATER_REMINDERS[language] || GENTLE_WATER_REMINDERS['en-IN'];
  return pool[Math.floor(Math.random() * pool.length)];
}

  const [waterReminderCard, setWaterReminderCard] = useState<{
    message: string;
  } | null>(null);
  const sessionStartAtRef = useRef<number>(Date.now());
  const waterSnoozeUntilRef = useRef<number>(0);
  const waterSnoozeTimerRef = useRef<any>(null);
  const pendingDueWaterRef = useRef<boolean>(false);
  const idleDelayWaterTimerRef = useRef<any>(null);
  const hydrationBusyRef = useRef<boolean>(false);
  const waterSettingsRef = useRef<HydrationSettings>(hydrationSettings);
  const todayHydrationRef = useRef<HydrationSummary>(todayHydration);

  // Hands-Free Existing Action States
  const [activeMusic, setActiveMusic] = useState<Bhajan | null>(null);
  const [pendingMusicChoice, setPendingMusicChoice] = useState<boolean>(false);
  const [pendingCallContact, setPendingCallContact] = useState<Contact | null>(null);
  const [activeCallContact, setActiveCallContact] = useState<Contact | null>(null);
  const [readingMessage, setReadingMessage] = useState<InboxMessage | null>(null);
  const [pendingReadAgain, setPendingReadAgain] = useState<boolean>(false);

  // Scam Result Full-Screen Overlay
  const [scamResult, setScamResult] = useState<{
    verdict: 'SCAM' | 'SUSPICIOUS' | 'SAFE';
    riskScore?: number;
    scamType?: string;
    redFlags?: string[];
    reason: string;
    spokenReply: string;
    message: InboxMessage;
  } | null>(null);

  // Guardrail: Consecutive Failures & Quick Actions
  const [consecutiveFailures, setConsecutiveFailures] = useState<number>(0);
  const [showQuickActions, setShowQuickActions] = useState<boolean>(false);

  // Timers & synced DB refs
  const silenceTimerRef = useRef<any>(null);
  const activePromptIdRef = useRef<number>(0);
  const snoozeTimerRef = useRef<any>(null);
  const memoriesRef = useRef<MemoryItem[]>([]);
  const medicineLogsRef = useRef<MedicineDoseLog[]>([]);
  const cloudVoiceReadyRef = useRef<boolean>(false);

  // Inbox, Alerts & DB Counts
  const [activeMessage, setActiveMessage] = useState<InboxMessage>(DEMO_INBOX[0]);
  const [familyAlerts, setFamilyAlerts] = useState<FamilyAlert[]>([]);
  const [unreadAlerts, setUnreadAlerts] = useState<number>(0);
  const [hasUrgentUnread, setHasUrgentUnread] = useState<boolean>(false);
  const [memoriesCount, setMemoriesCount] = useState<number>(0);
  const [todayMedLogs, setTodayMedLogs] = useState<MedicineDoseLog[]>([]);
  const [activePrescriptions, setActivePrescriptions] = useState<PrescriptionRule[]>([]);
  const [demoLoaded, setDemoLoaded] = useState<boolean>(false);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  // Collapsible Bottom Drawers (Collapsed by Default)
  const [showPriyaDrawer, setShowPriyaDrawer] = useState<boolean>(false);
  const [showInboxDrawer, setShowInboxDrawer] = useState<boolean>(false);
  const [showDocsDrawer, setShowDocsDrawer] = useState<boolean>(false);

  // Triple-Tap Debug Panel
  const [showDebug, setShowDebug] = useState<boolean>(false);
  const tripleTapRef = useRef<{ count: number; timer: any }>({ count: 0, timer: null });
  const [debugInfo, setDebugInfo] = useState<DebugInfo>({
    rawTranscript: '',
    intent: '-',
    slots: {},
    confidence: 0,
    language: 'hi-IN',
    engine: 'offline',
    sttEngine: 'offline',
    ttsEngine: 'none',
    ttsCache: '-',
    ttsLatencyMs: 0,
    speechRate: initialPrefs.speechRate,
    largeText: initialPrefs.largeText,
    theme: loadSavedTheme(),
    medLogsCount: 0,
    keyConfigured: false,
    geminiConfigured: false,
    sarvamConfigured: false,
    model: 'offline',
    lastError: '',
    lastEvent: 'Initialized'
  });

  const [recentHistory, setRecentHistory] = useState<ConversationTurn[]>([]);
  const recentHistoryRef = useRef<ConversationTurn[]>([]);

  const activeVoiceSessionRef = useRef<{ stop: (cancel?: boolean) => void } | null>(null);
  const langConfig: LanguageConfig = LANGUAGES[language] || LANGUAGES['hi-IN'];

  useEffect(() => {
    recentHistoryRef.current = recentHistory;
  }, [recentHistory]);

  const appendTurn = useCallback((userText: string, assistantReply: string) => {
    const cleanUser = userText.trim();
    const cleanAssistant = assistantReply.trim();
    if (!cleanUser && !cleanAssistant) return;
    setRecentHistory((prev) => {
      const next: ConversationTurn[] = [...prev];
      if (cleanUser) next.push({ role: 'user', text: cleanUser });
      if (cleanAssistant) next.push({ role: 'assistant', text: cleanAssistant });
      const trimmed = next.slice(-12);
      recentHistoryRef.current = trimmed;
      return trimmed;
    });
  }, []);

  const buildCloudContext = useCallback(async (localTimeOverride?: string): Promise<CloudContextPayload> => {
    const [allMems, todayMeds, activePrescriptions, hydrationSummary] = await Promise.all([
      getAllMemories(),
      getTodayMedicineLogs(),
      getAllPrescriptionRules(),
      getTodayHydration()
    ]);
    memoriesRef.current = allMems;
    medicineLogsRef.current = todayMeds;
    todayHydrationRef.current = hydrationSummary;
    return {
      localTime:
        localTimeOverride ||
        new Date().toLocaleString('en-IN', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        }),
      savedMemories: allMems.slice(0, 20).map((m) => ({
        id: m.id,
        item: m.item,
        place: m.place,
        transcript: m.transcript,
        timeAgo: formatTime(m.timestamp, language)
      })),
      todayMedicines: todayMeds.map((d) => ({
        medicineKey: d.medicineKey,
        displayName: d.displayName,
        takenAtLabel: formatClockAndAgo(d.takenAt, language)
      })),
      activePrescriptions,
      todayHydration: hydrationSummary,
      recentHistory: recentHistoryRef.current
    };
  }, [language]);

  // Keep prefs persisted
  useEffect(() => {
    speechRateRef.current = speechRate;
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ speechRate, largeText }));
    } catch {
      // Ignore
    }
    setDebugInfo((prev) => ({ ...prev, speechRate, largeText }));
  }, [speechRate, largeText]);

  const refreshCounts = useCallback(async () => {
    try {
      const [items, medLogs, hydrationSummary, rxRules] = await Promise.all([
        getAllMemories(),
        getTodayMedicineLogs(),
        getTodayHydration(),
        getAllPrescriptionRules()
      ]);
      memoriesRef.current = items;
      medicineLogsRef.current = medLogs;
      todayHydrationRef.current = hydrationSummary;
      setMemoriesCount(items.length);
      setTodayMedLogs(medLogs);
      setTodayHydration(hydrationSummary);
      setActivePrescriptions(rxRules);
      setDebugInfo((prev) => ({ ...prev, medLogsCount: medLogs.length }));
    } catch {
      memoriesRef.current = [];
      medicineLogsRef.current = [];
      setMemoriesCount(0);
      setTodayMedLogs([]);
      setActivePrescriptions([]);
    }
  }, []);

  const pushFamilyAlert = useCallback((alert: FamilyAlert) => {
    setFamilyAlerts((prev) => [alert, ...prev]);
    setUnreadAlerts((c) => c + 1);
    if (alert.severity === 'SOS' || alert.severity === 'SCAM') {
      setHasUrgentUnread(true);
    }
  }, []);

  const clearSnoozeTimer = useCallback(() => {
    if (snoozeTimerRef.current) {
      clearTimeout(snoozeTimerRef.current);
      snoozeTimerRef.current = null;
    }
  }, []);

  const clearPromptTimers = useCallback(() => {
    activePromptIdRef.current++;
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const clearActiveCards = useCallback(() => {
    clipPlaybackTokenRef.current += 1;
    setPlayingClipId(null);
    setPendingMemory(null);
    setActiveRecall(null);
    setAmbiguousMatches(null);
    setPendingMedicine(null);
    setDoubleDoseWarning(null);
    setCheckMedicineResult(null);
    setPriyaReminder(null);
    setProactiveCheckIn(null);
    setActiveDocument(null);
    setDailyRecapData(null);
    setWaterReminderCard(null);
    setScamResult(null);
    setActiveMusic(null);
    setPendingCallContact(null);
    setActiveCallContact(null);
    setReadingMessage(null);
    setPendingReadAgain(false);
    setShowQuickActions(false);
    setShowHintsDrawer(false);
  }, []);

  useEffect(() => {
    return () => {
      clearPromptTimers();
      clearSnoozeTimer();
      if (waterSnoozeTimerRef.current) {
        clearTimeout(waterSnoozeTimerRef.current);
      }
      if (idleDelayWaterTimerRef.current) {
        clearTimeout(idleDelayWaterTimerRef.current);
      }
      stopSpeaking();
      if (activeVoiceSessionRef.current) {
        activeVoiceSessionRef.current.stop(true);
      }
    };
  }, [clearPromptTimers, clearSnoozeTimer]);

  const speakAssistant = useCallback(
    async (text: string, targetLang?: LanguageCode, rateOverride?: SpeechRatePref) => {
      const effLang = targetLang || language;
      const effRate = rateOverride || speechRateRef.current;
      setAssistantText(text);
      setAppState('speaking');
      try {
        await speak(
          text,
          effLang,
          () => {
            setAppState('speaking');
            setDebugInfo((prev) => ({
              ...prev,
              ttsEngine: getActiveTtsEngine(),
              ttsCache: getLastTtsCache(),
              ttsLatencyMs: getLastTtsLatencyMs(),
              lastError: getLastTtsError() || prev.lastError
            }));
          },
          () => {
            setAppState('idle');
            setDebugInfo((prev) => ({
              ...prev,
              ttsEngine: getActiveTtsEngine(),
              ttsCache: getLastTtsCache(),
              ttsLatencyMs: getLastTtsLatencyMs(),
              lastError: getLastTtsError() || prev.lastError
            }));
          },
          effRate
        );
      } catch {
        setAppState('idle');
      }
    },
    [language]
  );

  const speakAndScheduleReprompt = useCallback(
    async (promptPhrase: string, targetLang: LanguageCode, onTimeoutCancel: () => void) => {
      clearPromptTimers();
      const myPromptId = activePromptIdRef.current;

      await speakAssistant(promptPhrase, targetLang);
      if (activePromptIdRef.current !== myPromptId) return;

      silenceTimerRef.current = setTimeout(async () => {
        if (activePromptIdRef.current !== myPromptId) return;
        await speakAssistant(promptPhrase, targetLang);
        if (activePromptIdRef.current !== myPromptId) return;

        silenceTimerRef.current = setTimeout(() => {
          if (activePromptIdRef.current !== myPromptId) return;
          clearPromptTimers();
          onTimeoutCancel();
          setAppState('idle');
        }, 8000);
      }, 8000);
    },
    [clearPromptTimers, speakAssistant]
  );

  const refreshServerHealth = useCallback(async (timeoutMs = 3000) => {
    const health = await checkServerHealth(timeoutMs);
    const ready = Boolean(health.geminiConfigured || health.sarvamConfigured);
    cloudVoiceReadyRef.current = ready;
    setCloudVoiceReady(ready);
    setGeminiConfigured(health.geminiConfigured);
    setSarvamConfigured(health.sarvamConfigured);
    setServerModel(health.model);

    if (!ready && !isSpeechRecognitionSupported()) {
      setBrowserSupportError(
        'Offline speech recognition is not supported in this browser. Add a Gemini or Sarvam key, or open in Chrome/Edge.'
      );
    } else if (!isAudioCaptureSupported()) {
      setBrowserSupportError('Microphone audio capture is not supported in this browser.');
    } else {
      setBrowserSupportError(null);
      if (ready) {
        setMicNotice(null);
      }
    }

    setDebugInfo((prev) => ({
      ...prev,
      keyConfigured: ready,
      geminiConfigured: health.geminiConfigured,
      sarvamConfigured: health.sarvamConfigured,
      model: health.model,
      engine: ready ? 'gemini' : 'offline',
      sttEngine: health.sarvamConfigured
        ? 'sarvam-saaras-v4'
        : health.geminiConfigured
        ? 'gemini-audio'
        : 'browser-stt',
      lastError: health.reachable ? health.lastError || '' : prev.lastError,
      lastEvent: health.reachable
        ? `Health ok (Gemini:${health.geminiConfigured}, Sarvam:${health.sarvamConfigured})`
        : 'Health check unreachable — scheduled 1.5s retry'
    }));

    return { health, ready };
  }, []);

  useEffect(() => {
    const savedLang = loadSavedSelectedLang();
    if (savedLang && LANGUAGES[savedLang]) {
      setLanguage(savedLang);
      setShowLanguageOverlay(false);
      setAssistantText(LANGUAGES[savedLang].greeting);
    } else {
      setShowLanguageOverlay(false);
      setAssistantText(LANGUAGES['hi-IN'].greeting);
    }

    let retryTimer: any = null;
    refreshServerHealth(3000).then(({ health }) => {
      if (!health.reachable) {
        retryTimer = setTimeout(() => {
          refreshServerHealth(3000);
        }, 1500);
      }
    });

    refreshCounts();
    return () => {
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [refreshCounts, refreshServerHealth]);

  const replayRecordVoiceInPlace = useCallback(
    async (
      clipKey: string,
      blob: Blob | null,
      fallbackText: string,
      targetLang: LanguageCode
    ) => {
      clearPromptTimers();
      const token = ++clipPlaybackTokenRef.current;
      setPlayingClipId(clipKey);
      setAppState('speaking');

      try {
        if (blob instanceof Blob && blob.size > 0) {
          await playUserVoiceClip(blob);
        } else {
          await speak(
            fallbackText,
            targetLang,
            () => {
              if (clipPlaybackTokenRef.current === token) {
                setAppState('speaking');
              }
            },
            undefined,
            speechRateRef.current
          );
        }
      } finally {
        if (clipPlaybackTokenRef.current === token) {
          setPlayingClipId(null);
          setAppState('idle');
        }
      }
    },
    [clearPromptTimers]
  );

  const playRecallAudio = useCallback(
    (item: MemoryItem) => {
      setActiveRecall({ item });
      setAssistantText(`${langConfig.youToldMe} ${item.item}, ${item.place}।`);
      const targetLang = item.language || language;

      if (item.audioBlob && item.audioBlob.size > 0) {
        setAppState('speaking');
        speakAndPlayClip(
          langConfig.youToldMe,
          targetLang,
          item.audioBlob,
          () => setAppState('speaking'),
          () => {
            setAppState('idle');
            setDebugInfo((prev) => ({
              ...prev,
              ttsEngine: getActiveTtsEngine(),
              ttsCache: getLastTtsCache()
            }));
          },
          () => speakAssistant(`${langConfig.youToldMe} ${item.item}, ${item.place}।`, targetLang),
          speechRateRef.current
        );
      } else {
        speakAssistant(`${langConfig.youToldMe} ${item.item}, ${item.place}।`, targetLang);
      }
    },
    [langConfig.youToldMe, language, speakAssistant]
  );

  // Helper: Replay stored medicine dose audio
  const playMedicineDoseAudio = useCallback(
    (dose: MedicineDoseLog, introOverride?: string) => {
      const targetLang = dose.language || language;
      const intro =
        introOverride ||
        `${langConfig.youToldMe} ${dose.displayName}, ${formatClockAndAgo(dose.takenAt, targetLang)}।`;

      if (dose.audioBlob && dose.audioBlob.size > 0) {
        setAppState('speaking');
        speakAndPlayClip(
          intro,
          targetLang,
          dose.audioBlob,
          () => setAppState('speaking'),
          () => setAppState('idle'),
          () => speakAssistant(intro, targetLang),
          speechRateRef.current
        );
      } else {
        speakAssistant(intro, targetLang);
      }
    },
    [langConfig.youToldMe, language, speakAssistant]
  );

  // Feature 1: Save Medicine Log safely
  const commitMedicineLog = async (
    medicineKey: MedicineKey,
    displayName: string,
    transcript: string,
    audioBlob: Blob | null
  ) => {
    clearPromptTimers();
    clearSnoozeTimer();
    const savedDose = await logMedicineDose({
      medicineKey,
      displayName,
      transcript: transcript || displayName,
      audioBlob,
      language
    });
    const clipBytes = savedDose.audioBlob instanceof Blob ? savedDose.audioBlob.size : 0;
    const hasAudio = clipBytes > 0;
    await refreshCounts();
    playSuccessChime();
    const nowTime = new Date(savedDose.takenAt).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit'
    });
    pushFamilyAlert({
      id: 'alert_med_' + Date.now(),
      timestamp: nowTime,
      severity: 'MED_TAKEN',
      messagePreview: `${displayName} logged at ${nowTime}`,
      note: `Maa took ${displayName}`
    });
    setPendingMedicine(null);
    setDoubleDoseWarning(null);
    setCheckMedicineResult(null);
    setPriyaReminder(null);
    speakAssistant(langConfig.medLoggedTemplate(displayName, nowTime));
    setConsecutiveFailures(0);
    setDebugInfo((prev) => ({
      ...prev,
      lastAudioClip: { hasAudio, bytes: clipBytes },
      lastEvent: `Medicine logged: ${savedDose.displayName} (hasAudio:${hasAudio}, bytes:${clipBytes})`
    }));
  };

  // Feature 1: Log Medicine with 6-hour Double-Dose Guardian check
  const handleLogMedicineTrigger = async (
    medicineKey: MedicineKey,
    displayNameInput?: string,
    transcript = '',
    audioBlob: Blob | null = null
  ) => {
    clearPromptTimers();
    clearSnoozeTimer();
    const displayName = displayNameInput || getMedicineDisplayName(medicineKey, language);

    const recentDose = await getRecentMedicineDose(medicineKey, 6);
    if (recentDose) {
      // DOUBLE-DOSE PREVENTED!
      clearActiveCards();
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate([250, 120, 250, 120, 400]);
        } catch {
          // Ignore
        }
      }
      playAlertChime();
      const timeDesc = formatClockAndAgo(recentDose.takenAt, language);
      setDoubleDoseWarning({
        medicineKey,
        displayName,
        earlierDose: recentDose,
        timeDesc,
        incomingAudioBlob: audioBlob,
        incomingTranscript: transcript
      });
      pushFamilyAlert({
        id: 'alert_double_' + Date.now(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        severity: 'DOUBLE_DOSE',
        messagePreview: `Earlier dose: ${recentDose.displayName} at ${timeDesc}`,
        note: `Double-dose prevented: Maa almost took ${displayName} again`
      });

      const warnMsg = langConfig.doubleDoseWarningTemplate(displayName, timeDesc);
      setAssistantText(warnMsg);
      if (recentDose.audioBlob && recentDose.audioBlob.size > 0) {
        setAppState('speaking');
        speakAndPlayClip(
          warnMsg,
          language,
          recentDose.audioBlob,
          () => setAppState('speaking'),
          () => setAppState('idle'),
          () => speakAssistant(warnMsg),
          speechRateRef.current
        );
      } else {
        speakAssistant(warnMsg);
      }
      return;
    }

    // Safe to ask confirmation to log (lock Turn-1 audioBlob)
    clearActiveCards();
    setPendingMedicine({
      medicineKey,
      displayName,
      capturedAudioBlob: audioBlob,
      transcript
    });
    const askPhrase = langConfig.confirmMedTemplate(displayName);
    setConsecutiveFailures(0);
    speakAndScheduleReprompt(askPhrase, language, () => setPendingMedicine(null));
  };

  // Feature 1: Check Medicine Today + Doctor Prescription Schedule
  const handleCheckMedicineTrigger = async (
    medicineKey: MedicineKey,
    displayNameInput?: string,
    askingSchedule = false,
    queryMode?: 'bedtime' | 'all_today' | 'next_dose'
  ) => {
    clearPromptTimers();
    clearActiveCards();

    const now = new Date();
    const todayLogs = await getTodayMedicineLogs();

    if (medicineKey === 'all_medicines') {
      const savedRules = await getAllPrescriptionRules();
      const rulesToEvaluate = savedRules.length > 0 ? savedRules : DEFAULT_DEMO_PRESCRIPTIONS;
      const evalMode: 'bedtime' | 'all_today' =
        queryMode === 'all_today' ? 'all_today' : 'bedtime';
      const fullSchedule = evaluateFullPrescriptionSchedule(
        rulesToEvaluate,
        todayLogs,
        evalMode,
        now,
        language
      );

      const headerTitle =
        evalMode === 'bedtime'
          ? language === 'or-IN'
            ? 'ଆଜି ରାତିର ଔଷଧ ତାଲିକା'
            : language === 'te-IN'
            ? 'ఈ రాత్రి మందుల వివరాలు'
            : language === 'ml-IN'
            ? 'ഇന്ന് രാത്രിയിലെ മരുന്നുകൾ'
            : language === 'ta-IN'
            ? 'இன்றிரவு மருந்து அட்டவணை'
            : language === 'bn-IN'
            ? 'আজ রাতের ওষুধের তালিকা'
            : language === 'mr-IN'
            ? 'आज रात्रीच्या औषधांची यादी'
            : 'आज रात की दवाई की सूची'
          : getDoctorRxHeaderLabel(language);

      setCheckMedicineResult({
        medicineKey: 'all_medicines',
        displayName: headerTitle,
        dose: null,
        scheduleInfo: null,
        askingSchedule: true,
        fullSchedule
      });
      setConsecutiveFailures(0);
      setAssistantText(fullSchedule.spokenText);
      speakAssistant(fullSchedule.spokenText);
      return;
    }

    let effectiveMedKey: Exclude<MedicineKey, 'all_medicines'> = medicineKey;
    let rule = await getPrescriptionRule(effectiveMedKey);

    // If user asked generically ("when is my next tablet?"), pick the most urgent/next scheduled Rx rule
    if (effectiveMedKey === 'general_medicine' && !rule) {
      const allRules = await getAllPrescriptionRules();
      if (allRules.length > 0) {
        const computedList = allRules.map((r) => ({
          rule: r,
          comp: computeNextDose(r, todayLogs, now)
        }));
        computedList.sort((a, b) => {
          if (a.comp.status === 'due_now' && b.comp.status !== 'due_now') return -1;
          if (b.comp.status === 'due_now' && a.comp.status !== 'due_now') return 1;
          return a.comp.nextSlotTime.getTime() - b.comp.nextSlotTime.getTime();
        });
        rule = computedList[0].rule;
        effectiveMedKey =
          (rule.medicineKey as Exclude<MedicineKey, 'all_medicines'>) || 'general_medicine';
      }
    }

    const displayName =
      displayNameInput && effectiveMedKey === medicineKey
        ? displayNameInput
        : getMedicineDisplayName(effectiveMedKey, language);
    const recentDose = await getRecentMedicineDose(effectiveMedKey, 6);
    const dose = recentDose || (await getLastMedicineDose(effectiveMedKey));
    const scheduleInfo = rule ? computeNextDose(rule, todayLogs, now) : null;
    const scheduleView =
      scheduleInfo && rule ? formatScheduleSpeech(scheduleInfo, rule, language, now) : null;

    setCheckMedicineResult({
      medicineKey: effectiveMedKey,
      displayName,
      dose,
      scheduleInfo,
      askingSchedule
    });
    setConsecutiveFailures(0);

    if (askingSchedule && scheduleView) {
      setAssistantText(scheduleView.spokenText);
      speakAssistant(scheduleView.spokenText);
      return;
    }

    if (dose) {
      const timeDesc = formatClockAndAgo(dose.takenAt, language);
      const isWithin6Hours = Date.now() - dose.takenAt <= 6 * 3600 * 1000;
      const replyMsg = isWithin6Hours
        ? langConfig.alreadyTookDoNotRepeatTemplate(dose.displayName, timeDesc)
        : scheduleView
        ? scheduleView.spokenText
        : `${langConfig.alreadyTakenTitle}: ${dose.displayName} (${timeDesc})`;
      setAssistantText(replyMsg);
      playMedicineDoseAudio(dose, replyMsg);
    } else if (scheduleView) {
      setAssistantText(scheduleView.spokenText);
      speakAssistant(scheduleView.spokenText);
    } else {
      speakAssistant(langConfig.notTakenReminderTemplate(displayName));
    }
  };

  // Feature 5: Hydration Reminder Helpers & Periodic Scheduler
  useEffect(() => {
    waterSettingsRef.current = hydrationSettings;
  }, [hydrationSettings]);

  useEffect(() => {
    todayHydrationRef.current = todayHydration;
  }, [todayHydration]);

  const checkIfWaterReminderDue = useCallback((): boolean => {
    const settings = waterSettingsRef.current;
    if (!settings.enabled) return false;
    const now = Date.now();
    // 3-minute startup / post-demo grace period so hydration card never pops up unsolicited on launch
    if (now - sessionStartAtRef.current < 3 * 60 * 1000) return false;
    if (now < waterSnoozeUntilRef.current) return false;

    const d = new Date(now);
    const hour = d.getHours();
    const minute = d.getMinutes();
    // Active daytime window: 7:00 AM - 9:30 PM (quiet at night so Maa never gets woken up)
    const inDaytimeWindow = (hour >= 7 && hour < 21) || (hour === 21 && minute <= 30);
    if (!inDaytimeWindow) return false;

    const lastTs = todayHydrationRef.current.lastDrankAt || sessionStartAtRef.current;
    return now - lastTs >= settings.intervalMinutes * 60 * 1000;
  }, []);

  const triggerWaterReminderCard = useCallback(
    async (forceNow = false) => {
      clearPromptTimers();
      clearSnoozeTimer();
      if (idleDelayWaterTimerRef.current) {
        clearTimeout(idleDelayWaterTimerRef.current);
        idleDelayWaterTimerRef.current = null;
      }
      pendingDueWaterRef.current = false;
      if (forceNow) {
        setShowPriyaDrawer(false);
        setShowInboxDrawer(false);
        setShowDocsDrawer(false);
        waterSnoozeUntilRef.current = 0;
      }
      clearActiveCards();
      const fresh = await getTodayHydration();
      setTodayHydration(fresh);
      todayHydrationRef.current = fresh;
      const reminderText = pickRandomWaterReminder(language);
      setWaterReminderCard({ message: reminderText });
      playWaterChime();
      speakAssistant(reminderText);
    },
    [
      clearActiveCards,
      clearPromptTimers,
      clearSnoozeTimer,
      language,
      speakAssistant
    ]
  );

  const handleLogWaterTrigger = async () => {
    clearPromptTimers();
    clearSnoozeTimer();
    if (waterSnoozeTimerRef.current) {
      clearTimeout(waterSnoozeTimerRef.current);
      waterSnoozeTimerRef.current = null;
    }
    if (idleDelayWaterTimerRef.current) {
      clearTimeout(idleDelayWaterTimerRef.current);
      idleDelayWaterTimerRef.current = null;
    }
    waterSnoozeUntilRef.current = 0;
    pendingDueWaterRef.current = false;
    clearActiveCards();

    await logWaterGlass(1);
    await refreshCounts();
    playSuccessChime();
    setWaterReminderCard(null);
    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    pushFamilyAlert({
      id: 'alert_water_' + Date.now(),
      timestamp: timeNow,
      severity: 'MED_TAKEN',
      messagePreview: 'Maa drank water',
      note: 'Maa drank water'
    });
    const ack = GENTLE_WATER_LOGGED_REPLIES[language] || GENTLE_WATER_LOGGED_REPLIES['en-IN'];
    speakAssistant(ack);
    setDebugInfo((prev) => ({
      ...prev,
      lastEvent: 'Maa drank water'
    }));
  };

  const handleCheckWaterTrigger = async () => {
    clearPromptTimers();
    clearActiveCards();
    const summary = await getTodayHydration();
    setTodayHydration(summary);
    todayHydrationRef.current = summary;
    const msg = summary.lastDrankAt
      ? `${langConfig.waterShortLabel}: ${formatClockAndAgo(summary.lastDrankAt, language)}`
      : pickRandomWaterReminder(language);
    setWaterReminderCard({ message: msg });
    speakAssistant(msg);
  };

  const handleSnoozeWater = () => {
    clearPromptTimers();
    if (waterSnoozeTimerRef.current) {
      clearTimeout(waterSnoozeTimerRef.current);
    }
    waterSnoozeUntilRef.current = Date.now() + 15 * 60 * 1000;
    pendingDueWaterRef.current = false;
    setWaterReminderCard(null);
    speakAssistant(langConfig.waterSnoozedReply);
    waterSnoozeTimerRef.current = setTimeout(() => {
      waterSnoozeTimerRef.current = null;
      if (!waterSettingsRef.current.enabled) return;
      if (!hydrationBusyRef.current) {
        void triggerWaterReminderCard(false);
      } else {
        pendingDueWaterRef.current = true;
      }
    }, 15 * 60 * 1000);
  };

  const handleUpdateHydrationSettings = (next: HydrationSettings) => {
    saveHydrationSettings(next);
    setHydrationSettings(next);
    waterSettingsRef.current = next;
    if (!next.enabled) {
      pendingDueWaterRef.current = false;
      if (idleDelayWaterTimerRef.current) {
        clearTimeout(idleDelayWaterTimerRef.current);
        idleDelayWaterTimerRef.current = null;
      }
    }
  };

  // Check every 30s if periodic hydration reminder is due
  useEffect(() => {
    const id = setInterval(() => {
      if (!checkIfWaterReminderDue()) return;
      if (!hydrationBusyRef.current) {
        void triggerWaterReminderCard(false);
      } else {
        pendingDueWaterRef.current = true;
      }
    }, 30000);
    return () => clearInterval(id);
  }, [checkIfWaterReminderDue, triggerWaterReminderCard]);

  // Feature 1B: Send Gentle Voice Reminder from Priya's Drawer
  const handleSendPriyaReminder = (preset: CaregiverReminderPreset) => {
    if (preset.id === 'water_reminder') {
      void triggerWaterReminderCard(true);
      return;
    }
    clearPromptTimers();
    clearSnoozeTimer();
    closeAllDrawers();
    clearActiveCards();
    playAlertChime();

    const text = preset.messages[language] || preset.messages['hi-IN'];
    setPriyaReminder({ preset, text });
    speakAssistant(text);
  };

  const handleSendCustomPriyaReminder = (customText: string) => {
    const clean = customText.trim();
    if (!clean) return;
    clearPromptTimers();
    clearSnoozeTimer();
    closeAllDrawers();
    clearActiveCards();
    playAlertChime();

    const customPreset: CaregiverReminderPreset = {
      id: 'bp_reminder',
      chipLabel: clean,
      medicineKey: 'bp_tablet',
      messages: {
        'hi-IN': clean,
        'or-IN': clean,
        'ml-IN': clean,
        'ta-IN': clean,
        'te-IN': clean,
        'bn-IN': clean,
        'mr-IN': clean,
        'en-IN': clean
      }
    };
    setPriyaReminder({ preset: customPreset, text: clean });
    speakAssistant(clean);
  };

  // Zero-Recall Proactive Voice Check-In (8-language localized incoming overlay)
  const handleTriggerProactiveCheckIn = (
    kind: 'medicine' | 'hydration_hello' | 'custom',
    customText?: string
  ) => {
    clearPromptTimers();
    clearSnoozeTimer();
    closeAllDrawers();
    clearActiveCards();
    playAlertChime();

    const medicineEyebrow: Record<LanguageCode, string> = {
      'en-IN': 'Evening Medicine Reminder',
      'hi-IN': 'शाम की दवाई की याद',
      'or-IN': 'ସନ୍ଧ୍ୟା ମେଡିସିନ୍ ସ୍ମରଣ',
      'te-IN': 'సాయంత్రం మందు గుర్తు',
      'ml-IN': 'വൈകുന്നേരത്തെ മരുന്ന് ഓർമ്മ',
      'ta-IN': 'மாலை மருந்து நினைவூட்டல்',
      'bn-IN': 'সন্ধ্যার ওষুধের মনে করানো',
      'mr-IN': 'संध्याकाळच्या औषधाची आठवण'
    };

    const gentleEyebrow: Record<LanguageCode, string> = {
      'en-IN': 'Gentle Check-In from Priya',
      'hi-IN': 'प्रिया का प्यार भरा संदेश',
      'or-IN': 'ପ୍ରିୟାଙ୍କ ସ୍ନେହଭରା ସନ୍ଦେଶ',
      'te-IN': 'ప్రియ నుండి ప్రేమతో పలకరింపు',
      'ml-IN': 'പ്രിയയുടെ സ്നേഹാന്വേഷണം',
      'ta-IN': 'பிரியாவின் அன்பான நலம் விசாரிப்பு',
      'bn-IN': 'প্রিয়ার স্নেহের খোঁজখবর',
      'mr-IN': 'प्रियाकडून प्रेमाची चौकशी'
    };

    const medicinePrompts: Record<LanguageCode, string> = {
      'en-IN':
        'Namaskar Maa, Priya sent a gentle reminder—time for your evening medicine and a glass of water. Tap anywhere to answer.',
      'hi-IN':
        'नमस्कार माँ, प्रिया ने प्यार भरा संदेश भेजा है—शाम की दवा और एक गिलास पानी लेने का समय हो गया है। जवाब देने के लिए कहीं भी टैप करें।',
      'or-IN':
        'ନମସ୍କାର ମାଆ, ପ୍ରିୟା ଏକ ସ୍ନେହଭରା ସନ୍ଦେଶ ପଠାଇଛନ୍ତି—ସନ୍ଧ୍ୟା ମେଡିସିନ୍ ଏବଂ ଗୋଟିଏ ଗ୍ଲାସ୍ ପାଣି ପିଇବାର ସମୟ ହୋଇଯାଇଛି। ଉତ୍ତର ଦେବାକୁ ଏଠାରେ ଟାପ୍ କରନ୍ତୁ।',
      'te-IN':
        'నమస్కారం అమ్మా, ప్రియ ప్రేమతో గుర్తు చేస్తోంది—సాయంత్రం మెడిసిన్ వేసుకుని ఒక గ్లాసు నీళ్ళు తాగే సమయం అయింది. మాట్లాడటానికి ఇక్కడ నొక్కండి.',
      'ml-IN':
        'നമസ്കാരം അമ്മേ, പ്രിയ സ്നേഹപൂർവ്വം ഓർമ്മിപ്പിക്കുന്നു—വൈകുന്നേരത്തെ മരുന്ന് കഴിക്കാനും ഒരു ഗ്ലാസ് വെള്ളം കുടിക്കാനും സമയമായി. മറുപടി പറയാൻ ഇവിടെ തൊടൂ.',
      'ta-IN':
        'வணக்கம் அம்மா, பிரியா அன்புடன் நினைவூட்டுகிறார்—மாலை மருந்து சாப்பிட்டு ஒரு கிளாஸ் தண்ணீர் குடிக்கும் நேரம் ஆகிவிட்டது. பேச இங்கே தொடவும்.',
      'bn-IN':
        'নমস্কার মা, প্রিয়া স্নেহভরে মনে করিয়ে দিচ্ছে—সন্ধ্যার ওষুধ খেয়ে এক গ্লাস জল খাওয়ার সময় হয়েছে। উত্তর দিতে এখানে ট্যাপ করুন।',
      'mr-IN':
        'नमस्कार आई, प्रियाने प्रेमाने आठवण करून दिली आहे—संध्याकाळचे औषध घेण्याची आणि एक ग्लास पाणी पिण्याची वेळ झाली आहे. बोलण्यासाठी येथे टॅप करा.'
    };

    const hydrationHelloPrompts: Record<LanguageCode, string> = {
      'en-IN':
        'Namaskar Maa, Priya is checking in on you—did you drink a glass of water, and how are you feeling right now? Tap below to reply.',
      'hi-IN':
        'नमस्कार माँ, प्रिया आपका हाल पूछ रही है—क्या आपने पानी पिया और अभी आपकी तबीयत कैसी है? बोलने के लिए नीचे टैप करें।',
      'or-IN':
        'ନମସ୍କାର ମାଆ, ପ୍ରିୟା ଆପଣଙ୍କ ଖବର ନେଉଛନ୍ତି—ଆପଣ ପାଣି ପିଇଛନ୍ତି କି ଏବଂ ଏବେ କେମିତି ଅନୁଭବ କରୁଛନ୍ତି? କହିବାକୁ ତଳେ ଟାପ୍ କରନ୍ତୁ।',
      'te-IN':
        'నమస్కారం అమ్మా, ప్రియ మీ ఆరోగ్యం గురించి అడుగుతోంది—నీళ్ళు తాగారా, ఇప్పుడు ఎలా ఉన్నారు? మాట్లాడటానికి కింద నొక్కండి.',
      'ml-IN':
        'നമസ്കാരം അമ്മേ, പ്രിയ അന്വേഷിക്കുന്നു—വെള്ളം കുടിച്ചോ, ഇപ്പോൾ സുഖമാണോ? മറുപടി പറയാൻ താഴെ തൊടൂ.',
      'ta-IN':
        'வணக்கம் அம்மா, பிரியா உங்கள் நலம் விசாரிக்கிறாள்—தண்ணீர் குடித்தீர்களா, இப்போது எப்படி இருக்கிறீர்கள்? பேச கீழே தொடவும்.',
      'bn-IN':
        'নমস্কার মা, প্রিয়া তোমার খোঁজ নিচ্ছে—তুমি কি জল খেয়েছ আর এখন কেমন আছ? বলতে নিচে ট্যাপ করো।',
      'mr-IN':
        'नमस्कार आई, प्रिया तुझी चौकशी करत आहे—तू पाणी प्यायलीस का आणि आत्ता कसं वाटतंय? बोलण्यासाठी खाली टॅप कर.'
    };

    const eyebrow =
      kind === 'medicine'
        ? medicineEyebrow[language] || medicineEyebrow['hi-IN']
        : gentleEyebrow[language] || gentleEyebrow['hi-IN'];

    const promptText =
      kind === 'custom' && customText?.trim()
        ? customText.trim()
        : kind === 'medicine'
        ? medicinePrompts[language] || medicinePrompts['hi-IN']
        : hydrationHelloPrompts[language] || hydrationHelloPrompts['hi-IN'];

    setProactiveCheckIn({
      kind,
      eyebrow,
      promptText,
      spokenText: promptText
    });
    speakAssistant(promptText);
  };

  // Feature 2: Document Explainer Helpers
  const handleExplainPreset = async (presetId: DocumentPresetId) => {
    clearPromptTimers();
    clearSnoozeTimer();
    closeAllDrawers();
    clearActiveCards();
    setAppState('thinking');
    setActiveDocument({ presetId, explanation: null, loading: true });

    const exp = await explainDocument({
      presetId,
      language,
      speechRate: speechRateRef.current
    });
    if (exp.extractedSchedules && exp.extractedSchedules.length > 0) {
      try {
        await savePrescriptionRules(exp.extractedSchedules);
        await refreshCounts();
      } catch {
        // Ignore Rx persist error
      }
    }
    setActiveDocument({ presetId, explanation: exp, loading: false });
    speakAssistant(exp.summarySpoken);
  };

  const handleUploadDocumentFile = (file: File) => {
    clearPromptTimers();
    clearSnoozeTimer();
    closeAllDrawers();
    clearActiveCards();
    setAppState('thinking');

    const reader = new FileReader();
    reader.onloadend = async () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(',')[1] || '';
      setActiveDocument({ imageDataUrl: dataUrl, explanation: null, loading: true });

      const exp = await explainDocument({
        imageBase64: base64,
        mimeType: file.type || 'image/jpeg',
        language,
        speechRate: speechRateRef.current
      });
      if (exp.extractedSchedules && exp.extractedSchedules.length > 0) {
        try {
          await savePrescriptionRules(exp.extractedSchedules);
          await refreshCounts();
        } catch {
          // Ignore Rx persist error
        }
      }
      setActiveDocument({ imageDataUrl: dataUrl, explanation: exp, loading: false });
      speakAssistant(exp.summarySpoken);
    };
    reader.readAsDataURL(file);
  };

  // Feature 3: Calm Voice SOS Execution
  const triggerSosImmediate = () => {
    clearPromptTimers();
    clearSnoozeTimer();
    stopSpeaking();
    closeAllDrawers();
    clearActiveCards();
    setScamResult(null);

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate([300, 150, 300]);
      } catch {
        // Ignore
      }
    }
    playAlertChime();

    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    pushFamilyAlert({
      id: 'alert_sos_' + Date.now(),
      timestamp: timeNow,
      severity: 'SOS',
      messagePreview: `Maa triggered Voice SOS at ${timeNow}`,
      note: `URGENT SOS: Maa said she is feeling unwell / needs help at ${timeNow}`
    });

    setSosCallBanner(null);
    setSosActive(true);
    speakAssistant(langConfig.sosReassurance, language, 'slow');
  };

  // Feature 4: Daily Recap
  const handleDailyRecap = async () => {
    clearPromptTimers();
    clearActiveCards();
    const [mems, meds, hydration] = await Promise.all([
      getTodayMemories(),
      getTodayMedicineLogs(),
      getTodayHydration()
    ]);
    setTodayHydration(hydration);
    todayHydrationRef.current = hydration;

    if (mems.length === 0 && meds.length === 0 && hydration.todayCount === 0) {
      setDailyRecapData({ memories: mems, medLogs: meds, hydration, spokenText: langConfig.dailyRecapEmpty });
      speakAssistant(langConfig.dailyRecapEmpty);
      return;
    }

    const memSummary =
      mems.length > 0
        ? mems
            .slice(0, 3)
            .map((m) => `${m.item} (${m.place})`)
            .join(', ')
        : '0';
    const medSummary =
      meds.length > 0
        ? meds
            .slice(0, 3)
            .map((d) => `${d.displayName} (${formatClockAndAgo(d.takenAt, language)})`)
            .join(', ')
        : '0';
    const waterLine = hydration.lastDrankAt
      ? `${langConfig.waterShortLabel}: ${formatClockAndAgo(hydration.lastDrankAt, language)}`
      : '';
    const spoken =
      mems.length === 0 && meds.length === 0
        ? waterLine
          ? `${waterLine}।`
          : langConfig.dailyRecapEmpty
        : waterLine
        ? `${langConfig.dailyRecapTemplate(memSummary, medSummary)} ${waterLine}।`
        : `${langConfig.dailyRecapTemplate(memSummary, medSummary)}`;
    setDailyRecapData({ memories: mems, medLogs: meds, hydration, spokenText: spoken });
    speakAssistant(spoken);
  };

  const closeAllDrawers = () => {
    setShowPriyaDrawer(false);
    setShowInboxDrawer(false);
    setShowDocsDrawer(false);
  };

  const handleSelectLanguage = (langCode: LanguageCode) => {
    clearPromptTimers();
    clearSnoozeTimer();
    clearActiveCards();
    stopSpeaking();
    if (activeVoiceSessionRef.current) {
      activeVoiceSessionRef.current.stop(true);
    }

    setConsecutiveFailures(0);
    setLanguage(langCode);
    setHasConfirmedLang(true);
    try {
      localStorage.setItem(SELECTED_LANG_KEY, langCode);
      localStorage.setItem(LANGUAGE_STORAGE_KEY, langCode);
    } catch {
      // Ignore storage error
    }
    setRecentHistory([]);
    recentHistoryRef.current = [];
    setShowLanguageOverlay(false);
    setShowLanguageMenu(false);
    setMicNotice(null);

    if (!cloudVoiceReadyRef.current && !isSpeechRecognitionSupported()) {
      setBrowserSupportError(
        'Offline speech recognition is not supported in this browser. Add a Gemini or Sarvam key, or open in Chrome/Edge.'
      );
    }

    const selected = LANGUAGES[langCode];
    speakAssistant(selected.greeting, langCode);
    setDebugInfo((prev) => ({
      ...prev,
      language: langCode,
      lastEvent: `Language selected: ${langCode}`
    }));
  };

  const handleOnboardingComplete = (session: AuthSession, chosenLang: LanguageCode) => {
    try {
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
      localStorage.setItem(SELECTED_LANG_KEY, chosenLang);
      localStorage.setItem(LANGUAGE_STORAGE_KEY, chosenLang);
    } catch {
      // Ignore storage error
    }
    setAuthSession(session);
    setHasConfirmedLang(true);
    setOnboardingJustFinished(true);
    setLanguage(chosenLang);
    setShowLanguageOverlay(false);
    setShowLanguageMenu(false);
    const selected = LANGUAGES[chosenLang];
    setAppState('idle');
    setAssistantText(selected.greeting);
    setDebugInfo((prev) => ({
      ...prev,
      language: chosenLang,
      lastEvent: `Signed in (+91 ${session.phone}) in ${chosenLang}`
    }));
  };

  const handleSignOut = () => {
    clearPromptTimers();
    clearSnoozeTimer();
    clearActiveCards();
    closeAllDrawers();
    stopSpeaking();
    if (activeVoiceSessionRef.current) {
      activeVoiceSessionRef.current.stop(true);
    }
    try {
      localStorage.removeItem(AUTH_SESSION_KEY);
    } catch {
      // Ignore storage error
    }
    setAuthSession(null);
    setOnboardingJustFinished(false);
    setDebugInfo((prev) => ({ ...prev, lastEvent: 'Signed out to onboarding' }));
  };

  const handleLoadDemoData = async () => {
    clearPromptTimers();
    clearSnoozeTimer();
    setConsecutiveFailures(0);
    setShowQuickActions(false);
    try {
      const localizedMems = getLocalizedDemoMemories(language);
      await seedDemoMemories(localizedMems);
      await seedDemoMedicineLogs(language);
      await seedDemoPrescriptions();
      await seedDemoHydration();
      sessionStartAtRef.current = Date.now();
      await refreshCounts();
      setDemoLoaded(true);
      playSuccessChime();
      setDemoNotice('Demo memories, morning BP medicine log, and SMS inbox loaded.');
      setTimeout(() => setDemoNotice(null), 3500);
      speakAssistant(langConfig.demoLoadedSpeech);
      setDebugInfo((prev) => ({
        ...prev,
        lastEvent: `Seeded ${language} demo memories + morning BP log`
      }));
    } catch {
      setDemoNotice('Could not seed demo memories.');
    }
  };

  const handleBrandClick = () => {
    tripleTapRef.current.count += 1;
    if (tripleTapRef.current.timer) clearTimeout(tripleTapRef.current.timer);

    if (tripleTapRef.current.count >= 3) {
      setShowDebug((prev) => !prev);
      tripleTapRef.current.count = 0;
    } else {
      tripleTapRef.current.timer = setTimeout(() => {
        tripleTapRef.current.count = 0;
      }, 1200);
    }
  };

  const handleConfirmSave = async () => {
    if (!pendingMemory) return;
    clearPromptTimers();
    try {
      const normalizedItemKey = canonicalToItemKey(
        getCanonicalItem(pendingMemory.itemKey || pendingMemory.item)
      );
      const saved = await saveMemory({
        itemKey: normalizedItemKey,
        item: pendingMemory.item,
        place: pendingMemory.place,
        transcript: pendingMemory.transcript,
        audioBlob: pendingMemory.capturedAudioBlob,
        language,
        isDemo: false
      });
      const clipBytes = saved.audioBlob instanceof Blob ? saved.audioBlob.size : 0;
      const hasAudio = clipBytes > 0;
      await refreshCounts();
      playSuccessChime();
      setPendingMemory(null);
      speakAssistant(langConfig.savedReply);
      setConsecutiveFailures(0);
      setShowQuickActions(false);
      setDebugInfo((prev) => ({
        ...prev,
        lastAudioClip: { hasAudio, bytes: clipBytes },
        lastEvent: `Memory saved: ${saved.item} -> ${saved.place} (hasAudio:${hasAudio}, bytes:${clipBytes})`
      }));
    } catch {
      speakAssistant(langConfig.couldNotHear);
    }
  };

  const handleCancelSave = () => {
    clearPromptTimers();
    setPendingMemory(null);
    speakAssistant(langConfig.cancelledReply);
    setDebugInfo((prev) => ({
      ...prev,
      lastEvent: 'Save memory cancelled by user'
    }));
  };

  const runScamCheck = async (msg: InboxMessage) => {
    clearPromptTimers();
    clearActiveCards();
    setAppState('thinking');
    setAssistantText(langConfig.checkingMessageText);

    const result = await checkScam(msg, language, speechRateRef.current);

    setScamResult({
      verdict: result.verdict,
      riskScore: result.riskScore,
      scamType: result.scamType,
      redFlags: result.redFlags,
      reason: result.reason,
      spokenReply: result.spokenReply,
      message: msg
    });

    if (result.verdict === 'SCAM') {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate([300, 150, 300, 150, 300]);
        } catch {
          // Ignore
        }
      }
      playAlertChime();
      pushFamilyAlert({
        id: 'alert_' + Date.now(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        severity: 'SCAM',
        messagePreview: msg.text.substring(0, 75) + '...',
        note: `Scam detected: ${result.reason}`
      });
    } else if (result.verdict === 'SUSPICIOUS') {
      playAlertChime();
      pushFamilyAlert({
        id: 'alert_' + Date.now(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        severity: 'SUSPICIOUS',
        messagePreview: msg.text.substring(0, 75) + '...',
        note: `Suspicious request: ${result.reason}`
      });
    } else {
      playSuccessChime();
    }

    speakAssistant(result.spokenReply);
    setConsecutiveFailures(0);
  };

  const triggerFailureGuardrail = (
    replyOverride?: string,
    errNote?: string,
    isServerFailure = false
  ) => {
    setAppState('idle');
    if (errNote) {
      setDebugInfo((prev) => ({ ...prev, lastError: errNote }));
    }

    if (isServerFailure) {
      speakAssistant(replyOverride || langConfig.couldNotHear);
      return;
    }

    const nextFailures = consecutiveFailures + 1;
    setConsecutiveFailures(nextFailures);

    if (nextFailures >= 2) {
      setShowQuickActions(true);
      speakAssistant(langConfig.pleaseTapOne);
    } else {
      speakAssistant(replyOverride || langConfig.couldNotHear);
    }
  };

  const handleVoiceInput = async (
    browserTranscript: string,
    audioBlob: Blob | null,
    acousticMeta?: AcousticMeta
  ) => {
    clearPromptTimers();
    setAppState('thinking');

    const pendingContext = pendingMemory
      ? 'awaiting_save_memory_confirmation'
      : pendingMedicine
      ? 'awaiting_log_medicine_confirmation'
      : pendingCallContact
      ? 'awaiting_video_call_confirmation'
      : pendingReadAgain
      ? 'awaiting_read_again_confirmation'
      : pendingMusicChoice
      ? 'awaiting_music_choice'
      : null;

    let finalTranscript = browserTranscript;
    let classificationResult: ClassificationResult | null = null;
    const freshLocalTime = new Date().toLocaleString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
    const cloudContext = await buildCloudContext(freshLocalTime);
    const effectiveCloudReady = cloudVoiceReadyRef.current || cloudVoiceReady;
    const trimmedBrowserTranscript = browserTranscript.trim();

    // HYBRID INSTANT STT: Use transcript captured by browser SpeechRecognition (or /api/transcribe for or-IN)
    if (trimmedBrowserTranscript.length > 0) {
      setLiveTranscript(trimmedBrowserTranscript);
      if (effectiveCloudReady) {
        classificationResult = await classifyIntent(
          trimmedBrowserTranscript,
          language,
          Boolean(
            pendingMemory ||
              pendingMedicine ||
              pendingCallContact ||
              pendingReadAgain ||
              pendingMusicChoice
          ),
          cloudContext

        );
      } else {
        classificationResult = {
          ...classifyOffline(trimmedBrowserTranscript, language, pendingMusicChoice),
          sttEngine: 'browser-stt',
          keyConfigured: false
        };
      }
      finalTranscript = classificationResult?.transcript || trimmedBrowserTranscript;
    } else if (effectiveCloudReady && audioBlob) {
      // Fallback to /api/transcribe-and-classify (4.5s timeout) only when browser STT returned empty
      setAssistantText(langConfig.oneMoment);
      const cloudResult = await transcribeAndClassify(
        audioBlob,
        language,
        pendingContext,
        cloudContext,
        acousticMeta,
        speechRateRef.current
      );

      if (cloudResult) {
        classificationResult = cloudResult;
        finalTranscript =
          cloudResult.transcript ||
          cloudResult.slots.query ||
          cloudResult.slots.item ||
          browserTranscript;
      }
    }

    const isRateLimitedError = Boolean(classificationResult?.rateLimited);
    const rawCloudErr = classificationResult?.serverError || classificationResult?.error || '';

    if (!classificationResult || classificationResult.error) {
      if (browserTranscript.trim()) {
        setLiveTranscript(browserTranscript);
        const fallbackResult = isRateLimitedError
          ? {
              ...classifyOffline(browserTranscript, language, pendingMusicChoice),
              sttEngine: 'browser-stt (offline fallback)',
              keyConfigured: Boolean(classificationResult?.keyConfigured),
              rateLimited: true,
              serverError: rawCloudErr
            }
          : !effectiveCloudReady
          ? await classifyIntent(
              browserTranscript,
              language,
              Boolean(pendingMemory || pendingMedicine || pendingCallContact || pendingReadAgain),
              cloudContext
            )
          : {
              ...classifyOffline(browserTranscript, language, pendingMusicChoice),
              sttEngine: 'browser-stt (offline fallback)',
              keyConfigured: Boolean(classificationResult?.keyConfigured),
              serverError: rawCloudErr
            };

        if (
          isRateLimitedError &&
          (fallbackResult.intent === 'unknown' || fallbackResult.confidence < 0.6)
        ) {
          setShowQuickActions(true);
          triggerFailureGuardrail(langConfig.cloudRateLimited, rawCloudErr, true);
          return;
        }
        classificationResult = fallbackResult;
        finalTranscript = browserTranscript;
      } else {
        const isServerFailure =
          isRateLimitedError ||
          Boolean(
            rawCloudErr &&
              /http\s*(429|5\d\d)|quota|high-demand|rate.?limit|timeout|failed|unreachable|abort|network/i.test(
                rawCloudErr
              )
          );
        if (isRateLimitedError) {
          setShowQuickActions(true);
        }
        triggerFailureGuardrail(
          isRateLimitedError ? langConfig.cloudRateLimited : langConfig.couldNotHear,
          rawCloudErr,
          isServerFailure
        );
        return;
      }
    } else {
      setLiveTranscript(finalTranscript || browserTranscript || '');
    }

    setDebugInfo((prev) => ({
      ...prev,
      rawTranscript: finalTranscript || browserTranscript || '(audio only)',
      intent: classificationResult!.intent,
      slots: (classificationResult!.slots || {}) as Record<string, unknown>,
      confidence: classificationResult!.confidence,
      language: classificationResult!.language || language,
      engine: classificationResult!.engine,
      model: classificationResult!.model || serverModel || prev.model,
      detectedTone: classificationResult!.detectedTone || 'calm',
      audioBytes: audioBlob?.size || 0,
      rescueApplied: classificationResult!.rescueApplied || 'none',
      sttEngine: classificationResult!.sttEngine || prev.sttEngine,
      ttsEngine: getActiveTtsEngine(),
      ttsCache: getLastTtsCache(),
      keyConfigured: classificationResult!.keyConfigured,
      lastError: classificationResult!.serverError || classificationResult!.error || prev.lastError,
      lastEvent: `Classified: ${classificationResult!.intent} (${Math.round(classificationResult!.confidence * 100)}%) via ${classificationResult!.sttEngine || classificationResult!.engine}`
    }));

    // Clean Cloud (>=0.40) vs Offline (>=0.60) confidence threshold
    const isCloudResult =
      classificationResult.engine === 'gemini' ||
      Boolean(classificationResult.sttEngine && classificationResult.sttEngine.includes('sarvam'));
    const minConfidence = isCloudResult ? 0.4 : 0.6;
    if (classificationResult.confidence < minConfidence) {
      triggerFailureGuardrail(langConfig.couldNotHear);
      return;
    }

    // SOS overrides ALL pending confirmations immediately
    if (classificationResult.intent === 'sos_help') {
      triggerSosImmediate();
      return;
    }

    // 1. Pending Safe Medicine Confirmation (NEVER overwrite Turn-1 clip with Turn-2 "Yes" audio)
    if (pendingMedicine) {
      if (classificationResult.intent === 'yes') {
        await commitMedicineLog(
          pendingMedicine.medicineKey,
          pendingMedicine.displayName,
          pendingMedicine.transcript,
          pendingMedicine.capturedAudioBlob
        );
        return;
      }
      if (classificationResult.intent === 'no') {
        clearPromptTimers();
        setPendingMedicine(null);
        speakAssistant(langConfig.cancelledReply);
        return;
      }
    }

    // 2. Pending Save Memory Confirmation
    if (pendingMemory) {
      if (classificationResult.intent === 'yes') {
        await handleConfirmSave();
        return;
      }
      if (classificationResult.intent === 'no') {
        handleCancelSave();
        return;
      }
    }

    // 3. Pending Call Confirmation
    if (pendingCallContact) {
      if (classificationResult.intent === 'yes') {
        const contact = pendingCallContact;
        setPendingCallContact(null);
        setActiveCallContact(contact);
        setConsecutiveFailures(0);
        setShowQuickActions(false);
        speakAssistant(langConfig.callingTemplate(contact.name));
        return;
      }
      if (classificationResult.intent === 'no') {
        setPendingCallContact(null);
        speakAssistant(langConfig.cancelledReply);
        return;
      }
    }

    // 4. Pending Read Message Again Confirmation
    if (pendingReadAgain && readingMessage) {
      if (classificationResult.intent === 'yes') {
        const msg = readingMessage;
        setPendingReadAgain(false);
        speakAndScheduleReprompt(
          langConfig.messageIntroTemplate(msg.sender, msg.text),
          language,
          () => {
            setPendingReadAgain(false);
            setReadingMessage(null);
          }
        );
        return;
      }
      if (classificationResult.intent === 'no') {
        setPendingReadAgain(false);
        setReadingMessage(null);
        speakAssistant(langConfig.cancelledReply);
        return;
      }
    }

    // 5. Clear stale result cards before routing any newly recognized non-yes/no intent
    if (classificationResult.intent !== 'yes' && classificationResult.intent !== 'no') {
      clearActiveCards();
    }

    // 6. Intent Routing
    switch (classificationResult.intent) {
      case 'log_medicine': {
        const medKey: MedicineKey =
          (classificationResult.slots.medicineKey as MedicineKey) || 'bp_tablet';
        await handleLogMedicineTrigger(
          medKey,
          classificationResult.slots.medicineName ||
            classificationResult.slots.item ||
            getMedicineDisplayName(medKey, language),
          finalTranscript,
          audioBlob
        );
        break;
      }

      case 'check_medicine': {
        const medKey: MedicineKey =
          (classificationResult.slots.medicineKey as MedicineKey) || 'general_medicine';
        await handleCheckMedicineTrigger(
          medKey,
          classificationResult.slots.medicineName || classificationResult.slots.item,
          Boolean(classificationResult.slots.askingSchedule),
          classificationResult.slots.queryMode
        );
        break;
      }

      case 'log_water': {
        await handleLogWaterTrigger();
        setConsecutiveFailures(0);
        break;
      }

      case 'check_water': {
        await handleCheckWaterTrigger();
        setConsecutiveFailures(0);
        break;
      }

      case 'explain_document': {
        const docType = classificationResult.slots.documentType;
        if (docType) {
          await handleExplainPreset(docType);
        } else {
          setAppState('idle');
          setShowDocsDrawer(true);
          speakAssistant(langConfig.showDocTitle);
        }
        setConsecutiveFailures(0);
        break;
      }

      case 'speak_slower': {
        setSpeechRate('slow');
        speechRateRef.current = 'slow';
        playSuccessChime();
        speakAssistant(langConfig.slowerConfirmed, language, 'slow');
        setConsecutiveFailures(0);
        break;
      }

      case 'speak_faster': {
        setSpeechRate('normal');
        speechRateRef.current = 'normal';
        playSuccessChime();
        speakAssistant(langConfig.fasterConfirmed, language, 'normal');
        setConsecutiveFailures(0);
        break;
      }

      case 'bigger_text': {
        setLargeText(true);
        playSuccessChime();
        speakAssistant(langConfig.biggerConfirmed);
        setConsecutiveFailures(0);
        break;
      }

      case 'normal_text': {
        setLargeText(false);
        playSuccessChime();
        speakAssistant(langConfig.normalTextConfirmed);
        setConsecutiveFailures(0);
        break;
      }

      case 'daily_recap': {
        await handleDailyRecap();
        setConsecutiveFailures(0);
        break;
      }

      case 'switch_theme': {
        const nextTheme: ThemeMode =
          classificationResult.slots.targetTheme === 'dark' ||
          classificationResult.slots.targetTheme === 'light'
            ? classificationResult.slots.targetTheme
            : theme === 'dark'
            ? 'light'
            : 'dark';
        setTheme(nextTheme);
        playSuccessChime();
        speakAssistant(
          nextTheme === 'dark' ? langConfig.darkThemeConfirmed : langConfig.lightThemeConfirmed
        );
        setConsecutiveFailures(0);
        break;
      }

      case 'yes': {
        speakAssistant(langConfig.yesLabel);
        break;
      }

      case 'no': {
        speakAssistant(langConfig.cancelledReply);
        break;
      }

      case 'switch_language': {
        const target = classificationResult.slots.targetLanguage as LanguageCode;
        if (target && LANGUAGES[target]) {
          setLanguage(target);
          localStorage.setItem(LANGUAGE_STORAGE_KEY, target);
          const newConfig = LANGUAGES[target];
          speakAssistant(
            classificationResult.reply || newConfig.switchedLanguage(newConfig.nativeName),
            target
          );
        } else {
          speakAssistant(classificationResult.reply || langConfig.didNotUnderstand);
        }
        setConsecutiveFailures(0);
        setShowQuickActions(false);
        break;
      }

      case 'save_memory': {
        const itemKey = classificationResult.slots.itemKey;
        const item = classificationResult.slots.item || langConfig.defaultKeysItem;
        const place = classificationResult.slots.place || langConfig.defaultDrawerPlace;
        clearActiveCards();
        // Lock Turn-1 recorded audioBlob so Turn-2 "Yes" voice confirmation never overwrites it
        setPendingMemory({
          itemKey,
          item,
          place,
          capturedAudioBlob: audioBlob,
          transcript: finalTranscript
        });

        const promptPhrase = langConfig.confirmSaveTemplate(item, place);
        setConsecutiveFailures(0);
        speakAndScheduleReprompt(promptPhrase, language, () => setPendingMemory(null));
        break;
      }

      case 'find_memory': {
        clearActiveCards();
        const matchedId = classificationResult.slots.matchedMemoryId;
        if (matchedId) {
          const allMems = sortMemoriesByPriority(await getAllMemories());
          const exactRecord = allMems.find((m) => m.id === matchedId);
          if (exactRecord) {
            const exactCanonical = getCanonicalItem(exactRecord.itemKey || exactRecord.item);
            const prioritizedRecord =
              allMems.find(
                (m) => getCanonicalItem(m.itemKey || m.item) === exactCanonical
              ) || exactRecord;
            playRecallAudio(prioritizedRecord);
            appendTurn(finalTranscript, `${prioritizedRecord.item}: ${prioritizedRecord.place}`);
            setConsecutiveFailures(0);
            break;
          }
        }

        const itemKey = classificationResult.slots.itemKey;
        const query =
          classificationResult.slots.item ||
          classificationResult.slots.query ||
          finalTranscript;
        const result = await findMemory(query, itemKey);
        const sortedMatches = sortMemoriesByPriority(result.matches);

        if (sortedMatches.length === 1 || (result.exact && sortedMatches.length > 0)) {
          playRecallAudio(sortedMatches[0]);
          appendTurn(finalTranscript, `${sortedMatches[0].item}: ${sortedMatches[0].place}`);
        } else if (sortedMatches.length > 1) {
          setAmbiguousMatches(sortedMatches);
          speakAssistant(langConfig.whichItemQuestion);
        } else {
          speakAssistant(langConfig.notFoundMemory);
        }
        setConsecutiveFailures(0);
        break;
      }

      case 'check_scam': {
        const spokenText = classificationResult.slots.spokenScamText?.trim();
        if (spokenText) {
          await runScamCheck({
            id: 'voice_report_' + Date.now(),
            sender: 'Voice Report',
            text: spokenText,
            timeLabel: 'Just now',
            category: 'otp_scam'
          });
        } else {
          await runScamCheck(activeMessage);
        }
        break;
      }

      case 'general_answer': {
        clearActiveCards();
        const replyText = classificationResult.reply || langConfig.greeting;
        if (classificationResult.slots?.awaitingMusicChoice) {
          setPendingMusicChoice(true);
          speakAndScheduleReprompt(replyText, language, () => setPendingMusicChoice(false));
        } else {
          setPendingMusicChoice(false);
          speakAssistant(replyText);
        }
        appendTurn(finalTranscript, replyText);
        setConsecutiveFailures(0);
        break;
      }

      case 'read_message': {
        clearActiveCards();
        setReadingMessage(activeMessage);
        setPendingReadAgain(true);
        const readText = langConfig.messageIntroTemplate(activeMessage.sender, activeMessage.text);
        setConsecutiveFailures(0);
        speakAndScheduleReprompt(readText, language, () => {
          setPendingReadAgain(false);
          setReadingMessage(null);
        });
        break;
      }

      case 'video_call': {
        clearActiveCards();
        const contact = DEMO_CONTACTS[0];
        setPendingCallContact(contact);
        const callAsk = langConfig.confirmCallTemplate(contact.name);
        setConsecutiveFailures(0);
        speakAndScheduleReprompt(callAsk, language, () => setPendingCallContact(null));
        break;
      }

      case 'play_music': {
        clearActiveCards();
        setPendingMusicChoice(false);
        const action = classificationResult.slots?.musicAction;
        const fallbackClassic = getClientClassicMusicAction(
          toMusicLanguageCode(language, finalTranscript)
        );
        const resolvedAction = action || fallbackClassic;
        const bhajan: Bhajan = action
          ? {
              id: 'music_' + Date.now(),
              title: resolvedAction.title,
              artist: resolvedAction.artist,
              language: resolvedAction.language,
              searchQuery: resolvedAction.searchQuery
            }
          : getBhajanForLanguage(language);
        setActiveMusic(bhajan);
        const playReply =
          classificationResult.reply || formatClientMusicConfirm(bhajan.title, bhajan.language);
        speakAssistant(playReply);
        appendTurn(finalTranscript, playReply);
        setConsecutiveFailures(0);
        break;
      }

      default: {
        triggerFailureGuardrail(classificationResult.reply || langConfig.didNotUnderstand);
        break;
      }
    }
  };

  const startListeningSession = (readyOverride?: boolean) => {
    const effectiveCloudReady =
      readyOverride !== undefined ? readyOverride : cloudVoiceReadyRef.current;

    clipPlaybackTokenRef.current += 1;
    setPlayingClipId(null);
    stopSpeaking();
    clearPromptTimers();
    clearSnoozeTimer();
    setLiveTranscript('');
    setMicNotice(null);
    setShowHintsDrawer(false);
    setAppState('listening');

    const session = listen({
      language,
      cloudVoiceReady: effectiveCloudReady,
      onLiveTranscript: (text) => setLiveTranscript(text),
      onAudioLevel: (level) => setAudioLevel(level),
      onFallbackNotice: () => setMicNotice(langConfig.offlineOdiaNotice)
    });

    activeVoiceSessionRef.current = session;

    session.promise.then((res) => {
      activeVoiceSessionRef.current = null;
      setAudioLevel(0);

      if (res.error === 'aborted') {
        setAppState('idle');
        return;
      }

      if (res.error === 'permission_denied') {
        setBrowserSupportError(
          'Microphone permission was denied. Please allow microphone access in your browser settings.'
        );
        setAppState('idle');
        return;
      }

      if (res.error === 'unsupported') {
        setBrowserSupportError(
          effectiveCloudReady
            ? 'Microphone recording is not supported on this browser.'
            : 'Speech recognition is not supported on this browser.'
        );
        setAppState('idle');
        return;
      }

      if (res.error === 'no_speech') {
        triggerFailureGuardrail(langConfig.couldNotHear);
        return;
      }

      handleVoiceInput(res.transcript, res.audioBlob, res.acousticMeta);
    });
  };

  const handleMicTap = async () => {
    clearPromptTimers();
    clearSnoozeTimer();

    if (appState === 'listening') {
      activeVoiceSessionRef.current?.stop(false);
      return;
    }

    if (appState === 'speaking') {
      stopSpeaking();
      let ready = cloudVoiceReadyRef.current;
      if (!ready) {
        const check = await refreshServerHealth(900);
        ready = check.ready;
      }
      startListeningSession(ready);
      return;
    }

    if (appState === 'idle') {
      let ready = cloudVoiceReadyRef.current;
      if (!ready) {
        const check = await refreshServerHealth(900);
        ready = check.ready;
      }
      startListeningSession(ready);
    }
  };

  const hasAnyActiveCard = Boolean(
    pendingMemory ||
      activeRecall ||
      ambiguousMatches ||
      pendingMedicine ||
      doubleDoseWarning ||
      checkMedicineResult ||
      priyaReminder ||
      activeDocument ||
      dailyRecapData ||
      waterReminderCard ||
      pendingCallContact ||
      activeCallContact ||
      activeMusic ||
      readingMessage ||
      pendingReadAgain ||
      showQuickActions
  );

  const isBusyForHydration = Boolean(
    appState !== 'idle' ||
      hasAnyActiveCard ||
      sosActive ||
      scamResult ||
      showLanguageOverlay ||
      showPriyaDrawer ||
      showInboxDrawer ||
      showDocsDrawer
  );

  useEffect(() => {
    hydrationBusyRef.current = isBusyForHydration;
    if (isBusyForHydration) {
      if (idleDelayWaterTimerRef.current) {
        clearTimeout(idleDelayWaterTimerRef.current);
        idleDelayWaterTimerRef.current = null;
      }
      return;
    }

    if (pendingDueWaterRef.current && checkIfWaterReminderDue()) {
      idleDelayWaterTimerRef.current = setTimeout(() => {
        idleDelayWaterTimerRef.current = null;
        if (!hydrationBusyRef.current && checkIfWaterReminderDue()) {
          void triggerWaterReminderCard(false);
        }
      }, 3000);
    }
  }, [checkIfWaterReminderDue, isBusyForHydration, triggerWaterReminderCard]);

  // Live "Today at a Glance" medicine & water computations
  const primaryRxRule =
    activePrescriptions.find((r) => r.medicineKey === 'bp_tablet') ||
    activePrescriptions[0] ||
    null;
  const primaryDoseLog = primaryRxRule
    ? todayMedLogs.find((d) => d.medicineKey === primaryRxRule.medicineKey) || null
    : todayMedLogs.find((d) => d.medicineKey === 'bp_tablet') || todayMedLogs[0] || null;

  let glanceMedLabel = `${langConfig.bpShortLabel}: ${langConfig.notYetShort}`;
  let glanceMedTone: 'safe' | 'warn' | 'accent' = 'accent';
  const glanceMedKey: MedicineKey =
    (primaryRxRule?.medicineKey as MedicineKey) || primaryDoseLog?.medicineKey || 'bp_tablet';

  const glanceMedShort =
    glanceMedKey === 'sugar_tablet'
      ? langConfig.sugarShortLabel
      : glanceMedKey === 'bp_tablet'
      ? langConfig.bpShortLabel
      : getMedicineDisplayName(glanceMedKey, language);

  if (primaryRxRule) {
    const comp = computeNextDose(primaryRxRule, todayMedLogs, new Date(nowTick));
    if (comp.status === 'completed_today' && comp.lastTakenLog) {
      const takenClock = new Date(comp.lastTakenLog.takenAt).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit'
      });
      glanceMedLabel = `${glanceMedShort}: ✓ ${takenClock}`;
      glanceMedTone = 'safe';
    } else if (comp.status === 'due_now') {
      glanceMedLabel = `${glanceMedShort}: ${langConfig.dueNowShort}`;
      glanceMedTone = 'warn';
    } else {
      const nextClock = formatSlotClock(comp.nextSlot.hour, comp.nextSlot.minute);
      glanceMedLabel = `${glanceMedShort}: ${nextClock}`;
      glanceMedTone = comp.status === 'missed_today_next_tomorrow' ? 'warn' : 'accent';
    }
  } else if (primaryDoseLog) {
    const takenClock = new Date(primaryDoseLog.takenAt).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit'
    });
    glanceMedLabel = `${glanceMedShort}: ✓ ${takenClock}`;
    glanceMedTone = 'safe';
  }

  const handleRunHintPrompt = async (hintText: string, index: number) => {
    clearPromptTimers();
    setShowHintsDrawer(false);
    if (index === 0) {
      const result = await findMemory(langConfig.defaultKeysItem, 'keys');
      if (result.matches.length > 0) {
        playRecallAudio(result.matches[0]);
      } else {
        speakAssistant(langConfig.notFoundMemory);
      }
      return;
    }
    if (index === 1) {
      await handleLogMedicineTrigger(
        'bp_tablet',
        getMedicineDisplayName('bp_tablet', language),
        hintText,
        null
      );
      return;
    }
    await runScamCheck(activeMessage);
  };

  return (
    <div className={`smriti-shell ${largeText ? 'ultra-large' : ''}`}>
      {!authSession || !hasConfirmedLang ? (
        <OnboardingFlow
          initialStage={!authSession ? 'login' : 'language'}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          initialLanguage={language}
          existingSession={authSession}
          onComplete={handleOnboardingComplete}
        />
      ) : (
        <div
          className={onboardingJustFinished ? 'main-app-enter' : ''}
          style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
        >
      {/* MINIMALIST EDITORIAL HEADER (56px) */}
      <header className="top-bar">
        <div
          className="brand-wrapper"
          onClick={handleBrandClick}
          title="Triple-tap to toggle system inspector"
        >
          <span
            className={`brand-dot ${
              appState === 'listening'
                ? 'dot-listening'
                : cloudVoiceReady && isOnline
                ? 'dot-online'
                : 'dot-offline'
            }`}
          />
          <h1 className="brand-title">Tarang</h1>
        </div>
        <div className="top-actions">
          <button
            type="button"
            className={`demo-data-btn ${demoLoaded ? 'demo-loaded' : ''}`}
            onClick={handleLoadDemoData}
            aria-label="Load Demo Data"
          >
            {demoLoaded ? (
              <>
                <SvgCheck size={13} />
                <span>Demo Ready</span>
              </>
            ) : (
              <span>Demo</span>
            )}
          </button>
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? <SvgSun size={16} /> : <SvgMoon size={16} />}
          </button>
          <button
            type="button"
            className="logout-icon-btn"
            onClick={handleSignOut}
            aria-label="Log out"
            title="Log out"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
          <button
            type="button"
            className="lang-pill-btn"
            onClick={() => setShowLanguageMenu((prev) => !prev)}
            aria-label="Switch Language"
            aria-expanded={showLanguageMenu}
          >
            <span>{langConfig.shortLabel}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          {showLanguageMenu && (
            <>
              <div
                className="lang-popover-backdrop"
                onClick={() => setShowLanguageMenu(false)}
              />
              <div className="lang-popover" role="menu" aria-label="Choose language">
                {(Object.keys(LANGUAGES) as LanguageCode[]).map((code) => {
                  const item = LANGUAGES[code];
                  const isActive = code === language;
                  return (
                    <button
                      key={code}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isActive}
                      className={`lang-popover-item ${isActive ? 'is-active' : ''}`}
                      onClick={() => handleSelectLanguage(code)}
                    >
                      <span className="lang-popover-names">
                        <span className="lang-popover-native">{item.nativeName}</span>
                        <span className="lang-popover-english">{item.englishName}</span>
                      </span>
                      {isActive && <SvgCheck size={16} />}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </header>

      {/* CALM STRIP NOTICES */}
      {!isOnline && (
        <div className="offline-strip">Offline mode active — saved memories &amp; medicines work locally</div>
      )}

      {/* LIVE TODAY AT A GLANCE STRIP (Hidden during SOS or Scam Overlay) */}
      {!sosActive && !scamResult && (
        <section className="glance-strip" aria-label="Today at a Glance">
          <button
            type="button"
            className="glance-cell"
            onClick={() => handleCheckMedicineTrigger(glanceMedKey, undefined, Boolean(primaryRxRule))}
          >
            <span className={`glance-icon-dot tone-${glanceMedTone}`} aria-hidden="true">
              <SvgPill size={16} />
            </span>
            <span className="glance-text-col">
              <span className={`glance-label is-${glanceMedTone}`}>{glanceMedLabel}</span>
            </span>
          </button>
          <div className="glance-divider" aria-hidden="true" />
          <button
            type="button"
            className="glance-cell"
            onClick={() => void triggerWaterReminderCard(true)}
          >
            <span className="glance-icon-dot tone-water" aria-hidden="true">
              <SvgWater size={16} />
            </span>
            <span className="glance-text-col">
              <span className="glance-label is-water">
                {HYDRATION_PILL_LABELS[language] || 'Hydration'}
              </span>
            </span>
          </button>
        </section>
      )}

      {demoNotice && <div className="info-banner">{demoNotice}</div>}
      {micNotice && <div className="info-banner">{micNotice}</div>}
      {browserSupportError && <div className="alert-banner">{browserSupportError}</div>}

      {/* TRIPLE-TAP HIDDEN DEBUG INSPECTOR */}
      {showDebug && (
        <div className="debug-panel">
          <div className="debug-title">Tarang System Inspector (Triple-Tap)</div>
          <div className="debug-grid">
            <div className="debug-cell">
              <span className="debug-key">Theme</span>
              <span className="debug-val">{theme.toUpperCase()}</span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">Model Used</span>
              <span className="debug-val">{debugInfo.model || serverModel}</span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">STT Engine</span>
              <span className="debug-val">{debugInfo.sttEngine}</span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">TTS Engine</span>
              <span className="debug-val">{getActiveTtsEngine() || debugInfo.ttsEngine}</span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">TTS Latency</span>
              <span className="debug-val">{getLastTtsLatencyMs() || debugInfo.ttsLatencyMs || 0} ms</span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">TTS Cache</span>
              <span className="debug-val">{getLastTtsCache() || debugInfo.ttsCache}</span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">Detected Tone</span>
              <span className="debug-val">{debugInfo.detectedTone || 'calm'}</span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">Audio Bytes</span>
              <span className="debug-val">{debugInfo.audioBytes ?? (debugInfo.lastAudioClip?.bytes || 0)}</span>
            </div>
            <div className="debug-cell is-wide">
              <span className="debug-key">Raw Transcript</span>
              <span className="debug-val">{debugInfo.rawTranscript || '(none)'}</span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">Intent</span>
              <span className="debug-val">{debugInfo.intent}</span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">Rescue Applied</span>
              <span className="debug-val">{debugInfo.rescueApplied || 'none'}</span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">Confidence</span>
              <span className="debug-val">{Math.round(debugInfo.confidence * 100)}%</span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">API Keys</span>
              <span className="debug-val">
                G:{geminiConfigured ? 'Y' : 'N'} / S:{sarvamConfigured ? 'Y' : 'N'}
              </span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">Saved Memories</span>
              <span className="debug-val">{memoriesCount}</span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">Today Meds</span>
              <span className="debug-val">{todayMedLogs.length}</span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">Water Today</span>
              <span className="debug-val">
                {todayHydration.lastDrankAt
                  ? formatClockAndAgo(todayHydration.lastDrankAt, language)
                  : 'No log yet'}
              </span>
            </div>
            <div className="debug-cell">
              <span className="debug-key">A11y Prefs</span>
              <span className="debug-val">
                {speechRate.toUpperCase()} · {largeText ? 'LARGE' : 'STD'}
              </span>
            </div>
            <div className="debug-cell is-wide">
              <span className="debug-key">Last Server Error</span>
              <span className="debug-val">{getLastTtsError() || debugInfo.lastError || '(none)'}</span>
            </div>
            <div className="debug-cell is-wide">
              <span className="debug-key">Last Event</span>
              <span className="debug-val">{debugInfo.lastEvent}</span>
            </div>
          </div>
          <div className="debug-actions-row">
            <button
              type="button"
              className="debug-clear-btn"
              onClick={async () => {
                await clearAllMemories();
                await refreshCounts();
                setActiveRecall(null);
                setDebugInfo((p) => ({ ...p, lastEvent: 'Cleared memories DB' }));
              }}
            >
              Clear Memories
            </button>
            <button
              type="button"
              className="debug-clear-btn is-danger"
              onClick={async () => {
                await clearAllMemories();
                await clearMedicineLogs();
                await clearPrescriptionRules();
                await clearHydrationLogs();
                waterSnoozeUntilRef.current = 0;
                pendingDueWaterRef.current = false;
                if (waterSnoozeTimerRef.current) {
                  clearTimeout(waterSnoozeTimerRef.current);
                  waterSnoozeTimerRef.current = null;
                }
                if (idleDelayWaterTimerRef.current) {
                  clearTimeout(idleDelayWaterTimerRef.current);
                  idleDelayWaterTimerRef.current = null;
                }
                setHydrationSettings(getHydrationSettings());
                setFamilyAlerts([]);
                setRecentHistory([]);
                recentHistoryRef.current = [];
                setUnreadAlerts(0);
                setHasUrgentUnread(false);
                setConsecutiveFailures(0);
                setSpeechRate('normal');
                setLargeText(false);
                setDemoLoaded(false);
                clearActiveCards();
                await refreshCounts();
                setDebugInfo((p) => ({ ...p, lastEvent: 'All Tarang data reset' }));
              }}
            >
              Reset All Data
            </button>
          </div>
        </div>
      )}

      {/* CENTER STAGE */}
      <main className="main-stage">
        <div className="stage-top-region">
          <div className="status-line-row">
            <span
              className={`status-text-clean ${
                appState !== 'idle' ? `is-${appState}` : ''
              }`}
            >
              {appState === 'idle' && langConfig.readyLabel}
              {appState === 'listening' && langConfig.listening}
              {appState === 'thinking' && langConfig.oneMoment}
              {appState === 'speaking' && langConfig.speakingLabel}
            </span>
            {speechRate === 'slow' && (
              <button
                type="button"
                className="a11y-badge-btn"
                onClick={() => setSpeechRate('normal')}
                title="Tap to return speech speed to normal"
              >
                <span>Slow Voice</span>
                <SvgClose size={12} />
              </button>
            )}
            {largeText && (
              <button
                type="button"
                className="a11y-badge-btn"
                onClick={() => setLargeText(false)}
                title="Tap to return text size to normal"
              >
                <span>Aa Large</span>
                <SvgClose size={12} />
              </button>
            )}
          </div>

          {/* PRIORITY FEATURE CARDS */}

          {/* F1-A. DOUBLE-DOSE WARNING CARD */}
          {doubleDoseWarning ? (
            <div className="action-card card-double-dose">
              <div className="eyebrow-pill eyebrow-warn">
                <SvgAlert size={15} />
                <span>{langConfig.doubleDoseTitle}</span>
              </div>
              <div className="assistant-text-large">{doubleDoseWarning.displayName}</div>
              <p className="double-dose-subtext">
                {langConfig.doubleDoseWarningTemplate(
                  doubleDoseWarning.displayName,
                  doubleDoseWarning.timeDesc
                )}
              </p>

              {/* Proof Inset: Exact logged time + Priya notified + inline earlier voice playback */}
              <div className="double-dose-proof-inset">
                <div className="double-dose-meta-row">
                  <span className="double-dose-time-badge">
                    <SvgClock size={15} />
                    <span>{doubleDoseWarning.timeDesc}</span>
                  </span>
                  <span className="priya-notified-pill">
                    <SvgCheck size={12} />
                    <span>{langConfig.priyaNotifiedLabel}</span>
                  </span>
                </div>
                {!doubleDoseWarning.earlierDose.audioBlob && (
                  <div className="recall-demo-note">{langConfig.demoSampleNotice}</div>
                )}
                <button
                  type="button"
                  className={`giant-button btn-playback ${
                    playingClipId === `dd_${doubleDoseWarning.earlierDose.id}` ? 'is-playing' : ''
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    const d = doubleDoseWarning.earlierDose;
                    replayRecordVoiceInPlace(
                      `dd_${d.id}`,
                      d.audioBlob,
                      langConfig.doubleDoseWarningTemplate(
                        doubleDoseWarning.displayName,
                        doubleDoseWarning.timeDesc
                      ),
                      d.language || language
                    );
                  }}
                >
                  <SvgSpeaker size={18} />
                  <span>
                    {playingClipId === `dd_${doubleDoseWarning.earlierDose.id}`
                      ? doubleDoseWarning.earlierDose.audioBlob
                        ? langConfig.playingVoiceLabel
                        : langConfig.playingNoteLabel
                      : doubleDoseWarning.earlierDose.audioBlob
                      ? langConfig.playEarlierVoiceLabel
                      : langConfig.readSavedNoteAgainLabel}
                  </span>
                </button>
              </div>

              <div className="confirm-buttons-stack">
                <button
                  type="button"
                  className="giant-button btn-yes"
                  style={{ minHeight: '60px' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    clipPlaybackTokenRef.current += 1;
                    setPlayingClipId(null);
                    clearPromptTimers();
                    clearSnoozeTimer();
                    stopSpeaking();
                    setDoubleDoseWarning(null);
                    speakAssistant(langConfig.cancelledReply);
                  }}
                >
                  <SvgCheck size={18} />
                  <span>{langConfig.doubleDoseRejectLabel}</span>
                </button>
                <button
                  type="button"
                  className="subtle-link-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    commitMedicineLog(
                      doubleDoseWarning.medicineKey,
                      doubleDoseWarning.displayName,
                      doubleDoseWarning.incomingTranscript,
                      doubleDoseWarning.incomingAudioBlob
                    );
                  }}
                >
                  {langConfig.doubleDoseForceLabel}
                </button>
              </div>
            </div>
          ) : pendingMedicine ? (
            /* F1-B. CONFIRM SAFE MEDICINE LOG */
            <div className="action-card">
              <div className="eyebrow-pill eyebrow-accent">
                <SvgPill size={15} />
                <span>{langConfig.pleaseConfirmLabel}</span>
              </div>
              <div className="assistant-text-large">
                {langConfig.confirmMedTemplate(pendingMedicine.displayName)}
              </div>
              {pendingMedicine.transcript && (
                <div className="transcript-quote-pill">“{pendingMedicine.transcript}”</div>
              )}
              <div className="confirm-buttons-stack">
                <button
                  type="button"
                  className="giant-button btn-yes"
                  style={{ minHeight: '58px' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    commitMedicineLog(
                      pendingMedicine.medicineKey,
                      pendingMedicine.displayName,
                      pendingMedicine.transcript,
                      pendingMedicine.capturedAudioBlob
                    );
                  }}
                >
                  <SvgCheck size={18} />
                  <span>{langConfig.yesLabel}</span>
                </button>
                <button
                  type="button"
                  className="giant-button btn-secondary"
                  style={{ minHeight: '58px' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    clearPromptTimers();
                    clearSnoozeTimer();
                    setPendingMedicine(null);
                    speakAssistant(langConfig.cancelledReply);
                  }}
                >
                  <SvgClose size={18} />
                  <span>{langConfig.noLabel}</span>
                </button>
              </div>
            </div>
          ) : checkMedicineResult ? (
            checkMedicineResult.medicineKey === 'all_medicines' &&
            checkMedicineResult.fullSchedule ? (
              (() => {
                const fs = checkMedicineResult.fullSchedule!;
                const needsAction = fs.hasTakeTonight || fs.hasDueNow;
                const dueRule = fs.dueMedicineRule;
                const takeTonightBtnLabel =
                  language === 'or-IN'
                    ? '✓ ମୁଁ ଆଜି ରାତିର ଔଷଧ ଖାଇଲି'
                    : language === 'te-IN'
                    ? '✓ నేను ఈ రాత్రి మందు వేసుకున్నాను'
                    : language === 'ml-IN'
                    ? '✓ ഞാൻ രാത്രിയിലെ മരുന്ന് കഴിച്ചു'
                    : language === 'ta-IN'
                    ? '✓ இரவு மருந்தை சாப்பிட்டுவிட்டேன்'
                    : language === 'bn-IN'
                    ? '✓ আমি রাতের ওষুধ খেয়েছি'
                    : language === 'mr-IN'
                    ? '✓ मी रात्रीचे औषध घेतले'
                    : '✓ मैंने रात की दवाई ले ली';

                return (
                  <div className="action-card">
                    <div
                      className={`eyebrow-pill ${
                        needsAction ? 'eyebrow-warn' : 'eyebrow-safe'
                      }`}
                    >
                      <SvgPill size={15} />
                      <span>{getDoctorRxHeaderLabel(language)}</span>
                    </div>
                    <div className="card-headline-xl">{checkMedicineResult.displayName}</div>

                    <div className="med-schedule-list">
                      {fs.items.map((item) => {
                        const pillClass =
                          item.status === 'TAKE_TONIGHT' || item.status === 'DUE_NOW'
                            ? 'is-take-tonight'
                            : item.status === 'TAKEN'
                            ? 'is-taken'
                            : item.status === 'NOT_NEEDED_TONIGHT'
                            ? 'is-not-needed'
                            : 'is-upcoming';

                        return (
                          <div key={item.rule.medicineKey} className="med-schedule-row">
                            <div className="med-schedule-row-top">
                              <span className="med-schedule-name">{item.localizedName}</span>
                              <span className="rx-pattern-code">{item.rule.patternCode}</span>
                            </div>
                            <span className={`med-schedule-pill ${pillClass}`}>
                              {item.statusPill}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="confirm-buttons-stack">
                      {needsAction && dueRule && (
                        <button
                          type="button"
                          className="giant-button btn-yes"
                          onClick={(e) => {
                            e.stopPropagation();
                            commitMedicineLog(
                              dueRule.medicineKey as MedicineKey,
                              getMedicineDisplayName(
                                dueRule.medicineKey as MedicineKey,
                                language
                              ),
                              'Bedtime confirm',
                              null
                            );
                          }}
                        >
                          <SvgCheck size={18} />
                          <span>{takeTonightBtnLabel}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        className="giant-button btn-secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          clipPlaybackTokenRef.current += 1;
                          setPlayingClipId(null);
                          clearPromptTimers();
                          clearSnoozeTimer();
                          stopSpeaking();
                          setCheckMedicineResult(null);
                        }}
                      >
                        {langConfig.doneBtnLabel}
                      </button>
                    </div>
                  </div>
                );
              })()
            ) : (
            /* F1-C. CHECK MEDICINE STATUS + DOCTOR'S PRESCRIPTION TICKET CARD */
            (() => {
              const nowDate = new Date(nowTick);
              const sched = checkMedicineResult.scheduleInfo || null;
              const schedView = sched
                ? formatScheduleSpeech(sched, sched.rule, language, nowDate)
                : null;
              const isTakenCompleted =
                Boolean(checkMedicineResult.dose) &&
                (!sched || sched.status === 'completed_today');
              const isDue = sched?.status === 'due_now';
              const isMissed =
                sched?.status === 'missed_today_next_tomorrow' ||
                sched?.status === 'upcoming_today_with_missed_earlier';
              const eyebrowTone = isTakenCompleted
                ? 'eyebrow-safe'
                : isDue || (isMissed && !checkMedicineResult.dose)
                ? 'eyebrow-warn'
                : checkMedicineResult.dose && !sched
                ? 'eyebrow-safe'
                : 'eyebrow-accent';
              const rawStatusLabel = schedView
                ? schedView.statusBadge
                : checkMedicineResult.dose
                ? langConfig.alreadyTakenTitle
                : langConfig.notTakenYetTitle;

              return (
                <div className="action-card">
                  <div className={`eyebrow-pill ${eyebrowTone}`}>
                    {isTakenCompleted ? <SvgCheck size={15} /> : <SvgPill size={15} />}
                    <span>{cleanBadgeText(rawStatusLabel)}</span>
                  </div>
                  <div className="card-headline-xl">{checkMedicineResult.displayName}</div>

                  {checkMedicineResult.dose && (
                    <>
                      <div className="med-earlier-pill">
                        <SvgCheck size={15} />
                        <span>{formatClockAndAgo(checkMedicineResult.dose.takenAt, language)}</span>
                      </div>
                      {!checkMedicineResult.dose.audioBlob && (
                        <div className="recall-demo-note">{langConfig.demoSampleNotice}</div>
                      )}
                    </>
                  )}

                  {sched && schedView && (
                    <div className="rx-ticket-inset">
                      <div className="rx-ticket-header">
                        <span className="rx-doctor-wrap">
                          <SvgDoc size={15} />
                          <span>{sched.rule.doctorName}</span>
                        </span>
                        <span className="rx-pattern-code">{sched.rule.patternCode}</span>
                      </div>

                      <div className="rx-slot-row">
                        {sched.rule.slots.map((slot, idx) => {
                          const slotWin =
                            slot.hour < 12 ? 'm' : slot.hour < 17 ? 'a' : 'e';
                          const takenInWindow = todayMedLogs.some((log) => {
                            if (
                              sched.rule.medicineKey !== 'general_medicine' &&
                              log.medicineKey !== sched.rule.medicineKey
                            ) {
                              return false;
                            }
                            const h = new Date(log.takenAt).getHours();
                            const logWin = h < 12 ? 'm' : h < 17 ? 'a' : 'e';
                            return logWin === slotWin;
                          });
                          return (
                            <span
                              key={idx}
                              className={`rx-slot-pill ${takenInWindow ? 'is-taken' : ''}`}
                            >
                              {takenInWindow ? (
                                <SvgCheck size={13} />
                              ) : (
                                <span className="rx-slot-ring" aria-hidden="true" />
                              )}
                              <span>{formatSlotClock(slot.hour, slot.minute)}</span>
                            </span>
                          );
                        })}
                      </div>

                      <div className="rx-slot-row" style={{ fontSize: '13.5px', color: 'var(--ink-secondary)' }}>
                        <span>{getDoctorRxHeaderLabel(language)}: {schedView.slotSummary}</span>
                      </div>

                      <div className="rx-divider" />

                      <div className="rx-live-callout">
                        <SvgClock size={16} />
                        <span>
                          {formatSlotClock(nowDate.getHours(), nowDate.getMinutes())} →{' '}
                          {cleanBadgeText(schedView.nextDoseHighlight)}
                        </span>
                      </div>

                      {schedView.safetyNote && (
                        <div className="rx-safety-note">{schedView.safetyNote}</div>
                      )}
                    </div>
                  )}

                  <div className="confirm-buttons-stack">
                    {checkMedicineResult.dose && (
                      <button
                        type="button"
                        className={`giant-button btn-playback ${
                          playingClipId === `med_${checkMedicineResult.dose.id}` ? 'is-playing' : ''
                        }`}
                        onClick={(e) => {
                          e.stopPropagation();
                          const d = checkMedicineResult.dose!;
                          replayRecordVoiceInPlace(
                            `med_${d.id}`,
                            d.audioBlob,
                            `${langConfig.alreadyTakenTitle}: ${d.displayName} (${formatClockAndAgo(
                              d.takenAt,
                              language
                            )})`,
                            d.language || language
                          );
                        }}
                      >
                        <SvgSpeaker size={18} />
                        <span>
                          {playingClipId === `med_${checkMedicineResult.dose.id}`
                            ? checkMedicineResult.dose.audioBlob
                              ? langConfig.playingVoiceLabel
                              : langConfig.playingNoteLabel
                            : checkMedicineResult.dose.audioBlob
                            ? langConfig.playMyVoiceAgainLabel
                            : langConfig.readSavedNoteAgainLabel}
                        </span>
                      </button>
                    )}

                    {(!checkMedicineResult.dose || sched?.status === 'due_now') && (
                      <button
                        type="button"
                        className="giant-button btn-yes"
                        onClick={(e) => {
                          e.stopPropagation();
                          commitMedicineLog(
                            checkMedicineResult.medicineKey,
                            checkMedicineResult.displayName,
                            'Manual confirm',
                            null
                          );
                        }}
                      >
                        <SvgCheck size={18} />
                        <span>{langConfig.iJustTookItLabel}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="giant-button btn-secondary"
                      onClick={(e) => {
                        e.stopPropagation();
                        clipPlaybackTokenRef.current += 1;
                        setPlayingClipId(null);
                        clearPromptTimers();
                        clearSnoozeTimer();
                        stopSpeaking();
                        setCheckMedicineResult(null);
                      }}
                    >
                      {langConfig.doneBtnLabel}
                    </button>
                  </div>
                </div>
              );
            })()
            )
          ) : priyaReminder ? (
            /* F1-D. MESSAGE FROM PRIYA CARD */
            <div className="action-card">
              <div className="eyebrow-pill eyebrow-accent">
                <SvgHeart size={15} />
                <span>{langConfig.priyaMessageHeader}</span>
              </div>
              <div className="assistant-text-large">{priyaReminder.text}</div>
              <div className="confirm-buttons-stack">
                <button
                  type="button"
                  className="giant-button btn-yes"
                  onClick={async () => {
                    clearSnoozeTimer();
                    const medKey: MedicineKey = priyaReminder.preset.medicineKey || 'bp_tablet';
                    const medName = getMedicineDisplayName(medKey, language);
                    const recent = await getRecentMedicineDose(medKey, 6);
                    if (recent) {
                      await handleLogMedicineTrigger(medKey, medName, 'Priya reminder', null);
                    } else {
                      await commitMedicineLog(medKey, medName, 'Priya reminder confirmed', null);
                    }
                  }}
                >
                  <SvgCheck size={18} />
                  <span>{langConfig.yesTookItLabel}</span>
                </button>
                <button
                  type="button"
                  className="giant-button btn-secondary"
                  onClick={() => {
                    clearSnoozeTimer();
                    const savedPreset = priyaReminder.preset;
                    setPriyaReminder(null);
                    speakAssistant(langConfig.snoozeReply);
                    snoozeTimerRef.current = setTimeout(() => {
                      if (!sosActive && appState === 'idle') {
                        handleSendPriyaReminder(savedPreset);
                      }
                    }, 20000);
                  }}
                >
                  <SvgClock size={17} />
                  <span>{langConfig.remindLaterLabel}</span>
                </button>
              </div>
            </div>
          ) : activeDocument ? (
            /* F2. DOCUMENT EXPLAINER RESULT CARD */
            <div className="action-card">
              <SampleDocumentArtwork
                presetId={activeDocument.presetId}
                imageDataUrl={activeDocument.imageDataUrl}
              />
              {activeDocument.loading ? (
                <div className="assistant-text-large">{langConfig.readingDocWait}</div>
              ) : activeDocument.explanation ? (
                <>
                  <div className="eyebrow-pill eyebrow-accent">
                    <SvgDoc size={15} />
                    <span>{activeDocument.explanation.title}</span>
                  </div>
                  <div className="assistant-text-large" style={{ fontSize: '21px' }}>
                    {activeDocument.explanation.summarySpoken}
                  </div>
                  {activeDocument.explanation.keyPoints.length > 0 && (
                    <ul className="doc-keypoints-list">
                      {activeDocument.explanation.keyPoints.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  )}
                  {activeDocument.explanation.extractedSchedules &&
                    activeDocument.explanation.extractedSchedules.length > 0 && (
                      <div className="doc-rx-saved-pill">
                        <SvgCheck size={15} />
                        <span>{langConfig.rxSavedNoteLabel}</span>
                      </div>
                    )}
                  {activeDocument.explanation.warning && (
                    <div className="doc-warning-pill">{activeDocument.explanation.warning}</div>
                  )}
                  <div className="confirm-buttons-stack">
                    {activeDocument.explanation.canSaveAsMedicine && (
                      <button
                        type="button"
                        className="giant-button btn-yes"
                        onClick={() => {
                          const medKey = activeDocument.explanation?.medicineKey || 'bp_tablet';
                          handleLogMedicineTrigger(
                            medKey,
                            getMedicineDisplayName(medKey, language),
                            activeDocument.explanation?.title || '',
                            null
                          );
                        }}
                      >
                        <SvgPill size={18} />
                        <span>{langConfig.logThisMedLabel}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="giant-button btn-playback"
                      onClick={() =>
                        speakAssistant(activeDocument.explanation!.summarySpoken)
                      }
                    >
                      <SvgSpeaker size={18} />
                      <span>{langConfig.readAgainBtnLabel}</span>
                    </button>
                    <button
                      type="button"
                      className="giant-button btn-secondary"
                      onClick={() => {
                        clearPromptTimers();
                        clearSnoozeTimer();
                        stopSpeaking();
                        setActiveDocument(null);
                      }}
                    >
                      {langConfig.doneBtnLabel}
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          ) : waterReminderCard ? (
            /* F5. CALM GENTLE HYDRATION REMINDER CARD (NO QUOTA COUNTER) */
            <div className="action-card">
              <div className="eyebrow-pill eyebrow-water">
                <SvgWater size={15} />
                <span>{cleanBadgeText(langConfig.waterReminderBadge)}</span>
              </div>
              <div className="assistant-text-large">{waterReminderCard.message}</div>

              <div className="confirm-buttons-stack">
                <button
                  type="button"
                  className="giant-button btn-water-primary"
                  onClick={() => handleLogWaterTrigger()}
                >
                  <SvgCheck size={18} />
                  <span>{langConfig.waterDrankBtnLabel}</span>
                </button>
                <button
                  type="button"
                  className="giant-button btn-secondary"
                  onClick={handleSnoozeWater}
                >
                  <SvgClock size={17} />
                  <span>{langConfig.waterSnoozeBtnLabel}</span>
                </button>
              </div>
            </div>
          ) : dailyRecapData ? (
            /* F4. TODAY'S SUMMARY 3-ROW DIGEST RECAP CARD */
            <div className="action-card">
              <div className="eyebrow-pill eyebrow-accent">
                <SvgDoc size={15} />
                <span>{langConfig.dailyRecapTitle}</span>
              </div>

              <div className="recap-digest-card">
                <div className="recap-digest-row">
                  <span className="recap-row-icon is-safe" aria-hidden="true">
                    <SvgPill size={17} />
                  </span>
                  <div className="recap-row-body">
                    <span className="recap-row-title">{langConfig.medicinesLabel}</span>
                    <span className="recap-row-value">
                      {dailyRecapData.medLogs.length > 0
                        ? `${dailyRecapData.medLogs.length} · ${dailyRecapData.medLogs[0].displayName}`
                        : langConfig.notYetShort}
                    </span>
                  </div>
                </div>
                <div className="recap-digest-row">
                  <span className="recap-row-icon is-water" aria-hidden="true">
                    <SvgWater size={17} />
                  </span>
                  <div className="recap-row-body">
                    <span className="recap-row-title">{langConfig.waterShortLabel}</span>
                    <span className="recap-row-value">
                      {dailyRecapData.hydration.lastDrankAt
                        ? formatClockAndAgo(dailyRecapData.hydration.lastDrankAt, language)
                        : langConfig.notYetShort}
                    </span>
                  </div>
                </div>
                <div className="recap-digest-row">
                  <span className="recap-row-icon" aria-hidden="true">
                    <SvgKey size={17} />
                  </span>
                  <div className="recap-row-body">
                    <span className="recap-row-title">{langConfig.memoriesLabel}</span>
                    <span className="recap-row-value">
                      {dailyRecapData.memories.length > 0
                        ? `${dailyRecapData.memories.length} · ${dailyRecapData.memories[0].item} (${dailyRecapData.memories[0].place})`
                        : '0'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="card-subtitle-muted" style={{ color: 'var(--ink-primary)' }}>
                {dailyRecapData.spokenText}
              </div>

              <div className="confirm-buttons-stack">
                <button
                  type="button"
                  className="giant-button btn-playback"
                  onClick={() => speakAssistant(dailyRecapData.spokenText)}
                >
                  <SvgSpeaker size={18} />
                  <span>{langConfig.readAgainBtnLabel}</span>
                </button>
                <button
                  type="button"
                  className="giant-button btn-secondary"
                  onClick={() => {
                    clearPromptTimers();
                    stopSpeaking();
                    setDailyRecapData(null);
                  }}
                >
                  {langConfig.doneBtnLabel}
                </button>
              </div>
            </div>
          ) : pendingMemory ? (
            /* EXISTING 1. CONFIRM SAVE MEMORY CARD */
            <div className="action-card">
              <div className="eyebrow-pill eyebrow-accent">
                <SvgKey size={15} />
                <span>{langConfig.pleaseConfirmLabel}</span>
              </div>
              <div className="assistant-text-large">
                {langConfig.confirmSaveTemplate(pendingMemory.item, pendingMemory.place)}
              </div>
              <input
                type="text"
                className="transcript-edit-input"
                value={pendingMemory.transcript}
                placeholder={langConfig.confirmSaveTemplate(pendingMemory.item, pendingMemory.place)}
                aria-label="Edit memory transcript"
                onChange={(e) => {
                  const nextTranscript = e.target.value;
                  setPendingMemory((prev) => {
                    if (!prev) return prev;
                    const parsed = parseMemoryItemAndPlace(
                      nextTranscript,
                      language,
                      prev.item,
                      prev.place,
                      prev.itemKey
                    );
                    return {
                      ...prev,
                      transcript: nextTranscript,
                      item: parsed.item,
                      itemKey: parsed.itemKey,
                      place: parsed.place
                    };
                  });
                }}
              />
              <div className="confirm-buttons-stack">
                <button
                  type="button"
                  className="giant-button btn-yes"
                  style={{ minHeight: '58px' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleConfirmSave();
                  }}
                >
                  <SvgCheck size={18} />
                  <span>{langConfig.yesLabel}</span>
                </button>
                <button
                  type="button"
                  className="giant-button btn-secondary"
                  style={{ minHeight: '58px' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCancelSave();
                  }}
                >
                  <SvgClose size={18} />
                  <span>{langConfig.noLabel}</span>
                </button>
              </div>
            </div>
          ) : activeRecall ? (
            /* EXISTING 2. MEMORY RECALL PLAYBACK CARD */
            <div className="action-card">
              <div className="eyebrow-pill eyebrow-accent">
                <SvgKey size={15} />
                <span>{langConfig.savedMemoryLabel}</span>
              </div>
              <div className="card-subtitle-muted">{activeRecall.item.item}</div>
              <div className="card-headline-xl">{activeRecall.item.place}</div>

              <div className="recall-meta-inset">
                <div className="recall-meta-row">
                  <SvgClock size={15} />
                  <span>{formatTime(activeRecall.item.timestamp, language)}</span>
                </div>
                {activeRecall.item.audioBlob && activeRecall.item.audioBlob.size > 0 ? (
                  <div className="recall-voice-chip">
                    <span
                      className={`mini-wave-bars ${
                        playingClipId === `mem_${activeRecall.item.id}` ? 'is-animating' : ''
                      }`}
                      aria-hidden="true"
                    >
                      <span />
                      <span />
                      <span />
                    </span>
                    <span>{langConfig.yourVoiceLabel}</span>
                  </div>
                ) : (
                  <div className="recall-demo-note">
                    {activeRecall.item.isDemo
                      ? langConfig.demoSampleNotice
                      : `${langConfig.savedNotePrefix} ${formatTime(activeRecall.item.timestamp, language)}`}
                  </div>
                )}
              </div>

              <div className="confirm-buttons-stack">
                <button
                  type="button"
                  className={`giant-button btn-playback ${
                    playingClipId === `mem_${activeRecall.item.id}` ? 'is-playing' : ''
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    const mem = activeRecall.item;
                    replayRecordVoiceInPlace(
                      `mem_${mem.id}`,
                      mem.audioBlob,
                      `${langConfig.youToldMe} ${mem.item}, ${mem.place}।`,
                      mem.language || language
                    );
                  }}
                >
                  <SvgSpeaker size={18} />
                  <span>
                    {playingClipId === `mem_${activeRecall.item.id}`
                      ? activeRecall.item.audioBlob
                        ? langConfig.playingVoiceLabel
                        : langConfig.playingNoteLabel
                      : activeRecall.item.audioBlob
                      ? langConfig.playMyVoiceAgainLabel
                      : langConfig.readSavedNoteAgainLabel}
                  </span>
                </button>
                <button
                  type="button"
                  className="giant-button btn-secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    clipPlaybackTokenRef.current += 1;
                    setPlayingClipId(null);
                    clearPromptTimers();
                    clearSnoozeTimer();
                    stopSpeaking();
                    setActiveRecall(null);
                  }}
                >
                  {langConfig.doneBackLabel}
                </button>
              </div>
            </div>
          ) : ambiguousMatches ? (
            /* EXISTING 3. AMBIGUOUS RECALL CARD */
            <div className="action-card">
              <div className="eyebrow-pill eyebrow-accent">
                <SvgKey size={15} />
                <span>{langConfig.savedMemoryLabel}</span>
              </div>
              <div className="assistant-text-large">{langConfig.whichItemQuestion}</div>
              <div className="ambiguous-list">
                {ambiguousMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="ambiguous-btn"
                    onClick={() => {
                      clearPromptTimers();
                      setAmbiguousMatches(null);
                      playRecallAudio(m);
                    }}
                  >
                    {m.item} ({m.place})
                  </button>
                ))}
              </div>
            </div>
          ) : pendingCallContact ? (
            /* EXISTING 4. CONFIRM VIDEO CALL CARD (Monogram P) */
            <div className="action-card">
              <div className="caller-monogram" aria-hidden="true">
                {pendingCallContact.name.charAt(0).toUpperCase()}
              </div>
              <div className="assistant-text-large" style={{ textAlign: 'center' }}>
                {langConfig.confirmCallTemplate(pendingCallContact.name)}
              </div>
              <div className="confirm-buttons-stack">
                <button
                  type="button"
                  className="giant-button btn-yes"
                  onClick={() => {
                    clearPromptTimers();
                    const contact = pendingCallContact;
                    setPendingCallContact(null);
                    setActiveCallContact(contact);
                    speakAssistant(langConfig.callingTemplate(contact.name));
                  }}
                >
                  <SvgCheck size={18} />
                  <span>{langConfig.yesLabel}</span>
                </button>
                <button
                  type="button"
                  className="giant-button btn-secondary"
                  onClick={() => {
                    clearPromptTimers();
                    setPendingCallContact(null);
                    speakAssistant(langConfig.cancelledReply);
                  }}
                >
                  <SvgClose size={18} />
                  <span>{langConfig.noLabel}</span>
                </button>
              </div>
            </div>
          ) : activeCallContact ? (
            /* EXISTING 5. ACTIVE CALL CARD */
            <div className="action-card">
              <div className="caller-monogram" aria-hidden="true">
                {activeCallContact.name.charAt(0).toUpperCase()}
              </div>
              <div className="assistant-text-large" style={{ textAlign: 'center' }}>
                {activeCallContact.name} ({activeCallContact.phone})
              </div>
              <p className="call-live-status">{langConfig.callActiveLabel}</p>
              <div className="confirm-buttons-stack">
                <a href={`tel:${activeCallContact.phone}`} className="giant-button btn-yes">
                  <SvgPhone size={18} />
                  <span>Tap to Open Phone Dial</span>
                </a>
                <button
                  type="button"
                  className="giant-button btn-secondary"
                  onClick={() => {
                    clearPromptTimers();
                    setActiveCallContact(null);
                    speakAssistant(langConfig.callEndedReply);
                  }}
                >
                  <SvgClose size={18} />
                  <span>{langConfig.endCallLabel}</span>
                </button>
              </div>
            </div>
          ) : activeMusic ? (
            /* EXISTING 6. BULLETPROOF YOUTUBE / DEVOTIONAL MUSIC PLAYER */
            <BhajanMusicPlayer
              track={activeMusic}
              uiLanguage={language}
              onClose={() => {
                clearPromptTimers();
                setActiveMusic(null);
                speakAssistant(langConfig.musicStoppedReply);
              }}
            />
          ) : readingMessage ? (
            /* EXISTING 7. READ MESSAGE & READ AGAIN CONFIRMATION */
            <div className="action-card">
              <div className="eyebrow-pill eyebrow-accent">
                <span>
                  {langConfig.messageFromLabel} {readingMessage.sender}
                </span>
              </div>
              <div className="assistant-text-large" style={{ fontSize: '23px' }}>
                “{readingMessage.text}”
              </div>
              <div className="read-again-question">{langConfig.readAgainQuestion}</div>
              <div className="confirm-buttons-stack">
                <button
                  type="button"
                  className="giant-button btn-yes"
                  onClick={() => {
                    clearPromptTimers();
                    setPendingReadAgain(true);
                    speakAndScheduleReprompt(
                      langConfig.messageIntroTemplate(readingMessage.sender, readingMessage.text),
                      language,
                      () => {
                        setPendingReadAgain(false);
                        setReadingMessage(null);
                      }
                    );
                  }}
                >
                  <SvgCheck size={18} />
                  <span>{langConfig.yesLabel}</span>
                </button>
                <button
                  type="button"
                  className="giant-button btn-secondary"
                  onClick={() => {
                    clearPromptTimers();
                    setReadingMessage(null);
                    setPendingReadAgain(false);
                    speakAssistant(langConfig.cancelledReply);
                  }}
                >
                  <SvgClose size={18} />
                  <span>{langConfig.noLabel}</span>
                </button>
              </div>
            </div>
          ) : showQuickActions ? (
            /* EXISTING 8. GUARDRAIL QUICK ACTIONS CARD (2 consecutive failures / rate-limit fallback) */
            <div className="action-card">
              <div className="eyebrow-pill eyebrow-warn">
                <SvgBulb size={15} />
                <span>{langConfig.quickTryLabel}</span>
              </div>
              <div className="card-subtitle-muted">{langConfig.pleaseTapOne}</div>
              <button
                type="button"
                className="quick-action-btn"
                onClick={async () => {
                  clearPromptTimers();
                  setShowQuickActions(false);
                  setConsecutiveFailures(0);
                  const result = await findMemory(langConfig.defaultKeysItem, 'keys');
                  if (result.matches.length > 0) {
                    playRecallAudio(result.matches[0]);
                  } else {
                    speakAssistant(langConfig.notFoundMemory);
                  }
                }}
              >
                <SvgKey size={18} />
                <span>{langConfig.quickKeysPrompt}</span>
              </button>
              <button
                type="button"
                className="quick-action-btn"
                onClick={() => {
                  clearPromptTimers();
                  setShowQuickActions(false);
                  setConsecutiveFailures(0);
                  void handleCheckMedicineTrigger('bp_tablet', undefined, true);
                }}
              >
                <SvgPill size={18} />
                <span>{getMedicineDisplayName('bp_tablet', language)}</span>
              </button>
              <button
                type="button"
                className="quick-action-btn"
                onClick={() => {
                  clearPromptTimers();
                  setShowQuickActions(false);
                  setConsecutiveFailures(0);
                  void runScamCheck(activeMessage);
                }}
              >
                <SvgShield size={18} />
                <span>{langConfig.quickScamPrompt}</span>
              </button>
              <button
                type="button"
                className="subtle-link-btn"
                onClick={() => {
                  setShowQuickActions(false);
                  void handleMicTap();
                }}
              >
                {langConfig.trySpeakingAgainLabel}
              </button>
            </div>
          ) : appState === 'idle' && !liveTranscript && assistantText === langConfig.greeting ? (
            /* CALM IDLE GREETING EDITORIAL TEXT */
            <div className="idle-greeting-block">
              <div className="idle-greeting-text">{assistantText}</div>
            </div>
          ) : (
            /* GENERAL ANSWER / VOICE RESPONSE CARD */
            <div className="action-card">
              <div className="assistant-text-large">
                {appState === 'listening' ? langConfig.listeningSpeakNow : assistantText}
              </div>
              {appState !== 'listening' && liveTranscript && (
                <div className="general-footer-quote">“{liveTranscript}”</div>
              )}
              {appState === 'listening' && !cloudVoiceReady && liveTranscript && (
                <div className="general-footer-quote">“{liveTranscript}”</div>
              )}
              {appState === 'idle' && assistantText && (
                <div className="confirm-buttons-stack">
                  <button
                    type="button"
                    className="giant-button btn-playback"
                    onClick={() => speakAssistant(assistantText)}
                  >
                    <SvgSpeaker size={18} />
                    <span>{langConfig.readAgainBtnLabel}</span>
                  </button>
                  <button
                    type="button"
                    className="giant-button btn-secondary"
                    onClick={() => {
                      clearPromptTimers();
                      stopSpeaking();
                      setLiveTranscript('');
                      setAssistantText(langConfig.greeting);
                    }}
                  >
                    {langConfig.doneBtnLabel}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* CONCENTRIC ACOUSTIC RING VOICE CENTERPIECE (196px stage) */}
        <div className="mic-section">
          <div className="mic-stage-anchor">
            <div className={`acoustic-stage is-${appState}`}>
            <span className="acoustic-ring-outer" aria-hidden="true" />
            <span className="acoustic-ring-inner" aria-hidden="true" />

            {appState === 'listening' && (
              <>
                <span className="acoustic-ripple-ring" aria-hidden="true" />
                <span className="acoustic-ripple-ring ring-delay" aria-hidden="true" />
              </>
            )}
            {appState === 'thinking' && (
              <svg className="acoustic-think-svg" viewBox="0 0 158 158" aria-hidden="true">
                <circle
                  cx="79"
                  cy="79"
                  r="77"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray="110 374"
                />
              </svg>
            )}
            {appState === 'speaking' && <span className="acoustic-speak-ring" aria-hidden="true" />}

            <button
              type="button"
              className={`main-mic-btn mic-${appState}`}
              onClick={handleMicTap}
              aria-label={
                appState === 'listening'
                  ? langConfig.stopLabel
                  : appState === 'speaking'
                  ? langConfig.interruptLabel
                  : langConfig.tapToSpeak
              }
            >
              {appState === 'listening' ? (
                <svg
                  className="mic-wave-svg"
                  width="42"
                  height="42"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  {[
                    { x: 5, factor: 0.7 },
                    { x: 10.5, factor: 1.0 },
                    { x: 16, factor: 0.75 }
                  ].map((bar, idx) => {
                    const h = Math.max(
                      6,
                      Math.min(18, Math.round(6 + bar.factor * 12 * (audioLevel * 1.8 + 0.25)))
                    );
                    const y = Math.round(12 - h / 2);
                    return <rect key={idx} x={bar.x} y={y} width="3" height={h} rx="1.5" />;
                  })}
                </svg>
              ) : appState === 'speaking' ? (
                <SvgSpeaker size={42} />
              ) : (
                <svg
                  width="42"
                  height="42"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="9" y="2" width="6" height="12" rx="3" fill="currentColor" />
                  <path d="M5 10a7 7 0 0 0 14 0" />
                  <line x1="12" y1="19" x2="12" y2="22" />
                </svg>
              )}
            </button>
            </div>
            <button
              type="button"
              className={`quick-type-btn ${showQuickTypeInput ? 'is-active' : ''}`}
              onClick={() => setShowQuickTypeInput((prev) => !prev)}
              aria-label="Type or dictate"
              title="Type or dictate"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2" y="5" width="20" height="14" rx="2.5" />
                <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
              </svg>
            </button>
          </div>
          <span className="mic-bottom-label">
            {appState === 'listening'
              ? langConfig.stopLabel
              : appState === 'speaking'
              ? langConfig.interruptLabel
              : appState === 'thinking'
              ? langConfig.oneMoment
              : langConfig.tapToSpeak}
          </span>
          {showQuickTypeInput && (
            <form
              className="quick-type-pill-form"
              onSubmit={(e) => {
                e.preventDefault();
                const clean = quickTypeText.trim();
                if (!clean || appState === 'listening' || appState === 'thinking') return;
                setQuickTypeText('');
                setShowQuickTypeInput(false);
                void handleVoiceInput(clean, null);
              }}
            >
              <input
                type="text"
                className="quick-type-pill-input"
                value={quickTypeText}
                onChange={(e) => setQuickTypeText(e.target.value)}
                placeholder="Speak via Wispr Flow or type in ଓଡ଼ିଆ / English..."
                aria-label="Type or dictate message"
                autoFocus
              />
              <button type="submit" className="quick-type-send-btn">
                Send
              </button>
            </form>
          )}
        </div>

        {/* HIDDEN-BY-DEFAULT COLLAPSIBLE PROMPT HINTS */}
        {appState === 'idle' && !hasAnyActiveCard && (
          <div className="hints-collapsible-wrap">
            <button
              type="button"
              className="hints-toggle-pill"
              onClick={() => setShowHintsDrawer((prev) => !prev)}
              aria-expanded={showHintsDrawer}
            >
              <SvgBulb size={15} />
              <span>{langConfig.whatCanIAskLabel}</span>
              <svg
                className={`hints-chevron ${showHintsDrawer ? 'is-open' : ''}`}
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {showHintsDrawer && (
              <div className="hints-drawer-list">
                {langConfig.hintExamples.slice(0, 3).map((hint, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="hint-prompt-card"
                    onClick={() => void handleRunHintPrompt(hint, idx)}
                  >
                    <span className="hint-prompt-icon" aria-hidden="true">
                      {idx === 0 ? (
                        <SvgKey size={17} />
                      ) : idx === 1 ? (
                        <SvgPill size={17} />
                      ) : (
                        <SvgShield size={17} />
                      )}
                    </span>
                    <span className="hint-prompt-text">“{hint}”</span>
                    <span className="hint-prompt-icon" aria-hidden="true">
                      <SvgChevronRight size={16} />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* FEATURE 3: CALM HIGH-CLARITY SOS OVERLAY */}
      {sosActive && (
        <div className="sos-overlay" role="dialog" aria-label={langConfig.sosTitle}>
          <div className="sos-card">
            <div className="sos-body">
              <div className="sos-breath-stage" aria-hidden="true">
                <div className="sos-breath-anchor">
                  <SvgHeart size={32} />
                </div>
              </div>
              <div className="eyebrow-pill eyebrow-danger">
                <SvgCheck size={14} />
                <span>{langConfig.priyaNotifiedLabel}</span>
              </div>
              <h2 className="sos-title-main">{langConfig.sosTitle}</h2>
              <p className="sos-reassurance-text">{langConfig.sosReassurance}</p>
              {sosCallBanner && <div className="sos-call-banner">{sosCallBanner}</div>}

              <div className="confirm-buttons-stack">
                <a
                  href={`tel:${DEMO_CONTACTS[0].phone}`}
                  className="giant-button btn-no"
                  style={{ minHeight: '60px' }}
                  onClick={() => {
                    setSosCallBanner(
                      `${DEMO_CONTACTS[0].name} (${DEMO_CONTACTS[0].phone}) — ${langConfig.callingTemplate(
                        DEMO_CONTACTS[0].name
                      )}`
                    );
                  }}
                >
                  <SvgPhone size={20} />
                  <span>{langConfig.callPriyaNowLabel}</span>
                </a>
                <a
                  href="tel:108"
                  className="giant-button btn-outline-danger"
                  style={{ minHeight: '58px' }}
                  onClick={() => {
                    setSosCallBanner(`108 — ${langConfig.call108Label}`);
                  }}
                >
                  <SvgAlert size={20} />
                  <span>{langConfig.call108Label}</span>
                </a>
                <button
                  type="button"
                  className="giant-button btn-secondary"
                  style={{ minHeight: '54px' }}
                  onClick={() => {
                    clearPromptTimers();
                    clearSnoozeTimer();
                    stopSpeaking();
                    setSosActive(false);
                    setSosCallBanner(null);
                    pushFamilyAlert({
                      id: 'alert_sos_ok_' + Date.now(),
                      timestamp: new Date().toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      }),
                      severity: 'MED_TAKEN',
                      messagePreview: langConfig.cancelSosLabel,
                      note: 'Maa marked herself okay'
                    });
                    speakAssistant(langConfig.sosCancelledReply);
                  }}
                >
                  <SvgCheck size={18} />
                  <span>{langConfig.cancelSosLabel}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PROACTIVE ZERO-RECALL VOICE CHECK-IN OVERLAY */}
      {proactiveCheckIn && !sosActive && (
        <div
          className="proactive-overlay"
          role="dialog"
          aria-label={proactiveCheckIn.eyebrow}
          onClick={() => {
            clearPromptTimers();
            stopSpeaking();
            setProactiveCheckIn(null);
            startListeningSession();
          }}
        >
          <div className="proactive-card" onClick={(e) => e.stopPropagation()}>
            <div className="proactive-breath-stage" aria-hidden="true">
              <span className="proactive-breath-ring" />
              <span className="proactive-breath-core">
                <SvgPhone size={24} />
              </span>
            </div>

            <div className="eyebrow-pill eyebrow-accent" style={{ alignSelf: 'center' }}>
              <span>{proactiveCheckIn.eyebrow}</span>
            </div>

            <p className="proactive-prompt-serif">{proactiveCheckIn.promptText}</p>

            <div className="confirm-buttons-stack">
              <button
                type="button"
                className="giant-button btn-primary proactive-btn-reply"
                onClick={() => {
                  clearPromptTimers();
                  stopSpeaking();
                  setProactiveCheckIn(null);
                  startListeningSession();
                }}
              >
                <span>
                  {language === 'hi-IN'
                    ? 'बोलकर जवाब दें'
                    : language === 'or-IN'
                    ? 'କହିକି ଉତ୍ତର ଦିଅନ୍ତୁ'
                    : language === 'te-IN'
                    ? 'మాట్లాడి సమాధానం చెప్పండి'
                    : language === 'ml-IN'
                    ? 'സംസാരിച്ച് മറുപടി പറയൂ'
                    : language === 'ta-IN'
                    ? 'பேசி பதிலளிக்கவும்'
                    : language === 'bn-IN'
                    ? 'কথা বলে উত্তর দিন'
                    : language === 'mr-IN'
                    ? 'बोलून उत्तर द्या'
                    : 'Tap to Reply by Voice'}
                </span>
              </button>

              <button
                type="button"
                className="giant-button btn-secondary proactive-btn-okay"
                onClick={() => {
                  clearPromptTimers();
                  stopSpeaking();
                  playSuccessChime();
                  pushFamilyAlert({
                    id: 'alert_checkin_' + Date.now(),
                    timestamp: new Date().toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    }),
                    severity: 'MED_TAKEN',
                    messagePreview: proactiveCheckIn.eyebrow,
                    note: 'Maa responded to your gentle check-in • All okay'
                  });
                  setProactiveCheckIn(null);
                }}
              >
                <SvgCheck size={18} />
                <span>
                  {language === 'hi-IN'
                    ? '✓ ठीक है / मैं ठीक हूँ'
                    : language === 'or-IN'
                    ? '✓ ହୋଇଗଲା / ମୁଁ ଠିକ୍ ଅଛି'
                    : language === 'te-IN'
                    ? '✓ సరే / నేను బాగున్నాను'
                    : language === 'ml-IN'
                    ? '✓ ശരി / എനിക്ക് സുഖമാണ്'
                    : language === 'ta-IN'
                    ? '✓ சரி / நான் நலமாக இருக்கிறேன்'
                    : language === 'bn-IN'
                    ? '✓ ঠিক আছে / আমি ভালো আছি'
                    : language === 'mr-IN'
                    ? '✓ झाले / मी ठीक आहे'
                    : "✓ Done / I'm Okay"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOTHER-TONGUE SCAM SHIELD CLEAN CARD MODAL OVERLAY */}
      {scamResult && (
        <div className="scam-overlay" role="dialog" aria-label={langConfig.scamDetectedTitle}>
          <div className="scam-modal-card">
            <div
              className={`scam-modal-header verdict-${scamResult.verdict.toLowerCase()}`}
            >
              <SvgShield size={28} />
              <h2 className="scam-title">
                {scamResult.verdict === 'SCAM'
                  ? langConfig.scamDetectedTitle
                  : scamResult.verdict === 'SUSPICIOUS'
                  ? langConfig.suspiciousTitle
                  : langConfig.safeTitle}
              </h2>
              {scamResult.scamType && (
                <div className="scam-type-badge">
                  {scamResult.scamType}
                  {typeof scamResult.riskScore === 'number' && scamResult.verdict !== 'SAFE'
                    ? ` · ${scamResult.riskScore}%`
                    : ''}
                </div>
              )}
            </div>
            <div className="scam-modal-body">
              {scamResult.redFlags && scamResult.redFlags.length > 0 && (
                <div className="scam-flags-list">
                  {scamResult.redFlags.map((flag, i) => (
                    <span key={i} className="scam-flag-pill">
                      <SvgAlert size={14} />
                      <span>{flag}</span>
                    </span>
                  ))}
                </div>
              )}
              <p className="scam-spoken-copy">{scamResult.spokenReply}</p>
              <p className="scam-reason">
                <strong>{langConfig.whyLabel}</strong> {scamResult.reason}
              </p>
              <div className="scam-quote-box">
                <span className="scam-quote-sender">
                  {langConfig.senderLabel} {scamResult.message.sender}
                </span>
                <span>“{scamResult.message.text}”</span>
              </div>
              {scamResult.verdict !== 'SAFE' && (
                <div className="scam-priya-row">
                  <SvgCheck size={15} />
                  <span>{langConfig.alertSentPriyaNote}</span>
                </div>
              )}
              <button
                type="button"
                className="btn-dismiss-scam"
                onClick={() => {
                  clearPromptTimers();
                  clearSnoozeTimer();
                  stopSpeaking();
                  setScamResult(null);
                }}
              >
                {langConfig.doneBackLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DOCKED BOTTOM 3-TAB BAR */}
      <nav className="bottom-dock" aria-label="Caregiver and sample drawers">
        <button
          type="button"
          className={`dock-tab-btn ${showPriyaDrawer ? 'tab-active' : ''}`}
          onClick={() => {
            clearPromptTimers();
            const next = !showPriyaDrawer;
            setShowPriyaDrawer(next);
            setShowInboxDrawer(false);
            setShowDocsDrawer(false);
            if (next) {
              setUnreadAlerts(0);
              setHasUrgentUnread(false);
            }
          }}
        >
          <span className="dock-icon-wrap">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="6" y="2" width="12" height="20" rx="3" />
              <line x1="12" y1="18" x2="12.01" y2="18" />
            </svg>
            {unreadAlerts > 0 && (
              <span
                className={`dock-unread-badge ${
                  hasUrgentUnread && !showPriyaDrawer ? 'is-urgent' : ''
                }`}
              >
                {unreadAlerts}
              </span>
            )}
          </span>
          <span>Priya's Phone</span>
        </button>

        <button
          type="button"
          className={`dock-tab-btn ${showInboxDrawer ? 'tab-active' : ''}`}
          onClick={() => {
            clearPromptTimers();
            setShowInboxDrawer((p) => !p);
            setShowPriyaDrawer(false);
            setShowDocsDrawer(false);
          }}
        >
          <span className="dock-icon-wrap">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </span>
          <span>Test Inbox</span>
        </button>

        <button
          type="button"
          className={`dock-tab-btn ${showDocsDrawer ? 'tab-active' : ''}`}
          onClick={() => {
            clearPromptTimers();
            setShowDocsDrawer((p) => !p);
            setShowPriyaDrawer(false);
            setShowInboxDrawer(false);
          }}
        >
          <span className="dock-icon-wrap">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="8" y1="13" x2="16" y2="13" />
              <line x1="8" y1="17" x2="13" y2="17" />
            </svg>
          </span>
          <span>Demo Docs</span>
        </button>
      </nav>

      {/* COLLAPSIBLE BOTTOM DRAWERS */}
      <CaregiverDrawers
        language={language}
        showPriyaDrawer={showPriyaDrawer}
        showInboxDrawer={showInboxDrawer}
        showDocsDrawer={showDocsDrawer}
        closeAllDrawers={closeAllDrawers}
        familyAlerts={familyAlerts}
        todayMedLogs={todayMedLogs}
        playingClipId={playingClipId}
        onPlayMedAudio={(dose) => {
          replayRecordVoiceInPlace(
            `priya_${dose.id}`,
            dose.audioBlob,
            `${dose.displayName} (${formatClockAndAgo(dose.takenAt, dose.language || language)})`,
            dose.language || language
          );
        }}
        onSendPriyaReminder={handleSendPriyaReminder}
        onSendCustomReminder={handleSendCustomPriyaReminder}
        activeMessage={activeMessage}
        onSelectInboxMessage={(msg) => {
          clearPromptTimers();
          setActiveMessage(msg);
          setShowInboxDrawer(false);
          speakAssistant(langConfig.selectedMessagePrompt);
        }}
        onSelectDocPreset={handleExplainPreset}
        onUploadDocumentFile={handleUploadDocumentFile}
        hydrationSettings={hydrationSettings}
        todayHydration={todayHydration}
        onUpdateHydrationSettings={handleUpdateHydrationSettings}
        onSendWaterReminderNow={() => {
          void triggerWaterReminderCard(true);
        }}
        onTriggerProactiveCheckIn={handleTriggerProactiveCheckIn}
        onSignOut={handleSignOut}
        takePhotoLabel={langConfig.takePhotoLabel}
        showDocTitle={langConfig.showDocTitle}
      />

      {/* FIRST-LAUNCH & SETTINGS 8-LANGUAGE PICKER MODAL */}
      {showLanguageOverlay && (
        <div className="overlay-backdrop">
          <div className="language-overlay-card">
            <h2 className="overlay-title">Tarang — Choose your language</h2>
            <div className="language-grid">
              {(Object.keys(LANGUAGES) as LanguageCode[]).map((code) => {
                const item = LANGUAGES[code];
                return (
                  <button
                    key={code}
                    className={`lang-grid-btn ${code === language ? 'lang-grid-selected' : ''}`}
                    onClick={() => handleSelectLanguage(code)}
                  >
                    <span>{item.nativeName}</span>
                    <span className="lang-grid-sub">{item.englishName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
        </div>
      )}
    </div>
  );
};

export default App;
