<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useGameStore } from './store';
import DebugPanel from './components/DebugPanel.vue';
import Hud from './components/Hud.vue';
import LoadingScreen from './components/LoadingScreen.vue';
import Paytable from './components/Paytable.vue';
import Settings from './components/Settings.vue';
import Toast from './components/Toast.vue';

type Modal = 'none' | 'settings' | 'paytable';

const store = useGameStore();
const modal = ref<Modal>('none');

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape' && modal.value !== 'none') {
    modal.value = 'none';
    return;
  }
  if (e.code === 'Space' && modal.value === 'none' && store.ready) {
    e.preventDefault(); // no page scroll, no re-trigger of a focused button
    store.spin();
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <Transition name="fade">
    <LoadingScreen v-if="!store.ready" :progress="store.progress" />
  </Transition>
  <template v-if="store.ready">
    <Hud @open-settings="modal = 'settings'" @open-paytable="modal = 'paytable'" />
    <Transition name="fade">
      <Settings v-if="modal === 'settings'" @close="modal = 'none'" />
    </Transition>
    <Transition name="fade">
      <Paytable v-if="modal === 'paytable'" @close="modal = 'none'" />
    </Transition>
  </template>
  <DebugPanel v-if="store.debugEnabled && store.ready" />
  <Toast :message="store.toast" />
</template>

<style>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
