import { AudioManager } from '@/systems/AudioManager';

/**
 * Settings Menu - volume controls and game options
 */
export class SettingsMenu {
  private container: HTMLElement;
  private audio: AudioManager;
  private selectedIndex: number = 0;
  private isVisible: boolean = false;
  private onClose: (() => void) | null = null;

  // Settings values
  private masterVolume: number = 0.7;
  private sfxVolume: number = 0.5;
  private musicVolume: number = 0.3;

  // Key handler
  private keyHandler: (e: KeyboardEvent) => void;

  constructor(audio: AudioManager) {
    this.audio = audio;
    this.container = document.createElement('div');
    this.container.id = 'settings-menu';
    this.container.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0,0,0,0.85);
      backdrop-filter: blur(10px);
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 3000;
      font-family: 'Segoe UI', Arial, sans-serif;
    `;

    this.createContent();
    document.body.appendChild(this.container);

    this.keyHandler = (e: KeyboardEvent) => this.handleKey(e);
  }

  private createContent(): void {
    // Settings panel
    const panel = document.createElement('div');
    panel.style.cssText = `
      background: linear-gradient(135deg, #1a1a2e, #16213e);
      border: 3px solid rgba(78, 205, 196, 0.3);
      border-radius: 20px;
      padding: 40px;
      min-width: 400px;
      box-shadow: 0 0 50px rgba(0,0,0,0.5);
    `;

    // Title
    const title = document.createElement('h2');
    title.textContent = 'SETTINGS';
    title.style.cssText = `
      color: #fff;
      font-size: 36px;
      margin-bottom: 30px;
      text-align: center;
      letter-spacing: 4px;
    `;
    panel.appendChild(title);

    // Volume sliders container
    this.createVolumeSlider(panel, 'Master Volume', 'master', 0, 100, 70);
    this.createVolumeSlider(panel, 'Sound Effects', 'sfx', 0, 100, 50);
    this.createVolumeSlider(panel, 'Music', 'music', 0, 100, 30);

    // Controls info
    const controlsSection = document.createElement('div');
    controlsSection.style.cssText = `
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid rgba(255,255,255,0.1);
    `;

    const controlsTitle = document.createElement('div');
    controlsTitle.textContent = 'CONTROLS';
    controlsTitle.style.cssText = `
      color: #4ecdc4;
      font-size: 14px;
      margin-bottom: 15px;
      letter-spacing: 2px;
    `;
    controlsSection.appendChild(controlsTitle);

    const controlsList = document.createElement('div');
    controlsList.style.cssText = `
      color: rgba(255,255,255,0.7);
      font-size: 14px;
      line-height: 1.8;
    `;
    controlsList.innerHTML = `
      W/↑ Forward &nbsp; S/↓ Brake<br>
      A/← Left &nbsp; D/→ Right<br>
      SHIFT Dash &nbsp; SPACE Jump<br>
      E Use Item &nbsp; SHIFT+E Fury
    `;
    controlsSection.appendChild(controlsList);
    panel.appendChild(controlsSection);

    // Back button
    const backButton = document.createElement('button');
    backButton.textContent = '← BACK';
    backButton.className = 'settings-back';
    backButton.style.cssText = `
      margin-top: 25px;
      padding: 12px 40px;
      background: rgba(78, 205, 196, 0.2);
      border: 2px solid rgba(78, 205, 196, 0.4);
      border-radius: 10px;
      color: #4ecdc4;
      font-size: 16px;
      font-family: 'Segoe UI', Arial, sans-serif;
      cursor: pointer;
      transition: all 0.2s;
      width: 100%;
    `;

    backButton.addEventListener('mouseenter', () => {
      backButton.style.background = 'rgba(78, 205, 196, 0.4)';
    });
    backButton.addEventListener('mouseleave', () => {
      backButton.style.background = 'rgba(78, 205, 196, 0.2)';
    });
    backButton.addEventListener('click', () => this.close());

    panel.appendChild(backButton);
    this.container.appendChild(panel);
  }

  private createVolumeSlider(
    parent: HTMLElement,
    label: string,
    type: 'master' | 'sfx' | 'music',
    min: number,
    max: number,
    initial: number
  ): void {
    const row = document.createElement('div');
    row.style.cssText = `
      display: flex;
      align-items: center;
      margin-bottom: 20px;
      gap: 15px;
    `;

    const labelEl = document.createElement('div');
    labelEl.textContent = label;
    labelEl.style.cssText = `
      color: #fff;
      font-size: 16px;
      min-width: 120px;
    `;

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = min.toString();
    slider.max = max.toString();
    slider.value = initial.toString();
    slider.style.cssText = `
      flex: 1;
      height: 8px;
      -webkit-appearance: none;
      background: rgba(255,255,255,0.1);
      border-radius: 4px;
      cursor: pointer;
    `;

    // Style the slider thumb
    const style = document.createElement('style');
    style.textContent = `
      input[type="range"]::-webkit-slider-thumb {
        -webkit-appearance: none;
        width: 20px;
        height: 20px;
        background: #4ecdc4;
        border-radius: 50%;
        cursor: pointer;
        box-shadow: 0 0 10px rgba(78, 205, 196, 0.5);
      }
      input[type="range"]::-moz-range-thumb {
        width: 20px;
        height: 20px;
        background: #4ecdc4;
        border-radius: 50%;
        cursor: pointer;
        border: none;
        box-shadow: 0 0 10px rgba(78, 205, 196, 0.5);
      }
    `;
    document.head.appendChild(style);

    const valueDisplay = document.createElement('div');
    valueDisplay.textContent = `${initial}%`;
    valueDisplay.style.cssText = `
      color: #4ecdc4;
      font-size: 16px;
      min-width: 40px;
      text-align: right;
    `;

    slider.addEventListener('input', () => {
      const value = parseInt(slider.value);
      valueDisplay.textContent = `${value}%`;
      this.setVolume(type, value / 100);
    });

    row.appendChild(labelEl);
    row.appendChild(slider);
    row.appendChild(valueDisplay);
    parent.appendChild(row);
  }

  private setVolume(type: 'master' | 'sfx' | 'music', value: number): void {
    switch (type) {
      case 'master':
        this.masterVolume = value;
        this.audio.setMasterVolume(value);
        break;
      case 'sfx':
        this.sfxVolume = value;
        this.audio.setSfxVolume(value);
        break;
      case 'music':
        this.musicVolume = value;
        this.audio.setMusicVolume(value);
        break;
    }
  }

  private handleKey(e: KeyboardEvent): void {
    if (!this.isVisible) return;

    if (e.code === 'Escape' || e.code === 'Space') {
      this.close();
      e.preventDefault();
    }
  }

  /**
   * Show settings menu
   */
  show(onClose: () => void): void {
    this.onClose = onClose;
    this.isVisible = true;
    this.container.style.display = 'flex';
    window.addEventListener('keydown', this.keyHandler);
  }

  /**
   * Hide settings menu
   */
  close(): void {
    this.isVisible = false;
    this.container.style.display = 'none';
    window.removeEventListener('keydown', this.keyHandler);
    if (this.onClose) {
      this.onClose();
    }
  }

  /**
   * Clean up
   */
  dispose(): void {
    window.removeEventListener('keydown', this.keyHandler);
    this.container.remove();
  }
}
