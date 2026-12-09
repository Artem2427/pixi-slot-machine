import type { EventBus } from '@pixi-slot/engine';
import type { GameEvents } from '../events';
import type { GameSession } from '../game/GameSession';
import type { ISpinService } from '../services/ISpinService';
import { GameState, type ITransitioner } from './GameState';

export interface LoadingDeps {
  readonly bus: EventBus<GameEvents>;
  readonly session: GameSession;
  readonly spinService: ISpinService;
  /** Loads assets, reporting 0..1. */
  readonly loadAssets: (onProgress: (p: number) => void) => Promise<void>;
  /** Called once the session exists, so the UI can be told about it. */
  readonly onReady: () => void;
}

/** Loads assets and opens the server session, then hands over to Idle. */
export class LoadingState extends GameState {
  public readonly id = 'Loading';

  public constructor(
    machine: ITransitioner,
    private readonly deps: LoadingDeps,
  ) {
    super(machine);
  }

  protected async onEnter(token: number): Promise<void> {
    const { bus, session, spinService } = this.deps;
    await this.deps.loadAssets((p) => bus.emit('loading:progress', { progress: p * 0.9 }));
    const info = await spinService.init();
    session.start(info.balance, info.currency);
    bus.emit('loading:progress', { progress: 1 });
    this.deps.onReady();
    this.go(token, 'Idle');
  }
}
