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

  // Milestone 2 atmospheric lights (all castShadow = false so shadow casters remain strictly <= 2!)
  private saguaoChandelierLight: THREE.PointLight;
  private saguaoMistLight: THREE.PointLight;
  private saguaoMedallionLight: THREE.PointLight;
  private salaoMoonFill: THREE.PointLight;
  private salaoChandelierLight: THREE.PointLight;
  private salaoMirrorGlow: THREE.PointLight;
  private adegaStairLight: THREE.PointLight;
  private adegaVaultLightE: THREE.PointLight;
  private adegaVaultLightW: THREE.PointLight;
  private cisternaCausticLight: THREE.PointLight;
  private cisternaWellLight: THREE.PointLight;

  // Milestone 3 atmospheric lights (castShadow = false -> dynamic shadow casters remain strictly <= 2!)
  private capelaSanctuaryLight: THREE.PointLight;
  private criptaVaultLight: THREE.PointLight;
  private aposentosMoonFill: THREE.PointLight;
  private aposentosChandelierLight: THREE.PointLight;
  private torreaoObservatoryLight: THREE.PointLight;

  private currentLanternIntensity = LANTERN_PRESETS.standard.intensity;
  private currentLanternDistance = LANTERN_PRESETS.standard.distance;
  private currentFlameScale = 1.0;
  private bibMoonCurrent = 1.0;
  private gabMoonCurrent = 1.0;
  private salaoMoonCurrent = 1.0;
  private aposentosMoonCurrent = 1.0;

  private readonly warmColor = new THREE.Color(0xffb862);
  private readonly mouraColor = new THREE.Color(0x52d6a4);
  private readonly mistColor = new THREE.Color(0x88c4ff);
  private readonly dawnColor = new THREE.Color(0xffd27a);
  private readonly emeraldCaustic = new THREE.Color(0x34d4a2);
  private readonly goldCaustic = new THREE.Color(0xecc464);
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

    // 7. Milestone 2: Saguão Principal (warm chandelier + solstice mist / dawn glow + medallion)
    this.saguaoChandelierLight = new THREE.PointLight(0xffcc84, 2.25, 17.0, 1.4);
    this.saguaoChandelierLight.position.set(9.1, 4.1, 6.8);
    scene.add(this.saguaoChandelierLight);

    this.saguaoMistLight = new THREE.PointLight(0x88c4ff, 2.3, 10.5, 1.5);
    this.saguaoMistLight.position.set(9.1, 2.25, 11.0);
    scene.add(this.saguaoMistLight);

    this.saguaoMedallionLight = new THREE.PointLight(0xf0c258, 0.75, 6.5, 1.7);
    this.saguaoMedallionLight.position.set(9.1, 0.55, 6.8);
    scene.add(this.saguaoMedallionLight);

    // 8. Milestone 2: Salão de Baile (silver Sintra moonlight + ballroom chandelier + mirror shimmer)
    this.salaoMoonFill = new THREE.PointLight(0x98bef6, 2.15, 14.5, 1.4);
    this.salaoMoonFill.position.set(20.1, 3.7, 3.25);
    scene.add(this.salaoMoonFill);

    this.salaoChandelierLight = new THREE.PointLight(0xffcb80, 2.35, 18.0, 1.35);
    this.salaoChandelierLight.position.set(20.4, 4.45, 7.2);
    scene.add(this.salaoChandelierLight);

    this.salaoMirrorGlow = new THREE.PointLight(0x58c8b0, 0.95, 9.5, 1.6);
    this.salaoMirrorGlow.position.set(20.1, 2.35, 2.7);
    scene.add(this.salaoMirrorGlow);

    // 9. Milestone 2: Subsolo Stairs & Adega Abobadada (dim warm amber vault sconces)
    this.adegaStairLight = new THREE.PointLight(0xffa954, 1.5, 9.0, 1.6);
    this.adegaStairLight.position.set(1.1, -0.35, 8.2);
    scene.add(this.adegaStairLight);

    this.adegaVaultLightE = new THREE.PointLight(0xffa64d, 1.85, 11.5, 1.6);
    this.adegaVaultLightE.position.set(-5.6, -1.05, 8.2);
    scene.add(this.adegaVaultLightE);

    this.adegaVaultLightW = new THREE.PointLight(0xffa248, 1.75, 11.5, 1.6);
    this.adegaVaultLightW.position.set(-12.4, -1.05, 8.2);
    scene.add(this.adegaVaultLightW);

    // 10. Milestone 2: Cisterna Subterrânea (animated emerald-gold water caustics & wellhead pulse)
    this.cisternaCausticLight = new THREE.PointLight(0x34d4a2, 2.55, 16.5, 1.35);
    this.cisternaCausticLight.position.set(-21.6, -1.35, 8.2);
    scene.add(this.cisternaCausticLight);

    this.cisternaWellLight = new THREE.PointLight(0x7be8be, 1.65, 9.5, 1.5);
    this.cisternaWellLight.position.set(-22.2, -1.9, 8.2);
    scene.add(this.cisternaWellLight);

    // 11. Milestone 3: Capela Privada & Cripta Familiar
    this.capelaSanctuaryLight = new THREE.PointLight(0xffcf88, 2.0, 15.0, 1.45);
    this.capelaSanctuaryLight.position.set(10.0, 3.6, -4.6);
    scene.add(this.capelaSanctuaryLight);

    this.criptaVaultLight = new THREE.PointLight(0x7ea2dc, 1.65, 13.0, 1.55);
    this.criptaVaultLight.position.set(10.2, -0.7, -17.3);
    scene.add(this.criptaVaultLight);

    // 12. Milestone 3: Aposentos (Sala Verde) & Torreão / Observatório
    this.aposentosMoonFill = new THREE.PointLight(0x98bef6, 2.25, 13.0, 1.4);
    this.aposentosMoonFill.position.set(20.6, 3.4, -4.7);
    scene.add(this.aposentosMoonFill);

    this.aposentosChandelierLight = new THREE.PointLight(0xffc97e, 1.75, 14.0, 1.45);
    this.aposentosChandelierLight.position.set(20.8, 3.55, -2.2);
    scene.add(this.aposentosChandelierLight);

    this.torreaoObservatoryLight = new THREE.PointLight(0x8db6f5, 2.5, 15.0, 1.35);
    this.torreaoObservatoryLight.position.set(36.0, 6.4, -2.6);
    scene.add(this.torreaoObservatoryLight);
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
    const salaoTarget = state.puzzles.salaoWindowDrapesClosed ? 0.08 : 1.0;
    const aposTarget = state.puzzles.aposentosDrapesClosed ? 0.07 : 1.0;
    this.bibMoonCurrent = THREE.MathUtils.lerp(this.bibMoonCurrent, bibTarget, Math.min(1, dt * 4.5));
    this.gabMoonCurrent = THREE.MathUtils.lerp(this.gabMoonCurrent, gabTarget, Math.min(1, dt * 4.5));
    this.salaoMoonCurrent = THREE.MathUtils.lerp(this.salaoMoonCurrent, salaoTarget, Math.min(1, dt * 4.5));
    this.aposentosMoonCurrent = THREE.MathUtils.lerp(this.aposentosMoonCurrent, aposTarget, Math.min(1, dt * 4.5));

    this.bibMoonSpot.intensity = 5.2 * this.bibMoonCurrent;
    this.bibMoonFill.intensity = 1.35 * this.bibMoonCurrent;
    this.gabMoonSpot.intensity = 4.8 * this.gabMoonCurrent;
    this.gabMoonFill.intensity = 1.25 * this.gabMoonCurrent;
    this.salaoMoonFill.intensity = 2.15 * this.salaoMoonCurrent;
    this.aposentosMoonFill.intensity = 2.25 * this.aposentosMoonCurrent;

    // --- 3. Fireplace Hearth, Chandeliers & Milestone 2 Room Atmospheres ---
    const hearthNoise = layeredFlameNoise(elapsed * 0.85 + 9.1);
    const hearthAmp = reducedFlicker ? 0.04 : 0.24;
    this.palace.hearthEmberLight.intensity = 2.45 * (1 + hearthNoise * hearthAmp);

    const chandAmp = reducedFlicker ? 0.015 : 0.06;
    this.chandelierLight.intensity = 1.85 * (1 + perlin1D(elapsed * 1.9) * chandAmp);
    this.gabineteCandleFill.intensity = 1.25 * (1 + perlin1D(elapsed * 1.6 + 5) * chandAmp);
    this.saguaoChandelierLight.intensity = 2.25 * (1 + perlin1D(elapsed * 1.5 + 11) * chandAmp);
    this.salaoChandelierLight.intensity = 2.35 * (1 + perlin1D(elapsed * 1.7 + 19) * chandAmp);
    this.aposentosChandelierLight.intensity = 1.75 * (1 + perlin1D(elapsed * 1.65 + 27) * chandAmp);
    this.palace.aposentosHearthLight.intensity = 2.5 * (1 + layeredFlameNoise(elapsed * 0.9 + 14.2) * hearthAmp);

    // Capela brazier & sanctuary warmth + Cripta subtle pulse
    if (state.puzzles.capelaBrazierLit) {
      this.palace.capelaBrazierLight.intensity = 3.2 * (1 + hearthNoise * hearthAmp);
      this.capelaSanctuaryLight.intensity = 2.7 + (reducedFlicker ? 0 : Math.sin(elapsed * 2.1) * 0.15);
    } else {
      this.palace.capelaBrazierLight.intensity = 0;
      this.capelaSanctuaryLight.intensity = 1.85;
    }
    this.criptaVaultLight.intensity =
      (state.puzzles.procissaoAbsolved ? 2.1 : 1.55) +
      (reducedFlicker ? 0 : Math.sin(elapsed * 1.3) * 0.12);

    // Torreão Observatory moonlight -> golden solstice radiance when Master Armillary aligned!
    if (state.puzzles.masterArmillaryAligned) {
      this.torreaoObservatoryLight.color.lerp(this.dawnColor, Math.min(1, dt * 3));
      this.torreaoObservatoryLight.intensity = THREE.MathUtils.lerp(
        this.torreaoObservatoryLight.intensity,
        3.6,
        Math.min(1, dt * 3)
      );
    } else {
      this.torreaoObservatoryLight.color.lerp(this.mistColor, Math.min(1, dt * 3));
      const surgeBoost = state.lobisomem.moonlightSurge ? 0.85 : 0;
      this.torreaoObservatoryLight.intensity = 2.3 + surgeBoost;
    }

    // Saguão solstice mist -> golden dawn transition & 5-Ward medallion pulse
    const socketedCount = state.puzzles.wardsSocketed.filter(Boolean).length;
    const medPulse = reducedFlicker ? 0 : Math.sin(elapsed * 2.2) * 0.14;
    this.saguaoMedallionLight.intensity = 0.65 + socketedCount * 0.58 + medPulse;

    if (state.puzzles.portaoUnbarred) {
      this.saguaoMistLight.color.lerp(this.dawnColor, Math.min(1, dt * 3));
      this.saguaoMistLight.intensity = THREE.MathUtils.lerp(this.saguaoMistLight.intensity, 3.8, Math.min(1, dt * 3));
    } else {
      this.saguaoMistLight.color.lerp(this.mistColor, Math.min(1, dt * 3));
      const mistWave = reducedFlicker ? 0 : Math.sin(elapsed * 1.8) * 0.25;
      this.saguaoMistLight.intensity = 2.25 + mistWave;
    }

    // Salão de Baile Tremó mirror shimmer & subtle liquid-mercury UV drift
    const undrapedCount =
      (state.puzzles.mirrorsDraped[0] ? 0 : 1) + (state.puzzles.mirrorsDraped[1] ? 0 : 1);
    const mirrorPulse = reducedFlicker ? 0 : Math.sin(elapsed * 2.4) * 0.15;
    this.salaoMirrorGlow.intensity = undrapedCount * 0.48 + (undrapedCount > 0 ? mirrorPulse : 0);

    if (!reducedFlicker) {
      const m1Mat = this.palace.salaoMirror1Surface.material;
      if (m1Mat instanceof THREE.MeshPhysicalMaterial && m1Mat.map && !state.puzzles.mirrorsDraped[0]) {
        m1Mat.map.offset.y = (elapsed * 0.04) % 1;
      }
      const m2Mat = this.palace.salaoMirror2Surface.material;
      if (m2Mat instanceof THREE.MeshPhysicalMaterial && m2Mat.map && !state.puzzles.mirrorsDraped[1]) {
        m2Mat.map.offset.y = (-elapsed * 0.036) % 1;
      }
    }

    // Adega dim warm vault sconces flicker
    const sconceAmp = reducedFlicker ? 0.03 : 0.16;
    this.adegaStairLight.intensity = 1.5 * (1 + perlin1D(elapsed * 2.1 + 3) * sconceAmp);
    this.adegaVaultLightE.intensity = 1.85 * (1 + layeredFlameNoise(elapsed * 0.9 + 21) * sconceAmp);
    this.adegaVaultLightW.intensity = 1.75 * (1 + layeredFlameNoise(elapsed * 0.95 + 37) * sconceAmp);

    // Cisterna animated emerald-gold caustic light pulse & scrolling water plane UVs
    const causticPhase = reducedFlicker ? 0.35 : (Math.sin(elapsed * 1.45) + 1) * 0.5;
    const goldBlend = state.puzzles.mouraAppeased ? 0.82 : 0.25 + causticPhase * 0.35;
    this.tempColor.copy(this.emeraldCaustic).lerp(this.goldCaustic, goldBlend);
    this.cisternaCausticLight.color.copy(this.tempColor);
    this.cisternaCausticLight.intensity =
      (state.puzzles.mouraAppeased ? 2.9 : 2.35) + (reducedFlicker ? 0 : Math.sin(elapsed * 2.3) * 0.35);
    this.cisternaWellLight.color.copy(this.tempColor);
    this.cisternaWellLight.intensity = 1.55 + (reducedFlicker ? 0 : Math.cos(elapsed * 1.9) * 0.22);

    const waterMat = this.palace.cisternaWaterMesh.material;
    if (waterMat instanceof THREE.MeshPhysicalMaterial && waterMat.map) {
      const speed = reducedFlicker ? 0.008 : 0.028;
      waterMat.map.offset.x = (elapsed * speed) % 1;
      waterMat.map.offset.y = (elapsed * speed * 0.65) % 1;
    }

    // --- 4. Candle Flames Subtle Dance ---
    if (!reducedFlicker) {
      const flames = this.palace.candleFlames;
      for (let i = 0; i < flames.length; i++) {
        const f = flames[i];
        const pulse = 1 + Math.sin(elapsed * 6.5 + i * 1.7) * 0.1;
        f.scale.set(1, pulse, 1);
      }
    }

    // --- 5. Slowly Drifting Moonlight Dust Motes (Upper Floor & Cisterna) ---
    const posAttr = this.palace.dustMotes.geometry.getAttribute('position');
    if (posAttr instanceof THREE.BufferAttribute) {
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < posAttr.count; i++) {
        const idx = i * 3;
        const isSubsolo = arr[idx] < -15.0;
        arr[idx] += Math.sin(elapsed * 0.35 + i) * dt * 0.018;
        arr[idx + 1] += dt * 0.022;
        arr[idx + 2] += Math.cos(elapsed * 0.28 + i * 1.3) * dt * 0.016;
        if (isSubsolo) {
          if (arr[idx + 1] > 0.9) arr[idx + 1] = -2.8;
        } else if (arr[idx + 1] > 4.65) {
          arr[idx + 1] = 0.4;
        }
      }
      posAttr.needsUpdate = true;
    }
  }
}
