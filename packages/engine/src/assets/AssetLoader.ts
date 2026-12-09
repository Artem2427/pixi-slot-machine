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
  /** Unloads every bundle this loader loaded (frees GPU textures). */
  dispose(): Promise<void>;
}

/** Pixi `Assets` is a process-wide singleton: it can be initialised once, bundles added many times. */
let assetsInitialized = false;
const registeredBundles = new Set<string>();

/**
 * Bundle-based loader over Pixi `Assets`. Bundles let the loading screen show only what is needed
 * to start (atlas + UI) while heavier, rarely used assets (Spine big win) stream in afterwards.
 */
export class PixiAssetLoader implements IAssetLoader {
  private readonly loaded = new Set<string>();

  public async init(manifest: AssetsManifest): Promise<void> {
    if (!assetsInitialized) {
      await Assets.init({ manifest });
      assetsInitialized = true;
      manifest.bundles.forEach((b) => registeredBundles.add(b.name));
      return;
    }
    // Re-created engine (restart / HMR): only register bundles Pixi doesn't know yet.
    for (const bundle of manifest.bundles) {
      if (registeredBundles.has(bundle.name)) continue;
      Assets.addBundle(bundle.name, bundle.assets);
      registeredBundles.add(bundle.name);
    }
  }

  public async loadBundle(name: string, onProgress?: ProgressCallback): Promise<void> {
    await Assets.loadBundle(name, onProgress);
    this.loaded.add(name);
    onProgress?.(1);
  }

  public preloadBundle(name: string): void {
    void Assets.backgroundLoadBundle(name);
  }

  public async dispose(): Promise<void> {
    const names = [...this.loaded];
    this.loaded.clear();
    if (names.length) await Assets.unloadBundle(names);
  }

  public get<T>(alias: string): T {
    const asset = Assets.get<T>(alias);
    if (asset === undefined) throw new Error(`Asset not loaded: ${alias}`);
    return asset;
  }
}
