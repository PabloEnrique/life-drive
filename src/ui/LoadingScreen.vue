<script setup lang="ts">
import { useGameStore } from '@/stores/gameStore';

const game = useGameStore();
</script>

<template>
  <div v-if="game.loading || game.loadingError" class="loading-screen">
    <div class="loading-content">
      <h1 class="loading-title">Open-World Velocity</h1>

      <template v-if="game.loadingError">
        <p class="loading-error">{{ game.loadingError }}</p>
        <button class="loading-retry" @click="$emit('retry')">Retry</button>
      </template>

      <template v-else>
        <div class="loading-bar-bg">
          <div
            class="loading-bar-fill"
            :style="{ width: game.loadingProgress + '%' }"
          />
        </div>
        <p class="loading-text">Loading engine systems...</p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.loading-screen {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0a0a0a;
  z-index: 1000;
}

.loading-content {
  text-align: center;
  color: #ffffff;
}

.loading-title {
  font-size: 2.5rem;
  font-weight: bold;
  margin-bottom: 2rem;
  background: linear-gradient(135deg, #00cc88, #0088ff);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.loading-bar-bg {
  width: 300px;
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  margin: 0 auto 1rem;
}

.loading-bar-fill {
  height: 100%;
  background: #00cc88;
  border-radius: 2px;
  transition: width 0.3s ease;
}

.loading-text {
  color: #888888;
  font-size: 0.9rem;
}

.loading-error {
  color: #ff4444;
  margin-bottom: 1rem;
}

.loading-retry {
  padding: 8px 24px;
  background: #0088ff;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 1rem;
}
</style>

