import dotenv from 'dotenv';
dotenv.config();

import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import {
  OFFLINE_PHOTO_NEEDED_NOTICE,
  PRESET_DOCUMENT_EXPLANATIONS,
  ServerPresetId
} from './documentsData';
import {
  buildCompactRegionalPromptSummary,
  buildSarvamPromptKeyterms,
  getDialectProfile
} from './languageKnowledge';
import {
  analyzeScamDetective,
  looksLikeMostlyEnglish,
  rescueAndValidateIntent
} from './detective';
import {
  DEFAULT_SERVER_DEMO_PRESCRIPTIONS,
  normalizeExtractedSchedules
} from './prescriptionExtractor';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json({ limit: '15mb' }));

// Track latest non-secret server diagnostic error & active classification model
let lastServerError: string | null = null;
let lastUsedClassificationModel: string | null = null;

function getClassificationModels(): string[] {
  const envModel = process.env.GEMINI_MODEL?.trim();
  const baseOrder = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
  // Ignore older/lite overrides so gemini-3.8-flash is tried first unless pinned to another non-lite model
  if (
    envModel &&
    !envModel.toLowerCase().includes('lite') &&
    envModel !== 'gemini-3.8-flash'
  ) {
    return Array.from(new Set([envModel, ...baseOrder]));
  }
  return baseOrder;
}

function sanitizeError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || 'Unknown error');
  return raw
    .replace(/key=[^&\s"']+/gi, 'key=***')
    .replace(/Bearer\s+[A-Za-z0-9\-_.]+/gi, 'Bearer ***')
    .slice(0, 260);
}

function recordServerError(context: string, err: unknown): void {
  const clean = sanitizeError(err);
  lastServerError = `${context}: ${clean}`;
  console.warn(`[${context}]`, clean);
}

// Verify key is non-empty and not a placeholder starting with your_, optional_, or PASTE_
function isValidKey(val?: string): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('your_') ||
    lower.startsWith('optional_') ||
    trimmed.startsWith('PASTE_')
  ) {
    return false;
  }
  return true;
}

function isGeminiKeySet(): boolean {
  return isValidKey(process.env.GEMINI_API_KEY);
}

function isSarvamKeySet(): boolean {
  return isValidKey(process.env.SARVAM_API_KEY);
}

// Server-side in-memory LRU TTS cache (max 100 entries, keyed by language|speechRate|text)
interface TtsCacheEntry {
  buffer: Buffer;
  contentType: string;
  engine: string;
}
const TTS_CACHE_MAX = 100;
const ttsCache = new Map<string, TtsCacheEntry>();

function getCachedTts(key: string): TtsCacheEntry | null {
  const entry = ttsCache.get(key);
  if (!entry) return null;
  // Refresh LRU recency
  ttsCache.delete(key);
  ttsCache.set(key, entry);
  return entry;
}

function setCachedTts(key: string, entry: TtsCacheEntry): void {
  if (ttsCache.has(key)) {
    ttsCache.delete(key);
  } else if (ttsCache.size >= TTS_CACHE_MAX) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) ttsCache.delete(oldestKey);
  }
  ttsCache.set(key, entry);
}

// In-flight TTS deduplication & shared chunking aligned with client pipelining
const ttsInFlight = new Map<string, Promise<TtsCacheEntry | null>>();
let geminiTtsPlainMode = false;

function splitIntoSpeechChunks(text: string): string[] {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (!clean) return [];
  const rawParts = clean
    .split(/(?<=[।.?!])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (rawParts.length <= 1) return [clean];

  const grouped: string[] = [];
  let buffer = '';
  for (const part of rawParts) {
    buffer = buffer ? `${buffer} ${part}` : part;
    if (buffer.length >= 18) {
      grouped.push(buffer);
      buffer = '';
    }
  }
  if (buffer) {
    if (grouped.length > 0) {
      grouped[grouped.length - 1] = `${grouped[grouped.length - 1]} ${buffer}`;
    } else {
      grouped.push(buffer);
    }
  }
  if (grouped.length > 3) {
    return [...grouped.slice(0, 2), grouped.slice(2).join(' ')];
  }
  return grouped;
}

function firstSentenceOf(text?: string | null): string {
  if (!text || typeof text !== 'string') return '';
  return splitIntoSpeechChunks(text)[0] || '';
}

// Microsoft Neural Voice map
const NEURAL_VOICES: Record<string, string> = {
  'or-IN': 'or-IN-SubhasiniNeural',
  'hi-IN': 'hi-IN-SwaraNeural',
  'ta-IN': 'ta-IN-PallaviNeural',
  'te-IN': 'te-IN-ShrutiNeural',
  'bn-IN': 'bn-IN-TanishaaNeural',
  'mr-IN': 'mr-IN-AarohiNeural',
  'ml-IN': 'ml-IN-SobhanaNeural'
};

// Google Translate TTS language code map (Odia intentionally excluded so it never speaks Hindi/English fallback)
const GOOGLE_TTS_LANG_MAP: Record<string, string> = {
  'hi-IN': 'hi',
  'ta-IN': 'ta',
  'te-IN': 'te',
  'bn-IN': 'bn',
  'mr-IN': 'mr',
  'ml-IN': 'ml'
};

// Prepend valid 44-byte WAV header for 24kHz 16-bit signed LE mono PCM
function wrapPcmWithWavHeader(
  pcmBuffer: Buffer,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Buffer {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);

  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);

  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

const ALLOWED_INTENTS = new Set([
  'save_memory',
  'find_memory',
  'play_music',
  'video_call',
  'read_message',
  'check_scam',
  'switch_language',
  'yes',
  'no',
  'log_medicine',
  'check_medicine',
  'log_water',
  'check_water',
  'explain_document',
  'sos_help',
  'speak_slower',
  'speak_faster',
  'bigger_text',
  'normal_text',
  'daily_recap',
  'switch_theme',
  'general_answer',
  'unknown'
]);

function parseJsonSafe(rawText: string): any {
  const stripped = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(stripped);
  } catch {
    const firstBrace = stripped.indexOf('{');
    const lastBrace = stripped.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(stripped.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('No valid JSON object found in Gemini response');
  }
}

function parseClassificationJson(rawText: string): any {
  const parsed = parseJsonSafe(rawText);
  const rawIntent = typeof parsed?.intent === 'string' ? parsed.intent.trim() : '';
  const hasValidReply = typeof parsed?.reply === 'string' && parsed.reply.trim().length > 0;
  const validatedIntent = ALLOWED_INTENTS.has(rawIntent)
    ? rawIntent
    : hasValidReply
    ? 'general_answer'
    : 'unknown';

  return {
    ...parsed,
    intent: validatedIntent,
    slots: parsed?.slots && typeof parsed.slots === 'object' ? parsed.slots : {}
  };
}

interface GeminiCallMeta {
  rateLimited?: boolean;
  statuses?: number[];
}

function getGeminiModelTimeoutMs(model: string): number {
  const lower = model.toLowerCase();
  if (lower.includes('3.6-flash') || lower.includes('3.5-flash-lite')) {
    return 15000;
  }
  return 12000;
}

async function callGeminiWithFallback(
  models: string[],
  payload: Record<string, any>,
  rawKey: string,
  contextTag: string,
  metaOut?: GeminiCallMeta
): Promise<any | null> {
  const expectsJson = payload?.generationConfig?.responseMimeType === 'application/json';
  const statuses: number[] = [];
  let hitNonRetryableStatus = false;

  for (const model of models) {
    const timeoutMs = getGeminiModelTimeoutMs(model);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${rawKey}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs)
      });

      if (resp.ok) {
        const json = await resp.json();
        const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (expectsJson) {
          if (!rawText || typeof rawText !== 'string') {
            recordServerError(`${contextTag} (${model})`, 'Empty JSON response part');
            continue;
          }
          try {
            parseJsonSafe(rawText);
          } catch (jsonErr) {
            recordServerError(`${contextTag} (${model})`, jsonErr);
            continue;
          }
        }

        if (
          contextTag.includes('Intent') ||
          contextTag.includes('STT') ||
          contextTag.includes('Classify')
        ) {
          lastUsedClassificationModel = model;
        }
        if (json && typeof json === 'object') {
          json._usedModel = model;
        }
        return json;
      }

      const errText = await resp.text();
      statuses.push(resp.status);
      recordServerError(`${contextTag} (${model})`, `HTTP ${resp.status} ${errText}`);

      if (resp.status === 404 || resp.status === 429 || resp.status >= 500) {
        continue;
      }
      hitNonRetryableStatus = true;
      break;
    } catch (err) {
      recordServerError(`${contextTag} (${model})`, err);
    }
  }

  if (metaOut) {
    metaOut.statuses = statuses;
    const sawRateOrSpike = statuses.some((s) => s === 429 || s === 503);
    const onlyRateOrTransient =
      !hitNonRetryableStatus && statuses.every((s) => s === 429 || s === 503 || s === 404);
    metaOut.rateLimited = Boolean(sawRateOrSpike && onlyRateOrTransient);
  }
  return null;
}

async function fetchGoogleTTS(text: string, language: string): Promise<Buffer | null> {
  const tl = GOOGLE_TTS_LANG_MAP[language];
  if (!tl) return null;

  const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(text)}`;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      signal: AbortSignal.timeout(6000)
    });
    if (res.ok) {
      const arrayBuf = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      if (buffer.length > 1000) {
        return buffer;
      }
    }
  } catch (err) {
    recordServerError('Google TTS', err);
  }
  return null;
}

const EDGE_SYNTH_TIMEOUT_MS = 5500;
const EDGE_RETRY_DEADLINE_MS = 11500;
const GEMINI_TTS_COOLDOWN_MS = 60000;

const edgeTtsPool = new Map<string, Promise<MsEdgeTTS>>();
const edgeUnsupportedVoices = new Set<string>();
let edgeConnectionBackoffUntil = 0;
let geminiTtsRateLimitedUntil = 0;

async function acquireEdgeClient(
  voiceName: string,
  timeoutMs = EDGE_SYNTH_TIMEOUT_MS
): Promise<MsEdgeTTS> {
  const existing = edgeTtsPool.get(voiceName);
  if (existing) {
    return existing;
  }

  const initPromise = (async () => {
    const tts = new MsEdgeTTS({
      connectionTimeoutMs: timeoutMs,
      synthesisTimeoutMs: timeoutMs
    });
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    return tts;
  })();

  edgeTtsPool.set(voiceName, initPromise);
  try {
    return await initPromise;
  } catch (err) {
    edgeTtsPool.delete(voiceName);
    throw err;
  }
}

function evictEdgeClient(voiceName: string, failedPromise?: Promise<MsEdgeTTS>): void {
  const cur = edgeTtsPool.get(voiceName);
  if (!cur || (failedPromise && cur !== failedPromise)) return;
  edgeTtsPool.delete(voiceName);
  void cur
    .then((tts) => {
      try {
        tts.close();
      } catch {
        // Ignore close error
      }
    })
    .catch(() => {});
}

async function runEdgeStreamWithClient(
  tts: MsEdgeTTS,
  text: string,
  rate: string,
  timeoutMs: number
): Promise<Buffer> {
  let streamRef: any = null;
  const streamPromise = (async () => {
    const streamResult = await tts.toStream(text, { rate });
    const audioStream = (streamResult as any).audioStream || streamResult;
    streamRef = audioStream;
    const chunks: Buffer[] = [];
    return await new Promise<Buffer>((resolve, reject) => {
      audioStream.on('data', (chunk: Buffer) => chunks.push(chunk));
      audioStream.on('end', () => resolve(Buffer.concat(chunks)));
      audioStream.on('error', (err: any) => reject(err));
    });
  })();

  let timeoutHandle: ReturnType<typeof setTimeout> | null = null;
  try {
    return await Promise.race([
      streamPromise,
      new Promise<Buffer>((_, reject) => {
        timeoutHandle = setTimeout(() => {
          try {
            streamRef?.destroy?.();
          } catch {
            // Ignore stream destroy errors
          }
          reject(new Error(`Edge TTS ${timeoutMs}ms timeout`));
        }, timeoutMs);
      })
    ]);
  } finally {
    if (timeoutHandle) clearTimeout(timeoutHandle);
  }
}

async function resolveEdgeClientWithTimeout(
  voiceName: string,
  timeoutMs: number
): Promise<{ clientPromise: Promise<MsEdgeTTS>; tts: MsEdgeTTS }> {
  const clientPromise = acquireEdgeClient(voiceName, timeoutMs);
  let connectTimer: ReturnType<typeof setTimeout> | null = null;
  try {
    const tts = await Promise.race([
      clientPromise,
      new Promise<MsEdgeTTS>((_, reject) => {
        connectTimer = setTimeout(
          () => reject(new Error(`Edge TTS connect ${timeoutMs}ms timeout`)),
          timeoutMs
        );
      })
    ]);
    return { clientPromise, tts };
  } catch (err) {
    evictEdgeClient(voiceName, clientPromise);
    throw err;
  } finally {
    if (connectTimer) clearTimeout(connectTimer);
  }
}

async function fetchEdgeTTS(
  text: string,
  voiceName: string,
  speechRate: 'normal' | 'slow' = 'normal'
): Promise<Buffer | null> {
  if (edgeUnsupportedVoices.has(voiceName) || Date.now() < edgeConnectionBackoffUntil) {
    return null;
  }

  const rate = speechRate === 'slow' ? '-25%' : '-8%';
  const totalDeadlineAt = Date.now() + EDGE_RETRY_DEADLINE_MS;

  for (let attempt = 0; attempt < 2; attempt++) {
    const attemptBudgetMs = Math.min(EDGE_SYNTH_TIMEOUT_MS, totalDeadlineAt - Date.now());
    if (attemptBudgetMs <= 400) break;

    const attemptDeadlineAt = Date.now() + attemptBudgetMs;
    let clientPromise: Promise<MsEdgeTTS> | undefined;
    try {
      const resolved = await resolveEdgeClientWithTimeout(voiceName, attemptBudgetMs);
      clientPromise = resolved.clientPromise;
      let tts = resolved.tts;

      const wsState = (tts as any)?._ws?.readyState;
      if (typeof wsState === 'number' && wsState > 1) {
        evictEdgeClient(voiceName, clientPromise);
        const reconnectBudgetMs = Math.min(EDGE_SYNTH_TIMEOUT_MS, attemptDeadlineAt - Date.now());
        if (reconnectBudgetMs <= 400) {
          throw new Error('Edge TTS socket closed before synthesis');
        }
        const reacquired = await resolveEdgeClientWithTimeout(voiceName, reconnectBudgetMs);
        clientPromise = reacquired.clientPromise;
        tts = reacquired.tts;
      }

      const leftMs = Math.min(EDGE_SYNTH_TIMEOUT_MS, attemptDeadlineAt - Date.now());
      if (leftMs <= 300) {
        throw new Error(`Edge TTS ${EDGE_SYNTH_TIMEOUT_MS}ms timeout`);
      }
      const edgeBuffer = await runEdgeStreamWithClient(tts, text, rate, leftMs);
      if (edgeBuffer && edgeBuffer.length > 1000) {
        return edgeBuffer;
      }
      break;
    } catch (err: any) {
      const msg = String(err?.message || err || '');
      if (clientPromise) evictEdgeClient(voiceName, clientPromise);
      if (/no turn\.end received/i.test(msg)) {
        edgeUnsupportedVoices.add(voiceName);
        recordServerError(`Edge TTS (${voiceName})`, err);
        break;
      }
      const isTransientSocketErr =
        /timed out|timeout|econnreset|econnrefused|etimedout|socket|websocket|closed|handshake/i.test(
          msg
        );
      if (isTransientSocketErr) {
        if (attempt === 0 && totalDeadlineAt - Date.now() > 800) {
          console.warn(`[Edge TTS Retry] Transient error on ${voiceName} (${msg}); retrying once`);
          continue;
        }
        edgeConnectionBackoffUntil = Date.now() + 15000;
        recordServerError(`Edge TTS (${voiceName})`, err);
        break;
      }
      if (attempt === 1 || totalDeadlineAt - Date.now() <= 900) {
        recordServerError(`Edge TTS (${voiceName})`, err);
        break;
      }
    }
  }
  return null;
}

async function synthesizeTts(
  cleanText: string,
  langKey: string,
  rateMode: 'normal' | 'slow' = 'normal'
): Promise<{ entry: TtsCacheEntry | null; cacheStatus: 'HIT' | 'MISS' }> {
  const trimmed = cleanText.trim();
  if (!trimmed) return { entry: null, cacheStatus: 'MISS' };

  const cacheKey = `${langKey}|${rateMode}|${trimmed}`;
  const cached = getCachedTts(cacheKey);
  if (cached) {
    return { entry: cached, cacheStatus: 'HIT' };
  }

  const existingFlight = ttsInFlight.get(cacheKey);
  if (existingFlight) {
    const entry = await existingFlight;
    return { entry, cacheStatus: entry ? 'HIT' : 'MISS' };
  }

  const meta = getDialectProfile(langKey);

  const synthPromise = (async (): Promise<TtsCacheEntry | null> => {
    // PRIORITY 1: Sarvam AI bulbul:v4-flash (sub-300ms) -> bulbul:v3
    if (isSarvamKeySet()) {
      const sarvamKey = process.env.SARVAM_API_KEY!.trim();
      const sarvamModels = [
        { model: 'bulbul:v4-flash', engine: 'sarvam-bulbul-v4-flash' },
        { model: 'bulbul:v3', engine: 'sarvam-bulbul-v3' }
      ];
      const langCodesToTry = langKey === 'or-IN' ? ['od-IN', 'or-IN'] : [meta.sarvamCode];

      for (const sm of sarvamModels) {
        for (const code of langCodesToTry) {
          try {
            const resp = await fetch('https://api.sarvam.ai/text-to-speech', {
              method: 'POST',
              headers: {
                'api-subscription-key': sarvamKey,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                text: trimmed,
                target_language_code: code,
                model: sm.model,
                speaker: 'ritu',
                pace: rateMode === 'slow' ? 0.72 : 0.88,
                speech_sample_rate: 24000,
                output_audio_codec: 'mp3'
              }),
              signal: AbortSignal.timeout(4500)
            });

            if (resp.ok) {
              const data = await resp.json();
              const b64 = data?.audios?.[0];
              if (b64) {
                const audioBuf = Buffer.from(b64, 'base64');
                if (audioBuf.length > 1000) {
                  const entry: TtsCacheEntry = {
                    buffer: audioBuf,
                    contentType: 'audio/mpeg',
                    engine: sm.engine
                  };
                  setCachedTts(cacheKey, entry);
                  return entry;
                }
              }
            } else {
              const errBody = await resp.text();
              recordServerError(`Sarvam TTS (${sm.model}/${code})`, `HTTP ${resp.status} ${errBody}`);
              if (resp.status === 400) continue;
              break;
            }
          } catch (err) {
            recordServerError(`Sarvam TTS (${sm.model})`, err);
            break;
          }
        }
      }
    }

    // PRIORITY 2: msedge-tts Native Indian Neural Voices (~350-600ms, 5.5s timeout + 1 retry)
    const voiceName = NEURAL_VOICES[langKey] || 'hi-IN-SwaraNeural';
    const edgeBuffer = await fetchEdgeTTS(trimmed, voiceName, rateMode);
    if (edgeBuffer && edgeBuffer.length > 1000) {
      const entry: TtsCacheEntry = {
        buffer: edgeBuffer,
        contentType: 'audio/mpeg',
        engine: 'msedge-tts'
      };
      setCachedTts(cacheKey, entry);
      return entry;
    }

    // PRIORITY 3: Gemini Native TTS fallback (skipped for 60s after any 429 quota error)
    if (isGeminiKeySet() && Date.now() >= geminiTtsRateLimitedUntil) {
      const rawKey = process.env.GEMINI_API_KEY!.trim();
      const ttsModels = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
      const paceStyle =
        rateMode === 'slow' ? 'very slow, extra clear, unhurried' : 'clear measured pace';
      const styleDesc = `warm, calm, gentle, loving Indian family member voice, ${paceStyle}, authentic native accent`;

      let hitQuota429 = false;
      for (const model of ttsModels) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${rawKey}`;

        const allAttempts = [
          {
            label: 'speechMetadata+voice',
            body: {
              contents: [
                {
                  role: 'user',
                  parts: [{ text: trimmed, speechMetadata: { style: styleDesc } }]
                }
              ],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: { voiceConfig: { voice: 'Kore' } }
              }
            }
          },
          {
            label: 'prebuiltVoiceConfig',
            body: {
              contents: [
                {
                  role: 'user',
                  parts: [{ text: trimmed }]
                }
              ],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
                }
              }
            }
          }
        ];

        const attemptPayloads = geminiTtsPlainMode ? [allAttempts[1]] : allAttempts;

        for (let i = 0; i < attemptPayloads.length; i++) {
          const attempt = attemptPayloads[i];
          try {
            const resp = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(attempt.body),
              signal: AbortSignal.timeout(8000)
            });

            if (resp.ok) {
              const data = await resp.json();
              const parts = data?.candidates?.[0]?.content?.parts || [];
              const inlineData = parts.find((p: any) => p?.inlineData?.data)?.inlineData;

              if (inlineData?.data) {
                const rawAudio = Buffer.from(inlineData.data, 'base64');
                const mimeLower = (inlineData.mimeType || '').toLowerCase();

                const isRiffWav =
                  rawAudio.length >= 12 &&
                  rawAudio.subarray(0, 4).toString('ascii') === 'RIFF' &&
                  rawAudio.subarray(8, 12).toString('ascii') === 'WAVE';

                const isMp3 =
                  (rawAudio.length >= 3 && rawAudio.subarray(0, 3).toString('ascii') === 'ID3') ||
                  (rawAudio.length >= 2 && rawAudio[0] === 0xff && (rawAudio[1] & 0xe0) === 0xe0);

                let outputBuffer: Buffer;
                let contentType: string;

                if (isRiffWav) {
                  outputBuffer = rawAudio;
                  contentType = 'audio/wav';
                } else if (isMp3 || mimeLower.includes('mp3') || mimeLower.includes('mpeg')) {
                  outputBuffer = rawAudio;
                  contentType = 'audio/mpeg';
                } else {
                  const rateMatch = mimeLower.match(/rate=(\d+)/);
                  const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
                  outputBuffer = wrapPcmWithWavHeader(rawAudio, sampleRate, 1, 16);
                  contentType = 'audio/wav';
                }

                if (outputBuffer.length > 1000) {
                  const entry: TtsCacheEntry = {
                    buffer: outputBuffer,
                    contentType,
                    engine: 'gemini-3.8-tts'
                  };
                  setCachedTts(cacheKey, entry);
                  return entry;
                }
              }
              recordServerError(`Gemini TTS (${model})`, 'Response contained no valid audio bytes');
              break;
            } else {
              const errBody = await resp.text();
              recordServerError(
                `Gemini TTS (${model}/${attempt.label})`,
                `HTTP ${resp.status} ${errBody}`
              );
              if (resp.status === 400 && attempt.label === 'speechMetadata+voice') {
                geminiTtsPlainMode = true;
                continue;
              }
              if (resp.status === 429) {
                geminiTtsRateLimitedUntil = Date.now() + GEMINI_TTS_COOLDOWN_MS;
                hitQuota429 = true;
              }
              break;
            }
          } catch (err) {
            recordServerError(`Gemini TTS (${model}/${attempt.label})`, err);
            break;
          }
        }
        if (hitQuota429) {
          break;
        }
      }
    }

    // PRIORITY 4: Google Translate TTS final fallback (never English/Hindi fallback for Odia)
    const googleBuffer = await fetchGoogleTTS(trimmed, langKey);
    if (googleBuffer && googleBuffer.length > 1000) {
      const entry: TtsCacheEntry = {
        buffer: googleBuffer,
        contentType: 'audio/mpeg',
        engine: 'google-tts'
      };
      setCachedTts(cacheKey, entry);
      return entry;
    }

    return null;
  })();

  ttsInFlight.set(cacheKey, synthPromise);
  try {
    const entry = await synthPromise;
    return { entry, cacheStatus: 'MISS' };
  } finally {
    ttsInFlight.delete(cacheKey);
  }
}

function prewarmTtsReply(
  replyText: string | undefined | null,
  language: string,
  speechRate?: string
): void {
  const firstChunk = firstSentenceOf(replyText);
  if (!firstChunk) return;
  const rateMode: 'normal' | 'slow' = speechRate === 'slow' ? 'slow' : 'normal';
  void synthesizeTts(firstChunk, language || 'hi-IN', rateMode).catch(() => {});
}

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  const geminiConfigured = isGeminiKeySet();
  const sarvamConfigured = isSarvamKeySet();
  const activeModel = lastUsedClassificationModel || getClassificationModels()[0];

  res.json({
    status: 'ok',
    app: 'Tarang',
    ok: true,
    keyConfigured: Boolean(geminiConfigured || sarvamConfigured),
    geminiConfigured,
    sarvamConfigured,
    model: activeModel,
    ttsCacheEntries: ttsCache.size,
    lastError: lastServerError
  });
});

// Mother-Tongue Scam Check Endpoint (Hybrid Gemini + Scam Detective)
app.post('/api/scam-check', async (req: Request, res: Response) => {
  const { message, language } = req.body || {};
  const messageText = typeof message === 'string' ? message : message?.text || '';
  const sender = typeof message === 'object' ? message?.sender || '' : '';
  const langKey = language || 'hi-IN';
  const meta = getDialectProfile(langKey);

  const detective = analyzeScamDetective(messageText, sender, langKey);

  if (isGeminiKeySet()) {
    const rawKey = process.env.GEMINI_API_KEY!.trim();
    const models = getClassificationModels();

    const promptText = `
You are the Scam Detection Shield for "Tarang", protecting Indian seniors (60+) from digital fraud.
Sender: "${sender}"
Message: "${messageText}"
Target User Language: ${meta.name} (${langKey}), Native Script: ${meta.script}.

Analyze strictly for:
1. Digital Arrest / Police / CBI / NCB / Customs / Aadhaar parcel impersonation calls.
2. Fake KYC / PAN / Bank account / Electricity bill disconnection fear-urgency traps.
3. OTP / UPI PIN / QR / AnyDesk / TeamViewer / QuickSupport screen-share theft.
4. Fake family emergency ("son/daughter accident, send money") or KBC/lottery prize fee fraud.
5. Safe signals: masked bank alerts (A/c XX4821, 1800 helpline), normal family updates, doctor appointments without payment links.

Output strictly JSON:
{
  "verdict": "SCAM" | "SUSPICIOUS" | "SAFE",
  "riskScore": number (0 to 100),
  "scamType": string (concise scam category in PURE ${meta.script} — NEVER English prose),
  "redFlags": string[] (2 to 3 short specific red-flag pills in PURE ${meta.script}),
  "reason": string (1 clear sentence in PURE ${meta.script} — NEVER English prose),
  "spokenReply": string (warm, clear, urgent if SCAM, max 2 short sentences in PURE ${meta.script}. ${meta.honorificNote})
}
`;

    const data = await callGeminiWithFallback(
      models,
      {
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
      },
      rawKey,
      'Gemini Scam Check'
    );

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (rawText) {
      try {
        const parsed = parseJsonSafe(rawText);
        let verdict: 'SCAM' | 'SUSPICIOUS' | 'SAFE' =
          parsed.verdict === 'SCAM' || parsed.verdict === 'SUSPICIOUS' || parsed.verdict === 'SAFE'
            ? parsed.verdict
            : detective.verdict;

        // Hard safety floor: NEVER let Gemini downgrade a high-confidence Detective scam threat
        if (detective.verdict === 'SCAM' && verdict !== 'SCAM') {
          verdict = 'SCAM';
        } else if (detective.verdict === 'SUSPICIOUS' && verdict === 'SAFE') {
          verdict = 'SUSPICIOUS';
        }

        const parsedScore = typeof parsed.riskScore === 'number' ? parsed.riskScore : detective.riskScore;
        const riskScore =
          verdict === 'SCAM' ? Math.max(detective.riskScore, parsedScore, 75) : Math.max(0, Math.min(100, parsedScore));

        const scamType =
          typeof parsed.scamType === 'string' && parsed.scamType.trim() && !looksLikeMostlyEnglish(parsed.scamType)
            ? parsed.scamType.trim()
            : detective.scamType;

        const parsedFlags = Array.isArray(parsed.redFlags)
          ? parsed.redFlags
              .filter((f: any) => typeof f === 'string' && f.trim() && !looksLikeMostlyEnglish(f))
              .slice(0, 3)
          : [];
        const redFlags = parsedFlags.length > 0 ? parsedFlags : detective.redFlags;

        const reason =
          typeof parsed.reason === 'string' && parsed.reason.trim() && !looksLikeMostlyEnglish(parsed.reason)
            ? parsed.reason.trim()
            : detective.reason;

        const spokenReply =
          typeof parsed.spokenReply === 'string' &&
          parsed.spokenReply.trim() &&
          !looksLikeMostlyEnglish(parsed.spokenReply) &&
          verdict === detective.verdict
            ? parsed.spokenReply.trim()
            : detective.spokenReply;

        prewarmTtsReply(spokenReply, langKey, req.body?.speechRate);
        return res.json({
          verdict,
          riskScore,
          scamType,
          redFlags,
          reason,
          spokenReply
        });
      } catch (parseErr) {
        recordServerError('Scam Check JSON Parse', parseErr);
      }
    }
  }

  prewarmTtsReply(detective.spokenReply, langKey, req.body?.speechRate);
  return res.json(detective);
});

// Feature 2: Voice-First Prescription, Bill & Medicine Strip Explainer
app.post('/api/explain-document', async (req: Request, res: Response) => {
  const { imageBase64, mimeType, presetId, language } = req.body || {};
  const langKey = language || 'hi-IN';
  const meta = getDialectProfile(langKey);

  // Fast preset path (works in BOTH Cloud AI & Zero-Key Offline Docker mode)
  if (presetId && PRESET_DOCUMENT_EXPLANATIONS[presetId as ServerPresetId]) {
    const byLang = PRESET_DOCUMENT_EXPLANATIONS[presetId as ServerPresetId];
    const explanation = byLang[langKey] || byLang['hi-IN'];
    const extractedSchedules =
      presetId === 'prescription'
        ? DEFAULT_SERVER_DEMO_PRESCRIPTIONS
        : presetId === 'medicine_strip'
        ? [DEFAULT_SERVER_DEMO_PRESCRIPTIONS[0]]
        : undefined;
    prewarmTtsReply(explanation.summarySpoken, langKey, req.body?.speechRate);
    return res.json({
      ...explanation,
      ...(extractedSchedules ? { extractedSchedules } : {})
    });
  }

  if (imageBase64 && typeof imageBase64 === 'string') {
    if (!isGeminiKeySet()) {
      const notice = OFFLINE_PHOTO_NEEDED_NOTICE[langKey] || OFFLINE_PHOTO_NEEDED_NOTICE['hi-IN'];
      return res.json({ ...notice, needsKey: true });
    }

    const rawKey = process.env.GEMINI_API_KEY!.trim();
    const cleanB64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    const cleanMime = (mimeType || 'image/jpeg').split(';')[0].trim() || 'image/jpeg';
    const models = getClassificationModels();

    const promptText = `
You are Tarang, helping an Indian senior citizen (60+) understand a photo of a medicine strip, doctor prescription, or electricity/utility bill.
Active User Language: ${meta.name} (${langKey}), Native Script: ${meta.script}. ${meta.honorificNote}

Look at the image carefully and output strictly JSON:
{
  "title": string (short clear title in ${meta.script}),
  "summarySpoken": string (warm, jargon-free 2 short sentences explaining clearly what this is, how/when to take it OR amount & due date, in PURE ${meta.script}),
  "keyPoints": string[] (2 to 3 ultra-simple bullet points in ${meta.script}),
  "medicineKey": "bp_tablet" | "sugar_tablet" | "thyroid_tablet" | "heart_tablet" | "general_medicine" | null,
  "canSaveAsMedicine": boolean (true if it is a medicine strip or prescription),
  "doctorName": string | null (doctor name printed on the prescription, if any),
  "extractedSchedules": [
    {
      "medicineKey": "bp_tablet" | "sugar_tablet" | "thyroid_tablet" | "heart_tablet" | "general_medicine",
      "medicineName": string (e.g. "Amlodipine 5mg" or "Metformin 500mg"),
      "doctorName": string | null,
      "patternCode": string (Indian Rx notation e.g. "1-0-0", "1-0-1", "1-1-1", "0-0-1", "OD", "BD", "TDS", "HS"),
      "slots": [{ "label": "morning" | "afternoon" | "evening" | "night", "hour": number, "minute": number }],
      "mealTiming": "before_food" | "after_food" | "empty_stomach" | "bedtime" | "anytime",
      "notes": string | null
    }
  ] (extract EVERY prescribed medicine with exact Indian Rx timing 1-0-0 / 1-0-1 / OD / BD / TDS / HS / AC / PC / BBF; return [] for utility bills),
  "warning": string | null (optional short safety or expiry/dosage reminder in ${meta.script})
}
`;

    const data = await callGeminiWithFallback(
      models,
      {
        contents: [
          {
            parts: [
              { text: promptText },
              {
                inlineData: {
                  mimeType: cleanMime,
                  data: cleanB64
                }
              }
            ]
          }
        ],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
      },
      rawKey,
      'Gemini Explain Document'
    );

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (rawText) {
      try {
        const parsed = parseJsonSafe(rawText);
        const docId = `scan_${Date.now()}`;
        const extractedSchedules = normalizeExtractedSchedules(
          parsed.extractedSchedules,
          docId,
          typeof parsed.doctorName === 'string' ? parsed.doctorName : undefined
        );
        const summarySpoken = parsed.summarySpoken || '';
        prewarmTtsReply(summarySpoken, langKey, req.body?.speechRate);
        return res.json({
          title: parsed.title || 'Document Summary',
          summarySpoken,
          keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
          medicineKey: parsed.medicineKey || extractedSchedules[0]?.medicineKey || undefined,
          canSaveAsMedicine: Boolean(parsed.canSaveAsMedicine) || extractedSchedules.length > 0,
          ...(extractedSchedules.length > 0 ? { extractedSchedules } : {}),
          warning: parsed.warning || undefined
        });
      } catch (parseErr) {
        recordServerError('Explain Document JSON Parse', parseErr);
      }
    }

    const fallbackNotice =
      OFFLINE_PHOTO_NEEDED_NOTICE[langKey] || OFFLINE_PHOTO_NEEDED_NOTICE['hi-IN'];
    return res.json({ ...fallbackNotice, needsKey: false });
  }

  return res.status(400).json({ error: 'Provide presetId or imageBase64' });
});

// Fast-First Native TTS Pipeline with Server-Side LRU Cache & In-Flight Deduplication
app.post('/api/tts', async (req: Request, res: Response) => {
  const startedAt = Date.now();
  const { text, language, speechRate } = req.body || {};
  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'Text is required' });
  }

  const cleanText = text.trim();
  const langKey = language || 'hi-IN';
  const rateMode: 'normal' | 'slow' = speechRate === 'slow' ? 'slow' : 'normal';

  const { entry, cacheStatus } = await synthesizeTts(cleanText, langKey, rateMode);
  const latencyMs = Math.max(1, Date.now() - startedAt);
  res.setHeader('X-TTS-Latency-Ms', String(latencyMs));

  if (entry) {
    res.setHeader('Content-Type', entry.contentType);
    res.setHeader('Content-Length', entry.buffer.length);
    res.setHeader('X-TTS-Engine', entry.engine);
    res.setHeader('X-TTS-Cache', cacheStatus);
    return res.end(entry.buffer);
  }

  res.setHeader('X-TTS-Engine', 'none');
  res.setHeader('X-TTS-Cache', 'MISS');
  return res.status(503).json({
    error:
      langKey === 'or-IN'
        ? lastServerError || 'Odia TTS unavailable'
        : lastServerError || 'Server TTS unavailable',
    engine: 'none'
  });
});

function buildClassificationPrompt(
  language: string,
  pendingAction: any,
  contextPayload: any,
  providedTranscript?: string,
  acousticMeta?: any
): string {
  const meta = getDialectProfile(language);
  const pendingStr =
    typeof pendingAction === 'string'
      ? pendingAction
      : pendingAction?.type
      ? JSON.stringify(pendingAction)
      : 'null';

  const safeContext = {
    localTime: contextPayload?.localTime || new Date().toLocaleString('en-IN'),
    savedMemories: Array.isArray(contextPayload?.savedMemories)
      ? contextPayload.savedMemories
      : [],
    todayMedicines: Array.isArray(contextPayload?.todayMedicines)
      ? contextPayload.todayMedicines
      : [],
    activePrescriptions: Array.isArray(contextPayload?.activePrescriptions)
      ? contextPayload.activePrescriptions
      : [],
    todayHydration: contextPayload?.todayHydration || null,
    recentHistory: Array.isArray(contextPayload?.recentHistory)
      ? contextPayload.recentHistory
      : []
  };

  const acousticSummary =
    acousticMeta && typeof acousticMeta === 'object'
      ? `Acoustic telemetry: durationMs=${acousticMeta.durationMs ?? 0}, peakRms=${acousticMeta.peakRms ?? 0}, avgSpeechRms=${acousticMeta.avgSpeechRms ?? 0}, pauseCount=${acousticMeta.pauseCount ?? 0}, vadTriggered=${Boolean(acousticMeta.vadTriggered)}.`
      : '';

  const historyLines =
    safeContext.recentHistory.length > 0
      ? safeContext.recentHistory
          .slice(-12)
          .map((t: any) => `${t?.role === 'assistant' ? 'Tarang' : 'User'}: ${t?.text || ''}`)
          .join('\n')
      : 'None yet (start of session).';

  return `
ROLE: You are Tarang, a caring, patient, respectful younger family member and trusted companion for an elderly Indian person (60+) living alone.
Active UI language: ${meta.name} (${language}).
Current local time: ${safeContext.localTime}.
Pending confirmation context: ${pendingStr}.
${acousticSummary}
${buildCompactRegionalPromptSummary(language)}
CONVERSATION HISTORY (Recent Turns — ALWAYS use this for multi-turn context):
${historyLines}

Active context JSON (savedMemories, todayMedicines, activePrescriptions, todayHydration, recentHistory):
${JSON.stringify(safeContext)}

${
  providedTranscript
    ? `USER TRANSCRIPT: "${providedTranscript}"`
    : `AUDIO INPUT: Listen directly and closely to the attached user audio (both words and vocal/background patterns).`
}

DIALECT & CODE-MIX KNOWLEDGE (${meta.name} + All-India Mix):
${meta.dialectGuide}
CRITICAL CROSS-LANGUAGE RULE: Regardless of selected UI language, understand pure English, regional dialects, and mid-sentence code-mixing seamlessly (e.g. "when did I take my BP tablet?" or "keys kouthi achi?" while UI is Odia or Malayalam).

VOCAL & ACOUSTIC PATTERN REASONING:
Classify "detectedTone" as ONE of: "calm" | "confused" | "urgent_distress" | "pressured_scam_call" | "fast_speech".
- If the user sounds distressed, breathless, trembling, crying, or panicked -> prioritize "sos_help".
- If a background voice or urgent caller pressure is heard asking for OTP / KYC / police / Aadhaar / video call -> prioritize "check_scam" and summarize the threat in "slots.spokenScamText".

VERBATIM NATIVE TRANSCRIPTION:
${
  providedTranscript
    ? `Preserve/normalize transcript cleanly in ${meta.script}.`
    : `Transcribe verbatim in natural native script (${meta.script} — ଓଡ଼ିଆ for or-IN, മലയാളം for ml-IN, Devanagari for hi-IN/mr-IN, etc.). NEVER translate Odia or Malayalam into Hindi or English.`
}

SPOKEN REGISTER & COMPANION PERSONA RULE:
Write "reply" in warm, natural, everyday SPOKEN conversational ${meta.name} — like a caring, patient younger family member talking warmly with an elder (NEVER stiff textbook language, and NEVER robotic phrases like "I am listening, tell me what you want to know" or "ମୁଁ ଶୁଣୁଛି, ଆପଣ କଣ ଜାଣିବାକୁ ଚାହୁଁଛନ୍ତି").
- Always respond in the exact language the user spoke: Odia using respectful "ଆପଣ", Malayalam using "നിങ്ങൾ / താങ്കൾ", Hindi using "आप", or English. Never mix languages unless the user does.
- When the user is sharing their day, feelings (tired, lonely, happy), daily routines (going to sleep, waking up, meals, weather), memories (temple, festivals, family), or general questions, give a genuine, warm, thoughtful 2–4 sentence response that directly acknowledges what they said, shows care, and asks a gentle follow-up question when appropriate (or wishes them peaceful rest if they are going to sleep). ${meta.honorificNote}

SEMANTIC INTENT RULES & STRICT NEGATIVE CONSTRAINTS:
- "sos_help": Any distress, fall, dizziness, chest pain, breathless/panicked speech, or urgent help phrase in any dialect (highest priority).
- "check_medicine": STRICT NEGATIVE RULE — "check_medicine" and "log_medicine" MUST ONLY be returned if the user EXPLICITLY talks about a medicine, pill, tablet, dose, BP/sugar/thyroid/heart medicine, dawai, goli, ଔଷଧ, ବଟିକା, മരുന്ന്, ഗുളിക, மருந்து, மందు, ওষুধ, or ANY Indian code-mixed loanword for medicine/tablet ("ମେଡିସିନ୍", "ମେଡ଼ିସିନ୍", "ଟାବଲେଟ୍", "మెడిసిన్", "టాబ్లెట్", "मेडिसिन", "टैबलेट", "മെഡിസിൻ", "ടാബ്ലറ്റ്", "மெடிசின்", "டேப்லெட்", "মেডিসিন", "ট্যাবলেট"). NEVER trigger "check_medicine" for time, date, weather, or general questions! When genuine ("Should I take my medicine?", "Did I take my tablet?", "When did I take my BP tablet?", "According to the doctor's prescription, when should I take the BP tablet?", "When is my next sugar dose?", "ମୁଁ ଔଷଧ ଖାଇବି କି ନାହିଁ?", "ଡାକ୍ତରଙ୍କ ପ୍ରେସକ୍ରିପସନ୍ ଅନୁସାରେ କେତେବେଳେ ଖାଇବି?", "ഞാൻ മരുന്ന് കഴിക്കണോ വേണ്ടയോ?", "ഡോക്ടറുടെ കുറിപ്പടി പ്രകാരം എപ്പോഴാണ് കഴിക്കേണ്ടത്?", "mandu veskunnana?"), check "todayMedicines", "activePrescriptions", and "${safeContext.localTime}" accurately!
  * BEDTIME & ALL-MEDICINES RULE (CRITICAL): Whenever the user asks which medicines they need to take (especially before sleeping / tonight / today, e.g. "I am going to sleep, what all medicines do I need to take?", "ମୁଁ ଶୋଇବାକୁ ଯାଉଛି, ମୋତେ କେଉଁ କେଉଁ ମେଡିସିନ୍ ନେବାର ଅଛି?", "నేను పడుకోబోతున్నాను, ఏమి మెడిసిన్స్ వేసుకోవాలి?", "मैं सोने जा रहा हूँ, मुझे कौन सी मेडिसिन लेनी है?", "ഞാൻ ഉറങ്ങാൻ പോവുകയാണ്, ഏതൊക്കെ മെഡിസിൻ കഴിക്കണം?", "நான் தூங்கப் போகிறேன், என்ன மெடிசின் சாப்பிட வேண்டும்?", "আমি ঘুমাতে যাচ্ছি, আমাকে কোন কোন মেডিসিন খেতে হবে?", "मी झोपायला चाललो आहे, मला कोणती मेडिसिन घ्यायची आहे?"), ALWAYS classify as intent: "check_medicine", medicineKey: "all_medicines", askingSchedule: true, queryMode: "bedtime" (or "all_today"). Inspect EVERY prescription in "activePrescriptions" against "todayMedicines" and "${safeContext.localTime}" — explicitly name which tablet(s) to take tonight vs which morning-only tablet(s) are NOT needed tonight.
  * For single-medicine queries, set "medicineKey" ("bp_tablet" | "sugar_tablet" | "thyroid_tablet" | "heart_tablet" | "general_medicine") + native "medicineName"/"item", and set "askingSchedule": true whenever asking WHEN to take a medicine, next dose, or doctor's prescription timing (do NOT route prescription-timing questions to "explain_document"). Never change dosages or advise doubling missed doses.
- "log_medicine": User EXPLICITLY states they took or are taking a medicine/pill right now.
- "log_water": User says they drank water / just had a glass of water ("I drank water", "I drank a glass of water", "paani pi liya", "ମୁଁ ପାଣି ପିଇଲି", "ഞാൻ വെള്ളം കുടിച്ചു", "thanni kudichen", "neellu taaganu", "jol kheyechi", "pani pilo"). NEVER confuse water logging with "log_medicine"!
- "check_water": User asks how much water or whether they drank water today ("how much water did I drink today?", "kitna paani piya?", "ଆଜି କେତେ ଗ୍ଲାସ୍ ପାଣି ପିଇଛି?", "ഇന്ന് എത്ര ഗ്ലാസ്സ് വെള്ളം കുടിച്ചു?"). Answer warmly from "todayHydration" (never invent counts).
- "check_scam": STRICT RULE — MUST ONLY be returned if the user explicitly mentions a message/SMS, suspicious phone call, OTP, bank/KYC link, police/digital arrest threat, lottery, fraud, AnyDesk, or asks "is this message safe/fake/scam?" (or "pressured_scam_call" audio). NEVER return "check_scam" for medicine, keys, time, or general health questions! Populate "slots.spokenScamText" on verbal scam calls.
- "save_memory": User asks to remember ANY item, location, event, or visitor. Extract canonical "itemKey" + native "item" and "place".
- "find_memory": User asks about ANY saved item, even indirectly ("Where is the thing I wear to read?" -> match glasses in savedMemories and set "slots.matchedMemoryId" + "slots.itemKey").
- "explain_document": User asks to read/open/explain a utility bill, medicine strip photo, or prescription paper ("explain this bill", "read this prescription"). Never use "explain_document" when the user is asking WHEN to take a specific medicine per the doctor's prescription (use "check_medicine" + "askingSchedule": true).
- "play_music": CLARIFICATION-FIRST MUSIC RULE (CRITICAL — 4 LANGUAGES: Odia, Malayalam, Hindi, English):
  * NEVER generate any "videoId", "youtubeId", or "url" field — LLMs hallucinate dead YouTube IDs!
  * RULE A (Generic Request -> ASK FIRST, DO NOT emit "play_music"): If pendingAction is NOT "awaiting_music_choice" AND the user asks for music/bhajan without naming a specific title, deity, singer, or movie (e.g. "ଭଜନ ଶୁଣାଅ", "ଗୀତ ଲଗାଅ", "ഭജന കേൾക്കണം", "പാട്ട് വെക്കൂ", "भजन सुनाओ", "गाना चलाओ", "Play a bhajan", "Play some music"), emit intent: "general_answer", slots: { "awaitingMusicChoice": true }, and ask warmly which bhajan/song they want with 2-3 examples:
    - Odia: "ଆପଣ କେଉଁ ଭଜନ ବା ଗୀତ ଶୁଣିବାକୁ ଚାହୁଁଛନ୍ତି? ଯେପରିକି ଜଗନ୍ନାଥ ଭଜନ ('ଆହେ ନୀଳ ଶୈଳ'), ହନୁମାନ ଚାଳିଶା, ନା ଅନ୍ୟ କିଛି?"
    - Malayalam: "ഏത് ഭജനയോ പാട്ടോ ആണ് കേൾക്കാൻ ആഗ്രഹിക്കുന്നത്? ഉദാഹരണത്തിന് ഹരിവരാസനം, കൃഷ്ണ ഭജന, അതോ മറ്റെന്തെങ്കിലും?"
    - Hindi: "आप कौन सा भजन या गाना सुनना चाहेंगे? जैसे हनुमान चालीसा, कृष्ण भजन, या कोई और?"
    - English: "Which bhajan or song would you like to listen to? For example, Hanuman Chalisa, Ahe Nila Saila, or something else?"
  * RULE B (Follow-Up or Specific Request -> EMIT "play_music" IMMEDIATELY): If pendingAction IS "awaiting_music_choice" and the user names a bhajan/song, OR if the user names a specific bhajan/deity/singer in their first message, emit intent: "play_music" with slots.musicAction = { "title": string, "artist": string, "language": "or"|"ml"|"hi"|"en", "searchQuery": string } and confirm warmly (e.g. Odia: "ଠିକ୍ ଅଛି, 'ଆହେ ନୀଳ ଶୈଳ' ଚଲାଉଛି।").
  * RULE C ("Play Anything / You Choose" -> CULTURAL CLASSIC): If the user says "ଯେକୌଣସି ଗୋଟେ ଲଗାଅ" / "ତୁମେ ବାଛ" / "ഏതെങ്കിലും ഒന്ന് വെക്കൂ" / "कोई भी चला दो" / "Play anything" / "You choose", emit intent: "play_music" with:
    - Odia: title "Ahe Nila Saila", artist "Bhikhari Bal", language "or", searchQuery "Ahe Nila Saila Bhikhari Bal Odia Jagannath Bhajan"
    - Malayalam: title "Harivarasanam", artist "K. J. Yesudas", language "ml", searchQuery "Harivarasanam K J Yesudas Malayalam Devotional"
    - Hindi: title "Shri Hanuman Chalisa", artist "Hariharan", language "hi", searchQuery "Shri Hanuman Chalisa Hariharan Hindi"
    - English: title "Peaceful Instrumental Bhajan", artist "Spiritual Melodies", language "en", searchQuery "Peaceful Indian Flute Instrumental Meditation"
- "video_call" / "read_message" / "switch_language" / "speak_slower" / "speak_faster" / "bigger_text" / "normal_text" / "daily_recap" / "switch_theme" / "yes" / "no".
- "switch_theme": When the user asks to switch to dark/night mode or light/day mode ("dark mode", "night mode", "light mode", "day mode", "डार्क मोड", "ଡାର୍କ ମୋଡ୍", "ഡാർക്ക് മോഡ്"). Set "slots.targetTheme" to "dark" or "light".
- "general_answer":
  * Natural Companion Chat (DEFAULT when user is simply talking): Senior citizens enjoy talking and being heard. Never force a tool call when they are chatting about their day, feelings, fatigue, sleep ("ହଁ, ମୁଁ ଶୋଇବାକୁ ଯାଉଛି" without asking about medicines), meals, weather, temple/family stories, or general curiosity — use "general_answer", reference CONVERSATION HISTORY naturally, and reply warmly in 2–4 sentences.
  * Time / date questions ("What is the time now?", "ଏବେ କେତେ ବାଜିଲା?", "ഇപ്പോൾ സമയം എത്രയായി?", "What day is today?") MUST ALWAYS return intent: "general_answer" stating exact "${safeContext.localTime}" warmly in native language.
  * Personalized conversational questions ("How are you?", "What is my daughter's name?", "Explain what OTP means", "What do I have saved?") using real context (localTime, savedMemories, todayMedicines, Priya as daughter).
- "unknown": ONLY if audio is empty silence, background noise, or genuinely unintelligible.

ANTI-HALLUCINATION & NO-DEFLECTION RULE (CRITICAL):
- NEVER reply with vague deflections like "What do you want to know?", "Tell me what you want to know", "I am listening", or their native equivalents ("କଣ ଜାଣିବାକୁ ଚାହୁଁଛନ୍ତି", "ଆପଣ କ'ଣ ଚାହୁଁଛନ୍ତି", "ఏమి తెలుసుకోవాలనుకుంటున్నారు", "क्या जानना चाहते हैं", "ഏതൊക്കെ അറിയണം", "என்ன தெரிந்துகொள்ள வேண்டும்", "কী জানতে চাইছেন", "काय जाणायचे आहे") when the user mentions medicines, sleep, water, memory, scam, or SOS. Always classify the actionable intent and give a direct, specific answer from context.

STRICT GROUNDING & MEDICAL SAFETY RULE:
- NEVER invent a saved memory, prescription rule, or medicine dose NOT present in savedMemories, activePrescriptions, or todayMedicines.
- NEVER prescribe medicines, change dosages, advise doubling missed doses, or diagnose illness.

EXACT JSON OUTPUT FORMAT:
Return ONLY valid JSON:
{
  "transcript": string,
  "intent": "save_memory" | "find_memory" | "play_music" | "video_call" | "read_message" | "check_scam" | "switch_language" | "yes" | "no" | "log_medicine" | "check_medicine" | "log_water" | "check_water" | "explain_document" | "sos_help" | "speak_slower" | "speak_faster" | "bigger_text" | "normal_text" | "daily_recap" | "switch_theme" | "general_answer" | "unknown",
  "detectedTone": "calm" | "confused" | "urgent_distress" | "pressured_scam_call" | "fast_speech",
  "slots": {
    "item"?: string,
    "itemKey"?: string,
    "place"?: string,
    "matchedMemoryId"?: string,
    "medicineKey"?: "bp_tablet" | "sugar_tablet" | "thyroid_tablet" | "heart_tablet" | "general_medicine" | "all_medicines",
    "medicineName"?: string,
    "askingSchedule"?: boolean,
    "queryMode"?: "bedtime" | "all_today" | "next_dose",
    "documentType"?: "prescription" | "medicine_strip" | "electricity_bill",
    "query"?: string,
    "musicAction"?: {
      "title": string,
      "artist": string,
      "language": "or" | "ml" | "hi" | "en",
      "searchQuery": string
    },
    "awaitingMusicChoice"?: boolean,
    "contact"?: string,
    "targetLanguage"?: "hi-IN" | "ta-IN" | "te-IN" | "bn-IN" | "mr-IN" | "or-IN" | "ml-IN",
    "targetTheme"?: "light" | "dark",
    "spokenScamText"?: string
  },
  "confidence": number,
  "language": string,
  "reply": string
}
`;
}

function applyGeminiRateLimitCooldown(meta?: GeminiCallMeta): boolean {
  if (!meta?.rateLimited) return false;
  if (meta.statuses?.includes(429)) {
    geminiTtsRateLimitedUntil = Date.now() + GEMINI_TTS_COOLDOWN_MS;
  }
  return true;
}

// Multimodal Audio + Intent Pipeline
app.post('/api/transcribe-and-classify', async (req: Request, res: Response) => {
  const {
    audioBase64,
    mimeType,
    language,
    pendingAction,
    acousticMeta,
    context
  } = req.body || {};
  const langKey = language || 'hi-IN';

  const resolvedContext = {
    localTime:
      context?.localTime ||
      new Date().toLocaleString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }),
    savedMemories: context?.savedMemories || [],
    todayMedicines: context?.todayMedicines || [],
    activePrescriptions: context?.activePrescriptions || [],
    todayHydration: context?.todayHydration || null,
    recentHistory: context?.recentHistory || []
  };

  if (!audioBase64) {
    return res.json({
      mode: 'offline',
      sttEngine: 'offline',
      keyConfigured: Boolean(isSarvamKeySet() || isGeminiKeySet()),
      message: 'Audio missing — fallback to client'
    });
  }

  if (!isSarvamKeySet() && !isGeminiKeySet()) {
    return res.json({
      mode: 'offline',
      sttEngine: 'offline',
      keyConfigured: false,
      message: 'AI key not set — fallback to offline mode'
    });
  }

  const cleanMimeType = (mimeType || 'audio/webm').split(';')[0].trim() || 'audio/webm';
  const meta = getDialectProfile(langKey);
  let geminiRateLimited = false;

  // PATH 1: Sarvam saaras:v4 STT (codemix) -> Gemini reasoning (or Detective Rescue if Gemini absent)
  if (isSarvamKeySet()) {
    const sarvamKey = process.env.SARVAM_API_KEY!.trim();
    try {
      const audioBuffer = Buffer.from(audioBase64, 'base64');
      const ext = cleanMimeType.includes('mp4')
        ? 'mp4'
        : cleanMimeType.includes('wav')
        ? 'wav'
        : 'webm';
      const keytermPrompt = buildSarvamPromptKeyterms(langKey, resolvedContext.savedMemories);
      const sarvamLangs = langKey === 'or-IN' ? ['or-IN', 'od-IN'] : [meta.sarvamCode];
      const promptModes = [true, false];

      let sarvamTranscript = '';
      outerSarvam: for (const code of sarvamLangs) {
        for (const includePrompt of promptModes) {
          const formData = new FormData();
          formData.append('file', new Blob([audioBuffer], { type: cleanMimeType }), `recording.${ext}`);
          formData.append('model', 'saaras:v4');
          formData.append('mode', 'codemix');
          formData.append('language_code', code);
          if (includePrompt && keytermPrompt) {
            formData.append('prompt', keytermPrompt);
          }

          const sarvamResp = await fetch('https://api.sarvam.ai/speech-to-text', {
            method: 'POST',
            headers: { 'api-subscription-key': sarvamKey },
            body: formData,
            signal: AbortSignal.timeout(12000)
          });

          if (sarvamResp.ok) {
            const sarvamData = await sarvamResp.json();
            sarvamTranscript = (sarvamData?.transcript || '').trim();
            break outerSarvam;
          } else {
            const errBody = await sarvamResp.text();
            recordServerError(`Sarvam STT (${code}/prompt=${includePrompt})`, `HTTP ${sarvamResp.status} ${errBody}`);
            if (sarvamResp.status !== 400) break outerSarvam;
          }
        }
      }

      if (sarvamTranscript && isGeminiKeySet()) {
        const rawKey = process.env.GEMINI_API_KEY!.trim();
        const models = getClassificationModels();
        const promptText = buildClassificationPrompt(
          langKey,
          pendingAction,
          resolvedContext,
          sarvamTranscript,
          acousticMeta
        );
        const path1Meta: GeminiCallMeta = {};
        const data = await callGeminiWithFallback(
          models,
          {
            contents: [{ parts: [{ text: promptText }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
          },
          rawKey,
          'Gemini Intent (Sarvam Transcript)',
          path1Meta
        );
        if (!data && applyGeminiRateLimitCooldown(path1Meta)) {
          geminiRateLimited = true;
        }

        const rawContent = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawContent) {
          try {
            const rawParsed = parseClassificationJson(rawContent);
            const parsed = rescueAndValidateIntent(
              rawParsed,
              resolvedContext,
              langKey,
              sarvamTranscript,
              pendingAction
            );
            const finalReply = parsed.reply || '';
            prewarmTtsReply(finalReply, parsed.language || langKey, req.body?.speechRate);
            return res.json({
              mode: 'gemini',
              sttEngine: 'sarvam-saaras-v4',
              engine: 'gemini',
              model: data?._usedModel || models[0],
              detectedTone: parsed.detectedTone,
              rescueApplied: parsed.rescueApplied,
              keyConfigured: true,
              transcript: parsed.transcript || sarvamTranscript,
              intent: parsed.intent,
              slots: parsed.slots || {},
              confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.92,
              language: parsed.language || langKey,
              reply: finalReply
            });
          } catch (parseErr) {
            recordServerError('Sarvam+Gemini JSON Parse', parseErr);
          }
        }
      }

      if (sarvamTranscript) {
        const detectiveRescue = rescueAndValidateIntent(
          { transcript: sarvamTranscript, intent: 'unknown', reply: '' },
          resolvedContext,
          langKey,
          sarvamTranscript,
          pendingAction
        );
        if (detectiveRescue.intent && detectiveRescue.intent !== 'unknown') {
          const rescuedReply = detectiveRescue.reply || '';
          prewarmTtsReply(rescuedReply, langKey, req.body?.speechRate);
          return res.json({
            mode: 'gemini',
            sttEngine: 'sarvam-saaras-v4',
            engine: 'offline',
            model: 'detective-engine',
            rescueApplied: detectiveRescue.rescueApplied || 'detective-offline',
            keyConfigured: true,
            transcript: sarvamTranscript,
            intent: detectiveRescue.intent,
            slots: detectiveRescue.slots || {},
            confidence: detectiveRescue.confidence || 0.9,
            language: langKey,
            reply: rescuedReply
          });
        }
        return res.json({
          mode: 'sarvam-transcript',
          sttEngine: 'sarvam-saaras-v4',
          engine: 'offline',
          keyConfigured: true,
          rateLimited: geminiRateLimited,
          transcript: sarvamTranscript,
          language: langKey
        });
      }
    } catch (err) {
      recordServerError('Sarvam STT', err);
    }
  }

  // PATH 2: Gemini Direct Multimodal Audio STT + Active Brain Classification
  if (isGeminiKeySet()) {
    const rawKey = process.env.GEMINI_API_KEY!.trim();
    const models = getClassificationModels();

    const promptText = buildClassificationPrompt(
      langKey,
      pendingAction,
      resolvedContext,
      undefined,
      acousticMeta
    );
    const path2Meta: GeminiCallMeta = {};
    const data = await callGeminiWithFallback(
      models,
      {
        contents: [
          {
            parts: [
              { text: promptText },
              {
                inlineData: {
                  mimeType: cleanMimeType,
                  data: audioBase64
                }
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1
        }
      },
      rawKey,
      'Gemini Multimodal STT',
      path2Meta
    );
    if (!data && applyGeminiRateLimitCooldown(path2Meta)) {
      geminiRateLimited = true;
    }

    const rawContent = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (rawContent) {
      try {
        const rawParsed = parseClassificationJson(rawContent);
        const parsed = rescueAndValidateIntent(rawParsed, resolvedContext, langKey, '', pendingAction);
        const finalReply = parsed.reply || '';
        prewarmTtsReply(finalReply, parsed.language || langKey, req.body?.speechRate);
        return res.json({
          mode: 'gemini',
          sttEngine: 'gemini-audio',
          engine: 'gemini',
          model: data?._usedModel || models[0],
          detectedTone: parsed.detectedTone,
          rescueApplied: parsed.rescueApplied,
          keyConfigured: true,
          transcript: parsed.transcript || '',
          intent: parsed.intent,
          slots: parsed.slots || {},
          confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.92,
          language: parsed.language || langKey,
          reply: finalReply
        });
      } catch (parseErr) {
        recordServerError('Gemini STT JSON Parse', parseErr);
      }
    }
  }

  if (geminiRateLimited) {
    return res.json({
      mode: 'offline',
      sttEngine: 'offline',
      keyConfigured: Boolean(isGeminiKeySet() || isSarvamKeySet()),
      rateLimited: true,
      error: 'Gemini API quota/high-demand limit reached',
      serverError: lastServerError || 'Gemini API quota/high-demand limit reached'
    });
  }

  return res.json({
    mode: 'offline',
    sttEngine: 'offline',
    keyConfigured: Boolean(isGeminiKeySet() || isSarvamKeySet()),
    error: lastServerError || 'Cloud speech transcription failed — falling back offline',
    serverError: lastServerError || 'Cloud speech transcription failed'
  });
});

// Text-only Classify endpoint
app.post('/api/classify', async (req: Request, res: Response) => {
  const { transcript, language, pendingConfirmation, context } = req.body || {};
  const langKey = language || 'hi-IN';

  if (!isGeminiKeySet() || !transcript) {
    return res.json({
      mode: 'offline',
      keyConfigured: isGeminiKeySet(),
      message: isGeminiKeySet() ? 'Transcript empty' : 'AI key not set — using offline mode',
      transcript,
      language: langKey,
      pendingConfirmation
    });
  }

  const rawKey = process.env.GEMINI_API_KEY!.trim();
  const models = getClassificationModels();
  const localTime =
    context?.localTime ||
    new Date().toLocaleString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });

  const mergedContext = { ...(context || {}), localTime };
  const promptText = buildClassificationPrompt(
    langKey,
    pendingConfirmation ? 'awaiting_confirmation' : null,
    mergedContext,
    transcript
  );

  const classifyMeta: GeminiCallMeta = {};
  const data = await callGeminiWithFallback(
    models,
    {
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
    },
    rawKey,
    'Gemini Text Classify',
    classifyMeta
  );
  const classifyRateLimited = !data && applyGeminiRateLimitCooldown(classifyMeta);

  const rawContent = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (rawContent) {
    try {
      const rawParsed = parseClassificationJson(rawContent);
      const parsed = rescueAndValidateIntent(rawParsed, mergedContext, langKey, transcript);
      const finalReply = parsed.reply || '';
      prewarmTtsReply(finalReply, parsed.language || langKey, req.body?.speechRate);
      return res.json({
        mode: 'gemini',
        engine: 'gemini',
        model: data?._usedModel || models[0],
        detectedTone: parsed.detectedTone,
        rescueApplied: parsed.rescueApplied,
        keyConfigured: true,
        transcript: parsed.transcript || transcript,
        intent: parsed.intent,
        slots: parsed.slots || {},
        confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.9,
        language: parsed.language || langKey,
        reply: finalReply
      });
    } catch (parseErr) {
      recordServerError('Text Classify Parse', parseErr);
    }
  }

  return res.json({
    mode: 'offline',
    keyConfigured: true,
    rateLimited: classifyRateLimited || undefined,
    error: classifyRateLimited ? 'Gemini API quota/high-demand limit reached' : lastServerError,
    serverError: lastServerError,
    transcript,
    language: langKey
  });
});

// Serve Vite build static assets
const distPath = path.resolve(__dirname, '../dist');
app.use(express.static(distPath));

// Fallback to index.html for SPA routing
app.get('*', (_req: Request, res: Response) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Tarang Server] running on http://0.0.0.0:${PORT}`);
});
