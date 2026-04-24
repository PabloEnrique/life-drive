import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useGameStore = defineStore('game', () => {
  const loading = ref(true);
  const loadingProgress = ref(0);
  const loadingError = ref<string | null>(null);
  const paused = ref(false);
  const debugMode = ref(false);
  const currentScene = ref<'driving' | 'garage'>('driving');

  function setLoading(isLoading: boolean): void {
    loading.value = isLoading;
  }

  function setLoadingProgress(progress: number): void {
    loadingProgress.value = progress;
  }

  function setLoadingError(error: string | null): void {
    loadingError.value = error;
    if (error) loading.value = false;
  }

  function togglePause(): void {
    paused.value = !paused.value;
  }

  function toggleDebug(): void {
    debugMode.value = !debugMode.value;
  }

  return {
    loading,
    loadingProgress,
    loadingError,
    paused,
    debugMode,
    currentScene,
    setLoading,
    setLoadingProgress,
    setLoadingError,
    togglePause,
    toggleDebug,
  };
});

