import type { IDisposable } from './interfaces';

/**
 * A typed key for a service. The phantom `T` lets `resolve(token)` return the right type without
 * casts, and the `symbol` guarantees two tokens never collide even with the same description.
 */
export interface ServiceToken<T> {
  readonly key: symbol;
  readonly name: string;
  /** Phantom field — never set at runtime, only carries `T` for the type checker. */
  readonly __type?: T;
}

export function createToken<T>(name: string): ServiceToken<T> {
  return { key: Symbol(name), name };
}

type Factory<T> = (locator: ServiceLocator) => T;

/**
 * Minimal DI container used **only at the composition root** (`main.ts` / `Engine` bootstrap).
 *
 * Rule: classes never call `locator.resolve` themselves. They declare dependencies as constructor
 * parameters typed by interfaces (`ISpinService`, `ISoundManager`), and the root wires concrete
 * implementations — **Dependency Injection** with the locator as a registry, not a hidden global.
 * This avoids the classic Service Locator anti-pattern (hidden dependencies, untestable classes),
 * while still giving one place that owns object lifetimes and disposal order.
 */
export class ServiceLocator implements IDisposable {
  private readonly factories = new Map<symbol, Factory<unknown>>();
  private readonly instances = new Map<symbol, unknown>();
  /** Creation order, so `dispose` tears down in reverse (dependents before dependencies). */
  private readonly creationOrder: symbol[] = [];

  /** Registers a lazily-created singleton (within this container). */
  public register<T>(token: ServiceToken<T>, factory: Factory<T>): this {
    if (this.factories.has(token.key) || this.instances.has(token.key)) {
      throw new Error(`Service already registered: ${token.name}`);
    }
    this.factories.set(token.key, factory);
    return this;
  }

  /** Registers an already-built instance. */
  public registerInstance<T>(token: ServiceToken<T>, instance: T): this {
    if (this.factories.has(token.key) || this.instances.has(token.key)) {
      throw new Error(`Service already registered: ${token.name}`);
    }
    this.instances.set(token.key, instance);
    this.creationOrder.push(token.key);
    return this;
  }

  public has(token: ServiceToken<unknown>): boolean {
    return this.instances.has(token.key) || this.factories.has(token.key);
  }

  public resolve<T>(token: ServiceToken<T>): T {
    if (this.instances.has(token.key)) return this.instances.get(token.key) as T;
    const factory = this.factories.get(token.key);
    if (!factory) throw new Error(`Service not registered: ${token.name}`);
    this.factories.delete(token.key); // guards against circular resolution
    const instance = (factory as Factory<T>)(this);
    this.instances.set(token.key, instance);
    this.creationOrder.push(token.key);
    return instance;
  }

  /** Disposes every created service that implements `IDisposable`, newest first. */
  public dispose(): void {
    for (const key of [...this.creationOrder].reverse()) {
      const instance = this.instances.get(key);
      if (isDisposable(instance)) instance.dispose();
    }
    this.instances.clear();
    this.factories.clear();
    this.creationOrder.length = 0;
  }
}

function isDisposable(value: unknown): value is IDisposable {
  return typeof value === 'object' && value !== null && typeof (value as IDisposable).dispose === 'function';
}
