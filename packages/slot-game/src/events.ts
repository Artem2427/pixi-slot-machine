import type { WinTier } from './game/types';

export type GameStateId = 'Loading' | 'Idle' | 'Spinning' | 'Stopping' | 'ShowWin' | 'BigWin';

export interface GameSettings {
  readonly turbo: boolean;
  readonly muted: boolean;
  readonly haptics: boolean;
}

/**
 * The **only** contract between the Pixi game and the Vue UI (typed Observer).
 * `game → ui` events describe facts; `intent:*` events are user requests (ui → game) that the game
 * turns into Commands. Neither side imports the other's code.
 */
export interface GameEvents {
  // game → ui
  'loading:progress': { readonly progress: number };
  'session:ready': {
    readonly balance: number;
    readonly currency: string;
    readonly bets: readonly number[];
    readonly bet: number;
    readonly settings: GameSettings;
    readonly fullscreenSupported: boolean;
  };
  'state:changed': { readonly state: GameStateId };
  'balance:changed': { readonly balance: number };
  'bet:changed': { readonly bet: number };
  'win:changed': { readonly win: number; readonly tier: WinTier };
  'settings:changed': GameSettings;
  'controls:changed': {
    readonly canSpin: boolean;
    readonly canChangeBet: boolean;
    readonly canSkip: boolean;
  };
  'fullscreen:changed': { readonly active: boolean };
  'error:shown': { readonly message: string };
  /** Symbol artwork exported from the atlas as data URLs, for the DOM paytable. */
  'ui:symbolIcons': { readonly icons: Readonly<Record<string, string>> };
  'debug:stats': { readonly fps: number; readonly drawCalls: number; readonly pooled: string };

  // ui → game (intents)
  'intent:spin': undefined;
  'intent:skip': undefined;
  'intent:setBet': { readonly bet: number };
  'intent:setSettings': Partial<GameSettings>;
  'intent:toggleFullscreen': undefined;
}
