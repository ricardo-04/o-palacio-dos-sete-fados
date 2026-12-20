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

export type RoomId =
  | 'biblioteca'
  | 'gabinete'
  | 'escada_servico'
  | 'saguao'
  | 'salao_baile'
  | 'adega'
  | 'cisterna'
  | 'capela'
  | 'cripta'
  | 'aposentos'
  | 'torreao';

export type ThreatEntityKind =
  | 'fradinho'
  | 'coca'
  | 'moura'
  | 'lobisomem'
  | 'procissao';

export type AfonsoResolutionPath = 'casaca' | 'lancet' | null;

// ============================================================================
// Canonical Interactable & Item IDs (Shared Across World, Gameplay & UI)
// ============================================================================
export const INTERACTABLE_IDS = {
  // ---- Milestone 1: Biblioteca, Gabinete & Escada de Serviço ----
  BIBLIOTECA_KEYHOLE: 'biblioteca_keyhole',
  BIBLIOTECA_HEARTH: 'biblioteca_hearth',
  BIBLIOTECA_DRAPES: 'biblioteca_drapes',
  SECRET_BOOKCASE: 'secret_bookcase',
  ESCAPE_DOOR: 'escape_door',

  GABINETE_DRAPES: 'gabinete_drapes',
  GABINETE_VITRINE: 'gabinete_vitrine',

  CONTADOR_DRAWER_1: 'contador_drawer_1',
  CONTADOR_DRAWER_2: 'contador_drawer_2',
  CONTADOR_DRAWER_3: 'contador_drawer_3',
  CONTADOR_DRAWER_4: 'contador_drawer_4',
  CONTADOR_SEGREDO: 'contador_segredo',

  ARMILLARY_RING_0: 'armillary_ring_0',
  ARMILLARY_RING_1: 'armillary_ring_1',
  ARMILLARY_RING_2: 'armillary_ring_2',

  AZULEJO_TILE_0: 'azulejo_tile_0',
  AZULEJO_TILE_1: 'azulejo_tile_1',
  AZULEJO_TILE_2: 'azulejo_tile_2',
  AZULEJO_TILE_3: 'azulejo_tile_3',
  AZULEJO_TILE_4: 'azulejo_tile_4',
  AZULEJO_TILE_5: 'azulejo_tile_5',
  AZULEJO_TILE_6: 'azulejo_tile_6',
  AZULEJO_TILE_7: 'azulejo_tile_7',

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

  // ---- Milestone 2: Saguão, Salão de Baile, Adega & Cisterna ----
  SAGUAO_SINO_NICHE: 'saguao_sino_niche',
  SAGUAO_RELOGIO: 'saguao_relogio',
  SAGUAO_PEDESTAL_1: 'saguao_pedestal_1',
  SAGUAO_PEDESTAL_2: 'saguao_pedestal_2',
  SAGUAO_PEDESTAL_3: 'saguao_pedestal_3',
  SAGUAO_PEDESTAL_4: 'saguao_pedestal_4',
  SAGUAO_PEDESTAL_5: 'saguao_pedestal_5',
  SAGUAO_PORTAO_NOBRE: 'saguao_portao_nobre',
  SAGUAO_ADEGA_DOOR: 'saguao_adega_door',

  PIANO_KEY_0: 'piano_key_0',
  PIANO_KEY_1: 'piano_key_1',
  PIANO_KEY_2: 'piano_key_2',
  PIANO_KEY_3: 'piano_key_3',
  PIANO_KEY_4: 'piano_key_4',
  PROP_CHAVE_ADEGA: 'prop_chave_adega',
  SALAO_MIRROR_1: 'salao_mirror_1',
  SALAO_MIRROR_2: 'salao_mirror_2',
  SALAO_MIRROR_DRAPE_1: 'salao_mirror_drape_1',
  SALAO_MIRROR_DRAPE_2: 'salao_mirror_drape_2',
  SALAO_WINDOW_DRAPES: 'salao_window_drapes',
  PROP_PARTITURA_MODINHA: 'prop_partitura_modinha',
  PROP_ALECRIM: 'prop_alecrim',

  ADEGA_OPTICAL_MIRROR: 'adega_optical_mirror',
  ADEGA_PIKE_LEVER: 'adega_pike_lever',
  PROP_WARD_I: 'prop_ward_i',

  CISTERNA_OFFERING_LIP: 'cisterna_offering_lip',
  CISTERNA_OURO_FALSO: 'cisterna_ouro_falso',
  PROP_WARD_II: 'prop_ward_ii',

  // ---- Milestone 3: Capela, Cripta, Aposentos (Sala Verde) & Torreão ----
  CAPELA_DOOR: 'capela_door',
  CAPELA_BRAZIER: 'capela_brazier',
  CAPELA_BELL_ROPE: 'capela_bell_rope',
  CAPELA_RELIQUARY: 'capela_reliquary',
  CRIPTA_CONFESSION: 'cripta_confession',
  CRIPTA_INCENSO: 'cripta_incenso',
  PROP_WARD_V: 'prop_ward_v',

  APOSENTOS_DOOR: 'aposentos_door',
  APOSENTOS_DRAPES: 'aposentos_drapes',
  APOSENTOS_HEARTH: 'aposentos_hearth',
  APOSENTOS_DIARY: 'aposentos_diary',
  APOSENTOS_LANCET: 'aposentos_lancet',
  TORREAO_CASACA: 'torreao_casaca',
  TORREAO_MASTER_ARMILLARY: 'torreao_master_armillary',
  PROP_WARD_IV: 'prop_ward_iv',
} as const;

export const ITEM_IDS = {
  // Milestone 1 items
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

  // Milestone 2 items
  SINO_SAO_JORGE: 'item_sino_sao_jorge',
  PARTITURA_MODINHA: 'item_partitura_modinha',
  CHAVE_ADEGA: 'item_chave_adega',
  ALECRIM: 'item_alecrim',
  WARD_I: 'item_ward_i',
  WARD_II: 'item_ward_ii',

  // Milestone 3 items
  CONFISSAO_BALTAZAR: 'item_confissao_baltazar',
  INCENSO_CAPELA: 'item_incenso_capela',
  FEIXE_PURIFICACAO: 'item_feixe_purificacao',
  DIARIO_AFONSO: 'item_diario_afonso',
  LANCETA_PRATA: 'item_lanceta_prata',
  CASACA_VELUDO: 'item_casaca_veludo',
  CASACA_INVERTIDA: 'item_casaca_invertida',
  WARD_IV: 'item_ward_iv',
  WARD_V: 'item_ward_v',
} as const;

export type ItemId = (typeof ITEM_IDS)[keyof typeof ITEM_IDS];

export interface InteractableConfig {
  id: string;
  labelKey: string;
  verb: InteractionVerb;
  maxDistance: number;
  object: THREE.Object3D;
  enabled: boolean;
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
  wardIndex?: 1 | 2 | 3 | 4 | 5;
  consumed?: boolean;
}

export interface CraftingRecipe {
  ingredients: [ItemId, ItemId];
  resultId: ItemId;
  toastKey: string;
  /** Optional list of ingredient IDs preserved after crafting (e.g. Rosemary bundle reused for Cisterna + Capela) */
  keepIngredients?: ItemId[];
}

export interface CodexEntry {
  id: string;
  category: 'correspondence' | 'bestiary' | 'blueprint';
  titleKey: string;
  bodyKey: string;
  artImage?: string;
}

// ============================================================================
// Puzzle & Antagonist State (All 5 Entities!)
// ============================================================================
export type FradinhoState =
  | 'WALL_WHISPERS'
  | 'KEYHOLE_PROBE'
  | 'MISCHIEF_PROWL'
  | 'COUNTING_LOOP'
  | 'PACIFIED_PACT';

export type CocaState =
  | 'PATROL_VAULT'
  | 'INVESTIGATE_LIGHT'
  | 'COIL_TELEGRAPH'
  | 'CORRIDOR_LUNGE'
  | 'STUNNED_BELL'
  | 'BANISHED_GRATE';

export type MouraState =
  | 'LURE_CHANT'
  | 'WRATH_RIPPLE'
  | 'APPEASED_DESENCANTO';

export type LobisomemState =
  | 'DORMANT_CLOUD'
  | 'SURGE_RUN'
  | 'HUNT_SOUND'
  | 'FADO_BROKEN';

export type ProcissaoState =
  | 'DORMANT'
  | 'LITURGICAL_MARCH'
  | 'WARNING_GAZE'
  | 'ABSOLVED_PEACE';

export interface PuzzleState {
  // Milestone 1
  contadorDrawersOpen: [boolean, boolean, boolean, boolean];
  contadorSegredoRevealed: boolean;
  contadorSegredoOpen: boolean;
  vitrineUnlocked: boolean;
  daguerreotipoDecoded: boolean;
  pocketWatchOpened: boolean;
  ouroFalsoInspected: boolean;
  ouroFalsoRejected: boolean;
  armillaryRings: [number, number, number];
  armillarySolved: boolean;
  keyholeWaxSealed: boolean;
  bibliotecaDrapesClosed: boolean;
  gabineteDrapesClosed: boolean;
  azulejoBoard: number[];
  azulejoMoves: number;
  azulejoSolved: boolean;
  secretBookcaseOpen: boolean;
  migasPlacedOnHearth: boolean;
  wardIIISpawned: boolean;
  wardIIICollected: boolean;
  escapeDoorUnlocked: boolean;

  // Milestone 2
  sinoCollected: boolean;
  relogioStep: number;
  relogioSolved: boolean;
  salaoWindowDrapesClosed: boolean;
  mirrorsDraped: [boolean, boolean];
  pianoProgress: number;
  pianoSolved: boolean;
  adegaDoorUnlocked: boolean;
  adegaMirrorStep: number;
  adegaMirrorAligned: boolean;
  adegaPikeFired: boolean;
  cocaBanished: boolean;
  wardISpawned: boolean;
  wardICollected: boolean;
  mouraAppeased: boolean;
  wardIISpawned: boolean;
  wardIICollected: boolean;

  // Milestone 3
  capelaDoorOpen: boolean;
  capelaBrazierLit: boolean;
  capelaBellTolls: number; // 0..3
  procissaoAbsolved: boolean;
  wardVSpawned: boolean;
  wardVCollected: boolean;

  aposentosDoorOpen: boolean;
  aposentosDrapesClosed: boolean;
  casacaInverted: boolean;
  lobisomemResolved: boolean;
  afonsoResolutionPath: AfonsoResolutionPath;
  wardIVSpawned: boolean;
  wardIVCollected: boolean;
  masterArmillaryAligned: boolean;

  /** [Ward I (Coca), Ward II (Moura), Ward III (Fradinho), Ward IV (Lobisomem), Ward V (Procissão)] */
  wardsSocketed: [boolean, boolean, boolean, boolean, boolean];
  portaoUnbarred: boolean;
}

export interface FradinhoHUDState {
  state: FradinhoState;
  keyholeProgress: number;
  radarAngle: number | null;
  radarIntensity: number;
  pacified: boolean;
}

export interface CocaHUDState {
  state: CocaState;
  stunTimer: number;
  radarAngle: number | null;
  radarIntensity: number;
  banished: boolean;
}

export interface MouraHUDState {
  state: MouraState;
  radarAngle: number | null;
  radarIntensity: number;
  appeased: boolean;
}

export interface LobisomemHUDState {
  state: LobisomemState;
  moonlightSurge: boolean;
  radarAngle: number | null;
  radarIntensity: number;
  resolved: boolean;
}

export interface ProcissaoHUDState {
  state: ProcissaoState;
  frostIntensity: number; // 0..1 screen frost overlay
  radarAngle: number | null;
  radarIntensity: number;
  absolved: boolean;
}

export interface ThreatRadarState {
  entity: ThreatEntityKind;
  angle: number;
  intensity: number;
  labelKey: string;
}

export interface GameSettings {
  controlMode: ControlMode;
  headBob: boolean;
  reducedFlicker: boolean;
  masterVolume: number;
  muted: boolean;
}

export interface ToastMessage {
  id: number;
  text: BilingualText;
  tone: 'info' | 'clue' | 'ward' | 'warning';
  expiresAt: number;
}

export interface SaveDataV3 {
  version: 3;
  savedAt: number;
  won: boolean;
  player: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    currentRoom: RoomId;
  };
  inventory: ItemId[];
  codexUnlocked: string[];
  puzzles: PuzzleState;
  afonsoResolutionPath: AfonsoResolutionPath;
  elapsedSeconds: number;
  lanternLevel: LanternLevel;
  language: Language;
  settings: GameSettings;
  resolved: {
    fradinho: boolean;
    coca: boolean;
    moura: boolean;
    lobisomem: boolean;
    procissao: boolean;
  };
}

// ============================================================================
// World / Palace References Returned by PalaceBuilder & FurnitureAndProps
// ============================================================================
export interface DynamicCollider {
  id: string;
  box: THREE.Box3;
  active: boolean;
}

export interface FloorZone {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yStart: number;
  yEnd: number;
  axis: 'x' | 'z' | 'flat';
  surface: 'parquet' | 'stone' | 'marble' | 'water';
  priority?: number;
}

export interface RoomBound {
  room: RoomId;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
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
  tiles: THREE.Mesh[];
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
  floorZones: FloorZone[];
  roomBounds: RoomBound[];
  interactables: Map<string, InteractableConfig>;

  // ---- Milestone 1 dynamic architectural refs ----
  secretBookcasePivot: THREE.Object3D;
  secretBookcaseCollider: DynamicCollider;
  escapeDoorPivot: THREE.Object3D;
  escapeDoorCollider: DynamicCollider;
  keyholePosition: THREE.Vector3;
  keyholeWaxPlugMesh: THREE.Object3D;
  hearthPosition: THREE.Vector3;
  hearthMigasMesh: THREE.Object3D;
  hearthWardIIIMesh: THREE.Object3D;
  hearthEmberLight: THREE.PointLight;
  bibliotecaDrapes: DrapesRig;
  gabineteDrapes: DrapesRig;
  vitrineDoorPivot: THREE.Object3D;

  // Milestone 1 hero puzzle rigs
  contador: ContadorRig;
  armillary: ArmillaryRig;
  azulejoBoard: AzulejoBoardRig;

  // ---- Milestone 2 dynamic architectural & puzzle refs ----
  saguaoAdegaDoorPivot: THREE.Object3D;
  saguaoAdegaDoorCollider: DynamicCollider;
  saguaoPortaoLeftPivot: THREE.Object3D;
  saguaoPortaoRightPivot: THREE.Object3D;
  saguaoPortaoCollider: DynamicCollider;
  saguaoMistBarrier: THREE.Mesh;
  saguaoSignoMedallion: THREE.Mesh;
  saguaoDawnBeam: THREE.Mesh;
  /** 5 Ward socket meshes around Saguão Signo-Saimão: [Ward I..V] */
  saguaoWardSockets: [
    THREE.Object3D,
    THREE.Object3D,
    THREE.Object3D,
    THREE.Object3D,
    THREE.Object3D,
  ];
  relogioMinuteHand: THREE.Object3D;
  relogioHourHand: THREE.Object3D;
  relogioCompartmentPivot: THREE.Object3D;

  // Salão de Baile
  pianoKeys: THREE.Mesh[];
  pianoCompartmentPivot: THREE.Object3D;
  pianoChaveAdegaMesh: THREE.Object3D;
  salaoMirror1Drape: THREE.Object3D;
  salaoMirror2Drape: THREE.Object3D;
  salaoMirror1Surface: THREE.Mesh;
  salaoMirror2Surface: THREE.Mesh;
  salaoWindowDrapes: DrapesRig;

  // Adega
  adegaOpticalMirrorPivot: THREE.Object3D;
  adegaMirrorBeam: THREE.Mesh;
  adegaPikePivot: THREE.Object3D;
  adegaPikeLeverPivot: THREE.Object3D;
  adegaWardIMesh: THREE.Object3D;

  // Cisterna
  cisternaWaterMesh: THREE.Mesh;
  cisternaWaterInitialY: number;
  cisternaOfferingPenteMesh: THREE.Object3D;
  cisternaOfferingAlecrimMesh: THREE.Object3D;
  cisternaWardIIMesh: THREE.Object3D;

  // ---- Milestone 3 dynamic architectural & puzzle refs ----
  // Capela & Cripta
  capelaDoorPivot: THREE.Object3D;
  capelaDoorCollider: DynamicCollider;
  capelaBrazierFlameMesh: THREE.Mesh;
  capelaBrazierLight: THREE.PointLight;
  capelaBellRopePivot: THREE.Object3D;
  capelaReliquaryLidPivot: THREE.Object3D;
  capelaWardVMesh: THREE.Object3D;
  capelaSafeCircleCenter: THREE.Vector3;
  saguaoSafeCircleCenter: THREE.Vector3;

  // Aposentos (Sala Verde) & Torreão
  aposentosDoorPivot: THREE.Object3D;
  aposentosDoorCollider: DynamicCollider;
  aposentosDrapes: DrapesRig;
  aposentosHearthLight: THREE.PointLight;
  aposentosHearthFireMesh: THREE.Mesh;
  aposentosWardIVMesh: THREE.Object3D;
  torreaoMasterArmillaryRings: [THREE.Object3D, THREE.Object3D, THREE.Object3D];
  torreaoGoldenBeam: THREE.Mesh;

  // Lantern viewmodel attached to camera
  lanternViewmodel: THREE.Group;
  lanternFlameMesh: THREE.Mesh;

  // World pickup mesh registry
  worldProps: Map<string, THREE.Object3D>;

  // Atmospheric dust motes & candle flames
  dustMotes: THREE.Points;
  candleFlames: THREE.Mesh[];

  // Key waypoints for Fradinho (Milestone 1)
  fradinhoWaypoints: {
    keyholeInside: THREE.Vector3;
    behindDesk: THREE.Vector3;
    nearBookcase: THREE.Vector3;
    hearthOffer: THREE.Vector3;
    gabineteCorner: THREE.Vector3;
  };

  // Key waypoints & anchors for Coca, Moura, Lobisomem & Procissão
  entityAnchors: {
    cocaPatrolStart: THREE.Vector3;
    cocaPatrolEnd: THREE.Vector3;
    cocaPikeZone: THREE.Vector3;
    cocaBanishGrate: THREE.Vector3;
    adegaSafeThreshold: THREE.Vector3;
    mouraCisternaHome: THREE.Vector3;
    mouraMirror1Pos: THREE.Vector3;
    mouraMirror2Pos: THREE.Vector3;
    cisternaSafeThreshold: THREE.Vector3;
    salaoSafeThreshold: THREE.Vector3;
    lobisomemWaypoints: THREE.Vector3[];
    lobisomemSafeThreshold: THREE.Vector3;
    procissaoPath: THREE.Vector3[];
    procissaoSafeThreshold: THREE.Vector3;
  };

  // Spawn point for player
  playerSpawn: THREE.Vector3;
  playerSpawnYaw: number;
}

// ============================================================================
// Typed EventBus Events
// ============================================================================
export interface GameEventMap {
  // Audio & Foley triggers (Milestone 1)
  'audio:footstep': {
    sprinting: boolean;
    crouched: boolean;
    surface: 'parquet' | 'stone' | 'marble' | 'water';
  };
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

  // Audio & Foley triggers (Milestone 2)
  'audio:piano_note': { noteIndex: number; solved?: boolean };
  'audio:bell_sao_jorge': undefined;
  'audio:clock_chime': { midnight: boolean };
  'audio:coca_spring': { intensity: number };
  'audio:coca_jaw_clack': { intensity: number };
  'audio:coca_pike_strike': undefined;
  'audio:moura_chant': { intensity: number };
  'audio:water_drain': undefined;
  'audio:ward_socketed': { count: number };
  'audio:portao_unbar': undefined;

  // Audio & Foley triggers (Milestone 3)
  'audio:wolf_howl': { intensity: number };
  'audio:chain_drag': { intensity: number };
  'audio:sanctuary_bell': { intensity: number };
  'audio:liturgical_chant': { intensity: number };
  'audio:chapel_bell': { toll: number };
  'audio:hearth_burn': undefined;
  'audio:armillary_beam': undefined;

  // Gameplay & UI bridge events
  'interact:trigger': { id: string };
  'inspect:open': { itemId: ItemId };
  'inspect:close': undefined;
  'quickslot:use': { itemId: ItemId };
  'fradinho:salt_thrown': { position: THREE.Vector3 };
  'fradinho:lantern_flare': { position: THREE.Vector3 };
  'fradinho:migas_offered': undefined;
  'coca:bell_rung': { position: THREE.Vector3 };
  'coca:pike_triggered': undefined;
  'moura:greed_triggered': undefined;
  'moura:appeased': undefined;
  'lobisomem:lancet_used': { position: THREE.Vector3 };
  'lobisomem:casaca_burned': undefined;
  'procissao:bell_tolled': { toll: number };
  'procissao:amulet_raised': { position: THREE.Vector3 };
  'player:pushback': { target: THREE.Vector3; yaw?: number };
  'save:flashed': undefined;
  'game:reset': undefined;
  'game:victory': undefined;
}
