import * as THREE from 'three';
import { Character } from '@/entities/Character';
import { DashSystem } from './DashSystem';
import { ItemType, ItemState } from '@/types';
import { getItem } from '@/data/items';
import { eventBus, GameEvents } from '@/core/EventBus';

interface ItemCapsule {
  mesh: THREE.Mesh;
  active: boolean;
  respawnTime: number;
}

interface ActiveItemEffect {
  type: ItemType;
  endTime: number;
}

/**
 * Item System
 * Manages item capsules on track and player item usage
 */
export class ItemSystem {
  private character: Character;
  private dashSystem: DashSystem;
  private capsules: ItemCapsule[] = [];
  private playerItem: ItemState = { current: null };
  private activeEffect: ActiveItemEffect | null = null;
  private hasAirbag: boolean = false;

  // Settings
  private readonly RESPAWN_TIME = 10000; // 10 seconds
  private readonly CAPSULE_SIZE = 1.5;

  constructor(character: Character, dashSystem: DashSystem) {
    this.character = character;
    this.dashSystem = dashSystem;
  }

  /**
   * Add an item capsule to the track
   */
  addCapsule(position: THREE.Vector3): void {
    const geo = new THREE.SphereGeometry(this.CAPSULE_SIZE / 2, 16, 16);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xff00ff,
      emissive: 0xff00ff,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.8,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(position);
    mesh.position.y = this.CAPSULE_SIZE;
    mesh.castShadow = true;

    this.capsules.push({
      mesh,
      active: true,
      respawnTime: 0,
    });
  }

  /**
   * Add capsules to scene (call after creating all capsules)
   */
  addToScene(scene: THREE.Scene): void {
    this.capsules.forEach(c => scene.add(c.mesh));
  }

  /**
   * Update item system
   */
  update(dt: number, currentTime: number, itemUsePressed: boolean): void {
    // Update capsules (respawn logic)
    this.capsules.forEach(capsule => {
      if (!capsule.active && currentTime > capsule.respawnTime) {
        capsule.active = true;
        capsule.mesh.visible = true;
      }
      // Rotate active capsules
      if (capsule.active) {
        capsule.mesh.rotation.y += dt * 2;
        // Bobbing animation
        capsule.mesh.position.y = this.CAPSULE_SIZE + Math.sin(currentTime / 200) * 0.2;
      }
    });

    // Check capsule collection
    this.checkCollection();

    // Handle item use
    if (itemUsePressed && this.playerItem.current) {
      this.useItem();
    }

    // Update active effects
    this.updateEffects(currentTime);
  }

  /**
   * Check if player collects any capsule
   */
  private checkCollection(): void {
    if (this.playerItem.current) return; // Already have an item

    const playerPos = this.character.position;
    const collectionRadius = 2;

    this.capsules.forEach(capsule => {
      if (!capsule.active) return;

      const dist = playerPos.distanceTo(capsule.mesh.position);
      if (dist < collectionRadius) {
        this.collectItem(capsule);
      }
    });
  }

  /**
   * Collect an item capsule
   */
  private collectItem(capsule: ItemCapsule): void {
    // Determine item based on position (currently always 1st place)
    const itemType = this.determineItem();

    // Give to player
    this.playerItem.current = itemType;

    // Deactivate capsule
    capsule.active = false;
    capsule.mesh.visible = false;
    capsule.respawnTime = performance.now() + this.RESPAWN_TIME;

    // Emit event
    eventBus.emit(GameEvents.ITEM_COLLECT, itemType);
  }

  /**
   * Determine which item to give (rubber banding)
   */
  private determineItem(): ItemType {
    // For single player, give random items with slightly better odds
    const roll = Math.random();
    if (roll < 0.5) return 'dashPotion';
    if (roll < 0.8) return 'airbag';
    return 'bootsOfSpeed';
  }

  /**
   * Use the current item
   */
  private useItem(): void {
    if (!this.playerItem.current) return;

    const itemType = this.playerItem.current;
    const item = getItem(itemType);

    switch (itemType) {
      case 'dashPotion':
        this.activateDashPotion();
        break;
      case 'airbag':
        this.activateAirbag();
        break;
      case 'bootsOfSpeed':
        this.activateBootsOfSpeed();
        break;
    }

    // Emit event
    eventBus.emit(GameEvents.ITEM_USE, itemType);

    // Clear item
    this.playerItem.current = null;
  }

  /**
   * Dash Potion: Temporary speed boost
   */
  private activateDashPotion(): void {
    const duration = 3000;
    this.character.targetSpeed = this.character.targetSpeed * 1.5;
    this.activeEffect = {
      type: 'dashPotion',
      endTime: performance.now() + duration,
    };
  }

  /**
   * Airbag: Shield from one hit
   */
  private activateAirbag(): void {
    this.hasAirbag = true;
  }

  /**
   * Boots of Speed: Max speed until hit
   */
  private activateBootsOfSpeed(): void {
    this.activeEffect = {
      type: 'bootsOfSpeed',
      endTime: Infinity, // Until hit
    };
    this.character.targetSpeed = 25; // Very fast
  }

  /**
   * Update active item effects
   */
  private updateEffects(currentTime: number): void {
    if (!this.activeEffect) return;

    // Check timed effects
    if (this.activeEffect.endTime !== Infinity && currentTime > this.activeEffect.endTime) {
      this.activeEffect = null;
      this.character.targetSpeed = this.character.targetSpeed / 1.5; // Reset boost
    }

    // Apply boots of speed effect
    if (this.activeEffect?.type === 'bootsOfSpeed') {
      this.character.targetSpeed = 25;
    }
  }

  /**
   * Called when character is hit by obstacle
   * @returns true if hit was blocked (airbag)
   */
  onObstacleHit(): boolean {
    if (this.hasAirbag) {
      this.hasAirbag = false;
      eventBus.emit(GameEvents.ITEM_USE, 'airbag');
      return true; // Blocked
    }

    // Cancel boots of speed if hit
    if (this.activeEffect?.type === 'bootsOfSpeed') {
      this.activeEffect = null;
    }

    return false; // Not blocked
  }

  /**
   * Get current item for UI
   */
  getCurrentItem(): ItemType | null {
    return this.playerItem.current;
  }

  /**
   * Check if player has airbag shield
   */
  hasShield(): boolean {
    return this.hasAirbag;
  }

  /**
   * Get active effect info
   */
  getActiveEffect(): ItemType | null {
    return this.activeEffect?.type || null;
  }

  /**
   * Clear all items and effects
   */
  reset(): void {
    this.playerItem.current = null;
    this.activeEffect = null;
    this.hasAirbag = false;
  }

  /**
   * Get item icon for UI
   */
  static getItemIcon(type: ItemType | null): string {
    if (!type) return '';
    return getItem(type).icon;
  }
}
