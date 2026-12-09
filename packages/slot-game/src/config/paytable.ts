import type { PayEntry, SymbolId } from '../game/types';

/**
 * Line pays as multiples of the **line bet** (total bet / number of lines).
 * Scatter pays as multiples of the **total bet**, anywhere on screen.
 */
export const LINE_PAYS: Readonly<Partial<Record<SymbolId, PayEntry>>> = {
  ten: { 3: 10, 4: 30, 5: 100 },
  jack: { 3: 10, 4: 30, 5: 110 },
  queen: { 3: 15, 4: 45, 5: 140 },
  king: { 3: 20, 4: 55, 5: 160 },
  ace: { 3: 25, 4: 75, 5: 220 },
  bell: { 3: 40, 4: 120, 5: 400 },
  gem: { 3: 60, 4: 200, 5: 700 },
  seven: { 3: 100, 4: 350, 5: 1500 },
  wild: { 3: 150, 4: 500, 5: 3000 },
};

export const SCATTER_PAYS: Readonly<Partial<Record<SymbolId, PayEntry>>> = {
  scatter: { 3: 3, 4: 15, 5: 100 },
};
