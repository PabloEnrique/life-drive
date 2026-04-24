<script setup lang="ts">
import DrivingScene from '@/scenes/DrivingScene.vue';
import HUD from '@/ui/HUD.vue';
import LoadingScreen from '@/ui/LoadingScreen.vue';
import { useGameStore } from '@/stores/gameStore';

const gameStore = useGameStore();
</script>

<template>
  <div class="app-root">
    <DrivingScene />
    <HUD v-if="!gameStore.loading && !gameStore.loadingError" />
    <LoadingScreen />
  </div>
</template>

<style>
/* Global reset */
*,
*::before,
*::after {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html,
body,
#app {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #000000;
  font-family: system-ui, -apple-system, sans-serif;
}

.app-root {
  width: 100%;
  height: 100%;
  position: relative;
}
</style>

