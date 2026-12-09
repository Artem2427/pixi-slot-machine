/**
 * Procedural sound effects rendered into `AudioBuffer`s — no audio files to ship or license.
 * Each recipe is a sum of enveloped oscillators/noise computed sample by sample.
 */
export interface Tone {
  /** Start frequency in Hz. */
  readonly freq: number;
  /** End frequency (pitch sweep); defaults to `freq`. */
  readonly freqEnd?: number;
  readonly start?: number;
  readonly duration: number;
  readonly type?: 'sine' | 'square' | 'triangle' | 'saw' | 'noise';
  readonly gain?: number;
  /** Attack time in seconds; decay is exponential to the end of the tone. */
  readonly attack?: number;
}

export function synthesize(ctx: BaseAudioContext, tones: readonly Tone[], tail = 0.05): AudioBuffer {
  const sr = ctx.sampleRate;
  const length = Math.ceil(sr * (Math.max(...tones.map((t) => (t.start ?? 0) + t.duration)) + tail));
  const buffer = ctx.createBuffer(1, length, sr);
  const data = buffer.getChannelData(0);

  for (const tone of tones) {
    const s0 = Math.floor((tone.start ?? 0) * sr);
    const n = Math.floor(tone.duration * sr);
    const attack = Math.max(1, Math.floor((tone.attack ?? 0.005) * sr));
    const f1 = tone.freqEnd ?? tone.freq;
    let phase = 0;
    for (let i = 0; i < n && s0 + i < length; i++) {
      const p = i / n;
      const freq = tone.freq + (f1 - tone.freq) * p;
      phase += freq / sr;
      const env = (i < attack ? i / attack : 1) * Math.pow(1 - p, 2.5);
      data[s0 + i] = (data[s0 + i] ?? 0) + osc(tone.type ?? 'sine', phase) * env * (tone.gain ?? 0.3);
    }
  }
  for (let i = 0; i < length; i++) data[i] = Math.max(-1, Math.min(1, data[i] ?? 0));
  return buffer;
}

function osc(type: NonNullable<Tone['type']>, phase: number): number {
  const x = phase % 1;
  switch (type) {
    case 'sine':
      return Math.sin(2 * Math.PI * x);
    case 'square':
      return x < 0.5 ? 1 : -1;
    case 'triangle':
      return 1 - 4 * Math.abs(x - 0.5);
    case 'saw':
      return 2 * x - 1;
    case 'noise':
      return Math.random() * 2 - 1;
  }
}
