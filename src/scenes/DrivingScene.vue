<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef, ref } from 'vue';
import { TresCanvas, useRenderLoop } from '@tresjs/core';
import * as THREE from 'three';

import { PhysicsWorld } from '@/core/PhysicsWorld';
import { GameLoop } from '@/core/GameLoop';
import { InputManager } from '@/core/InputManager';
import { CameraController } from '@/core/CameraController';
import { VehicleController } from '@/vehicle/VehicleController';
import { MapLoader } from '@/world/MapLoader';
import { DEFAULT_VEHICLE_CONFIG } from '@/vehicle/types';
import { FIXED_DT } from '@/core/constants';
import { useVehicleStore } from '@/stores/vehicleStore';
import { useGameStore } from '@/stores/gameStore';
import { useInputStore } from '@/stores/inputStore';

// ── Refs for Three.js objects ──
const cameraRef = shallowRef<THREE.PerspectiveCamera | null>(null);
const mapScene = shallowRef<THREE.Group | null>(null);
const vehicleMeshGroup = shallowRef<THREE.Group | null>(null);

// ── Stores ──
const vehicleStore = useVehicleStore();
const gameStore = useGameStore();
const inputStore = useInputStore();

// ── Core systems (not reactive — class instances) ──
let physicsWorld: PhysicsWorld | null = null;
let gameLoop: GameLoop | null = null;
let inputManager: InputManager | null = null;
let cameraController: CameraController | null = null;
let vehicleController: VehicleController | null = null;

/**
 * Initialize all game systems.
 */
async function initGame(): Promise<void> {
  try {
    gameStore.setLoadingProgress(10);

    // 1. Init Rapier physics
    physicsWorld = new PhysicsWorld();
    await physicsWorld.init();
    gameStore.setLoadingProgress(30);

    // 2. Load map (use test track for Phase 1)
    const mapLoader = new MapLoader();
    const mapResult = mapLoader.createTestTrack(physicsWorld);
    mapScene.value = mapResult.scene;
    gameStore.setLoadingProgress(50);

    // 3. Create vehicle
    vehicleController = new VehicleController(
      physicsWorld,
      DEFAULT_VEHICLE_CONFIG,
      mapResult.spawnPosition,
    );
    gameStore.setLoadingProgress(70);

    // Create a simple box mesh to represent the vehicle visually
    const vGroup = new THREE.Group();
    const bodyGeom = new THREE.BoxGeometry(1.8, 1.0, 4.4);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2266cc });
    const bodyMesh = new THREE.Mesh(bodyGeom, bodyMat);
    bodyMesh.position.y = 0.5;
    bodyMesh.castShadow = true;
    vGroup.add(bodyMesh);

    // Simple wheel visuals
    const wheelGeom = new THREE.CylinderGeometry(0.34, 0.34, 0.2, 16);
    wheelGeom.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
    for (const wCfg of DEFAULT_VEHICLE_CONFIG.wheels) {
      const wMesh = new THREE.Mesh(wheelGeom, wheelMat);
      wMesh.position.set(wCfg.offset.x, wCfg.offset.y - 0.1, wCfg.offset.z);
      wMesh.castShadow = true;
      vGroup.add(wMesh);
    }

    vehicleMeshGroup.value = vGroup;
    gameStore.setLoadingProgress(80);

    // 4. Input
    inputManager = new InputManager();
    inputManager.init();

    // 5. Camera
    cameraController = new CameraController();

    // 6. Game loop
    gameLoop = new GameLoop();

    gameLoop.onFixedUpdate((dt) => {
      if (!vehicleController || !inputManager || !physicsWorld || gameStore.paused) return;

      const input = inputManager.poll();
      inputStore.update(input);

      vehicleController.update(input, dt);
      physicsWorld.step(dt);

      // Extract state → store
      vehicleStore.updateFromPhysics(vehicleController.getState());
    });

    gameLoop.start();
    gameStore.setLoadingProgress(100);
    gameStore.setLoading(false);
  } catch (error: unknown) {
    console.error('[DrivingScene] Init failed:', error);
    gameStore.setLoadingError(
      error instanceof Error ? error.message : 'Unknown initialization error',
    );
  }
}

// ── Sync Three.js visuals with physics state each render frame ──
const { onLoop } = useRenderLoop();

onLoop(({ elapsed }) => {
  if (!vehicleController || !cameraController || !cameraRef.value) return;

  // Update vehicle mesh transform from physics body
  const state = vehicleController.getState();
  if (vehicleMeshGroup.value) {
    vehicleMeshGroup.value.position.set(state.position.x, state.position.y, state.position.z);
    vehicleMeshGroup.value.quaternion.set(
      state.rotation.x,
      state.rotation.y,
      state.rotation.z,
      state.rotation.w,
    );
  }

  // Calculate forward direction from quaternion
  const q = state.rotation;
  const fwX = 2 * (q.x * q.z + q.w * q.y);
  const fwY = 2 * (q.y * q.z - q.w * q.x);
  const fwZ = 1 - 2 * (q.x * q.x + q.y * q.y);

  // Update camera
  cameraController.update(state.position, { x: fwX, y: fwY, z: fwZ }, state.speed, 1 / 60);
  cameraController.applyToCamera(cameraRef.value);
});

onMounted(() => {
  initGame();
});

onUnmounted(() => {
  gameLoop?.stop();
  gameLoop?.clear();
  inputManager?.destroy();
  physicsWorld?.destroy();
});
</script>

<template>
  <TresCanvas shadows window-size :output-color-space="'srgb'">
    <!-- Camera -->
    <TresPerspectiveCamera
      ref="cameraRef"
      :position="[0, 5, -10]"
      :fov="65"
      :near="0.1"
      :far="2000"
    />

    <!-- Lighting -->
    <TresAmbientLight :intensity="0.4" />
    <TresDirectionalLight
      :position="[50, 80, 50]"
      :intensity="1.5"
      cast-shadow
      :shadow-mapSize-width="2048"
      :shadow-mapSize-height="2048"
    />

    <!-- Sky color -->
    <TresFog :args="['#1a1a2e', 100, 500]" />

    <!-- Map -->
    <primitive v-if="mapScene" :object="mapScene" />

    <!-- Vehicle -->
    <primitive v-if="vehicleMeshGroup" :object="vehicleMeshGroup" />
  </TresCanvas>
</template>

