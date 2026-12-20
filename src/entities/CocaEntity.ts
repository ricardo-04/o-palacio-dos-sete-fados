import * as THREE from 'three';
import { type CocaState, type PalaceRefs } from '../types';
import { gameStore } from '../state/gameStore';
import { eventBus } from '../core/EventBus';

const COIL_TELEGRAPH_DURATION = 2.2;
const LUNGE_MAX_DURATION = 0.95;
const STUNNED_BELL_DURATION = 7.0;
const BANISH_ANIM_DURATION = 2.2;
const HUD_SYNC_INTERVAL = 0.08;

export class CocaEntity {
  private scene: THREE.Scene;
  private palace: PalaceRefs;

  // Procedural 3D articulated dragon rig (head + 6 canvas-and-barrel-hoop segments)
  private root = new THREE.Group();
  private headGroup = new THREE.Group();
  private jawPivot = new THREE.Group();
  private tongueMesh!: THREE.Mesh;
  private leftEarringGroup = new THREE.Group();
  private eyeLight!: THREE.PointLight;
  private leftEyeMat!: THREE.MeshStandardMaterial;
  private rightEyeMat!: THREE.MeshStandardMaterial;
  private segments: THREE.Group[] = [];
  private segmentBaseZ: number[] = [];

  // Patrol axis computed dynamically from palace.entityAnchors
  private patrolStart = new THREE.Vector3();
  private patrolEnd = new THREE.Vector3();
  private patrolDir = new THREE.Vector3(0, 0, 1);
  private patrolLength = 8;
  private patrolProgress = 0.25;
  private patrolSign = 1;

  // FSM state
  private fsmState: CocaState = 'PATROL_VAULT';
  private stateElapsed = 0;
  private animClock = 0;
  private hudSyncAccum = 0;
  private springSoundAccum = 0;
  private stunRemaining = 0;
  private lungeGraceTimer = 0;
  private lostSightTimer = 0;
  private telegraphClackCount = 0;
  private lungeDir = new THREE.Vector3(0, 0, 1);
  private lungeTarget = new THREE.Vector3();
  private banishStartPos = new THREE.Vector3();
  private stunReelStart = new THREE.Vector3();
  private stunReelTarget = new THREE.Vector3();

  // Scratch vectors
  private readonly toTarget = new THREE.Vector3();
  private readonly rightVec = new THREE.Vector3();
  private readonly tempVec = new THREE.Vector3();
  private readonly projVec = new THREE.Vector3();

  private unsubscribers: (() => void)[] = [];

  constructor(scene: THREE.Scene, palace: PalaceRefs) {
    this.scene = scene;
    this.palace = palace;

    this.buildCocaMesh();
    this.scene.add(this.root);
    this.bindEvents();
    this.reset();
  }

  private bindEvents(): void {
    this.unsubscribers.push(
      eventBus.on('coca:bell_rung', ({ position }) => {
        this.onBellRung(position);
      }),
      eventBus.on('coca:pike_triggered', () => {
        this.onPikeTriggered();
      })
    );
  }

  reset(): void {
    this.patrolStart.copy(this.palace.entityAnchors.cocaPatrolStart);
    this.patrolEnd.copy(this.palace.entityAnchors.cocaPatrolEnd);
    this.patrolDir.subVectors(this.patrolEnd, this.patrolStart).setY(0);
    this.patrolLength = Math.max(1.5, this.patrolDir.length());
    this.patrolDir.normalize();

    this.fsmState = 'PATROL_VAULT';
    this.stateElapsed = 0;
    this.animClock = 0;
    this.hudSyncAccum = 0;
    this.springSoundAccum = 0;
    this.stunRemaining = 0;
    this.lungeGraceTimer = 0;
    this.lostSightTimer = 0;
    this.telegraphClackCount = 0;
    this.patrolProgress = 0.28;
    this.patrolSign = 1;

    this.root.visible = true;
    this.root.scale.setScalar(1);
    this.root.position.lerpVectors(this.patrolStart, this.patrolEnd, this.patrolProgress);
    this.root.rotation.y = Math.atan2(this.patrolDir.x, this.patrolDir.z);

    this.leftEarringGroup.visible = true;
    this.eyeLight.intensity = 1.1;

    this.pushHudState(null, 0, 0, false);
  }

  syncFromState(): void {
    const state = gameStore.getState();
    if (state.puzzles.cocaBanished || state.coca.banished) {
      this.fsmState = 'BANISHED_GRATE';
      this.stunRemaining = 0;
      this.root.visible = false;
      this.leftEarringGroup.visible = false;
      this.eyeLight.intensity = 0;
      this.pushHudState(null, 0, 0, true);
    } else {
      this.reset();
    }
  }

  update(dt: number, playerPos: THREE.Vector3, playerForward: THREE.Vector3): void {
    const state = gameStore.getState();
    if (state.screen !== 'playing') return;

    this.animClock += dt;
    this.stateElapsed += dt;
    this.lungeGraceTimer = Math.max(0, this.lungeGraceTimer - dt);

    switch (this.fsmState) {
      case 'PATROL_VAULT':
        this.updatePatrolVault(dt, playerPos, playerForward);
        break;
      case 'INVESTIGATE_LIGHT':
        this.updateInvestigateLight(dt, playerPos, playerForward);
        break;
      case 'COIL_TELEGRAPH':
        this.updateCoilTelegraph(dt, playerPos, playerForward);
        break;
      case 'CORRIDOR_LUNGE':
        this.updateCorridorLunge(dt, playerPos, playerForward);
        break;
      case 'STUNNED_BELL':
        this.updateStunnedBell(dt, playerPos, playerForward);
        break;
      case 'BANISHED_GRATE':
        this.updateBanishedGrate(dt);
        break;
    }

    if (this.root.visible) {
      this.animateDragonRig(dt);
    }
  }

  private updatePatrolVault(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): void {
    const patrolSpeed = 1.65;
    this.patrolProgress += (this.patrolSign * patrolSpeed * dt) / this.patrolLength;
    if (this.patrolProgress >= 0.94) {
      this.patrolProgress = 0.94;
      this.patrolSign = -1;
    } else if (this.patrolProgress <= 0.06) {
      this.patrolProgress = 0.06;
      this.patrolSign = 1;
    }

    this.root.position.lerpVectors(this.patrolStart, this.patrolEnd, this.patrolProgress);
    const targetYaw = Math.atan2(
      this.patrolDir.x * this.patrolSign,
      this.patrolDir.z * this.patrolSign
    );
    this.root.rotation.y = this.lerpAngle(this.root.rotation.y, targetYaw, Math.min(1, dt * 4.5));

    const state = gameStore.getState();
    const dist = this.root.position.distanceTo(playerPos);
    const inAdega = state.currentRoom === 'adega';

    // Periodic eerie iron coil-spring groan when player is in Subsolo
    this.springSoundAccum += dt;
    if (this.springSoundAccum >= 3.4) {
      this.springSoundAccum = 0;
      if (inAdega || dist < 13.5) {
        const intensity = THREE.MathUtils.clamp(1 - dist / 15, 0.2, 0.85);
        eventBus.emit('audio:coca_spring', { intensity });
      }
    }

    // Player light/proximity detection (fair stealth in oak wine-cask alcoves!)
    if (inAdega && this.lungeGraceTimer <= 0) {
      const { lateralDist } = this.projectOntoPatrolAxis(playerPos);
      const lantern = state.lanternLevel;
      const detectRange =
        lantern === 'flare'
          ? 9.6
          : lantern === 'standard'
            ? 6.6
            : lantern === 'low'
              ? 2.8
              : 1.85;
      const maxLateral = lantern === 'flare' ? 2.15 : lantern === 'standard' ? 1.55 : 1.25;

      if (dist < detectRange && lateralDist < maxLateral) {
        if (dist < 4.1 && lateralDist < 1.45) {
          this.enterCoilTelegraph(playerPos);
        } else {
          this.fsmState = 'INVESTIGATE_LIGHT';
          this.stateElapsed = 0;
          this.lostSightTimer = 0;
          eventBus.emit('audio:coca_spring', { intensity: 0.9 });
        }
        return;
      }
    }

    this.syncRadar(dt, playerPos, playerForward, 0.55);
  }

  private updateInvestigateLight(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): void {
    const state = gameStore.getState();
    const inAdega = state.currentRoom === 'adega';
    const dist = this.root.position.distanceTo(playerPos);
    const { t: playerT, lateralDist } = this.projectOntoPatrolAxis(playerPos);

    const lantern = state.lanternLevel;
    const concealed =
      !inAdega ||
      ((lantern === 'snuffed' || lantern === 'low') && dist > 3.2) ||
      (lateralDist > 1.55 && dist > 2.4);

    if (concealed) {
      this.lostSightTimer += dt;
      if (this.lostSightTimer >= 2.2) {
        this.fsmState = 'PATROL_VAULT';
        this.stateElapsed = 0;
        return;
      }
    } else {
      this.lostSightTimer = Math.max(0, this.lostSightTimer - dt * 1.5);
    }

    // Advance along patrol aisle toward player's projection
    const clampedTargetT = THREE.MathUtils.clamp(playerT, 0.06, 0.94);
    const dirSign = clampedTargetT >= this.patrolProgress ? 1 : -1;
    const step = (2.25 * dt) / this.patrolLength;
    if (Math.abs(clampedTargetT - this.patrolProgress) > 0.02) {
      this.patrolProgress = THREE.MathUtils.clamp(
        this.patrolProgress + dirSign * step,
        0.06,
        0.94
      );
      this.patrolSign = dirSign;
    }

    this.root.position.lerpVectors(this.patrolStart, this.patrolEnd, this.patrolProgress);
    const lookX = playerPos.x - this.root.position.x;
    const lookZ = playerPos.z - this.root.position.z;
    this.root.rotation.y = this.lerpAngle(
      this.root.rotation.y,
      Math.atan2(lookX, lookZ),
      Math.min(1, dt * 6.5)
    );

    if (inAdega && !concealed && dist < 4.3 && lateralDist < 1.85) {
      this.enterCoilTelegraph(playerPos);
      return;
    }

    this.syncRadar(dt, playerPos, playerForward, 0.78);
  }

  private enterCoilTelegraph(playerPos: THREE.Vector3): void {
    this.fsmState = 'COIL_TELEGRAPH';
    this.stateElapsed = 0;
    this.telegraphClackCount = 0;

    // Lock straight corridor lunge direction toward player along patrol axis
    const { t: playerT } = this.projectOntoPatrolAxis(playerPos);
    const lungeSign = playerT >= this.patrolProgress ? 1 : -1;
    this.patrolSign = lungeSign;
    this.lungeDir.copy(this.patrolDir).multiplyScalar(lungeSign);
    this.lungeTarget
      .copy(this.root.position)
      .addScaledVector(this.lungeDir, Math.min(5.6, this.patrolLength * 0.7));

    // Clamp lungeTarget strictly inside patrol bounds so she never clips a wall
    const clampedEndT = THREE.MathUtils.clamp(
      this.projectOntoPatrolAxis(this.lungeTarget).t,
      0.05,
      0.95
    );
    this.lungeTarget.lerpVectors(this.patrolStart, this.patrolEnd, clampedEndT);

    eventBus.emit('audio:coca_spring', { intensity: 1.0 });
  }

  private updateCoilTelegraph(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): void {
    // Track yaw tightly down the corridor toward lunge target
    const targetYaw = Math.atan2(this.lungeDir.x, this.lungeDir.z);
    this.root.rotation.y = this.lerpAngle(this.root.rotation.y, targetYaw, Math.min(1, dt * 8));

    // Distinct 2.2s jaw-clack audio telegraphs!
    if (this.telegraphClackCount === 0 && this.stateElapsed >= 0.2) {
      this.telegraphClackCount = 1;
      eventBus.emit('audio:coca_jaw_clack', { intensity: 0.8 });
    } else if (this.telegraphClackCount === 1 && this.stateElapsed >= 1.25) {
      this.telegraphClackCount = 2;
      eventBus.emit('audio:coca_jaw_clack', { intensity: 1.0 });
    }

    if (this.stateElapsed >= COIL_TELEGRAPH_DURATION) {
      this.fsmState = 'CORRIDOR_LUNGE';
      this.stateElapsed = 0;
      eventBus.emit('audio:coca_jaw_clack', { intensity: 1.0 });
      return;
    }

    this.syncRadar(dt, playerPos, playerForward, 0.98);
  }

  private updateCorridorLunge(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): void {
    const toEnd = this.tempVec.subVectors(this.lungeTarget, this.root.position).setY(0);
    const rem = toEnd.length();
    const lungeSpeed = 7.4;

    if (rem > 0.15) {
      toEnd.normalize();
      this.root.position.addScaledVector(toEnd, Math.min(rem, lungeSpeed * dt));
      this.patrolProgress = THREE.MathUtils.clamp(
        this.projectOntoPatrolAxis(this.root.position).t,
        0.05,
        0.95
      );
    }

    // Check catch distance -> Atmospheric Gothic pushback to Adega threshold (ZERO progress lost!)
    const horizDist = Math.hypot(
      playerPos.x - this.root.position.x,
      playerPos.z - this.root.position.z
    );
    const vertDist = Math.abs(playerPos.y - this.root.position.y);
    if (horizDist < 1.38 && vertDist < 1.5 && this.lungeGraceTimer <= 0) {
      this.lungeGraceTimer = 4.0;
      eventBus.emit('audio:coca_jaw_clack', { intensity: 1.0 });
      gameStore.getState().triggerMouraFlicker(1.8);
      gameStore.getState().pushToast('toast.coca_lunge_pushback', 'warning', 5800);
      eventBus.emit('player:pushback', {
        target: this.palace.entityAnchors.adegaSafeThreshold.clone(),
      });
      this.fsmState = 'PATROL_VAULT';
      this.stateElapsed = 0;
      this.patrolSign *= -1;
      return;
    }

    if (this.stateElapsed >= LUNGE_MAX_DURATION || rem <= 0.18) {
      this.lungeGraceTimer = 2.0;
      this.fsmState = 'PATROL_VAULT';
      this.stateElapsed = 0;
      this.patrolSign *= -1;
      return;
    }

    this.syncRadar(dt, playerPos, playerForward, 1.0);
  }

  private onBellRung(playerPos: THREE.Vector3): void {
    if (this.fsmState === 'BANISHED_GRATE') {
      gameStore.getState().pushToast('toast.coca_bell_far', 'info', 3600);
      return;
    }

    const store = gameStore.getState();
    const dist = this.root.position.distanceTo(playerPos);
    const inAdega = store.currentRoom === 'adega';

    if (!inAdega && dist > 13.5) {
      store.pushToast('toast.coca_bell_far', 'info', 4200);
      return;
    }

    this.fsmState = 'STUNNED_BELL';
    this.stateElapsed = 0;
    this.stunRemaining = STUNNED_BELL_DURATION;

    // Reel smoothly into the optical mirror / pike lane if within range so the spring pike strike looks crisp
    this.stunReelStart.copy(this.root.position);
    const pikeZone = this.palace.entityAnchors.cocaPikeZone;
    if (this.root.position.distanceTo(pikeZone) <= 8.0) {
      this.stunReelTarget.set(pikeZone.x, this.root.position.y, pikeZone.z);
    } else {
      this.stunReelTarget.copy(this.root.position);
    }

    eventBus.emit('audio:coca_jaw_clack', { intensity: 0.7 });
    store.pushToast('toast.coca_bell_stun', 'ward', 6500);
    this.pushHudState(
      this.computeRadarAngle(this.root.position, playerPos, new THREE.Vector3(0, 0, -1)),
      0.85,
      this.stunRemaining,
      false
    );
  }

  private updateStunnedBell(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): void {
    this.stunRemaining = Math.max(0, this.stunRemaining - dt);

    // Smooth 0.65s stagger into the pike lane
    if (this.stateElapsed < 0.65) {
      const t = 1 - Math.pow(1 - this.stateElapsed / 0.65, 3);
      this.root.position.lerpVectors(this.stunReelStart, this.stunReelTarget, t);
      this.patrolProgress = THREE.MathUtils.clamp(
        this.projectOntoPatrolAxis(this.root.position).t,
        0.05,
        0.95
      );
    }

    if (this.stunRemaining <= 0) {
      this.fsmState = 'PATROL_VAULT';
      this.stateElapsed = 0;
      this.lungeGraceTimer = 1.6;
      return;
    }

    this.syncRadar(dt, playerPos, playerForward, 0.85);
  }

  private onPikeTriggered(): void {
    if (this.fsmState === 'BANISHED_GRATE') return;

    this.fsmState = 'BANISHED_GRATE';
    this.stateElapsed = 0;
    this.stunRemaining = 0;
    this.leftEarringGroup.visible = false; // Severed by the spring pike!
    this.banishStartPos.copy(this.root.position);

    this.pushHudState(null, 0, 0, true);
  }

  private updateBanishedGrate(dt: number): void {
    const gratePos = this.palace.entityAnchors.cocaBanishGrate;
    const t = THREE.MathUtils.clamp(this.stateElapsed / BANISH_ANIM_DURATION, 0, 1);
    const eased = t * t;

    this.root.position.lerpVectors(this.banishStartPos, gratePos, eased);
    this.root.position.y -= eased * 0.45;

    const dx = gratePos.x - this.banishStartPos.x;
    const dz = gratePos.z - this.banishStartPos.z;
    if (dx * dx + dz * dz > 0.01) {
      this.root.rotation.y = this.lerpAngle(
        this.root.rotation.y,
        Math.atan2(dx, dz),
        Math.min(1, dt * 6)
      );
    }

    const scale = Math.max(0.02, 1 - eased * 0.92);
    this.root.scale.setScalar(scale);
    this.eyeLight.intensity = 1.4 * (1 - t);

    if (t >= 1) {
      this.root.visible = false;
      this.pushHudState(null, 0, 0, true);
    }
  }

  private animateDragonRig(dt: number): void {
    const reduced = gameStore.getState().settings.reducedFlicker;

    // 1. Undulate 6 canvas-and-barrel-hoop segments
    let waveFreq = 3.8;
    let waveAmp = 0.14;
    let zCompress = 1.0;

    if (this.fsmState === 'COIL_TELEGRAPH') {
      waveFreq = 10.5;
      waveAmp = 0.24;
      zCompress = 0.72; // Coils back like an iron spring!
    } else if (this.fsmState === 'CORRIDOR_LUNGE') {
      waveFreq = 14.0;
      waveAmp = 0.08;
      zCompress = 1.12;
    } else if (this.fsmState === 'STUNNED_BELL') {
      waveFreq = 7.5;
      waveAmp = 0.22;
      zCompress = 0.9;
    } else if (this.fsmState === 'BANISHED_GRATE') {
      waveFreq = 15.0;
      waveAmp = 0.3;
      zCompress = 0.85;
    }

    for (let i = 0; i < this.segments.length; i++) {
      const seg = this.segments[i];
      const baseZ = this.segmentBaseZ[i];
      const phase = this.animClock * waveFreq - i * 0.78;
      const sway = Math.sin(phase) * waveAmp * (0.45 + i * 0.16);
      seg.position.x = THREE.MathUtils.lerp(seg.position.x, sway, Math.min(1, dt * 10));
      seg.position.z = THREE.MathUtils.lerp(seg.position.z, baseZ * zCompress, Math.min(1, dt * 8));
      seg.position.y = 0.62 + Math.cos(phase * 0.8) * 0.045 - i * 0.03;
      seg.rotation.y = Math.cos(phase) * 0.16;
      seg.rotation.z = Math.sin(phase) * 0.06;
    }

    // 2. Head & hinged snapping jaw animation
    let targetJaw = 0.14 + Math.sin(this.animClock * 2.2) * 0.06;
    let headPitch = 0;
    let headRoll = 0;
    let eyeIntensity = 1.4;

    if (this.fsmState === 'COIL_TELEGRAPH') {
      // Rapid menacing wooden jaw-clack!
      const clack = Math.abs(Math.sin(this.animClock * 13.0));
      targetJaw = 0.06 + clack * 0.52;
      headPitch = -0.18;
      eyeIntensity = reduced ? 2.4 : 2.2 + Math.sin(this.animClock * 18) * 0.8;
    } else if (this.fsmState === 'CORRIDOR_LUNGE') {
      targetJaw = 0.62;
      headPitch = 0.06;
      eyeIntensity = 2.8;
    } else if (this.fsmState === 'STUNNED_BELL') {
      // Dizzy reeling head shake!
      targetJaw = 0.36 + Math.sin(this.animClock * 6) * 0.12;
      headPitch = 0.22;
      headRoll = Math.sin(this.animClock * 9.0) * 0.34;
      eyeIntensity = reduced ? 0.8 : 0.7 + Math.sin(this.animClock * 14) * 0.45;
    }

    this.jawPivot.rotation.x = THREE.MathUtils.lerp(
      this.jawPivot.rotation.x,
      targetJaw,
      Math.min(1, dt * 14)
    );
    this.headGroup.rotation.x = THREE.MathUtils.lerp(
      this.headGroup.rotation.x,
      headPitch,
      Math.min(1, dt * 8)
    );
    this.headGroup.rotation.z = THREE.MathUtils.lerp(
      this.headGroup.rotation.z,
      headRoll,
      Math.min(1, dt * 8)
    );
    this.headGroup.position.y = 0.96 + Math.sin(this.animClock * 3.8) * 0.05;

    // Crimson tongue flick inside maw
    this.tongueMesh.rotation.x = -0.1 + Math.sin(this.animClock * 9.5) * 0.16;

    // Silver filigree earring pendulum swing on left ear
    if (this.leftEarringGroup.visible) {
      this.leftEarringGroup.rotation.z = Math.sin(this.animClock * 5.2) * 0.22;
    }

    // Glowing amber wick eyes
    this.leftEyeMat.emissiveIntensity = eyeIntensity;
    this.rightEyeMat.emissiveIntensity = eyeIntensity;
    if (this.fsmState !== 'BANISHED_GRATE') {
      this.eyeLight.intensity = 0.7 + eyeIntensity * 0.45;
    }
  }

  private projectOntoPatrolAxis(pos: THREE.Vector3): { t: number; lateralDist: number } {
    this.projVec.subVectors(pos, this.patrolStart).setY(0);
    const along = this.projVec.dot(this.patrolDir);
    const t = along / this.patrolLength;
    const clampedAlong = THREE.MathUtils.clamp(along, 0, this.patrolLength);
    const closestX = this.patrolStart.x + this.patrolDir.x * clampedAlong;
    const closestZ = this.patrolStart.z + this.patrolDir.z * clampedAlong;
    const lateralDist = Math.hypot(pos.x - closestX, pos.z - closestZ);
    return { t, lateralDist };
  }

  private syncRadar(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3,
    baseIntensity: number
  ): void {
    this.hudSyncAccum += dt;
    if (this.hudSyncAccum < HUD_SYNC_INTERVAL) return;
    this.hudSyncAccum = 0;

    const state = gameStore.getState();
    const dist = this.root.position.distanceTo(playerPos);
    if (state.currentRoom !== 'adega' && dist > 12.5) {
      this.pushHudState(null, 0, this.stunRemaining, false);
      return;
    }

    const angle = this.computeRadarAngle(this.root.position, playerPos, playerForward);
    const distFactor = THREE.MathUtils.clamp(1 - dist / 15, 0.25, 1.0);
    const intensity = Math.max(baseIntensity * distFactor, this.fsmState === 'COIL_TELEGRAPH' ? 0.95 : 0.25);
    this.pushHudState(angle, intensity, this.stunRemaining, false);
  }

  private computeRadarAngle(
    targetWorldPos: THREE.Vector3,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): number {
    this.toTarget.subVectors(targetWorldPos, playerPos).setY(0);
    if (this.toTarget.lengthSq() < 0.0001) return 0;
    this.toTarget.normalize();
    this.rightVec.set(-playerForward.z, 0, playerForward.x).normalize();
    return Math.atan2(this.toTarget.dot(this.rightVec), this.toTarget.dot(playerForward));
  }

  private pushHudState(
    radarAngle: number | null,
    radarIntensity: number,
    stunTimer: number,
    banished: boolean
  ): void {
    gameStore.getState().updateCoca({
      state: this.fsmState,
      stunTimer,
      radarAngle,
      radarIntensity,
      banished,
    });
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  // ==========================================================================
  // Procedural 3D Construction: A Coca de Val-da-Névoa (Festa da Coca Dragon)
  // ==========================================================================
  private buildCocaMesh(): void {
    const canvasMat = new THREE.MeshStandardMaterial({
      color: 0x3b4834, // Damp painted processional canvas & river moss
      roughness: 0.88,
      metalness: 0.08,
    });
    const barrelHoopMat = new THREE.MeshStandardMaterial({
      color: 0x2a1f19, // Aged iron-banded chestnut hoops
      roughness: 0.62,
      metalness: 0.58,
    });
    const splitWoodMat = new THREE.MeshStandardMaterial({
      color: 0x452d1d, // Carved weathered chestnut wood
      roughness: 0.82,
      metalness: 0.1,
    });
    const flakingGoldMat = new THREE.MeshStandardMaterial({
      color: 0xd4a43e,
      roughness: 0.36,
      metalness: 0.82,
      emissive: 0x362204,
      emissiveIntensity: 0.25,
    });
    const riverScaleMat = new THREE.MeshStandardMaterial({
      color: 0x204d3e,
      roughness: 0.38,
      metalness: 0.32,
    });
    const tongueMat = new THREE.MeshStandardMaterial({
      color: 0xb01524,
      roughness: 0.45,
      emissive: 0x3a050b,
      emissiveIntensity: 0.35,
    });
    const toothMat = new THREE.MeshStandardMaterial({
      color: 0xd9cdb2,
      roughness: 0.6,
    });
    const silverFiligreeMat = new THREE.MeshStandardMaterial({
      color: 0xe6edf5,
      roughness: 0.16,
      metalness: 0.94,
      emissive: 0x6c88a8,
      emissiveIntensity: 0.45,
    });

    this.leftEyeMat = new THREE.MeshStandardMaterial({
      color: 0xffc64a,
      emissive: 0xff8a00,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    this.rightEyeMat = this.leftEyeMat.clone();

    // --- 1. Six Articulated Canvas-and-Barrel-Hoop Segments ---
    const segRadii = [0.38, 0.42, 0.39, 0.33, 0.25, 0.15];
    const segLengths = [0.46, 0.48, 0.46, 0.44, 0.42, 0.44];
    let zCursor = 0.05;

    for (let i = 0; i < 6; i++) {
      const segGroup = new THREE.Group();
      const radius = segRadii[i];
      const len = segLengths[i];
      const baseZ = zCursor;
      segGroup.position.set(0, 0.62 - i * 0.03, baseZ);

      // Painted canvas drum segment (aligned along Z)
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.92, radius, len, 12),
        canvasMat
      );
      drum.rotation.x = Math.PI / 2;
      segGroup.add(drum);

      // Barrel hoop iron bands front & back
      const hoopFront = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.97, 0.024, 8, 16),
        barrelHoopMat
      );
      hoopFront.position.z = len * 0.34;
      segGroup.add(hoopFront);

      const hoopBack = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 1.0, 0.022, 8, 16),
        barrelHoopMat
      );
      hoopBack.position.z = -len * 0.34;
      segGroup.add(hoopBack);

      // Dorsal river-scale ridge fin + flaking gold trim stud
      const dorsalFin = new THREE.Mesh(
        new THREE.ConeGeometry(radius * 0.24, radius * 0.62, 5),
        riverScaleMat
      );
      dorsalFin.position.set(0, radius + 0.08, 0);
      dorsalFin.rotation.x = -0.22;
      segGroup.add(dorsalFin);

      if (i % 2 === 0) {
        const giltStud = new THREE.Mesh(
          new THREE.BoxGeometry(radius * 1.95, 0.045, 0.08),
          flakingGoldMat
        );
        giltStud.position.set(0, 0.04, 0);
        segGroup.add(giltStud);
      }

      // Tail iron rattle hoop on final segment
      if (i === 5) {
        const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 8), riverScaleMat);
        tailTip.rotation.x = -Math.PI / 2;
        tailTip.position.z = -0.4;
        segGroup.add(tailTip);

        const rattleRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.11, 0.018, 6, 12),
          flakingGoldMat
        );
        rattleRing.position.z = -0.58;
        segGroup.add(rattleRing);
      }

      this.segments.push(segGroup);
      this.segmentBaseZ.push(baseZ);
      this.root.add(segGroup);
      zCursor -= len * 0.94;
    }

    // --- 2. Split-Wood Draconic Head with Coiled Iron Neck & Flaking Gold Trim ---
    this.headGroup.position.set(0, 0.96, 0.58);
    this.root.add(this.headGroup);

    // Coiled iron neck springs linking segment 0 to head
    for (let s = 0; s < 3; s++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.22 - s * 0.02, 0.025, 8, 14), barrelHoopMat);
      coil.position.set(0, -0.14 + s * 0.05, -0.34 + s * 0.09);
      this.headGroup.add(coil);
    }

    // Upper cranium & split-wood snout
    const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.48), splitWoodMat);
    cranium.position.set(0, 0.06, 0.05);
    this.headGroup.add(cranium);

    const upperSnout = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.5), splitWoodMat);
    upperSnout.position.set(0, 0.02, 0.48);
    this.headGroup.add(upperSnout);

    // Flaking gold leaf crest & brow plates
    const snoutGilt = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.46), flakingGoldMat);
    snoutGilt.position.set(0, 0.11, 0.46);
    this.headGroup.add(snoutGilt);

    const crestHornL = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 7), flakingGoldMat);
    crestHornL.position.set(0.16, 0.28, -0.1);
    crestHornL.rotation.set(-0.55, 0, -0.25);
    const crestHornR = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 7), flakingGoldMat);
    crestHornR.position.set(-0.16, 0.28, -0.1);
    crestHornR.rotation.set(-0.55, 0, 0.25);
    this.headGroup.add(crestHornL, crestHornR);

    // Glowing amber wick eyes
    const eyeGeo = new THREE.SphereGeometry(0.052, 10, 10);
    const leftEye = new THREE.Mesh(eyeGeo, this.leftEyeMat);
    leftEye.position.set(0.18, 0.12, 0.24);
    const rightEye = new THREE.Mesh(eyeGeo, this.rightEyeMat);
    rightEye.position.set(-0.18, 0.12, 0.24);
    this.headGroup.add(leftEye, rightEye);

    // Non-shadow ambient eye glow (keeps scene shadow lights <= 2!)
    this.eyeLight = new THREE.PointLight(0xff9220, 1.2, 6.5, 1.8);
    this.eyeLight.castShadow = false;
    this.eyeLight.position.set(0, 0.12, 0.48);
    this.headGroup.add(this.eyeLight);

    // Upper wooden saw-teeth
    const toothGeo = new THREE.ConeGeometry(0.025, 0.075, 5);
    for (let i = 0; i < 4; i++) {
      const zPos = 0.3 + i * 0.12;
      const tL = new THREE.Mesh(toothGeo, toothMat);
      tL.position.set(0.14, -0.08, zPos);
      tL.rotation.x = Math.PI;
      const tR = new THREE.Mesh(toothGeo, toothMat);
      tR.position.set(-0.14, -0.08, zPos);
      tR.rotation.x = Math.PI;
      this.headGroup.add(tL, tR);
    }

    // --- 3. Hinged Snapping Lower Jaw + Crimson Tongue ---
    this.jawPivot.position.set(0, -0.08, 0.08);
    this.headGroup.add(this.jawPivot);

    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.56), splitWoodMat);
    lowerJaw.position.set(0, -0.04, 0.32);
    this.jawPivot.add(lowerJaw);

    const jawIronRim = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.035, 0.54), barrelHoopMat);
    jawIronRim.position.set(0, -0.09, 0.32);
    this.jawPivot.add(jawIronRim);

    for (let i = 0; i < 4; i++) {
      const zPos = 0.22 + i * 0.11;
      const btL = new THREE.Mesh(toothGeo, toothMat);
      btL.position.set(0.13, 0.04, zPos);
      const btR = new THREE.Mesh(toothGeo, toothMat);
      btR.position.set(-0.13, 0.04, zPos);
      this.jawPivot.add(btL, btR);
    }

    // Crimson tongue inside snapping maw
    this.tongueMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.44), tongueMat);
    this.tongueMesh.position.set(0, 0.025, 0.32);
    this.jawPivot.add(this.tongueMesh);

    // --- 4. Detachable Left Silver Filigree Hoop Earring (Ward I!) ---
    // In local head space facing +Z, +X is A Coca's LEFT ear
    const earFrillL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.14), riverScaleMat);
    earFrillL.position.set(0.25, 0.08, -0.04);
    this.headGroup.add(earFrillL);

    this.leftEarringGroup.position.set(0.29, 0.01, -0.02);
    this.headGroup.add(this.leftEarringGroup);

    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 10, 22), silverFiligreeMat);
    hoop.position.set(0, -0.1, 0);
    hoop.rotation.y = Math.PI * 0.35;
    this.leftEarringGroup.add(hoop);

    const filigreeBead = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), silverFiligreeMat);
    filigreeBead.position.set(0, -0.21, 0);
    this.leftEarringGroup.add(filigreeBead);
  }
}
