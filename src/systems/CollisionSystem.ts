import * as THREE from 'three';
import { Character } from '@/entities/Character';
import { FurySystem } from './FurySystem';
import { ItemSystem } from './ItemSystem';
import { eventBus, GameEvents } from '@/core/EventBus';
import { CHARACTER_RADIUS } from '@/utils/constants';

/**
 * Simple collision detection system
 *
 * Why not use Rapier physics?
 * - For MVP, simple sphere/box collision is enough
 * - Rapier adds complexity (WASM loading, physics bodies, etc.)
 * - We can add Rapier later for more complex physics
 *
 * How it works:
 * - Each obstacle is stored as a bounding box
 * - Every frame, we check if player overlaps any box
 * - On collision, we push player back and trigger effects
 */
export class CollisionSystem {
  private character: Character;
  private furySystem: FurySystem;
  private itemSystem: ItemSystem | null = null;
  private obstacles: THREE.Box3[] = [];
  private boostPads: THREE.Box3[] = [];

  // Track recent collisions to prevent spam
  private recentCollisions: Set<number> = new Set();
  private collisionCooldown: number = 500; // ms

  constructor(character: Character, furySystem: FurySystem) {
    this.character = character;
    this.furySystem = furySystem;
  }

  /**
   * Set the item system (for airbag shield check)
   */
  setItemSystem(itemSystem: ItemSystem): void {
    this.itemSystem = itemSystem;
  }

  /**
   * Register an obstacle for collision detection
   * @param mesh The obstacle mesh
   */
  addObstacle(mesh: THREE.Mesh): void {
    const box = new THREE.Box3().setFromObject(mesh);
    this.obstacles.push(box);
  }

  /**
   * Register a boost pad
   * @param mesh The boost pad mesh
   */
  addBoostPad(mesh: THREE.Mesh): void {
    const box = new THREE.Box3().setFromObject(mesh);
    this.boostPads.push(box);
  }

  /**
   * Register obstacles from a scene
   * Automatically finds meshes by color
   */
  registerFromScene(scene: THREE.Scene): void {
    scene.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        const color = child.material.color.getHex();

        // Red-ish obstacles
        if (color === 0xff6b6b) {
          this.addObstacle(child);
        }
        // Cyan boost pads
        else if (color === 0x00ffff) {
          this.addBoostPad(child);
        }
      }
    });

    console.log(`CollisionSystem: Registered ${this.obstacles.length} obstacles, ${this.boostPads.length} boost pads`);
  }

  /**
   * Update collision detection - call every frame
   * @param _dt Delta time in seconds (unused for now, but needed for future features)
   */
  update(_dt: number): void {
    // Skip collision if in fury mode (invulnerable)
    if (this.character.fury.isActive) {
      return;
    }

    const playerPos = this.character.position;
    const playerRadius = CHARACTER_RADIUS;

    // Create player bounding sphere
    const playerSphere = new THREE.Sphere(playerPos, playerRadius);

    // Check obstacle collisions
    this.obstacles.forEach((box, index) => {
      if (this.recentCollisions.has(index)) return;

      if (this.sphereIntersectsBox(playerSphere, box)) {
        this.handleObstacleCollision(box, index);
      }
    });

    // Check boost pad collisions
    this.boostPads.forEach((box, index) => {
      if (this.sphereIntersectsBox(playerSphere, box)) {
        this.handleBoostPadCollision(index);
      }
    });

    // Clean up old collision cooldowns
    // (In a real game, use timestamps instead)
  }

  /**
   * Check if a sphere intersects a box
   */
  private sphereIntersectsBox(sphere: THREE.Sphere, box: THREE.Box3): boolean {
    // Find the closest point on the box to the sphere center
    const closestPoint = new THREE.Vector3();
    box.clampPoint(sphere.center, closestPoint);

    // Check if that point is within the sphere
    const distance = sphere.center.distanceTo(closestPoint);
    return distance < sphere.radius;
  }

  /**
   * Handle collision with an obstacle
   */
  private handleObstacleCollision(box: THREE.Box3, index: number): void {
    // Check for airbag shield
    if (this.itemSystem && this.itemSystem.onObstacleHit()) {
      // Airbag blocked the hit!
      eventBus.emit(GameEvents.ITEM_USE, 'airbag');
      return;
    }

    // Add to cooldown
    this.recentCollisions.add(index);
    setTimeout(() => {
      this.recentCollisions.delete(index);
    }, this.collisionCooldown);

    // Push player back
    const pushDirection = new THREE.Vector3();
    const boxCenter = new THREE.Vector3();
    box.getCenter(boxCenter);

    pushDirection.subVectors(this.character.position, boxCenter);
    pushDirection.y = 0; // Only push horizontally
    pushDirection.normalize();

    // Push player out
    this.character.position.add(pushDirection.multiplyScalar(0.5));

    // Slow down
    this.character.currentSpeed *= 0.5;

    // Add rage (the point of hitting obstacles!)
    this.furySystem.onObstacleHit();

    // Emit event
    eventBus.emit(GameEvents.OBSTACLE_HIT, this.character, index);

    console.log('💥 Hit obstacle! Rage:', this.character.fury.rage.toFixed(0));
  }

  /**
   * Handle collision with a boost pad
   */
  private handleBoostPadCollision(index: number): void {
    // Simple cooldown using the same mechanism
    const boostIndex = 1000 + index; // Offset to not conflict with obstacles
    if (this.recentCollisions.has(boostIndex)) return;

    this.recentCollisions.add(boostIndex);
    setTimeout(() => {
      this.recentCollisions.delete(boostIndex);
    }, 1000); // Longer cooldown for boost pads

    // Speed boost!
    this.character.currentSpeed = Math.max(this.character.currentSpeed, 20);

    // Emit event for audio
    eventBus.emit(GameEvents.BOOST_PAD);

    console.log('🚀 Boost pad!');
  }

  /**
   * Reset collision system
   */
  reset(): void {
    this.recentCollisions.clear();
  }

  /**
   * Clear all registered obstacles
   */
  clear(): void {
    this.obstacles = [];
    this.boostPads = [];
    this.recentCollisions.clear();
  }
}
