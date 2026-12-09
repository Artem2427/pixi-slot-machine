/** Source of randomness, injected so outcomes are reproducible in tests and demos (DIP). */
export interface IRandom {
  /** Uniform float in [0, 1). */
  next(): number;
  /** Uniform integer in [0, maxExclusive). */
  int(maxExclusive: number): number;
}

/**
 * Mulberry32 — tiny, fast, seedable 32-bit PRNG. Good enough for a demo and deterministic tests.
 * A real game server would use a certified CSPRNG; the client never decides outcomes.
 */
export class SeededRandom implements IRandom {
  private state: number;

  public constructor(seed: number) {
    this.state = seed >>> 0;
  }

  public next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  public int(maxExclusive: number): number {
    return Math.floor(this.next() * maxExclusive);
  }
}
