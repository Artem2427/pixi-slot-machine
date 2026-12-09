import { createToken, type BakedAtlas, type EventBus } from '@pixi-slot/engine';
import type { Engine } from '@pixi-slot/engine';
import type { GameEvents } from './events';
import type { GameSession } from './game/GameSession';
import type { IRandom } from './game/Random';
import type { ISpinService } from './services/ISpinService';
import type { MockSpinService } from './services/MockSpinService';
import type { SymbolFactory } from './view/SymbolFactory';

/** Typed DI tokens for the composition root. */
export const TOKENS = {
  engine: createToken<Engine>('Engine'),
  bus: createToken<EventBus<GameEvents>>('EventBus'),
  rng: createToken<IRandom>('Random'),
  session: createToken<GameSession>('GameSession'),
  mockServer: createToken<MockSpinService>('MockSpinService'),
  spinService: createToken<ISpinService>('ISpinService'),
  atlas: createToken<BakedAtlas>('Atlas'),
  symbolFactory: createToken<SymbolFactory>('SymbolFactory'),
} as const;
