import { describe, expect, it } from 'vitest';
import { GAME_CONFIG, REEL_STRIPS } from '../src/config';
import { createEvaluator, ReelSetModel, SeededRandom, type SymbolId } from '../src/game';
import { MemoryBalanceStore, MockSpinService, SpinError } from '../src/services';

function make(seed = 1, store = new MemoryBalanceStore()): MockSpinService {
  return new MockSpinService(
    GAME_CONFIG,
    new ReelSetModel(REEL_STRIPS, GAME_CONFIG.rows),
    createEvaluator(GAME_CONFIG),
    new SeededRandom(seed),
    store,
    { wait: () => Promise.resolve() },
  );
}

describe('MockSpinService', () => {
  it('starts a session with the starting balance', async () => {
    const s = make();
    expect(await s.init()).toEqual({ balance: GAME_CONFIG.startingBalance, currency: 'EUR' });
  });

  it('restores a persisted balance', async () => {
    const store = new MemoryBalanceStore();
    store.save(12345);
    expect((await make(1, store).init()).balance).toBe(12345);
  });

  it('debits bet, credits win, and returns a consistent result', async () => {
    const s = make();
    const { balance } = await s.init();
    const r = await s.spin({ bet: 100 });
    expect(r.matrix).toHaveLength(5);
    expect(r.matrix.every((c) => c.length === 3)).toBe(true);
    expect(r.totalWin).toBe(r.wins.reduce((a, w) => a + w.amount, 0));
    expect(r.balance).toBe(balance - 100 + r.totalWin);
  });

  it('is reproducible with the same seed', async () => {
    const a = make(7);
    const b = make(7);
    await Promise.all([a.init(), b.init()]);
    expect((await a.spin({ bet: 100 })).matrix).toEqual((await b.spin({ bet: 100 })).matrix);
  });

  it('rejects invalid bets and insufficient funds', async () => {
    const store = new MemoryBalanceStore();
    store.save(50);
    const s = make(1, store);
    await s.init();
    await expect(s.spin({ bet: 33 })).rejects.toMatchObject({ code: 'INVALID_BET' });
    await expect(s.spin({ bet: 100 })).rejects.toBeInstanceOf(SpinError);
  });

  it('honours a forced matrix once', async () => {
    const s = make();
    await s.init();
    const column: SymbolId[] = ['seven', 'seven', 'seven'];
    s.forceNextMatrix(Array.from({ length: 5 }, () => column));
    expect((await s.spin({ bet: 100 })).tier).toBe('epic');
    expect((await s.spin({ bet: 100 })).tier).not.toBe('epic');
  });
});
