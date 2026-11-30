import { AcousticMeta, LanguageCode, SpeechRatePref } from '../types';
import { playMicStartChime, playMicStopChime } from './earcons';

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
    webkitAudioContext: typeof AudioContext;
  }
}

let speechSessionId = 0;
let inFlightTtsAbort: AbortController | null = null;
let activeAudio: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeAudioFinish: (() => void) | null = null;
let activeTtsEngine = 'none';
let lastTtsCache: 'HIT' | 'MISS' | '-' = '-';
let lastTtsLatencyMs = 0;
let lastTtsError = '';

export function getActiveTtsEngine(): string {
  return activeTtsEngine;
}

export function getLastTtsCache(): 'HIT' | 'MISS' | '-' {
  return lastTtsCache;
}

export function getLastTtsLatencyMs(): number {
  return lastTtsLatencyMs;
}

export function getLastTtsError(): string {
  return lastTtsError;
}

export function getCurrentSpeechSessionId(): number {
  return speechSessionId;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isAudioCaptureSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

export function stopSpeaking(): void {
  speechSessionId++;

  if (inFlightTtsAbort) {
    try {
      inFlightTtsAbort.abort();
    } catch {
      // Ignore
    }
    inFlightTtsAbort = null;
  }

  if (activeAudioFinish) {
    const finishCb = activeAudioFinish;
    activeAudioFinish = null;
    try {
      finishCb();
    } catch {
      // Ignore
    }
  }

  if (activeAudio) {
    try {
      activeAudio.onplay = null;
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio.src = '';
    } catch {
      // Ignore
    }
    activeAudio = null;
  }

  if (activeAudioUrl) {
    try {
      URL.revokeObjectURL(activeAudioUrl);
    } catch {
      // Ignore
    }
    activeAudioUrl = null;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

function findExactLanguageVoice(
  voices: SpeechSynthesisVoice[],
  language: LanguageCode
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  const langPrefix = language.split('-')[0].toLowerCase();
  const allowedPrefixes = language === 'or-IN' ? ['or', 'od'] : [langPrefix];

  const exactMatch = voices.find((v) => v.lang.toLowerCase() === language.toLowerCase());
  if (exactMatch) return exactMatch;

  const prefixMatch = voices.find((v) => {
    const vLang = v.lang.toLowerCase();
    return allowedPrefixes.some(
      (p) => vLang === p || vLang.startsWith(p + '-') || vLang.startsWith(p + '_')
    );
  });
  return prefixMatch || null;
}

function speakBrowserStrict(
  text: string,
  language: LanguageCode,
  targetSessionId: number,
  speechRate: SpeechRatePref,
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> {
  return new Promise((resolve) => {
    if (speechSessionId !== targetSessionId) {
      resolve();
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      activeTtsEngine = 'text-only';
      if (speechSessionId === targetSessionId && onEnd) onEnd();
      resolve();
      return;
    }

    const voices = window.speechSynthesis.getVoices();
    const matchingVoice = findExactLanguageVoice(voices, language);

    // NEVER speak Odia or Malayalam (or any regional language) using an English fallback voice
    if (!matchingVoice) {
      activeTtsEngine = 'text-only';
      if (!lastTtsError) {
        lastTtsError = `No matching device voice for ${language}; showing readable card.`;
      }
      if (speechSessionId === targetSessionId && onEnd) onEnd();
      resolve();
      return;
    }

    activeTtsEngine = `browser-${matchingVoice.lang}`;
    lastTtsCache = '-';

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = matchingVoice;
    utterance.lang = matchingVoice.lang;
    utterance.rate = speechRate === 'slow' ? 0.65 : 0.85;
    utterance.pitch = 1.0;

    let settled = false;
    let safetyTimeoutId: any = null;

    const finish = () => {
      if (!settled) {
        settled = true;
        if (safetyTimeoutId) clearTimeout(safetyTimeoutId);
        if (speechSessionId === targetSessionId && onEnd) onEnd();
        resolve();
      }
    };

    utterance.onstart = () => {
      if (speechSessionId === targetSessionId && onStart) onStart();
    };
    utterance.onend = finish;
    utterance.onerror = finish;

    const wordCount = Math.max(1, text.trim().split(/\s+/).length);
    safetyTimeoutId = setTimeout(finish, Math.max(3500, wordCount * 1400 + 2000));

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      finish();
    }
  });
}

function playAudioBlobForSession(
  audioBlob: Blob,
  targetSessionId: number,
  onStart?: () => void,
  onEnd?: () => void
): Promise<boolean> {
  return new Promise((resolve) => {
    if (speechSessionId !== targetSessionId || audioBlob.size <= 100) {
      resolve(false);
      return;
    }

    const url = URL.createObjectURL(audioBlob);
    activeAudioUrl = url;
    const audio = new Audio(url);
    activeAudio = audio;

    let settled = false;
    const cleanup = (playedOk: boolean) => {
      if (!settled) {
        settled = true;
        audio.onplay = null;
        audio.onended = null;
        audio.onerror = null;
        if (activeAudioFinish === interruptCleanup) {
          activeAudioFinish = null;
        }
        if (activeAudio === audio) {
          activeAudio = null;
        }
        if (activeAudioUrl === url) {
          activeAudioUrl = null;
        }
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore
        }
        if (speechSessionId === targetSessionId && onEnd) {
          onEnd();
        }
        resolve(playedOk);
      }
    };

    const interruptCleanup = () => cleanup(false);
    activeAudioFinish = interruptCleanup;

    audio.onplay = () => {
      if (speechSessionId === targetSessionId && onStart) {
        onStart();
      }
    };
    audio.onended = () => cleanup(true);
    audio.onerror = () => cleanup(false);

    audio.play().catch(() => cleanup(false));
  });
}

export async function playUserVoiceClip(blob: Blob): Promise<void> {
  stopSpeaking();
  const targetSessionId = speechSessionId;

  if (!(blob instanceof Blob) || blob.size <= 0) {
    return;
  }

  const url = URL.createObjectURL(blob);
  activeAudioUrl = url;
  const audio = new Audio(url);
  activeAudio = audio;

  await new Promise<void>((resolve) => {
    let settled = false;
    let safetyTimer: any = null;

    const cleanup = () => {
      if (settled) return;
      settled = true;
      if (safetyTimer) {
        clearTimeout(safetyTimer);
        safetyTimer = null;
      }
      audio.onended = null;
      audio.onerror = null;
      if (activeAudioFinish === cleanup) {
        activeAudioFinish = null;
      }
      if (activeAudio === audio) {
        activeAudio = null;
      }
      if (activeAudioUrl === url) {
        activeAudioUrl = null;
      }
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore
      }
      resolve();
    };

    activeAudioFinish = cleanup;
    audio.onended = cleanup;
    audio.onerror = cleanup;
    safetyTimer = setTimeout(cleanup, 30000);

    if (speechSessionId !== targetSessionId) {
      cleanup();
      return;
    }

    audio.play().catch(() => cleanup());
  });
}

interface FetchedTtsChunk {
  blob: Blob;
  engine: string;
  cache: 'HIT' | 'MISS' | '-';
  latencyMs: number;
}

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

function applyTtsTelemetry(res: FetchedTtsChunk): void {
  activeTtsEngine = res.engine;
  lastTtsCache = res.cache;
  lastTtsLatencyMs = res.latencyMs;
  lastTtsError = '';
}

async function fetchServerTtsChunk(
  text: string,
  language: LanguageCode,
  speechRate: SpeechRatePref,
  targetSessionId: number,
  controller: AbortController
): Promise<FetchedTtsChunk | null> {
  const startedAt = Date.now();
  const timeoutId = setTimeout(() => controller.abort(), 13500);

  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language, speechRate }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (speechSessionId !== targetSessionId) {
      return null;
    }

    if (res.ok && res.headers.get('Content-Type')?.includes('audio')) {
      const engine = res.headers.get('X-TTS-Engine') || 'msedge-tts';
      const cacheHeader = res.headers.get('X-TTS-Cache');
      const cache: 'HIT' | 'MISS' | '-' =
        cacheHeader === 'HIT' || cacheHeader === 'MISS' ? cacheHeader : '-';
      const headerLatency = Number(res.headers.get('X-TTS-Latency-Ms'));
      const latencyMs =
        Number.isFinite(headerLatency) && headerLatency > 0
          ? Math.round(headerLatency)
          : Math.max(1, Date.now() - startedAt);

      const audioBlob = await res.blob();
      if (speechSessionId !== targetSessionId) {
        return null;
      }

      if (audioBlob.size > 200) {
        return { blob: audioBlob, engine, cache, latencyMs };
      }
    } else {
      lastTtsCache = '-';
      try {
        const errData = await res.json();
        lastTtsError = errData?.error || `TTS HTTP ${res.status}`;
        if (errData?.engine) activeTtsEngine = errData.engine;
      } catch {
        lastTtsError = `TTS HTTP ${res.status}`;
      }
    }
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (speechSessionId !== targetSessionId) {
      return null;
    }
    lastTtsCache = '-';
    lastTtsError = err?.message || 'TTS request failed';
  }

  return null;
}

async function fetchAndPlayServerTts(
  text: string,
  language: LanguageCode,
  speechRate: SpeechRatePref,
  targetSessionId: number,
  onStart?: () => void,
  onEnd?: () => void
): Promise<boolean> {
  const controller = new AbortController();
  inFlightTtsAbort = controller;
  const fetched = await fetchServerTtsChunk(
    text,
    language,
    speechRate,
    targetSessionId,
    controller
  );
  if (speechSessionId !== targetSessionId) return true;
  if (!fetched) return false;
  applyTtsTelemetry(fetched);
  return await playAudioBlobForSession(fetched.blob, targetSessionId, onStart, onEnd);
}

export async function speak(
  text: string,
  language: LanguageCode,
  onStart?: () => void,
  onEnd?: () => void,
  speechRate: SpeechRatePref = 'normal'
): Promise<void> {
  stopSpeaking();
  const currentSessionId = speechSessionId;

  if (!text || !text.trim()) {
    if (onEnd) onEnd();
    return;
  }

  const chunks = splitIntoSpeechChunks(text);
  const controller = new AbortController();
  inFlightTtsAbort = controller;

  if (chunks.length <= 1) {
    const fetched = await fetchServerTtsChunk(
      chunks[0] || text.trim(),
      language,
      speechRate,
      currentSessionId,
      controller
    );
    if (speechSessionId !== currentSessionId) return;
    if (fetched) {
      applyTtsTelemetry(fetched);
      const played = await playAudioBlobForSession(
        fetched.blob,
        currentSessionId,
        onStart,
        onEnd
      );
      if (played || speechSessionId !== currentSessionId) return;
    }
    await speakBrowserStrict(text, language, currentSessionId, speechRate, onStart, onEnd);
    return;
  }

  // Pipelined multi-sentence playback (max 3 chunks): fetch Chunk 1 + prefetch Chunk 2 in parallel
  const p1 = fetchServerTtsChunk(chunks[0], language, speechRate, currentSessionId, controller);
  const p2 = fetchServerTtsChunk(chunks[1], language, speechRate, currentSessionId, controller);

  const res1 = await p1;
  if (speechSessionId !== currentSessionId) return;

  if (!res1) {
    try {
      controller.abort();
    } catch {
      // Ignore
    }
    await speakBrowserStrict(text, language, currentSessionId, speechRate, onStart, onEnd);
    return;
  }

  applyTtsTelemetry(res1);
  const p3 =
    chunks.length >= 3
      ? fetchServerTtsChunk(chunks[2], language, speechRate, currentSessionId, controller)
      : null;

  const ok1 = await playAudioBlobForSession(res1.blob, currentSessionId, onStart, undefined);
  if (!ok1 || speechSessionId !== currentSessionId) {
    if (speechSessionId === currentSessionId && onEnd) onEnd();
    return;
  }

  const res2 = await p2;
  if (speechSessionId !== currentSessionId) return;
  if (!res2) {
    await speakBrowserStrict(
      chunks.slice(1).join(' '),
      language,
      currentSessionId,
      speechRate,
      undefined,
      onEnd
    );
    return;
  }

  const ok2 = await playAudioBlobForSession(
    res2.blob,
    currentSessionId,
    undefined,
    p3 ? undefined : onEnd
  );
  if (!ok2 || speechSessionId !== currentSessionId) {
    if (p3 && speechSessionId === currentSessionId && onEnd) onEnd();
    return;
  }

  if (p3) {
    const res3 = await p3;
    if (speechSessionId !== currentSessionId) return;
    if (!res3) {
      await speakBrowserStrict(chunks[2], language, currentSessionId, speechRate, undefined, onEnd);
      return;
    }
    await playAudioBlobForSession(res3.blob, currentSessionId, undefined, onEnd);
  }
}

export async function speakAndPlayClip(
  introText: string,
  language: LanguageCode,
  clipBlob: Blob,
  onStart?: () => void,
  onEnd?: () => void,
  onClipFallback?: () => void,
  speechRate: SpeechRatePref = 'normal'
): Promise<void> {
  stopSpeaking();
  const currentSessionId = speechSessionId;

  const introPlayed = await fetchAndPlayServerTts(
    introText,
    language,
    speechRate,
    currentSessionId,
    onStart,
    undefined
  );

  if (!introPlayed && speechSessionId === currentSessionId) {
    await speakBrowserStrict(introText, language, currentSessionId, speechRate, onStart, undefined);
  }

  if (speechSessionId !== currentSessionId) {
    return;
  }

  if (onStart) onStart();
  const clipOk = await playAudioBlobForSession(clipBlob, currentSessionId, onStart, onEnd);
  if (!clipOk && speechSessionId === currentSessionId && onClipFallback) {
    onClipFallback();
  }
}

export interface ListenResult {
  transcript: string;
  confidence: number;
  audioBlob: Blob | null;
  acousticMeta: AcousticMeta;
  effectiveLanguage: LanguageCode;
  sttEngine: 'cloud-audio' | 'browser-stt';
  error?: 'permission_denied' | 'unsupported' | 'no_speech' | 'aborted';
}

function getPreferredRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    } catch {
      // Ignore
    }
  }
  return '';
}

export function listen(options: {
  language: LanguageCode;
  cloudVoiceReady: boolean;
  onLiveTranscript: (text: string) => void;
  onAudioLevel: (level: number) => void;
  onSpeechDetected?: () => void;
  onFallbackNotice?: (msg: string) => void;
}): {
  promise: Promise<ListenResult>;
  stop: (cancel?: boolean) => void;
} {
  stopSpeaking();

  let isStopped = false;
  let recognition: any = null;
  let mediaStream: MediaStream | null = null;
  let mediaRecorder: MediaRecorder | null = null;
  let audioContext: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let animFrameId: number | null = null;
  let chunks: BlobPart[] = [];
  let recorderMimeType = 'audio/webm';
  const effectiveLanguage: LanguageCode = options.language;

  let hardTimeoutId: any = null;
  let silenceTimeoutId: any = null;
  let noSpeechTimeoutId: any = null;

  let finalTranscript = '';
  let interimTranscript = '';
  let bestConfidence = 0.9;
  const startedAt = Date.now();
  let hasSpoken = false;
  let peakRms = 0;
  let speechRmsSum = 0;
  let speechRmsCount = 0;
  let pauseCount = 0;
  let currentlyInPause = false;
  let inGapSilenceMs = 0;

  let resolvePromise: (value: ListenResult) => void;
  const promise = new Promise<ListenResult>((res) => {
    resolvePromise = res;
  });

  // Always finalize inside mediaRecorder.onstop (600ms safety timeout) and release tracks/AudioContext in finally
  const finalizeRecorderAndRelease = async (): Promise<Blob | null> => {
    if (hardTimeoutId) clearTimeout(hardTimeoutId);
    if (silenceTimeoutId) clearTimeout(silenceTimeoutId);
    if (noSpeechTimeoutId) clearTimeout(noSpeechTimeoutId);

    if (animFrameId !== null) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    options.onAudioLevel(0);

    if (recognition) {
      try {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.stop();
      } catch {
        // Ignore
      }
      recognition = null;
    }

    try {
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        const stoppedBlob = await new Promise<Blob | null>((resolve) => {
          const recorder = mediaRecorder!;
          const safetyTimer = setTimeout(() => {
            resolve(chunks.length > 0 ? new Blob(chunks, { type: recorderMimeType }) : null);
          }, 600);

          recorder.onstop = () => {
            clearTimeout(safetyTimer);
            resolve(chunks.length > 0 ? new Blob(chunks, { type: recorderMimeType }) : null);
          };

          try {
            recorder.stop();
          } catch {
            clearTimeout(safetyTimer);
            resolve(chunks.length > 0 ? new Blob(chunks, { type: recorderMimeType }) : null);
          }
        });
        return stoppedBlob;
      }

      return chunks.length > 0 ? new Blob(chunks, { type: recorderMimeType }) : null;
    } finally {
      if (mediaStream) {
        try {
          mediaStream.getTracks().forEach((track) => track.stop());
        } catch {
          // Ignore
        }
        mediaStream = null;
      }
      if (audioContext && audioContext.state !== 'closed') {
        try {
          await audioContext.close();
        } catch {
          // Ignore
        }
        audioContext = null;
      }
    }
  };

  const finish = async (
    result: Partial<ListenResult> & { manualStop?: boolean } = {}
  ) => {
    if (isStopped) return;
    isStopped = true;

    const elapsedMs = Date.now() - startedAt;
    const rawCollectedBlob = await finalizeRecorderAndRelease();
    const collectedBlob =
      rawCollectedBlob && rawCollectedBlob.size > 500 ? rawCollectedBlob : null;

    const acousticMeta: AcousticMeta = {
      durationMs: elapsedMs,
      peakRms: Number(peakRms.toFixed(4)),
      avgSpeechRms:
        speechRmsCount > 0 ? Number((speechRmsSum / speechRmsCount).toFixed(4)) : 0,
      pauseCount,
      vadTriggered: hasSpoken
    };

    const combinedTranscript = (
      result.transcript !== undefined
        ? result.transcript
        : `${finalTranscript} ${interimTranscript}`
    ).trim();

    let resolvedError = result.error;

    // ZERO-DROP RULE for Cloud Voice Mode:
    // If user taps Stop OR durationMs >= 300 && audioBlob.size > 1800 bytes,
    // ALWAYS forward audioBlob to /api/transcribe-and-classify even if vadTriggered === false.
    if (!resolvedError && options.cloudVoiceReady) {
      const hasValidAudioForManualStop = Boolean(
        result.manualStop && rawCollectedBlob && rawCollectedBlob.size > 500
      );
      const hasSubstantialAudio = Boolean(
        elapsedMs >= 300 && rawCollectedBlob && rawCollectedBlob.size > 1800
      );
      if (hasSpoken || hasValidAudioForManualStop || hasSubstantialAudio) {
        resolvedError = undefined;
      } else {
        resolvedError = 'no_speech';
      }
    }

    if (!resolvedError) {
      playMicStopChime();
    }

    const fallbackBlob = collectedBlob;
    resolvePromise({
      transcript: combinedTranscript,
      confidence: result.confidence !== undefined ? result.confidence : bestConfidence,
      audioBlob: result.audioBlob !== undefined ? result.audioBlob : fallbackBlob,
      acousticMeta,
      effectiveLanguage,
      sttEngine: options.cloudVoiceReady ? 'cloud-audio' : 'browser-stt',
      error: resolvedError
    });
  };

  const stop = (cancel = false) => {
    if (isStopped) return;

    if (cancel) {
      finish({ error: 'aborted' });
      return;
    }

    if (options.cloudVoiceReady) {
      finish({ manualStop: true });
    } else {
      const combined = `${finalTranscript} ${interimTranscript}`.trim();
      if (combined) {
        finish({ transcript: combined, manualStop: true });
      } else {
        finish({ error: 'aborted' });
      }
    }
  };

  const initBrowserRecognition = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      finish({ error: 'unsupported' });
      return;
    }

    try {
      recognition = new SpeechRec();
      recognition.continuous = true;
      recognition.interimResults = true;

      const recognitionLang = options.language === 'or-IN' ? 'hi-IN' : options.language;
      if (options.language === 'or-IN' && options.onFallbackNotice) {
        options.onFallbackNotice('Offline mode — add API key for native Odia');
      }

      recognition.lang = recognitionLang;

      recognition.onresult = (event: any) => {
        let localInterim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          const text = item[0].transcript;
          if (item.isFinal) {
            finalTranscript += ' ' + text;
            if (item[0].confidence && item[0].confidence > 0) {
              bestConfidence = item[0].confidence;
            }
          } else {
            localInterim += ' ' + text;
          }
        }
        interimTranscript = localInterim;

        const combined = `${finalTranscript} ${interimTranscript}`.trim();
        if (combined) {
          hasSpoken = true;
          options.onSpeechDetected?.();
          options.onLiveTranscript(combined);
        }

        if (noSpeechTimeoutId) {
          clearTimeout(noSpeechTimeoutId);
          noSpeechTimeoutId = null;
        }

        if (silenceTimeoutId) clearTimeout(silenceTimeoutId);
        silenceTimeoutId = setTimeout(() => {
          finish({ transcript: combined });
        }, 2100);
      };

      recognition.onerror = (event: any) => {
        if (isStopped) return;
        if (event.error === 'not-allowed') {
          finish({ error: 'permission_denied' });
        } else if (event.error === 'no-speech') {
          if (!finalTranscript.trim() && !interimTranscript.trim()) {
            finish({ error: 'no_speech' });
          } else {
            finish();
          }
        } else if (event.error === 'aborted') {
          finish({ error: 'aborted' });
        }
      };

      recognition.onend = () => {
        if (!isStopped) {
          const combined = `${finalTranscript} ${interimTranscript}`.trim();
          if (combined) {
            finish({ transcript: combined });
          } else {
            finish({ error: 'no_speech' });
          }
        }
      };

      recognition.start();
    } catch {
      finish({ error: 'unsupported' });
    }
  };

  const startCapture = async () => {
    try {
      if (!isAudioCaptureSupported()) {
        finish({ error: 'unsupported' });
        return false;
      }

      mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1
        }
      });

      const preferredMime = getPreferredRecorderMime();
      mediaRecorder = preferredMime
        ? new MediaRecorder(mediaStream, { mimeType: preferredMime })
        : new MediaRecorder(mediaStream);
      recorderMimeType = mediaRecorder.mimeType || preferredMime || 'audio/webm';
      chunks = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      // 50ms timeslices catch ultra-short/rapid regional words without pre-speech clipping
      mediaRecorder.start(50);

      playMicStartChime();

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        audioContext = new AudioCtx();
        if (audioContext.state === 'suspended') {
          await audioContext.resume();
        }
        const source = audioContext.createMediaStreamSource(mediaStream);
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 1024;
        source.connect(analyser);

        const floatData = new Float32Array(analyser.fftSize);
        const byteData = new Uint8Array(analyser.fftSize);

        let lastFrameTime = performance.now();
        let calibrationElapsedMs = 0;
        let ambientSum = 0;
        let ambientCount = 0;
        let noiseFloor = 0.008;

        let speechConsecutiveMs = 0;
        let continuousSilenceMs = 0;

        const monitorAudio = (now: number) => {
          if (isStopped || !analyser) return;

          const dt = Math.min(100, Math.max(0, now - lastFrameTime));
          lastFrameTime = now;

          let sumSquares = 0;
          if (typeof analyser.getFloatTimeDomainData === 'function') {
            analyser.getFloatTimeDomainData(floatData);
            for (let i = 0; i < floatData.length; i++) {
              sumSquares += floatData[i] * floatData[i];
            }
          } else {
            analyser.getByteTimeDomainData(byteData);
            for (let i = 0; i < byteData.length; i++) {
              const normalizedSample = (byteData[i] - 128) / 128;
              sumSquares += normalizedSample * normalizedSample;
            }
          }

          const rms = Math.sqrt(sumSquares / analyser.fftSize);
          if (rms > peakRms) peakRms = rms;
          options.onAudioLevel(Math.min(1, rms * 8));

          // Measure ambient RMS noise floor during first 180ms (clamped 0.004..0.014)
          if (calibrationElapsedMs < 180) {
            calibrationElapsedMs += dt;
            ambientSum += rms;
            ambientCount += 1;
            noiseFloor = Math.min(0.014, Math.max(0.004, ambientSum / ambientCount));
          }

          const onsetThreshold = Math.max(0.009, noiseFloor * 1.85);
          const silenceThreshold = Math.max(0.007, noiseFloor * 1.3);

          if (rms > onsetThreshold) {
            speechRmsSum += rms;
            speechRmsCount += 1;
            if (currentlyInPause && inGapSilenceMs >= 350) {
              pauseCount += 1;
            }
            currentlyInPause = false;
            inGapSilenceMs = 0;
          } else if (hasSpoken && rms < silenceThreshold) {
            inGapSilenceMs += dt;
            if (inGapSilenceMs >= 350) {
              currentlyInPause = true;
            }
          }

          // Adaptive Elderly-Aware VAD in Cloud Voice Mode
          if (options.cloudVoiceReady) {
            if (!hasSpoken) {
              if (rms > onsetThreshold) {
                speechConsecutiveMs += dt;
                if (speechConsecutiveMs >= 25) {
                  hasSpoken = true;
                  continuousSilenceMs = 0;
                  if (noSpeechTimeoutId) {
                    clearTimeout(noSpeechTimeoutId);
                    noSpeechTimeoutId = null;
                  }
                  options.onSpeechDetected?.();
                }
              } else {
                speechConsecutiveMs = 0;
              }
            } else {
              if (rms < silenceThreshold) {
                continuousSilenceMs += dt;
                if (continuousSilenceMs >= 2200) {
                  finish();
                  return;
                }
              } else {
                continuousSilenceMs = 0;
              }
            }
          }

          animFrameId = requestAnimationFrame(monitorAudio);
        };

        animFrameId = requestAnimationFrame(monitorAudio);
      }

      return true;
    } catch {
      finish({ error: 'permission_denied' });
      return false;
    }
  };

  startCapture().then((ok) => {
    if (isStopped || !ok) return;

    if (!options.cloudVoiceReady) {
      initBrowserRecognition();
    }

    // Hard max duration: 16s
    hardTimeoutId = setTimeout(() => {
      finish();
    }, 16000);

    // Initial silence timeout: 7.5s
    // ZERO-DROP: in cloudVoiceReady mode, finish() STILL forwards audio if >=300ms && >1800 bytes.
    noSpeechTimeoutId = setTimeout(() => {
      if (!hasSpoken && !finalTranscript.trim() && !interimTranscript.trim()) {
        if (options.cloudVoiceReady) {
          finish();
        } else {
          finish({ error: 'no_speech' });
        }
      }
    }, 7500);
  });

  return { promise, stop };
}
