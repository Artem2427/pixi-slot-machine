/**
 * **Strategy pattern** for reel motion. The reels don't know whether the player chose normal or
 * turbo play — they ask the active strategy for speed, stagger and bounce. Adding e.g. a
 * "scatter anticipation" mode is a new class, not a new `if` in the reel code.
 */
export interface IReelSpinStrategy {
  readonly name: 'normal' | 'turbo';
  /** Top speed in symbols per second. */
  readonly maxSpeed: number;
  /** Seconds to reach top speed. */
  readonly accelTime: number;
  /** Minimum spin time before stopping (ms), so fast servers still feel like a spin. */
  readonly minSpinMs: number;
  /** `back.out` overshoot strength of the landing bounce. */
  readonly bounce: number;
  /** Delay in seconds before reel `i` starts stopping. */
  stopDelay(reel: number): number;
  /** Filler symbols that pass before the result lands on reel `i`. */
  extraSteps(reel: number): number;
  /** Delay before reel `i` starts spinning. */
  startDelay(reel: number): number;
}

export class NormalSpinStrategy implements IReelSpinStrategy {
  public readonly name = 'normal';
  public readonly maxSpeed = 26;
  public readonly accelTime = 0.3;
  public readonly minSpinMs = 700;
  public readonly bounce = 1.3;
  public stopDelay(reel: number): number {
    return reel * 0.16;
  }
  public extraSteps(): number {
    return 3;
  }
  public startDelay(reel: number): number {
    return reel * 0.06;
  }
}

export class TurboSpinStrategy implements IReelSpinStrategy {
  public readonly name = 'turbo';
  public readonly maxSpeed = 40;
  public readonly accelTime = 0.12;
  public readonly minSpinMs = 150;
  public readonly bounce = 0.9;
  public stopDelay(reel: number): number {
    return reel * 0.04;
  }
  public extraSteps(): number {
    return 1;
  }
  public startDelay(): number {
    return 0;
  }
}
