import { gsap } from 'gsap';
import type { ShineFilter } from '@pixi-slot/engine';
import type { Position, Win } from '../game/types';
import type { ReelSetView } from './ReelSetView';
import type { WinLineView } from './WinLineView';

/**
 * Highlights winning symbols and lines. Owns no timing — states decide *when* to show what,
 * this class only knows *how* (SRP).
 */
export class WinPresenter {
  private active = false;
  private shineTween: gsap.core.Timeline | null = null;

  public constructor(
    private readonly reels: ReelSetView,
    private readonly lines: WinLineView,
    private readonly reelCount: number,
    private readonly rows: number,
    /** Custom GLSL glow+shine for winning symbols; null on low-end devices. */
    private readonly shine: ShineFilter | null = null,
  ) {}

  public showAll(wins: readonly Win[]): void {
    this.highlight(wins.flatMap((w) => w.positions));
    this.lines.show(wins.flatMap((w) => (w.kind === 'line' ? [w.lineIndex] : [])));
  }

  public showOne(win: Win): void {
    this.highlight(win.positions);
    this.lines.show(win.kind === 'line' ? [win.lineIndex] : []);
  }

  public clear(): void {
    if (!this.active) return;
    this.active = false;
    this.shineTween?.kill();
    this.shineTween = null;
    this.lines.clear();
    this.forEachCell((reel, row) => {
      const s = this.reels.symbolAt(reel, row);
      s.stopWin();
      s.dim(false);
      s.filters = null;
    });
  }

  private highlight(positions: readonly Position[]): void {
    this.active = true;
    const winning = new Set(positions.map(([r, c]) => `${r}:${c}`));
    this.forEachCell((reel, row) => {
      const s = this.reels.symbolAt(reel, row);
      const isWin = winning.has(`${reel}:${row}`);
      s.dim(!isWin);
      if (isWin) s.playWin();
      else s.stopWin();
      s.filters = isWin && this.shine ? [this.shine] : null;
    });
    if (this.shine && !this.shineTween) {
      const shine = this.shine;
      this.shineTween = gsap
        .timeline({ repeat: -1 })
        .fromTo(shine, { progress: 0 }, { progress: 1, duration: 1.1, ease: 'power1.inOut' })
        .fromTo(
          shine,
          { glow: 0.6 },
          { glow: 1.4, duration: 0.55, yoyo: true, repeat: 1, ease: 'sine.inOut' },
          0,
        )
        .to({}, { duration: 0.4 });
    }
  }

  private forEachCell(fn: (reel: number, row: number) => void): void {
    for (let reel = 0; reel < this.reelCount; reel++) for (let row = 0; row < this.rows; row++) fn(reel, row);
  }
}
