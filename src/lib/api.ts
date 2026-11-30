import {
  AcousticMeta,
  ClassificationResult,
  CloudContextPayload,
  DocumentExplanation,
  DocumentPresetId,
  InboxMessage,
  LanguageCode,
  ScamCheckResult,
  SpeechRatePref
} from '../types';
import { classifyOffline } from './offlineNlp';

export interface ServerHealthResponse {
  ok: boolean;
  reachable: boolean;
  keyConfigured: boolean;
  geminiConfigured: boolean;
  sarvamConfigured: boolean;
  model: string;
  ttsCacheEntries?: number;
  lastError?: string | null;
}

export async function checkServerHealth(timeoutMs = 3000): Promise<ServerHealthResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('/api/health', { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error('Health check failed');
    const data = await res.json();
    return {
      ok: Boolean(data.ok),
      reachable: true,
      keyConfigured: Boolean(data.keyConfigured),
      geminiConfigured: Boolean(data.geminiConfigured),
      sarvamConfigured: Boolean(data.sarvamConfigured),
      model: data.model || 'offline',
      ttsCacheEntries: data.ttsCacheEntries || 0,
      lastError: data.lastError || null
    };
  } catch {
    clearTimeout(timer);
    return {
      ok: true,
      reachable: false,
      keyConfigured: false,
      geminiConfigured: false,
      sarvamConfigured: false,
      model: 'offline',
      lastError: 'Server unreachable'
    };
  }
}

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function checkScam(
  message: InboxMessage,
  language: LanguageCode,
  speechRate?: SpeechRatePref
): Promise<ScamCheckResult> {
  const offlineFallbackReason: Record<LanguageCode, string> = {
    'ml-IN': 'സെർവറുമായി ബന്ധപ്പെടാൻ കഴിഞ്ഞില്ല.',
    'or-IN': 'ସର୍ଭର୍ ସହ ଯୋଗାଯୋଗ ହୋଇପାରିଲା ନାହିଁ।',
    'hi-IN': 'सर्वर से संपर्क नहीं हो पाया।',
    'ta-IN': 'சர்வருடன் இணைய முடியவில்லை.',
    'te-IN': 'సర్వర్‌తో కనెక్ట్ కాలేకపోయాము.',
    'bn-IN': 'সার্ভারের সাথে সংযোগ করা যায়নি।',
    'mr-IN': 'सर्व्हरशी संपर्क होऊ शकला नाही.',
    'en-IN': 'Could not reach the server.'
  };
  const offlineFallbackReply: Record<LanguageCode, string> = {
    'ml-IN': 'ഇപ്പോൾ പരിശോധിക്കാൻ കഴിയുന്നില്ല. ഒന്നും പങ്കുവെക്കരുത്.',
    'or-IN': 'ଏବେ ଯାଞ୍ଚ କରିହେଉନାହିଁ। କିଛି ବି ସେୟାର କରନ୍ତୁ ନାହିଁ।',
    'hi-IN': 'अभी जाँच नहीं हो पा रही है। किसी को कोई जानकारी या ओटीपी न दें।',
    'ta-IN': 'இப்போது சரிபார்க்க முடியவில்லை. எதையும் பகிராதீர்கள்.',
    'te-IN': 'ఇప్పుడు చెక్ చేయలేకపోతున్నాము. ఏ సమాచారం పంచుకోవద్దు.',
    'bn-IN': 'এখন যাচাই করা যাচ্ছে না। কাউকে কোনো তথ্য দেবেন না।',
    'mr-IN': 'आत्ता तपासता येत नाही. कोणतीही माहिती शेअर करू नका.',
    'en-IN': 'Unable to check right now. Please do not share any OTP or personal details.'
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      verdict: 'SUSPICIOUS',
      riskScore: 50,
      scamType: '',
      redFlags: [],
      reason: offlineFallbackReason[language] || offlineFallbackReason['hi-IN'],
      spokenReply: offlineFallbackReply[language] || offlineFallbackReply['hi-IN']
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 28000);

  try {
    const res = await fetch('/api/scam-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, language, speechRate }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      return {
        verdict: data.verdict || 'SUSPICIOUS',
        riskScore: typeof data.riskScore === 'number' ? data.riskScore : 50,
        scamType: data.scamType || '',
        redFlags: Array.isArray(data.redFlags) ? data.redFlags : [],
        reason: data.reason || '',
        spokenReply: data.spokenReply || ''
      };
    }
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn('[Scam check fetch error]', err);
  }

  return {
    verdict: 'SUSPICIOUS',
    riskScore: 50,
    scamType: '',
    redFlags: [],
    reason: offlineFallbackReason[language] || offlineFallbackReason['hi-IN'],
    spokenReply: offlineFallbackReply[language] || offlineFallbackReply['hi-IN']
  };
}

export async function explainDocument(params: {
  imageBase64?: string;
  mimeType?: string;
  presetId?: DocumentPresetId;
  language: LanguageCode;
  speechRate?: SpeechRatePref;
}): Promise<DocumentExplanation> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  try {
    const res = await fetch('/api/explain-document', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn('[Explain document error]', err);
  }

  return {
    title: 'Document Notice',
    summarySpoken:
      'Photo reading needs a Gemini API key — try the 3 sample Indian documents below to test right now!',
    keyPoints: [
      'Photo reading needs a Gemini API key — try the 3 sample Indian documents below to test right now!'
    ],
    needsKey: true
  };
}

export async function transcribeAndClassify(
  audioBlob: Blob,
  language: LanguageCode,
  pendingAction?: string | null,
  context?: CloudContextPayload,
  acousticMeta?: AcousticMeta,
  speechRate?: SpeechRatePref
): Promise<ClassificationResult | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  try {
    const audioBase64 = await blobToBase64(audioBlob);
    const rawMime = audioBlob.type || 'audio/webm';
    const cleanMime = rawMime.split(';')[0].trim() || 'audio/webm';

    const res = await fetch('/api/transcribe-and-classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64,
        mimeType: cleanMime,
        language,
        pendingAction: pendingAction || null,
        acousticMeta: acousticMeta || undefined,
        context,
        speechRate
      }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.ok || res.status === 429 || res.status === 503) {
      const data = await res.json().catch(() => null);
      if (data?.mode === 'gemini' && data.intent) {
        return {
          intent: data.intent,
          slots: data.slots || {},
          confidence: typeof data.confidence === 'number' ? data.confidence : 0.92,
          language: data.language || language,
          reply: data.reply || '',
          engine: 'gemini',
          model: data.model,
          detectedTone: data.detectedTone,
          rescueApplied: data.rescueApplied,
          sttEngine: data.sttEngine || 'gemini-audio',
          keyConfigured: Boolean(data.keyConfigured),
          transcript: data.transcript || ''
        };
      }

      if (data?.mode === 'sarvam-transcript' && data.transcript) {
        const offlineRes = classifyOffline(data.transcript, language);
        return {
          ...offlineRes,
          sttEngine: data.sttEngine || 'sarvam-saaras-v4',
          keyConfigured: true,
          rateLimited: Boolean(data.rateLimited),
          transcript: data.transcript
        };
      }

      if (data && (data.rateLimited || data.error || data.serverError)) {
        const isQuota = Boolean(data.rateLimited || res.status === 429 || res.status === 503);
        return {
          intent: 'unknown',
          slots: {},
          confidence: 0,
          language,
          reply: '',
          engine: 'offline',
          sttEngine: data.sttEngine || 'offline',
          keyConfigured: Boolean(data.keyConfigured),
          rateLimited: isQuota,
          error:
            data.serverError ||
            data.error ||
            (isQuota ? 'Gemini API quota/high-demand limit reached' : undefined),
          serverError: data.serverError || data.error
        };
      }

      if (res.status === 429 || res.status === 503) {
        return {
          intent: 'unknown',
          slots: {},
          confidence: 0,
          language,
          reply: '',
          engine: 'offline',
          sttEngine: 'offline',
          keyConfigured: true,
          rateLimited: true,
          error: 'Gemini API quota/high-demand limit reached',
          serverError: 'Gemini API quota/high-demand limit reached'
        };
      }
    }
  } catch (err: any) {
    clearTimeout(timeoutId);
    console.warn('[Cloud Transcribe Error]', err);
    return {
      intent: 'unknown',
      slots: {},
      confidence: 0,
      language,
      reply: '',
      engine: 'offline',
      sttEngine: 'offline',
      keyConfigured: true,
      error: err?.message || 'Cloud transcription failed',
      serverError: err?.message || 'Cloud transcription failed'
    };
  }
  return null;
}

export async function classifyIntent(
  transcript: string,
  language: LanguageCode,
  pendingConfirmation?: boolean,
  context?: CloudContextPayload
): Promise<ClassificationResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch('/api/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript, language, pendingConfirmation, context }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data.mode === 'offline' || !data.keyConfigured) {
        const offline = classifyOffline(transcript, language);
        return { ...offline, sttEngine: 'browser-stt', keyConfigured: Boolean(data.keyConfigured) };
      }
      if (data.intent) {
        return {
          intent: data.intent,
          slots: data.slots || {},
          confidence: typeof data.confidence === 'number' ? data.confidence : 0.88,
          language: data.language || language,
          reply: data.reply || '',
          engine: 'gemini',
          model: data.model,
          detectedTone: data.detectedTone,
          rescueApplied: data.rescueApplied,
          sttEngine: 'browser-stt',
          keyConfigured: true,
          transcript: data.transcript || transcript
        };
      }
    }
  } catch {
    clearTimeout(timeoutId);
  }

  const offline = classifyOffline(transcript, language);
  return { ...offline, sttEngine: 'browser-stt' };
}
