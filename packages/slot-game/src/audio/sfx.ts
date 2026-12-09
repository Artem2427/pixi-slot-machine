import { synthesize, type ISoundManager, type Tone } from '@pixi-slot/engine';

export type SfxId = 'click' | 'spinStart' | 'reelStop' | 'win' | 'bigWin' | 'tick' | 'coin';

const note = (n: number): number => 440 * Math.pow(2, (n - 69) / 12);

/** Procedural recipes — the game ships zero audio files. */
const RECIPES: Record<SfxId, readonly Tone[]> = {
  click: [{ freq: 1400, freqEnd: 900, duration: 0.05, type: 'sine', gain: 0.25 }],
  spinStart: [
    { freq: 180, freqEnd: 520, duration: 0.25, type: 'triangle', gain: 0.2 },
    { freq: 2000, duration: 0.12, type: 'noise', gain: 0.04 },
  ],
  reelStop: [
    { freq: 150, freqEnd: 55, duration: 0.14, type: 'sine', gain: 0.6 },
    { freq: 1000, duration: 0.03, type: 'noise', gain: 0.12 },
  ],
  win: [72, 76, 79, 84].map((n, i) => ({
    freq: note(n),
    start: i * 0.07,
    duration: 0.3,
    type: 'triangle',
    gain: 0.22,
  })),
  bigWin: [
    ...[60, 64, 67, 72, 76, 79, 84].map<Tone>((n, i) => ({
      freq: note(n),
      start: i * 0.09,
      duration: 0.35,
      type: 'square',
      gain: 0.08,
    })),
    ...[72, 76, 79].map<Tone>((n) => ({
      freq: note(n),
      start: 0.65,
      duration: 1.2,
      type: 'triangle',
      gain: 0.18,
    })),
  ],
  tick: [{ freq: 2200, duration: 0.025, type: 'sine', gain: 0.08 }],
  coin: [
    { freq: 1800, duration: 0.06, type: 'square', gain: 0.06 },
    { freq: 2700, start: 0.05, duration: 0.12, type: 'square', gain: 0.06 },
  ],
};

export function registerSfx(sound: ISoundManager): void {
  const ctx = sound.audioContext;
  if (!ctx) return;
  for (const [id, tones] of Object.entries(RECIPES)) sound.register(id, synthesize(ctx, tones));
}

/** Typed helper so call sites can't misspell a sound id. */
export function playSfx(sound: ISoundManager, id: SfxId, rate = 1, volume = 1): void {
  sound.play(id, { rate, volume });
}
