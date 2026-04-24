<script setup lang="ts">
import { useVehicleStore } from '@/stores/vehicleStore';
import { DEFAULT_ENGINE_CONFIG } from '@/vehicle/types';
import Speedometer from './Speedometer.vue';
import Tachometer from './Tachometer.vue';
import GearIndicator from './GearIndicator.vue';

const vehicle = useVehicleStore();
</script>

<template>
  <div class="hud-overlay">
    <div class="hud-cluster">
      <Tachometer :rpm="vehicle.rpmDisplay" :redline="DEFAULT_ENGINE_CONFIG.redlineRPM" />
      <div class="hud-bottom-row">
        <Speedometer :speed="vehicle.speedKmh" />
        <GearIndicator :gear="vehicle.gearLabel" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.hud-overlay {
  position: fixed;
  bottom: 24px;
  right: 24px;
  pointer-events: none;
  z-index: 100;
  user-select: none;
}

.hud-cluster {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.hud-bottom-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
</style>

