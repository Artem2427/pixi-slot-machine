import { describe, expect, it, vi } from 'vitest';
import { UpdateLoop, type ITickSource } from '../src';

class FakeTicker implements ITickSource {
  public cbs = new Set<(dt: number) => void>();
  public add(cb: (dt: number) => void): void {
    this.cbs.add(cb);
  }
  public remove(cb: (dt: number) => void): void {
    this.cbs.delete(cb);
  }
  public tick(dt: number): void {
    this.cbs.forEach((cb) => cb(dt));
  }
}

describe('UpdateLoop', () => {
  it('updates items, clamps dt, pauses and detaches on dispose', () => {
    const ticker = new FakeTicker();
    const loop = new UpdateLoop(ticker, 50);
    const item = { update: vi.fn() };
    loop.add(item);
    ticker.tick(16);
    ticker.tick(1000);
    expect(item.update.mock.calls).toEqual([[16], [50]]);
    loop.pause();
    ticker.tick(16);
    expect(item.update).toHaveBeenCalledTimes(2);
    loop.resume();
    loop.dispose();
    expect(ticker.cbs.size).toBe(0);
  });
});
