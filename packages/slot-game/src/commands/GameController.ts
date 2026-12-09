import type { EventBus, StateMachine, StorageService } from '@pixi-slot/engine';
import type { GameEvents, GameSettings, GameStateId } from '../events';
import type { GameSession } from '../game/GameSession';
import type { ISkippable } from '../states/GameState';
import type { StoppingState } from '../states/StoppingState';

export const DEFAULT_SETTINGS: GameSettings = { turbo: false, muted: false, haptics: true };

export interface ControllerDeps {
  readonly bus: EventBus<GameEvents>;
  readonly fsm: StateMachine<GameStateId>;
  readonly session: GameSession;
  readonly storage: StorageService;
  readonly stopping: StoppingState;
  readonly skippable: Partial<Record<GameStateId, ISkippable>>;
  readonly applySettings: (settings: GameSettings) => void;
  readonly toggleFullscreen: () => Promise<void>;
}

/**
 * Game-side receiver for Commands: knows what "spin" means in each state
 * (start a round, slam-stop, or skip the presentation). Commands stay one-liners.
 */
export class GameController {
  private settingsValue: GameSettings;

  public constructor(private readonly deps: ControllerDeps) {
    this.settingsValue = { ...DEFAULT_SETTINGS, ...deps.storage.get<Partial<GameSettings>>('settings', {}) };
    const savedBet = deps.storage.get<number>('bet', deps.session.bet);
    deps.session.setBet(savedBet);
  }

  public get state(): GameStateId | null {
    return this.deps.fsm.currentId;
  }

  public get settings(): GameSettings {
    return this.settingsValue;
  }

  public canSpin(): boolean {
    switch (this.state) {
      case 'Idle':
        return this.deps.session.canAffordBet;
      case 'Spinning':
      case 'Stopping':
        return !this.deps.session.slamStop;
      case 'ShowWin':
      case 'BigWin':
        return true;
      default:
        return false;
    }
  }

  public spin(): void {
    switch (this.state) {
      case 'Idle':
        this.deps.fsm.transition('Spinning');
        break;
      case 'Spinning':
        this.deps.session.slamStop = true;
        break;
      case 'Stopping':
        this.deps.stopping.hurry();
        break;
      case 'ShowWin':
      case 'BigWin':
        this.skip();
        break;
      default:
        break;
    }
    this.publishControls();
  }

  public canSkip(): boolean {
    const s = this.state;
    return s !== null && this.deps.skippable[s] !== undefined;
  }

  public skip(): void {
    const s = this.state;
    if (s) this.deps.skippable[s]?.skip();
  }

  public canChangeBet(): boolean {
    return this.state === 'Idle';
  }

  public setBet(bet: number): boolean {
    if (!this.deps.session.setBet(bet)) return false;
    this.deps.storage.set('bet', bet);
    this.deps.bus.emit('bet:changed', { bet });
    this.publishControls();
    return true;
  }

  public updateSettings(patch: Partial<GameSettings>): void {
    this.settingsValue = { ...this.settingsValue, ...patch };
    this.deps.storage.set('settings', this.settingsValue);
    this.deps.applySettings(this.settingsValue);
    this.deps.bus.emit('settings:changed', this.settingsValue);
  }

  public toggleFullscreen(): Promise<void> {
    return this.deps.toggleFullscreen();
  }

  public publishControls(): void {
    this.deps.bus.emit('controls:changed', {
      canSpin: this.canSpin(),
      canChangeBet: this.canChangeBet(),
      canSkip: this.canSkip(),
    });
  }
}
