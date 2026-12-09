import { eventBus, GameEvents } from '@/core/EventBus';

type MenuAction = 'play' | 'settings' | 'quit';

/**
 * Main Menu - title screen with game branding
 */
export class MainMenu {
  private container: HTMLElement;
  private selectedIndex: number = 0;
  private isVisible: boolean = false;
  private onAction: ((action: MenuAction) => void) | null = null;
  private lastActionTime: number = 0;
  private actionCooldown: number = 300; // ms between actions

  // Menu options
  private options: { label: string; action: MenuAction; icon: string }[] = [
    { label: 'PLAY', action: 'play', icon: '🏁' },
    { label: 'SETTINGS', action: 'settings', icon: '⚙️' },
  ];

  // Key handler
  private keyHandler: (e: KeyboardEvent) => void;

  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'main-menu';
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
      z-index: 10000;
      font-family: 'Segoe UI', Arial, sans-serif;
      overflow: hidden;
      pointer-events: auto;
    `;

    this.createContent();
    document.body.appendChild(this.container);

    // Setup keyboard controls
    this.keyHandler = (e: KeyboardEvent) => this.handleKey(e);
  }

  private createContent(): void {
    // Animated background particles
    this.createParticles();

    // Title section
    const titleSection = document.createElement('div');
    titleSection.style.cssText = `
      text-align: center;
      margin-bottom: 60px;
      animation: fadeInDown 1s ease-out;
    `;

    const title = document.createElement('h1');
    title.textContent = 'TALES RUNNER';
    title.style.cssText = `
      font-size: 72px;
      font-weight: bold;
      color: #fff;
      text-shadow: 0 0 30px rgba(78, 205, 196, 0.5),
                   0 4px 0 #0f3460,
                   0 8px 20px rgba(0,0,0,0.5);
      letter-spacing: 8px;
      margin-bottom: 10px;
    `;

    const subtitle = document.createElement('div');
    subtitle.textContent = 'Web Edition';
    subtitle.style.cssText = `
      font-size: 24px;
      color: #4ecdc4;
      letter-spacing: 6px;
      text-shadow: 0 2px 10px rgba(78, 205, 196, 0.3);
    `;

    titleSection.appendChild(title);
    titleSection.appendChild(subtitle);
    this.container.appendChild(titleSection);

    // Menu options
    const menuContainer = document.createElement('div');
    menuContainer.className = 'menu-options';
    menuContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 15px;
      animation: fadeInUp 1s ease-out 0.3s both;
    `;

    this.options.forEach((option, index) => {
      const button = document.createElement('button');
      button.className = 'menu-button';
      button.dataset.index = index.toString();
      button.innerHTML = `
        <span style="font-size: 32px; margin-right: 15px;">${option.icon}</span>
        <span style="font-size: 28px; font-weight: bold;">${option.label}</span>
      `;
      button.style.cssText = `
        padding: 20px 60px;
        background: rgba(255,255,255,0.1);
        border: 3px solid rgba(255,255,255,0.2);
        border-radius: 15px;
        color: #fff;
        font-size: 24px;
        font-family: 'Segoe UI', Arial, sans-serif;
        cursor: pointer;
        transition: all 0.2s ease;
        min-width: 280px;
        text-align: left;
        backdrop-filter: blur(10px);
      `;

      button.addEventListener('mouseenter', () => {
        this.selectedIndex = index;
        this.updateSelection();
      });

      button.addEventListener('click', (e) => {
        e.preventDefault();
        this.selectOption();
      });

      menuContainer.appendChild(button);
    });

    this.container.appendChild(menuContainer);

    // Footer
    const footer = document.createElement('div');
    footer.style.cssText = `
      position: absolute;
      bottom: 30px;
      color: rgba(255,255,255,0.4);
      font-size: 14px;
      text-align: center;
    `;
    footer.innerHTML = `
      Press SPACE or ENTER to select<br>
      Use ↑↓ or W/S to navigate
    `;
    this.container.appendChild(footer);

    // Add CSS animations
    this.addStyles();
  }

  private createParticles(): void {
    const particleCount = 50;
    for (let i = 0; i < particleCount; i++) {
      const particle = document.createElement('div');
      particle.style.cssText = `
        position: absolute;
        width: ${Math.random() * 4 + 2}px;
        height: ${Math.random() * 4 + 2}px;
        background: rgba(78, 205, 196, ${Math.random() * 0.3 + 0.1});
        border-radius: 50%;
        left: ${Math.random() * 100}%;
        top: ${Math.random() * 100}%;
        animation: float ${Math.random() * 10 + 10}s linear infinite;
        animation-delay: ${Math.random() * 5}s;
      `;
      this.container.appendChild(particle);
    }
  }

  private addStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes fadeInDown {
        from {
          opacity: 0;
          transform: translateY(-30px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @keyframes fadeInUp {
        from {
          opacity: 0;
          transform: translateY(30px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @keyframes float {
        0%, 100% {
          transform: translateY(0) rotate(0deg);
        }
        25% {
          transform: translateY(-20px) rotate(90deg);
        }
        50% {
          transform: translateY(0) rotate(180deg);
        }
        75% {
          transform: translateY(20px) rotate(270deg);
        }
      }

      .menu-button:hover {
        background: rgba(78, 205, 196, 0.3);
        border-color: #4ecdc4;
        transform: scale(1.05);
        box-shadow: 0 0 30px rgba(78, 205, 196, 0.3);
      }

      .menu-button.selected {
        background: rgba(78, 205, 196, 0.3);
        border-color: #4ecdc4;
        box-shadow: 0 0 30px rgba(78, 205, 196, 0.3);
      }
    `;
    document.head.appendChild(style);
  }

  private updateSelection(): void {
    const buttons = this.container.querySelectorAll('.menu-button');
    buttons.forEach((btn, i) => {
      if (i === this.selectedIndex) {
        btn.classList.add('selected');
      } else {
        btn.classList.remove('selected');
      }
    });
  }

  private handleKey(e: KeyboardEvent): void {
    if (!this.isVisible) return;

    switch (e.code) {
      case 'ArrowUp':
      case 'KeyW':
        this.selectedIndex = (this.selectedIndex - 1 + this.options.length) % this.options.length;
        this.updateSelection();
        e.preventDefault();
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.selectedIndex = (this.selectedIndex + 1) % this.options.length;
        this.updateSelection();
        e.preventDefault();
        break;
      case 'Space':
      case 'Enter':
        this.selectOption();
        e.preventDefault();
        break;
      case 'Escape':
        // For web, ESC does nothing in main menu
        e.preventDefault();
        break;
    }
  }

  private selectOption(): void {
    // Prevent multiple rapid selections
    const now = performance.now();
    if (now - this.lastActionTime < this.actionCooldown) {
      return;
    }
    this.lastActionTime = now;

    const option = this.options[this.selectedIndex];
    eventBus.emit(GameEvents.ITEM_USE, option.action);

    if (this.onAction) {
      this.onAction(option.action);
    }
  }

  /**
   * Show the main menu
   */
  show(callback: (action: MenuAction) => void): void {
    this.onAction = callback;
    this.isVisible = true;
    this.selectedIndex = 0;
    this.updateSelection();
    this.container.style.display = 'flex';
    window.addEventListener('keydown', this.keyHandler);
  }

  /**
   * Hide the main menu
   */
  hide(): void {
    this.isVisible = false;
    this.container.style.display = 'none';
    window.removeEventListener('keydown', this.keyHandler);
  }

  /**
   * Clean up
   */
  dispose(): void {
    window.removeEventListener('keydown', this.keyHandler);
    this.container.remove();
  }
}
