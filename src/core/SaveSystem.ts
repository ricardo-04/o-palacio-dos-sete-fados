import type * as THREE from 'three';
import type { SaveDataV3 } from '../types';
import { gameStore } from '../state/gameStore';
import { eventBus } from './EventBus';

const STORAGE_KEY = 'palacio_sete_fados_save_v3';

export class SaveSystem {
  private debounceTimer: number | null = null;
  private lastSavedPose: { x: number; y: number; z: number; yaw: number } | null = null;

  hasSave(): boolean {
    const data = this.loadSave();
    return data !== null && !data.won;
  }

  loadSave(): SaveDataV3 | null {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<SaveDataV3>;
      if (!parsed || parsed.version !== 3 || !parsed.puzzles || !parsed.player) {
        return null;
      }
      return parsed as SaveDataV3;
    } catch {
      return null;
    }
  }

  hydrateStoreOnBoot(): SaveDataV3 | null {
    const save = this.loadSave();
    if (!save) return null;
    if (save.won) {
      // Preserve language & comfort settings even after a completed run
      gameStore.getState().setLanguage(save.language ?? 'pt');
      if (save.settings) {
        gameStore.getState().updateSettings(save.settings);
      }
      return null;
    }
    this.lastSavedPose = {
      x: save.player.x,
      y: save.player.y,
      z: save.player.z,
      yaw: save.player.yaw,
    };
    gameStore.getState().hydrateFromSave(save);
    return save;
  }

  getSavedPlayerPose(): { x: number; y: number; z: number; yaw: number } | null {
    return this.lastSavedPose;
  }

  saveGame(playerPos: THREE.Vector3, playerYaw: number, emitFlash = true): boolean {
    const state = gameStore.getState();
    if (!state.hasStartedRun && state.screen !== 'victory') return false;

    const payload: SaveDataV3 = {
      version: 3,
      savedAt: Date.now(),
      won: state.screen === 'victory',
      player: {
        x: Number(playerPos.x.toFixed(3)),
        y: Number(playerPos.y.toFixed(3)),
        z: Number(playerPos.z.toFixed(3)),
        yaw: Number(playerYaw.toFixed(4)),
        currentRoom: state.currentRoom,
      },
      inventory: [...state.inventory],
      codexUnlocked: [...state.codexUnlocked],
      puzzles: { ...state.puzzles },
      afonsoResolutionPath: state.puzzles.afonsoResolutionPath,
      elapsedSeconds: Number(state.elapsedSeconds.toFixed(1)),
      lanternLevel: state.lanternLevel,
      language: state.language,
      settings: { ...state.settings },
      resolved: {
        fradinho: state.fradinho.pacified || state.puzzles.migasPlacedOnHearth,
        coca: state.coca.banished || state.puzzles.cocaBanished,
        moura: state.moura.appeased || state.puzzles.mouraAppeased,
        lobisomem: state.lobisomem.resolved || state.puzzles.lobisomemResolved,
        procissao: state.procissao.absolved || state.puzzles.procissaoAbsolved,
      },
    };

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      this.lastSavedPose = {
        x: payload.player.x,
        y: payload.player.y,
        z: payload.player.z,
        yaw: payload.player.yaw,
      };
      if (emitFlash && !payload.won) {
        eventBus.emit('save:flashed');
      }
      return true;
    } catch {
      return false;
    }
  }

  scheduleAutoSave(
    playerPos: THREE.Vector3,
    playerYaw: number,
    immediate = false,
    emitFlash = true
  ): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (immediate) {
      this.saveGame(playerPos, playerYaw, emitFlash);
      return;
    }
    const posCopy = playerPos.clone();
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      this.saveGame(posCopy, playerYaw, emitFlash);
    }, 400);
  }

  clearSave(): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.lastSavedPose = null;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore restricted storage errors
    }
  }

  dispose(): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }
}
