import * as THREE from 'three';
import {
  INTERACTABLE_IDS,
  ITEM_IDS,
  LAYER_INTERACTABLE,
  type ArmillaryRig,
  type AzulejoBoardRig,
  type ContadorRig,
  type InteractableConfig,
  type ItemId,
} from '../types';
import { INITIAL_AZULEJO_BOARD } from '../state/gameStore';
import type { PalaceTextures } from './ProceduralTextures';

// ============================================================================
// Interactable Registration Helpers
// ============================================================================
export function markInteractable(object: THREE.Object3D, id: string): void {
  object.layers.enable(LAYER_INTERACTABLE);
  object.userData.interactableId = id;
  object.traverse((child) => {
    child.layers.enable(LAYER_INTERACTABLE);
    child.userData.interactableId = id;
  });
}

export function registerInteractable(
  interactables: Map<string, InteractableConfig>,
  config: InteractableConfig
): void {
  markInteractable(config.object, config.id);
  interactables.set(config.id, config);
}

// ============================================================================
// Shared Material Builders
// ============================================================================
function makeWoodMaterial(textures: PalaceTextures, color = 0xffffff, roughness = 0.42): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    map: textures.pauSanto.map,
    bumpMap: textures.pauSanto.bumpMap,
    bumpScale: 0.012,
    roughnessMap: textures.pauSanto.roughnessMap,
    roughness,
    metalness: 0.06,
  });
}

function makeBrassMaterial(color = 0xc49a45, roughness = 0.28, metalness = 0.86): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  });
}

function makeDarkIronMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0x262428,
    roughness: 0.52,
    metalness: 0.78,
  });
}

function makeHotspotBeacon(radius: number, color = 0xffd27a): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.6,
  });
  return new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.16, 10, 24), mat);
}

// ============================================================================
// 3D Inspectable Artefact Factory (Used by InspectionRig & World Props)
// ============================================================================
export function createInspectableMesh(itemId: ItemId, textures: PalaceTextures): THREE.Group {
  const group = new THREE.Group();
  const brass = makeBrassMaterial(0xc9a04a, 0.26, 0.88);
  const silver = makeBrassMaterial(0xd4d2cd, 0.22, 0.9);
  const velvetCrimson = new THREE.MeshStandardMaterial({
    color: 0x5c111b,
    roughness: 0.92,
    metalness: 0.02,
  });
  const wood = makeWoodMaterial(textures, 0x9c7b6a, 0.38);

  switch (itemId) {
    case ITEM_IDS.DAGUERREOTIPO: {
      // Open hinged velvet & mahogany daguerreotype case (1854)
      const caseBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.022, 0.27), wood);
      group.add(caseBase);

      // Velvet interior liner
      const liner = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.01, 0.245), velvetCrimson);
      liner.position.y = 0.012;
      group.add(liner);

      // Ornate gilded brass bezel mat
      const matFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.008, 0.225), brass);
      matFrame.position.y = 0.016;
      group.add(matFrame);

      // Silvered copperplate showing the oblique solstice glyph (hotspot: 'daguerreotype_plate')
      const plateMat = new THREE.MeshPhysicalMaterial({
        map: textures.daguerreotype,
        metalness: 0.72,
        roughness: 0.14,
        clearcoat: 0.95,
        clearcoatRoughness: 0.08,
        reflectivity: 1.0,
      });
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.155, 0.2), plateMat);
      plate.rotation.x = -Math.PI / 2;
      plate.position.y = 0.021;
      plate.userData.hotspotId = 'daguerreotype_plate';
      group.add(plate);

      // Hinged velvet lid angled gently behind
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.012, -0.135);
      lidPivot.rotation.x = -0.35;
      const lidWood = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.016, 0.26), wood);
      lidWood.position.set(0, 0.13, -0.01);
      lidWood.rotation.x = Math.PI / 2;
      const lidVelvet = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.006, 0.235), velvetCrimson);
      lidVelvet.position.set(0, 0.13, 0.002);
      lidVelvet.rotation.x = Math.PI / 2;
      lidPivot.add(lidWood, lidVelvet);
      group.add(lidPivot);

      // Subtle hotspot ring on plate edge
      const beacon = makeHotspotBeacon(0.018, 0xdce8ff);
      beacon.rotation.x = Math.PI / 2;
      beacon.position.set(0, 0.024, 0.065);
      beacon.userData.hotspotId = 'daguerreotype_plate';
      group.add(beacon);

      // Slight tilt so plate faces camera nicely
      group.rotation.x = 0.45;
      break;
    }

    case ITEM_IDS.POCKET_WATCH: {
      // Engraved silver Savonnette pocket watch stopped at midnight
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.028, 32), silver);
      body.rotation.x = Math.PI / 2;
      group.add(body);

      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.009, 12, 32), brass);
      bezel.position.z = 0.012;
      group.add(bezel);

      // Watch dial face (00:00)
      const dialMat = new THREE.MeshStandardMaterial({
        map: textures.watchDial,
        roughness: 0.22,
        metalness: 0.08,
      });
      const dial = new THREE.Mesh(new THREE.CircleGeometry(0.078, 32), dialMat);
      dial.position.z = 0.015;
      group.add(dial);

      // Crown stem + bow ring at 12 o'clock
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.028, 16), brass);
      stem.position.y = 0.098;
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 10, 24), brass);
      bow.position.y = 0.118;
      group.add(stem, bow);

      // Hinged front savonnette lid (can be swung open by InspectionRig via name 'watch_lid')
      const lidPivot = new THREE.Group();
      lidPivot.name = 'watch_lid';
      lidPivot.position.set(-0.085, 0, 0.016);
      const lidShell = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.008, 32), silver);
      lidShell.rotation.x = Math.PI / 2;
      lidShell.position.x = 0.085;
      const lidInside = new THREE.Mesh(
        new THREE.CircleGeometry(0.076, 32),
        new THREE.MeshStandardMaterial({
          map: textures.watchInscription,
          roughness: 0.3,
          metalness: 0.72,
        })
      );
      lidInside.rotation.y = Math.PI;
      lidInside.position.set(0.085, 0, -0.005);
      lidPivot.add(lidShell, lidInside);
      // Slightly ajar by default so player sees the clasp & hint of dial
      lidPivot.rotation.y = -0.32;
      group.add(lidPivot);

      // Clasp hotspot button at 3 o'clock ('watch_clasp')
      const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.016, 16, 16), brass);
      clasp.position.set(0.094, 0, 0.012);
      clasp.userData.hotspotId = 'watch_clasp';
      const beacon = makeHotspotBeacon(0.022, 0xffd27a);
      beacon.position.set(0.094, 0, 0.015);
      beacon.userData.hotspotId = 'watch_clasp';
      group.add(clasp, beacon);
      break;
    }

    case ITEM_IDS.LETTER_VASCONCELOS: {
      // Aged cream rag-paper parchment letter with crimson wax seal
      const paperMat = new THREE.MeshStandardMaterial({
        map: textures.parchmentLetter,
        roughness: 0.85,
        metalness: 0.02,
      });
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.005), paperMat);
      group.add(sheet);

      // Folded bottom flap accent
      const flap = new THREE.Mesh(
        new THREE.BoxGeometry(0.236, 0.09, 0.006),
        new THREE.MeshStandardMaterial({ color: 0xe3d6b8, roughness: 0.88 })
      );
      flap.position.set(0, -0.1, 0.004);
      group.add(flap);

      // Crimson Vasconcelos wax seal ('letter_seal')
      const waxMat = new THREE.MeshPhysicalMaterial({
        color: 0x8f1822,
        roughness: 0.32,
        clearcoat: 0.45,
      });
      const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.012, 24), waxMat);
      seal.rotation.x = Math.PI / 2;
      seal.position.set(0, -0.055, 0.01);
      seal.userData.hotspotId = 'letter_seal';

      const signetRing = makeHotspotBeacon(0.024, 0xffa06b);
      signetRing.position.set(0, -0.055, 0.017);
      signetRing.userData.hotspotId = 'letter_seal';
      group.add(seal, signetRing);
      break;
    }

    case ITEM_IDS.OURO_FALSO: {
      // Moura's gleaming suspicious golden key trap with eerie emerald caustic underside
      const fakeGold = new THREE.MeshPhysicalMaterial({
        color: 0xffd84d,
        emissive: 0x2b4d24,
        emissiveIntensity: 0.32,
        metalness: 0.96,
        roughness: 0.1,
        clearcoat: 0.8,
      });

      // Ornate bow
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 14, 28), fakeGold);
      bow.position.y = 0.075;
      group.add(bow);

      // Shaft
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 16), fakeGold);
      shaft.position.y = -0.045;
      group.add(shaft);

      // Collar & ward teeth
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 16), fakeGold);
      collar.position.y = 0.02;
      const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.018, 0.01), fakeGold);
      tooth1.position.set(0.024, -0.09, 0);
      const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.014, 0.01), fakeGold);
      tooth2.position.set(0.02, -0.115, 0);
      group.add(collar, tooth1, tooth2);

      // Backside / underside liquid emerald caustic medallion (no hallmark! hotspot: 'ouro_underside')
      const emeraldMat = new THREE.MeshStandardMaterial({
        color: 0x23c483,
        emissive: 0x10a86b,
        emissiveIntensity: 0.85,
        roughness: 0.12,
        metalness: 0.45,
      });
      const undersidePlate = new THREE.Mesh(new THREE.CircleGeometry(0.042, 24), emeraldMat);
      undersidePlate.position.set(0, 0.075, -0.012);
      undersidePlate.rotation.y = Math.PI;
      undersidePlate.userData.hotspotId = 'ouro_underside';

      const emeraldRing = makeHotspotBeacon(0.045, 0x3ef0a8);
      emeraldRing.position.set(0, 0.075, -0.014);
      emeraldRing.userData.hotspotId = 'ouro_underside';
      group.add(undersidePlate, emeraldRing);
      break;
    }

    case ITEM_IDS.PENTE_OURO: {
      // Authentic tarnished Moorish golden comb with fine patina & Silves hallmark
      const realGold = makeBrassMaterial(0xc89d42, 0.36, 0.85);
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.036, 0.014), realGold);
      spine.position.y = 0.045;
      group.add(spine);

      // Moorish arch filigree crest
      const crest = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.014, 24, 1, false, 0, Math.PI),
        realGold
      );
      crest.rotation.z = Math.PI / 2;
      crest.rotation.y = Math.PI / 2;
      crest.position.y = 0.058;
      group.add(crest);

      // 11 carved comb teeth
      for (let i = -5; i <= 5; i++) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.085, 0.008), realGold);
        tooth.position.set(i * 0.0155, -0.012, 0);
        group.add(tooth);
      }
      break;
    }

    case ITEM_IDS.PIRES_VISTA_ALEGRE: {
      // Cobalt-and-gold Vista Alegre porcelain saucer
      const porcelain = new THREE.MeshPhysicalMaterial({
        color: 0xf4f3ee,
        roughness: 0.12,
        clearcoat: 0.95,
        clearcoatRoughness: 0.06,
      });
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.07, 0.022, 32), porcelain);
      const cobaltBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.105, 0.0045, 10, 32),
        new THREE.MeshStandardMaterial({ color: 0x1f4578, roughness: 0.2 })
      );
      cobaltBand.rotation.x = Math.PI / 2;
      cobaltBand.position.y = 0.011;
      const goldRim = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.003, 10, 32), brass);
      goldRim.rotation.x = Math.PI / 2;
      goldRim.position.y = 0.012;
      group.add(dish, cobaltBand, goldRim);
      break;
    }

    case ITEM_IDS.PAO_VINHO: {
      // Rustic broa loaf slice + small ruby Port wine glass decanter
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x4f0e1b,
        roughness: 0.08,
        metalness: 0.05,
        transmission: 0.35,
        transparent: true,
        opacity: 0.9,
        clearcoat: 1.0,
      });
      const bottleBody = new THREE.Mesh(new THREE.SphereGeometry(0.048, 20, 18), glassMat);
      bottleBody.scale.set(1, 1.15, 1);
      bottleBody.position.set(-0.04, 0.052, 0);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.065, 16), glassMat);
      neck.position.set(-0.04, 0.115, 0);
      const stopper = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 14), brass);
      stopper.position.set(-0.04, 0.155, 0);

      const breadMat = new THREE.MeshStandardMaterial({ color: 0xb07c45, roughness: 0.92 });
      const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), breadMat);
      loaf.scale.set(1.2, 0.62, 0.9);
      loaf.position.set(0.055, 0.032, 0.02);
      group.add(bottleBody, neck, stopper, loaf);
      break;
    }

    case ITEM_IDS.MIGAS: {
      // Vista Alegre saucer piled with Port-steeped bread migas
      const base = createInspectableMesh(ITEM_IDS.PIRES_VISTA_ALEGRE, textures);
      group.add(base);
      const migasMat = new THREE.MeshStandardMaterial({ color: 0x6e2826, roughness: 0.78 });
      const mound = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), migasMat);
      mound.scale.set(1.15, 0.52, 1.15);
      mound.position.y = 0.025;
      group.add(mound);
      for (let i = 0; i < 6; i++) {
        const crumb = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.014, 0),
          new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x8f4e2b : 0x5c1922, roughness: 0.85 })
        );
        const a = (i / 6) * Math.PI * 2;
        crumb.position.set(Math.cos(a) * 0.042, 0.036, Math.sin(a) * 0.042);
        group.add(crumb);
      }
      break;
    }

    case ITEM_IDS.SAL_GROSSO: {
      // Coarse sea salt linen pouch tied with twine + spilled white salt crystals
      const linenMat = new THREE.MeshStandardMaterial({ color: 0xcabaa0, roughness: 0.94 });
      const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 16), linenMat);
      pouch.scale.set(1, 1.12, 0.95);
      pouch.position.y = 0.068;
      const tie = new THREE.Mesh(
        new THREE.TorusGeometry(0.032, 0.006, 8, 20),
        new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.9 })
      );
      tie.rotation.x = Math.PI / 2;
      tie.position.y = 0.125;
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.028, 0.032, 16), linenMat);
      cuff.position.y = 0.145;
      const saltMat = new THREE.MeshStandardMaterial({
        color: 0xf6f6f2,
        roughness: 0.35,
        emissive: 0x262a33,
      });
      const crystals = new THREE.Mesh(new THREE.DodecahedronGeometry(0.028, 1), saltMat);
      crystals.scale.set(1.2, 0.45, 1.2);
      crystals.position.y = 0.152;
      group.add(pouch, tie, cuff, crystals);
      break;
    }

    case ITEM_IDS.SELO_CERA: {
      // Crimson sealing wax sticks + brass Vasconcelos signet stamp
      const waxMat = new THREE.MeshPhysicalMaterial({
        color: 0x8d1521,
        roughness: 0.28,
        clearcoat: 0.55,
      });
      const stick1 = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.022, 0.15), waxMat);
      stick1.position.set(-0.026, 0.012, 0);
      stick1.rotation.y = 0.14;
      const stick2 = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.022, 0.14), waxMat);
      stick2.position.set(0.014, 0.012, 0.01);
      stick2.rotation.y = -0.18;

      const stampHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.085, 16), wood);
      stampHandle.position.set(0.055, 0.06, -0.02);
      const stampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.016, 20), brass);
      stampBase.position.set(0.055, 0.012, -0.02);
      group.add(stick1, stick2, stampHandle, stampBase);
      break;
    }

    case ITEM_IDS.SIGNO_SAIMAO: {
      // Traditional Portuguese silver Signo-Saimão pentalfa amulet on chain
      const outer = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.007, 12, 32), silver);
      group.add(outer);

      // 5-pointed silver star bars
      for (let i = 0; i < 5; i++) {
        const a1 = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const a2 = -Math.PI / 2 + (((i + 2) % 5) * Math.PI * 2) / 5;
        const p1 = new THREE.Vector3(Math.cos(a1) * 0.068, Math.sin(a1) * 0.068, 0);
        const p2 = new THREE.Vector3(Math.cos(a2) * 0.068, Math.sin(a2) * 0.068, 0);
        const mid = p1.clone().add(p2).multiplyScalar(0.5);
        const len = p1.distanceTo(p2);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.007, 0.007), silver);
        bar.position.copy(mid);
        bar.rotation.z = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        group.add(bar);
      }
      const bail = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0035, 8, 20), silver);
      bail.position.y = 0.088;
      group.add(bail);
      break;
    }

    case ITEM_IDS.CHAVE_GABINETE: {
      // Delicate antique brass vitrine key
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 12, 24), brass);
      bow.position.y = 0.055;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.11, 14), brass);
      shaft.position.y = -0.025;
      const bit = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.007), brass);
      bit.position.set(0.018, -0.062, 0);
      group.add(bow, shaft, bit);
      break;
    }

    case ITEM_IDS.WARD_III: {
      // Tarnished brass skeleton key of O Fradinho with glowing ember-pierced bow
      const darkBrass = makeBrassMaterial(0xb48636, 0.34, 0.88);
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 14, 28), darkBrass);
      bow.position.y = 0.085;
      const emberRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.038, 0.005, 10, 24),
        new THREE.MeshStandardMaterial({
          color: 0xff6e2b,
          emissive: 0xff5a18,
          emissiveIntensity: 1.4,
          roughness: 0.3,
        })
      );
      emberRing.position.y = 0.085;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.17, 16), darkBrass);
      shaft.position.y = -0.045;
      const wardA = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.018, 0.01), darkBrass);
      wardA.position.set(0.026, -0.095, 0);
      const wardB = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.016, 0.01), darkBrass);
      wardB.position.set(0.02, -0.122, 0);
      group.add(bow, emberRing, shaft, wardA, wardB);
      break;
    }
  }

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return group;
}

export function createWorldPropMesh(itemId: ItemId, textures: PalaceTextures): THREE.Group {
  const mesh = createInspectableMesh(itemId, textures);
  // Subtle scale tweak so tabletop props read clearly at first-person distance
  if (
    itemId === ITEM_IDS.POCKET_WATCH ||
    itemId === ITEM_IDS.CHAVE_GABINETE ||
    itemId === ITEM_IDS.OURO_FALSO ||
    itemId === ITEM_IDS.WARD_III ||
    itemId === ITEM_IDS.SIGNO_SAIMAO
  ) {
    mesh.scale.setScalar(1.15);
  }
  return mesh;
}

// ============================================================================
// Hero Puzzle 1: Indo-Portuguese Contador (4 Drawers + Hidden Segredo Tray)
// Local front faces +Z so drawers & secret tray slide cleanly along +Z.
// ============================================================================
export function createContador(
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>,
  worldProps: Map<string, THREE.Object3D>
): ContadorRig {
  const group = new THREE.Group();
  const wood = makeWoodMaterial(textures, 0xffffff, 0.38);
  const inlayMat = new THREE.MeshStandardMaterial({
    color: 0xe6dec8,
    roughness: 0.4,
    metalness: 0.08,
  });
  const brass = makeBrassMaterial(0xc89e46, 0.28, 0.86);

  // Turned 4-leg stand (height 0.72m)
  const standH = 0.72;
  const legOffsets: [number, number][] = [
    [-0.56, -0.26],
    [0.56, -0.26],
    [-0.56, 0.26],
    [0.56, 0.26],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, standH, 12), wood);
    leg.position.set(lx, standH / 2, lz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), wood);
    bulb.position.set(lx, standH * 0.52, lz);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), wood);
    foot.position.set(lx, 0.044, lz);
    group.add(leg, bulb, foot);
  }

  // Lower stretcher bars & stand tabletop
  const stretcherFront = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.045, 0.045), wood);
  stretcherFront.position.set(0, 0.2, 0.26);
  const stretcherBack = stretcherFront.clone();
  stretcherBack.position.z = -0.26;
  const stretcherL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.56), wood);
  stretcherL.position.set(-0.56, 0.2, 0);
  const stretcherR = stretcherL.clone();
  stretcherR.position.x = 0.56;
  const standTop = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.06, 0.68), wood);
  standTop.position.set(0, standH + 0.03, 0);
  group.add(stretcherFront, stretcherBack, stretcherL, stretcherR, standTop);

  // Upper Indo-Portuguese cabinet body (y = 0.78..1.66)
  const cabBaseY = standH + 0.06;
  const cabH = 0.88;
  const cabW = 1.24;
  const cabD = 0.6;

  // Back, left, top, bottom panels (open front for drawers, right side pilaster holds segredo)
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(cabW, cabH, 0.05), wood);
  backPanel.position.set(0, cabBaseY + cabH / 2, -cabD / 2 + 0.025);
  const leftPanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, cabH, cabD), wood);
  leftPanel.position.set(-cabW / 2 + 0.03, cabBaseY + cabH / 2, 0);
  const rightPanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, cabH, cabD), wood);
  rightPanel.position.set(cabW / 2 - 0.03, cabBaseY + cabH / 2, 0);
  const topCrown = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.1, 0.08, cabD + 0.08), wood);
  topCrown.position.set(0, cabBaseY + cabH + 0.04, 0);
  const innerFloor = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.06, 0.04, cabD - 0.04), wood);
  innerFloor.position.set(0, cabBaseY + 0.02, 0);
  group.add(backPanel, leftPanel, rightPanel, topCrown, innerFloor);

  // Decorative bone/ivory inlay cornice trim
  const crownInlay = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.02, 0.014, 0.014), inlayMat);
  crownInlay.position.set(0, cabBaseY + cabH + 0.015, cabD / 2 + 0.036);
  group.add(crownInlay);

  // 4 stacked sliding drawers (index 0..3 => Drawer 1..4)
  const drawerIds = [
    INTERACTABLE_IDS.CONTADOR_DRAWER_1,
    INTERACTABLE_IDS.CONTADOR_DRAWER_2,
    INTERACTABLE_IDS.CONTADOR_DRAWER_3,
    INTERACTABLE_IDS.CONTADOR_DRAWER_4,
  ];
  const drawerW = 0.88;
  const drawerH = 0.185;
  const drawerD = 0.52;
  const drawerX = -0.1; // Left of the right-hand segredo pilaster
  const closedZ = 0.03;

  const drawers: THREE.Object3D[] = [];
  const drawerClosedZ: number[] = [];

  for (let i = 0; i < 4; i++) {
    const dGroup = new THREE.Group();
    const dy = cabBaseY + cabH - 0.13 - i * 0.205;
    dGroup.position.set(drawerX, dy, closedZ);

    // Drawer box & ornate front face
    const box = new THREE.Mesh(new THREE.BoxGeometry(drawerW - 0.04, drawerH - 0.03, drawerD), wood);
    const face = new THREE.Mesh(new THREE.BoxGeometry(drawerW, drawerH, 0.032), wood);
    face.position.z = drawerD / 2;

    // Ivory marquetry rectangle border on drawer face
    const inlayTop = new THREE.Mesh(new THREE.BoxGeometry(drawerW - 0.08, 0.012, 0.01), inlayMat);
    inlayTop.position.set(0, drawerH / 2 - 0.024, drawerD / 2 + 0.016);
    const inlayBot = inlayTop.clone();
    inlayBot.position.y = -drawerH / 2 + 0.024;

    // Brass keyhole escutcheon & twin drop handles
    const escutcheon = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.072, 0.012), brass);
    escutcheon.position.set(0, 0, drawerD / 2 + 0.018);
    const pullL = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0055, 8, 18), brass);
    pullL.position.set(-0.26, -0.008, drawerD / 2 + 0.026);
    const pullR = pullL.clone();
    pullR.position.x = 0.26;

    dGroup.add(box, face, inlayTop, inlayBot, escutcheon, pullL, pullR);
    group.add(dGroup);

    drawers.push(dGroup);
    drawerClosedZ.push(closedZ);

    registerInteractable(interactables, {
      id: drawerIds[i],
      labelKey: 'interact.contador_drawer',
      verb: 'slide',
      maxDistance: 2.8,
      object: dGroup,
      enabled: true,
    });
  }

  // Hidden side pilaster latch ('CONTADOR_SEGREDO') on the right front side of the cabinet
  const segredoPilaster = new THREE.Group();
  segredoPilaster.position.set(0.47, cabBaseY + cabH / 2, cabD / 2 - 0.01);
  const pilasterBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, cabH - 0.06, 0.055), wood);
  const pilasterInlay = new THREE.Mesh(new THREE.BoxGeometry(0.04, cabH - 0.16, 0.012), inlayMat);
  pilasterInlay.position.z = 0.028;
  const springStud = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), brass);
  springStud.position.set(0, 0.06, 0.036);
  segredoPilaster.add(pilasterBody, pilasterInlay, springStud);
  group.add(segredoPilaster);

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.CONTADOR_SEGREDO,
    labelKey: 'interact.contador_segredo',
    verb: 'use',
    maxDistance: 2.8,
    object: segredoPilaster,
    enabled: false,
  });

  // Hidden sliding secret tray inside the right pilaster bay (slides out along +Z)
  const trayClosedZ = 0.0;
  const segredoTray = new THREE.Group();
  segredoTray.position.set(0.46, cabBaseY + 0.28, trayClosedZ);
  const trayBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.44), wood);
  const velvetBed = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.01, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x5c111b, roughness: 0.92 })
  );
  velvetBed.position.y = 0.022;
  segredoTray.add(trayBox, velvetBed);

  // Authentic Golden Comb & Vitrine Brass Key resting inside the secret tray
  const chaveGabineteMesh = createWorldPropMesh(ITEM_IDS.CHAVE_GABINETE, textures);
  chaveGabineteMesh.rotation.x = Math.PI / 2;
  chaveGabineteMesh.position.set(0, 0.042, 0.11);
  chaveGabineteMesh.visible = false;
  segredoTray.add(chaveGabineteMesh);

  const penteOuroMesh = createWorldPropMesh(ITEM_IDS.PENTE_OURO, textures);
  penteOuroMesh.rotation.x = Math.PI / 2;
  penteOuroMesh.rotation.z = Math.PI / 2;
  penteOuroMesh.position.set(0, 0.042, -0.06);
  penteOuroMesh.visible = false;
  segredoTray.add(penteOuroMesh);

  group.add(segredoTray);

  worldProps.set(INTERACTABLE_IDS.PROP_CHAVE_GABINETE, chaveGabineteMesh);
  worldProps.set(INTERACTABLE_IDS.PROP_PENTE_OURO, penteOuroMesh);

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_CHAVE_GABINETE,
    labelKey: 'item.chave_gabinete.name',
    verb: 'pickup',
    maxDistance: 2.6,
    object: chaveGabineteMesh,
    enabled: false,
  });

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_PENTE_OURO,
    labelKey: 'item.pente_ouro.name',
    verb: 'pickup',
    maxDistance: 2.6,
    object: penteOuroMesh,
    enabled: false,
  });

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return {
    group,
    drawers: drawers as [THREE.Object3D, THREE.Object3D, THREE.Object3D, THREE.Object3D],
    drawerClosedZ: drawerClosedZ as [number, number, number, number],
    segredoPilaster,
    segredoTray,
    trayClosedZ,
    chaveGabineteMesh,
    penteOuroMesh,
  };
}

// ============================================================================
// Hero Puzzle 2: Brass Esfera Armilar (3 Rotatable Concentric Brass Rings)
// ============================================================================
export function createArmillarySphere(
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>,
  worldProps: Map<string, THREE.Object3D>
): ArmillaryRig {
  const group = new THREE.Group();
  const wood = makeWoodMaterial(textures, 0x8c604c, 0.36);
  const brass = makeBrassMaterial(0xcba249, 0.24, 0.88);
  const darkBrass = makeBrassMaterial(0x8e6b29, 0.38, 0.82);

  // Turned mahogany tripod pedestal stand (y = 0..0.94)
  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.1, 8), wood);
  basePlinth.position.y = 0.05;
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 0.72, 16), wood);
  column.position.y = 0.45;
  const collar = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), wood);
  collar.scale.set(1, 0.65, 1);
  collar.position.y = 0.54;
  const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.12, 8), wood);
  capital.position.y = 0.86;
  group.add(basePlinth, column, collar, capital);

  // Base brass cradle & unlockable secret compartment (y = 0.92..1.02)
  const cradleRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.015, 10, 28), darkBrass);
  cradleRing.rotation.x = Math.PI / 2;
  cradleRing.position.y = 0.94;
  group.add(cradleRing);

  // Compartment lid/drawer that slides open when armillary is solved
  const baseCompartment = new THREE.Group();
  baseCompartment.position.set(0, 0.87, 0);
  const compBox = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.075, 8), darkBrass);
  const compKnob = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 12), brass);
  compKnob.position.set(0, 0, 0.17);
  baseCompartment.add(compBox, compKnob);

  // Crimson Sealing Wax hidden inside the base compartment
  const seloCeraMesh = createWorldPropMesh(ITEM_IDS.SELO_CERA, textures);
  seloCeraMesh.position.set(0, 0.05, 0.02);
  seloCeraMesh.visible = false;
  baseCompartment.add(seloCeraMesh);
  group.add(baseCompartment);

  worldProps.set(INTERACTABLE_IDS.PROP_SELO_CERA, seloCeraMesh);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_SELO_CERA,
    labelKey: 'item.selo_cera.name',
    verb: 'pickup',
    maxDistance: 2.8,
    object: seloCeraMesh,
    enabled: false,
  });

  // Outer brass cradle arch supporting the armillary center at y = 1.38
  const sphereCenterY = 1.38;
  const supportArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.014, 10, 32, Math.PI),
    darkBrass
  );
  supportArch.position.y = sphereCenterY;
  supportArch.rotation.z = Math.PI;
  const stemPin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.14, 12), darkBrass);
  stemPin.position.y = 0.98;
  // Top solstice alignment marker needle
  const topNeedle = new THREE.Mesh(
    new THREE.ConeGeometry(0.024, 0.07, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffd27a,
      emissive: 0x704c12,
      emissiveIntensity: 0.6,
      metalness: 0.9,
      roughness: 0.2,
    })
  );
  topNeedle.rotation.x = Math.PI;
  topNeedle.position.set(0, sphereCenterY + 0.39, 0);

  // Central gilded terrestrial/solar core & polar axis rod
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 16), brass);
  core.position.y = sphereCenterY;
  const axisRod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.68, 10), darkBrass);
  axisRod.position.y = sphereCenterY;
  axisRod.rotation.z = 0.41; // 23.5 deg axial tilt
  group.add(supportArch, stemPin, topNeedle, core, axisRod);

  // 3 independently rotatable concentric brass rings (Ecliptic, Solstice, Meridian)
  const ringConfigs: Array<{
    id: string;
    labelKey: string;
    radius: number;
    tube: number;
    markerColor: number;
    tiltX: number;
    tiltY: number;
  }> = [
    {
      id: INTERACTABLE_IDS.ARMILLARY_RING_0,
      labelKey: 'interact.armillary_ring_0',
      radius: 0.31,
      tube: 0.016,
      markerColor: 0xd9383a, // Crimson solstice jewel
      tiltX: 0.22,
      tiltY: 0.0,
    },
    {
      id: INTERACTABLE_IDS.ARMILLARY_RING_1,
      labelKey: 'interact.armillary_ring_1',
      radius: 0.245,
      tube: 0.015,
      markerColor: 0x2d74c4, // Cobalt jewel
      tiltX: -0.18,
      tiltY: 0.55,
    },
    {
      id: INTERACTABLE_IDS.ARMILLARY_RING_2,
      labelKey: 'interact.armillary_ring_2',
      radius: 0.18,
      tube: 0.014,
      markerColor: 0xf0c250, // Sun gold jewel
      tiltX: 0.12,
      tiltY: -0.55,
    },
  ];

  const rings: THREE.Object3D[] = [];
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  for (const cfg of ringConfigs) {
    const holder = new THREE.Group();
    holder.position.y = sphereCenterY;
    holder.rotation.set(cfg.tiltX, cfg.tiltY, 0);

    const ringGroup = new THREE.Group();

    const torus = new THREE.Mesh(new THREE.TorusGeometry(cfg.radius, cfg.tube, 14, 48), brass);
    ringGroup.add(torus);

    // 12 degree-tick studs (30 deg steps = 0..11)
    for (let t = 0; t < 12; t++) {
      const a = (t * Math.PI * 2) / 12;
      const tick = new THREE.Mesh(
        new THREE.SphereGeometry(t === 0 ? 0.022 : 0.009, 10, 10),
        t === 0
          ? new THREE.MeshStandardMaterial({
              color: cfg.markerColor,
              emissive: cfg.markerColor,
              emissiveIntensity: 0.55,
              roughness: 0.2,
              metalness: 0.4,
            })
          : darkBrass
      );
      tick.position.set(Math.sin(a) * cfg.radius, Math.cos(a) * cfg.radius, 0);
      ringGroup.add(tick);
    }

    // Invisible slightly thicker hit torus so clicking individual rings is crisp & forgiving
    const hitTorus = new THREE.Mesh(new THREE.TorusGeometry(cfg.radius, 0.032, 8, 24), hitMat);
    ringGroup.add(hitTorus);

    holder.add(ringGroup);
    group.add(holder);
    rings.push(ringGroup);

    registerInteractable(interactables, {
      id: cfg.id,
      labelKey: cfg.labelKey,
      verb: 'rotate',
      maxDistance: 2.9,
      object: ringGroup,
      enabled: true,
    });
  }

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material !== hitMat) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return {
    group,
    rings: rings as [THREE.Object3D, THREE.Object3D, THREE.Object3D],
    baseCompartment,
    seloCeraMesh,
  };
}

// ============================================================================
// Hero Puzzle 3: Sliding 3x3 Azulejo Dado Mosaic Panel
// Local front faces +Z. Tiles indexed 0..7 placed in slots 0..8.
// ============================================================================
export function createAzulejoBoard(
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>
): AzulejoBoardRig {
  const group = new THREE.Group();

  const liozMat = new THREE.MeshStandardMaterial({
    map: textures.pedraLioz.map,
    bumpMap: textures.pedraLioz.bumpMap,
    bumpScale: 0.015,
    roughnessMap: textures.pedraLioz.roughnessMap,
    roughness: 0.78,
  });

  const slateBackMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e26,
    roughness: 0.85,
    metalness: 0.15,
  });

  // Recessed stone border frame (1.06m x 1.06m)
  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.025), slateBackMat);
  group.add(backPlate);

  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.075), liozMat);
  frameTop.position.set(0, 0.49, 0.02);
  const frameBot = frameTop.clone();
  frameBot.position.y = -0.49;
  const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.075), liozMat);
  frameLeft.position.set(-0.49, 0, 0.02);
  const frameRight = frameLeft.clone();
  frameRight.position.x = 0.49;
  group.add(frameTop, frameBot, frameLeft, frameRight);

  const tileSpacing = 0.285;
  const getSlotLocalPosition = (slotIndex: number): THREE.Vector3 => {
    const row = Math.floor(slotIndex / 3);
    const col = slotIndex % 3;
    return new THREE.Vector3((col - 1) * tileSpacing, (1 - row) * tileSpacing, 0.032);
  };

  const tileIds = [
    INTERACTABLE_IDS.AZULEJO_TILE_0,
    INTERACTABLE_IDS.AZULEJO_TILE_1,
    INTERACTABLE_IDS.AZULEJO_TILE_2,
    INTERACTABLE_IDS.AZULEJO_TILE_3,
    INTERACTABLE_IDS.AZULEJO_TILE_4,
    INTERACTABLE_IDS.AZULEJO_TILE_5,
    INTERACTABLE_IDS.AZULEJO_TILE_6,
    INTERACTABLE_IDS.AZULEJO_TILE_7,
  ];

  const tileGeo = new THREE.BoxGeometry(0.272, 0.272, 0.03);
  const ceramicSideMat = new THREE.MeshStandardMaterial({ color: 0xcfc8ba, roughness: 0.72 });
  const tiles: THREE.Mesh[] = [];

  for (let tileId = 0; tileId < 8; tileId++) {
    const frontMat = new THREE.MeshPhysicalMaterial({
      map: textures.azulejoPuzzleTiles[tileId],
      bumpMap: textures.azulejoDado.bumpMap,
      bumpScale: 0.004,
      roughness: 0.14,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1,
    });
    // BoxGeometry material order: +x, -x, +y, -y, +z (front), -z (back)
    const mesh = new THREE.Mesh(tileGeo, [
      ceramicSideMat,
      ceramicSideMat,
      ceramicSideMat,
      ceramicSideMat,
      frontMat,
      ceramicSideMat,
    ]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const initialSlot = INITIAL_AZULEJO_BOARD.indexOf(tileId);
    mesh.position.copy(getSlotLocalPosition(initialSlot >= 0 ? initialSlot : tileId));
    group.add(mesh);
    tiles.push(mesh);

    registerInteractable(interactables, {
      id: tileIds[tileId],
      labelKey: 'interact.azulejo_tile',
      verb: 'slide',
      maxDistance: 3.1,
      object: mesh,
      enabled: true,
    });
  }

  return {
    group,
    tiles,
    getSlotLocalPosition,
  };
}

// ============================================================================
// Palace Furniture Builders (Bookcases, Tables, Vitrine, Globe, Chandelier)
// ============================================================================
export function createBookcase(
  textures: PalaceTextures,
  width: number,
  height: number,
  depth = 0.44
): THREE.Group {
  const group = new THREE.Group();
  const wood = makeWoodMaterial(textures, 0xffffff, 0.42);
  const brass = makeBrassMaterial(0xb8903e, 0.35, 0.8);
  const bookMat = new THREE.MeshStandardMaterial({
    map: textures.bookSpines,
    roughness: 0.68,
    metalness: 0.08,
  });

  // Outer carcass
  const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.04), wood);
  back.position.set(0, height / 2, -depth / 2 + 0.02);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.06, height, depth), wood);
  sideL.position.set(-width / 2 + 0.03, height / 2, 0);
  const sideR = sideL.clone();
  sideR.position.x = width / 2 - 0.03;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.14, depth + 0.04), wood);
  plinth.position.set(0, 0.07, 0.01);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.14, depth + 0.08), wood);
  crown.position.set(0, height - 0.07, 0.02);
  const brassRail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, width, 10), brass);
  brassRail.rotation.z = Math.PI / 2;
  brassRail.position.set(0, height * 0.72, depth / 2 + 0.03);
  group.add(back, sideL, sideR, plinth, crown, brassRail);

  const shelfCount = Math.max(4, Math.floor((height - 0.35) / 0.48));
  const shelfStep = (height - 0.34) / shelfCount;
  for (let i = 0; i < shelfCount; i++) {
    const sy = 0.16 + i * shelfStep;
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 0.035, depth - 0.04), wood);
    shelf.position.set(0, sy, 0);
    group.add(shelf);

    // Populated leather book row resting on shelf
    const booksH = shelfStep * 0.72;
    const books = new THREE.Mesh(new THREE.BoxGeometry(width - 0.14, booksH, depth * 0.64), bookMat);
    books.position.set(0, sy + 0.018 + booksH / 2, 0.02);
    group.add(books);
  }

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return group;
}

export function createRollingLadder(textures: PalaceTextures, height = 3.2): THREE.Group {
  const group = new THREE.Group();
  const wood = makeWoodMaterial(textures, 0x9c765a, 0.4);
  const brass = makeBrassMaterial(0xc49a45, 0.3, 0.85);

  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.04, height, 0.06), wood);
  railL.position.set(-0.22, height / 2, 0);
  const railR = railL.clone();
  railR.position.x = 0.22;
  group.add(railL, railR);

  const rungs = Math.floor(height / 0.32);
  for (let i = 1; i < rungs; i++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.026, 0.05), wood);
    rung.position.set(0, i * 0.32, 0);
    group.add(rung);
  }

  // Brass top hooks
  for (const sx of [-0.22, 0.22]) {
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 16, Math.PI), brass);
    hook.position.set(sx, height + 0.01, -0.02);
    hook.rotation.y = Math.PI / 2;
    group.add(hook);
  }

  group.rotation.x = -0.14; // Leaning gently against bookcase
  return group;
}

export function createLibraryTable(textures: PalaceTextures): THREE.Group {
  const group = new THREE.Group();
  const wood = makeWoodMaterial(textures, 0xffffff, 0.38);
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x223b2c, roughness: 0.72 });
  const brass = makeBrassMaterial();

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.075, 1.05), wood);
  top.position.y = 0.76;
  const leatherPad = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.012, 0.78), leatherMat);
  leatherPad.position.y = 0.8;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.1, 0.86), wood);
  apron.position.y = 0.68;
  group.add(top, leatherPad, apron);

  const legs: [number, number][] = [
    [-0.92, -0.38],
    [0.92, -0.38],
    [-0.92, 0.38],
    [0.92, 0.38],
  ];
  for (const [lx, lz] of legs) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.034, 0.72, 12), wood);
    leg.position.set(lx, 0.36, lz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.06, 12), brass);
    cap.position.set(lx, 0.03, lz);
    group.add(leg, cap);
  }

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return group;
}

export function createStudyDesk(textures: PalaceTextures): THREE.Group {
  const group = new THREE.Group();
  const wood = makeWoodMaterial(textures, 0x9c7f72, 0.36);
  const brass = makeBrassMaterial();
  const leather = new THREE.MeshStandardMaterial({ color: 0x4f1720, roughness: 0.74 });

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.07, 0.86), wood);
  top.position.y = 0.76;
  const blotter = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.01, 0.62), leather);
  blotter.position.y = 0.798;
  const pedL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.76), wood);
  pedL.position.set(-0.56, 0.36, 0);
  const pedR = pedL.clone();
  pedR.position.x = 0.56;
  const modesty = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.6, 0.04), wood);
  modesty.position.set(0, 0.42, -0.34);
  group.add(top, blotter, pedL, pedR, modesty);

  // Brass drawer handles
  for (const sx of [-0.56, 0.56]) {
    for (let i = 0; i < 3; i++) {
      const pull = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 8, 16), brass);
      pull.position.set(sx, 0.2 + i * 0.2, 0.39);
      group.add(pull);
    }
  }

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return group;
}

export function createSideTable(textures: PalaceTextures): THREE.Group {
  const group = new THREE.Group();
  const wood = makeWoodMaterial(textures, 0xaa856e, 0.36);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.44, 0.05, 24), wood);
  top.position.y = 0.74;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.66, 14), wood);
  col.position.y = 0.38;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.08, 18), wood);
  foot.position.y = 0.04;
  group.add(top, col, foot);

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return group;
}

export function createVitrine(
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>
): { group: THREE.Group; doorPivot: THREE.Object3D } {
  const group = new THREE.Group();
  const wood = makeWoodMaterial(textures, 0xffffff, 0.38);
  const brass = makeBrassMaterial();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdce8f2,
    transparent: true,
    opacity: 0.26,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
  });

  // Base pedestal (y = 0..0.72) & tall glass upper case (0.72..2.22)
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.72, 0.56), wood);
  base.position.y = 0.36;
  const crown = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 0.62), wood);
  crown.position.y = 2.24;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.48, 0.04), wood);
  back.position.set(0, 1.46, -0.25);

  // Corner posts
  const postCoords: [number, number][] = [
    [-0.53, -0.24],
    [0.53, -0.24],
    [-0.53, 0.24],
    [0.53, 0.24],
  ];
  for (const [px, pz] of postCoords) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.48, 0.06), wood);
    post.position.set(px, 1.46, pz);
    group.add(post);
  }

  // Side glass panes & velvet interior display shelves
  const glassL = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 1.4), glassMat);
  glassL.rotation.y = -Math.PI / 2;
  glassL.position.set(-0.53, 1.46, 0);
  const glassR = glassL.clone();
  glassR.rotation.y = Math.PI / 2;
  glassR.position.x = 0.53;

  const velvetShelfMat = new THREE.MeshStandardMaterial({ color: 0x5c111b, roughness: 0.9 });
  const shelf1 = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.03, 0.46), velvetShelfMat);
  shelf1.position.y = 1.08;
  const shelf2 = shelf1.clone();
  shelf2.position.y = 1.56;
  group.add(base, crown, back, glassL, glassR, shelf1, shelf2);

  // Hinged front glass door pivoted at left edge (-0.5, 1.46, 0.25)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.5, 1.46, 0.25);

  const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.055, 0.04), wood);
  doorFrameTop.position.set(0.5, 0.7, 0);
  const doorFrameBot = doorFrameTop.clone();
  doorFrameBot.position.y = -0.7;
  const doorFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.4, 0.04), wood);
  doorFrameL.position.set(0.028, 0, 0);
  const doorFrameR = doorFrameL.clone();
  doorFrameR.position.x = 0.972;
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.34, 0.012), glassMat);
  doorGlass.position.set(0.5, 0, 0);
  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.024), brass);
  lockPlate.position.set(0.94, -0.08, 0.022);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), brass);
  knob.position.set(0.94, -0.02, 0.04);

  doorPivot.add(doorFrameTop, doorFrameBot, doorFrameL, doorFrameR, doorGlass, lockPlate, knob);
  group.add(doorPivot);

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.GABINETE_VITRINE,
    labelKey: 'interact.gabinete_vitrine',
    verb: 'door',
    maxDistance: 3.0,
    object: doorPivot,
    enabled: true,
  });

  return { group, doorPivot };
}

export function createTerrestrialGlobe(textures: PalaceTextures): THREE.Group {
  const group = new THREE.Group();
  const wood = makeWoodMaterial(textures, 0x9c765a, 0.4);
  const brass = makeBrassMaterial();

  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 0.72, 16), wood);
  stand.position.y = 0.36;
  const horizonRing = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.024, 10, 32), wood);
  horizonRing.rotation.x = Math.PI / 2;
  horizonRing.position.y = 0.98;
  const meridian = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.012, 10, 32), brass);
  meridian.position.y = 0.98;
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 28, 20),
    new THREE.MeshStandardMaterial({
      map: textures.globeMap,
      roughness: 0.48,
      metalness: 0.05,
    })
  );
  globe.position.y = 0.98;
  globe.rotation.z = 0.41;

  group.add(stand, horizonRing, meridian, globe);
  return group;
}

export function createBotanicalShelf(textures: PalaceTextures): THREE.Group {
  const group = new THREE.Group();
  const wood = makeWoodMaterial(textures, 0xffffff, 0.42);
  const jarGlass = new THREE.MeshPhysicalMaterial({
    color: 0xaed4c2,
    transparent: true,
    opacity: 0.48,
    roughness: 0.12,
    clearcoat: 0.9,
  });

  // Lower curio console table + upper specimen shelves
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.86, 0.52), wood);
  base.position.y = 0.43;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.65, 0.04), wood);
  back.position.set(0, 1.68, -0.24);
  const shelfMid = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.035, 0.36), wood);
  shelfMid.position.set(0, 1.42, -0.06);
  const shelfTop = shelfMid.clone();
  shelfTop.position.y = 1.98;
  group.add(base, back, shelfMid, shelfTop);

  // Specimen jars & dried botanicals on shelves
  const herbColors = [0x3d5c37, 0x5c4928, 0x2e4a44, 0x733c2e];
  for (let row = 0; row < 2; row++) {
    const sy = row === 0 ? 1.44 : 2.0;
    for (let i = 0; i < 4; i++) {
      const jx = -0.48 + i * 0.32;
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 14), jarGlass);
      jar.position.set(jx, sy + 0.12, -0.04);
      const cork = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.055, 0.04, 12),
        new THREE.MeshStandardMaterial({ color: 0x7c5838, roughness: 0.92 })
      );
      cork.position.set(jx, sy + 0.25, -0.04);
      const specimen = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.04, 0),
        new THREE.MeshStandardMaterial({ color: herbColors[(i + row) % herbColors.length], roughness: 0.8 })
      );
      specimen.position.set(jx, sy + 0.1, -0.04);
      group.add(jar, cork, specimen);
    }
  }

  // Velvet display cushion on the tabletop for Moura's Ouro Falso
  const cushion = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.05, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x4d1018, roughness: 0.92 })
  );
  cushion.position.set(0, 0.885, 0.05);
  group.add(cushion);

  return group;
}

export function createCandelabra(candleFlames: THREE.Mesh[], arms = 3): THREE.Group {
  const group = new THREE.Group();
  const brass = makeBrassMaterial(0xc89e46, 0.28, 0.85);
  const waxMat = new THREE.MeshStandardMaterial({ color: 0xefe7d4, roughness: 0.65 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffc66b });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.085, 0.04, 14), brass);
  base.position.y = 0.02;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.24, 12), brass);
  stem.position.y = 0.14;
  group.add(base, stem);

  const offsets = arms === 1 ? [0] : [-0.11, 0, 0.11];
  for (const ox of offsets) {
    if (ox !== 0) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(ox), 0.012, 0.012), brass);
      arm.position.set(ox / 2, 0.23, 0);
      group.add(arm);
    }
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.014, 0.02, 12), brass);
    cup.position.set(ox, 0.26, 0);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.13, 10), waxMat);
    candle.position.set(ox, 0.33, 0);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.038, 8), flameMat);
    flame.position.set(ox, 0.415, 0);
    candleFlames.push(flame);
    group.add(cup, candle, flame);
  }

  return group;
}

export function createChandelier(candleFlames: THREE.Mesh[]): THREE.Group {
  const group = new THREE.Group();
  const brass = makeBrassMaterial(0xcba34c, 0.22, 0.88);
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef5ff,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.72,
    clearcoat: 1.0,
  });
  const waxMat = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.6 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffce75 });

  // Ceiling chain & central gilded column
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.35, 10), brass);
  chain.position.y = 0.92;
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 14), brass);
  hub.position.y = 0.18;
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), crystalMat);
  finial.position.y = -0.05;
  const mainRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.024, 10, 32), brass);
  mainRing.rotation.x = Math.PI / 2;
  mainRing.position.y = 0.14;
  group.add(chain, hub, finial, mainRing);

  // 8 scrolled candle arms + crystal pendants
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const ax = Math.cos(a) * 0.62;
    const az = Math.sin(a) * 0.62;

    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.018, 0.018), brass);
    spoke.position.set(ax * 0.5, 0.15, az * 0.5);
    spoke.rotation.y = -a;

    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.02, 0.026, 12), brass);
    cup.position.set(ax, 0.18, az);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.16, 10), waxMat);
    candle.position.set(ax, 0.27, az);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.048, 8), flameMat);
    flame.position.set(ax, 0.375, az);
    candleFlames.push(flame);

    const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), crystalMat);
    drop.scale.set(0.65, 1.4, 0.65);
    drop.position.set(ax * 0.85, 0.05, az * 0.85);

    group.add(spoke, cup, candle, flame, drop);
  }

  return group;
}

// ============================================================================
// Off-Hand Brass Oil Lantern Viewmodel (Lanterna de Azeite)
// ============================================================================
export function createLanternViewmodel(): { group: THREE.Group; flameMesh: THREE.Mesh } {
  const group = new THREE.Group();
  const brass = makeBrassMaterial(0xc4963f, 0.26, 0.88);
  const darkBrass = makeBrassMaterial(0x6e5120, 0.45, 0.8);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffeed0,
    transparent: true,
    opacity: 0.28,
    roughness: 0.1,
    clearcoat: 1.0,
    depthWrite: false,
  });

  // Base oil reservoir
  const reservoir = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.06, 18), brass);
  reservoir.position.y = -0.095;
  const wickCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.024, 14), darkBrass);
  wickCollar.position.y = -0.055;

  // Beveled glass chimney
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.15, 16, 1, true), glassMat);
  glass.position.y = 0.02;

  // 4 protective brass cage struts
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.175, 8), darkBrass);
    strut.position.set(Math.cos(a) * 0.064, 0.02, Math.sin(a) * 0.064);
    group.add(strut);
  }

  // Ventilated dome cap & carrying bail ring
  const capLower = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.074, 0.042, 16), brass);
  capLower.position.y = 0.115;
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.044, 0.032, 14), darkBrass);
  capTop.position.y = 0.15;
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.0055, 8, 20), brass);
  bail.position.y = 0.19;

  // Glowing animated teardrop oil flame
  const flameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.018, 0.058, 12),
    new THREE.MeshBasicMaterial({ color: 0xffcc6e })
  );
  flameMesh.position.y = -0.015;

  const innerCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.011, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff6d4 })
  );
  innerCore.position.y = -0.01;
  flameMesh.add(innerCore);

  group.add(reservoir, wickCollar, glass, capLower, capTop, bail, flameMesh);
  group.position.set(-0.33, -0.31, -0.54);
  group.scale.setScalar(0.95);

  return { group, flameMesh };
}

export { makeDarkIronMaterial };
