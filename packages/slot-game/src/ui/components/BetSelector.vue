<script setup lang="ts">
import { computed } from 'vue';
import { useGameStore } from '../store';

const store = useGameStore();
const disabled = computed(() => !store.controls.canChangeBet);
const atMin = computed(() => store.betIndex <= 0);
const atMax = computed(() => store.betIndex >= store.bets.length - 1);
</script>

<template>
  <div class="bet" :class="{ disabled }">
    <button class="step" aria-label="Decrease bet" :disabled="disabled || atMin" @click="store.stepBet(-1)">
      −
    </button>
    <div class="value">
      <span class="label">BET</span>
      <span class="amount">{{ store.money(store.bet) }}</span>
    </div>
    <button class="step" aria-label="Increase bet" :disabled="disabled || atMax" @click="store.stepBet(1)">
      +
    </button>
  </div>
</template>

<style scoped>
.bet {
  display: flex;
  align-items: center;
  gap: 8px;
}
.step {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: 2px solid var(--panel-border);
  background: rgba(255, 255, 255, 0.06);
  font-size: 24px;
  line-height: 1;
}
.step:not(:disabled):active {
  transform: scale(0.92);
}
.value {
  display: grid;
  justify-items: center;
  min-width: 96px;
}
.label {
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--muted);
}
.amount {
  font-size: 18px;
  font-weight: 800;
}
@media (orientation: portrait) and (max-width: 420px) {
  .bet {
    gap: 4px;
  }
  .step {
    width: 38px;
    height: 38px;
  }
  .value {
    min-width: 68px;
  }
  .amount {
    font-size: 16px;
  }
}
</style>
