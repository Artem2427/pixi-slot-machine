import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { EventBus } from '@pixi-slot/engine';
import type { GameEvents } from '../src/events';
import { useGameStore } from '../src/ui/store';

describe('UI store ↔ EventBus bridge', () => {
  let bus: EventBus<GameEvents>;
  beforeEach(() => {
    setActivePinia(createPinia());
    bus = new EventBus<GameEvents>();
  });

  function ready(store: ReturnType<typeof useGameStore>): void {
    store.connect(bus);
    bus.emit('session:ready', {
      balance: 5000,
      currency: 'EUR',
      bets: [20, 40, 100],
      bet: 40,
      settings: { turbo: false, muted: false, haptics: true },
      fullscreenSupported: true,
    });
  }

  it('mirrors game events into reactive state', () => {
    const store = useGameStore();
    ready(store);
    bus.emit('balance:changed', { balance: 4960 });
    bus.emit('win:changed', { win: 120, tier: 'normal' });
    bus.emit('state:changed', { state: 'Spinning' });
    expect(store.ready).toBe(true);
    expect(store.balance).toBe(4960);
    expect(store.win).toBe(120);
    expect(store.isSpinning).toBe(true);
    expect(store.money(4960)).toMatch(/49[.,]60/);
  });

  it('only talks to the game through intents', () => {
    const store = useGameStore();
    ready(store);
    const spin = vi.fn();
    const setBet = vi.fn();
    const settings = vi.fn();
    bus.on('intent:spin', spin);
    bus.on('intent:setBet', setBet);
    bus.on('intent:setSettings', settings);
    store.spin();
    store.stepBet(1);
    store.stepBet(-1);
    store.updateSettings({ turbo: true });
    expect(spin).toHaveBeenCalledOnce();
    expect(setBet.mock.calls).toEqual([[{ bet: 100 }], [{ bet: 20 }]]);
    expect(settings).toHaveBeenCalledWith({ turbo: true });
  });

  it('does not step bet past the ends of the ladder', () => {
    const store = useGameStore();
    ready(store);
    bus.emit('bet:changed', { bet: 100 });
    const setBet = vi.fn();
    bus.on('intent:setBet', setBet);
    store.stepBet(1);
    expect(setBet).not.toHaveBeenCalled();
  });

  it('disconnect removes every listener', () => {
    const store = useGameStore();
    const disconnect = store.connect(bus);
    disconnect();
    expect(bus.listenerCount('balance:changed')).toBe(0);
    store.spin(); // no bus → no-op, no throw
  });
});
