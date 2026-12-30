const SOUND_PREF_KEY = 'iron-to-fame-sound-v1';
const SOUND_VOL_KEY = 'iron-to-fame-sound-vol-v1';

export type SoundEffect =
  'click' | 'seasonComplete' | 'rankUp' | 'trophy' | 'purchase' | 'contract' | 'hallOfFame' | 'warning';

type ToneStep = {
  freq: number;
  duration: number;
  delay?: number;
  type?: OscillatorType;
  gain?: number;
};

const EFFECT_PATTERNS: Record<SoundEffect, ToneStep[]> = {
  click: [{ freq: 520, duration: 0.045, type: 'triangle', gain: 0.04 }],
  purchase: [
    { freq: 587.33, duration: 0.07, delay: 0, type: 'triangle', gain: 0.06 },
    { freq: 880, duration: 0.11, delay: 0.06, type: 'triangle', gain: 0.07 },
  ],
  contract: [
    { freq: 440, duration: 0.08, delay: 0, type: 'sine', gain: 0.06 },
    { freq: 554.37, duration: 0.08, delay: 0.07, type: 'sine', gain: 0.06 },
    { freq: 659.25, duration: 0.14, delay: 0.14, type: 'triangle', gain: 0.07 },
  ],
  seasonComplete: [
    { freq: 392, duration: 0.09, delay: 0, type: 'triangle', gain: 0.06 },
    { freq: 523.25, duration: 0.09, delay: 0.08, type: 'triangle', gain: 0.06 },
    { freq: 659.25, duration: 0.16, delay: 0.16, type: 'sine', gain: 0.07 },
  ],
  rankUp: [
    { freq: 523.25, duration: 0.09, delay: 0, type: 'triangle', gain: 0.07 },
    { freq: 659.25, duration: 0.09, delay: 0.08, type: 'triangle', gain: 0.07 },
    { freq: 783.99, duration: 0.1, delay: 0.16, type: 'triangle', gain: 0.08 },
    { freq: 1046.5, duration: 0.24, delay: 0.25, type: 'sine', gain: 0.09 },
  ],
  trophy: [
    { freq: 523.25, duration: 0.1, delay: 0, type: 'triangle', gain: 0.08 },
    { freq: 659.25, duration: 0.1, delay: 0.09, type: 'triangle', gain: 0.08 },
    { freq: 783.99, duration: 0.12, delay: 0.18, type: 'triangle', gain: 0.08 },
    { freq: 1046.5, duration: 0.16, delay: 0.29, type: 'triangle', gain: 0.09 },
    { freq: 1318.51, duration: 0.3, delay: 0.42, type: 'sine', gain: 0.09 },
  ],
  hallOfFame: [
    { freq: 440, duration: 0.14, delay: 0, type: 'sine', gain: 0.07 },
    { freq: 554.37, duration: 0.14, delay: 0.12, type: 'sine', gain: 0.07 },
    { freq: 659.25, duration: 0.16, delay: 0.24, type: 'triangle', gain: 0.08 },
    { freq: 880, duration: 0.36, delay: 0.38, type: 'sine', gain: 0.09 },
  ],
  warning: [
    { freq: 310, duration: 0.09, delay: 0, type: 'sawtooth', gain: 0.04 },
    { freq: 240, duration: 0.12, delay: 0.09, type: 'sawtooth', gain: 0.04 },
  ],
};

let memoryMuted = false;
let memoryVolume = 0.7;
let sharedAudioContext: AudioContext | null = null;

const clampVolume = (value: number) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0.7));

export function getSoundVolume(): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return memoryVolume;
    const raw = window.localStorage.getItem(SOUND_VOL_KEY);
    if (raw === null) return memoryVolume;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? clampVolume(parsed) : memoryVolume;
  } catch {
    return memoryVolume;
  }
}

export function setSoundVolume(volume: number): number {
  const clamped = clampVolume(volume);
  memoryVolume = clamped;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SOUND_VOL_KEY, String(clamped));
    }
  } catch {
    // Ignore storage errors in sandboxed iframes
  }
  return clamped;
}

function readStoredMuted(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return memoryMuted;
    const raw = window.localStorage.getItem(SOUND_PREF_KEY);
    if (raw === 'muted') return true;
    if (raw === 'on') return false;
    return memoryMuted;
  } catch {
    return memoryMuted;
  }
}

export function isSoundMuted(): boolean {
  return readStoredMuted();
}

export function setSoundMuted(muted: boolean): boolean {
  memoryMuted = muted;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SOUND_PREF_KEY, muted ? 'muted' : 'on');
    }
  } catch {
    // Ignore storage errors in sandboxed iframes
  }
  return muted;
}

export function toggleSoundMuted(): boolean {
  return setSoundMuted(!isSoundMuted());
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
      sharedAudioContext = new Ctor();
    }
    if (sharedAudioContext.state === 'suspended') {
      void sharedAudioContext.resume().catch(() => {});
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

export function playSound(effect: SoundEffect): boolean {
  const volume = getSoundVolume();
  if (isSoundMuted() || volume <= 0) return false;
  const ctx = getAudioContext();
  if (!ctx) return false;

  const steps = EFFECT_PATTERNS[effect];
  const baseTime = ctx.currentTime + 0.005;

  try {
    for (const step of steps) {
      const start = baseTime + (step.delay ?? 0);
      const end = start + step.duration;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = step.type ?? 'triangle';
      osc.frequency.setValueAtTime(step.freq, start);

      const peak = Math.max(0.0002, (step.gain ?? 0.06) * volume);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(end + 0.01);
    }
    return true;
  } catch {
    return false;
  }
}
