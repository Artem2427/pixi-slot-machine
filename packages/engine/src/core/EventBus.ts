import type { IDisposable, Unsubscribe } from './interfaces';

/**
 * Typed publish/subscribe hub — **Observer pattern**.
 *
 * `TEvents` maps event names to payload types, so `emit('spin:result', payload)` is checked at
 * compile time on both the sender and receiver side. This is the only channel between the Pixi
 * game and the Vue UI: neither side holds a reference to the other, which keeps them independently
 * testable and replaceable.
 *
 * Alternative considered: Pixi's built-in `EventEmitter` — untyped payloads, and it would make the
 * Vue layer depend on Pixi. A Pinia store as the bus — couples the game to Vue.
 */
export class EventBus<TEvents extends object> implements IDisposable {
  private readonly listeners = new Map<keyof TEvents, Set<(payload: never) => void>>();

  public on<K extends keyof TEvents>(event: K, listener: (payload: TEvents[K]) => void): Unsubscribe {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener as (payload: never) => void);
    return () => this.off(event, listener);
  }

  public once<K extends keyof TEvents>(event: K, listener: (payload: TEvents[K]) => void): Unsubscribe {
    const off = this.on(event, (payload) => {
      off();
      listener(payload);
    });
    return off;
  }

  public off<K extends keyof TEvents>(event: K, listener: (payload: TEvents[K]) => void): void {
    this.listeners.get(event)?.delete(listener as (payload: never) => void);
  }

  /** Delivers synchronously, in subscription order. A snapshot is taken so listeners may unsubscribe. */
  public emit<K extends keyof TEvents>(event: K, payload: TEvents[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const listener of [...set]) {
      (listener as (payload: TEvents[K]) => void)(payload);
    }
  }

  public listenerCount<K extends keyof TEvents>(event: K): number {
    return this.listeners.get(event)?.size ?? 0;
  }

  public dispose(): void {
    this.listeners.clear();
  }
}
