import { createStore } from 'zustand/vanilla';
import {
  ITEM_IDS,
  type BilingualText,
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
  type PuzzleState,
  type ToastMessage,
} from '../types';
import { getBilingual } from '../i18n/translations';
import { eventBus } from '../core/EventBus';

// ============================================================================
// Master Item Catalog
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
    id: 'bestiary_fradinho',
    category: 'bestiary',
    titleKey: 'codex.bestiary_fradinho.title',
    bodyKey: 'codex.bestiary_fradinho.body',
    artImage: './art/concept_antagonists_2.jpg',
  },
  {
    id: 'bestiary_moura',
    category: 'bestiary',
    titleKey: 'codex.bestiary_moura.title',
    bodyKey: 'codex.bestiary_moura.body',
    artImage: './art/concept_antagonists_1.jpg',
  },
  {
    id: 'bestiary_coca',
    category: 'bestiary',
    titleKey: 'codex.bestiary_coca.title',
    bodyKey: 'codex.bestiary_coca.body',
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

// Solvable in exactly 5 clean moves from [1, -1, 2, 0, 3, 5, 6, 4, 7] -> [0,1,2,3,4,5,6,7,-1]
export const INITIAL_AZULEJO_BOARD = [1, -1, 2, 0, 3, 5, 6, 4, 7];

function createInitialPuzzleState(): PuzzleState {
  return {
    contadorDrawersOpen: [false, false, false, false],
    contadorSegredoRevealed: false,
    contadorSegredoOpen: false,
    vitrineUnlocked: false,
    daguerreotipoDecoded: false,
    pocketWatchOpened: false,
    ouroFalsoInspected: false,
    ouroFalsoRejected: false,
    armillaryRings: [0, 2, 5], // Target: [3, 6, 9]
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

// ============================================================================
// Zustand Vanilla Store Definition
// ============================================================================
export interface GameStoreState {
  screen: GameScreen;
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
  toasts: ToastMessage[];
  startTimeMs: number | null;
  elapsedSeconds: number;
  pointerLocked: boolean;
  mouraFlickerTimer: number;

  // Actions
  setScreen: (screen: GameScreen) => void;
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
  pushToast: (keyOrText: string | BilingualText, tone?: ToastMessage['tone'], durationMs?: number) => void;
  pruneToasts: (nowMs: number) => void;
  triggerMouraFlicker: (seconds: number) => void;
  tickTimers: (dt: number) => void;
  getCurrentObjectiveKey: () => string;
  getQuickSlots: () => (ItemId | null)[];
  getSolvedPuzzleCount: () => number;
  startNewGame: () => void;
}

let nextToastId = 1;

export const gameStore = createStore<GameStoreState>((set, get) => ({
  screen: 'title',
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
  codexUnlocked: ['blueprint_overview', 'bestiary_fradinho', 'bestiary_moura', 'bestiary_coca', 'bestiary_lobisomem', 'bestiary_procissao'],
  unreadCodexCount: 0,
  puzzles: createInitialPuzzleState(),
  fradinho: createInitialFradinhoState(),
  toasts: [],
  startTimeMs: null,
  elapsedSeconds: 0,
  pointerLocked: false,
  mouraFlickerTimer: 0,

  setScreen: (screen) =>
    set((s) => ({
      screen,
      startTimeMs: screen === 'playing' && s.startTimeMs === null ? performance.now() : s.startTimeMs,
      unreadCodexCount: screen === 'codex' ? 0 : s.unreadCodexCount,
    })),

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

  pushToast: (keyOrText, tone = 'info', durationMs = 4500) => {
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

  getCurrentObjectiveKey: () => {
    const { puzzles, inventory } = get();
    if (puzzles.wardIIICollected || puzzles.wardIIISpawned) return 'obj.escape';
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
    const inv = get().inventory;
    const priority: ItemId[] = [
      ITEM_IDS.SAL_GROSSO,
      ITEM_IDS.SELO_CERA,
      ITEM_IDS.MIGAS,
      ITEM_IDS.WARD_III,
      ITEM_IDS.SIGNO_SAIMAO,
    ];
    const slots: (ItemId | null)[] = [];
    for (const id of priority) {
      if (inv.includes(id) && slots.length < 4) {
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
    return count;
  },

  startNewGame: () => {
    set({
      screen: 'playing',
      lanternLevel: 'standard',
      hoverTarget: null,
      inspectingItemId: null,
      inventory: [],
      codexUnlocked: [
        'blueprint_overview',
        'bestiary_fradinho',
        'bestiary_moura',
        'bestiary_coca',
        'bestiary_lobisomem',
        'bestiary_procissao',
      ],
      unreadCodexCount: 0,
      puzzles: createInitialPuzzleState(),
      fradinho: createInitialFradinhoState(),
      toasts: [],
      startTimeMs: performance.now(),
      elapsedSeconds: 0,
      mouraFlickerTimer: 0,
    });
    eventBus.emit('game:reset');
  },
}));
