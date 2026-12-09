/** Static capability snapshot; read once at boot to pick quality settings. */
export interface DeviceInfo {
  readonly devicePixelRatio: number;
  readonly isTouch: boolean;
  readonly prefersReducedMotion: boolean;
  readonly isLowEnd: boolean;
}

export function detectDevice(win: Window = window): DeviceInfo {
  const mq = (q: string): boolean => win.matchMedia?.(q).matches ?? false;
  const cores = win.navigator.hardwareConcurrency ?? 4;
  return {
    devicePixelRatio: win.devicePixelRatio || 1,
    isTouch: mq('(pointer: coarse)'),
    prefersReducedMotion: mq('(prefers-reduced-motion: reduce)'),
    isLowEnd: cores <= 4 && mq('(pointer: coarse)'),
  };
}

/**
 * Render resolution: honour high-DPI screens but cap at 2 — a 3x phone would render 2.25x more
 * pixels than 2x for barely visible gain, burning fill-rate and battery.
 */
export function pickResolution(device: DeviceInfo, cap = 2): number {
  return Math.min(device.devicePixelRatio, device.isLowEnd ? 1.5 : cap);
}
