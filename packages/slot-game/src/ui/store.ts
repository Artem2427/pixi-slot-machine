import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { EventBus } from '@pixi-slot/engine';
import type { GameEvents, GameSettings, GameStateId } from '../events';
import { formatMoney } from '../game/money';
import type { DebugOutcome } from '../game/debugOutcomes';
import type { WinTier } from '../game/types';

/**
 * Pinia store = the UI's view of the game, fed **only** by EventBus events.
 * Actions never call game code; they emit `intent:*` events which the game turns into Commands.
 * This keeps Vue testable without a canvas and lets the HUD be rebuilt in any framework.
 */
export const useGameStore = defineStore('game', () => {
  let bus: EventBus<GameEvents> | null = null;

  const ready = ref(false);
  const progress = ref(0);
  const state = ref<GameStateId>('Loading');
  const balance = ref(0);
  const currency = ref('EUR');
  const bet = ref(0);
  const bets = ref<readonly number[]>([]);
  const win = ref(0);
  const winTier = ref<WinTier>('none');
  const settings = ref<GameSettings>({ turbo: false, muted: false, haptics: true });
  const controls = ref({ canSpin: false, canChangeBet: false, canSkip: false });
  const fullscreenSupported = ref(false);
  const fullscreen = ref(false);
  const toast = ref<string | null>(null);
  const icons = ref<Readonly<Record<string, string>>>({});
  const stats = ref<GameEvents['debug:stats'] | null>(null);
  const debugEnabled = ref(false);
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  const money = (v: number): string => formatMoney(v, currency.value);
  const isSpinning = computed(() => state.value === 'Spinning' || state.value === 'Stopping');
  const betIndex = computed(() => bets.value.indexOf(bet.value));

  function connect(b: EventBus<GameEvents>): () => void {
    bus = b;
    const offs = [
      b.on('loading:progress', (e) => (progress.value = e.progress)),
      b.on('session:ready', (e) => {
        balance.value = e.balance;
        currency.value = e.currency;
        bets.value = e.bets;
        bet.value = e.bet;
        settings.value = e.settings;
        fullscreenSupported.value = e.fullscreenSupported;
        ready.value = true;
      }),
      b.on('state:changed', (e) => (state.value = e.state)),
      b.on('balance:changed', (e) => (balance.value = e.balance)),
      b.on('bet:changed', (e) => (bet.value = e.bet)),
      b.on('win:changed', (e) => {
        win.value = e.win;
        winTier.value = e.tier;
      }),
      b.on('settings:changed', (e) => (settings.value = e)),
      b.on('controls:changed', (e) => (controls.value = e)),
      b.on('fullscreen:changed', (e) => (fullscreen.value = e.active)),
      b.on('error:shown', (e) => showToast(e.message)),
      b.on('ui:symbolIcons', (e) => (icons.value = e.icons)),
      b.on('debug:stats', (e) => (stats.value = e)),
      b.on('debug:enabled', () => (debugEnabled.value = true)),
    ];
    return () => {
      offs.forEach((off) => off());
      bus = null;
    };
  }

  function showToast(message: string): void {
    toast.value = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.value = null), 3000);
  }

  // --- intents (UI → game) ---
  const spin = (): void => bus?.emit('intent:spin', undefined);
  const skip = (): void => bus?.emit('intent:skip', undefined);
  const setBet = (value: number): void => bus?.emit('intent:setBet', { bet: value });
  const stepBet = (dir: 1 | -1): void => {
    const next = bets.value[betIndex.value + dir];
    if (next !== undefined) setBet(next);
  };
  const updateSettings = (patch: Partial<GameSettings>): void => bus?.emit('intent:setSettings', patch);
  const toggleFullscreen = (): void => bus?.emit('intent:toggleFullscreen', undefined);
  const debugForce = (outcome: DebugOutcome): void => bus?.emit('intent:debugForce', { outcome });
  const debugRestart = (): void => bus?.emit('intent:debugRestart', undefined);

  return {
    ready,
    progress,
    state,
    balance,
    currency,
    bet,
    bets,
    win,
    winTier,
    settings,
    controls,
    fullscreenSupported,
    fullscreen,
    toast,
    icons,
    stats,
    debugEnabled,
    isSpinning,
    betIndex,
    money,
    connect,
    spin,
    skip,
    setBet,
    stepBet,
    updateSettings,
    toggleFullscreen,
    debugForce,
    debugRestart,
  };
});

export type GameStore = ReturnType<typeof useGameStore>;
