import { describe, expect, it, vi } from 'vitest';
import { EventBus } from '../src';

interface Events {
  ping: number;
  hello: { name: string };
}

describe('EventBus', () => {
  it('delivers typed payloads to subscribers', () => {
    const bus = new EventBus<Events>();
    const fn = vi.fn();
    bus.on('hello', fn);
    bus.emit('hello', { name: 'a' });
    expect(fn).toHaveBeenCalledWith({ name: 'a' });
  });

  it('unsubscribes via returned function and off()', () => {
    const bus = new EventBus<Events>();
    const a = vi.fn();
    const b = vi.fn();
    const offA = bus.on('ping', a);
    bus.on('ping', b);
    offA();
    bus.off('ping', b);
    bus.emit('ping', 1);
    expect(a).not.toHaveBeenCalled();
    expect(b).not.toHaveBeenCalled();
    expect(bus.listenerCount('ping')).toBe(0);
  });

  it('once fires a single time', () => {
    const bus = new EventBus<Events>();
    const fn = vi.fn();
    bus.once('ping', fn);
    bus.emit('ping', 1);
    bus.emit('ping', 2);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(1);
  });

  it('tolerates unsubscribing during emit', () => {
    const bus = new EventBus<Events>();
    const calls: string[] = [];
    const offA = bus.on('ping', () => {
      calls.push('a');
      offA();
    });
    bus.on('ping', () => calls.push('b'));
    bus.emit('ping', 0);
    bus.emit('ping', 0);
    expect(calls).toEqual(['a', 'b', 'b']);
  });

  it('dispose removes all listeners', () => {
    const bus = new EventBus<Events>();
    bus.on('ping', vi.fn());
    bus.dispose();
    expect(bus.listenerCount('ping')).toBe(0);
  });
});
