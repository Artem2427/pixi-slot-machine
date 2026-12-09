import { describe, expect, it } from 'vitest';
import { GAME_CONFIG, LINE_PAYS, PAYLINES, REEL_STRIPS, SYMBOL_IDS } from '../src/config';
import { createEvaluator, ReelSetModel, SeededRandom } from '../src/game';

describe('config integrity', () => {
  it('paylines fit the grid', () => {
    for (const line of PAYLINES) {
      expect(line).toHaveLength(GAME_CONFIG.reels);
      expect(line.every((r) => r >= 0 && r < GAME_CONFIG.rows)).toBe(true);
    }
    expect(new Set(PAYLINES.map((l) => l.join())).size).toBe(PAYLINES.length);
  });

  it('strips only use known symbols, one per reel', () => {
    expect(REEL_STRIPS).toHaveLength(GAME_CONFIG.reels);
    for (const strip of REEL_STRIPS) expect(strip.every((s) => SYMBOL_IDS.includes(s))).toBe(true);
  });

  it('every bet divides evenly across lines and default bet is allowed', () => {
    expect(GAME_CONFIG.bets).toContain(GAME_CONFIG.defaultBet);
    for (const bet of GAME_CONFIG.bets) expect(bet % PAYLINES.length).toBe(0);
  });

  it('paytable only references known symbols', () => {
    for (const id of Object.keys(LINE_PAYS)) expect(SYMBOL_IDS).toContain(id);
  });

  it('simulated RTP is close to the ~96% target', () => {
    const reels = new ReelSetModel(REEL_STRIPS, GAME_CONFIG.rows);
    const evaluator = createEvaluator(GAME_CONFIG);
    const rng = new SeededRandom(2024);
    const bet = 100;
    let paid = 0;
    const n = 50_000;
    for (let i = 0; i < n; i++) {
      const m = reels.matrixAt(reels.reels.map((r) => rng.int(r.length)));
      paid += evaluator.evaluate(m, { totalBet: bet }).totalWin;
    }
    const rtp = paid / (bet * n);
    expect(rtp).toBeGreaterThan(0.9);
    expect(rtp).toBeLessThan(1.02);
  });
});
