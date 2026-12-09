import type { IDisposable, Unsubscribe } from '../core/interfaces';

/**
 * Fullscreen API wrapper. `isSupported` is false on iPhone Safari (no element fullscreen),
 * so the UI hides the button there instead of showing one that does nothing.
 */
export class FullscreenService implements IDisposable {
  private readonly listeners = new Set<(active: boolean) => void>();
  private readonly onChange = (): void => this.listeners.forEach((l) => l(this.isActive));

  public constructor(
    private readonly target: HTMLElement = document.documentElement,
    private readonly doc: Document = document,
  ) {
    doc.addEventListener('fullscreenchange', this.onChange);
  }

  public get isSupported(): boolean {
    return this.doc.fullscreenEnabled === true && typeof this.target.requestFullscreen === 'function';
  }

  public get isActive(): boolean {
    return this.doc.fullscreenElement != null;
  }

  public async toggle(): Promise<void> {
    if (!this.isSupported) return;
    try {
      if (this.isActive) await this.doc.exitFullscreen();
      else await this.target.requestFullscreen({ navigationUI: 'hide' });
    } catch {
      /* user gesture missing or denied — nothing to do */
    }
  }

  public subscribe(listener: (active: boolean) => void): Unsubscribe {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public dispose(): void {
    this.doc.removeEventListener('fullscreenchange', this.onChange);
    this.listeners.clear();
  }
}
