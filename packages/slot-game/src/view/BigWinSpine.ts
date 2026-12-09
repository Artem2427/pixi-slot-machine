import { Spine } from '@esotericsoftware/spine-pixi-v8';
import type { IAssetLoader } from '@pixi-slot/engine';
import type { WinTier } from '../game/types';
import type { IBigWinCharacter } from './BigWinView';
import { SPINE_BUNDLE } from './spineManifest';

/**
 * Spine character for the big-win sequence. This module (and the Spine runtime) is loaded with a
 * dynamic `import()`, so it costs nothing until the game is idle and fetches it in the background.
 * Asset licensing: see `spineManifest.ts`.
 */
export class BigWinSpine implements IBigWinCharacter {
  public readonly view: Spine;

  private constructor() {
    this.view = Spine.from({ skeleton: 'spineboy-data', atlas: 'spineboy-atlas', scale: 0.36 });
    this.view.state.data.defaultMix = 0.2;
    this.view.visible = false;
  }

  /** Loads the bundle (registered in the manifest) and builds the character. */
  public static async load(assets: IAssetLoader): Promise<BigWinSpine> {
    await assets.loadBundle(SPINE_BUNDLE);
    return new BigWinSpine();
  }

  public play(tier: WinTier): void {
    const s = this.view.state;
    this.view.visible = true;
    s.setAnimation(0, 'portal', false);
    s.addAnimation(0, tier === 'epic' ? 'hoverboard' : 'run', true, 0);
    s.addAnimation(1, 'jump', false, 1.6);
  }

  public stop(): void {
    this.view.state.clearTracks();
    this.view.visible = false;
  }

  public destroy(): void {
    this.view.destroy();
  }
}
