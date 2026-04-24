import { damp } from '@/utils/math';
import type * as THREE from 'three';

export interface CameraConfig {
  /** Distance behind the vehicle */
  distance: number;
  /** Height above the vehicle */
  height: number;
  /** Damping factor (higher = snappier) */
  followDamping: number;
  /** Look-ahead distance based on speed */
  lookAheadFactor: number;
}

const DEFAULT_CAMERA_CONFIG: CameraConfig = {
  distance: 8,
  height: 3.5,
  followDamping: 5,
  lookAheadFactor: 0.3,
};

/**
 * Third-person chase camera that smoothly follows the vehicle.
 * Keeps its own position state and interpolates toward the target.
 */
export class CameraController {
  private _config: CameraConfig;
  private _posX = 0;
  private _posY = 5;
  private _posZ = -10;
  private _lookX = 0;
  private _lookY = 0;
  private _lookZ = 0;

  constructor(config: Partial<CameraConfig> = {}) {
    this._config = { ...DEFAULT_CAMERA_CONFIG, ...config };
  }

  /**
   * Update camera position based on vehicle state.
   * @param target    - Vehicle world position
   * @param forward   - Vehicle forward direction (unit vector)
   * @param speed     - Vehicle forward speed in m/s
   * @param dt        - Delta time (use fixed dt or frame dt depending on context)
   */
  update(
    target: { x: number; y: number; z: number },
    forward: { x: number; y: number; z: number },
    speed: number,
    dt: number,
  ): void {
    // Desired camera position: behind and above the vehicle
    const desiredX = target.x - forward.x * this._config.distance;
    const desiredY = target.y + this._config.height;
    const desiredZ = target.z - forward.z * this._config.distance;

    // Smooth follow
    this._posX = damp(this._posX, desiredX, this._config.followDamping, dt);
    this._posY = damp(this._posY, desiredY, this._config.followDamping, dt);
    this._posZ = damp(this._posZ, desiredZ, this._config.followDamping, dt);

    // Look-at target: slightly ahead of the vehicle
    const lookAhead = Math.abs(speed) * this._config.lookAheadFactor;
    this._lookX = target.x + forward.x * lookAhead;
    this._lookY = target.y + 1.0;
    this._lookZ = target.z + forward.z * lookAhead;
  }

  /** Apply the computed position and lookAt to a Three.js camera */
  applyToCamera(camera: THREE.PerspectiveCamera): void {
    camera.position.set(this._posX, this._posY, this._posZ);
    camera.lookAt(this._lookX, this._lookY, this._lookZ);
  }

  get position(): { x: number; y: number; z: number } {
    return { x: this._posX, y: this._posY, z: this._posZ };
  }

  get lookAt(): { x: number; y: number; z: number } {
    return { x: this._lookX, y: this._lookY, z: this._lookZ };
  }
}

