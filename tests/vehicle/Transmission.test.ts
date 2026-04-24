import { describe, it, expect } from 'vitest';
import { Transmission } from '@/vehicle/Transmission';
import type { TransmissionConfig } from '@/vehicle/types';

const testConfig: TransmissionConfig = {
  gearRatios: [3.4, 2.5, 1.8, 1.3, 1.0, 0.75],
  reverseGearRatio: -3.2,
  finalDriveRatio: 3.42,
  efficiency: 0.85,
  shiftUpRPM: 6500,
  shiftDownRPM: 2500,
  shiftTime: 0.2,
};

describe('Transmission', () => {
  it('should start in 1st gear', () => {
    const trans = new Transmission(testConfig);
    expect(trans.currentGear).toBe(1);
  });

  it('should return correct gear ratio for 1st gear', () => {
    const trans = new Transmission(testConfig);
    expect(trans.getCurrentGearRatio()).toBe(3.4);
  });

  it('should calculate output torque correctly', () => {
    const trans = new Transmission(testConfig);
    const engineTorque = 300; // Nm
    const expected = engineTorque * 3.4 * 3.42 * 0.85;
    expect(trans.getOutputTorque(engineTorque)).toBeCloseTo(expected, 1);
  });

  it('should return 0 ratio in neutral', () => {
    const trans = new Transmission(testConfig);
    trans.setGear(0);
    expect(trans.getCurrentGearRatio()).toBe(0);
    expect(trans.getOutputTorque(300)).toBe(0);
  });

  it('should return negative ratio in reverse', () => {
    const trans = new Transmission(testConfig);
    trans.setGear(-1);
    expect(trans.getCurrentGearRatio()).toBe(-3.2);
  });

  it('should auto-shift up when RPM exceeds threshold', () => {
    const trans = new Transmission(testConfig);
    expect(trans.currentGear).toBe(1);
    trans.update(6600, 20, 1 / 60); // RPM > shiftUpRPM
    expect(trans.currentGear).toBe(2);
  });

  it('should auto-shift down when RPM drops below threshold', () => {
    const trans = new Transmission(testConfig);
    trans.setGear(3);
    trans.update(2400, 20, 1 / 60); // RPM < shiftDownRPM
    expect(trans.currentGear).toBe(2);
  });

  it('should not shift below 1st gear via auto-shift', () => {
    const trans = new Transmission(testConfig);
    trans.setGear(1);
    trans.update(2000, 5, 1 / 60);
    expect(trans.currentGear).toBe(1); // Should stay at 1, not drop to neutral
  });

  it('should not shift above max gear', () => {
    const trans = new Transmission(testConfig);
    trans.setGear(6);
    trans.update(7000, 50, 1 / 60);
    expect(trans.currentGear).toBe(6);
  });

  it('should enforce shift lockout time', () => {
    const trans = new Transmission(testConfig);
    trans.update(6600, 20, 1 / 60); // Shift to 2nd
    expect(trans.currentGear).toBe(2);

    // Immediately try to shift again — should be locked
    trans.update(6600, 20, 1 / 60);
    expect(trans.currentGear).toBe(2); // Still 2nd gear

    // Wait shift time
    for (let i = 0; i < 15; i++) {
      trans.update(6600, 20, 1 / 60);
    }
    expect(trans.currentGear).toBe(3); // Now should shift
  });

  it('should return correct gear count', () => {
    const trans = new Transmission(testConfig);
    expect(trans.gearCount).toBe(6);
  });
});

