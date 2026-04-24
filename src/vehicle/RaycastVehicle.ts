import RAPIER from '@dimforge/rapier3d-compat';

import type { PhysicsWorld } from '@/core/PhysicsWorld';
import type { WheelConfig } from './types';
import { clamp } from '@/utils/math';

/** Runtime state for a single wheel */
interface WheelState {
  config: WheelConfig;
  /** Is the wheel currently touching the ground? */
  inContact: boolean;
  /** Suspension compression ratio [0 = fully extended, 1 = fully compressed] */
  compression: number;
  /** World-space contact point */
  contactPoint: { x: number; y: number; z: number };
  /** World-space ground normal at contact */
  contactNormal: { x: number; y: number; z: number };
  /** Previous suspension length for damper velocity calculation */
  prevSuspensionLength: number;
  /** Current suspension length */
  suspensionLength: number;
  /** Wheel spin angular velocity in rad/s */
  angularVelocity: number;
}

// Pre-allocated vectors to avoid GC in physics loop
const _rayOrigin = { x: 0, y: 0, z: 0 };
const _rayDir = { x: 0, y: -1, z: 0 };
const _forceVec = { x: 0, y: 0, z: 0 };
const _pointVec = { x: 0, y: 0, z: 0 };

/**
 * 4-wheel raycast vehicle built on top of a Rapier rigid body.
 * Performs suspension raycasts, calculates spring/damper forces,
 * and applies drive/brake/lateral forces at contact points.
 */
export class RaycastVehicle {
  private _physicsWorld: PhysicsWorld;
  private _chassisBody: RAPIER.RigidBody;
  private _wheels: WheelState[];

  /** Friction coefficient for simplified tire model (Phase 1) */
  private _lateralFriction = 0.8;
  private _longitudinalFriction = 1.0;

  constructor(
    physicsWorld: PhysicsWorld,
    chassisBody: RAPIER.RigidBody,
    wheelConfigs: WheelConfig[],
  ) {
    this._physicsWorld = physicsWorld;
    this._chassisBody = chassisBody;
    this._wheels = wheelConfigs.map((config) => ({
      config,
      inContact: false,
      compression: 0,
      contactPoint: { x: 0, y: 0, z: 0 },
      contactNormal: { x: 0, y: 1, z: 0 },
      prevSuspensionLength: config.suspensionRestLength,
      suspensionLength: config.suspensionRestLength,
      angularVelocity: 0,
    }));
  }

  get chassisBody(): RAPIER.RigidBody {
    return this._chassisBody;
  }

  get wheels(): readonly WheelState[] {
    return this._wheels;
  }

  /** Average angular velocity of driven wheels (for RPM coupling) */
  getDrivenWheelAngularVelocity(): number {
    let sum = 0;
    let count = 0;
    for (const w of this._wheels) {
      if (w.config.isDriven) {
        sum += w.angularVelocity;
        count++;
      }
    }
    return count > 0 ? sum / count : 0;
  }

  /**
   * Main update — cast rays, compute suspension, apply forces.
   * Call once per fixed physics step, BEFORE world.step().
   */
  update(
    steerAngle: number,
    driveTorque: number,
    brakeTorque: number,
    dt: number,
  ): void {
    const chassisPos = this._chassisBody.translation();
    const chassisRot = this._chassisBody.rotation();

    for (let i = 0; i < this._wheels.length; i++) {
      const wheel = this._wheels[i]!;
      const cfg = wheel.config;

      // Transform wheel mount offset from local to world space
      const worldOffset = this._rotateVector(
        chassisRot,
        cfg.offset.x,
        cfg.offset.y,
        cfg.offset.z,
      );

      // Ray origin = chassis position + wheel offset
      _rayOrigin.x = chassisPos.x + worldOffset.x;
      _rayOrigin.y = chassisPos.y + worldOffset.y;
      _rayOrigin.z = chassisPos.z + worldOffset.z;

      // Ray direction = chassis down vector
      const downDir = this._rotateVector(chassisRot, 0, -1, 0);
      _rayDir.x = downDir.x;
      _rayDir.y = downDir.y;
      _rayDir.z = downDir.z;

      const maxRayLength = cfg.suspensionRestLength + cfg.maxTravel + cfg.radius;

      // Cast ray
      const hit = this._physicsWorld.castRay(
        _rayOrigin,
        _rayDir,
        maxRayLength,
        this._chassisBody,
      );

      if (hit.hit) {
        const hitDistance = hit.toi;
        wheel.suspensionLength = hitDistance - cfg.radius;
        wheel.suspensionLength = clamp(
          wheel.suspensionLength,
          cfg.suspensionRestLength - cfg.maxTravel,
          cfg.suspensionRestLength + cfg.maxTravel,
        );
        wheel.inContact = wheel.suspensionLength <= cfg.suspensionRestLength + cfg.maxTravel;
        wheel.compression = 1 - wheel.suspensionLength / (cfg.suspensionRestLength + cfg.maxTravel);
        wheel.contactNormal = hit.normal;

        // Contact point = ray origin + ray direction × hitDistance
        wheel.contactPoint.x = _rayOrigin.x + _rayDir.x * hitDistance;
        wheel.contactPoint.y = _rayOrigin.y + _rayDir.y * hitDistance;
        wheel.contactPoint.z = _rayOrigin.z + _rayDir.z * hitDistance;
      } else {
        wheel.inContact = false;
        wheel.suspensionLength = cfg.suspensionRestLength + cfg.maxTravel;
        wheel.compression = 0;
      }

      if (!wheel.inContact) {
        wheel.prevSuspensionLength = wheel.suspensionLength;
        continue;
      }

      // ── Suspension force (spring + damper) ──
      const springDeflection = cfg.suspensionRestLength - wheel.suspensionLength;
      const springForce = cfg.springStiffness * springDeflection;

      const suspVelocity = (wheel.prevSuspensionLength - wheel.suspensionLength) / dt;
      const damperCoeff = suspVelocity > 0 ? cfg.damperCompression : cfg.damperRebound;
      const damperForce = damperCoeff * suspVelocity;

      const totalSuspForce = Math.max(0, springForce + damperForce);

      // Apply suspension force along chassis up vector
      const upDir = this._rotateVector(chassisRot, 0, 1, 0);
      _forceVec.x = upDir.x * totalSuspForce;
      _forceVec.y = upDir.y * totalSuspForce;
      _forceVec.z = upDir.z * totalSuspForce;

      _pointVec.x = wheel.contactPoint.x;
      _pointVec.y = wheel.contactPoint.y;
      _pointVec.z = wheel.contactPoint.z;

      this._chassisBody.addForceAtPoint(
        new RAPIER.Vector3(_forceVec.x, _forceVec.y, _forceVec.z),
        new RAPIER.Vector3(_pointVec.x, _pointVec.y, _pointVec.z),
        true,
      );

      // ── Forward direction (with steering) ──
      let forwardDir = this._rotateVector(chassisRot, 0, 0, 1);
      if (cfg.isSteered) {
        forwardDir = this._rotateVectorYaw(forwardDir, steerAngle);
      }

      // ── Lateral direction ──
      const lateralDir = {
        x: upDir.y * forwardDir.z - upDir.z * forwardDir.y,
        y: upDir.z * forwardDir.x - upDir.x * forwardDir.z,
        z: upDir.x * forwardDir.y - upDir.y * forwardDir.x,
      };

      // Get chassis velocity at contact point
      const vel = this._chassisBody.velocityAtPoint(
        new RAPIER.Vector3(_pointVec.x, _pointVec.y, _pointVec.z),
      );

      // Project velocity onto forward and lateral
      const forwardVel = vel.x * forwardDir.x + vel.y * forwardDir.y + vel.z * forwardDir.z;
      const lateralVel = vel.x * lateralDir.x + vel.y * lateralDir.y + vel.z * lateralDir.z;

      // ── Longitudinal force (drive + brake) ──
      let longForce = 0;

      if (cfg.isDriven && Math.abs(driveTorque) > 0.01) {
        longForce = driveTorque / cfg.radius;
      }

      // Brake force opposes forward velocity
      if (brakeTorque > 0) {
        const brakeForce = (brakeTorque / cfg.radius) * Math.sign(-forwardVel);
        // Don't let brake reverse the wheel
        if (Math.abs(forwardVel) > 0.5) {
          longForce += brakeForce;
        } else {
          longForce -= forwardVel * 10; // Gentle stop damping
        }
      }

      // Clamp longitudinal force by friction
      const maxLongForce = totalSuspForce * this._longitudinalFriction;
      longForce = clamp(longForce, -maxLongForce, maxLongForce);

      // Apply longitudinal force
      _forceVec.x = forwardDir.x * longForce;
      _forceVec.y = forwardDir.y * longForce;
      _forceVec.z = forwardDir.z * longForce;

      this._chassisBody.addForceAtPoint(
        new RAPIER.Vector3(_forceVec.x, _forceVec.y, _forceVec.z),
        new RAPIER.Vector3(_pointVec.x, _pointVec.y, _pointVec.z),
        true,
      );

      // ── Lateral friction (opposes side-slip) ──
      const maxLatForce = totalSuspForce * this._lateralFriction;
      let latForce = -lateralVel * maxLatForce * 2; // proportional counter-force
      latForce = clamp(latForce, -maxLatForce, maxLatForce);

      _forceVec.x = lateralDir.x * latForce;
      _forceVec.y = lateralDir.y * latForce;
      _forceVec.z = lateralDir.z * latForce;

      this._chassisBody.addForceAtPoint(
        new RAPIER.Vector3(_forceVec.x, _forceVec.y, _forceVec.z),
        new RAPIER.Vector3(_pointVec.x, _pointVec.y, _pointVec.z),
        true,
      );

      // ── Update wheel spin ──
      wheel.angularVelocity = forwardVel / cfg.radius;

      // Save for next frame damper calculation
      wheel.prevSuspensionLength = wheel.suspensionLength;
    }
  }

  /** Rotate a vector by a quaternion */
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

  /** Rotate a direction vector around Y axis by angle (radians) */
  private _rotateVectorYaw(
    dir: { x: number; y: number; z: number },
    angle: number,
  ): { x: number; y: number; z: number } {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      x: dir.x * cos + dir.z * sin,
      y: dir.y,
      z: -dir.x * sin + dir.z * cos,
    };
  }
}

