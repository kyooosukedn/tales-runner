import * as THREE from 'three';
import { CharacterDefinition, CharacterStats, DashState, FuryState } from '@/types';
import {
  CHARACTER_HEIGHT,
  CHARACTER_RADIUS,
  DASH_MAX,
  DASH_RESERVE,
} from '@/utils/constants';

/**
 * Character entity - represents a player in the game
 */
export class Character {
  // Identity
  public readonly id: string;
  public readonly definition: CharacterDefinition;

  // Three.js objects
  public readonly mesh: THREE.Group;
  private body: THREE.Mesh;
  private head: THREE.Group;

  // Physics state
  public position: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
  public velocity: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
  public rotation: number = 0; // Y-axis rotation in radians
  public isGrounded: boolean = true;

  // Stats
  public stats: CharacterStats;

  // Dash state
  public dash: DashState = {
    current: DASH_MAX,
    reserve: DASH_RESERVE,
    isDashing: false,
    isExhausted: false,
  };

  // Fury state
  public fury: FuryState = {
    rage: 0,
    isReady: false,
    isActive: false,
    duration: 0,
  };

  // Movement state
  public currentSpeed: number = 0;
  public targetSpeed: number = 0;

  constructor(definition: CharacterDefinition, id?: string) {
    this.id = id || `player_${Math.random().toString(36).substr(2, 9)}`;
    this.definition = definition;
    this.stats = { ...definition.stats };

    // Create visual representation
    this.mesh = new THREE.Group();
    this.body = this.createBody(definition.color);
    this.head = this.createHead(definition.color);

    this.mesh.add(this.body);
    this.mesh.add(this.head);
  }

  private createBody(color: number): THREE.Mesh {
    // Capsule-like body using cylinder with spheres
    const geometry = new THREE.CapsuleGeometry(
      CHARACTER_RADIUS,
      CHARACTER_HEIGHT - CHARACTER_RADIUS * 2,
      8,
      16
    );
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.7,
      metalness: 0.1,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = CHARACTER_HEIGHT / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  private createHead(color: number): THREE.Group {
    // Simple sphere head with eyes
    const group = new THREE.Group();

    // Head sphere
    const headGeo = new THREE.SphereGeometry(CHARACTER_RADIUS * 1.2, 16, 16);
    const headMat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.7,
      metalness: 0.1,
    });
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.castShadow = true;
    group.add(headMesh);

    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const pupilGeo = new THREE.SphereGeometry(0.04, 8, 8);
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x000000 });

    // Left eye
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.15, 0.1, 0.35);
    const leftPupil = new THREE.Mesh(pupilGeo, pupilMat);
    leftPupil.position.set(-0.15, 0.1, 0.42);
    group.add(leftEye);
    group.add(leftPupil);

    // Right eye
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.15, 0.1, 0.35);
    const rightPupil = new THREE.Mesh(pupilGeo, pupilMat);
    rightPupil.position.set(0.15, 0.1, 0.42);
    group.add(rightEye);
    group.add(rightPupil);

    group.position.y = CHARACTER_HEIGHT - CHARACTER_RADIUS * 0.5;
    return group;
  }

  /**
   * Update mesh position and rotation from physics state
   */
  syncMeshToPhysics(): void {
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotation;
  }

  /**
   * Get forward direction vector
   */
  getForward(): THREE.Vector3 {
    return new THREE.Vector3(
      Math.sin(this.rotation),
      0,
      Math.cos(this.rotation)
    );
  }

  /**
   * Get right direction vector
   */
  getRight(): THREE.Vector3 {
    return new THREE.Vector3(
      Math.cos(this.rotation),
      0,
      -Math.sin(this.rotation)
    );
  }

  /**
   * Reset character to initial state
   */
  reset(spawnPosition: THREE.Vector3, spawnRotation: number = 0): void {
    this.position.copy(spawnPosition);
    this.rotation = spawnRotation;
    this.velocity.set(0, 0, 0);
    this.currentSpeed = 0;
    this.targetSpeed = 0;
    this.isGrounded = true;

    // Reset dash
    this.dash.current = DASH_MAX;
    this.dash.reserve = DASH_RESERVE;
    this.dash.isDashing = false;
    this.dash.isExhausted = false;

    // Reset fury
    this.fury.rage = 0;
    this.fury.isReady = false;
    this.fury.isActive = false;
    this.fury.duration = 0;

    this.syncMeshToPhysics();
  }

  /**
   * Set visual effect for fury mode
   */
  setFuryVisual(active: boolean): void {
    const material = this.body.material as THREE.MeshStandardMaterial;
    if (active) {
      material.emissive = new THREE.Color(0xff4400);
      material.emissiveIntensity = 0.5;
    } else {
      material.emissive = new THREE.Color(0x000000);
      material.emissiveIntensity = 0;
    }
  }

  /**
   * Set visual effect for dash exhaustion
   */
  setExhaustedVisual(exhausted: boolean): void {
    const material = this.body.material as THREE.MeshStandardMaterial;
    if (exhausted) {
      material.opacity = 0.5;
      material.transparent = true;
    } else {
      material.opacity = 1;
      material.transparent = false;
    }
  }

  /**
   * Dispose of Three.js resources
   */
  dispose(): void {
    this.mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (child.material instanceof THREE.Material) {
          child.material.dispose();
        }
      }
    });
  }
}
