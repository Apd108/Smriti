export type LanguageCode =
  | 'hi-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'bn-IN'
  | 'mr-IN'
  | 'or-IN'
  | 'ml-IN'
  | 'en-IN';

export type AppState = 'idle' | 'listening' | 'thinking' | 'speaking';

export type ThemeMode = 'light' | 'dark';

export type SpeechRatePref = 'normal' | 'slow';

export interface SmritiPrefs {
  speechRate: SpeechRatePref;
  largeText: boolean;
}

export type MedicineKey =
  | 'bp_tablet'
  | 'sugar_tablet'
  | 'thyroid_tablet'
  | 'heart_tablet'
  | 'general_medicine'
  | 'all_medicines';  // Multi-medicine bedtime/schedule overview

export type DocumentPresetId =
  | 'prescription'
  | 'medicine_strip'
  | 'electricity_bill';

export interface PrescriptionSlot {
  label: 'morning' | 'afternoon' | 'evening' | 'night' | 'bedtime';
  hour: number;
  minute: number;
  mealTiming: 'before_food' | 'after_food' | 'empty_stomach' | 'bedtime' | 'any';
}

export interface PrescriptionRule {
  medicineKey: string;
  medicineName: string;
  doctorName: string;
  patternCode: string;
  slots: PrescriptionSlot[];
  sourceDocId: string;
  notes?: string;
  updatedAt: number;
}

export interface DocumentExplanation {
  title: string;
  summarySpoken: string;
  keyPoints: string[];
  medicineKey?: MedicineKey;
  canSaveAsMedicine?: boolean;
  extractedSchedules?: PrescriptionRule[];
  warning?: string;
  needsKey?: boolean;
}

export type IntentType =
  | 'save_memory'
  | 'find_memory'
  | 'play_music'
  | 'video_call'
  | 'read_message'
  | 'check_scam'
  | 'switch_language'
  | 'yes'
  | 'no'
  | 'log_medicine'
  | 'check_medicine'
  | 'log_water'
  | 'check_water'
  | 'explain_document'
  | 'sos_help'
  | 'speak_slower'
  | 'speak_faster'
  | 'bigger_text'
  | 'normal_text'
  | 'daily_recap'
  | 'switch_theme'
  | 'general_answer'
  | 'unknown';

export type MusicLanguageCode = 'or' | 'ml' | 'hi' | 'en';

export interface MusicActionPayload {
  title: string;
  artist: string;
  language: MusicLanguageCode;
  searchQuery: string;
}

export interface IntentSlots {
  item?: string;                 // Native script item name (e.g. "താക്കോൽ", "ଚାବି")
  itemKey?: string;              // Canonical English slug (e.g. "keys", "glasses", "wallet", "plumber")
  place?: string;                // Native script location/detail
  matchedMemoryId?: string;      // Exact ID from savedMemories when paraphrased recall matches
  medicineKey?: MedicineKey;     // bp_tablet | sugar_tablet | thyroid_tablet | heart_tablet | general_medicine
  medicineName?: string;         // Native script medicine name
  askingSchedule?: boolean;      // True when asking when/next dose according to doctor's Rx
  queryMode?: 'bedtime' | 'all_today' | 'next_dose';  // How to evaluate multi-medicine schedule
  documentType?: DocumentPresetId;
  query?: string;                // Song / YouTube query
  musicAction?: MusicActionPayload;
  awaitingMusicChoice?: boolean; // True when assistant asked user which bhajan/song they want
  contact?: string;              // Contact name/relation (e.g. "Priya")
  targetLanguage?: LanguageCode; // Target language for switch_language
  targetTheme?: ThemeMode;       // Target theme for switch_theme
  spokenScamText?: string;       // Summary of verbal scam call/SMS described aloud by user
}

export interface ConversationTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface HydrationSettings {
  enabled: boolean;
  intervalMinutes: number;
}

export interface HydrationSummary {
  todayCount: number;
  lastDrankAt: number | null;
  targetGlasses: number;
}

export interface CloudContextPayload {
  localTime: string;
  savedMemories: Array<{
    id: string;
    item: string;
    place: string;
    transcript: string;
    timeAgo: string;
  }>;
  todayMedicines: Array<{
    medicineKey: MedicineKey;
    displayName: string;
    takenAtLabel: string;
  }>;
  activePrescriptions?: PrescriptionRule[];
  todayHydration?: HydrationSummary;
  recentHistory: ConversationTurn[];
}

export type DetectedTone =
  | 'calm'
  | 'confused'
  | 'urgent_distress'
  | 'pressured_scam_call'
  | 'fast_speech';

export interface AcousticMeta {
  durationMs: number;
  peakRms: number;
  avgSpeechRms: number;
  pauseCount: number;
  vadTriggered: boolean;
}

export interface ScamCheckResult {
  verdict: 'SCAM' | 'SUSPICIOUS' | 'SAFE';
  riskScore: number;
  scamType: string;
  redFlags: string[];
  reason: string;
  spokenReply: string;
}

export interface ClassificationResult {
  intent: IntentType;
  slots: IntentSlots;
  confidence: number;
  language: LanguageCode;
  reply: string;
  engine: 'gemini' | 'offline';
  model?: string;
  detectedTone?: DetectedTone;
  rescueApplied?: string;
  sttEngine?: string;
  keyConfigured: boolean;
  rateLimited?: boolean;
  transcript?: string;
  error?: string;
  serverError?: string;
}

export interface MemoryItem {
  id: string;
  itemKey?: string;
  item: string;
  place: string;
  transcript: string;
  audioBlob: Blob | null;
  audioBuffer?: ArrayBuffer;
  audioMimeType?: string;
  timestamp: number;
  language: LanguageCode;
  isDemo?: boolean;
}

export interface MedicineDoseLog {
  id: string;
  medicineKey: MedicineKey;
  displayName: string;
  transcript: string;
  audioBlob: Blob | null;
  audioBuffer?: ArrayBuffer;
  audioMimeType?: string;
  takenAt: number;
  language: LanguageCode;
  isDemo?: boolean;
}

export interface InboxMessage {
  id: string;
  sender: string;
  text: string;
  timeLabel: string;
  category: 'fake_kyc' | 'otp_scam' | 'real_bank' | 'delivery' | 'family';
}

export interface FamilyAlert {
  id: string;
  timestamp: string;
  severity: 'SCAM' | 'SUSPICIOUS' | 'DOUBLE_DOSE' | 'MED_TAKEN' | 'SOS';
  messagePreview: string;
  note: string;
}

export interface Contact {
  id: string;
  name: string;
  relationAliases: string[];
  phone: string;
}

export interface DebugInfo {
  rawTranscript: string;
  intent: IntentType | '-';
  slots: Record<string, unknown>;
  confidence: number;
  language: LanguageCode;
  engine: 'gemini' | 'offline';
  sttEngine: string;
  ttsEngine: string;
  ttsCache: 'HIT' | 'MISS' | '-';
  ttsLatencyMs?: number;
  detectedTone?: string;
  audioBytes?: number;
  rescueApplied?: string;
  speechRate: SpeechRatePref;
  largeText: boolean;
  theme?: ThemeMode;
  medLogsCount: number;
  keyConfigured: boolean;
  geminiConfigured: boolean;
  sarvamConfigured: boolean;
  model: string;
  lastError: string;
  lastEvent: string;
  lastAudioClip?: { hasAudio: boolean; bytes: number };
}
