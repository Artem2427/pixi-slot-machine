import { createSlotGame } from './bootstrap';
import { mountUi } from './ui/mountUi';

async function main(): Promise<void> {
  const gameEl = document.getElementById('game');
  const uiEl = document.getElementById('ui');
  if (!gameEl || !uiEl) throw new Error('#game / #ui containers missing');

  const game = await createSlotGame(gameEl);
  // Vue overlay and Pixi game share nothing but the typed EventBus.
  const ui = mountUi(uiEl, game.bus);

  // Tapping the reels fast-forwards win presentations (Pointer Events).
  game.engine.app.canvas.addEventListener('pointerdown', () => game.bus.emit('intent:skip', undefined));
  game.start();

  if (import.meta.env.DEV) {
    Object.assign(window, { __game: game });
    // Vite HMR: dispose everything so hot reloads don't stack canvases, listeners or AudioContexts.
    import.meta.hot?.dispose(() => {
      ui.dispose();
      game.dispose();
    });
  }
}

void main();
