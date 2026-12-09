import type { GameConfig } from '../game/types';

export const GAME_CONFIG: GameConfig = {
  reels: 5,
  rows: 3,
  bets: [20, 40, 100, 200, 500, 1000],
  defaultBet: 100,
  startingBalance: 100_000,
  currency: 'EUR',
  winTiers: { big: 10, mega: 25, epic: 50 },
};
