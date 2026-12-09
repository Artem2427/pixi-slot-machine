<script setup lang="ts">
import { onMounted, ref } from 'vue';

defineProps<{ title: string }>();
const emit = defineEmits<{ close: [] }>();
const closeBtn = ref<HTMLButtonElement | null>(null);
onMounted(() => closeBtn.value?.focus());
</script>

<template>
  <div class="backdrop" @click.self="emit('close')">
    <section class="modal" role="dialog" aria-modal="true" :aria-label="title">
      <header>
        <h2>{{ title }}</h2>
        <button ref="closeBtn" class="close" aria-label="Close" @click="emit('close')">✕</button>
      </header>
      <div class="body"><slot /></div>
    </section>
  </div>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(5, 2, 15, 0.7);
  backdrop-filter: blur(4px);
  pointer-events: auto;
  padding: 16px;
}
.modal {
  width: min(720px, 100%);
  max-height: min(86vh, 900px);
  display: flex;
  flex-direction: column;
  border-radius: 20px;
  background: #160d3a;
  border: 1px solid var(--panel-border);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6);
}
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
h2 {
  margin: 0;
  font-size: 20px;
  letter-spacing: 0.06em;
  color: var(--gold);
}
.close {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.08);
}
.body {
  overflow: auto;
  padding: 16px 20px 24px;
  user-select: text;
}
</style>
