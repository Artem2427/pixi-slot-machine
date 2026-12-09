import { ObjectPool, type BakedAtlas, type IDisposable } from '@pixi-slot/engine';
import type { SymbolId } from '../game/types';
import { SymbolView } from './SymbolView';

/**
 * **Factory** + **Object Pool**: the only place that knows how a symbol id becomes a display
 * object. Reels ask for "a gem", not "a Sprite with texture X".
 */
export class SymbolFactory implements IDisposable {
  private readonly pool: ObjectPool<SymbolView>;

  public constructor(
    private readonly atlas: BakedAtlas,
    prewarm = 40,
  ) {
    this.pool = new ObjectPool<SymbolView>({
      create: () => new SymbolView(),
      reset: (v) => v.reset(),
      destroy: (v) => v.destroy({ children: true }),
      maxSize: 64,
      prewarm,
    });
  }

  public create(id: SymbolId): SymbolView {
    const view = this.pool.acquire();
    view.setSymbol(id, this.atlas.get(`symbol/${id}`));
    return view;
  }

  public release(view: SymbolView): void {
    this.pool.release(view);
  }

  public get stats(): { free: number; used: number; created: number } {
    return { free: this.pool.freeCount, used: this.pool.usedCount, created: this.pool.totalCreated };
  }

  public dispose(): void {
    this.pool.dispose();
  }
}
