import * as THREE from 'three';
import { COLORS } from '@/utils/constants';
import { TrackDefinition, TrackBuildResult } from '@/types';

/**
 * Track builder utility class
 */
export class TrackBuilder {
  private scene: THREE.Scene;
  private obstacles: THREE.Mesh[] = [];
  private boostPads: THREE.Mesh[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  /**
   * Create ground plane
   */
  createGround(size: number = 500, color: number = COLORS.ground): THREE.Mesh {
    const groundGeo = new THREE.PlaneGeometry(size, size);
    const groundMat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.9,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01;
    ground.receiveShadow = true;
    this.scene.add(ground);
    return ground;
  }

  /**
   * Create a straight track section
   */
  createStraight(
    position: THREE.Vector3,
    length: number,
    width: number,
    rotation: number = 0,
    color: number = COLORS.track
  ): THREE.Mesh {
    const geo = new THREE.BoxGeometry(width, 0.1, length);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(position);
    mesh.rotation.y = rotation;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    return mesh;
  }

  /**
   * Create a curved track section (90-degree turn)
   */
  createCurve(
    center: THREE.Vector3,
    radius: number,
    width: number,
    startAngle: number,
    endAngle: number,
    color: number = COLORS.track
  ): THREE.Mesh {
    const geo = new THREE.RingGeometry(
      radius - width / 2,
      radius + width / 2,
      32,
      1,
      startAngle,
      endAngle - startAngle
    );
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.6,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = startAngle + (endAngle - startAngle) / 2 - Math.PI / 2;
    mesh.position.set(center.x, 0.05, center.z);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    return mesh;
  }

  /**
   * Create a start/finish line
   */
  createFinishLine(position: THREE.Vector3, width: number): THREE.Mesh {
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const lineGeo = new THREE.BoxGeometry(width, 0.15, 1);
    const finishLine = new THREE.Mesh(lineGeo, lineMat);
    finishLine.position.copy(position);
    finishLine.position.y = 0.1;
    this.scene.add(finishLine);

    // Add black stripes for checkerboard effect
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x000000 });
    for (let i = -Math.floor(width / 2); i <= Math.floor(width / 2); i += 2) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(1, 0.16, 0.5),
        stripeMat
      );
      stripe.position.set(position.x + i, 0.11, position.z);
      this.scene.add(stripe);
    }

    return finishLine;
  }

  /**
   * Create a checkpoint marker (visual)
   */
  createCheckpointMarker(position: THREE.Vector3, width: number): THREE.Mesh {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffff00,
      emissive: 0xffff00,
      emissiveIntensity: 0.2,
    });
    const geo = new THREE.BoxGeometry(width, 0.12, 0.5);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(position.x, 0.08, position.z);
    this.scene.add(mesh);
    return mesh;
  }

  /**
   * Create an obstacle
   */
  createObstacle(position: THREE.Vector3, size: THREE.Vector3 = new THREE.Vector3(1.5, 2, 1.5)): THREE.Mesh {
    const mat = new THREE.MeshStandardMaterial({ color: 0xff6b6b });
    const geo = new THREE.BoxGeometry(size.x, size.y, size.z);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(position.x, size.y / 2, position.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.obstacles.push(mesh);
    return mesh;
  }

  /**
   * Create a boost pad
   */
  createBoostPad(position: THREE.Vector3, size: number = 3): THREE.Mesh {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x00ffff,
      emissive: 0x00ffff,
      emissiveIntensity: 0.3,
    });
    const geo = new THREE.BoxGeometry(size, 0.15, size);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(position.x, 0.1, position.z);
    this.scene.add(mesh);
    this.boostPads.push(mesh);
    return mesh;
  }

  /**
   * Create a series of obstacles along a path
   */
  createObstaclePattern(
    startPoint: THREE.Vector3,
    endPoint: THREE.Vector3,
    count: number,
    offset: number = 0
  ): void {
    const direction = new THREE.Vector3().subVectors(endPoint, startPoint);
    const length = direction.length();
    direction.normalize();

    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const pos = new THREE.Vector3().lerpVectors(startPoint, endPoint, t);

      // Add alternating offset
      const perp = new THREE.Vector3(-direction.z, 0, direction.x);
      pos.addScaledVector(perp, (i % 2 === 0 ? 1 : -1) * offset);

      this.createObstacle(pos);
    }
  }

  /**
   * Get all obstacles created
   */
  getObstacles(): THREE.Mesh[] {
    return this.obstacles;
  }

  /**
   * Get all boost pads created
   */
  getBoostPads(): THREE.Mesh[] {
    return this.boostPads;
  }
}

// ============================================
// Track Definitions
// ============================================

/**
 * Tutorial Oval Track - simple beginner track
 */
export function buildOvalTrack(scene: THREE.Scene): TrackBuildResult {
  const builder = new TrackBuilder(scene);

  // Ground
  builder.createGround();

  // Track dimensions
  const straightLength = 150;
  const curveRadius = 40;
  const trackWidth = 12;

  // Start position
  const startPos = new THREE.Vector3(-curveRadius, 0, 15);
  const startRotation = 0;

  // Straight sections
  builder.createStraight(new THREE.Vector3(-curveRadius, 0, straightLength / 2), straightLength, trackWidth);
  builder.createStraight(new THREE.Vector3(curveRadius, 0, straightLength / 2), straightLength, trackWidth);

  // Curved sections
  builder.createCurve(new THREE.Vector3(0, 0, straightLength), curveRadius, trackWidth, 0, Math.PI);
  builder.createCurve(new THREE.Vector3(0, 0, 0), curveRadius, trackWidth, 0, Math.PI);

  // Finish line
  const finishPos = new THREE.Vector3(-curveRadius, 0, 20);
  builder.createFinishLine(finishPos, trackWidth);

  // Checkpoints (visual + logical positions)
  const checkpoints = [
    new THREE.Vector3(0, 0, straightLength + curveRadius), // Top
    new THREE.Vector3(curveRadius, 0, straightLength / 2), // Right
    new THREE.Vector3(0, 0, -curveRadius), // Bottom
  ];

  checkpoints.forEach(pos => builder.createCheckpointMarker(pos, trackWidth));

  // Obstacles
  builder.createObstaclePattern(
    new THREE.Vector3(-curveRadius, 0, 40),
    new THREE.Vector3(-curveRadius, 0, 130),
    3,
    3
  );
  builder.createObstaclePattern(
    new THREE.Vector3(curveRadius, 0, 40),
    new THREE.Vector3(curveRadius, 0, 130),
    3,
    2
  );

  // Boost pads
  builder.createBoostPad(new THREE.Vector3(-curveRadius, 0, 70));
  builder.createBoostPad(new THREE.Vector3(curveRadius, 0, 80));
  builder.createBoostPad(new THREE.Vector3(-curveRadius, 0, 110));

  return {
    startPosition: startPos,
    startRotation,
    finishLine: finishPos,
    checkpoints,
  };
}

/**
 * "Jack and the Beanstalk" themed track
 * Features elevation changes and tighter turns
 */
export function buildBeanstalkTrack(scene: THREE.Scene): TrackBuildResult {
  const builder = new TrackBuilder(scene);

  // Create themed ground (green grass)
  builder.createGround(500, 0x3d8b40);

  // Track dimensions
  const trackWidth = 10;
  const centerPos = new THREE.Vector3(0, 0, 0);

  // Build a figure-8 style track with elevation
  // Starting area (bottom)
  const startSection = builder.createStraight(
    new THREE.Vector3(0, 0, 60),
    40,
    trackWidth,
    0,
    0x8B4513 // Brown path color
  );

  // Left climb (ascending)
  for (let i = 0; i < 5; i++) {
    const y = i * 2;
    const z = 40 - i * 15;
    builder.createStraight(new THREE.Vector3(-30, y / 2, z), 15, trackWidth, 0, 0x8B4513);
  }

  // Platform at top left
  builder.createStraight(new THREE.Vector3(-30, 5, -50), 30, trackWidth, 0, 0x8B4513);

  // Cross to right side
  builder.createStraight(new THREE.Vector3(0, 6, -50), 40, trackWidth, 0, 0x8B4513);

  // Platform at top right
  builder.createStraight(new THREE.Vector3(30, 5, -50), 30, trackWidth, 0, 0x8B4513);

  // Right descent (descending)
  for (let i = 0; i < 5; i++) {
    const y = 5 - i * 1.5;
    const z = -35 + i * 15;
    builder.createStraight(new THREE.Vector3(30, y / 2, z), 15, trackWidth, 0, 0x8B4513);
  }

  // Return to start
  builder.createStraight(new THREE.Vector3(30, 0, 40), 30, trackWidth, 0, 0x8B4513);

  // Start/Finish
  const startPos = new THREE.Vector3(0, 0, 75);
  const startRotation = 0;
  const finishPos = new THREE.Vector3(0, 0, 60);
  builder.createFinishLine(finishPos, trackWidth);

  // Checkpoints
  const checkpoints = [
    new THREE.Vector3(-30, 2, -20), // Left climb
    new THREE.Vector3(-30, 5, -50), // Top left
    new THREE.Vector3(30, 6, -50),  // Top right
    new THREE.Vector3(30, 2, 0),    // Right descent
  ];

  checkpoints.forEach(pos => builder.createCheckpointMarker(pos, trackWidth));

  // Obstacles - more challenging pattern
  // Left climb obstacles
  builder.createObstacle(new THREE.Vector3(-30, 1.5, 25));
  builder.createObstacle(new THREE.Vector3(-27, 2.5, 10));
  builder.createObstacle(new THREE.Vector3(-33, 3.5, -5));

  // Top platform obstacles
  builder.createObstacle(new THREE.Vector3(-25, 5.5, -55));
  builder.createObstacle(new THREE.Vector3(0, 6.5, -50));
  builder.createObstacle(new THREE.Vector3(25, 5.5, -45));

  // Right descent obstacles
  builder.createObstacle(new THREE.Vector3(33, 3, -20));
  builder.createObstacle(new THREE.Vector3(27, 1.5, -5));

  // Boost pads
  builder.createBoostPad(new THREE.Vector3(0, 0, 45));
  builder.createBoostPad(new THREE.Vector3(-30, 3, -35));
  builder.createBoostPad(new THREE.Vector3(30, 2, 20));

  return {
    startPosition: startPos,
    startRotation,
    finishLine: finishPos,
    checkpoints,
  };
}

/**
 * All available tracks
 */
export const TRACKS: TrackDefinition[] = [
  {
    id: 'oval',
    name: 'Tutorial Oval',
    description: 'A simple oval track for beginners',
    difficulty: 1,
    laps: 3,
    build: buildOvalTrack,
  },
  {
    id: 'beanstalk',
    name: 'Jack\'s Beanstalk',
    description: 'Climb the beanstalk in this elevated track',
    difficulty: 2,
    laps: 2,
    build: buildBeanstalkTrack,
  },
];

/**
 * Get track by ID
 */
export function getTrackById(id: string): TrackDefinition | undefined {
  return TRACKS.find(t => t.id === id);
}

/**
 * Get default track
 */
export function getDefaultTrack(): TrackDefinition {
  return TRACKS[0];
}
