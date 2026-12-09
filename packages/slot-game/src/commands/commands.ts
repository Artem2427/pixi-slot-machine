import type { ICommand } from '@pixi-slot/engine';
import type { GameSettings } from '../events';
import type { GameController } from './GameController';

/** **Command pattern**: each user intent is an object with a guard (`canExecute`) and an action. */
export class SpinCommand implements ICommand {
  public readonly name = 'spin';
  public constructor(private readonly game: GameController) {}
  public canExecute(): boolean {
    return this.game.canSpin();
  }
  public execute(): void {
    this.game.spin();
  }
}

export class SkipCommand implements ICommand {
  public readonly name = 'skip';
  public constructor(private readonly game: GameController) {}
  public canExecute(): boolean {
    return this.game.canSkip();
  }
  public execute(): void {
    this.game.skip();
  }
}

export class SetBetCommand implements ICommand {
  public readonly name = 'setBet';
  public constructor(
    private readonly game: GameController,
    private readonly bet: number,
  ) {}
  public canExecute(): boolean {
    return this.game.canChangeBet();
  }
  public execute(): void {
    this.game.setBet(this.bet);
  }
}

export class UpdateSettingsCommand implements ICommand {
  public readonly name = 'updateSettings';
  public constructor(
    private readonly game: GameController,
    private readonly patch: Partial<GameSettings>,
  ) {}
  public canExecute(): boolean {
    return true;
  }
  public execute(): void {
    this.game.updateSettings(this.patch);
  }
}

export class ToggleFullscreenCommand implements ICommand {
  public readonly name = 'toggleFullscreen';
  public constructor(private readonly game: GameController) {}
  public canExecute(): boolean {
    return true;
  }
  public execute(): void {
    void this.game.toggleFullscreen();
  }
}
