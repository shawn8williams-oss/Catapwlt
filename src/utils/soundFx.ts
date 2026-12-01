// Lightweight Web Audio API sound effects (zero external assets, safe against autoplay restrictions)

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(freq: number, durationSec: number, gainPeak: number, delaySec = 0, type: OscillatorType = 'sine') {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Ignore audio errors
  }
}

export function playSoundFx(
  kind: 'message' | 'evidence' | 'success' | 'error',
  enabled: boolean
): void {
  if (!enabled) return;
  switch (kind) {
    case 'message':
      playTone(660, 0.11, 0.045, 0, 'sine');
      playTone(880, 0.14, 0.04, 0.09, 'sine');
      break;
    case 'evidence':
      playTone(523.25, 0.11, 0.04, 0, 'triangle');
      playTone(659.25, 0.16, 0.045, 0.08, 'triangle');
      break;
    case 'success':
      playTone(523.25, 0.12, 0.045, 0, 'sine');
      playTone(659.25, 0.12, 0.045, 0.09, 'sine');
      playTone(783.99, 0.22, 0.05, 0.18, 'sine');
      break;
    case 'error':
      playTone(210, 0.12, 0.035, 0, 'triangle');
      break;
  }
}
