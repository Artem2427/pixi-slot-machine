import { describe, expect, it } from 'vitest';
import { anchorPoint, fitContain, orientationOf, safeRect, type Viewport } from '../src';

const vp: Viewport = {
  width: 400,
  height: 800,
  orientation: 'portrait',
  devicePixelRatio: 3,
  safeArea: { top: 40, right: 0, bottom: 20, left: 0 },
};

describe('layout math', () => {
  it('computes the safe rect', () => {
    expect(safeRect(vp)).toEqual({ x: 0, y: 40, width: 400, height: 740 });
  });

  it('fits content (contain) and centres it', () => {
    const fit = fitContain({ width: 1000, height: 500 }, { x: 0, y: 0, width: 400, height: 800 });
    expect(fit.scale).toBeCloseTo(0.4);
    expect(fit.x).toBeCloseTo(0);
    expect(fit.y).toBeCloseTo(300);
  });

  it('respects maxScale', () => {
    expect(fitContain({ width: 10, height: 10 }, { x: 0, y: 0, width: 100, height: 100 }, 2).scale).toBe(2);
  });

  it('resolves anchors with inward margins', () => {
    const area = { x: 0, y: 0, width: 100, height: 50 };
    expect(anchorPoint('top-left', area, 5)).toEqual({ x: 5, y: 5 });
    expect(anchorPoint('bottom-right', area, 5)).toEqual({ x: 95, y: 45 });
    expect(anchorPoint('center', area, 5)).toEqual({ x: 50, y: 25 });
    expect(anchorPoint('bottom', area)).toEqual({ x: 50, y: 50 });
  });

  it('detects orientation', () => {
    expect(orientationOf({ width: 2, height: 1 })).toBe('landscape');
    expect(orientationOf({ width: 1, height: 2 })).toBe('portrait');
  });
});
