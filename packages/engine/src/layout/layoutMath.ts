import type { Orientation, Viewport } from '../core/interfaces';

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Rect extends Size {
  readonly x: number;
  readonly y: number;
}

export interface FitResult {
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

export type Anchor =
  'top-left' | 'top' | 'top-right' | 'left' | 'center' | 'right' | 'bottom-left' | 'bottom' | 'bottom-right';

/** Area of the viewport not covered by notches / home indicators. */
export function safeRect(viewport: Viewport): Rect {
  const { top, right, bottom, left } = viewport.safeArea;
  return { x: left, y: top, width: viewport.width - left - right, height: viewport.height - top - bottom };
}

/**
 * Uniformly scales `content` to fit inside `area` ("contain"), centred.
 * Used to map the fixed design resolution of the game scene onto any screen.
 */
export function fitContain(content: Size, area: Rect, maxScale = Number.POSITIVE_INFINITY): FitResult {
  const scale = Math.min(area.width / content.width, area.height / content.height, maxScale);
  return {
    scale,
    x: area.x + (area.width - content.width * scale) / 2,
    y: area.y + (area.height - content.height * scale) / 2,
  };
}

/** Point in `area` for an anchor, optionally offset inward by `margin`. */
export function anchorPoint(anchor: Anchor, area: Rect, margin = 0): { x: number; y: number } {
  const h = anchor.includes('left') ? 0 : anchor.includes('right') ? 1 : 0.5;
  const v = anchor.startsWith('top') ? 0 : anchor.startsWith('bottom') ? 1 : 0.5;
  return {
    x: area.x + area.width * h + margin * (h === 0 ? 1 : h === 1 ? -1 : 0),
    y: area.y + area.height * v + margin * (v === 0 ? 1 : v === 1 ? -1 : 0),
  };
}

export function orientationOf(size: Size): Orientation {
  return size.height > size.width ? 'portrait' : 'landscape';
}
