import { Character } from '@/entities/Character';
import { DashSystem } from '@/systems/DashSystem';
import { FurySystem } from '@/systems/FurySystem';
import { ItemSystem } from '@/systems/ItemSystem';
import { RaceSystem } from '@/systems/RaceSystem';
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
  private itemSlot: HTMLElement | null = null;

  // Race elements
  private countdownOverlay: HTMLElement | null = null;
  private raceTimer: HTMLElement | null = null;
  private lapCounter: HTMLElement | null = null;
  private finishOverlay: HTMLElement | null = null;

  constructor() {
    this.container = document.getElementById('hud') || document.body;
    this.debugInfo = document.getElementById('debug-info');
    this.createHUDElements();
    this.createRaceElements();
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

    // Item slot (bottom right)
    this.itemSlot = document.createElement('div');
    this.itemSlot.id = 'item-slot';
    this.itemSlot.style.cssText = `
      position: absolute;
      bottom: 30px;
      right: 30px;
      width: 70px;
      height: 70px;
      background: rgba(0,0,0,0.6);
      border: 3px solid rgba(255,255,255,0.3);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 36px;
      transition: all 0.2s;
    `;
    this.itemSlot.textContent = '';
    this.container.appendChild(this.itemSlot);
  }

  private createRaceElements(): void {
    // Countdown overlay (center screen)
    this.countdownOverlay = document.createElement('div');
    this.countdownOverlay.id = 'countdown-overlay';
    this.countdownOverlay.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      font-size: 120px;
      font-weight: bold;
      color: white;
      text-shadow: 0 0 20px rgba(0,0,0,0.8), 0 0 40px rgba(255,255,255,0.3);
      z-index: 100;
      display: none;
      animation: countdownPulse 0.5s ease-out;
    `;
    this.container.appendChild(this.countdownOverlay);

    // Add CSS animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes countdownPulse {
        0% { transform: translate(-50%, -50%) scale(1.5); opacity: 0; }
        50% { opacity: 1; }
        100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
      }
      @keyframes pulse {
        0% { opacity: 1; }
        100% { opacity: 0.7; }
      }
    `;
    document.head.appendChild(style);

    // Race timer (top center)
    this.raceTimer = document.createElement('div');
    this.raceTimer.id = 'race-timer';
    this.raceTimer.style.cssText = `
      position: absolute;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 32px;
      font-weight: bold;
      color: white;
      text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
      font-family: 'Courier New', monospace;
      display: none;
    `;
    this.container.appendChild(this.raceTimer);

    // Lap counter (top left)
    this.lapCounter = document.createElement('div');
    this.lapCounter.id = 'lap-counter';
    this.lapCounter.style.cssText = `
      position: absolute;
      top: 20px;
      left: 20px;
      font-size: 24px;
      font-weight: bold;
      color: white;
      text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
      background: rgba(0,0,0,0.5);
      padding: 10px 20px;
      border-radius: 5px;
      display: none;
    `;
    this.container.appendChild(this.lapCounter);

    // Finish overlay
    this.finishOverlay = document.createElement('div');
    this.finishOverlay.id = 'finish-overlay';
    this.finishOverlay.style.cssText = `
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
      z-index: 200;
    `;
    this.finishOverlay.innerHTML = `
      <div class="finish-title" style="font-size: 72px; font-weight: bold; color: #f1c40f; text-shadow: 0 0 30px rgba(241,196,15,0.5); animation: finishPop 0.5s ease-out;">
        🏆 FINISH! 🏆
      </div>
      <div class="finish-time-container" style="margin-top: 30px; padding: 20px 40px; background: rgba(255,255,255,0.1); border-radius: 15px;">
        <div style="font-size: 16px; color: #aaa; letter-spacing: 2px;">FINAL TIME</div>
        <div id="finish-time" style="font-size: 56px; color: white; font-family: 'Courier New', monospace; font-weight: bold;">
          00:00.000
        </div>
      </div>
      <div class="finish-stats" style="margin-top: 30px; display: flex; gap: 40px; color: #fff;">
        <div style="text-align: center;">
          <div style="font-size: 14px; color: #aaa;">LAPS</div>
          <div id="finish-laps" style="font-size: 28px; color: #4ecdc4;">3</div>
        </div>
        <div style="text-align: center;">
          <div style="font-size: 14px; color: #aaa;">AVG LAP</div>
          <div id="finish-avg-lap" style="font-size: 28px; color: #4ecdc4;">00:00.000</div>
        </div>
        <div style="text-align: center;">
          <div style="font-size: 14px; color: #aaa;">BEST LAP</div>
          <div id="finish-best-lap" style="font-size: 28px; color: #f1c40f;">00:00.000</div>
        </div>
      </div>
      <div id="new-record" style="display: none; margin-top: 20px; font-size: 24px; color: #e74c3c; animation: pulse 0.5s infinite alternate;">
        🎉 NEW RECORD! 🎉
      </div>
      <div style="font-size: 18px; color: #aaa; margin-top: 40px;">
        Press SPACE to continue
      </div>
    `;

    // Add finish animation
    const finishStyle = document.createElement('style');
    finishStyle.textContent = `
      @keyframes finishPop {
        0% { transform: scale(0); opacity: 0; }
        50% { transform: scale(1.2); }
        100% { transform: scale(1); opacity: 1; }
      }
    `;
    document.head.appendChild(finishStyle);

    this.container.appendChild(this.finishOverlay);
  }

  /**
   * Update HUD with current game state
   */
  update(
    character: Character,
    dashSystem: DashSystem,
    furySystem: FurySystem,
    itemSystem?: ItemSystem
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

    // Update item slot
    if (this.itemSlot && itemSystem) {
      const currentItem = itemSystem.getCurrentItem();
      const activeEffect = itemSystem.getActiveEffect();
      const hasShield = itemSystem.hasShield();

      if (activeEffect) {
        // Show active effect
        this.itemSlot.textContent = ItemSystem.getItemIcon(activeEffect);
        this.itemSlot.style.borderColor = '#f1c40f';
        this.itemSlot.style.boxShadow = '0 0 20px rgba(241,196,15,0.5)';
      } else if (hasShield) {
        // Show airbag shield
        this.itemSlot.textContent = '🛡️';
        this.itemSlot.style.borderColor = '#3498db';
        this.itemSlot.style.boxShadow = '0 0 20px rgba(52,152,219,0.5)';
      } else if (currentItem) {
        // Show held item
        this.itemSlot.textContent = ItemSystem.getItemIcon(currentItem);
        this.itemSlot.style.borderColor = 'rgba(255,255,255,0.3)';
        this.itemSlot.style.boxShadow = 'none';
      } else {
        // Empty slot
        this.itemSlot.textContent = '';
        this.itemSlot.style.borderColor = 'rgba(255,255,255,0.1)';
        this.itemSlot.style.boxShadow = 'none';
      }
    }
  }

  /**
   * Update race UI elements
   */
  updateRace(raceSystem: RaceSystem): void {
    const phase = raceSystem.getPhase();

    // Countdown overlay
    if (this.countdownOverlay) {
      if (phase === 'countdown') {
        const count = raceSystem.getCountdown();
        this.countdownOverlay.style.display = 'block';
        this.countdownOverlay.textContent = count > 0 ? count.toString() : 'GO!';
        // Change color for GO
        if (count <= 0) {
          this.countdownOverlay.style.color = '#2ecc71';
        } else {
          this.countdownOverlay.style.color = 'white';
        }
      } else if (phase === 'racing' && raceSystem.getElapsedTime() < 1) {
        // Show "GO!" for first second of race
        this.countdownOverlay.style.display = 'block';
        this.countdownOverlay.textContent = 'GO!';
        this.countdownOverlay.style.color = '#2ecc71';
      } else {
        this.countdownOverlay.style.display = 'none';
      }
    }

    // Race timer
    if (this.raceTimer) {
      if (phase === 'racing' || phase === 'finished') {
        this.raceTimer.style.display = 'block';
        this.raceTimer.textContent = RaceSystem.formatTime(raceSystem.getElapsedTime());
      } else {
        this.raceTimer.style.display = 'none';
      }
    }

    // Lap counter
    if (this.lapCounter) {
      if (phase === 'racing') {
        this.lapCounter.style.display = 'block';
        this.lapCounter.textContent = `Lap ${raceSystem.getCurrentLap()} / ${raceSystem.getTotalLaps()}`;
      } else {
        this.lapCounter.style.display = 'none';
      }
    }

    // Finish overlay
    if (this.finishOverlay) {
      if (phase === 'finished') {
        this.finishOverlay.style.display = 'flex';
        const finishTime = raceSystem.getFinishTime();
        const laps = raceSystem.getTotalLaps();

        // Update finish time
        const finishTimeEl = document.getElementById('finish-time');
        if (finishTimeEl) {
          finishTimeEl.textContent = RaceSystem.formatTime(finishTime);
        }

        // Update stats
        const lapsEl = document.getElementById('finish-laps');
        if (lapsEl) {
          lapsEl.textContent = laps.toString();
        }

        // Calculate and show average lap time
        const avgLapEl = document.getElementById('finish-avg-lap');
        if (avgLapEl) {
          avgLapEl.textContent = RaceSystem.formatTime(finishTime / laps);
        }

        // Show best lap (same as avg for now, would need lap time tracking)
        const bestLapEl = document.getElementById('finish-best-lap');
        if (bestLapEl) {
          bestLapEl.textContent = RaceSystem.formatTime(finishTime / laps);
        }
      } else {
        this.finishOverlay.style.display = 'none';
      }
    }
  }

  /**
   * Show "Press SPACE to start" message
   */
  showStartPrompt(): void {
    if (this.countdownOverlay) {
      this.countdownOverlay.style.display = 'block';
      this.countdownOverlay.style.fontSize = '36px';
      this.countdownOverlay.textContent = 'Press SPACE to start';
      this.countdownOverlay.style.color = 'white';
    }
  }

  /**
   * Hide start prompt
   */
  hideStartPrompt(): void {
    if (this.countdownOverlay) {
      this.countdownOverlay.style.fontSize = '120px';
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
