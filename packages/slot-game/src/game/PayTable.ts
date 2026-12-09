import type { PayEntry, SymbolId } from './types';

/** Read-only lookup over paytable config. Keeps "how much does X pay" logic in one place. */
export class PayTable {
  public constructor(private readonly pays: Readonly<Partial<Record<SymbolId, PayEntry>>>) {}

  /** Multiplier for `count` of `symbol`, or 0 if it does not pay. */
  public multiplier(symbol: SymbolId, count: number): number {
    return this.pays[symbol]?.[count] ?? 0;
  }

  /** Smallest count that pays for this symbol (used to stop scanning early). */
  public minCount(symbol: SymbolId): number {
    const entry = this.pays[symbol];
    if (!entry) return Number.POSITIVE_INFINITY;
    const counts = Object.keys(entry).map(Number);
    return counts.length ? Math.min(...counts) : Number.POSITIVE_INFINITY;
  }

  public entries(): [SymbolId, PayEntry][] {
    return Object.entries(this.pays) as [SymbolId, PayEntry][];
  }
}
