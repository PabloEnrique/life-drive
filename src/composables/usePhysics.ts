import { ref, onUnmounted, type Ref } from 'vue';

import { PhysicsWorld } from '@/core/PhysicsWorld';

const physicsWorldInstance = ref<PhysicsWorld | null>(null);

/**
 * Composable that initializes and provides the PhysicsWorld singleton.
 * Cleans up on component unmount.
 */
export function usePhysics(): {
  physicsWorld: Ref<PhysicsWorld | null>;
  initPhysics: () => Promise<PhysicsWorld>;
} {
  async function initPhysics(): Promise<PhysicsWorld> {
    if (physicsWorldInstance.value?.initialized) {
      return physicsWorldInstance.value;
    }

    const pw = new PhysicsWorld();
    await pw.init();
    physicsWorldInstance.value = pw;
    return pw;
  }

  onUnmounted(() => {
    if (physicsWorldInstance.value) {
      physicsWorldInstance.value.destroy();
      physicsWorldInstance.value = null;
    }
  });

  return {
    physicsWorld: physicsWorldInstance,
    initPhysics,
  };
}

