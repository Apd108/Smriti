export type LanguageCode =
  | 'hi-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'bn-IN'
  | 'mr-IN'
  | 'or-IN'
  | 'ml-IN';

export type AppState = 'idle' | 'listening' | 'thinking' | 'speaking';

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
  | 'general_medicine';

export type DocumentPresetId =
  | 'prescription'
  | 'medicine_strip'
  | 'electricity_bill';

export interface DocumentExplanation {
  title: string;
  summarySpoken: string;
  keyPoints: string[];
  medicineKey?: MedicineKey;
  canSaveAsMedicine?: boolean;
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
  | 'explain_document'
  | 'sos_help'
  | 'speak_slower'
  | 'speak_faster'
  | 'bigger_text'
  | 'normal_text'
  | 'daily_recap'
  | 'general_answer'
  | 'unknown';

export interface IntentSlots {
  item?: string;                 // Native script item name (e.g. "താക്കോൽ", "ଚାବି")
  itemKey?: string;              // Canonical English slug (e.g. "keys", "glasses", "wallet", "plumber")
  place?: string;                // Native script location/detail
  matchedMemoryId?: string;      // Exact ID from savedMemories when paraphrased recall matches
  medicineKey?: MedicineKey;     // bp_tablet | sugar_tablet | thyroid_tablet | heart_tablet | general_medicine
  medicineName?: string;         // Native script medicine name
  documentType?: DocumentPresetId;
  query?: string;                // Song / YouTube query
  contact?: string;              // Contact name/relation (e.g. "Priya")
  targetLanguage?: LanguageCode; // Target language for switch_language
  spokenScamText?: string;       // Summary of verbal scam call/SMS described aloud by user
}

export interface ConversationTurn {
  role: 'user' | 'assistant';
  text: string;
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
  recentHistory: ConversationTurn[];
}

export interface ClassificationResult {
  intent: IntentType;
  slots: IntentSlots;
  confidence: number;
  language: LanguageCode;
  reply: string;
  engine: 'gemini' | 'offline';
  sttEngine?: string;
  keyConfigured: boolean;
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
  speechRate: SpeechRatePref;
  largeText: boolean;
  medLogsCount: number;
  keyConfigured: boolean;
  geminiConfigured: boolean;
  sarvamConfigured: boolean;
  model: string;
  lastError: string;
  lastEvent: string;
  lastAudioClip?: { hasAudio: boolean; bytes: number };
}
