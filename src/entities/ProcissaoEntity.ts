import * as THREE from 'three';
import { type PalaceRefs, type ProcissaoState } from '../types';
import { gameStore } from '../state/gameStore';
import { eventBus } from '../core/EventBus';

const MARCH_SPEED = 1.45;
const FOLLOWER_SPACING = 1.28;
const GAZE_PUSHBACK_TIME = 2.2;
const AMULET_WARD_DURATION = 10.0;
const ABSOLVED_DISSOLVE_DURATION = 3.8;
const HUD_SYNC_INTERVAL = 0.08;

export class ProcissaoEntity {
  private scene: THREE.Scene;
  private palace: PalaceRefs;

  // Multi-figure hovering spectral column: Padre Baltazar + 3 shrouded bone-candle bearers
  private columnRoot = new THREE.Group();
  private leaderGroup = new THREE.Group();
  private censerPivot = new THREE.Group();
  private followers: THREE.Group[] = [];
  private flameMeshes: THREE.Mesh[] = [];
  private flameMat!: THREE.MeshStandardMaterial;
  private shroudMat!: THREE.MeshStandardMaterial;
  private columnLight!: THREE.PointLight;
  private mistPoints!: THREE.Points;
  private mistSeeds: Float32Array = new Float32Array(0);
  private mistMat!: THREE.PointsMaterial;

  // Closed-loop path distance lookup (Cripta -> Capela -> Saguão -> loop)
  private pathPoints: THREE.Vector3[] = [];
  private segmentLengths: number[] = [];
  private totalPathLength = 10;
  private marchDistance = 0;

  // FSM state
  private fsmState: ProcissaoState = 'LITURGICAL_MARCH';
  private stateElapsed = 0;
  private animClock = 0;
  private hudSyncAccum = 0;
  private bellAccum = 0;
  private chantAccum = 0;
  private frostIntensity = 0;
  private gazeExposure = 0;
  private amuletWardTimer = 0;
  private pushbackGraceTimer = 0;

  // Scratch vectors
  private readonly samplePos = new THREE.Vector3();
  private readonly sampleAhead = new THREE.Vector3();
  private readonly toTarget = new THREE.Vector3();
  private readonly rightVec = new THREE.Vector3();

  private unsubscribers: (() => void)[] = [];

  constructor(scene: THREE.Scene, palace: PalaceRefs) {
    this.scene = scene;
    this.palace = palace;

    this.buildProcissaoColumn();
    this.buildColdMist();
    this.scene.add(this.columnRoot);

    this.bindEvents();
    this.reset();
  }

  private bindEvents(): void {
    this.unsubscribers.push(
      eventBus.on('procissao:bell_tolled', ({ toll }) => {
        if (toll >= 3) {
          this.enterAbsolvedPeace();
        }
      }),
      eventBus.on('procissao:amulet_raised', () => {
        if (this.fsmState !== 'ABSOLVED_PEACE') {
          this.amuletWardTimer = AMULET_WARD_DURATION;
          this.gazeExposure = 0;
        }
      })
    );
  }

  reset(): void {
    this.rebuildPathCache();

    this.fsmState = 'LITURGICAL_MARCH';
    this.stateElapsed = 0;
    this.animClock = 0;
    this.hudSyncAccum = 0;
    this.bellAccum = 1.2;
    this.chantAccum = 3.0;
    this.marchDistance = 0;
    this.frostIntensity = 0;
    this.gazeExposure = 0;
    this.amuletWardTimer = 0;
    this.pushbackGraceTimer = 0;

    this.columnRoot.visible = true;
    this.leaderGroup.scale.setScalar(1);
    for (const f of this.followers) f.scale.setScalar(1);

    this.shroudMat.color.setHex(0x11131b);
    this.shroudMat.emissive.setHex(0x0c1b2e);
    this.shroudMat.opacity = 0.92;

    this.flameMat.color.setHex(0x52e8ff);
    this.flameMat.emissive.setHex(0x5a40ff);
    this.flameMat.emissiveIntensity = 2.2;

    this.mistMat.color.setHex(0x6ec8ff);
    this.mistMat.opacity = 0.42;

    this.columnLight.color.setHex(0x54b8ff);
    this.columnLight.intensity = 1.75;

    this.placeColumnOnPath(0);
    this.pushHudState(null, 0, 0, false);
  }

  syncFromState(): void {
    const state = gameStore.getState();
    if (state.puzzles.procissaoAbsolved || state.procissao.absolved) {
      this.fsmState = 'ABSOLVED_PEACE';
      this.stateElapsed = ABSOLVED_DISSOLVE_DURATION;
      this.frostIntensity = 0;
      this.columnRoot.visible = false;
      this.columnLight.intensity = 0;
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
    this.amuletWardTimer = Math.max(0, this.amuletWardTimer - dt);
    this.pushbackGraceTimer = Math.max(0, this.pushbackGraceTimer - dt);

    if (this.fsmState === 'ABSOLVED_PEACE') {
      this.updateAbsolvedPeace(dt);
      return;
    }

    const inProcissaoZone =
      state.currentRoom === 'capela' ||
      state.currentRoom === 'cripta' ||
      state.currentRoom === 'saguao';

    // Glide solemnly along the closed Cripta <-> Capela <-> Saguão loop
    const speed = this.fsmState === 'WARNING_GAZE' ? MARCH_SPEED * 0.45 : MARCH_SPEED;
    this.marchDistance = (this.marchDistance + speed * dt) % this.totalPathLength;
    this.placeColumnOnPath(dt);

    // Periodic sanctuary bell (tlim... tlim...) & ghostly choir telegraphs
    const dist = this.leaderGroup.position.distanceTo(playerPos);
    this.bellAccum += dt;
    if (this.bellAccum >= 3.7) {
      this.bellAccum = 0;
      if (inProcissaoZone || dist < 14.5) {
        const intensity = THREE.MathUtils.clamp(1 - dist / 16, 0.2, 0.9);
        eventBus.emit('audio:sanctuary_bell', { intensity });
      }
    }

    this.chantAccum += dt;
    if (this.chantAccum >= 7.8) {
      this.chantAccum = 0;
      if (inProcissaoZone || dist < 13.0) {
        const intensity = THREE.MathUtils.clamp(1 - dist / 15, 0.2, 0.85);
        eventBus.emit('audio:liturgical_chant', { intensity });
      }
    }

    // Check folklore counterplay safety: snuffed lantern OR Signo-Saimão circle OR Silver Amulet!
    const isSafe = this.isPlayerSafeFromCompanha(playerPos, state.lanternLevel);
    const vertDist = Math.abs(playerPos.y - this.leaderGroup.position.y);
    const exposed =
      inProcissaoZone && !isSafe && dist < 4.5 && vertDist < 1.85 && this.pushbackGraceTimer <= 0;

    if (exposed) {
      this.fsmState = 'WARNING_GAZE';
      this.gazeExposure += dt;
      const proximityBoost = dist < 2.2 ? 0.35 : 0;
      const targetFrost = THREE.MathUtils.clamp(
        this.gazeExposure / GAZE_PUSHBACK_TIME + proximityBoost,
        0.2,
        1.0
      );
      this.frostIntensity = THREE.MathUtils.lerp(this.frostIntensity, targetFrost, Math.min(1, dt * 6));

      // Turn Padre Baltazar's cowl solemnly toward the illuminated trespasser
      const dx = playerPos.x - this.leaderGroup.position.x;
      const dz = playerPos.z - this.leaderGroup.position.z;
      this.leaderGroup.rotation.y = this.lerpAngle(
        this.leaderGroup.rotation.y,
        Math.atan2(dx, dz),
        Math.min(1, dt * 5)
      );

      if (this.gazeExposure >= GAZE_PUSHBACK_TIME || dist < 1.55) {
        this.gazeExposure = 0;
        this.pushbackGraceTimer = 4.2;
        eventBus.emit('audio:sanctuary_bell', { intensity: 1.0 });
        gameStore.getState().triggerMouraFlicker(1.8);
        gameStore.getState().pushToast('toast.procissao_gaze_pushback', 'warning', 6500);
        eventBus.emit('player:pushback', {
          target: this.palace.entityAnchors.procissaoSafeThreshold.clone(),
        });
        this.fsmState = 'LITURGICAL_MARCH';
      }
    } else {
      this.fsmState = 'LITURGICAL_MARCH';
      this.gazeExposure = Math.max(0, this.gazeExposure - dt * 1.4);
      const passiveFrost =
        inProcissaoZone && dist < 5.5 && vertDist < 2.0 ? (1 - dist / 5.5) * 0.25 : 0;
      this.frostIntensity = THREE.MathUtils.lerp(
        this.frostIntensity,
        passiveFrost,
        Math.min(1, dt * 4.5)
      );
    }

    this.animateColumnFX(dt);

    // Sync HUD radar & frost vignette
    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= HUD_SYNC_INTERVAL) {
      this.hudSyncAccum = 0;
      if (!inProcissaoZone && dist > 13.0) {
        this.pushHudState(null, 0, 0, false);
      } else {
        const angle = this.computeRadarAngle(this.leaderGroup.position, playerPos, playerForward);
        const distFactor = THREE.MathUtils.clamp(1 - dist / 16, 0.22, 0.95);
        const intensity = this.fsmState === 'WARNING_GAZE' ? 0.96 : distFactor * 0.72;
        this.pushHudState(angle, intensity, this.frostIntensity, false);
      }
    }
  }

  private isPlayerSafeFromCompanha(playerPos: THREE.Vector3, lanternLevel: string): boolean {
    if (lanternLevel === 'snuffed') return true;
    if (this.amuletWardTimer > 0) return true;

    // Inside Capela Signo-Saimão floor circle
    const capC = this.palace.capelaSafeCircleCenter;
    if (
      Math.hypot(playerPos.x - capC.x, playerPos.z - capC.z) <= 2.35 &&
      Math.abs(playerPos.y - capC.y) < 1.6
    ) {
      return true;
    }

    // Inside Saguão Signo-Saimão stone medallion
    const sagC = this.palace.saguaoSafeCircleCenter;
    if (
      Math.hypot(playerPos.x - sagC.x, playerPos.z - sagC.z) <= 2.95 &&
      Math.abs(playerPos.y - sagC.y) < 1.6
    ) {
      return true;
    }

    return false;
  }

  private enterAbsolvedPeace(): void {
    if (this.fsmState === 'ABSOLVED_PEACE') return;

    this.fsmState = 'ABSOLVED_PEACE';
    this.stateElapsed = 0;
    this.frostIntensity = 0;

    // Bone-candle flames flare warm golden dawn light!
    this.flameMat.color.setHex(0xffe9a6);
    this.flameMat.emissive.setHex(0xffbe38);
    this.flameMat.emissiveIntensity = 3.2;
    this.shroudMat.emissive.setHex(0x7a5c1c);
    this.mistMat.color.setHex(0xffe090);
    this.columnLight.color.setHex(0xffd778);
    this.columnLight.intensity = 2.8;

    eventBus.emit('audio:liturgical_chant', { intensity: 0.95 });
    this.pushHudState(null, 0, 0, true);
  }

  private updateAbsolvedPeace(dt: number): void {
    if (!this.columnRoot.visible) return;
    const t = THREE.MathUtils.clamp(this.stateElapsed / ABSOLVED_DISSOLVE_DURATION, 0, 1);
    const eased = t * t * (3 - 2 * t);

    // Souls float serenely upward into golden light
    this.leaderGroup.position.y += dt * 0.55;
    for (const f of this.followers) {
      f.position.y += dt * 0.55;
    }
    this.shroudMat.opacity = Math.max(0.01, 0.92 * (1 - eased));
    this.mistMat.opacity = Math.max(0, 0.45 * (1 - eased));
    this.columnLight.intensity = 2.8 * (1 - eased);

    if (t >= 1) {
      this.columnRoot.visible = false;
      this.pushHudState(null, 0, 0, true);
    }
  }

  private rebuildPathCache(): void {
    const src = this.palace.entityAnchors.procissaoPath;
    this.pathPoints =
      src && src.length >= 2
        ? src.map((p) => p.clone())
        : [
            new THREE.Vector3(10.5, 0, -4.5),
            new THREE.Vector3(10.5, 0, 4.5),
            new THREE.Vector3(8.5, 0, 4.5),
          ];
    this.segmentLengths = [];
    this.totalPathLength = 0;
    for (let i = 0; i < this.pathPoints.length; i++) {
      const a = this.pathPoints[i];
      const b = this.pathPoints[(i + 1) % this.pathPoints.length];
      const len = Math.max(0.1, a.distanceTo(b));
      this.segmentLengths.push(len);
      this.totalPathLength += len;
    }
  }

  private samplePath(distAlong: number, outPos: THREE.Vector3): void {
    const n = this.pathPoints.length;
    if (n === 0) return;
    let d = ((distAlong % this.totalPathLength) + this.totalPathLength) % this.totalPathLength;
    for (let i = 0; i < n; i++) {
      const segLen = this.segmentLengths[i];
      if (d <= segLen || i === n - 1) {
        const t = THREE.MathUtils.clamp(d / segLen, 0, 1);
        outPos.lerpVectors(this.pathPoints[i], this.pathPoints[(i + 1) % n], t);
        return;
      }
      d -= segLen;
    }
  }

  private placeColumnOnPath(dt: number): void {
    const hover = Math.sin(this.animClock * 1.9) * 0.08;

    // Leader: Padre Baltazar
    this.samplePath(this.marchDistance, this.samplePos);
    this.samplePath(this.marchDistance + 0.35, this.sampleAhead);
    this.leaderGroup.position.set(this.samplePos.x, this.samplePos.y + 0.16 + hover, this.samplePos.z);

    if (this.fsmState !== 'WARNING_GAZE') {
      const yaw = Math.atan2(
        this.sampleAhead.x - this.samplePos.x,
        this.sampleAhead.z - this.samplePos.z
      );
      this.leaderGroup.rotation.y =
        dt > 0 ? this.lerpAngle(this.leaderGroup.rotation.y, yaw, Math.min(1, dt * 5)) : yaw;
    }

    // 3 Trailing shrouded bone-candle specters follow smoothly along the spline
    for (let i = 0; i < this.followers.length; i++) {
      const f = this.followers[i];
      const fDist = this.marchDistance - (i + 1) * FOLLOWER_SPACING;
      this.samplePath(fDist, this.samplePos);
      this.samplePath(fDist + 0.35, this.sampleAhead);
      const fHover = Math.sin(this.animClock * 1.9 - (i + 1) * 0.9) * 0.08;
      f.position.set(this.samplePos.x, this.samplePos.y + 0.16 + fHover, this.samplePos.z);
      const fYaw = Math.atan2(
        this.sampleAhead.x - this.samplePos.x,
        this.sampleAhead.z - this.samplePos.z
      );
      f.rotation.y =
        dt > 0 ? this.lerpAngle(f.rotation.y, fYaw, Math.min(1, dt * 5)) : fYaw;
    }
  }

  private animateColumnFX(_dt: number): void {
    // Swinging brass censer in Padre Baltazar's hand
    this.censerPivot.rotation.z = Math.sin(this.animClock * 2.4) * 0.32;
    this.censerPivot.rotation.x = Math.cos(this.animClock * 1.6) * 0.14;

    // Flickering cyan-violet bone-taper flames
    const reduced = gameStore.getState().settings.reducedFlicker;
    for (let i = 0; i < this.flameMeshes.length; i++) {
      const f = this.flameMeshes[i];
      const pulse = reduced ? 1.0 : 0.9 + Math.sin(this.animClock * 11 + i * 2.1) * 0.18;
      f.scale.set(pulse, 0.92 + Math.cos(this.animClock * 9 + i) * 0.22, pulse);
    }

    // Cold blue mist swirling low around the column
    this.mistPoints.position.copy(this.leaderGroup.position);
    const posAttr = this.mistPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const count = arr.length / 3;
    for (let i = 0; i < count; i++) {
      const phase = this.mistSeeds[i * 3];
      const radius = this.mistSeeds[i * 3 + 1];
      const trail = this.mistSeeds[i * 3 + 2];
      const ang = this.animClock * 0.75 + phase;
      arr[i * 3] = Math.cos(ang) * radius;
      arr[i * 3 + 1] = 0.08 + Math.sin(this.animClock * 1.2 + phase) * 0.18;
      arr[i * 3 + 2] = Math.sin(ang) * radius - trail;
    }
    posAttr.needsUpdate = true;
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
    frostIntensity: number,
    absolved: boolean
  ): void {
    gameStore.getState().updateProcissao({
      state: this.fsmState,
      frostIntensity,
      radarAngle,
      radarIntensity,
      absolved,
    });
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  // ==========================================================================
  // Procedural 3D Column: Padre Baltazar + 3 Shrouded Bone-Candle Specters
  // ==========================================================================
  private buildProcissaoColumn(): void {
    this.shroudMat = new THREE.MeshStandardMaterial({
      color: 0x11131b,
      roughness: 0.9,
      metalness: 0.08,
      emissive: 0x0c1b2e,
      emissiveIntensity: 0.38,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const ironCrossMat = new THREE.MeshStandardMaterial({
      color: 0x2e2a28,
      roughness: 0.62,
      metalness: 0.78,
    });
    const brassCenserMat = new THREE.MeshStandardMaterial({
      color: 0xb88c3a,
      roughness: 0.35,
      metalness: 0.85,
    });
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xd8d2be,
      roughness: 0.65,
      emissive: 0x1e2c38,
      emissiveIntensity: 0.25,
    });
    this.flameMat = new THREE.MeshStandardMaterial({
      color: 0x52e8ff,
      emissive: 0x5a40ff,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });

    const addHoodedBody = (target: THREE.Group, scale = 1.0) => {
      const robe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16 * scale, 0.38 * scale, 1.48 * scale, 12, 1, true),
        this.shroudMat
      );
      robe.position.y = 0.78 * scale;
      target.add(robe);

      const cape = new THREE.Mesh(
        new THREE.ConeGeometry(0.32 * scale, 0.45 * scale, 12, 1, true),
        this.shroudMat
      );
      cape.position.y = 1.38 * scale;
      target.add(cape);

      const cowl = new THREE.Mesh(
        new THREE.ConeGeometry(0.17 * scale, 0.42 * scale, 10),
        this.shroudMat
      );
      cowl.position.set(0, 1.72 * scale, -0.02);
      cowl.rotation.x = 0.16;
      target.add(cowl);
    };

    // --- Leader: Padre Baltazar with Wrought-Iron Cross & Swinging Brass Censer ---
    addHoodedBody(this.leaderGroup, 1.06);

    const crossStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 2.05, 6), ironCrossMat);
    crossStaff.position.set(0.28, 1.18, 0.24);
    this.leaderGroup.add(crossStaff);

    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.035), ironCrossMat);
    crossBar.position.set(0.28, 1.98, 0.24);
    this.leaderGroup.add(crossBar);

    this.censerPivot.position.set(-0.28, 1.18, 0.22);
    this.leaderGroup.add(this.censerPivot);
    const censerChain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 5), brassCenserMat);
    censerChain.position.y = -0.21;
    this.censerPivot.add(censerChain);

    const censerBowl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), brassCenserMat);
    censerBowl.position.y = -0.45;
    this.censerPivot.add(censerBowl);

    const censerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 8), this.flameMat);
    censerFlame.position.y = -0.35;
    this.censerPivot.add(censerFlame);
    this.flameMeshes.push(censerFlame);

    // Non-shadow spectral cyan-violet point light (preserves <= 2 shadow lights!)
    this.columnLight = new THREE.PointLight(0x54b8ff, 1.75, 10.5, 1.7);
    this.columnLight.castShadow = false;
    this.columnLight.position.set(0, 1.55, 0.35);
    this.leaderGroup.add(this.columnLight);

    this.columnRoot.add(this.leaderGroup);

    // --- 3 Floating Shrouded Specters with Cyan-Violet Burning Human Femur Tapers ---
    for (let i = 0; i < 3; i++) {
      const follower = new THREE.Group();
      addHoodedBody(follower, 0.96);

      const side = i % 2 === 0 ? 1 : -1;
      // Femur bone taper held aloft
      const femurGroup = new THREE.Group();
      femurGroup.position.set(side * 0.24, 1.24, 0.28);

      const boneShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.38, 7), boneMat);
      femurGroup.add(boneShaft);

      const knobL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), boneMat);
      knobL.position.set(-0.022, -0.18, 0);
      const knobR = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), boneMat);
      knobR.position.set(0.022, -0.18, 0);
      femurGroup.add(knobL, knobR);

      const boneFlame = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.17, 7), this.flameMat);
      boneFlame.position.y = 0.26;
      femurGroup.add(boneFlame);
      this.flameMeshes.push(boneFlame);

      follower.add(femurGroup);
      this.followers.push(follower);
      this.columnRoot.add(follower);
    }
  }

  private buildColdMist(): void {
    const count = 42;
    const positions = new Float32Array(count * 3);
    this.mistSeeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.mistSeeds[i * 3] = Math.random() * Math.PI * 2;
      this.mistSeeds[i * 3 + 1] = 0.35 + Math.random() * 1.1;
      this.mistSeeds[i * 3 + 2] = Math.random() * 3.8;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.mistMat = new THREE.PointsMaterial({
      color: 0x6ec8ff,
      size: 0.28,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.mistPoints = new THREE.Points(geo, this.mistMat);
    this.columnRoot.add(this.mistPoints);
  }
}
