/**
 * Audio Manager - synthesized sound effects using Web Audio API
 *
 * Why synthesized sounds instead of audio files?
 * - No assets to load/manage
 * - Instant feedback during development
 * - Can be replaced with real sounds later
 * - Zero network requests
 *
 * To upgrade to real sounds later:
 * - Replace the play* methods with audio file playback
 * - Keep the same method signatures
 */
export class AudioManager {
  private context: AudioContext;
  private masterGain: GainNode;
  private musicGain: GainNode;
  private sfxGain: GainNode;
  private isInitialized: boolean = false;

  // Volume settings (0-1)
  private masterVolume: number = 0.7;
  private sfxVolume: number = 0.5;
  private musicVolume: number = 0.3;

  constructor() {
    // Create audio context on user interaction (browser requirement)
    this.context = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.masterGain = this.context.createGain();
    this.musicGain = this.context.createGain();
    this.sfxGain = this.context.createGain();

    // Connect gain nodes
    this.sfxGain.connect(this.masterGain);
    this.musicGain.connect(this.masterGain);
    this.masterGain.connect(this.context.destination);

    // Set initial volumes
    this.masterGain.gain.value = this.masterVolume;
    this.sfxGain.gain.value = this.sfxVolume;
    this.musicGain.gain.value = this.musicVolume;
  }

  /**
   * Initialize audio context (must be called on user interaction)
   */
  async init(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Resume context if suspended (browser autoplay policy)
      if (this.context.state === 'suspended') {
        await this.context.resume();
      }
      this.isInitialized = true;
      console.log('🔊 AudioManager initialized');
    } catch (error) {
      console.warn('Failed to initialize audio:', error);
    }
  }

  // ============================================
  // UI Sounds
  // ============================================

  /**
   * Countdown beeps (3, 2, 1)
   */
  playCountdown(count: number): void {
    if (!this.isInitialized) return;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    // Pitch gets higher as countdown progresses
    const frequencies = { 3: 440, 2: 523, 1: 659 };
    osc.frequency.value = frequencies[count as keyof typeof frequencies] || 440;
    osc.type = 'sine';

    gain.gain.setValueAtTime(0.3, this.context.currentTime);
    gain.gain.exponentialDecayTo = 0.01;
    gain.gain.setTargetAtTime(0.01, this.context.currentTime + 0.05, 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.context.currentTime + 0.3);
  }

  /**
   * GO! sound
   */
  playGo(): void {
    if (!this.isInitialized) return;

    // Play a triumphant chord
    this.playNote(523, 'triangle', 0.3, 0.4); // C5
    this.playNote(659, 'triangle', 0.25, 0.4); // E5
    this.playNote(784, 'triangle', 0.25, 0.4); // G5
  }

  // ============================================
  // Character Sounds
  // ============================================

  /**
   * Jump sound
   */
  playJump(): void {
    if (!this.isInitialized) return;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(200, this.context.currentTime);
    osc.frequency.linearRampToValueAtTime(400, this.context.currentTime + 0.1);
    osc.type = 'sine';

    gain.gain.setValueAtTime(0.2, this.context.currentTime);
    gain.gain.setTargetAtTime(0.01, this.context.currentTime + 0.05, 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.context.currentTime + 0.15);
  }

  /**
   * Landing sound
   */
  playLand(): void {
    if (!this.isInitialized) return;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(150, this.context.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, this.context.currentTime + 0.1);
    osc.type = 'sine';

    gain.gain.setValueAtTime(0.15, this.context.currentTime);
    gain.gain.setTargetAtTime(0.01, this.context.currentTime + 0.03, 0.03);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.context.currentTime + 0.15);
  }

  // ============================================
  // Dash System Sounds
  // ============================================

  /**
   * Dash start sound
   */
  playDashStart(): void {
    if (!this.isInitialized) return;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(300, this.context.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, this.context.currentTime + 0.15);
    osc.type = 'sawtooth';

    gain.gain.setValueAtTime(0.1, this.context.currentTime);
    gain.gain.setTargetAtTime(0.01, this.context.currentTime + 0.1, 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.context.currentTime + 0.2);
  }

  /**
   * Dash exhausted sound
   */
  playDashExhausted(): void {
    if (!this.isInitialized) return;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(200, this.context.currentTime);
    osc.frequency.linearRampToValueAtTime(100, this.context.currentTime + 0.2);
    osc.type = 'square';

    gain.gain.setValueAtTime(0.1, this.context.currentTime);
    gain.gain.setTargetAtTime(0.01, this.context.currentTime + 0.1, 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.context.currentTime + 0.25);
  }

  // ============================================
  // Fury System Sounds
  // ============================================

  /**
   * Fury ready sound (when gauges are full)
   */
  playFuryReady(): void {
    if (!this.isInitialized) return;

    // Play an ascending trill
    const now = this.context.currentTime;
    [523, 659, 784, 1047].forEach((freq, i) => {
      setTimeout(() => this.playNote(freq, 'sine', 0.15, 0.1), i * 50);
    });
  }

  /**
   * Fury activation sound
   */
  playFuryActivate(): void {
    if (!this.isInitialized) return;

    // Power up sound
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(200, this.context.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, this.context.currentTime + 0.5);
    osc.type = 'sawtooth';

    gain.gain.setValueAtTime(0, this.context.currentTime);
    gain.gain.linearRampToValueAtTime(0.3, this.context.currentTime + 0.1);
    gain.gain.setTargetAtTime(0.01, this.context.currentTime + 0.4, 0.1);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.context.currentTime + 0.6);
  }

  /**
   * Fury end sound
   */
  playFuryEnd(): void {
    if (!this.isInitialized) return;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(600, this.context.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, this.context.currentTime + 0.3);
    osc.type = 'sine';

    gain.gain.setValueAtTime(0.2, this.context.currentTime);
    gain.gain.setTargetAtTime(0.01, this.context.currentTime + 0.2, 0.1);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.context.currentTime + 0.35);
  }

  // ============================================
  // Collision Sounds
  // ============================================

  /**
   * Obstacle hit sound
   */
  playObstacleHit(): void {
    if (!this.isInitialized) return;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(150, this.context.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, this.context.currentTime + 0.15);
    osc.type = 'square';

    gain.gain.setValueAtTime(0.2, this.context.currentTime);
    gain.gain.setTargetAtTime(0.01, this.context.currentTime + 0.05, 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.context.currentTime + 0.2);
  }

  /**
   * Boost pad sound
   */
  playBoost(): void {
    if (!this.isInitialized) return;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(400, this.context.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1000, this.context.currentTime + 0.2);
    osc.type = 'sine';

    gain.gain.setValueAtTime(0.15, this.context.currentTime);
    gain.gain.setTargetAtTime(0.01, this.context.currentTime + 0.15, 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.context.currentTime + 0.25);
  }

  // ============================================
  // Race Sounds
  // ============================================

  /**
   * Checkpoint reached sound
   */
  playCheckpoint(): void {
    if (!this.isInitialized) return;

    this.playNote(880, 'sine', 0.15, 0.15); // A5
  }

  /**
   * Lap complete sound
   */
  playLapComplete(): void {
    if (!this.isInitialized) return;

    const now = this.context.currentTime;
    this.playNote(523, 'sine', 0.2, 0.15); // C5
    setTimeout(() => this.playNote(659, 'sine', 0.2, 0.15), 100); // E5
  }

  /**
   * Race finish / victory sound
   */
  playFinish(): void {
    if (!this.isInitialized) return;

    // Victory fanfare
    const notes = [523, 659, 784, 1047, 784, 1047]; // C E G C G C
    notes.forEach((freq, i) => {
      setTimeout(() => this.playNote(freq, 'triangle', 0.25, 0.3), i * 120);
    });
  }

  // ============================================
  // Item Sounds
  // ============================================

  /**
   * Item collected sound
   */
  playItemCollect(): void {
    if (!this.isInitialized) return;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(600, this.context.currentTime);
    osc.frequency.linearRampToValueAtTime(900, this.context.currentTime + 0.1);
    osc.type = 'sine';

    gain.gain.setValueAtTime(0.15, this.context.currentTime);
    gain.gain.setTargetAtTime(0.01, this.context.currentTime + 0.08, 0.03);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.context.currentTime + 0.15);
  }

  /**
   * Item used sound
   */
  playItemUse(): void {
    if (!this.isInitialized) return;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(800, this.context.currentTime);
    osc.frequency.exponentialRampToValueAtTime(400, this.context.currentTime + 0.2);
    osc.type = 'triangle';

    gain.gain.setValueAtTime(0.15, this.context.currentTime);
    gain.gain.setTargetAtTime(0.01, this.context.currentTime + 0.15, 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.context.currentTime + 0.25);
  }

  // ============================================
  // UI Sounds
  // ============================================

  /**
   * UI click / select sound
   */
  playClick(): void {
    if (!this.isInitialized) return;

    this.playNote(800, 'sine', 0.1, 0.05);
  }

  /**
   * UI confirm sound
   */
  playConfirm(): void {
    if (!this.isInitialized) return;

    this.playNote(1000, 'sine', 0.15, 0.1);
  }

  // ============================================
  // Utility Methods
  // ============================================

  /**
   * Play a simple note
   */
  private playNote(
    frequency: number,
    type: OscillatorType,
    volume: number,
    duration: number
  ): void {
    if (!this.isInitialized) return;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.value = frequency;
    osc.type = type;

    gain.gain.setValueAtTime(volume, this.context.currentTime);
    gain.gain.setTargetAtTime(0.01, this.context.currentTime + duration * 0.8, duration * 0.2);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start();
    osc.stop(this.context.currentTime + duration);
  }

  // ============================================
  // Volume Controls
  // ============================================

  /**
   * Set master volume
   */
  setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    this.masterGain.gain.value = this.masterVolume;
  }

  /**
   * Set SFX volume
   */
  setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    this.sfxGain.gain.value = this.sfxVolume;
  }

  /**
   * Set music volume
   */
  setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    this.musicGain.gain.value = this.musicVolume;
  }

  /**
   * Mute all audio
   */
  setMuted(muted: boolean): void {
    this.masterGain.gain.value = muted ? 0 : this.masterVolume;
  }

  // ============================================
  // Cleanup
  // ============================================

  /**
   * Clean up audio resources
   */
  dispose(): void {
    this.context.close();
    this.isInitialized = false;
  }
}
