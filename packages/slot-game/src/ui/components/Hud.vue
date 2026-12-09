<script setup lang="ts">
import { computed } from 'vue';
import { useGameStore } from '../store';
import BetSelector from './BetSelector.vue';
import SpinButton from './SpinButton.vue';

const emit = defineEmits<{ openSettings: []; openPaytable: [] }>();
const store = useGameStore();
const bigWin = computed(() => ['big', 'mega', 'epic'].includes(store.winTier));
</script>

<template>
  <div class="hud">
    <div class="panel balance">
      <span class="label">BALANCE</span>
      <span class="amount">{{ store.money(store.balance) }}</span>
    </div>

    <div class="panel win" :class="{ active: store.win > 0, big: bigWin }" aria-live="polite">
      <span class="label">WIN</span>
      <span class="amount">{{ store.win > 0 ? store.money(store.win) : '—' }}</span>
    </div>

    <div class="controls">
      <BetSelector />
      <SpinButton />
      <div class="menu">
        <button
          class="icon"
          :class="{ on: store.settings.turbo }"
          :aria-pressed="store.settings.turbo"
          aria-label="Turbo"
          title="Turbo"
          @click="store.updateSettings({ turbo: !store.settings.turbo })"
        >
          ⚡
        </button>
        <button
          class="icon"
          :aria-label="store.settings.muted ? 'Unmute' : 'Mute'"
          @click="store.updateSettings({ muted: !store.settings.muted })"
        >
          {{ store.settings.muted ? '🔇' : '🔊' }}
        </button>
        <button class="icon" aria-label="Paytable" title="Paytable" @click="emit('openPaytable')">i</button>
        <button class="icon" aria-label="Settings" title="Settings" @click="emit('openSettings')">⚙</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hud {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 10px max(16px, env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom))
    max(16px, env(safe-area-inset-left));
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  grid-template-areas: 'balance controls win';
  align-items: center;
  gap: 16px;
  background: linear-gradient(to top, rgba(5, 2, 15, 0.92), rgba(5, 2, 15, 0));
}
.balance {
  grid-area: balance;
  justify-self: start;
}
.win {
  grid-area: win;
  justify-self: end;
}
.controls {
  grid-area: controls;
  display: flex;
  align-items: center;
  gap: 20px;
}
.panel {
  display: grid;
  min-width: 150px;
  padding: 8px 16px;
  border-radius: 14px;
  background: var(--panel);
  border: 1px solid var(--panel-border);
}
.label {
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--muted);
}
.amount {
  font-size: 22px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.win.active .amount {
  color: var(--gold);
}
.win.big {
  animation: pulse 0.6s ease-in-out infinite alternate;
}
.menu {
  display: grid;
  grid-template-columns: repeat(2, 40px);
  gap: 6px;
}
.icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  border: 1px solid var(--panel-border);
  background: var(--panel);
  font-size: 18px;
  font-weight: 800;
}
.icon.on {
  background: #1d6b7a;
  border-color: #7ff7ff;
}

@keyframes pulse {
  to {
    box-shadow: 0 0 24px rgba(255, 201, 77, 0.7);
  }
}

@media (orientation: portrait) {
  .hud {
    grid-template-columns: 1fr 1fr;
    grid-template-areas:
      'balance win'
      'controls controls';
    row-gap: 12px;
  }
  .panel {
    min-width: 0;
    justify-self: stretch;
  }
  .controls {
    justify-content: space-between;
    width: 100%;
    gap: 8px;
  }
  .menu {
    grid-template-columns: repeat(2, 36px);
  }
  .icon {
    width: 36px;
    height: 36px;
  }
}

@media (max-height: 420px) and (orientation: landscape) {
  .panel {
    min-width: 120px;
    padding: 4px 10px;
  }
  .amount {
    font-size: 16px;
  }
}
</style>
