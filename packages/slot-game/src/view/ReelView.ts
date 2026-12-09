import { Container } from 'pixi.js';
import { gsap } from 'gsap';
import { MotionBlurFilter, type IUpdatable } from '@pixi-slot/engine';
import type { SymbolId } from '../game/types';
import { CELL_HEIGHT, CELL_WIDTH } from './metrics';
import type { SymbolFactory } from './SymbolFactory';
import type { SymbolView } from './SymbolView';
import { ReelScroller } from './spin/ReelScroller';
import type { IReelSpinStrategy } from './spin/ReelSpinStrategy';

/**
 * One reel column. Holds `rows + 1` pooled symbols (one hidden above the window) and renders
 * the `ReelScroller` state. Speed is driven by GSAP; position integrates speed every frame.
 */
export class ReelView extends Container implements IUpdatable {
  /** Current speed in symbols/second (public so FX like motion blur can read it). */
  public speed = 0;
  private readonly slots: SymbolView[] = [];
  private readonly scroller: ReelScroller;
  private readonly strip = new Container();
  private tweens: gsap.core.Animation[] = [];
  private readonly blur: MotionBlurFilter | null;
  private lastDistance = 0;

  public constructor(
    public readonly index: number,
    private readonly rows: number,
    private readonly factory: SymbolFactory,
    randomSymbol: () => SymbolId,
    initial: readonly SymbolId[],
    motionBlur = true,
  ) {
    super();
    this.blur = motionBlur ? new MotionBlurFilter() : null;
    this.addChild(this.strip);
    this.scroller = new ReelScroller(rows, randomSymbol, (id) => this.shift(id));
    for (const id of [randomSymbol(), ...initial]) this.slots.push(this.add(id));
    this.layoutSlots();
  }

  /** Visible symbol at `row` (0 = top). */
  public symbolAt(row: number): SymbolView {
    const s = this.slots[row + 1];
    if (!s) throw new Error(`ReelView: no symbol at row ${row}`);
    return s;
  }

  public update(dtMs: number): void {
    if (this.speed > 0 && !this.scroller.isLanding) {
      this.scroller.setDistance(this.scroller.distance + (this.speed * dtMs) / 1000);
      this.layoutSlots();
    }
    this.updateBlur(dtMs);
  }

  /** Blur length ≈ half the on-screen travel this frame; filter detached when nearly still. */
  private updateBlur(dtMs: number): void {
    const travelled = Math.max(0, this.scroller.distance - this.lastDistance) * CELL_HEIGHT;
    this.lastDistance = this.scroller.distance;
    if (!this.blur || dtMs <= 0) return;
    const strength = Math.min(travelled * 0.5 * (16.7 / dtMs), 36);
    const attached = (this.strip.filters?.length ?? 0) > 0; // v8 returns undefined when unset
    if (strength > 3) {
      this.blur.strength = strength;
      if (!attached) this.strip.filters = [this.blur];
    } else if (attached) {
      this.strip.filters = [];
    }
  }

  /** Anticipation nudge upward, then accelerate to top speed. */
  public start(strategy: IReelSpinStrategy): gsap.core.Timeline {
    this.killTweens();
    const delay = strategy.startDelay(this.index);
    const tl = gsap
      .timeline({ delay })
      .to(this.strip, { y: -CELL_HEIGHT * 0.12, duration: 0.12, ease: 'power2.out' })
      .to(this.strip, { y: 0, duration: 0.1, ease: 'power2.in' })
      .to(this, { speed: strategy.maxSpeed, duration: strategy.accelTime, ease: 'power2.in' }, '<');
    this.tweens.push(tl);
    return tl;
  }

  /**
   * Decelerates onto `column` with a `back.out` bounce. Duration is derived from the current speed
   * so the hand-off from constant spin to the stop curve has no visible velocity jump:
   * back.out(s) starts with slope (s + 3), so duration = distance · (s + 3) / speed.
   */
  public stop(column: readonly SymbolId[], strategy: IReelSpinStrategy): gsap.core.Timeline {
    this.killTweens();
    this.strip.y = 0;
    const target = this.scroller.planStop(column, strategy.extraSteps(this.index));
    const from = this.scroller.distance;
    const s = strategy.bounce;
    const speed = Math.max(this.speed, strategy.maxSpeed * 0.5);
    const duration = ((target - from) * (s + 3)) / speed;
    const proxy = { d: from };
    const tl = gsap.timeline();
    tl.set(this, { speed: 0 }).to(proxy, {
      d: target,
      duration,
      ease: `back.out(${s})`,
      onUpdate: () => {
        this.scroller.setDistance(proxy.d);
        this.layoutSlots();
      },
    });
    this.tweens.push(tl);
    return tl;
  }

  /** Snaps exactly onto the landing target. Called by the owner when the stop animation completes. */
  public settle(): void {
    this.speed = 0;
    this.scroller.settle();
    this.layoutSlots();
  }

  public override destroy(): void {
    this.killTweens();
    this.strip.filters = [];
    this.blur?.destroy();
    this.slots.forEach((s) => this.factory.release(s));
    this.slots.length = 0;
    super.destroy({ children: true });
  }

  private shift(incoming: SymbolId): void {
    const out = this.slots.pop();
    if (out) this.factory.release(out);
    this.slots.unshift(this.add(incoming));
  }

  private add(id: SymbolId): SymbolView {
    const view = this.factory.create(id);
    this.strip.addChild(view);
    return view;
  }

  private layoutSlots(): void {
    const offset = this.scroller.offset;
    for (let i = 0; i < this.slots.length; i++) {
      (this.slots[i] as SymbolView).position.set(
        CELL_WIDTH / 2,
        (i - 1 + offset) * CELL_HEIGHT + CELL_HEIGHT / 2,
      );
    }
  }

  private killTweens(): void {
    this.tweens.forEach((t) => t.kill());
    this.tweens = [];
  }

  /** Exposed for tests/debug. */
  public get visibleIds(): SymbolId[] {
    return Array.from({ length: this.rows }, (_, r) => this.symbolAt(r).symbolId);
  }
}
