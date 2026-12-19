import { createStore } from 'zustand/vanilla';
import {
  ITEM_IDS,
  type BilingualText,
  type CocaHUDState,
  type CodexEntry,
  type ControlMode,
  type CraftingRecipe,
  type FradinhoHUDState,
  type GameScreen,
  type GameSettings,
  type HoverTargetState,
  type InventoryItem,
  type ItemId,
  type Language,
  type LanternLevel,
  type MouraHUDState,
  type PuzzleState,
  type RoomId,
  type ThreatRadarState,
  type ToastMessage,
} from '../types';
import { getBilingual } from '../i18n/translations';
import { eventBus } from '../core/EventBus';

// ============================================================================
// Master Item Catalog (Milestone 1 + Milestone 2)
// ============================================================================
export const ITEM_CATALOG: Record<ItemId, InventoryItem> = {
  [ITEM_IDS.SAL_GROSSO]: {
    id: ITEM_IDS.SAL_GROSSO,
    nameKey: 'item.sal_grosso.name',
    descKey: 'item.sal_grosso.desc',
    icon: '🧂',
    inspectable: false,
    quickSlotEligible: true,
  },
  [ITEM_IDS.PIRES_VISTA_ALEGRE]: {
    id: ITEM_IDS.PIRES_VISTA_ALEGRE,
    nameKey: 'item.pires_vista_alegre.name',
    descKey: 'item.pires_vista_alegre.desc',
    icon: '🍽️',
    inspectable: true,
    quickSlotEligible: false,
  },
  [ITEM_IDS.PAO_VINHO]: {
    id: ITEM_IDS.PAO_VINHO,
    nameKey: 'item.pao_vinho.name',
    descKey: 'item.pao_vinho.desc',
    icon: '🍷',
    inspectable: false,
    quickSlotEligible: false,
  },
  [ITEM_IDS.MIGAS]: {
    id: ITEM_IDS.MIGAS,
    nameKey: 'item.migas.name',
    descKey: 'item.migas.desc',
    icon: '🥣',
    inspectable: false,
    quickSlotEligible: true,
  },
  [ITEM_IDS.CHAVE_GABINETE]: {
    id: ITEM_IDS.CHAVE_GABINETE,
    nameKey: 'item.chave_gabinete.name',
    descKey: 'item.chave_gabinete.desc',
    icon: '🗝️',
    inspectable: false,
    quickSlotEligible: false,
  },
  [ITEM_IDS.PENTE_OURO]: {
    id: ITEM_IDS.PENTE_OURO,
    nameKey: 'item.pente_ouro.name',
    descKey: 'item.pente_ouro.desc',
    icon: '✨',
    inspectable: true,
    quickSlotEligible: false,
  },
  [ITEM_IDS.SELO_CERA]: {
    id: ITEM_IDS.SELO_CERA,
    nameKey: 'item.selo_cera.name',
    descKey: 'item.selo_cera.desc',
    icon: '🕯️',
    inspectable: false,
    quickSlotEligible: true,
  },
  [ITEM_IDS.DAGUERREOTIPO]: {
    id: ITEM_IDS.DAGUERREOTIPO,
    nameKey: 'item.daguerreotipo.name',
    descKey: 'item.daguerreotipo.desc',
    icon: '🪞',
    inspectable: true,
    quickSlotEligible: false,
  },
  [ITEM_IDS.POCKET_WATCH]: {
    id: ITEM_IDS.POCKET_WATCH,
    nameKey: 'item.pocket_watch.name',
    descKey: 'item.pocket_watch.desc',
    icon: '⏱️',
    inspectable: true,
    quickSlotEligible: false,
  },
  [ITEM_IDS.LETTER_VASCONCELOS]: {
    id: ITEM_IDS.LETTER_VASCONCELOS,
    nameKey: 'item.letter_vasconcelos.name',
    descKey: 'item.letter_vasconcelos.desc',
    icon: '📜',
    inspectable: true,
    quickSlotEligible: false,
  },
  [ITEM_IDS.SIGNO_SAIMAO]: {
    id: ITEM_IDS.SIGNO_SAIMAO,
    nameKey: 'item.signo_saimao.name',
    descKey: 'item.signo_saimao.desc',
    icon: '✡️',
    inspectable: true,
    quickSlotEligible: true,
  },
  [ITEM_IDS.OURO_FALSO]: {
    id: ITEM_IDS.OURO_FALSO,
    nameKey: 'item.ouro_falso.name',
    descKey: 'item.ouro_falso.desc',
    icon: '🔑',
    inspectable: true,
    quickSlotEligible: false,
  },
  [ITEM_IDS.WARD_III]: {
    id: ITEM_IDS.WARD_III,
    nameKey: 'item.ward_iii.name',
    descKey: 'item.ward_iii.desc',
    icon: '⚜️',
    inspectable: true,
    quickSlotEligible: true,
    isWard: true,
    wardIndex: 3,
  },

  // Milestone 2 items
  [ITEM_IDS.SINO_SAO_JORGE]: {
    id: ITEM_IDS.SINO_SAO_JORGE,
    nameKey: 'item.sino_sao_jorge.name',
    descKey: 'item.sino_sao_jorge.desc',
    icon: '🔔',
    inspectable: true,
    quickSlotEligible: true,
  },
  [ITEM_IDS.PARTITURA_MODINHA]: {
    id: ITEM_IDS.PARTITURA_MODINHA,
    nameKey: 'item.partitura_modinha.name',
    descKey: 'item.partitura_modinha.desc',
    icon: '🎼',
    inspectable: true,
    quickSlotEligible: false,
  },
  [ITEM_IDS.CHAVE_ADEGA]: {
    id: ITEM_IDS.CHAVE_ADEGA,
    nameKey: 'item.chave_adega.name',
    descKey: 'item.chave_adega.desc',
    icon: '🗝️',
    inspectable: false,
    quickSlotEligible: false,
  },
  [ITEM_IDS.ALECRIM]: {
    id: ITEM_IDS.ALECRIM,
    nameKey: 'item.alecrim.name',
    descKey: 'item.alecrim.desc',
    icon: '🌿',
    inspectable: true,
    quickSlotEligible: true,
  },
  [ITEM_IDS.WARD_I]: {
    id: ITEM_IDS.WARD_I,
    nameKey: 'item.ward_i.name',
    descKey: 'item.ward_i.desc',
    icon: '💍',
    inspectable: true,
    quickSlotEligible: true,
    isWard: true,
    wardIndex: 1,
  },
  [ITEM_IDS.WARD_II]: {
    id: ITEM_IDS.WARD_II,
    nameKey: 'item.ward_ii.name',
    descKey: 'item.ward_ii.desc',
    icon: '🔱',
    inspectable: true,
    quickSlotEligible: true,
    isWard: true,
    wardIndex: 2,
  },
};

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    ingredients: [ITEM_IDS.PIRES_VISTA_ALEGRE, ITEM_IDS.PAO_VINHO],
    resultId: ITEM_IDS.MIGAS,
    toastKey: 'toast.migas_crafted',
  },
];

// ============================================================================
// Master Codex Catalog
// ============================================================================
export const CODEX_CATALOG: CodexEntry[] = [
  {
    id: 'letter_vasconcelos',
    category: 'correspondence',
    titleKey: 'codex.letter_vasconcelos.title',
    bodyKey: 'codex.letter_vasconcelos.body',
  },
  {
    id: 'watch_clue',
    category: 'correspondence',
    titleKey: 'codex.watch_clue.title',
    bodyKey: 'codex.watch_clue.body',
  },
  {
    id: 'solstice_code',
    category: 'correspondence',
    titleKey: 'codex.solstice_code.title',
    bodyKey: 'codex.solstice_code.body',
  },
  {
    id: 'azulejo_clue',
    category: 'correspondence',
    titleKey: 'codex.azulejo_clue.title',
    bodyKey: 'codex.azulejo_clue.body',
  },
  {
    id: 'modinha_clue',
    category: 'correspondence',
    titleKey: 'codex.modinha_clue.title',
    bodyKey: 'codex.modinha_clue.body',
  },
  {
    id: 'relogio_ritual',
    category: 'correspondence',
    titleKey: 'codex.relogio_ritual.title',
    bodyKey: 'codex.relogio_ritual.body',
  },
  {
    id: 'bestiary_fradinho',
    category: 'bestiary',
    titleKey: 'codex.bestiary_fradinho.title',
    bodyKey: 'codex.bestiary_fradinho.body',
    artImage: './art/concept_antagonists_2.jpg',
  },
  {
    id: 'bestiary_coca',
    category: 'bestiary',
    titleKey: 'codex.bestiary_coca.title',
    bodyKey: 'codex.bestiary_coca.body',
    artImage: './art/concept_antagonists_1.jpg',
  },
  {
    id: 'bestiary_moura',
    category: 'bestiary',
    titleKey: 'codex.bestiary_moura.title',
    bodyKey: 'codex.bestiary_moura.body',
    artImage: './art/concept_antagonists_1.jpg',
  },
  {
    id: 'bestiary_lobisomem',
    category: 'bestiary',
    titleKey: 'codex.bestiary_lobisomem.title',
    bodyKey: 'codex.bestiary_lobisomem.body',
    artImage: './art/concept_antagonists_2.jpg',
  },
  {
    id: 'bestiary_procissao',
    category: 'bestiary',
    titleKey: 'codex.bestiary_procissao.title',
    bodyKey: 'codex.bestiary_procissao.body',
    artImage: './art/concept_antagonists_1.jpg',
  },
  {
    id: 'blueprint_overview',
    category: 'blueprint',
    titleKey: 'codex.blueprint_overview.title',
    bodyKey: 'codex.blueprint_overview.body',
    artImage: './art/concept_salao_nobre.jpg',
  },
];

// Solvable in exactly 5 clean moves -> [0,1,2,3,4,5,6,7,-1]
export const INITIAL_AZULEJO_BOARD = [1, -1, 2, 0, 3, 5, 6, 4, 7];

function createInitialPuzzleState(): PuzzleState {
  return {
    // Milestone 1
    contadorDrawersOpen: [false, false, false, false],
    contadorSegredoRevealed: false,
    contadorSegredoOpen: false,
    vitrineUnlocked: false,
    daguerreotipoDecoded: false,
    pocketWatchOpened: false,
    ouroFalsoInspected: false,
    ouroFalsoRejected: false,
    armillaryRings: [0, 2, 5],
    armillarySolved: false,
    keyholeWaxSealed: false,
    bibliotecaDrapesClosed: false,
    gabineteDrapesClosed: false,
    azulejoBoard: [...INITIAL_AZULEJO_BOARD],
    azulejoMoves: 0,
    azulejoSolved: false,
    secretBookcaseOpen: false,
    migasPlacedOnHearth: false,
    wardIIISpawned: false,
    wardIIICollected: false,
    escapeDoorUnlocked: false,

    // Milestone 2
    sinoCollected: false,
    relogioStep: 0,
    relogioSolved: false,
    salaoWindowDrapesClosed: false,
    mirrorsDraped: [false, false],
    pianoProgress: 0,
    pianoSolved: false,
    adegaDoorUnlocked: false,
    adegaMirrorStep: 0,
    adegaMirrorAligned: false,
    adegaPikeFired: false,
    cocaBanished: false,
    wardISpawned: false,
    wardICollected: false,
    mouraAppeased: false,
    wardIISpawned: false,
    wardIICollected: false,
    wardsSocketed: [false, false, false],
    portaoUnbarred: false,
  };
}

function createInitialFradinhoState(): FradinhoHUDState {
  return {
    state: 'WALL_WHISPERS',
    keyholeProgress: 0,
    radarAngle: null,
    radarIntensity: 0,
    pacified: false,
  };
}

function createInitialCocaState(): CocaHUDState {
  return {
    state: 'PATROL_VAULT',
    stunTimer: 0,
    radarAngle: null,
    radarIntensity: 0,
    banished: false,
  };
}

function createInitialMouraState(): MouraHUDState {
  return {
    state: 'LURE_CHANT',
    radarAngle: null,
    radarIntensity: 0,
    appeased: false,
  };
}

const DEFAULT_UNLOCKED_CODEX = [
  'blueprint_overview',
  'bestiary_fradinho',
  'bestiary_coca',
  'bestiary_moura',
  'bestiary_lobisomem',
  'bestiary_procissao',
];

// ============================================================================
// Zustand Vanilla Store Definition
// ============================================================================
export interface GameStoreState {
  screen: GameScreen;
  hasStartedRun: boolean;
  currentRoom: RoomId;
  language: Language;
  settings: GameSettings;
  lanternLevel: LanternLevel;
  hoverTarget: HoverTargetState | null;
  inspectingItemId: ItemId | null;
  inventory: ItemId[];
  codexUnlocked: string[];
  unreadCodexCount: number;
  puzzles: PuzzleState;
  fradinho: FradinhoHUDState;
  coca: CocaHUDState;
  moura: MouraHUDState;
  toasts: ToastMessage[];
  startTimeMs: number | null;
  elapsedSeconds: number;
  pointerLocked: boolean;
  mouraFlickerTimer: number;

  // Actions
  setScreen: (screen: GameScreen) => void;
  returnToTitle: () => void;
  resumeFromTitle: () => void;
  setCurrentRoom: (room: RoomId) => void;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  updateSettings: (partial: Partial<GameSettings>) => void;
  setControlMode: (mode: ControlMode) => void;
  setPointerLocked: (locked: boolean) => void;
  setLanternLevel: (level: LanternLevel) => void;
  cycleLanternLevel: () => void;
  setHoverTarget: (target: HoverTargetState | null) => void;
  openInspection: (itemId: ItemId) => void;
  closeInspection: () => void;
  addItem: (itemId: ItemId) => void;
  removeItem: (itemId: ItemId) => void;
  hasItem: (itemId: ItemId) => boolean;
  combineItems: (idA: ItemId, idB: ItemId) => { success: boolean; resultId?: ItemId };
  unlockCodex: (entryId: string) => void;
  markCodexRead: () => void;
  updatePuzzles: (partial: Partial<PuzzleState>) => void;
  updateFradinho: (partial: Partial<FradinhoHUDState>) => void;
  updateCoca: (partial: Partial<CocaHUDState>) => void;
  updateMoura: (partial: Partial<MouraHUDState>) => void;
  pushToast: (keyOrText: string | BilingualText, tone?: ToastMessage['tone'], durationMs?: number) => void;
  pruneToasts: (nowMs: number) => void;
  triggerMouraFlicker: (seconds: number) => void;
  tickTimers: (dt: number) => void;
  getPrimaryThreatRadar: () => ThreatRadarState | null;
  getCurrentObjectiveKey: () => string;
  getQuickSlots: () => (ItemId | null)[];
  getSolvedPuzzleCount: () => number;
  getClaimedWardCount: () => number;
  startNewGame: () => void;
}

let nextToastId = 1;

export const gameStore = createStore<GameStoreState>((set, get) => ({
  screen: 'title',
  hasStartedRun: false,
  currentRoom: 'biblioteca',
  language: 'pt',
  settings: {
    controlMode: 'pointerlock',
    headBob: true,
    reducedFlicker: false,
    masterVolume: 0.75,
    muted: false,
  },
  lanternLevel: 'standard',
  hoverTarget: null,
  inspectingItemId: null,
  inventory: [],
  codexUnlocked: [...DEFAULT_UNLOCKED_CODEX],
  unreadCodexCount: 0,
  puzzles: createInitialPuzzleState(),
  fradinho: createInitialFradinhoState(),
  coca: createInitialCocaState(),
  moura: createInitialMouraState(),
  toasts: [],
  startTimeMs: null,
  elapsedSeconds: 0,
  pointerLocked: false,
  mouraFlickerTimer: 0,

  setScreen: (screen) =>
    set((s) => ({
      screen,
      hasStartedRun:
        screen === 'victory'
          ? false
          : screen === 'playing'
            ? true
            : s.hasStartedRun,
      startTimeMs:
        screen === 'playing' && s.startTimeMs === null ? performance.now() : s.startTimeMs,
      unreadCodexCount: screen === 'codex' ? 0 : s.unreadCodexCount,
    })),

  returnToTitle: () =>
    set((s) => ({
      screen: 'title',
      hoverTarget: null,
      inspectingItemId: null,
      pointerLocked: false,
      hasStartedRun: s.hasStartedRun,
    })),

  resumeFromTitle: () =>
    set((s) => ({
      screen: 'playing',
      hasStartedRun: true,
      startTimeMs: s.startTimeMs ?? performance.now(),
    })),

  setCurrentRoom: (currentRoom) =>
    set((s) => (s.currentRoom === currentRoom ? s : { currentRoom })),

  setLanguage: (language) => set({ language }),
  toggleLanguage: () => set((s) => ({ language: s.language === 'pt' ? 'en' : 'pt' })),

  updateSettings: (partial) =>
    set((s) => ({
      settings: { ...s.settings, ...partial },
    })),

  setControlMode: (controlMode) =>
    set((s) => ({
      settings: { ...s.settings, controlMode },
    })),

  setPointerLocked: (pointerLocked) => set({ pointerLocked }),

  setLanternLevel: (lanternLevel) => {
    set({ lanternLevel });
    eventBus.emit('audio:lantern_change', { level: lanternLevel });
  },

  cycleLanternLevel: () => {
    const order: LanternLevel[] = ['snuffed', 'low', 'standard', 'flare'];
    const current = get().lanternLevel;
    const next = order[(order.indexOf(current) + 1) % order.length];
    get().setLanternLevel(next);
  },

  setHoverTarget: (hoverTarget) => set({ hoverTarget }),

  openInspection: (itemId) => {
    set({ screen: 'inspecting', inspectingItemId: itemId, hoverTarget: null });
    eventBus.emit('inspect:open', { itemId });
  },

  closeInspection: () => {
    set({ screen: 'playing', inspectingItemId: null });
    eventBus.emit('inspect:close');
  },

  addItem: (itemId) =>
    set((s) => {
      if (s.inventory.includes(itemId)) return s;
      return { inventory: [...s.inventory, itemId] };
    }),

  removeItem: (itemId) =>
    set((s) => ({
      inventory: s.inventory.filter((id) => id !== itemId),
    })),

  hasItem: (itemId) => get().inventory.includes(itemId),

  combineItems: (idA, idB) => {
    const recipe = CRAFTING_RECIPES.find(
      (r) =>
        (r.ingredients[0] === idA && r.ingredients[1] === idB) ||
        (r.ingredients[0] === idB && r.ingredients[1] === idA)
    );
    if (!recipe) {
      get().pushToast('toast.combine_invalid', 'warning');
      return { success: false };
    }
    set((s) => ({
      inventory: [
        ...s.inventory.filter((id) => id !== idA && id !== idB),
        recipe.resultId,
      ],
    }));
    get().pushToast(recipe.toastKey, 'clue', 5200);
    eventBus.emit('audio:clue_discovered');
    return { success: true, resultId: recipe.resultId };
  },

  unlockCodex: (entryId) =>
    set((s) => {
      if (s.codexUnlocked.includes(entryId)) return s;
      return {
        codexUnlocked: [...s.codexUnlocked, entryId],
        unreadCodexCount: s.unreadCodexCount + 1,
      };
    }),

  markCodexRead: () => set({ unreadCodexCount: 0 }),

  updatePuzzles: (partial) =>
    set((s) => ({
      puzzles: { ...s.puzzles, ...partial },
    })),

  updateFradinho: (partial) =>
    set((s) => ({
      fradinho: { ...s.fradinho, ...partial },
    })),

  updateCoca: (partial) =>
    set((s) => ({
      coca: { ...s.coca, ...partial },
    })),

  updateMoura: (partial) =>
    set((s) => ({
      moura: { ...s.moura, ...partial },
    })),

  pushToast: (keyOrText, tone = 'info', durationMs = 4600) => {
    const text = typeof keyOrText === 'string' ? getBilingual(keyOrText) : keyOrText;
    const msg: ToastMessage = {
      id: nextToastId++,
      text,
      tone,
      expiresAt: performance.now() + durationMs,
    };
    set((s) => ({
      toasts: [...s.toasts.slice(-3), msg],
    }));
  },

  pruneToasts: (nowMs) =>
    set((s) => {
      const remaining = s.toasts.filter((m) => m.expiresAt > nowMs);
      if (remaining.length === s.toasts.length) return s;
      return { toasts: remaining };
    }),

  triggerMouraFlicker: (seconds) => set({ mouraFlickerTimer: seconds }),

  tickTimers: (dt) => {
    const s = get();
    const updates: Partial<GameStoreState> = {};
    if (s.screen === 'playing' || s.screen === 'inspecting') {
      updates.elapsedSeconds = s.elapsedSeconds + dt;
    }
    if (s.mouraFlickerTimer > 0) {
      updates.mouraFlickerTimer = Math.max(0, s.mouraFlickerTimer - dt);
    }
    if (Object.keys(updates).length > 0) {
      set(updates);
    }
  },

  getPrimaryThreatRadar: () => {
    const { fradinho, coca, moura } = get();
    const candidates: ThreatRadarState[] = [];

    if (fradinho.radarAngle !== null && fradinho.radarIntensity > 0.04) {
      const labelKey =
        fradinho.state === 'COUNTING_LOOP'
          ? 'hud.radar_counting'
          : fradinho.state === 'MISCHIEF_PROWL'
            ? 'hud.radar_prowl'
            : 'hud.radar_keyhole';
      candidates.push({
        entity: 'fradinho',
        angle: fradinho.radarAngle,
        intensity: fradinho.radarIntensity,
        labelKey,
      });
    }

    if (coca.radarAngle !== null && coca.radarIntensity > 0.04) {
      const labelKey =
        coca.state === 'STUNNED_BELL'
          ? 'hud.radar_coca_stunned'
          : coca.state === 'COIL_TELEGRAPH' || coca.state === 'CORRIDOR_LUNGE'
            ? 'hud.radar_coca_lunge'
            : 'hud.radar_coca_patrol';
      candidates.push({
        entity: 'coca',
        angle: coca.radarAngle,
        intensity: coca.radarIntensity,
        labelKey,
      });
    }

    if (moura.radarAngle !== null && moura.radarIntensity > 0.04) {
      const labelKey =
        moura.state === 'WRATH_RIPPLE' ? 'hud.radar_moura_wrath' : 'hud.radar_moura_chant';
      candidates.push({
        entity: 'moura',
        angle: moura.radarAngle,
        intensity: moura.radarIntensity,
        labelKey,
      });
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.intensity - a.intensity);
    return candidates[0];
  },

  getCurrentObjectiveKey: () => {
    const { puzzles, inventory } = get();
    if (puzzles.portaoUnbarred) return 'obj.escape_portao';
    if (puzzles.wardICollected && puzzles.wardIICollected && puzzles.wardIIICollected) {
      return 'obj.saguao_ritual';
    }
    if (puzzles.escapeDoorUnlocked) {
      if (!puzzles.adegaDoorUnlocked) return 'obj.salao_piano';
      if (!puzzles.wardICollected) return 'obj.adega_coca';
      if (!puzzles.wardIICollected) return 'obj.cisterna_moura';
      return 'obj.saguao_ritual';
    }
    if (puzzles.wardIIICollected || puzzles.wardIIISpawned) return 'obj.open_saguao';
    if (puzzles.azulejoSolved && !puzzles.migasPlacedOnHearth) return 'obj.migas';
    if (puzzles.armillarySolved && !puzzles.azulejoSolved) return 'obj.azulejo';
    if (puzzles.daguerreotipoDecoded && !puzzles.armillarySolved) return 'obj.armillary';
    if (puzzles.contadorSegredoOpen && !puzzles.daguerreotipoDecoded) return 'obj.daguerreotype';
    if (inventory.includes(ITEM_IDS.DAGUERREOTIPO) && !puzzles.daguerreotipoDecoded) {
      return 'obj.daguerreotype';
    }
    return 'obj.explore';
  },

  getQuickSlots: () => {
    const { inventory, currentRoom } = get();
    const inSubsoloOrSaguao =
      currentRoom === 'adega' || currentRoom === 'cisterna' || currentRoom === 'saguao';
    const priority: ItemId[] = inSubsoloOrSaguao
      ? [
          ITEM_IDS.SINO_SAO_JORGE,
          ITEM_IDS.SAL_GROSSO,
          ITEM_IDS.ALECRIM,
          ITEM_IDS.SIGNO_SAIMAO,
          ITEM_IDS.WARD_I,
          ITEM_IDS.WARD_II,
          ITEM_IDS.WARD_III,
          ITEM_IDS.SELO_CERA,
          ITEM_IDS.MIGAS,
        ]
      : [
          ITEM_IDS.SAL_GROSSO,
          ITEM_IDS.SINO_SAO_JORGE,
          ITEM_IDS.SELO_CERA,
          ITEM_IDS.MIGAS,
          ITEM_IDS.ALECRIM,
          ITEM_IDS.WARD_III,
          ITEM_IDS.SIGNO_SAIMAO,
          ITEM_IDS.WARD_I,
          ITEM_IDS.WARD_II,
        ];

    const slots: (ItemId | null)[] = [];
    for (const id of priority) {
      if (inventory.includes(id) && slots.length < 4) {
        slots.push(id);
      }
    }
    while (slots.length < 4) slots.push(null);
    return slots;
  },

  getSolvedPuzzleCount: () => {
    const p = get().puzzles;
    let count = 0;
    if (p.contadorSegredoOpen) count++;
    if (p.daguerreotipoDecoded) count++;
    if (p.armillarySolved) count++;
    if (p.keyholeWaxSealed) count++;
    if (p.azulejoSolved) count++;
    if (p.migasPlacedOnHearth) count++;
    if (p.relogioSolved) count++;
    if (p.pianoSolved) count++;
    if (p.cocaBanished) count++;
    if (p.mouraAppeased) count++;
    if (p.portaoUnbarred) count++;
    return count;
  },

  getClaimedWardCount: () => {
    const p = get().puzzles;
    return (
      (p.wardICollected || p.wardsSocketed[0] ? 1 : 0) +
      (p.wardIICollected || p.wardsSocketed[1] ? 1 : 0) +
      (p.wardIIICollected || p.wardsSocketed[2] ? 1 : 0)
    );
  },

  startNewGame: () => {
    set({
      screen: 'playing',
      hasStartedRun: true,
      currentRoom: 'biblioteca',
      lanternLevel: 'standard',
      hoverTarget: null,
      inspectingItemId: null,
      inventory: [],
      codexUnlocked: [...DEFAULT_UNLOCKED_CODEX],
      unreadCodexCount: 0,
      puzzles: createInitialPuzzleState(),
      fradinho: createInitialFradinhoState(),
      coca: createInitialCocaState(),
      moura: createInitialMouraState(),
      toasts: [],
      startTimeMs: performance.now(),
      elapsedSeconds: 0,
      mouraFlickerTimer: 0,
    });
    eventBus.emit('game:reset');
  },
}));
