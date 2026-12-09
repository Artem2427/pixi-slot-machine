import type { IDisposable, IUpdatable } from './interfaces';

/**
 * Abstraction over a frame clock. Pixi's `Ticker` satisfies it via a tiny adapter, which keeps the
 * loop testable with a fake clock and lets the engine pause everything in one place
 * (Page Visibility API → `pause()`).
 */
export interface ITickSource {
  add(callback: (dtMs: number) => void): void;
  remove(callback: (dtMs: number) => void): void;
}

/**
 * Drives every registered `IUpdatable` from a single tick source.
 * `dt` is clamped so a long tab switch does not produce one huge simulation step.
 */
export class UpdateLoop implements IDisposable {
  private readonly items = new Set<IUpdatable>();
  private paused = false;
  private readonly onTick = (dtMs: number): void => {
    if (this.paused) return;
    const dt = Math.min(dtMs, this.maxDtMs);
    for (const item of [...this.items]) item.update(dt);
  };

  public constructor(
    private readonly source: ITickSource,
    private readonly maxDtMs = 100,
  ) {
    source.add(this.onTick);
  }

  public add(item: IUpdatable): () => void {
    this.items.add(item);
    return () => this.items.delete(item);
  }

  public remove(item: IUpdatable): void {
    this.items.delete(item);
  }

  public pause(): void {
    this.paused = true;
  }

  public resume(): void {
    this.paused = false;
  }

  public get isPaused(): boolean {
    return this.paused;
  }

  public dispose(): void {
    this.source.remove(this.onTick);
    this.items.clear();
  }
}
