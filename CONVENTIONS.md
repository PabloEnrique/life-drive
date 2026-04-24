# Conventions — Open-World Velocity

> **Audience**: Developers and AI agents working on this project.  
> **Golden rule**: If it's not documented here or in `AGENTS.md`, ask before inventing.  
> **Context**: This is a greenfield browser-based driving simulator. Every convention is intentional — follow them from day one.

---

## 1. Language

| Context | Language | Example | Notes |
|---------|----------|---------|-------|
| Code (variables, functions, classes) | **English** | `engineTorque`, `RaycastVehicle`, `applyDriveForce` | Always English, no exceptions |
| Comments | **English** | `// Apply tire friction based on slip angle` | Concise, explain *why* not *what* |
| Commit messages | **English** | `feat: add torque curve lookup to Engine class` | See format below |
| UI labels (HUD, menus) | **English** | `"Speed"`, `"RPM"`, `"Gear"` | Hardcoded OK for Phase 1; i18n deferred |
| File names | **English, kebab-case or PascalCase** | `PhysicsWorld.ts`, `vehicle-config.ts` | See naming section |

### Commit Format

```
<type>: <description in english>
```

Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `asset`

```
feat: implement fixed-timestep physics loop with Rapier
fix: correct gear ratio calculation in Transmission
perf: reduce draw calls by batching tire mark meshes
asset: add sedan GLB model with LOD variants
refactor: extract torque curve interpolation to utility
```

---

## 2. Tech Stack

| Layer | Technology | Version | Notes |
|-------|-----------|---------|-------|
| UI Framework | Vue 3 | 3.4+ | Composition API, `<script setup lang="ts">` only |
| 3D Renderer | TresJS | 4.x | `@tresjs/core`, `@tresjs/cientos` |
| Physics Engine | Rapier 3D | latest | `@dimforge/rapier3d-compat` (WASM build) |
| State Management | Pinia | 2.x | Stores bridge physics ↔ UI |
| Build Tool | Vite | 5.x | `vite-plugin-wasm` + `vite-plugin-top-level-await` |
| Language | TypeScript | 5.x | `strict: true` in tsconfig |
| Testing | Vitest | latest | Unit tests for physics/math modules |
| Linting | ESLint 9 + Prettier | latest | Flat config (`eslint.config.js`) |
| CSS | UnoCSS | latest | Utility classes for HUD; no component library |
| Audio (Phase 2) | Howler.js | 2.x | Spatial audio + dynamic pitch for engine |
| Multiplayer (Phase 4) | Colyseus.io | 0.15+ | WebSocket-based room state sync |
| 3D Format | GLB/GLTF 2.0 | — | Draco compression in Phase 5 |
| WASM Loader | `vite-plugin-wasm` | latest | Required for `@dimforge/rapier3d-compat` |

### Essential Commands

```bash
# Development
npm run dev               # Vite dev server (HMR, port 5173)
npm run build             # Production build → dist/
npm run preview           # Serve production build locally

# Quality
npm run test              # Vitest — run all unit tests
npm run test:watch        # Vitest — watch mode
npm run lint              # ESLint check
npm run lint:fix          # ESLint auto-fix
npm run typecheck         # vue-tsc — full type check

# Assets
npm run optimize:models   # (Phase 5) Draco compress GLB files
```

---

## 3. Project Structure

```
life-drive/
├── public/
│   └── assets/
│       ├── models/              # GLB/GLTF 3D models
│       │   ├── vehicles/        # Car models (sedan.glb, etc.)
│       │   └── maps/            # Track/world models (test-track.glb, etc.)
│       ├── textures/            # Shared textures (tire marks, particles)
│       └── audio/               # Sound files (engine loops, skid, ambient)
├── src/
│   ├── core/                    # Engine-level systems (no Vue dependency)
│   │   ├── PhysicsWorld.ts      # Rapier world init, step, collision events
│   │   ├── GameLoop.ts          # RAF orchestrator with fixed-timestep accumulator
│   │   ├── InputManager.ts      # Keyboard/gamepad → normalized input axes
│   │   ├── CameraController.ts  # Third-person chase cam logic
│   │   └── constants.ts         # Global physics/game constants
│   ├── vehicle/                 # Vehicle simulation systems
│   │   ├── Engine.ts            # Torque curve, RPM, throttle, rev limiter
│   │   ├── Transmission.ts      # Gear ratios, shift logic, clutch
│   │   ├── RaycastVehicle.ts    # Suspension raycasts, tire force application
│   │   ├── VehicleController.ts # Orchestrator: input → engine → trans → wheels
│   │   ├── TireModel.ts         # Pacejka-simplified friction (Phase 2)
│   │   ├── Aerodynamics.ts      # Drag + downforce (Phase 2)
│   │   └── types.ts             # VehicleConfig, WheelConfig, EngineCurvePoint
│   ├── world/                   # World/environment systems
│   │   ├── MapLoader.ts         # GLB loading + Rapier trimesh collider gen
│   │   ├── ChunkManager.ts      # Dynamic world chunk loading (Phase 3)
│   │   ├── TrafficSystem.ts     # AI traffic vehicles (Phase 3)
│   │   └── DayNightCycle.ts     # Sun/lighting cycle (Phase 3)
│   ├── vfx/                     # Visual effects (Phase 2+)
│   │   ├── ParticleEmitter.ts   # Smoke, dust particles
│   │   ├── TireMarkRenderer.ts  # Skid marks on ground
│   │   └── PostProcessing.ts    # Bloom, motion blur
│   ├── audio/                   # Audio systems (Phase 2+)
│   │   └── EngineAudio.ts       # RPM-based pitch shifting
│   ├── network/                 # Multiplayer (Phase 4+)
│   │   ├── NetworkManager.ts    # Colyseus client wrapper
│   │   ├── ClientPrediction.ts  # Input prediction + reconciliation
│   │   └── EntityInterpolation.ts # Smooth remote player rendering
│   ├── stores/                  # Pinia stores
│   │   ├── vehicleStore.ts      # Speed, RPM, gear, position
│   │   ├── gameStore.ts         # Paused, settings, current scene
│   │   └── inputStore.ts        # Current input state (reactive)
│   ├── ui/                      # Vue 3 UI components
│   │   ├── HUD.vue              # Main HUD overlay
│   │   ├── Speedometer.vue      # Speed gauge
│   │   ├── Tachometer.vue       # RPM gauge
│   │   ├── GearIndicator.vue    # Current gear display
│   │   ├── Minimap.vue          # Overhead minimap (Phase 3)
│   │   ├── PauseMenu.vue        # Pause/settings screen
│   │   └── LoadingScreen.vue    # Asset loading progress
│   ├── scenes/                  # TresJS scene compositions
│   │   ├── DrivingScene.vue     # Main gameplay scene
│   │   └── GarageScene.vue      # Vehicle customization (Phase 5)
│   ├── composables/             # Vue composables
│   │   ├── useGameLoop.ts       # Composable wrapping GameLoop
│   │   ├── usePhysics.ts        # Composable wrapping PhysicsWorld
│   │   └── useInput.ts          # Composable wrapping InputManager
│   ├── utils/                   # Pure utility functions
│   │   ├── math.ts              # lerp, clamp, remap, Vector helpers
│   │   └── interpolation.ts     # Torque curve interpolation, spline
│   ├── App.vue                  # Root: TresJS canvas + UI overlay
│   ├── main.ts                  # App entry: createApp, Pinia, TresJS plugin
│   └── env.d.ts                 # Vite/Vue type declarations
├── tests/                       # Vitest test files
│   ├── core/                    # PhysicsWorld, GameLoop tests
│   ├── vehicle/                 # Engine, Transmission, RaycastVehicle tests
│   └── utils/                   # Math utility tests
├── AGENTS.md                    # Agent role & project overview
├── AGENTS_REF.md                # Reference (SAMI project)
├── CONVENTIONS.md               # ← This file
├── CONVENTIONS_REF.md           # Reference (SAMI project)
├── ROADMAP.md                   # Phase-by-phase development plan
├── index.html                   # Vite entry HTML
├── package.json                 # Dependencies and scripts
├── tsconfig.json                # TypeScript configuration
├── tsconfig.node.json           # TS config for Vite/Node files
├── vite.config.ts               # Vite configuration
├── eslint.config.js             # ESLint flat config
├── .prettierrc                  # Prettier config
├── .gitignore                   # Git ignore rules
└── README.md                    # Project readme
```

### Directory Rules

| Directory | What goes here | What does NOT go here |
|-----------|---------------|----------------------|
| `src/core/` | Framework-agnostic engine systems (physics, loop, input) | Vue components, store imports |
| `src/vehicle/` | Vehicle simulation classes — pure TS, no rendering | Three.js objects, Vue reactivity |
| `src/world/` | Environment systems (map loading, chunks, traffic) | Vehicle logic, UI |
| `src/vfx/` | Visual effects (particles, marks, post-processing) | Physics, gameplay logic |
| `src/stores/` | Pinia stores — the only bridge between core ↔ UI | Business logic, direct Rapier calls |
| `src/ui/` | Vue components for HUD, menus, overlays | 3D scene objects, physics |
| `src/scenes/` | TresJS `<TresCanvas>` compositions | Non-3D UI, pure logic |
| `src/composables/` | Vue composables wrapping core systems | Direct DOM manipulation |
| `src/utils/` | Pure functions (math, interpolation) — zero side effects | Stateful classes, imports of Rapier/Three |
| `tests/` | Vitest test files mirroring `src/` structure | Integration/E2E tests (separate if needed) |
| `public/assets/` | Static 3D models, textures, audio | Source code, generated files |

---

## 4. Physics Architecture

### Fixed Timestep — Mandatory

All physics simulation runs at a **fixed 60 Hz** (Δt = 1/60s ≈ 16.67ms), decoupled from the render loop:

```typescript
// GameLoop.ts — Canonical pattern
const FIXED_DT = 1 / 60;
const MAX_SUBSTEPS = 5; // Prevent spiral of death

let accumulator = 0;

function loop(timestamp: number): void {
  const frameTime = Math.min((timestamp - lastTimestamp) / 1000, 0.1); // Cap at 100ms
  lastTimestamp = timestamp;
  accumulator += frameTime;

  while (accumulator >= FIXED_DT) {
    inputManager.poll();
    physicsWorld.step(FIXED_DT);
    vehicleController.update(FIXED_DT);
    accumulator -= FIXED_DT;
    stepCount++;

    if (--maxSubsteps <= 0) break; // Safety valve
  }

  const alpha = accumulator / FIXED_DT; // Interpolation factor for rendering
  renderer.render(alpha);
  requestAnimationFrame(loop);
}
```

**Rules:**
- **Never** call `physicsWorld.step()` with variable delta time.
- **Never** apply forces or modify physics state outside the fixed-step loop.
- **Always** use the `alpha` interpolation factor when extracting positions for rendering.
- The render loop reads physics state **read-only** — it never writes back.

### Units — SI System

| Quantity | Unit | Symbol | Example |
|----------|------|--------|---------|
| Distance | meters | `m` | Wheel radius: `0.34` |
| Mass | kilograms | `kg` | Vehicle mass: `1400` |
| Time | seconds | `s` | Fixed step: `1/60` |
| Velocity | meters/second | `m/s` | Convert to km/h for display: `× 3.6` |
| Angular velocity | radians/second | `rad/s` | Engine RPM: `rad/s × 60 / (2π)` |
| Force | Newtons | `N` | Tire friction force |
| Torque | Newton-meters | `Nm` | Engine peak: `320` |
| Angle | radians | `rad` | Steering: `0.5` (≈ 28.6°) |

**Rule**: All internal calculations use SI units. Convert to display units (km/h, RPM, degrees) **only** in the UI layer or store getters.

### Rapier Configuration

```typescript
// PhysicsWorld.ts — Standard init
import RAPIER from '@dimforge/rapier3d-compat';

await RAPIER.init(); // Must await WASM initialization

const gravity = new RAPIER.Vector3(0.0, -9.81, 0.0);
const world = new RAPIER.World(gravity);

// Vehicle chassis rigid body
const chassisDesc = RAPIER.RigidBodyDesc.dynamic()
  .setTranslation(spawnX, spawnY, spawnZ)
  .setAdditionalMass(vehicleConfig.mass);

const chassisBody = world.createRigidBody(chassisDesc);
```

**Rules:**
- Always `await RAPIER.init()` before any Rapier usage — encapsulate in `PhysicsWorld.init()`.
- Never create Rapier objects outside `PhysicsWorld` — it owns the world lifetime.
- Collider shapes: `trimesh` for static map geometry, `cuboid` or `convexHull` for vehicles.
- Collision groups: use bitmask layers — `LAYER_VEHICLE = 0x0001`, `LAYER_TERRAIN = 0x0002`, `LAYER_TRAFFIC = 0x0004`.

### Vehicle Physics Pipeline

```
Input (throttle: 0→1, brake: 0→1, steer: -1→1)
  │
  ▼
Engine.update(throttle, dt)
  → torque = lookupTorqueCurve(currentRPM) × throttle
  → RPM clamped [idleRPM .. redlineRPM]
  │
  ▼
Transmission.update(engineRPM, vehicleSpeed)
  → wheelTorque = engineTorque × gearRatio × finalDriveRatio × transmissionEfficiency
  → auto-shift if RPM > shiftUpRPM or RPM < shiftDownRPM
  │
  ▼
RaycastVehicle.applyForces(wheelTorque, steerAngle, brakeForce)
  → For each wheel:
     1. Raycast down from suspension mount
     2. Calculate suspension force (spring + damper)
     3. Calculate tire longitudinal force (drive/brake)
     4. Calculate tire lateral force (cornering)   ← Phase 2: Pacejka
     5. Apply combined forces to chassis rigid body
  │
  ▼
Rapier world.step()
  → Integrates all forces, resolves collisions
  │
  ▼
State extraction → Pinia store (speed, rpm, gear, position, rotation)
```

---

## 5. Naming Conventions

### Files

| Type | Convention | Example |
|------|-----------|---------|
| TypeScript class/system | **PascalCase.ts** | `PhysicsWorld.ts`, `Engine.ts`, `RaycastVehicle.ts` |
| TypeScript types/interfaces | **types.ts** or **PascalCase.ts** | `vehicle/types.ts`, `VehicleConfig.ts` |
| TypeScript utilities | **camelCase.ts** | `math.ts`, `interpolation.ts` |
| Vue component | **PascalCase.vue** | `Speedometer.vue`, `HUD.vue`, `DrivingScene.vue` |
| Vue composable | **useCamelCase.ts** | `useGameLoop.ts`, `usePhysics.ts` |
| Pinia store | **camelCaseStore.ts** | `vehicleStore.ts`, `gameStore.ts` |
| Test file | **{source}.test.ts** | `Engine.test.ts`, `math.test.ts` |
| Constants file | **constants.ts** | `src/core/constants.ts` |
| Config/env | **kebab-case** | `vite.config.ts`, `eslint.config.js` |

### Code

| Element | Convention | Example |
|---------|-----------|---------|
| Classes | PascalCase | `class RaycastVehicle`, `class PhysicsWorld` |
| Interfaces / Types | PascalCase, prefixed `I` only if collision | `VehicleConfig`, `WheelConfig`, `EngineCurvePoint` |
| Enums | PascalCase (name), UPPER_SNAKE (members) | `enum CollisionLayer { VEHICLE = 0x0001 }` |
| Functions | camelCase | `applyDriveForce()`, `lookupTorqueCurve()` |
| Variables | camelCase | `currentRPM`, `wheelTorque`, `suspensionLength` |
| Constants | UPPER_SNAKE_CASE | `FIXED_DT`, `MAX_SUBSTEPS`, `GRAVITY` |
| Private members | prefixed `_` (or TypeScript `private`) | `private _chassisBody`, `this._accumulator` |
| Pinia store ID | camelCase string | `defineStore('vehicle', ...)` |
| Event names | kebab-case | `@gear-change`, `@collision-enter` |

### 3D / Physics Naming

| Concept | Variable Name Pattern | Example |
|---------|----------------------|---------|
| Rapier rigid body | `{thing}Body` | `chassisBody`, `wheelBody` |
| Rapier collider | `{thing}Collider` | `chassisCollider`, `terrainCollider` |
| Three.js mesh | `{thing}Mesh` | `chassisMesh`, `wheelMesh` |
| Three.js group | `{thing}Group` | `vehicleGroup`, `mapGroup` |
| Torque/force value | `{type}Torque`, `{type}Force` | `engineTorque`, `brakeForce`, `lateralForce` |
| Speed/velocity | `{qualifier}Speed`, `{qualifier}Velocity` | `forwardSpeed`, `angularVelocity` |
| Configuration object | `{Thing}Config` | `VehicleConfig`, `WheelConfig`, `EngineConfig` |

---

## 6. TypeScript Rules

### Strict Mode — Non-Negotiable

```jsonc
// tsconfig.json (relevant fields)
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "exactOptionalPropertyTypes": false,  // Too strict for config objects
    "forceConsistentCasingInFileNames": true
  }
}
```

### Type Rules

- **Never** use `any`. Use `unknown` for truly unknown types, then narrow.
- **Always** type function parameters and return values explicitly for public APIs.
- **Prefer** `interface` for object shapes, `type` for unions/intersections/primitives.
- **Always** define vehicle/physics configs as interfaces in `src/vehicle/types.ts`.

```typescript
// ✅ Correct — explicit types, documented
interface EngineCurvePoint {
  rpm: number;   // Engine RPM
  torque: number; // Torque in Nm at this RPM
}

interface EngineConfig {
  idleRPM: number;
  redlineRPM: number;
  revLimiterRPM: number;
  torqueCurve: EngineCurvePoint[];
  inertia: number; // kg·m² — flywheel + rotating mass
}

// ❌ Wrong — untyped, magic numbers
const config = {
  idle: 800,
  max: 7000,
  curve: [[800, 150], [3000, 280], [6000, 320], [7500, 250]],
};
```

### Import Rules

- **Always** use named exports — no default exports (exception: Vue components use default via `<script setup>`).
- **Always** use path aliases: `@/core/...`, `@/vehicle/...`, `@/stores/...`.
- **Group** imports: 1) external packages, 2) `@/` aliases, 3) relative imports. Blank line between groups.

```typescript
// ✅ Correct import order
import RAPIER from '@dimforge/rapier3d-compat';
import { Vector3 } from 'three';

import { FIXED_DT, GRAVITY } from '@/core/constants';
import { PhysicsWorld } from '@/core/PhysicsWorld';

import type { VehicleConfig } from './types';
```

---

## 7. Vue & TresJS Conventions

### Component Rules

- **Always** use `<script setup lang="ts">` — no Options API, no `defineComponent()`.
- **Always** define props with `defineProps<{}>()` typed interface.
- **Always** define emits with `defineEmits<{}>()` typed interface.
- **Never** put game logic in Vue components — components are pure UI. Logic lives in `src/core/`, `src/vehicle/`, or composables.
- **Never** use `ref()` for high-frequency physics data (60 Hz updates). Use Pinia stores with `shallowRef` or direct reads.

```vue
<!-- ✅ Correct HUD Component -->
<script setup lang="ts">
import { useVehicleStore } from '@/stores/vehicleStore';

const vehicle = useVehicleStore();
</script>

<template>
  <div class="hud-overlay">
    <Speedometer :speed="vehicle.speedKmh" />
    <Tachometer :rpm="vehicle.rpm" :redline="vehicle.redlineRPM" />
    <GearIndicator :gear="vehicle.currentGear" />
  </div>
</template>

<style scoped>
.hud-overlay {
  position: fixed;
  bottom: 0;
  right: 0;
  pointer-events: none;
  z-index: 100;
}
</style>
```

### TresJS Scene Rules

```vue
<!-- DrivingScene.vue — Scene composition -->
<script setup lang="ts">
import { TresCanvas } from '@tresjs/core';
import { useGameLoop } from '@/composables/useGameLoop';

const { onBeforeRender } = useGameLoop();
</script>

<template>
  <TresCanvas shadows window-size>
    <TresPerspectiveCamera :position="[0, 5, -10]" />
    <TresAmbientLight :intensity="0.4" />
    <TresDirectionalLight :position="[50, 80, 50]" :intensity="1.2" cast-shadow />
    <!-- Vehicle and map meshes injected here -->
  </TresCanvas>
</template>
```

**Rules:**
- One `<TresCanvas>` per scene — it's the root of the Three.js renderer.
- Use `useRenderLoop` from TresJS for hooking into the frame cycle — bridge to `GameLoop`.
- **Never** directly import Three.js objects in Vue templates — wrap in composables or TresJS components.
- Keep scene `.vue` files thin (< 100 lines) — delegate to composables.

### Pinia Store Pattern

```typescript
// stores/vehicleStore.ts
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export const useVehicleStore = defineStore('vehicle', () => {
  // State — written by physics loop, read by UI
  const speed = ref(0);          // m/s
  const rpm = ref(0);            // rad/s internally
  const currentGear = ref(1);
  const position = ref({ x: 0, y: 0, z: 0 });

  // Getters — display-friendly conversions
  const speedKmh = computed(() => Math.round(speed.value * 3.6));
  const rpmDisplay = computed(() => Math.round(rpm.value * 60 / (2 * Math.PI)));

  // Actions — called from physics loop
  function updateFromPhysics(data: {
    speed: number;
    rpm: number;
    gear: number;
    position: { x: number; y: number; z: number };
  }): void {
    speed.value = data.speed;
    rpm.value = data.rpm;
    currentGear.value = data.gear;
    position.value = data.position;
  }

  return { speed, rpm, currentGear, position, speedKmh, rpmDisplay, updateFromPhysics };
});
```

**Rules:**
- Stores use the **Composition API** (`setup` syntax), not the Options syntax.
- Physics → store writes happen **once per physics step**, not per render frame.
- Store IDs are camelCase strings matching the filename without `Store` suffix: `'vehicle'`, `'game'`, `'input'`.

---

## 8. Asset Conventions

### 3D Models (GLB/GLTF)

| Category | Max Triangles | LOD Levels | Texture Size | Location |
|----------|--------------|------------|--------------|----------|
| Player vehicle | 15,000 | 3 (high/med/low) | 2048×2048 | `public/assets/models/vehicles/` |
| Traffic vehicle | 5,000 | 2 (med/low) | 1024×1024 | `public/assets/models/vehicles/` |
| Map chunk | 50,000 | 2 (near/far) | 2048×2048 | `public/assets/models/maps/` |
| Props (trees, signs) | 500 | 1 | 512×512 | `public/assets/models/props/` |

**Rules:**
- All models in **GLB** format (binary GLTF) — never plain `.gltf` with separate `.bin`.
- Vehicle models must have named nodes for wheel attach points: `wheel_fl`, `wheel_fr`, `wheel_rl`, `wheel_rr`.
- Map models must have a `spawn_point` empty node for vehicle placement.
- Collision meshes: separate simplified geometry node named `collision` — or auto-generate trimesh from visible geometry.
- Y-up coordinate system (Three.js standard).
- Phase 5: all production models compressed with **Draco**.

### Textures

- Format: **WebP** or **PNG** for alpha. Never JPEG for normal maps.
- Phase 5: convert to **KTX2** (Basis Universal) for GPU-compressed textures.
- Naming: `{model}_{type}.webp` — e.g., `sedan_diffuse.webp`, `sedan_normal.webp`.

### Audio (Phase 2+)

- Format: **OGG Vorbis** (primary), **MP3** (fallback).
- Engine loops: seamless looping, multiple RPM bands for crossfade.
- Location: `public/assets/audio/`.
- Naming: `engine_{rpm_band}.ogg`, `skid_asphalt.ogg`, `ambient_city.ogg`.

---

## 9. Error Handling

### Rules

- **Never** empty catch blocks. Always log:
  ```typescript
  catch (error: unknown) {
    console.error('[PhysicsWorld] Failed to init Rapier:', error);
    throw error; // Re-throw if unrecoverable
  }
  ```
- **Never** use `console.log` for debugging in committed code — use `console.debug` with a `DEBUG` flag or remove.
- Physics errors (NaN velocity, degenerate transforms) must be caught and clamped:
  ```typescript
  if (!Number.isFinite(force)) {
    console.warn('[RaycastVehicle] NaN force detected, clamping to zero');
    force = 0;
  }
  ```
- Asset loading failures must show a user-facing `LoadingScreen` error state, not a blank canvas.

---

## 10. Performance Budgets

| Metric | Target | Hard Limit | Where |
|--------|--------|-----------|-------|
| Frame rate | 60 FPS | ≥ 30 FPS | All scenes |
| Physics step | < 2ms | < 4ms | `PhysicsWorld.step()` |
| Draw calls | < 100 | < 200 | Per frame |
| Triangles rendered | < 200K | < 500K | Per frame |
| JS heap | < 150MB | < 300MB | Total |
| Initial load | < 5s | < 10s | Time-to-interactive |
| GLB asset (single) | < 5MB | < 15MB | Per file |
| Total asset bundle | < 50MB | < 100MB | All loaded assets |

**Rules:**
- Profile with Chrome DevTools Performance tab before each phase milestone.
- Physics step time must be measured with `performance.now()` and logged to store for HUD telemetry (debug mode).
- If frame drops below 30 FPS, reduce LOD before disabling features.
- **Never** allocate objects (new Vector3, arrays) inside the physics loop — pre-allocate and reuse.

---

## 11. Git Flow

### Branches

| Branch | Purpose |
|--------|---------|
| `main` | Production-ready / demo builds |
| `develop` | Integration branch (default) |
| `feature/phase-{n}/{description}` | Phase-scoped feature branches |
| `fix/{description}` | Bug fixes |
| `refactor/{description}` | Non-functional improvements |

### Rules

- Always branch from and merge to `develop`.
- PR from `develop` → `main` for milestone/demo releases.
- **Never** commit `node_modules/`, `dist/`, `.idea/`, `.vscode/` (except shared settings).
- **Never** commit large binary assets directly — use Git LFS for GLB files > 1MB.
- Squash-merge feature branches to keep `develop` history clean.

### .gitignore Essentials

```
node_modules/
dist/
*.local
.idea/
.vscode/
*.log
```

---

## 12. Testing Strategy

### What to Test

| Module | Test Type | Priority | Example |
|--------|-----------|----------|---------|
| `Engine.ts` | Unit | **HIGH** | Torque lookup at various RPM, rev limiter clamp |
| `Transmission.ts` | Unit | **HIGH** | Gear ratio output, shift logic triggers |
| `math.ts` / `interpolation.ts` | Unit | **HIGH** | `lerp`, `clamp`, `remap`, curve interpolation |
| `RaycastVehicle.ts` | Unit | MEDIUM | Suspension force calculation (mock Rapier) |
| `VehicleController.ts` | Integration | MEDIUM | Full pipeline: input → engine → trans → forces |
| Pinia stores | Unit | LOW | Store actions update state correctly |
| Vue components | Component | LOW | HUD renders correct values from store |

### Test Pattern

```typescript
// tests/vehicle/Engine.test.ts
import { describe, it, expect } from 'vitest';
import { Engine } from '@/vehicle/Engine';
import type { EngineConfig } from '@/vehicle/types';

const testConfig: EngineConfig = {
  idleRPM: 800,
  redlineRPM: 7000,
  revLimiterRPM: 7200,
  torqueCurve: [
    { rpm: 800, torque: 150 },
    { rpm: 3000, torque: 280 },
    { rpm: 5500, torque: 320 },
    { rpm: 7000, torque: 250 },
  ],
  inertia: 0.15,
};

describe('Engine', () => {
  it('should return interpolated torque at given RPM', () => {
    const engine = new Engine(testConfig);
    engine.setRPM(4250); // Midpoint between 3000 and 5500
    const torque = engine.getTorqueAtCurrentRPM();
    expect(torque).toBeCloseTo(300, 0); // Linear interp: 280 + (320-280)×0.5
  });

  it('should clamp RPM at rev limiter', () => {
    const engine = new Engine(testConfig);
    engine.setRPM(8000);
    expect(engine.getCurrentRPM()).toBeLessThanOrEqual(testConfig.revLimiterRPM);
  });
});
```

**Rules:**
- Test files mirror source structure: `src/vehicle/Engine.ts` → `tests/vehicle/Engine.test.ts`.
- Use descriptive `it('should ...')` format.
- Physics tests must use `toBeCloseTo()` for floating-point comparisons.
- **Never** test implementation details (private methods) — test public behavior.

---

## 13. Checklist for New Feature

> Review before considering any task complete.

### Code Quality

- [ ] **TypeScript** strict — no `any`, no `@ts-ignore`.
- [ ] **No `console.log`** in committed code (use `console.debug` behind flag, or remove).
- [ ] **No magic numbers** — use named constants from `constants.ts` or config objects.
- [ ] **No allocations in physics loop** — pre-allocate vectors, reuse arrays.
- [ ] **Error handling** — all catch blocks log the error, asset failures show UI state.

### Architecture

- [ ] **Physics in fixed step** — new systems hooked into `GameLoop` fixed-step loop.
- [ ] **SI units** — all internal values in meters, kg, Nm, rad/s.
- [ ] **Store bridge** — physics state exposed to UI only via Pinia store.
- [ ] **No game logic in Vue** — components are pure display.

### Testing

- [ ] **Unit tests** pass — `npm run test`.
- [ ] **Type check** passes — `npm run typecheck`.
- [ ] **Lint** passes — `npm run lint`.

### Performance

- [ ] **Physics step** < 4ms measured in devtools.
- [ ] **No frame drops** below 30 FPS during normal driving.

### Documentation

- [ ] **AGENTS.md** updated if architecture changes.
- [ ] **CONVENTIONS.md** updated if new patterns introduced.
- [ ] **ROADMAP.md** phase status updated.

