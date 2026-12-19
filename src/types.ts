import * as THREE from 'three';

// ============================================================================
// Three.js Layer Constants
// ============================================================================
export const LAYER_DEFAULT = 0;
export const LAYER_COLLIDER = 1;
export const LAYER_INTERACTABLE = 2;

// ============================================================================
// Bilingual & UI Types
// ============================================================================
export type Language = 'pt' | 'en';

export interface BilingualText {
  pt: string;
  en: string;
}

export type GameScreen =
  | 'title'
  | 'playing'
  | 'paused'
  | 'inventory'
  | 'codex'
  | 'inspecting'
  | 'victory';

export type ControlMode = 'pointerlock' | 'freecursor';

export type LanternLevel = 'snuffed' | 'low' | 'standard' | 'flare';

export type InteractionVerb =
  | 'examine'
  | 'pickup'
  | 'slide'
  | 'rotate'
  | 'use'
  | 'door'
  | 'toggle';

// ============================================================================
// Canonical Interactable & Item IDs (Shared Across World, Gameplay & UI)
// ============================================================================
export const INTERACTABLE_IDS = {
  // Biblioteca structures & mechanisms
  BIBLIOTECA_KEYHOLE: 'biblioteca_keyhole',
  BIBLIOTECA_HEARTH: 'biblioteca_hearth',
  BIBLIOTECA_DRAPES: 'biblioteca_drapes',
  SECRET_BOOKCASE: 'secret_bookcase',
  ESCAPE_DOOR: 'escape_door',

  // Gabinete structures & mechanisms
  GABINETE_DRAPES: 'gabinete_drapes',
  GABINETE_VITRINE: 'gabinete_vitrine',

  // Indo-Portuguese Contador (4 drawers + hidden spring pilaster segredo)
  CONTADOR_DRAWER_1: 'contador_drawer_1',
  CONTADOR_DRAWER_2: 'contador_drawer_2',
  CONTADOR_DRAWER_3: 'contador_drawer_3',
  CONTADOR_DRAWER_4: 'contador_drawer_4',
  CONTADOR_SEGREDO: 'contador_segredo',

  // Brass Esfera Armilar (3 concentric rings)
  ARMILLARY_RING_0: 'armillary_ring_0',
  ARMILLARY_RING_1: 'armillary_ring_1',
  ARMILLARY_RING_2: 'armillary_ring_2',

  // Sliding 3x3 Azulejo Dado Mosaic (8 numbered ceramic tiles: 0..7)
  AZULEJO_TILE_0: 'azulejo_tile_0',
  AZULEJO_TILE_1: 'azulejo_tile_1',
  AZULEJO_TILE_2: 'azulejo_tile_2',
  AZULEJO_TILE_3: 'azulejo_tile_3',
  AZULEJO_TILE_4: 'azulejo_tile_4',
  AZULEJO_TILE_5: 'azulejo_tile_5',
  AZULEJO_TILE_6: 'azulejo_tile_6',
  AZULEJO_TILE_7: 'azulejo_tile_7',

  // Pickups & Inspectable World Artefacts
  PROP_LETTER_VASCONCELOS: 'prop_letter_vasconcelos',
  PROP_POCKET_WATCH: 'prop_pocket_watch',
  PROP_DAGUERREOTIPO: 'prop_daguerreotipo',
  PROP_SAL_GROSSO: 'prop_sal_grosso',
  PROP_PIRES_VISTA_ALEGRE: 'prop_pires_vista_alegre',
  PROP_PAO_VINHO: 'prop_pao_vinho',
  PROP_SIGNO_SAIMAO: 'prop_signo_saimao',
  PROP_OURO_FALSO: 'prop_ouro_falso',
  PROP_CHAVE_GABINETE: 'prop_chave_gabinete',
  PROP_PENTE_OURO: 'prop_pente_ouro',
  PROP_SELO_CERA: 'prop_selo_cera',
  PROP_WARD_III: 'prop_ward_iii',
} as const;

export const ITEM_IDS = {
  SAL_GROSSO: 'item_sal_grosso',
  PIRES_VISTA_ALEGRE: 'item_pires_vista_alegre',
  PAO_VINHO: 'item_pao_vinho',
  MIGAS: 'item_migas',
  CHAVE_GABINETE: 'item_chave_gabinete',
  PENTE_OURO: 'item_pente_ouro',
  SELO_CERA: 'item_selo_cera',
  DAGUERREOTIPO: 'item_daguerreotipo',
  POCKET_WATCH: 'item_pocket_watch',
  LETTER_VASCONCELOS: 'item_letter_vasconcelos',
  SIGNO_SAIMAO: 'item_signo_saimao',
  OURO_FALSO: 'item_ouro_falso',
  WARD_III: 'item_ward_iii',
} as const;

export type ItemId = (typeof ITEM_IDS)[keyof typeof ITEM_IDS];

export interface InteractableConfig {
  id: string;
  labelKey: string;
  verb: InteractionVerb;
  maxDistance: number;
  object: THREE.Object3D;
  enabled: boolean;
  /** Optional override label if dynamically changing (e.g. Open vs Close) */
  dynamicLabel?: BilingualText;
}

export interface HoverTargetState {
  id: string;
  verb: InteractionVerb;
  label: BilingualText;
  hint?: BilingualText;
}

export interface InventoryItem {
  id: ItemId;
  nameKey: string;
  descKey: string;
  icon: string;
  inspectable: boolean;
  quickSlotEligible: boolean;
  isWard?: boolean;
  consumed?: boolean;
}

export interface CraftingRecipe {
  ingredients: [ItemId, ItemId];
  resultId: ItemId;
  toastKey: string;
}

export interface CodexEntry {
  id: string;
  category: 'correspondence' | 'bestiary' | 'blueprint';
  titleKey: string;
  bodyKey: string;
  artImage?: string;
}

// ============================================================================
// Puzzle & Antagonist State
// ============================================================================
export type FradinhoState =
  | 'WALL_WHISPERS'
  | 'KEYHOLE_PROBE'
  | 'MISCHIEF_PROWL'
  | 'COUNTING_LOOP'
  | 'PACIFIED_PACT';

export interface PuzzleState {
  contadorDrawersOpen: [boolean, boolean, boolean, boolean];
  contadorSegredoRevealed: boolean;
  contadorSegredoOpen: boolean;
  vitrineUnlocked: boolean;
  daguerreotipoDecoded: boolean;
  pocketWatchOpened: boolean;
  ouroFalsoInspected: boolean;
  ouroFalsoRejected: boolean;
  armillaryRings: [number, number, number]; // Each 0..11 (30 deg steps); target [3, 6, 9]
  armillarySolved: boolean;
  keyholeWaxSealed: boolean;
  bibliotecaDrapesClosed: boolean;
  gabineteDrapesClosed: boolean;
  /** 3x3 sliding board: length 9, values 0..7 are tiles, -1 is empty slot. Solved = [0,1,2,3,4,5,6,7,-1] */
  azulejoBoard: number[];
  azulejoMoves: number;
  azulejoSolved: boolean;
  secretBookcaseOpen: boolean;
  migasPlacedOnHearth: boolean;
  wardIIISpawned: boolean;
  wardIIICollected: boolean;
  escapeDoorUnlocked: boolean;
}

export interface FradinhoHUDState {
  state: FradinhoState;
  keyholeProgress: number; // 0..1 while probing keyhole
  radarAngle: number | null; // Radians relative to player forward (0 = straight ahead, +PI/2 = right)
  radarIntensity: number; // 0..1
  pacified: boolean;
}

export interface GameSettings {
  controlMode: ControlMode;
  headBob: boolean;
  reducedFlicker: boolean;
  masterVolume: number; // 0..1
  muted: boolean;
}

export interface ToastMessage {
  id: number;
  text: BilingualText;
  tone: 'info' | 'clue' | 'ward' | 'warning';
  expiresAt: number;
}

// ============================================================================
// World / Palace References Returned by PalaceBuilder & FurnitureAndProps
// ============================================================================
export interface DynamicCollider {
  id: string;
  box: THREE.Box3;
  active: boolean;
}

export interface ContadorRig {
  group: THREE.Group;
  drawers: [THREE.Object3D, THREE.Object3D, THREE.Object3D, THREE.Object3D];
  drawerClosedZ: [number, number, number, number];
  segredoPilaster: THREE.Object3D;
  segredoTray: THREE.Object3D;
  trayClosedZ: number;
  chaveGabineteMesh: THREE.Object3D;
  penteOuroMesh: THREE.Object3D;
}

export interface ArmillaryRig {
  group: THREE.Group;
  rings: [THREE.Object3D, THREE.Object3D, THREE.Object3D];
  baseCompartment: THREE.Object3D;
  seloCeraMesh: THREE.Object3D;
}

export interface AzulejoBoardRig {
  group: THREE.Group;
  /** 8 tile meshes indexed by tileId 0..7 */
  tiles: THREE.Mesh[];
  /** Returns local (x, y) position on the board for grid index 0..8 */
  getSlotLocalPosition: (slotIndex: number) => THREE.Vector3;
}

export interface DrapesRig {
  leftPanel: THREE.Object3D;
  rightPanel: THREE.Object3D;
  moonlightShaft: THREE.Mesh;
}

export interface PalaceRefs {
  root: THREE.Group;
  colliders: DynamicCollider[];
  interactables: Map<string, InteractableConfig>;
  // Dynamic architectural refs
  secretBookcasePivot: THREE.Object3D;
  secretBookcaseCollider: DynamicCollider;
  escapeDoorPivot: THREE.Object3D;
  keyholePosition: THREE.Vector3;
  keyholeWaxPlugMesh: THREE.Object3D;
  hearthPosition: THREE.Vector3;
  hearthMigasMesh: THREE.Object3D;
  hearthWardIIIMesh: THREE.Object3D;
  hearthEmberLight: THREE.PointLight;
  bibliotecaDrapes: DrapesRig;
  gabineteDrapes: DrapesRig;
  vitrineDoorPivot: THREE.Object3D;
  // Hero puzzle rigs
  contador: ContadorRig;
  armillary: ArmillaryRig;
  azulejoBoard: AzulejoBoardRig;
  // Lantern viewmodel attached to camera
  lanternViewmodel: THREE.Group;
  lanternFlameMesh: THREE.Mesh;
  // World pickup mesh registry (for hiding on pickup / revealing on unlock)
  worldProps: Map<string, THREE.Object3D>;
  // Atmospheric dust motes & candle flames updated per frame
  dustMotes: THREE.Points;
  candleFlames: THREE.Mesh[];
  // Key patrol/spawn waypoints for Fradinho
  fradinhoWaypoints: {
    keyholeInside: THREE.Vector3;
    behindDesk: THREE.Vector3;
    nearBookcase: THREE.Vector3;
    hearthOffer: THREE.Vector3;
    gabineteCorner: THREE.Vector3;
  };
  // Spawn point for player
  playerSpawn: THREE.Vector3;
  playerSpawnYaw: number;
}

// ============================================================================
// Typed EventBus Events
// ============================================================================
export interface GameEventMap {
  // Audio & Foley triggers
  'audio:footstep': { sprinting: boolean; crouched: boolean; surface: 'parquet' | 'stone' };
  'audio:drawer': { open: boolean };
  'audio:azulejo_slide': { solved: boolean };
  'audio:armillary_click': { ringIndex: number; aligned: boolean };
  'audio:drapes': { closed: boolean };
  'audio:lantern_change': { level: LanternLevel };
  'audio:wax_seal': undefined;
  'audio:salt_scatter': undefined;
  'audio:bookcase_rumble': undefined;
  'audio:pickup': { isWard?: boolean };
  'audio:unlock': undefined;
  'audio:locked_rattle': undefined;
  'audio:fradinho_keyhole': { intensity: number };
  'audio:fradinho_giggle': { distance: number };
  'audio:fradinho_counting': undefined;
  'audio:fradinho_pacified': undefined;
  'audio:moura_whisper': undefined;
  'audio:clue_discovered': undefined;
  'audio:victory_chord': undefined;

  // Gameplay & UI bridge events
  'interact:trigger': { id: string };
  'inspect:open': { itemId: ItemId };
  'inspect:close': undefined;
  'quickslot:use': { itemId: ItemId };
  'fradinho:salt_thrown': { position: THREE.Vector3 };
  'fradinho:lantern_flare': { position: THREE.Vector3 };
  'fradinho:migas_offered': undefined;
  'game:reset': undefined;
  'game:victory': undefined;
}
