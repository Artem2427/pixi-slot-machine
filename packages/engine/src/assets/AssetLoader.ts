import { Assets, type AssetsManifest } from 'pixi.js';

export type ProgressCallback = (progress: number) => void;

/** What the game needs from an asset system — the game never imports `Assets` directly (DIP). */
export interface IAssetLoader {
  init(manifest: AssetsManifest): Promise<void>;
  /** Loads a bundle, reporting 0..1 progress. */
  loadBundle(name: string, onProgress?: ProgressCallback): Promise<void>;
  /** Starts downloading a bundle in the background (e.g. big-win assets while the player idles). */
  preloadBundle(name: string): void;
  get<T>(alias: string): T;
}

/**
 * Bundle-based loader over Pixi `Assets`. Bundles let the loading screen show only what is needed
 * to start (atlas + UI) while heavier, rarely used assets (Spine big win) stream in afterwards.
 */
export class PixiAssetLoader implements IAssetLoader {
  private initialized = false;

  public async init(manifest: AssetsManifest): Promise<void> {
    if (this.initialized) return;
    await Assets.init({ manifest });
    this.initialized = true;
  }

  public async loadBundle(name: string, onProgress?: ProgressCallback): Promise<void> {
    await Assets.loadBundle(name, onProgress);
    onProgress?.(1);
  }

  public preloadBundle(name: string): void {
    void Assets.backgroundLoadBundle(name);
  }

  public get<T>(alias: string): T {
    const asset = Assets.get<T>(alias);
    if (asset === undefined) throw new Error(`Asset not loaded: ${alias}`);
    return asset;
  }
}
