/** Linearly interpolate between a and b by factor t ∈ [0, 1] */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Clamp value between min and max (inclusive) */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Inverse lerp: returns t ∈ [0, 1] such that lerp(a, b, t) ≈ value */
export function inverseLerp(a: number, b: number, value: number): number {
  if (Math.abs(b - a) < 1e-10) return 0;
  return (value - a) / (b - a);
}

/** Remap value from [inMin, inMax] to [outMin, outMax] */
export function remap(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  const t = inverseLerp(inMin, inMax, value);
  return lerp(outMin, outMax, t);
}

/** Smooth-step interpolation (ease-in-out) for t ∈ [0, 1] */
export function smoothstep(t: number): number {
  const ct = clamp(t, 0, 1);
  return ct * ct * (3 - 2 * ct);
}

/** Move `current` towards `target` by at most `maxDelta` per call */
export function moveTowards(current: number, target: number, maxDelta: number): number {
  if (Math.abs(target - current) <= maxDelta) return target;
  return current + Math.sign(target - current) * maxDelta;
}

/** Exponential decay approach: useful for smooth camera follow */
export function damp(current: number, target: number, smoothing: number, dt: number): number {
  return lerp(current, target, 1 - Math.exp(-smoothing * dt));
}

