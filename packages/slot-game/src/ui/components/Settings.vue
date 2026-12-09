<script setup lang="ts">
import { useGameStore } from '../store';
import Modal from './Modal.vue';

const emit = defineEmits<{ close: [] }>();
const store = useGameStore();
const canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
</script>

<template>
  <Modal title="Settings" @close="emit('close')">
    <label class="row">
      <span>Sound</span>
      <input
        type="checkbox"
        :checked="!store.settings.muted"
        @change="store.updateSettings({ muted: !($event.target as HTMLInputElement).checked })"
      />
    </label>
    <label class="row">
      <span>Turbo spin <small>Faster reels, shorter win presentation</small></span>
      <input
        type="checkbox"
        :checked="store.settings.turbo"
        @change="store.updateSettings({ turbo: ($event.target as HTMLInputElement).checked })"
      />
    </label>
    <label v-if="canVibrate" class="row">
      <span>Vibration on wins</span>
      <input
        type="checkbox"
        :checked="store.settings.haptics"
        @change="store.updateSettings({ haptics: ($event.target as HTMLInputElement).checked })"
      />
    </label>
    <div v-if="store.fullscreenSupported" class="row">
      <span>Fullscreen</span>
      <button class="btn" @click="store.toggleFullscreen()">{{ store.fullscreen ? 'Exit' : 'Enter' }}</button>
    </div>
    <p class="hint">Keyboard: <kbd>Space</kbd> spin / stop / skip · <kbd>Esc</kbd> close dialogs</p>
  </Modal>
</template>

<style scoped>
.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 14px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  cursor: pointer;
}
small {
  display: block;
  color: var(--muted);
}
input[type='checkbox'] {
  width: 22px;
  height: 22px;
  accent-color: var(--gold-2);
  pointer-events: auto;
}
.btn {
  padding: 8px 18px;
  border-radius: 10px;
  border: 1px solid var(--panel-border);
  background: var(--panel);
}
.hint {
  margin-top: 18px;
  color: var(--muted);
  font-size: 13px;
}
kbd {
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
}
</style>
