import type { Ticker } from 'pixi.js';
import type { ITickSource } from '../core/UpdateLoop';

/** Adapter: Pixi `Ticker` (requestAnimationFrame driven) → engine `ITickSource` (Adapter pattern). */
export class PixiTickSource implements ITickSource {
  private readonly wrapped = new Map<(dt: number) => void, (t: Ticker) => void>();

  public constructor(private readonly ticker: Ticker) {}

  public add(callback: (dtMs: number) => void): void {
    const fn = (t: Ticker): void => callback(t.deltaMS);
    this.wrapped.set(callback, fn);
    this.ticker.add(fn);
  }

  public remove(callback: (dtMs: number) => void): void {
    const fn = this.wrapped.get(callback);
    if (fn) this.ticker.remove(fn);
    this.wrapped.delete(callback);
  }
}
