# ROADMAP.md — Open-World Velocity

> **Status tracking**: Update the checkbox for each task as it's completed.  
> **Rule**: Do NOT start a new phase until the current phase is fully validated.

---

## Phase 1 — Core Engine & Realistic Foundations

**Goal**: A drivable vehicle on a loaded GLB track with realistic engine/transmission simulation, basic HUD, and a stable fixed-timestep physics loop.

**Acceptance Criteria**:
- Vehicle accelerates, brakes, and steers on a flat test track.
- Engine RPM responds to throttle with a realistic torque curve.
- Automatic transmission shifts gears based on RPM thresholds.
- HUD displays speed (km/h), RPM, and current gear in real time.
- Physics runs at fixed 60 Hz, rendering is decoupled and interpolated.
- Map loaded from a `.glb` file with trimesh collision.

### Tasks

#### 1.1 — Project Scaffold
- [ ] Initialize Vite + Vue 3 + TypeScript project
- [ ] Install core dependencies: `@tresjs/core`, `@tresjs/cientos`, `@dimforge/rapier3d-compat`, `pinia`, `vite-plugin-wasm`, `vite-plugin-top-level-await`
- [ ] Install dev dependencies: `vitest`, `vue-tsc`, `eslint`, `prettier`, `@typescript-eslint/parser`, `unocss`
- [ ] Configure `tsconfig.json` with strict mode and `@/` path alias
- [ ] Configure `vite.config.ts` with WASM plugins and alias
- [ ] Configure ESLint flat config + Prettier
- [ ] Set up `index.html` entry point
- [ ] Create `.gitignore`
- [ ] Create directory structure: `src/core/`, `src/vehicle/`, `src/world/`, `src/stores/`, `src/ui/`, `src/scenes/`, `src/composables/`, `src/utils/`, `tests/`

#### 1.2 — Constants & Math Utilities
- [ ] `src/core/constants.ts` — `FIXED_DT`, `MAX_SUBSTEPS`, `GRAVITY`, `MS_TO_KMH`, `RPM_TO_RADS`, collision layer bitmasks
- [ ] `src/utils/math.ts` — `lerp()`, `clamp()`, `remap()`, `inverseLerp()`
- [ ] `src/utils/interpolation.ts` — `lerpCurve()` for torque curve lookup
- [ ] `tests/utils/math.test.ts` — Unit tests for all math utilities

#### 1.3 — Physics World
- [ ] `src/core/PhysicsWorld.ts` — `init()` (await RAPIER), `step()`, `createRigidBody()`, `createCollider()`, `destroy()`
- [ ] Gravity set to -9.81 m/s²
- [ ] Collision event pipeline (contact pairs)
- [ ] `tests/core/PhysicsWorld.test.ts` — Init, step, body creation

#### 1.4 — Game Loop
- [ ] `src/core/GameLoop.ts` — RAF loop with fixed-timestep accumulator
- [ ] Accumulator pattern with `MAX_SUBSTEPS` safety
- [ ] Interpolation alpha calculation for renderer
- [ ] `start()`, `stop()`, `onFixedUpdate` callback registration, `onRender` callback registration
- [ ] `tests/core/GameLoop.test.ts` — Accumulator logic, substep capping

#### 1.5 — Input Manager
- [ ] `src/core/InputManager.ts` — Keyboard listener (WASD + arrows)
- [ ] Normalized axes: `throttle` [0,1], `brake` [0,1], `steer` [-1,1], `handbrake` [0,1]
- [ ] `poll()` method samples current state (no events inside physics loop)
- [ ] Gamepad API support (dual analog sticks + triggers)
- [ ] `src/stores/inputStore.ts` — Reactive input state for debug HUD

#### 1.6 — Vehicle Types & Config
- [ ] `src/vehicle/types.ts` — `VehicleConfig`, `EngineConfig`, `TransmissionConfig`, `WheelConfig`, `EngineCurvePoint`
- [ ] Default sedan config: mass 1400 kg, 6-speed, peak 320 Nm @ 5500 RPM
- [ ] All values in SI units with JSDoc comments

#### 1.7 — Engine Simulation
- [ ] `src/vehicle/Engine.ts` — Class with torque curve lookup, RPM tracking, throttle response
- [ ] `getTorqueAtCurrentRPM()` with linear interpolation between curve points
- [ ] Rev limiter: cut fuel above `revLimiterRPM`
- [ ] Idle RPM hold: minimum RPM when throttle = 0
- [ ] Engine inertia: RPM change rate proportional to net torque / flywheel inertia
- [ ] `update(throttle, loadTorque, dt)` — Main update method
- [ ] `tests/vehicle/Engine.test.ts` — Torque lookup, rev limiter, idle clamp

#### 1.8 — Transmission
- [ ] `src/vehicle/Transmission.ts` — Gear ratios array, final drive ratio, reverse gear
- [ ] `getOutputTorque(engineTorque)` — engineTorque × currentGearRatio × finalDriveRatio × efficiency
- [ ] `getEngineRPMFromWheelSpeed(wheelAngularVelocity)` — back-calculate for RPM coupling
- [ ] Auto-shift logic: shift up at `shiftUpRPM`, shift down at `shiftDownRPM`
- [ ] Shift delay timer (200ms lockout between shifts)
- [ ] Neutral and reverse gear support
- [ ] `tests/vehicle/Transmission.test.ts` — Gear output, shift triggers, edge cases

#### 1.9 — Raycast Vehicle
- [ ] `src/vehicle/RaycastVehicle.ts` — 4-wheel configuration with suspension
- [ ] Per-wheel: suspension mount point (local offset), rest length, spring stiffness, damper coefficient
- [ ] `castRays()` — Rapier raycast downward from each wheel mount, detect ground contact
- [ ] `calculateSuspensionForce(compression, velocity)` — Hooke's law + damping
- [ ] `applyDriveForce(wheelTorque, wheelIndex)` — Longitudinal force at contact point
- [ ] `applySteerAngle(angle)` — Rotate front wheel force direction
- [ ] `applyBrakeForce(force)` — Opposing-velocity force at all wheels
- [ ] Simple lateral friction (constant coefficient) — Pacejka deferred to Phase 2
- [ ] All forces applied to chassis rigid body via `addForceAtPoint()`
- [ ] `tests/vehicle/RaycastVehicle.test.ts` — Suspension math, force direction

#### 1.10 — Vehicle Controller
- [ ] `src/vehicle/VehicleController.ts` — Orchestrator class
- [ ] Pipeline: `InputManager` → `Engine` → `Transmission` → `RaycastVehicle`
- [ ] `update(input, dt)` — Single entry point called from `GameLoop.onFixedUpdate`
- [ ] Extracts state (speed, RPM, gear, position, rotation) for store

#### 1.11 — Map Loader
- [ ] `src/world/MapLoader.ts` — Load `.glb` file via Three.js `GLTFLoader`
- [ ] Extract visible meshes → Three.js scene
- [ ] Generate Rapier `trimesh` collider from geometry vertices/indices
- [ ] Find `spawn_point` node → return spawn position/rotation
- [ ] Handle loading errors with user-facing message
- [ ] Create a simple procedural test track (flat plane with boundaries) as fallback

#### 1.12 — Camera Controller
- [ ] `src/core/CameraController.ts` — Third-person chase camera
- [ ] Smooth follow: lerp position behind vehicle based on velocity direction
- [ ] Look-at target: slightly ahead of vehicle center
- [ ] Configurable: distance, height, damping, FOV
- [ ] Uses interpolated transform (alpha) for smooth rendering

#### 1.13 — Pinia Stores
- [ ] `src/stores/vehicleStore.ts` — speed, rpm, gear, position, rotation + display getters
- [ ] `src/stores/gameStore.ts` — paused, loading, debugMode, currentScene
- [ ] `src/stores/inputStore.ts` — throttle, brake, steer, handbrake (for debug overlay)

#### 1.14 — Vue Composables
- [ ] `src/composables/usePhysics.ts` — Init PhysicsWorld, provide to scene, cleanup on unmount
- [ ] `src/composables/useGameLoop.ts` — Start/stop game loop, register update callbacks
- [ ] `src/composables/useInput.ts` — Init InputManager, auto-cleanup listeners

#### 1.15 — Basic HUD
- [ ] `src/ui/HUD.vue` — Overlay container (fixed position, pointer-events: none)
- [ ] `src/ui/Speedometer.vue` — Digital speed display (km/h)
- [ ] `src/ui/Tachometer.vue` — RPM bar with redline marker
- [ ] `src/ui/GearIndicator.vue` — Current gear (R, N, 1–6)
- [ ] `src/ui/LoadingScreen.vue` — Loading progress + error state

#### 1.16 — Scene Composition
- [ ] `src/scenes/DrivingScene.vue` — TresCanvas with camera, lights, map, vehicle mesh
- [ ] `src/App.vue` — Root component: DrivingScene + HUD overlay + LoadingScreen
- [ ] `src/main.ts` — createApp, install Pinia

#### 1.17 — Integration & Validation
- [ ] Vehicle drives on test track with visible acceleration and braking
- [ ] Gear shifts are visible on HUD and feel natural
- [ ] RPM gauge responds smoothly to throttle
- [ ] Camera follows vehicle smoothly during turns
- [ ] No physics explosions or NaN states
- [ ] Physics step consistently under 4ms
- [ ] `npm run test` — all pass
- [ ] `npm run typecheck` — no errors
- [ ] `npm run lint` — no errors

---

## Phase 2 — Advanced Dynamics & VFX *(not started)*

**Goal**: Realistic tire friction model, drift mechanics, aerodynamics, particle effects, tire marks, and dynamic engine audio.

### Planned Tasks
- [ ] `src/vehicle/TireModel.ts` — Simplified Pacejka (Magic Formula) for longitudinal + lateral grip
- [ ] Slip angle and slip ratio calculation per wheel
- [ ] Combined slip model (friction circle / ellipse)
- [ ] `src/vehicle/Aerodynamics.ts` — Drag force (Cd × A × 0.5 × ρ × v²) + downforce
- [ ] Drift detection system (lateral slip threshold → drift state)
- [ ] Counter-steer assist (configurable)
- [ ] `src/vfx/ParticleEmitter.ts` — Tire smoke on high slip, dust on dirt surfaces
- [ ] `src/vfx/TireMarkRenderer.ts` — Persistent skid marks on ground (decal/mesh strips)
- [ ] `src/vfx/PostProcessing.ts` — Bloom for headlights, motion blur at speed
- [ ] `src/audio/EngineAudio.ts` — Howler.js multi-layer engine sound, RPM-based pitch
- [ ] Skid audio, wind noise at speed
- [ ] Surface-dependent tire audio (asphalt vs. gravel)

---

## Phase 3 — World Interaction & Gameplay UI *(not started)*

**Goal**: Dynamic environment, traffic system, full HUD with telemetry, day/night cycle, and collision response.

### Planned Tasks
- [ ] `src/world/ChunkManager.ts` — Dynamic map chunk loading/unloading based on player position
- [ ] `src/world/TrafficSystem.ts` — AI vehicles on predefined paths with basic avoidance
- [ ] `src/world/DayNightCycle.ts` — Sun position + ambient/directional light animation cycle
- [ ] Vehicle headlights (point/spot lights tied to vehicle, auto-on at night)
- [ ] `src/ui/Minimap.vue` — Overhead 2D minimap with player position and road overlay
- [ ] `src/ui/TelemetryPanel.vue` — Debug: tire forces, suspension travel, G-force, physics step time
- [ ] `src/ui/PauseMenu.vue` — Pause state, settings (audio, controls, graphics quality)
- [ ] Collision damage model (visual body deformation + handling degradation)
- [ ] Respawn/reset system

---

## Phase 4 — Multiplayer & Networking *(not started)*

**Goal**: Real-time multiplayer with Colyseus.io, client-side prediction, smooth interpolation, and lobby system.

### Planned Tasks
- [ ] Colyseus server project setup (Node.js, separate `server/` directory)
- [ ] `src/network/NetworkManager.ts` — Colyseus client connection, room join/leave
- [ ] Room schema: vehicle position, rotation, velocity, input state per player
- [ ] `src/network/ClientPrediction.ts` — Apply local input immediately, reconcile with server state
- [ ] `src/network/EntityInterpolation.ts` — Smooth rendering of remote players between server ticks
- [ ] `src/ui/LobbyUI.vue` — Room browser, create/join room, player list
- [ ] Server-authoritative position validation (anti-cheat basics)
- [ ] Latency compensation: input delay display, adaptive send rate

---

## Phase 5 — Polish, Garage & Deployment *(not started)*

**Goal**: Vehicle customization, asset optimization, CI/CD pipeline, and production deployment.

### Planned Tasks
- [ ] `src/scenes/GarageScene.vue` — 3D vehicle viewer with orbit camera
- [ ] `src/ui/VehicleCustomizer.vue` — Paint color, wheel selection, decals
- [ ] Draco compression for all GLB models
- [ ] KTX2 texture compression pipeline
- [ ] Asset loading with progress indicator and lazy chunk loading
- [ ] GitHub Actions CI: lint, typecheck, test, build
- [ ] Deployment config (Vercel / Netlify / Cloudflare Pages)
- [ ] README.md with setup instructions, screenshots, architecture overview
- [ ] Performance audit: Lighthouse, WebPageTest, physics profiling report

