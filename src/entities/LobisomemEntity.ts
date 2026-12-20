import * as THREE from 'three';
import {
  INTERACTABLE_IDS,
  type LobisomemState,
  type PalaceRefs,
} from '../types';
import { gameStore } from '../state/gameStore';
import { eventBus } from '../core/EventBus';

const CLOUD_PHASE_DURATION = 11.0;
const SURGE_PHASE_DURATION = 11.5;
const FADO_DISSOLVE_DURATION = 3.2;
const HUD_SYNC_INTERVAL = 0.08;

export class LobisomemEntity {
  private scene: THREE.Scene;
  private palace: PalaceRefs;

  // Procedural 3D gaunt Iberian wolf-man aristocrat (~2.15 m)
  private root = new THREE.Group();
  private bodyPivot = new THREE.Group();
  private torsoGroup = new THREE.Group();
  private headGroup = new THREE.Group();
  private jawPivot = new THREE.Group();
  private leftArmPivot = new THREE.Group();
  private rightArmPivot = new THREE.Group();
  private leftLegPivot = new THREE.Group();
  private rightLegPivot = new THREE.Group();
  private chainPivot = new THREE.Group();
  private eyeLight!: THREE.PointLight;
  private eyeMat!: THREE.MeshStandardMaterial;
  private sparkPoints!: THREE.Points;
  private sparkVelocities: Float32Array = new Float32Array(0);

  // FSM & patrol state
  private fsmState: LobisomemState = 'DORMANT_CLOUD';
  private moonlightSurge = false;
  private surgeCycleTimer = 0;
  private stateElapsed = 0;
  private animClock = 0;
  private hudSyncAccum = 0;
  private chainSoundAccum = 0;
  private howlCooldown = 0;
  private catchGraceTimer = 0;
  private waypointIndex = 0;
  private targetPos = new THREE.Vector3();
  private dissolveStartY = 0;

  // Scratch vectors
  private readonly toTarget = new THREE.Vector3();
  private readonly rightVec = new THREE.Vector3();

  private unsubscribers: (() => void)[] = [];

  constructor(scene: THREE.Scene, palace: PalaceRefs) {
    this.scene = scene;
    this.palace = palace;

    this.buildLobisomemRig();
    this.buildChainSparks();
    this.scene.add(this.root);

    this.bindEvents();
    this.reset();
  }

  private bindEvents(): void {
    this.unsubscribers.push(
      eventBus.on('lobisomem:casaca_burned', () => {
        this.enterFadoBroken('casaca');
      }),
      eventBus.on('lobisomem:lancet_used', ({ position }) => {
        this.onLancetUsed(position);
      })
    );
  }

  reset(): void {
    this.fsmState = 'DORMANT_CLOUD';
    this.moonlightSurge = false;
    this.surgeCycleTimer = 4.5;
    this.stateElapsed = 0;
    this.animClock = 0;
    this.hudSyncAccum = 0;
    this.chainSoundAccum = 0;
    this.howlCooldown = 0;
    this.catchGraceTimer = 0;
    this.waypointIndex = 0;

    const wps = this.palace.entityAnchors.lobisomemWaypoints;
    if (wps.length > 0) {
      this.root.position.copy(wps[0]);
      this.targetPos.copy(wps[Math.min(1, wps.length - 1)]);
    } else {
      this.root.position.set(19, 0, -2);
      this.targetPos.set(19, 0, 6);
    }

    this.root.visible = true;
    this.root.scale.setScalar(1);
    this.eyeMat.color.setHex(0xffb84a);
    this.eyeMat.emissive.setHex(0xff8c1a);
    this.eyeMat.emissiveIntensity = 1.6;
    this.eyeLight.color.setHex(0xa8c8ff);
    this.eyeLight.intensity = 1.1;

    this.pushHudState(null, 0, false, false);
  }

  syncFromState(): void {
    const state = gameStore.getState();
    if (state.puzzles.lobisomemResolved || state.lobisomem.resolved) {
      this.fsmState = 'FADO_BROKEN';
      this.moonlightSurge = false;
      this.stateElapsed = FADO_DISSOLVE_DURATION;
      this.root.visible = false;
      this.eyeLight.intensity = 0;
      this.pushHudState(null, 0, false, true);
    } else {
      this.reset();
    }
  }

  update(dt: number, playerPos: THREE.Vector3, playerForward: THREE.Vector3): void {
    const state = gameStore.getState();
    if (state.screen !== 'playing') return;

    this.animClock += dt;
    this.stateElapsed += dt;
    this.howlCooldown = Math.max(0, this.howlCooldown - dt);
    this.catchGraceTimer = Math.max(0, this.catchGraceTimer - dt);

    if (this.fsmState === 'FADO_BROKEN') {
      this.updateFadoBroken(dt);
      return;
    }

    // Rhythmic Sintra Moonlight Surge cycle
    this.surgeCycleTimer += dt;
    const phaseDur = this.moonlightSurge ? SURGE_PHASE_DURATION : CLOUD_PHASE_DURATION;
    if (this.surgeCycleTimer >= phaseDur) {
      this.surgeCycleTimer = 0;
      this.moonlightSurge = !this.moonlightSurge;
      if (this.moonlightSurge) {
        if (this.fsmState === 'DORMANT_CLOUD') {
          this.fsmState = 'SURGE_RUN';
          this.stateElapsed = 0;
        }
        if (this.isPlayerInLobisomemWing(state.currentRoom) && this.howlCooldown <= 0) {
          this.howlCooldown = 6.0;
          eventBus.emit('audio:wolf_howl', { intensity: 0.78 });
        }
      } else if (this.fsmState === 'SURGE_RUN') {
        this.fsmState = 'DORMANT_CLOUD';
        this.stateElapsed = 0;
      }
    }

    switch (this.fsmState) {
      case 'DORMANT_CLOUD':
      case 'SURGE_RUN':
        this.updatePatrol(dt, playerPos, playerForward);
        break;
      case 'HUNT_SOUND':
        this.updateHunt(dt, playerPos, playerForward);
        break;
    }

    if (this.root.visible) {
      this.animateRig(dt);
      this.animateChainSparks(dt);
    }
  }

  private isPlayerInLobisomemWing(room: string): boolean {
    return room === 'salao_baile' || room === 'aposentos' || room === 'torreao';
  }

  private isRoomDrapedSafe(room: string): boolean {
    const p = gameStore.getState().puzzles;
    if (room === 'salao_baile') return p.salaoWindowDrapesClosed;
    if (room === 'aposentos') return p.aposentosDrapesClosed;
    return false;
  }

  private updatePatrol(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): void {
    const state = gameStore.getState();
    const inWing = this.isPlayerInLobisomemWing(state.currentRoom);
    const speed = this.moonlightSurge ? 3.25 : 1.75;

    this.moveTowardTarget(this.targetPos, speed, dt);

    if (this.root.position.distanceTo(this.targetPos) < 0.45) {
      this.pickNextWaypoint();
    }

    // Chain dragging foley in wing
    this.chainSoundAccum += dt;
    const chainPeriod = this.moonlightSurge ? 1.85 : 3.2;
    if (this.chainSoundAccum >= chainPeriod) {
      this.chainSoundAccum = 0;
      if (inWing) {
        const dist = this.root.position.distanceTo(playerPos);
        const intensity = THREE.MathUtils.clamp(1 - dist / 16, 0.2, 0.85);
        eventBus.emit('audio:chain_drag', { intensity });
      }
    }

    // Detection: respects velvet drapes! Draped rooms cut moonlight & hide the player!
    if (inWing && this.catchGraceTimer <= 0) {
      const dist = this.root.position.distanceTo(playerPos);
      const vertDist = Math.abs(playerPos.y - this.root.position.y);
      const drapedSafe = this.isRoomDrapedSafe(state.currentRoom);
      const lanternBonus = state.lanternLevel === 'flare' ? 2.4 : state.lanternLevel === 'snuffed' ? -1.4 : 0;
      const detectRange = drapedSafe
        ? 2.2
        : Math.max(2.6, (this.moonlightSurge ? 8.8 : 4.8) + lanternBonus);

      if (dist < detectRange && vertDist < 2.2) {
        this.fsmState = 'HUNT_SOUND';
        this.stateElapsed = 0;
        if (this.howlCooldown <= 0) {
          this.howlCooldown = 5.5;
          eventBus.emit('audio:wolf_howl', { intensity: 0.95 });
        }
        return;
      }
    }

    this.syncRadar(dt, playerPos, playerForward, this.moonlightSurge ? 0.68 : 0.42);
  }

  private updateHunt(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): void {
    const state = gameStore.getState();
    const inWing = this.isPlayerInLobisomemWing(state.currentRoom);
    const drapedSafe = this.isRoomDrapedSafe(state.currentRoom);
    const dist = this.root.position.distanceTo(playerPos);

    // Leave hunt if player exits wing, ducks behind drawn drapes at distance, or chase expires
    if (!inWing || (drapedSafe && dist > 3.2) || this.stateElapsed > 8.0) {
      this.fsmState = this.moonlightSurge ? 'SURGE_RUN' : 'DORMANT_CLOUD';
      this.stateElapsed = 0;
      this.pickNextWaypoint();
      return;
    }

    const huntSpeed = this.moonlightSurge ? 3.95 : 2.9;
    this.moveTowardTarget(playerPos, huntSpeed, dt);

    // Frequent chain sparks foley while hunting
    this.chainSoundAccum += dt;
    if (this.chainSoundAccum >= 1.35) {
      this.chainSoundAccum = 0;
      eventBus.emit('audio:chain_drag', { intensity: 0.92 });
    }

    // Gentle gothic pushback on catch (ZERO lost progress!)
    const horizDist = Math.hypot(
      playerPos.x - this.root.position.x,
      playerPos.z - this.root.position.z
    );
    const vertDist = Math.abs(playerPos.y - this.root.position.y);
    if (horizDist < 1.35 && vertDist < 1.55 && this.catchGraceTimer <= 0) {
      this.catchGraceTimer = 4.4;
      eventBus.emit('audio:wolf_howl', { intensity: 1.0 });
      gameStore.getState().triggerMouraFlicker(1.7);
      gameStore.getState().pushToast('toast.lobisomem_pushback', 'warning', 6200);
      eventBus.emit('player:pushback', {
        target: this.palace.entityAnchors.lobisomemSafeThreshold.clone(),
      });
      this.fsmState = 'DORMANT_CLOUD';
      this.stateElapsed = 0;
      this.pickNextWaypoint();
      return;
    }

    this.syncRadar(dt, playerPos, playerForward, 0.96);
  }

  private onLancetUsed(playerPos: THREE.Vector3): void {
    const store = gameStore.getState();
    if (this.fsmState === 'FADO_BROKEN' || store.puzzles.lobisomemResolved) {
      store.pushToast(
        {
          pt: 'O fado de Dom Afonso já foi quebrado em paz.',
          en: "Dom Afonso's fado has already been broken in peace.",
        },
        'info',
        3600
      );
      return;
    }

    const dist = this.root.position.distanceTo(playerPos);
    const inWing = this.isPlayerInLobisomemWing(store.currentRoom);
    if (dist <= 4.8 || (inWing && dist <= 5.4)) {
      this.enterFadoBroken('lancet');
    } else {
      store.pushToast('toast.lancet_far', 'info', 4800);
    }
  }

  private enterFadoBroken(path: 'casaca' | 'lancet'): void {
    if (this.fsmState === 'FADO_BROKEN') return;

    this.fsmState = 'FADO_BROKEN';
    this.moonlightSurge = false;
    this.stateElapsed = 0;
    this.dissolveStartY = this.root.position.y;

    const store = gameStore.getState();
    store.updatePuzzles({
      lobisomemResolved: true,
      afonsoResolutionPath: path,
      wardIVSpawned: true,
    });

    // Reveal Ward IV (Signet Ring of the Seventh Son) and enable pickup!
    this.palace.aposentosWardIVMesh.visible = true;
    const wardCfg = this.palace.interactables.get(INTERACTABLE_IDS.PROP_WARD_IV);
    if (wardCfg) wardCfg.enabled = true;

    // Peaceful silver transformation
    this.eyeMat.color.setHex(0xe8f4ff);
    this.eyeMat.emissive.setHex(0xb8dcff);
    this.eyeMat.emissiveIntensity = 2.4;
    this.eyeLight.color.setHex(0xd6ecff);
    this.eyeLight.intensity = 2.5;

    eventBus.emit('audio:wolf_howl', { intensity: 0.55 });
    eventBus.emit('audio:clue_discovered');
    store.pushToast(
      path === 'lancet' ? 'toast.lobisomem_lancet_broken' : 'toast.lobisomem_casaca_broken',
      'ward',
      7800
    );

    this.pushHudState(null, 0, false, true);
  }

  private updateFadoBroken(_dt: number): void {
    if (!this.root.visible) return;
    const t = THREE.MathUtils.clamp(this.stateElapsed / FADO_DISSOLVE_DURATION, 0, 1);
    const eased = t * t * (3 - 2 * t);

    // Straightens gracefully out of beastly hunch and fades into silver Sintra moonlight
    this.torsoGroup.rotation.x = THREE.MathUtils.lerp(0.65, -0.1, eased);
    this.root.position.y = this.dissolveStartY + eased * 0.75;
    const s = Math.max(0.02, 1 - eased * 0.92);
    this.root.scale.set(s, 1 + eased * 0.2, s);
    this.eyeLight.intensity = 2.5 * (1 - eased);

    if (t >= 1) {
      this.root.visible = false;
      this.pushHudState(null, 0, false, true);
    }
  }

  private pickNextWaypoint(): void {
    const wps = this.palace.entityAnchors.lobisomemWaypoints;
    if (wps.length === 0) return;

    const p = gameStore.getState().puzzles;
    // Try up to wps.length candidates to prefer undraped rooms when possible
    for (let attempt = 0; attempt < wps.length; attempt++) {
      this.waypointIndex = (this.waypointIndex + 1) % wps.length;
      const cand = wps[this.waypointIndex];
      const inSalao = cand.z > 1.8 && cand.y < 1.5;
      const inAposentos = cand.z <= 1.8 && cand.y < 1.5;
      if (attempt < wps.length - 1) {
        if (inSalao && p.salaoWindowDrapesClosed) continue;
        if (inAposentos && p.aposentosDrapesClosed) continue;
      }
      this.targetPos.copy(cand);
      return;
    }
    this.targetPos.copy(wps[this.waypointIndex]);
  }

  private moveTowardTarget(target: THREE.Vector3, speed: number, dt: number): void {
    this.toTarget.subVectors(target, this.root.position);
    const horizDist = Math.hypot(this.toTarget.x, this.toTarget.z);
    if (horizDist > 0.08) {
      const step = Math.min(horizDist, speed * dt);
      const nx = this.toTarget.x / horizDist;
      const nz = this.toTarget.z / horizDist;
      this.root.position.x += nx * step;
      this.root.position.z += nz * step;
      const yaw = Math.atan2(nx, nz);
      this.root.rotation.y = this.lerpAngle(this.root.rotation.y, yaw, Math.min(1, dt * 6.5));
    }
    this.root.position.y = THREE.MathUtils.lerp(
      this.root.position.y,
      target.y,
      Math.min(1, dt * 5.0)
    );
  }

  private animateRig(dt: number): void {
    const bounding = this.fsmState === 'HUNT_SOUND' || this.moonlightSurge;
    const strideFreq = this.fsmState === 'HUNT_SOUND' ? 11.5 : bounding ? 9.0 : 5.2;
    const stride = Math.sin(this.animClock * strideFreq);

    // Hunched biped vs rapid bounding quadruped-lean
    const targetTorsoPitch = bounding ? 0.68 : 0.34;
    this.torsoGroup.rotation.x = THREE.MathUtils.lerp(
      this.torsoGroup.rotation.x,
      targetTorsoPitch + Math.abs(stride) * 0.08,
      Math.min(1, dt * 8)
    );
    this.bodyPivot.position.y = Math.abs(stride) * (bounding ? 0.14 : 0.05);

    this.leftLegPivot.rotation.x = stride * (bounding ? 0.68 : 0.38);
    this.rightLegPivot.rotation.x = -stride * (bounding ? 0.68 : 0.38);
    this.leftArmPivot.rotation.x = -stride * (bounding ? 0.8 : 0.42) - (bounding ? 0.45 : 0.2);
    this.rightArmPivot.rotation.x = stride * (bounding ? 0.8 : 0.42) - (bounding ? 0.45 : 0.2);

    // Snarling jaw & trailing wrist chain swing
    this.jawPivot.rotation.x =
      (bounding ? 0.28 : 0.1) + Math.abs(Math.sin(this.animClock * 4.2)) * 0.16;
    this.chainPivot.rotation.z = Math.sin(this.animClock * strideFreq) * 0.28;
    this.chainPivot.rotation.x = 0.25 + Math.cos(this.animClock * strideFreq) * 0.22;

    const reduced = gameStore.getState().settings.reducedFlicker;
    this.eyeLight.intensity = reduced
      ? 1.2
      : (bounding ? 1.65 : 0.95) + Math.sin(this.animClock * 7.5) * 0.25;
  }

  private animateChainSparks(dt: number): void {
    const posAttr = this.sparkPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const count = arr.length / 3;
    const rate = this.moonlightSurge || this.fsmState === 'HUNT_SOUND' ? 1.55 : 0.85;

    for (let i = 0; i < count; i++) {
      arr[i * 3] += this.sparkVelocities[i * 3] * dt * rate;
      arr[i * 3 + 1] += this.sparkVelocities[i * 3 + 1] * dt * rate;
      arr[i * 3 + 2] += this.sparkVelocities[i * 3 + 2] * dt * rate;
      this.sparkVelocities[i * 3 + 1] -= 2.4 * dt; // Gravity arc

      if (arr[i * 3 + 1] < 0.02) {
        // Respawn spark where iron chain drags behind right wrist on stone floor
        arr[i * 3] = 0.22 + (Math.random() - 0.5) * 0.18;
        arr[i * 3 + 1] = 0.06 + Math.random() * 0.12;
        arr[i * 3 + 2] = -0.35 + (Math.random() - 0.5) * 0.24;
        this.sparkVelocities[i * 3] = (Math.random() - 0.5) * 0.65;
        this.sparkVelocities[i * 3 + 1] = 0.55 + Math.random() * 0.85;
        this.sparkVelocities[i * 3 + 2] = -0.5 - Math.random() * 0.9;
      }
    }
    posAttr.needsUpdate = true;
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
    if (!this.isPlayerInLobisomemWing(state.currentRoom) && dist > 13.5) {
      this.pushHudState(null, 0, this.moonlightSurge, false);
      return;
    }

    const angle = this.computeRadarAngle(this.root.position, playerPos, playerForward);
    const distFactor = THREE.MathUtils.clamp(1 - dist / 18, 0.25, 1.0);
    const intensity = Math.max(baseIntensity * distFactor, this.fsmState === 'HUNT_SOUND' ? 0.95 : 0.22);
    this.pushHudState(angle, intensity, this.moonlightSurge, false);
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
    moonlightSurge: boolean,
    resolved: boolean
  ): void {
    gameStore.getState().updateLobisomem({
      state: this.fsmState,
      moonlightSurge,
      radarAngle,
      radarIntensity,
      resolved,
    });
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  // ==========================================================================
  // Procedural 3D Rig: Dom Afonso, O Lobisomem (~2.15 m gaunt Iberian wolf-man)
  // ==========================================================================
  private buildLobisomemRig(): void {
    const furMat = new THREE.MeshStandardMaterial({
      color: 0x2d3038, // Dark patchy charcoal-silver Iberian fur
      roughness: 0.92,
      metalness: 0.06,
    });
    const silverManeMat = new THREE.MeshStandardMaterial({
      color: 0x626b7a,
      roughness: 0.88,
      metalness: 0.12,
    });
    const shirtMat = new THREE.MeshStandardMaterial({
      color: 0xc9c2b2, // Shredded aristocratic linen shirt
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    const breechesMat = new THREE.MeshStandardMaterial({
      color: 0x16171d, // Shredded black silk breeches
      roughness: 0.65,
      metalness: 0.1,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x3b3d42,
      roughness: 0.45,
      metalness: 0.85,
    });
    const tearMat = new THREE.MeshStandardMaterial({
      color: 0xaad8ff,
      emissive: 0x5ea8ff,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    });

    this.eyeMat = new THREE.MeshStandardMaterial({
      color: 0xffb84a,
      emissive: 0xff8c1a,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });

    this.root.add(this.bodyPivot);

    // 1. Gaunt Digitigrade Legs + Shredded Black Silk Breeches
    const buildLeg = (side: -1 | 1, pivot: THREE.Group) => {
      pivot.position.set(side * 0.17, 1.02, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.52, 8), breechesMat);
      thigh.position.set(0, -0.24, 0.04);
      thigh.rotation.x = -0.22;
      pivot.add(thigh);

      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.048, 0.54, 8), furMat);
      shin.position.set(0, -0.72, -0.02);
      shin.rotation.x = 0.18;
      pivot.add(shin);

      const paw = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.22), furMat);
      paw.position.set(0, -0.98, 0.08);
      pivot.add(paw);

      this.bodyPivot.add(pivot);
    };
    buildLeg(-1, this.leftLegPivot);
    buildLeg(1, this.rightLegPivot);

    // 2. Gaunt Torso + Shredded Aristocratic Linen Shirt & Silver Shoulder Mane
    this.torsoGroup.position.set(0, 1.04, 0);
    this.bodyPivot.add(this.torsoGroup);

    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.22, 10), breechesMat);
    pelvis.position.y = 0.08;
    this.torsoGroup.add(pelvis);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.15, 0.62, 10), furMat);
    chest.position.y = 0.48;
    this.torsoGroup.add(chest);

    // Torn linen shirt front & hanging tatters
    const shirtFront = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.17, 0.44, 10, 1, true, -1.1, 2.2), shirtMat);
    shirtFront.position.y = 0.44;
    this.torsoGroup.add(shirtFront);

    for (let i = 0; i < 4; i++) {
      const tatter = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 4), shirtMat);
      tatter.position.set((i - 1.5) * 0.11, 0.16, 0.15);
      tatter.rotation.x = Math.PI;
      this.torsoGroup.add(tatter);
    }

    const shoulderMane = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.34, 10), silverManeMat);
    shoulderMane.position.set(0, 0.78, -0.04);
    shoulderMane.rotation.x = -0.25;
    this.torsoGroup.add(shoulderMane);

    // 3. Lupine Head, Swept Ears, Snarling Jaw & Haunted Tear-Streaked Amber Eyes
    this.headGroup.position.set(0, 0.92, 0.14);
    this.torsoGroup.add(this.headGroup);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), furMat);
    this.headGroup.add(cranium);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.28), furMat);
    snout.position.set(0, -0.02, 0.21);
    this.headGroup.add(snout);

    const earGeo = new THREE.ConeGeometry(0.045, 0.22, 6);
    const earL = new THREE.Mesh(earGeo, silverManeMat);
    earL.position.set(0.1, 0.19, -0.03);
    earL.rotation.set(-0.35, 0, -0.2);
    const earR = new THREE.Mesh(earGeo, silverManeMat);
    earR.position.set(-0.1, 0.19, -0.03);
    earR.rotation.set(-0.35, 0, 0.2);
    this.headGroup.add(earL, earR);

    // Haunted glowing amber eyes + silver tear streaks
    const eyeGeo = new THREE.SphereGeometry(0.026, 8, 8);
    const eyeL = new THREE.Mesh(eyeGeo, this.eyeMat);
    eyeL.position.set(0.068, 0.035, 0.145);
    const eyeR = new THREE.Mesh(eyeGeo, this.eyeMat);
    eyeR.position.set(-0.068, 0.035, 0.145);
    this.headGroup.add(eyeL, eyeR);

    const tearGeo = new THREE.BoxGeometry(0.014, 0.065, 0.01);
    const tearL = new THREE.Mesh(tearGeo, tearMat);
    tearL.position.set(0.068, -0.015, 0.158);
    const tearR = new THREE.Mesh(tearGeo, tearMat);
    tearR.position.set(-0.068, -0.015, 0.158);
    this.headGroup.add(tearL, tearR);

    // Lower snarling jaw
    this.jawPivot.position.set(0, -0.08, 0.08);
    this.headGroup.add(this.jawPivot);
    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.24), furMat);
    lowerJaw.position.set(0, -0.015, 0.13);
    this.jawPivot.add(lowerJaw);

    // Non-shadow silver-blue moonlight aura (strictly preserves <= 2 shadow lights!)
    this.eyeLight = new THREE.PointLight(0xa8c8ff, 1.1, 7.5, 1.8);
    this.eyeLight.castShadow = false;
    this.eyeLight.position.set(0, 0.05, 0.35);
    this.headGroup.add(this.eyeLight);

    // 4. Long Clawed Arms + Broken Forged-Iron Wrist Manacle & Trailing Chain
    const buildArm = (side: -1 | 1, pivot: THREE.Group) => {
      pivot.position.set(side * 0.29, 0.74, 0.04);
      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.44, 8), shirtMat);
      upperArm.position.y = -0.22;
      pivot.add(upperArm);

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.048, 0.46, 8), furMat);
      forearm.position.set(0, -0.62, 0.04);
      pivot.add(forearm);

      const clawHand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.14), furMat);
      clawHand.position.set(0, -0.88, 0.07);
      pivot.add(clawHand);

      if (side === 1) {
        // Broken forged-iron wrist manacle & trailing chain links
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.018, 8, 14), ironMat);
        cuff.rotation.x = Math.PI / 2;
        cuff.position.set(0, -0.8, 0.05);
        pivot.add(cuff);

        this.chainPivot.position.set(0, -0.82, 0.02);
        pivot.add(this.chainPivot);
        for (let c = 0; c < 6; c++) {
          const link = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 6, 10), ironMat);
          link.position.set(0, -0.08 - c * 0.075, -c * 0.045);
          link.rotation.y = c % 2 === 0 ? 0 : Math.PI / 2;
          this.chainPivot.add(link);
        }
      }

      this.torsoGroup.add(pivot);
    };
    buildArm(-1, this.leftArmPivot);
    buildArm(1, this.rightArmPivot);
  }

  private buildChainSparks(): void {
    const count = 24;
    const positions = new Float32Array(count * 3);
    this.sparkVelocities = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = 0.2;
      positions[i * 3 + 1] = 0.05 + Math.random() * 0.2;
      positions[i * 3 + 2] = -0.35;
      this.sparkVelocities[i * 3] = (Math.random() - 0.5) * 0.6;
      this.sparkVelocities[i * 3 + 1] = 0.5 + Math.random() * 0.8;
      this.sparkVelocities[i * 3 + 2] = -0.4 - Math.random() * 0.8;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xff8e2b,
      size: 0.065,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sparkPoints = new THREE.Points(geo, mat);
    this.root.add(this.sparkPoints);
  }
}
