import { createSlotGame } from './bootstrap';

async function main(): Promise<void> {
  const container = document.getElementById('game');
  if (!container) throw new Error('#game container missing');
  const game = await createSlotGame(container);

  // Temporary input until the Vue HUD lands: Space = spin, tap = spin/skip.
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') game.bus.emit('intent:spin', undefined);
  });
  game.engine.app.canvas.addEventListener('pointerdown', () => game.bus.emit('intent:spin', undefined));
  game.start();

  if (import.meta.env.DEV) Object.assign(window, { __game: game });
}

void main();
