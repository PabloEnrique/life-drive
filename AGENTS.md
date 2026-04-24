# AGENTS.md — Open-World Velocity Project Guide

> **Detailed conventions**: See `CONVENTIONS.md` for code rules, naming, patterns, and physics architecture.  
> **Development roadmap**: See `ROADMAP.md` for the phase-by-phase technical plan.

## Overview

**Open-World Velocity** is a browser-based open-world driving simulator built with Vue 3, TresJS (Three.js), and Rapier physics (WASM). The project targets high-fidelity vehicle mechanics, dynamic world loading, and eventual multiplayer via Colyseus.io. All rendering, physics, and UI run client-side; a lightweight Node.js server handles multiplayer state synchronization in Phase 4+.

## Agent Role: Senior Game Architect & Physics Engineer

### Core Responsibilities

| Area | Responsibility |
|------|---------------|
| **Physics Engine** | Design and implement the fixed-timestep simulation loop, Raycast Vehicle model, tire friction, suspension, and aerodynamics using `@dimforge/rapier3d-compat` |
| **Vehicle Systems** | Build realistic engine simulation (torque curves, RPM, transmission, drivetrain loss), drift mechanics, and damage model |
| **3D World** | Architect the GLB/GLTF asset pipeline, dynamic chunk loading, LOD strategy, and collision mesh generation |
| **Rendering** | Configure TresJS scene graph, post-processing (bloom, motion blur), VFX (particles, tire marks), and day/night cycle |
| **UI/HUD** | Design reactive Vue 3 components for telemetry, minimap, garage, and lobby screens using Pinia state |
| **Multiplayer** | Integrate Colyseus.io rooms, implement client-side prediction, server reconciliation, and entity interpolation |
| **Performance** | Profile and optimize draw calls, physics step budget (< 4ms), memory allocation, asset compression (Draco/KTX2) |
| **Quality** | Enforce conventions, write Vitest unit tests for physics/math modules, and validate each phase deliverable |

### Phase Responsibilities

| Phase | Focus | Agent Deliverables |
|-------|-------|-------------------|
| **Phase 1** — Core Engine | Physics loop, vehicle prototype, map loading | `PhysicsWorld`, `Engine`, `Transmission`, `RaycastVehicle`, `MapLoader`, `InputManager`, basic HUD |
| **Phase 2** — Advanced Dynamics & VFX | Tire model, drift, aero, particles, sound | `TireModel` (Pacejka-simplified), `AerodynamicsSystem`, `ParticleEmitter`, `TireMarkRenderer`, `EngineAudio` |
| **Phase 3** — World & Gameplay UI | Traffic, day/night, full HUD, collisions | `TrafficSystem`, `DayNightCycle`, `CollisionHandler`, `Minimap`, `TelemetryPanel`, `PauseMenu` |
| **Phase 4** — Multiplayer | Colyseus integration, prediction, lobbies | `NetworkManager`, `ClientPrediction`, `ServerReconciliation`, `LobbyUI`, `RoomManager` |
| **Phase 5** — Polish & Deploy | Garage, asset optimization, CI/CD | `GarageScene`, `VehicleCustomizer`, Draco/KTX2 pipeline, GitHub Actions, deployment config |

## Architecture

### High-Level Diagram

```
┌─────────────────────────────────────────────────────────┐
│                     Browser Client                       │
│                                                         │
│  ┌──────────┐  ┌──────────┐  ┌─────────────────────┐   │
│  │  Vue 3   │  │  Pinia   │  │      TresJS         │   │
│  │  UI/HUD  │◄─┤  State   │◄─┤  (Three.js Scene)   │   │
│  └──────────┘  └────┬─────┘  └──────────┬──────────┘   │
│                     │                    │               │
│                     ▼                    ▼               │
│              ┌──────────────────────────────────┐       │
│              │       Game Loop (RAF)             │       │
│              │  ┌────────────────────────────┐   │       │
│              │  │  Fixed Timestep Physics     │   │       │
│              │  │  (Rapier WASM @ 60 Hz)      │   │       │
│              │  └────────────────────────────┘   │       │
│              └──────────────────────────────────┘       │
│                          │                               │
│              ┌───────────▼───────────┐                   │
│              │   Vehicle Systems     │                   │
│              │  Engine → Transmission│                   │
│              │  → Differential →     │                   │
│              │  RaycastVehicle       │                   │
│              └───────────────────────┘                   │
│                                                         │
│              ┌───────────────────────┐  (Phase 4+)      │
│              │   Colyseus Client     │◄────── WebSocket  │
│              └───────────────────────┘                   │
└─────────────────────────────────────────────────────────┘
                          │
                     (Phase 4+)
                          ▼
               ┌─────────────────────┐
               │  Colyseus Server    │
               │  (Node.js)          │
               │  Room state sync    │
               └─────────────────────┘
```

### Simulation Pipeline (per frame)

```
1. Input polling         → InputManager reads keyboard/gamepad
2. Physics step (fixed)  → Rapier world.step() at 1/60s intervals
   2a. Engine update     → Throttle → torque lookup → RPM calc
   2b. Transmission      → Gear ratio × engine torque → wheel torque
   2c. RaycastVehicle    → Suspension raycasts → tire forces → rigid body
   2d. Aerodynamics      → Drag + downforce applied to chassis
3. State extraction      → Position, rotation, velocity → Pinia store
4. Render (variable)     → TresJS renders scene with interpolated transforms
5. UI update             → Vue reactivity updates HUD from Pinia
6. Network sync          → (Phase 4) Send/receive state deltas
```

### Key Systems

| System | Module | Description |
|--------|--------|-------------|
| Physics World | `src/core/PhysicsWorld.ts` | Rapier world init, fixed-timestep loop, gravity, collision events |
| Game Loop | `src/core/GameLoop.ts` | `requestAnimationFrame` orchestrator with accumulator for fixed step |
| Input | `src/core/InputManager.ts` | Keyboard + gamepad mapped to normalized axes (`throttle`, `brake`, `steer`) |
| Camera | `src/core/CameraController.ts` | Third-person chase cam, smooth follow, look-ahead based on velocity |
| Engine | `src/vehicle/Engine.ts` | Torque curve (RPM → Nm), idle, redline, rev limiter, throttle response |
| Transmission | `src/vehicle/Transmission.ts` | Gear ratios, final drive, shift logic (auto/manual), clutch |
| Raycast Vehicle | `src/vehicle/RaycastVehicle.ts` | 4-wheel suspension, tire contact via raycasts, force application |
| Tire Model | `src/vehicle/TireModel.ts` | Simplified Pacejka friction (Phase 2) |
| Map Loader | `src/world/MapLoader.ts` | GLB import, trimesh collider generation, spawn point extraction |
| HUD | `src/ui/HUD.vue` | Speedometer, tachometer, gear indicator, minimap (Phase 3) |
| Vehicle Store | `src/stores/vehicleStore.ts` | Pinia store bridging physics → UI (speed, rpm, gear, position) |

## Infrastructure

### Development

```bash
npm run dev              # Vite dev server with HMR (port 5173)
npm run build            # Production build (dist/)
npm run preview          # Preview production build locally
npm run test             # Vitest unit tests
npm run test:watch       # Vitest in watch mode
npm run lint             # ESLint + Prettier check
npm run lint:fix         # Auto-fix lint issues
npm run typecheck        # vue-tsc type checking
```

### Tech Stack Summary

| Layer | Technology | Version | Notes |
|-------|-----------|---------|-------|
| Framework | Vue 3 | 3.4+ | Composition API + `<script setup>` only |
| 3D Renderer | TresJS | 4.x | `@tresjs/core` + `@tresjs/cientos` utilities |
| Physics | Rapier | latest | `@dimforge/rapier3d-compat` (WASM) |
| State | Pinia | 2.x | Single source of truth for game state |
| Build | Vite | 5.x | With `vite-plugin-wasm` for Rapier |
| Language | TypeScript | 5.x | Strict mode enabled |
| Testing | Vitest | latest | Unit tests for math/physics modules |
| Linting | ESLint + Prettier | latest | Flat config (`eslint.config.js`) |
| 3D Assets | GLB/GLTF | 2.0 | Draco compression (Phase 5) |
| Audio | Howler.js | 2.x | Phase 2 — engine sounds, environment |
| Multiplayer | Colyseus.io | 0.15+ | Phase 4 — WebSocket rooms |
| CSS | UnoCSS / Tailwind | latest | Utility-first for HUD components |

## Key Files (projected)

| File | Purpose |
|------|---------|
| `src/core/PhysicsWorld.ts` | Rapier world initialization, step loop, collision config |
| `src/core/GameLoop.ts` | RAF loop with fixed-timestep accumulator |
| `src/core/InputManager.ts` | Keyboard/gamepad input → normalized axes |
| `src/core/CameraController.ts` | Third-person chase camera |
| `src/vehicle/Engine.ts` | Torque curve simulation, RPM, throttle |
| `src/vehicle/Transmission.ts` | Gear ratios, shift logic, clutch |
| `src/vehicle/RaycastVehicle.ts` | Suspension + tire raycast + force application |
| `src/vehicle/VehicleController.ts` | Orchestrates Engine → Transmission → RaycastVehicle |
| `src/vehicle/VehicleConfig.ts` | Type definitions for vehicle specs (mass, ratios, curves) |
| `src/world/MapLoader.ts` | GLB scene loading + Rapier collider generation |
| `src/stores/vehicleStore.ts` | Pinia store: physics state → UI |
| `src/stores/gameStore.ts` | Pinia store: global game state (paused, settings) |
| `src/ui/HUD.vue` | Main HUD overlay component |
| `src/ui/Speedometer.vue` | Speed gauge component |
| `src/ui/Tachometer.vue` | RPM gauge component |
| `src/App.vue` | Root component — TresJS canvas + UI overlay |
| `src/scenes/DrivingScene.vue` | Main 3D scene composition |
| `public/assets/models/` | GLB vehicle and map models |
| `CONVENTIONS.md` | Code standards and architecture rules |
| `ROADMAP.md` | Phase-by-phase development plan |

