import type { SymbolId, SymbolMatrix } from './types';

export type DebugOutcome = 'lose' | 'win' | 'scatter' | 'big' | 'mega' | 'epic';

/** Rows top→bottom, converted to column-major. */
function rows(r: SymbolId[][]): SymbolMatrix {
  return Array.from({ length: r[0]?.length ?? 0 }, (_, reel) => r.map((row) => row[reel] as SymbolId));
}

const TOP: SymbolId[] = ['ten', 'queen', 'ace', 'jack', 'king'];
const BOTTOM: SymbolId[] = ['jack', 'king', 'ten', 'queen', 'ace'];

/**
 * QA / demo outcomes, the client-side equivalent of a server "cheat" tool. Only reachable in dev
 * builds or with `?debug` — and the tier each one produces is asserted in tests.
 */
export const DEBUG_OUTCOMES: Readonly<Record<DebugOutcome, SymbolMatrix>> = {
  lose: rows([TOP, ['bell', 'gem', 'seven', 'ace', 'jack'], BOTTOM]),
  win: rows([TOP, ['king', 'king', 'king', 'gem', 'ten'], BOTTOM]),
  scatter: rows([
    ['scatter', 'queen', 'ace', 'jack', 'king'],
    ['bell', 'gem', 'scatter', 'ace', 'jack'],
    ['jack', 'king', 'ten', 'queen', 'scatter'],
  ]),
  big: rows([TOP, ['bell', 'bell', 'bell', 'bell', 'bell'], BOTTOM]),
  mega: rows([TOP, ['gem', 'gem', 'gem', 'gem', 'gem'], BOTTOM]),
  epic: rows([
    Array<SymbolId>(5).fill('seven'),
    Array<SymbolId>(5).fill('seven'),
    Array<SymbolId>(5).fill('seven'),
  ]),
};
