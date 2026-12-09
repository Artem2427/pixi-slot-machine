export type SoundChannel = 'music' | 'sfx';

export interface PlayOptions {
  readonly loop?: boolean;
  /** 0..1 multiplier on top of the channel volume. */
  readonly volume?: number;
  /** Playback rate; small random variation keeps repeated SFX from sounding robotic. */
  readonly rate?: number;
}

export interface SoundHandle {
  stop(fadeMs?: number): void;
}

/** Audio abstraction the game depends on (DIP) — a silent implementation is used in tests. */
export interface ISoundManager {
  readonly muted: boolean;
  /** Context used to build buffers (null when audio is unavailable). */
  readonly audioContext: BaseAudioContext | null;
  register(id: string, buffer: AudioBuffer, channel?: SoundChannel): void;
  play(id: string, options?: PlayOptions): SoundHandle;
  stopAll(): void;
  setMuted(muted: boolean): void;
  setChannelVolume(channel: SoundChannel, volume: number): void;
  /** Pause/resume all audio output (tab hidden / visible). */
  suspend(): void;
  resume(): void;
}

const NOOP_HANDLE: SoundHandle = { stop: () => undefined };

/** Null Object implementation — used in tests and when Web Audio is unavailable. */
export class SilentSoundManager implements ISoundManager {
  public muted = false;
  public readonly audioContext = null;
  public register(): void {}
  public play(): SoundHandle {
    return NOOP_HANDLE;
  }
  public stopAll(): void {}
  public setMuted(muted: boolean): void {
    this.muted = muted;
  }
  public setChannelVolume(): void {}
  public suspend(): void {}
  public resume(): void {}
}
