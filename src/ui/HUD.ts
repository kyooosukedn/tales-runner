import { Character } from '@/entities/Character';
import { DashSystem } from '@/systems/DashSystem';
import { FurySystem } from '@/systems/FurySystem';
import { DEBUG_MODE } from '@/utils/constants';

/**
 * In-game HUD overlay
 * Displays dash gauge, rage gauge, speed, position, etc.
 */
export class HUD {
  private container: HTMLElement;
  private debugInfo: HTMLElement | null;

  // HUD elements
  private dashGauge: HTMLElement | null = null;
  private rageGauge: HTMLElement | null = null;
  private speedDisplay: HTMLElement | null = null;
  private furyIndicator: HTMLElement | null = null;

  constructor() {
    this.container = document.getElementById('hud') || document.body;
    this.debugInfo = document.getElementById('debug-info');
    this.createHUDElements();
  }

  private createHUDElements(): void {
    // Create gauge container (bottom center)
    const gaugeContainer = document.createElement('div');
    gaugeContainer.id = 'gauge-container';
    gaugeContainer.style.cssText = `
      position: absolute;
      bottom: 30px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    `;

    // Circular gauge container
    const circleContainer = document.createElement('div');
    circleContainer.style.cssText = `
      width: 100px;
      height: 100px;
      position: relative;
    `;

    // Rage gauge (left half - red)
    this.rageGauge = document.createElement('div');
    this.rageGauge.id = 'rage-gauge';
    this.rageGauge.style.cssText = `
      position: absolute;
      width: 50px;
      height: 100px;
      left: 0;
      overflow: hidden;
    `;
    this.rageGauge.innerHTML = `
      <svg width="100" height="100" style="position: absolute; left: 0;">
        <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="8"/>
        <circle id="rage-fill" cx="50" cy="50" r="45" fill="none" stroke="#e74c3c" stroke-width="8"
          stroke-dasharray="141.37" stroke-dashoffset="141.37"
          transform="rotate(-90 50 50)"
          style="transition: stroke-dashoffset 0.1s;"/>
      </svg>
    `;

    // Dash gauge (right half - blue)
    this.dashGauge = document.createElement('div');
    this.dashGauge.id = 'dash-gauge';
    this.dashGauge.style.cssText = `
      position: absolute;
      width: 50px;
      height: 100px;
      right: 0;
      overflow: hidden;
    `;
    this.dashGauge.innerHTML = `
      <svg width="100" height="100" style="position: absolute; right: 0;">
        <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="8"/>
        <circle id="dash-fill" cx="50" cy="50" r="45" fill="none" stroke="#3498db" stroke-width="8"
          stroke-dasharray="141.37" stroke-dashoffset="0"
          transform="rotate(90 50 50)"
          style="transition: stroke-dashoffset 0.1s;"/>
      </svg>
    `;

    // Center indicator (fury ready)
    this.furyIndicator = document.createElement('div');
    this.furyIndicator.id = 'fury-indicator';
    this.furyIndicator.style.cssText = `
      position: absolute;
      width: 40px;
      height: 40px;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      border-radius: 50%;
      background: rgba(0,0,0,0.5);
      border: 3px solid rgba(255,255,255,0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      transition: all 0.2s;
    `;

    circleContainer.appendChild(this.rageGauge);
    circleContainer.appendChild(this.dashGauge);
    circleContainer.appendChild(this.furyIndicator);

    // Speed display
    this.speedDisplay = document.createElement('div');
    this.speedDisplay.id = 'speed-display';
    this.speedDisplay.style.cssText = `
      color: white;
      font-size: 14px;
      text-shadow: 1px 1px 2px black;
    `;

    gaugeContainer.appendChild(circleContainer);
    gaugeContainer.appendChild(this.speedDisplay);
    this.container.appendChild(gaugeContainer);

    // Controls hint (top right)
    const controlsHint = document.createElement('div');
    controlsHint.style.cssText = `
      position: absolute;
      top: 10px;
      right: 10px;
      color: white;
      font-size: 12px;
      background: rgba(0,0,0,0.5);
      padding: 10px;
      border-radius: 5px;
      line-height: 1.6;
    `;
    controlsHint.innerHTML = `
      <strong>Controls:</strong><br>
      WASD / Arrows - Move<br>
      SHIFT - Dash<br>
      SPACE - Jump<br>
      E - Use Item<br>
      SHIFT+E - Fury
    `;
    this.container.appendChild(controlsHint);
  }

  /**
   * Update HUD with current game state
   */
  update(
    character: Character,
    dashSystem: DashSystem,
    furySystem: FurySystem
  ): void {
    // Update dash gauge
    const dashPercent = dashSystem.getDashPercent();
    const dashFill = document.getElementById('dash-fill');
    if (dashFill) {
      // 141.37 is half circumference (π * 45)
      const offset = 141.37 * (1 - dashPercent);
      dashFill.setAttribute('stroke-dashoffset', offset.toString());

      // Change color when exhausted
      if (character.dash.isExhausted) {
        dashFill.setAttribute('stroke', '#e74c3c');
      } else {
        dashFill.setAttribute('stroke', '#3498db');
      }
    }

    // Update rage gauge
    const ragePercent = furySystem.getRagePercent();
    const rageFill = document.getElementById('rage-fill');
    if (rageFill) {
      const offset = 141.37 * (1 - ragePercent);
      rageFill.setAttribute('stroke-dashoffset', offset.toString());
    }

    // Update fury indicator
    if (this.furyIndicator) {
      if (furySystem.isActive()) {
        this.furyIndicator.style.background = '#f39c12';
        this.furyIndicator.style.borderColor = '#f1c40f';
        this.furyIndicator.style.boxShadow = '0 0 20px #f39c12';
        this.furyIndicator.textContent = '⚡';
      } else if (furySystem.canActivate()) {
        this.furyIndicator.style.background = 'linear-gradient(45deg, #e74c3c, #f39c12, #f1c40f, #2ecc71, #3498db, #9b59b6)';
        this.furyIndicator.style.borderColor = '#fff';
        this.furyIndicator.style.boxShadow = '0 0 15px rgba(255,255,255,0.5)';
        this.furyIndicator.style.animation = 'pulse 0.5s infinite alternate';
        this.furyIndicator.textContent = '!';
      } else {
        this.furyIndicator.style.background = 'rgba(0,0,0,0.5)';
        this.furyIndicator.style.borderColor = 'rgba(255,255,255,0.3)';
        this.furyIndicator.style.boxShadow = 'none';
        this.furyIndicator.style.animation = 'none';
        this.furyIndicator.textContent = '';
      }
    }

    // Update speed display
    if (this.speedDisplay) {
      const speed = Math.round(character.currentSpeed * 10) / 10;
      this.speedDisplay.textContent = `Speed: ${speed}`;
    }

    // Update debug info
    if (DEBUG_MODE && this.debugInfo) {
      const pos = character.position;
      this.debugInfo.innerHTML = `
        Position: ${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}<br>
        Speed: ${character.currentSpeed.toFixed(1)} / ${character.targetSpeed.toFixed(1)}<br>
        Grounded: ${character.isGrounded}<br>
        Dash: ${character.dash.current.toFixed(0)} + ${character.dash.reserve.toFixed(0)} (${character.dash.isDashing ? 'DASHING' : character.dash.isExhausted ? 'EXHAUSTED' : 'ready'})<br>
        Rage: ${character.fury.rage.toFixed(0)} ${character.fury.isReady ? '(READY!)' : ''} ${character.fury.isActive ? '(ACTIVE!)' : ''}<br>
        Fury Duration: ${(character.fury.duration / 1000).toFixed(1)}s
      `;
    }
  }

  /**
   * Show/hide HUD
   */
  setVisible(visible: boolean): void {
    this.container.style.display = visible ? 'block' : 'none';
  }

  /**
   * Hide loading screen
   */
  hideLoading(): void {
    const loading = document.getElementById('loading');
    if (loading) {
      loading.style.display = 'none';
    }
  }

  /**
   * Show loading screen
   */
  showLoading(message: string = 'Loading...'): void {
    const loading = document.getElementById('loading');
    if (loading) {
      loading.style.display = 'block';
      const textEl = loading.querySelector('div:last-child');
      if (textEl) {
        textEl.textContent = message;
      }
    }
  }
}
