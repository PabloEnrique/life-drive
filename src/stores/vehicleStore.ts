import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

import { MS_TO_KMH } from '@/core/constants';
import type { VehicleState } from '@/vehicle/types';

export const useVehicleStore = defineStore('vehicle', () => {
  // ── State (written by physics loop) ──
  const speed = ref(0);          // m/s
  const rpm = ref(800);          // Engine RPM (display units)
  const currentGear = ref(1);    // -1=R, 0=N, 1-6=forward
  const position = ref({ x: 0, y: 0, z: 0 });
  const rotation = ref({ x: 0, y: 0, z: 0, w: 1 });

  // ── Getters (display-friendly conversions) ──
  const speedKmh = computed(() => Math.round(Math.abs(speed.value) * MS_TO_KMH));
  const rpmDisplay = computed(() => Math.round(rpm.value));
  const gearLabel = computed(() => {
    if (currentGear.value === -1) return 'R';
    if (currentGear.value === 0) return 'N';
    return String(currentGear.value);
  });

  // ── Actions ──
  function updateFromPhysics(state: VehicleState): void {
    speed.value = state.speed;
    rpm.value = state.rpm;
    currentGear.value = state.gear;
    position.value = state.position;
    rotation.value = state.rotation;
  }

  return {
    speed,
    rpm,
    currentGear,
    position,
    rotation,
    speedKmh,
    rpmDisplay,
    gearLabel,
    updateFromPhysics,
  };
});

