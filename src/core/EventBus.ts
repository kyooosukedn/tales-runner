type EventCallback = (...args: unknown[]) => void;

/**
 * Simple event bus for decoupled communication between systems
 */
export class EventBus {
  private listeners: Map<string, Set<EventCallback>> = new Map();

  /**
   * Subscribe to an event
   */
  on(event: string, callback: EventCallback): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    // Return unsubscribe function
    return () => this.off(event, callback);
  }

  /**
   * Unsubscribe from an event
   */
  off(event: string, callback: EventCallback): void {
    this.listeners.get(event)?.delete(callback);
  }

  /**
   * Emit an event to all listeners
   */
  emit(event: string, ...args: unknown[]): void {
    this.listeners.get(event)?.forEach(callback => {
      try {
        callback(...args);
      } catch (error) {
        console.error(`Error in event listener for "${event}":`, error);
      }
    });
  }

  /**
   * Subscribe to an event only once
   */
  once(event: string, callback: EventCallback): () => void {
    const wrapper = (...args: unknown[]) => {
      this.off(event, wrapper);
      callback(...args);
    };
    return this.on(event, wrapper);
  }

  /**
   * Remove all listeners for an event (or all events if no event specified)
   */
  clear(event?: string): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }
}

// Global event bus instance
export const eventBus = new EventBus();

// Event names as constants to avoid typos
export const GameEvents = {
  // Game lifecycle
  GAME_START: 'game:start',
  GAME_PAUSE: 'game:pause',
  GAME_RESUME: 'game:resume',

  // Race events
  RACE_COUNTDOWN: 'race:countdown',
  RACE_START: 'race:start',
  RACE_FINISH: 'race:finish',
  CHECKPOINT_REACHED: 'race:checkpoint',
  LAP_COMPLETE: 'race:lap',

  // Character events
  DASH_START: 'character:dashStart',
  DASH_END: 'character:dashEnd',
  DASH_EXHAUSTED: 'character:dashExhausted',
  JUMP: 'character:jump',
  LAND: 'character:land',

  // Fury events
  FURY_READY: 'fury:ready',
  FURY_ACTIVATE: 'fury:activate',
  FURY_END: 'fury:end',
  RAGE_GAIN: 'fury:rageGain',

  // Item events
  ITEM_COLLECT: 'item:collect',
  ITEM_USE: 'item:use',

  // Collision events
  PLAYER_COLLISION: 'collision:player',
  OBSTACLE_HIT: 'collision:obstacle',
  BOOST_PAD: 'collision:boost',

  // Network events
  PLAYER_JOIN: 'network:playerJoin',
  PLAYER_LEAVE: 'network:playerLeave',
  CONNECTED: 'network:connected',
  DISCONNECTED: 'network:disconnected',
};
