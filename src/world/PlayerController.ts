import * as THREE from 'three';
import type { DynamicCollider, FloorZone, RoomBound, RoomId } from '../types';
import { gameStore } from '../state/gameStore';
import { eventBus } from '../core/EventBus';
import type { InputManager } from '../core/InputManager';

const STANDING_EYE_HEIGHT = 1.66;
const CROUCH_EYE_HEIGHT = 1.05;
const PLAYER_RADIUS = 0.34;
const WALK_SPEED = 3.0;
const SPRINT_SPEED = 4.7;
const CROUCH_SPEED = 1.7;
const MOUSE_SENSITIVITY = 0.0022;

export class PlayerController {
  private camera: THREE.PerspectiveCamera;
  private input: InputManager;
  private colliders: DynamicCollider[];
  private floorZones: FloorZone[];
  private roomBounds: RoomBound[];
  private lanternViewmodel: THREE.Group | null = null;

  public position = new THREE.Vector3();
  public yaw = 0;
  public pitch = 0;

  private currentEyeHeight = STANDING_EYE_HEIGHT;
  private currentSurface: FloorZone['surface'] = 'parquet';
  private headBobPhase = 0;
  private footstepAccum = 0;
  private lanternSwayX = 0;
  private lanternSwayY = 0;
  private readonly forward = new THREE.Vector3();
  private readonly right = new THREE.Vector3();
  private readonly moveVec = new THREE.Vector3();
  private readonly euler = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(
    camera: THREE.PerspectiveCamera,
    input: InputManager,
    colliders: DynamicCollider[],
    floorZones: FloorZone[],
    roomBounds: RoomBound[],
    spawnPosition: THREE.Vector3,
    spawnYaw: number
  ) {
    this.camera = camera;
    this.input = input;
    this.colliders = colliders;
    this.floorZones = floorZones;
    this.roomBounds = roomBounds;
    this.reset(spawnPosition, spawnYaw);
  }

  attachLanternViewmodel(viewmodel: THREE.Group): void {
    this.lanternViewmodel = viewmodel;
    this.camera.add(viewmodel);
  }

  reset(spawnPosition: THREE.Vector3, spawnYaw: number): void {
    this.position.copy(spawnPosition);
    this.yaw = spawnYaw;
    this.pitch = -0.04;
    this.currentEyeHeight = STANDING_EYE_HEIGHT;
    this.headBobPhase = 0;
    this.footstepAccum = 0;
    this.syncFloorElevation(1.0);
    this.updateCurrentRoom();
    this.applyCameraTransform(0, false);
  }

  teleportTo(target: THREE.Vector3, yaw?: number): void {
    this.position.copy(target);
    if (typeof yaw === 'number') {
      this.yaw = yaw;
    }
    this.syncFloorElevation(1.0);
    this.updateCurrentRoom();
    this.applyCameraTransform(0, false);
  }

  getForwardDirection(out = new THREE.Vector3()): THREE.Vector3 {
    return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
  }

  update(dt: number): void {
    const state = gameStore.getState();
    if (state.screen !== 'playing') {
      this.input.consumeLookDelta();
      return;
    }

    // 1. Mouse look
    const { dx, dy } = this.input.consumeLookDelta();
    this.yaw -= dx * MOUSE_SENSITIVITY;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch - dy * MOUSE_SENSITIVITY,
      -Math.PI * 0.44,
      Math.PI * 0.44
    );

    const targetSwayX = THREE.MathUtils.clamp(-dx * 0.0007, -0.045, 0.045);
    const targetSwayY = THREE.MathUtils.clamp(dy * 0.0005, -0.03, 0.03);
    this.lanternSwayX = THREE.MathUtils.lerp(this.lanternSwayX, targetSwayX, Math.min(1, dt * 8));
    this.lanternSwayY = THREE.MathUtils.lerp(this.lanternSwayY, targetSwayY, Math.min(1, dt * 8));

    // 2. Movement inputs
    const crouched = this.input.isKeyDown('ControlLeft') || this.input.isKeyDown('KeyC');
    const sprinting =
      !crouched && (this.input.isKeyDown('ShiftLeft') || this.input.isKeyDown('ShiftRight'));

    const moveF =
      (this.input.isKeyDown('KeyW') || this.input.isKeyDown('ArrowUp') ? 1 : 0) -
      (this.input.isKeyDown('KeyS') || this.input.isKeyDown('ArrowDown') ? 1 : 0);
    const moveR =
      (this.input.isKeyDown('KeyD') || this.input.isKeyDown('ArrowRight') ? 1 : 0) -
      (this.input.isKeyDown('KeyA') || this.input.isKeyDown('ArrowLeft') ? 1 : 0);

    this.forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    this.moveVec.set(0, 0, 0);
    this.moveVec.addScaledVector(this.forward, moveF);
    this.moveVec.addScaledVector(this.right, moveR);

    const isMoving = this.moveVec.lengthSq() > 0.0001;
    const speed = crouched ? CROUCH_SPEED : sprinting ? SPRINT_SPEED : WALK_SPEED;

    if (isMoving) {
      this.moveVec.normalize().multiplyScalar(speed * dt);
      this.moveWithCollision(this.moveVec.x, this.moveVec.z);
      this.syncFloorElevation(Math.min(1, dt * 16));
      this.updateCurrentRoom();

      const strideRate = crouched ? 5.2 : sprinting ? 10.4 : 7.4;
      this.headBobPhase += dt * strideRate;
      this.footstepAccum += dt * (crouched ? 1.35 : sprinting ? 2.65 : 1.9);
      if (this.footstepAccum >= 1.0) {
        this.footstepAccum -= 1.0;
        eventBus.emit('audio:footstep', {
          sprinting,
          crouched,
          surface: this.currentSurface,
        });
      }
    } else {
      this.syncFloorElevation(Math.min(1, dt * 12));
      this.headBobPhase = THREE.MathUtils.lerp(this.headBobPhase, 0, Math.min(1, dt * 6));
    }

    // 3. Smooth crouch height
    const targetEye = crouched ? CROUCH_EYE_HEIGHT : STANDING_EYE_HEIGHT;
    this.currentEyeHeight = THREE.MathUtils.lerp(
      this.currentEyeHeight,
      targetEye,
      Math.min(1, dt * 10)
    );

    // 4. Smooth FOV pulse on sprint
    const targetFov = sprinting && isMoving ? 65 : 62;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 6));
      this.camera.updateProjectionMatrix();
    }

    this.applyCameraTransform(dt, isMoving && state.settings.headBob);
  }

  private sampleFloorZone(x: number, z: number): { y: number; surface: FloorZone['surface'] } {
    let bestZone: FloorZone | null = null;
    let bestScore = -Infinity;

    for (let i = 0; i < this.floorZones.length; i++) {
      const zZone = this.floorZones[i];
      if (x >= zZone.minX && x <= zZone.maxX && z >= zZone.minZ && z <= zZone.maxZ) {
        const yCandidate = this.evalZoneY(zZone, x, z);
        // Prefer zones closest vertically to current player elevation (critical when stairs stack) + priority
        const verticalPenalty = Math.abs(yCandidate - this.position.y) * 2.0;
        const score = (zZone.priority ?? 0) * 10 - verticalPenalty;
        if (score > bestScore) {
          bestScore = score;
          bestZone = zZone;
        }
      }
    }

    if (!bestZone) {
      return { y: this.position.y, surface: x > 4.2 ? 'stone' : 'parquet' };
    }
    return {
      y: this.evalZoneY(bestZone, x, z),
      surface: bestZone.surface,
    };
  }

  private evalZoneY(zone: FloorZone, x: number, z: number): number {
    if (zone.axis === 'flat') return zone.yStart;
    if (zone.axis === 'x') {
      const span = Math.max(0.001, zone.maxX - zone.minX);
      const t = THREE.MathUtils.clamp((x - zone.minX) / span, 0, 1);
      return THREE.MathUtils.lerp(zone.yStart, zone.yEnd, t);
    }
    const span = Math.max(0.001, zone.maxZ - zone.minZ);
    const t = THREE.MathUtils.clamp((z - zone.minZ) / span, 0, 1);
    return THREE.MathUtils.lerp(zone.yStart, zone.yEnd, t);
  }

  private syncFloorElevation(alpha: number): void {
    const sample = this.sampleFloorZone(this.position.x, this.position.z);
    this.position.y = THREE.MathUtils.lerp(this.position.y, sample.y, alpha);
    this.currentSurface = sample.surface;
  }

  private updateCurrentRoom(): void {
    const x = this.position.x;
    const y = this.position.y + 0.8;
    const z = this.position.z;

    let detected: RoomId | null = null;
    for (let i = 0; i < this.roomBounds.length; i++) {
      const rb = this.roomBounds[i];
      if (
        x >= rb.minX &&
        x <= rb.maxX &&
        y >= rb.minY &&
        y <= rb.maxY &&
        z >= rb.minZ &&
        z <= rb.maxZ
      ) {
        detected = rb.room;
        break;
      }
    }
    if (detected) {
      gameStore.getState().setCurrentRoom(detected);
    }
  }

  private moveWithCollision(dx: number, dz: number): void {
    if (dx !== 0) {
      const nextX = this.position.x + dx;
      const nextY = this.sampleFloorZone(nextX, this.position.z).y;
      if (!this.collidesAt(nextX, nextY, this.position.z)) {
        this.position.x = nextX;
      }
    }
    if (dz !== 0) {
      const nextZ = this.position.z + dz;
      const nextY = this.sampleFloorZone(this.position.x, nextZ).y;
      if (!this.collidesAt(this.position.x, nextY, nextZ)) {
        this.position.z = nextZ;
      }
    }
  }

  private collidesAt(x: number, floorY: number, z: number): boolean {
    const minX = x - PLAYER_RADIUS;
    const maxX = x + PLAYER_RADIUS;
    const minZ = z - PLAYER_RADIUS;
    const maxZ = z + PLAYER_RADIUS;
    // Slight step-up tolerance (0.28m) so sloped stairs never snag feet
    const minY = floorY + 0.22;
    const maxY = floorY + this.currentEyeHeight + 0.12;

    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (!c.active) continue;
      const b = c.box;
      if (
        maxX > b.min.x &&
        minX < b.max.x &&
        maxZ > b.min.z &&
        minZ < b.max.z &&
        maxY > b.min.y &&
        minY < b.max.y
      ) {
        return true;
      }
    }
    return false;
  }

  private applyCameraTransform(_dt: number, applyBob: boolean): void {
    const bobY = applyBob ? Math.sin(this.headBobPhase) * 0.032 : 0;
    const bobX = applyBob ? Math.cos(this.headBobPhase * 0.5) * 0.018 : 0;

    this.camera.position.set(
      this.position.x + bobX,
      this.position.y + this.currentEyeHeight + bobY,
      this.position.z
    );

    this.euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this.euler);

    if (this.lanternViewmodel) {
      const level = gameStore.getState().lanternLevel;
      const raisedY = level === 'flare' ? -0.22 : level === 'snuffed' ? -0.44 : -0.31;
      const targetZ = level === 'flare' ? -0.46 : -0.54;
      this.lanternViewmodel.position.set(
        -0.33 + this.lanternSwayX + bobX * 0.45,
        THREE.MathUtils.lerp(this.lanternViewmodel.position.y, raisedY + bobY * 0.65, 0.18),
        THREE.MathUtils.lerp(this.lanternViewmodel.position.z, targetZ, 0.18)
      );
      this.lanternViewmodel.rotation.set(
        this.lanternSwayY * 1.4,
        0.18 + this.lanternSwayX * 1.2,
        -this.lanternSwayX * 1.5
      );
    }
  }
}
