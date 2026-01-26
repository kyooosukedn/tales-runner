import * as THREE from 'three';
import { Character } from '@/entities/Character';
import { InputSystem } from '@/systems/InputSystem';
import { CharacterController } from '@/systems/CharacterController';
import { DashSystem } from '@/systems/DashSystem';
import { FurySystem } from '@/systems/FurySystem';
import { CollisionSystem } from '@/systems/CollisionSystem';
import { HUD } from '@/ui/HUD';
import { getDefaultCharacter } from '@/data/characters';
import { FIXED_TIMESTEP, COLORS, CAMERA_DISTANCE, CAMERA_HEIGHT, CAMERA_LERP_SPEED } from '@/utils/constants';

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

  // Entities
  private player: Character;

  // UI
  private hud: HUD;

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

    // Initialize UI
    this.hud = new HUD();

    // Setup scene
    this.setupLighting();
    this.setupGround();
    this.setupTestTrack();

    // Register obstacles for collision detection
    // (Must be done after setupTestTrack creates the meshes)
    this.collisionSystem.registerFromScene(this.scene);

    // Handle resize
    window.addEventListener('resize', () => this.onResize());

    // Position camera initially
    this.updateCamera(1);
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

  private setupTestTrack(): void {
    // Create a simple test track with visual markers
    const trackMat = new THREE.MeshStandardMaterial({
      color: COLORS.track,
      roughness: 0.6,
    });

    // Straight track section
    const trackGeo = new THREE.BoxGeometry(10, 0.1, 200);
    const track = new THREE.Mesh(trackGeo, trackMat);
    track.position.set(0, 0.05, 100);
    track.receiveShadow = true;
    this.scene.add(track);

    // Lane markers
    const markerMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    for (let z = 0; z < 200; z += 10) {
      const markerGeo = new THREE.BoxGeometry(0.2, 0.15, 2);
      const marker = new THREE.Mesh(markerGeo, markerMat);
      marker.position.set(0, 0.1, z);
      this.scene.add(marker);
    }

    // Start line
    const startGeo = new THREE.BoxGeometry(10, 0.15, 0.5);
    const startMat = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
    const startLine = new THREE.Mesh(startGeo, startMat);
    startLine.position.set(0, 0.1, 0);
    this.scene.add(startLine);

    // Finish line
    const finishMat = new THREE.MeshStandardMaterial({ color: 0xff0000 });
    const finishLine = new THREE.Mesh(startGeo, finishMat);
    finishLine.position.set(0, 0.1, 200);
    this.scene.add(finishLine);

    // Some obstacles
    const obstacleMat = new THREE.MeshStandardMaterial({ color: 0xff6b6b });
    const obstaclePositions = [
      { x: -2, z: 30 },
      { x: 2, z: 50 },
      { x: 0, z: 80 },
      { x: -3, z: 110 },
      { x: 3, z: 140 },
      { x: 0, z: 170 },
    ];

    obstaclePositions.forEach(pos => {
      const obsGeo = new THREE.BoxGeometry(1.5, 2, 1.5);
      const obstacle = new THREE.Mesh(obsGeo, obstacleMat);
      obstacle.position.set(pos.x, 1, pos.z);
      obstacle.castShadow = true;
      obstacle.receiveShadow = true;
      this.scene.add(obstacle);
    });

    // Boost pads (visual only for now)
    const boostMat = new THREE.MeshStandardMaterial({
      color: 0x00ffff,
      emissive: 0x00ffff,
      emissiveIntensity: 0.3,
    });
    const boostPositions = [40, 100, 160];

    boostPositions.forEach(z => {
      const boostGeo = new THREE.BoxGeometry(3, 0.15, 3);
      const boost = new THREE.Mesh(boostGeo, boostMat);
      boost.position.set(0, 0.1, z);
      this.scene.add(boost);
    });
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
    requestAnimationFrame((t) => this.gameLoop(t));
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
    // Get input
    const input = this.inputSystem.update();

    // Update systems (order matters!)
    this.dashSystem.update(dt, input);
    this.furySystem.update(dt, this.inputSystem.isFuryActivate());
    this.characterController.update(dt, input);
    this.collisionSystem.update(dt); // Check collisions after movement

    // Update HUD
    this.hud.update(this.player, this.dashSystem, this.furySystem);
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
    this.renderer.dispose();
  }
}
