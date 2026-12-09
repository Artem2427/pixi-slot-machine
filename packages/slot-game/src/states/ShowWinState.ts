import { gsap } from 'gsap';
import type { EventBus, ISoundManager, VibrationService } from '@pixi-slot/engine';
import { playSfx } from '../audio/sfx';
import type { GameEvents } from '../events';
import type { GameSession } from '../game/GameSession';
import type { WinPresenter } from '../view/WinPresenter';
import { GameState, type ISkippable, type ITransitioner } from './GameState';

export interface ShowWinDeps {
  readonly bus: EventBus<GameEvents>;
  readonly session: GameSession;
  readonly presenter: WinPresenter;
  readonly sound: ISoundManager;
  readonly vibration: Pick<VibrationService, 'vibrate'>;
  readonly turbo: () => boolean;
}

/**
 * Presents a win: all winning lines at once with a counter roll-up, then each line in turn.
 * Big-tier wins hand the roll-up over to BigWin. Skippable by tap / spin.
 */
export class ShowWinState extends GameState implements ISkippable {
  public readonly id = 'ShowWin';
  private timeline: gsap.core.Timeline | null = null;

  public constructor(
    machine: ITransitioner,
    private readonly deps: ShowWinDeps,
  ) {
    super(machine);
  }

  public skip(): void {
    this.timeline?.progress(1);
  }

  protected async onEnter(token: number): Promise<void> {
    const { bus, session, presenter, sound, vibration } = this.deps;
    const result = session.lastResponse;
    if (!result) return this.go(token, 'Idle');

    const isBig = result.tier === 'big' || result.tier === 'mega' || result.tier === 'epic';
    presenter.showAll(result.wins);
    playSfx(sound, 'win');
    vibration.vibrate(isBig ? [60, 40, 60] : 40);

    const counter = { value: 0 };
    const rollUp = Math.min(0.6 + (result.totalWin / result.bet) * 0.15, 2.5);
    const tl = gsap.timeline();
    this.timeline = tl;

    if (isBig) {
      tl.to({}, { duration: 0.9 });
    } else {
      let lastTick = 0;
      tl.to(counter, {
        value: result.totalWin,
        duration: this.deps.turbo() ? rollUp / 2 : rollUp,
        ease: 'power1.out',
        onUpdate: () => {
          bus.emit('win:changed', { win: Math.round(counter.value), tier: result.tier });
          if (tl.time() - lastTick > 0.07) {
            lastTick = tl.time();
            playSfx(sound, 'tick', 1 + counter.value / result.totalWin);
          }
        },
      });
      if (!this.deps.turbo() && result.wins.length > 1) {
        for (const win of result.wins) {
          tl.call(() => presenter.showOne(win)).to({}, { duration: 0.8 });
        }
        tl.call(() => presenter.showAll(result.wins));
      }
      tl.to({}, { duration: 0.3 });
    }

    await tl.then();
    if (!this.isCurrent(token)) return;
    if (!isBig) bus.emit('win:changed', { win: result.totalWin, tier: result.tier });
    this.go(token, isBig ? 'BigWin' : 'Idle');
  }

  protected override onExit(): void {
    this.timeline?.kill();
    this.timeline = null;
  }
}
