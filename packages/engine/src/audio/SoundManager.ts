import type { IDisposable } from '../core/interfaces';
import type { ISoundManager, PlayOptions, SoundChannel, SoundHandle } from './ISoundManager';

interface Entry {
  readonly buffer: AudioBuffer;
  readonly channel: SoundChannel;
}

/**
 * Sound manager on the **Web Audio API**.
 *
 * Graph: `source → voice gain → channel gain (music|sfx) → master gain → destination`.
 * - Decoded `AudioBuffer`s are shared; each `play` creates a cheap one-shot `AudioBufferSourceNode`.
 * - Mute = master gain ramp (no clicks); tab hidden = `context.suspend()` which also stops the clock.
 * - Autoplay policy: the context starts "suspended" and is resumed on the first pointer/key event.
 *
 * Alternative considered: Howler.js — solid, but this is a job-requirement showcase for Web Audio,
 * and the needed subset is ~150 lines.
 */
export class SoundManager implements ISoundManager, IDisposable {
  public readonly context: AudioContext;
  private readonly master: GainNode;
  private readonly channels: Record<SoundChannel, GainNode>;
  private readonly sounds = new Map<string, Entry>();
  private readonly active = new Set<AudioBufferSourceNode>();
  private isMuted = false;
  private suspendedByApp = false;
  private readonly unlock = (): void => {
    if (!this.suspendedByApp) void this.context.resume();
    if (this.context.state === 'running') this.removeUnlockListeners();
  };

  public constructor(
    context: AudioContext = new AudioContext(),
    private readonly unlockTarget: EventTarget = window,
  ) {
    this.context = context;
    this.master = context.createGain();
    this.master.connect(context.destination);
    this.channels = { music: context.createGain(), sfx: context.createGain() };
    this.channels.music.connect(this.master);
    this.channels.sfx.connect(this.master);
    this.channels.music.gain.value = 0.5;
    unlockTarget.addEventListener('pointerdown', this.unlock);
    unlockTarget.addEventListener('keydown', this.unlock);
  }

  public get audioContext(): BaseAudioContext {
    return this.context;
  }

  public get muted(): boolean {
    return this.isMuted;
  }

  public register(id: string, buffer: AudioBuffer, channel: SoundChannel = 'sfx'): void {
    this.sounds.set(id, { buffer, channel });
  }

  public async load(id: string, url: string, channel: SoundChannel = 'sfx'): Promise<void> {
    const data = await (await fetch(url)).arrayBuffer();
    this.register(id, await this.context.decodeAudioData(data), channel);
  }

  public play(id: string, options: PlayOptions = {}): SoundHandle {
    const entry = this.sounds.get(id);
    if (!entry) return { stop: () => undefined };

    const source = this.context.createBufferSource();
    source.buffer = entry.buffer;
    source.loop = options.loop ?? false;
    source.playbackRate.value = options.rate ?? 1;
    const voice = this.context.createGain();
    voice.gain.value = options.volume ?? 1;
    source.connect(voice).connect(this.channels[entry.channel]);
    source.start();
    this.active.add(source);
    source.onended = () => {
      this.active.delete(source);
      source.disconnect();
      voice.disconnect();
    };

    return {
      stop: (fadeMs = 0) => {
        if (!this.active.has(source)) return;
        const t = this.context.currentTime;
        if (fadeMs > 0) {
          voice.gain.setValueAtTime(voice.gain.value, t);
          voice.gain.linearRampToValueAtTime(0, t + fadeMs / 1000);
          source.stop(t + fadeMs / 1000);
        } else {
          source.stop();
        }
      },
    };
  }

  public stopAll(): void {
    this.active.forEach((s) => s.stop());
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    const t = this.context.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(muted ? 0 : 1, t, 0.03);
  }

  public setChannelVolume(channel: SoundChannel, volume: number): void {
    this.channels[channel].gain.setTargetAtTime(
      Math.max(0, Math.min(1, volume)),
      this.context.currentTime,
      0.03,
    );
  }

  public suspend(): void {
    this.suspendedByApp = true;
    void this.context.suspend();
  }

  public resume(): void {
    this.suspendedByApp = false;
    void this.context.resume();
  }

  public dispose(): void {
    this.stopAll();
    this.removeUnlockListeners();
    this.sounds.clear();
    void this.context.close();
  }

  private removeUnlockListeners(): void {
    this.unlockTarget.removeEventListener('pointerdown', this.unlock);
    this.unlockTarget.removeEventListener('keydown', this.unlock);
  }
}
