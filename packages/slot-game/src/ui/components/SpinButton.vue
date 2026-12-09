<script setup lang="ts">
import { computed } from 'vue';
import { useGameStore } from '../store';

const store = useGameStore();
const mode = computed<'spin' | 'stop' | 'skip'>(() => {
  if (store.isSpinning) return 'stop';
  if (store.state === 'ShowWin' || store.state === 'BigWin') return 'skip';
  return 'spin';
});
const label = computed(() => ({ spin: 'Spin', stop: 'Stop', skip: 'Skip' })[mode.value]);
</script>

<template>
  <button
    class="spin"
    :class="[mode, { turbo: store.settings.turbo }]"
    :disabled="!store.controls.canSpin"
    :aria-label="label"
    @click="store.spin()"
  >
    <svg v-if="mode === 'spin'" viewBox="0 0 48 48" aria-hidden="true">
      <path
        d="M39 24a15 15 0 1 1-4.4-10.6M36 6v8h-8"
        fill="none"
        stroke="currentColor"
        stroke-width="5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
    <svg v-else-if="mode === 'stop'" viewBox="0 0 48 48" aria-hidden="true">
      <rect x="14" y="14" width="20" height="20" rx="4" fill="currentColor" />
    </svg>
    <svg v-else viewBox="0 0 48 48" aria-hidden="true">
      <path d="M12 12l14 12-14 12zM26 12l14 12-14 12z" fill="currentColor" />
    </svg>
  </button>
</template>

<style scoped>
.spin {
  flex-shrink: 0;
  width: 96px;
  height: 96px;
  border-radius: 50%;
  border: 4px solid #fff3b0;
  background: radial-gradient(circle at 35% 30%, #ffe27a, var(--gold-2) 70%);
  color: #4a1d00;
  box-shadow:
    0 6px 0 #a35a00,
    0 10px 30px rgba(255, 170, 0, 0.45);
  display: grid;
  place-items: center;
  transition:
    transform 0.08s ease,
    box-shadow 0.08s ease,
    filter 0.2s;
}
.spin svg {
  width: 48px;
  height: 48px;
}
.spin:not(:disabled):active {
  transform: translateY(4px);
  box-shadow:
    0 2px 0 #a35a00,
    0 6px 18px rgba(255, 170, 0, 0.35);
}
.spin.stop {
  background: radial-gradient(circle at 35% 30%, #ff9fb2, var(--danger) 70%);
  box-shadow: 0 6px 0 #8c0026;
  color: white;
}
.spin.skip {
  filter: saturate(0.7);
}
@media (orientation: portrait) and (max-width: 420px) {
  .spin {
    width: 84px;
    height: 84px;
  }
}
.spin.turbo {
  border-color: #7ff7ff;
}
</style>
