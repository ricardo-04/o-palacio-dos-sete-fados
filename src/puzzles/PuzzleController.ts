import * as THREE from 'three';
import {
  INTERACTABLE_IDS,
  ITEM_IDS,
  type ItemId,
  type PalaceRefs,
} from '../types';
import { gameStore, INITIAL_AZULEJO_BOARD } from '../state/gameStore';
import { eventBus } from '../core/EventBus';
import { getBilingual } from '../i18n/translations';

const ARMILLARY_TARGET: readonly [number, number, number] = [3, 6, 9];
const ROMAN_HOURS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const RELOGIO_LABELS = ['IX:XV', 'X:XXX', 'XI:XLV', 'XII:00'];
// Modinha sequence: Dó (0) -> Mi (1) -> Sol (3) -> Fá (2) -> Lá (4)
const MODINHA_SEQUENCE: readonly number[] = [0, 1, 3, 2, 4];
const AZULEJO_SLIDE_DURATION = 0.2;
const AZULEJO_HINT_THRESHOLD = 25;

interface TileSlideAnim {
  tileId: number;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  elapsed: number;
}

export class PuzzleController {
  private palace: PalaceRefs;

  // Milestone 1 baseline transforms captured from PalaceBuilder so reset() is exact
  private segredoPilasterBaseX: number;
  private segredoPilasterBaseZ: number;
  private armillaryBaseZ: number;
  private bookcaseClosedRotY: number;
  private escapeDoorClosedRotY: number;
  private vitrineClosedRotY: number;
  private bibDrapeLeftBaseX: number;
  private bibDrapeRightBaseX: number;
  private bibDrapeBaseScaleX: number;
  private gabDrapeLeftBaseX: number;
  private gabDrapeRightBaseX: number;
  private gabDrapeBaseScaleX: number;

  // Milestone 2 baseline transforms
  private adegaDoorClosedRotY: number;
  private portaoLeftClosedRotY: number;
  private portaoRightClosedRotY: number;
  private relogioCompartmentClosedRotY: number;
  private pianoCompartmentClosedRotX: number;
  private pianoKeyBaseY: number[];
  private salaoDrapeLeftBaseX: number;
  private salaoDrapeRightBaseX: number;
  private salaoDrapeBaseScaleX: number;
  private mirror1DrapeBaseScaleX: number;
  private mirror2DrapeBaseScaleX: number;
  private mirror1DrapeBasePos: THREE.Vector3;
  private mirror2DrapeBasePos: THREE.Vector3;
  private adegaPikeBasePos: THREE.Vector3;
  private adegaPikeLeverBaseRotX: number;

  // Smooth animation states
  private ringAngles: [number, number, number] = [0, 0, 0];
  private tileAnims = new Map<number, TileSlideAnim>();
  private hintTileId: number | null = null;
  private hintClock = 0;
  private hintToastShown = false;
  private victoryCountdown: number | null = null;
  private ouroRejectedSynced = false;
  private pianoKeyTimers: number[] = [0, 0, 0, 0, 0];
  private portaoOpenedFinal = false;
  private animClock = 0;

  // Scratch vectors
  private readonly tempVec = new THREE.Vector3();

  constructor(palace: PalaceRefs) {
    this.palace = palace;

    // Milestone 1 baselines
    this.segredoPilasterBaseX = palace.contador.segredoPilaster.position.x;
    this.segredoPilasterBaseZ = palace.contador.segredoPilaster.position.z;
    this.armillaryBaseZ = palace.armillary.baseCompartment.position.z;
    this.bookcaseClosedRotY = palace.secretBookcasePivot.rotation.y;
    this.escapeDoorClosedRotY = palace.escapeDoorPivot.rotation.y;
    this.vitrineClosedRotY = palace.vitrineDoorPivot.rotation.y;

    this.bibDrapeLeftBaseX = palace.bibliotecaDrapes.leftPanel.position.x;
    this.bibDrapeRightBaseX = palace.bibliotecaDrapes.rightPanel.position.x;
    this.bibDrapeBaseScaleX = palace.bibliotecaDrapes.leftPanel.scale.x || 1;

    this.gabDrapeLeftBaseX = palace.gabineteDrapes.leftPanel.position.x;
    this.gabDrapeRightBaseX = palace.gabineteDrapes.rightPanel.position.x;
    this.gabDrapeBaseScaleX = palace.gabineteDrapes.leftPanel.scale.x || 1;

    // Milestone 2 baselines
    this.adegaDoorClosedRotY = palace.saguaoAdegaDoorPivot.rotation.y;
    this.portaoLeftClosedRotY = palace.saguaoPortaoLeftPivot.rotation.y;
    this.portaoRightClosedRotY = palace.saguaoPortaoRightPivot.rotation.y;
    this.relogioCompartmentClosedRotY = palace.relogioCompartmentPivot.rotation.y;
    this.pianoCompartmentClosedRotX = palace.pianoCompartmentPivot.rotation.x;
    this.pianoKeyBaseY = palace.pianoKeys.map((k) => k.position.y);

    this.salaoDrapeLeftBaseX = palace.salaoWindowDrapes.leftPanel.position.x;
    this.salaoDrapeRightBaseX = palace.salaoWindowDrapes.rightPanel.position.x;
    this.salaoDrapeBaseScaleX = palace.salaoWindowDrapes.leftPanel.scale.x || 1;

    this.mirror1DrapeBaseScaleX = palace.salaoMirror1Drape.scale.x || 1;
    this.mirror2DrapeBaseScaleX = palace.salaoMirror2Drape.scale.x || 1;
    this.mirror1DrapeBasePos = palace.salaoMirror1Drape.position.clone();
    this.mirror2DrapeBasePos = palace.salaoMirror2Drape.position.clone();

    this.adegaPikeBasePos = palace.adegaPikePivot.position.clone();
    this.adegaPikeLeverBaseRotX = palace.adegaPikeLeverPivot.rotation.x;

    this.reset();
  }

  reset(): void {
    this.tileAnims.clear();
    this.hintTileId = null;
    this.hintClock = 0;
    this.hintToastShown = false;
    this.victoryCountdown = null;
    this.ouroRejectedSynced = false;
    this.pianoKeyTimers = [0, 0, 0, 0, 0];
    this.portaoOpenedFinal = false;
    this.animClock = 0;

    const p = gameStore.getState().puzzles;

    // ---- Milestone 1 resets ----
    for (let i = 0; i < 4; i++) {
      this.palace.contador.drawers[i].position.z = this.palace.contador.drawerClosedZ[i];
    }
    this.palace.contador.segredoPilaster.position.x = this.segredoPilasterBaseX;
    this.palace.contador.segredoPilaster.position.z = this.segredoPilasterBaseZ;
    this.palace.contador.segredoTray.position.z = this.palace.contador.trayClosedZ;
    this.palace.contador.chaveGabineteMesh.visible = false;
    this.palace.contador.penteOuroMesh.visible = false;
    this.setInteractableEnabled(INTERACTABLE_IDS.CONTADOR_SEGREDO, false);
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_CHAVE_GABINETE, false);
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_PENTE_OURO, false);

    this.palace.vitrineDoorPivot.rotation.y = this.vitrineClosedRotY;
    this.setInteractableEnabled(INTERACTABLE_IDS.GABINETE_VITRINE, true);

    for (let i = 0; i < 3; i++) {
      const angle = p.armillaryRings[i] * (Math.PI / 6);
      this.ringAngles[i] = angle;
      this.applyArmillaryRingRotation(i, angle);
    }
    this.palace.armillary.baseCompartment.position.z = this.armillaryBaseZ;
    this.palace.armillary.seloCeraMesh.visible = false;
    this.setInteractableEnabled(INTERACTABLE_IDS.ARMILLARY_RING_0, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.ARMILLARY_RING_1, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.ARMILLARY_RING_2, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_SELO_CERA, false);
    this.refreshArmillaryLabels();

    const board = p.azulejoBoard.length === 9 ? p.azulejoBoard : INITIAL_AZULEJO_BOARD;
    for (let slot = 0; slot < 9; slot++) {
      const tileId = board[slot];
      if (tileId >= 0 && tileId < this.palace.azulejoBoard.tiles.length) {
        const tileMesh = this.palace.azulejoBoard.tiles[tileId];
        tileMesh.position.copy(this.palace.azulejoBoard.getSlotLocalPosition(slot));
        this.clearTileHintGlow(tileMesh);
        this.setInteractableEnabled(`azulejo_tile_${tileId}`, true);
      }
    }

    this.palace.secretBookcasePivot.rotation.y = this.bookcaseClosedRotY;
    this.palace.secretBookcaseCollider.active = true;
    this.setInteractableEnabled(INTERACTABLE_IDS.SECRET_BOOKCASE, true);

    this.palace.escapeDoorPivot.rotation.y = this.escapeDoorClosedRotY;
    this.palace.escapeDoorCollider.active = true;
    this.setInteractableEnabled(INTERACTABLE_IDS.ESCAPE_DOOR, true);

    this.palace.keyholeWaxPlugMesh.visible = false;
    const keyholeCfg = this.palace.interactables.get(INTERACTABLE_IDS.BIBLIOTECA_KEYHOLE);
    if (keyholeCfg) {
      keyholeCfg.enabled = true;
      keyholeCfg.dynamicLabel = undefined;
    }

    this.palace.hearthMigasMesh.visible = false;
    this.palace.hearthWardIIIMesh.visible = false;
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_WARD_III, false);

    this.palace.bibliotecaDrapes.leftPanel.position.x = this.bibDrapeLeftBaseX;
    this.palace.bibliotecaDrapes.rightPanel.position.x = this.bibDrapeRightBaseX;
    this.palace.bibliotecaDrapes.leftPanel.scale.x = this.bibDrapeBaseScaleX;
    this.palace.bibliotecaDrapes.rightPanel.scale.x = this.bibDrapeBaseScaleX;
    this.palace.bibliotecaDrapes.moonlightShaft.visible = true;

    this.palace.gabineteDrapes.leftPanel.position.x = this.gabDrapeLeftBaseX;
    this.palace.gabineteDrapes.rightPanel.position.x = this.gabDrapeRightBaseX;
    this.palace.gabineteDrapes.leftPanel.scale.x = this.gabDrapeBaseScaleX;
    this.palace.gabineteDrapes.rightPanel.scale.x = this.gabDrapeBaseScaleX;
    this.palace.gabineteDrapes.moonlightShaft.visible = true;

    // ---- Milestone 2 resets ----
    // Saguão
    this.palace.saguaoAdegaDoorPivot.rotation.y = this.adegaDoorClosedRotY;
    this.palace.saguaoAdegaDoorCollider.active = true;
    this.setInteractableEnabled(INTERACTABLE_IDS.SAGUAO_ADEGA_DOOR, true);

    this.palace.saguaoPortaoLeftPivot.rotation.y = this.portaoLeftClosedRotY;
    this.palace.saguaoPortaoRightPivot.rotation.y = this.portaoRightClosedRotY;
    this.palace.saguaoPortaoCollider.active = true;
    this.palace.saguaoMistBarrier.visible = true;
    this.palace.saguaoDawnBeam.visible = false;
    this.setInteractableEnabled(INTERACTABLE_IDS.SAGUAO_PORTAO_NOBRE, true);

    for (let i = 0; i < 3; i++) {
      this.palace.saguaoWardSockets[i].visible = false;
    }
    this.setInteractableEnabled(INTERACTABLE_IDS.SAGUAO_PEDESTAL_1, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.SAGUAO_PEDESTAL_2, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.SAGUAO_PEDESTAL_3, true);

    this.palace.relogioCompartmentPivot.rotation.y = this.relogioCompartmentClosedRotY;
    this.applyRelogioHands(0, 1);
    this.setInteractableEnabled(INTERACTABLE_IDS.SAGUAO_RELOGIO, true);
    this.refreshRelogioLabel();

    this.setInteractableEnabled(INTERACTABLE_IDS.SAGUAO_SINO_NICHE, true);
    const sinoProp = this.palace.worldProps.get(INTERACTABLE_IDS.SAGUAO_SINO_NICHE);
    if (sinoProp) sinoProp.visible = true;

    // Salão de Baile
    this.palace.pianoCompartmentPivot.rotation.x = this.pianoCompartmentClosedRotX;
    this.palace.pianoChaveAdegaMesh.visible = false;
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_CHAVE_ADEGA, false);
    for (let i = 0; i < this.palace.pianoKeys.length; i++) {
      this.palace.pianoKeys[i].position.y = this.pianoKeyBaseY[i];
      this.setInteractableEnabled(`piano_key_${i}`, true);
    }

    this.palace.salaoWindowDrapes.leftPanel.position.x = this.salaoDrapeLeftBaseX;
    this.palace.salaoWindowDrapes.rightPanel.position.x = this.salaoDrapeRightBaseX;
    this.palace.salaoWindowDrapes.leftPanel.scale.x = this.salaoDrapeBaseScaleX;
    this.palace.salaoWindowDrapes.rightPanel.scale.x = this.salaoDrapeBaseScaleX;
    this.palace.salaoWindowDrapes.moonlightShaft.visible = true;

    this.palace.salaoMirror1Drape.position.copy(this.mirror1DrapeBasePos);
    this.palace.salaoMirror1Drape.scale.x = this.mirror1DrapeBaseScaleX;
    this.palace.salaoMirror2Drape.position.copy(this.mirror2DrapeBasePos);
    this.palace.salaoMirror2Drape.scale.x = this.mirror2DrapeBaseScaleX;
    this.setInteractableEnabled(INTERACTABLE_IDS.SALAO_MIRROR_1, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.SALAO_MIRROR_2, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.SALAO_MIRROR_DRAPE_1, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.SALAO_MIRROR_DRAPE_2, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.SALAO_WINDOW_DRAPES, true);

    // Adega
    this.palace.adegaOpticalMirrorPivot.rotation.y = Math.PI / 4; // step 0 -> +pi/4; step 2 -> -pi/4 aligned!
    this.palace.adegaMirrorBeam.visible = true;
    this.palace.adegaPikePivot.position.copy(this.adegaPikeBasePos);
    this.palace.adegaPikeLeverPivot.rotation.x = this.adegaPikeLeverBaseRotX;
    this.palace.adegaWardIMesh.visible = false;
    this.setInteractableEnabled(INTERACTABLE_IDS.ADEGA_OPTICAL_MIRROR, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.ADEGA_PIKE_LEVER, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_WARD_I, false);

    // Cisterna
    this.palace.cisternaWaterMesh.position.y = this.palace.cisternaWaterInitialY;
    this.palace.cisternaOfferingPenteMesh.visible = false;
    this.palace.cisternaOfferingAlecrimMesh.visible = false;
    this.palace.cisternaWardIIMesh.visible = false;
    this.setInteractableEnabled(INTERACTABLE_IDS.CISTERNA_OFFERING_LIP, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.CISTERNA_OURO_FALSO, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_WARD_II, false);

    // Restore standard world pickups (M1 + M2)
    const standardPickups: string[] = [
      INTERACTABLE_IDS.PROP_LETTER_VASCONCELOS,
      INTERACTABLE_IDS.PROP_POCKET_WATCH,
      INTERACTABLE_IDS.PROP_DAGUERREOTIPO,
      INTERACTABLE_IDS.PROP_SAL_GROSSO,
      INTERACTABLE_IDS.PROP_PIRES_VISTA_ALEGRE,
      INTERACTABLE_IDS.PROP_SIGNO_SAIMAO,
      INTERACTABLE_IDS.PROP_OURO_FALSO,
      INTERACTABLE_IDS.PROP_PARTITURA_MODINHA,
      INTERACTABLE_IDS.PROP_ALECRIM,
    ];
    for (const id of standardPickups) {
      const propObj = this.palace.worldProps.get(id);
      if (propObj) propObj.visible = true;
      this.setInteractableEnabled(id, true);
    }

    const paoVinhoObj = this.palace.worldProps.get(INTERACTABLE_IDS.PROP_PAO_VINHO);
    if (paoVinhoObj) paoVinhoObj.visible = true;
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_PAO_VINHO, p.vitrineUnlocked);
  }

  update(dt: number): void {
    const state = gameStore.getState();
    const p = state.puzzles;
    const smooth = Math.min(1, dt * 7.5);
    const slowSmooth = Math.min(1, dt * 2.8);
    this.animClock += dt;

    // ---- Milestone 1 animations ----
    for (let i = 0; i < 4; i++) {
      const targetZ = this.palace.contador.drawerClosedZ[i] + (p.contadorDrawersOpen[i] ? 0.34 : 0);
      this.palace.contador.drawers[i].position.z = THREE.MathUtils.lerp(
        this.palace.contador.drawers[i].position.z,
        targetZ,
        smooth
      );
    }

    const targetPilasterZ =
      this.segredoPilasterBaseZ +
      (p.contadorSegredoOpen ? 0.14 : p.contadorSegredoRevealed ? 0.055 : 0);
    const targetPilasterX = this.segredoPilasterBaseX + (p.contadorSegredoOpen ? 0.05 : 0);
    this.palace.contador.segredoPilaster.position.z = THREE.MathUtils.lerp(
      this.palace.contador.segredoPilaster.position.z,
      targetPilasterZ,
      smooth
    );
    this.palace.contador.segredoPilaster.position.x = THREE.MathUtils.lerp(
      this.palace.contador.segredoPilaster.position.x,
      targetPilasterX,
      smooth
    );

    const targetTrayZ = this.palace.contador.trayClosedZ + (p.contadorSegredoOpen ? 0.38 : 0);
    this.palace.contador.segredoTray.position.z = THREE.MathUtils.lerp(
      this.palace.contador.segredoTray.position.z,
      targetTrayZ,
      smooth
    );

    const targetVitrineRot = this.vitrineClosedRotY + (p.vitrineUnlocked ? -1.72 : 0);
    this.palace.vitrineDoorPivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.vitrineDoorPivot.rotation.y,
      targetVitrineRot,
      smooth
    );

    for (let i = 0; i < 3; i++) {
      const targetAngle = p.armillaryRings[i] * (Math.PI / 6);
      let diff = targetAngle - this.ringAngles[i];
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.ringAngles[i] += diff * Math.min(1, dt * 9);
      this.applyArmillaryRingRotation(i, this.ringAngles[i]);
    }
    this.refreshArmillaryLabels();

    const targetBaseZ = this.armillaryBaseZ + (p.armillarySolved ? 0.28 : 0);
    this.palace.armillary.baseCompartment.position.z = THREE.MathUtils.lerp(
      this.palace.armillary.baseCompartment.position.z,
      targetBaseZ,
      smooth
    );

    if (this.tileAnims.size > 0) {
      const finished: number[] = [];
      this.tileAnims.forEach((anim, tileId) => {
        anim.elapsed += dt;
        const rawT = Math.min(1, anim.elapsed / AZULEJO_SLIDE_DURATION);
        const eased = 1 - Math.pow(1 - rawT, 3);
        const tileMesh = this.palace.azulejoBoard.tiles[tileId];
        if (tileMesh) {
          tileMesh.position.lerpVectors(anim.startPos, anim.endPos, eased);
        }
        if (rawT >= 1) finished.push(tileId);
      });
      for (const id of finished) this.tileAnims.delete(id);
    }

    if (this.hintTileId !== null && !p.azulejoSolved) {
      this.hintClock += dt;
      const tileMesh = this.palace.azulejoBoard.tiles[this.hintTileId];
      if (tileMesh) {
        const frontMat = Array.isArray(tileMesh.material)
          ? tileMesh.material[4] ?? tileMesh.material[0]
          : tileMesh.material;
        if (
          frontMat instanceof THREE.MeshStandardMaterial ||
          frontMat instanceof THREE.MeshPhysicalMaterial
        ) {
          const reduced = state.settings.reducedFlicker;
          frontMat.emissive.setHex(0xd4a438);
          frontMat.emissiveIntensity = reduced ? 0.42 : 0.32 + Math.sin(this.hintClock * 4.5) * 0.2;
        }
      }
    }

    const targetBookcaseRot = this.bookcaseClosedRotY + (p.secretBookcaseOpen ? -1.62 : 0);
    this.palace.secretBookcasePivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.secretBookcasePivot.rotation.y,
      targetBookcaseRot,
      slowSmooth
    );

    const targetEscapeRot = this.escapeDoorClosedRotY + (p.escapeDoorUnlocked ? 1.65 : 0);
    this.palace.escapeDoorPivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.escapeDoorPivot.rotation.y,
      targetEscapeRot,
      slowSmooth
    );

    this.animateDrapeRig(
      this.palace.bibliotecaDrapes,
      p.bibliotecaDrapesClosed,
      this.bibDrapeLeftBaseX,
      this.bibDrapeRightBaseX,
      this.bibDrapeBaseScaleX,
      smooth
    );
    this.animateDrapeRig(
      this.palace.gabineteDrapes,
      p.gabineteDrapesClosed,
      this.gabDrapeLeftBaseX,
      this.gabDrapeRightBaseX,
      this.gabDrapeBaseScaleX,
      smooth
    );

    if (p.ouroFalsoRejected && !this.ouroRejectedSynced) {
      this.ouroRejectedSynced = true;
      this.setInteractableEnabled(INTERACTABLE_IDS.PROP_OURO_FALSO, false);
    }

    // ---- Milestone 2 animations ----
    // 1. Saguão Relógio de Caixa Alta hands & pendulum compartment
    this.applyRelogioHands(p.relogioStep, smooth);
    const targetRelogioDoor = this.relogioCompartmentClosedRotY + (p.relogioSolved ? -1.5 : 0);
    this.palace.relogioCompartmentPivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.relogioCompartmentPivot.rotation.y,
      targetRelogioDoor,
      smooth
    );

    // 2. Saguão Adega cellar gate swing
    const targetAdegaRot = this.adegaDoorClosedRotY + (p.adegaDoorUnlocked ? -1.55 : 0);
    this.palace.saguaoAdegaDoorPivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.saguaoAdegaDoorPivot.rotation.y,
      targetAdegaRot,
      slowSmooth
    );

    // 3. Saguão Signo-Saimão medallion glow, solstice mist shatter, dawn beam & Portão Nobre gates
    const socketCount =
      (p.wardsSocketed[0] ? 1 : 0) + (p.wardsSocketed[1] ? 1 : 0) + (p.wardsSocketed[2] ? 1 : 0);
    const medMat = this.palace.saguaoSignoMedallion.material;
    if (medMat instanceof THREE.MeshStandardMaterial || medMat instanceof THREE.MeshPhysicalMaterial) {
      const targetGlow = 0.22 + socketCount * 0.48 + (p.portaoUnbarred ? 0.35 : 0);
      medMat.emissiveIntensity = THREE.MathUtils.lerp(medMat.emissiveIntensity, targetGlow, smooth);
    }

    const mistMat = this.palace.saguaoMistBarrier.material;
    if (mistMat instanceof THREE.MeshBasicMaterial || mistMat instanceof THREE.MeshStandardMaterial) {
      const targetMistOp = p.portaoUnbarred ? 0 : 0.42 + Math.sin(this.animClock * 1.8) * 0.06;
      mistMat.opacity = THREE.MathUtils.lerp(mistMat.opacity, targetMistOp, slowSmooth);
      this.palace.saguaoMistBarrier.visible = mistMat.opacity > 0.015;
    } else {
      this.palace.saguaoMistBarrier.visible = !p.portaoUnbarred;
    }

    this.palace.saguaoDawnBeam.visible = p.portaoUnbarred;
    const dawnMat = this.palace.saguaoDawnBeam.material;
    if (dawnMat instanceof THREE.MeshBasicMaterial || dawnMat instanceof THREE.MeshStandardMaterial) {
      const targetDawnOp = p.portaoUnbarred ? (this.portaoOpenedFinal ? 0.42 : 0.26) : 0;
      dawnMat.opacity = THREE.MathUtils.lerp(dawnMat.opacity, targetDawnOp, slowSmooth);
    }

    // Left gate rotates +Y, Right gate rotates -Y outward cleanly into the dawn!
    const gateAngle = this.portaoOpenedFinal ? 1.35 : p.portaoUnbarred ? 0.26 : 0;
    this.palace.saguaoPortaoLeftPivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.saguaoPortaoLeftPivot.rotation.y,
      this.portaoLeftClosedRotY + gateAngle,
      slowSmooth
    );
    this.palace.saguaoPortaoRightPivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.saguaoPortaoRightPivot.rotation.y,
      this.portaoRightClosedRotY - gateAngle,
      slowSmooth
    );

    // 4. Salão de Baile: Erard Piano keys & soundboard lid + window & Tremó mirror drapes
    for (let i = 0; i < this.palace.pianoKeys.length; i++) {
      if (this.pianoKeyTimers[i] > 0) {
        this.pianoKeyTimers[i] = Math.max(0, this.pianoKeyTimers[i] - dt);
      }
      const depressed = this.pianoKeyTimers[i] > 0 ? -0.022 : 0;
      this.palace.pianoKeys[i].position.y = THREE.MathUtils.lerp(
        this.palace.pianoKeys[i].position.y,
        this.pianoKeyBaseY[i] + depressed,
        Math.min(1, dt * 18)
      );
    }

    const targetPianoLid = this.pianoCompartmentClosedRotX + (p.pianoSolved ? -1.2 : 0);
    this.palace.pianoCompartmentPivot.rotation.x = THREE.MathUtils.lerp(
      this.palace.pianoCompartmentPivot.rotation.x,
      targetPianoLid,
      slowSmooth
    );

    this.animateDrapeRig(
      this.palace.salaoWindowDrapes,
      p.salaoWindowDrapesClosed,
      this.salaoDrapeLeftBaseX,
      this.salaoDrapeRightBaseX,
      this.salaoDrapeBaseScaleX,
      smooth
    );

    // Tremó Mirror drapes slide & expand smoothly from gathered (-0.82, scale 0.28) to closed (0, scale 1.0)
    this.animateMirrorDrape(
      this.palace.salaoMirror1Drape,
      this.palace.salaoMirror1Surface,
      p.mirrorsDraped[0],
      this.mirror1DrapeBasePos.x,
      this.mirror1DrapeBaseScaleX,
      smooth
    );
    this.animateMirrorDrape(
      this.palace.salaoMirror2Drape,
      this.palace.salaoMirror2Surface,
      p.mirrorsDraped[1],
      this.mirror2DrapeBasePos.x,
      this.mirror2DrapeBaseScaleX,
      smooth
    );

    // 5. Adega Optical Mirror rotation (step 0 = +pi/4, step 2 = -pi/4 dead-on through cocaPikeZone!)
    const targetMirrorYaw = (1 - p.adegaMirrorStep) * (Math.PI / 4);
    this.palace.adegaOpticalMirrorPivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.adegaOpticalMirrorPivot.rotation.y,
      targetMirrorYaw,
      smooth
    );
    this.palace.adegaMirrorBeam.visible = !p.cocaBanished;
    const beamMat = this.palace.adegaMirrorBeam.material;
    if (beamMat instanceof THREE.MeshBasicMaterial || beamMat instanceof THREE.MeshStandardMaterial) {
      const targetBeamOp = p.adegaMirrorAligned ? 0.36 : 0.14;
      beamMat.opacity = THREE.MathUtils.lerp(beamMat.opacity, targetBeamOp, smooth);
    }

    // Lever pulls around local X (+0.35 -> -0.55)
    const targetLeverRot = p.adegaPikeFired ? -0.55 : this.adegaPikeLeverBaseRotX;
    this.palace.adegaPikeLeverPivot.rotation.x = THREE.MathUtils.lerp(
      this.palace.adegaPikeLeverPivot.rotation.x,
      targetLeverRot,
      smooth
    );

    // Spring-loaded Lança de São Jorge thrusts along local -Z (0 -> -1.9) straight through cocaPikeZone!
    const targetPikeZ = this.adegaPikeBasePos.z + (p.adegaPikeFired ? -1.9 : 0);
    this.palace.adegaPikePivot.position.z = THREE.MathUtils.lerp(
      this.palace.adegaPikePivot.position.z,
      targetPikeZ,
      Math.min(1, dt * 14)
    );

    // 6. Cisterna peaceful water drain after O Desencantamento (-3.28 -> -3.62)
    const targetWaterY = this.palace.cisternaWaterInitialY - (p.mouraAppeased ? 0.34 : 0);
    this.palace.cisternaWaterMesh.position.y = THREE.MathUtils.lerp(
      this.palace.cisternaWaterMesh.position.y,
      targetWaterY,
      Math.min(1, dt * 1.1)
    );

    // 7. Victory transition after opening Portão Nobre
    if (this.victoryCountdown !== null) {
      this.victoryCountdown -= dt;
      if (this.victoryCountdown <= 0) {
        this.victoryCountdown = null;
        gameStore.getState().setScreen('victory');
        eventBus.emit('game:victory');
      }
    }
  }

  handleInteract(id: string): void {
    const store = gameStore.getState();
    const p = store.puzzles;

    // ==================== MILESTONE 1 INTERACTIONS ====================
    if (
      id === INTERACTABLE_IDS.CONTADOR_DRAWER_1 ||
      id === INTERACTABLE_IDS.CONTADOR_DRAWER_2 ||
      id === INTERACTABLE_IDS.CONTADOR_DRAWER_3 ||
      id === INTERACTABLE_IDS.CONTADOR_DRAWER_4
    ) {
      const idx = Number(id.slice(-1)) - 1;
      const nextDrawers: [boolean, boolean, boolean, boolean] = [...p.contadorDrawersOpen] as [
        boolean,
        boolean,
        boolean,
        boolean,
      ];
      nextDrawers[idx] = !nextDrawers[idx];
      eventBus.emit('audio:drawer', { open: nextDrawers[idx] });

      const revealedNow = !p.contadorSegredoRevealed && nextDrawers[1] && nextDrawers[3];
      store.updatePuzzles({
        contadorDrawersOpen: nextDrawers,
        contadorSegredoRevealed: p.contadorSegredoRevealed || revealedNow,
      });

      if (revealedNow) {
        this.setInteractableEnabled(INTERACTABLE_IDS.CONTADOR_SEGREDO, true);
        eventBus.emit('audio:unlock');
        store.pushToast('toast.contador_segredo_exposed', 'clue', 5500);
      }
      return;
    }

    if (id === INTERACTABLE_IDS.CONTADOR_SEGREDO) {
      if (!p.contadorSegredoRevealed) {
        eventBus.emit('audio:locked_rattle');
        return;
      }
      if (!p.contadorSegredoOpen) {
        store.updatePuzzles({ contadorSegredoOpen: true });
        this.palace.contador.chaveGabineteMesh.visible = true;
        this.palace.contador.penteOuroMesh.visible = true;
        this.setInteractableEnabled(INTERACTABLE_IDS.PROP_CHAVE_GABINETE, true);
        this.setInteractableEnabled(INTERACTABLE_IDS.PROP_PENTE_OURO, true);
        this.setInteractableEnabled(INTERACTABLE_IDS.CONTADOR_SEGREDO, false);
        eventBus.emit('audio:drawer', { open: true });
        eventBus.emit('audio:clue_discovered');
        store.pushToast('toast.contador_segredo_opened', 'clue', 6000);
      }
      return;
    }

    if (id === INTERACTABLE_IDS.GABINETE_VITRINE) {
      if (p.vitrineUnlocked) return;
      if (store.hasItem(ITEM_IDS.CHAVE_GABINETE)) {
        store.updatePuzzles({ vitrineUnlocked: true });
        this.setInteractableEnabled(INTERACTABLE_IDS.GABINETE_VITRINE, false);
        this.setInteractableEnabled(INTERACTABLE_IDS.PROP_PAO_VINHO, true);
        eventBus.emit('audio:unlock');
        store.pushToast('toast.vitrine_unlocked', 'clue', 5500);
      } else {
        eventBus.emit('audio:locked_rattle');
        store.pushToast('toast.vitrine_locked', 'info', 4800);
      }
      return;
    }

    if (
      id === INTERACTABLE_IDS.ARMILLARY_RING_0 ||
      id === INTERACTABLE_IDS.ARMILLARY_RING_1 ||
      id === INTERACTABLE_IDS.ARMILLARY_RING_2
    ) {
      if (p.armillarySolved) return;
      const ringIdx = Number(id.slice(-1));
      const nextRings: [number, number, number] = [...p.armillaryRings] as [number, number, number];
      nextRings[ringIdx] = (nextRings[ringIdx] + 1) % 12;

      const aligned = nextRings[ringIdx] === ARMILLARY_TARGET[ringIdx];
      eventBus.emit('audio:armillary_click', { ringIndex: ringIdx, aligned });

      const solved =
        nextRings[0] === ARMILLARY_TARGET[0] &&
        nextRings[1] === ARMILLARY_TARGET[1] &&
        nextRings[2] === ARMILLARY_TARGET[2];

      store.updatePuzzles({
        armillaryRings: nextRings,
        armillarySolved: solved,
      });
      this.refreshArmillaryLabels();

      if (solved) {
        this.palace.armillary.seloCeraMesh.visible = true;
        this.setInteractableEnabled(INTERACTABLE_IDS.PROP_SELO_CERA, true);
        this.setInteractableEnabled(INTERACTABLE_IDS.ARMILLARY_RING_0, false);
        this.setInteractableEnabled(INTERACTABLE_IDS.ARMILLARY_RING_1, false);
        this.setInteractableEnabled(INTERACTABLE_IDS.ARMILLARY_RING_2, false);
        store.unlockCodex('azulejo_clue');
        eventBus.emit('audio:unlock');
        eventBus.emit('audio:clue_discovered');
        store.pushToast('toast.armillary_solved', 'clue', 6500);
      }
      return;
    }

    if (id.startsWith('azulejo_tile_')) {
      if (p.azulejoSolved) return;
      const tileId = Number(id.replace('azulejo_tile_', ''));
      this.trySlideAzulejoTile(tileId);
      return;
    }

    if (id === INTERACTABLE_IDS.SECRET_BOOKCASE) {
      if (!p.secretBookcaseOpen) {
        eventBus.emit('audio:locked_rattle');
        store.pushToast(
          {
            pt: 'A estante oculta ferrolhos de ferro ligados ao Silhar de Azulejos ao lado.',
            en: 'Heavy iron bolts behind this bookcase are linked to the adjacent Azulejo tile panel.',
          },
          'info',
          4800
        );
      }
      return;
    }

    if (id === INTERACTABLE_IDS.BIBLIOTECA_DRAPES) {
      const closed = !p.bibliotecaDrapesClosed;
      store.updatePuzzles({ bibliotecaDrapesClosed: closed });
      eventBus.emit('audio:drapes', { closed });
      store.pushToast(closed ? 'toast.drapes_closed' : 'toast.drapes_opened', 'info', 3600);
      return;
    }

    if (id === INTERACTABLE_IDS.GABINETE_DRAPES) {
      const closed = !p.gabineteDrapesClosed;
      store.updatePuzzles({ gabineteDrapesClosed: closed });
      eventBus.emit('audio:drapes', { closed });
      store.pushToast(closed ? 'toast.drapes_closed' : 'toast.drapes_opened', 'info', 3600);
      return;
    }

    if (id === INTERACTABLE_IDS.BIBLIOTECA_KEYHOLE) {
      if (p.keyholeWaxSealed) {
        store.pushToast('toast.keyhole_sealed', 'ward', 3500);
        return;
      }
      if (store.hasItem(ITEM_IDS.SELO_CERA)) {
        store.updatePuzzles({ keyholeWaxSealed: true });
        store.removeItem(ITEM_IDS.SELO_CERA);
        this.palace.keyholeWaxPlugMesh.visible = true;
        const cfg = this.palace.interactables.get(INTERACTABLE_IDS.BIBLIOTECA_KEYHOLE);
        if (cfg) {
          cfg.dynamicLabel = getBilingual('interact.biblioteca_keyhole_sealed');
        }
        eventBus.emit('audio:wax_seal');
        store.pushToast('toast.keyhole_sealed', 'ward', 5500);
      } else {
        eventBus.emit('audio:locked_rattle');
        store.pushToast('toast.keyhole_needs_wax', 'info', 5200);
      }
      return;
    }

    if (id === INTERACTABLE_IDS.BIBLIOTECA_HEARTH) {
      if (p.migasPlacedOnHearth) {
        if (p.wardIIISpawned && !p.wardIIICollected) {
          this.handleInteract(INTERACTABLE_IDS.PROP_WARD_III);
        }
        return;
      }

      if (store.hasItem(ITEM_IDS.MIGAS)) {
        store.updatePuzzles({ migasPlacedOnHearth: true });
        store.removeItem(ITEM_IDS.MIGAS);
        this.palace.hearthMigasMesh.visible = true;
        eventBus.emit('fradinho:migas_offered');
        store.pushToast('toast.hearth_migas_placed', 'ward', 6000);
      } else if (
        store.hasItem(ITEM_IDS.PIRES_VISTA_ALEGRE) &&
        store.hasItem(ITEM_IDS.PAO_VINHO)
      ) {
        store.pushToast(
          {
            pt: 'Abra o Inventário [I] para combinar o Pires da Vista Alegre com o Pão e Vinho do Porto!',
            en: 'Open Inventory [I] to combine the Vista Alegre Saucer with Breadcrumbs & Port Wine!',
          },
          'clue',
          5600
        );
      } else {
        store.pushToast('toast.hearth_needs_migas', 'info', 5000);
      }
      return;
    }

    // Bridge to Milestone 2: Ward III opens Escada de Serviço -> Saguão (and is KEPT for Signo-Saimão!)
    if (id === INTERACTABLE_IDS.ESCAPE_DOOR) {
      if (p.escapeDoorUnlocked) return;
      if (store.hasItem(ITEM_IDS.WARD_III) || p.wardsSocketed[2]) {
        store.updatePuzzles({ escapeDoorUnlocked: true });
        this.palace.escapeDoorCollider.active = false;
        this.setInteractableEnabled(INTERACTABLE_IDS.ESCAPE_DOOR, false);
        eventBus.emit('audio:unlock');
        eventBus.emit('audio:clue_discovered');
        store.pushToast('toast.escape_opened_saguao', 'ward', 6400);
      } else {
        eventBus.emit('audio:locked_rattle');
        store.pushToast('toast.escape_locked', 'warning', 5200);
      }
      return;
    }

    // ==================== MILESTONE 2 INTERACTIONS ====================

    // --- Saguão: Sino de São Jorge Vestry Niche ---
    if (id === INTERACTABLE_IDS.SAGUAO_SINO_NICHE) {
      if (p.sinoCollected) return;
      store.addItem(ITEM_IDS.SINO_SAO_JORGE);
      store.updatePuzzles({ sinoCollected: true });
      const sinoObj = this.palace.worldProps.get(INTERACTABLE_IDS.SAGUAO_SINO_NICHE);
      if (sinoObj) sinoObj.visible = false;
      this.setInteractableEnabled(INTERACTABLE_IDS.SAGUAO_SINO_NICHE, false);
      eventBus.emit('audio:bell_sao_jorge');
      eventBus.emit('audio:pickup', { isWard: false });
      store.pushToast('toast.sino_collected', 'clue', 6200);
      return;
    }

    // --- Saguão: Relógio de Caixa Alta (Align to 00:00 St. John's Midnight) ---
    if (id === INTERACTABLE_IDS.SAGUAO_RELOGIO) {
      if (p.relogioSolved) {
        eventBus.emit('audio:clock_chime', { midnight: true });
        store.pushToast('toast.relogio_midnight', 'clue', 5200);
        return;
      }
      const nextStep = Math.min(3, p.relogioStep + 1);
      const solved = nextStep >= 3;
      store.updatePuzzles({ relogioStep: nextStep, relogioSolved: solved });
      this.refreshRelogioLabel();

      if (solved) {
        store.unlockCodex('relogio_ritual');
        if (!store.hasItem(ITEM_IDS.SAL_GROSSO)) {
          store.addItem(ITEM_IDS.SAL_GROSSO);
        }
        eventBus.emit('audio:clock_chime', { midnight: true });
        eventBus.emit('audio:clue_discovered');
        store.pushToast('toast.relogio_midnight', 'clue', 6800);
      } else {
        eventBus.emit('audio:clock_chime', { midnight: false });
        store.pushToast('toast.relogio_tick', 'info', 3400);
      }
      return;
    }

    // --- Saguão: Subsolo / Adega Iron Gate ---
    if (id === INTERACTABLE_IDS.SAGUAO_ADEGA_DOOR) {
      if (p.adegaDoorUnlocked) return;
      if (store.hasItem(ITEM_IDS.CHAVE_ADEGA)) {
        store.updatePuzzles({ adegaDoorUnlocked: true });
        this.palace.saguaoAdegaDoorCollider.active = false;
        this.setInteractableEnabled(INTERACTABLE_IDS.SAGUAO_ADEGA_DOOR, false);
        eventBus.emit('audio:unlock');
        store.pushToast('toast.adega_unlocked', 'clue', 6200);
      } else {
        eventBus.emit('audio:locked_rattle');
        store.pushToast('toast.adega_locked', 'info', 5400);
      }
      return;
    }

    // --- Salão de Baile: Erard Grand Piano Keys (Modinha Sequence) ---
    if (id.startsWith('piano_key_')) {
      const keyIdx = Number(id.replace('piano_key_', ''));
      if (Number.isNaN(keyIdx) || keyIdx < 0 || keyIdx >= 5) return;
      this.pianoKeyTimers[keyIdx] = 0.28;

      if (p.pianoSolved) {
        eventBus.emit('audio:piano_note', { noteIndex: keyIdx, solved: false });
        return;
      }

      const expected = MODINHA_SEQUENCE[p.pianoProgress];
      if (keyIdx === expected) {
        const nextProg = p.pianoProgress + 1;
        if (nextProg >= MODINHA_SEQUENCE.length) {
          store.updatePuzzles({ pianoProgress: nextProg, pianoSolved: true });
          store.unlockCodex('modinha_clue');
          this.palace.pianoChaveAdegaMesh.visible = true;
          this.setInteractableEnabled(INTERACTABLE_IDS.PROP_CHAVE_ADEGA, true);
          eventBus.emit('audio:piano_note', { noteIndex: keyIdx, solved: true });
          eventBus.emit('audio:unlock');
          eventBus.emit('audio:clue_discovered');
          store.pushToast('toast.piano_solved', 'clue', 6800);
        } else {
          store.updatePuzzles({ pianoProgress: nextProg });
          eventBus.emit('audio:piano_note', { noteIndex: keyIdx, solved: false });
        }
      } else {
        const restartProg = keyIdx === MODINHA_SEQUENCE[0] ? 1 : 0;
        store.updatePuzzles({ pianoProgress: restartProg });
        eventBus.emit('audio:piano_note', { noteIndex: keyIdx, solved: false });
        if (restartProg === 0) {
          store.pushToast('toast.piano_wrong', 'info', 4600);
        }
      }
      return;
    }

    // --- Salão de Baile: Window & Gilded Tremó Mirror Drapes ---
    if (id === INTERACTABLE_IDS.SALAO_WINDOW_DRAPES) {
      const closed = !p.salaoWindowDrapesClosed;
      store.updatePuzzles({ salaoWindowDrapesClosed: closed });
      eventBus.emit('audio:drapes', { closed });
      store.pushToast(closed ? 'toast.drapes_closed' : 'toast.drapes_opened', 'info', 3600);
      return;
    }

    if (
      id === INTERACTABLE_IDS.SALAO_MIRROR_DRAPE_1 ||
      id === INTERACTABLE_IDS.SALAO_MIRROR_DRAPE_2
    ) {
      const idx = id === INTERACTABLE_IDS.SALAO_MIRROR_DRAPE_1 ? 0 : 1;
      const nextDraped: [boolean, boolean] = [...p.mirrorsDraped] as [boolean, boolean];
      nextDraped[idx] = !nextDraped[idx];
      store.updatePuzzles({ mirrorsDraped: nextDraped });
      eventBus.emit('audio:drapes', { closed: nextDraped[idx] });
      store.pushToast(nextDraped[idx] ? 'toast.mirror_draped' : 'toast.mirror_undraped', 'ward', 4400);
      return;
    }

    if (id === INTERACTABLE_IDS.SALAO_MIRROR_1 || id === INTERACTABLE_IDS.SALAO_MIRROR_2) {
      const idx = id === INTERACTABLE_IDS.SALAO_MIRROR_1 ? 0 : 1;
      if (!p.mirrorsDraped[idx] && !p.mouraAppeased) {
        eventBus.emit('audio:moura_whisper');
        store.triggerMouraFlicker(0.95);
        store.pushToast('toast.mirror_gaze', 'warning', 5200);
      } else {
        store.pushToast('toast.mirror_draped', 'info', 3600);
      }
      return;
    }

    // --- Adega: Optical Mirror & Spring-Loaded Lança de São Jorge (Rito de Monção) ---
    if (id === INTERACTABLE_IDS.ADEGA_OPTICAL_MIRROR) {
      if (p.cocaBanished) return;
      if (p.adegaMirrorAligned) {
        store.pushToast('toast.adega_mirror_aligned', 'clue', 4400);
        return;
      }
      const nextStep = (p.adegaMirrorStep + 1) % 4;
      const aligned = nextStep === 2;
      store.updatePuzzles({ adegaMirrorStep: nextStep, adegaMirrorAligned: aligned });
      eventBus.emit('audio:armillary_click', { ringIndex: 0, aligned });
      if (aligned) {
        eventBus.emit('audio:clue_discovered');
        store.pushToast('toast.adega_mirror_aligned', 'clue', 6000);
      } else {
        store.pushToast('toast.adega_mirror_rotated', 'info', 4200);
      }
      return;
    }

    if (id === INTERACTABLE_IDS.ADEGA_PIKE_LEVER) {
      if (p.cocaBanished) return;
      const cocaStunned = store.coca.state === 'STUNNED_BELL';
      if (p.adegaMirrorAligned && cocaStunned) {
        store.updatePuzzles({
          adegaPikeFired: true,
          cocaBanished: true,
          wardISpawned: true,
        });
        this.palace.adegaWardIMesh.visible = true;
        this.setInteractableEnabled(INTERACTABLE_IDS.PROP_WARD_I, true);
        this.setInteractableEnabled(INTERACTABLE_IDS.ADEGA_PIKE_LEVER, false);
        this.setInteractableEnabled(INTERACTABLE_IDS.ADEGA_OPTICAL_MIRROR, false);
        eventBus.emit('audio:coca_pike_strike');
        eventBus.emit('coca:pike_triggered');
        store.pushToast('toast.coca_banished', 'ward', 7500);
      } else {
        eventBus.emit('audio:locked_rattle');
        store.pushToast('toast.pike_needs_setup', 'warning', 5800);
      }
      return;
    }

    // --- Cisterna: Ouro Falso Trap & Marble Offering Lip (O Desencantamento) ---
    if (id === INTERACTABLE_IDS.CISTERNA_OURO_FALSO) {
      if (p.mouraAppeased) {
        store.pushToast(
          {
            pt: 'Com o desencantamento de Zuleica, o falso ouro desvaneceu-se em simples seixos do rio.',
            en: "With Zuleica's release, the decoy gold has faded into ordinary river pebbles.",
          },
          'info',
          4200
        );
        return;
      }
      eventBus.emit('moura:greed_triggered');
      return;
    }

    if (id === INTERACTABLE_IDS.CISTERNA_OFFERING_LIP) {
      if (p.mouraAppeased) {
        if (p.wardIISpawned && !p.wardIICollected) {
          this.handleInteract(INTERACTABLE_IDS.PROP_WARD_II);
        }
        return;
      }

      const hasPente = store.hasItem(ITEM_IDS.PENTE_OURO);
      const hasAlecrim = store.hasItem(ITEM_IDS.ALECRIM);
      if (hasPente && hasAlecrim) {
        store.removeItem(ITEM_IDS.PENTE_OURO);
        store.removeItem(ITEM_IDS.ALECRIM);
        store.updatePuzzles({
          mouraAppeased: true,
          wardIISpawned: true,
        });
        this.palace.cisternaOfferingPenteMesh.visible = true;
        this.palace.cisternaOfferingAlecrimMesh.visible = true;
        this.palace.cisternaWardIIMesh.visible = true;
        this.setInteractableEnabled(INTERACTABLE_IDS.PROP_WARD_II, true);
        this.setInteractableEnabled(INTERACTABLE_IDS.CISTERNA_OURO_FALSO, false);
        eventBus.emit('audio:water_drain');
        eventBus.emit('audio:clue_discovered');
        eventBus.emit('moura:appeased');
        store.pushToast('toast.moura_appeased', 'ward', 7800);
      } else {
        store.pushToast('toast.cisterna_needs_items', 'clue', 6200);
      }
      return;
    }

    // --- Saguão Finale: 3 Signo-Saimão Ward Pedestals ---
    if (
      id === INTERACTABLE_IDS.SAGUAO_PEDESTAL_1 ||
      id === INTERACTABLE_IDS.SAGUAO_PEDESTAL_2 ||
      id === INTERACTABLE_IDS.SAGUAO_PEDESTAL_3
    ) {
      const idx =
        id === INTERACTABLE_IDS.SAGUAO_PEDESTAL_1
          ? 0
          : id === INTERACTABLE_IDS.SAGUAO_PEDESTAL_2
            ? 1
            : 2;
      if (p.wardsSocketed[idx]) return;

      const requiredWard: ItemId =
        idx === 0 ? ITEM_IDS.WARD_I : idx === 1 ? ITEM_IDS.WARD_II : ITEM_IDS.WARD_III;

      if (store.hasItem(requiredWard)) {
        store.removeItem(requiredWard);
        const nextSocketed: [boolean, boolean, boolean] = [...p.wardsSocketed] as [
          boolean,
          boolean,
          boolean,
        ];
        nextSocketed[idx] = true;
        const count =
          (nextSocketed[0] ? 1 : 0) + (nextSocketed[1] ? 1 : 0) + (nextSocketed[2] ? 1 : 0);
        const allThree = count === 3;

        store.updatePuzzles({
          wardsSocketed: nextSocketed,
          portaoUnbarred: allThree || p.portaoUnbarred,
        });
        this.palace.saguaoWardSockets[idx].visible = true;
        this.setInteractableEnabled(id, false);

        eventBus.emit('audio:ward_socketed', { count });

        if (allThree) {
          this.palace.saguaoPortaoCollider.active = false;
          eventBus.emit('audio:portao_unbar');
          store.pushToast('toast.portao_unbarred', 'ward', 7800);
        } else {
          store.pushToast('toast.ward_socketed', 'ward', 5000);
        }
      } else {
        eventBus.emit('audio:locked_rattle');
        store.pushToast('toast.pedestal_needs_ward', 'info', 4600);
      }
      return;
    }

    // --- Saguão Finale: Portão Nobre Dawn Escape ---
    if (id === INTERACTABLE_IDS.SAGUAO_PORTAO_NOBRE) {
      if (!p.portaoUnbarred) {
        eventBus.emit('audio:locked_rattle');
        store.pushToast('toast.portao_sealed', 'warning', 5400);
        return;
      }
      if (this.portaoOpenedFinal) return;
      this.portaoOpenedFinal = true;
      this.setInteractableEnabled(INTERACTABLE_IDS.SAGUAO_PORTAO_NOBRE, false);
      eventBus.emit('audio:portao_unbar');
      eventBus.emit('audio:victory_chord');
      this.victoryCountdown = 1.45;
      return;
    }

    // --- Pickups & Inspectables ---
    this.handlePropPickup(id);
  }

  handleQuickSlot(itemId: ItemId, playerPos: THREE.Vector3): void {
    const store = gameStore.getState();
    if (!store.hasItem(itemId)) {
      if (itemId === ITEM_IDS.SAL_GROSSO || itemId === ITEM_IDS.SINO_SAO_JORGE) {
        store.pushToast('toast.no_salt_left', 'info', 4000);
      }
      return;
    }

    if (itemId === ITEM_IDS.SAL_GROSSO) {
      eventBus.emit('audio:salt_scatter');
      eventBus.emit('fradinho:salt_thrown', { position: playerPos.clone() });
      return;
    }

    if (itemId === ITEM_IDS.SINO_SAO_JORGE) {
      eventBus.emit('audio:bell_sao_jorge');
      eventBus.emit('coca:bell_rung', { position: playerPos.clone() });
      return;
    }

    if (itemId === ITEM_IDS.SELO_CERA) {
      if (playerPos.distanceTo(this.palace.keyholePosition) <= 3.8) {
        this.handleInteract(INTERACTABLE_IDS.BIBLIOTECA_KEYHOLE);
      } else {
        store.pushToast(
          {
            pt: 'Aproxime-se da Fechadura da Biblioteca para aplicar o Selo de Cera Carmesim.',
            en: 'Stand near the Library Door Keyhole to apply the Crimson Sealing Wax.',
          },
          'info',
          4200
        );
      }
      return;
    }

    if (itemId === ITEM_IDS.MIGAS) {
      if (playerPos.distanceTo(this.palace.hearthPosition) <= 3.8) {
        this.handleInteract(INTERACTABLE_IDS.BIBLIOTECA_HEARTH);
      } else {
        store.pushToast(
          {
            pt: 'Aproxime-se da Lareira da Biblioteca para colocar a Oferenda de Migas.',
            en: 'Approach the Library Hearth to place the Migas Offering.',
          },
          'info',
          4200
        );
      }
      return;
    }

    if (itemId === ITEM_IDS.ALECRIM) {
      const lipCfg = this.palace.interactables.get(INTERACTABLE_IDS.CISTERNA_OFFERING_LIP);
      if (lipCfg) {
        lipCfg.object.getWorldPosition(this.tempVec);
        if (playerPos.distanceTo(this.tempVec) <= 4.4) {
          this.handleInteract(INTERACTABLE_IDS.CISTERNA_OFFERING_LIP);
          return;
        }
      }
      store.pushToast('toast.cisterna_needs_items', 'clue', 5200);
      return;
    }

    if (itemId === ITEM_IDS.WARD_I) {
      if (this.tryUseNearInteractable(INTERACTABLE_IDS.SAGUAO_PEDESTAL_1, playerPos, 4.2)) return;
      store.pushToast(
        {
          pt: 'Encaixe a Marca I (Brinco da Coca) no Pedestal I do Signo-Saimão no Saguão.',
          en: 'Socket Ward I (Earring of A Coca) into Pedestal I of the Signo-Saimão in the Saguão.',
        },
        'ward',
        4600
      );
      return;
    }

    if (itemId === ITEM_IDS.WARD_II) {
      if (this.tryUseNearInteractable(INTERACTABLE_IDS.SAGUAO_PEDESTAL_2, playerPos, 4.2)) return;
      store.pushToast(
        {
          pt: 'Encaixe a Marca II (Chave da Cisterna) no Pedestal II do Signo-Saimão no Saguão.',
          en: 'Socket Ward II (Key of the Cistern) into Pedestal II of the Signo-Saimão in the Saguão.',
        },
        'ward',
        4600
      );
      return;
    }

    if (itemId === ITEM_IDS.WARD_III) {
      if (
        !store.puzzles.escapeDoorUnlocked &&
        this.tryUseNearInteractable(INTERACTABLE_IDS.ESCAPE_DOOR, playerPos, 4.0)
      ) {
        return;
      }
      if (this.tryUseNearInteractable(INTERACTABLE_IDS.SAGUAO_PEDESTAL_3, playerPos, 4.2)) {
        return;
      }
      store.pushToast(
        store.puzzles.escapeDoorUnlocked
          ? {
              pt: 'Encaixe a Marca III no Pedestal III do Signo-Saimão no Saguão!',
              en: 'Socket Ward III into Pedestal III of the Signo-Saimão in the Saguão!',
            }
          : {
              pt: 'Use a Marca III na Porta da Escada de Serviço para aceder ao Saguão!',
              en: 'Use Ward III on the Escada de Serviço door to enter the Grand Saguão!',
            },
        'ward',
        4600
      );
      return;
    }

    if (itemId === ITEM_IDS.SIGNO_SAIMAO) {
      store.openInspection(ITEM_IDS.SIGNO_SAIMAO);
    }
  }

  private tryUseNearInteractable(
    interactableId: string,
    playerPos: THREE.Vector3,
    maxDist: number
  ): boolean {
    const cfg = this.palace.interactables.get(interactableId);
    if (!cfg || !cfg.enabled) return false;
    cfg.object.getWorldPosition(this.tempVec);
    if (playerPos.distanceTo(this.tempVec) <= maxDist) {
      this.handleInteract(interactableId);
      return true;
    }
    return false;
  }

  private handlePropPickup(id: string): void {
    const store = gameStore.getState();
    const p = store.puzzles;

    if (id === INTERACTABLE_IDS.PROP_OURO_FALSO) {
      if (p.ouroFalsoRejected) return;
      store.openInspection(ITEM_IDS.OURO_FALSO);
      return;
    }

    if (id === INTERACTABLE_IDS.PROP_PAO_VINHO && !p.vitrineUnlocked) {
      this.handleInteract(INTERACTABLE_IDS.GABINETE_VITRINE);
      return;
    }

    const pickupMap: Record<
      string,
      { itemId: ItemId; inspectOnPickup?: boolean; isWard?: boolean; codexId?: string }
    > = {
      [INTERACTABLE_IDS.PROP_LETTER_VASCONCELOS]: {
        itemId: ITEM_IDS.LETTER_VASCONCELOS,
        inspectOnPickup: true,
        codexId: 'letter_vasconcelos',
      },
      [INTERACTABLE_IDS.PROP_POCKET_WATCH]: {
        itemId: ITEM_IDS.POCKET_WATCH,
        inspectOnPickup: true,
      },
      [INTERACTABLE_IDS.PROP_DAGUERREOTIPO]: {
        itemId: ITEM_IDS.DAGUERREOTIPO,
        inspectOnPickup: true,
      },
      [INTERACTABLE_IDS.PROP_SAL_GROSSO]: { itemId: ITEM_IDS.SAL_GROSSO },
      [INTERACTABLE_IDS.PROP_PIRES_VISTA_ALEGRE]: { itemId: ITEM_IDS.PIRES_VISTA_ALEGRE },
      [INTERACTABLE_IDS.PROP_PAO_VINHO]: { itemId: ITEM_IDS.PAO_VINHO },
      [INTERACTABLE_IDS.PROP_SIGNO_SAIMAO]: { itemId: ITEM_IDS.SIGNO_SAIMAO },
      [INTERACTABLE_IDS.PROP_CHAVE_GABINETE]: { itemId: ITEM_IDS.CHAVE_GABINETE },
      [INTERACTABLE_IDS.PROP_PENTE_OURO]: { itemId: ITEM_IDS.PENTE_OURO },
      [INTERACTABLE_IDS.PROP_SELO_CERA]: { itemId: ITEM_IDS.SELO_CERA },
      [INTERACTABLE_IDS.PROP_WARD_III]: { itemId: ITEM_IDS.WARD_III, isWard: true },
      // Milestone 2 pickups
      [INTERACTABLE_IDS.PROP_PARTITURA_MODINHA]: {
        itemId: ITEM_IDS.PARTITURA_MODINHA,
        inspectOnPickup: true,
        codexId: 'modinha_clue',
      },
      [INTERACTABLE_IDS.PROP_ALECRIM]: { itemId: ITEM_IDS.ALECRIM },
      [INTERACTABLE_IDS.PROP_CHAVE_ADEGA]: { itemId: ITEM_IDS.CHAVE_ADEGA },
      [INTERACTABLE_IDS.PROP_WARD_I]: { itemId: ITEM_IDS.WARD_I, isWard: true },
      [INTERACTABLE_IDS.PROP_WARD_II]: { itemId: ITEM_IDS.WARD_II, isWard: true },
    };

    const entry = pickupMap[id];
    if (!entry) return;

    store.addItem(entry.itemId);
    if (entry.codexId) {
      store.unlockCodex(entry.codexId);
    }

    const worldProp = this.palace.worldProps.get(id);
    if (worldProp) worldProp.visible = false;

    if (id === INTERACTABLE_IDS.PROP_CHAVE_GABINETE) {
      this.palace.contador.chaveGabineteMesh.visible = false;
    } else if (id === INTERACTABLE_IDS.PROP_PENTE_OURO) {
      this.palace.contador.penteOuroMesh.visible = false;
    } else if (id === INTERACTABLE_IDS.PROP_SELO_CERA) {
      this.palace.armillary.seloCeraMesh.visible = false;
    } else if (id === INTERACTABLE_IDS.PROP_WARD_III) {
      this.palace.hearthWardIIIMesh.visible = false;
      store.updatePuzzles({ wardIIICollected: true });
    } else if (id === INTERACTABLE_IDS.PROP_CHAVE_ADEGA) {
      this.palace.pianoChaveAdegaMesh.visible = false;
    } else if (id === INTERACTABLE_IDS.PROP_WARD_I) {
      this.palace.adegaWardIMesh.visible = false;
      store.updatePuzzles({ wardICollected: true });
    } else if (id === INTERACTABLE_IDS.PROP_WARD_II) {
      this.palace.cisternaWardIIMesh.visible = false;
      store.updatePuzzles({ wardIICollected: true });
    }

    this.setInteractableEnabled(id, false);
    eventBus.emit('audio:pickup', { isWard: entry.isWard });

    const itemName = getBilingual(`item.${entry.itemId.replace('item_', '')}.name`);
    store.pushToast(
      {
        pt: `Recolhido: ${itemName.pt}`,
        en: `Collected: ${itemName.en}`,
      },
      entry.isWard ? 'ward' : 'info',
      4000
    );

    if (entry.inspectOnPickup) {
      store.openInspection(entry.itemId);
    }
  }

  private trySlideAzulejoTile(tileId: number): void {
    const store = gameStore.getState();
    const p = store.puzzles;
    const board = [...p.azulejoBoard];

    const tileSlot = board.indexOf(tileId);
    const emptySlot = board.indexOf(-1);
    if (tileSlot < 0 || emptySlot < 0) return;

    const r1 = Math.floor(tileSlot / 3);
    const c1 = tileSlot % 3;
    const r2 = Math.floor(emptySlot / 3);
    const c2 = emptySlot % 3;

    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) {
      eventBus.emit('audio:locked_rattle');
      return;
    }

    if (this.hintTileId !== null) {
      const prevMesh = this.palace.azulejoBoard.tiles[this.hintTileId];
      if (prevMesh) this.clearTileHintGlow(prevMesh);
      this.hintTileId = null;
    }

    board[emptySlot] = tileId;
    board[tileSlot] = -1;
    const nextMoves = p.azulejoMoves + 1;

    const tileMesh = this.palace.azulejoBoard.tiles[tileId];
    if (tileMesh) {
      this.tileAnims.set(tileId, {
        tileId,
        startPos: tileMesh.position.clone(),
        endPos: this.palace.azulejoBoard.getSlotLocalPosition(emptySlot).clone(),
        elapsed: 0,
      });
    }

    const solved = board.every((v, idx) => (idx === 8 ? v === -1 : v === idx));
    store.updatePuzzles({
      azulejoBoard: board,
      azulejoMoves: nextMoves,
      azulejoSolved: solved,
      secretBookcaseOpen: solved || p.secretBookcaseOpen,
    });

    eventBus.emit('audio:azulejo_slide', { solved });

    if (solved) {
      this.palace.secretBookcaseCollider.active = false;
      this.setInteractableEnabled(INTERACTABLE_IDS.SECRET_BOOKCASE, false);
      for (let i = 0; i < 8; i++) {
        this.setInteractableEnabled(`azulejo_tile_${i}`, false);
        const m = this.palace.azulejoBoard.tiles[i];
        if (m) this.clearTileHintGlow(m);
      }
      eventBus.emit('audio:bookcase_rumble');
      store.pushToast('toast.azulejo_solved', 'clue', 6800);
    } else if (nextMoves >= AZULEJO_HINT_THRESHOLD) {
      if (!this.hintToastShown) {
        this.hintToastShown = true;
        store.pushToast('toast.azulejo_hint', 'clue', 6000);
      }
      this.hintTileId = this.findOptimalNextAzulejoTile(board);
    }
  }

  private findOptimalNextAzulejoTile(startBoard: number[]): number | null {
    const goalKey = '0,1,2,3,4,5,6,7,-1';
    const startKey = startBoard.join(',');
    if (startKey === goalKey) return null;

    const visited = new Set<string>([startKey]);
    const queue: { board: number[]; firstTileMoved: number }[] = [];

    const enqueueNeighbors = (board: number[], firstTileMoved: number | null) => {
      const empty = board.indexOf(-1);
      const er = Math.floor(empty / 3);
      const ec = empty % 3;
      const dirs = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      for (const [dr, dc] of dirs) {
        const nr = er + dr;
        const nc = ec + dc;
        if (nr < 0 || nr > 2 || nc < 0 || nc > 2) continue;
        const nSlot = nr * 3 + nc;
        const movedTile = board[nSlot];
        const next = [...board];
        next[empty] = movedTile;
        next[nSlot] = -1;
        const key = next.join(',');
        if (visited.has(key)) continue;
        visited.add(key);
        const first = firstTileMoved ?? movedTile;
        if (key === goalKey) {
          queue.length = 0;
          return first;
        }
        queue.push({ board: next, firstTileMoved: first });
      }
      return null;
    };

    const immediate = enqueueNeighbors(startBoard, null);
    if (immediate !== null) return immediate;

    let head = 0;
    const MAX_STATES = 3500;
    while (head < queue.length && visited.size < MAX_STATES) {
      const curr = queue[head++];
      const found = enqueueNeighbors(curr.board, curr.firstTileMoved);
      if (found !== null) return found;
    }

    const empty = startBoard.indexOf(-1);
    const er = Math.floor(empty / 3);
    const ec = empty % 3;
    let bestTile: number | null = null;
    let bestScore = -999;
    for (const [dr, dc] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const nr = er + dr;
      const nc = ec + dc;
      if (nr < 0 || nr > 2 || nc < 0 || nc > 2) continue;
      const tile = startBoard[nr * 3 + nc];
      const targetR = Math.floor(tile / 3);
      const targetC = tile % 3;
      const beforeDist = Math.abs(nr - targetR) + Math.abs(nc - targetC);
      const afterDist = Math.abs(er - targetR) + Math.abs(ec - targetC);
      const score = beforeDist - afterDist;
      if (score > bestScore) {
        bestScore = score;
        bestTile = tile;
      }
    }
    return bestTile;
  }

  private clearTileHintGlow(mesh: THREE.Mesh): void {
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (let i = 0; i < mats.length; i++) {
      const mat = mats[i];
      if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    }
  }

  private applyArmillaryRingRotation(ringIndex: number, angle: number): void {
    const ring = this.palace.armillary.rings[ringIndex];
    if (!ring) return;
    ring.rotation.z = -angle;
  }

  private refreshArmillaryLabels(): void {
    const rings = gameStore.getState().puzzles.armillaryRings;
    const ids = [
      INTERACTABLE_IDS.ARMILLARY_RING_0,
      INTERACTABLE_IDS.ARMILLARY_RING_1,
      INTERACTABLE_IDS.ARMILLARY_RING_2,
    ];
    for (let i = 0; i < 3; i++) {
      const cfg = this.palace.interactables.get(ids[i]);
      if (!cfg) continue;
      const base = getBilingual(cfg.labelKey);
      const numeral = ROMAN_HOURS[rings[i] % 12];
      const nextPt = `${base.pt} [${numeral}]`;
      const nextEn = `${base.en} [${numeral}]`;
      if (!cfg.dynamicLabel || cfg.dynamicLabel.pt !== nextPt) {
        cfg.dynamicLabel = { pt: nextPt, en: nextEn };
      }
    }
  }

  private applyRelogioHands(step: number, smooth: number): void {
    // Steps: 0 -> 9:15 (+pi/2), 1 -> 10:30, 2 -> 11:45, 3 -> 12:00 (0 = Midnight!)
    const minuteAngles = [Math.PI * 0.5, Math.PI * 0.33, Math.PI * 0.16, 0];
    const hourAngles = [Math.PI * 0.5, Math.PI / 3, Math.PI / 6, 0];
    const idx = THREE.MathUtils.clamp(step, 0, 3);
    this.palace.relogioMinuteHand.rotation.z = THREE.MathUtils.lerp(
      this.palace.relogioMinuteHand.rotation.z,
      minuteAngles[idx],
      smooth
    );
    this.palace.relogioHourHand.rotation.z = THREE.MathUtils.lerp(
      this.palace.relogioHourHand.rotation.z,
      hourAngles[idx],
      smooth
    );
  }

  private refreshRelogioLabel(): void {
    const step = gameStore.getState().puzzles.relogioStep;
    const cfg = this.palace.interactables.get(INTERACTABLE_IDS.SAGUAO_RELOGIO);
    if (!cfg) return;
    const base = getBilingual(cfg.labelKey);
    const stamp = RELOGIO_LABELS[THREE.MathUtils.clamp(step, 0, 3)];
    cfg.dynamicLabel = {
      pt: `${base.pt} [${stamp}]`,
      en: `${base.en} [${stamp}]`,
    };
  }

  private animateMirrorDrape(
    drapeObj: THREE.Object3D,
    mirrorSurface: THREE.Mesh,
    draped: boolean,
    basePosX: number,
    baseScaleX: number,
    smooth: number
  ): void {
    // Gathered open at (position.x = -0.82, scale.x = 0.28) -> Draped closed at (position.x = 0, scale.x = 1.0)
    const targetPosX = draped ? 0 : basePosX;
    const targetScaleX = draped ? 1.0 : baseScaleX;
    drapeObj.position.x = THREE.MathUtils.lerp(drapeObj.position.x, targetPosX, smooth);
    drapeObj.scale.x = THREE.MathUtils.lerp(drapeObj.scale.x, targetScaleX, smooth);

    const surfMat = mirrorSurface.material;
    if (surfMat instanceof THREE.MeshStandardMaterial || surfMat instanceof THREE.MeshPhysicalMaterial) {
      const targetEmissive = draped ? 0.02 : 0.28 + Math.sin(this.animClock * 2.4) * 0.08;
      surfMat.emissiveIntensity = THREE.MathUtils.lerp(surfMat.emissiveIntensity, targetEmissive, smooth);
    }
  }

  private animateDrapeRig(
    rig: PalaceRefs['bibliotecaDrapes'],
    closed: boolean,
    leftBaseX: number,
    rightBaseX: number,
    baseScaleX: number,
    smooth: number
  ): void {
    const midX = (leftBaseX + rightBaseX) * 0.5;
    const leftTargetX = closed ? THREE.MathUtils.lerp(leftBaseX, midX, 0.48) : leftBaseX;
    const rightTargetX = closed ? THREE.MathUtils.lerp(rightBaseX, midX, 0.48) : rightBaseX;
    const targetScaleX = closed ? baseScaleX * 1.92 : baseScaleX;

    rig.leftPanel.position.x = THREE.MathUtils.lerp(rig.leftPanel.position.x, leftTargetX, smooth);
    rig.rightPanel.position.x = THREE.MathUtils.lerp(
      rig.rightPanel.position.x,
      rightTargetX,
      smooth
    );
    rig.leftPanel.scale.x = THREE.MathUtils.lerp(rig.leftPanel.scale.x, targetScaleX, smooth);
    rig.rightPanel.scale.x = THREE.MathUtils.lerp(rig.rightPanel.scale.x, targetScaleX, smooth);

    const shaftMat = rig.moonlightShaft.material;
    if (shaftMat instanceof THREE.MeshBasicMaterial || shaftMat instanceof THREE.MeshStandardMaterial) {
      const targetOpacity = closed ? 0.0 : 0.14;
      shaftMat.opacity = THREE.MathUtils.lerp(shaftMat.opacity, targetOpacity, smooth);
      rig.moonlightShaft.visible = shaftMat.opacity > 0.008;
    } else {
      rig.moonlightShaft.visible = !closed;
    }
  }

  private setInteractableEnabled(id: string, enabled: boolean): void {
    const cfg = this.palace.interactables.get(id);
    if (cfg) {
      cfg.enabled = enabled;
    }
  }
}
