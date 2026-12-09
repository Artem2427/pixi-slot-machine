<script setup lang="ts">
import { computed } from 'vue';
import { LINE_PAYS, PAYLINES, SCATTER_PAYS, SYMBOLS } from '../../config';
import type { PayEntry } from '../../game/types';
import { useGameStore } from '../store';
import Modal from './Modal.vue';

const emit = defineEmits<{ close: [] }>();
const store = useGameStore();

/** Pays are shown in money at the *current* bet, not as abstract multipliers. */
const rows = computed(() => {
  const lineBet = store.bet / PAYLINES.length;
  return [...SYMBOLS].reverse().map((s) => {
    const scatter = s.kind === 'scatter';
    const entry: PayEntry = (scatter ? SCATTER_PAYS[s.id] : LINE_PAYS[s.id]) ?? {};
    const unit = scatter ? store.bet : lineBet;
    const pays = Object.entries(entry)
      .map(([count, mult]) => ({ count: Number(count), amount: store.money(Math.round((mult ?? 0) * unit)) }))
      .sort((a, b) => b.count - a.count);
    return { ...s, pays, icon: store.icons[s.id] };
  });
});
</script>

<template>
  <Modal title="Paytable" @close="emit('close')">
    <div class="grid">
      <div v-for="s in rows" :key="s.id" class="sym" :class="s.kind">
        <img v-if="s.icon" :src="s.icon" :alt="s.label" />
        <span v-else class="ph">{{ s.label }}</span>
        <ul>
          <li v-for="p in s.pays" :key="p.count">
            <b>{{ p.count }}×</b> {{ p.amount }}
          </li>
        </ul>
        <small v-if="s.kind === 'wild'">Substitutes for all symbols except Bonus</small>
        <small v-else-if="s.kind === 'scatter'">Pays anywhere on the reels</small>
      </div>
    </div>

    <h3>Rules</h3>
    <ul class="rules">
      <li>{{ PAYLINES.length }} fixed paylines. Line wins pay left to right from the first reel.</li>
      <li>Only the highest win per line is paid. Line wins are multiplied by bet ÷ {{ PAYLINES.length }}.</li>
      <li>Bonus (scatter) wins are multiplied by the total bet and added to line wins.</li>
      <li>Malfunction voids all pays and plays. Demo game — no real money.</li>
    </ul>

    <h3>Paylines</h3>
    <div class="lines">
      <div v-for="(line, i) in PAYLINES" :key="i" class="line" :aria-label="`Payline ${i + 1}`">
        <span>{{ i + 1 }}</span>
        <div class="mini">
          <template v-for="row in 3" :key="row">
            <i v-for="(r, reel) in line" :key="reel" :class="{ on: r === row - 1 }" />
          </template>
        </div>
      </div>
    </div>
  </Modal>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 12px;
}
.sym {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  text-align: center;
}
.sym.wild,
.sym.scatter {
  background: rgba(155, 92, 255, 0.15);
}
img {
  width: 84px;
  height: auto;
}
.ph {
  font-size: 32px;
  font-weight: 900;
}
ul {
  list-style: none;
  margin: 0;
  padding: 0;
  font-variant-numeric: tabular-nums;
}
b {
  color: var(--gold);
}
small {
  color: var(--muted);
}
h3 {
  margin: 24px 0 8px;
  color: var(--gold);
}
.rules {
  list-style: disc;
  padding-left: 20px;
  color: var(--muted);
  line-height: 1.6;
}
.lines {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
  gap: 10px;
}
.line {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--muted);
}
.mini {
  display: grid;
  grid-template-columns: repeat(5, 10px);
  gap: 2px;
}
.mini i {
  width: 10px;
  height: 10px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.1);
}
.mini i.on {
  background: var(--gold);
}
</style>
