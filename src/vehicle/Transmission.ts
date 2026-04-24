import type { TransmissionConfig } from './types';
import { clamp } from '@/utils/math';

export enum GearState {
  REVERSE = -1,
  NEUTRAL = 0,
  // Positive integers = forward gears (1-indexed for display)
}

/**
 * Simulates a gearbox with automatic or manual shifting.
 * Converts engine torque → wheel torque via gear ratio × final drive.
 */
export class Transmission {
  private _config: TransmissionConfig;
  private _currentGear = 1; // 1-indexed forward gear; 0 = neutral, -1 = reverse
  private _shiftTimer = 0;  // Countdown lockout after a shift

  constructor(config: TransmissionConfig) {
    this._config = config;
  }

  get config(): TransmissionConfig {
    return this._config;
  }

  /** Current gear: -1=R, 0=N, 1..n=forward */
  get currentGear(): number {
    return this._currentGear;
  }

  /** Whether a shift is currently in progress (lockout active) */
  get isShifting(): boolean {
    return this._shiftTimer > 0;
  }

  /** Number of forward gears available */
  get gearCount(): number {
    return this._config.gearRatios.length;
  }

  /** Get the current gear ratio (returns 0 during neutral) */
  getCurrentGearRatio(): number {
    if (this._currentGear === 0) return 0;
    if (this._currentGear === -1) return this._config.reverseGearRatio;

    const index = this._currentGear - 1;
    return this._config.gearRatios[index] ?? 0;
  }

  /** Combined ratio: gear × final drive */
  getTotalRatio(): number {
    return this.getCurrentGearRatio() * this._config.finalDriveRatio;
  }

  /**
   * Convert engine torque to wheel torque.
   * wheelTorque = engineTorque × gearRatio × finalDrive × efficiency
   */
  getOutputTorque(engineTorque: number): number {
    const totalRatio = this.getTotalRatio();
    return engineTorque * totalRatio * this._config.efficiency;
  }

  /**
   * Back-calculate engine RPM from wheel angular velocity.
   * engineRPM = wheelAngVel × totalRatio × (60 / 2π)
   */
  getEngineRPMFromWheelSpeed(wheelAngularVelocity: number): number {
    const totalRatio = this.getTotalRatio();
    if (Math.abs(totalRatio) < 1e-6) return 0;
    const engineAngVel = Math.abs(wheelAngularVelocity * totalRatio);
    return engineAngVel * (60 / (2 * Math.PI));
  }

  /** Manually shift up */
  shiftUp(): void {
    if (this._shiftTimer > 0) return;
    if (this._currentGear < this.gearCount) {
      this._currentGear++;
      this._shiftTimer = this._config.shiftTime;
    }
  }

  /** Manually shift down */
  shiftDown(): void {
    if (this._shiftTimer > 0) return;
    if (this._currentGear > -1) {
      this._currentGear--;
      this._shiftTimer = this._config.shiftTime;
    }
  }

  /** Set gear directly */
  setGear(gear: number): void {
    this._currentGear = clamp(gear, -1, this.gearCount);
  }

  /**
   * Update per fixed step — handles shift timer and auto-shifting.
   * @param engineRPM    - Current engine RPM
   * @param vehicleSpeed - Current forward speed in m/s (positive = forward)
   * @param dt           - Fixed delta time
   */
  update(engineRPM: number, vehicleSpeed: number, dt: number): void {
    // Tick shift lockout timer
    if (this._shiftTimer > 0) {
      this._shiftTimer = Math.max(0, this._shiftTimer - dt);
    }

    // Auto-shift only in forward gears
    if (this._currentGear <= 0 || this._shiftTimer > 0) return;

    // Shift up
    if (engineRPM > this._config.shiftUpRPM && this._currentGear < this.gearCount) {
      this._currentGear++;
      this._shiftTimer = this._config.shiftTime;
    }
    // Shift down
    else if (
      engineRPM < this._config.shiftDownRPM &&
      this._currentGear > 1
    ) {
      this._currentGear--;
      this._shiftTimer = this._config.shiftTime;
    }
  }
}

