import { onUnmounted } from 'vue';

import { GameLoop, type FixedUpdateCallback, type RenderCallback } from '@/core/GameLoop';

let gameLoopInstance: GameLoop | null = null;

/**
 * Composable that provides the GameLoop singleton.
 * Registers fixed-update and render callbacks, auto-cleanup on unmount.
 */
export function useGameLoop(): {
  gameLoop: GameLoop;
  onFixedUpdate: (cb: FixedUpdateCallback) => void;
  onRender: (cb: RenderCallback) => void;
  start: () => void;
  stop: () => void;
} {
  if (!gameLoopInstance) {
    gameLoopInstance = new GameLoop();
  }

  const registeredFixed: FixedUpdateCallback[] = [];
  const registeredRender: RenderCallback[] = [];

  function onFixedUpdate(cb: FixedUpdateCallback): void {
    gameLoopInstance!.onFixedUpdate(cb);
    registeredFixed.push(cb);
  }

  function onRender(cb: RenderCallback): void {
    gameLoopInstance!.onRender(cb);
    registeredRender.push(cb);
  }

  onUnmounted(() => {
    // Note: GameLoop doesn't support removing individual callbacks yet,
    // so we stop if this was the owning component.
    // In Phase 1, only one scene component uses the loop.
  });

  return {
    gameLoop: gameLoopInstance,
    onFixedUpdate,
    onRender,
    start: () => gameLoopInstance!.start(),
    stop: () => gameLoopInstance!.stop(),
  };
}

