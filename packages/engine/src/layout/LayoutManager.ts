import type { IDisposable, IResizable, Viewport } from '../core/interfaces';
import { orientationOf } from './layoutMath';

/**
 * Single source of truth for screen size. Listens to `resize`, `orientationchange` and a
 * `matchMedia('(orientation: portrait)')` query (iOS fires resize before the new size is final,
 * so the update is deferred to the next animation frame), then notifies every `IResizable`.
 */
export class LayoutManager implements IDisposable {
  private readonly targets = new Set<IResizable>();
  private readonly mql: MediaQueryList | null;
  private current: Viewport;
  private rafId = 0;
  private readonly schedule = (): void => {
    cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame(() => this.refresh());
  };

  public constructor(private readonly win: Window = window) {
    this.current = this.measure();
    win.addEventListener('resize', this.schedule);
    win.addEventListener('orientationchange', this.schedule);
    this.mql = win.matchMedia?.('(orientation: portrait)') ?? null;
    this.mql?.addEventListener('change', this.schedule);
  }

  public get viewport(): Viewport {
    return this.current;
  }

  /** Registers a target and immediately sizes it. */
  public add(target: IResizable): () => void {
    this.targets.add(target);
    target.resize(this.current);
    return () => this.targets.delete(target);
  }

  public refresh(): void {
    this.current = this.measure();
    this.targets.forEach((t) => t.resize(this.current));
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.win.removeEventListener('resize', this.schedule);
    this.win.removeEventListener('orientationchange', this.schedule);
    this.mql?.removeEventListener('change', this.schedule);
    this.targets.clear();
  }

  private measure(): Viewport {
    const width = this.win.innerWidth;
    const height = this.win.innerHeight;
    return {
      width,
      height,
      orientation: orientationOf({ width, height }),
      devicePixelRatio: this.win.devicePixelRatio || 1,
      safeArea: readSafeArea(this.win.document),
    };
  }
}

/** Reads CSS `env(safe-area-inset-*)` via a hidden probe element (there is no JS API for it). */
function readSafeArea(doc: Document): Viewport['safeArea'] {
  const probe = doc.createElement('div');
  probe.style.cssText =
    'position:fixed;visibility:hidden;pointer-events:none;' +
    'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  doc.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const area = {
    top: parseFloat(cs.paddingTop) || 0,
    right: parseFloat(cs.paddingRight) || 0,
    bottom: parseFloat(cs.paddingBottom) || 0,
    left: parseFloat(cs.paddingLeft) || 0,
  };
  probe.remove();
  return area;
}
