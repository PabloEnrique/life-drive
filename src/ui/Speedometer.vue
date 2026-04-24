<script setup lang="ts">
defineProps<{
  speed: number; // km/h
}>();
</script>

<template>
  <div class="speedometer">
    <span class="speedometer__value">{{ speed }}</span>
    <span class="speedometer__unit">km/h</span>
  </div>
</template>

<style scoped>
.speedometer {
  display: flex;
  align-items: baseline;
  gap: 4px;
  font-family: 'Courier New', monospace;
}

.speedometer__value {
  font-size: 3rem;
  font-weight: bold;
  color: #ffffff;
  text-shadow: 0 0 10px rgba(0, 200, 255, 0.7);
  min-width: 4ch;
  text-align: right;
}

.speedometer__unit {
  font-size: 1rem;
  color: #aaaaaa;
}
</style>

