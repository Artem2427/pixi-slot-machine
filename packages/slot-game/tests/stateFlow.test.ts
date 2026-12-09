import { describe, expect, it, vi } from 'vitest';
import { EventBus, InvalidTransitionError, SilentSoundManager, StateMachine } from '@pixi-slot/engine';
import { GAME_CONFIG } from '../src/config';
import type { GameEvents, GameStateId } from '../src/events';
import { GameSession, type SymbolMatrix } from '../src/game';
import type { ISpinService, SpinResponse } from '../src/services';
import { SpinError } from '../src/services';
import { GAME_TRANSITIONS, IdleState, SpinningState, StoppingState } from '../src/states';
import type { ReelSetView } from '../src/view/ReelSetView';
import { TurboSpinStrategy } from '../src/view/spin/ReelSpinStrategy';

const MATRIX: SymbolMatrix = Array.from({ length: 5 }, () => ['ace', 'king', 'queen']);

function fakeReels() {
  const reels = {
    visibleMatrix: MATRIX.map((c) => [...c].reverse()),
    landedOn: null as SymbolMatrix | null,
    start: vi.fn(),
    hurry: vi.fn(),
    stop: vi.fn((m: SymbolMatrix) => {
      reels.landedOn = m;
      return Promise.resolve();
    }),
  };
  return reels;
}

function setup(spin: ISpinService['spin']) {
  const bus = new EventBus<GameEvents>();
  const session = new GameSession(GAME_CONFIG);
  session.start(10_000, 'EUR');
  const fsm = new StateMachine<GameStateId>(GAME_TRANSITIONS);
  const reels = fakeReels();
  const view = reels as unknown as ReelSetView;
  const sound = new SilentSoundManager();
  const strategy = () => Object.assign(new TurboSpinStrategy(), { minSpinMs: 0 });
  const service: ISpinService = { init: vi.fn(), spin };
  const states: GameStateId[] = [];
  fsm.onChange((s) => states.push(s));
  fsm
    .register(new IdleState(fsm, { bus, session }))
    .register(
      new SpinningState(fsm, {
        bus,
        session,
        spinService: service,
        reels: view,
        presenter: { clear: vi.fn() },
        sound,
        strategy,
      }),
    )
    .register(new StoppingState(fsm, { session, reels: view, sound, strategy }));
  // Win states are not under test here; register inert stand-ins.
  for (const id of ['Loading', 'ShowWin', 'BigWin'] as const)
    fsm.register({ id, enter: vi.fn(), exit: vi.fn() });
  return { bus, session, fsm, reels, states };
}

const flush = () => new Promise((r) => setTimeout(r, 30));

describe('game state flow', () => {
  it('Idle → Spinning → Stopping → Idle on a losing spin, landing on the server matrix', async () => {
    const response: SpinResponse = {
      roundId: 1,
      bet: 100,
      stops: [0, 0, 0, 0, 0],
      matrix: MATRIX,
      wins: [],
      totalWin: 0,
      tier: 'none',
      balance: 9_900,
    };
    const { fsm, reels, session, states } = setup(() => Promise.resolve(response));
    fsm.transition('Loading');
    fsm.transition('Idle');
    fsm.transition('Spinning');
    expect(session.displayBalance).toBe(9_900);
    await flush();
    expect(states).toEqual(['Loading', 'Idle', 'Spinning', 'Stopping', 'Idle']);
    expect(reels.landedOn).toBe(MATRIX);
    expect(session.balance).toBe(9_900);
  });

  it('goes to ShowWin when the server reports a win', async () => {
    const { fsm, states } = setup(() =>
      Promise.resolve({
        roundId: 1,
        bet: 100,
        stops: [],
        matrix: MATRIX,
        wins: [],
        totalWin: 50,
        tier: 'normal',
        balance: 9_950,
      }),
    );
    fsm.transition('Loading');
    fsm.transition('Idle');
    fsm.transition('Spinning');
    await flush();
    expect(states.at(-1)).toBe('ShowWin');
  });

  it('on server error restores balance, reports it and lands on the symbols already shown', async () => {
    const { fsm, reels, session, bus, states } = setup(() =>
      Promise.reject(new SpinError('NETWORK', 'offline')),
    );
    const errors: string[] = [];
    bus.on('error:shown', (e) => errors.push(e.message));
    fsm.transition('Loading');
    fsm.transition('Idle');
    fsm.transition('Spinning');
    await flush();
    expect(errors).toEqual(['offline']);
    expect(session.displayBalance).toBe(10_000);
    expect(reels.landedOn).toEqual(reels.visibleMatrix);
    expect(states.at(-1)).toBe('Idle');
  });

  it('rejects illegal transitions such as a second spin while spinning', () => {
    const { fsm } = setup(() => new Promise(() => undefined));
    fsm.transition('Loading');
    fsm.transition('Idle');
    fsm.transition('Spinning');
    expect(() => fsm.transition('Spinning')).toThrow(InvalidTransitionError);
    expect(() => fsm.transition('Idle')).toThrow(InvalidTransitionError);
  });
});

describe('GameSession', () => {
  it('validates bets and tracks displayed vs authoritative balance', () => {
    const s = new GameSession(GAME_CONFIG);
    s.start(1000, 'EUR');
    expect(s.setBet(33)).toBe(false);
    expect(s.setBet(200)).toBe(true);
    s.beginRound();
    expect(s.displayBalance).toBe(800);
    s.abortRound();
    expect(s.displayBalance).toBe(1000);
  });
});
