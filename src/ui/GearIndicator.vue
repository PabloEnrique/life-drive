<script setup lang="ts">
defineProps<{
  gear: string; // Display label: 'R', 'N', '1'–'6'
}>();
</script>

<template>
  <div class="gear-indicator">
    <span class="gear-indicator__value">{{ gear }}</span>
  </div>
</template>

<style scoped>
.gear-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.5);
}

.gear-indicator__value {
  font-family: 'Courier New', monospace;
  font-size: 1.8rem;
  font-weight: bold;
  color: #ffffff;
  text-shadow: 0 0 8px rgba(0, 200, 255, 0.5);
}
</style>

