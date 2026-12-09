import type { IState, TransitionTable } from '@pixi-slot/engine';
import type { GameStateId } from '../events';

/**
 * Legal game flow. Anything not listed throws `InvalidTransitionError` — e.g. a stray
 * "spin" while reels are stopping can never start a second round.
 */
export const GAME_TRANSITIONS: TransitionTable<GameStateId> = {
  Loading: ['Idle'],
  Idle: ['Spinning'],
  Spinning: ['Stopping'],
  Stopping: ['ShowWin', 'Idle'],
  ShowWin: ['BigWin', 'Idle'],
  BigWin: ['Idle'],
};

export interface ITransitioner {
  transition(to: GameStateId): void;
}

/** Implemented by states the player can fast-forward (win presentation). */
export interface ISkippable {
  skip(): void;
}

/**
 * Base for states with async work. Each `enter` bumps an epoch; async continuations check it
 * before acting, so a late promise from a previous visit can never drive the machine
 * (a classic source of "ghost transition" bugs in game flows).
 */
export abstract class GameState implements IState<GameStateId> {
  public abstract readonly id: GameStateId;
  private epoch = 0;

  public constructor(protected readonly machine: ITransitioner) {}

  public enter(from: GameStateId | null): void {
    const token = ++this.epoch;
    this.onEnter(token, from).catch((err: unknown) => {
      console.error(`[${this.id}]`, err);
    });
  }

  public exit(to: GameStateId): void {
    this.epoch++;
    this.onExit(to);
  }

  protected abstract onEnter(token: number, from: GameStateId | null): Promise<void>;

  protected onExit(_to: GameStateId): void {}

  protected isCurrent(token: number): boolean {
    return token === this.epoch;
  }

  /** Transition only if this visit is still the active one. */
  protected go(token: number, to: GameStateId): void {
    if (this.isCurrent(token)) this.machine.transition(to);
  }
}

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
