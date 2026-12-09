import type { IDisposable } from './interfaces';

/**
 * One state of a finite state machine — **State pattern**.
 * Each state encapsulates the behaviour for one phase of the game, instead of a big
 * `switch (state)` spread across the codebase.
 */
export interface IState<TId extends string> {
  readonly id: TId;
  /** Called after the machine switched to this state. */
  enter(from: TId | null): void;
  /** Called before the machine leaves this state. Cancel timers / tweens here. */
  exit(to: TId): void;
}

/** Allowed transitions: `{ Idle: ['Spinning'], ... }`. Anything not listed is illegal. */
export type TransitionTable<TId extends string> = Readonly<Record<TId, readonly TId[]>>;

export class InvalidTransitionError extends Error {
  public constructor(
    public readonly from: string | null,
    public readonly to: string,
  ) {
    super(`Invalid state transition: ${from ?? '(none)'} -> ${to}`);
    this.name = 'InvalidTransitionError';
  }
}

export type StateChangeListener<TId extends string> = (to: TId, from: TId | null) => void;

/**
 * Generic, table-driven finite state machine.
 *
 * Why a transition table: the legal game flow is data you can read in one place (and print in the
 * README), and illegal transitions fail loudly with `InvalidTransitionError` instead of silently
 * corrupting the game (e.g. a double-click starting a second spin mid-spin).
 */
export class StateMachine<TId extends string> implements IDisposable {
  private readonly states = new Map<TId, IState<TId>>();
  private readonly listeners = new Set<StateChangeListener<TId>>();
  private current: IState<TId> | null = null;
  private transitioning = false;

  public constructor(private readonly table: TransitionTable<TId>) {}

  public get currentId(): TId | null {
    return this.current?.id ?? null;
  }

  public register(state: IState<TId>): this {
    if (this.states.has(state.id)) throw new Error(`State already registered: ${state.id}`);
    this.states.set(state.id, state);
    return this;
  }

  public canTransition(to: TId): boolean {
    if (this.current === null) return this.states.has(to);
    return this.table[this.current.id].includes(to);
  }

  /** Switches state. Throws `InvalidTransitionError` if the table forbids it. */
  public transition(to: TId): void {
    if (this.transitioning) {
      throw new Error(`Re-entrant transition to ${to} while a transition is in progress`);
    }
    const next = this.states.get(to);
    if (!next) throw new Error(`Unknown state: ${to}`);
    const from = this.current;
    if (!this.canTransition(to)) throw new InvalidTransitionError(from?.id ?? null, to);

    this.transitioning = true;
    try {
      from?.exit(to);
      this.current = next;
    } finally {
      this.transitioning = false;
    }
    // Listeners first, so observers see states in order even if `enter` transitions onward.
    for (const listener of [...this.listeners]) listener(to, from?.id ?? null);
    // `enter` runs outside the guard so a state may immediately transition onward.
    next.enter(from?.id ?? null);
  }

  public onChange(listener: StateChangeListener<TId>): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public dispose(): void {
    if (this.current) {
      // Let the active state cancel its timers; there is no successor state.
      this.current.exit(this.current.id);
      this.current = null;
    }
    this.listeners.clear();
    this.states.clear();
  }
}
