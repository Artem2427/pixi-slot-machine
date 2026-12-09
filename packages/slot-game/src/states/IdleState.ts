import type { EventBus } from '@pixi-slot/engine';
import type { GameEvents } from '../events';
import type { GameSession } from '../game/GameSession';
import { GameState, type ITransitioner } from './GameState';

export interface IdleDeps {
  readonly bus: EventBus<GameEvents>;
  readonly session: GameSession;
}

/** Waiting for the player. Credits the presented win to the displayed balance. */
export class IdleState extends GameState {
  public readonly id = 'Idle';

  public constructor(
    machine: ITransitioner,
    private readonly deps: IdleDeps,
  ) {
    super(machine);
  }

  protected async onEnter(): Promise<void> {
    const { session, bus } = this.deps;
    session.settle();
    bus.emit('balance:changed', { balance: session.displayBalance });
    if (!session.canAffordBet) bus.emit('error:shown', { message: 'Not enough balance for this bet.' });
  }
}
