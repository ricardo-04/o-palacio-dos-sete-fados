import * as THREE from 'three';
import { ITEM_IDS, type ItemId } from '../types';
import { gameStore } from '../state/gameStore';
import { eventBus } from '../core/EventBus';
import type { PalaceTextures } from '../world/ProceduralTextures';
import { createInspectableMesh } from '../world/FurnitureAndProps';

const MIN_ZOOM_DIST = 0.45;
const MAX_ZOOM_DIST = 1.2;
const DEFAULT_ZOOM_DIST = 0.78;
const CLICK_MAX_DRAG_PX = 7;

interface HotspotEntry {
  hotspotId: string;
  mesh: THREE.Object3D;
  isTorusBeacon: boolean;
}

export class InspectionRig {
  private canvas: HTMLCanvasElement;
  private textures: PalaceTextures;

  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private itemPivot = new THREE.Group();
  private currentMesh: THREE.Group | null = null;
  private currentItemId: ItemId | null = null;
  private active = false;

  // Rotation & zoom state
  private targetRotX = 0.14;
  private targetRotY = -0.22;
  private currentRotX = 0.14;
  private currentRotY = -0.22;
  private targetZoom = DEFAULT_ZOOM_DIST;
  private currentZoom = DEFAULT_ZOOM_DIST;

  // Pointer drag tracking
  private isDragging = false;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private totalDragDist = 0;

  // Raycaster & hotspot visual cues
  private raycaster = new THREE.Raycaster();
  private hotspots: HotspotEntry[] = [];
  private animClock = 0;

  // Special discovery accumulators
  private daguerreotypeAngleTimer = 0;
  private daguerreotypePlateRef: THREE.Object3D | null = null;
  private ouroUndersideTimer = 0;
  private watchLidTargetAngle = -0.32;
  private watchLidCurrentAngle = -0.32;
  private watchLidRef: THREE.Object3D | null = null;

  // Scratch math
  private readonly localNormal = new THREE.Vector3();
  private readonly tempQuat = new THREE.Quaternion();
  private readonly viewDir = new THREE.Vector3(0, 0, 1);

  constructor(canvas: HTMLCanvasElement, textures: PalaceTextures) {
    this.canvas = canvas;
    this.textures = textures;

    const aspect = Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight);
    this.camera = new THREE.PerspectiveCamera(40, aspect, 0.05, 10);
    this.camera.position.set(0, 0, DEFAULT_ZOOM_DIST);
    this.camera.lookAt(0, 0, 0);

    this.scene.add(this.itemPivot);
    this.setupLighting();
    this.bindEvents();
  }

  private setupLighting(): void {
    // 1. Warm brass oil-lantern key light (front-left-above)
    const warmKey = new THREE.DirectionalLight(0xffc37a, 2.3);
    warmKey.position.set(-1.6, 1.4, 2.1);
    this.scene.add(warmKey);

    // 2. Cool Sintra moonlight rim light (back-right-above, reveals oblique daguerreotype etching)
    const moonRim = new THREE.DirectionalLight(0x8cb8ff, 2.0);
    moonRim.position.set(1.9, 1.1, 0.8);
    this.scene.add(moonRim);

    // 3. Soft gothic-indigo hemisphere fill so engraved undersides remain readable
    const fill = new THREE.HemisphereLight(0x5b6c94, 0x261a12, 0.85);
    this.scene.add(fill);

    // Subtle warm bounce point light near camera
    const bounce = new THREE.PointLight(0xffe1b0, 0.55, 4);
    bounce.position.set(0, -0.4, 1.1);
    this.scene.add(bounce);
  }

  open(itemId: ItemId): void {
    if (this.active && this.currentItemId === itemId) return;

    this.clearCurrentItem();

    this.currentItemId = itemId;
    this.active = true;
    this.isDragging = false;
    this.animClock = 0;
    this.daguerreotypeAngleTimer = 0;
    this.daguerreotypePlateRef = null;
    this.ouroUndersideTimer = 0;
    this.watchLidRef = null;
    this.watchLidCurrentAngle = -0.32;
    this.watchLidTargetAngle = -0.32;

    // Exit pointer lock cleanly so user has cursor to drag & click hotspots
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }

    // Build procedural inspectable model from FurnitureAndProps
    const group = createInspectableMesh(itemId, this.textures);
    this.currentMesh = group;
    this.itemPivot.add(group);

    // Reset framing orientation per item
    if (
      itemId === ITEM_IDS.LETTER_VASCONCELOS ||
      itemId === ITEM_IDS.CONFISSAO_BALTAZAR ||
      itemId === ITEM_IDS.DIARIO_AFONSO
    ) {
      this.targetRotX = 0.24;
      this.targetRotY = -0.18;
    } else if (itemId === ITEM_IDS.PARTITURA_MODINHA) {
      this.targetRotX = 0.16;
      this.targetRotY = 0.0;
    } else if (itemId === ITEM_IDS.DAGUERREOTIPO) {
      this.targetRotX = 0.14;
      this.targetRotY = -0.1;
    } else if (itemId === ITEM_IDS.CASACA_VELUDO) {
      this.targetRotX = 0.12;
      this.targetRotY = 0.0;
    } else if (
      itemId === ITEM_IDS.SINO_SAO_JORGE ||
      itemId === ITEM_IDS.LANCETA_PRATA ||
      itemId === ITEM_IDS.WARD_I ||
      itemId === ITEM_IDS.WARD_II ||
      itemId === ITEM_IDS.WARD_IV ||
      itemId === ITEM_IDS.WARD_V ||
      itemId === ITEM_IDS.ALECRIM
    ) {
      this.targetRotX = 0.18;
      this.targetRotY = -0.18;
    } else {
      this.targetRotX = 0.14;
      this.targetRotY = -0.22;
    }
    this.currentRotX = this.targetRotX;
    this.currentRotY = this.targetRotY;
    this.targetZoom = DEFAULT_ZOOM_DIST;
    this.currentZoom = DEFAULT_ZOOM_DIST;
    this.itemPivot.rotation.set(this.currentRotX, this.currentRotY, 0);
    this.camera.position.set(0, 0, this.currentZoom);

    // Register hotspots & locate watch lid if present
    this.collectHotspots(group);

    // Automatically log readable documents in Codex when inspecting
    const store = gameStore.getState();
    if (itemId === ITEM_IDS.PARTITURA_MODINHA && !store.codexUnlocked.includes('modinha_clue')) {
      store.unlockCodex('modinha_clue');
      eventBus.emit('audio:clue_discovered');
    } else if (
      itemId === ITEM_IDS.CONFISSAO_BALTAZAR &&
      !store.codexUnlocked.includes('confissao_baltazar')
    ) {
      store.unlockCodex('confissao_baltazar');
      eventBus.emit('audio:clue_discovered');
    } else if (itemId === ITEM_IDS.DIARIO_AFONSO && !store.codexUnlocked.includes('diario_afonso')) {
      store.unlockCodex('diario_afonso');
      eventBus.emit('audio:clue_discovered');
    }

    // If pocket watch was already opened previously, keep lid swung open on Y hinge
    if (itemId === ITEM_IDS.POCKET_WATCH && gameStore.getState().puzzles.pocketWatchOpened) {
      this.watchLidTargetAngle = -Math.PI * 0.78;
      this.watchLidCurrentAngle = this.watchLidTargetAngle;
    }

    // Resize camera projection cleanly
    this.handleResize();
  }

  close(): void {
    if (!this.active) return;

    const closedItem = this.currentItemId;
    this.active = false;
    this.isDragging = false;

    // Ouro Falso greed-trap check: if player closes inspection WITHOUT inspecting the underside,
    // trigger atmospheric Moura Encantada whisper + brief lantern flicker (zero progress lost!)
    if (closedItem === ITEM_IDS.OURO_FALSO) {
      const puzzles = gameStore.getState().puzzles;
      if (!puzzles.ouroFalsoInspected && !puzzles.ouroFalsoRejected) {
        eventBus.emit('audio:moura_whisper');
        gameStore.getState().triggerMouraFlicker(2.8);
        gameStore.getState().pushToast('toast.moura_trap', 'warning', 6200);
      }
    }

    this.clearCurrentItem();
    this.currentItemId = null;
  }

  isActive(): boolean {
    return this.active;
  }

  update(dt: number): void {
    if (!this.active || !this.currentMesh) return;

    this.animClock += dt;

    // Smooth damped rotation & zoom
    const smooth = Math.min(1, dt * 11);
    this.currentRotX = THREE.MathUtils.lerp(this.currentRotX, this.targetRotX, smooth);
    this.currentRotY = THREE.MathUtils.lerp(this.currentRotY, this.targetRotY, smooth);
    this.currentZoom = THREE.MathUtils.lerp(this.currentZoom, this.targetZoom, smooth);

    // Subtle atmospheric hover float
    this.itemPivot.position.y = Math.sin(this.animClock * 1.8) * 0.008;
    this.itemPivot.rotation.set(this.currentRotX, this.currentRotY, 0, 'YXZ');
    this.camera.position.z = this.currentZoom;

    // Animate pocket watch hinged savonnette lid around Y axis
    if (this.watchLidRef) {
      this.watchLidCurrentAngle = THREE.MathUtils.lerp(
        this.watchLidCurrentAngle,
        this.watchLidTargetAngle,
        Math.min(1, dt * 7)
      );
      this.watchLidRef.rotation.y = this.watchLidCurrentAngle;
    }

    // Pulse glowing hotspot beacons
    this.updateHotspotBeacons();

    // Angle-triggered discoveries
    this.checkAngleDiscoveries(dt);
  }

  render(renderer: THREE.WebGLRenderer): void {
    if (!this.active) return;

    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
    renderer.autoClear = prevAutoClear;
  }

  dispose(): void {
    this.clearCurrentItem();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('wheel', this.handleWheel);
  }

  private collectHotspots(group: THREE.Group): void {
    group.traverse((child) => {
      if (child.name === 'watch_lid' || child.userData?.isWatchLid) {
        this.watchLidRef = child;
        this.watchLidCurrentAngle = child.rotation.y;
        this.watchLidTargetAngle = child.rotation.y;
      }

      const hotspotId = child.userData?.hotspotId;
      if (typeof hotspotId === 'string' && hotspotId.length > 0) {
        const isTorusBeacon =
          child instanceof THREE.Mesh && child.geometry instanceof THREE.TorusGeometry;
        if (hotspotId === 'daguerreotype_plate' && !isTorusBeacon) {
          this.daguerreotypePlateRef = child;
        }
        this.hotspots.push({ hotspotId, mesh: child, isTorusBeacon });
      }
    });
  }

  private updateHotspotBeacons(): void {
    const puzzles = gameStore.getState().puzzles;
    const reduced = gameStore.getState().settings.reducedFlicker;
    const pulse = reduced ? 1.0 : 0.92 + Math.sin(this.animClock * 4.5) * 0.14;

    for (let i = 0; i < this.hotspots.length; i++) {
      const h = this.hotspots[i];
      if (!h.isTorusBeacon) continue;
      const discovered = this.isHotspotDiscovered(h.hotspotId, puzzles);
      h.mesh.visible = !discovered;
      if (!discovered) {
        h.mesh.scale.setScalar(pulse);
      }
    }
  }

  private isHotspotDiscovered(
    hotspotId: string,
    puzzles: ReturnType<typeof gameStore.getState>['puzzles']
  ): boolean {
    if (hotspotId === 'daguerreotype_plate') return puzzles.daguerreotipoDecoded;
    if (hotspotId === 'watch_clasp') return puzzles.pocketWatchOpened;
    if (hotspotId === 'ouro_underside') return puzzles.ouroFalsoRejected;
    if (hotspotId === 'letter_seal') {
      return gameStore.getState().codexUnlocked.includes('letter_vasconcelos');
    }
    if (hotspotId === 'modinha_notes' || hotspotId === 'partitura_notes') {
      return puzzles.pianoSolved;
    }
    if (hotspotId === 'sino_clapper' || hotspotId === 'sino_engraving') {
      return puzzles.cocaBanished;
    }
    if (hotspotId === 'invert_casaca') {
      return puzzles.casacaInverted;
    }
    return false;
  }

  private checkAngleDiscoveries(dt: number): void {
    const state = gameStore.getState();

    // 1. Daguerreótipo: tilting to an oblique moonlight angle reveals the Solstice Code (3, 6, 9)
    if (this.currentItemId === ITEM_IDS.DAGUERREOTIPO && !state.puzzles.daguerreotipoDecoded) {
      this.itemPivot.updateMatrixWorld(true);
      if (this.daguerreotypePlateRef) {
        this.daguerreotypePlateRef.getWorldQuaternion(this.tempQuat);
        this.localNormal.set(0, 0, 1).applyQuaternion(this.tempQuat).normalize();
      } else {
        this.localNormal.set(0, 1, 0).applyQuaternion(this.itemPivot.quaternion).normalize();
      }
      const dotView = Math.abs(this.localNormal.dot(this.viewDir));
      // Oblique grazing angle: tilted noticeably under the moonlight (roughly 25°–78° off normal)
      const hasBeenRotated =
        Math.abs(this.currentRotX - 0.14) > 0.22 || Math.abs(this.currentRotY + 0.1) > 0.25;
      const isOblique = hasBeenRotated && dotView > 0.2 && dotView < 0.91;

      // Subtly shimmer the plate material as player catches the oblique moonlight angle
      if (this.daguerreotypePlateRef instanceof THREE.Mesh) {
        const mat = this.daguerreotypePlateRef.material;
        if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
          mat.emissive.setHex(0x6b9cff);
          mat.emissiveIntensity = isOblique ? 0.32 + Math.sin(this.animClock * 6) * 0.1 : 0.05;
        }
      }

      if (isOblique) {
        this.daguerreotypeAngleTimer += dt;
        if (this.daguerreotypeAngleTimer >= 0.45) {
          this.triggerDaguerreotypeDiscovery();
        }
      } else {
        this.daguerreotypeAngleTimer = Math.max(0, this.daguerreotypeAngleTimer - dt * 0.5);
      }
    }

    // 2. Ouro Falso: rotating to inspect the underside shows emerald water ripples & no hallmark
    if (this.currentItemId === ITEM_IDS.OURO_FALSO && !state.puzzles.ouroFalsoRejected) {
      // Check if underside (-Y or back -Z) is turned toward camera
      this.localNormal.set(0, -1, 0).applyQuaternion(this.itemPivot.quaternion).normalize();
      const undersideDot = this.localNormal.dot(this.viewDir);
      const backNormal = new THREE.Vector3(0, 0, -1)
        .applyQuaternion(this.itemPivot.quaternion)
        .normalize();
      const backDot = backNormal.dot(this.viewDir);

      // Animate shimmering emerald caustic ripple on the fake gold key
      this.currentMesh?.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const mat = child.material;
          if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
            if (child.userData?.hotspotId === 'ouro_underside') {
              mat.emissive.setHex(0x18b878);
              mat.emissiveIntensity = 0.4 + Math.sin(this.animClock * 5.2) * 0.18;
            }
          }
        }
      });

      if (undersideDot > 0.42 || backDot > 0.48) {
        this.ouroUndersideTimer += dt;
        if (this.ouroUndersideTimer >= 0.45) {
          this.triggerOuroFalsoRejection();
        }
      } else {
        this.ouroUndersideTimer = Math.max(0, this.ouroUndersideTimer - dt * 0.4);
      }
    }
  }

  private triggerHotspot(hotspotId: string): void {
    if (hotspotId === 'daguerreotype_plate') {
      this.triggerDaguerreotypeDiscovery();
      return;
    }

    if (hotspotId === 'ouro_underside') {
      this.triggerOuroFalsoRejection();
      return;
    }

    if (hotspotId === 'watch_clasp') {
      const store = gameStore.getState();
      this.watchLidTargetAngle = -Math.PI * 0.78;
      if (!store.puzzles.pocketWatchOpened) {
        store.updatePuzzles({ pocketWatchOpened: true });
        store.unlockCodex('watch_clue');
        store.unlockCodex('bestiary_fradinho');
        eventBus.emit('audio:unlock');
        eventBus.emit('audio:clue_discovered');
        store.pushToast('toast.watch_opened', 'clue', 6800);
      } else {
        eventBus.emit('audio:armillary_click', { ringIndex: 0, aligned: true });
      }
      return;
    }

    if (hotspotId === 'letter_seal') {
      const store = gameStore.getState();
      const alreadyRead = store.codexUnlocked.includes('letter_vasconcelos');
      store.unlockCodex('letter_vasconcelos');
      store.unlockCodex('bestiary_fradinho');
      eventBus.emit('audio:clue_discovered');
      if (!alreadyRead) {
        store.pushToast(
          {
            pt: 'Carta de Vasconcelos aberta e transcrita no Códice [J] — leia as pistas sobre o Contador e a fechadura!',
            en: 'Vasconcelos letter unsealed and logged in Codex [J] — read the clues about the Contador and keyhole!',
          },
          'clue',
          6200
        );
      } else {
        store.pushToast(
          {
            pt: 'Transcrição completa disponível no Códice [J].',
            en: 'Full bilingual transcription available in the Codex [J].',
          },
          'info',
          4000
        );
      }
      return;
    }

    // Milestone 2 hotspots
    const store = gameStore.getState();

    if (hotspotId === 'modinha_notes' || hotspotId === 'partitura_notes') {
      store.unlockCodex('modinha_clue');
      eventBus.emit('audio:piano_note', { noteIndex: 0, solved: false });
      eventBus.emit('audio:clue_discovered');
      store.pushToast(
        {
          pt: 'Modinha de Sintra anotada no Códice [J]: toque no Piano Erard Dó (I) → Mi (III) → Sol (V) → Fá (IV) → Lá (VI)!',
          en: 'Sintra Modinha logged in Codex [J]: play on the Erard Piano C4 (I) → E4 (III) → G4 (V) → F4 (IV) → A4 (VI)!',
        },
        'clue',
        6600
      );
      return;
    }

    if (hotspotId === 'sino_clapper' || hotspotId === 'sino_engraving') {
      store.unlockCodex('bestiary_coca');
      eventBus.emit('audio:bell_sao_jorge');
      store.pushToast(
        {
          pt: 'Inscrição de Monção: "O bronze de São Jorge atordoa A Coca por 7 segundos na Adega!"',
          en: 'Monção engraving: "The bronze chime of São Jorge stuns A Coca for 7 seconds in the Adega!"',
        },
        'ward',
        5800
      );
      return;
    }

    if (hotspotId === 'alecrim_sprig' || hotspotId === 'pente_hallmark') {
      store.unlockCodex('bestiary_moura');
      eventBus.emit('audio:clue_discovered');
      store.pushToast(
        {
          pt: 'Alecrim purificador + Pente de Ouro Verdadeiro: coloque ambos no rebordo de mármore da Cisterna para libertar Zuleica.',
          en: 'Purifying Rosemary + Authentic Golden Comb: offer both on the Cisterna marble lip to release Zuleica.',
        },
        'clue',
        6000
      );
      return;
    }

    if (hotspotId === 'invert_casaca') {
      if (!store.puzzles.casacaInverted) {
        store.updatePuzzles({ casacaInverted: true });
        store.removeItem(ITEM_IDS.CASACA_VELUDO);
        store.addItem(ITEM_IDS.CASACA_INVERTIDA);
        store.unlockCodex('bestiary_lobisomem');
        this.targetRotY += Math.PI;
        eventBus.emit('audio:drapes', { closed: true });
        eventBus.emit('audio:clue_discovered');
        store.pushToast('toast.casaca_inverted', 'clue', 7000);
      }
      return;
    }

    if (hotspotId === 'lancet_blade') {
      store.unlockCodex('bestiary_lobisomem');
      eventBus.emit('audio:clue_discovered');
      store.pushToast('toast.lancet_far', 'clue', 5400);
      return;
    }

    if (
      hotspotId === 'ward_i_filigree' ||
      hotspotId === 'ward_ii_crest' ||
      hotspotId === 'ward_iii_crest' ||
      hotspotId === 'ward_iv_signet' ||
      hotspotId === 'ward_v_cross'
    ) {
      eventBus.emit('audio:clue_discovered');
      store.pushToast(
        {
          pt: 'Uma das Cinco Marcas do Desencanto — encaixe-a no respetivo pedestal do Signo-Saimão no Saguão Principal.',
          en: 'One of the Five Wards of Unbinding — socket it into its matching Signo-Saimão pedestal in the Grand Saguão.',
        },
        'ward',
        5600
      );
      return;
    }

    // Friendly fallback for any additional procedural inspection hotspot
    eventBus.emit('audio:clue_discovered');
  }

  private triggerDaguerreotypeDiscovery(): void {
    const store = gameStore.getState();
    if (store.puzzles.daguerreotipoDecoded) return;

    store.updatePuzzles({ daguerreotipoDecoded: true });
    store.unlockCodex('solstice_code');
    eventBus.emit('audio:clue_discovered');
    store.pushToast('toast.daguerreotype_decoded', 'clue', 7000);
  }

  private triggerOuroFalsoRejection(): void {
    const store = gameStore.getState();
    if (store.puzzles.ouroFalsoRejected) return;

    store.updatePuzzles({
      ouroFalsoInspected: true,
      ouroFalsoRejected: true,
    });
    store.unlockCodex('bestiary_moura');
    store.removeItem(ITEM_IDS.OURO_FALSO);
    eventBus.emit('audio:clue_discovered');
    store.pushToast('toast.moura_rejected', 'ward', 6500);
  }

  private clearCurrentItem(): void {
    if (this.currentMesh) {
      this.itemPivot.remove(this.currentMesh);
      this.currentMesh.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry?.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material?.dispose();
          }
        }
      });
      this.currentMesh = null;
    }
    this.hotspots.length = 0;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('wheel', this.handleWheel, { passive: true });
  }

  private handleResize = (): void => {
    const w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  private isUIButtonTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    return target.closest('button, a, input, select, .inspect-close-btn') !== null;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (!this.active) return;
    if (e.button !== 0) return;
    if (this.isUIButtonTarget(e.target)) return;

    this.isDragging = true;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.totalDragDist = 0;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.active || !this.isDragging) return;

    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.totalDragDist += Math.hypot(dx, dy);

    this.targetRotY += dx * 0.011;
    this.targetRotX = THREE.MathUtils.clamp(
      this.targetRotX + dy * 0.011,
      -Math.PI * 0.85,
      Math.PI * 0.85
    );
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.active || !this.isDragging) return;
    this.isDragging = false;

    if (this.totalDragDist <= CLICK_MAX_DRAG_PX) {
      this.tryClickHotspot(e.clientX, e.clientY);
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    if (!this.active) return;
    this.targetZoom = THREE.MathUtils.clamp(
      this.targetZoom + e.deltaY * 0.0007,
      MIN_ZOOM_DIST,
      MAX_ZOOM_DIST
    );
  };

  private tryClickHotspot(clientX: number, clientY: number): void {
    if (!this.currentMesh) return;

    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
    );

    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.itemPivot.children, true);

    for (let i = 0; i < hits.length; i++) {
      let curr: THREE.Object3D | null = hits[i].object;
      while (curr && curr !== this.itemPivot) {
        const hotspotId = curr.userData?.hotspotId;
        if (typeof hotspotId === 'string' && hotspotId.length > 0) {
          this.triggerHotspot(hotspotId);
          return;
        }
        curr = curr.parent;
      }
    }
  }
}
