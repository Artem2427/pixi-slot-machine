import { EventBus } from '@pixi-slot/engine';

const bus = new EventBus<{ boot: string }>();
bus.on('boot', (msg) => (document.title = msg));
bus.emit('boot', 'Pixi Slot Machine');
