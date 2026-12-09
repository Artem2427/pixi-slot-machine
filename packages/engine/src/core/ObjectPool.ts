/**
 * Generic object pool — **Object Pool pattern**.
 *
 * Reel symbols scroll off the bottom and come back at the top many times per second. Creating
 * and destroying Pixi display objects that fast causes GC pauses (visible as dropped frames on
 * mobile). Instead, objects are recycled: `release` resets and stores them, `acquire` reuses one.
 */
export interface ObjectPoolOptions<T> {
  /** Creates a brand new object when the pool is empty. */
  create: () => T;
  /** Returns an object to a neutral state before it is stored. */
  reset?: (item: T) => void;
  /** Called for objects dropped because the pool is full, and on `dispose`. */
  destroy?: (item: T) => void;
  /** Upper bound on stored (idle) objects. Defaults to Infinity. */
  maxSize?: number;
  /** Objects to create up front, so the first spin does not allocate. */
  prewarm?: number;
}

export class ObjectPool<T> {
  private readonly free: T[] = [];
  private readonly inUse = new Set<T>();
  private readonly maxSize: number;
  private createdCount = 0;

  public constructor(private readonly options: ObjectPoolOptions<T>) {
    this.maxSize = options.maxSize ?? Number.POSITIVE_INFINITY;
    for (let i = 0; i < (options.prewarm ?? 0); i++) this.free.push(this.make());
  }

  public acquire(): T {
    const item = this.free.pop() ?? this.make();
    this.inUse.add(item);
    return item;
  }

  public release(item: T): void {
    if (!this.inUse.delete(item))
      throw new Error('ObjectPool: released an object not acquired from this pool');
    this.options.reset?.(item);
    if (this.free.length < this.maxSize) this.free.push(item);
    else this.options.destroy?.(item);
  }

  /** Objects idle in the pool. */
  public get freeCount(): number {
    return this.free.length;
  }

  /** Objects currently handed out. */
  public get usedCount(): number {
    return this.inUse.size;
  }

  /** Total objects ever constructed — a leak check in tests and the debug panel. */
  public get totalCreated(): number {
    return this.createdCount;
  }

  /** Destroys idle and in-use objects. The pool must not be used afterwards. */
  public dispose(): void {
    const destroy = this.options.destroy;
    if (destroy) {
      this.free.forEach(destroy);
      this.inUse.forEach(destroy);
    }
    this.free.length = 0;
    this.inUse.clear();
  }

  private make(): T {
    this.createdCount++;
    return this.options.create();
  }
}
