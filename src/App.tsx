import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  AppState,
  ClassificationResult,
  CloudContextPayload,
  Contact,
  ConversationTurn,
  DebugInfo,
  DocumentExplanation,
  DocumentPresetId,
  FamilyAlert,
  InboxMessage,
  LanguageCode,
  MedicineDoseLog,
  MedicineKey,
  MemoryItem,
  SmritiPrefs,
  SpeechRatePref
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
  isAudioCaptureSupported,
  isSpeechRecognitionSupported,
  listen,
  playUserVoiceClip,
  speak,
  speakAndPlayClip,
  stopSpeaking
} from './lib/voice';
import {
  clearAllMemories,
  clearMedicineLogs,
  findMemory,
  getAllMemories,
  getLastMedicineDose,
  getMedicineDisplayName,
  getRecentMedicineDose,
  getTodayMedicineLogs,
  getTodayMemories,
  logMedicineDose,
  saveMemory,
  seedDemoMedicineLogs,
  seedDemoMemories
} from './lib/memoryDb';
import {
  checkScam,
  checkServerHealth,
  classifyIntent,
  explainDocument,
  transcribeAndClassify
} from './lib/api';
import { playAlertChime, playSuccessChime } from './lib/earcons';
import { SampleDocumentArtwork } from './components/SampleDocumentArtwork';
import { CaregiverDrawers } from './components/CaregiverDrawers';

const LANGUAGE_STORAGE_KEY = 'smriti_language';
const PREFS_STORAGE_KEY = 'smriti_prefs';

function getBhajanForLanguage(lang: LanguageCode): Bhajan {
  switch (lang) {
    case 'or-IN':
      return CURATED_BHAJANS[3];
    case 'ml-IN':
      return CURATED_BHAJANS[4];
    case 'ta-IN':
    case 'te-IN':
      return CURATED_BHAJANS[2];
    default:
      return CURATED_BHAJANS[0];
  }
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

function formatClockAndAgo(ts: number): string {
  const timeStr = new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const diffMins = Math.max(1, Math.round((Date.now() - ts) / 60000));
  if (diffMins < 60) {
    return `${timeStr} (${diffMins}m ago)`;
  }
  const diffHours = Math.round(diffMins / 60);
  return `${timeStr} (${diffHours}h ago)`;
}

function formatTime(ts: number): string {
  const diffHours = (Date.now() - ts) / (1000 * 3600);
  if (diffHours < 1) return 'Just now';
  if (diffHours < 6) return `${Math.round(diffHours)} hours ago`;
  return new Date(ts).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export const App: React.FC = () => {
  const initialPrefs = loadSavedPrefs();

  const [language, setLanguage] = useState<LanguageCode>('hi-IN');
  const [showLanguageOverlay, setShowLanguageOverlay] = useState<boolean>(false);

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
  } | null>(null);

  const [priyaReminder, setPriyaReminder] = useState<{
    preset: CaregiverReminderPreset;
    text: string;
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
  } | null>(null);

  // Hands-Free Existing Action States
  const [activeMusic, setActiveMusic] = useState<Bhajan | null>(null);
  const [pendingCallContact, setPendingCallContact] = useState<Contact | null>(null);
  const [activeCallContact, setActiveCallContact] = useState<Contact | null>(null);
  const [readingMessage, setReadingMessage] = useState<InboxMessage | null>(null);
  const [pendingReadAgain, setPendingReadAgain] = useState<boolean>(false);

  // Scam Result Full-Screen Overlay
  const [scamResult, setScamResult] = useState<{
    verdict: 'SCAM' | 'SUSPICIOUS' | 'SAFE';
    reason: string;
    spokenReply: string;
    message: InboxMessage;
  } | null>(null);

  // Guardrail: Consecutive Failures & Quick Actions
  const [consecutiveFailures, setConsecutiveFailures] = useState<number>(0);
  const [showQuickActions, setShowQuickActions] = useState<boolean>(false);

  // Timers
  const silenceTimerRef = useRef<any>(null);
  const activePromptIdRef = useRef<number>(0);
  const snoozeTimerRef = useRef<any>(null);

  // Inbox, Alerts & DB Counts
  const [activeMessage, setActiveMessage] = useState<InboxMessage>(DEMO_INBOX[0]);
  const [familyAlerts, setFamilyAlerts] = useState<FamilyAlert[]>([]);
  const [unreadAlerts, setUnreadAlerts] = useState<number>(0);
  const [hasUrgentUnread, setHasUrgentUnread] = useState<boolean>(false);
  const [memoriesCount, setMemoriesCount] = useState<number>(0);
  const [todayMedLogs, setTodayMedLogs] = useState<MedicineDoseLog[]>([]);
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
    speechRate: initialPrefs.speechRate,
    largeText: initialPrefs.largeText,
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
      const trimmed = next.slice(-4);
      recentHistoryRef.current = trimmed;
      return trimmed;
    });
  }, []);

  const buildCloudContext = useCallback(async (): Promise<CloudContextPayload> => {
    const [allMems, todayMeds] = await Promise.all([getAllMemories(), getTodayMedicineLogs()]);
    return {
      localTime: new Date().toLocaleString([], {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      }),
      savedMemories: allMems.slice(0, 20).map((m) => ({
        id: m.id,
        item: m.item,
        place: m.place,
        transcript: m.transcript,
        timeAgo: formatTime(m.timestamp)
      })),
      todayMedicines: todayMeds.map((d) => ({
        medicineKey: d.medicineKey,
        displayName: d.displayName,
        takenAtLabel: formatClockAndAgo(d.takenAt)
      })),
      recentHistory: recentHistoryRef.current
    };
  }, []);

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
      const [items, medLogs] = await Promise.all([getAllMemories(), getTodayMedicineLogs()]);
      setMemoriesCount(items.length);
      setTodayMedLogs(medLogs);
      setDebugInfo((prev) => ({ ...prev, medLogsCount: medLogs.length }));
    } catch {
      setMemoriesCount(0);
      setTodayMedLogs([]);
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

  const clearAllActiveCards = useCallback(() => {
    setPendingMemory(null);
    setActiveRecall(null);
    setAmbiguousMatches(null);
    setPendingMedicine(null);
    setDoubleDoseWarning(null);
    setCheckMedicineResult(null);
    setPriyaReminder(null);
    setActiveDocument(null);
    setDailyRecapData(null);
    setActiveMusic(null);
    setPendingCallContact(null);
    setActiveCallContact(null);
    setReadingMessage(null);
    setPendingReadAgain(false);
    setShowQuickActions(false);
  }, []);

  useEffect(() => {
    return () => {
      clearPromptTimers();
      clearSnoozeTimer();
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
          () => setAppState('speaking'),
          () => {
            setAppState('idle');
            setDebugInfo((prev) => ({
              ...prev,
              ttsEngine: getActiveTtsEngine(),
              ttsCache: getLastTtsCache(),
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

  useEffect(() => {
    const savedLang = localStorage.getItem(LANGUAGE_STORAGE_KEY) as LanguageCode | null;
    if (savedLang && LANGUAGES[savedLang]) {
      setLanguage(savedLang);
      setShowLanguageOverlay(false);
      setAssistantText(LANGUAGES[savedLang].greeting);
    } else {
      setShowLanguageOverlay(true);
      setAssistantText('Choose your language to start Smriti.');
    }

    checkServerHealth().then((health) => {
      const ready = Boolean(health.geminiConfigured || health.sarvamConfigured);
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
        lastError: health.lastError || '',
        lastEvent: `Health ok (Gemini:${health.geminiConfigured}, Sarvam:${health.sarvamConfigured})`
      }));
    });

    refreshCounts();
  }, [refreshCounts]);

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
        `${langConfig.youToldMe} ${dose.displayName}, ${formatClockAndAgo(dose.takenAt)}।`;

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
      clearAllActiveCards();
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate([250, 120, 250, 120, 400]);
        } catch {
          // Ignore
        }
      }
      playAlertChime();
      const timeDesc = formatClockAndAgo(recentDose.takenAt);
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
    clearAllActiveCards();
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

  // Feature 1: Check Medicine Today
  const handleCheckMedicineTrigger = async (medicineKey: MedicineKey, displayNameInput?: string) => {
    clearPromptTimers();
    clearAllActiveCards();
    const displayName = displayNameInput || getMedicineDisplayName(medicineKey, language);
    const recentDose = await getRecentMedicineDose(medicineKey, 6);
    const dose = recentDose || (await getLastMedicineDose(medicineKey));

    setCheckMedicineResult({ medicineKey, displayName, dose });
    setConsecutiveFailures(0);

    if (dose) {
      const timeDesc = formatClockAndAgo(dose.takenAt);
      const isWithin6Hours = Date.now() - dose.takenAt <= 6 * 3600 * 1000;
      const replyMsg = isWithin6Hours
        ? langConfig.alreadyTookDoNotRepeatTemplate(dose.displayName, timeDesc)
        : `${langConfig.alreadyTakenTitle}: ${dose.displayName} (${timeDesc})`;
      setAssistantText(replyMsg);
      playMedicineDoseAudio(dose, replyMsg);
    } else {
      speakAssistant(langConfig.notTakenReminderTemplate(displayName));
    }
  };

  // Feature 1B: Send Gentle Voice Reminder from Priya's Drawer
  const handleSendPriyaReminder = (preset: CaregiverReminderPreset) => {
    clearPromptTimers();
    clearSnoozeTimer();
    closeAllDrawers();
    clearAllActiveCards();
    playAlertChime();

    const text = preset.messages[language] || preset.messages['hi-IN'];
    setPriyaReminder({ preset, text });
    speakAssistant(text);
  };

  // Feature 2: Document Explainer Helpers
  const handleExplainPreset = async (presetId: DocumentPresetId) => {
    clearPromptTimers();
    clearSnoozeTimer();
    closeAllDrawers();
    clearAllActiveCards();
    setAppState('thinking');
    setActiveDocument({ presetId, explanation: null, loading: true });

    const exp = await explainDocument({ presetId, language });
    setActiveDocument({ presetId, explanation: exp, loading: false });
    speakAssistant(exp.summarySpoken);
  };

  const handleUploadDocumentFile = (file: File) => {
    clearPromptTimers();
    clearSnoozeTimer();
    closeAllDrawers();
    clearAllActiveCards();
    setAppState('thinking');

    const reader = new FileReader();
    reader.onloadend = async () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(',')[1] || '';
      setActiveDocument({ imageDataUrl: dataUrl, explanation: null, loading: true });

      const exp = await explainDocument({
        imageBase64: base64,
        mimeType: file.type || 'image/jpeg',
        language
      });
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
    clearAllActiveCards();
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
    clearAllActiveCards();
    const [mems, meds] = await Promise.all([getTodayMemories(), getTodayMedicineLogs()]);
    setDailyRecapData({ memories: mems, medLogs: meds });

    if (mems.length === 0 && meds.length === 0) {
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
            .map((d) => `${d.displayName} (${formatClockAndAgo(d.takenAt)})`)
            .join(', ')
        : '0';
    speakAssistant(langConfig.dailyRecapTemplate(memSummary, medSummary));
  };

  const closeAllDrawers = () => {
    setShowPriyaDrawer(false);
    setShowInboxDrawer(false);
    setShowDocsDrawer(false);
  };

  const handleSelectLanguage = (langCode: LanguageCode) => {
    clearPromptTimers();
    clearSnoozeTimer();
    stopSpeaking();
    if (activeVoiceSessionRef.current) {
      activeVoiceSessionRef.current.stop(true);
    }

    setLanguage(langCode);
    localStorage.setItem(LANGUAGE_STORAGE_KEY, langCode);
    setRecentHistory([]);
    recentHistoryRef.current = [];
    setShowLanguageOverlay(false);
    setMicNotice(null);

    if (!cloudVoiceReady && !isSpeechRecognitionSupported()) {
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

  const handleLoadDemoData = async () => {
    clearPromptTimers();
    try {
      const localizedMems = getLocalizedDemoMemories(language);
      await seedDemoMemories(localizedMems);
      await seedDemoMedicineLogs(language);
      await refreshCounts();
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
      const saved = await saveMemory({
        itemKey: pendingMemory.itemKey,
        item: pendingMemory.item,
        place: pendingMemory.place,
        transcript: pendingMemory.transcript,
        audioBlob: pendingMemory.capturedAudioBlob,
        language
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
    clearAllActiveCards();
    setAppState('thinking');
    setAssistantText(langConfig.checkingMessageText);

    const result = await checkScam(msg, language);

    setScamResult({
      verdict: result.verdict,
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

  const triggerFailureGuardrail = (replyOverride?: string, errNote?: string) => {
    setAppState('idle');
    const nextFailures = consecutiveFailures + 1;
    setConsecutiveFailures(nextFailures);
    if (errNote) {
      setDebugInfo((prev) => ({ ...prev, lastError: errNote }));
    }

    if (nextFailures >= 2) {
      setShowQuickActions(true);
      speakAssistant(langConfig.pleaseTapOne);
    } else {
      speakAssistant(replyOverride || langConfig.couldNotHear);
    }
  };

  const handleVoiceInput = async (browserTranscript: string, audioBlob: Blob | null) => {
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
      : null;

    let finalTranscript = browserTranscript;
    let classificationResult: ClassificationResult | null = null;
    const cloudContext = await buildCloudContext();

    if (cloudVoiceReady && audioBlob) {
      setAssistantText(langConfig.oneMoment);
      const cloudResult = await transcribeAndClassify(
        audioBlob,
        language,
        pendingContext,
        cloudContext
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

    if (!classificationResult || (classificationResult.error && !cloudVoiceReady)) {
      if (!browserTranscript.trim()) {
        triggerFailureGuardrail(
          langConfig.couldNotHear,
          classificationResult?.serverError || classificationResult?.error
        );
        return;
      }

      setLiveTranscript(browserTranscript);
      classificationResult = await classifyIntent(
        browserTranscript,
        language,
        Boolean(pendingMemory || pendingMedicine || pendingCallContact || pendingReadAgain),
        cloudContext
      );
      finalTranscript = browserTranscript;
    } else {
      if (classificationResult.error) {
        triggerFailureGuardrail(
          langConfig.couldNotHear,
          classificationResult.serverError || classificationResult.error
        );
        return;
      }
      setLiveTranscript(finalTranscript || classificationResult.reply || '');
    }

    setDebugInfo((prev) => ({
      ...prev,
      rawTranscript: finalTranscript || browserTranscript || '(audio only)',
      intent: classificationResult!.intent,
      slots: (classificationResult!.slots || {}) as Record<string, unknown>,
      confidence: classificationResult!.confidence,
      language: classificationResult!.language || language,
      engine: classificationResult!.engine,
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

    // 5. Intent Routing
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
          classificationResult.slots.medicineName || classificationResult.slots.item
        );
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
        clearAllActiveCards();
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
        clearAllActiveCards();
        const matchedId = classificationResult.slots.matchedMemoryId;
        if (matchedId) {
          const allMems = await getAllMemories();
          const exactRecord = allMems.find((m) => m.id === matchedId);
          if (exactRecord) {
            playRecallAudio(exactRecord);
            appendTurn(finalTranscript, `${exactRecord.item}: ${exactRecord.place}`);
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

        if (result.matches.length === 1 || (result.exact && result.matches.length > 0)) {
          playRecallAudio(result.matches[0]);
          appendTurn(finalTranscript, `${result.matches[0].item}: ${result.matches[0].place}`);
        } else if (result.matches.length > 1) {
          setAmbiguousMatches(result.matches);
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
        clearAllActiveCards();
        const replyText = classificationResult.reply || langConfig.greeting;
        speakAssistant(replyText);
        appendTurn(finalTranscript, replyText);
        setConsecutiveFailures(0);
        break;
      }

      case 'read_message': {
        clearAllActiveCards();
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
        clearAllActiveCards();
        const contact = DEMO_CONTACTS[0];
        setPendingCallContact(contact);
        const callAsk = langConfig.confirmCallTemplate(contact.name);
        setConsecutiveFailures(0);
        speakAndScheduleReprompt(callAsk, language, () => setPendingCallContact(null));
        break;
      }

      case 'play_music': {
        clearAllActiveCards();
        const bhajan = getBhajanForLanguage(language);
        setActiveMusic(bhajan);
        speakAssistant(langConfig.playingBhajanTemplate(bhajan.title, bhajan.artist));
        setConsecutiveFailures(0);
        break;
      }

      default: {
        triggerFailureGuardrail(classificationResult.reply || langConfig.didNotUnderstand);
        break;
      }
    }
  };

  const startListeningSession = () => {
    clipPlaybackTokenRef.current += 1;
    setPlayingClipId(null);
    stopSpeaking();
    clearPromptTimers();
    clearSnoozeTimer();
    setLiveTranscript('');
    setMicNotice(null);
    setAppState('listening');

    const session = listen({
      language,
      cloudVoiceReady,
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
          cloudVoiceReady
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

      handleVoiceInput(res.transcript, res.audioBlob);
    });
  };

  const handleMicTap = () => {
    clearPromptTimers();
    clearSnoozeTimer();

    if (appState === 'speaking') {
      stopSpeaking();
      startListeningSession();
      return;
    }

    if (appState === 'listening') {
      activeVoiceSessionRef.current?.stop(false);
      return;
    }

    if (appState === 'idle') {
      startListeningSession();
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
      pendingCallContact ||
      activeCallContact ||
      activeMusic ||
      readingMessage ||
      showQuickActions
  );

  return (
    <div className={`smriti-shell ${largeText ? 'ultra-large' : ''}`}>
      {/* TOP HEADER */}
      <header className="top-bar">
        <div
          className="brand-wrapper"
          onClick={handleBrandClick}
          title="Triple-tap to toggle system inspector"
        >
          <span className="brand-dot" />
          <h1 className="brand-title">Smriti</h1>
        </div>
        <div className="top-actions">
          <button
            className="demo-data-btn"
            onClick={handleLoadDemoData}
            aria-label="Load Demo Data"
          >
            Demo Data
          </button>
          <button
            className="lang-pill-btn"
            onClick={() => {
              clearPromptTimers();
              clearSnoozeTimer();
              stopSpeaking();
              activeVoiceSessionRef.current?.stop(true);
              setShowLanguageOverlay(true);
            }}
            aria-label="Switch Language"
          >
            <span>{langConfig.shortLabel}</span>
            <span style={{ fontSize: '12px' }}>▾</span>
          </button>
        </div>
      </header>

      {/* NOTICES */}
      {demoNotice && <div className="info-banner">{demoNotice}</div>}
      {micNotice && <div className="info-banner">{micNotice}</div>}
      {browserSupportError && <div className="alert-banner">{browserSupportError}</div>}

      {/* TRIPLE-TAP HIDDEN DEBUG INSPECTOR */}
      {showDebug && (
        <div className="debug-panel">
          <div className="debug-title">⚙️ Smriti System Inspector (Triple-Tap Active)</div>
          <div className="debug-row">
            <strong>STT Engine:</strong> {debugInfo.sttEngine}
          </div>
          <div className="debug-row">
            <strong>TTS Engine:</strong> {getActiveTtsEngine() || debugInfo.ttsEngine} |{' '}
            <strong>TTS Cache:</strong> {getLastTtsCache() || debugInfo.ttsCache}
          </div>
          <div className="debug-row">
            <strong>Speech Rate:</strong> {speechRate.toUpperCase()} |{' '}
            <strong>Large Text:</strong> {largeText ? 'ON' : 'OFF'}
          </div>
          <div className="debug-row">
            <strong>Intent:</strong> {debugInfo.intent} ({Math.round(debugInfo.confidence * 100)}%)
          </div>
          <div className="debug-row">
            <strong>Slots:</strong> {JSON.stringify(debugInfo.slots)}
          </div>
          <div className="debug-row">
            <strong>Raw Transcript:</strong> {debugInfo.rawTranscript || '(none)'}
          </div>
          <div className="debug-row">
            <strong>API Keys:</strong> Gemini: {geminiConfigured ? 'Configured ✓' : 'Not set'} |
            Sarvam: {sarvamConfigured ? 'Configured ✓' : 'Not set'} (Model: {serverModel})
          </div>
          <div className="debug-row">
            <strong>Saved Memories:</strong> {memoriesCount} |{' '}
            <strong>Today's Med Logs:</strong> {todayMedLogs.length}
          </div>
          <div className="debug-row">
            <strong>Recorded Clip:</strong>{' '}
            {debugInfo.lastAudioClip
              ? `hasAudio: ${debugInfo.lastAudioClip.hasAudio}, bytes: ${debugInfo.lastAudioClip.bytes}`
              : 'none'}
          </div>
          <div className="debug-row">
            <strong>Last Server Error:</strong>{' '}
            {getLastTtsError() || debugInfo.lastError || '(none)'}
          </div>
          <div className="debug-row">
            <strong>Last Event:</strong> {debugInfo.lastEvent}
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
            <button
              className="debug-clear-btn"
              style={{ marginTop: 0 }}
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
              className="debug-clear-btn"
              style={{ marginTop: 0, backgroundColor: '#111827' }}
              onClick={async () => {
                await clearAllMemories();
                await clearMedicineLogs();
                setFamilyAlerts([]);
                setRecentHistory([]);
                recentHistoryRef.current = [];
                setUnreadAlerts(0);
                setHasUrgentUnread(false);
                setSpeechRate('normal');
                setLargeText(false);
                clearAllActiveCards();
                await refreshCounts();
                setDebugInfo((p) => ({ ...p, lastEvent: 'All Smriti data reset' }));
              }}
            >
              Reset All Data
            </button>
          </div>
        </div>
      )}

      {/* CENTER STAGE */}
      <main className="main-stage">
        <div className="status-row">
          <span className={`status-pill status-${appState}`}>
            <span className="status-indicator-dot" />
            {appState === 'idle' && langConfig.readyLabel}
            {appState === 'listening' && langConfig.listening}
            {appState === 'thinking' && langConfig.oneMoment}
            {appState === 'speaking' && langConfig.speakingLabel}
          </span>
          {speechRate === 'slow' && (
            <button
              className="a11y-badge-btn"
              onClick={() => setSpeechRate('normal')}
              title="Tap to return speech speed to normal"
            >
              🐢 Slow Voice ✕
            </button>
          )}
          {largeText && (
            <button
              className="a11y-badge-btn"
              onClick={() => setLargeText(false)}
              title="Tap to return text size to normal"
            >
              Aa Big Text ✕
            </button>
          )}
        </div>

        {/* PRIORITY FEATURE CARDS */}

        {/* F1-A. DOUBLE-DOSE WARNING CARD */}
        {doubleDoseWarning ? (
          <div className="action-card card-double-dose">
            <div className="double-dose-badge">⚠️ {langConfig.doubleDoseTitle}</div>
            <div className="assistant-text-large" style={{ color: '#991B1B' }}>
              {doubleDoseWarning.displayName}
            </div>
            <div className="med-earlier-pill">{doubleDoseWarning.timeDesc}</div>
            <p className="double-dose-subtext">
              {langConfig.doubleDoseWarningTemplate(
                doubleDoseWarning.displayName,
                doubleDoseWarning.timeDesc
              )}
            </p>
            {!doubleDoseWarning.earlierDose.audioBlob && (
              <div className="recall-item-time">
                Demo sample (record your own voice to hear playback)
              </div>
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
              {playingClipId === `dd_${doubleDoseWarning.earlierDose.id}`
                ? doubleDoseWarning.earlierDose.audioBlob
                  ? '🔊 Playing your voice...'
                  : '🔊 Playing note...'
                : doubleDoseWarning.earlierDose.audioBlob
                ? `🔊 ${langConfig.playEarlierVoiceLabel}`
                : '🔊 Read Saved Note Again'}
            </button>
            <button
              type="button"
              className="giant-button btn-yes"
              onClick={(e) => {
                e.stopPropagation();
                clipPlaybackTokenRef.current += 1;
                setPlayingClipId(null);
                clearPromptTimers();
                stopSpeaking();
                setDoubleDoseWarning(null);
                speakAssistant(langConfig.cancelledReply);
              }}
            >
              ✓ {langConfig.doubleDoseRejectLabel}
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
        ) : pendingMedicine ? (
          /* F1-B. CONFIRM SAFE MEDICINE LOG */
          <div className="action-card">
            <div className="assistant-text-large">
              {langConfig.confirmMedTemplate(pendingMedicine.displayName)}
            </div>
            <div className="confirm-buttons-row">
              <button
                type="button"
                className="giant-button btn-yes"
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
                ✓ {langConfig.yesLabel}
              </button>
              <button
                type="button"
                className="giant-button btn-no"
                onClick={(e) => {
                  e.stopPropagation();
                  clearPromptTimers();
                  setPendingMedicine(null);
                  speakAssistant(langConfig.cancelledReply);
                }}
              >
                ✕ {langConfig.noLabel}
              </button>
            </div>
          </div>
        ) : checkMedicineResult ? (
          /* F1-C. CHECK MEDICINE STATUS CARD */
          <div
            className={`action-card ${
              checkMedicineResult.dose ? 'card-med-taken' : 'card-med-pending'
            }`}
          >
            <div
              className={
                checkMedicineResult.dose ? 'med-status-badge-ok' : 'med-status-badge-pending'
              }
            >
              {checkMedicineResult.dose
                ? `✓ ${langConfig.alreadyTakenTitle}`
                : langConfig.notTakenYetTitle}
            </div>
            <div className="assistant-text-large">{checkMedicineResult.displayName}</div>
            {checkMedicineResult.dose ? (
              <>
                <div className="med-earlier-pill">
                  {formatClockAndAgo(checkMedicineResult.dose.takenAt)}
                </div>
                {!checkMedicineResult.dose.audioBlob && (
                  <div className="recall-item-time">
                    Demo sample (record your own voice to hear playback)
                  </div>
                )}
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
                        d.takenAt
                      )})`,
                      d.language || language
                    );
                  }}
                >
                  {playingClipId === `med_${checkMedicineResult.dose.id}`
                    ? checkMedicineResult.dose.audioBlob
                      ? '🔊 Playing your voice...'
                      : '🔊 Playing note...'
                    : checkMedicineResult.dose.audioBlob
                    ? '🔊 Play My Voice Again'
                    : '🔊 Read Saved Note Again'}
                </button>
              </>
            ) : (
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
                ✓ {langConfig.iJustTookItLabel}
              </button>
            )}
            <button
              type="button"
              className="giant-button btn-secondary"
              onClick={(e) => {
                e.stopPropagation();
                clipPlaybackTokenRef.current += 1;
                setPlayingClipId(null);
                stopSpeaking();
                setCheckMedicineResult(null);
              }}
            >
              {langConfig.doneBtnLabel}
            </button>
          </div>
        ) : priyaReminder ? (
          /* F1-D. MESSAGE FROM PRIYA CARD */
          <div className="action-card card-priya-msg">
            <div className="priya-msg-badge">💜 {langConfig.priyaMessageHeader}</div>
            <div className="assistant-text-large">{priyaReminder.text}</div>
            <button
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
              ✓ {langConfig.yesTookItLabel}
            </button>
            <button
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
              ⏰ {langConfig.remindLaterLabel}
            </button>
          </div>
        ) : activeDocument ? (
          /* F2. DOCUMENT EXPLAINER RESULT CARD */
          <div className="action-card doc-result-card">
            <SampleDocumentArtwork
              presetId={activeDocument.presetId}
              imageDataUrl={activeDocument.imageDataUrl}
            />
            {activeDocument.loading ? (
              <div className="assistant-text-large">{langConfig.readingDocWait}</div>
            ) : activeDocument.explanation ? (
              <>
                <div className="doc-result-title">{activeDocument.explanation.title}</div>
                <div className="assistant-text-large doc-spoken-summary">
                  {activeDocument.explanation.summarySpoken}
                </div>
                {activeDocument.explanation.keyPoints.length > 0 && (
                  <ul className="doc-keypoints-list">
                    {activeDocument.explanation.keyPoints.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                )}
                {activeDocument.explanation.warning && (
                  <div className="doc-warning-pill">
                    ⚠️ {activeDocument.explanation.warning}
                  </div>
                )}
                {activeDocument.explanation.canSaveAsMedicine && (
                  <button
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
                    💊 {langConfig.logThisMedLabel}
                  </button>
                )}
                <div className="confirm-buttons-row">
                  <button
                    className="giant-button btn-playback"
                    onClick={() =>
                      speakAssistant(activeDocument.explanation!.summarySpoken)
                    }
                  >
                    🔊 {langConfig.readAgainBtnLabel}
                  </button>
                  <button
                    className="giant-button btn-secondary"
                    onClick={() => {
                      stopSpeaking();
                      setActiveDocument(null);
                    }}
                  >
                    ✓ {langConfig.doneBtnLabel}
                  </button>
                </div>
              </>
            ) : null}
          </div>
        ) : dailyRecapData ? (
          /* F4. TODAY'S SUMMARY RECAP CARD */
          <div className="action-card">
            <div className="doc-result-title">📋 {langConfig.dailyRecapTitle}</div>
            {dailyRecapData.memories.length === 0 && dailyRecapData.medLogs.length === 0 ? (
              <div className="assistant-text-large">{langConfig.dailyRecapEmpty}</div>
            ) : (
              <div className="recap-list">
                {dailyRecapData.medLogs.map((d) => (
                  <div key={d.id} className="recap-row recap-med">
                    <span>💊 {d.displayName}</span>
                    <span>{formatClockAndAgo(d.takenAt)}</span>
                  </div>
                ))}
                {dailyRecapData.memories.map((m) => (
                  <div key={m.id} className="recap-row recap-mem">
                    <span>🔑 {m.item}</span>
                    <span>{m.place}</span>
                  </div>
                ))}
              </div>
            )}
            <button
              className="giant-button btn-secondary"
              onClick={() => setDailyRecapData(null)}
            >
              ✓ {langConfig.doneBtnLabel}
            </button>
          </div>
        ) : pendingMemory ? (
          /* EXISTING 1. CONFIRM SAVE MEMORY CARD */
          <div className="action-card">
            <div className="assistant-text-large">
              {langConfig.confirmSaveTemplate(pendingMemory.item, pendingMemory.place)}
            </div>
            <div className="confirm-buttons-row">
              <button
                type="button"
                className="giant-button btn-yes"
                onClick={(e) => {
                  e.stopPropagation();
                  handleConfirmSave();
                }}
              >
                ✓ {langConfig.yesLabel}
              </button>
              <button
                type="button"
                className="giant-button btn-no"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCancelSave();
                }}
              >
                ✕ {langConfig.noLabel}
              </button>
            </div>
          </div>
        ) : activeRecall ? (
          /* EXISTING 2. MEMORY RECALL PLAYBACK CARD */
          <div className="action-card">
            <div className="recall-detail-box">
              <div className="recall-item-title">{activeRecall.item.item}</div>
              <div className="recall-item-place">{activeRecall.item.place}</div>
              <div className="recall-item-time">
                {activeRecall.item.audioBlob && activeRecall.item.audioBlob.size > 0
                  ? 'Recorded: ' + formatTime(activeRecall.item.timestamp)
                  : activeRecall.item.isDemo
                  ? 'Demo sample (record your own voice to hear playback)'
                  : 'Saved note: ' + formatTime(activeRecall.item.timestamp)}
              </div>
            </div>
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
              {playingClipId === `mem_${activeRecall.item.id}`
                ? activeRecall.item.audioBlob
                  ? '🔊 Playing your voice...'
                  : '🔊 Playing note...'
                : activeRecall.item.audioBlob
                ? '🔊 Play My Voice Again'
                : '🔊 Read Saved Note Again'}
            </button>
            <button
              type="button"
              className="giant-button btn-secondary"
              onClick={(e) => {
                e.stopPropagation();
                clipPlaybackTokenRef.current += 1;
                setPlayingClipId(null);
                stopSpeaking();
                setActiveRecall(null);
              }}
            >
              ✓ {langConfig.doneBtnLabel}
            </button>
          </div>
        ) : ambiguousMatches ? (
          /* EXISTING 3. AMBIGUOUS RECALL CARD */
          <div className="action-card">
            <div className="assistant-text-large">{langConfig.whichItemQuestion}</div>
            <div className="ambiguous-list">
              {ambiguousMatches.map((m) => (
                <button
                  key={m.id}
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
          /* EXISTING 4. CONFIRM CALL CARD */
          <div className="action-card">
            <div className="caller-avatar">📞</div>
            <div className="assistant-text-large">
              {langConfig.confirmCallTemplate(pendingCallContact.name)}
            </div>
            <div className="confirm-buttons-row">
              <button
                className="giant-button btn-yes"
                onClick={() => {
                  clearPromptTimers();
                  const contact = pendingCallContact;
                  setPendingCallContact(null);
                  setActiveCallContact(contact);
                  speakAssistant(langConfig.callingTemplate(contact.name));
                }}
              >
                ✓ {langConfig.yesLabel}
              </button>
              <button
                className="giant-button btn-no"
                onClick={() => {
                  clearPromptTimers();
                  setPendingCallContact(null);
                  speakAssistant(langConfig.cancelledReply);
                }}
              >
                ✕ {langConfig.noLabel}
              </button>
            </div>
          </div>
        ) : activeCallContact ? (
          /* EXISTING 5. ACTIVE CALL CARD */
          <div className="call-card">
            <div className="caller-avatar">👩‍💼</div>
            <div className="assistant-text-large">
              {activeCallContact.name} ({activeCallContact.phone})
            </div>
            <p className="call-live-status">● {langConfig.callActiveLabel}</p>
            <a
              href={`tel:${activeCallContact.phone}`}
              className="giant-button btn-yes"
              style={{ width: '100%' }}
            >
              📞 Tap to Open Phone Dial
            </a>
            <button
              className="giant-button btn-no"
              style={{ width: '100%' }}
              onClick={() => {
                clearPromptTimers();
                setActiveCallContact(null);
                speakAssistant(langConfig.callEndedReply);
              }}
            >
              ✕ {langConfig.endCallLabel}
            </button>
          </div>
        ) : activeMusic ? (
          /* EXISTING 6. EMBEDDED YOUTUBE MUSIC PLAYER */
          <div className="music-player-card">
            <div className="video-container">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeMusic.youtubeId}?autoplay=1`}
                title={activeMusic.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div className="music-title">{activeMusic.title}</div>
            <div className="music-artist">{activeMusic.artist}</div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <a
                href={`https://www.youtube.com/watch?v=${activeMusic.youtubeId}`}
                target="_blank"
                rel="noreferrer"
                className="giant-button btn-playback"
                style={{ flex: 1 }}
              >
                ▶ Open in YouTube
              </a>
              <button
                className="giant-button btn-no"
                style={{ flex: 1 }}
                onClick={() => {
                  clearPromptTimers();
                  setActiveMusic(null);
                  speakAssistant(langConfig.musicStoppedReply);
                }}
              >
                ⏹ {langConfig.stopMusicLabel}
              </button>
            </div>
          </div>
        ) : readingMessage ? (
          /* EXISTING 7. READ MESSAGE & READ AGAIN CONFIRMATION */
          <div className="action-card">
            <div className="msg-from-label">
              {langConfig.messageFromLabel} {readingMessage.sender}
            </div>
            <div className="assistant-text-large" style={{ fontSize: '24px', lineHeight: 1.4 }}>
              “{readingMessage.text}”
            </div>
            <div className="read-again-question">{langConfig.readAgainQuestion}</div>
            <div className="confirm-buttons-row">
              <button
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
                ✓ {langConfig.yesLabel}
              </button>
              <button
                className="giant-button btn-no"
                onClick={() => {
                  clearPromptTimers();
                  setReadingMessage(null);
                  setPendingReadAgain(false);
                  speakAssistant(langConfig.cancelledReply);
                }}
              >
                ✕ {langConfig.noLabel}
              </button>
            </div>
          </div>
        ) : showQuickActions ? (
          /* EXISTING 8. GUARDRAIL QUICK ACTIONS CARD (2 consecutive failures) */
          <div className="quick-actions-card">
            <div className="quick-actions-heading">{langConfig.pleaseTapOne}</div>
            <button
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
              🔑 {langConfig.quickKeysPrompt}
            </button>
            <button
              className="quick-action-btn"
              onClick={() => {
                clearPromptTimers();
                setShowQuickActions(false);
                setConsecutiveFailures(0);
                const bhajan = getBhajanForLanguage(language);
                setActiveMusic(bhajan);
                speakAssistant(langConfig.playingBhajanTemplate(bhajan.title, bhajan.artist));
              }}
            >
              🎵 {langConfig.quickMusicPrompt}
            </button>
            <button
              className="quick-action-btn"
              onClick={() => {
                clearPromptTimers();
                setShowQuickActions(false);
                setConsecutiveFailures(0);
                runScamCheck(activeMessage);
              }}
            >
              🛡️ {langConfig.quickScamPrompt}
            </button>
          </div>
        ) : (
          /* STANDARD CLEAN ASSISTANT CARD */
          <div
            className={`card-elevated ${
              appState === 'speaking'
                ? 'card-speaking'
                : appState === 'listening'
                ? 'card-listening'
                : ''
            }`}
          >
            <div className="assistant-text-large">
              {appState === 'listening' ? langConfig.listeningSpeakNow : assistantText}
            </div>
            {appState !== 'listening' && liveTranscript && (
              <div className="live-transcript-box">“{liveTranscript}”</div>
            )}
            {appState === 'listening' && !cloudVoiceReady && liveTranscript && (
              <div className="live-transcript-box">“{liveTranscript}”</div>
            )}
          </div>
        )}

        {/* 7-Bar Waveform */}
        {appState === 'listening' && (
          <div className="waveform-container" aria-label="Audio waveform">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => {
              const factor = Math.sin(((i + 1) / 8) * Math.PI);
              const height = Math.max(
                8,
                Math.min(48, Math.round(factor * 44 * (audioLevel * 1.8 + 0.15)))
              );
              return (
                <div
                  key={i}
                  className="waveform-bar"
                  style={{ height: `${height}px` }}
                />
              );
            })}
          </div>
        )}

        {/* 176px Circular Mic Button with Label Cleanly BELOW */}
        <div className="mic-button-wrapper">
          <button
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
                className="mic-icon-svg"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect x="6" y="6" width="12" height="12" rx="2.5" />
              </svg>
            ) : (
              <svg
                className="mic-icon-svg"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
                <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
              </svg>
            )}
          </button>
          <span className="mic-bottom-label">
            {appState === 'listening'
              ? langConfig.stopLabel
              : appState === 'speaking'
              ? langConfig.interruptLabel
              : langConfig.tapToSpeak}
          </span>
          {appState === 'speaking' && (
            <div className="barge-in-hint">Tap mic to speak immediately</div>
          )}
        </div>

        {/* 3 Clean Spoken Hint Pills in Idle State */}
        {appState === 'idle' && !hasAnyActiveCard && (
          <div className="hints-container">
            <div className="hint-title">{langConfig.trySayingLabel}</div>
            {langConfig.hintExamples.map((hint, idx) => (
              <div key={idx} className="hint-item">
                “{hint}”
              </div>
            ))}
          </div>
        )}
      </main>

      {/* FEATURE 3: CALM HIGH-CONTRAST SOS SCREEN */}
      {sosActive && (
        <div className="sos-overlay" role="dialog" aria-label="Calm SOS Help">
          <div className="sos-card">
            <div className="sos-header-strip">🚨 {langConfig.sosTitle}</div>
            <div className="sos-body">
              <p className="sos-reassurance-text">{langConfig.sosReassurance}</p>
              {sosCallBanner && <div className="sos-call-banner">{sosCallBanner}</div>}
              <a
                href={`tel:${DEMO_CONTACTS[0].phone}`}
                className="giant-button btn-yes sos-giant-btn"
                onClick={() => {
                  setSosCallBanner(
                    `${DEMO_CONTACTS[0].name} (${DEMO_CONTACTS[0].phone}) — Opening phone dialer...`
                  );
                }}
              >
                📞 {langConfig.callPriyaNowLabel}
              </a>
              <a
                href="tel:108"
                className="giant-button btn-no sos-giant-btn"
                onClick={() => {
                  setSosCallBanner('108 Ambulance — Opening emergency dialer...');
                }}
              >
                🚑 {langConfig.call108Label}
              </a>
              <button
                className="giant-button btn-secondary sos-giant-btn"
                onClick={() => {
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
                    messagePreview: 'Maa tapped "I am okay now"',
                    note: 'Maa marked herself okay'
                  });
                  speakAssistant(langConfig.sosCancelledReply);
                }}
              >
                ✓ {langConfig.cancelSosLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOTHER-TONGUE SCAM CHECK FULL-SCREEN RESULT OVERLAY */}
      {scamResult && (
        <div className={`scam-overlay scam-bg-${scamResult.verdict.toLowerCase()}`}>
          <div className="scam-icon-badge">
            {scamResult.verdict === 'SCAM'
              ? '🚨'
              : scamResult.verdict === 'SUSPICIOUS'
              ? '⚠️'
              : '✅'}
          </div>
          <h2 className="scam-title">
            {scamResult.verdict === 'SCAM'
              ? 'SCAM DETECTED'
              : scamResult.verdict === 'SUSPICIOUS'
              ? 'SUSPICIOUS MESSAGE'
              : 'LOOKS SAFE'}
          </h2>
          <div className="scam-spoken-box">{scamResult.spokenReply}</div>
          <p className="scam-reason">
            <strong>Why:</strong> {scamResult.reason}
          </p>
          <div style={{ fontSize: '15px', opacity: 0.9, marginBottom: '20px' }}>
            Sender: {scamResult.message.sender}
            {scamResult.verdict === 'SCAM' && ' • 🔔 Alert sent to Priya'}
          </div>
          <button
            className="btn-dismiss-scam"
            onClick={() => {
              clearPromptTimers();
              stopSpeaking();
              setScamResult(null);
            }}
          >
            Done / Back
          </button>
        </div>
      )}

      {/* FLOATING BOTTOM 3-TAB DOCK */}
      <div className="bottom-dock-wrapper">
        <nav className="bottom-dock">
          <button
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
            <span>Priya's Phone</span>
            <span
              className={`tab-badge ${
                hasUrgentUnread && !showPriyaDrawer ? 'badge-urgent-pulse' : ''
              }`}
            >
              {unreadAlerts > 0 ? unreadAlerts : familyAlerts.length}
            </span>
          </button>

          <button
            className={`dock-tab-btn ${showInboxDrawer ? 'tab-active' : ''}`}
            onClick={() => {
              clearPromptTimers();
              setShowInboxDrawer((p) => !p);
              setShowPriyaDrawer(false);
              setShowDocsDrawer(false);
            }}
          >
            <span>Test Inbox</span>
            <span className="tab-badge badge-neutral">{DEMO_INBOX.length}</span>
          </button>

          <button
            className={`dock-tab-btn ${showDocsDrawer ? 'tab-active' : ''}`}
            onClick={() => {
              clearPromptTimers();
              setShowDocsDrawer((p) => !p);
              setShowPriyaDrawer(false);
              setShowInboxDrawer(false);
            }}
          >
            <span>Demo Docs</span>
            <span className="tab-badge badge-neutral">3</span>
          </button>
        </nav>
      </div>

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
            `${dose.displayName} (${formatClockAndAgo(dose.takenAt)})`,
            dose.language || language
          );
        }}
        onSendPriyaReminder={handleSendPriyaReminder}
        activeMessage={activeMessage}
        onSelectInboxMessage={(msg) => {
          clearPromptTimers();
          setActiveMessage(msg);
          setShowInboxDrawer(false);
          speakAssistant(langConfig.selectedMessagePrompt);
        }}
        onSelectDocPreset={handleExplainPreset}
        onUploadDocumentFile={handleUploadDocumentFile}
        takePhotoLabel={langConfig.takePhotoLabel}
        showDocTitle={langConfig.showDocTitle}
      />

      {/* FIRST-LAUNCH & SETTINGS 7-LANGUAGE PICKER MODAL */}
      {showLanguageOverlay && (
        <div className="overlay-backdrop">
          <div className="language-overlay-card">
            <h2 className="overlay-title">Smriti — Choose your language</h2>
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
  );
};

export default App;
