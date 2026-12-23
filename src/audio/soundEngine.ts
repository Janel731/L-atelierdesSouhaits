export type ChimeVariant = 'ornament' | 'light' | 'snow' | 'photo' | 'soft';

export interface SoundEngine {
  unlock: () => void;
  setMuted: (muted: boolean) => void;
  playChime: (variant?: ChimeVariant) => void;
  dispose: () => void;
}

const CHIME_NOTES: Record<ChimeVariant, number[]> = {
  ornament: [783.99, 1046.5], // G5 -> C6 gentle glass tap
  light: [523.25, 659.25, 783.99, 1046.5], // C5 E5 G5 C6 warm shimmer
  snow: [1174.66, 1318.51, 1567.98], // D6 E6 G6 icy crystal
  photo: [587.33, 739.99, 880.0, 1174.66], // D5 F#5 A5 D6 celebratory chime
  soft: [659.25],
};

export function createSoundEngine(): SoundEngine {
  let ctx: AudioContext | null = null;
  let muted = false;
  let unlocked = false;

  const canActivateAudio = (): boolean => {
    if (typeof window === 'undefined') return false;
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    if (nav && 'userActivation' in nav && nav.userActivation) {
      return nav.userActivation.hasBeenActive;
    }
    return unlocked;
  };

  const ensureContext = (allowCreate: boolean): AudioContext | null => {
    if (muted || typeof window === 'undefined') return null;
    if (!ctx && (!allowCreate || !canActivateAudio())) return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      if (!canActivateAudio()) return null;
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  function playNote(audioCtx: AudioContext, freq: number, delaySec: number, durationSec: number, gainLevel: number) {
    const now = audioCtx.currentTime + delaySec;
    const osc = audioCtx.createOscillator();
    const harmonic = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const harmonicGain = audioCtx.createGain();
    harmonicGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + durationSec + 0.02);
    harmonic.stop(now + durationSec + 0.02);
  }

  return {
    unlock() {
      unlocked = true;
      ensureContext(true);
    },
    setMuted(nextMuted: boolean) {
      muted = nextMuted;
    },
    playChime(variant: ChimeVariant = 'ornament') {
      const audioCtx = ensureContext(true);
      if (!audioCtx) return;
      const notes = CHIME_NOTES[variant];
      notes.forEach((freq, idx) => {
        const delay = idx * (variant === 'photo' ? 0.075 : 0.055);
        const duration = variant === 'photo' ? 0.95 : 0.65;
        playNote(audioCtx, freq, delay, duration, variant === 'soft' ? 0.025 : 0.045);
      });
    },
    dispose() {
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
