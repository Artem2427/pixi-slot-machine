import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config';
import { createEvaluator, DEBUG_OUTCOMES, type DebugOutcome } from '../src/game';

describe('debug outcomes', () => {
  const evaluator = createEvaluator(GAME_CONFIG);
  const expected: Record<DebugOutcome, string> = {
    lose: 'none',
    win: 'normal',
    scatter: 'normal',
    big: 'big',
    mega: 'mega',
    epic: 'epic',
  };
  it.each(Object.keys(expected) as DebugOutcome[])('"%s" produces the advertised tier', (outcome) => {
    const r = evaluator.evaluate(DEBUG_OUTCOMES[outcome], { totalBet: 100 });
    expect(r.tier).toBe(expected[outcome]);
  });
});
