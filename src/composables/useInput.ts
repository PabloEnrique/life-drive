import { onUnmounted } from 'vue';

import { InputManager, type InputState } from '@/core/InputManager';

let inputManagerInstance: InputManager | null = null;

/**
 * Composable that provides the InputManager singleton.
 * Initializes keyboard listeners, auto-cleanup on unmount.
 */
export function useInput(): {
  inputManager: InputManager;
  poll: () => InputState;
} {
  if (!inputManagerInstance) {
    inputManagerInstance = new InputManager();
    inputManagerInstance.init();
  }

  onUnmounted(() => {
    if (inputManagerInstance) {
      inputManagerInstance.destroy();
      inputManagerInstance = null;
    }
  });

  return {
    inputManager: inputManagerInstance,
    poll: () => inputManagerInstance!.poll(),
  };
}

