/**
 * Core model types. Pure TypeScript — no Pixi, no Vue (enforced by an ESLint rule).
 *
 * Money is always an integer number of **minor units** (cents). Floating point would make
 * 0.1 + 0.2 style rounding errors appear in balances, which is unacceptable in real-money games.
 */
export type SymbolId =
  'ten' | 'jack' | 'queen' | 'king' | 'ace' | 'bell' | 'gem' | 'seven' | 'wild' | 'scatter';

export type SymbolKind = 'low' | 'high' | 'wild' | 'scatter';

export interface SymbolDef {
  readonly id: SymbolId;
  readonly kind: SymbolKind;
  readonly label: string;
}

/** `matrix[reel][row]`, column-major — matches how reels are drawn and stopped. */
export type SymbolMatrix = readonly (readonly SymbolId[])[];

/** A payline is one row index per reel, e.g. `[1,1,1,1,1]` = middle row. */
export type Payline = readonly number[];

/** Pay multipliers keyed by match count (3, 4, 5…). */
export type PayEntry = Readonly<Partial<Record<number, number>>>;

/** `[reel, row]` */
export type Position = readonly [reel: number, row: number];

export interface LineWin {
  readonly kind: 'line';
  readonly lineIndex: number;
  readonly symbol: SymbolId;
  readonly count: number;
  readonly positions: readonly Position[];
  readonly amount: number;
}

export interface ScatterWin {
  readonly kind: 'scatter';
  readonly symbol: SymbolId;
  readonly count: number;
  readonly positions: readonly Position[];
  readonly amount: number;
}

export type Win = LineWin | ScatterWin;

export type WinTier = 'none' | 'normal' | 'big' | 'mega' | 'epic';

export interface GameConfig {
  readonly reels: number;
  readonly rows: number;
  /** Allowed total bets, in minor units. */
  readonly bets: readonly number[];
  readonly defaultBet: number;
  readonly startingBalance: number;
  readonly currency: string;
  /** Win tiers as multiples of the total bet, checked from highest to lowest. */
  readonly winTiers: Readonly<Record<Exclude<WinTier, 'none' | 'normal'>, number>>;
}
