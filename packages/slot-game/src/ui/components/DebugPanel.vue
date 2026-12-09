<script setup lang="ts">
import { ref } from 'vue';
import type { DebugOutcome } from '../../game/debugOutcomes';
import { useGameStore } from '../store';

const store = useGameStore();
const open = ref(true);
const outcomes: DebugOutcome[] = ['lose', 'win', 'scatter', 'big', 'mega', 'epic'];
</script>

<template>
  <aside class="debug" :class="{ open }">
    <button class="toggle" :aria-expanded="open" @click="open = !open">DEV {{ open ? '▾' : '▸' }}</button>
    <template v-if="open">
      <dl v-if="store.stats">
        <dt>FPS</dt>
        <dd>{{ store.stats.fps }}</dd>
        <dt>Draw calls</dt>
        <dd>{{ store.stats.drawCalls }}</dd>
        <dt>Symbol pool</dt>
        <dd>
          {{ store.stats.pool.used }} used / {{ store.stats.pool.free }} free ({{ store.stats.pool.created }}
          made)
        </dd>
        <dt>State</dt>
        <dd>{{ store.state }}</dd>
        <dt>Spine</dt>
        <dd>{{ store.stats.spine }}</dd>
      </dl>
      <div class="force">
        <span>Force next:</span>
        <button
          v-for="o in outcomes"
          :key="o"
          :disabled="store.state !== 'Idle'"
          @click="store.debugForce(o)"
        >
          {{ o }}
        </button>
      </div>
    </template>
  </aside>
</template>

<style scoped>
.debug {
  position: fixed;
  top: calc(env(safe-area-inset-top) + 8px);
  left: calc(env(safe-area-inset-left) + 8px);
  padding: 6px 10px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.7);
  font:
    12px/1.4 ui-monospace,
    Menlo,
    monospace;
  color: #9dffb0;
  pointer-events: auto;
  max-width: 240px;
}
.toggle {
  border: none;
  background: none;
  padding: 0;
  color: inherit;
  font: inherit;
}
dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0 10px;
  margin: 6px 0;
}
dt {
  color: #8a8a8a;
}
dd {
  margin: 0;
}
.force {
  margin-top: 4px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  align-items: center;
}
.force button {
  padding: 2px 6px;
  border-radius: 6px;
  border: 1px solid #3a5;
  background: #142;
  font: inherit;
}
</style>
