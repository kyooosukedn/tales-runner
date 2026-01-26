import * as THREE from 'three';
import { Character } from '@/entities/Character';
import { InputState } from '@/types';
import { eventBus, GameEvents } from '@/core/EventBus';
import {
  BASE_MOVE_SPEED,
  BASE_DASH_SPEED,
  TURN_SPEED,
  DASH_TURN_PENALTY,
  JUMP_FORCE,
  AIR_CONTROL,
  GRAVITY,
  GROUND_LEVEL,
  SPEED_MULTIPLIER,
  ACCEL_MULTIPLIER,
  CONTROL_MULTIPLIER,
} from '@/utils/constants';

/**
 * Controls character movement based on input and stats
 */
export class CharacterController {
  private character: Character;

  constructor(character: Character) {
    this.character = character;
  }

  /**
   * Update character movement - call every fixed timestep
   * @param dt Delta time in seconds
   * @param input Current input state
   */
  update(dt: number, input: InputState): void {
    this.updateRotation(dt, input);
    this.updateMovement(dt, input);
    this.updateVertical(dt, input);
    this.character.syncMeshToPhysics();
  }

  private updateRotation(dt: number, input: InputState): void {
    const char = this.character;

    // Get turn input
    let turnInput = 0;
    if (input.left) turnInput -= 1;
    if (input.right) turnInput += 1;

    if (turnInput === 0) return;

    // Calculate turn rate based on control stat
    const controlBonus = char.stats.control * CONTROL_MULTIPLIER;
    let turnRate = TURN_SPEED * (1 + controlBonus);

    // Reduce turn rate while dashing
    if (char.dash.isDashing) {
      turnRate *= DASH_TURN_PENALTY;
    }

    // Reduce turn rate in air
    if (!char.isGrounded) {
      turnRate *= AIR_CONTROL;
    }

    // Apply rotation
    char.rotation -= turnInput * turnRate * dt;
  }

  private updateMovement(dt: number, input: InputState): void {
    const char = this.character;

    // Calculate target speed based on input and state
    if (char.fury.isActive) {
      // Fury mode: always max speed
      char.targetSpeed = this.getMaxSpeed() * 1.5;
    } else if (char.dash.isDashing && !char.dash.isExhausted) {
      // Dashing: dash speed based on stats
      char.targetSpeed = this.getDashSpeed();
    } else if (input.backward) {
      // Slowing down
      char.targetSpeed = BASE_MOVE_SPEED * 0.5;
    } else {
      // Normal running
      char.targetSpeed = BASE_MOVE_SPEED;
    }

    // Calculate acceleration rate
    const accelBonus = char.stats.acceleration * ACCEL_MULTIPLIER;
    const accelRate = 5 * (1 + accelBonus);

    // Lerp current speed to target
    const speedDiff = char.targetSpeed - char.currentSpeed;
    const accelThisFrame = accelRate * dt;

    if (Math.abs(speedDiff) < accelThisFrame) {
      char.currentSpeed = char.targetSpeed;
    } else if (speedDiff > 0) {
      char.currentSpeed += accelThisFrame;
    } else {
      // Decelerate faster than accelerate
      char.currentSpeed -= accelThisFrame * 2;
    }

    // Apply movement in forward direction
    const forward = char.getForward();
    char.velocity.x = forward.x * char.currentSpeed;
    char.velocity.z = forward.z * char.currentSpeed;

    // Update position
    char.position.x += char.velocity.x * dt;
    char.position.z += char.velocity.z * dt;
  }

  private updateVertical(dt: number, input: InputState): void {
    const char = this.character;

    // Jump
    if (input.jump && char.isGrounded) {
      char.velocity.y = JUMP_FORCE;
      char.isGrounded = false;
      eventBus.emit(GameEvents.JUMP, char);
    }

    // Apply gravity
    if (!char.isGrounded) {
      char.velocity.y += GRAVITY * dt;
    }

    // Update vertical position
    char.position.y += char.velocity.y * dt;

    // Ground check (simple for now)
    if (char.position.y <= GROUND_LEVEL) {
      char.position.y = GROUND_LEVEL;
      if (!char.isGrounded && char.velocity.y < 0) {
        eventBus.emit(GameEvents.LAND, char);
      }
      char.velocity.y = 0;
      char.isGrounded = true;
    }
  }

  /**
   * Get max dash speed based on character stats
   */
  private getDashSpeed(): number {
    const speedBonus = this.character.stats.speed * SPEED_MULTIPLIER;
    return BASE_DASH_SPEED + speedBonus;
  }

  /**
   * Get max speed (for fury mode)
   */
  private getMaxSpeed(): number {
    return BASE_DASH_SPEED + 6 * SPEED_MULTIPLIER; // Max stat value
  }

  /**
   * Apply external force (e.g., from collision or boost pad)
   */
  applyForce(force: THREE.Vector3): void {
    this.character.velocity.add(force);
  }

  /**
   * Set position directly (for respawn/teleport)
   */
  setPosition(position: THREE.Vector3): void {
    this.character.position.copy(position);
    this.character.syncMeshToPhysics();
  }

  /**
   * Stop all movement
   */
  stop(): void {
    this.character.velocity.set(0, 0, 0);
    this.character.currentSpeed = 0;
    this.character.targetSpeed = 0;
  }
}
