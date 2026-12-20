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

    case ITEM_IDS.SINO_SAO_JORGE: {
      // Engraved cast-bronze handbell of São Jorge (Monção)
      const bronze = makeBrassMaterial(0xb68638, 0.32, 0.86);
      const bellSkirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.072, 0.095, 24, 1, true),
        new THREE.MeshStandardMaterial({
          color: 0xb68638,
          roughness: 0.3,
          metalness: 0.86,
          side: THREE.DoubleSide,
        })
      );
      bellSkirt.position.y = -0.01;
      const bellCrown = new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), bronze);
      bellCrown.position.y = 0.037;
      const lipRim = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.007, 10, 28), bronze);
      lipRim.rotation.x = Math.PI / 2;
      lipRim.position.y = -0.056;
      const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 12), brass);
      clapper.position.y = -0.052;
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.015, 0.11, 14), wood);
      handle.position.y = 0.125;
      const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 12), brass);
      pommel.position.y = 0.184;
      // Embossed St. George cross emblem on front of bell
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.036, 0.006), brass);
      crossV.position.set(0, -0.008, 0.056);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.006), brass);
      crossH.position.set(0, -0.002, 0.056);
      group.add(bellSkirt, bellCrown, lipRim, clapper, handle, pommel, crossV, crossH);
      break;
    }

    case ITEM_IDS.PARTITURA_MODINHA: {
      // 19th-Century Modinha Sheet Music clearly displaying Dó · Mi · Sol · Fá · Lá
      const sheetMat = new THREE.MeshStandardMaterial({
        map: textures.modinhaSheet,
        roughness: 0.82,
        metalness: 0.02,
      });
      const frontPage = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.31, 0.005), sheetMat);
      const backCover = new THREE.Mesh(
        new THREE.BoxGeometry(0.256, 0.316, 0.004),
        new THREE.MeshStandardMaterial({ color: 0x4d141c, roughness: 0.85 })
      );
      backCover.position.z = -0.0045;
      const noteBeacon = makeHotspotBeacon(0.022, 0xffd27a);
      noteBeacon.position.set(0, 0.02, 0.012);
      noteBeacon.userData.hotspotId = 'modinha_notes';
      group.add(frontPage, backCover, noteBeacon);
      break;
    }

    case ITEM_IDS.CHAVE_ADEGA: {
      // Heavy forged-iron 19th-c Subsolo cellar key
      const iron = makeDarkIronMaterial();
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 12, 24), iron);
      bow.position.y = 0.088;
      const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.012, 0.012), iron);
      crossBar.position.y = 0.088;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.18, 14), iron);
      shaft.position.y = -0.045;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.016, 14), iron);
      collar.position.y = 0.03;
      const bit1 = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.022, 0.012), iron);
      bit1.position.set(0.03, -0.098, 0);
      const bit2 = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.018, 0.012), iron);
      bit2.position.set(0.023, -0.128, 0);
      group.add(bow, crossBar, shaft, collar, bit1, bit2);
      break;
    }

    case ITEM_IDS.ALECRIM: {
      // Aromatic St. John's Eve fresh rosemary sprig bundle tied with crimson ribbon
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x5c4228, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({
        color: 0x3a6b47,
        emissive: 0x102818,
        emissiveIntensity: 0.25,
        roughness: 0.78,
      });
      const flowerMat = new THREE.MeshStandardMaterial({ color: 0x8fa6e0, roughness: 0.6 });
      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 8, 18), velvetCrimson);
      ribbon.rotation.x = Math.PI / 2;
      ribbon.position.y = -0.04;
      group.add(ribbon);

      const sprigAngles = [-0.24, -0.08, 0.08, 0.24];
      sprigAngles.forEach((ang, sIdx) => {
        const sprig = new THREE.Group();
        sprig.rotation.z = ang;
        sprig.rotation.x = (sIdx % 2 === 0 ? 1 : -1) * 0.1;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.22, 8), stemMat);
        stem.position.y = 0.02;
        sprig.add(stem);
        for (let k = 0; k < 7; k++) {
          const ly = -0.03 + k * 0.026;
          for (const side of [-1, 1]) {
            const needle = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.032, 6), leafMat);
            needle.position.set(side * 0.014, ly, (k % 2 === 0 ? 1 : -1) * 0.006);
            needle.rotation.z = -side * 0.85;
            sprig.add(needle);
          }
          if (k === 5 || k === 6) {
            const bud = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), flowerMat);
            bud.position.set(0, ly + 0.008, 0.01);
            sprig.add(bud);
          }
        }
        group.add(sprig);
      });
      break;
    }

    case ITEM_IDS.WARD_I: {
      // Ward I: O Brinco da Coca — Viana/Minho filigree silver crescent hoop earring
      const filigreeSilver = new THREE.MeshStandardMaterial({
        color: 0xe6e8ee,
        emissive: 0x4a3820,
        emissiveIntensity: 0.35,
        metalness: 0.94,
        roughness: 0.16,
      });
      const outerHoop = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.01, 14, 36), filigreeSilver);
      const innerHoop = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.005, 10, 28), filigreeSilver);
      const amberBeadMat = new THREE.MeshStandardMaterial({
        color: 0xffb347,
        emissive: 0xd97a16,
        emissiveIntensity: 0.95,
        roughness: 0.2,
        metalness: 0.4,
      });
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * 0.2 + (i / 8) * Math.PI * 1.6;
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 10), i === 4 ? amberBeadMat : filigreeSilver);
        bead.position.set(Math.cos(a) * 0.066, Math.sin(a) * 0.066, 0);
        group.add(bead);
      }
      const claspHook = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 8, 18, Math.PI * 1.4), filigreeSilver);
      claspHook.position.y = 0.088;
      group.add(outerHoop, innerHoop, claspHook);
      break;
    }

    case ITEM_IDS.WARD_II: {
      // Ward II: A Chave da Cisterna (Pente Abençoado) — Blessed Silves Moorish comb-key
      const blessedGold = new THREE.MeshStandardMaterial({
        color: 0xf2c95c,
        emissive: 0x1b664a,
        emissiveIntensity: 0.45,
        metalness: 0.9,
        roughness: 0.18,
      });
      const emeraldGem = new THREE.MeshStandardMaterial({
        color: 0x3ef0a8,
        emissive: 0x1fc483,
        emissiveIntensity: 1.25,
        roughness: 0.12,
        metalness: 0.3,
      });
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.016), blessedGold);
      spine.position.y = 0.045;
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.062, 0.012, 12, 28, Math.PI),
        blessedGold
      );
      arch.position.y = 0.06;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), emeraldGem);
      gem.position.set(0, 0.075, 0.012);
      group.add(spine, arch, gem);
      for (let i = -5; i <= 5; i++) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.0075, 0.09, 0.008), blessedGold);
        tooth.position.set(i * 0.016, -0.015, 0);
        group.add(tooth);
      }
      break;
    }

    case ITEM_IDS.CONFISSAO_BALTAZAR: {
      // Aged parchment confession letter from the Family Crypt
      const paperMat = new THREE.MeshStandardMaterial({
        map: textures.confessionLetter,
        roughness: 0.86,
      });
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.005), paperMat);
      const crossPin = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.042, 0.008), silver);
      crossPin.position.set(0.07, -0.1, 0.006);
      const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 0.008), silver);
      crossBar.position.set(0.07, -0.092, 0.006);
      const beacon = makeHotspotBeacon(0.022, 0xd8e8ff);
      beacon.position.set(0.07, -0.095, 0.014);
      beacon.userData.hotspotId = 'baltazar_seal';
      group.add(sheet, crossPin, crossBar, beacon);
      break;
    }

    case ITEM_IDS.INCENSO_CAPELA: {
      // Brass & ceramic liturgical frankincense vessel
      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.13, 18), brass);
      urn.position.y = 0.065;
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.075, 0.03, 18), brass);
      foot.position.y = 0.015;
      const resinMat = new THREE.MeshStandardMaterial({
        color: 0xe6b450,
        emissive: 0x6b4510,
        emissiveIntensity: 0.35,
        roughness: 0.4,
      });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const bead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.016, 0), resinMat);
        bead.position.set(Math.cos(a) * 0.028, 0.132 + (i % 2) * 0.01, Math.sin(a) * 0.028);
        group.add(bead);
      }
      group.add(urn, foot);
      break;
    }

    case ITEM_IDS.FEIXE_PURIFICACAO: {
      // Rosemary & Frankincense Purification Bundle bound with gold cord
      const herbs = createInspectableMesh(ITEM_IDS.ALECRIM, textures);
      group.add(herbs);
      const goldCord = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 8, 20), brass);
      goldCord.rotation.x = Math.PI / 2;
      goldCord.position.y = 0.01;
      const incensePouch = new THREE.Mesh(
        new THREE.SphereGeometry(0.034, 14, 12),
        new THREE.MeshStandardMaterial({
          color: 0xdca84a,
          emissive: 0x6b4610,
          emissiveIntensity: 0.45,
          roughness: 0.55,
        })
      );
      incensePouch.position.set(0, 0.02, 0.032);
      group.add(goldCord, incensePouch);
      break;
    }

    case ITEM_IDS.DIARIO_AFONSO: {
      // Dark bottle-green leather journal of Dom Afonso open to his handwritten entry
      const coverMat = new THREE.MeshStandardMaterial({ color: 0x163329, roughness: 0.72 });
      const pageMat = new THREE.MeshStandardMaterial({
        map: textures.afonsoDiaryPage,
        roughness: 0.85,
      });
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.31, 0.024), coverMat);
      const page = new THREE.Mesh(new THREE.PlaneGeometry(0.215, 0.285), pageMat);
      page.position.z = 0.013;
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.03), silver);
      clasp.position.set(0.12, 0, 0);
      const beacon = makeHotspotBeacon(0.022, 0xa8d8ff);
      beacon.position.set(0, -0.02, 0.02);
      beacon.userData.hotspotId = 'afonso_entry';
      group.add(cover, page, clasp, beacon);
      break;
    }

    case ITEM_IDS.LANCETA_PRATA: {
      // Hallmarked Lisbon silver surgical lancet with mother-of-pearl handle
      const pearlMat = new THREE.MeshPhysicalMaterial({
        color: 0xeef2f6,
        roughness: 0.16,
        metalness: 0.12,
        clearcoat: 1.0,
      });
      const silverBladeMat = new THREE.MeshStandardMaterial({
        color: 0xf0f5ff,
        emissive: 0x3b4d68,
        emissiveIntensity: 0.35,
        metalness: 0.96,
        roughness: 0.1,
      });
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.12, 0.012), pearlMat);
      handle.position.y = -0.055;
      const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.016, 0.016), silver);
      bolster.position.y = 0.01;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.12, 4), silverBladeMat);
      blade.scale.set(1.0, 1.0, 0.35);
      blade.position.y = 0.075;
      const beacon = makeHotspotBeacon(0.02, 0xc8e4ff);
      beacon.position.set(0, 0.015, 0.016);
      beacon.userData.hotspotId = 'lancet_hallmark';
      group.add(handle, bolster, blade, beacon);
      break;
    }

    case ITEM_IDS.CASACA_VELUDO: {
      // Rich dark velvet aristocratic frock coat with embroidered gold crest & invert_casaca hotspot!
      const velvetDark = new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.9 });
      const liningSilk = new THREE.MeshStandardMaterial({ color: 0x7c1d28, roughness: 0.55 });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.052), velvetDark);
      const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.18, 0.014), liningSilk);
      lapelL.position.set(-0.048, 0.05, 0.028);
      lapelL.rotation.z = 0.22;
      const lapelR = lapelL.clone();
      lapelR.position.x = 0.048;
      lapelR.rotation.z = -0.22;
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.062), velvetDark);
      collar.position.set(0, 0.155, 0);
      // 4 gilded buttons
      for (let i = 0; i < 4; i++) {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.01, 10, 10), brass);
        btn.position.set(0.036, 0.06 - i * 0.055, 0.03);
        group.add(btn);
      }
      // Prominent glowing hotspot to turn the coat inside-out ('invert_casaca')!
      const invertSeam = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.14, 0.02),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      invertSeam.position.set(0, 0.02, 0.036);
      invertSeam.userData.hotspotId = 'invert_casaca';

      const beacon = makeHotspotBeacon(0.032, 0xffd27a);
      beacon.position.set(0, 0.02, 0.038);
      beacon.userData.hotspotId = 'invert_casaca';
      group.add(torso, lapelL, lapelR, collar, invertSeam, beacon);
      break;
    }

    case ITEM_IDS.CASACA_INVERTIDA: {
      // Turned inside-out showing crimson silk lining ready for the hearth fire
      const crimsonSilk = new THREE.MeshStandardMaterial({
        color: 0x8a1c28,
        emissive: 0x3b0b10,
        emissiveIntensity: 0.35,
        roughness: 0.52,
      });
      const silverStitch = new THREE.MeshStandardMaterial({ color: 0xd8dce6, roughness: 0.4 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.052), crimsonSilk);
      const seamL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.28, 0.056), silverStitch);
      seamL.position.x = -0.075;
      const seamR = seamL.clone();
      seamR.position.x = 0.075;
      group.add(body, seamL, seamR);
      break;
    }

    case ITEM_IDS.WARD_IV: {
      // Ward IV: O Anel de Sinete do Sétimo Filho — Silver signet ring with moonstone crescent
      const moonSilver = new THREE.MeshStandardMaterial({
        color: 0xe8eef8,
        emissive: 0x3e5e8c,
        emissiveIntensity: 0.45,
        metalness: 0.94,
        roughness: 0.14,
      });
      const moonGem = new THREE.MeshStandardMaterial({
        color: 0x9ecbff,
        emissive: 0x5ea6ff,
        emissiveIntensity: 1.2,
        roughness: 0.12,
        metalness: 0.25,
      });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.015, 14, 32), moonSilver);
      const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.022, 16), moonSilver);
      bezel.position.set(0, 0.064, 0);
      const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 1), moonGem);
      stone.scale.set(1.1, 0.55, 1.1);
      stone.position.set(0, 0.078, 0);
      const beacon = makeHotspotBeacon(0.032, 0x9ecbff);
      beacon.rotation.x = Math.PI / 2;
      beacon.position.set(0, 0.078, 0);
      beacon.userData.hotspotId = 'ward_iv_crest';
      group.add(band, bezel, stone, beacon);
      break;
    }

    case ITEM_IDS.WARD_V: {
      // Ward V: A Cruz de Prata do Encomendador — Filigree silver sanctuary cross
      const holySilver = new THREE.MeshStandardMaterial({
        color: 0xf0f2f7,
        emissive: 0x5c4a1e,
        emissiveIntensity: 0.4,
        metalness: 0.92,
        roughness: 0.16,
      });
      const coreCrystal = new THREE.MeshStandardMaterial({
        color: 0xffe08a,
        emissive: 0xffc442,
        emissiveIntensity: 1.3,
        roughness: 0.12,
      });
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.22, 0.014), holySilver);
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.026, 0.014), holySilver);
      hBar.position.y = 0.038;
      const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.006, 10, 24), brass);
      haloRing.position.y = 0.038;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.02, 0), coreCrystal);
      gem.position.set(0, 0.038, 0.012);
      const beacon = makeHotspotBeacon(0.03, 0xffe08a);
      beacon.position.set(0, 0.038, 0.014);
      beacon.userData.hotspotId = 'ward_v_crest';
      group.add(vBar, hBar, haloRing, gem, beacon);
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
    itemId === ITEM_IDS.SIGNO_SAIMAO ||
    itemId === ITEM_IDS.CHAVE_ADEGA ||
    itemId === ITEM_IDS.WARD_I ||
    itemId === ITEM_IDS.WARD_II ||
    itemId === ITEM_IDS.SINO_SAO_JORGE ||
    itemId === ITEM_IDS.LANCETA_PRATA ||
    itemId === ITEM_IDS.WARD_IV ||
    itemId === ITEM_IDS.WARD_V
  ) {
    mesh.scale.setScalar(1.22);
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

// ============================================================================
// Milestone 2 Hero Furniture, Mechanisms & Artefact Fixtures
// ============================================================================

export function createSinoNiche(
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>,
  worldProps: Map<string, THREE.Object3D>
): { group: THREE.Group; sinoMesh: THREE.Group } {
  const group = new THREE.Group();
  const liozMat = new THREE.MeshStandardMaterial({
    map: textures.pedraLioz.map,
    bumpMap: textures.pedraLioz.bumpMap,
    bumpScale: 0.015,
    roughnessMap: textures.pedraLioz.roughnessMap,
    roughness: 0.78,
  });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x5c111b, roughness: 0.92 });
  const brass = makeBrassMaterial(0xcba34a, 0.28, 0.86);

  // Carved pedestal & arched vestry niche backplate (faces +Z)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.04, 0.56), liozMat);
  plinth.position.set(0, 0.52, 0);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 0.64), liozMat);
  shelf.position.set(0, 1.06, 0.02);
  const backArch = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.12, 0.14), liozMat);
  backArch.position.set(0, 1.62, -0.22);
  const pilasterL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.14, 0.28), liozMat);
  pilasterL.position.set(-0.38, 1.62, -0.1);
  const pilasterR = pilasterL.clone();
  pilasterR.position.x = 0.38;
  const crown = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.14, 0.42), liozMat);
  crown.position.set(0, 2.22, -0.06);
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.34), velvetMat);
  cushion.position.set(0, 1.13, 0.04);
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.025), brass);
  plaque.position.set(0, 0.84, 0.29);

  // Collectible Bell of São Jorge resting on crimson velvet cushion
  const sinoMesh = createWorldPropMesh(ITEM_IDS.SINO_SAO_JORGE, textures);
  sinoMesh.position.set(0, 1.24, 0.06);

  // Generous clickable hit volume around the bell
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.52, 0.44),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.set(0, 0.08, 0);
  sinoMesh.add(hitBox);

  group.add(plinth, shelf, backArch, pilasterL, pilasterR, crown, cushion, plaque, sinoMesh);

  worldProps.set(INTERACTABLE_IDS.SAGUAO_SINO_NICHE, sinoMesh);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.SAGUAO_SINO_NICHE,
    labelKey: 'interact.saguao_sino_niche',
    verb: 'pickup',
    maxDistance: 3.1,
    object: sinoMesh,
    enabled: true,
  });

  return { group, sinoMesh };
}

export function createGrandfatherClock(
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>
): {
  group: THREE.Group;
  minuteHand: THREE.Object3D;
  hourHand: THREE.Object3D;
  compartmentPivot: THREE.Object3D;
} {
  const group = new THREE.Group();
  const wood = makeWoodMaterial(textures, 0x9e7d6c, 0.36);
  const brass = makeBrassMaterial(0xcda44c, 0.26, 0.88);
  const darkIron = makeDarkIronMaterial();

  // Base plinth (0..0.55)
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.55, 0.52), wood);
  base.position.y = 0.275;

  // Trunk body with recessed pendulum cavity (0.55..1.85)
  const trunkBack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.3, 0.1), wood);
  trunkBack.position.set(0, 1.2, -0.18);
  const trunkL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.3, 0.44), wood);
  trunkL.position.set(-0.29, 1.2, 0);
  const trunkR = trunkL.clone();
  trunkR.position.x = 0.29;
  const trunkMidShelf = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.4), wood);
  trunkMidShelf.position.set(0, 0.58, 0);

  // Brass pendulum & inscribed parchment scroll inside pendulum cavity
  const pendRod = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.85, 8), brass);
  pendRod.position.set(0, 1.32, -0.04);
  const pendBob = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.025, 22), brass);
  pendBob.rotation.x = Math.PI / 2;
  pendBob.position.set(0, 0.9, -0.04);
  const ritualScroll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.24, 14),
    new THREE.MeshStandardMaterial({ color: 0xe8dcc2, roughness: 0.85 })
  );
  ritualScroll.rotation.z = Math.PI / 2;
  ritualScroll.position.set(0, 0.64, 0.02);

  // Hinged pendulum door pivoted at left edge (-0.25, 1.2, 0.21)
  const compartmentPivot = new THREE.Group();
  compartmentPivot.position.set(-0.25, 1.2, 0.21);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.22, 0.036), wood);
  doorPanel.position.set(0.25, 0, 0);
  const doorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.94, 0.044),
    new THREE.MeshPhysicalMaterial({
      color: 0xdce8f2,
      transparent: true,
      opacity: 0.28,
      roughness: 0.1,
    })
  );
  doorGlass.position.set(0.25, 0, 0);
  const doorHandle = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), brass);
  doorHandle.position.set(0.45, 0, 0.035);
  compartmentPivot.add(doorPanel, doorGlass, doorHandle);

  // Clock Hood & Brass Dial (1.85..2.65)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.78, 0.5), wood);
  hood.position.set(0, 2.24, 0);
  const pediment = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.52, 24, 1, false, 0, Math.PI), wood);
  pediment.rotation.z = Math.PI / 2;
  pediment.rotation.y = Math.PI / 2;
  pediment.position.set(0, 2.63, 0);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), brass);
  finial.position.set(0, 3.06, 0);

  const dialFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.62),
    new THREE.MeshStandardMaterial({
      map: textures.relogioDial,
      roughness: 0.35,
      metalness: 0.22,
    })
  );
  dialFace.position.set(0, 2.24, 0.256);

  // Rotatable Clock Hands pivoted at dial center (0, 2.20, 0.268); rotation.z = 0 => 12:00 Midnight
  const hourHand = new THREE.Group();
  hourHand.position.set(0, 2.2, 0.268);
  const hourBlade = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.13, 0.008), darkIron);
  hourBlade.position.y = 0.055;
  hourHand.add(hourBlade);
  hourHand.rotation.z = Math.PI * 0.5; // Starts at 9:00

  const minuteHand = new THREE.Group();
  minuteHand.position.set(0, 2.2, 0.276);
  const minuteBlade = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.185, 0.008), darkIron);
  minuteBlade.position.y = 0.082;
  minuteHand.add(minuteBlade);
  minuteHand.rotation.z = Math.PI * 0.5; // Starts at 9:45 -> 3 steps to 00:00

  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 12), brass);
  pin.position.set(0, 2.2, 0.282);

  // Clickable clock face + upper body group
  const clockInteractGroup = new THREE.Group();
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 2.5, 0.65),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.set(0, 1.55, 0.08);
  clockInteractGroup.add(dialFace, hourHand, minuteHand, pin, hitBox);

  group.add(
    base,
    trunkBack,
    trunkL,
    trunkR,
    trunkMidShelf,
    pendRod,
    pendBob,
    ritualScroll,
    compartmentPivot,
    hood,
    pediment,
    finial,
    clockInteractGroup
  );

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.SAGUAO_RELOGIO,
    labelKey: 'interact.saguao_relogio',
    verb: 'rotate',
    maxDistance: 3.3,
    object: clockInteractGroup,
    enabled: true,
  });

  return { group, minuteHand, hourHand, compartmentPivot };
}

export function createWardPedestal(
  wardNumber: 1 | 2 | 3 | 4 | 5,
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>
): { group: THREE.Group; socketedMesh: THREE.Group } {
  const group = new THREE.Group();
  const liozMat = new THREE.MeshStandardMaterial({
    map: textures.pedraLioz.map,
    bumpMap: textures.pedraLioz.bumpMap,
    bumpScale: 0.015,
    roughnessMap: textures.pedraLioz.roughnessMap,
    roughness: 0.76,
  });
  const brass = makeBrassMaterial(0xcfa54b, 0.26, 0.88);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.16, 8), liozMat);
  plinth.position.y = 0.08;
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.78, 8), liozMat);
  column.position.y = 0.55;
  const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.14, 8), liozMat);
  capital.position.y = 1.01;
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 10, 24), brass);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.y = 1.09;

  // Faintly glowing golden socket basin on top
  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.02, 20),
    new THREE.MeshStandardMaterial({
      color: 0x222938,
      emissive: 0x6b4f18,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.65,
    })
  );
  basin.position.y = 1.085;

  // Socketed Ward mesh (hidden until player sockets matching Ward!)
  const wardItems: Record<1 | 2 | 3 | 4 | 5, ItemId> = {
    1: ITEM_IDS.WARD_I,
    2: ITEM_IDS.WARD_II,
    3: ITEM_IDS.WARD_III,
    4: ITEM_IDS.WARD_IV,
    5: ITEM_IDS.WARD_V,
  };
  const socketedMesh = createInspectableMesh(wardItems[wardNumber], textures);
  socketedMesh.scale.setScalar(1.35);
  socketedMesh.position.set(0, 1.24, 0);
  socketedMesh.visible = false;

  const pedestalBody = new THREE.Group();
  pedestalBody.add(plinth, column, capital, bezel, basin);
  group.add(pedestalBody, socketedMesh);

  const interactIds: Record<1 | 2 | 3 | 4 | 5, string> = {
    1: INTERACTABLE_IDS.SAGUAO_PEDESTAL_1,
    2: INTERACTABLE_IDS.SAGUAO_PEDESTAL_2,
    3: INTERACTABLE_IDS.SAGUAO_PEDESTAL_3,
    4: INTERACTABLE_IDS.SAGUAO_PEDESTAL_4,
    5: INTERACTABLE_IDS.SAGUAO_PEDESTAL_5,
  };
  const labelKeys: Record<1 | 2 | 3 | 4 | 5, string> = {
    1: 'interact.saguao_pedestal_1',
    2: 'interact.saguao_pedestal_2',
    3: 'interact.saguao_pedestal_3',
    4: 'interact.saguao_pedestal_4',
    5: 'interact.saguao_pedestal_5',
  };

  registerInteractable(interactables, {
    id: interactIds[wardNumber],
    labelKey: labelKeys[wardNumber],
    verb: 'use',
    maxDistance: 3.0,
    object: pedestalBody,
    enabled: true,
  });

  return { group, socketedMesh };
}

export function createErardGrandPiano(
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>,
  worldProps: Map<string, THREE.Object3D>
): {
  group: THREE.Group;
  pianoKeys: THREE.Mesh[];
  compartmentPivot: THREE.Object3D;
  chaveAdegaMesh: THREE.Object3D;
} {
  // Local front (keyboard) faces +Z so rotating group by -Math.PI/2 aims keyboard West (-X)
  const group = new THREE.Group();
  const ebony = new THREE.MeshPhysicalMaterial({
    color: 0x1a1210,
    map: textures.pauSanto.map,
    roughness: 0.22,
    metalness: 0.1,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });
  const brass = makeBrassMaterial(0xd0a84e, 0.24, 0.9);
  const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.24, metalness: 0.05 });
  const sharpMat = new THREE.MeshStandardMaterial({ color: 0x161414, roughness: 0.35 });
  const velvetRed = new THREE.MeshStandardMaterial({ color: 0x6b141e, roughness: 0.9 });

  // Main curved grand piano body (case sits at y = 0.72..1.02)
  const frontCase = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.28, 1.15), ebony);
  frontCase.position.set(0, 0.86, 0.15);
  const tailCase = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.28, 24), ebony);
  tailCase.scale.set(1.05, 1, 1.35);
  tailCase.position.set(-0.08, 0.86, -0.78);
  group.add(frontCase, tailCase);

  // Brass harp & strings inside soundboard
  const harp = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.03, 1.55), brass);
  harp.position.set(-0.04, 0.98, -0.35);
  group.add(harp);

  // Three turned legs with brass casters
  const legCoords: [number, number][] = [
    [-0.64, 0.56],
    [0.64, 0.56],
    [-0.08, -1.32],
  ];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.038, 0.72, 12), ebony);
    leg.position.set(lx, 0.36, lz);
    const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.06, 12), brass);
    caster.position.set(lx, 0.03, lz);
    group.add(leg, caster);
  }

  // Brass pedal lyre beneath keyboard
  const lyreL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 10), ebony);
  lyreL.position.set(-0.14, 0.4, 0.42);
  const lyreR = lyreL.clone();
  lyreR.position.x = 0.14;
  const pedalBar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.14), ebony);
  pedalBar.position.set(0, 0.1, 0.44);
  for (const px of [-0.08, 0, 0.08]) {
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.02, 0.14), brass);
    pedal.position.set(px, 0.09, 0.54);
    group.add(pedal);
  }
  group.add(lyreL, lyreR, pedalBar);

  // Propped Grand Lid angled upward along left hinge (-X)
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.04, 2.05), ebony);
  lid.position.set(0.05, 1.46, -0.36);
  lid.rotation.z = -0.44;
  const propStick = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.82, 10), brass);
  propStick.position.set(0.56, 1.32, -0.18);
  propStick.rotation.z = -0.18;
  group.add(lid, propStick);

  // Keyboard bed projecting toward +Z (z = 0.68..1.04)
  const keyBed = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 0.38), ebony);
  keyBed.position.set(0, 0.74, 0.85);
  const fallboardTrim = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.025, 0.025), velvetRed);
  fallboardTrim.position.set(0, 0.8, 0.72);
  group.add(keyBed, fallboardTrim);

  // Decorative background piano keys left & right of the 5 clickable Modinha keys
  for (let i = -7; i <= 7; i++) {
    if (i >= -2 && i <= 2) continue; // Reserved for the 5 wide interactive keys
    const decKey = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.03, 0.24), ivoryMat);
    decKey.position.set(i * 0.084, 0.79, 0.88);
    group.add(decKey);
  }

  // 5 Wide, Luminous Clickable Ivory-and-Gold Keys (Index 0..4 => Dó, Mi, Fá, Sol, Lá)
  const keyIds = [
    INTERACTABLE_IDS.PIANO_KEY_0,
    INTERACTABLE_IDS.PIANO_KEY_1,
    INTERACTABLE_IDS.PIANO_KEY_2,
    INTERACTABLE_IDS.PIANO_KEY_3,
    INTERACTABLE_IDS.PIANO_KEY_4,
  ];
  const keyLabelKeys = [
    'interact.piano_key_0',
    'interact.piano_key_1',
    'interact.piano_key_2',
    'interact.piano_key_3',
    'interact.piano_key_4',
  ];

  const pianoKeys: THREE.Mesh[] = [];
  for (let k = 0; k < 5; k++) {
    const kx = (k - 2) * 0.14;
    const keyMat = new THREE.MeshStandardMaterial({
      color: 0xfdf6e4,
      emissive: 0x3b2c12,
      emissiveIntensity: 0.24,
      roughness: 0.2,
      metalness: 0.08,
    });
    const keyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.044, 0.29), keyMat);
    keyMesh.position.set(kx, 0.805, 0.89);
    // Gold inlay front tip so the 5 puzzle keys are unmistakable!
    const goldTip = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.012, 0.045), brass);
    goldTip.position.set(0, 0.022, 0.11);
    keyMesh.add(goldTip);
    group.add(keyMesh);
    pianoKeys.push(keyMesh);

    registerInteractable(interactables, {
      id: keyIds[k],
      labelKey: keyLabelKeys[k],
      verb: 'use',
      maxDistance: 3.1,
      object: keyMesh,
      enabled: true,
    });

    // Decorative black sharp keys nestled between intervals
    if (k < 4) {
      const sharp = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.048, 0.15), sharpMat);
      sharp.position.set(kx + 0.07, 0.822, 0.81);
      group.add(sharp);
    }
  }

  // Hinged Soundboard Compartment on the front cheek/music desk containing Chave da Adega
  const compartmentPivot = new THREE.Group();
  compartmentPivot.position.set(0, 1.0, 0.56);
  const compLid = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.032, 0.28), ebony);
  compLid.position.set(0, 0.016, 0.14);
  const compTrim = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.012, 0.22), brass);
  compTrim.position.set(0, 0.034, 0.14);
  compartmentPivot.add(compLid, compTrim);
  group.add(compartmentPivot);

  // Velvet recess & Forged-Iron Cellar Key revealed when Modinha is played!
  const keyRecess = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.016, 0.22), velvetRed);
  keyRecess.position.set(0, 0.995, 0.68);
  group.add(keyRecess);

  const chaveAdegaMesh = createWorldPropMesh(ITEM_IDS.CHAVE_ADEGA, textures);
  chaveAdegaMesh.rotation.x = Math.PI / 2;
  chaveAdegaMesh.rotation.z = Math.PI / 2;
  chaveAdegaMesh.position.set(0, 1.03, 0.68);
  chaveAdegaMesh.visible = false;
  group.add(chaveAdegaMesh);

  worldProps.set(INTERACTABLE_IDS.PROP_CHAVE_ADEGA, chaveAdegaMesh);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_CHAVE_ADEGA,
    labelKey: 'item.chave_adega.name',
    verb: 'pickup',
    maxDistance: 3.1,
    object: chaveAdegaMesh,
    enabled: false,
  });

  // Velvet-upholstered Piano Bench pushed gently aside so player can step right up to the 5 keys
  const bench = new THREE.Group();
  bench.position.set(0.88, 0, 1.52);
  bench.rotation.y = 0.32;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.36), velvetRed);
  seat.position.y = 0.48;
  bench.add(seat);
  for (const [bx, bz] of [
    [-0.36, -0.13],
    [0.36, -0.13],
    [-0.36, 0.13],
    [0.36, 0.13],
  ]) {
    const bLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.46, 8), ebony);
    bLeg.position.set(bx, 0.23, bz);
    bench.add(bLeg);
  }
  group.add(bench);

  return { group, pianoKeys, compartmentPivot, chaveAdegaMesh };
}

export function createTremoMirror(
  mirrorIndex: 1 | 2,
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>
): { group: THREE.Group; surfaceMesh: THREE.Mesh; drapeObject: THREE.Object3D } {
  const group = new THREE.Group();
  const gilded = makeBrassMaterial(0xd2a84b, 0.26, 0.86);
  const marble = new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.28, metalness: 0.06 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x61131e, roughness: 0.92, metalness: 0.04 });

  // Gilded console table beneath the mirror (y = 0..0.82)
  const consoleTop = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.08, 0.44), marble);
  consoleTop.position.set(0, 0.82, 0.2);
  const consoleApron = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 0.36), gilded);
  consoleApron.position.set(0, 0.72, 0.18);
  for (const lx of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.032, 0.72, 10), gilded);
    leg.position.set(lx, 0.36, 0.28);
    group.add(leg);
  }
  group.add(consoleTop, consoleApron);

  // Tall Baroque gilded frame (y = 0.86..3.66)
  const frameH = 2.8;
  const frameW = 1.62;
  const frameY = 0.86 + frameH / 2;
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.14, frameH, 0.12), gilded);
  frameL.position.set(-frameW / 2, frameY, 0.05);
  const frameR = frameL.clone();
  frameR.position.x = frameW / 2;
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(frameW + 0.18, 0.18, 0.14), gilded);
  frameTop.position.set(0, 0.86 + frameH, 0.06);
  const frameBot = new THREE.Mesh(new THREE.BoxGeometry(frameW + 0.14, 0.12, 0.12), gilded);
  frameBot.position.set(0, 0.88, 0.05);
  const crest = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), gilded);
  crest.scale.set(1.4, 0.8, 0.35);
  crest.position.set(0, 0.86 + frameH + 0.18, 0.06);
  group.add(frameL, frameR, frameTop, frameBot, crest);

  // Rippling Liquid-Mercury Mirror Surface (uses cloned texture so it can ripple independently)
  const mercuryTex = textures.mirrorMercury.clone();
  mercuryTex.needsUpdate = true;
  const surfaceMat = new THREE.MeshPhysicalMaterial({
    map: mercuryTex,
    color: 0xd8f0ec,
    emissive: 0x164a42,
    emissiveIntensity: 0.35,
    metalness: 0.78,
    roughness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const surfaceMesh = new THREE.Mesh(new THREE.PlaneGeometry(frameW - 0.14, frameH - 0.12), surfaceMat);
  surfaceMesh.position.set(0, frameY, 0.06);
  group.add(surfaceMesh);

  // Overhead gilded curtain rail & pullable velvet mirror drape
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, frameW + 0.56, 12), gilded);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, 0.86 + frameH + 0.14, 0.22);
  group.add(rail);

  const drapeObject = new THREE.Group();
  const foldCount = 6;
  const fullW = frameW + 0.08;
  for (let f = 0; f < foldCount; f++) {
    const fx = -fullW / 2 + ((f + 0.5) / foldCount) * fullW;
    const fold = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.125, frameH + 0.18, 10),
      velvetMat
    );
    fold.scale.set(1.15, 1, 0.42);
    fold.position.set(fx, 0, f % 2 === 0 ? 0.02 : -0.02);
    drapeObject.add(fold);
  }
  // Starts gathered cleanly to the left side so the shimmering mirror is exposed!
  drapeObject.position.set(-0.82, frameY, 0.22);
  drapeObject.scale.x = 0.28;
  group.add(drapeObject);

  registerInteractable(interactables, {
    id: mirrorIndex === 1 ? INTERACTABLE_IDS.SALAO_MIRROR_1 : INTERACTABLE_IDS.SALAO_MIRROR_2,
    labelKey: 'interact.salao_mirror',
    verb: 'examine',
    maxDistance: 3.4,
    object: surfaceMesh,
    enabled: true,
  });

  registerInteractable(interactables, {
    id:
      mirrorIndex === 1
        ? INTERACTABLE_IDS.SALAO_MIRROR_DRAPE_1
        : INTERACTABLE_IDS.SALAO_MIRROR_DRAPE_2,
    labelKey: 'interact.salao_mirror_drape',
    verb: 'toggle',
    maxDistance: 3.6,
    object: drapeObject,
    enabled: true,
  });

  return { group, surfaceMesh, drapeObject };
}

export function createMusicStand(textures: PalaceTextures): THREE.Group {
  const group = new THREE.Group();
  const wood = makeWoodMaterial(textures, 0x9c765a, 0.4);
  const brass = makeBrassMaterial();
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.08, 12), wood);
  foot.position.y = 0.04;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 1.05, 12), brass);
  pole.position.y = 0.58;
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.025), wood);
  desk.position.set(0, 1.12, 0.02);
  desk.rotation.x = -0.45;
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.03, 0.06), brass);
  ledge.position.set(0, 0.99, 0.09);
  group.add(foot, pole, desk, ledge);
  return group;
}

export function createAlecrimUrn(textures: PalaceTextures): THREE.Group {
  const group = new THREE.Group();
  const liozMat = new THREE.MeshStandardMaterial({
    map: textures.pedraLioz.map,
    roughness: 0.72,
  });
  const cobaltMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c3e70,
    roughness: 0.22,
    clearcoat: 0.9,
  });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f5a3b, roughness: 0.85 });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.68), liozMat);
  plinth.position.y = 0.31;
  const urnFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.14, 18), cobaltMat);
  urnFoot.position.y = 0.69;
  const urnBody = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), cobaltMat);
  urnBody.scale.set(1, 0.92, 1);
  urnBody.position.y = 0.94;
  const urnRim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.032, 10, 24), makeBrassMaterial());
  urnRim.rotation.x = Math.PI / 2;
  urnRim.position.y = 1.14;
  group.add(plinth, urnFoot, urnBody, urnRim);

  // Decorative rosemary bush foliage inside urn
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 7), leafMat);
    frond.position.set(Math.cos(a) * 0.11, 1.24 + (i % 2) * 0.04, Math.sin(a) * 0.11);
    frond.rotation.z = Math.cos(a) * 0.38;
    frond.rotation.x = Math.sin(a) * 0.38;
    group.add(frond);
  }
  return group;
}

export function createWineCask(textures: PalaceTextures): THREE.Group {
  const group = new THREE.Group();
  const oak = makeWoodMaterial(textures, 0x8f6b50, 0.72);
  const iron = makeDarkIronMaterial();

  // Horizontal oak Douro pipa resting on low timber chocks
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.18, 16), oak);
  body.rotation.x = Math.PI / 2;
  body.scale.set(1.06, 1, 1.06);
  body.position.y = 0.56;
  group.add(body);

  for (const hz of [-0.46, -0.22, 0.22, 0.46]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.485, 0.018, 8, 24), iron);
    hoop.position.set(0, 0.56, hz);
    group.add(hoop);
  }

  for (const cz of [-0.34, 0.34]) {
    const chock = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.16, 0.14), oak);
    chock.position.set(0, 0.08, cz);
    group.add(chock);
  }
  return group;
}

export function createAdegaOpticalMirror(
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>
): { group: THREE.Group; mirrorPivot: THREE.Object3D; beamMesh: THREE.Mesh } {
  const group = new THREE.Group();
  const liozMat = new THREE.MeshStandardMaterial({
    map: textures.pedraLioz.map,
    roughness: 0.78,
  });
  const brass = makeBrassMaterial(0xd2a84c, 0.24, 0.9);

  // Stone pedestal (y = 0..1.02)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.02, 8), liozMat);
  base.position.y = 0.51;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.12, 12), brass);
  collar.position.y = 1.08;
  group.add(base, collar);

  // Rotatable optical mirror assembly pivoted around Y at y = 1.42; beam points along local +Z
  const mirrorPivot = new THREE.Group();
  mirrorPivot.position.set(0, 1.42, 0);

  const yokeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.06), brass);
  yokeL.position.set(-0.34, -0.05, 0);
  const yokeR = yokeL.clone();
  yokeR.position.x = 0.34;
  const yokeBase = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.08), brass);
  yokeBase.position.y = -0.3;

  const mirrorRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.036, 12, 28), brass);
  const mirrorBack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.05, 24), brass);
  mirrorBack.rotation.x = Math.PI / 2;
  mirrorBack.position.z = -0.025;
  const mirrorGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.3, 24),
    new THREE.MeshStandardMaterial({
      color: 0xfff0c2,
      emissive: 0xdca83e,
      emissiveIntensity: 0.65,
      metalness: 0.92,
      roughness: 0.08,
    })
  );
  mirrorGlass.position.z = 0.012;

  // Volumetric golden reflected light beam projecting 3.4m along local +Z
  const beamGeo = new THREE.CylinderGeometry(0.16, 0.52, 3.4, 16, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 1.7);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffd778,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  mirrorPivot.add(yokeL, yokeR, yokeBase, mirrorRim, mirrorBack, mirrorGlass, beamMesh);
  group.add(mirrorPivot);

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.ADEGA_OPTICAL_MIRROR,
    labelKey: 'interact.adega_optical_mirror',
    verb: 'rotate',
    maxDistance: 3.3,
    object: mirrorPivot,
    enabled: true,
  });

  return { group, mirrorPivot, beamMesh };
}

export function createAdegaPikeMechanism(
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>
): { group: THREE.Group; pikePivot: THREE.Object3D; leverPivot: THREE.Object3D } {
  // Local pike aims along -Z into the central vault aisle
  const group = new THREE.Group();
  const oak = makeWoodMaterial(textures, 0x7a5c44, 0.68);
  const iron = makeDarkIronMaterial();
  const brass = makeBrassMaterial(0xd4aa4e, 0.24, 0.88);

  // Heavy oak torsion frame & coil spring rail
  const frameBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.92, 1.1), oak);
  frameBase.position.y = 0.46;
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 1.4), iron);
  railL.position.set(-0.24, 1.0, -0.05);
  const railR = railL.clone();
  railR.position.x = 0.24;
  // Wound spring coils
  for (let c = 0; c < 4; c++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 18), iron);
    coil.position.set(0, 1.08, 0.35 - c * 0.1);
    group.add(coil);
  }
  group.add(frameBase, railL, railR);

  // Thrustable Pike of São Jorge (moves forward along local -Z when fired!)
  const pikePivot = new THREE.Group();
  pikePivot.position.set(0, 1.12, 0);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 2.3, 12), oak);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = -0.35;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.18, 12), brass);
  collar.rotation.x = Math.PI / 2;
  collar.position.z = -1.48;
  const crossGuard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.05), brass);
  crossGuard.position.z = -1.52;
  const blade = new THREE.Mesh(
    new THREE.ConeGeometry(0.085, 0.56, 4),
    new THREE.MeshStandardMaterial({
      color: 0xe2e6ee,
      emissive: 0x3b321c,
      emissiveIntensity: 0.3,
      metalness: 0.94,
      roughness: 0.18,
    })
  );
  blade.rotation.x = -Math.PI / 2;
  blade.position.z = -1.84;
  pikePivot.add(shaft, collar, crossGuard, blade);
  group.add(pikePivot);

  // Adjacent Wrought-Iron Trigger Lever Stand at local (+0.95, 0, -0.1)
  const leverStand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.96, 0.32), iron);
  leverStand.position.set(0.95, 0.48, -0.1);
  group.add(leverStand);

  const leverPivot = new THREE.Group();
  leverPivot.position.set(0.95, 0.96, -0.1);
  const leverShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.62, 10), brass);
  leverShaft.position.y = 0.3;
  const leverKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 14, 14),
    new THREE.MeshStandardMaterial({
      color: 0xb8242e,
      emissive: 0x5c1218,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    })
  );
  leverKnob.position.y = 0.62;
  const leverHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.9, 0.45),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  leverHit.position.y = 0.36;
  leverPivot.add(leverShaft, leverKnob, leverHit);
  leverPivot.rotation.x = 0.35; // Cocked back; pulls forward to -0.55 when fired
  group.add(leverPivot);

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.ADEGA_PIKE_LEVER,
    labelKey: 'interact.adega_pike_lever',
    verb: 'use',
    maxDistance: 3.3,
    object: leverPivot,
    enabled: true,
  });

  return { group, pikePivot, leverPivot };
}

export function createSilvesWellhead(
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>,
  worldProps: Map<string, THREE.Object3D>
): {
  group: THREE.Group;
  offeringPenteMesh: THREE.Object3D;
  offeringAlecrimMesh: THREE.Object3D;
  wardIIMesh: THREE.Object3D;
} {
  const group = new THREE.Group();
  const liozMat = new THREE.MeshStandardMaterial({
    map: textures.pedraLioz.map,
    bumpMap: textures.pedraLioz.bumpMap,
    bumpScale: 0.018,
    roughnessMap: textures.pedraLioz.roughnessMap,
    roughness: 0.72,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xf0eadc,
    roughness: 0.28,
    metalness: 0.06,
  });
  const brass = makeBrassMaterial(0xd2a84c, 0.26, 0.86);

  // Octagonal Silves carved limestone wellhead rim (radius ~0.95m, height 0.86m)
  const wellOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.06, 0.86, 8), liozMat);
  wellOuter.position.y = 0.43;
  const wellCap = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.12, 10, 8), marbleMat);
  wellCap.rotation.x = Math.PI / 2;
  wellCap.position.y = 0.88;
  const wellWaterDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.76, 20),
    new THREE.MeshStandardMaterial({
      map: textures.cisternaWater,
      emissive: 0x168062,
      emissiveIntensity: 0.75,
      roughness: 0.14,
      metalness: 0.35,
    })
  );
  wellWaterDisc.rotation.x = -Math.PI / 2;
  wellWaterDisc.position.y = 0.76;
  group.add(wellOuter, wellCap, wellWaterDisc);

  // 4 slender Neo-Moorish canopy columns & finial dome
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 2.0, 12), marbleMat);
    col.position.set(Math.cos(a) * 0.84, 1.88, Math.sin(a) * 0.84);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.2), brass);
    cap.position.set(Math.cos(a) * 0.84, 2.86, Math.sin(a) * 0.84);
    group.add(col, cap);
  }
  const canopyRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.09, 10, 24), liozMat);
  canopyRing.rotation.x = Math.PI / 2;
  canopyRing.position.y = 2.94;
  group.add(canopyRing);

  // Protruding White-Marble Offering Lip on East (+X) side facing approaching player!
  const lipGroup = new THREE.Group();
  lipGroup.position.set(1.06, 0.82, 0);
  const lipSlab = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.88), marbleMat);
  const lipTrim = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.03, 0.9), brass);
  lipTrim.position.y = 0.065;
  const lipHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.75, 1.1),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  lipHit.position.y = 0.28;
  lipGroup.add(lipSlab, lipTrim, lipHit);
  group.add(lipGroup);

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.CISTERNA_OFFERING_LIP,
    labelKey: 'interact.cisterna_offering_lip',
    verb: 'use',
    maxDistance: 3.3,
    object: lipGroup,
    enabled: true,
  });

  // Hidden Offered Pente de Ouro + Alecrim meshes (revealed on Desencantamento)
  const offeringPenteMesh = createWorldPropMesh(ITEM_IDS.PENTE_OURO, textures);
  offeringPenteMesh.rotation.x = Math.PI / 2;
  offeringPenteMesh.position.set(1.06, 0.92, -0.18);
  offeringPenteMesh.visible = false;

  const offeringAlecrimMesh = createWorldPropMesh(ITEM_IDS.ALECRIM, textures);
  offeringAlecrimMesh.rotation.x = Math.PI / 2;
  offeringAlecrimMesh.rotation.z = 0.35;
  offeringAlecrimMesh.position.set(1.06, 0.92, 0.18);
  offeringAlecrimMesh.visible = false;

  // Ward II: A Chave da Cisterna (rises glowing above the lip once Zuleica is appeased!)
  const wardIIMesh = createWorldPropMesh(ITEM_IDS.WARD_II, textures);
  wardIIMesh.position.set(1.08, 1.08, 0);
  wardIIMesh.rotation.y = Math.PI / 2;
  wardIIMesh.visible = false;
  const wardHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.42, 0.42),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  wardIIMesh.add(wardHit);

  group.add(offeringPenteMesh, offeringAlecrimMesh, wardIIMesh);

  worldProps.set(INTERACTABLE_IDS.PROP_WARD_II, wardIIMesh);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_WARD_II,
    labelKey: 'item.ward_ii.name',
    verb: 'pickup',
    maxDistance: 3.2,
    object: wardIIMesh,
    enabled: false,
  });

  return { group, offeringPenteMesh, offeringAlecrimMesh, wardIIMesh };
}

export function createSunkenOuroFalsoCluster(
  interactables: Map<string, InteractableConfig>
): THREE.Group {
  const group = new THREE.Group();
  const decoyGold = new THREE.MeshPhysicalMaterial({
    color: 0xffdc4e,
    emissive: 0x1b6638,
    emissiveIntensity: 0.65,
    metalness: 0.95,
    roughness: 0.1,
    clearcoat: 0.9,
  });

  // Scatter gleaming decoy coins & a tilted Moorish goblet just beneath the emerald water
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const r = 0.08 + (i % 4) * 0.095;
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.012, 16), decoyGold);
    coin.position.set(Math.cos(a) * r, 0.015 + (i % 3) * 0.008, Math.sin(a) * r);
    coin.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
    group.add(coin);
  }
  const goblet = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.18, 16), decoyGold);
  goblet.rotation.z = Math.PI * 0.42;
  goblet.position.set(0.04, 0.07, -0.05);
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.65, 0.95),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.22;
  group.add(goblet, hit);

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.CISTERNA_OURO_FALSO,
    labelKey: 'interact.cisterna_ouro_falso',
    verb: 'examine',
    maxDistance: 3.4,
    object: group,
    enabled: true,
  });

  return group;
}

// ============================================================================
// Milestone 3 Hero Furniture & Mechanisms (Capela, Cripta, Aposentos, Torreão)
// ============================================================================

export function createChapelAltarAndReliquary(
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>,
  worldProps: Map<string, THREE.Object3D>,
  candleFlames: THREE.Mesh[]
): {
  group: THREE.Group;
  brazierFlameMesh: THREE.Mesh;
  brazierLight: THREE.PointLight;
  reliquaryLidPivot: THREE.Object3D;
  wardVMesh: THREE.Object3D;
} {
  // Local front faces +Z (South down the Chapel nave)
  const group = new THREE.Group();
  const marble = new THREE.MeshStandardMaterial({ color: 0xeee8da, roughness: 0.28, metalness: 0.05 });
  const talhaGold = makeBrassMaterial(0xd6aa48, 0.28, 0.86);
  const darkWood = makeWoodMaterial(textures, 0x6e4e3a, 0.45);
  const crimsonCloth = new THREE.MeshStandardMaterial({ color: 0x6c1420, roughness: 0.9 });
  const silver = makeBrassMaterial(0xd8dce4, 0.22, 0.92);

  // Two marble chancel steps + High Altar table
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 1.9), marble);
  step1.position.set(0, 0.08, 0.3);
  const altarTable = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.02, 0.92), marble);
  altarTable.position.set(0, 0.67, 0);
  const altarRunner = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.96), crimsonCloth);
  altarRunner.position.set(0, 1.19, 0.02);
  group.add(step1, altarTable, altarRunner);

  // Baroque Portuguese Talha Dourada retable backdrop rising behind altar
  const retableBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.8, 0.22), darkWood);
  retableBack.position.set(0, 2.7, -0.58);
  const retableArch = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.14, 10, 28, Math.PI), talhaGold);
  retableArch.position.set(0, 3.4, -0.44);
  for (const cx of [-1.2, -0.7, 0.7, 1.2]) {
    const solCol = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.6, 12), talhaGold);
    solCol.position.set(cx, 2.5, -0.42);
    group.add(solCol);
  }
  const sunCross = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.08), talhaGold);
  sunCross.position.set(0, 3.0, -0.4);
  const sunCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.08), talhaGold);
  sunCrossH.position.set(0, 3.16, -0.4);
  group.add(retableBack, retableArch, sunCross, sunCrossH);

  // Flanking Altar Candelabras
  const candL = createCandelabra(candleFlames, 3);
  candL.position.set(-1.02, 1.18, 0.05);
  const candR = createCandelabra(candleFlames, 3);
  candR.position.set(1.02, 1.18, 0.05);
  group.add(candL, candR);

  // --- Clickable High-Altar Silver Reliquary (Center of Altar, containing Ward V) ---
  const relGroup = new THREE.Group();
  relGroup.position.set(0, 1.2, -0.04);
  const relBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.34), silver);
  relBase.position.y = 0.09;
  const relVelvet = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.02, 0.26), crimsonCloth);
  relVelvet.position.y = 0.18;

  const reliquaryLidPivot = new THREE.Group();
  reliquaryLidPivot.position.set(0, 0.18, -0.17);
  const lidBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.34), silver);
  lidBody.position.set(0, 0.06, 0.17);
  const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.3), talhaGold);
  lidTrim.position.set(0, 0.13, 0.17);
  reliquaryLidPivot.add(lidBody, lidTrim);

  const relHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.45, 0.5),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  relHit.position.y = 0.2;
  relGroup.add(relBase, relVelvet, reliquaryLidPivot, relHit);
  group.add(relGroup);

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.CAPELA_RELIQUARY,
    labelKey: 'interact.capela_reliquary',
    verb: 'examine',
    maxDistance: 3.3,
    object: relGroup,
    enabled: true,
  });

  // Ward V: A Cruz de Prata do Encomendador inside reliquary (revealed when Procissão is absolved!)
  const wardVMesh = createWorldPropMesh(ITEM_IDS.WARD_V, textures);
  wardVMesh.position.set(0, 1.44, -0.02);
  wardVMesh.visible = false;
  const wardVHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.42, 0.42),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  wardVMesh.add(wardVHit);
  group.add(wardVMesh);
  worldProps.set(INTERACTABLE_IDS.PROP_WARD_V, wardVMesh);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_WARD_V,
    labelKey: 'item.ward_v.name',
    verb: 'pickup',
    maxDistance: 3.3,
    object: wardVMesh,
    enabled: false,
  });

  // --- Clickable Bronze Brazier Stand in front-left of Altar (x = -1.25, z = 0.95) ---
  const brazierGroup = new THREE.Group();
  brazierGroup.position.set(-1.25, 0, 0.95);
  const bFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.12, 12), makeDarkIronMaterial());
  bFoot.position.y = 0.06;
  const bStem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.78, 12), makeDarkIronMaterial());
  bStem.position.y = 0.48;
  const bBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.16, 0.24, 16), talhaGold);
  bBowl.position.y = 0.94;
  const bAsh = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 16),
    new THREE.MeshStandardMaterial({ color: 0x262426, roughness: 0.95 })
  );
  bAsh.rotation.x = -Math.PI / 2;
  bAsh.position.y = 1.05;

  const brazierFlameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.42, 12),
    new THREE.MeshBasicMaterial({
      color: 0xffc858,
      transparent: true,
      opacity: 0.9,
    })
  );
  brazierFlameMesh.position.y = 1.24;
  brazierFlameMesh.visible = false;

  const brazierLight = new THREE.PointLight(0xffbe54, 0, 11.5, 1.5);
  brazierLight.position.set(0, 1.48, 0);

  const bHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 1.45, 0.75),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  bHit.position.y = 0.75;
  brazierGroup.add(bFoot, bStem, bBowl, bAsh, brazierFlameMesh, brazierLight, bHit);
  group.add(brazierGroup);

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.CAPELA_BRAZIER,
    labelKey: 'interact.capela_brazier',
    verb: 'use',
    maxDistance: 3.3,
    object: brazierGroup,
    enabled: true,
  });

  return { group, brazierFlameMesh, brazierLight, reliquaryLidPivot, wardVMesh };
}

export function createChapelBellRope(
  interactables: Map<string, InteractableConfig>
): { group: THREE.Group; ropePivot: THREE.Object3D } {
  const group = new THREE.Group();
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb69c6c, roughness: 0.94 });
  const tasselMat = new THREE.MeshStandardMaterial({ color: 0x7c1824, roughness: 0.88 });
  const brass = makeBrassMaterial();

  const ropePivot = new THREE.Group();
  ropePivot.position.set(0, 5.2, 0);
  const ropeCord = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 4.1, 10), ropeMat);
  ropeCord.position.y = -2.05;
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), brass);
  knot.position.y = -4.05;
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 10), tasselMat);
  tassel.position.y = -4.22;
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 2.2, 0.55),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = -3.6;
  ropePivot.add(ropeCord, knot, tassel, hit);
  group.add(ropePivot);

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.CAPELA_BELL_ROPE,
    labelKey: 'interact.capela_bell_rope',
    verb: 'use',
    maxDistance: 3.4,
    object: ropePivot,
    enabled: true,
  });

  return { group, ropePivot };
}

export function createCryptSarcophagus(textures: PalaceTextures): THREE.Group {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({
    map: textures.pedraLioz.map,
    bumpMap: textures.pedraLioz.bumpMap,
    bumpScale: 0.02,
    roughness: 0.82,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 2.22), stone);
  base.position.y = 0.36;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.16, 2.3), stone);
  lid.position.y = 0.8;
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 1.3), stone);
  crossV.position.set(0, 0.9, 0);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.12), stone);
  crossH.position.set(0, 0.9, -0.25);
  group.add(base, lid, crossV, crossH);
  return group;
}

export function createCamaDeBilros(textures: PalaceTextures): THREE.Group {
  // Authentic 19th-century Portuguese turned-spindle four-poster bed
  const group = new THREE.Group();
  const wood = makeWoodMaterial(textures, 0x7e5a46, 0.38);
  const greenSilk = new THREE.MeshStandardMaterial({ color: 0x1a3e31, roughness: 0.86 });
  const creamLinen = new THREE.MeshStandardMaterial({ color: 0xeae3d2, roughness: 0.85 });
  const brass = makeBrassMaterial();

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.32, 2.24), wood);
  frame.position.y = 0.38;
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.24, 2.12), creamLinen);
  mattress.position.y = 0.64;
  const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.12, 1.56), greenSilk);
  quilt.position.set(0, 0.74, 0.26);
  const pillowL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.42), creamLinen);
  pillowL.position.set(-0.42, 0.8, -0.78);
  const pillowR = pillowL.clone();
  pillowR.position.x = 0.42;
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.1, 0.1), wood);
  headboard.position.set(0, 1.05, -1.08);
  group.add(frame, mattress, quilt, pillowL, pillowR, headboard);

  // Four turned bilros canopy posts & top tester cornice
  const posts: [number, number][] = [
    [-0.92, -1.08],
    [0.92, -1.08],
    [-0.92, 1.08],
    [0.92, 1.08],
  ];
  for (const [px, pz] of posts) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 2.55, 12), wood);
    post.position.set(px, 1.275, pz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), wood);
    bulb.position.set(px, 1.4, pz);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), brass);
    finial.position.set(px, 2.6, pz);
    group.add(post, bulb, finial);
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.14, 2.3), greenSilk);
  canopy.position.y = 2.52;
  group.add(canopy);
  return group;
}

export function createAposentosHearth(
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>,
  worldProps: Map<string, THREE.Object3D>,
  candleFlames: THREE.Mesh[]
): {
  group: THREE.Group;
  hearthLight: THREE.PointLight;
  fireMesh: THREE.Mesh;
  wardIVMesh: THREE.Object3D;
} {
  // Local front faces +Z
  const group = new THREE.Group();
  const greenMarble = new THREE.MeshStandardMaterial({ color: 0x26443a, roughness: 0.34, metalness: 0.08 });
  const darkStone = new THREE.MeshStandardMaterial({ color: 0x1e1d20, roughness: 0.94 });
  const iron = makeDarkIronMaterial();

  const apron = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.1, 0.88), greenMarble);
  apron.position.set(0, 0.05, 0.28);
  const pierL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.5, 0.52), greenMarble);
  pierL.position.set(-0.76, 0.75, 0.06);
  const pierR = pierL.clone();
  pierR.position.x = 0.76;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 0.54), greenMarble);
  lintel.position.set(0, 1.52, 0.08);
  const mantel = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.12, 0.64), greenMarble);
  mantel.position.set(0, 1.74, 0.1);
  const firebox = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.32, 0.12), darkStone);
  firebox.position.set(0, 0.68, -0.14);
  const grate = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.1, 0.32), iron);
  grate.position.set(0, 0.16, 0.04);

  const fireMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.48, 10),
    new THREE.MeshBasicMaterial({ color: 0xff7b28 })
  );
  fireMesh.position.set(0, 0.38, 0.05);

  const hearthLight = new THREE.PointLight(0xff8438, 2.5, 9.0, 1.6);
  hearthLight.position.set(0, 0.56, 0.42);

  const candL = createCandelabra(candleFlames, 1);
  candL.position.set(-0.74, 1.8, 0.15);
  const candR = createCandelabra(candleFlames, 1);
  candR.position.set(0.74, 1.8, 0.15);

  // Ward IV: Anel de Sinete do Sétimo Filho (spawns gleaming on apron when Afonso's fado is broken!)
  const wardIVMesh = createWorldPropMesh(ITEM_IDS.WARD_IV, textures);
  wardIVMesh.position.set(0, 0.18, 0.56);
  wardIVMesh.visible = false;
  const wHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.45, 0.45),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  wardIVMesh.add(wHit);

  const interactGroup = new THREE.Group();
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.35, 0.85),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.set(0, 0.68, 0.28);
  interactGroup.add(apron, grate, fireMesh, hit);

  group.add(pierL, pierR, lintel, mantel, firebox, hearthLight, candL, candR, wardIVMesh, interactGroup);

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.APOSENTOS_HEARTH,
    labelKey: 'interact.aposentos_hearth',
    verb: 'use',
    maxDistance: 3.3,
    object: interactGroup,
    enabled: true,
  });

  worldProps.set(INTERACTABLE_IDS.PROP_WARD_IV, wardIVMesh);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_WARD_IV,
    labelKey: 'item.ward_iv.name',
    verb: 'pickup',
    maxDistance: 3.3,
    object: wardIVMesh,
    enabled: false,
  });

  return { group, hearthLight, fireMesh, wardIVMesh };
}

export function createApothecaryChest(textures: PalaceTextures): THREE.Group {
  const group = new THREE.Group();
  const wood = makeWoodMaterial(textures, 0x8e6b58, 0.36);
  const velvet = new THREE.MeshStandardMaterial({ color: 0x1a3e31, roughness: 0.9 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.84, 0.54), wood);
  base.position.y = 0.42;
  const openTray = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.38), wood);
  openTray.position.set(0, 0.88, 0.02);
  const liner = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.02, 0.32), velvet);
  liner.position.set(0, 0.925, 0.02);
  const openLid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.04), wood);
  openLid.position.set(0, 1.08, -0.16);
  openLid.rotation.x = -0.22;
  group.add(base, openTray, liner, openLid);
  return group;
}

export function createMasterArmillarySphere(
  textures: PalaceTextures,
  interactables: Map<string, InteractableConfig>
): {
  group: THREE.Group;
  rings: [THREE.Object3D, THREE.Object3D, THREE.Object3D];
  goldenBeam: THREE.Mesh;
} {
  const group = new THREE.Group();
  const lioz = new THREE.MeshStandardMaterial({
    map: textures.pedraLioz.map,
    roughness: 0.74,
  });
  const brass = makeBrassMaterial(0xd8ae4e, 0.22, 0.92);
  const darkBrass = makeBrassMaterial(0x9a742c, 0.36, 0.84);

  // Monumental octagonal stone plinth (y = 0..1.05)
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, 0.24, 8), lioz);
  plinth.position.y = 0.12;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.72, 8), lioz);
  col.position.y = 0.6;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.44, 0.16, 8), darkBrass);
  cap.position.y = 1.04;
  group.add(plinth, col, cap);

  const centerY = 1.98;
  const cradle = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.036, 12, 40, Math.PI), darkBrass);
  cradle.position.y = centerY;
  cradle.rotation.z = Math.PI;
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 24, 18),
    new THREE.MeshStandardMaterial({
      color: 0xffd778,
      emissive: 0xd49626,
      emissiveIntensity: 0.95,
      metalness: 0.85,
      roughness: 0.18,
    })
  );
  sunCore.position.y = centerY;
  group.add(cradle, sunCore);

  const ringRadii = [0.76, 0.6, 0.44];
  const rings: THREE.Object3D[] = [];
  for (let i = 0; i < 3; i++) {
    const rGroup = new THREE.Group();
    rGroup.position.y = centerY;
    rGroup.rotation.set(i * 0.45, i * 0.7, 0);
    const torus = new THREE.Mesh(new THREE.TorusGeometry(ringRadii[i], 0.028, 12, 48), brass);
    const jewel = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0xffd778,
        emissive: 0xffb832,
        emissiveIntensity: 0.85,
      })
    );
    jewel.position.set(0, ringRadii[i], 0);
    rGroup.add(torus, jewel);
    group.add(rGroup);
    rings.push(rGroup);
  }

  // Golden Solstice Beam rising from the Master Armillary when aligned with Ward IV
  const goldenBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.62, 5.4, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffdf84,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  goldenBeam.position.set(0, centerY + 1.8, 0);
  goldenBeam.visible = false;
  group.add(goldenBeam);

  // Generous clickable hit volume around the entire monumental sphere
  const hit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.86, 2.2, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 1.6;
  group.add(hit);

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.TORREAO_MASTER_ARMILLARY,
    labelKey: 'interact.torreao_master_armillary',
    verb: 'rotate',
    maxDistance: 3.6,
    object: group,
    enabled: true,
  });

  return {
    group,
    rings: rings as [THREE.Object3D, THREE.Object3D, THREE.Object3D],
    goldenBeam,
  };
}

export { makeDarkIronMaterial };
