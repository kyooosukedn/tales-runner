// ============================================
// Game Constants
// ============================================

// Physics
export const FIXED_TIMESTEP = 1000 / 60; // 60 Hz physics
export const GRAVITY = -30;
export const GROUND_LEVEL = 0;

// Movement
export const BASE_MOVE_SPEED = 8;
export const BASE_DASH_SPEED = 16;
export const TURN_SPEED = 3;
export const DASH_TURN_PENALTY = 0.5; // Turn slower while dashing
export const JUMP_FORCE = 12;
export const AIR_CONTROL = 0.3;

// Stats multipliers (convert 1-15 stat to actual value)
export const SPEED_MULTIPLIER = 1.5;      // stat * this = max speed bonus
export const ACCEL_MULTIPLIER = 0.5;      // stat * this = accel rate
export const CONTROL_MULTIPLIER = 0.15;   // stat * this = turn bonus
export const POWER_MULTIPLIER = 1;        // stat * this = bump force

// Dash System
export const DASH_MAX = 100;
export const DASH_RESERVE = 33;
export const DASH_DRAIN_RATE = 25;  // Per second while dashing
export const DASH_REFILL_RATE = 4.17; // Per second (24s full refill)
export const EXHAUSTION_RECOVERY_THRESHOLD = 20; // Must refill this much to dash again

// Fury System
export const FURY_MAX = 100;
export const FURY_BASE_DURATION = 5000; // 5 seconds
export const FURY_RAGE_PER_HIT = 15;
export const FURY_RAGE_PER_STOMP = 25;

// Camera
export const CAMERA_DISTANCE = 10;
export const CAMERA_HEIGHT = 5;
export const CAMERA_LERP_SPEED = 5;

// Track
export const TRACK_WIDTH = 10;
export const CHECKPOINT_SIZE = 5;

// Race
export const RACE_COUNTDOWN_DURATION = 3; // 3 seconds
export const RACE_DEFAULT_LAPS = 3;
export const CHECKPOINT_WIDTH = 12; // Detection width
export const CHECKPOINT_DEPTH = 3;  // Detection depth

// Colors (hex)
export const COLORS = {
  sky: 0x87ceeb,
  ground: 0x3d8b40,
  track: 0x4a4a4a,
  checkpoint: 0xffff00,
  finishLine: 0xffffff,

  // Character colors
  charlie: 0x4a90d9,
  mingming: 0xff69b4,
  lina: 0x98fb98,
  bigbo: 0xff6b6b,

  // UI colors
  dashGauge: 0x3498db,
  rageGauge: 0xe74c3c,
  furyReady: 0xf1c40f,
};

// Character placeholder dimensions
export const CHARACTER_HEIGHT = 1.8;
export const CHARACTER_RADIUS = 0.4;

// Debug
export const DEBUG_MODE = true;
