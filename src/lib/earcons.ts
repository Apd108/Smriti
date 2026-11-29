// Blind-friendly Web Audio API earcons (zero dependencies, autoplay-safe)

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return null;
  try {
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  peakGain = 0.08,
  type: OscillatorType = 'sine'
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + startOffsetSec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Never throw on blocked audio playback
  }
}

export function playMicStartChime(): void {
  playTone(523.25, 0, 0.11, 0.07, 'sine');
  playTone(659.25, 0.08, 0.14, 0.08, 'sine');
}

export function playMicStopChime(): void {
  playTone(587.33, 0, 0.1, 0.07, 'sine');
  playTone(440.0, 0.07, 0.14, 0.07, 'sine');
}

export function playSuccessChime(): void {
  playTone(523.25, 0, 0.12, 0.06, 'sine');
  playTone(659.25, 0.08, 0.12, 0.06, 'sine');
  playTone(783.99, 0.16, 0.2, 0.07, 'sine');
}

export function playAlertChime(): void {
  playTone(659.25, 0, 0.14, 0.08, 'triangle');
  playTone(880.0, 0.12, 0.22, 0.09, 'triangle');
}

export function playWaterChime(): void {
  playTone(587.33, 0, 0.11, 0.05, 'sine');
  playTone(880.0, 0.09, 0.18, 0.06, 'sine');
}
