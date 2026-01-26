import { Character } from '@/entities/Character';
import { DashSystem } from './DashSystem';
import { eventBus, GameEvents } from '@/core/EventBus';
import { FURY_MAX, FURY_BASE_DURATION, FURY_RAGE_PER_HIT } from '@/utils/constants';

/**
 * Manages the fury/rage system
 * - Rage builds when hit by obstacles/items/players
 * - When rage + dash are both full, fury can be activated
 * - Fury grants invulnerability, max speed, and knockback
 */
export class FurySystem {
  private character: Character;
  private dashSystem: DashSystem;
  private wasReady: boolean = false;

  constructor(character: Character, dashSystem: DashSystem) {
    this.character = character;
    this.dashSystem = dashSystem;
  }

  /**
   * Update fury state - call every fixed timestep
   * @param dt Delta time in seconds
   * @param furyActivatePressed Whether activation input is pressed
   */
  update(dt: number, furyActivatePressed: boolean): void {
    const fury = this.character.fury;

    // Check if fury is ready (both gauges full)
    const dashFull = this.dashSystem.isFull();
    const rageFull = fury.rage >= FURY_MAX;
    fury.isReady = dashFull && rageFull && !fury.isActive;

    // Emit event when fury becomes ready
    if (fury.isReady && !this.wasReady) {
      eventBus.emit(GameEvents.FURY_READY, this.character);
    }
    this.wasReady = fury.isReady;

    // Handle fury activation
    if (fury.isReady && furyActivatePressed) {
      this.activate();
    }

    // Handle active fury
    if (fury.isActive) {
      fury.duration -= dt * 1000; // Convert to ms

      if (fury.duration <= 0) {
        this.deactivate();
      }
    }
  }

  /**
   * Activate fury mode
   */
  private activate(): void {
    const fury = this.character.fury;
    const char = this.character;

    // Calculate duration with character bonus
    let duration = FURY_BASE_DURATION;
    if (char.definition.furyBonus.type === 'duration') {
      duration *= (1 + char.definition.furyBonus.value / 100);
    }

    fury.isActive = true;
    fury.isReady = false;
    fury.duration = duration;
    fury.rage = 0; // Consume rage

    // Consume dash
    char.dash.current = 0;
    char.dash.reserve = 0;

    // Visual effect
    char.setFuryVisual(true);

    eventBus.emit(GameEvents.FURY_ACTIVATE, this.character);
  }

  /**
   * Deactivate fury mode
   */
  private deactivate(): void {
    const fury = this.character.fury;

    fury.isActive = false;
    fury.duration = 0;

    // Visual effect
    this.character.setFuryVisual(false);

    eventBus.emit(GameEvents.FURY_END, this.character);
  }

  /**
   * Add rage from taking damage
   */
  addRage(amount: number): void {
    const fury = this.character.fury;

    // Don't gain rage while in fury
    if (fury.isActive) return;

    // Apply gain bonus if character has it
    let finalAmount = amount;
    if (this.character.definition.furyBonus.type === 'gain') {
      finalAmount *= (1 + this.character.definition.furyBonus.value / 100);
    }

    fury.rage = Math.min(FURY_MAX, fury.rage + finalAmount);
    eventBus.emit(GameEvents.RAGE_GAIN, this.character, finalAmount);
  }

  /**
   * Called when character is hit by obstacle
   */
  onObstacleHit(): void {
    this.addRage(FURY_RAGE_PER_HIT);
  }

  /**
   * Called when character is hit by item
   */
  onItemHit(): void {
    this.addRage(FURY_RAGE_PER_HIT);
  }

  /**
   * Called when character is stomped by another player
   */
  onStomped(): void {
    this.addRage(FURY_RAGE_PER_HIT * 1.5);
  }

  /**
   * Get rage percentage (0-1) for UI
   */
  getRagePercent(): number {
    return this.character.fury.rage / FURY_MAX;
  }

  /**
   * Check if character is in fury mode
   */
  isActive(): boolean {
    return this.character.fury.isActive;
  }

  /**
   * Check if character can activate fury
   */
  canActivate(): boolean {
    return this.character.fury.isReady;
  }

  /**
   * Get remaining fury duration in ms
   */
  getRemainingDuration(): number {
    return this.character.fury.duration;
  }

  /**
   * Reset fury state
   */
  reset(): void {
    this.character.fury.rage = 0;
    this.character.fury.isReady = false;
    this.character.fury.isActive = false;
    this.character.fury.duration = 0;
    this.wasReady = false;
    this.character.setFuryVisual(false);
  }
}
