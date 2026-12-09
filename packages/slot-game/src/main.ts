import type { IDisposable } from '@pixi-slot/engine';
import { createSlotGame, type SlotGame } from './bootstrap';
import { mountUi } from './ui/mountUi';

const debug = import.meta.env.DEV || new URLSearchParams(location.search).has('debug');

interface Running {
  readonly game: SlotGame;
  readonly ui: IDisposable;
  readonly offTap: () => void;
}

async function start(gameEl: HTMLElement, uiEl: HTMLElement): Promise<Running> {
  const game = await createSlotGame(gameEl, { debug });
  // Vue overlay and Pixi game share nothing but the typed EventBus.
  const ui = mountUi(uiEl, game.bus);

  // Tapping the reels fast-forwards win presentations (Pointer Events).
  const canvas = game.engine.app.canvas;
  const onTap = (): void => game.bus.emit('intent:skip', undefined);
  canvas.addEventListener('pointerdown', onTap);
  game.start();
  return { game, ui, offTap: () => canvas.removeEventListener('pointerdown', onTap) };
}

function stop(running: Running): void {
  running.offTap();
  running.ui.dispose();
  running.game.dispose();
}

async function main(): Promise<void> {
  const gameEl = document.getElementById('game');
  const uiEl = document.getElementById('ui');
  if (!gameEl || !uiEl) throw new Error('#game / #ui containers missing');

  let running = await start(gameEl, uiEl);

  if (debug) {
    // Full teardown + rebuild: proves dispose() leaves no canvases, listeners or GPU resources behind.
    const wireRestart = (): void => {
      running.game.bus.once('intent:debugRestart', () => {
        stop(running);
        void start(gameEl, uiEl).then((r) => {
          running = r;
          wireRestart();
          Object.assign(window, { __game: r.game });
        });
      });
    };
    wireRestart();
    Object.assign(window, { __game: running.game });
  }

  // Vite HMR: dispose so hot reloads don't stack canvases, listeners or AudioContexts.
  import.meta.hot?.dispose(() => stop(running));
}

void main();
