import {
  ClassificationResult,
  CloudContextPayload,
  DocumentExplanation,
  DocumentPresetId,
  InboxMessage,
  LanguageCode
} from '../types';
import { classifyOffline } from './offlineNlp';

export interface ServerHealthResponse {
  ok: boolean;
  keyConfigured: boolean;
  geminiConfigured: boolean;
  sarvamConfigured: boolean;
  model: string;
  ttsCacheEntries?: number;
  lastError?: string | null;
}

export async function checkServerHealth(): Promise<ServerHealthResponse> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) throw new Error('Health check failed');
    const data = await res.json();
    return {
      ok: Boolean(data.ok),
      keyConfigured: Boolean(data.keyConfigured),
      geminiConfigured: Boolean(data.geminiConfigured),
      sarvamConfigured: Boolean(data.sarvamConfigured),
      model: data.model || 'offline',
      ttsCacheEntries: data.ttsCacheEntries || 0,
      lastError: data.lastError || null
    };
  } catch {
    return {
      ok: true,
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
  language: LanguageCode
): Promise<{ verdict: 'SCAM' | 'SUSPICIOUS' | 'SAFE'; reason: string; spokenReply: string }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      verdict: 'SUSPICIOUS',
      reason: 'Internet is offline. Cannot verify scam status.',
      spokenReply: 'I cannot check now. Do not share anything.'
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch('/api/scam-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, language }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn('[Scam check fetch error]', err);
  }

  return {
    verdict: 'SUSPICIOUS',
    reason: 'Could not connect to verification server.',
    spokenReply: 'I cannot check now. Do not share anything.'
  };
}

export async function explainDocument(params: {
  imageBase64?: string;
  mimeType?: string;
  presetId?: DocumentPresetId;
  language: LanguageCode;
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
  context?: CloudContextPayload
): Promise<ClassificationResult | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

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
        context
      }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data.mode === 'gemini' && data.intent) {
        return {
          intent: data.intent,
          slots: data.slots || {},
          confidence: typeof data.confidence === 'number' ? data.confidence : 0.92,
          language: data.language || language,
          reply: data.reply || '',
          engine: 'gemini',
          sttEngine: data.sttEngine || 'gemini-audio',
          keyConfigured: Boolean(data.keyConfigured),
          transcript: data.transcript || ''
        };
      }

      if (data.mode === 'sarvam-transcript' && data.transcript) {
        const offlineRes = classifyOffline(data.transcript, language);
        return {
          ...offlineRes,
          sttEngine: data.sttEngine || 'sarvam-saaras-v4',
          keyConfigured: true,
          transcript: data.transcript
        };
      }

      if (data.error || data.serverError) {
        return {
          intent: 'unknown',
          slots: {},
          confidence: 0,
          language,
          reply: '',
          engine: 'offline',
          sttEngine: data.sttEngine || 'offline',
          keyConfigured: Boolean(data.keyConfigured),
          error: data.serverError || data.error,
          serverError: data.serverError || data.error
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
