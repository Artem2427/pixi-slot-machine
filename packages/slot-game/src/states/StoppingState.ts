import type { ISoundManager } from '@pixi-slot/engine';
import { playSfx } from '../audio/sfx';
import type { GameSession } from '../game/GameSession';
import type { ReelSetView } from '../view/ReelSetView';
import type { IReelSpinStrategy } from '../view/spin/ReelSpinStrategy';
import { GameState, type ITransitioner } from './GameState';

export interface StoppingDeps {
  readonly session: GameSession;
  readonly reels: ReelSetView;
  readonly sound: ISoundManager;
  readonly strategy: () => IReelSpinStrategy;
}

/**
 * Lands the reels on the server matrix (or, if the round failed, on the symbols already shown
 * — the reels must never display an outcome the server did not produce).
 */
export class StoppingState extends GameState {
  public readonly id = 'Stopping';

  public constructor(
    machine: ITransitioner,
    private readonly deps: StoppingDeps,
  ) {
    super(machine);
  }

  /** Slam stop while landing. */
  public hurry(): void {
    this.deps.session.slamStop = true;
    this.deps.reels.hurry();
  }

  protected async onEnter(token: number): Promise<void> {
    const { session, reels, sound } = this.deps;
    const matrix = session.resultMatrix ?? reels.visibleMatrix;
    const landing = reels.stop(matrix, this.deps.strategy(), (i) =>
      playSfx(sound, 'reelStop', 0.95 + i * 0.03),
    );
    if (session.slamStop) reels.hurry();
    await landing;
    const win = session.lastResponse?.totalWin ?? 0;
    this.go(token, win > 0 ? 'ShowWin' : 'Idle');
  }
}
