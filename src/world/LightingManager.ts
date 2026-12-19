import * as THREE from 'three';
import type { LanternLevel, PalaceRefs } from '../types';
import { gameStore } from '../state/gameStore';

// Smooth 1D value-noise helper (Perlin-style cubic Hermite interpolation)
function hash1D(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function perlin1D(x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hash1D(i) * 2 - 1;
  const b = hash1D(i + 1) * 2 - 1;
  return a + (b - a) * u;
}

function layeredFlameNoise(t: number): number {
  return (
    perlin1D(t * 2.4) * 0.55 +
    perlin1D(t * 5.7 + 17.3) * 0.3 +
    perlin1D(t * 11.2 + 41.9) * 0.15
  );
}

const LANTERN_PRESETS: Record<
  LanternLevel,
  { intensity: number; distance: number; flameScale: number; color: number }
> = {
  snuffed: { intensity: 0.0, distance: 4.0, flameScale: 0.001, color: 0xffa84c },
  low: { intensity: 1.45, distance: 9.0, flameScale: 0.62, color: 0xffa448 },
  standard: { intensity: 3.35, distance: 15.0, flameScale: 1.0, color: 0xffb862 },
  flare: { intensity: 6.2, distance: 22.0, flameScale: 1.48, color: 0xffd28a },
};

export class LightingManager {
  private palace: PalaceRefs;

  private lanternLight: THREE.PointLight;
  private bibMoonSpot: THREE.SpotLight;
  private bibMoonFill: THREE.PointLight;
  private gabMoonSpot: THREE.SpotLight;
  private gabMoonFill: THREE.PointLight;
  private chandelierLight: THREE.PointLight;
  private gabineteCandleFill: THREE.PointLight;

  private currentLanternIntensity = LANTERN_PRESETS.standard.intensity;
  private currentLanternDistance = LANTERN_PRESETS.standard.distance;
  private currentFlameScale = 1.0;
  private bibMoonCurrent = 1.0;
  private gabMoonCurrent = 1.0;

  private readonly warmColor = new THREE.Color(0xffb862);
  private readonly mouraColor = new THREE.Color(0x52d6a4);
  private readonly tempColor = new THREE.Color();

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, palace: PalaceRefs) {
    this.palace = palace;

    // 1. Subtle dark-indigo Sintra atmospheric fog & background
    scene.background = new THREE.Color(0x090f1b);
    scene.fog = new THREE.FogExp2(0x0c1424, 0.032);

    // 2. Gothic-indigo hemisphere ambient fill so rooms remain moody yet readable
    const hemi = new THREE.HemisphereLight(0x4c6896, 0x2b1e16, 0.65);
    scene.add(hemi);

    // 3. Off-hand Brass Oil Lantern PointLight attached to camera
    this.lanternLight = new THREE.PointLight(
      LANTERN_PRESETS.standard.color,
      LANTERN_PRESETS.standard.intensity,
      LANTERN_PRESETS.standard.distance,
      1.5
    );
    this.lanternLight.position.set(-0.26, -0.18, -0.45);
    this.lanternLight.castShadow = false;
    camera.add(this.lanternLight);

    // 4. Biblioteca Cool Sintra Moonlight SpotLight (North Arched Window -> Reading Table)
    this.bibMoonSpot = new THREE.SpotLight(0xa0c4f8, 5.2, 16, Math.PI * 0.34, 0.62, 1.2);
    this.bibMoonSpot.position.set(0, 3.85, -4.55);
    this.bibMoonSpot.target.position.set(0, 0.2, -0.4);
    this.bibMoonSpot.castShadow = true;
    this.bibMoonSpot.shadow.mapSize.set(1024, 1024);
    this.bibMoonSpot.shadow.bias = -0.0005;
    scene.add(this.bibMoonSpot, this.bibMoonSpot.target);

    this.bibMoonFill = new THREE.PointLight(0x88b0ee, 1.35, 9.5, 1.6);
    this.bibMoonFill.position.set(0, 2.75, -3.55);
    scene.add(this.bibMoonFill);

    // 5. Gabinete Cool Sintra Moonlight SpotLight (North Arched Window -> Armillary & Desk)
    this.gabMoonSpot = new THREE.SpotLight(0xa0c4f8, 4.8, 15, Math.PI * 0.36, 0.62, 1.2);
    this.gabMoonSpot.position.set(-7.0, 3.65, -4.75);
    this.gabMoonSpot.target.position.set(-7.2, 0.6, -1.5);
    this.gabMoonSpot.castShadow = true;
    this.gabMoonSpot.shadow.mapSize.set(1024, 1024);
    this.gabMoonSpot.shadow.bias = -0.0005;
    scene.add(this.gabMoonSpot, this.gabMoonSpot.target);

    this.gabMoonFill = new THREE.PointLight(0x88b0ee, 1.25, 8.5, 1.6);
    this.gabMoonFill.position.set(-7.0, 2.65, -3.75);
    scene.add(this.gabMoonFill);

    // 6. Warm Chandelier & Gabinete Candlelight Room Accents
    this.chandelierLight = new THREE.PointLight(0xffcb82, 1.85, 14.5, 1.5);
    this.chandelierLight.position.set(0, 3.35, 0.2);
    scene.add(this.chandelierLight);

    this.gabineteCandleFill = new THREE.PointLight(0xffbe74, 1.25, 10.5, 1.6);
    this.gabineteCandleFill.position.set(-7.3, 2.95, 0.65);
    scene.add(this.gabineteCandleFill);
  }

  update(dt: number, elapsed: number): void {
    const state = gameStore.getState();
    const reducedFlicker = state.settings.reducedFlicker;
    const smooth = Math.min(1, dt * 8);

    // --- 1. Oil Lantern Perlin Flicker & Wick State ---
    const preset = LANTERN_PRESETS[state.lanternLevel];
    const flickerAmp = reducedFlicker ? 0.025 : 0.14;
    const noiseVal = layeredFlameNoise(elapsed);
    let flickerMul = 1.0 + noiseVal * flickerAmp;

    // Moura Encantada trap eerie brief dip (photosensitivity-safe when reducedFlicker is on)
    const mouraTimer = state.mouraFlickerTimer;
    this.warmColor.setHex(preset.color);
    if (mouraTimer > 0 && state.lanternLevel !== 'snuffed') {
      const wave = reducedFlicker ? 0.35 : 0.5 + 0.5 * Math.sin(elapsed * 16);
      flickerMul *= 0.48 + 0.42 * wave;
      this.tempColor.copy(this.warmColor).lerp(this.mouraColor, 0.55 * Math.min(1, mouraTimer));
      this.lanternLight.color.copy(this.tempColor);
    } else {
      this.lanternLight.color.copy(this.warmColor);
    }

    const targetIntensity = preset.intensity * flickerMul;
    this.currentLanternIntensity = THREE.MathUtils.lerp(
      this.currentLanternIntensity,
      targetIntensity,
      smooth
    );
    this.currentLanternDistance = THREE.MathUtils.lerp(
      this.currentLanternDistance,
      preset.distance,
      smooth
    );
    this.currentFlameScale = THREE.MathUtils.lerp(
      this.currentFlameScale,
      preset.flameScale,
      smooth
    );

    this.lanternLight.intensity = Math.max(0, this.currentLanternIntensity);
    this.lanternLight.distance = this.currentLanternDistance;

    // Sync lantern viewmodel teardrop flame
    const flame = this.palace.lanternFlameMesh;
    const flameVisible = state.lanternLevel !== 'snuffed' && this.currentFlameScale > 0.05;
    flame.visible = flameVisible;
    if (flameVisible) {
      const sway = reducedFlicker ? 0 : noiseVal * 0.12;
      flame.scale.set(
        this.currentFlameScale * (1 - sway * 0.25),
        this.currentFlameScale * (1 + sway * 0.45),
        this.currentFlameScale * (1 - sway * 0.25)
      );
    }

    // --- 2. Sintra Moonlight Dynamically Dimmed by Velvet Cortinados ---
    const bibTarget = state.puzzles.bibliotecaDrapesClosed ? 0.06 : 1.0;
    const gabTarget = state.puzzles.gabineteDrapesClosed ? 0.06 : 1.0;
    this.bibMoonCurrent = THREE.MathUtils.lerp(this.bibMoonCurrent, bibTarget, Math.min(1, dt * 4.5));
    this.gabMoonCurrent = THREE.MathUtils.lerp(this.gabMoonCurrent, gabTarget, Math.min(1, dt * 4.5));

    this.bibMoonSpot.intensity = 5.2 * this.bibMoonCurrent;
    this.bibMoonFill.intensity = 1.35 * this.bibMoonCurrent;
    this.gabMoonSpot.intensity = 4.8 * this.gabMoonCurrent;
    this.gabMoonFill.intensity = 1.25 * this.gabMoonCurrent;

    // --- 3. Fireplace Hearth & Chandelier Warm Flicker ---
    const hearthNoise = layeredFlameNoise(elapsed * 0.85 + 9.1);
    const hearthAmp = reducedFlicker ? 0.04 : 0.24;
    this.palace.hearthEmberLight.intensity = 2.45 * (1 + hearthNoise * hearthAmp);

    const chandAmp = reducedFlicker ? 0.015 : 0.06;
    this.chandelierLight.intensity = 1.85 * (1 + perlin1D(elapsed * 1.9) * chandAmp);
    this.gabineteCandleFill.intensity = 1.25 * (1 + perlin1D(elapsed * 1.6 + 5) * chandAmp);

    // --- 4. Candle Flames Subtle Dance ---
    if (!reducedFlicker) {
      const flames = this.palace.candleFlames;
      for (let i = 0; i < flames.length; i++) {
        const f = flames[i];
        const pulse = 1 + Math.sin(elapsed * 6.5 + i * 1.7) * 0.1;
        f.scale.set(1, pulse, 1);
      }
    }

    // --- 5. Slowly Drifting Moonlight Dust Motes ---
    const posAttr = this.palace.dustMotes.geometry.getAttribute('position');
    if (posAttr instanceof THREE.BufferAttribute) {
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < posAttr.count; i++) {
        const idx = i * 3;
        arr[idx] += Math.sin(elapsed * 0.35 + i) * dt * 0.018;
        arr[idx + 1] += dt * 0.022;
        arr[idx + 2] += Math.cos(elapsed * 0.28 + i * 1.3) * dt * 0.016;
        if (arr[idx + 1] > 4.65) {
          arr[idx + 1] = 0.4;
        }
      }
      posAttr.needsUpdate = true;
    }
  }
}
