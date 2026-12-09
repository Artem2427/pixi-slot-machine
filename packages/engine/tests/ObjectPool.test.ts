import { describe, expect, it, vi } from 'vitest';
import { ObjectPool } from '../src';

describe('ObjectPool', () => {
  it('reuses released objects instead of creating new ones', () => {
    const pool = new ObjectPool({ create: () => ({ v: 0 }) });
    const a = pool.acquire();
    pool.release(a);
    const b = pool.acquire();
    expect(b).toBe(a);
    expect(pool.totalCreated).toBe(1);
  });

  it('resets on release and prewarms', () => {
    const reset = vi.fn((o: { v: number }) => (o.v = 0));
    const pool = new ObjectPool({ create: () => ({ v: 0 }), reset, prewarm: 3 });
    expect(pool.freeCount).toBe(3);
    const o = pool.acquire();
    o.v = 5;
    pool.release(o);
    expect(reset).toHaveBeenCalledOnce();
    expect(o.v).toBe(0);
  });

  it('destroys overflow beyond maxSize', () => {
    const destroy = vi.fn();
    const pool = new ObjectPool({ create: () => ({}), destroy, maxSize: 1 });
    const a = pool.acquire();
    const b = pool.acquire();
    pool.release(a);
    pool.release(b);
    expect(pool.freeCount).toBe(1);
    expect(destroy).toHaveBeenCalledWith(b);
  });

  it('rejects foreign or double releases', () => {
    const pool = new ObjectPool({ create: () => ({}) });
    const a = pool.acquire();
    pool.release(a);
    expect(() => pool.release(a)).toThrow();
    expect(() => pool.release({})).toThrow();
  });

  it('dispose destroys everything', () => {
    const destroy = vi.fn();
    const pool = new ObjectPool({ create: () => ({}), destroy, prewarm: 2 });
    pool.acquire();
    pool.dispose();
    expect(destroy).toHaveBeenCalledTimes(2);
    expect(pool.usedCount + pool.freeCount).toBe(0);
  });
});
