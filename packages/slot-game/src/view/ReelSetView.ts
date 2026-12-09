import { Container, FillGradient, Graphics } from 'pixi.js';
import { gsap } from 'gsap';
import type { IDisposable, IUpdatable } from '@pixi-slot/engine';
import type { SymbolId, SymbolMatrix } from '../game/types';
import { CELL_HEIGHT, CELL_WIDTH } from './metrics';
import { ReelView } from './ReelView';
import type { SymbolFactory } from './SymbolFactory';
import type { SymbolView } from './SymbolView';
import type { IReelSpinStrategy } from './spin/ReelSpinStrategy';

/**
 * All reels plus frame and **one** rectangular mask for the whole reel window.
 * One mask instead of five: every mask is a stencil/scissor push-pop that breaks batching, and the
 * reels sit edge to edge so one rectangle clips them all identically.
 */
export class ReelSetView extends Container implements IUpdatable, IDisposable {
  public readonly reels: ReelView[] = [];
  public readonly reelWidth: number;
  public readonly reelHeight: number;
  private stopAnims: gsap.core.Animation[] = [];
  private timeScale = 1;

  public constructor(
    reelCount: number,
    private readonly rows: number,
    factory: SymbolFactory,
    randomSymbol: () => SymbolId,
    initial: SymbolMatrix,
    motionBlur = true,
  ) {
    super();
    this.reelWidth = reelCount * CELL_WIDTH;
    this.reelHeight = rows * CELL_HEIGHT;

    this.addChild(this.drawFrame());
    const reelLayer = new Container();
    for (let i = 0; i < reelCount; i++) {
      const reel = new ReelView(i, rows, factory, randomSymbol, initial[i] ?? [], motionBlur);
      reel.x = i * CELL_WIDTH;
      this.reels.push(reel);
      reelLayer.addChild(reel);
    }
    const mask = new Graphics().rect(0, 0, this.reelWidth, this.reelHeight).fill(0xffffff);
    reelLayer.addChild(mask);
    reelLayer.mask = mask;
    this.addChild(reelLayer);
    this.addChild(this.drawDividers(reelCount));
  }

  public update(dt: number): void {
    for (const reel of this.reels) reel.update(dt);
  }

  public start(strategy: IReelSpinStrategy): void {
    this.killStopAnims();
    this.reels.forEach((r) => r.start(strategy));
  }

  /**
   * Stops every reel on its result column with staggered timing.
   * Resolves when the last reel has settled; `onReelStop` fires per reel (for sound/FX).
   */
  public stop(
    matrix: SymbolMatrix,
    strategy: IReelSpinStrategy,
    onReelStop?: (reel: number) => void,
  ): Promise<void> {
    this.killStopAnims();
    const done = this.reels.map(
      (reel, i) =>
        new Promise<void>((resolve) => {
          const call = gsap.delayedCall(strategy.stopDelay(i), () => {
            const landing = reel.stop(matrix[i] ?? [], strategy);
            landing.timeScale(this.timeScale);
            landing.eventCallback('onComplete', () => {
              reel.settle();
              onReelStop?.(i);
              resolve();
            });
            this.stopAnims.push(landing);
          });
          call.timeScale(this.timeScale);
          this.stopAnims.push(call);
        }),
    );
    return Promise.all(done).then(() => undefined);
  }

  /** "Slam stop": the player tapped spin again — fast-forward the remaining stop sequence. */
  public hurry(): void {
    this.timeScale = 4;
    this.stopAnims.forEach((a) => a.timeScale(this.timeScale));
  }

  public symbolAt(reel: number, row: number): SymbolView {
    const r = this.reels[reel];
    if (!r) throw new Error(`No reel ${reel}`);
    return r.symbolAt(row);
  }

  /** Centre of a cell in this container's space (for win lines / FX). */
  public cellCenter(reel: number, row: number): { x: number; y: number } {
    return { x: reel * CELL_WIDTH + CELL_WIDTH / 2, y: row * CELL_HEIGHT + CELL_HEIGHT / 2 };
  }

  public get visibleMatrix(): SymbolId[][] {
    return this.reels.map((r) => r.visibleIds);
  }

  public dispose(): void {
    this.killStopAnims();
    this.destroy({ children: true });
  }

  private killStopAnims(): void {
    this.stopAnims.forEach((a) => a.kill());
    this.stopAnims = [];
    this.timeScale = 1;
  }

  private drawFrame(): Graphics {
    const pad = 18;
    const bg = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      colorStops: [
        { offset: 0, color: '#1d1446' },
        { offset: 0.5, color: '#2c1f63' },
        { offset: 1, color: '#1d1446' },
      ],
      textureSpace: 'local',
    });
    return new Graphics()
      .roundRect(-pad - 10, -pad - 10, this.reelWidth + (pad + 10) * 2, this.reelHeight + (pad + 10) * 2, 36)
      .fill(0x0d0826)
      .stroke({ width: 6, color: 0xffc94d })
      .roundRect(-pad, -pad, this.reelWidth + pad * 2, this.reelHeight + pad * 2, 24)
      .fill(bg);
  }

  private drawDividers(reelCount: number): Graphics {
    const g = new Graphics();
    for (let i = 1; i < reelCount; i++) {
      g.moveTo(i * CELL_WIDTH, 6).lineTo(i * CELL_WIDTH, this.reelHeight - 6);
    }
    return g.stroke({ width: 2, color: 0xffffff, alpha: 0.08 });
  }
}
