import type { IDisposable, Unsubscribe } from '../core/interfaces';

type DocLike = Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'>;

/**
 * Page Visibility API. When the tab is hidden the game pauses the ticker and suspends audio:
 * browsers throttle rAF anyway, and a slot game must never play sounds in a background tab.
 */
export class VisibilityService implements IDisposable {
  private readonly listeners = new Set<(hidden: boolean) => void>();
  private readonly onChange = (): void => {
    const hidden = this.hidden;
    this.listeners.forEach((l) => l(hidden));
  };

  public constructor(private readonly doc: DocLike = document) {
    doc.addEventListener('visibilitychange', this.onChange);
  }

  public get hidden(): boolean {
    return this.doc.visibilityState === 'hidden';
  }

  public subscribe(listener: (hidden: boolean) => void): Unsubscribe {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public dispose(): void {
    this.doc.removeEventListener('visibilitychange', this.onChange);
    this.listeners.clear();
  }
}
