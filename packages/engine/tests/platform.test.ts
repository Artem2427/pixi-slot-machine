import { describe, expect, it, vi } from 'vitest';
import {
  pickResolution,
  StorageService,
  VibrationService,
  VisibilityService,
  type StorageLike,
} from '../src';

class MemStorage implements StorageLike {
  public data = new Map<string, string>();
  public getItem(k: string): string | null {
    return this.data.get(k) ?? null;
  }
  public setItem(k: string, v: string): void {
    this.data.set(k, v);
  }
  public removeItem(k: string): void {
    this.data.delete(k);
  }
}

describe('StorageService', () => {
  it('round-trips namespaced JSON', () => {
    const mem = new MemStorage();
    const s = new StorageService('slot', mem);
    s.set('settings', { turbo: true });
    expect(mem.data.has('slot:settings')).toBe(true);
    expect(s.get('settings', { turbo: false })).toEqual({ turbo: true });
    s.remove('settings');
    expect(s.get('settings', 1)).toBe(1);
  });

  it('falls back on corrupted data and survives throwing storage', () => {
    const mem = new MemStorage();
    mem.setItem('slot:x', '{not json');
    expect(new StorageService('slot', mem).get('x', 7)).toBe(7);
    const throwing: StorageLike = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => undefined,
    };
    const s = new StorageService('slot', throwing);
    expect(s.set('a', 1)).toBe(false);
    expect(s.get('a', 2)).toBe(2);
    expect(new StorageService('slot', null).set('a', 1)).toBe(false);
  });
});

describe('VisibilityService', () => {
  it('notifies on visibilitychange and detaches on dispose', () => {
    const target = new EventTarget();
    const doc = Object.assign(target, { visibilityState: 'visible' as DocumentVisibilityState });
    const svc = new VisibilityService(doc);
    const fn = vi.fn();
    svc.subscribe(fn);
    doc.visibilityState = 'hidden';
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(fn).toHaveBeenCalledWith(true);
    svc.dispose();
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('VibrationService', () => {
  it('vibrates only when supported and enabled', () => {
    const vibrate = vi.fn(() => true);
    const svc = new VibrationService({ vibrate });
    expect(svc.vibrate(50)).toBe(true);
    svc.enabled = false;
    expect(svc.vibrate(50)).toBe(false);
    expect(new VibrationService({}).vibrate(50)).toBe(false);
    expect(vibrate).toHaveBeenCalledOnce();
  });
});

describe('pickResolution', () => {
  it('caps DPR to save fill-rate', () => {
    const base = { isTouch: true, prefersReducedMotion: false, isLowEnd: false };
    expect(pickResolution({ ...base, devicePixelRatio: 3 })).toBe(2);
    expect(pickResolution({ ...base, devicePixelRatio: 3, isLowEnd: true })).toBe(1.5);
    expect(pickResolution({ ...base, devicePixelRatio: 1 })).toBe(1);
  });
});
