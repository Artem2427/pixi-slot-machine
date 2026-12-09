import type { SymbolId } from '../game/types';

/**
 * Reel strips used by the mock server. Symbol frequency on the strips (not the paytable)
 * is what sets volatility and RTP. Each reel has the same length here only for readability.
 */
// prettier-ignore
const base: SymbolId[] = [
  'ten', 'jack', 'queen', 'ten', 'king', 'ace', 'jack', 'bell', 'ten', 'queen',
  'gem', 'jack', 'king', 'ten', 'seven', 'queen', 'ace', 'wild', 'jack', 'bell',
  'ten', 'king', 'scatter', 'queen', 'ace', 'gem', 'jack', 'ten', 'bell', 'king',
];

function rotate(strip: readonly SymbolId[], by: number): SymbolId[] {
  return [...strip.slice(by), ...strip.slice(0, by)];
}

export const REEL_STRIPS: readonly (readonly SymbolId[])[] = [
  rotate(base, 0),
  rotate(base, 7),
  rotate(base, 13),
  rotate(base, 19),
  rotate(base, 24),
];
