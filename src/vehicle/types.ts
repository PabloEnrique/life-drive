import type { CurvePoint } from '@/utils/interpolation';

// ─── Engine ─────────────────────────────────────────────────────────────────

export interface EngineCurvePoint {
  rpm: number;    // Engine RPM
  torque: number; // Torque output in Nm at this RPM
}

export interface EngineConfig {
  idleRPM: number;          // RPM at idle (e.g., 800)
  redlineRPM: number;       // Max recommended RPM (e.g., 7000)
  revLimiterRPM: number;    // Hard cut RPM (e.g., 7200)
  torqueCurve: EngineCurvePoint[]; // Sorted ascending by RPM
  inertia: number;          // kg·m² — flywheel + crankshaft rotating mass
  throttleResponse: number; // 0→1 smoothing factor per second (e.g., 8.0)
}

// ─── Transmission ───────────────────────────────────────────────────────────

export interface TransmissionConfig {
  gearRatios: number[];     // Index 0 = 1st gear, ascending — e.g., [3.4, 2.5, 1.8, 1.3, 1.0, 0.75]
  reverseGearRatio: number; // e.g., -3.2
  finalDriveRatio: number;  // e.g., 3.42
  efficiency: number;       // Drivetrain efficiency 0→1 (e.g., 0.85)
  shiftUpRPM: number;       // Auto-shift up threshold (e.g., 6500)
  shiftDownRPM: number;     // Auto-shift down threshold (e.g., 2500)
  shiftTime: number;        // Seconds between shifts (lockout, e.g., 0.2)
}

// ─── Wheel / Suspension ────────────────────────────────────────────────────

export interface WheelConfig {
  /** Local-space offset from chassis center to suspension mount point */
  offset: { x: number; y: number; z: number };
  /** Wheel radius in meters */
  radius: number;
  /** Suspension rest length in meters (uncompressed) */
  suspensionRestLength: number;
  /** Spring stiffness in N/m */
  springStiffness: number;
  /** Damper coefficient in N·s/m */
  damperCompression: number;
  /** Damper coefficient for rebound in N·s/m */
  damperRebound: number;
  /** Maximum suspension travel in meters */
  maxTravel: number;
  /** Is this a steering wheel? */
  isSteered: boolean;
  /** Is this a driven wheel? (receives engine torque) */
  isDriven: boolean;
}

// ─── Vehicle ────────────────────────────────────────────────────────────────

export interface VehicleConfig {
  name: string;
  mass: number;              // Total mass in kg
  engine: EngineConfig;
  transmission: TransmissionConfig;
  wheels: [WheelConfig, WheelConfig, WheelConfig, WheelConfig]; // FL, FR, RL, RR
  maxSteerAngle: number;     // Maximum steering lock in radians
  brakeTorque: number;       // Maximum brake torque in Nm per wheel
  centerOfMassOffset: { x: number; y: number; z: number }; // Relative to chassis origin
}

// ─── Vehicle State (extracted after physics step) ───────────────────────────

export interface VehicleState {
  speed: number;             // Forward speed in m/s
  rpm: number;               // Engine RPM (display units)
  gear: number;              // Current gear (0 = N, -1 = R, 1–6 = forward)
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number; w: number }; // Quaternion
}

// ─── Default Configs ────────────────────────────────────────────────────────

export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  idleRPM: 800,
  redlineRPM: 7000,
  revLimiterRPM: 7200,
  torqueCurve: [
    { rpm: 800, torque: 150 },
    { rpm: 1500, torque: 200 },
    { rpm: 3000, torque: 280 },
    { rpm: 4500, torque: 310 },
    { rpm: 5500, torque: 320 },
    { rpm: 6500, torque: 290 },
    { rpm: 7000, torque: 250 },
  ],
  inertia: 0.15,
  throttleResponse: 8.0,
};

export const DEFAULT_TRANSMISSION_CONFIG: TransmissionConfig = {
  gearRatios: [3.4, 2.5, 1.8, 1.3, 1.0, 0.75],
  reverseGearRatio: -3.2,
  finalDriveRatio: 3.42,
  efficiency: 0.85,
  shiftUpRPM: 6500,
  shiftDownRPM: 2500,
  shiftTime: 0.2,
};

function createWheelConfig(
  x: number,
  z: number,
  isSteered: boolean,
  isDriven: boolean,
): WheelConfig {
  return {
    offset: { x, y: 0.0, z },
    radius: 0.34,
    suspensionRestLength: 0.3,
    springStiffness: 35000,
    damperCompression: 4500,
    damperRebound: 3500,
    maxTravel: 0.2,
    isSteered,
    isDriven,
  };
}

export const DEFAULT_VEHICLE_CONFIG: VehicleConfig = {
  name: 'Sedan',
  mass: 1400,
  engine: DEFAULT_ENGINE_CONFIG,
  transmission: DEFAULT_TRANSMISSION_CONFIG,
  wheels: [
    createWheelConfig(-0.8, 1.3, true, false),   // Front Left
    createWheelConfig(0.8, 1.3, true, false),     // Front Right
    createWheelConfig(-0.8, -1.2, false, true),   // Rear Left
    createWheelConfig(0.8, -1.2, false, true),    // Rear Right
  ],
  maxSteerAngle: 0.5, // ~28.6 degrees
  brakeTorque: 3000,
  centerOfMassOffset: { x: 0, y: -0.2, z: 0 },
};

