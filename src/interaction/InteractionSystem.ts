import * as THREE from 'three';
import {
  LAYER_INTERACTABLE,
  type HoverTargetState,
  type InteractableConfig,
  type PalaceRefs,
} from '../types';
import { gameStore } from '../state/gameStore';
import { eventBus } from '../core/EventBus';
import { getBilingual } from '../i18n/translations';
import type { InputManager } from '../core/InputManager';

const RAYCAST_INTERVAL_SEC = 0.05; // 20 Hz hover raycast
const HOVER_EMISSIVE_HEX = 0x8f6620;
const HOVER_EMISSIVE_BASE_INTENSITY = 0.32;
const WALL_OCCLUSION_MARGIN = 0.16;

interface HighlightedMaterialRecord {
  material: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  originalEmissive: THREE.Color;
  originalIntensity: number;
}

export class InteractionSystem {
  private camera: THREE.PerspectiveCamera;
  private scene: THREE.Scene;
  private input: InputManager;
  private palace: PalaceRefs;

  private raycaster = new THREE.Raycaster();
  private rayTimer = 0;
  private pulseClock = 0;

  private currentTarget: InteractableConfig | null = null;
  private highlightedRecords: HighlightedMaterialRecord[] = [];
  private lastPushedKey = '';

  // Reusable scratch vectors to avoid per-frame allocations
  private readonly rayHitPoint = new THREE.Vector3();
  private readonly targetCenter = new THREE.Vector3();
  private readonly tempBox = new THREE.Box3();

  constructor(
    camera: THREE.PerspectiveCamera,
    scene: THREE.Scene,
    input: InputManager,
    palace: PalaceRefs
  ) {
    this.camera = camera;
    this.scene = scene;
    this.input = input;
    this.palace = palace;

    this.raycaster.layers.set(LAYER_INTERACTABLE);
    this.raycaster.far = 4.8;
  }

  update(dt: number): void {
    const state = gameStore.getState();
    if (state.screen !== 'playing') {
      if (this.currentTarget !== null || state.hoverTarget !== null) {
        this.clearHover();
      }
      return;
    }

    this.pulseClock += dt;
    this.rayTimer += dt;

    if (this.rayTimer >= RAYCAST_INTERVAL_SEC) {
      this.rayTimer = 0;
      this.performRaycast();
    }

    // Subtle warm-brass breathing pulse on hovered interactable
    if (this.highlightedRecords.length > 0) {
      const reduced = state.settings.reducedFlicker;
      const pulse = reduced
        ? HOVER_EMISSIVE_BASE_INTENSITY
        : HOVER_EMISSIVE_BASE_INTENSITY + Math.sin(this.pulseClock * 4.5) * 0.08;
      for (let i = 0; i < this.highlightedRecords.length; i++) {
        const rec = this.highlightedRecords[i];
        rec.material.emissiveIntensity = Math.max(rec.originalIntensity, pulse);
      }
    }
  }

  triggerCurrentInteraction(): void {
    const state = gameStore.getState();
    if (state.screen !== 'playing') return;

    // Immediate fresh raycast so fast clicks/key-presses are always crisp
    this.performRaycast();

    if (this.currentTarget && this.currentTarget.enabled) {
      eventBus.emit('interact:trigger', { id: this.currentTarget.id });
      // Refresh hover right after trigger in case object was disabled/updated
      this.rayTimer = RAYCAST_INTERVAL_SEC;
    }
  }

  private performRaycast(): void {
    const ndc = this.input.getRayNDC();
    this.raycaster.layers.set(LAYER_INTERACTABLE);
    this.raycaster.setFromCamera(ndc, this.camera);

    const hits = this.raycaster.intersectObjects(this.palace.root.children, true);
    let bestConfig: InteractableConfig | null = null;

    for (let i = 0; i < hits.length; i++) {
      const hit = hits[i];
      if (!this.isObjectVisibleInHierarchy(hit.object)) continue;

      const interactableId = this.findInteractableId(hit.object);
      if (!interactableId) continue;

      const config = this.palace.interactables.get(interactableId);
      if (!config || !config.enabled) continue;

      const maxDist = config.maxDistance > 0 ? config.maxDistance : 2.6;
      if (hit.distance > maxDist) continue;

      // Verify no solid wall or closed bookcase occludes this interactable
      if (this.isOccludedByWall(hit.distance, hit.point, config.object)) {
        continue;
      }

      bestConfig = config;
      break;
    }

    this.applyHoverTarget(bestConfig);
  }

  private isObjectVisibleInHierarchy(obj: THREE.Object3D): boolean {
    let curr: THREE.Object3D | null = obj;
    while (curr) {
      if (!curr.visible) return false;
      curr = curr.parent;
    }
    return true;
  }

  private findInteractableId(obj: THREE.Object3D): string | null {
    let curr: THREE.Object3D | null = obj;
    while (curr) {
      const id = curr.userData?.interactableId;
      if (typeof id === 'string' && id.length > 0) {
        return id;
      }
      curr = curr.parent;
    }
    return null;
  }

  private isOccludedByWall(
    targetDistance: number,
    hitPoint: THREE.Vector3,
    targetObject: THREE.Object3D
  ): boolean {
    const ray = this.raycaster.ray;
    this.tempBox.setFromObject(targetObject);
    this.tempBox.getCenter(this.targetCenter);

    for (let i = 0; i < this.palace.colliders.length; i++) {
      const collider = this.palace.colliders[i];
      if (!collider.active) continue;

      // Only full-height structural walls/bookcases/doors occlude line of sight
      // (low desks, pianos, stands, and tables shouldn't block props resting on top of them)
      const height = collider.box.max.y - collider.box.min.y;
      if (height < 2.0) continue;

      // If the target itself or the exact ray hit point sits inside/flush with this collider
      // (e.g. closed doors, wall-mounted mirrors/drapes, grandfather clock), skip self-occlusion
      if (
        collider.box.containsPoint(this.targetCenter) ||
        collider.box.distanceToPoint(hitPoint) < 0.08
      ) {
        continue;
      }

      const hitPt = ray.intersectBox(collider.box, this.rayHitPoint);
      if (hitPt) {
        const wallDist = ray.origin.distanceTo(hitPt);
        if (wallDist < targetDistance - WALL_OCCLUSION_MARGIN) {
          return true;
        }
      }
    }

    return false;
  }

  private applyHoverTarget(config: InteractableConfig | null): void {
    if (config !== this.currentTarget) {
      this.restoreHighlights();
      this.currentTarget = config;
      if (config) {
        this.applyHighlight(config.object);
      }
    }

    if (!config) {
      if (this.lastPushedKey !== '') {
        this.lastPushedKey = '';
        gameStore.getState().setHoverTarget(null);
      }
      return;
    }

    const label = config.dynamicLabel ?? getBilingual(config.labelKey);
    const nextKey = `${config.id}|${config.verb}|${label.pt}|${label.en}`;
    if (nextKey !== this.lastPushedKey) {
      this.lastPushedKey = nextKey;
      const hoverState: HoverTargetState = {
        id: config.id,
        verb: config.verb,
        label,
      };
      gameStore.getState().setHoverTarget(hoverState);
    }
  }

  private clearHover(): void {
    this.restoreHighlights();
    this.currentTarget = null;
    this.lastPushedKey = '';
    gameStore.getState().setHoverTarget(null);
  }

  private applyHighlight(root: THREE.Object3D): void {
    const visitedMaterials = new Set<THREE.Material>();

    root.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      if (!child.visible) return;

      // Clone material once per mesh so hovering one drawer/tile/ring never lights up siblings
      if (!child.userData.__hoverMatCloned) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map((m) => m.clone());
        } else if (child.material) {
          child.material = child.material.clone();
        }
        child.userData.__hoverMatCloned = true;
      }

      const materials = Array.isArray(child.material) ? child.material : [child.material];
      for (let i = 0; i < materials.length; i++) {
        const mat = materials[i];
        if (!mat || visitedMaterials.has(mat)) continue;
        visitedMaterials.add(mat);

        if (
          mat instanceof THREE.MeshStandardMaterial ||
          mat instanceof THREE.MeshPhysicalMaterial
        ) {
          // Skip glass/transparent overlays so they don't wash out
          if (mat.transparent && mat.opacity < 0.45) continue;

          this.highlightedRecords.push({
            material: mat,
            originalEmissive: mat.emissive.clone(),
            originalIntensity: mat.emissiveIntensity,
          });
          mat.emissive.setHex(HOVER_EMISSIVE_HEX);
          mat.emissiveIntensity = Math.max(mat.emissiveIntensity, HOVER_EMISSIVE_BASE_INTENSITY);
        }
      }
    });
  }

  private restoreHighlights(): void {
    for (let i = 0; i < this.highlightedRecords.length; i++) {
      const rec = this.highlightedRecords[i];
      rec.material.emissive.copy(rec.originalEmissive);
      rec.material.emissiveIntensity = rec.originalIntensity;
    }
    this.highlightedRecords.length = 0;
  }
}
