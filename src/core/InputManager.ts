import { clamp } from '@/utils/math';

/** Current normalized input state */
export interface InputState {
  throttle: number;  // 0 → 1
  brake: number;     // 0 → 1
  steer: number;     // -1 (left) → 1 (right)
  handbrake: number; // 0 → 1
  shiftUp: boolean;
  shiftDown: boolean;
}

/**
 * Manages keyboard and gamepad input, mapping to normalized vehicle axes.
 * Call `poll()` once per physics step to sample the current state.
 */
export class InputManager {
  private _keys = new Set<string>();
  private _state: InputState = {
    throttle: 0,
    brake: 0,
    steer: 0,
    handbrake: 0,
    shiftUp: false,
    shiftDown: false,
  };

  // Single-frame press tracking for shift events
  private _shiftUpPressed = false;
  private _shiftDownPressed = false;
  private _shiftUpConsumed = false;
  private _shiftDownConsumed = false;

  private _onKeyDown = (e: KeyboardEvent): void => {
    this._keys.add(e.code);

    if (e.code === 'KeyE' || e.code === 'ShiftLeft') {
      this._shiftUpPressed = true;
    }
    if (e.code === 'KeyQ' || e.code === 'ControlLeft') {
      this._shiftDownPressed = true;
    }
  };

  private _onKeyUp = (e: KeyboardEvent): void => {
    this._keys.delete(e.code);

    if (e.code === 'KeyE' || e.code === 'ShiftLeft') {
      this._shiftUpPressed = false;
      this._shiftUpConsumed = false;
    }
    if (e.code === 'KeyQ' || e.code === 'ControlLeft') {
      this._shiftDownPressed = false;
      this._shiftDownConsumed = false;
    }
  };

  /** Start listening for keyboard events */
  init(): void {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  /** Stop listening and cleanup */
  destroy(): void {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this._keys.clear();
  }

  /**
   * Sample the current input state.
   * Should be called once per fixed physics step.
   */
  poll(): InputState {
    // Keyboard mapping
    const up = this._keys.has('KeyW') || this._keys.has('ArrowUp');
    const down = this._keys.has('KeyS') || this._keys.has('ArrowDown');
    const left = this._keys.has('KeyA') || this._keys.has('ArrowLeft');
    const right = this._keys.has('KeyD') || this._keys.has('ArrowRight');
    const handbrake = this._keys.has('Space');

    let throttle = up ? 1 : 0;
    let brake = down ? 1 : 0;
    let steer = 0;
    if (left) steer -= 1;
    if (right) steer += 1;

    // Gamepad support (first connected gamepad)
    const gamepads = navigator.getGamepads?.() ?? [];
    const gp = gamepads[0];
    if (gp) {
      const gpThrottle = Math.max(0, gp.buttons[7]?.value ?? 0); // Right trigger
      const gpBrake = Math.max(0, gp.buttons[6]?.value ?? 0);    // Left trigger
      const gpSteer = Math.abs(gp.axes[0] ?? 0) > 0.1 ? (gp.axes[0] ?? 0) : 0;

      throttle = Math.max(throttle, gpThrottle);
      brake = Math.max(brake, gpBrake);
      if (gpSteer !== 0) steer = gpSteer;
    }

    // Shift events (consume on first poll so they fire only once)
    let shiftUp = false;
    let shiftDown = false;
    if (this._shiftUpPressed && !this._shiftUpConsumed) {
      shiftUp = true;
      this._shiftUpConsumed = true;
    }
    if (this._shiftDownPressed && !this._shiftDownConsumed) {
      shiftDown = true;
      this._shiftDownConsumed = true;
    }

    this._state = {
      throttle: clamp(throttle, 0, 1),
      brake: clamp(brake, 0, 1),
      steer: clamp(steer, -1, 1),
      handbrake: handbrake ? 1 : 0,
      shiftUp,
      shiftDown,
    };

    return this._state;
  }

  /** Get the last polled state without re-sampling */
  get state(): InputState {
    return this._state;
  }
}

