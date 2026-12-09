import type { SymbolId, SymbolMatrix } from '../src/game';

/** Builds a column-major matrix from human-readable rows (top to bottom). */
export function fromRows(rows: SymbolId[][]): SymbolMatrix {
  const reels = rows[0]?.length ?? 0;
  return Array.from({ length: reels }, (_, reel) => rows.map((r) => r[reel] as SymbolId));
}
