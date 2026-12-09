/** The subset of the Web Storage API we use — lets tests pass an in-memory fake. */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * Typed, namespaced wrapper over `localStorage`.
 * Never throws: Safari private mode and full quotas raise on `setItem`, and a corrupted JSON value
 * must not brick the game — it falls back to the default instead.
 */
export class StorageService {
  public constructor(
    private readonly namespace: string,
    private readonly storage: StorageLike | null = safeLocalStorage(),
  ) {}

  public get<T>(key: string, fallback: T): T {
    try {
      const raw = this.storage?.getItem(this.k(key));
      return raw == null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  }

  public set<T>(key: string, value: T): boolean {
    try {
      this.storage?.setItem(this.k(key), JSON.stringify(value));
      return this.storage !== null;
    } catch {
      return false;
    }
  }

  public remove(key: string): void {
    try {
      this.storage?.removeItem(this.k(key));
    } catch {
      /* ignore */
    }
  }

  private k(key: string): string {
    return `${this.namespace}:${key}`;
  }
}

function safeLocalStorage(): StorageLike | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null; // access itself can throw when cookies are blocked
  }
}
