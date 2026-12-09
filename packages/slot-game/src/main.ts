import { Application } from 'pixi.js';
import { bakeAtlas, PixiTickSource, UpdateLoop } from '@pixi-slot/engine';
import { GAME_CONFIG, REEL_STRIPS, SYMBOL_IDS } from './config';
import { createEvaluator, ReelSetModel, SeededRandom } from './game';
import { MemoryBalanceStore, MockSpinService } from './services';
import { symbolAtlasEntries } from './view/art/symbolArt';
import { ReelSetView } from './view/ReelSetView';
import { SymbolFactory } from './view/SymbolFactory';
import { NormalSpinStrategy } from './view/spin/ReelSpinStrategy';

// Temporary bootstrap for the reels phase; replaced by the Engine facade + game states next.
async function boot(): Promise<void> {
  const app = new Application();
  await app.init({
    resizeTo: window,
    background: 0x0b0820,
    antialias: true,
    preference: 'webgl',
    autoDensity: true,
  });
  document.getElementById('game')?.appendChild(app.canvas);

  const atlas = bakeAtlas(app.renderer, symbolAtlasEntries(), { resolution: 1 });
  const factory = new SymbolFactory(atlas);
  const rng = new SeededRandom(Date.now());
  const model = new ReelSetModel(REEL_STRIPS, GAME_CONFIG.rows);
  const server = new MockSpinService(
    GAME_CONFIG,
    model,
    createEvaluator(GAME_CONFIG),
    rng,
    new MemoryBalanceStore(),
  );
  await server.init();

  const reels = new ReelSetView(
    5,
    3,
    factory,
    () => SYMBOL_IDS[rng.int(SYMBOL_IDS.length)] ?? 'ten',
    model.matrixAt([0, 0, 0, 0, 0]),
  );
  app.stage.addChild(reels);
  const fit = (): void => {
    const s = Math.min(
      app.screen.width / (reels.reelWidth + 120),
      app.screen.height / (reels.reelHeight + 120),
    );
    reels.scale.set(s);
    reels.position.set(
      (app.screen.width - reels.reelWidth * s) / 2,
      (app.screen.height - reels.reelHeight * s) / 2,
    );
  };
  fit();
  window.addEventListener('resize', fit);

  const loop = new UpdateLoop(new PixiTickSource(app.ticker));
  loop.add(reels);
  const strategy = new NormalSpinStrategy();
  let busy = false;
  app.canvas.addEventListener('pointerdown', async () => {
    if (busy) return reels.hurry();
    busy = true;
    reels.start(strategy);
    const [result] = await Promise.all([
      server.spin({ bet: 100 }),
      new Promise((r) => setTimeout(r, strategy.minSpinMs)),
    ]);
    await reels.stop(result.matrix, strategy);
    const ok = JSON.stringify(reels.visibleMatrix) === JSON.stringify(result.matrix);
    console.info('landed', ok ? 'OK' : 'MISMATCH', result.totalWin);
    busy = false;
  });
  Object.assign(window, { __reels: reels });
}

void boot();
