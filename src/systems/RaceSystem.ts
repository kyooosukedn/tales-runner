import * as THREE from 'three';
import { Character } from '@/entities/Character';
import { RacePhase, RaceState, PlayerRaceState } from '@/types';
import { eventBus, GameEvents } from '@/core/EventBus';
import {
  RACE_COUNTDOWN_DURATION,
  RACE_DEFAULT_LAPS,
  CHECKPOINT_WIDTH,
  CHECKPOINT_DEPTH,
} from '@/utils/constants';

interface Checkpoint {
  position: THREE.Vector3;
  width: number;
  depth: number;
  index: number;
}

/**
 * Race system - manages race state, countdown, laps, and timing
 */
export class RaceSystem {
  private player: Character;
  private raceState: RaceState;
  private playerState: PlayerRaceState;
  private checkpoints: Checkpoint[] = [];
  private finishLine: Checkpoint | null = null;

  // Track player's last Z position to detect crossing
  private lastPlayerZ: number = 0;

  constructor(player: Character, totalLaps: number = RACE_DEFAULT_LAPS) {
    this.player = player;

    this.raceState = {
      phase: 'waiting',
      countdown: RACE_COUNTDOWN_DURATION,
      elapsedTime: 0,
      laps: 0,
      totalLaps: totalLaps,
    };

    this.playerState = {
      checkpoint: 0,
      lap: 0,
      finished: false,
      finishTime: 0,
      position: 1,
    };

    this.lastPlayerZ = player.position.z;
  }

  /**
   * Register a checkpoint for lap validation
   */
  addCheckpoint(position: THREE.Vector3, index: number): void {
    this.checkpoints.push({
      position: position.clone(),
      width: CHECKPOINT_WIDTH,
      depth: CHECKPOINT_DEPTH,
      index,
    });
    // Sort by index
    this.checkpoints.sort((a, b) => a.index - b.index);
  }

  /**
   * Register the finish line
   */
  setFinishLine(position: THREE.Vector3): void {
    this.finishLine = {
      position: position.clone(),
      width: CHECKPOINT_WIDTH,
      depth: CHECKPOINT_DEPTH,
      index: -1, // Special index for finish line
    };
  }

  /**
   * Start the countdown sequence
   */
  startCountdown(): void {
    if (this.raceState.phase !== 'waiting') return;

    this.raceState.phase = 'countdown';
    this.raceState.countdown = RACE_COUNTDOWN_DURATION;
    eventBus.emit(GameEvents.RACE_COUNTDOWN, this.raceState.countdown);
  }

  /**
   * Start the race (called after countdown)
   */
  private startRace(): void {
    this.raceState.phase = 'racing';
    this.raceState.elapsedTime = 0;
    this.playerState.lap = 1;
    this.playerState.checkpoint = 0;
    eventBus.emit(GameEvents.RACE_START);
  }

  /**
   * Check if player crossed a checkpoint
   */
  private checkCheckpoints(): void {
    const playerPos = this.player.position;

    // Check each checkpoint
    for (const cp of this.checkpoints) {
      if (this.playerState.checkpoint >= cp.index) continue; // Already passed

      // Check if player is within checkpoint bounds
      if (
        Math.abs(playerPos.x - cp.position.x) < cp.width / 2 &&
        Math.abs(playerPos.z - cp.position.z) < cp.depth / 2
      ) {
        this.playerState.checkpoint = cp.index;
        eventBus.emit(GameEvents.CHECKPOINT_REACHED, cp.index);
      }
    }
  }

  /**
   * Check if player crossed finish line
   */
  private checkFinishLine(): void {
    if (!this.finishLine) return;

    const playerPos = this.player.position;
    const finishZ = this.finishLine.position.z;

    // Detect crossing (player was before, now after)
    const crossedForward = this.lastPlayerZ < finishZ && playerPos.z >= finishZ;

    // Check if within finish line width
    const withinWidth = Math.abs(playerPos.x - this.finishLine.position.x) < this.finishLine.width / 2;

    if (crossedForward && withinWidth) {
      // Must have passed all checkpoints to count the lap
      if (this.playerState.checkpoint >= this.checkpoints.length) {
        this.completeLap();
      }
    }

    this.lastPlayerZ = playerPos.z;
  }

  /**
   * Complete a lap
   */
  private completeLap(): void {
    this.playerState.lap++;
    this.playerState.checkpoint = 0; // Reset checkpoints for next lap

    eventBus.emit(GameEvents.LAP_COMPLETE, this.playerState.lap - 1);

    // Check if race finished
    if (this.playerState.lap > this.raceState.totalLaps) {
      this.finishRace();
    }
  }

  /**
   * Finish the race
   */
  private finishRace(): void {
    this.raceState.phase = 'finished';
    this.playerState.finished = true;
    this.playerState.finishTime = this.raceState.elapsedTime;
    eventBus.emit(GameEvents.RACE_FINISH, this.playerState.finishTime);
  }

  /**
   * Reset race to waiting state
   */
  reset(): void {
    this.raceState.phase = 'waiting';
    this.raceState.countdown = RACE_COUNTDOWN_DURATION;
    this.raceState.elapsedTime = 0;
    this.raceState.laps = 0;

    this.playerState.checkpoint = 0;
    this.playerState.lap = 0;
    this.playerState.finished = false;
    this.playerState.finishTime = 0;
    this.playerState.position = 1;

    this.lastPlayerZ = this.player.position.z;
  }

  /**
   * Update race system
   */
  update(dt: number): void {
    switch (this.raceState.phase) {
      case 'waiting':
        // Do nothing, waiting for startCountdown()
        break;

      case 'countdown':
        this.raceState.countdown -= dt;

        // Emit countdown events at each second
        const secondsLeft = Math.ceil(this.raceState.countdown);
        if (secondsLeft !== Math.ceil(this.raceState.countdown + dt)) {
          eventBus.emit(GameEvents.RACE_COUNTDOWN, secondsLeft);
        }

        if (this.raceState.countdown <= 0) {
          this.startRace();
        }
        break;

      case 'racing':
        this.raceState.elapsedTime += dt;
        this.checkCheckpoints();
        this.checkFinishLine();
        break;

      case 'finished':
        // Race complete, do nothing
        break;
    }
  }

  /**
   * Check if player can move (not during countdown)
   */
  canPlayerMove(): boolean {
    return this.raceState.phase === 'racing' || this.raceState.phase === 'finished';
  }

  /**
   * Check if race is active
   */
  isRacing(): boolean {
    return this.raceState.phase === 'racing';
  }

  // Getters for UI
  getPhase(): RacePhase {
    return this.raceState.phase;
  }

  getCountdown(): number {
    return Math.ceil(this.raceState.countdown);
  }

  getElapsedTime(): number {
    return this.raceState.elapsedTime;
  }

  getCurrentLap(): number {
    return Math.min(this.playerState.lap, this.raceState.totalLaps);
  }

  getTotalLaps(): number {
    return this.raceState.totalLaps;
  }

  getFinishTime(): number {
    return this.playerState.finishTime;
  }

  isFinished(): boolean {
    return this.playerState.finished;
  }

  /**
   * Format time as MM:SS.mmm
   */
  static formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
  }
}
