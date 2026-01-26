import { Character } from '@/entities/Character';
import { InputState } from '@/types';
import { eventBus, GameEvents } from '@/core/EventBus';
import {
  DASH_MAX,
  DASH_RESERVE,
  DASH_DRAIN_RATE,
  DASH_REFILL_RATE,
  EXHAUSTION_RECOVERY_THRESHOLD,
} from '@/utils/constants';

/**
 * Manages the dash gauge system
 * - Drains while dashing
 * - Refills while running normally
 * - Has hidden reserve
 * - Exhaustion state when empty
 */
export class DashSystem {
  private character: Character;
  private wasDashing: boolean = false;

  constructor(character: Character) {
    this.character = character;
  }

  /**
   * Update dash state - call every fixed timestep
   * @param dt Delta time in seconds
   * @param input Current input state
   */
  update(dt: number, input: InputState): void {
    const dash = this.character.dash;

    // Don't allow dashing during fury
    if (this.character.fury.isActive) {
      dash.isDashing = false;
      return;
    }

    const wantsToDash = input.dash && !dash.isExhausted;

    if (wantsToDash) {
      this.doDash(dt);
    } else {
      this.doRefill(dt);
    }

    // Emit events on state change
    if (dash.isDashing && !this.wasDashing) {
      eventBus.emit(GameEvents.DASH_START, this.character);
    } else if (!dash.isDashing && this.wasDashing) {
      eventBus.emit(GameEvents.DASH_END, this.character);
    }

    this.wasDashing = dash.isDashing;

    // Update exhausted visual
    this.character.setExhaustedVisual(dash.isExhausted);
  }

  private doDash(dt: number): void {
    const dash = this.character.dash;
    dash.isDashing = true;

    // Drain visible gauge first
    const drainAmount = DASH_DRAIN_RATE * dt;

    if (dash.current > 0) {
      dash.current -= drainAmount;
      if (dash.current < 0) {
        // Overflow to reserve
        dash.reserve += dash.current;
        dash.current = 0;
      }
    } else {
      // Drain from reserve
      dash.reserve -= drainAmount;
    }

    // Check for exhaustion
    if (dash.reserve <= 0) {
      dash.reserve = 0;
      dash.current = 0;
      dash.isExhausted = true;
      dash.isDashing = false;
      eventBus.emit(GameEvents.DASH_EXHAUSTED, this.character);
    }
  }

  private doRefill(dt: number): void {
    const dash = this.character.dash;
    dash.isDashing = false;

    // Refill visible gauge
    const refillAmount = DASH_REFILL_RATE * dt;
    dash.current += refillAmount;

    // Cap at max
    if (dash.current >= DASH_MAX) {
      dash.current = DASH_MAX;

      // Then refill reserve
      dash.reserve += refillAmount;
      if (dash.reserve > DASH_RESERVE) {
        dash.reserve = DASH_RESERVE;
      }
    }

    // Recovery from exhaustion
    if (dash.isExhausted && dash.current >= EXHAUSTION_RECOVERY_THRESHOLD) {
      dash.isExhausted = false;
    }
  }

  /**
   * Add dash energy (from bumping weaker player, etc.)
   */
  addDash(amount: number): void {
    const dash = this.character.dash;
    dash.current += amount;
    if (dash.current > DASH_MAX) {
      const overflow = dash.current - DASH_MAX;
      dash.current = DASH_MAX;
      dash.reserve = Math.min(DASH_RESERVE, dash.reserve + overflow);
    }
  }

  /**
   * Drain dash (from being bumped, etc.)
   */
  drainDash(amount: number): void {
    const dash = this.character.dash;
    dash.current -= amount;
    if (dash.current < 0) {
      dash.reserve += dash.current;
      dash.current = 0;
      if (dash.reserve < 0) {
        dash.reserve = 0;
        dash.isExhausted = true;
      }
    }
  }

  /**
   * Get dash percentage (0-1) for UI
   */
  getDashPercent(): number {
    return this.character.dash.current / DASH_MAX;
  }

  /**
   * Check if dash gauge is full (for fury check)
   */
  isFull(): boolean {
    return this.character.dash.current >= DASH_MAX;
  }

  /**
   * Reset dash to full
   */
  reset(): void {
    this.character.dash.current = DASH_MAX;
    this.character.dash.reserve = DASH_RESERVE;
    this.character.dash.isDashing = false;
    this.character.dash.isExhausted = false;
    this.wasDashing = false;
  }
}
