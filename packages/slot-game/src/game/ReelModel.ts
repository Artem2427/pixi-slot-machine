import type { SymbolId, SymbolMatrix } from './types';

/** One reel strip; knows how to read the visible window at a stop position (wrapping around). */
export class ReelModel {
  public constructor(public readonly strip: readonly SymbolId[]) {
    if (strip.length === 0) throw new Error('ReelModel: empty strip');
  }

  public get length(): number {
    return this.strip.length;
  }

  public symbolAt(index: number): SymbolId {
    const n = this.strip.length;
    return this.strip[((index % n) + n) % n] as SymbolId;
  }

  /** Symbols visible when `stop` is the top row. */
  public window(stop: number, rows: number): SymbolId[] {
    return Array.from({ length: rows }, (_, r) => this.symbolAt(stop + r));
  }
}

/** All reels together; turns stop positions into the visible matrix. */
export class ReelSetModel {
  public readonly reels: readonly ReelModel[];

  public constructor(
    strips: readonly (readonly SymbolId[])[],
    public readonly rows: number,
  ) {
    this.reels = strips.map((s) => new ReelModel(s));
  }

  public matrixAt(stops: readonly number[]): SymbolMatrix {
    if (stops.length !== this.reels.length) throw new Error('ReelSetModel: wrong number of stops');
    return this.reels.map((reel, i) => reel.window(stops[i] as number, this.rows));
  }
}
