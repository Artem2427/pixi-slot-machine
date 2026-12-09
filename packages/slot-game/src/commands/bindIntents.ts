import { DisposableBag, type CommandDispatcher, type EventBus, type IDisposable } from '@pixi-slot/engine';
import type { GameEvents } from '../events';
import {
  SetBetCommand,
  SkipCommand,
  SpinCommand,
  ToggleFullscreenCommand,
  UpdateSettingsCommand,
} from './commands';
import type { GameController } from './GameController';

/** Maps UI intents (EventBus) to Commands. The only place where "UI request → game action" is wired. */
export function bindIntents(
  bus: EventBus<GameEvents>,
  dispatcher: CommandDispatcher,
  game: GameController,
): IDisposable {
  const bag = new DisposableBag();
  bag.add(bus.on('intent:spin', () => dispatcher.dispatch(new SpinCommand(game))));
  bag.add(bus.on('intent:skip', () => dispatcher.dispatch(new SkipCommand(game))));
  bag.add(bus.on('intent:setBet', ({ bet }) => dispatcher.dispatch(new SetBetCommand(game, bet))));
  bag.add(
    bus.on('intent:setSettings', (patch) => dispatcher.dispatch(new UpdateSettingsCommand(game, patch))),
  );
  bag.add(bus.on('intent:toggleFullscreen', () => dispatcher.dispatch(new ToggleFullscreenCommand(game))));
  return bag;
}
