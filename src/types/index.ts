import * as THREE from 'three';

// ============================================
// Core Types
// ============================================

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface Quaternion {
  x: number;
  y: number;
  z: number;
  w: number;
}

// ============================================
// Character Types
// ============================================

export interface CharacterStats {
  speed: number;        // 1-15, affects max dash speed
  acceleration: number; // 1-15, affects accel rate
  power: number;        // 1-15, affects collision
  control: number;      // 1-15, affects turn radius
}

export interface CharacterDefinition {
  id: string;
  name: string;
  stats: CharacterStats;
  furyBonus: FuryBonus;
  color: number; // Hex color for placeholder
}

export interface FuryBonus {
  type: 'duration' | 'gain' | 'evasion' | 'transform';
  value: number; // Percentage
}

// ============================================
// Dash System Types
// ============================================

export interface DashState {
  current: number;      // 0-100 visible gauge
  reserve: number;      // 0-33 hidden reserve
  isDashing: boolean;
  isExhausted: boolean;
}

// ============================================
// Fury System Types
// ============================================

export interface FuryState {
  rage: number;         // 0-100
  isReady: boolean;
  isActive: boolean;
  duration: number;     // ms remaining
}

// ============================================
// Input Types
// ============================================

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  dash: boolean;
  jump: boolean;
  item: boolean;
}

// ============================================
// Race Types
// ============================================

export type RacePhase = 'waiting' | 'countdown' | 'racing' | 'finished';

export interface RaceState {
  phase: RacePhase;
  countdown: number;
  elapsedTime: number;
  laps: number;
  totalLaps: number;
}

export interface PlayerRaceState {
  checkpoint: number;
  lap: number;
  finished: boolean;
  finishTime: number;
  position: number;
}

// ============================================
// Item Types
// ============================================

export type ItemType = 'dashPotion' | 'airbag' | 'bootsOfSpeed';

export interface ItemState {
  current: ItemType | null;
}

// ============================================
// Network Types
// ============================================

export interface NetworkPlayer {
  id: string;
  name: string;
  characterId: string;
  isHost: boolean;
  isReady: boolean;
}

export interface NetworkState {
  isConnected: boolean;
  isHost: boolean;
  roomCode: string | null;
  players: NetworkPlayer[];
}

// ============================================
// Scene Types
// ============================================

export interface SceneContext {
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
}

// ============================================
// Track Types
// ============================================

export interface TrackDefinition {
  id: string;
  name: string;
  description: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  laps: number;
  build: (scene: THREE.Scene) => TrackBuildResult;
}

export interface TrackBuildResult {
  startPosition: THREE.Vector3;
  startRotation: number;
  finishLine: THREE.Vector3;
  checkpoints: THREE.Vector3[];
}
