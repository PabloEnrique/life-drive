import { describe, it, expect } from 'vitest';
import { evaluateCurve, type CurvePoint } from '@/utils/interpolation';

const curve: CurvePoint[] = [
  { x: 800, y: 150 },
  { x: 3000, y: 280 },
  { x: 5500, y: 320 },
  { x: 7000, y: 250 },
];

describe('evaluateCurve', () => {
  it('should return first point value below range', () => {
    expect(evaluateCurve(curve, 0)).toBe(150);
    expect(evaluateCurve(curve, 800)).toBe(150);
  });

  it('should return last point value above range', () => {
    expect(evaluateCurve(curve, 8000)).toBe(250);
    expect(evaluateCurve(curve, 7000)).toBe(250);
  });

  it('should interpolate linearly between points', () => {
    // Midpoint of segment [3000→5500]: x=4250, y should be midpoint of [280→320]=300
    expect(evaluateCurve(curve, 4250)).toBeCloseTo(300, 0);
  });

  it('should return exact value at a defined point', () => {
    expect(evaluateCurve(curve, 3000)).toBeCloseTo(280, 1);
    expect(evaluateCurve(curve, 5500)).toBeCloseTo(320, 1);
  });

  it('should handle 1/4 interpolation', () => {
    // 25% between 800→3000 (x=1350), 25% between 150→280 (y=182.5)
    expect(evaluateCurve(curve, 1350)).toBeCloseTo(182.5, 0);
  });

  it('should return 0 for empty curve', () => {
    expect(evaluateCurve([], 1000)).toBe(0);
  });

  it('should return the only value for single-point curve', () => {
    expect(evaluateCurve([{ x: 500, y: 100 }], 1000)).toBe(100);
  });
});

