import type { EventBus, ISoundManager } from '@pixi-slot/engine';
import { playSfx } from '../audio/sfx';
import type { GameEvents } from '../events';
import type { GameSession } from '../game/GameSession';
import { SpinError, type ISpinService } from '../services/ISpinService';
import type { ReelSetView } from '../view/ReelSetView';
import type { WinPresenter } from '../view/WinPresenter';
import type { IReelSpinStrategy } from '../view/spin/ReelSpinStrategy';
import { GameState, wait, type ITransitioner } from './GameState';

export interface SpinningDeps {
  readonly bus: EventBus<GameEvents>;
  readonly session: GameSession;
  readonly spinService: ISpinService;
  readonly reels: ReelSetView;
  readonly presenter: Pick<WinPresenter, 'clear'>;
  readonly sound: ISoundManager;
  readonly strategy: () => IReelSpinStrategy;
}

/**
 * Reels spin while the server request is in flight. Waits for both the response and the strategy's
 * minimum spin time (skipped on slam stop), then moves to Stopping.
 */
export class SpinningState extends GameState {
  public readonly id = 'Spinning';

  public constructor(
    machine: ITransitioner,
    private readonly deps: SpinningDeps,
  ) {
    super(machine);
  }

  protected async onEnter(token: number): Promise<void> {
    const { bus, session, spinService, reels, sound } = this.deps;
    const strategy = this.deps.strategy();
    this.deps.presenter.clear();
    session.beginRound();
    bus.emit('win:changed', { win: 0, tier: 'none' });
    bus.emit('balance:changed', { balance: session.displayBalance });
    playSfx(sound, 'spinStart');
    reels.start(strategy);

    const minSpin = new Promise<void>((resolve) => {
      const started = performance.now();
      const check = (): void => {
        if (session.slamStop || performance.now() - started >= strategy.minSpinMs) resolve();
        else void wait(16).then(check);
      };
      check();
    });

    try {
      const [response] = await Promise.all([spinService.spin({ bet: session.bet }), minSpin]);
      if (!this.isCurrent(token)) return;
      session.applyResult(response);
    } catch (err) {
      if (!this.isCurrent(token)) return;
      session.abortRound();
      bus.emit('balance:changed', { balance: session.displayBalance });
      bus.emit('error:shown', {
        message: err instanceof SpinError ? err.message : 'Connection problem. Your bet was not placed.',
      });
    }
    this.go(token, 'Stopping');
  }
}
