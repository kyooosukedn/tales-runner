import { InputState } from '@/types';

/**
 * Handles keyboard input and provides current input state
 */
export class InputSystem {
  private keys: Set<string> = new Set();
  private state: InputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    dash: false,
    jump: false,
    item: false,
  };

  // Track jump press to only trigger once per press
  private jumpPressed: boolean = false;
  private itemPressed: boolean = false;

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    window.addEventListener('blur', () => this.onBlur());
  }

  private onKeyDown(e: KeyboardEvent): void {
    // Prevent default for game keys
    if (this.isGameKey(e.code)) {
      e.preventDefault();
    }
    this.keys.add(e.code);
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);

    // Reset press flags on key release
    if (e.code === 'Space') {
      this.jumpPressed = false;
    }
    if (e.code === 'KeyE') {
      this.itemPressed = false;
    }
  }

  private onBlur(): void {
    // Clear all keys when window loses focus
    this.keys.clear();
    this.jumpPressed = false;
    this.itemPressed = false;
  }

  private isGameKey(code: string): boolean {
    return [
      'KeyW', 'KeyA', 'KeyS', 'KeyD',
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'Space', 'ShiftLeft', 'ShiftRight', 'KeyE',
    ].includes(code);
  }

  /**
   * Update input state - call once per frame
   */
  update(): InputState {
    this.state.forward = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    this.state.backward = this.keys.has('KeyS') || this.keys.has('ArrowDown');
    this.state.left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    this.state.right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    this.state.dash = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    // Jump only triggers once per press
    const jumpHeld = this.keys.has('Space');
    this.state.jump = jumpHeld && !this.jumpPressed;
    if (jumpHeld) this.jumpPressed = true;

    // Item only triggers once per press
    const itemHeld = this.keys.has('KeyE');
    this.state.item = itemHeld && !this.itemPressed;
    if (itemHeld) this.itemPressed = true;

    return this.state;
  }

  /**
   * Get current input state without updating
   */
  getState(): InputState {
    return { ...this.state };
  }

  /**
   * Get horizontal input as -1, 0, or 1
   */
  getHorizontal(): number {
    let h = 0;
    if (this.state.left) h -= 1;
    if (this.state.right) h += 1;
    return h;
  }

  /**
   * Get vertical input as -1, 0, or 1
   */
  getVertical(): number {
    let v = 0;
    if (this.state.backward) v -= 1;
    if (this.state.forward) v += 1;
    return v;
  }

  /**
   * Check if fury activation combo is pressed (Dash + Item)
   */
  isFuryActivate(): boolean {
    return this.state.dash && this.state.item;
  }

  /**
   * Clean up event listeners
   */
  dispose(): void {
    window.removeEventListener('keydown', (e) => this.onKeyDown(e));
    window.removeEventListener('keyup', (e) => this.onKeyUp(e));
    window.removeEventListener('blur', () => this.onBlur());
  }
}
