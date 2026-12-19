import * as THREE from 'three';
import { gameStore } from '../state/gameStore';
import { eventBus } from './EventBus';

export class InputManager {
  private canvas: HTMLCanvasElement;
  private keys = new Set<string>();
  private lookDeltaX = 0;
  private lookDeltaY = 0;
  private pointerNDC = new THREE.Vector2(0, 0);
  private isRightDragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  /** True while we intentionally exit pointer lock for Inventory/Codex/Inspection/Home */
  private suppressAutoPause = false;
  /** Timestamp of last auto-pause from pointerlockchange to guard against trailing Escape keydown */
  private lastAutoPauseMs = 0;

  private onInteractCallback: (() => void) | null = null;
  private onQuickSlotCallback: ((slotIndex: number) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.bindEvents();
  }

  setCallbacks(callbacks: {
    onInteract: () => void;
    onQuickSlot: (slotIndex: number) => void;
  }): void {
    this.onInteractCallback = callbacks.onInteract;
    this.onQuickSlotCallback = callbacks.onQuickSlot;
  }

  requestPointerLock(): void {
    const state = gameStore.getState();
    if (state.settings.controlMode !== 'pointerlock') return;
    if (document.pointerLockElement === this.canvas) return;
    try {
      this.canvas.requestPointerLock?.();
    } catch {
      // Silently fallback if browser blocks pointer lock
    }
  }

  exitPointerLock(suppressPause = true): void {
    if (suppressPause) {
      this.suppressAutoPause = true;
    }
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        this.suppressAutoPause = false;
      }
    } else {
      this.suppressAutoPause = false;
    }
  }

  isKeyDown(code: string): boolean {
    return this.keys.has(code);
  }

  consumeLookDelta(): { dx: number; dy: number } {
    const dx = this.lookDeltaX;
    const dy = this.lookDeltaY;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    return { dx, dy };
  }

  getRayNDC(): THREE.Vector2 {
    const state = gameStore.getState();
    if (state.settings.controlMode === 'pointerlock') {
      return new THREE.Vector2(0, 0);
    }
    return this.pointerNDC.clone();
  }

  clearKeys(): void {
    this.keys.clear();
    this.isRightDragging = false;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: true });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private handleBlur = (): void => {
    this.clearKeys();
  };

  private handlePointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.canvas;
    const state = gameStore.getState();
    state.setPointerLocked(locked);

    if (!locked) {
      const wasSuppressed = this.suppressAutoPause;
      this.suppressAutoPause = false;
      // When user presses Esc in Pointer Lock, browsers unlock pointer lock and often consume the Esc keydown.
      // Automatically open Pause Menu cleanly so Esc -> Pause -> Home ALWAYS works on the first press!
      if (!wasSuppressed && state.screen === 'playing' && state.settings.controlMode === 'pointerlock') {
        this.clearKeys();
        this.lastAutoPauseMs = performance.now();
        state.setScreen('paused');
      }
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const state = gameStore.getState();
    const code = e.code;

    if (code === 'Tab' && state.screen !== 'title') {
      e.preventDefault();
    }

    if (code === 'Escape') {
      if (state.screen === 'inspecting') {
        state.closeInspection();
        this.requestPointerLock();
      } else if (state.screen === 'inventory' || state.screen === 'codex') {
        state.setScreen('playing');
        this.requestPointerLock();
      } else if (state.screen === 'playing') {
        this.exitPointerLock(true);
        state.setScreen('paused');
      } else if (state.screen === 'paused') {
        if (performance.now() - this.lastAutoPauseMs < 250) {
          return;
        }
        state.setScreen('playing');
        this.requestPointerLock();
      }
      this.clearKeys();
      return;
    }

    if (state.screen === 'title' || state.screen === 'victory') return;

    if (code === 'KeyI' || code === 'Tab') {
      if (state.screen === 'playing') {
        this.exitPointerLock(true);
        state.setScreen('inventory');
        this.clearKeys();
      } else if (state.screen === 'inventory') {
        state.setScreen('playing');
        this.requestPointerLock();
      }
      return;
    }

    if (code === 'KeyJ') {
      if (state.screen === 'playing') {
        this.exitPointerLock(true);
        state.setScreen('codex');
        this.clearKeys();
      } else if (state.screen === 'codex') {
        state.setScreen('playing');
        this.requestPointerLock();
      }
      return;
    }

    if (state.screen !== 'playing') return;

    this.keys.add(code);

    if (code === 'KeyE') {
      this.onInteractCallback?.();
    } else if (code === 'KeyF') {
      state.cycleLanternLevel();
    } else if (code === 'KeyR') {
      state.setLanternLevel('flare');
    } else if (code === 'Digit1' || code === 'KeyQ') {
      this.onQuickSlotCallback?.(0);
    } else if (code === 'Digit2') {
      this.onQuickSlotCallback?.(1);
    } else if (code === 'Digit3') {
      this.onQuickSlotCallback?.(2);
    } else if (code === 'Digit4') {
      this.onQuickSlotCallback?.(3);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleMouseDown = (e: MouseEvent): void => {
    const state = gameStore.getState();
    if (state.screen !== 'playing') return;

    if (state.settings.controlMode === 'pointerlock') {
      if (!state.pointerLocked) {
        this.requestPointerLock();
        return;
      }
      if (e.button === 0) {
        this.onInteractCallback?.();
      }
    } else {
      if (e.button === 2) {
        this.isRightDragging = true;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      } else if (e.button === 0) {
        this.updatePointerNDC(e);
        this.onInteractCallback?.();
      }
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 2) {
      this.isRightDragging = false;
    }
  };

  private handleMouseMove = (e: MouseEvent): void => {
    const state = gameStore.getState();
    if (state.screen !== 'playing') return;

    if (state.settings.controlMode === 'pointerlock') {
      if (state.pointerLocked) {
        this.lookDeltaX += e.movementX;
        this.lookDeltaY += e.movementY;
      }
    } else {
      this.updatePointerNDC(e);
      if (this.isRightDragging) {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.lookDeltaX += dx * 1.35;
        this.lookDeltaY += dy * 1.35;
      }
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    const state = gameStore.getState();
    if (state.screen !== 'playing') return;
    const order = ['snuffed', 'low', 'standard', 'flare'] as const;
    const idx = order.indexOf(state.lanternLevel);
    const dir = e.deltaY < 0 ? 1 : -1;
    const nextIdx = Math.max(0, Math.min(order.length - 1, idx + dir));
    if (nextIdx !== idx) {
      state.setLanternLevel(order[nextIdx]);
      if (order[nextIdx] === 'flare') {
        eventBus.emit('audio:lantern_change', { level: 'flare' });
      }
    }
  };

  private updatePointerNDC(e: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('wheel', this.handleWheel);
  }
}
