import type { EngineConfig, EngineCurvePoint } from './types';
import { evaluateCurve } from '@/utils/interpolation';
import { clamp } from '@/utils/math';
import { RADS_TO_RPM, RPM_TO_RADS } from '@/core/constants';
import type { CurvePoint } from '@/utils/interpolation';

/**
 * Simulates a combustion engine with torque curve, RPM tracking,
 * rev limiter, idle hold, and flywheel inertia.
 */
export class Engine {
  private _config: EngineConfig;
  private _currentRPM: number;
  private _effectiveThrottle = 0;
  private _revLimiterActive = false;

  // Pre-built curve for interpolation utility
  private _curve: CurvePoint[];

  constructor(config: EngineConfig) {
    this._config = config;
    this._currentRPM = config.idleRPM;
    this._curve = config.torqueCurve.map((p) => ({ x: p.rpm, y: p.torque }));
  }

  /** Current engine RPM (display units) */
  get currentRPM(): number {
    return this._currentRPM;
  }

  /** Current engine angular velocity in rad/s */
  get angularVelocity(): number {
    return this._currentRPM * RPM_TO_RADS;
  }

  get config(): EngineConfig {
    return this._config;
  }

  get isRevLimiterActive(): boolean {
    return this._revLimiterActive;
  }

  /** Set RPM directly (e.g., from transmission coupling) */
  setRPM(rpm: number): void {
    this._currentRPM = clamp(rpm, 0, this._config.revLimiterRPM);

    // Activate rev limiter if at ceiling
    if (this._currentRPM >= this._config.revLimiterRPM) {
      this._revLimiterActive = true;
    } else if (this._currentRPM < this._config.redlineRPM) {
      this._revLimiterActive = false;
    }
  }

  /** Get torque output at the current RPM (before throttle scaling) */
  getMaxTorqueAtCurrentRPM(): number {
    return evaluateCurve(this._curve, this._currentRPM);
  }

  /** Get torque output at the current RPM scaled by effective throttle */
  getTorqueAtCurrentRPM(): number {
    if (this._revLimiterActive) return 0;
    return this.getMaxTorqueAtCurrentRPM() * this._effectiveThrottle;
  }

  /**
   * Main update — call once per fixed timestep.
   * @param throttleInput - Raw throttle input [0, 1]
   * @param loadTorque    - Resistive torque from drivetrain (Nm, positive value)
   * @param dt            - Fixed timestep in seconds
   */
  update(throttleInput: number, loadTorque: number, dt: number): void {
    // Smooth throttle response
    const targetThrottle = clamp(throttleInput, 0, 1);
    const responseRate = this._config.throttleResponse * dt;
    this._effectiveThrottle += (targetThrottle - this._effectiveThrottle) * Math.min(responseRate, 1);

    // Rev limiter — cut fuel above threshold, re-enable below redline
    if (this._currentRPM >= this._config.revLimiterRPM) {
      this._revLimiterActive = true;
    } else if (this._currentRPM < this._config.redlineRPM) {
      this._revLimiterActive = false;
    }

    // Net torque on the flywheel
    const engineTorque = this.getTorqueAtCurrentRPM();
    const netTorque = engineTorque - loadTorque;

    // Angular acceleration: α = τ / I
    const angularAccel = netTorque / this._config.inertia;
    const rpmDelta = angularAccel * RADS_TO_RPM * dt;

    this._currentRPM += rpmDelta;

    // Clamp: never below idle (engine won't stall in this model), never above rev limiter
    this._currentRPM = clamp(
      this._currentRPM,
      this._config.idleRPM,
      this._config.revLimiterRPM,
    );
  }
}

