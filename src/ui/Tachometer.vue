<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  rpm: number;       // Current RPM
  redline: number;   // Redline RPM
}>();

const maxRPM = computed(() => props.redline + 500);
const fillPercent = computed(() =>
  Math.min(100, (props.rpm / maxRPM.value) * 100),
);
const isNearRedline = computed(() => props.rpm >= props.redline * 0.9);
</script>

<template>
  <div class="tachometer">
    <div class="tachometer__bar-bg">
      <div
        class="tachometer__bar-fill"
        :class="{ 'tachometer__bar-fill--redline': isNearRedline }"
        :style="{ width: fillPercent + '%' }"
      />
      <!-- Redline marker -->
      <div
        class="tachometer__redline-marker"
        :style="{ left: (redline / maxRPM) * 100 + '%' }"
      />
    </div>
    <div class="tachometer__labels">
      <span class="tachometer__value">{{ rpm }}</span>
      <span class="tachometer__unit">RPM</span>
    </div>
  </div>
</template>

<style scoped>
.tachometer {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 240px;
}

.tachometer__bar-bg {
  position: relative;
  height: 12px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  overflow: hidden;
}

.tachometer__bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #00cc88, #00cc88);
  border-radius: 6px;
  transition: width 0.05s linear;
}

.tachometer__bar-fill--redline {
  background: linear-gradient(90deg, #ff4444, #ff0000);
}

.tachometer__redline-marker {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: #ff4444;
}

.tachometer__labels {
  display: flex;
  align-items: baseline;
  gap: 4px;
  font-family: 'Courier New', monospace;
}

.tachometer__value {
  font-size: 1.2rem;
  font-weight: bold;
  color: #ffffff;
  min-width: 5ch;
  text-align: right;
}

.tachometer__unit {
  font-size: 0.75rem;
  color: #aaaaaa;
}
</style>

