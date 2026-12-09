import type { SymbolId } from '../../game/types';

/**
 * Pure scrolling math for one reel — no Pixi, so it is unit-tested directly.
 *
 * The reel is modelled as an endless tape moving down. `distance` counts symbols travelled;
 * every time it crosses an integer, the bottom symbol leaves and a new one enters at the top
 * (`onShift`). To **land exactly on the server result**, `planStop` reserves the upcoming steps:
 * the result column is fed in bottom-first, followed by one hidden filler above the window, and
 * the returned integer target is the distance at which the window shows exactly that column.
 */
export class ReelScroller {
  private travelled = 0;
  private step = 0;
  private landing: { start: number; symbols: readonly SymbolId[]; target: number } | null = null;

  public constructor(
    private readonly rows: number,
    private readonly randomSymbol: () => SymbolId,
    private readonly onShift: (incoming: SymbolId) => void,
  ) {}

  public get distance(): number {
    return this.travelled;
  }

  /** Fractional position within the current step, 0..1. */
  public get offset(): number {
    return this.travelled - this.step;
  }

  public get isLanding(): boolean {
    return this.landing !== null;
  }

  public setDistance(value: number): void {
    // Safety net for bouncy easing: never travel into the step after the landing target,
    // otherwise an extra symbol would shift in and the result would be off by one.
    const d = this.landing ? Math.min(value, this.landing.target + 0.999) : value;
    this.travelled = Math.max(d, this.travelled - this.offset); // never scroll back across a step
    while (Math.floor(this.travelled) > this.step) {
      this.step++;
      this.onShift(this.symbolForStep(this.step));
    }
  }

  /**
   * Reserves the steps needed to show `column` (top→bottom) after `extraSteps` filler symbols.
   * Returns the integer distance at which the reel must stop.
   */
  public planStop(column: readonly SymbolId[], extraSteps: number): number {
    if (column.length !== this.rows) throw new Error('ReelScroller: column height mismatch');
    const start = this.step + 1 + Math.max(0, extraSteps);
    const target = start + this.rows;
    this.landing = { start, symbols: [...column].reverse(), target };
    return target;
  }

  /** Call when the stop animation is done. */
  public settle(): void {
    if (this.landing) {
      this.setDistance(this.landing.target);
      this.travelled = this.landing.target;
    }
    this.landing = null;
  }

  private symbolForStep(step: number): SymbolId {
    const l = this.landing;
    if (l && step >= l.start && step < l.start + this.rows) return l.symbols[step - l.start] as SymbolId;
    return this.randomSymbol();
  }
}
