import * as THREE from 'three';
import {
  INTERACTABLE_IDS,
  type FradinhoState,
  type PalaceRefs,
} from '../types';
import { gameStore } from '../state/gameStore';
import { eventBus } from '../core/EventBus';

const KEYHOLE_PROBE_DURATION = 4.0;
const COUNTING_LOOP_DURATION = 20.0;
const HUD_SYNC_INTERVAL = 0.08;

export class FradinhoEntity {
  private scene: THREE.Scene;
  private palace: PalaceRefs;

  // Procedural 3D rig
  private root = new THREE.Group();
  private bodyPivot = new THREE.Group();
  private headGroup = new THREE.Group();
  private hoodTipPivot = new THREE.Group();
  private leftArmPivot = new THREE.Group();
  private rightArmPivot = new THREE.Group();
  private palmLight!: THREE.PointLight;
  private palmEmberMesh!: THREE.Mesh;

  // Crimson soot motes + keyhole wisp + salt pile
  private sootPoints!: THREE.Points;
  private sootOffsets: Float32Array = new Float32Array(0);
  private keyholeWisp!: THREE.Points;
  private saltGroup = new THREE.Group();
  private fallingSaltPoints!: THREE.Points;

  // AI FSM state
  private fsmState: FradinhoState = 'WALL_WHISPERS';
  private stateTimer = 15.0;
  private stateElapsed = 0;
  private animClock = 0;
  private hudSyncAccum = 0;
  private soundAccum = 0;
  private mischiefDoneThisProwl = false;
  private blockedNotifiedThisProbe = false;
  private prowlWaypointIndex = 0;
  private flareCooldown = 0;

  // Pacified ceremony sub-phases
  private pactPhase: 'approach' | 'bow' | 'dissolve' | 'gone' = 'approach';
  private pactTimer = 0;

  // Target tracking
  private targetPos = new THREE.Vector3();
  private saltPos = new THREE.Vector3();
  private readonly toTarget = new THREE.Vector3();
  private readonly rightVec = new THREE.Vector3();

  constructor(scene: THREE.Scene, palace: PalaceRefs) {
    this.scene = scene;
    this.palace = palace;

    this.buildFradinhoMesh();
    this.buildSootParticles();
    this.buildKeyholeWisp();
    this.buildSaltMound();

    this.scene.add(this.root);
    this.scene.add(this.keyholeWisp);
    this.scene.add(this.saltGroup);

    this.bindEvents();
    this.reset();
  }

  private bindEvents(): void {
    eventBus.on('fradinho:salt_thrown', ({ position }) => {
      this.onSaltThrown(position);
    });
    eventBus.on('fradinho:migas_offered', () => {
      this.onMigasOffered();
    });
    eventBus.on('fradinho:lantern_flare', () => {
      this.onLanternFlare();
    });
  }

  reset(): void {
    this.fsmState = 'WALL_WHISPERS';
    this.stateTimer = 13.0;
    this.stateElapsed = 0;
    this.animClock = 0;
    this.hudSyncAccum = 0;
    this.soundAccum = 0;
    this.mischiefDoneThisProwl = false;
    this.blockedNotifiedThisProbe = false;
    this.prowlWaypointIndex = 0;
    this.flareCooldown = 0;
    this.pactPhase = 'approach';
    this.pactTimer = 0;

    this.root.visible = false;
    this.root.scale.setScalar(1);
    this.root.position.copy(this.palace.fradinhoWaypoints.keyholeInside);
    this.targetPos.copy(this.palace.fradinhoWaypoints.behindDesk);

    this.keyholeWisp.visible = false;
    this.keyholeWisp.position.copy(this.palace.fradinhoWaypoints.keyholeInside);
    this.keyholeWisp.position.y = 1.05;

    this.saltGroup.visible = false;

    this.pushHudState(null, 0, 0, false);
  }

  syncFromState(): void {
    const state = gameStore.getState();
    if (state.puzzles.migasPlacedOnHearth || state.fradinho.pacified) {
      this.fsmState = 'PACIFIED_PACT';
      this.pactPhase = 'gone';
      this.root.visible = false;
      this.keyholeWisp.visible = false;
      this.saltGroup.visible = false;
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
    this.flareCooldown = Math.max(0, this.flareCooldown - dt);

    // Responsive lantern-flare ward check while prowling
    if (
      this.fsmState === 'MISCHIEF_PROWL' &&
      state.lanternLevel === 'flare' &&
      this.flareCooldown <= 0
    ) {
      const dist = this.root.position.distanceTo(playerPos);
      if (dist < 5.6) {
        this.toTarget.subVectors(this.root.position, playerPos).setY(0).normalize();
        if (this.toTarget.dot(playerForward) > 0.45) {
          this.onLanternFlare();
        }
      }
    }

    // Step FSM
    switch (this.fsmState) {
      case 'WALL_WHISPERS':
        this.updateWallWhispers(dt, playerPos, playerForward);
        break;
      case 'KEYHOLE_PROBE':
        this.updateKeyholeProbe(dt, playerPos, playerForward);
        break;
      case 'MISCHIEF_PROWL':
        this.updateMischiefProwl(dt, playerPos, playerForward);
        break;
      case 'COUNTING_LOOP':
        this.updateCountingLoop(dt, playerPos, playerForward);
        break;
      case 'PACIFIED_PACT':
        this.updatePacifiedPact(dt, playerPos);
        break;
    }

    // Animate procedural Fradinho rig & ember hole glow
    this.animateRig(dt);
    this.animateParticles(dt);
  }

  private updateWallWhispers(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): void {
    this.root.visible = false;
    this.keyholeWisp.visible = false;
    this.saltGroup.visible = false;

    this.stateTimer -= dt;
    if (this.stateTimer <= 0) {
      this.enterKeyholeProbe();
      return;
    }

    // Subtle atmospheric directional hint shortly before keyhole probing begins
    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= HUD_SYNC_INTERVAL) {
      this.hudSyncAccum = 0;
      const inUpperWing = playerPos.distanceTo(this.palace.keyholePosition) <= 15.0;
      const approaching = inUpperWing && this.stateTimer < 3.5;
      const angle = approaching
        ? this.computeRadarAngle(this.palace.keyholePosition, playerPos, playerForward)
        : null;
      this.pushHudState(angle, approaching ? 0.25 : 0, 0, false);
    }
  }

  private enterKeyholeProbe(): void {
    this.fsmState = 'KEYHOLE_PROBE';
    this.stateElapsed = 0;
    this.soundAccum = 0;
    this.blockedNotifiedThisProbe = false;
    this.root.visible = false;
    this.keyholeWisp.visible = true;
    this.keyholeWisp.position.set(
      this.palace.fradinhoWaypoints.keyholeInside.x,
      1.05,
      this.palace.fradinhoWaypoints.keyholeInside.z
    );
    eventBus.emit('audio:fradinho_keyhole', { intensity: 0.7 });
  }

  private updateKeyholeProbe(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): void {
    const sealed = gameStore.getState().puzzles.keyholeWaxSealed;
    const progress = THREE.MathUtils.clamp(this.stateElapsed / KEYHOLE_PROBE_DURATION, 0, 1);

    const inUpperWing = playerPos.distanceTo(this.palace.keyholePosition) <= 15.0;

    // Periodic keyhole scratching sound cue (only audible in upper wing)
    this.soundAccum += dt;
    if (this.soundAccum >= 0.95) {
      this.soundAccum = 0;
      if (inUpperWing) {
        eventBus.emit('audio:fradinho_keyhole', { intensity: 0.55 + progress * 0.45 });
      }
    }

    // If player applied Crimson Sealing Wax, Fradinho is blocked!
    if (sealed && this.stateElapsed >= 2.1) {
      if (!this.blockedNotifiedThisProbe) {
        this.blockedNotifiedThisProbe = true;
        if (inUpperWing) {
          eventBus.emit('audio:fradinho_giggle', { distance: 2.5 });
          gameStore.getState().pushToast('toast.fradinho_blocked', 'ward', 5200);
        }
      }
      this.fsmState = 'WALL_WHISPERS';
      this.stateTimer = 25.0;
      this.stateElapsed = 0;
      this.keyholeWisp.visible = false;
      this.pushHudState(null, 0, 0, false);
      return;
    }

    // Unsealed keyhole: after 4s he slips straight inside!
    if (!sealed && this.stateElapsed >= KEYHOLE_PROBE_DURATION) {
      this.enterMischiefProwl();
      return;
    }

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= HUD_SYNC_INTERVAL) {
      this.hudSyncAccum = 0;
      if (!inUpperWing) {
        this.pushHudState(null, 0, 0, false);
      } else {
        const angle = this.computeRadarAngle(this.palace.keyholePosition, playerPos, playerForward);
        this.pushHudState(angle, 0.65 + progress * 0.35, progress, false);
      }
    }
  }

  private enterMischiefProwl(): void {
    this.fsmState = 'MISCHIEF_PROWL';
    this.stateElapsed = 0;
    this.stateTimer = 17.5;
    this.soundAccum = 0;
    this.mischiefDoneThisProwl = false;

    this.keyholeWisp.visible = false;
    this.root.visible = true;
    this.root.scale.setScalar(1);
    this.root.position.copy(this.palace.fradinhoWaypoints.keyholeInside);
    this.root.position.y = 0;

    this.prowlWaypointIndex = 0;
    this.pickNextProwlWaypoint();
    eventBus.emit('audio:fradinho_giggle', { distance: 3.0 });
  }

  private pickNextProwlWaypoint(): void {
    const wp = this.palace.fradinhoWaypoints;
    const cycle = [wp.behindDesk, wp.nearBookcase, wp.gabineteCorner, wp.behindDesk];
    this.targetPos.copy(cycle[this.prowlWaypointIndex % cycle.length]);
    this.targetPos.y = 0;
    this.prowlWaypointIndex++;
  }

  private updateMischiefProwl(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): void {
    this.stateTimer -= dt;
    if (this.stateTimer <= 0) {
      this.fsmState = 'WALL_WHISPERS';
      this.stateTimer = 18.0;
      this.stateElapsed = 0;
      this.root.visible = false;
      this.pushHudState(null, 0, 0, false);
      return;
    }

    // Swift mischievous darting between furniture waypoints
    const toWp = this.toTarget.subVectors(this.targetPos, this.root.position).setY(0);
    const distToWp = toWp.length();
    if (distToWp > 0.22) {
      toWp.normalize();
      const speed = 2.65;
      this.root.position.addScaledVector(toWp, Math.min(distToWp, speed * dt));
      const targetYaw = Math.atan2(toWp.x, toWp.z);
      this.root.rotation.y = this.lerpAngle(this.root.rotation.y, targetYaw, Math.min(1, dt * 8));
    } else {
      // Peek briefly toward the player, then dart onward
      const lookX = playerPos.x - this.root.position.x;
      const lookZ = playerPos.z - this.root.position.z;
      this.root.rotation.y = this.lerpAngle(
        this.root.rotation.y,
        Math.atan2(lookX, lookZ),
        Math.min(1, dt * 6)
      );
      if (Math.sin(this.animClock * 1.4) > 0.85) {
        this.pickNextProwlWaypoint();
      }
    }

    // Periodic playful eerie giggles
    this.soundAccum += dt;
    if (this.soundAccum >= 4.2) {
      this.soundAccum = 0;
      const dist = this.root.position.distanceTo(playerPos);
      eventBus.emit('audio:fradinho_giggle', { distance: dist });
    }

    // Atmospheric mischief: ONLY tampers with an UNSOLVED mechanism (preserves 100% of solved state!)
    if (!this.mischiefDoneThisProwl && this.stateElapsed >= 5.5) {
      this.mischiefDoneThisProwl = true;
      const store = gameStore.getState();
      if (!store.puzzles.armillarySolved) {
        const rings: [number, number, number] = [...store.puzzles.armillaryRings] as [
          number,
          number,
          number,
        ];
        const ringIdx = Math.floor(Math.random() * 3);
        rings[ringIdx] = (rings[ringIdx] + 1) % 12;
        store.updatePuzzles({ armillaryRings: rings });
        eventBus.emit('audio:armillary_click', { ringIndex: ringIdx, aligned: false });
        eventBus.emit('audio:fradinho_giggle', { distance: 2.2 });
        store.pushToast('toast.fradinho_mischief', 'warning', 5200);
      } else {
        // Already solved: just an eerie mischievous giggle without touching solved puzzles!
        eventBus.emit('audio:fradinho_giggle', { distance: 2.0 });
      }
    }

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= HUD_SYNC_INTERVAL) {
      this.hudSyncAccum = 0;
      const dist = this.root.position.distanceTo(playerPos);
      const intensity = THREE.MathUtils.clamp(1 - dist / 14, 0.25, 0.95);
      const angle = this.computeRadarAngle(this.root.position, playerPos, playerForward);
      this.pushHudState(angle, intensity, 0, false);
    }
  }

  private onSaltThrown(playerPos: THREE.Vector3): void {
    if (this.fsmState === 'PACIFIED_PACT') return;

    this.fsmState = 'COUNTING_LOOP';
    this.stateElapsed = 0;
    this.stateTimer = COUNTING_LOOP_DURATION;
    this.soundAccum = 0;
    this.keyholeWisp.visible = false;

    // Place salt mound slightly in front of player (or where Fradinho is if already visible and close)
    if (this.root.visible && this.root.position.distanceTo(playerPos) < 4.5) {
      this.saltPos.copy(this.root.position);
    } else {
      this.saltPos.set(playerPos.x, 0, playerPos.z);
      // Offset toward room center so he kneels clearly in sight rather than inside player's feet
      const towardCenter = new THREE.Vector3(0, 0, 0).sub(this.saltPos).setY(0);
      if (towardCenter.lengthSq() > 0.01) {
        towardCenter.normalize().multiplyScalar(1.35);
        this.saltPos.add(towardCenter);
      }
    }
    this.saltPos.y = 0;

    this.saltGroup.position.copy(this.saltPos);
    this.saltGroup.visible = true;

    this.root.visible = true;
    this.root.scale.setScalar(1);
    this.root.position.set(this.saltPos.x, 0, this.saltPos.z);

    eventBus.emit('audio:fradinho_counting');
    gameStore.getState().pushToast('toast.fradinho_salt_loop', 'ward', 6000);
  }

  private updateCountingLoop(
    dt: number,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): void {
    this.stateTimer -= dt;
    if (this.stateTimer <= 0) {
      this.fsmState = 'WALL_WHISPERS';
      this.stateTimer = 20.0;
      this.stateElapsed = 0;
      this.root.visible = false;
      this.saltGroup.visible = false;
      this.pushHudState(null, 0, 0, false);
      return;
    }

    // Face slightly toward the salt pile & scoop endlessly through his pierced left palm
    this.soundAccum += dt;
    if (this.soundAccum >= 3.2) {
      this.soundAccum = 0;
      eventBus.emit('audio:fradinho_counting');
    }

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= HUD_SYNC_INTERVAL) {
      this.hudSyncAccum = 0;
      const angle = this.computeRadarAngle(this.root.position, playerPos, playerForward);
      this.pushHudState(angle, 0.55, 0, false);
    }
  }

  private onLanternFlare(): void {
    if (this.fsmState !== 'MISCHIEF_PROWL' && this.fsmState !== 'KEYHOLE_PROBE') return;
    this.flareCooldown = 5.0;
    eventBus.emit('audio:fradinho_giggle', { distance: 1.8 });
    this.fsmState = 'WALL_WHISPERS';
    this.stateTimer = 16.0;
    this.stateElapsed = 0;
    this.root.visible = false;
    this.keyholeWisp.visible = false;
    this.pushHudState(null, 0, 0, false);
    gameStore.getState().pushToast(
      {
        pt: 'O clarão do candeeiro assustou O Fradinho — ele recolheu-se às sombras!',
        en: 'The sudden lantern flare startled O Fradinho back into the shadows!',
      },
      'ward',
      4200
    );
  }

  private onMigasOffered(): void {
    if (this.fsmState === 'PACIFIED_PACT') return;

    this.fsmState = 'PACIFIED_PACT';
    this.pactPhase = 'approach';
    this.pactTimer = 0;
    this.stateElapsed = 0;

    this.keyholeWisp.visible = false;
    this.saltGroup.visible = false;
    this.root.visible = true;
    this.root.scale.setScalar(1);

    // Spawn gracefully near hearthOffer waypoint so player watches him approach the hearth
    const offerWp = this.palace.fradinhoWaypoints.hearthOffer;
    this.root.position.set(offerWp.x, 0, offerWp.z);
    this.targetPos.copy(this.palace.hearthPosition);
    // Stop ~0.85m in front of the hearth embers
    const offset = new THREE.Vector3()
      .subVectors(offerWp, this.palace.hearthPosition)
      .setY(0);
    if (offset.lengthSq() > 0.01) {
      offset.normalize().multiplyScalar(0.85);
      this.targetPos.add(offset);
    }
    this.targetPos.y = 0;

    eventBus.emit('audio:fradinho_giggle', { distance: 2.0 });
    this.pushHudState(null, 0, 0, true);
  }

  private updatePacifiedPact(dt: number, playerPos: THREE.Vector3): void {
    this.pactTimer += dt;

    if (this.pactPhase === 'approach') {
      const toHearth = this.toTarget.subVectors(this.targetPos, this.root.position).setY(0);
      const dist = toHearth.length();
      if (dist > 0.14 && this.pactTimer < 2.6) {
        toHearth.normalize();
        this.root.position.addScaledVector(toHearth, Math.min(dist, 1.8 * dt));
        this.root.rotation.y = this.lerpAngle(
          this.root.rotation.y,
          Math.atan2(toHearth.x, toHearth.z),
          Math.min(1, dt * 7)
        );
      } else {
        this.pactPhase = 'bow';
        this.pactTimer = 0;
        eventBus.emit('audio:fradinho_pacified');
      }
      return;
    }

    if (this.pactPhase === 'bow') {
      // Turn to face the player and execute a mocking theatrical bow
      const dx = playerPos.x - this.root.position.x;
      const dz = playerPos.z - this.root.position.z;
      this.root.rotation.y = this.lerpAngle(
        this.root.rotation.y,
        Math.atan2(dx, dz),
        Math.min(1, dt * 6)
      );

      if (this.pactTimer >= 1.65) {
        // Drop Ward III: Chave de Paletão do Fradinho!
        this.palace.hearthWardIIIMesh.visible = true;
        const wardCfg = this.palace.interactables.get(INTERACTABLE_IDS.PROP_WARD_III);
        if (wardCfg) wardCfg.enabled = true;

        gameStore.getState().updatePuzzles({ wardIIISpawned: true });
        gameStore.getState().updateFradinho({
          state: 'PACIFIED_PACT',
          pacified: true,
          radarAngle: null,
          radarIntensity: 0,
        });
        gameStore.getState().pushToast('toast.fradinho_pacified', 'ward', 7500);

        this.pactPhase = 'dissolve';
        this.pactTimer = 0;
      }
      return;
    }

    if (this.pactPhase === 'dissolve') {
      // Vanish gracefully into ascending golden-crimson ember motes
      const t = THREE.MathUtils.clamp(this.pactTimer / 1.4, 0, 1);
      const scale = Math.max(0.01, 1 - t);
      this.root.scale.set(scale, 1 + t * 0.35, scale);
      this.root.position.y = t * 0.45;
      this.palmLight.intensity = 1.6 * (1 - t);

      if (t >= 1) {
        this.pactPhase = 'gone';
        this.root.visible = false;
      }
    }
  }

  private animateRig(dt: number): void {
    if (!this.root.visible) return;

    const reduced = gameStore.getState().settings.reducedFlicker;

    // Ember hole pulse in his left palm
    const emberPulse = reduced ? 1.5 : 1.45 + Math.sin(this.animClock * 9.5) * 0.45;
    if (this.pactPhase !== 'dissolve') {
      this.palmLight.intensity = emberPulse;
    }
    const palmMat = this.palmEmberMesh.material;
    if (palmMat instanceof THREE.MeshStandardMaterial) {
      palmMat.emissiveIntensity = 1.8 + emberPulse * 0.65;
    }

    // Hood tip lively bounce
    this.hoodTipPivot.rotation.z = Math.sin(this.animClock * 4.5) * 0.14;
    this.hoodTipPivot.rotation.x = 0.28 + Math.cos(this.animClock * 3.2) * 0.08;

    if (this.fsmState === 'COUNTING_LOOP') {
      // Kneeling hunched low over the salt pile, frantically scooping salt into pierced left palm!
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, -0.26, dt * 7);
      this.bodyPivot.rotation.x = THREE.MathUtils.lerp(this.bodyPivot.rotation.x, 0.48, dt * 7);
      this.leftArmPivot.rotation.x = -0.85 + Math.sin(this.animClock * 6) * 0.08;
      this.rightArmPivot.rotation.x = -0.65 + Math.sin(this.animClock * 11) * 0.42;
      this.headGroup.rotation.x = 0.35 + Math.sin(this.animClock * 5.5) * 0.1;
    } else if (this.fsmState === 'PACIFIED_PACT' && this.pactPhase === 'bow') {
      // Deep mocking theatrical bow
      const bowAmount = Math.sin(Math.min(1, this.pactTimer / 1.5) * Math.PI) * 0.72;
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, -0.05, dt * 6);
      this.bodyPivot.rotation.x = THREE.MathUtils.lerp(this.bodyPivot.rotation.x, bowAmount, dt * 7);
      this.leftArmPivot.rotation.x = -0.65 - bowAmount * 0.4;
      this.rightArmPivot.rotation.x = 0.25;
      this.headGroup.rotation.x = bowAmount * 0.3;
    } else {
      // Hunched mischievous scurrying gait
      const scurry = Math.sin(this.animClock * 11.5);
      this.bodyPivot.position.y = THREE.MathUtils.lerp(
        this.bodyPivot.position.y,
        Math.abs(scurry) * 0.045,
        dt * 10
      );
      this.bodyPivot.rotation.x = THREE.MathUtils.lerp(this.bodyPivot.rotation.x, 0.22, dt * 6);
      this.bodyPivot.rotation.z = scurry * 0.07;
      this.leftArmPivot.rotation.x = -0.78 + scurry * 0.16; // Holds glowing pierced palm forward
      this.rightArmPivot.rotation.x = -0.25 - scurry * 0.32;
      this.headGroup.rotation.y = Math.sin(this.animClock * 3.1) * 0.22;
      this.headGroup.rotation.x = 0.08;
    }
  }

  private animateParticles(dt: number): void {
    // 1. Orbiting crimson soot motes around Fradinho
    if (this.root.visible) {
      const posAttr = this.sootPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const count = arr.length / 3;
      for (let i = 0; i < count; i++) {
        const phase = this.sootOffsets[i * 3];
        const radius = this.sootOffsets[i * 3 + 1];
        const speed = this.sootOffsets[i * 3 + 2];
        const angle = this.animClock * speed + phase;
        arr[i * 3] = Math.cos(angle) * radius;
        arr[i * 3 + 1] = ((this.animClock * 0.38 + phase) % 1.15) + 0.08;
        arr[i * 3 + 2] = Math.sin(angle) * radius;
      }
      posAttr.needsUpdate = true;
    }

    // 2. Keyhole crimson wisp during KEYHOLE_PROBE
    if (this.keyholeWisp.visible) {
      const posAttr = this.keyholeWisp.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const count = arr.length / 3;
      for (let i = 0; i < count; i++) {
        const t = (this.animClock * 0.8 + i * 0.23) % 1;
        arr[i * 3] = Math.sin(this.animClock * 3 + i) * 0.14 * t;
        arr[i * 3 + 1] = t * 0.55 - 0.1;
        arr[i * 3 + 2] = Math.cos(this.animClock * 2.5 + i) * 0.18 * t;
      }
      posAttr.needsUpdate = true;
    }

    // 3. Endless falling salt pouring straight through his pierced palm during COUNTING_LOOP!
    if (this.saltGroup.visible) {
      const posAttr = this.fallingSaltPoints.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const count = arr.length / 3;
      for (let i = 0; i < count; i++) {
        let y = arr[i * 3 + 1] - dt * (0.65 + (i % 5) * 0.08);
        if (y < 0.03) {
          y = 0.44 + (i % 4) * 0.03;
          arr[i * 3] = (Math.random() - 0.5) * 0.07;
          arr[i * 3 + 2] = (Math.random() - 0.5) * 0.07;
        }
        arr[i * 3 + 1] = y;
      }
      posAttr.needsUpdate = true;
    }
  }

  private computeRadarAngle(
    targetWorldPos: THREE.Vector3,
    playerPos: THREE.Vector3,
    playerForward: THREE.Vector3
  ): number {
    this.toTarget.subVectors(targetWorldPos, playerPos).setY(0);
    if (this.toTarget.lengthSq() < 0.0001) return 0;
    this.toTarget.normalize();
    // Right vector in Three.js XZ plane: (-forward.z, 0, forward.x)
    this.rightVec.set(-playerForward.z, 0, playerForward.x).normalize();
    const forwardDot = this.toTarget.dot(playerForward);
    const rightDot = this.toTarget.dot(this.rightVec);
    return Math.atan2(rightDot, forwardDot);
  }

  private pushHudState(
    radarAngle: number | null,
    radarIntensity: number,
    keyholeProgress: number,
    pacified: boolean
  ): void {
    gameStore.getState().updateFradinho({
      state: this.fsmState,
      keyholeProgress,
      radarAngle,
      radarIntensity,
      pacified,
    });
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  // ==========================================================================
  // Procedural 3D Model Construction (~1.05m compact folklore imp)
  // ==========================================================================
  private buildFradinhoMesh(): void {
    const burelMat = new THREE.MeshStandardMaterial({
      color: 0x2c1c12,
      roughness: 0.94,
      metalness: 0.04,
    });
    const crimsonHoodMat = new THREE.MeshStandardMaterial({
      color: 0xa61522,
      roughness: 0.84,
      metalness: 0.06,
      emissive: 0x2a0408,
      emissiveIntensity: 0.25,
    });
    const ropeMat = new THREE.MeshStandardMaterial({
      color: 0x8a704c,
      roughness: 0.92,
    });
    const shadowSkinMat = new THREE.MeshStandardMaterial({
      color: 0x160f0d,
      roughness: 0.9,
    });
    const brassEyeMat = new THREE.MeshStandardMaterial({
      color: 0xf2c95c,
      emissive: 0xd99220,
      emissiveIntensity: 1.5,
      metalness: 0.85,
      roughness: 0.2,
    });
    const scorchedRimMat = new THREE.MeshStandardMaterial({
      color: 0x2b1208,
      roughness: 0.85,
    });
    const emberHoleMat = new THREE.MeshStandardMaterial({
      color: 0xff8424,
      emissive: 0xff4c00,
      emissiveIntensity: 2.3,
      roughness: 0.25,
    });

    this.root.add(this.bodyPivot);

    // 1. Coarse dark brown Franciscan burel robe (lower + torso)
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 0.66, 12), burelMat);
    robe.position.y = 0.36;
    robe.castShadow = true;
    this.bodyPivot.add(robe);

    // Frayed shoulder capelet
    const capelet = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.24, 12, 1, true), burelMat);
    capelet.position.y = 0.67;
    this.bodyPivot.add(capelet);

    // Rope cincture around waist
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 8, 16), ropeMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.44;
    this.bodyPivot.add(belt);

    const cordHang = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.26, 6), ropeMat);
    cordHang.position.set(0.08, 0.31, 0.16);
    this.bodyPivot.add(cordHang);

    // Hunched stubby boots
    const bootGeo = new THREE.BoxGeometry(0.09, 0.06, 0.16);
    const leftBoot = new THREE.Mesh(bootGeo, shadowSkinMat);
    leftBoot.position.set(-0.09, 0.03, 0.05);
    const rightBoot = new THREE.Mesh(bootGeo, shadowSkinMat);
    rightBoot.position.set(0.09, 0.03, 0.05);
    this.bodyPivot.add(leftBoot, rightBoot);

    // 2. Head & Oversized Vivid Crimson Pointed Carapuço Hood (~1.05m total height)
    this.headGroup.position.set(0, 0.74, 0.05);
    this.bodyPivot.add(this.headGroup);

    const faceShadow = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), shadowSkinMat);
    this.headGroup.add(faceShadow);

    // Glinting brass eyes peering out beneath the crimson brim
    const eyeGeo = new THREE.SphereGeometry(0.018, 8, 8);
    const leftEye = new THREE.Mesh(eyeGeo, brassEyeMat);
    leftEye.position.set(-0.045, 0.02, 0.11);
    const rightEye = new THREE.Mesh(eyeGeo, brassEyeMat);
    rightEye.position.set(0.045, 0.02, 0.11);
    this.headGroup.add(leftEye, rightEye);

    // Crimson hood cowl around head
    const hoodCowl = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.72), crimsonHoodMat);
    hoodCowl.position.set(0, 0.02, -0.02);
    hoodCowl.rotation.x = -0.35;
    this.headGroup.add(hoodCowl);

    // Iconic oversized pointed crimson carapuço peak
    this.hoodTipPivot.position.set(0, 0.12, -0.04);
    this.headGroup.add(this.hoodTipPivot);

    const hoodCone = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.34, 12), crimsonHoodMat);
    hoodCone.position.set(0, 0.14, -0.03);
    hoodCone.rotation.x = -0.32;
    this.hoodTipPivot.add(hoodCone);

    const hoodTipDroop = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 8), crimsonHoodMat);
    hoodTipDroop.position.set(0.02, 0.29, -0.1);
    hoodTipDroop.rotation.x = -1.1;
    hoodTipDroop.rotation.z = -0.25;
    this.hoodTipPivot.add(hoodTipDroop);

    // 3. Left Arm + Iconic Pierced Left Palm with Glowing Orange Ember Hole!
    this.leftArmPivot.position.set(-0.18, 0.63, 0.04);
    this.bodyPivot.add(this.leftArmPivot);

    const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 0.29, 8), burelMat);
    leftSleeve.position.set(0, -0.13, 0.02);
    this.leftArmPivot.add(leftSleeve);

    // Pierced palm assembly (a hollow scorched ring with glowing orange ember core right through the palm!)
    const palmGroup = new THREE.Group();
    palmGroup.position.set(0, -0.3, 0.04);
    palmGroup.rotation.x = Math.PI * 0.45;
    this.leftArmPivot.add(palmGroup);

    const palmOuterRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.018, 8, 16), scorchedRimMat);
    palmGroup.add(palmOuterRing);

    this.palmEmberMesh = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.011, 8, 16), emberHoleMat);
    palmGroup.add(this.palmEmberMesh);

    this.palmLight = new THREE.PointLight(0xff5a14, 1.5, 2.6, 2);
    this.palmLight.position.set(0, 0, 0.02);
    palmGroup.add(this.palmLight);

    // 4. Right Arm (gestures & scoops salt during COUNTING_LOOP)
    this.rightArmPivot.position.set(0.18, 0.63, 0.04);
    this.bodyPivot.add(this.rightArmPivot);

    const rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 0.29, 8), burelMat);
    rightSleeve.position.set(0, -0.13, 0.02);
    this.rightArmPivot.add(rightSleeve);

    const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), shadowSkinMat);
    rightHand.position.set(0, -0.29, 0.04);
    this.rightArmPivot.add(rightHand);
  }

  private buildSootParticles(): void {
    const count = 48;
    const positions = new Float32Array(count * 3);
    this.sootOffsets = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      this.sootOffsets[i * 3] = Math.random() * Math.PI * 2;
      this.sootOffsets[i * 3 + 1] = 0.22 + Math.random() * 0.36;
      this.sootOffsets[i * 3 + 2] = 0.7 + Math.random() * 1.4;
      positions[i * 3] = 0;
      positions[i * 3 + 1] = Math.random() * 1.1;
      positions[i * 3 + 2] = 0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xd93829,
      size: 0.045,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sootPoints = new THREE.Points(geo, mat);
    this.root.add(this.sootPoints);
  }

  private buildKeyholeWisp(): void {
    const count = 24;
    const positions = new Float32Array(count * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xff4828,
      size: 0.05,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.keyholeWisp = new THREE.Points(geo, mat);
    this.keyholeWisp.visible = false;
  }

  private buildSaltMound(): void {
    // Sparkling white coarse sea salt mound on the parquet floor
    const saltMat = new THREE.MeshStandardMaterial({
      color: 0xf4f2ec,
      roughness: 0.65,
      metalness: 0.05,
      emissive: 0x302e28,
      emissiveIntensity: 0.25,
    });
    const mound = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.08, 16), saltMat);
    mound.position.y = 0.04;
    this.saltGroup.add(mound);

    // Falling salt grains streaming endlessly through his pierced hand!
    const count = 42;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 0.08;
      positions[i * 3 + 1] = 0.04 + Math.random() * 0.42;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.08;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.025,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.fallingSaltPoints = new THREE.Points(geo, mat);
    this.saltGroup.add(this.fallingSaltPoints);
    this.saltGroup.visible = false;
  }
}
