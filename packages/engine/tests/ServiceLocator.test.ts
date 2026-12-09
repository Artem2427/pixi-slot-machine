import { describe, expect, it } from 'vitest';
import { ServiceLocator, createToken, type IDisposable } from '../src';

interface IGreeter {
  greet(): string;
}

describe('ServiceLocator', () => {
  it('lazily creates and caches services', () => {
    const T = createToken<IGreeter>('greeter');
    let created = 0;
    const loc = new ServiceLocator().register(T, () => {
      created++;
      return { greet: () => 'hi' };
    });
    expect(created).toBe(0);
    expect(loc.resolve(T).greet()).toBe('hi');
    expect(loc.resolve(T)).toBe(loc.resolve(T));
    expect(created).toBe(1);
  });

  it('resolves dependencies through the factory argument', () => {
    const A = createToken<{ n: number }>('a');
    const B = createToken<{ doubled: number }>('b');
    const loc = new ServiceLocator()
      .register(B, (l) => ({ doubled: l.resolve(A).n * 2 }))
      .registerInstance(A, { n: 21 });
    expect(loc.resolve(B).doubled).toBe(42);
  });

  it('throws on missing, duplicate and circular registrations', () => {
    const A = createToken<number>('a');
    const B = createToken<number>('b');
    const loc = new ServiceLocator();
    expect(() => loc.resolve(A)).toThrow(/not registered/);
    loc.registerInstance(A, 1);
    expect(() => loc.registerInstance(A, 2)).toThrow(/already/);
    const circ = new ServiceLocator().register(B, (l) => l.resolve(B));
    expect(() => circ.resolve(B)).toThrow();
  });

  it('disposes services in reverse creation order', () => {
    const order: string[] = [];
    const mk = (n: string): IDisposable => ({ dispose: () => order.push(n) });
    const A = createToken<IDisposable>('a');
    const B = createToken<IDisposable>('b');
    const loc = new ServiceLocator().register(A, () => mk('a')).register(B, (l) => (l.resolve(A), mk('b')));
    loc.resolve(B);
    loc.dispose();
    expect(order).toEqual(['b', 'a']);
  });
});
