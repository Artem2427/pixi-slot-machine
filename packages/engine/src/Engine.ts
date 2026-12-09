import { Application, type Renderer } from 'pixi.js';
import type { IDisposable, IResizable, Viewport } from './core/interfaces';
import { UpdateLoop } from './core/UpdateLoop';
import { DisposableBag } from './core/DisposableBag';
import { PixiAssetLoader, type IAssetLoader } from './assets/AssetLoader';
import { LayoutManager } from './layout/LayoutManager';
import { SilentSoundManager, type ISoundManager } from './audio/ISoundManager';
import { SoundManager } from './audio/SoundManager';
import { detectDevice, pickResolution, type DeviceInfo } from './platform/DeviceInfo';
import { FullscreenService } from './platform/FullscreenService';
import { StorageService } from './platform/StorageService';
import { VibrationService } from './platform/VibrationService';
import { VisibilityService } from './platform/VisibilityService';
import { PixiTickSource } from './render/PixiTickSource';

export interface EngineOptions {
  /** Element the canvas is appended to. */
  readonly container: HTMLElement;
  /** Namespace for persisted data. */
  readonly storageKey: string;
  readonly background?: number;
  /**
   * Work that must finish before the renderer is created — e.g. importing modules that register
   * Pixi render-pipe extensions (Spine). Pixi wires pipes at `init`, so later registrations are
   * ignored by an existing renderer.
   */
  readonly beforeInit?: Promise<unknown>;
}

/**
 * **Facade** over everything a browser game needs before the first frame: Pixi application
 * (WebGL, DPR-aware resolution), frame loop, layout/resize handling, Web Audio, storage,
 * page-visibility pause and fullscreen. The game calls `Engine.create()` once and receives ready
 * subsystems; it never touches `Application.init` options, DOM listeners or `AudioContext`.
 */
export class Engine implements IDisposable {
  public readonly loop: UpdateLoop;
  public readonly layout: LayoutManager;
  public readonly assets: IAssetLoader = new PixiAssetLoader();
  public readonly storage: StorageService;
  public readonly visibility = new VisibilityService();
  public readonly fullscreen = new FullscreenService();
  public readonly vibration = new VibrationService();
  public readonly sound: ISoundManager;
  private readonly bag = new DisposableBag();

  private constructor(
    public readonly app: Application,
    public readonly device: DeviceInfo,
    options: EngineOptions,
  ) {
    this.storage = new StorageService(options.storageKey);
    this.loop = new UpdateLoop(new PixiTickSource(app.ticker));
    this.layout = new LayoutManager();
    this.sound = createSound();

    // Keep the canvas backbuffer in sync with the CSS viewport.
    this.bag.add(this.layout.add({ resize: (vp: Viewport) => app.renderer.resize(vp.width, vp.height) }));

    // Page Visibility API: stop rendering and silence audio in background tabs.
    this.bag.add(
      this.visibility.subscribe((hidden) => {
        if (hidden) {
          app.ticker.stop();
          this.loop.pause();
          this.sound.suspend();
        } else {
          app.ticker.start();
          this.loop.resume();
          this.sound.resume();
        }
      }),
    );
  }

  public static async create(options: EngineOptions): Promise<Engine> {
    const device = detectDevice();
    await options.beforeInit;
    const app = new Application();
    await app.init({
      preference: 'webgl',
      background: options.background ?? 0x000000,
      antialias: !device.isLowEnd,
      resolution: pickResolution(device),
      autoDensity: true, // CSS size stays in CSS px while the backbuffer uses `resolution`
      width: window.innerWidth,
      height: window.innerHeight,
      powerPreference: 'high-performance',
    });
    app.canvas.style.display = 'block';
    app.canvas.style.touchAction = 'none'; // Pointer Events without browser panning/zoom
    options.container.appendChild(app.canvas);
    return new Engine(app, device, options);
  }

  public get stage(): Application['stage'] {
    return this.app.stage;
  }

  public get renderer(): Renderer {
    return this.app.renderer;
  }

  public addResizable(target: IResizable): () => void {
    return this.layout.add(target);
  }

  /** Tears down in reverse order of creation. Safe to call once; leaves no listeners behind. */
  public dispose(): void {
    this.bag.dispose();
    this.loop.dispose();
    this.layout.dispose();
    this.visibility.dispose();
    this.fullscreen.dispose();
    if (this.sound instanceof SoundManager) this.sound.dispose();
    void this.assets.dispose();
    this.app.destroy({ removeView: true }, { children: true, texture: true, textureSource: true });
  }
}

function createSound(): ISoundManager {
  try {
    return typeof AudioContext === 'undefined' ? new SilentSoundManager() : new SoundManager();
  } catch {
    return new SilentSoundManager();
  }
}
