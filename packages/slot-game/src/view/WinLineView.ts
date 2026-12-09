import { Container, Graphics } from 'pixi.js';
import type { Payline } from '../game/types';

const LINE_COLORS = [0xffd34d, 0x4dd8ff, 0xff5cae, 0x7dff6b, 0xff8a3d, 0xb38cff, 0x5cffd9, 0xff4d4d];

/** Draws payline polylines through cell centres. Two strokes (wide/faint + thin/bright) fake a glow cheaply. */
export class WinLineView extends Container {
  private readonly g = new Graphics();

  public constructor(
    private readonly paylines: readonly Payline[],
    private readonly cellCenter: (reel: number, row: number) => { x: number; y: number },
  ) {
    super();
    this.addChild(this.g);
  }

  public show(lineIndexes: readonly number[]): void {
    this.g.clear();
    for (const index of lineIndexes) {
      const line = this.paylines[index];
      if (!line) continue;
      const pts = line.map((row, reel) => this.cellCenter(reel, row));
      const color = LINE_COLORS[index % LINE_COLORS.length] ?? 0xffffff;
      for (const [width, alpha] of [
        [18, 0.25],
        [6, 1],
      ] as const) {
        this.g.moveTo(pts[0]?.x ?? 0, pts[0]?.y ?? 0);
        pts.slice(1).forEach((p) => this.g.lineTo(p.x, p.y));
        this.g.stroke({ width, color, alpha, cap: 'round', join: 'round' });
      }
    }
  }

  public clear(): void {
    this.g.clear();
  }
}
