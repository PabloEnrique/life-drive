import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useInputStore = defineStore('input', () => {
  const throttle = ref(0);
  const brake = ref(0);
  const steer = ref(0);
  const handbrake = ref(0);

  function update(state: { throttle: number; brake: number; steer: number; handbrake: number }): void {
    throttle.value = state.throttle;
    brake.value = state.brake;
    steer.value = state.steer;
    handbrake.value = state.handbrake;
  }

  return { throttle, brake, steer, handbrake, update };
});

