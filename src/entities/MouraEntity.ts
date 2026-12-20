import * as THREE from 'three';
import { type MouraState, type PalaceRefs } from '../types';
import { gameStore } from '../state/gameStore';
import { eventBus } from '../core/EventBus';

const WRATH_DURATION = 3.2;
const WRATH_PUSHBACK_DELAY = 0.55;
const APPEASED_DISSOLVE_DURATION = 3.6;
const HUD_SYNC_INTERVAL = 0.08;

export class MouraEntity {
  private scene: THREE.Scene;
  private palace: PalaceRefs;

  // Main hovering Cisterna rig ("Zuleica")
  private cisternaRoot = new THREE.Group();
  private bodyGroup = new THREE.Group();
  private headGroup = new THREE.Group();
  private rightArmPivot = new THREE.Group();
  private leftArmPivot = new THREE.Group();
  private hairStrands: THREE.Mesh[] = [];
  private robeMat!: THREE.MeshStandardMaterial;
  private veilMat!: THREE.MeshStandardMaterial;
  private diademMat!: THREE.MeshStandardMaterial;
  private causticsRing!: THREE.Mesh;
  private causticsRingOuter!: THREE.Mesh;
  private causticsMat!: THREE.MeshBasicMaterial;
  private mouraLight!: THREE.PointLight;
  private motePoints!: THREE.Points;
  private moteSeeds: Float32Array = new Float32Array(0);

  // Coiling emerald serpent rings (hidden until player touches sunken Ouro Falso!)
  private serpentGroup = new THREE.Group();
  private serpentMat!: THREE.MeshStandardMaterial;

  // Salão de Baile mirror manifestations (suppressed when Tremó drapes are closed!)
  private mirror1Root = new THREE.Group();
  private mirror2Root = new THREE.Group();
  private mirror1Mat!: THREE.MeshBasicMaterial;
  private mirror2Mat!: THREE.MeshBasicMaterial;

  // FSM state
  private fsmState: MouraState = 'LURE_CHANT';
  private stateElapsed = 0;
  private animClock = 0;
  private hudSyncAccum = 0;
  private chantAccum = 0;
  private mirrorWhisperCooldown = 0;
  private wrathPushbackSent = false;
  private homePos = new THREE.Vector3();

  // Scratch vectors
  private readonly toTarget = new THREE.Vector3();
  private readonly rightVec = new THREE.Vector3();

  private unsubscribers: (() => void)[] = [];

  constructor(scene: THREE.Scene, palace: PalaceRefs) {
    this.scene = scene;
    this.palace = palace;

    this.buildMouraCisternaRig();
    this.buildSerpentCoils();
    this.buildMoteParticles();
    this.buildMirrorApparitions();

    this.scene.add(this.cisternaRoot);
    this.scene.add(this.mirror1Root);
    this.scene.add(this.mirror2Root);

    this.bindEvents();
    this.reset();
  }

  private bindEvents(): void {
    this.unsubscribers.push(
      eventBus.on('moura:greed_triggered', () => {
        this.onGreedTriggered();
      }),
      eventBus.on('moura:appeased', () => {
        this.onAppeased();
      })
    );
  }

  reset(): void {
    this.homePos.copy(this.palace.entityAnchors.mouraCisternaHome);

    this.fsmState = 'LURE_CHANT';
    this.stateElapsed = 0;
    this.animClock = 0;
    this.hudSyncAccum = 0;
    this.chantAccum = 2.0;
    this.mirrorWhisperCooldown = 0;
    this.wrathPushbackSent = false;

    this.cisternaRoot.visible = true;
    this.cisternaRoot.scale.setScalar(1);
    this.cisternaRoot.position.copy(this.homePos);

    this.robeMat.color.setHex(0xd4e8dc);
    this.robeMat.emissive.setHex(0x165e4c);
    this.robeMat.emissiveIntensity = 0.35;
    this.robeMat.opacity = 0.9;

    this.veilMat.color.setHex(0xa8e2cc);
    this.veilMat.emissive.setHex(0x1b8064);
    this.veilMat.opacity = 0.45;

    this.causticsMat.color.setHex(0x3ce8ae);
    this.causticsMat.opacity = 0.48;

    this.mouraLight.color.setHex(0x2ee0a5);
    this.mouraLight.intensity = 1.65;

    this.serpentGroup.visible = false;
    this.serpentGroup.position.y = -0.65;

    this.mirror1Root.position.copy(this.palace.entityAnchors.mouraMirror1Pos);
    this.mirror2Root.position.copy(this.palace.entityAnchors.mouraMirror2Pos);
    this.mirror1Root.visible = true;
    this.mirror2Root.visible = true;

    this.pushHudState(null, 0, false);
  }

  syncFromState(): void {
    const state = gameStore.getState();
    if (state.puzzles.mouraAppeased || state.moura.appeased) {
      this.fsmState = 'APPEASED_DESENCANTO';
      this.cisternaRoot.visible = false;
      this.mirror1Root.visible = false;
      this.mirror2Root.visible = false;
      this.serpentGroup.visible = false;
      this.mouraLight.intensity = 0;
      this.pushHudState(null, 0, true);
    } else {
      this.reset();
    }
  }

  update(dt: number, playerPos: THREE.Vector3, playerForward: THREE.Vector3): void {
    const state = gameStore.getState();
    if (state.screen !== 'playing') return;

    this.animClock += dt;
    this.stateElapsed += dt;
    this.mirrorWhisperCooldown = Math.max(0, this.mirrorWhisperCooldown - dt);

    switch (this.fsmState) {
      case 'LURE_CHANT':
        this.updateLureChant(dt, playerPos, playerForward);
        break;
      case 'WRATH_RIPPLE':
        this.updateWrathRipple(dt, playerPos, playerForward);
        break;
      case 'APPEASED_DESENCANTO':
        this.updateAppeasedDesencanto(dt);
        break;
    }

    this.updateMirrorApparitions(dt, playerPos, playerForward);
    if (this.cisternaRoot.visible) {
      this.animateCisternaRig(dt, playerPos);
    }
  }

  private updateLureChant(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): void {
    const state = gameStore.getState();
    const inCisterna = state.currentRoom === 'cisterna';
    const dist = this.cisternaRoot.position.distanceTo(playerPos);

    // Gentle figure-8 hover above the Cisterna waters
    this.cisternaRoot.position.set(
      this.homePos.x + Math.sin(this.animClock * 0.65) * 0.35,
      this.homePos.y + Math.sin(this.animClock * 1.35) * 0.12,
      this.homePos.z + Math.cos(this.animClock * 0.5) * 0.25
    );

    // Periodic reverberant canto mourisco when player is in Cisterna
    this.chantAccum += dt;
    if (this.chantAccum >= 6.4) {
      this.chantAccum = 0;
      if (inCisterna || dist < 12.0) {
        const intensity = THREE.MathUtils.clamp(1 - dist / 14, 0.25, 0.9);
        eventBus.emit('audio:moura_chant', { intensity });
      }
    }

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= HUD_SYNC_INTERVAL) {
      this.hudSyncAccum = 0;
      if (inCisterna) {
        const angle = this.computeRadarAngle(this.cisternaRoot.position, playerPos, playerForward);
        const intensity = THREE.MathUtils.clamp(1 - dist / 15, 0.3, 0.72);
        this.pushHudState(angle, intensity, false);
      } else if (state.currentRoom === 'salao_baile') {
        // Check nearest undraped mirror apparition for subtle parlor emerald radar cue
        const p = state.puzzles;
        let closestPos: THREE.Vector3 | null = null;
        let closestDist = 6.2;
        if (!p.mirrorsDraped[0]) {
          const d1 = this.mirror1Root.position.distanceTo(playerPos);
          if (d1 < closestDist) {
            closestDist = d1;
            closestPos = this.mirror1Root.position;
          }
        }
        if (!p.mirrorsDraped[1]) {
          const d2 = this.mirror2Root.position.distanceTo(playerPos);
          if (d2 < closestDist) {
            closestDist = d2;
            closestPos = this.mirror2Root.position;
          }
        }
        if (closestPos) {
          const angle = this.computeRadarAngle(closestPos, playerPos, playerForward);
          this.pushHudState(angle, THREE.MathUtils.clamp(1 - closestDist / 7, 0.2, 0.52), false);
        } else {
          this.pushHudState(null, 0, false);
        }
      } else {
        this.pushHudState(null, 0, false);
      }
    }
  }

  private onGreedTriggered(): void {
    if (this.fsmState === 'APPEASED_DESENCANTO') return;

    this.fsmState = 'WRATH_RIPPLE';
    this.stateElapsed = 0;
    this.wrathPushbackSent = false;

    this.serpentGroup.visible = true;
    this.serpentGroup.position.y = -0.55;
    this.mouraLight.color.setHex(0x10ff88);
    this.mouraLight.intensity = 3.2;

    eventBus.emit('audio:moura_whisper');
    gameStore.getState().triggerMouraFlicker(2.4);
    gameStore.getState().pushToast('toast.cisterna_ouro_wrath', 'warning', 6500);
  }

  private updateWrathRipple(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): void {
    const t = THREE.MathUtils.clamp(this.stateElapsed / WRATH_DURATION, 0, 1);

    // Coiling emerald serpent rings surge upward around Zuleica!
    const surge = Math.sin(Math.min(1, t * 1.35) * Math.PI);
    this.serpentGroup.visible = true;
    this.serpentGroup.position.y = THREE.MathUtils.lerp(-0.55, 0.55, surge);
    this.serpentGroup.rotation.y += dt * 4.4;
    this.serpentMat.emissiveIntensity = 1.2 + surge * 1.4;

    this.mouraLight.intensity = 1.8 + surge * 2.2;
    this.causticsRing.rotation.z += dt * 3.8;

    // Gentle atmospheric pushback to Cisterna safe threshold (never soft-locks!)
    if (!this.wrathPushbackSent && this.stateElapsed >= WRATH_PUSHBACK_DELAY) {
      this.wrathPushbackSent = true;
      eventBus.emit('player:pushback', {
        target: this.palace.entityAnchors.cisternaSafeThreshold.clone(),
      });
    }

    if (this.stateElapsed >= WRATH_DURATION) {
      this.fsmState = 'LURE_CHANT';
      this.stateElapsed = 0;
      this.serpentGroup.visible = false;
      this.mouraLight.color.setHex(0x2ee0a5);
      this.mouraLight.intensity = 1.65;
      return;
    }

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= HUD_SYNC_INTERVAL) {
      this.hudSyncAccum = 0;
      const angle = this.computeRadarAngle(this.cisternaRoot.position, playerPos, playerForward);
      this.pushHudState(angle, 0.95, false);
    }
  }

  private onAppeased(): void {
    if (this.fsmState === 'APPEASED_DESENCANTO') return;

    this.fsmState = 'APPEASED_DESENCANTO';
    this.stateElapsed = 0;
    this.serpentGroup.visible = false;
    this.mirror1Root.visible = false;
    this.mirror2Root.visible = false;

    // Transform from eerie drowned emerald to warm peaceful solstice gold!
    this.robeMat.color.setHex(0xfff1cc);
    this.robeMat.emissive.setHex(0xd4a030);
    this.robeMat.emissiveIntensity = 0.85;
    this.veilMat.color.setHex(0xffe59c);
    this.veilMat.emissive.setHex(0xe8b448);
    this.causticsMat.color.setHex(0xffd778);
    this.mouraLight.color.setHex(0xffd378);
    this.mouraLight.intensity = 2.6;

    eventBus.emit('audio:moura_chant', { intensity: 0.95 });
    this.pushHudState(null, 0, true);
  }

  private updateAppeasedDesencanto(_dt: number): void {
    const t = THREE.MathUtils.clamp(this.stateElapsed / APPEASED_DISSOLVE_DURATION, 0, 1);
    const eased = t * t * (3 - 2 * t);

    // Serene bow of gratitude and golden ascent into dawn motes
    this.headGroup.rotation.x = Math.sin(Math.min(1, t * 2) * Math.PI) * 0.35;
    this.cisternaRoot.position.y = this.homePos.y + eased * 1.45;
    this.robeMat.opacity = Math.max(0.02, 0.9 * (1 - eased));
    this.veilMat.opacity = Math.max(0.01, 0.55 * (1 - eased));
    this.causticsMat.opacity = Math.max(0, 0.55 * (1 - eased));
    this.mouraLight.intensity = 2.6 * (1 - eased);

    if (t >= 1) {
      this.cisternaRoot.visible = false;
      this.pushHudState(null, 0, true);
    }
  }

  private updateMirrorApparitions(
    dt: number,
    playerPos: THREE.Vector3,
    _playerForward: THREE.Vector3
  ): void {
    const state = gameStore.getState();
    const p = state.puzzles;
    const suppressedAll = p.mouraAppeased || this.fsmState === 'APPEASED_DESENCANTO';

    const show1 = !suppressedAll && !p.mirrorsDraped[0];
    const show2 = !suppressedAll && !p.mirrorsDraped[1];

    this.mirror1Root.visible = show1;
    this.mirror2Root.visible = show2;

    if (show1) {
      const dist1 = this.mirror1Root.position.distanceTo(playerPos);
      const pulse1 = 0.28 + Math.sin(this.animClock * 2.8) * 0.1;
      const prox1 = THREE.MathUtils.clamp(1.25 - dist1 / 5.5, 0.2, 1.0);
      this.mirror1Mat.opacity = pulse1 * prox1;
      this.mirror1Root.position.y =
        this.palace.entityAnchors.mouraMirror1Pos.y + Math.sin(this.animClock * 1.6) * 0.05;
      this.faceMirrorSilhouette(this.mirror1Root, playerPos, dt);

      if (state.currentRoom === 'salao_baile' && dist1 < 3.1 && this.mirrorWhisperCooldown <= 0) {
        this.mirrorWhisperCooldown = 9.0;
        eventBus.emit('audio:moura_whisper');
      }
    }

    if (show2) {
      const dist2 = this.mirror2Root.position.distanceTo(playerPos);
      const pulse2 = 0.28 + Math.cos(this.animClock * 2.5) * 0.1;
      const prox2 = THREE.MathUtils.clamp(1.25 - dist2 / 5.5, 0.2, 1.0);
      this.mirror2Mat.opacity = pulse2 * prox2;
      this.mirror2Root.position.y =
        this.palace.entityAnchors.mouraMirror2Pos.y + Math.cos(this.animClock * 1.5) * 0.05;
      this.faceMirrorSilhouette(this.mirror2Root, playerPos, dt);

      if (state.currentRoom === 'salao_baile' && dist2 < 3.1 && this.mirrorWhisperCooldown <= 0) {
        this.mirrorWhisperCooldown = 9.0;
        eventBus.emit('audio:moura_whisper');
      }
    }
  }

  private faceMirrorSilhouette(root: THREE.Group, playerPos: THREE.Vector3, dt: number): void {
    const dx = playerPos.x - root.position.x;
    const dz = playerPos.z - root.position.z;
    const yaw = Math.atan2(dx, dz);
    root.rotation.y = this.lerpAngle(root.rotation.y, yaw, Math.min(1, dt * 4));
  }

  private animateCisternaRig(dt: number, playerPos: THREE.Vector3): void {
    // Gently turn Zuleica to watch the player across the cistern waters
    const dx = playerPos.x - this.cisternaRoot.position.x;
    const dz = playerPos.z - this.cisternaRoot.position.z;
    this.bodyGroup.rotation.y = this.lerpAngle(
      this.bodyGroup.rotation.y,
      Math.atan2(dx, dz),
      Math.min(1, dt * 2.4)
    );

    // Graceful combing gesture with right arm & beckoning left hand
    this.rightArmPivot.rotation.x = -0.55 + Math.sin(this.animClock * 1.6) * 0.24;
    this.rightArmPivot.rotation.z = -0.2 + Math.cos(this.animClock * 1.6) * 0.12;
    this.leftArmPivot.rotation.x = -0.35 + Math.cos(this.animClock * 1.2) * 0.14;
    this.leftArmPivot.rotation.z = 0.18;

    // Undulating ankle-length wet black hair strands
    for (let i = 0; i < this.hairStrands.length; i++) {
      const strand = this.hairStrands[i];
      strand.rotation.z = Math.sin(this.animClock * 1.8 + i * 0.9) * 0.08;
      strand.rotation.x = 0.08 + Math.cos(this.animClock * 1.4 + i * 0.7) * 0.06;
    }

    // Pulsing emerald-gold caustics ring beneath her on the water plane
    const ringScale = 1.0 + Math.sin(this.animClock * 2.2) * 0.12;
    this.causticsRing.scale.setScalar(ringScale);
    this.causticsRing.rotation.z += dt * 0.55;
    const outerPulse = (this.animClock * 0.45) % 1;
    this.causticsRingOuter.scale.setScalar(0.85 + outerPulse * 1.15);

    // Rising water-caustic motes
    const posAttr = this.motePoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const count = arr.length / 3;
    for (let i = 0; i < count; i++) {
      const phase = this.moteSeeds[i * 3];
      const radius = this.moteSeeds[i * 3 + 1];
      const speed = this.moteSeeds[i * 3 + 2];
      const ang = this.animClock * speed + phase;
      arr[i * 3] = Math.cos(ang) * radius;
      arr[i * 3 + 1] = ((this.animClock * 0.45 + phase) % 2.1) - 0.15;
      arr[i * 3 + 2] = Math.sin(ang) * radius;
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
    appeased: boolean
  ): void {
    gameStore.getState().updateMoura({
      state: this.fsmState,
      radarAngle,
      radarIntensity,
      appeased,
    });
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  // ==========================================================================
  // Procedural 3D Construction: A Moura Encantada ("Zuleica")
  // ==========================================================================
  private buildMouraCisternaRig(): void {
    this.robeMat = new THREE.MeshStandardMaterial({
      color: 0xd4e8dc, // Waterlogged ivory-celadon silk
      roughness: 0.32,
      metalness: 0.14,
      emissive: 0x165e4c,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });

    this.veilMat = new THREE.MeshStandardMaterial({
      color: 0xa8e2cc,
      roughness: 0.25,
      metalness: 0.1,
      emissive: 0x1b8064,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });

    const paleSkinMat = new THREE.MeshStandardMaterial({
      color: 0xdce6e0,
      roughness: 0.42,
      emissive: 0x1e3830,
      emissiveIntensity: 0.22,
    });

    const wetBlackHairMat = new THREE.MeshStandardMaterial({
      color: 0x0b0e12,
      roughness: 0.18, // Glossy wet sheen
      metalness: 0.25,
    });

    this.diademMat = new THREE.MeshStandardMaterial({
      color: 0xf4c95d,
      roughness: 0.22,
      metalness: 0.9,
      emissive: 0xd99b26,
      emissiveIntensity: 1.35,
    });

    this.cisternaRoot.add(this.bodyGroup);

    // 1. Flowing ivory-celadon silk gown & trailing sheer waterlogged veil
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.48, 1.28, 16, 1, true), this.robeMat);
    skirt.position.y = 0.68;
    this.bodyGroup.add(skirt);

    const outerVeil = new THREE.Mesh(
      new THREE.ConeGeometry(0.56, 1.36, 16, 1, true),
      this.veilMat
    );
    outerVeil.position.y = 0.74;
    this.bodyGroup.add(outerVeil);

    const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.36, 12), this.robeMat);
    bodice.position.y = 1.38;
    this.bodyGroup.add(bodice);

    // Golden Moorish waist sash
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.018, 8, 20), this.diademMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 1.24;
    this.bodyGroup.add(sash);

    // 2. Head, Glowing Golden Hairline Diadem & Ankle-Length Wet Black Hair
    this.headGroup.position.set(0, 1.66, 0.02);
    this.bodyGroup.add(this.headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), paleSkinMat);
    this.headGroup.add(head);

    // Golden hairline circlet + crescent Moorish accent
    const diadem = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.014, 8, 22), this.diademMat);
    diadem.rotation.x = Math.PI * 0.46;
    diadem.position.set(0, 0.045, 0.01);
    this.headGroup.add(diadem);

    const browJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), this.diademMat);
    browJewel.position.set(0, 0.055, 0.135);
    this.headGroup.add(browJewel);

    // Hair crown cap
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.138, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
      wetBlackHairMat
    );
    hairCap.position.set(0, 0.015, -0.015);
    hairCap.rotation.x = -0.25;
    this.headGroup.add(hairCap);

    // 7 ankle-length cascading wet black hair strands
    const strandGeo = new THREE.CylinderGeometry(0.036, 0.018, 1.48, 7);
    strandGeo.translate(0, -0.74, 0);
    for (let i = 0; i < 7; i++) {
      const ang = Math.PI * 0.65 + (i / 6) * Math.PI * 0.7;
      const strand = new THREE.Mesh(strandGeo, wetBlackHairMat);
      strand.position.set(Math.cos(ang) * 0.12, 0.04, Math.sin(ang) * 0.11 - 0.03);
      this.headGroup.add(strand);
      this.hairStrands.push(strand);
    }

    // 3. Delicate Arms
    const sleeveGeo = new THREE.CylinderGeometry(0.042, 0.068, 0.46, 8);
    sleeveGeo.translate(0, -0.22, 0);

    this.rightArmPivot.position.set(-0.2, 1.48, 0.02);
    const rightArm = new THREE.Mesh(sleeveGeo, this.robeMat);
    this.rightArmPivot.add(rightArm);
    const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), paleSkinMat);
    rightHand.position.set(0, -0.46, 0.02);
    this.rightArmPivot.add(rightHand);
    this.bodyGroup.add(this.rightArmPivot);

    this.leftArmPivot.position.set(0.2, 1.48, 0.02);
    const leftArm = new THREE.Mesh(sleeveGeo, this.robeMat);
    this.leftArmPivot.add(leftArm);
    const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), paleSkinMat);
    leftHand.position.set(0, -0.46, 0.02);
    this.leftArmPivot.add(leftHand);
    this.bodyGroup.add(this.leftArmPivot);

    // 4. Animated Emerald-Gold Caustics Rings on water surface beneath her
    this.causticsMat = new THREE.MeshBasicMaterial({
      color: 0x3ce8ae,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.causticsRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.76, 32), this.causticsMat);
    this.causticsRing.rotation.x = -Math.PI / 2;
    this.causticsRing.position.y = 0.05;
    this.cisternaRoot.add(this.causticsRing);

    this.causticsRingOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 0.92, 32),
      this.causticsMat
    );
    this.causticsRingOuter.rotation.x = -Math.PI / 2;
    this.causticsRingOuter.position.y = 0.04;
    this.cisternaRoot.add(this.causticsRingOuter);

    // Non-shadow emerald-gold point light (respects <= 2 dynamic shadow lights)
    this.mouraLight = new THREE.PointLight(0x2ee0a5, 1.65, 9.5, 1.7);
    this.mouraLight.castShadow = false;
    this.mouraLight.position.set(0, 1.25, 0.25);
    this.cisternaRoot.add(this.mouraLight);
  }

  private buildSerpentCoils(): void {
    this.serpentMat = new THREE.MeshStandardMaterial({
      color: 0x16a868,
      roughness: 0.25,
      metalness: 0.42,
      emissive: 0x10d87a,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.86,
    });

    for (let i = 0; i < 3; i++) {
      const coil = new THREE.Mesh(
        new THREE.TorusGeometry(0.68 - i * 0.08, 0.058, 10, 26),
        this.serpentMat
      );
      coil.rotation.x = Math.PI / 2 + (i - 1) * 0.14;
      coil.position.y = i * 0.38;
      this.serpentGroup.add(coil);
    }

    // Glowing serpent head rising at the top coil
    const serpentHead = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 8), this.serpentMat);
    serpentHead.rotation.x = Math.PI / 2;
    serpentHead.position.set(0.54, 0.85, 0.18);
    this.serpentGroup.add(serpentHead);

    this.serpentGroup.visible = false;
    this.cisternaRoot.add(this.serpentGroup);
  }

  private buildMoteParticles(): void {
    const count = 36;
    const positions = new Float32Array(count * 3);
    this.moteSeeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.moteSeeds[i * 3] = Math.random() * Math.PI * 2;
      this.moteSeeds[i * 3 + 1] = 0.28 + Math.random() * 0.65;
      this.moteSeeds[i * 3 + 2] = 0.45 + Math.random() * 0.9;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0x7ef7c9,
      size: 0.055,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.motePoints = new THREE.Points(geo, mat);
    this.cisternaRoot.add(this.motePoints);
  }

  private buildMirrorApparitions(): void {
    const createSilhouette = (mat: THREE.MeshBasicMaterial, targetGroup: THREE.Group) => {
      // Anchors sit at y = 0.25 near floor level, so raise figure inside mirror frame (y ~ 0.4..2.2)
      const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 12, 1, true), mat);
      cloak.position.y = 0.98;
      targetGroup.add(cloak);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mat);
      head.position.y = 1.8;
      targetGroup.add(head);

      const crown = new THREE.Mesh(
        new THREE.TorusGeometry(0.13, 0.015, 6, 16),
        new THREE.MeshBasicMaterial({
          color: 0xffd778,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 1.88;
      targetGroup.add(crown);
    };

    this.mirror1Mat = new THREE.MeshBasicMaterial({
      color: 0x7ff2c9,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.mirror2Mat = this.mirror1Mat.clone();

    createSilhouette(this.mirror1Mat, this.mirror1Root);
    createSilhouette(this.mirror2Mat, this.mirror2Root);
  }
}
