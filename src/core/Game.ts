import * as THREE from 'three';
import { Character } from '@/entities/Character';
import { InputSystem } from '@/systems/InputSystem';
import { CharacterController } from '@/systems/CharacterController';
import { DashSystem } from '@/systems/DashSystem';
import { FurySystem } from '@/systems/FurySystem';
import { CollisionSystem } from '@/systems/CollisionSystem';
import { RaceSystem } from '@/systems/RaceSystem';
import { HUD } from '@/ui/HUD';
import { CharacterSelect } from '@/ui/CharacterSelect';
import { CharacterDefinition } from '@/types';
import { getDefaultCharacter } from '@/data/characters';
import { FIXED_TIMESTEP, COLORS, CAMERA_DISTANCE, CAMERA_HEIGHT, CAMERA_LERP_SPEED, RACE_DEFAULT_LAPS } from '@/utils/constants';

/**
 * Main game class - orchestrates all systems
 */
export class Game {
  // Three.js
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  // Systems
  private inputSystem: InputSystem;
  private characterController: CharacterController;
  private dashSystem: DashSystem;
  private furySystem: FurySystem;
  private collisionSystem: CollisionSystem;
  private raceSystem: RaceSystem;

  // Entities
  private player: Character;

  // UI
  private hud: HUD;
  private characterSelect: CharacterSelect;

  // Game state
  private gameState: 'menu' | 'racing' = 'menu';

  // Game loop
  private lastTime: number = 0;
  private accumulator: number = 0;
  private isRunning: boolean = false;

  constructor() {
    // Initialize renderer
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Initialize scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(COLORS.sky);

    // Initialize camera
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );

    // Initialize systems
    this.inputSystem = new InputSystem();

    // Initialize player
    const characterDef = getDefaultCharacter();
    this.player = new Character(characterDef, 'local_player');
    this.player.reset(new THREE.Vector3(0, 0, 0));
    this.scene.add(this.player.mesh);

    // Initialize character systems
    this.characterController = new CharacterController(this.player);
    this.dashSystem = new DashSystem(this.player);
    this.furySystem = new FurySystem(this.player, this.dashSystem);
    this.collisionSystem = new CollisionSystem(this.player, this.furySystem);
    this.raceSystem = new RaceSystem(this.player, RACE_DEFAULT_LAPS);

    // Initialize UI
    this.hud = new HUD();
    this.characterSelect = new CharacterSelect();

    // Setup scene
    this.setupLighting();
    this.setupGround();
    this.setupRaceTrack();

    // Register obstacles for collision detection
    // (Must be done after setupRaceTrack creates the meshes)
    this.collisionSystem.registerFromScene(this.scene);

    // Handle resize
    window.addEventListener('resize', () => this.onResize());

    // Position camera initially
    this.updateCamera(1);
  }

  /**
   * Select a character and prepare for race
   */
  private selectCharacter(charDef: CharacterDefinition): void {
    // Remove old player from scene
    this.scene.remove(this.player.mesh);
    this.player.dispose();

    // Create new player with selected character
    this.player = new Character(charDef, 'local_player');
    this.player.reset(new THREE.Vector3(-40, 0, 15));
    this.player.mesh.rotation.y = 0;
    this.scene.add(this.player.mesh);

    // Reinitialize systems with new player
    this.characterController = new CharacterController(this.player);
    this.dashSystem = new DashSystem(this.player);
    this.furySystem = new FurySystem(this.player, this.dashSystem);
    this.collisionSystem = new CollisionSystem(this.player, this.furySystem);
    this.collisionSystem.registerFromScene(this.scene);
    this.raceSystem = new RaceSystem(this.player, RACE_DEFAULT_LAPS);

    // Setup checkpoints for new race system
    this.setupRaceCheckpoints();

    // Hide character select, show game
    this.characterSelect.hide();
    this.hud.setVisible(true);
    this.gameState = 'racing';

    // Show start prompt
    this.hud.showStartPrompt();
  }

  /**
   * Setup race checkpoints (called after race system is created)
   */
  private setupRaceCheckpoints(): void {
    const straightLength = 150;
    const curveRadius = 40;

    // Finish line
    this.raceSystem.setFinishLine(new THREE.Vector3(-curveRadius, 0, 20));

    // Checkpoints
    this.raceSystem.addCheckpoint(new THREE.Vector3(0, 0, straightLength + curveRadius), 1);
    this.raceSystem.addCheckpoint(new THREE.Vector3(curveRadius, 0, straightLength / 2), 2);
    this.raceSystem.addCheckpoint(new THREE.Vector3(0, 0, -curveRadius), 3);
  }

  private setupLighting(): void {
    // Ambient light
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambient);

    // Directional light (sun)
    const sun = new THREE.DirectionalLight(0xffffff, 0.8);
    sun.position.set(50, 100, 50);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 500;
    sun.shadow.camera.left = -100;
    sun.shadow.camera.right = 100;
    sun.shadow.camera.top = 100;
    sun.shadow.camera.bottom = -100;
    this.scene.add(sun);

    // Hemisphere light for better ambient
    const hemi = new THREE.HemisphereLight(0x87ceeb, 0x3d8b40, 0.3);
    this.scene.add(hemi);
  }

  private setupGround(): void {
    // Large ground plane
    const groundGeo = new THREE.PlaneGeometry(500, 500);
    const groundMat = new THREE.MeshStandardMaterial({
      color: COLORS.ground,
      roughness: 0.9,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  private setupRaceTrack(): void {
    // Create an oval race track
    const trackMat = new THREE.MeshStandardMaterial({
      color: COLORS.track,
      roughness: 0.6,
    });

    // Track dimensions
    const straightLength = 150;
    const curveRadius = 40;
    const trackWidth = 12;

    // Straight sections
    const straightGeo = new THREE.BoxGeometry(trackWidth, 0.1, straightLength);

    // Left straight (going up)
    const leftStraight = new THREE.Mesh(straightGeo, trackMat);
    leftStraight.position.set(-curveRadius, 0.05, straightLength / 2);
    leftStraight.receiveShadow = true;
    this.scene.add(leftStraight);

    // Right straight (going down)
    const rightStraight = new THREE.Mesh(straightGeo, trackMat);
    rightStraight.position.set(curveRadius, 0.05, straightLength / 2);
    rightStraight.receiveShadow = true;
    this.scene.add(rightStraight);

    // Curved sections (using ring geometry for turns)
    const curveGeo = new THREE.RingGeometry(
      curveRadius - trackWidth / 2,
      curveRadius + trackWidth / 2,
      32,
      1,
      0,
      Math.PI
    );
    const curveMat = new THREE.MeshStandardMaterial({
      color: COLORS.track,
      roughness: 0.6,
      side: THREE.DoubleSide,
    });

    // Top curve (north)
    const topCurve = new THREE.Mesh(curveGeo, curveMat);
    topCurve.rotation.x = -Math.PI / 2;
    topCurve.rotation.z = Math.PI / 2;
    topCurve.position.set(0, 0.05, straightLength);
    topCurve.receiveShadow = true;
    this.scene.add(topCurve);

    // Bottom curve (south)
    const bottomCurve = new THREE.Mesh(curveGeo, curveMat);
    bottomCurve.rotation.x = -Math.PI / 2;
    bottomCurve.rotation.z = -Math.PI / 2;
    bottomCurve.position.set(0, 0.05, 0);
    bottomCurve.receiveShadow = true;
    this.scene.add(bottomCurve);

    // Start/Finish line (on left straight)
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const lineGeo = new THREE.BoxGeometry(trackWidth, 0.15, 1);

    // Checkerboard finish line pattern
    const finishLine = new THREE.Mesh(lineGeo, lineMat);
    finishLine.position.set(-curveRadius, 0.1, 20);
    this.scene.add(finishLine);

    // Add black stripes for checkerboard effect
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x000000 });
    for (let i = -5; i <= 5; i += 2) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(1, 0.16, 0.5),
        stripeMat
      );
      stripe.position.set(-curveRadius + i, 0.11, 20);
      this.scene.add(stripe);
    }

    // Checkpoint markers (yellow) - visual only, logic registered separately
    const checkpointMat = new THREE.MeshStandardMaterial({
      color: 0xffff00,
      emissive: 0xffff00,
      emissiveIntensity: 0.2,
    });

    // Checkpoint 1: Top of track
    const cp1 = new THREE.Mesh(
      new THREE.BoxGeometry(trackWidth, 0.12, 0.5),
      checkpointMat
    );
    cp1.position.set(0, 0.08, straightLength + curveRadius);
    this.scene.add(cp1);

    // Checkpoint 2: Right side mid
    const cp2 = new THREE.Mesh(
      new THREE.BoxGeometry(trackWidth, 0.12, 0.5),
      checkpointMat
    );
    cp2.position.set(curveRadius, 0.08, straightLength / 2);
    this.scene.add(cp2);

    // Checkpoint 3: Bottom of track
    const cp3 = new THREE.Mesh(
      new THREE.BoxGeometry(trackWidth, 0.12, 0.5),
      checkpointMat
    );
    cp3.position.set(0, 0.08, -curveRadius);
    this.scene.add(cp3);

    // Obstacles along the track
    const obstacleMat = new THREE.MeshStandardMaterial({ color: 0xff6b6b });
    const obstacles = [
      { x: -curveRadius - 3, z: 50 },
      { x: -curveRadius + 3, z: 90 },
      { x: curveRadius - 2, z: 60 },
      { x: curveRadius + 2, z: 100 },
      { x: -curveRadius, z: 130 },
      { x: curveRadius, z: 40 },
    ];

    obstacles.forEach(pos => {
      const obsGeo = new THREE.BoxGeometry(1.5, 2, 1.5);
      const obstacle = new THREE.Mesh(obsGeo, obstacleMat);
      obstacle.position.set(pos.x, 1, pos.z);
      obstacle.castShadow = true;
      obstacle.receiveShadow = true;
      this.scene.add(obstacle);
    });

    // Boost pads
    const boostMat = new THREE.MeshStandardMaterial({
      color: 0x00ffff,
      emissive: 0x00ffff,
      emissiveIntensity: 0.3,
    });

    const boosts = [
      { x: -curveRadius, z: 70 },
      { x: curveRadius, z: 80 },
      { x: -curveRadius, z: 110 },
    ];

    boosts.forEach(pos => {
      const boostGeo = new THREE.BoxGeometry(3, 0.15, 3);
      const boost = new THREE.Mesh(boostGeo, boostMat);
      boost.position.set(pos.x, 0.1, pos.z);
      this.scene.add(boost);
    });

    // Position player at start
    this.player.reset(new THREE.Vector3(-curveRadius, 0, 15));
    this.player.mesh.rotation.y = 0; // Face forward (positive Z)
  }

  private updateCamera(dt: number): void {
    // Third-person camera following player
    const targetPos = this.player.position.clone();
    const forward = this.player.getForward();

    // Camera position behind and above player
    const cameraTargetPos = new THREE.Vector3(
      targetPos.x - forward.x * CAMERA_DISTANCE,
      targetPos.y + CAMERA_HEIGHT,
      targetPos.z - forward.z * CAMERA_DISTANCE
    );

    // Smooth camera movement
    this.camera.position.lerp(cameraTargetPos, CAMERA_LERP_SPEED * dt);

    // Look at player
    const lookAtPos = targetPos.clone();
    lookAtPos.y += 1; // Look at head level
    this.camera.lookAt(lookAtPos);
  }

  private onResize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  /**
   * Start the game loop
   */
  start(): void {
    this.isRunning = true;
    this.lastTime = performance.now();
    this.hud.hideLoading();

    // Show character selection
    this.showCharacterSelect();

    requestAnimationFrame((t) => this.gameLoop(t));
  }

  /**
   * Show character selection screen
   */
  private showCharacterSelect(): void {
    this.gameState = 'menu';
    this.hud.setVisible(false);
    this.characterSelect.show((character) => {
      this.selectCharacter(character);
    });
  }

  /**
   * Stop the game loop
   */
  stop(): void {
    this.isRunning = false;
  }

  /**
   * Main game loop with fixed timestep for physics
   */
  private gameLoop(currentTime: number): void {
    if (!this.isRunning) return;

    const deltaTime = currentTime - this.lastTime;
    this.lastTime = currentTime;
    this.accumulator += deltaTime;

    // Fixed timestep updates
    while (this.accumulator >= FIXED_TIMESTEP) {
      this.fixedUpdate(FIXED_TIMESTEP / 1000); // Convert to seconds
      this.accumulator -= FIXED_TIMESTEP;
    }

    // Variable timestep render
    const alpha = this.accumulator / FIXED_TIMESTEP;
    this.render(alpha);

    requestAnimationFrame((t) => this.gameLoop(t));
  }

  /**
   * Fixed timestep update (physics, game logic)
   */
  private fixedUpdate(dt: number): void {
    // Only process game logic when racing
    if (this.gameState !== 'racing') {
      return;
    }

    // Get input
    const input = this.inputSystem.update();

    // Handle race state
    const phase = this.raceSystem.getPhase();

    // Start countdown with SPACE
    if (phase === 'waiting' && input.jump) {
      this.raceSystem.startCountdown();
      this.hud.hideStartPrompt();
    }

    // Restart race with SPACE after finish
    if (phase === 'finished' && input.jump) {
      this.restartRace();
      return; // Don't process more this frame
    }

    // Update race system
    this.raceSystem.update(dt);

    // Only allow movement during racing
    if (this.raceSystem.canPlayerMove()) {
      // Update systems (order matters!)
      this.dashSystem.update(dt, input);
      this.furySystem.update(dt, this.inputSystem.isFuryActivate());
      this.characterController.update(dt, input);
      this.collisionSystem.update(dt); // Check collisions after movement
    }

    // Update HUD
    this.hud.update(this.player, this.dashSystem, this.furySystem);
    this.hud.updateRace(this.raceSystem);
  }

  /**
   * Restart - go back to character selection
   */
  private restartRace(): void {
    // Reset systems
    this.dashSystem.reset();
    this.furySystem.reset();
    this.raceSystem.reset();

    // Go back to character select
    this.showCharacterSelect();
  }

  /**
   * Render frame
   * @param _alpha Interpolation factor (0-1) for smooth rendering between physics steps
   */
  private render(_alpha: number): void {
    // Update camera (use _alpha for smooth interpolation in the future)
    this.updateCamera(1 / 60);

    // Render scene
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Clean up resources
   */
  dispose(): void {
    this.stop();
    this.inputSystem.dispose();
    this.player.dispose();
    this.characterSelect.dispose();
    this.renderer.dispose();
  }
}
