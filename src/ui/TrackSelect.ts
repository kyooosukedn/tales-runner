import { TrackDefinition } from '@/types';
import { TRACKS } from '@/data/tracks';
import { eventBus, GameEvents } from '@/core/EventBus';

type SelectCallback = (track: TrackDefinition) => void;

/**
 * Track selection screen
 * Displays all available tracks with their info
 */
export class TrackSelect {
  private container: HTMLElement;
  private selectedIndex: number = 0;
  private onSelect: SelectCallback | null = null;
  private cards: HTMLElement[] = [];
  private isVisible: boolean = false;

  // Key handlers
  private keyHandler: (e: KeyboardEvent) => void;

  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'track-select';
    this.container.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      font-family: 'Segoe UI', Arial, sans-serif;
    `;

    this.createContent();
    document.body.appendChild(this.container);

    // Setup keyboard controls
    this.keyHandler = (e: KeyboardEvent) => this.handleKey(e);
  }

  private createContent(): void {
    // Title
    const title = document.createElement('h1');
    title.textContent = 'SELECT YOUR TRACK';
    title.style.cssText = `
      color: #fff;
      font-size: 48px;
      margin-bottom: 40px;
      text-shadow: 0 0 20px rgba(255,255,255,0.3);
      letter-spacing: 4px;
    `;
    this.container.appendChild(title);

    // Tracks container
    const tracksContainer = document.createElement('div');
    tracksContainer.style.cssText = `
      display: flex;
      gap: 30px;
      justify-content: center;
      flex-wrap: wrap;
      max-width: 1000px;
    `;

    // Create track cards
    TRACKS.forEach((track, index) => {
      const card = this.createTrackCard(track, index);
      this.cards.push(card);
      tracksContainer.appendChild(card);
    });

    this.container.appendChild(tracksContainer);

    // Instructions
    const instructions = document.createElement('div');
    instructions.style.cssText = `
      color: #aaa;
      font-size: 18px;
      margin-top: 40px;
      text-align: center;
    `;
    instructions.innerHTML = `
      <span style="color: #fff;">Arrow Keys</span> or <span style="color: #fff;">Click</span> to select
      <br><br>
      <span style="color: #4ecdc4; font-size: 24px;">Press SPACE to race</span>
    `;
    this.container.appendChild(instructions);

    // Update initial selection
    this.updateSelection();
  }

  private createTrackCard(track: TrackDefinition, index: number): HTMLElement {
    const card = document.createElement('div');
    card.className = 'track-card';
    card.style.cssText = `
      width: 300px;
      background: rgba(255,255,255,0.1);
      border: 3px solid rgba(255,255,255,0.2);
      border-radius: 15px;
      padding: 25px;
      cursor: pointer;
      transition: all 0.2s ease;
      text-align: center;
    `;

    // Track icon (stylized)
    const icon = document.createElement('div');
    icon.style.cssText = `
      width: 100px;
      height: 100px;
      margin: 0 auto 20px;
      background: linear-gradient(135deg, #4ecdc4, #44a08d);
      border-radius: 15px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 48px;
      box-shadow: 0 0 20px rgba(78, 205, 196, 0.3);
    `;
    icon.textContent = '🏁';
    card.appendChild(icon);

    // Track name
    const name = document.createElement('div');
    name.textContent = track.name;
    name.style.cssText = `
      color: #fff;
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 10px;
    `;
    card.appendChild(name);

    // Difficulty stars
    const difficulty = document.createElement('div');
    difficulty.style.cssText = `
      color: #f39c12;
      font-size: 18px;
      margin-bottom: 15px;
    `;
    difficulty.textContent = '⭐'.repeat(track.difficulty);
    card.appendChild(difficulty);

    // Description
    const desc = document.createElement('div');
    desc.textContent = track.description;
    desc.style.cssText = `
      color: #aaa;
      font-size: 14px;
      margin-bottom: 15px;
      line-height: 1.4;
    `;
    card.appendChild(desc);

    // Laps info
    const laps = document.createElement('div');
    laps.style.cssText = `
      color: #4ecdc4;
      font-size: 16px;
      font-weight: bold;
    `;
    laps.textContent = `${track.laps} Laps`;
    card.appendChild(laps);

    // Click handler
    card.addEventListener('click', () => {
      eventBus.emit(GameEvents.ITEM_COLLECT, 'click');
      this.selectedIndex = index;
      this.updateSelection();
    });

    // Double click to confirm
    card.addEventListener('dblclick', () => {
      this.confirmSelection();
    });

    return card;
  }

  private updateSelection(): void {
    this.cards.forEach((card, index) => {
      if (index === this.selectedIndex) {
        card.style.borderColor = '#4ecdc4';
        card.style.background = 'rgba(78, 205, 196, 0.2)';
        card.style.transform = 'scale(1.05)';
        card.style.boxShadow = '0 0 30px rgba(78, 205, 196, 0.3)';
      } else {
        card.style.borderColor = 'rgba(255,255,255,0.2)';
        card.style.background = 'rgba(255,255,255,0.1)';
        card.style.transform = 'scale(1)';
        card.style.boxShadow = 'none';
      }
    });
  }

  private handleKey(e: KeyboardEvent): void {
    if (!this.isVisible) return;

    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.selectedIndex = (this.selectedIndex - 1 + TRACKS.length) % TRACKS.length;
        this.updateSelection();
        e.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.selectedIndex = (this.selectedIndex + 1) % TRACKS.length;
        this.updateSelection();
        e.preventDefault();
        break;
      case 'Space':
      case 'Enter':
        this.confirmSelection();
        e.preventDefault();
        break;
    }
  }

  private confirmSelection(): void {
    if (this.onSelect) {
      this.onSelect(TRACKS[this.selectedIndex]);
    }
  }

  /**
   * Show the track selection screen
   */
  show(callback: SelectCallback): void {
    this.onSelect = callback;
    this.isVisible = true;
    this.container.style.display = 'flex';
    this.selectedIndex = 0;
    this.updateSelection();
    window.addEventListener('keydown', this.keyHandler);
  }

  /**
   * Hide the track selection screen
   */
  hide(): void {
    this.isVisible = false;
    this.container.style.display = 'none';
    window.removeEventListener('keydown', this.keyHandler);
  }

  /**
   * Get currently selected track
   */
  getSelectedTrack(): TrackDefinition {
    return TRACKS[this.selectedIndex];
  }

  /**
   * Clean up
   */
  dispose(): void {
    window.removeEventListener('keydown', this.keyHandler);
    this.container.remove();
  }
}
