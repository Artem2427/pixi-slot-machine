import type { StorageService } from '@pixi-slot/engine';
import type { IBalanceStore } from './MockSpinService';

/** Persists the mock server's wallet in localStorage so the demo balance survives reloads. */
export class StorageBalanceStore implements IBalanceStore {
  public constructor(private readonly storage: StorageService) {}
  public load(): number | null {
    const v = this.storage.get<number | null>('balance', null);
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  }
  public save(balance: number): void {
    this.storage.set('balance', balance);
  }
}
