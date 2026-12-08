// 8-bit chiptune synthesizer using Web Audio API (zero external audio files, iOS Safari compatible)

let audioCtx: AudioContext | null = null;
let muted = false;

function getAudioContext(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  try {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;
    if (!audioCtx) {
      audioCtx = new AudioContextCtor();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

interface ToneSpec {
  freq: number;
  startOffset: number;
  duration: number;
  type?: OscillatorType;
  gain?: number;
}

function playSequence(notes: ToneSpec[]) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + 0.01;
    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const peakGain = Math.min(0.14, note.gain ?? 0.09);
      const start = now + note.startOffset;
      const end = start + note.duration;

      osc.type = note.type ?? 'square';
      osc.frequency.setValueAtTime(note.freq, start);

      // Click-free fast envelope
      gainNode.gain.setValueAtTime(0.001, start);
      gainNode.gain.linearRampToValueAtTime(peakGain, start + Math.min(0.015, note.duration * 0.25));
      gainNode.gain.exponentialRampToValueAtTime(0.001, end);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(start);
      osc.stop(end + 0.01);
    }
  } catch {
    // Audio errors must never break check-in interactions
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(nextMuted: boolean): void {
  muted = nextMuted;
}

export function playTap(): void {
  playSequence([{ freq: 660, startOffset: 0, duration: 0.045, type: 'square', gain: 0.05 }]);
}

export function playMealLog(): void {
  playSequence([
    { freq: 523.25, startOffset: 0, duration: 0.07, type: 'triangle', gain: 0.11 },
    { freq: 783.99, startOffset: 0.065, duration: 0.1, type: 'triangle', gain: 0.11 },
  ]);
}

export function playAnimalSummon(): void {
  playSequence([
    { freq: 523.25, startOffset: 0, duration: 0.08, type: 'square', gain: 0.07 },
    { freq: 659.25, startOffset: 0.07, duration: 0.08, type: 'square', gain: 0.07 },
    { freq: 783.99, startOffset: 0.14, duration: 0.09, type: 'square', gain: 0.08 },
    { freq: 1046.5, startOffset: 0.22, duration: 0.16, type: 'triangle', gain: 0.11 },
  ]);
}

export function playHarvest(): void {
  playSequence([
    { freq: 523.25, startOffset: 0, duration: 0.07, type: 'square', gain: 0.06 },
    { freq: 659.25, startOffset: 0.06, duration: 0.07, type: 'square', gain: 0.06 },
    { freq: 783.99, startOffset: 0.12, duration: 0.07, type: 'square', gain: 0.07 },
    { freq: 1046.5, startOffset: 0.18, duration: 0.18, type: 'triangle', gain: 0.11 },
  ]);
}

export function playWeightLog(): void {
  playSequence([
    { freq: 440, startOffset: 0, duration: 0.08, type: 'triangle', gain: 0.11 },
    { freq: 554.37, startOffset: 0.075, duration: 0.08, type: 'triangle', gain: 0.11 },
    { freq: 659.25, startOffset: 0.15, duration: 0.14, type: 'square', gain: 0.06 },
  ]);
}

export function playWorkout(): void {
  playSequence([
    { freq: 392, startOffset: 0, duration: 0.07, type: 'square', gain: 0.07 },
    { freq: 523.25, startOffset: 0.07, duration: 0.07, type: 'square', gain: 0.07 },
    { freq: 659.25, startOffset: 0.14, duration: 0.07, type: 'square', gain: 0.08 },
    { freq: 783.99, startOffset: 0.21, duration: 0.16, type: 'square', gain: 0.08 },
  ]);
}

export function playRareUnlock(): void {
  playSequence([
    { freq: 523.25, startOffset: 0, duration: 0.08, type: 'square', gain: 0.08 },
    { freq: 659.25, startOffset: 0.08, duration: 0.08, type: 'square', gain: 0.08 },
    { freq: 783.99, startOffset: 0.16, duration: 0.08, type: 'square', gain: 0.08 },
    { freq: 987.77, startOffset: 0.24, duration: 0.08, type: 'square', gain: 0.08 },
    { freq: 1046.5, startOffset: 0.32, duration: 0.24, type: 'triangle', gain: 0.12 },
  ]);
}

export function playLevelUp(): void {
  playSequence([
    { freq: 523.25, startOffset: 0, duration: 0.09, type: 'square', gain: 0.08 },
    { freq: 659.25, startOffset: 0.09, duration: 0.09, type: 'square', gain: 0.08 },
    { freq: 783.99, startOffset: 0.18, duration: 0.09, type: 'square', gain: 0.08 },
    { freq: 987.77, startOffset: 0.27, duration: 0.09, type: 'square', gain: 0.08 },
    { freq: 1046.5, startOffset: 0.36, duration: 0.28, type: 'square', gain: 0.09 },
  ]);
}

export function playSpiritDepart(): void {
  playSequence([
    { freq: 523.25, startOffset: 0, duration: 0.12, type: 'triangle', gain: 0.1 },
    { freq: 440, startOffset: 0.12, duration: 0.12, type: 'triangle', gain: 0.09 },
    { freq: 349.23, startOffset: 0.24, duration: 0.24, type: 'triangle', gain: 0.08 },
  ]);
}

export function playRevive(): void {
  playSequence([
    { freq: 392, startOffset: 0, duration: 0.08, type: 'triangle', gain: 0.11 },
    { freq: 523.25, startOffset: 0.075, duration: 0.08, type: 'triangle', gain: 0.11 },
    { freq: 659.25, startOffset: 0.15, duration: 0.08, type: 'square', gain: 0.07 },
    { freq: 783.99, startOffset: 0.225, duration: 0.09, type: 'square', gain: 0.08 },
    { freq: 1046.5, startOffset: 0.31, duration: 0.12, type: 'triangle', gain: 0.12 },
    { freq: 1318.5, startOffset: 0.42, duration: 0.24, type: 'triangle', gain: 0.12 },
  ]);
}

export function playTrashDrop(): void {
  playSequence([
    { freq: 330, startOffset: 0, duration: 0.07, type: 'triangle', gain: 0.09 },
    { freq: 246.94, startOffset: 0.07, duration: 0.12, type: 'triangle', gain: 0.09 },
  ]);
}

export function playCleanup(): void {
  playSequence([
    { freq: 587.33, startOffset: 0, duration: 0.06, type: 'triangle', gain: 0.1 },
    { freq: 880, startOffset: 0.055, duration: 0.07, type: 'square', gain: 0.07 },
    { freq: 1174.66, startOffset: 0.12, duration: 0.14, type: 'triangle', gain: 0.1 },
  ]);
}

export function playZombieInfect(): void {
  playSequence([
    { freq: 311.13, startOffset: 0, duration: 0.1, type: 'sawtooth', gain: 0.06 },
    { freq: 277.18, startOffset: 0.1, duration: 0.11, type: 'sawtooth', gain: 0.06 },
    { freq: 233.08, startOffset: 0.21, duration: 0.22, type: 'triangle', gain: 0.09 },
  ]);
}

export function playZombieCure(): void {
  playSequence([
    { freq: 440, startOffset: 0, duration: 0.07, type: 'triangle', gain: 0.11 },
    { freq: 554.37, startOffset: 0.07, duration: 0.07, type: 'triangle', gain: 0.11 },
    { freq: 659.25, startOffset: 0.14, duration: 0.07, type: 'square', gain: 0.07 },
    { freq: 880, startOffset: 0.21, duration: 0.1, type: 'square', gain: 0.08 },
    { freq: 1108.73, startOffset: 0.31, duration: 0.22, type: 'triangle', gain: 0.11 },
  ]);
}
