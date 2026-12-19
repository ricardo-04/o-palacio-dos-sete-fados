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
const AZULEJO_SLIDE_DURATION = 0.2; // 200ms ease-out
const AZULEJO_HINT_THRESHOLD = 25;

interface TileSlideAnim {
  tileId: number;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  elapsed: number;
}

export class PuzzleController {
  private palace: PalaceRefs;

  // Baseline transforms captured from PalaceBuilder so reset() is exact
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

  // Smooth animation states
  private ringAngles: [number, number, number] = [0, 0, 0];
  private tileAnims = new Map<number, TileSlideAnim>();
  private hintTileId: number | null = null;
  private hintClock = 0;
  private hintToastShown = false;
  private victoryCountdown: number | null = null;
  private ouroRejectedSynced = false;

  // Scratch vectors
  private readonly tempVec = new THREE.Vector3();

  constructor(palace: PalaceRefs) {
    this.palace = palace;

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

    this.reset();
  }

  reset(): void {
    this.tileAnims.clear();
    this.hintTileId = null;
    this.hintClock = 0;
    this.hintToastShown = false;
    this.victoryCountdown = null;
    this.ouroRejectedSynced = false;

    const p = gameStore.getState().puzzles;

    // 1. Contador initial closed state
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

    // 2. Vitrine closed
    this.palace.vitrineDoorPivot.rotation.y = this.vitrineClosedRotY;
    this.setInteractableEnabled(INTERACTABLE_IDS.GABINETE_VITRINE, true);

    // 3. Armillary initial ring steps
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

    // 4. Azulejo board initial positions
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

    // 5. Architectural mechanisms
    this.palace.secretBookcasePivot.rotation.y = this.bookcaseClosedRotY;
    this.palace.secretBookcaseCollider.active = true;
    this.setInteractableEnabled(INTERACTABLE_IDS.SECRET_BOOKCASE, true);

    this.palace.escapeDoorPivot.rotation.y = this.escapeDoorClosedRotY;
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

    // 6. Drapes open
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

    // 7. Restore world pickups
    const standardPickups: string[] = [
      INTERACTABLE_IDS.PROP_LETTER_VASCONCELOS,
      INTERACTABLE_IDS.PROP_POCKET_WATCH,
      INTERACTABLE_IDS.PROP_DAGUERREOTIPO,
      INTERACTABLE_IDS.PROP_SAL_GROSSO,
      INTERACTABLE_IDS.PROP_PIRES_VISTA_ALEGRE,
      INTERACTABLE_IDS.PROP_SIGNO_SAIMAO,
      INTERACTABLE_IDS.PROP_OURO_FALSO,
    ];
    for (const id of standardPickups) {
      const propObj = this.palace.worldProps.get(id);
      if (propObj) propObj.visible = true;
      this.setInteractableEnabled(id, true);
    }

    // Pão & Vinho sits visible inside the locked vitrine, enabled only when vitrine unlocks
    const paoVinhoObj = this.palace.worldProps.get(INTERACTABLE_IDS.PROP_PAO_VINHO);
    if (paoVinhoObj) paoVinhoObj.visible = true;
    this.setInteractableEnabled(INTERACTABLE_IDS.PROP_PAO_VINHO, p.vitrineUnlocked);
  }

  update(dt: number): void {
    const state = gameStore.getState();
    const p = state.puzzles;
    const smooth = Math.min(1, dt * 7.5);
    const slowSmooth = Math.min(1, dt * 2.8);

    // 1. Contador drawer animations
    for (let i = 0; i < 4; i++) {
      const targetZ = this.palace.contador.drawerClosedZ[i] + (p.contadorDrawersOpen[i] ? 0.34 : 0);
      this.palace.contador.drawers[i].position.z = THREE.MathUtils.lerp(
        this.palace.contador.drawers[i].position.z,
        targetZ,
        smooth
      );
    }

    // Contador segredo pilaster pop-out & secret tray slide
    const targetPilasterZ =
      this.segredoPilasterBaseZ + (p.contadorSegredoOpen ? 0.14 : p.contadorSegredoRevealed ? 0.055 : 0);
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

    // 2. Vitrine door swing
    const targetVitrineRot = this.vitrineClosedRotY + (p.vitrineUnlocked ? -1.72 : 0);
    this.palace.vitrineDoorPivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.vitrineDoorPivot.rotation.y,
      targetVitrineRot,
      smooth
    );

    // 3. Armillary concentric rings (handles both player clicks and Fradinho mischief!)
    for (let i = 0; i < 3; i++) {
      const targetAngle = p.armillaryRings[i] * (Math.PI / 6);
      // Shortest-path angular lerp around 2*PI so wrapping 11 -> 0 rotates smoothly forward
      let diff = targetAngle - this.ringAngles[i];
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.ringAngles[i] += diff * Math.min(1, dt * 9);
      this.applyArmillaryRingRotation(i, this.ringAngles[i]);
    }
    this.refreshArmillaryLabels();

    // Armillary base compartment slides forward along +Z to reveal Selo de Cera
    const targetBaseZ = this.armillaryBaseZ + (p.armillarySolved ? 0.28 : 0);
    this.palace.armillary.baseCompartment.position.z = THREE.MathUtils.lerp(
      this.palace.armillary.baseCompartment.position.z,
      targetBaseZ,
      smooth
    );

    // 4. Azulejo tile 200ms ease-out slide animations
    if (this.tileAnims.size > 0) {
      const finished: number[] = [];
      this.tileAnims.forEach((anim, tileId) => {
        anim.elapsed += dt;
        const rawT = Math.min(1, anim.elapsed / AZULEJO_SLIDE_DURATION);
        const eased = 1 - Math.pow(1 - rawT, 3); // cubic ease-out
        const tileMesh = this.palace.azulejoBoard.tiles[tileId];
        if (tileMesh) {
          tileMesh.position.lerpVectors(anim.startPos, anim.endPos, eased);
        }
        if (rawT >= 1) {
          finished.push(tileId);
        }
      });
      for (const id of finished) {
        this.tileAnims.delete(id);
      }
    }

    // Gentle hint glow on optimal next tile after 25 moves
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

    // 5. Secret Bookcase heavy pivot opening
    const targetBookcaseRot = this.bookcaseClosedRotY + (p.secretBookcaseOpen ? -1.62 : 0);
    this.palace.secretBookcasePivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.secretBookcasePivot.rotation.y,
      targetBookcaseRot,
      slowSmooth
    );

    // 6. Escape Door swing (inward into corridor so it opens visibly clear of south wall) & Victory transition
    const targetEscapeRot = this.escapeDoorClosedRotY + (p.escapeDoorUnlocked ? 1.45 : 0);
    this.palace.escapeDoorPivot.rotation.y = THREE.MathUtils.lerp(
      this.palace.escapeDoorPivot.rotation.y,
      targetEscapeRot,
      slowSmooth
    );

    if (this.victoryCountdown !== null) {
      this.victoryCountdown -= dt;
      if (this.victoryCountdown <= 0) {
        this.victoryCountdown = null;
        gameStore.getState().setScreen('victory');
        eventBus.emit('game:victory');
      }
    }

    // 7. Velvet drapes smooth draw & moonlight shaft fade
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

    // 8. Sync Ouro Falso safe rejection from InspectionRig
    if (p.ouroFalsoRejected && !this.ouroRejectedSynced) {
      this.ouroRejectedSynced = true;
      this.setInteractableEnabled(INTERACTABLE_IDS.PROP_OURO_FALSO, false);
    }
  }

  handleInteract(id: string): void {
    const store = gameStore.getState();
    const p = store.puzzles;

    // --- 1. Indo-Portuguese Contador ---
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

    // --- 2. Gabinete Vitrine ---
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

    // --- 3. Brass Esfera Armilar ---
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

    // --- 4. Sliding 3x3 Azulejo Dado Mosaic ---
    if (id.startsWith('azulejo_tile_')) {
      if (p.azulejoSolved) return;
      const tileId = Number(id.replace('azulejo_tile_', ''));
      this.trySlideAzulejoTile(tileId);
      return;
    }

    // --- 5. Secret Bookcase ---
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

    // --- 6. Velvet Cortinados Drapes ---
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

    // --- 7. Biblioteca Keyhole Wax-Sealing ---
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

    // --- 8. Biblioteca Hearth & Migas Offering ---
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

    // --- 9. Escape Door (Escada de Serviço) ---
    if (id === INTERACTABLE_IDS.ESCAPE_DOOR) {
      if (p.escapeDoorUnlocked) return;
      if (store.hasItem(ITEM_IDS.WARD_III)) {
        store.updatePuzzles({ escapeDoorUnlocked: true });
        this.setInteractableEnabled(INTERACTABLE_IDS.ESCAPE_DOOR, false);
        eventBus.emit('audio:unlock');
        eventBus.emit('audio:victory_chord');
        this.victoryCountdown = 0.95;
      } else {
        eventBus.emit('audio:locked_rattle');
        store.pushToast('toast.escape_locked', 'warning', 5200);
      }
      return;
    }

    // --- 10. Pickups & Inspectables ---
    this.handlePropPickup(id);
  }

  handleQuickSlot(itemId: ItemId, playerPos: THREE.Vector3): void {
    const store = gameStore.getState();
    if (!store.hasItem(itemId)) {
      if (itemId === ITEM_IDS.SAL_GROSSO) {
        store.pushToast('toast.no_salt_left', 'info', 4000);
      }
      return;
    }

    if (itemId === ITEM_IDS.SAL_GROSSO) {
      eventBus.emit('audio:salt_scatter');
      eventBus.emit('fradinho:salt_thrown', { position: playerPos.clone() });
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

    if (itemId === ITEM_IDS.WARD_III) {
      const doorCfg = this.palace.interactables.get(INTERACTABLE_IDS.ESCAPE_DOOR);
      if (doorCfg) {
        doorCfg.object.getWorldPosition(this.tempVec);
        if (playerPos.distanceTo(this.tempVec) <= 3.8) {
          this.handleInteract(INTERACTABLE_IDS.ESCAPE_DOOR);
          return;
        }
      }
      store.pushToast(
        {
          pt: 'Use a Marca III na Porta da Escada de Serviço atrás da Estante Secreta!',
          en: 'Use Ward III on the Escada de Serviço exit door behind the Secret Bookcase!',
        },
        'ward',
        4500
      );
      return;
    }

    if (itemId === ITEM_IDS.SIGNO_SAIMAO) {
      store.openInspection(ITEM_IDS.SIGNO_SAIMAO);
    }
  }

  private handlePropPickup(id: string): void {
    const store = gameStore.getState();
    const p = store.puzzles;

    if (id === INTERACTABLE_IDS.PROP_OURO_FALSO) {
      if (p.ouroFalsoRejected) return;
      // Open 3D inspection first so player can rotate underside to safely reject trap;
      // closing without inspecting underside fires the Moura whisper + flicker!
      store.openInspection(ITEM_IDS.OURO_FALSO);
      return;
    }

    if (id === INTERACTABLE_IDS.PROP_PAO_VINHO && !p.vitrineUnlocked) {
      // Redirect to vitrine unlock check if player clicks through glass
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
    };

    const entry = pickupMap[id];
    if (!entry) return;

    store.addItem(entry.itemId);
    if (entry.codexId) {
      store.unlockCodex(entry.codexId);
    }

    // Hide world mesh & disable interactable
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
      3800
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

    // Clear previous hint glow if any
    if (this.hintTileId !== null) {
      const prevMesh = this.palace.azulejoBoard.tiles[this.hintTileId];
      if (prevMesh) this.clearTileHintGlow(prevMesh);
      this.hintTileId = null;
    }

    // Swap in board state
    board[emptySlot] = tileId;
    board[tileSlot] = -1;
    const nextMoves = p.azulejoMoves + 1;

    // Start 200ms smooth slide animation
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

    // Fallback: pick any adjacent tile that moves closer to its target slot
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
    // Each concentric ring lies in its tilted holder's XY plane with 12 degree studs around Z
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
