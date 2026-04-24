import { describe, it, expect } from 'vitest';
import { Engine } from '@/vehicle/Engine';
import type { EngineConfig } from '@/vehicle/types';

const testConfig: EngineConfig = {
  idleRPM: 800,
  redlineRPM: 7000,
  revLimiterRPM: 7200,
  torqueCurve: [
    { rpm: 800, torque: 150 },
    { rpm: 3000, torque: 280 },
    { rpm: 5500, torque: 320 },
    { rpm: 7000, torque: 250 },
  ],
  inertia: 0.15,
  throttleResponse: 100, // Instant for tests
};

describe('Engine', () => {
  it('should start at idle RPM', () => {
    const engine = new Engine(testConfig);
    expect(engine.currentRPM).toBe(testConfig.idleRPM);
  });

  it('should return interpolated max torque at given RPM', () => {
    const engine = new Engine(testConfig);
    engine.setRPM(4250); // Midpoint between 3000→5500
    const torque = engine.getMaxTorqueAtCurrentRPM();
    expect(torque).toBeCloseTo(300, 0);
  });

  it('should clamp RPM at rev limiter', () => {
    const engine = new Engine(testConfig);
    engine.setRPM(8000);
    expect(engine.currentRPM).toBeLessThanOrEqual(testConfig.revLimiterRPM);
  });

  it('should never go below idle RPM during update', () => {
    const engine = new Engine(testConfig);
    // Zero throttle, some load — RPM should stay at idle
    for (let i = 0; i < 100; i++) {
      engine.update(0, 10, 1 / 60);
    }
    expect(engine.currentRPM).toBeGreaterThanOrEqual(testConfig.idleRPM);
  });

  it('should increase RPM under throttle with no load', () => {
    const engine = new Engine(testConfig);
    const initialRPM = engine.currentRPM;
    // Apply full throttle for many steps
    for (let i = 0; i < 60; i++) {
      engine.update(1, 0, 1 / 60);
    }
    expect(engine.currentRPM).toBeGreaterThan(initialRPM);
  });

  it('should activate rev limiter at high RPM', () => {
    const engine = new Engine(testConfig);
    engine.setRPM(7200);
    expect(engine.isRevLimiterActive).toBe(true);
    expect(engine.getTorqueAtCurrentRPM()).toBe(0);
  });
});

