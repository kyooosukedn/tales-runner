import { CharacterDefinition, TrackDefinition } from '@/types';
import { CHARACTERS } from '@/data/characters';
import { TRACKS } from '@/data/tracks';
import { eventBus, GameEvents } from '@/core/EventBus';

type SelectCallback = (character: CharacterDefinition, track: TrackDefinition) => void;

/**
 * Character selection screen
 * Displays all available characters with their stats
 */
export class CharacterSelect {
  private container: HTMLElement;
  private selectedIndex: number = 0;
  private trackIndex: number = 0;
  private onSelect: SelectCallback | null = null;
  private cards: HTMLElement[] = [];
  private trackDisplay: HTMLElement | null = null;
  private isVisible: boolean = false;

  // Key handlers
  private keyHandler: (e: KeyboardEvent) => void;

  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'character-select';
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
    title.textContent = 'SELECT YOUR RUNNER';
    title.style.cssText = `
      color: #fff;
      font-size: 48px;
      margin-bottom: 40px;
      text-shadow: 0 0 20px rgba(255,255,255,0.3);
      letter-spacing: 4px;
    `;
    this.container.appendChild(title);

    // Characters container
    const charsContainer = document.createElement('div');
    charsContainer.style.cssText = `
      display: flex;
      gap: 20px;
      justify-content: center;
      flex-wrap: wrap;
      max-width: 900px;
    `;

    // Create character cards
    CHARACTERS.forEach((char, index) => {
      const card = this.createCharacterCard(char, index);
      this.cards.push(card);
      charsContainer.appendChild(card);
    });

    this.container.appendChild(charsContainer);

    // Instructions
    const instructions = document.createElement('div');
    instructions.style.cssText = `
      color: #aaa;
      font-size: 18px;
      margin-top: 40px;
      text-align: center;
    `;
    instructions.innerHTML = `
      <span style="color: #fff;">← →</span> Select Character
      <br>
      <span style="color: #fff;">↑ ↓</span> Select Track
      <br><br>
      <span style="color: #4ecdc4; font-size: 24px;">Press SPACE to start</span>
    `;
    this.container.appendChild(instructions);

    // Track display at bottom
    this.trackDisplay = document.createElement('div');
    this.trackDisplay.style.cssText = `
      position: absolute;
      bottom: 30px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0,0,0,0.5);
      padding: 15px 30px;
      border-radius: 10px;
      text-align: center;
      border: 2px solid rgba(255,255,255,0.2);
    `;
    this.updateTrackDisplay();
    this.container.appendChild(this.trackDisplay!);

    // Update initial selection
    this.updateSelection();
  }

  private createCharacterCard(char: CharacterDefinition, index: number): HTMLElement {
    const card = document.createElement('div');
    card.className = 'character-card';
    card.style.cssText = `
      width: 180px;
      background: rgba(255,255,255,0.1);
      border: 3px solid rgba(255,255,255,0.2);
      border-radius: 15px;
      padding: 20px;
      cursor: pointer;
      transition: all 0.2s ease;
      text-align: center;
    `;

    // Character preview (colored circle representing the character)
    const preview = document.createElement('div');
    const colorHex = '#' + char.color.toString(16).padStart(6, '0');
    preview.style.cssText = `
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background: ${colorHex};
      margin: 0 auto 15px;
      box-shadow: 0 0 20px ${colorHex}40;
      border: 3px solid rgba(255,255,255,0.3);
    `;
    card.appendChild(preview);

    // Name
    const name = document.createElement('div');
    name.textContent = char.name;
    name.style.cssText = `
      color: #fff;
      font-size: 20px;
      font-weight: bold;
      margin-bottom: 15px;
    `;
    card.appendChild(name);

    // Stats
    const stats = document.createElement('div');
    stats.style.cssText = `
      text-align: left;
      font-size: 12px;
    `;

    const statNames = ['Speed', 'Accel', 'Power', 'Control'];
    const statValues = [char.stats.speed, char.stats.acceleration, char.stats.power, char.stats.control];

    statNames.forEach((statName, i) => {
      const statRow = document.createElement('div');
      statRow.style.cssText = `
        display: flex;
        align-items: center;
        margin-bottom: 5px;
      `;

      const label = document.createElement('span');
      label.textContent = statName;
      label.style.cssText = `
        color: #aaa;
        width: 55px;
      `;

      const barContainer = document.createElement('div');
      barContainer.style.cssText = `
        flex: 1;
        height: 8px;
        background: rgba(255,255,255,0.1);
        border-radius: 4px;
        overflow: hidden;
      `;

      const bar = document.createElement('div');
      const percent = (statValues[i] / 6) * 100; // Max stat is 6
      bar.style.cssText = `
        width: ${percent}%;
        height: 100%;
        background: linear-gradient(90deg, ${colorHex}, ${colorHex}aa);
        border-radius: 4px;
      `;
      barContainer.appendChild(bar);

      statRow.appendChild(label);
      statRow.appendChild(barContainer);
      stats.appendChild(statRow);
    });

    card.appendChild(stats);

    // Fury bonus
    const fury = document.createElement('div');
    fury.style.cssText = `
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid rgba(255,255,255,0.1);
      color: #f39c12;
      font-size: 11px;
    `;
    const bonusText = this.getFuryBonusText(char);
    fury.textContent = bonusText;
    card.appendChild(fury);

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

  private getFuryBonusText(char: CharacterDefinition): string {
    const { type, value } = char.furyBonus;
    const sign = value >= 0 ? '+' : '';
    switch (type) {
      case 'duration': return `Fury: ${sign}${value}% Duration`;
      case 'gain': return `Fury: ${sign}${value}% Rage Gain`;
      case 'evasion': return `Fury: ${sign}${value}% Evasion`;
      case 'transform': return `Fury: ${sign}${value}% Recovery`;
      default: return '';
    }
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
        this.selectedIndex = (this.selectedIndex - 1 + CHARACTERS.length) % CHARACTERS.length;
        this.updateSelection();
        e.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.selectedIndex = (this.selectedIndex + 1) % CHARACTERS.length;
        this.updateSelection();
        e.preventDefault();
        break;
      case 'ArrowUp':
        this.trackIndex = (this.trackIndex - 1 + TRACKS.length) % TRACKS.length;
        this.updateTrackDisplay();
        e.preventDefault();
        break;
      case 'ArrowDown':
        this.trackIndex = (this.trackIndex + 1) % TRACKS.length;
        this.updateTrackDisplay();
        e.preventDefault();
        break;
      case 'Space':
      case 'Enter':
        this.confirmSelection();
        e.preventDefault();
        break;
    }
  }

  private updateTrackDisplay(): void {
    if (!this.trackDisplay) return;

    const track = TRACKS[this.trackIndex];
    const difficultyStars = '⭐'.repeat(track.difficulty);

    this.trackDisplay.innerHTML = `
      <div style="color: #aaa; font-size: 12px; margin-bottom: 5px;">TRACK</div>
      <div style="color: #fff; font-size: 20px; font-weight: bold;">${track.name}</div>
      <div style="color: #f39c12; font-size: 14px; margin-top: 5px;">${difficultyStars}</div>
      <div style="color: #4ecdc4; font-size: 14px; margin-top: 5px;">${track.laps} Laps</div>
    `;
  }

  private confirmSelection(): void {
    if (this.onSelect) {
      this.onSelect(CHARACTERS[this.selectedIndex], TRACKS[this.trackIndex]);
    }
  }

  /**
   * Show the character selection screen
   */
  show(callback: SelectCallback): void {
    this.onSelect = callback;
    this.isVisible = true;
    this.container.style.display = 'flex';
    this.selectedIndex = 0;
    this.trackIndex = 0;
    this.updateSelection();
    this.updateTrackDisplay();
    window.addEventListener('keydown', this.keyHandler);
  }

  /**
   * Hide the character selection screen
   */
  hide(): void {
    this.isVisible = false;
    this.container.style.display = 'none';
    window.removeEventListener('keydown', this.keyHandler);
  }

  /**
   * Get currently selected character
   */
  getSelectedCharacter(): CharacterDefinition {
    return CHARACTERS[this.selectedIndex];
  }

  /**
   * Clean up
   */
  dispose(): void {
    window.removeEventListener('keydown', this.keyHandler);
    this.container.remove();
  }
}
