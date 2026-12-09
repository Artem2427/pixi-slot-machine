/**
 * Design-space metrics. The scene is authored at a fixed design resolution and scaled to the
 * screen by the layout system, so these numbers never change with device size.
 */
export const CELL_WIDTH = 210;
export const CELL_HEIGHT = 190;
export const SYMBOL_SIZE = { width: 196, height: 180 } as const;
export const REEL_GAP = 0;

export const DESIGN = {
  landscape: { width: 1920, height: 1080 },
  portrait: { width: 1080, height: 1920 },
} as const;
