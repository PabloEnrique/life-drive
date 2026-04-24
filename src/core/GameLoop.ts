import { FIXED_DT, MAX_SUBSTEPS, MAX_FRAME_TIME } from '@/core/constants';

export type FixedUpdateCallback = (dt: number) => void;
export type RenderCallback = (alpha: number) => void;

/**
 * Main game loop using requestAnimationFrame.
 * Runs physics at a fixed 60 Hz timestep, render at display refresh rate.
 */
export class GameLoop {
  private _running = false;
  private _rafId = 0;
  private _lastTimestamp = 0;
  private _accumulator = 0;
  private _stepCount = 0;

  private _fixedUpdateCallbacks: FixedUpdateCallback[] = [];
  private _renderCallbacks: RenderCallback[] = [];

  /** Total number of physics steps executed since start */
  get stepCount(): number {
    return this._stepCount;
  }

  get running(): boolean {
    return this._running;
  }

  /** Register a callback to be called each fixed physics step */
  onFixedUpdate(callback: FixedUpdateCallback): void {
    this._fixedUpdateCallbacks.push(callback);
  }

  /** Register a callback to be called each render frame with interpolation alpha */
  onRender(callback: RenderCallback): void {
    this._renderCallbacks.push(callback);
  }

  /** Start the game loop */
  start(): void {
    if (this._running) return;
    this._running = true;
    this._lastTimestamp = performance.now();
    this._accumulator = 0;
    this._rafId = requestAnimationFrame((t) => this._loop(t));
  }

  /** Stop the game loop */
  stop(): void {
    this._running = false;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = 0;
    }
  }

  /** Remove all registered callbacks */
  clear(): void {
    this._fixedUpdateCallbacks = [];
    this._renderCallbacks = [];
  }

  private _loop(timestamp: number): void {
    if (!this._running) return;

    const frameTime = Math.min((timestamp - this._lastTimestamp) / 1000, MAX_FRAME_TIME);
    this._lastTimestamp = timestamp;
    this._accumulator += frameTime;

    let substeps = MAX_SUBSTEPS;

    while (this._accumulator >= FIXED_DT && substeps > 0) {
      for (const cb of this._fixedUpdateCallbacks) {
        cb(FIXED_DT);
      }
      this._accumulator -= FIXED_DT;
      this._stepCount++;
      substeps--;
    }

    // Interpolation factor for smooth rendering between physics steps
    const alpha = this._accumulator / FIXED_DT;

    for (const cb of this._renderCallbacks) {
      cb(alpha);
    }

    this._rafId = requestAnimationFrame((t) => this._loop(t));
  }
}

