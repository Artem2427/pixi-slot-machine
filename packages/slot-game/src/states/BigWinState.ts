import type { EventBus, ISoundManager } from '@pixi-slot/engine';
import { playSfx } from '../audio/sfx';
import type { GameEvents } from '../events';
import type { GameSession } from '../game/GameSession';
import { formatMoney } from '../game/money';
import type { BigWinView } from '../view/BigWinView';
import type { WinPresenter } from '../view/WinPresenter';
import { GameState, type ISkippable, type ITransitioner } from './GameState';

export interface BigWinDeps {
  readonly bus: EventBus<GameEvents>;
  readonly session: GameSession;
  readonly view: BigWinView;
  readonly presenter: WinPresenter;
  readonly sound: ISoundManager;
}

/** Full-screen big/mega/epic celebration with roll-up; first tap jumps to the end. */
export class BigWinState extends GameState implements ISkippable {
  public readonly id = 'BigWin';

  public constructor(
    machine: ITransitioner,
    private readonly deps: BigWinDeps,
  ) {
    super(machine);
  }

  public skip(): void {
    this.deps.view.skip();
  }

  protected async onEnter(token: number): Promise<void> {
    const { bus, session, view, sound } = this.deps;
    const result = session.lastResponse;
    if (!result) return this.go(token, 'Idle');
    playSfx(sound, 'bigWin');
    await view.play({
      tier: result.tier,
      amount: result.totalWin,
      format: (v) => formatMoney(v, session.currency),
      onCount: (v) => bus.emit('win:changed', { win: v, tier: result.tier }),
      onCoin: () => playSfx(sound, 'coin', 0.9 + Math.random() * 0.3, 0.5),
    });
    this.go(token, 'Idle');
  }

  protected override onExit(): void {
    this.deps.presenter.clear();
  }
}
