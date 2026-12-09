import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config';
import { createEvaluator, type LineWin } from '../src/game';
import { fromRows } from './helpers';

const evaluator = createEvaluator(GAME_CONFIG);
const ctx = { totalBet: 200 }; // 20 lines → 10 per line

describe('WinEvaluator', () => {
  it('pays nothing on a dead spin', () => {
    const m = fromRows([
      ['ten', 'king', 'queen', 'king', 'ace'],
      ['jack', 'ace', 'king', 'ace', 'ten'],
      ['queen', 'bell', 'ace', 'ten', 'jack'],
    ]);
    const r = evaluator.evaluate(m, ctx);
    expect(r.wins).toEqual([]);
    expect(r.totalWin).toBe(0);
    expect(r.tier).toBe('none');
  });

  it('pays left-to-right line wins only from reel 1', () => {
    const m = fromRows([
      ['jack', 'queen', 'king', 'ace', 'ten'],
      ['seven', 'seven', 'seven', 'ace', 'seven'],
      ['ten', 'jack', 'queen', 'king', 'ace'],
    ]);
    const r = evaluator.evaluate(m, ctx);
    const middle = r.wins.find((w): w is LineWin => w.kind === 'line' && w.lineIndex === 0);
    expect(middle).toMatchObject({ symbol: 'seven', count: 3, amount: 100 * 10 });
    expect(middle?.positions).toEqual([
      [0, 1],
      [1, 1],
      [2, 1],
    ]);
  });

  it('substitutes wilds and picks the better of wild-pay vs symbol-pay', () => {
    // wild wild ten ten ten → 5x ten (100) beats 2x wild (unpaid)
    const m1 = fromRows([
      ['ace', 'ace', 'jack', 'queen', 'king'],
      ['wild', 'wild', 'ten', 'ten', 'ten'],
      ['king', 'queen', 'ace', 'jack', 'queen'],
    ]);
    const w1 = evaluator.evaluate(m1, ctx).wins.find((w) => w.kind === 'line' && w.lineIndex === 0);
    expect(w1).toMatchObject({ symbol: 'ten', count: 5, amount: 1000 });

    // wild wild wild ten jack → 3x wild (150) beats 4x ten (30)
    const m2 = fromRows([
      ['ace', 'ace', 'jack', 'queen', 'king'],
      ['wild', 'wild', 'wild', 'ten', 'jack'],
      ['king', 'queen', 'ace', 'jack', 'queen'],
    ]);
    const w2 = evaluator.evaluate(m2, ctx).wins.find((w) => w.kind === 'line' && w.lineIndex === 0);
    expect(w2).toMatchObject({ symbol: 'wild', count: 3, amount: 1500 });
  });

  it('does not let wilds substitute for scatters on lines', () => {
    const m = fromRows([
      ['ace', 'king', 'jack', 'queen', 'king'],
      ['scatter', 'wild', 'wild', 'ten', 'jack'],
      ['king', 'queen', 'ace', 'jack', 'queen'],
    ]);
    const lineWins = evaluator.evaluate(m, ctx).wins.filter((w) => w.kind === 'line' && w.lineIndex === 0);
    expect(lineWins).toEqual([]);
  });

  it('pays scatters anywhere, per total bet', () => {
    const m = fromRows([
      ['scatter', 'jack', 'queen', 'king', 'ace'],
      ['jack', 'queen', 'scatter', 'ace', 'ten'],
      ['queen', 'king', 'ace', 'ten', 'scatter'],
    ]);
    const r = evaluator.evaluate(m, ctx);
    expect(r.wins.filter((w) => w.kind === 'scatter')).toEqual([
      {
        kind: 'scatter',
        symbol: 'scatter',
        count: 3,
        positions: [
          [0, 0],
          [2, 1],
          [4, 2],
        ],
        amount: 600,
      },
    ]);
  });

  it('classifies win tiers by multiple of total bet', () => {
    expect(evaluator.tierFor(0, 100)).toBe('none');
    expect(evaluator.tierFor(500, 100)).toBe('normal');
    expect(evaluator.tierFor(1000, 100)).toBe('big');
    expect(evaluator.tierFor(2500, 100)).toBe('mega');
    expect(evaluator.tierFor(5000, 100)).toBe('epic');
  });

  it('a full screen of sevens is an epic win', () => {
    const row = Array<'seven'>(5).fill('seven');
    const r = evaluator.evaluate(fromRows([row, row, row]), ctx);
    expect(r.wins).toHaveLength(20);
    expect(r.tier).toBe('epic');
  });
});
