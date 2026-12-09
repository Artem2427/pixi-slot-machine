import type { SymbolDef, SymbolId } from '../game/types';

/** Symbol catalogue — data only. Adding a symbol = add a row here + a texture; no code edits. */
export const SYMBOLS: readonly SymbolDef[] = [
  { id: 'ten', kind: 'low', label: '10' },
  { id: 'jack', kind: 'low', label: 'J' },
  { id: 'queen', kind: 'low', label: 'Q' },
  { id: 'king', kind: 'low', label: 'K' },
  { id: 'ace', kind: 'low', label: 'A' },
  { id: 'bell', kind: 'high', label: 'Bell' },
  { id: 'gem', kind: 'high', label: 'Gem' },
  { id: 'seven', kind: 'high', label: '7' },
  { id: 'wild', kind: 'wild', label: 'Wild' },
  { id: 'scatter', kind: 'scatter', label: 'Scatter' },
];

export const SYMBOL_IDS: readonly SymbolId[] = SYMBOLS.map((s) => s.id);

export const SYMBOL_BY_ID: ReadonlyMap<SymbolId, SymbolDef> = new Map(SYMBOLS.map((s) => [s.id, s]));
