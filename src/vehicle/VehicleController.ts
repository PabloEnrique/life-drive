import RAPIER from '@dimforge/rapier3d-compat';

import type { PhysicsWorld } from '@/core/PhysicsWorld';
import type { InputState } from '@/core/InputManager';
import type { VehicleConfig, VehicleState } from './types';
import { Engine } from './Engine';
import { Transmission } from './Transmission';
import { RaycastVehicle } from './RaycastVehicle';
import { RADS_TO_RPM } from '@/core/constants';

/**
 * Orchestrates the full vehicle simulation pipeline:
 * InputManager → Engine → Transmission → RaycastVehicle → Rapier body.
 */
export class VehicleController {
  private _config: VehicleConfig;
  private _engine: Engine;
  private _transmission: Transmission;
  private _raycastVehicle: RaycastVehicle;
  private _chassisBody: RAPIER.RigidBody;

  constructor(physicsWorld: PhysicsWorld, config: VehicleConfig, spawnPosition: { x: number; y: number; z: number }) {
    this._config = config;

    // Create chassis rigid body
    this._chassisBody = physicsWorld.createDynamicBody(spawnPosition, config.mass);

    // Apply center of mass offset
    this._chassisBody.setAdditionalMassProperties(
      config.mass,
      new RAPIER.Vector3(
        config.centerOfMassOffset.x,
        config.centerOfMassOffset.y,
        config.centerOfMassOffset.z,
      ),
      new RAPIER.Vector3(0, 0, 0), // principal inertia (auto-computed)
      new RAPIER.Quaternion(0, 0, 0, 1),
    );

    // Attach chassis collider (box approximation)
    physicsWorld.createCuboidCollider(this._chassisBody, { x: 0.9, y: 0.5, z: 2.2 });

    // Create sub-systems
    this._engine = new Engine(config.engine);
    this._transmission = new Transmission(config.transmission);
    this._raycastVehicle = new RaycastVehicle(
      physicsWorld,
      this._chassisBody,
      [...config.wheels],
    );
  }

  get engine(): Engine {
    return this._engine;
  }

  get transmission(): Transmission {
    return this._transmission;
  }

  get raycastVehicle(): RaycastVehicle {
    return this._raycastVehicle;
  }

  get chassisBody(): RAPIER.RigidBody {
    return this._chassisBody;
  }

  /**
   * Full update pipeline — call once per fixed physics step.
   */
  update(input: InputState, dt: number): void {
    // 1. Get wheel feedback for RPM coupling
    const wheelAngVel = this._raycastVehicle.getDrivenWheelAngularVelocity();
    const wheelRPM = this._transmission.getEngineRPMFromWheelSpeed(wheelAngVel);

    // Couple engine RPM to wheel speed (simple clutch model)
    if (this._transmission.currentGear !== 0 && !this._transmission.isShifting) {
      const currentRPM = this._engine.currentRPM;
      // Blend engine RPM toward wheel-derived RPM
      const coupledRPM = currentRPM + (wheelRPM - currentRPM) * 0.3;
      this._engine.setRPM(Math.max(coupledRPM, this._engine.config.idleRPM));
    }

    // 2. Update engine
    const loadTorque = Math.abs(wheelAngVel) * 0.5; // Simplified drivetrain resistance
    this._engine.update(input.throttle, loadTorque, dt);

    // 3. Update transmission (auto-shift)
    const speed = this._getForwardSpeed();
    this._transmission.update(this._engine.currentRPM, speed, dt);

    // Handle manual shift inputs
    if (input.shiftUp) this._transmission.shiftUp();
    if (input.shiftDown) this._transmission.shiftDown();

    // 4. Calculate wheel torque
    const engineTorque = this._engine.getTorqueAtCurrentRPM();
    const wheelTorque = this._transmission.getOutputTorque(engineTorque);

    // 5. Steering
    const steerAngle = input.steer * this._config.maxSteerAngle;

    // 6. Braking
    const brakeTorque = input.brake * this._config.brakeTorque +
      input.handbrake * this._config.brakeTorque * 0.7;

    // 7. Apply to raycast vehicle
    this._raycastVehicle.update(steerAngle, wheelTorque, brakeTorque, dt);
  }

  /**
   * Extract current vehicle state for the Pinia store / HUD.
   */
  getState(): VehicleState {
    const pos = this._chassisBody.translation();
    const rot = this._chassisBody.rotation();

    return {
      speed: this._getForwardSpeed(),
      rpm: this._engine.currentRPM,
      gear: this._transmission.currentGear,
      position: { x: pos.x, y: pos.y, z: pos.z },
      rotation: { x: rot.x, y: rot.y, z: rot.z, w: rot.w },
    };
  }

  /** Get forward speed in m/s (positive = forward) */
  private _getForwardSpeed(): number {
    const vel = this._chassisBody.linvel();
    const rot = this._chassisBody.rotation();

    // Forward vector in world space (local Z)
    const fw = this._rotateVector(rot, 0, 0, 1);

    // Dot product of velocity and forward direction
    return vel.x * fw.x + vel.y * fw.y + vel.z * fw.z;
  }

  private _rotateVector(
    q: { x: number; y: number; z: number; w: number },
    vx: number,
    vy: number,
    vz: number,
  ): { x: number; y: number; z: number } {
    const ix = q.w * vx + q.y * vz - q.z * vy;
    const iy = q.w * vy + q.z * vx - q.x * vz;
    const iz = q.w * vz + q.x * vy - q.y * vx;
    const iw = -q.x * vx - q.y * vy - q.z * vz;

    return {
      x: ix * q.w + iw * -q.x + iy * -q.z - iz * -q.y,
      y: iy * q.w + iw * -q.y + iz * -q.x - ix * -q.z,
      z: iz * q.w + iw * -q.z + ix * -q.y - iy * -q.x,
    };
  }
}

