import type { IDisposable } from './interfaces';

type Disposer = IDisposable | (() => void);

/**
 * Collects cleanup work (unsubscribe functions, disposables) so an owner can release everything it
 * registered with one `dispose()` call — the main tool against listener leaks on restart.
 */
export class DisposableBag implements IDisposable {
  private items: Disposer[] = [];

  public add<T extends Disposer>(item: T): T {
    this.items.push(item);
    return item;
  }

  public dispose(): void {
    const items = this.items.reverse();
    this.items = [];
    for (const item of items) {
      if (typeof item === 'function') item();
      else item.dispose();
    }
  }
}
