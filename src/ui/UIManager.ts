import './styles.css';
import {
  CODEX_CATALOG,
  ITEM_CATALOG,
  gameStore,
  type GameStoreState,
} from '../state/gameStore';
import { pickLang, t } from '../i18n/translations';
import { eventBus } from '../core/EventBus';
import {
  ITEM_IDS,
  type GameScreen,
  type InteractionVerb,
  type ItemId,
  type Language,
  type LanternLevel,
  type RoomId,
  type ThreatEntityKind,
  type ToastMessage,
} from '../types';

export interface UIManagerCallbacks {
  onPlay: () => void;
  onResume: () => void;
  onReturnHome: () => void;
  onRestart: () => void;
  onQuickSlot: (slotIndex: number) => void;
}

type CodexTab = 'correspondence' | 'bestiary' | 'blueprint';

interface GalleryItem {
  src: string;
  title: { pt: string; en: string };
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    src: './art/concept_salao_nobre.jpg',
    title: {
      pt: 'Salão Nobre e Escadaria de Val-da-Névoa',
      en: 'Grand Salão Nobre & Staircase',
    },
  },
  {
    src: './art/concept_library_puzzles.jpg',
    title: {
      pt: 'Biblioteca — Silhar de Azulejos, Contador e Esfera Armilar',
      en: 'Library — Azulejo Dado, Contador & Armillary Sphere',
    },
  },
  {
    src: './art/concept_antagonists_2.jpg',
    title: {
      pt: 'Estudos Folclóricos: O Fradinho da Mão Furada & O Lobisomem',
      en: 'Folklore Studies: O Fradinho da Mão Furada & O Lobisomem',
    },
  },
  {
    src: './art/concept_antagonists_1.jpg',
    title: {
      pt: 'Estudos Folclóricos: A Coca, A Moura Encantada & A Procissão',
      en: 'Folklore Studies: A Coca, A Moura Encantada & A Procissão',
    },
  },
  {
    src: './art/poster.jpg',
    title: {
      pt: 'Cartaz — O Palácio dos Sete Fados (Sintra, 1884)',
      en: 'Key Art — The Palace of Seven Fates (Sintra, 1884)',
    },
  },
];

const VERB_GLYPHS: Record<InteractionVerb, string> = {
  examine: '👁',
  pickup: '✦',
  rotate: '⟳',
  slide: '⇄',
  use: '❖',
  door: '⌻',
  toggle: '⇅',
};

const LANTERN_ORDER: LanternLevel[] = ['snuffed', 'low', 'standard', 'flare'];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDuration(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export class UIManager {
  private root: HTMLElement;
  private callbacks: UIManagerCallbacks;
  private unsubscribeStore: () => void;
  private unsubscribeSaveEvent: () => void;
  private autosaveTimerId: number | null = null;

  // Persistent layer containers
  private titleLayer: HTMLDivElement;
  private hudLayer: HTMLDivElement;
  private inspectLayer: HTMLDivElement;
  private modalLayer: HTMLDivElement;
  private victoryLayer: HTMLDivElement;
  private lightboxLayer: HTMLDivElement;
  private autosavePillEl: HTMLDivElement;

  // Cached real-time HUD refs (updated without innerHTML thrashing)
  private radarRingEl: HTMLDivElement | null = null;
  private radarArcEl: HTMLDivElement | null = null;
  private radarCueEl: HTMLDivElement | null = null;
  private radarCueTextEl: HTMLSpanElement | null = null;
  private keyholeBarEl: HTMLDivElement | null = null;
  private keyholeFillEl: HTMLDivElement | null = null;
  private mouraVignetteEl: HTMLDivElement | null = null;
  private frostVignetteEl: HTMLDivElement | null = null;
  private moonlightSurgeEl: HTMLDivElement | null = null;
  private hudToastEl: HTMLDivElement | null = null;
  private hudObjectiveEl: HTMLDivElement | null = null;
  private hudReticleEl: HTMLDivElement | null = null;
  private hudReticleGlyphEl: HTMLSpanElement | null = null;
  private hudPromptEl: HTMLDivElement | null = null;
  private hudRoomPillEl: HTMLDivElement | null = null;
  private hudStatusEl: HTMLDivElement | null = null;
  private hudLanternEl: HTMLDivElement | null = null;
  private hudQuickbarEl: HTMLDivElement | null = null;
  private hudTopRightEl: HTMLDivElement | null = null;
  private hudWardTrackerEl: HTMLDivElement | null = null;
  private lastThreatKind: ThreatEntityKind | null = null;

  // Local UI state for modals
  private selectedInventoryId: ItemId | null = null;
  private combiningItemId: ItemId | null = null;
  private activeCodexTab: CodexTab = 'correspondence';
  private selectedCodexEntryId: string | null = null;
  private lightboxImage: GalleryItem | null = null;

  // Dirty-diff keys to prevent needless DOM rebuilds during 60fps tickTimers
  private lastScreen: GameScreen | null = null;
  private lastTitleKey = '';
  private lastHudStaticKey = '';
  private lastWardTrackerKey = '';
  private lastRoomKey = '';
  private lastObjectiveKey = '';
  private lastToastKey = '';
  private lastHoverKey = '';
  private lastLanternKey = '';
  private lastQuickbarKey = '';
  private lastStatusKey = '';
  private lastInspectKey = '';
  private lastModalKey = '';
  private lastVictoryKey = '';
  private lastReducedFlicker: boolean | null = null;

  constructor(root: HTMLElement, callbacks: UIManagerCallbacks) {
    this.root = root;
    this.callbacks = callbacks;

    this.root.innerHTML = '';
    this.titleLayer = this.createLayer('ui-layer title-layer hidden');
    this.hudLayer = this.createLayer('ui-layer hud-layer hidden');
    this.inspectLayer = this.createLayer('ui-layer inspect-layer hidden');
    this.modalLayer = this.createLayer('ui-layer modal-layer hidden');
    this.victoryLayer = this.createLayer('ui-layer victory-layer hidden');
    this.lightboxLayer = this.createLayer('ui-layer lightbox-layer hidden');

    this.autosavePillEl = document.createElement('div');
    this.autosavePillEl.className = 'autosave-pill';
    this.root.appendChild(this.autosavePillEl);

    this.buildHudSkeleton();
    this.bindRootEvents();

    this.unsubscribeSaveEvent = eventBus.on('save:flashed', () => this.flashAutoSave());
    this.unsubscribeStore = gameStore.subscribe((state) => this.sync(state));
    this.sync(gameStore.getState());
  }

  public dispose(): void {
    this.unsubscribeStore();
    this.unsubscribeSaveEvent();
    if (this.autosaveTimerId !== null) {
      window.clearTimeout(this.autosaveTimerId);
      this.autosaveTimerId = null;
    }
    this.root.removeEventListener('click', this.handleClick);
    this.root.removeEventListener('input', this.handleInput);
    this.root.removeEventListener('change', this.handleChange);
    this.root.innerHTML = '';
  }

  private flashAutoSave(): void {
    const lang = gameStore.getState().language;
    this.autosavePillEl.innerHTML = `
      <span class="autosave-quill">✒</span>
      <span>${escapeHtml(t('ui.progress_saved', lang))}</span>
    `;
    this.autosavePillEl.classList.add('visible');
    if (this.autosaveTimerId !== null) {
      window.clearTimeout(this.autosaveTimerId);
    }
    this.autosaveTimerId = window.setTimeout(() => {
      this.autosavePillEl.classList.remove('visible');
      this.autosaveTimerId = null;
    }, 2400);
  }

  private createLayer(className: string): HTMLDivElement {
    const el = document.createElement('div');
    el.className = className;
    this.root.appendChild(el);
    return el;
  }

  // ==========================================================================
  // Main State Synchronization (Diffed Per Slice)
  // ==========================================================================

  private sync(state: GameStoreState): void {
    const lang = state.language;
    if (document.documentElement.lang !== lang) {
      document.documentElement.lang = lang;
    }

    if (this.lastReducedFlicker !== state.settings.reducedFlicker) {
      this.lastReducedFlicker = state.settings.reducedFlicker;
      this.root.classList.toggle('reduced-flicker', state.settings.reducedFlicker);
    }

    const screenChanged = this.lastScreen !== state.screen;
    if (screenChanged) {
      this.lastScreen = state.screen;
      // Clear transient modal states when returning to gameplay
      if (state.screen !== 'inventory') {
        this.combiningItemId = null;
      }
      if (state.screen !== 'codex') {
        this.lightboxImage = null;
        this.renderLightbox();
      }
      this.titleLayer.classList.toggle('hidden', state.screen !== 'title');
      this.hudLayer.classList.toggle('hidden', state.screen !== 'playing');
      this.inspectLayer.classList.toggle('hidden', state.screen !== 'inspecting');
      this.modalLayer.classList.toggle(
        'hidden',
        state.screen !== 'inventory' &&
          state.screen !== 'codex' &&
          state.screen !== 'paused'
      );
      this.victoryLayer.classList.toggle('hidden', state.screen !== 'victory');
    }

    switch (state.screen) {
      case 'title':
        this.syncTitle(state);
        break;
      case 'playing':
        this.syncHud(state);
        break;
      case 'inspecting':
        this.syncInspect(state);
        break;
      case 'inventory':
        this.syncInventoryModal(state);
        break;
      case 'codex':
        this.syncCodexModal(state);
        break;
      case 'paused':
        this.syncPauseModal(state);
        break;
      case 'victory':
        this.syncVictory(state);
        break;
    }
  }

  // ==========================================================================
  // 1. Title Screen
  // ==========================================================================

  private syncTitle(state: GameStoreState): void {
    const key = [
      state.language,
      state.hasStartedRun,
      state.currentRoom,
      state.getClaimedWardCount(),
      state.settings.controlMode,
      state.settings.headBob,
      state.settings.reducedFlicker,
      state.settings.muted,
    ].join('|');
    if (key === this.lastTitleKey) return;
    this.lastTitleKey = key;

    const lang = state.language;
    const ctaHtml = state.hasStartedRun
      ? `
        <button type="button" class="btn-primary" data-action="resume">
          ${escapeHtml(t('ui.continue', lang))}
        </button>
        <button type="button" class="btn-secondary btn-title-secondary" data-action="restart">
          ${escapeHtml(t('ui.new_game', lang))}
        </button>
      `
      : `
        <button type="button" class="btn-primary" data-action="play">
          ${escapeHtml(t('ui.play', lang))}
        </button>
      `;

    const runStatusHtml = state.hasStartedRun
      ? `
        <div class="title-run-status">
          <span>◈ ${escapeHtml(t(`room.${state.currentRoom}`, lang))}</span>
          <span>·</span>
          <span>⚜ ${escapeHtml(t('hud.wards_title', lang))}: ${state.getClaimedWardCount()} / 5</span>
        </div>
      `
      : '';

    this.titleLayer.innerHTML = `
      <div class="title-screen" style="background-image: url('./art/poster.jpg')">
        <div class="title-topbar">
          <div class="title-crest-tag">${escapeHtml(t('game.slice_tag', lang))}</div>
          ${this.renderLangPill(lang)}
        </div>

        <div class="title-content">
          <p class="title-subtitle">${escapeHtml(t('game.subtitle', lang))}</p>
          <h1 class="title-heading">${escapeHtml(t('game.title', lang))}</h1>
          <div class="title-divider"></div>
          <p class="title-premise">${escapeHtml(t('game.premise', lang))}</p>

          ${runStatusHtml}

          <div class="title-cta-row">
            ${ctaHtml}
          </div>

          <div class="title-comfort-card">
            <div class="comfort-row">
              <span class="comfort-label">${escapeHtml(t('ui.control_mode', lang))}</span>
              <div class="segmented-control">
                <button
                  type="button"
                  class="segmented-btn ${state.settings.controlMode === 'pointerlock' ? 'active' : ''}"
                  data-action="set-control-mode"
                  data-mode="pointerlock"
                >
                  ${escapeHtml(t('ui.mode_pointerlock', lang))}
                </button>
                <button
                  type="button"
                  class="segmented-btn ${state.settings.controlMode === 'freecursor' ? 'active' : ''}"
                  data-action="set-control-mode"
                  data-mode="freecursor"
                >
                  ${escapeHtml(t('ui.mode_freecursor', lang))}
                </button>
              </div>
            </div>

            <div class="comfort-row">
              <div class="comfort-toggles">
                <label class="checkbox-pill">
                  <input type="checkbox" data-setting="headBob" ${state.settings.headBob ? 'checked' : ''} />
                  <span>${escapeHtml(t('ui.head_bob', lang))}</span>
                </label>
                <label class="checkbox-pill">
                  <input type="checkbox" data-setting="reducedFlicker" ${state.settings.reducedFlicker ? 'checked' : ''} />
                  <span>${escapeHtml(t('ui.reduced_flicker', lang))}</span>
                </label>
                <label class="checkbox-pill">
                  <input type="checkbox" data-setting="muted" ${state.settings.muted ? 'checked' : ''} />
                  <span>${escapeHtml(t('ui.mute', lang))}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div class="title-controls-strip">
          <span>${escapeHtml(t('controls.move', lang))}</span>
          <span>·</span>
          <span>${escapeHtml(t('controls.crouch', lang))}</span>
          <span>·</span>
          <span>${escapeHtml(t('controls.interact', lang))}</span>
          <span>·</span>
          <span>${escapeHtml(t('controls.lantern', lang))}</span>
          <span>·</span>
          <span>${escapeHtml(t('controls.inventory', lang))}</span>
          <span>·</span>
          <span>${escapeHtml(t('controls.codex', lang))}</span>
          <span>·</span>
          <span>${escapeHtml(t('controls.quickslots', lang))}</span>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // 2. In-Game HUD (Persistent Skeleton + Targeted Updates)
  // ==========================================================================

  private buildHudSkeleton(): void {
    this.hudLayer.innerHTML = `
      <div class="moura-vignette" data-ref="moura-vignette"></div>
      <div class="frost-vignette" data-ref="frost-vignette"></div>

      <div class="radar-ring" data-ref="radar-ring">
        <div class="radar-arc" data-ref="radar-arc"></div>
      </div>

      <div class="radar-cue-pill" data-ref="radar-cue">
        <span data-ref="radar-cue-text"></span>
        <div class="keyhole-progress-bar" data-ref="keyhole-bar">
          <div class="keyhole-progress-fill" data-ref="keyhole-fill"></div>
        </div>
      </div>

      <div class="hud-top-left">
        <div class="objective-card" data-ref="objective"></div>
        <div class="toast-stack" data-ref="toasts"></div>
      </div>

      <div class="hud-top-center">
        <div class="room-pill" data-ref="room-pill"></div>
        <div class="moonlight-surge-pill" data-ref="moonlight-surge"></div>
        <div class="hud-status-slot" data-ref="status"></div>
      </div>

      <div class="hud-top-right-stack">
        <div class="hud-top-right" data-ref="top-right"></div>
        <div class="ward-tracker" data-ref="ward-tracker"></div>
      </div>

      <div class="reticle-anchor">
        <div class="reticle" data-ref="reticle">
          <div class="reticle-dot"></div>
          <div class="reticle-ring">
            <span class="reticle-glyph" data-ref="reticle-glyph"></span>
          </div>
        </div>
        <div class="interaction-prompt hidden" data-ref="prompt"></div>
      </div>

      <div class="hud-bottom-left" data-ref="lantern"></div>
      <div class="hud-bottom-center" data-ref="quickbar"></div>
    `;

    this.mouraVignetteEl = this.hudLayer.querySelector('[data-ref="moura-vignette"]');
    this.frostVignetteEl = this.hudLayer.querySelector('[data-ref="frost-vignette"]');
    this.moonlightSurgeEl = this.hudLayer.querySelector('[data-ref="moonlight-surge"]');
    this.radarRingEl = this.hudLayer.querySelector('[data-ref="radar-ring"]');
    this.radarArcEl = this.hudLayer.querySelector('[data-ref="radar-arc"]');
    this.radarCueEl = this.hudLayer.querySelector('[data-ref="radar-cue"]');
    this.radarCueTextEl = this.hudLayer.querySelector('[data-ref="radar-cue-text"]');
    this.keyholeBarEl = this.hudLayer.querySelector('[data-ref="keyhole-bar"]');
    this.keyholeFillEl = this.hudLayer.querySelector('[data-ref="keyhole-fill"]');
    this.hudObjectiveEl = this.hudLayer.querySelector('[data-ref="objective"]');
    this.hudToastEl = this.hudLayer.querySelector('[data-ref="toasts"]');
    this.hudRoomPillEl = this.hudLayer.querySelector('[data-ref="room-pill"]');
    this.hudStatusEl = this.hudLayer.querySelector('[data-ref="status"]');
    this.hudTopRightEl = this.hudLayer.querySelector('[data-ref="top-right"]');
    this.hudWardTrackerEl = this.hudLayer.querySelector('[data-ref="ward-tracker"]');
    this.hudReticleEl = this.hudLayer.querySelector('[data-ref="reticle"]');
    this.hudReticleGlyphEl = this.hudLayer.querySelector('[data-ref="reticle-glyph"]');
    this.hudPromptEl = this.hudLayer.querySelector('[data-ref="prompt"]');
    this.hudLanternEl = this.hudLayer.querySelector('[data-ref="lantern"]');
    this.hudQuickbarEl = this.hudLayer.querySelector('[data-ref="quickbar"]');
  }

  private syncHud(state: GameStoreState): void {
    const lang = state.language;

    // 1. Top-Right utility bar (language, mute, pause)
    const topRightKey = `${lang}|${state.settings.muted}`;
    if (topRightKey !== this.lastHudStaticKey && this.hudTopRightEl) {
      this.lastHudStaticKey = topRightKey;
      this.hudTopRightEl.innerHTML = `
        ${this.renderLangPill(lang)}
        <button
          type="button"
          class="hud-icon-btn"
          data-action="toggle-mute"
          title="${escapeHtml(t('ui.mute', lang))}"
        >
          ${state.settings.muted ? '🔇' : '🔊'}
        </button>
        <button
          type="button"
          class="hud-icon-btn"
          data-action="open-pause"
          title="${escapeHtml(t('ui.settings', lang))}"
        >
          ⚙ Esc
        </button>
      `;
    }

    // 1b. 5-Ward Medallion Tracker (Top-Right under utility bar)
    const p = state.puzzles;
    const wardKey = [
      lang,
      p.wardICollected,
      p.wardIICollected,
      p.wardIIICollected,
      p.wardIVCollected,
      p.wardVCollected,
      p.wardsSocketed.join(':'),
    ].join('|');
    if (wardKey !== this.lastWardTrackerKey && this.hudWardTrackerEl) {
      this.lastWardTrackerKey = wardKey;
      const wards = [
        {
          icon: '💍',
          shortKey: 'hud.ward_1_short',
          fullKey: 'item.ward_i.name',
          claimed: p.wardICollected || p.wardsSocketed[0],
          socketed: p.wardsSocketed[0],
        },
        {
          icon: '🔱',
          shortKey: 'hud.ward_2_short',
          fullKey: 'item.ward_ii.name',
          claimed: p.wardIICollected || p.wardsSocketed[1],
          socketed: p.wardsSocketed[1],
        },
        {
          icon: '⚜️',
          shortKey: 'hud.ward_3_short',
          fullKey: 'item.ward_iii.name',
          claimed: p.wardIIICollected || p.wardsSocketed[2],
          socketed: p.wardsSocketed[2],
        },
        {
          icon: '💎',
          shortKey: 'hud.ward_4_short',
          fullKey: 'item.ward_iv.name',
          claimed: p.wardIVCollected || p.wardsSocketed[3],
          socketed: p.wardsSocketed[3],
        },
        {
          icon: '✝️',
          shortKey: 'hud.ward_5_short',
          fullKey: 'item.ward_v.name',
          claimed: p.wardVCollected || p.wardsSocketed[4],
          socketed: p.wardsSocketed[4],
        },
      ];
      this.hudWardTrackerEl.innerHTML = `
        <div class="ward-tracker-header">
          ${escapeHtml(t('hud.wards_title', lang))} · ${state.getClaimedWardCount()}/5
        </div>
        <div class="ward-medallions">
          ${wards
            .map(
              (w) => `
              <div
                class="ward-medallion ${w.socketed ? 'socketed' : w.claimed ? 'claimed' : 'locked'}"
                title="${escapeHtml(t(w.fullKey, lang))}"
              >
                <span class="ward-medallion-icon">${w.icon}</span>
                <span class="ward-medallion-label">${escapeHtml(t(w.shortKey, lang))}</span>
                ${w.socketed ? '<span class="ward-socket-check">✓</span>' : ''}
              </div>
            `
            )
            .join('')}
        </div>
      `;
    }

    // 1c. Current Room Pill (Top-Center)
    const roomKey = `${lang}|${state.currentRoom}`;
    if (roomKey !== this.lastRoomKey && this.hudRoomPillEl) {
      this.lastRoomKey = roomKey;
      this.hudRoomPillEl.innerHTML = `
        <span class="room-pill-glyph">◈</span>
        <span class="room-pill-name">${escapeHtml(t(`room.${state.currentRoom}`, lang))}</span>
      `;
    }

    // 2. Objective card
    const objKey = state.getCurrentObjectiveKey();
    const fullObjKey = `${lang}|${objKey}`;
    if (fullObjKey !== this.lastObjectiveKey && this.hudObjectiveEl) {
      this.lastObjectiveKey = fullObjKey;
      this.hudObjectiveEl.innerHTML = `
        <div class="objective-eyebrow">${escapeHtml(t('hud.objective_label', lang))}</div>
        <div class="objective-text">${escapeHtml(t(objKey, lang))}</div>
      `;
    }

    // 3. Toasts
    const toastKey = `${lang}|${state.toasts.map((m) => m.id).join(',')}`;
    if (toastKey !== this.lastToastKey && this.hudToastEl) {
      this.lastToastKey = toastKey;
      this.hudToastEl.innerHTML = this.renderToastsHtml(state.toasts, lang);
    }

    // 4. Pointer lock / Free-cursor banner
    const statusKey = `${lang}|${state.settings.controlMode}|${state.pointerLocked}`;
    if (statusKey !== this.lastStatusKey && this.hudStatusEl) {
      this.lastStatusKey = statusKey;
      if (state.settings.controlMode === 'freecursor') {
        this.hudStatusEl.innerHTML = `<div class="status-banner">${escapeHtml(
          t('ui.freecursor_hint', lang)
        )}</div>`;
      } else if (!state.pointerLocked) {
        this.hudStatusEl.innerHTML = `<div class="status-banner">${escapeHtml(
          t('ui.click_to_lock', lang)
        )}</div>`;
      } else {
        this.hudStatusEl.innerHTML = '';
      }
    }

    // 5. Center Reticle & Bilingual Interaction Prompt
    const hover = state.hoverTarget;
    const hoverKey = hover
      ? `${lang}|${hover.id}|${hover.verb}|${pickLang(hover.label, lang)}|${
          hover.hint ? pickLang(hover.hint, lang) : ''
        }`
      : `${lang}|none`;
    if (hoverKey !== this.lastHoverKey && this.hudReticleEl && this.hudPromptEl) {
      this.lastHoverKey = hoverKey;
      if (hover) {
        this.hudReticleEl.className = `reticle verb-active verb-${hover.verb}`;
        if (this.hudReticleGlyphEl) {
          this.hudReticleGlyphEl.textContent = VERB_GLYPHS[hover.verb] ?? '✦';
        }
        const verbText = t(`verb.${hover.verb}`, lang);
        const labelText = pickLang(hover.label, lang);
        const hintHtml = hover.hint
          ? `<div class="prompt-hint">${escapeHtml(pickLang(hover.hint, lang))}</div>`
          : '';
        this.hudPromptEl.classList.remove('hidden');
        this.hudPromptEl.innerHTML = `
          <div class="prompt-main">
            <span class="keycap">E</span>
            <span class="prompt-verb">${escapeHtml(verbText)}</span>
            <span>${escapeHtml(labelText)}</span>
          </div>
          ${hintHtml}
        `;
      } else {
        this.hudReticleEl.className = 'reticle';
        if (this.hudReticleGlyphEl) {
          this.hudReticleGlyphEl.textContent = '';
        }
        this.hudPromptEl.classList.add('hidden');
      }
    }

    // 6. Brass Oil Lantern Wick Gauge
    const lanternKey = `${lang}|${state.lanternLevel}`;
    if (lanternKey !== this.lastLanternKey && this.hudLanternEl) {
      this.lastLanternKey = lanternKey;
      const lvlIdx = LANTERN_ORDER.indexOf(state.lanternLevel);
      const bars = LANTERN_ORDER.map(
        (_, i) => `<span class="lantern-bar ${i <= lvlIdx && lvlIdx > 0 ? 'lit' : ''}"></span>`
      ).join('');
      this.hudLanternEl.innerHTML = `
        <div
          class="lantern-widget level-${state.lanternLevel}"
          data-action="cycle-lantern"
          title="${escapeHtml(t('controls.lantern', lang))}"
        >
          <div class="lantern-globe">
            <div class="lantern-flame"></div>
          </div>
          <div class="lantern-meta">
            <div class="lantern-title">${escapeHtml(t('lantern.title', lang))}</div>
            <div class="lantern-state-label">${escapeHtml(
              t(`lantern.${state.lanternLevel}`, lang)
            )}</div>
            <div class="lantern-bars">${bars}</div>
            <div class="lantern-hint">${escapeHtml(t('controls.lantern', lang))}</div>
          </div>
        </div>
      `;
    }

    // 7. Bottom-Center Quick-Slot Bar & Satchel/Codex Buttons
    const quickSlots = state.getQuickSlots();
    const quickKey = `${lang}|${quickSlots.join(',')}|${state.inventory.length}|${state.unreadCodexCount}`;
    if (quickKey !== this.lastQuickbarKey && this.hudQuickbarEl) {
      this.lastQuickbarKey = quickKey;
      const slotsHtml = quickSlots
        .map((itemId, idx) => {
          if (!itemId) {
            return `
              <button type="button" class="quickslot" data-action="quickslot" data-slot="${idx}">
                <span class="quickslot-key">${idx + 1}</span>
                <span class="quickslot-icon" style="opacity:0.22">·</span>
              </button>
            `;
          }
          const item = ITEM_CATALOG[itemId];
          const itemName = t(item.nameKey, lang);
          return `
            <button
              type="button"
              class="quickslot filled ${item.isWard ? 'is-ward' : ''}"
              data-action="quickslot"
              data-slot="${idx}"
              title="${escapeHtml(itemName)}"
            >
              <span class="quickslot-key">${idx + 1}</span>
              <span class="quickslot-icon">${item.icon}</span>
              <span class="quickslot-name">${escapeHtml(itemName)}</span>
            </button>
          `;
        })
        .join('');

      const invBadge =
        state.inventory.length > 0
          ? `<span class="hud-badge neutral">${state.inventory.length}</span>`
          : '';
      const codexBadge =
        state.unreadCodexCount > 0
          ? `<span class="hud-badge">${state.unreadCodexCount}</span>`
          : '';

      this.hudQuickbarEl.innerHTML = `
        <div class="quickslot-bar">
          ${slotsHtml}
          <div class="quickslot-divider"></div>
          <button
            type="button"
            class="hud-drawer-btn"
            data-action="open-inventory"
            title="${escapeHtml(t('controls.inventory', lang))}"
          >
            ${invBadge}
            <span class="btn-glyph">🎒</span>
            <span class="btn-label">${escapeHtml(
              pickLang({ pt: 'Alforge [I]', en: 'Satchel [I]' }, lang)
            )}</span>
          </button>
          <button
            type="button"
            class="hud-drawer-btn"
            data-action="open-codex"
            title="${escapeHtml(t('controls.codex', lang))}"
          >
            ${codexBadge}
            <span class="btn-glyph">📖</span>
            <span class="btn-label">${escapeHtml(
              pickLang({ pt: 'Códice [J]', en: 'Codex [J]' }, lang)
            )}</span>
          </button>
        </div>
      `;
    }

    // 8. Real-time Directional Audio Telegraph Radar (zero innerHTML rebuilds)
    this.updateRealtimeOverlays(state);
  }

  private applyThreatClass(entity: ThreatEntityKind): void {
    const allClasses = [
      'threat-fradinho',
      'threat-coca',
      'threat-moura',
      'threat-lobisomem',
      'threat-procissao',
    ];
    if (this.radarRingEl) {
      this.radarRingEl.classList.remove(...allClasses);
      this.radarRingEl.classList.add(`threat-${entity}`);
    }
    if (this.radarCueEl) {
      this.radarCueEl.classList.remove(...allClasses);
      this.radarCueEl.classList.add(`threat-${entity}`);
    }
    this.lastThreatKind = entity;
  }

  private updateRealtimeOverlays(state: GameStoreState): void {
    const lang = state.language;
    const primary = state.getPrimaryThreatRadar();

    if (this.radarRingEl && this.radarArcEl) {
      if (primary && primary.intensity > 0.03) {
        if (this.lastThreatKind !== primary.entity) {
          this.applyThreatClass(primary.entity);
        }
        const deg = (primary.angle * 180) / Math.PI;
        this.radarRingEl.style.opacity = String(Math.min(1, primary.intensity * 0.96));
        this.radarArcEl.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      } else {
        this.radarRingEl.style.opacity = '0';
      }
    }

    if (this.radarCueEl && this.radarCueTextEl && this.keyholeBarEl && this.keyholeFillEl) {
      let cueText = '';
      let cueEntity: ThreatEntityKind | null = primary?.entity ?? null;
      if (primary && primary.intensity > 0.12) {
        cueText = t(primary.labelKey, lang);
      } else if (state.fradinho.state === 'KEYHOLE_PROBE' && !state.fradinho.pacified) {
        cueText = t('hud.radar_keyhole', lang);
        cueEntity = 'fradinho';
      } else if (state.fradinho.state === 'COUNTING_LOOP' && !state.fradinho.pacified) {
        cueText = t('hud.radar_counting', lang);
        cueEntity = 'fradinho';
      } else if (state.coca.state === 'STUNNED_BELL' && !state.coca.banished) {
        cueText = t('hud.radar_coca_stunned', lang);
        cueEntity = 'coca';
      } else if (state.procissao.state === 'WARNING_GAZE' && !state.procissao.absolved) {
        cueText = t('hud.radar_procissao_gaze', lang);
        cueEntity = 'procissao';
      } else if (
        state.lobisomem.moonlightSurge &&
        !state.lobisomem.resolved &&
        (state.currentRoom === 'salao_baile' ||
          state.currentRoom === 'aposentos' ||
          state.currentRoom === 'torreao')
      ) {
        cueText = t('hud.radar_lobisomem_surge', lang);
        cueEntity = 'lobisomem';
      }

      if (cueEntity && this.lastThreatKind !== cueEntity) {
        this.applyThreatClass(cueEntity);
      }

      this.radarCueEl.classList.toggle('visible', cueText.length > 0);
      if (cueText) {
        this.radarCueTextEl.textContent = cueText;
      }

      const showKeyhole =
        (!primary || primary.entity === 'fradinho') &&
        state.fradinho.state === 'KEYHOLE_PROBE' &&
        state.fradinho.keyholeProgress > 0.01 &&
        !state.fradinho.pacified;
      const showCocaStun =
        primary?.entity === 'coca' &&
        state.coca.state === 'STUNNED_BELL' &&
        state.coca.stunTimer > 0.05 &&
        !state.coca.banished;

      this.keyholeBarEl.classList.toggle('visible', showKeyhole || showCocaStun);
      if (showKeyhole) {
        this.keyholeFillEl.style.width = `${Math.round(
          Math.max(0, Math.min(1, state.fradinho.keyholeProgress)) * 100
        )}%`;
      } else if (showCocaStun) {
        this.keyholeFillEl.style.width = `${Math.round(
          Math.max(0, Math.min(1, state.coca.stunTimer / 7)) * 100
        )}%`;
      }
    }

    if (this.moonlightSurgeEl) {
      const showSurge =
        state.lobisomem.moonlightSurge &&
        !state.lobisomem.resolved &&
        (state.currentRoom === 'salao_baile' ||
          state.currentRoom === 'aposentos' ||
          state.currentRoom === 'torreao' ||
          state.currentRoom === 'saguao');
      this.moonlightSurgeEl.classList.toggle('visible', showSurge);
      if (showSurge) {
        const surgeLabel = pickLang(
          { pt: '☾ Surto de Luar Ativo', en: '☾ Moonlight Surge Active' },
          lang
        );
        if (this.moonlightSurgeEl.textContent !== surgeLabel) {
          this.moonlightSurgeEl.textContent = surgeLabel;
        }
      }
    }

    if (this.mouraVignetteEl) {
      if (state.mouraFlickerTimer > 0) {
        const base = Math.min(1, state.mouraFlickerTimer / 1.5);
        const pulse = state.settings.reducedFlicker
          ? 0.45 * base
          : (0.55 + 0.35 * Math.sin(performance.now() * 0.018)) * base;
        this.mouraVignetteEl.style.opacity = pulse.toFixed(2);
      } else {
        this.mouraVignetteEl.style.opacity = '0';
      }
    }

    if (this.frostVignetteEl) {
      const frost = state.procissao.absolved ? 0 : Math.max(0, Math.min(1, state.procissao.frostIntensity));
      if (frost > 0.02) {
        const pulse = state.settings.reducedFlicker
          ? frost * 0.72
          : frost * (0.78 + 0.22 * Math.sin(performance.now() * 0.008));
        this.frostVignetteEl.style.opacity = pulse.toFixed(2);
      } else {
        this.frostVignetteEl.style.opacity = '0';
      }
    }
  }

  // ==========================================================================
  // 3. 3D Inspection Overlay HUD (Pointer-Events Transparent Over Canvas)
  // ==========================================================================

  private syncInspect(state: GameStoreState): void {
    const lang = state.language;
    const itemId = state.inspectingItemId;
    const toastSig = state.toasts.map((m) => m.id).join(',');
    const key = `${lang}|${itemId ?? 'none'}|${toastSig}`;
    if (key === this.lastInspectKey) return;
    this.lastInspectKey = key;

    const item = itemId ? ITEM_CATALOG[itemId] : null;
    const name = item ? t(item.nameKey, lang) : '';
    const desc = item ? t(item.descKey, lang) : '';

    this.inspectLayer.innerHTML = `
      <div class="inspect-overlay">
        <div class="inspect-header">
          <div class="inspect-info">
            <div class="inspect-title-row">
              <span class="inspect-icon">${item?.icon ?? '✦'}</span>
              <h2 class="inspect-name">${escapeHtml(name)}</h2>
            </div>
            <p class="inspect-desc">${escapeHtml(desc)}</p>
          </div>
          <div class="inspect-actions">
            ${this.renderLangPill(lang)}
            <button type="button" class="btn-secondary" data-action="close-inspect">
              ${escapeHtml(t('ui.close', lang))} [Esc]
            </button>
          </div>
        </div>

        <div class="inspect-toasts">
          <div class="toast-stack">${this.renderToastsHtml(state.toasts, lang)}</div>
        </div>

        <div class="inspect-footer">
          <div class="inspect-controls-pill">
            ${escapeHtml(t('hud.inspect_controls', lang))}
          </div>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // 4. Inventory & Crafting Modal
  // ==========================================================================

  private syncInventoryModal(state: GameStoreState): void {
    const lang = state.language;
    const inv = state.inventory;

    if (!this.selectedInventoryId || !inv.includes(this.selectedInventoryId)) {
      this.selectedInventoryId = inv[0] ?? null;
    }
    if (this.combiningItemId && !inv.includes(this.combiningItemId)) {
      this.combiningItemId = null;
    }

    const toastSig = state.toasts.map((m) => m.id).join(',');
    const key = `inv|${lang}|${inv.join(',')}|${this.selectedInventoryId ?? ''}|${
      this.combiningItemId ?? ''
    }|${toastSig}`;
    if (key === this.lastModalKey) return;
    this.lastModalKey = key;

    const selectedItem = this.selectedInventoryId
      ? ITEM_CATALOG[this.selectedInventoryId]
      : null;

    const combineBanner = this.combiningItemId
      ? `
        <div class="combine-banner">
          <span>
            ${ITEM_CATALOG[this.combiningItemId].icon}
            <strong>${escapeHtml(t(ITEM_CATALOG[this.combiningItemId].nameKey, lang))}</strong>
            — ${escapeHtml(t('hud.combine_hint', lang))}
          </span>
          <button type="button" class="btn-ghost" data-action="cancel-combine">
            ${escapeHtml(t('ui.cancel_combine', lang))}
          </button>
        </div>
      `
      : '';

    const gridHtml =
      inv.length === 0
        ? `<div class="empty-state">${escapeHtml(t('hud.inventory_empty', lang))}</div>`
        : inv
            .map((id) => {
              const item = ITEM_CATALOG[id];
              const isSelected = id === this.selectedInventoryId;
              const isCombiningSource = id === this.combiningItemId;
              const isCandidate = Boolean(this.combiningItemId && id !== this.combiningItemId);
              return `
                <button
                  type="button"
                  class="inv-card ${isSelected ? 'selected' : ''} ${
                    isCombiningSource ? 'combining-source' : ''
                  } ${isCandidate ? 'combine-candidate' : ''}"
                  data-action="select-item"
                  data-item-id="${id}"
                >
                  ${
                    item.isWard
                      ? `<span class="ward-tag">${escapeHtml(
                          pickLang({ pt: 'MARCA', en: 'WARD' }, lang)
                        )}</span>`
                      : ''
                  }
                  <span class="inv-card-icon">${item.icon}</span>
                  <span class="inv-card-name">${escapeHtml(t(item.nameKey, lang))}</span>
                </button>
              `;
            })
            .join('');

    const detailHtml = selectedItem
      ? `
        <div class="inv-detail">
          <div>
            <div class="inv-detail-header">
              <span class="inv-detail-icon">${selectedItem.icon}</span>
              <h3 class="inv-detail-name">${escapeHtml(t(selectedItem.nameKey, lang))}</h3>
            </div>
            <p class="inv-detail-desc">${escapeHtml(t(selectedItem.descKey, lang))}</p>
          </div>
          <div class="inv-detail-actions">
            ${
              selectedItem.inspectable
                ? `<button type="button" class="btn-primary" data-action="inspect-item" data-item-id="${selectedItem.id}">
                    ${escapeHtml(t('ui.inspect_3d', lang))}
                  </button>`
                : ''
            }
            ${
              inv.length >= 2
                ? `<button
                    type="button"
                    class="btn-secondary ${this.combiningItemId === selectedItem.id ? 'active-state' : ''}"
                    data-action="start-combine"
                    data-item-id="${selectedItem.id}"
                  >
                    ${escapeHtml(
                      this.combiningItemId === selectedItem.id
                        ? t('ui.cancel_combine', lang)
                        : t('ui.combine', lang)
                    )}
                  </button>`
                : ''
            }
            ${
              selectedItem.quickSlotEligible
                ? `<button type="button" class="btn-secondary" data-action="use-item" data-item-id="${selectedItem.id}">
                    ${escapeHtml(t('ui.use', lang))}
                  </button>`
                : ''
            }
          </div>
        </div>
      `
      : `<div class="inv-detail"><div class="empty-state">${escapeHtml(
          t('hud.inventory_empty', lang)
        )}</div></div>`;

    const toastsHtml =
      state.toasts.length > 0
        ? `<div class="toast-stack" style="margin-bottom:14px">${this.renderToastsHtml(
            state.toasts,
            lang
          )}</div>`
        : '';

    this.modalLayer.innerHTML = `
      <div class="modal-backdrop" data-action="backdrop-close">
        <div class="modal-panel" data-stop-propagation="true">
          <div class="modal-header">
            <h2 class="modal-title">${escapeHtml(t('hud.inventory_title', lang))}</h2>
            <div class="modal-header-right">
              ${this.renderLangPill(lang)}
              <button type="button" class="btn-ghost" data-action="resume">
                ${escapeHtml(t('ui.close', lang))} [Esc]
              </button>
            </div>
          </div>
          <div class="modal-body">
            ${toastsHtml}
            ${combineBanner}
            <div class="inventory-layout">
              <div class="inventory-grid">${gridHtml}</div>
              ${detailHtml}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // 5. Palace Codex Modal (Correspondence, Folklore Bestiary, Blueprint & Gallery)
  // ==========================================================================

  private syncCodexModal(state: GameStoreState): void {
    const lang = state.language;
    const tab = this.activeCodexTab;
    const p = state.puzzles;
    const puzzleSig = [
      state.currentRoom,
      p.contadorSegredoOpen,
      p.daguerreotipoDecoded,
      p.armillarySolved,
      p.vitrineUnlocked,
      p.keyholeWaxSealed,
      p.azulejoSolved,
      p.migasPlacedOnHearth,
      p.secretBookcaseOpen,
      p.wardIIICollected,
      p.escapeDoorUnlocked,
      p.sinoCollected,
      p.relogioSolved,
      p.mirrorsDraped[0],
      p.mirrorsDraped[1],
      p.pianoSolved,
      p.adegaDoorUnlocked,
      p.adegaMirrorAligned,
      p.cocaBanished,
      p.wardICollected,
      p.mouraAppeased,
      p.wardIICollected,
      p.capelaBrazierLit,
      p.capelaBellTolls,
      p.procissaoAbsolved,
      p.wardVCollected,
      p.aposentosDrapesClosed,
      p.casacaInverted,
      p.lobisomemResolved,
      p.wardIVCollected,
      p.masterArmillaryAligned,
      p.wardsSocketed.join(':'),
      p.portaoUnbarred,
      state.inventory.includes(ITEM_IDS.FEIXE_PURIFICACAO),
      state.lobisomem.resolved,
      state.procissao.absolved,
    ].join(',');

    const key = `codex|${lang}|${tab}|${this.selectedCodexEntryId ?? ''}|${state.codexUnlocked.join(
      ','
    )}|${puzzleSig}`;
    if (key === this.lastModalKey) return;
    this.lastModalKey = key;

    let bodyHtml = '';
    if (tab === 'correspondence' || tab === 'bestiary') {
      const entries = CODEX_CATALOG.filter((e) => e.category === tab);
      const firstUnlocked = entries.find((e) => state.codexUnlocked.includes(e.id));
      const activeEntry =
        entries.find(
          (e) =>
            e.id === this.selectedCodexEntryId && state.codexUnlocked.includes(e.id)
        ) ?? firstUnlocked;

      if (activeEntry) {
        this.selectedCodexEntryId = activeEntry.id;
      }

      const getBestiaryStatusPill = (entryId: string): string => {
        if (entryId === 'bestiary_fradinho') {
          return p.migasPlacedOnHearth || state.fradinho.pacified
            ? `<span class="bestiary-status resolved">${escapeHtml(
                pickLang({ pt: '✓ Apaziguado', en: '✓ Pacified' }, lang)
              )}</span>`
            : `<span class="bestiary-status active-threat">${escapeHtml(
                pickLang({ pt: '● Ativo', en: '● Active' }, lang)
              )}</span>`;
        }
        if (entryId === 'bestiary_coca') {
          return p.cocaBanished || state.coca.banished
            ? `<span class="bestiary-status resolved">${escapeHtml(
                pickLang({ pt: '✓ Banida', en: '✓ Banished' }, lang)
              )}</span>`
            : `<span class="bestiary-status active-threat amber">${escapeHtml(
                pickLang({ pt: '● Ativa', en: '● Active' }, lang)
              )}</span>`;
        }
        if (entryId === 'bestiary_moura') {
          return p.mouraAppeased || state.moura.appeased
            ? `<span class="bestiary-status resolved">${escapeHtml(
                pickLang({ pt: '✓ Libertada', en: '✓ Appeased' }, lang)
              )}</span>`
            : `<span class="bestiary-status active-threat emerald">${escapeHtml(
                pickLang({ pt: '● Ativa', en: '● Active' }, lang)
              )}</span>`;
        }
        if (entryId === 'bestiary_lobisomem') {
          return p.lobisomemResolved || state.lobisomem.resolved
            ? `<span class="bestiary-status resolved">${escapeHtml(
                pickLang({ pt: '✓ Fado Quebrado', en: '✓ Fado Broken' }, lang)
              )}</span>`
            : `<span class="bestiary-status active-threat silver">${escapeHtml(
                pickLang({ pt: '● Ativo', en: '● Active' }, lang)
              )}</span>`;
        }
        if (entryId === 'bestiary_procissao') {
          return p.procissaoAbsolved || state.procissao.absolved
            ? `<span class="bestiary-status resolved">${escapeHtml(
                pickLang({ pt: '✓ Absolvida', en: '✓ Absolved' }, lang)
              )}</span>`
            : `<span class="bestiary-status active-threat violet">${escapeHtml(
                pickLang({ pt: '● Em Marcha', en: '● Marching' }, lang)
              )}</span>`;
        }
        return '';
      };

      const listHtml = entries
        .map((entry) => {
          const unlocked = state.codexUnlocked.includes(entry.id);
          const isActive = activeEntry?.id === entry.id;
          if (!unlocked) {
            return `
              <button type="button" class="codex-list-item locked" disabled>
                🔒 ${escapeHtml(
                  pickLang(
                    { pt: 'Pista por descobrir…', en: 'Undiscovered clue…' },
                    lang
                  )
                )}
              </button>
            `;
          }
          const statusPill = tab === 'bestiary' ? getBestiaryStatusPill(entry.id) : '';
          return `
            <button
              type="button"
              class="codex-list-item ${isActive ? 'active' : ''}"
              data-action="select-codex-entry"
              data-entry-id="${entry.id}"
            >
              <span class="codex-item-title">${escapeHtml(t(entry.titleKey, lang))}</span>
              ${statusPill}
            </button>
          `;
        })
        .join('');

      const detailHtml = activeEntry
        ? `
          <article class="parchment-page">
            ${
              activeEntry.artImage
                ? `<div class="bestiary-art-frame">
                    <img src="${activeEntry.artImage}" alt="${escapeHtml(
                      t(activeEntry.titleKey, lang)
                    )}" />
                  </div>`
                : ''
            }
            <h3>${escapeHtml(t(activeEntry.titleKey, lang))}</h3>
            <div class="parchment-body">${escapeHtml(t(activeEntry.bodyKey, lang))}</div>
          </article>
        `
        : `
          <div class="parchment-page">
            <h3>${escapeHtml(t('hud.tab_correspondence', lang))}</h3>
            <p class="parchment-body">${escapeHtml(
              pickLang(
                {
                  pt: 'Ainda não recolheu cartas nem pistas. Inspecione a carta selada sobre a secretária da Biblioteca.',
                  en: 'No letters or clues logged yet. Inspect the crimson-sealed letter on the Library desk.',
                },
                lang
              )
            )}</p>
          </div>
        `;

      bodyHtml = `
        <div class="codex-split">
          <div class="codex-list">${listHtml}</div>
          ${detailHtml}
        </div>
      `;
    } else {
      // Expanded 7-Room Interactive Palace Blueprint + Overview + Concept Gallery
      const overview = CODEX_CATALOG.find((e) => e.id === 'blueprint_overview');
      const check = (done: boolean, label: { pt: string; en: string }, isWard = false) =>
        `<div class="wing-check ${done ? 'done' : ''} ${isWard ? 'ward-check' : ''}">
          <span>${done ? '✓' : isWard ? '◆' : '○'}</span>
          <span>${escapeHtml(pickLang(label, lang))}</span>
        </div>`;

      const roomCard = (room: RoomId, numeral: string, checksHtml: string) => {
        const isCurrent = state.currentRoom === room;
        return `
          <div class="wing-room-box ${isCurrent ? 'current-room' : ''}">
            <div class="wing-room-header">
              <h4>${numeral}. ${escapeHtml(t(`room.${room}`, lang))}</h4>
              ${
                isCurrent
                  ? `<span class="current-room-tag">${escapeHtml(
                      pickLang({ pt: '● Aqui', en: '● Here' }, lang)
                    )}</span>`
                  : ''
              }
            </div>
            ${checksHtml}
          </div>
        `;
      };

      const socketedCount = p.wardsSocketed.filter(Boolean).length;
      const galleryHtml = GALLERY_ITEMS.map(
        (item, idx) => `
          <div class="gallery-card" data-action="open-lightbox" data-gallery-idx="${idx}">
            <img src="${item.src}" alt="${escapeHtml(pickLang(item.title, lang))}" />
            <div class="gallery-caption">${escapeHtml(pickLang(item.title, lang))}</div>
          </div>
        `
      ).join('');

      bodyHtml = `
        <div class="blueprint-grid">
          <div class="wing-map-card">
            <h3 class="wing-map-title">${escapeHtml(
              pickLang(
                {
                  pt: 'Planta Completa do Palácio — 4 Pisos · 11 Espaços (Tempo Real)',
                  en: 'Complete Palace Blueprint — 4 Tiers · 11 Spaces (Live)',
                },
                lang
              )
            )}</h3>

            <div class="wing-floor-label torreao">${escapeHtml(
              pickLang(
                { pt: 'Nível 4 (+3,2 m) — Torreão & Observatório', en: 'Tier 4 (+3.2 m) — Torreão & Observatory' },
                lang
              )
            )}</div>
            <div class="wing-rooms wing-rooms-single">
              ${roomCard(
                'torreao',
                'XI',
                [
                  check(p.casacaInverted || p.lobisomemResolved, {
                    pt: 'Casaca de Dom Afonso Recolhida / Invertida',
                    en: 'Dom Afonso’s Coat Found / Inverted',
                  }),
                  check(
                    p.masterArmillaryAligned,
                    {
                      pt: 'Esfera Armilar Mestre Alinhada (Feixe Dourado)',
                      en: 'Master Armillary Aligned (Golden Beam)',
                    },
                    true
                  ),
                ].join('')
              )}
            </div>

            <div class="wing-floor-label">${escapeHtml(
              pickLang(
                { pt: 'Nível 3 (0 m) — Andar Nobre', en: 'Tier 3 (0 m) — Noble Floor' },
                lang
              )
            )}</div>
            <div class="wing-rooms wing-rooms-upper">
              ${roomCard(
                'biblioteca',
                'I',
                [
                  check(p.keyholeWaxSealed, {
                    pt: 'Fechadura Selada a Lacre',
                    en: 'Keyhole Wax-Sealed',
                  }),
                  check(p.azulejoSolved, {
                    pt: 'Silhar de Azulejos (I–VIII)',
                    en: 'Azulejo Sliding Mosaic',
                  }),
                  check(p.migasPlacedOnHearth, {
                    pt: 'Oferenda de Migas na Lareira',
                    en: 'Migas Offering at Hearth',
                  }),
                  check(
                    p.wardIIICollected || p.wardsSocketed[2],
                    {
                      pt: 'Marca III — Chave do Fradinho',
                      en: 'Ward III — Fradinho Key',
                    },
                    true
                  ),
                ].join('')
              )}

              ${roomCard(
                'gabinete',
                'II',
                [
                  check(p.contadorSegredoOpen, {
                    pt: 'Segredo do Contador (II & IV)',
                    en: 'Contador Secret (II & IV)',
                  }),
                  check(p.daguerreotipoDecoded, {
                    pt: 'Daguerreótipo Decifrado (III·VI·IX)',
                    en: 'Daguerreotype Decoded',
                  }),
                  check(p.armillarySolved, {
                    pt: 'Esfera Armilar Alinhada',
                    en: 'Brass Armillary Aligned',
                  }),
                  check(p.vitrineUnlocked, {
                    pt: 'Cristaleira Destrancada',
                    en: 'Display Vitrine Unlocked',
                  }),
                ].join('')
              )}

              ${roomCard(
                'escada_servico',
                'III',
                [
                  check(p.secretBookcaseOpen, {
                    pt: 'Estante Neo-Manuelina Aberta',
                    en: 'Neo-Manueline Bookcase Open',
                  }),
                  check(p.escapeDoorUnlocked, {
                    pt: 'Acesso ao Saguão Destrancado',
                    en: 'Door to Saguão Unlocked',
                  }),
                ].join('')
              )}

              ${roomCard(
                'salao_baile',
                'IV',
                [
                  check(p.mirrorsDraped[0] && p.mirrorsDraped[1], {
                    pt: 'Espelhos Tremó Cobertos',
                    en: 'Tremó Mirrors Draped',
                  }),
                  check(p.pianoSolved, {
                    pt: 'Modinha no Piano Erard',
                    en: 'Erard Piano Modinha',
                  }),
                  check(p.adegaDoorUnlocked, {
                    pt: 'Grade da Adega Destrancada',
                    en: 'Adega Cellar Gate Unlocked',
                  }),
                ].join('')
              )}

              ${roomCard(
                'aposentos',
                'V',
                [
                  check(p.aposentosDrapesClosed, {
                    pt: 'Cortinados Verdes Fechados',
                    en: 'Green Velvet Drapes Shut',
                  }),
                  check(p.lobisomemResolved, {
                    pt: 'Fado de Dom Afonso Quebrado',
                    en: 'Dom Afonso’s Fado Broken',
                  }),
                  check(
                    p.wardIVCollected || p.wardsSocketed[3],
                    {
                      pt: 'Marca IV — Anel de Sinete',
                      en: 'Ward IV — Signet Ring',
                    },
                    true
                  ),
                ].join('')
              )}
            </div>

            <div class="wing-floor-label ground">${escapeHtml(
              pickLang(
                { pt: 'Nível 2 (0 m) — Piso Térreo', en: 'Tier 2 (0 m) — Ground Floor' },
                lang
              )
            )}</div>
            <div class="wing-rooms wing-rooms-subsolo">
              ${roomCard(
                'saguao',
                'VI',
                [
                  check(p.sinoCollected, {
                    pt: 'Sino de São Jorge Recolhido',
                    en: 'Bell of São Jorge Collected',
                  }),
                  check(p.relogioSolved, {
                    pt: 'Relógio de Caixa Alta (00:00)',
                    en: 'Grandfather Clock (00:00)',
                  }),
                  check(
                    socketedCount === 5,
                    {
                      pt: `Signo-Saimão (${socketedCount}/5 Marcas)`,
                      en: `Signo-Saimão (${socketedCount}/5 Wards)`,
                    },
                    true
                  ),
                  check(p.portaoUnbarred, {
                    pt: 'Portão Nobre Libertado',
                    en: 'Portão Nobre Unbarred',
                  }),
                ].join('')
              )}

              ${roomCard(
                'capela',
                'VII',
                [
                  check(p.capelaBrazierLit, {
                    pt: 'Braseiro de Purificação Aceso',
                    en: 'Purification Brazier Lit',
                  }),
                  check(p.capelaBellTolls >= 3, {
                    pt: `Sino da Capela (${Math.min(3, p.capelaBellTolls)}/3 Badaladas)`,
                    en: `Chapel Bell (${Math.min(3, p.capelaBellTolls)}/3 Tolls)`,
                  }),
                  check(p.procissaoAbsolved, {
                    pt: 'Procissão das Almas Absolvida',
                    en: 'Procissão das Almas Absolved',
                  }),
                  check(
                    p.wardVCollected || p.wardsSocketed[4],
                    {
                      pt: 'Marca V — Cruz do Encomendador',
                      en: 'Ward V — Chaplain’s Cross',
                    },
                    true
                  ),
                ].join('')
              )}
            </div>

            <div class="wing-floor-label subsolo">${escapeHtml(
              pickLang(
                { pt: 'Nível 1 (-3,0 m) — Subsolo (Abóbadas, Águas & Cripta)', en: 'Tier 1 (-3.0 m) — Subsolo (Vaults, Cistern & Crypt)' },
                lang
              )
            )}</div>
            <div class="wing-rooms wing-rooms-upper">
              ${roomCard(
                'adega',
                'VIII',
                [
                  check(p.adegaMirrorAligned, {
                    pt: 'Espelho Ótico Alinhado',
                    en: 'Optical Mirror Aligned',
                  }),
                  check(p.cocaBanished, {
                    pt: 'Rito de Monção — A Coca Banida',
                    en: 'Monção Rite — A Coca Banished',
                  }),
                  check(
                    p.wardICollected || p.wardsSocketed[0],
                    {
                      pt: 'Marca I — O Brinco da Coca',
                      en: 'Ward I — Silver Earring of A Coca',
                    },
                    true
                  ),
                ].join('')
              )}

              ${roomCard(
                'cisterna',
                'IX',
                [
                  check(p.mouraAppeased, {
                    pt: 'Desencantamento de Zuleica',
                    en: 'Zuleica Appeased (Comb + Rosemary)',
                  }),
                  check(
                    p.wardIICollected || p.wardsSocketed[1],
                    {
                      pt: 'Marca II — A Chave da Cisterna',
                      en: 'Ward II — Key of the Cistern',
                    },
                    true
                  ),
                ].join('')
              )}

              ${roomCard(
                'cripta',
                'X',
                [
                  check(state.codexUnlocked.includes('confissao_baltazar'), {
                    pt: 'Confissão do Padre Baltazar',
                    en: 'Padre Baltazar’s Confession',
                  }),
                  check(
                    state.inventory.includes(ITEM_IDS.INCENSO_CAPELA) ||
                      state.inventory.includes(ITEM_IDS.FEIXE_PURIFICACAO) ||
                      p.capelaBrazierLit,
                    {
                      pt: 'Incenso Litúrgico da Cripta',
                      en: 'Crypt Liturgical Incense',
                    }
                  ),
                ].join('')
              )}
            </div>
          </div>

          ${
            overview
              ? `<article class="parchment-page">
                  <h3>${escapeHtml(t(overview.titleKey, lang))}</h3>
                  <div class="parchment-body">${escapeHtml(t(overview.bodyKey, lang))}</div>
                </article>`
              : ''
          }

          <div>
            <h3 class="wing-map-title">${escapeHtml(
              pickLang(
                { pt: 'Galeria de Arte Conceptual (Clique para Ampliar)', en: 'Concept Art Gallery (Click to Enlarge)' },
                lang
              )
            )}</h3>
            <div class="gallery-row">${galleryHtml}</div>
          </div>
        </div>
      `;
    }

    this.modalLayer.innerHTML = `
      <div class="modal-backdrop" data-action="backdrop-close">
        <div class="modal-panel codex-panel" data-stop-propagation="true">
          <div class="modal-header">
            <h2 class="modal-title">${escapeHtml(t('hud.codex_title', lang))}</h2>
            <div class="modal-header-right">
              ${this.renderLangPill(lang)}
              <button type="button" class="btn-ghost" data-action="resume">
                ${escapeHtml(t('ui.close', lang))} [Esc]
              </button>
            </div>
          </div>

          <div class="codex-tabs">
            <button
              type="button"
              class="codex-tab ${tab === 'correspondence' ? 'active' : ''}"
              data-action="codex-tab"
              data-tab="correspondence"
            >
              ${escapeHtml(t('hud.tab_correspondence', lang))}
            </button>
            <button
              type="button"
              class="codex-tab ${tab === 'bestiary' ? 'active' : ''}"
              data-action="codex-tab"
              data-tab="bestiary"
            >
              ${escapeHtml(t('hud.tab_bestiary', lang))}
            </button>
            <button
              type="button"
              class="codex-tab ${tab === 'blueprint' ? 'active' : ''}"
              data-action="codex-tab"
              data-tab="blueprint"
            >
              ${escapeHtml(t('hud.tab_blueprint', lang))}
            </button>
          </div>

          <div class="modal-body">${bodyHtml}</div>
        </div>
      </div>
    `;
  }

  private renderLightbox(): void {
    if (!this.lightboxImage) {
      this.lightboxLayer.classList.add('hidden');
      this.lightboxLayer.innerHTML = '';
      return;
    }
    const lang = gameStore.getState().language;
    this.lightboxLayer.classList.remove('hidden');
    this.lightboxLayer.innerHTML = `
      <div class="lightbox-backdrop" data-action="close-lightbox">
        <img
          src="${this.lightboxImage.src}"
          alt="${escapeHtml(pickLang(this.lightboxImage.title, lang))}"
        />
        <div class="status-banner">
          ${escapeHtml(pickLang(this.lightboxImage.title, lang))} · ${escapeHtml(
            pickLang({ pt: 'Clique para fechar', en: 'Click anywhere to close' }, lang)
          )}
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // 6. Pause / Settings Modal
  // ==========================================================================

  private syncPauseModal(state: GameStoreState): void {
    const lang = state.language;
    const s = state.settings;
    const volPct = Math.round(s.masterVolume * 100);
    const key = `pause|${lang}|${s.controlMode}|${s.headBob}|${s.reducedFlicker}|${s.muted}`;
    if (key === this.lastModalKey) {
      const pctEl = this.modalLayer.querySelector<HTMLElement>('.volume-pct');
      if (pctEl) pctEl.textContent = `${volPct}%`;
      return;
    }
    this.lastModalKey = key;

    this.modalLayer.innerHTML = `
      <div class="modal-backdrop" data-action="backdrop-close">
        <div class="modal-panel narrow" data-stop-propagation="true">
          <div class="modal-header">
            <h2 class="modal-title">${escapeHtml(t('ui.paused_title', lang))}</h2>
            <div class="modal-header-right">
              <button type="button" class="btn-ghost" data-action="resume">
                ${escapeHtml(t('ui.close', lang))} [Esc]
              </button>
            </div>
          </div>

          <div class="modal-body">
            <div class="settings-list">
              <div class="setting-row">
                <span class="setting-label">${escapeHtml(t('ui.language', lang))}</span>
                ${this.renderLangPill(lang)}
              </div>

              <div class="setting-row">
                <span class="setting-label">${escapeHtml(t('ui.control_mode', lang))}</span>
                <div class="segmented-control">
                  <button
                    type="button"
                    class="segmented-btn ${s.controlMode === 'pointerlock' ? 'active' : ''}"
                    data-action="set-control-mode"
                    data-mode="pointerlock"
                  >
                    ${escapeHtml(pickLang({ pt: 'Pointer Lock', en: 'Pointer Lock' }, lang))}
                  </button>
                  <button
                    type="button"
                    class="segmented-btn ${s.controlMode === 'freecursor' ? 'active' : ''}"
                    data-action="set-control-mode"
                    data-mode="freecursor"
                  >
                    ${escapeHtml(pickLang({ pt: 'Cursor Livre', en: 'Free Cursor' }, lang))}
                  </button>
                </div>
              </div>

              <div class="setting-row">
                <label class="setting-label" for="setting-headbob">${escapeHtml(
                  t('ui.head_bob', lang)
                )}</label>
                <input
                  id="setting-headbob"
                  type="checkbox"
                  data-setting="headBob"
                  ${s.headBob ? 'checked' : ''}
                />
              </div>

              <div class="setting-row">
                <label class="setting-label" for="setting-flicker">${escapeHtml(
                  t('ui.reduced_flicker', lang)
                )}</label>
                <input
                  id="setting-flicker"
                  type="checkbox"
                  data-setting="reducedFlicker"
                  ${s.reducedFlicker ? 'checked' : ''}
                />
              </div>

              <div class="setting-row">
                <span class="setting-label">${escapeHtml(t('ui.master_volume', lang))}</span>
                <div class="volume-control">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value="${volPct}"
                    data-setting="masterVolume"
                  />
                  <span class="volume-pct">${volPct}%</span>
                </div>
              </div>

              <div class="setting-row">
                <label class="setting-label" for="setting-mute">${escapeHtml(
                  t('ui.mute', lang)
                )}</label>
                <input
                  id="setting-mute"
                  type="checkbox"
                  data-setting="muted"
                  ${s.muted ? 'checked' : ''}
                />
              </div>
            </div>

            <div class="pause-controls-box">
              <span>${escapeHtml(t('controls.move', lang))}</span>
              <span>${escapeHtml(t('controls.crouch', lang))}</span>
              <span>${escapeHtml(t('controls.interact', lang))}</span>
              <span>${escapeHtml(t('controls.lantern', lang))}</span>
              <span>${escapeHtml(t('controls.inventory', lang))}</span>
              <span>${escapeHtml(t('controls.codex', lang))}</span>
              <span>${escapeHtml(t('controls.quickslots', lang))}</span>
            </div>

            <div class="pause-footer-actions">
              <button type="button" class="btn-home" data-action="return-home">
                ⌂ ${escapeHtml(t('ui.return_home', lang))}
              </button>
              <div class="pause-footer-right">
                <button type="button" class="btn-secondary" data-action="restart">
                  ${escapeHtml(t('ui.restart', lang))}
                </button>
                <button type="button" class="btn-primary" data-action="resume">
                  ${escapeHtml(t('ui.resume', lang))}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // 7. Victory / Escape Screen (Golden Sintra Dawn Palette)
  // ==========================================================================

  private syncVictory(state: GameStoreState): void {
    const lang = state.language;
    const elapsed = Math.floor(state.elapsedSeconds);
    const solved = state.getSolvedPuzzleCount();
    const wardsClaimed = state.getClaimedWardCount();
    const codexCount = state.codexUnlocked.length;
    const p = state.puzzles;
    const key = [
      'victory',
      lang,
      elapsed,
      solved,
      wardsClaimed,
      codexCount,
      p.cocaBanished,
      p.mouraAppeased,
      state.fradinho.pacified,
      p.lobisomemResolved,
      p.afonsoResolutionPath ?? 'none',
      p.procissaoAbsolved,
    ].join('|');
    if (key === this.lastVictoryKey) return;
    this.lastVictoryKey = key;

    const badges: string[] = [];
    if (p.cocaBanished || state.coca.banished) {
      badges.push(pickLang({ pt: '💍 A Coca — Rito de Monção', en: '💍 A Coca — Monção Rite' }, lang));
    }
    if (p.mouraAppeased || state.moura.appeased) {
      badges.push(
        pickLang({ pt: '🔱 Zuleica — Desencantamento', en: '🔱 Zuleica — Desencantamento' }, lang)
      );
    }
    if (p.migasPlacedOnHearth || state.fradinho.pacified) {
      badges.push(
        pickLang({ pt: '⚜️ O Fradinho — Pacto das Migas', en: '⚜️ O Fradinho — Migas Pact' }, lang)
      );
    }
    if (p.lobisomemResolved || state.lobisomem.resolved) {
      badges.push(
        pickLang({ pt: '💎 Dom Afonso — Fado Quebrado', en: '💎 Dom Afonso — Fado Broken' }, lang)
      );
    }
    if (p.procissaoAbsolved || state.procissao.absolved) {
      badges.push(
        pickLang({ pt: '✝️ A Companha — Absolvição', en: '✝️ A Companha — Absolution' }, lang)
      );
    }
    if (badges.length === 0) {
      badges.push(
        pickLang({ pt: '✦ Portão Nobre Libertado', en: '✦ Portão Nobre Unbarred' }, lang)
      );
    }

    const afonsoPathText =
      p.afonsoResolutionPath === 'casaca'
        ? t('victory.path_casaca', lang)
        : p.afonsoResolutionPath === 'lancet'
          ? t('victory.path_lancet', lang)
          : pickLang({ pt: 'Fado Cumprido', en: 'Fado Fulfilled' }, lang);

    const afonsoPathHtml = p.afonsoResolutionPath
      ? `
        <div class="victory-path-banner">
          <span class="victory-path-label">${escapeHtml(t('victory.stat_afonso_path', lang))}:</span>
          <strong class="victory-path-value">${escapeHtml(afonsoPathText)}</strong>
        </div>
      `
      : '';

    this.victoryLayer.innerHTML = `
      <div
        class="victory-screen"
        style="background-image: radial-gradient(circle at 50% 18%, rgba(246, 206, 124, 0.36) 0%, rgba(26, 43, 68, 0.88) 60%, rgba(13, 21, 32, 0.96) 100%), url('./art/concept_salao_nobre.jpg')"
      >
        <div class="victory-card">
          <div class="victory-topbar">
            <div class="victory-badges-row">
              ${badges
                .map((b) => `<span class="victory-pact-badge">${escapeHtml(b)}</span>`)
                .join('')}
            </div>
            ${this.renderLangPill(lang)}
          </div>

          <h1 class="victory-title">${escapeHtml(t('victory.title', lang))}</h1>
          <p class="victory-subtitle">${escapeHtml(t('victory.subtitle', lang))}</p>
          <p class="victory-body">${escapeHtml(t('victory.body', lang))}</p>

          ${afonsoPathHtml}

          <div class="victory-stats victory-stats-4">
            <div class="stat-medallion">
              <div class="stat-value">${formatDuration(elapsed)}</div>
              <div class="stat-label">${escapeHtml(t('victory.stat_time', lang))}</div>
            </div>
            <div class="stat-medallion">
              <div class="stat-value">${wardsClaimed} / 5</div>
              <div class="stat-label">${escapeHtml(t('victory.stat_wards', lang))}</div>
            </div>
            <div class="stat-medallion">
              <div class="stat-value">${solved} / 14</div>
              <div class="stat-label">${escapeHtml(t('victory.stat_puzzles', lang))}</div>
            </div>
            <div class="stat-medallion">
              <div class="stat-value">${codexCount} / ${CODEX_CATALOG.length}</div>
              <div class="stat-label">${escapeHtml(t('victory.stat_codex', lang))}</div>
            </div>
          </div>

          <div class="victory-actions">
            <button type="button" class="btn-secondary btn-victory-home" data-action="return-home">
              ⌂ ${escapeHtml(t('ui.return_home', lang))}
            </button>
            <button type="button" class="btn-primary" data-action="restart">
              ${escapeHtml(t('victory.play_again', lang))}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // Reusable Partials
  // ==========================================================================

  private renderLangPill(lang: Language): string {
    return `
      <div class="lang-pill" role="group" aria-label="Language">
        <button
          type="button"
          class="${lang === 'pt' ? 'active' : ''}"
          data-action="set-lang"
          data-lang="pt"
        >PT</button>
        <button
          type="button"
          class="${lang === 'en' ? 'active' : ''}"
          data-action="set-lang"
          data-lang="en"
        >EN</button>
      </div>
    `;
  }

  private renderToastsHtml(toasts: ToastMessage[], lang: Language): string {
    return toasts
      .map(
        (toast) =>
          `<div class="toast-item tone-${toast.tone}">${escapeHtml(
            pickLang(toast.text, lang)
          )}</div>`
      )
      .join('');
  }

  // ==========================================================================
  // Delegated DOM Event Handlers
  // ==========================================================================

  private bindRootEvents(): void {
    this.root.addEventListener('click', this.handleClick);
    this.root.addEventListener('input', this.handleInput);
    this.root.addEventListener('change', this.handleChange);
  }

  private handleClick = (e: MouseEvent): void => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const actionEl = target.closest<HTMLElement>('[data-action]');
    if (!actionEl) return;

    const action = actionEl.dataset.action;
    const state = gameStore.getState();

    switch (action) {
      case 'backdrop-close': {
        // Only close if user clicked directly on backdrop outside modal panel
        if (target === actionEl) {
          this.callbacks.onResume();
        }
        return;
      }

      case 'play':
        this.callbacks.onPlay();
        return;

      case 'resume':
        this.callbacks.onResume();
        return;

      case 'return-home':
        this.callbacks.onReturnHome();
        return;

      case 'restart':
        this.callbacks.onRestart();
        return;

      case 'set-lang': {
        const lang = actionEl.dataset.lang as Language | undefined;
        if (lang === 'pt' || lang === 'en') {
          state.setLanguage(lang);
          if (this.lightboxImage) this.renderLightbox();
        }
        return;
      }

      case 'set-control-mode': {
        const mode = actionEl.dataset.mode;
        if (mode === 'pointerlock' || mode === 'freecursor') {
          state.setControlMode(mode);
        }
        return;
      }

      case 'toggle-mute':
        state.updateSettings({ muted: !state.settings.muted });
        return;

      case 'open-pause':
        document.exitPointerLock?.();
        state.setScreen('paused');
        return;

      case 'open-inventory':
        document.exitPointerLock?.();
        state.setScreen('inventory');
        return;

      case 'open-codex':
        document.exitPointerLock?.();
        state.setScreen('codex');
        return;

      case 'cycle-lantern':
        state.cycleLanternLevel();
        return;

      case 'quickslot': {
        const slot = Number(actionEl.dataset.slot);
        if (!Number.isNaN(slot)) {
          this.callbacks.onQuickSlot(slot);
        }
        return;
      }

      case 'close-inspect':
        state.closeInspection();
        this.callbacks.onResume();
        return;

      case 'select-item': {
        const itemId = actionEl.dataset.itemId as ItemId | undefined;
        if (!itemId) return;
        if (this.combiningItemId) {
          if (this.combiningItemId === itemId) {
            this.combiningItemId = null;
          } else {
            const result = state.combineItems(this.combiningItemId, itemId);
            this.combiningItemId = null;
            if (result.success && result.resultId) {
              this.selectedInventoryId = result.resultId;
            }
          }
        } else {
          this.selectedInventoryId = itemId;
        }
        this.lastModalKey = '';
        this.syncInventoryModal(gameStore.getState());
        return;
      }

      case 'start-combine': {
        const itemId = actionEl.dataset.itemId as ItemId | undefined;
        if (!itemId) return;
        this.combiningItemId = this.combiningItemId === itemId ? null : itemId;
        this.lastModalKey = '';
        this.syncInventoryModal(gameStore.getState());
        return;
      }

      case 'cancel-combine':
        this.combiningItemId = null;
        this.lastModalKey = '';
        this.syncInventoryModal(gameStore.getState());
        return;

      case 'inspect-item': {
        const itemId = actionEl.dataset.itemId as ItemId | undefined;
        if (!itemId) return;
        this.combiningItemId = null;
        state.openInspection(itemId);
        return;
      }

      case 'use-item': {
        const itemId = actionEl.dataset.itemId as ItemId | undefined;
        if (!itemId) return;
        const quickSlots = state.getQuickSlots();
        const slotIdx = quickSlots.indexOf(itemId);
        this.callbacks.onResume();
        if (slotIdx >= 0) {
          this.callbacks.onQuickSlot(slotIdx);
        } else {
          eventBus.emit('quickslot:use', { itemId });
        }
        return;
      }

      case 'codex-tab': {
        const tab = actionEl.dataset.tab as CodexTab | undefined;
        if (tab === 'correspondence' || tab === 'bestiary' || tab === 'blueprint') {
          this.activeCodexTab = tab;
          this.selectedCodexEntryId = null;
          this.lastModalKey = '';
          this.syncCodexModal(gameStore.getState());
        }
        return;
      }

      case 'select-codex-entry': {
        const entryId = actionEl.dataset.entryId;
        if (entryId) {
          this.selectedCodexEntryId = entryId;
          this.lastModalKey = '';
          this.syncCodexModal(gameStore.getState());
        }
        return;
      }

      case 'open-lightbox': {
        const idx = Number(actionEl.dataset.galleryIdx);
        if (!Number.isNaN(idx) && GALLERY_ITEMS[idx]) {
          this.lightboxImage = GALLERY_ITEMS[idx];
          this.renderLightbox();
        }
        return;
      }

      case 'close-lightbox':
        this.lightboxImage = null;
        this.renderLightbox();
        return;
    }
  };

  private handleInput = (e: Event): void => {
    const input = e.target as HTMLInputElement | null;
    if (!input || input.dataset.setting !== 'masterVolume') return;
    const value = Number(input.value);
    if (!Number.isNaN(value)) {
      gameStore.getState().updateSettings({
        masterVolume: Math.max(0, Math.min(1, value / 100)),
      });
    }
  };

  private handleChange = (e: Event): void => {
    const input = e.target as HTMLInputElement | null;
    if (!input) return;
    const setting = input.dataset.setting;
    if (!setting) return;

    const state = gameStore.getState();
    if (setting === 'headBob') {
      state.updateSettings({ headBob: input.checked });
    } else if (setting === 'reducedFlicker') {
      state.updateSettings({ reducedFlicker: input.checked });
    } else if (setting === 'muted') {
      state.updateSettings({ muted: input.checked });
    }
  };
}
