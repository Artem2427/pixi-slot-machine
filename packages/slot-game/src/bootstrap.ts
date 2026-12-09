import { Sprite } from 'pixi.js';
import {
  bakeAtlas,
  RenderStats,
  ShineFilter,
  type BakedAtlas,
  CommandDispatcher,
  DisposableBag,
  Engine,
  EventBus,
  ServiceLocator,
  StateMachine,
  type IDisposable,
} from '@pixi-slot/engine';
import { registerSfx } from './audio/sfx';
import { bindIntents, GameController } from './commands';
import { GAME_CONFIG, PAYLINES, REEL_STRIPS, SYMBOL_IDS } from './config';
import type { GameEvents, GameStateId } from './events';
import { createEvaluator, DEBUG_OUTCOMES, GameSession, ReelSetModel, SeededRandom } from './game';
import { MockSpinService, StorageBalanceStore } from './services';
import {
  BigWinState,
  GAME_TRANSITIONS,
  IdleState,
  LoadingState,
  ShowWinState,
  SpinningState,
  StoppingState,
} from './states';
import { TOKENS } from './tokens';
import { symbolAtlasEntries } from './view/art/symbolArt';
import { SPINE_MANIFEST_BUNDLE } from './view/spineManifest';
import { BigWinView } from './view/BigWinView';
import { GameScene } from './view/GameScene';
import { ReelSetView } from './view/ReelSetView';
import { NormalSpinStrategy, TurboSpinStrategy } from './view/spin/ReelSpinStrategy';
import { SymbolFactory } from './view/SymbolFactory';
import { WinLineView } from './view/WinLineView';
import { WinPresenter } from './view/WinPresenter';

export interface SlotGame extends IDisposable {
  readonly bus: EventBus<GameEvents>;
  readonly engine: Engine;
  readonly server: MockSpinService;
  readonly reels: ReelSetView;
  readonly symbols: SymbolFactory;
  start(): void;
}

/**
 * **Composition root.** The only place that knows concrete classes: it registers them in the
 * ServiceLocator and passes dependencies into constructors. Every other class receives its
 * collaborators as (interface-typed) constructor parameters — Dependency Injection.
 */
export interface SlotGameOptions {
  /** Enables the debug panel stats stream and forced outcomes. */
  readonly debug?: boolean;
}

export async function createSlotGame(
  container: HTMLElement,
  options: SlotGameOptions = {},
): Promise<SlotGame> {
  // The Spine runtime is its own chunk; it is fetched in parallel and must be registered before the
  // renderer exists (see EngineOptions.beforeInit). Failure only disables the big-win character.
  const spineModule = import('./view/BigWinSpine').catch((err: unknown) => {
    console.warn('[spine] runtime failed to load', err);
    return null;
  });
  const engine = await Engine.create({
    container,
    storageKey: 'pixi-slot',
    background: 0x0b0820,
    beforeInit: spineModule,
  });
  const locator = new ServiceLocator();
  const bag = new DisposableBag();

  locator
    .registerInstance(TOKENS.engine, engine)
    .register(TOKENS.bus, () => new EventBus<GameEvents>())
    .register(TOKENS.rng, () => new SeededRandom((Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0))
    .register(TOKENS.session, () => new GameSession(GAME_CONFIG))
    .register(
      TOKENS.mockServer,
      (l) =>
        new MockSpinService(
          GAME_CONFIG,
          new ReelSetModel(REEL_STRIPS, GAME_CONFIG.rows),
          createEvaluator(GAME_CONFIG),
          l.resolve(TOKENS.rng),
          new StorageBalanceStore(engine.storage),
          { latencyMs: 250 },
        ),
    )
    .register(TOKENS.spinService, (l) => l.resolve(TOKENS.mockServer))
    .register(TOKENS.atlas, () =>
      bakeAtlas(engine.renderer, symbolAtlasEntries(), { resolution: engine.renderer.resolution }),
    )
    .register(TOKENS.symbolFactory, (l) => new SymbolFactory(l.resolve(TOKENS.atlas)));

  const bus = locator.resolve(TOKENS.bus);
  const session = locator.resolve(TOKENS.session);
  const rng = locator.resolve(TOKENS.rng);
  const atlas = locator.resolve(TOKENS.atlas);
  const symbols = locator.resolve(TOKENS.symbolFactory);
  const server = locator.resolve(TOKENS.mockServer);

  // --- view ---
  const randomSymbol = () => SYMBOL_IDS[rng.int(SYMBOL_IDS.length)] ?? 'ten';
  const initial = new ReelSetModel(REEL_STRIPS, GAME_CONFIG.rows).matrixAt(
    REEL_STRIPS.map((s) => rng.int(s.length)),
  );
  // Quality tiering: filters cost extra render passes, so low-end devices skip them.
  const fx = !engine.device.isLowEnd && !engine.device.prefersReducedMotion;
  const reels = new ReelSetView(GAME_CONFIG.reels, GAME_CONFIG.rows, symbols, randomSymbol, initial, fx);
  const winLines = new WinLineView(PAYLINES, (r, c) => reels.cellCenter(r, c));
  const shine = fx ? new ShineFilter({ glowColor: 0xffd34d, radius: 10 }) : null;
  const presenter = new WinPresenter(reels, winLines, GAME_CONFIG.reels, GAME_CONFIG.rows, shine);
  const bigWin = new BigWinView(atlas.get('fx/coin'));
  const scene = new GameScene(reels, winLines, bigWin);
  engine.stage.addChild(scene);
  bag.add(engine.addResizable(scene));
  bag.add(engine.loop.add(reels));

  // --- state machine ---
  const strategies = { normal: new NormalSpinStrategy(), turbo: new TurboSpinStrategy() };
  let turbo = false;
  const strategy = () => (turbo ? strategies.turbo : strategies.normal);
  const fsm = new StateMachine<GameStateId>(GAME_TRANSITIONS);
  const sound = engine.sound;
  const stopping = new StoppingState(fsm, { session, reels, sound, strategy });
  const showWin = new ShowWinState(fsm, {
    bus,
    session,
    presenter,
    sound,
    vibration: engine.vibration,
    turbo: () => turbo,
  });
  const bigWinState = new BigWinState(fsm, { bus, session, view: bigWin, presenter, sound });

  const controller = new GameController({
    bus,
    fsm,
    session,
    storage: engine.storage,
    stopping,
    skippable: { ShowWin: showWin, BigWin: bigWinState },
    applySettings: (s) => {
      turbo = s.turbo;
      sound.setMuted(s.muted);
      engine.vibration.enabled = s.haptics;
    },
    toggleFullscreen: () => engine.fullscreen.toggle(),
  });

  fsm
    .register(
      new LoadingState(fsm, {
        bus,
        session,
        spinService: locator.resolve(TOKENS.spinService),
        loadAssets: async (onProgress) => {
          await engine.assets.init({ bundles: [SPINE_MANIFEST_BUNDLE] });
          onProgress(0.5);
          registerSfx(sound);
          onProgress(1);
        },
        onReady: () => {
          controller.updateSettings({});
          bus.emit('session:ready', {
            balance: session.displayBalance,
            currency: session.currency,
            bets: session.bets,
            bet: session.bet,
            settings: controller.settings,
            fullscreenSupported: engine.fullscreen.isSupported,
          });
          void exportSymbolIcons(engine, atlas).then((icons) => bus.emit('ui:symbolIcons', { icons }));
          void loadSpineCharacter();
        },
      }),
    )
    .register(new IdleState(fsm, { bus, session }))
    .register(
      new SpinningState(fsm, { bus, session, spinService: server, reels, presenter, sound, strategy }),
    )
    .register(stopping)
    .register(showWin)
    .register(bigWinState);

  bag.add(
    fsm.onChange((state) => {
      bus.emit('state:changed', { state });
      controller.publishControls();
    }),
  );
  bag.add(bus.on('balance:changed', () => controller.publishControls()));
  bag.add(engine.fullscreen.subscribe((active) => bus.emit('fullscreen:changed', { active })));

  const dispatcher = new CommandDispatcher(
    import.meta.env.DEV
      ? (name, ok) => console.debug(`[cmd] ${name} ${ok ? '✓' : '✗ (blocked)'}`)
      : undefined,
  );
  bag.add(bindIntents(bus, dispatcher, controller));

  // --- Spine character: skeleton + atlas stream in after the game is playable ---
  let spineStatus: 'loading' | 'ready' | 'unavailable' = 'loading';
  async function loadSpineCharacter(): Promise<void> {
    try {
      const mod = await spineModule;
      if (!mod) throw new Error('Spine runtime missing');
      bigWin.setCharacter(await mod.BigWinSpine.load(engine.assets));
      spineStatus = 'ready';
    } catch (err) {
      // Offline or CDN down: the big win still plays, just without the character.
      spineStatus = 'unavailable';
      console.warn('[spine] big-win character unavailable', err);
    }
  }

  // --- debug: draw calls / FPS stream + forced outcomes ---
  if (options.debug) {
    const stats = new RenderStats(engine.renderer, engine.app.ticker);
    bag.add(stats);
    const timer = setInterval(
      () =>
        bus.emit('debug:stats', {
          fps: stats.fps,
          drawCalls: stats.drawCalls,
          pool: symbols.stats,
          spine: spineStatus,
        }),
      500,
    );
    bag.add(() => clearInterval(timer));
    bag.add(
      bus.on('intent:debugForce', ({ outcome }) => {
        if (fsm.currentId !== 'Idle') return;
        server.forceNextMatrix(DEBUG_OUTCOMES[outcome]);
        bus.emit('intent:spin', undefined);
      }),
    );
    bag.add(bus.on('session:ready', () => bus.emit('debug:enabled', undefined)));
  }

  return {
    bus,
    engine,
    server,
    reels,
    symbols,
    start: () => fsm.transition('Loading'),
    dispose: () => {
      bag.dispose();
      fsm.dispose();
      presenter.clear();
      bigWin.dispose();
      reels.dispose();
      shine?.destroy();
      atlas.destroy();
      // Reverse creation order: SymbolFactory pool, …, EventBus, and finally the Engine itself.
      locator.dispose();
    },
  };
}

/**
 * Renders atlas frames to PNG data URLs for the DOM paytable — the UI gets plain strings over the
 * bus and never sees a Pixi object.
 */
async function exportSymbolIcons(engine: Engine, atlas: BakedAtlas): Promise<Record<string, string>> {
  const icons: Record<string, string> = {};
  for (const id of SYMBOL_IDS) {
    const sprite = new Sprite(atlas.get(`symbol/${id}`));
    icons[id] = await engine.renderer.extract.base64({ target: sprite, format: 'png' });
    sprite.destroy();
  }
  return icons;
}
