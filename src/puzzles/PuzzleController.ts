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

  // Milestone 1 baseline transforms captured from PalaceBuilder so reset()/syncFromState() are exact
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

  // Milestone 3 baseline transforms
  private capelaDoorClosedRotY: number;
  private capelaReliquaryClosedRotX: number;
  private capelaBellRopeBaseY: number;
  private aposentosDoorClosedRotY: number;
  private aposDrapeLeftBaseX: number;
  private aposDrapeRightBaseX: number;
  private aposDrapeBaseScaleX: number;

  // Smooth animation states
  private ringAngles: [number, number, number] = [0, 0, 0];
  private tileAnims = new Map<number, TileSlideAnim>();
  private hintTileId: number | null = null;
  private hintClock = 0;
  private hintToastShown = false;
  private victoryCountdown: number | null = null;
  private ouroRejectedSynced = false;
  private pianoKeyTimers: number[] = [0, 0, 0, 0, 0];
  private bellRopePullTimer = 0;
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

    // Milestone 3 baselines
    this.capelaDoorClosedRotY = palace.capelaDoorPivot.rotation.y;
    this.capelaReliquaryClosedRotX = palace.capelaReliquaryLidPivot.rotation.x;
    this.capelaBellRopeBaseY = palace.capelaBellRopePivot.position.y;
    this.aposentosDoorClosedRotY = palace.aposentosDoorPivot.rotation.y;

    this.aposDrapeLeftBaseX = palace.aposentosDrapes.leftPanel.position.x;
    this.aposDrapeRightBaseX = palace.aposentosDrapes.rightPanel.position.x;
    this.aposDrapeBaseScaleX = palace.aposentosDrapes.leftPanel.scale.x || 1;

    this.syncFromState();
  }

  reset(): void {
    this.syncFromState();
  }

  /**
   * Snaps every world door, collider, pickup, puzzle rig, water level, flame, and Ward socket
   * cleanly to the current Zustand gameStore state (works for both fresh New Game & localStorage Save Hydration!).
   */
  syncFromState(): void {
    this.tileAnims.clear();
    this.hintTileId = null;
    this.hintClock = 0;
    this.hintToastShown = false;
    this.victoryCountdown = null;
    this.pianoKeyTimers = [0, 0, 0, 0, 0];
    this.bellRopePullTimer = 0;
    this.portaoOpenedFinal = false;

    const state = gameStore.getState();
    const p = state.puzzles;
    const inv = new Set(state.inventory);
    const codex = new Set(state.codexUnlocked);
    this.ouroRejectedSynced = p.ouroFalsoRejected;

    // ---- Milestone 1 sync ----
    for (let i = 0; i < 4; i++) {
      this.palace.contador.drawers[i].position.z =
        this.palace.contador.drawerClosedZ[i] + (p.contadorDrawersOpen[i] ? 0.34 : 0);
    }
    this.palace.contador.segredoPilaster.position.x =
      this.segredoPilasterBaseX + (p.contadorSegredoOpen ? 0.05 : 0);
    this.palace.contador.segredoPilaster.position.z =
      this.segredoPilasterBaseZ +
      (p.contadorSegredoOpen ? 0.14 : p.contadorSegredoRevealed ? 0.055 : 0);
    this.palace.contador.segredoTray.position.z =
      this.palace.contador.trayClosedZ + (p.contadorSegredoOpen ? 0.38 : 0);

    const showChaveGab =
      p.contadorSegredoOpen && !inv.has(ITEM_IDS.CHAVE_GABINETE) && !p.vitrineUnlocked;
    const showPente =
      p.contadorSegredoOpen && !inv.has(ITEM_IDS.PENTE_OURO) && !p.mouraAppeased;
    this.palace.contador.chaveGabineteMesh.visible = showChaveGab;
    this.palace.contador.penteOuroMesh.visible = showPente;
    this.setInteractableEnabled(
      INTERACTABLE_IDS.CONTADOR_SEGREDO,
      p.contadorSegredoRevealed && !p.contadorSegredoOpen
    );
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_CHAVE_GABINETE, showChaveGab);
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_PENTE_OURO, showPente);

    this.palace.vitrineDoorPivot.rotation.y = this.vitrineClosedRotY + (p.vitrineUnlocked ? -1.72 : 0);
    this.setInteractableEnabled(INTERACTABLE_IDS.GABINETE_VITRINE, !p.vitrineUnlocked);

    for (let i = 0; i < 3; i++) {
      const angle = p.armillaryRings[i] * (Math.PI / 6);
      this.ringAngles[i] = angle;
      this.applyArmillaryRingRotation(i, angle);
    }
    this.palace.armillary.baseCompartment.position.z =
      this.armillaryBaseZ + (p.armillarySolved ? 0.28 : 0);
    const showSelo = p.armillarySolved && !inv.has(ITEM_IDS.SELO_CERA) && !p.keyholeWaxSealed;
    this.palace.armillary.seloCeraMesh.visible = showSelo;
    this.setInteractableEnabled(INTERACTABLE_IDS.ARMILLARY_RING_0, !p.armillarySolved);
    this.setInteractableEnabled(INTERACTABLE_IDS.ARMILLARY_RING_1, !p.armillarySolved);
    this.setInteractableEnabled(INTERACTABLE_IDS.ARMILLARY_RING_2, !p.armillarySolved);
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_SELO_CERA, showSelo);
    this.refreshArmillaryLabels();

    const board = p.azulejoBoard.length === 9 ? p.azulejoBoard : INITIAL_AZULEJO_BOARD;
    for (let slot = 0; slot < 9; slot++) {
      const tileId = board[slot];
      if (tileId >= 0 && tileId < this.palace.azulejoBoard.tiles.length) {
        const tileMesh = this.palace.azulejoBoard.tiles[tileId];
        tileMesh.position.copy(this.palace.azulejoBoard.getSlotLocalPosition(slot));
        this.clearTileHintGlow(tileMesh);
        this.setInteractableEnabled(`azulejo_tile_${tileId}`, !p.azulejoSolved);
      }
    }

    this.palace.secretBookcasePivot.rotation.y =
      this.bookcaseClosedRotY + (p.secretBookcaseOpen ? -1.62 : 0);
    this.palace.secretBookcaseCollider.active = !p.secretBookcaseOpen;
    this.setInteractableEnabled(INTERACTABLE_IDS.SECRET_BOOKCASE, !p.secretBookcaseOpen);

    this.palace.escapeDoorPivot.rotation.y =
      this.escapeDoorClosedRotY + (p.escapeDoorUnlocked ? 1.65 : 0);
    this.palace.escapeDoorCollider.active = !p.escapeDoorUnlocked;
    this.setInteractableEnabled(INTERACTABLE_IDS.ESCAPE_DOOR, !p.escapeDoorUnlocked);

    this.palace.keyholeWaxPlugMesh.visible = p.keyholeWaxSealed;
    const keyholeCfg = this.palace.interactables.get(INTERACTABLE_IDS.BIBLIOTECA_KEYHOLE);
    if (keyholeCfg) {
      keyholeCfg.enabled = true;
      keyholeCfg.dynamicLabel = p.keyholeWaxSealed
        ? getBilingual('interact.biblioteca_keyhole_sealed')
        : undefined;
    }

    this.palace.hearthMigasMesh.visible = p.migasPlacedOnHearth;
    const showWardIII = p.wardIIISpawned && !p.wardIIICollected && !p.wardsSocketed[2];
    this.palace.hearthWardIIIMesh.visible = showWardIII;
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_WARD_III, showWardIII);

    this.animateDrapeRig(
      this.palace.bibliotecaDrapes,
      p.bibliotecaDrapesClosed,
      this.bibDrapeLeftBaseX,
      this.bibDrapeRightBaseX,
      this.bibDrapeBaseScaleX,
      1.0
    );
    this.animateDrapeRig(
      this.palace.gabineteDrapes,
      p.gabineteDrapesClosed,
      this.gabDrapeLeftBaseX,
      this.gabDrapeRightBaseX,
      this.gabDrapeBaseScaleX,
      1.0
    );

    // ---- Milestone 2 sync ----
    this.palace.saguaoAdegaDoorPivot.rotation.y =
      this.adegaDoorClosedRotY + (p.adegaDoorUnlocked ? -1.55 : 0);
    this.palace.saguaoAdegaDoorCollider.active = !p.adegaDoorUnlocked;
    this.setInteractableEnabled(INTERACTABLE_IDS.SAGUAO_ADEGA_DOOR, !p.adegaDoorUnlocked);

    const gateAngle = p.portaoUnbarred ? 0.26 : 0;
    this.palace.saguaoPortaoLeftPivot.rotation.y = this.portaoLeftClosedRotY + gateAngle;
    this.palace.saguaoPortaoRightPivot.rotation.y = this.portaoRightClosedRotY - gateAngle;
    this.palace.saguaoPortaoCollider.active = !p.portaoUnbarred;
    this.palace.saguaoMistBarrier.visible = !p.portaoUnbarred;
    this.palace.saguaoDawnBeam.visible = p.portaoUnbarred;
    this.setInteractableEnabled(INTERACTABLE_IDS.SAGUAO_PORTAO_NOBRE, true);

    const pedestalIds = [
      INTERACTABLE_IDS.SAGUAO_PEDESTAL_1,
      INTERACTABLE_IDS.SAGUAO_PEDESTAL_2,
      INTERACTABLE_IDS.SAGUAO_PEDESTAL_3,
      INTERACTABLE_IDS.SAGUAO_PEDESTAL_4,
      INTERACTABLE_IDS.SAGUAO_PEDESTAL_5,
    ];
    for (let i = 0; i < 5; i++) {
      const socketed = Boolean(p.wardsSocketed[i]);
      if (this.palace.saguaoWardSockets[i]) {
        this.palace.saguaoWardSockets[i].visible = socketed;
      }
      this.setInteractableEnabled(pedestalIds[i], !socketed);
    }

    this.palace.relogioCompartmentPivot.rotation.y =
      this.relogioCompartmentClosedRotY + (p.relogioSolved ? -1.5 : 0);
    this.applyRelogioHands(p.relogioStep, 1.0);
    this.setInteractableEnabled(INTERACTABLE_IDS.SAGUAO_RELOGIO, true);
    this.refreshRelogioLabel();

    const showSino = !p.sinoCollected && !inv.has(ITEM_IDS.SINO_SAO_JORGE);
    const sinoProp = this.palace.worldProps.get(INTERACTABLE_IDS.SAGUAO_SINO_NICHE);
    if (sinoProp) sinoProp.visible = showSino;
    this.setInteractableEnabled(INTERACTABLE_IDS.SAGUAO_SINO_NICHE, showSino);

    this.palace.pianoCompartmentPivot.rotation.x =
      this.pianoCompartmentClosedRotX + (p.pianoSolved ? -1.2 : 0);
    const showChaveAdega =
      p.pianoSolved && !inv.has(ITEM_IDS.CHAVE_ADEGA) && !p.adegaDoorUnlocked;
    this.palace.pianoChaveAdegaMesh.visible = showChaveAdega;
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_CHAVE_ADEGA, showChaveAdega);
    for (let i = 0; i < this.palace.pianoKeys.length; i++) {
      this.palace.pianoKeys[i].position.y = this.pianoKeyBaseY[i];
      this.setInteractableEnabled(`piano_key_${i}`, true);
    }

    this.animateDrapeRig(
      this.palace.salaoWindowDrapes,
      p.salaoWindowDrapesClosed,
      this.salaoDrapeLeftBaseX,
      this.salaoDrapeRightBaseX,
      this.salaoDrapeBaseScaleX,
      1.0
    );
    this.animateMirrorDrape(
      this.palace.salaoMirror1Drape,
      this.palace.salaoMirror1Surface,
      p.mirrorsDraped[0],
      this.mirror1DrapeBasePos.x,
      this.mirror1DrapeBaseScaleX,
      1.0
    );
    this.animateMirrorDrape(
      this.palace.salaoMirror2Drape,
      this.palace.salaoMirror2Surface,
      p.mirrorsDraped[1],
      this.mirror2DrapeBasePos.x,
      this.mirror2DrapeBaseScaleX,
      1.0
    );
    this.setInteractableEnabled(INTERACTABLE_IDS.SALAO_MIRROR_1, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.SALAO_MIRROR_2, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.SALAO_MIRROR_DRAPE_1, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.SALAO_MIRROR_DRAPE_2, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.SALAO_WINDOW_DRAPES, true);

    this.palace.adegaOpticalMirrorPivot.rotation.y = (1 - p.adegaMirrorStep) * (Math.PI / 4);
    this.palace.adegaMirrorBeam.visible = !p.cocaBanished;
    this.palace.adegaPikePivot.position.set(
      this.adegaPikeBasePos.x,
      this.adegaPikeBasePos.y,
      this.adegaPikeBasePos.z + (p.adegaPikeFired ? -1.9 : 0)
    );
    this.palace.adegaPikeLeverPivot.rotation.x = p.adegaPikeFired
      ? -0.55
      : this.adegaPikeLeverBaseRotX;
    const showWardI = p.wardISpawned && !p.wardICollected && !p.wardsSocketed[0];
    this.palace.adegaWardIMesh.visible = showWardI;
    this.setInteractableEnabled(INTERACTABLE_IDS.ADEGA_OPTICAL_MIRROR, !p.cocaBanished);
    this.setInteractableEnabled(INTERACTABLE_IDS.ADEGA_PIKE_LEVER, !p.cocaBanished);
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_WARD_I, showWardI);

    this.palace.cisternaWaterMesh.position.y =
      this.palace.cisternaWaterInitialY - (p.mouraAppeased ? 0.34 : 0);
    this.palace.cisternaOfferingPenteMesh.visible = p.mouraAppeased;
    this.palace.cisternaOfferingAlecrimMesh.visible = p.mouraAppeased;
    const showWardII = p.wardIISpawned && !p.wardIICollected && !p.wardsSocketed[1];
    this.palace.cisternaWardIIMesh.visible = showWardII;
    this.setInteractableEnabled(INTERACTABLE_IDS.CISTERNA_OFFERING_LIP, true);
    this.setInteractableEnabled(INTERACTABLE_IDS.CISTERNA_OURO_FALSO, !p.mouraAppeased);
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_WARD_II, showWardII);

    // ---- Milestone 3 sync ----
    // Capela & Cripta
    this.palace.capelaDoorPivot.rotation.y =
      this.capelaDoorClosedRotY + (p.capelaDoorOpen ? -1.55 : 0);
    this.palace.capelaDoorCollider.active = !p.capelaDoorOpen;
    this.setInteractableEnabled(INTERACTABLE_IDS.CAPELA_DOOR, !p.capelaDoorOpen);

    this.palace.capelaBrazierFlameMesh.visible = p.capelaBrazierLit;
    this.palace.capelaBrazierLight.intensity = p.capelaBrazierLit ? 2.4 : 0;
    this.setInteractableEnabled(INTERACTABLE_IDS.CAPELA_BRAZIER, !p.capelaBrazierLit);

    this.palace.capelaBellRopePivot.position.y = this.capelaBellRopeBaseY;
    this.setInteractableEnabled(INTERACTABLE_IDS.CAPELA_BELL_ROPE, !p.procissaoAbsolved);

    this.palace.capelaReliquaryLidPivot.rotation.x =
      this.capelaReliquaryClosedRotX + (p.procissaoAbsolved ? -1.35 : 0);
    const showWardV = p.wardVSpawned && !p.wardVCollected && !p.wardsSocketed[4];
    this.palace.capelaWardVMesh.visible = showWardV;
    this.setInteractableEnabled(INTERACTABLE_IDS.CAPELA_RELIQUARY, !p.wardVCollected);
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_WARD_V, showWardV);

    // Aposentos & Torreão
    this.palace.aposentosDoorPivot.rotation.y =
      this.aposentosDoorClosedRotY + (p.aposentosDoorOpen ? -1.55 : 0);
    this.palace.aposentosDoorCollider.active = !p.aposentosDoorOpen;
    this.setInteractableEnabled(INTERACTABLE_IDS.APOSENTOS_DOOR, !p.aposentosDoorOpen);

    this.animateDrapeRig(
      this.palace.aposentosDrapes,
      p.aposentosDrapesClosed,
      this.aposDrapeLeftBaseX,
      this.aposDrapeRightBaseX,
      this.aposDrapeBaseScaleX,
      1.0
    );
    this.setInteractableEnabled(INTERACTABLE_IDS.APOSENTOS_DRAPES, true);

    this.palace.aposentosHearthFireMesh.visible = true;
    this.palace.aposentosHearthLight.intensity = p.lobisomemResolved ? 2.3 : 1.5;
    this.setInteractableEnabled(INTERACTABLE_IDS.APOSENTOS_HEARTH, true);

    const showWardIV = p.wardIVSpawned && !p.wardIVCollected && !p.wardsSocketed[3];
    this.palace.aposentosWardIVMesh.visible = showWardIV;
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_WARD_IV, showWardIV);

    this.palace.torreaoGoldenBeam.visible = p.masterArmillaryAligned;
    this.setInteractableEnabled(INTERACTABLE_IDS.TORREAO_MASTER_ARMILLARY, true);

    // Standard world pickups visibility & enable state
    const pickupVisibility: Record<string, boolean> = {
      [INTERACTABLE_IDS.PROP_LETTER_VASCONCELOS]: !inv.has(ITEM_IDS.LETTER_VASCONCELOS) && !codex.has('letter_vasconcelos'),
      [INTERACTABLE_IDS.PROP_POCKET_WATCH]: !inv.has(ITEM_IDS.POCKET_WATCH) && !p.pocketWatchOpened,
      [INTERACTABLE_IDS.PROP_DAGUERREOTIPO]: !inv.has(ITEM_IDS.DAGUERREOTIPO) && !p.daguerreotipoDecoded,
      [INTERACTABLE_IDS.PROP_SAL_GROSSO]: !inv.has(ITEM_IDS.SAL_GROSSO),
      [INTERACTABLE_IDS.PROP_PIRES_VISTA_ALEGRE]:
        !inv.has(ITEM_IDS.PIRES_VISTA_ALEGRE) && !inv.has(ITEM_IDS.MIGAS) && !p.migasPlacedOnHearth,
      [INTERACTABLE_IDS.PROP_SIGNO_SAIMAO]: !inv.has(ITEM_IDS.SIGNO_SAIMAO),
      [INTERACTABLE_IDS.PROP_OURO_FALSO]: !p.ouroFalsoRejected,
      [INTERACTABLE_IDS.PROP_PARTITURA_MODINHA]:
        !inv.has(ITEM_IDS.PARTITURA_MODINHA) && !p.pianoSolved,
      [INTERACTABLE_IDS.PROP_ALECRIM]:
        !inv.has(ITEM_IDS.ALECRIM) && !(p.mouraAppeased && (p.capelaBrazierLit || inv.has(ITEM_IDS.FEIXE_PURIFICACAO))),
      [INTERACTABLE_IDS.CRIPTA_CONFESSION]: !inv.has(ITEM_IDS.CONFISSAO_BALTAZAR) && !codex.has('confissao_baltazar'),
      [INTERACTABLE_IDS.CRIPTA_INCENSO]:
        !inv.has(ITEM_IDS.INCENSO_CAPELA) && !inv.has(ITEM_IDS.FEIXE_PURIFICACAO) && !p.capelaBrazierLit,
      [INTERACTABLE_IDS.APOSENTOS_DIARY]: !inv.has(ITEM_IDS.DIARIO_AFONSO) && !codex.has('diario_afonso'),
      [INTERACTABLE_IDS.APOSENTOS_LANCET]: !inv.has(ITEM_IDS.LANCETA_PRATA) && !p.lobisomemResolved,
      [INTERACTABLE_IDS.TORREAO_CASACA]:
        !inv.has(ITEM_IDS.CASACA_VELUDO) && !inv.has(ITEM_IDS.CASACA_INVERTIDA) && !p.casacaInverted && !p.lobisomemResolved,
    };

    for (const [propId, shouldShow] of Object.entries(pickupVisibility)) {
      const propObj = this.palace.worldProps.get(propId);
      if (propObj) propObj.visible = shouldShow;
      this.setInteractableEnabled(propId, shouldShow);
    }

    const showPaoVinho =
      !inv.has(ITEM_IDS.PAO_VINHO) && !inv.has(ITEM_IDS.MIGAS) && !p.migasPlacedOnHearth;
    const paoVinhoObj = this.palace.worldProps.get(INTERACTABLE_IDS.PROP_PAO_VINHO);
    if (paoVinhoObj) paoVinhoObj.visible = showPaoVinho;
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_PAO_VINHO, showPaoVinho && p.vitrineUnlocked);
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
    this.applyRelogioHands(p.relogioStep, smooth);
    const targetRelogioDoor = this.relogioCompartmentClosedRotY + (p.relogioSolved ? -1.5 : 0);
    this.palace.relogioCompartmentPivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.relogioCompartmentPivot.rotation.y,
      targetRelogioDoor,
      smooth
    );

    const targetAdegaRot = this.adegaDoorClosedRotY + (p.adegaDoorUnlocked ? -1.55 : 0);
    this.palace.saguaoAdegaDoorPivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.saguaoAdegaDoorPivot.rotation.y,
      targetAdegaRot,
      slowSmooth
    );

    const socketCount = p.wardsSocketed.filter(Boolean).length;
    const medMat = this.palace.saguaoSignoMedallion.material;
    if (medMat instanceof THREE.MeshStandardMaterial || medMat instanceof THREE.MeshPhysicalMaterial) {
      const targetGlow = 0.22 + socketCount * 0.34 + (p.portaoUnbarred ? 0.45 : 0);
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

    const targetLeverRot = p.adegaPikeFired ? -0.55 : this.adegaPikeLeverBaseRotX;
    this.palace.adegaPikeLeverPivot.rotation.x = THREE.MathUtils.lerp(
      this.palace.adegaPikeLeverPivot.rotation.x,
      targetLeverRot,
      smooth
    );

    const targetPikeZ = this.adegaPikeBasePos.z + (p.adegaPikeFired ? -1.9 : 0);
    this.palace.adegaPikePivot.position.z = THREE.MathUtils.lerp(
      this.palace.adegaPikePivot.position.z,
      targetPikeZ,
      Math.min(1, dt * 14)
    );

    const targetWaterY = this.palace.cisternaWaterInitialY - (p.mouraAppeased ? 0.34 : 0);
    this.palace.cisternaWaterMesh.position.y = THREE.MathUtils.lerp(
      this.palace.cisternaWaterMesh.position.y,
      targetWaterY,
      Math.min(1, dt * 1.1)
    );

    // ---- Milestone 3 animations ----
    const targetCapelaDoor = this.capelaDoorClosedRotY + (p.capelaDoorOpen ? -1.55 : 0);
    this.palace.capelaDoorPivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.capelaDoorPivot.rotation.y,
      targetCapelaDoor,
      slowSmooth
    );

    // Capela brazier flame pulse
    this.palace.capelaBrazierFlameMesh.visible = p.capelaBrazierLit;
    if (p.capelaBrazierLit) {
      const reduced = state.settings.reducedFlicker;
      const fPulse = reduced ? 1.0 : 0.92 + Math.sin(this.animClock * 9.5) * 0.14;
      this.palace.capelaBrazierFlameMesh.scale.set(fPulse, 0.9 + Math.cos(this.animClock * 8) * 0.18, fPulse);
      this.palace.capelaBrazierLight.intensity = reduced
        ? 2.2
        : 2.1 + Math.sin(this.animClock * 11) * 0.35;
    } else {
      this.palace.capelaBrazierLight.intensity = 0;
    }

    // Capela bell rope pull bounce
    if (this.bellRopePullTimer > 0) {
      this.bellRopePullTimer = Math.max(0, this.bellRopePullTimer - dt);
    }
    const ropeOffset = this.bellRopePullTimer > 0 ? -0.22 : 0;
    this.palace.capelaBellRopePivot.position.y = THREE.MathUtils.lerp(
      this.palace.capelaBellRopePivot.position.y,
      this.capelaBellRopeBaseY + ropeOffset,
      Math.min(1, dt * 14)
    );

    // Capela Reliquary lid swing
    const targetReliqLid = this.capelaReliquaryClosedRotX + (p.procissaoAbsolved ? -1.35 : 0);
    this.palace.capelaReliquaryLidPivot.rotation.x = THREE.MathUtils.lerp(
      this.palace.capelaReliquaryLidPivot.rotation.x,
      targetReliqLid,
      slowSmooth
    );

    // Aposentos (Sala Verde) door & drapes
    const targetAposDoor = this.aposentosDoorClosedRotY + (p.aposentosDoorOpen ? -1.55 : 0);
    this.palace.aposentosDoorPivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.aposentosDoorPivot.rotation.y,
      targetAposDoor,
      slowSmooth
    );

    this.animateDrapeRig(
      this.palace.aposentosDrapes,
      p.aposentosDrapesClosed,
      this.aposDrapeLeftBaseX,
      this.aposDrapeRightBaseX,
      this.aposDrapeBaseScaleX,
      smooth
    );

    // Torreão Master Armillary Sphere slow celestial rotation & golden solstice beam
    const armSpeed = p.masterArmillaryAligned ? 0.95 : 0.18;
    const rings = this.palace.torreaoMasterArmillaryRings;
    if (rings[0]) rings[0].rotation.y += dt * armSpeed;
    if (rings[1]) rings[1].rotation.x += dt * armSpeed * 0.72;
    if (rings[2]) rings[2].rotation.z += dt * armSpeed * 0.55;
    this.palace.torreaoGoldenBeam.visible = p.masterArmillaryAligned;

    // Victory transition after opening Portão Nobre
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
      // Allow burning Dom Afonso's inverted Casaca here too!
      if (store.hasItem(ITEM_IDS.CASACA_INVERTIDA) && !p.lobisomemResolved) {
        this.burnInvertedCasaca();
        return;
      }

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
        // Anti-soft-lock safeguard: preserve Rosemary if player still needs it for Capela Feixe!
        if (p.capelaBrazierLit || store.hasItem(ITEM_IDS.FEIXE_PURIFICACAO)) {
          store.removeItem(ITEM_IDS.ALECRIM);
        }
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

    // ==================== MILESTONE 3 INTERACTIONS ====================

    // --- Capela Privada Door, Brazier, Bell Rope & Reliquary ---
    if (id === INTERACTABLE_IDS.CAPELA_DOOR) {
      if (p.capelaDoorOpen) return;
      store.updatePuzzles({ capelaDoorOpen: true });
      this.palace.capelaDoorCollider.active = false;
      this.setInteractableEnabled(INTERACTABLE_IDS.CAPELA_DOOR, false);
      eventBus.emit('audio:unlock');
      return;
    }

    if (id === INTERACTABLE_IDS.CAPELA_BRAZIER) {
      if (p.capelaBrazierLit) return;
      if (store.hasItem(ITEM_IDS.FEIXE_PURIFICACAO)) {
        store.removeItem(ITEM_IDS.FEIXE_PURIFICACAO);
        store.updatePuzzles({ capelaBrazierLit: true });
        this.palace.capelaBrazierFlameMesh.visible = true;
        this.setInteractableEnabled(INTERACTABLE_IDS.CAPELA_BRAZIER, false);
        eventBus.emit('audio:hearth_burn');
        eventBus.emit('audio:clue_discovered');
        store.pushToast('toast.capela_brazier_lit', 'ward', 6400);
      } else if (store.hasItem(ITEM_IDS.ALECRIM) && store.hasItem(ITEM_IDS.INCENSO_CAPELA)) {
        store.pushToast(
          {
            pt: 'Abra o Inventário [I] e combine o Alecrim Fresco com o Incenso da Cripta para criar o Feixe de Purificação!',
            en: 'Open Inventory [I] and combine Fresh Rosemary with Crypt Incense to craft the Purification Bundle!',
          },
          'clue',
          5600
        );
      } else {
        eventBus.emit('audio:locked_rattle');
        store.pushToast('toast.capela_brazier_needs_feixe', 'info', 5600);
      }
      return;
    }

    if (id === INTERACTABLE_IDS.CAPELA_BELL_ROPE) {
      this.bellRopePullTimer = 0.35;
      if (p.procissaoAbsolved) {
        eventBus.emit('audio:chapel_bell', { toll: 3 });
        return;
      }
      if (!p.capelaBrazierLit) {
        eventBus.emit('audio:chapel_bell', { toll: 1 });
        store.pushToast('toast.capela_bell_needs_brazier', 'warning', 5400);
        return;
      }
      const nextTolls = Math.min(3, p.capelaBellTolls + 1);
      const absolved = nextTolls >= 3;
      store.updatePuzzles({
        capelaBellTolls: nextTolls,
        procissaoAbsolved: absolved,
        wardVSpawned: absolved || p.wardVSpawned,
      });
      eventBus.emit('audio:chapel_bell', { toll: nextTolls });
      eventBus.emit('procissao:bell_tolled', { toll: nextTolls });

      if (absolved) {
        this.palace.capelaWardVMesh.visible = true;
        this.setInteractableEnabled(INTERACTABLE_IDS.PROP_WARD_V, true);
        this.setInteractableEnabled(INTERACTABLE_IDS.CAPELA_BELL_ROPE, false);
        eventBus.emit('audio:unlock');
        store.pushToast('toast.procissao_absolved', 'ward', 7800);
      } else {
        store.pushToast(
          {
            pt: `${getBilingual('toast.capela_bell_toll').pt} (${nextTolls}/3)`,
            en: `${getBilingual('toast.capela_bell_toll').en} (${nextTolls}/3)`,
          },
          'clue',
          4200
        );
      }
      return;
    }

    if (id === INTERACTABLE_IDS.CAPELA_RELIQUARY) {
      if (p.procissaoAbsolved) {
        if (p.wardVSpawned && !p.wardVCollected) {
          this.handleInteract(INTERACTABLE_IDS.PROP_WARD_V);
        }
        return;
      }
      eventBus.emit('audio:locked_rattle');
      store.pushToast('toast.capela_brazier_needs_feixe', 'info', 5200);
      return;
    }

    // --- Aposentos (Sala Verde) Door, Drapes & Hearth ---
    if (id === INTERACTABLE_IDS.APOSENTOS_DOOR) {
      if (p.aposentosDoorOpen) return;
      store.updatePuzzles({ aposentosDoorOpen: true });
      this.palace.aposentosDoorCollider.active = false;
      this.setInteractableEnabled(INTERACTABLE_IDS.APOSENTOS_DOOR, false);
      eventBus.emit('audio:unlock');
      return;
    }

    if (id === INTERACTABLE_IDS.APOSENTOS_DRAPES) {
      const closed = !p.aposentosDrapesClosed;
      store.updatePuzzles({ aposentosDrapesClosed: closed });
      eventBus.emit('audio:drapes', { closed });
      store.pushToast(closed ? 'toast.drapes_closed' : 'toast.drapes_opened', 'info', 3600);
      return;
    }

    if (id === INTERACTABLE_IDS.APOSENTOS_HEARTH) {
      if (p.lobisomemResolved) {
        if (p.wardIVSpawned && !p.wardIVCollected) {
          this.handleInteract(INTERACTABLE_IDS.PROP_WARD_IV);
        }
        return;
      }
      if (store.hasItem(ITEM_IDS.CASACA_INVERTIDA)) {
        this.burnInvertedCasaca();
      } else if (store.hasItem(ITEM_IDS.CASACA_VELUDO)) {
        store.pushToast(
          {
            pt: 'Abra o Inventário [I], inspecione a Casaca de Veludo em 3D e clique no ponto luminoso para a virar do avesso!',
            en: 'Open Inventory [I], inspect the Velvet Coat in 3D, and click the glowing hotspot to turn it inside-out!',
          },
          'clue',
          5800
        );
      } else {
        store.pushToast('toast.aposentos_hearth_needs_casaca', 'info', 5400);
      }
      return;
    }

    // --- Torreão Master Brass Armillary Sphere ---
    if (id === INTERACTABLE_IDS.TORREAO_MASTER_ARMILLARY) {
      if (p.masterArmillaryAligned) {
        eventBus.emit('audio:armillary_beam');
        store.pushToast('toast.master_armillary_aligned', 'clue', 5200);
        return;
      }
      // Allow aligning if player carries Ward IV OR already socketed Ward IV in the Saguão!
      if (store.hasItem(ITEM_IDS.WARD_IV) || p.wardsSocketed[3]) {
        store.updatePuzzles({ masterArmillaryAligned: true });
        this.palace.torreaoGoldenBeam.visible = true;
        eventBus.emit('audio:armillary_beam');
        eventBus.emit('audio:clue_discovered');
        const unbarredNow = this.checkAndUnbarPortao();
        if (!unbarredNow) {
          store.pushToast('toast.master_armillary_aligned', 'ward', 6800);
        }
      } else {
        eventBus.emit('audio:locked_rattle');
        store.pushToast('toast.master_armillary_needs_ward4', 'warning', 5600);
      }
      return;
    }

    // --- Saguão Finale: 5 Signo-Saimão Ward Pedestals (I..V) ---
    if (
      id === INTERACTABLE_IDS.SAGUAO_PEDESTAL_1 ||
      id === INTERACTABLE_IDS.SAGUAO_PEDESTAL_2 ||
      id === INTERACTABLE_IDS.SAGUAO_PEDESTAL_3 ||
      id === INTERACTABLE_IDS.SAGUAO_PEDESTAL_4 ||
      id === INTERACTABLE_IDS.SAGUAO_PEDESTAL_5
    ) {
      const idx = Number(id.slice(-1)) - 1;
      if (idx < 0 || idx > 4 || p.wardsSocketed[idx]) return;

      const wardMap: ItemId[] = [
        ITEM_IDS.WARD_I,
        ITEM_IDS.WARD_II,
        ITEM_IDS.WARD_III,
        ITEM_IDS.WARD_IV,
        ITEM_IDS.WARD_V,
      ];
      const requiredWard = wardMap[idx];

      if (store.hasItem(requiredWard)) {
        store.removeItem(requiredWard);
        const nextSocketed = [...p.wardsSocketed] as [
          boolean,
          boolean,
          boolean,
          boolean,
          boolean,
        ];
        nextSocketed[idx] = true;
        const count = nextSocketed.filter(Boolean).length;

        store.updatePuzzles({ wardsSocketed: nextSocketed });
        if (this.palace.saguaoWardSockets[idx]) {
          this.palace.saguaoWardSockets[idx].visible = true;
        }
        this.setInteractableEnabled(id, false);
        eventBus.emit('audio:ward_socketed', { count });

        const unbarredNow = this.checkAndUnbarPortao();
        if (!unbarredNow) {
          if (count === 5 && !gameStore.getState().puzzles.masterArmillaryAligned) {
            store.pushToast(
              {
                pt: 'Todas as 5 Marcas encaixadas! Suba ao Torreão para alinhar a Esfera Armilar Mestre e disparar o feixe do solstício!',
                en: 'All 5 Wards socketed! Ascend to the Torreão to align the Master Armillary Sphere and fire the solstice beam!',
              },
              'ward',
              7200
            );
          } else {
            store.pushToast('toast.ward_socketed', 'ward', 5000);
          }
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

  private burnInvertedCasaca(): void {
    const store = gameStore.getState();
    store.removeItem(ITEM_IDS.CASACA_INVERTIDA);
    eventBus.emit('audio:hearth_burn');
    eventBus.emit('lobisomem:casaca_burned');
  }

  private checkAndUnbarPortao(): boolean {
    const store = gameStore.getState();
    const p = store.puzzles;
    if (p.portaoUnbarred) return false;

    const allFiveSocketed = p.wardsSocketed.every(Boolean);
    if (allFiveSocketed && p.masterArmillaryAligned) {
      store.updatePuzzles({ portaoUnbarred: true });
      this.palace.saguaoPortaoCollider.active = false;
      eventBus.emit('audio:portao_unbar');
      store.pushToast('toast.portao_unbarred', 'ward', 8000);
      return true;
    }
    return false;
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

    if (itemId === ITEM_IDS.LANCETA_PRATA) {
      eventBus.emit('lobisomem:lancet_used', { position: playerPos.clone() });
      return;
    }

    if (itemId === ITEM_IDS.SIGNO_SAIMAO) {
      if (
        !store.puzzles.procissaoAbsolved &&
        (store.currentRoom === 'capela' ||
          store.currentRoom === 'cripta' ||
          store.currentRoom === 'saguao')
      ) {
        eventBus.emit('audio:ward_socketed', { count: 1 });
        eventBus.emit('procissao:amulet_raised', { position: playerPos.clone() });
        store.pushToast('toast.amulet_ward_active', 'ward', 5200);
      } else {
        store.openInspection(ITEM_IDS.SIGNO_SAIMAO);
      }
      return;
    }

    if (itemId === ITEM_IDS.FEIXE_PURIFICACAO) {
      if (this.tryUseNearInteractable(INTERACTABLE_IDS.CAPELA_BRAZIER, playerPos, 4.4)) return;
      store.pushToast('toast.capela_brazier_needs_feixe', 'clue', 4800);
      return;
    }

    if (itemId === ITEM_IDS.CASACA_INVERTIDA) {
      if (this.tryUseNearInteractable(INTERACTABLE_IDS.APOSENTOS_HEARTH, playerPos, 4.4)) return;
      if (playerPos.distanceTo(this.palace.hearthPosition) <= 4.0) {
        this.burnInvertedCasaca();
        return;
      }
      store.pushToast('toast.casaca_inverted', 'clue', 4800);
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
      if (this.tryUseNearInteractable(INTERACTABLE_IDS.CISTERNA_OFFERING_LIP, playerPos, 4.4)) {
        return;
      }
      store.pushToast('toast.cisterna_needs_items', 'clue', 5200);
      return;
    }

    if (itemId === ITEM_IDS.WARD_I) {
      this.tryUseNearInteractable(INTERACTABLE_IDS.SAGUAO_PEDESTAL_1, playerPos, 4.2);
      return;
    }
    if (itemId === ITEM_IDS.WARD_II) {
      this.tryUseNearInteractable(INTERACTABLE_IDS.SAGUAO_PEDESTAL_2, playerPos, 4.2);
      return;
    }
    if (itemId === ITEM_IDS.WARD_III) {
      if (
        !store.puzzles.escapeDoorUnlocked &&
        this.tryUseNearInteractable(INTERACTABLE_IDS.ESCAPE_DOOR, playerPos, 4.0)
      ) {
        return;
      }
      this.tryUseNearInteractable(INTERACTABLE_IDS.SAGUAO_PEDESTAL_3, playerPos, 4.2);
      return;
    }
    if (itemId === ITEM_IDS.WARD_IV) {
      if (this.tryUseNearInteractable(INTERACTABLE_IDS.TORREAO_MASTER_ARMILLARY, playerPos, 4.5)) {
        return;
      }
      this.tryUseNearInteractable(INTERACTABLE_IDS.SAGUAO_PEDESTAL_4, playerPos, 4.2);
      return;
    }
    if (itemId === ITEM_IDS.WARD_V) {
      this.tryUseNearInteractable(INTERACTABLE_IDS.SAGUAO_PEDESTAL_5, playerPos, 4.2);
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
      // Milestone 1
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
      // Milestone 2
      [INTERACTABLE_IDS.PROP_PARTITURA_MODINHA]: {
        itemId: ITEM_IDS.PARTITURA_MODINHA,
        inspectOnPickup: true,
        codexId: 'modinha_clue',
      },
      [INTERACTABLE_IDS.PROP_ALECRIM]: { itemId: ITEM_IDS.ALECRIM },
      [INTERACTABLE_IDS.PROP_CHAVE_ADEGA]: { itemId: ITEM_IDS.CHAVE_ADEGA },
      [INTERACTABLE_IDS.PROP_WARD_I]: { itemId: ITEM_IDS.WARD_I, isWard: true },
      [INTERACTABLE_IDS.PROP_WARD_II]: { itemId: ITEM_IDS.WARD_II, isWard: true },
      // Milestone 3
      [INTERACTABLE_IDS.CRIPTA_CONFESSION]: {
        itemId: ITEM_IDS.CONFISSAO_BALTAZAR,
        inspectOnPickup: true,
        codexId: 'confissao_baltazar',
      },
      [INTERACTABLE_IDS.CRIPTA_INCENSO]: { itemId: ITEM_IDS.INCENSO_CAPELA },
      [INTERACTABLE_IDS.APOSENTOS_DIARY]: {
        itemId: ITEM_IDS.DIARIO_AFONSO,
        inspectOnPickup: true,
        codexId: 'diario_afonso',
      },
      [INTERACTABLE_IDS.APOSENTOS_LANCET]: { itemId: ITEM_IDS.LANCETA_PRATA },
      [INTERACTABLE_IDS.TORREAO_CASACA]: {
        itemId: ITEM_IDS.CASACA_VELUDO,
        inspectOnPickup: true,
      },
      [INTERACTABLE_IDS.PROP_WARD_IV]: { itemId: ITEM_IDS.WARD_IV, isWard: true },
      [INTERACTABLE_IDS.PROP_WARD_V]: { itemId: ITEM_IDS.WARD_V, isWard: true },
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
    } else if (id === INTERACTABLE_IDS.PROP_WARD_IV) {
      this.palace.aposentosWardIVMesh.visible = false;
      store.updatePuzzles({ wardIVCollected: true });
    } else if (id === INTERACTABLE_IDS.PROP_WARD_V) {
      this.palace.capelaWardVMesh.visible = false;
      store.updatePuzzles({ wardVCollected: true });
      this.setInteractableEnabled(INTERACTABLE_IDS.CAPELA_RELIQUARY, false);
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
