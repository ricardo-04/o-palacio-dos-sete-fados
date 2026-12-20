import * as THREE from 'three';
import {
  LAYER_COLLIDER,
  LAYER_DEFAULT,
  LAYER_INTERACTABLE,
  type ItemId,
  type PalaceRefs,
} from '../types';
import { gameStore } from '../state/gameStore';
import { eventBus } from './EventBus';
import { InputManager } from './InputManager';
import { SaveSystem } from './SaveSystem';
import { createPalaceTextures, type PalaceTextures } from '../world/ProceduralTextures';
import { buildPalace } from '../world/PalaceBuilder';
import { LightingManager } from '../world/LightingManager';
import { PlayerController } from '../world/PlayerController';
import { InteractionSystem } from '../interaction/InteractionSystem';
import { InspectionRig } from '../interaction/InspectionRig';
import { PuzzleController } from '../puzzles/PuzzleController';
import { FradinhoEntity } from '../entities/FradinhoEntity';
import { CocaEntity } from '../entities/CocaEntity';
import { MouraEntity } from '../entities/MouraEntity';
import { LobisomemEntity } from '../entities/LobisomemEntity';
import { ProcissaoEntity } from '../entities/ProcissaoEntity';
import { ProceduralAudio } from '../audio/ProceduralAudio';
import { UIManager } from '../ui/UIManager';

export class Engine {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private textures: PalaceTextures;
  private palace: PalaceRefs;
  private saveSystem: SaveSystem;
  private input: InputManager;
  private lighting: LightingManager;
  private player: PlayerController;
  private interaction: InteractionSystem;
  private inspectionRig: InspectionRig;
  private puzzles: PuzzleController;
  private fradinho: FradinhoEntity;
  private coca: CocaEntity;
  private moura: MouraEntity;
  private lobisomem: LobisomemEntity;
  private procissao: ProcissaoEntity;
  private audio: ProceduralAudio;
  private ui: UIManager;

  private rafId = 0;
  private lastFrameMs = 0;
  private elapsedSeconds = 0;
  private readonly forwardScratch = new THREE.Vector3();
  private unsubscribers: (() => void)[] = [];

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    // 1. WebGL2 Renderer with ACES Filmic tone mapping & soft shadows
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 2. Scene & First-Person Camera (added to scene so attached lantern light & viewmodel render)
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      62,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.08,
      85
    );
    this.camera.layers.enable(LAYER_DEFAULT);
    this.camera.layers.enable(LAYER_COLLIDER);
    this.camera.layers.enable(LAYER_INTERACTABLE);
    this.scene.add(this.camera);

    // 3. Build Procedural Textures, Complete 11-Space 4-Tier Palace & Lighting
    this.textures = createPalaceTextures();
    this.palace = buildPalace(this.scene, this.textures);
    this.lighting = new LightingManager(this.scene, this.camera, this.palace);

    // 4. Local Auto-Save, Input & First-Person Player Controller (with smooth floorZones & room detection)
    this.saveSystem = new SaveSystem();
    this.input = new InputManager(canvas);
    this.player = new PlayerController(
      this.camera,
      this.input,
      this.palace.colliders,
      this.palace.floorZones,
      this.palace.roomBounds,
      this.palace.playerSpawn,
      this.palace.playerSpawnYaw
    );
    this.player.attachLanternViewmodel(this.palace.lanternViewmodel);

    // 5. Interaction, 3D Inspection, Puzzle Spine & All 5 Portuguese Folklore Antagonists
    this.interaction = new InteractionSystem(
      this.camera,
      this.scene,
      this.input,
      this.palace
    );
    this.inspectionRig = new InspectionRig(canvas, this.textures);
    this.puzzles = new PuzzleController(this.palace);
    this.fradinho = new FradinhoEntity(this.scene, this.palace);
    this.coca = new CocaEntity(this.scene, this.palace);
    this.moura = new MouraEntity(this.scene, this.palace);
    this.lobisomem = new LobisomemEntity(this.scene, this.palace);
    this.procissao = new ProcissaoEntity(this.scene, this.palace);

    // 6. Hydrate any existing non-won localStorage run & sync world geometry/entities cleanly
    const hydrated = this.saveSystem.hydrateStoreOnBoot();
    if (hydrated) {
      this.player.teleportTo(
        new THREE.Vector3(hydrated.player.x, hydrated.player.y, hydrated.player.z),
        hydrated.player.yaw
      );
      this.syncAllWorldFromState();
    }

    // 7. Procedural Web Audio & Bilingual Dark-Romanticism UI (with Esc -> Pause -> Home + Auto-Save)
    this.audio = new ProceduralAudio();
    this.ui = new UIManager(uiRoot, {
      onPlay: () => {
        this.audio.start();
        this.saveSystem.clearSave();
        gameStore.getState().startNewGame();
        this.saveSystem.scheduleAutoSave(this.player.position, this.player.yaw, true, false);
        this.input.requestPointerLock();
      },
      onResume: () => {
        this.audio.start();
        gameStore.getState().resumeFromTitle();
        this.input.requestPointerLock();
      },
      onReturnHome: () => {
        this.inspectionRig.close();
        this.input.exitPointerLock(true);
        this.input.clearKeys();
        this.saveSystem.saveGame(this.player.position, this.player.yaw, false);
        gameStore.getState().returnToTitle();
      },
      onRestart: () => {
        this.audio.start();
        this.saveSystem.clearSave();
        gameStore.getState().startNewGame();
        this.saveSystem.scheduleAutoSave(this.player.position, this.player.yaw, true, false);
        this.input.requestPointerLock();
      },
      onQuickSlot: (slotIndex) => this.handleQuickSlotIndex(slotIndex),
    });

    this.input.setCallbacks({
      onInteract: () => this.interaction.triggerCurrentInteraction(),
      onQuickSlot: (slotIndex) => this.handleQuickSlotIndex(slotIndex),
    });

    this.wireEvents();
    this.wireAutoSave();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('beforeunload', this.handleBeforeUnload);
  }

  private syncAllWorldFromState(): void {
    this.puzzles.syncFromState();
    this.fradinho.syncFromState();
    this.coca.syncFromState();
    this.moura.syncFromState();
    this.lobisomem.syncFromState();
    this.procissao.syncFromState();
  }

  private wireEvents(): void {
    this.unsubscribers.push(
      eventBus.on('inspect:open', ({ itemId }) => {
        this.input.exitPointerLock(true);
        this.input.clearKeys();
        this.inspectionRig.open(itemId);
      }),
      eventBus.on('inspect:close', () => {
        this.inspectionRig.close();
      }),
      eventBus.on('interact:trigger', ({ id }) => {
        this.puzzles.handleInteract(id);
      }),
      eventBus.on('quickslot:use', ({ itemId }) => {
        this.puzzles.handleQuickSlot(itemId, this.player.position);
      }),
      eventBus.on('audio:lantern_change', ({ level }) => {
        if (level === 'flare') {
          eventBus.emit('fradinho:lantern_flare', {
            position: this.player.position.clone(),
          });
        }
      }),
      eventBus.on('player:pushback', ({ target, yaw }) => {
        this.player.teleportTo(target, yaw);
      }),
      eventBus.on('game:reset', () => {
        this.inspectionRig.close();
        this.puzzles.reset();
        this.fradinho.reset();
        this.coca.reset();
        this.moura.reset();
        this.lobisomem.reset();
        this.procissao.reset();
        this.player.reset(this.palace.playerSpawn, this.palace.playerSpawnYaw);
        this.input.clearKeys();
      }),
      eventBus.on('game:victory', () => {
        this.inspectionRig.close();
        this.input.exitPointerLock(true);
        this.input.clearKeys();
        this.saveSystem.saveGame(this.player.position, this.player.yaw, false);
      })
    );
  }

  private wireAutoSave(): void {
    const unsubStore = gameStore.subscribe((state, prev) => {
      if (!state.hasStartedRun || state.screen === 'title' || state.screen === 'victory') {
        return;
      }

      const majorProgressChanged =
        state.currentRoom !== prev.currentRoom ||
        state.inventory !== prev.inventory ||
        state.puzzles !== prev.puzzles ||
        state.codexUnlocked !== prev.codexUnlocked ||
        state.fradinho.pacified !== prev.fradinho.pacified ||
        state.coca.banished !== prev.coca.banished ||
        state.moura.appeased !== prev.moura.appeased ||
        state.lobisomem.resolved !== prev.lobisomem.resolved ||
        state.procissao.absolved !== prev.procissao.absolved;

      if (majorProgressChanged) {
        this.saveSystem.scheduleAutoSave(this.player.position, this.player.yaw, false, true);
        return;
      }

      if (state.language !== prev.language || state.settings !== prev.settings) {
        this.saveSystem.scheduleAutoSave(this.player.position, this.player.yaw, false, false);
      }
    });
    this.unsubscribers.push(unsubStore);
  }

  private handleBeforeUnload = (): void => {
    const state = gameStore.getState();
    if (state.hasStartedRun && state.screen !== 'victory') {
      this.saveSystem.saveGame(this.player.position, this.player.yaw, false);
    }
  };

  private handleQuickSlotIndex(slotIndex: number): void {
    const state = gameStore.getState();
    if (state.screen !== 'playing') return;
    const slots = state.getQuickSlots();
    const itemId: ItemId | null = slots[slotIndex] ?? null;
    if (!itemId) {
      if (slotIndex === 0) {
        state.pushToast('toast.no_salt_left', 'info', 3000);
      }
      return;
    }
    this.puzzles.handleQuickSlot(itemId, this.player.position);
  }

  start(): void {
    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private loop = (nowMs: number): void => {
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, Math.max(0.0001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;
    this.elapsedSeconds += dt;

    const state = gameStore.getState();
    state.pruneToasts(nowMs);
    state.tickTimers(dt);

    // Subtle atmospheric camera drift on fresh title / victory screens
    if (state.screen === 'title' && !state.hasStartedRun) {
      const sway = Math.sin(this.elapsedSeconds * 0.25) * 0.14;
      this.camera.position.set(
        this.palace.playerSpawn.x + Math.sin(this.elapsedSeconds * 0.15) * 0.25,
        1.72,
        this.palace.playerSpawn.z
      );
      this.camera.rotation.set(-0.04, this.palace.playerSpawnYaw + sway, 0, 'YXZ');
    } else if (state.screen === 'victory') {
      const sway = Math.sin(this.elapsedSeconds * 0.2) * 0.1;
      this.camera.position.set(9.1, 1.75, 8.6);
      this.camera.rotation.set(0.02, Math.PI + sway, 0, 'YXZ');
    } else if (state.screen === 'playing') {
      this.player.update(dt);
      this.interaction.update(dt);
    }

    // Tick animated world mechanisms and all 5 Portuguese folklore antagonists during active play / inspection
    if (state.screen === 'playing' || state.screen === 'inspecting') {
      this.puzzles.update(dt);
      this.player.getForwardDirection(this.forwardScratch);
      this.fradinho.update(dt, this.player.position, this.forwardScratch);
      this.coca.update(dt, this.player.position, this.forwardScratch);
      this.moura.update(dt, this.player.position, this.forwardScratch);
      this.lobisomem.update(dt, this.player.position, this.forwardScratch);
      this.procissao.update(dt, this.player.position, this.forwardScratch);
    }

    this.lighting.update(dt, this.elapsedSeconds);

    if (this.inspectionRig.isActive()) {
      this.inspectionRig.update(dt);
    }

    // Pass 1: Main 19th-Century Palace Scene
    this.renderer.render(this.scene, this.camera);

    // Pass 2: Depth-Cleared Isolated 3D Artefact Inspection Rig
    if (this.inspectionRig.isActive()) {
      this.inspectionRig.render(this.renderer);
    }
  };

  private handleResize = (): void => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
    for (const unsub of this.unsubscribers) unsub();
    this.unsubscribers = [];
    this.saveSystem.dispose();
    this.input.dispose();
    this.inspectionRig.dispose();
    this.audio.dispose();
    this.ui.dispose();
    this.renderer.dispose();
  }
}
