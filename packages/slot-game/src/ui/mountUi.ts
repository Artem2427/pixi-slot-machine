import { createApp, type App as VueApp } from 'vue';
import { createPinia } from 'pinia';
import type { EventBus, IDisposable } from '@pixi-slot/engine';
import type { GameEvents } from '../events';
import App from './App.vue';
import { useGameStore } from './store';
import './styles.css';

/** Mounts the Vue HUD overlay and connects it to the game through the EventBus. */
export function mountUi(el: HTMLElement, bus: EventBus<GameEvents>): IDisposable {
  const app: VueApp = createApp(App);
  const pinia = createPinia();
  app.use(pinia);
  const disconnect = useGameStore(pinia).connect(bus);
  app.mount(el);
  return {
    dispose: () => {
      disconnect();
      app.unmount();
    },
  };
}
