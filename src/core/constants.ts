// ─── Physics ────────────────────────────────────────────────────────────────
/** Fixed physics timestep in seconds (60 Hz) */
export const FIXED_DT = 1 / 60;

/** Maximum physics sub-steps per frame to prevent spiral of death */
export const MAX_SUBSTEPS = 5;

/** Maximum frame time in seconds (caps at 100ms to handle tab-away) */
export const MAX_FRAME_TIME = 0.1;

/** Gravity magnitude in m/s² */
export const GRAVITY = -9.81;

// ─── Unit Conversions ───────────────────────────────────────────────────────
/** Multiply m/s by this to get km/h */
export const MS_TO_KMH = 3.6;

/** Multiply RPM by this to get rad/s */
export const RPM_TO_RADS = (2 * Math.PI) / 60;

/** Multiply rad/s by this to get RPM */
export const RADS_TO_RPM = 60 / (2 * Math.PI);

/** Multiply degrees by this to get radians */
export const DEG_TO_RAD = Math.PI / 180;

/** Multiply radians by this to get degrees */
export const RAD_TO_DEG = 180 / Math.PI;

// ─── Collision Layers (bitmask) ─────────────────────────────────────────────
export const LAYER_VEHICLE = 0x0001;
export const LAYER_TERRAIN = 0x0002;
export const LAYER_TRAFFIC = 0x0004;
export const LAYER_PROP = 0x0008;

