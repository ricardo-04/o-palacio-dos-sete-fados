import * as THREE from 'three';
import type { DynamicCollider } from '../types';
import { gameStore } from '../state/gameStore';
import { eventBus } from '../core/EventBus';
import type { InputManager } from '../core/InputManager';

const STANDING_EYE_HEIGHT = 1.66;
const CROUCH_EYE_HEIGHT = 1.05;
const PLAYER_RADIUS = 0.34;
const WALK_SPEED = 2.9;
const SPRINT_SPEED = 4.6;
const CROUCH_SPEED = 1.65;
const MOUSE_SENSITIVITY = 0.0022;

export class PlayerController {
  private camera: THREE.PerspectiveCamera;
  private input: InputManager;
  private colliders: DynamicCollider[];
  private lanternViewmodel: THREE.Group | null = null;

  public position = new THREE.Vector3();
  public yaw = 0;
  public pitch = 0;

  private currentEyeHeight = STANDING_EYE_HEIGHT;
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
    spawnPosition: THREE.Vector3,
    spawnYaw: number
  ) {
    this.camera = camera;
    this.input = input;
    this.colliders = colliders;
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
    this.applyCameraTransform(0, false);
  }

  getForwardDirection(out = new THREE.Vector3()): THREE.Vector3 {
    return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
  }

  update(dt: number): void {
    const state = gameStore.getState();
    if (state.screen !== 'playing') {
      // Drain residual look delta so camera doesn't jump on unpause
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

    // Subtle lantern inertia sway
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

      // Footstep cadence & head-bob
      const strideRate = crouched ? 5.2 : sprinting ? 10.4 : 7.4;
      this.headBobPhase += dt * strideRate;
      this.footstepAccum += dt * (crouched ? 1.35 : sprinting ? 2.65 : 1.9);
      if (this.footstepAccum >= 1.0) {
        this.footstepAccum -= 1.0;
        // East service corridor (x > 4.2) is stone; Biblioteca/Gabinete are parquet
        const surface = this.position.x > 4.2 ? 'stone' : 'parquet';
        eventBus.emit('audio:footstep', { sprinting, crouched, surface });
      }
    } else {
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

  private moveWithCollision(dx: number, dz: number): void {
    // Axis-separated sliding resolution against active AABB colliders
    if (dx !== 0) {
      const nextX = this.position.x + dx;
      if (!this.collidesAt(nextX, this.position.z)) {
        this.position.x = nextX;
      }
    }
    if (dz !== 0) {
      const nextZ = this.position.z + dz;
      if (!this.collidesAt(this.position.x, nextZ)) {
        this.position.z = nextZ;
      }
    }
  }

  private collidesAt(x: number, z: number): boolean {
    const minX = x - PLAYER_RADIUS;
    const maxX = x + PLAYER_RADIUS;
    const minZ = z - PLAYER_RADIUS;
    const maxZ = z + PLAYER_RADIUS;
    const minY = 0.05;
    const maxY = this.currentEyeHeight + 0.12;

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
