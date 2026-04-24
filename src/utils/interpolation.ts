import { clamp, lerp, inverseLerp } from './math';

/**
 * A point on a 1-D curve (e.g., torque curve: x = RPM, y = Nm).
 * The array MUST be sorted by ascending `x`.
 */
export interface CurvePoint {
  x: number;
  y: number;
}

/**
 * Evaluate a piecewise-linear curve at the given x value.
 * Clamps to the first/last point if x is outside the curve range.
 *
 * @param curve - Array of CurvePoints sorted ascending by x.
 * @param x     - The input value to evaluate.
 * @returns     - The interpolated y value.
 */
export function evaluateCurve(curve: readonly CurvePoint[], x: number): number {
  if (curve.length === 0) return 0;
  if (curve.length === 1) return curve[0]!.y;

  const first = curve[0]!;
  const last = curve[curve.length - 1]!;

  // Clamp to curve boundaries
  if (x <= first.x) return first.y;
  if (x >= last.x) return last.y;

  // Find the two surrounding points
  for (let i = 0; i < curve.length - 1; i++) {
    const p0 = curve[i]!;
    const p1 = curve[i + 1]!;

    if (x >= p0.x && x <= p1.x) {
      const t = inverseLerp(p0.x, p1.x, x);
      return lerp(p0.y, p1.y, clamp(t, 0, 1));
    }
  }

  // Fallback (shouldn't reach here if curve is sorted)
  return last.y;
}

