<script setup lang="ts">
defineProps<{ progress: number }>();
</script>

<template>
  <div
    class="loading"
    role="progressbar"
    :aria-valuenow="Math.round(progress * 100)"
    aria-valuemin="0"
    aria-valuemax="100"
  >
    <h1>LUCKY GEMS</h1>
    <div class="bar"><div class="fill" :style="{ transform: `scaleX(${progress})` }" /></div>
    <p>{{ Math.round(progress * 100) }}%</p>
  </div>
</template>

<style scoped>
.loading {
  position: fixed;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 18px;
  background: radial-gradient(circle at 50% 40%, #3a1f7a, var(--ink) 70%);
  pointer-events: auto;
}
h1 {
  margin: 0;
  font-size: clamp(36px, 8vw, 72px);
  font-weight: 900;
  letter-spacing: 0.08em;
  color: var(--gold);
  text-shadow: 0 4px 0 #3b0d8c;
}
.bar {
  width: min(70vw, 420px);
  height: 12px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.1);
  overflow: hidden;
}
.fill {
  height: 100%;
  background: linear-gradient(90deg, var(--gold-2), var(--gold));
  transform-origin: left;
  transition: transform 0.2s ease-out;
}
p {
  margin: 0;
  color: var(--muted);
}
</style>
