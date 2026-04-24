import { describe, it, expect } from 'vitest';
import { lerp, clamp, inverseLerp, remap, moveTowards, damp } from '@/utils/math';

describe('lerp', () => {
  it('should return a when t = 0', () => {
    expect(lerp(10, 20, 0)).toBe(10);
  });

  it('should return b when t = 1', () => {
    expect(lerp(10, 20, 1)).toBe(20);
  });

  it('should return midpoint when t = 0.5', () => {
    expect(lerp(10, 20, 0.5)).toBe(15);
  });

  it('should extrapolate beyond [0, 1]', () => {
    expect(lerp(10, 20, 2)).toBe(30);
  });
});

describe('clamp', () => {
  it('should clamp below min', () => {
    expect(clamp(-5, 0, 10)).toBe(0);
  });

  it('should clamp above max', () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });

  it('should pass through values in range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });
});

describe('inverseLerp', () => {
  it('should return 0 when value = a', () => {
    expect(inverseLerp(10, 20, 10)).toBe(0);
  });

  it('should return 1 when value = b', () => {
    expect(inverseLerp(10, 20, 20)).toBe(1);
  });

  it('should return 0.5 at midpoint', () => {
    expect(inverseLerp(10, 20, 15)).toBe(0.5);
  });

  it('should return 0 if a === b', () => {
    expect(inverseLerp(10, 10, 10)).toBe(0);
  });
});

describe('remap', () => {
  it('should remap 5 from [0,10] to [0,100] = 50', () => {
    expect(remap(5, 0, 10, 0, 100)).toBe(50);
  });

  it('should remap boundaries correctly', () => {
    expect(remap(0, 0, 10, 100, 200)).toBe(100);
    expect(remap(10, 0, 10, 100, 200)).toBe(200);
  });
});

describe('moveTowards', () => {
  it('should move towards target by maxDelta', () => {
    expect(moveTowards(0, 10, 3)).toBe(3);
  });

  it('should snap to target if within maxDelta', () => {
    expect(moveTowards(9, 10, 2)).toBe(10);
  });

  it('should move in negative direction', () => {
    expect(moveTowards(10, 0, 3)).toBe(7);
  });
});

describe('damp', () => {
  it('should approach target over time', () => {
    const result = damp(0, 100, 5, 1 / 60);
    expect(result).toBeGreaterThan(0);
    expect(result).toBeLessThan(100);
  });

  it('should return target when smoothing is very high', () => {
    const result = damp(0, 100, 10000, 1);
    expect(result).toBeCloseTo(100, 0);
  });
});

