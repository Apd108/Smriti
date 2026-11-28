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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '15mb' }));

// Track latest non-secret server diagnostic error for the Debug Inspector
let lastServerError: string | null = null;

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

// Server-side in-memory LRU TTS cache (max 80 entries, keyed by language|speechRate|text)
interface TtsCacheEntry {
  buffer: Buffer;
  contentType: string;
  engine: string;
}
const TTS_CACHE_MAX = 80;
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

const LANGUAGE_META: Record<
  string,
  { name: string; script: string; honorificNote: string; sarvamCode: string }
> = {
  'hi-IN': {
    name: 'Hindi',
    script: 'Devanagari (हिन्दी)',
    honorificNote: 'Use warm, respectful आप phrasing.',
    sarvamCode: 'hi-IN'
  },
  'ta-IN': {
    name: 'Tamil',
    script: 'Tamil (தமிழ்)',
    honorificNote: 'Use warm, respectful நீங்கள் phrasing.',
    sarvamCode: 'ta-IN'
  },
  'te-IN': {
    name: 'Telugu',
    script: 'Telugu (తెలుగు)',
    honorificNote: 'Use warm, respectful మీరు phrasing.',
    sarvamCode: 'te-IN'
  },
  'bn-IN': {
    name: 'Bengali',
    script: 'Bengali (বাংলা)',
    honorificNote: 'Use warm, respectful আপনি phrasing.',
    sarvamCode: 'bn-IN'
  },
  'mr-IN': {
    name: 'Marathi',
    script: 'Devanagari (मराठी)',
    honorificNote: 'Use warm, respectful तुम्ही/आपण phrasing.',
    sarvamCode: 'mr-IN'
  },
  'or-IN': {
    name: 'Odia',
    script: 'Odia (ଓଡ଼ିଆ)',
    honorificNote: 'Use respectful ଆପଣ/ତୁମେ phrasing.',
    sarvamCode: 'od-IN' // Sarvam requires od-IN for Odia
  },
  'ml-IN': {
    name: 'Malayalam',
    script: 'Malayalam (മലയാളം)',
    honorificNote: 'Use respectful നിങ്ങൾ/ചേച്ചി/അമ്മേ-friendly polite phrasing.',
    sarvamCode: 'ml-IN'
  }
};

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
  'explain_document',
  'sos_help',
  'speak_slower',
  'speak_faster',
  'bigger_text',
  'normal_text',
  'daily_recap',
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

async function callGeminiWithFallback(
  models: string[],
  payload: Record<string, any>,
  rawKey: string,
  contextTag: string
): Promise<any | null> {
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${rawKey}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (resp.ok) {
        return await resp.json();
      }

      const errText = await resp.text();
      recordServerError(`${contextTag} (${model})`, `HTTP ${resp.status} ${errText}`);

      if (resp.status === 404 || resp.status === 429 || resp.status >= 500) {
        continue;
      }
      return null;
    } catch (err) {
      recordServerError(`${contextTag} (${model})`, err);
    }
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
      }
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

async function fetchEdgeTTS(
  text: string,
  voiceName: string,
  speechRate: 'normal' | 'slow' = 'normal'
): Promise<Buffer | null> {
  try {
    const tts = new MsEdgeTTS({ connectionTimeoutMs: 4000 });
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const rate = speechRate === 'slow' ? '-25%' : '-10%';
    const streamResult = await tts.toStream(text, { rate });
    const audioStream = (streamResult as any).audioStream || streamResult;

    const chunks: Buffer[] = [];
    const edgeBuffer = await new Promise<Buffer>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Edge TTS stream timeout')), 6500);
      audioStream.on('data', (chunk: Buffer) => chunks.push(chunk));
      audioStream.on('end', () => {
        clearTimeout(timeout);
        resolve(Buffer.concat(chunks));
      });
      audioStream.on('error', (err: any) => {
        clearTimeout(timeout);
        reject(err);
      });
    });

    if (edgeBuffer.length > 1000) {
      return edgeBuffer;
    }
  } catch (err) {
    recordServerError(`Edge TTS (${voiceName})`, err);
  }
  return null;
}

function getLocalizedScamReason(
  verdict: 'SCAM' | 'SUSPICIOUS' | 'SAFE',
  language: string
): string {
  if (verdict === 'SCAM') {
    switch (language) {
      case 'ml-IN':
        return 'വ്യാജ കെ.വൈ.സി / ഒ.ടി.പി അല്ലെങ്കിൽ ഭീഷണി ലിങ്ക് വഴി പണം തട്ടാനുള്ള ശ്രമമാണ്.';
      case 'or-IN':
        return 'ନକଲି କେୱାଇସି, ଓଟିପି କିମ୍ବା ଭୟ ଦେଖାଇ ଠକେଇ କରିବାକୁ ଚେଷ୍ଟା କରାଯାଉଛି।';
      case 'ta-IN':
        return 'போலி கேஒய்சி, ஓடிபி அல்லது மிரட்டல் லிங்க் மூலம் மோசடி செய்ய முயற்சி.';
      case 'te-IN':
        return 'నకిలీ కేవైసీ, ఓటీపీ లేదా బెదిరింపు లింక్ ద్వారా మోసం చేసే ప్రయత్నం.';
      case 'bn-IN':
        return 'ভুয়ো কেওয়াইসি, ওটিপি বা ভয় দেখিয়ে জালিয়াতির চেষ্টা করা হচ্ছে।';
      case 'mr-IN':
        return 'बनावट केवायसी, ओटीपी किंवा भीती दाखवून फसवणूक करण्याचा प्रयत्न आहे.';
      case 'hi-IN':
      default:
        return 'नकली केवाईसी, ओटीपी या धमकी भरे लिंक के ज़रिए धोखाधड़ी की कोशिश है।';
    }
  }
  if (verdict === 'SUSPICIOUS') {
    switch (language) {
      case 'ml-IN':
        return 'സംശയാസ്പദമായ വിവരങ്ങളോ ലിങ്കോ ഇതിൽ അടങ്ങിയിട്ടുണ്ട്.';
      case 'or-IN':
        return 'ଏଥିରେ ସନ୍ଦେହଜନକ ଲିଙ୍କ୍ କିମ୍ବା ଅଜଣା ଦାବି ରହିଛି।';
      case 'ta-IN':
        return 'இதில் சந்தேகத்திற்கிடமான தகவல் அல்லது லிங்க் உள்ளது.';
      case 'te-IN':
        return 'ఇందులో అనుమానాస్పద సమాచారం లేదా లింక్ ఉంది.';
      case 'bn-IN':
        return 'এতে সন্দেহজনক তথ্য বা লিঙ্ক রয়েছে।';
      case 'mr-IN':
        return 'यामध्ये संशयास्पद माहिती किंवा लिंक आहे.';
      case 'hi-IN':
      default:
        return 'इसमें संदिग्ध जानकारी या अनजान लिंक शामिल है।';
    }
  }
  switch (language) {
    case 'ml-IN':
      return 'സാധാരണ ഇടപാട് അല്ലെങ്കിൽ കുടുംബ സന്ദേശം പോലെ തോന്നുന്നു.';
    case 'or-IN':
      return 'ଏହା ସାଧାରଣ ବ୍ୟାଙ୍କ ସୂଚନା କିମ୍ବା ପରିବାର ବାର୍ତ୍ତା ପରି ଲାଗୁଛି।';
    case 'ta-IN':
      return 'இது சாதாரண வங்கி அறிவிப்பு அல்லது குடும்ப செய்தி போல் தெரிகிறது.';
    case 'te-IN':
      return 'ఇది సాధారణ బ్యాంక్ సమాచారం లేదా కుటుంబ సందేశంలా ఉంది.';
    case 'bn-IN':
      return 'এটি সাধারণ লেনদেন বা পরিবারের বার্তার মতো মনে হচ্ছে।';
    case 'mr-IN':
      return 'हा नेहमीचा व्यवहार किंवा कुटुंबाचा सुरक्षित मेसेज वाटतो.';
    case 'hi-IN':
    default:
      return 'यह सामान्य लेन-देन या परिवार का सुरक्षित संदेश लग रहा है।';
  }
}

// Local heuristic scam detection engine (zero-key offline engine)
function scoreScamOffline(
  messageText: string,
  sender: string,
  language: string
): {
  verdict: 'SCAM' | 'SUSPICIOUS' | 'SAFE';
  reason: string;
  spokenReply: string;
} {
  const lower = (messageText + ' ' + sender).toLowerCase();
  let score = 0;

  if (/digital arrest|police.*video|police.*call|\bcbi\b|\bncb\b|customs.*parcel|arrest warrant|trai.*disconnect|aadhaar.*block|sim.*block|money laundering/i.test(lower)) {
    score += 3;
  }

  if (/urgent|immediately|within 2 hours|in 2 hours|account.*block|deactivat|suspended|closed/i.test(lower)) {
    score += 2;
  }

  if (/\botp\b|asking.*otp|share.*otp|6-digit otp|send.*otp|otp.*receive|enter otp|verify otp|upi.*pin|share.*pin/i.test(lower)) {
    score += 3;
  }

  if (/http:\/\/|bit\.ly|tinyurl|\.in\/|-verify|-kyc|verify-now/i.test(lower)) {
    score += 2;
  }

  if (/won rs|cashback|lottery|congratulations|claim reward|50,000/i.test(lower)) {
    score += 2;
  }

  if (/kyc.*expired|update.*kyc|sbi.*kyc/i.test(lower)) {
    score += 2;
  }

  let verdict: 'SCAM' | 'SUSPICIOUS' | 'SAFE' = 'SAFE';
  if (score >= 3) {
    verdict = 'SCAM';
  } else if (score >= 1) {
    verdict = 'SUSPICIOUS';
  }

  const reason = getLocalizedScamReason(verdict, language);

  let spokenReply = '';
  if (verdict === 'SCAM') {
    switch (language) {
      case 'ml-IN':
        spokenReply =
          'ഒ.ടി.പി പറയരുത്, പണം അയക്കരുത്. ഇതൊരു തട്ടിപ്പാണ്. പ്രിയയ്ക്ക് അറിയിപ്പ് അയച്ചു.';
        break;
      case 'or-IN':
        spokenReply =
          'ସାବଧାନ! ଏହା ଏକ ବିପଦପୂର୍ଣ୍ଣ ଠକେଇ ଅଟେ। କାହାକୁ ଓଟିପି ଦିଅନ୍ତୁ ନାହିଁ କିମ୍ବା ଲିଙ୍କ୍ ଖୋଲନ୍ତୁ ନାହିଁ। ପ୍ରିୟାଙ୍କୁ ଖବର ପଠାଯାଇଛି।';
        break;
      case 'ta-IN':
        spokenReply =
          'எச்சரிக்கை! இது ஒரு மோசடி செய்தி. ஓடிபி பகிராதீர்கள், லிங்க் தொடாதீர்கள். பிரியாவுக்கு எச்சரிக்கை அனுப்பப்பட்டுள்ளது.';
        break;
      case 'te-IN':
        spokenReply =
          'హెచ్చరిక! ఇది ప్రమాదకరమైన మోసం. ఓటీపీ ఎవరికీ చెప్పవద్దు. ప్రియాకు సమాచారం పంపాము.';
        break;
      case 'bn-IN':
        spokenReply =
          'সাবধান! এটি একটি জালিয়াতি বার্তা। কাউকে ওটিপি দেবেন না বা লিঙ্কে হাত দেবেন না। প্রিয়াকে সতর্কবার্তা পাঠানো হয়েছে।';
        break;
      case 'mr-IN':
        spokenReply =
          'सावधान! हा एक फसवणुकीचा मेसेज आहे. कोणालाही ओटीपी शेअर करू नका. प्रियाला अलर्ट पाठवला आहे.';
        break;
      case 'hi-IN':
      default:
        spokenReply =
          'सावधान! यह एक ख़तरनाक फ्रॉड मैसेज है। किसी को ओटीपी मत बताइए और लिंक पर क्लिक मत कीजिए। प्रिया को अलर्ट भेज दिया गया है।';
        break;
    }
  } else if (verdict === 'SUSPICIOUS') {
    switch (language) {
      case 'ml-IN':
        spokenReply = 'എനിക്ക് ഉറപ്പില്ല. ഒന്നും പങ്കുവെക്കരുത്. പ്രിയയോട് ചോദിക്കൂ.';
        break;
      case 'or-IN':
        spokenReply = 'ମୁଁ ନିଶ୍ଚିତ ନୁହେଁ। କିଛି ସେୟାର କରନ୍ତୁ ନାହିଁ। ପ୍ରିୟାଙ୍କୁ ପଚାରନ୍ତୁ।';
        break;
      case 'ta-IN':
        spokenReply = 'எனக்கு சந்தேகமாக உள்ளது. எதையும் பகிராதீர்கள். பிரியாவிடம் கேளுங்கள்.';
        break;
      case 'te-IN':
        spokenReply = 'నాకు అనుమానంగా ఉంది. ఏమీ పంచుకోవద్దు. ప్రియాని అడగండి.';
        break;
      case 'bn-IN':
        spokenReply = 'আমি নিশ্চিত নই। কোনো তথ্য দেবেন না। প্রিয়াকে জিজ্ঞাসা করুন।';
        break;
      case 'mr-IN':
        spokenReply = 'मला खात्री नाही. काहीही शेअर करू नका. आधी प्रियाला विचारा.';
        break;
      case 'hi-IN':
      default:
        spokenReply = 'मुझे संदेह है। कुछ भी शेयर मत कीजिए। पहले प्रिया से पूछ लीजिए।';
        break;
    }
  } else {
    switch (language) {
      case 'ml-IN':
        spokenReply = 'ഇത് സുരക്ഷിതമാണെന്ന് തോന്നുന്നു.';
        break;
      case 'or-IN':
        spokenReply = 'ଏହି ମେସେଜ୍ ସୁରକ୍ଷିତ ଏବଂ ସାଧାରଣ ଜଣାପଡୁଛି।';
        break;
      case 'ta-IN':
        spokenReply = 'இந்த செய்தி பாதுகாப்பாக தெரிகிறது.';
        break;
      case 'te-IN':
        spokenReply = 'ఈ మెసేజ్ సురక్షితంగా కనిపిస్తోంది.';
        break;
      case 'bn-IN':
        spokenReply = 'এই বার্তাটি নিরাপদ মনে হচ্ছে।';
        break;
      case 'mr-IN':
        spokenReply = 'हा मेसेज सुरक्षित वाटत आहे.';
        break;
      case 'hi-IN':
      default:
        spokenReply = 'यह मैसेज सुरक्षित और सामान्य लग रहा है।';
        break;
    }
  }

  return { verdict, reason, spokenReply };
}

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  const geminiConfigured = isGeminiKeySet();
  const sarvamConfigured = isSarvamKeySet();
  const activeModel = process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash';

  res.json({
    ok: true,
    keyConfigured: Boolean(geminiConfigured || sarvamConfigured),
    geminiConfigured,
    sarvamConfigured,
    model: activeModel,
    ttsCacheEntries: ttsCache.size,
    lastError: lastServerError
  });
});

// Mother-Tongue Scam Check Endpoint
app.post('/api/scam-check', async (req: Request, res: Response) => {
  const { message, language } = req.body || {};
  const messageText = typeof message === 'string' ? message : message?.text || '';
  const sender = typeof message === 'object' ? message?.sender || '' : '';
  const langKey = language || 'hi-IN';
  const meta = LANGUAGE_META[langKey] || LANGUAGE_META['hi-IN'];

  if (isGeminiKeySet()) {
    const rawKey = process.env.GEMINI_API_KEY!.trim();
    const models = Array.from(
      new Set([
        process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash',
        'gemini-3.8-flash',
        'gemini-3.5-flash-lite'
      ])
    );

    const promptText = `
You are the Scam Detection Shield for "Smriti", protecting Indian seniors (60+) from digital fraud.
Sender: "${sender}"
Message: "${messageText}"
Target User Language: ${meta.name} (${langKey}), Native Script: ${meta.script}.

Analyze the message strictly for:
1. Fake KYC expiration threats.
2. OTP/PIN theft or requests to share codes.
3. Electricity bill/cashback/lottery scams.
4. Unofficial HTTP/shortened phishing links.
5. Legitimate bank transaction alerts (with masked A/c XX4821 and official helpline), genuine delivery updates, or family messages.

Output strictly JSON:
{
  "verdict": "SCAM" | "SUSPICIOUS" | "SAFE",
  "reason": string (short 1 clear sentence in PURE ${meta.script} explaining why — NEVER use English prose if the target language is not English),
  "spokenReply": string (warm, clear, urgent if SCAM, max 2 short sentences in PURE ${meta.script} script ONLY — no English prose unless saying OTP in native phonetics. ${meta.honorificNote})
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
        return res.json({
          verdict: parsed.verdict || 'SAFE',
          reason: parsed.reason || 'Analyzed via Gemini',
          spokenReply: parsed.spokenReply || ''
        });
      } catch (parseErr) {
        recordServerError('Scam Check JSON Parse', parseErr);
      }
    }
  }

  const result = scoreScamOffline(messageText, sender, langKey);
  return res.json(result);
});

// Feature 2: Voice-First Prescription, Bill & Medicine Strip Explainer
app.post('/api/explain-document', async (req: Request, res: Response) => {
  const { imageBase64, mimeType, presetId, language } = req.body || {};
  const langKey = language || 'hi-IN';
  const meta = LANGUAGE_META[langKey] || LANGUAGE_META['hi-IN'];

  // Fast preset path (works in BOTH Cloud AI & Zero-Key Offline Docker mode)
  if (presetId && PRESET_DOCUMENT_EXPLANATIONS[presetId as ServerPresetId]) {
    const byLang = PRESET_DOCUMENT_EXPLANATIONS[presetId as ServerPresetId];
    const explanation = byLang[langKey] || byLang['hi-IN'];
    return res.json(explanation);
  }

  if (imageBase64 && typeof imageBase64 === 'string') {
    if (!isGeminiKeySet()) {
      const notice = OFFLINE_PHOTO_NEEDED_NOTICE[langKey] || OFFLINE_PHOTO_NEEDED_NOTICE['hi-IN'];
      return res.json({ ...notice, needsKey: true });
    }

    const rawKey = process.env.GEMINI_API_KEY!.trim();
    const cleanB64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    const cleanMime = (mimeType || 'image/jpeg').split(';')[0].trim() || 'image/jpeg';
    const models = Array.from(
      new Set([
        process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash',
        'gemini-3.5-flash-lite'
      ])
    );

    const promptText = `
You are Smriti, helping an Indian senior citizen (60+) understand a photo of a medicine strip, doctor prescription, or electricity/utility bill.
Active User Language: ${meta.name} (${langKey}), Native Script: ${meta.script}. ${meta.honorificNote}

Look at the image carefully and output strictly JSON:
{
  "title": string (short clear title in ${meta.script}),
  "summarySpoken": string (warm, jargon-free 2 short sentences explaining clearly what this is, how/when to take it OR amount & due date, in PURE ${meta.script}),
  "keyPoints": string[] (2 to 3 ultra-simple bullet points in ${meta.script}),
  "medicineKey": "bp_tablet" | "sugar_tablet" | "thyroid_tablet" | "heart_tablet" | "general_medicine" | null,
  "canSaveAsMedicine": boolean (true if it is a medicine strip or prescription),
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
        return res.json({
          title: parsed.title || 'Document Summary',
          summarySpoken: parsed.summarySpoken || '',
          keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
          medicineKey: parsed.medicineKey || undefined,
          canSaveAsMedicine: Boolean(parsed.canSaveAsMedicine),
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

// Native TTS Pipeline with Server-Side LRU Cache
app.post('/api/tts', async (req: Request, res: Response) => {
  const { text, language, speechRate } = req.body || {};
  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'Text is required' });
  }

  const cleanText = text.trim();
  const langKey = language || 'hi-IN';
  const rateMode: 'normal' | 'slow' = speechRate === 'slow' ? 'slow' : 'normal';
  const meta = LANGUAGE_META[langKey] || LANGUAGE_META['hi-IN'];

  const cacheKey = `${langKey}|${rateMode}|${cleanText}`;
  const cached = getCachedTts(cacheKey);
  if (cached) {
    res.setHeader('Content-Type', cached.contentType);
    res.setHeader('Content-Length', cached.buffer.length);
    res.setHeader('X-TTS-Engine', cached.engine);
    res.setHeader('X-TTS-Cache', 'HIT');
    return res.end(cached.buffer);
  }

  const sendCachedAndEnd = (buffer: Buffer, contentType: string, engine: string) => {
    setCachedTts(cacheKey, { buffer, contentType, engine });
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', buffer.length);
    res.setHeader('X-TTS-Engine', engine);
    res.setHeader('X-TTS-Cache', 'MISS');
    return res.end(buffer);
  };

  // PRIORITY 1: Sarvam AI bulbul:v3
  if (isSarvamKeySet()) {
    const sarvamKey = process.env.SARVAM_API_KEY!.trim();
    try {
      const resp = await fetch('https://api.sarvam.ai/text-to-speech', {
        method: 'POST',
        headers: {
          'api-subscription-key': sarvamKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text: cleanText,
          target_language_code: meta.sarvamCode,
          model: 'bulbul:v3',
          speaker: 'ritu',
          pace: rateMode === 'slow' ? 0.72 : 0.85,
          output_audio_codec: 'mp3'
        })
      });

      if (resp.ok) {
        const data = await resp.json();
        const b64 = data?.audios?.[0];
        if (b64) {
          const audioBuf = Buffer.from(b64, 'base64');
          if (audioBuf.length > 1000) {
            return sendCachedAndEnd(audioBuf, 'audio/mpeg', 'sarvam-bulbul-v3');
          }
        }
      } else {
        const errBody = await resp.text();
        recordServerError('Sarvam TTS', `HTTP ${resp.status} ${errBody}`);
      }
    } catch (err) {
      recordServerError('Sarvam TTS', err);
    }
  }

  // PRIORITY 2: Gemini 3.8 Native TTS (v1beta, NEVER put English instructions inside part.text!)
  if (isGeminiKeySet()) {
    const rawKey = process.env.GEMINI_API_KEY!.trim();
    const ttsModels = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
    const styleDesc =
      rateMode === 'slow'
        ? 'very slow, extra clear, unhurried, warm gentle native Indian voice speaking to an elderly person'
        : 'warm, calm, gentle, slow and clear native Indian voice speaking to an elderly person';

    for (const model of ttsModels) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${rawKey}`;

      const attemptPayloads = [
        {
          label: 'speechMetadata+voice',
          body: {
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: cleanText,
                    speechMetadata: { style: styleDesc }
                  }
                ]
              }
            ],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: { voice: 'Kore' }
              }
            }
          }
        },
        {
          label: 'prebuiltVoiceConfig',
          body: {
            contents: [
              {
                role: 'user',
                parts: [{ text: cleanText }]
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

      for (let i = 0; i < attemptPayloads.length; i++) {
        const attempt = attemptPayloads[i];
        try {
          const resp = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(attempt.body)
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
                return sendCachedAndEnd(outputBuffer, contentType, 'gemini-3.8-tts');
              }
            }
            recordServerError(`Gemini TTS (${model})`, 'Response contained no valid audio bytes');
            break;
          } else {
            const errBody = await resp.text();
            recordServerError(`Gemini TTS (${model}/${attempt.label})`, `HTTP ${resp.status} ${errBody}`);
            if (resp.status === 400 && i === 0) {
              continue;
            }
            break;
          }
        } catch (err) {
          recordServerError(`Gemini TTS (${model}/${attempt.label})`, err);
          break;
        }
      }
    }
  }

  // PRIORITY 3: Zero-key / Offline Fallbacks
  const voiceName = NEURAL_VOICES[langKey] || 'hi-IN-SwaraNeural';
  const edgeBuffer = await fetchEdgeTTS(cleanText, voiceName, rateMode);
  if (edgeBuffer && edgeBuffer.length > 1000) {
    return sendCachedAndEnd(edgeBuffer, 'audio/mpeg', 'edge-neural');
  }

  // Odia must NEVER fall back to Google Translate Hindi or English browser voice
  if (langKey === 'or-IN') {
    return res.status(503).json({
      error: 'Odia TTS requires GEMINI_API_KEY or SARVAM_API_KEY',
      engine: 'none'
    });
  }

  const googleBuffer = await fetchGoogleTTS(cleanText, langKey);
  if (googleBuffer && googleBuffer.length > 1000) {
    return sendCachedAndEnd(googleBuffer, 'audio/mpeg', 'google-tts');
  }

  return res.status(503).json({
    error: lastServerError || 'Server TTS unavailable',
    engine: 'none'
  });
});

function buildClassificationPrompt(
  language: string,
  pendingAction: any,
  contextPayload: any,
  providedTranscript?: string
): string {
  const meta = LANGUAGE_META[language] || LANGUAGE_META['hi-IN'];
  const pendingStr =
    typeof pendingAction === 'string'
      ? pendingAction
      : pendingAction?.type
      ? JSON.stringify(pendingAction)
      : 'null';

  const safeContext = {
    localTime: contextPayload?.localTime || new Date().toLocaleString(),
    savedMemories: Array.isArray(contextPayload?.savedMemories)
      ? contextPayload.savedMemories
      : [],
    todayMedicines: Array.isArray(contextPayload?.todayMedicines)
      ? contextPayload.todayMedicines
      : [],
    recentHistory: Array.isArray(contextPayload?.recentHistory)
      ? contextPayload.recentHistory
      : []
  };

  return `
ROLE: You are Smriti, a warm, calm, respectful voice companion for an Indian senior citizen (60+).
Active language: ${meta.name} (${language}).
Current local time: ${safeContext.localTime}.
Pending confirmation context: ${pendingStr}.
Active context JSON (savedMemories, todayMedicines, recentHistory):
${JSON.stringify(safeContext)}

${
  providedTranscript
    ? `USER TRANSCRIPT: "${providedTranscript}"`
    : `AUDIO INPUT: Listen directly and closely to the attached user audio.`
}

FAST SPEECH & REGIONAL DIALECT COMPREHENSION:
Listen phonetically to natural, fast, colloquial, elderly, or softly spoken speech — NEVER expect textbook phrasing. Explicitly handle all regional varieties + English code-mixing:
- Malayalam (ml-IN): South Malayalam / Trivandrum-Kollam (enthuva, evideya, cheytho, poyille, njaan, enikku, chavi/thakkol, marunnu, vayya, aano, eda/mole, kanunnilla, kazhikkano), Central / Kottayam-Thrissur (entha, evida, vachirunnu, kazhicho, eduthu), Malabar / Kozhikode-Kannur (enthaanu, evideyaanu, ijju, nammal, kittunnilla, poyi), plus Manglish.
- Odia (or-IN): Coastal Odia / Cuttack-Puri-Bhubaneswar (kouthi, kana, kahili, rakhithili, chabi, bhal laguni, khaibi ki), Western / Sambalpuri Odia (kene, kana, rakhichhe, khaili, bhal nai lagbar, mui), Southern Odia, plus Odia-English mix.
- Tamil (ta-IN): Spoken Chennai, Madurai/Southern, and Kongu/Coimbatore colloquial Tamil.
- Telugu (te-IN): Spoken Telangana, Coastal Andhra, and Rayalaseema Telugu.
- Bengali (bn-IN): Spoken Kolkata/West Bengal and East Bengali/Bangal colloquial forms.
- Marathi (mr-IN): Spoken Pune, Mumbai, Vidarbha, and Konkani-inflected Marathi.
- Hindi (hi-IN): Colloquial North/Central/UP/Bihar/Mumbai Hindi and Hinglish.

VERBATIM NATIVE TRANSCRIPTION:
${
  providedTranscript
    ? `Preserve/normalize transcript cleanly in ${meta.script}.`
    : `Transcribe verbatim in the active language's native script (${meta.script} — ଓଡ଼ିଆ for or-IN, മലയാളം for ml-IN, Devanagari for hi-IN/mr-IN, etc.). NEVER translate Odia or Malayalam into Hindi or English.`
}

NATURAL SPOKEN REGISTER (NOT TEXTBOOK):
Write "reply" in warm, everyday SPOKEN conversational phrasing of ${meta.name} (not stiff formal newspaper/literary language), max 2 short sentences, zero technical jargon. ${meta.honorificNote}

SEMANTIC INTENT RULES & STRICT NEGATIVE CONSTRAINTS:
- "sos_help": Any distress, fall, dizziness, chest pain, or urgent help phrase in any dialect (highest priority).
- "check_medicine": MUST be returned for ANY question asking whether they took OR should take a medicine (e.g. "Should I take my medicine?", "Did I take my tablet?", "Should I take BP pill now or not?", "ମୁଁ ଔଷଧ ଖାଇବି କି ନାହିଁ?", "ഞാൻ മരുന്ന് കഴിക്കണോ വേണ്ടയോ?", "Dawai leni hai kya?"). Check "todayMedicines" accurately: if already taken today, warn them in "reply" that they already took it at that time and should not repeat it; if not in "todayMedicines", clearly say it has not been logged today yet. Extract "medicineKey" ("bp_tablet" | "sugar_tablet" | "thyroid_tablet" | "heart_tablet" | "general_medicine") + native "medicineName"/"item".
- "log_medicine": User states they took or are taking a medicine right now ("I took my BP tablet", "Main BP ki dawai le rahi hoon", "ମୁଁ ବିପି ବଟିକା ଖାଇଲି", "ഞാൻ ബിപി ഗുളിക കഴിച്ചു").
- "check_scam": STRICT RULE — MUST ONLY be returned if the user explicitly mentions a message/SMS, suspicious phone call, OTP, bank/KYC link, police/digital arrest threat, lottery, fraud, or explicitly asks "is this message safe/fake/scam?". NEVER return "check_scam" for medicine, keys, or general health questions! When describing a suspicious call/scam aloud, populate "slots.spokenScamText" with a concise summary of what they described.
- "save_memory": User tells Smriti to remember ANY item, location, event, or visitor ("Plumber Ramesh is coming at 4", "Put my passbook in the blue saree cupboard"). Extract canonical "itemKey" + native "item" and "place".
- "find_memory": User asks about ANY saved item, even indirectly ("Where is the thing I wear to read?" -> match glasses in savedMemories and set "slots.matchedMemoryId" to its exact "id" AND set "slots.itemKey").
- "explain_document": User asks to read/explain a medicine strip, prescription, or utility bill (optional "slots.documentType": "prescription" | "medicine_strip" | "electricity_bill").
- "play_music" / "video_call" / "read_message" / "switch_language" / "speak_slower" / "speak_faster" / "bigger_text" / "normal_text" / "daily_recap" / "yes" / "no".
- "general_answer": Use this for ANY real-world question, follow-up from recentHistory, time/date question (using localTime), simple explanation of everyday terms (OTP, UPI, KYC, WhatsApp), casual warm conversation ("How are you?", "I feel lonely"), or indirect question about savedMemories / todayMedicines.
- "unknown": ONLY if the audio is empty silence, background noise, or genuinely unintelligible.

STRICT GROUNDING & MEDICAL SAFETY RULE:
- NEVER invent a saved memory or medicine dose that is NOT present in savedMemories or todayMedicines. If a pill is not in todayMedicines, say it is not recorded today.
- NEVER prescribe medicines, change dosages, or diagnose illness — for health symptoms, give calm general comfort and suggest calling Priya or their doctor (or trigger sos_help if urgent).

EXACT JSON OUTPUT FORMAT:
Return ONLY valid JSON:
{
  "transcript": string,
  "intent": "save_memory" | "find_memory" | "play_music" | "video_call" | "read_message" | "check_scam" | "switch_language" | "yes" | "no" | "log_medicine" | "check_medicine" | "explain_document" | "sos_help" | "speak_slower" | "speak_faster" | "bigger_text" | "normal_text" | "daily_recap" | "general_answer" | "unknown",
  "slots": {
    "item"?: string,
    "itemKey"?: string,
    "place"?: string,
    "matchedMemoryId"?: string,
    "medicineKey"?: "bp_tablet" | "sugar_tablet" | "thyroid_tablet" | "heart_tablet" | "general_medicine",
    "medicineName"?: string,
    "documentType"?: "prescription" | "medicine_strip" | "electricity_bill",
    "query"?: string,
    "contact"?: string,
    "targetLanguage"?: "hi-IN" | "ta-IN" | "te-IN" | "bn-IN" | "mr-IN" | "or-IN" | "ml-IN",
    "spokenScamText"?: string
  },
  "confidence": number,
  "language": string,
  "reply": string
}
`;
}

// Multimodal Audio + Intent Pipeline
app.post('/api/transcribe-and-classify', async (req: Request, res: Response) => {
  const {
    audioBase64,
    mimeType,
    language,
    pendingAction,
    context
  } = req.body || {};
  const langKey = language || 'hi-IN';

  const resolvedContext = {
    localTime: context?.localTime || new Date().toLocaleString(),
    savedMemories: context?.savedMemories || [],
    todayMedicines: context?.todayMedicines || [],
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
  const meta = LANGUAGE_META[langKey] || LANGUAGE_META['hi-IN'];

  // PATH 1: Sarvam saaras:v4 STT (codemix) -> Gemini or offline classification
  if (isSarvamKeySet()) {
    const sarvamKey = process.env.SARVAM_API_KEY!.trim();
    try {
      const audioBuffer = Buffer.from(audioBase64, 'base64');
      const ext = cleanMimeType.includes('mp4')
        ? 'mp4'
        : cleanMimeType.includes('wav')
        ? 'wav'
        : 'webm';
      const formData = new FormData();
      formData.append('file', new Blob([audioBuffer], { type: cleanMimeType }), `recording.${ext}`);
      formData.append('model', 'saaras:v4');
      formData.append('mode', 'codemix');
      formData.append('language_code', meta.sarvamCode);

      const sarvamResp = await fetch('https://api.sarvam.ai/speech-to-text', {
        method: 'POST',
        headers: { 'api-subscription-key': sarvamKey },
        body: formData
      });

      if (sarvamResp.ok) {
        const sarvamData = await sarvamResp.json();
        const sarvamTranscript = (sarvamData?.transcript || '').trim();

        if (sarvamTranscript && isGeminiKeySet()) {
          const rawKey = process.env.GEMINI_API_KEY!.trim();
          const models = Array.from(
            new Set([
              process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash',
              'gemini-3.5-flash-lite',
              'gemini-2.5-flash'
            ])
          );
          const promptText = buildClassificationPrompt(
            langKey,
            pendingAction,
            resolvedContext,
            sarvamTranscript
          );
          const data = await callGeminiWithFallback(
            models,
            {
              contents: [{ parts: [{ text: promptText }] }],
              generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
            },
            rawKey,
            'Gemini Intent (Sarvam Transcript)'
          );

          const rawContent = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawContent) {
            try {
              const parsed = parseClassificationJson(rawContent);
              return res.json({
                mode: 'gemini',
                sttEngine: 'sarvam-saaras-v4',
                engine: 'gemini',
                keyConfigured: true,
                transcript: parsed.transcript || sarvamTranscript,
                intent: parsed.intent,
                slots: parsed.slots || {},
                confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.92,
                language: parsed.language || langKey,
                reply: parsed.reply || ''
              });
            } catch (parseErr) {
              recordServerError('Sarvam+Gemini JSON Parse', parseErr);
            }
          }
        }

        if (sarvamTranscript) {
          return res.json({
            mode: 'sarvam-transcript',
            sttEngine: 'sarvam-saaras-v4',
            engine: 'offline',
            keyConfigured: true,
            transcript: sarvamTranscript,
            language: langKey
          });
        }
      } else {
        const errBody = await sarvamResp.text();
        recordServerError('Sarvam STT', `HTTP ${sarvamResp.status} ${errBody}`);
      }
    } catch (err) {
      recordServerError('Sarvam STT', err);
    }
  }

  // PATH 2: Gemini Direct Multimodal Audio STT + Active Brain Classification
  if (isGeminiKeySet()) {
    const rawKey = process.env.GEMINI_API_KEY!.trim();
    const primaryModel = process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash';
    const models = Array.from(
      new Set([primaryModel, 'gemini-3.5-flash-lite', 'gemini-2.5-flash'])
    );

    const promptText = buildClassificationPrompt(langKey, pendingAction, resolvedContext);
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
      'Gemini Multimodal STT'
    );

    const rawContent = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (rawContent) {
      try {
        const parsed = parseClassificationJson(rawContent);
        return res.json({
          mode: 'gemini',
          sttEngine: 'gemini-audio',
          engine: 'gemini',
          keyConfigured: true,
          transcript: parsed.transcript || '',
          intent: parsed.intent,
          slots: parsed.slots || {},
          confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.92,
          language: parsed.language || langKey,
          reply: parsed.reply || ''
        });
      } catch (parseErr) {
        recordServerError('Gemini STT JSON Parse', parseErr);
      }
    }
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
  const models = Array.from(
    new Set([
      process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash',
      'gemini-3.5-flash-lite',
      'gemini-2.5-flash'
    ])
  );

  const promptText = buildClassificationPrompt(
    langKey,
    pendingConfirmation ? 'awaiting_confirmation' : null,
    context || {},
    transcript
  );

  const data = await callGeminiWithFallback(
    models,
    {
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
    },
    rawKey,
    'Gemini Text Classify'
  );

  const rawContent = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (rawContent) {
    try {
      const parsed = parseClassificationJson(rawContent);
      return res.json({
        mode: 'gemini',
        engine: 'gemini',
        keyConfigured: true,
        transcript: parsed.transcript || transcript,
        intent: parsed.intent,
        slots: parsed.slots || {},
        confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.9,
        language: parsed.language || langKey,
        reply: parsed.reply || ''
      });
    } catch (parseErr) {
      recordServerError('Text Classify Parse', parseErr);
    }
  }

  return res.json({
    mode: 'offline',
    keyConfigured: true,
    error: lastServerError,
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

app.listen(PORT, () => {
  console.log(`[Smriti Server] running on http://localhost:${PORT}`);
});
