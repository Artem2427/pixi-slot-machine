/**
 * **Command pattern**: a user intent (spin, change bet, toggle turbo) as an object.
 *
 * The UI never calls game methods. It emits an intent over the EventBus; the game maps the intent
 * to a Command and runs it through `CommandDispatcher`. Benefits: `canExecute` is the single place
 * that decides whether e.g. "spin" is allowed right now (drives button disabled-state, keyboard
 * shortcuts and autoplay identically), and commands are trivially unit-testable and loggable.
 */
export interface ICommand {
  readonly name: string;
  canExecute(): boolean;
  execute(): void;
}

export type CommandLogger = (name: string, executed: boolean) => void;

export class CommandDispatcher {
  private readonly history: string[] = [];

  public constructor(
    private readonly logger?: CommandLogger,
    private readonly historyLimit = 50,
  ) {}

  /** Runs the command if allowed. Returns whether it executed. */
  public dispatch(command: ICommand): boolean {
    const ok = command.canExecute();
    if (ok) {
      command.execute();
      this.history.push(command.name);
      if (this.history.length > this.historyLimit) this.history.shift();
    }
    this.logger?.(command.name, ok);
    return ok;
  }

  public get recent(): readonly string[] {
    return this.history;
  }
}
