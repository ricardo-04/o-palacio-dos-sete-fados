import * as THREE from 'three';
import {
  INTERACTABLE_IDS,
  ITEM_IDS,
  type DrapesRig,
  type DynamicCollider,
  type InteractableConfig,
  type PalaceRefs,
} from '../types';
import type { PalaceTextures } from './ProceduralTextures';
import {
  createArmillarySphere,
  createAzulejoBoard,
  createBookcase,
  createBotanicalShelf,
  createCandelabra,
  createChandelier,
  createContador,
  createLanternViewmodel,
  createLibraryTable,
  createRollingLadder,
  createSideTable,
  createStudyDesk,
  createTerrestrialGlobe,
  createVitrine,
  createWorldPropMesh,
  makeDarkIronMaterial,
  registerInteractable,
} from './FurnitureAndProps';

function addBoxCollider(
  colliders: DynamicCollider[],
  id: string,
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  active = true
): DynamicCollider {
  const col: DynamicCollider = {
    id,
    box: new THREE.Box3(new THREE.Vector3(minX, minY, minZ), new THREE.Vector3(maxX, maxY, maxZ)),
    active,
  };
  colliders.push(col);
  return col;
}

function makeAzulejoDadoMaterial(textures: PalaceTextures, repeatX: number, repeatY = 1.0): THREE.MeshPhysicalMaterial {
  const map = textures.azulejoDado.map.clone();
  const bump = textures.azulejoDado.bumpMap.clone();
  const rough = textures.azulejoDado.roughnessMap.clone();
  for (const t of [map, bump, rough]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.needsUpdate = true;
  }
  return new THREE.MeshPhysicalMaterial({
    map,
    bumpMap: bump,
    bumpScale: 0.012,
    roughnessMap: rough,
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
  });
}

function makeDamaskMaterial(
  set: PalaceTextures['damaskBlue'],
  repeatX: number,
  repeatY: number
): THREE.MeshStandardMaterial {
  const map = set.map.clone();
  const bump = set.bumpMap.clone();
  const rough = set.roughnessMap.clone();
  for (const t of [map, bump, rough]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.needsUpdate = true;
  }
  return new THREE.MeshStandardMaterial({
    map,
    bumpMap: bump,
    bumpScale: 0.01,
    roughnessMap: rough,
    roughness: 0.78,
    metalness: 0.06,
  });
}

function createWallSegment(
  width: number,
  totalHeight: number,
  dadoHeight: number,
  textures: PalaceTextures,
  damaskSet: PalaceTextures['damaskBlue'],
  liozMat: THREE.MeshStandardMaterial,
  gildedMat: THREE.MeshStandardMaterial
): THREE.Group {
  const group = new THREE.Group();
  const wallThickness = 0.16;

  // Lower Azulejo Dado (y = 0..dadoHeight)
  const dadoMat = makeAzulejoDadoMaterial(textures, Math.max(1, width / 1.4), 1);
  const dado = new THREE.Mesh(new THREE.BoxGeometry(width, dadoHeight, wallThickness), dadoMat);
  dado.position.y = dadoHeight / 2;
  dado.receiveShadow = true;
  group.add(dado);

  // Carved Pedra Lioz baseboard & chair rail molding
  const baseBoard = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, wallThickness + 0.05), liozMat);
  baseBoard.position.y = 0.07;
  const chairRail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.09, wallThickness + 0.06), liozMat);
  chairRail.position.y = dadoHeight;
  group.add(baseBoard, chairRail);

  // Upper Silk Damask Wall
  const upperH = totalHeight - dadoHeight;
  const damaskMat = makeDamaskMaterial(damaskSet, Math.max(1, width / 2.2), Math.max(1, upperH / 2.4));
  const upper = new THREE.Mesh(new THREE.BoxGeometry(width, upperH, wallThickness), damaskMat);
  upper.position.y = dadoHeight + upperH / 2;
  upper.receiveShadow = true;
  group.add(upper);

  // Gilded estuque ceiling cornice
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(width, 0.18, wallThickness + 0.12), gildedMat);
  cornice.position.y = totalHeight - 0.09;
  group.add(cornice);

  return group;
}

function createMoonlitWindowAndDrapes(
  interactableId: string,
  labelKey: string,
  interactables: Map<string, InteractableConfig>,
  liozMat: THREE.MeshStandardMaterial,
  gildedMat: THREE.MeshStandardMaterial
): { group: THREE.Group; drapes: DrapesRig } {
  const group = new THREE.Group();
  const winW = 1.9;
  const winH = 3.0;
  const winBaseY = 1.35;

  // Carved Pedra Lioz window surround & Neo-Manueline sill
  const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.36, 0.14, 0.32), liozMat);
  sill.position.set(0, winBaseY, 0.08);
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.18, winH, 0.24), liozMat);
  jambL.position.set(-winW / 2 - 0.08, winBaseY + winH / 2, 0.05);
  const jambR = jambL.clone();
  jambR.position.x = winW / 2 + 0.08;
  const header = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.36, 0.22, 0.26), liozMat);
  header.position.set(0, winBaseY + winH + 0.08, 0.06);
  group.add(sill, jambL, jambR, header);

  // Night sky moonlight glass pane (deep cold Sintra indigo-silver glow)
  const nightGlassMat = new THREE.MeshBasicMaterial({
    color: 0x6f8ec2,
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), nightGlassMat);
  glass.position.set(0, winBaseY + winH / 2, -0.02);
  group.add(glass);

  // Wooden window mullions (crossbars)
  const mullionMat = new THREE.MeshStandardMaterial({ color: 0x261712, roughness: 0.55 });
  const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.06, winH, 0.06), mullionMat);
  mullV.position.set(0, winBaseY + winH / 2, 0.02);
  group.add(mullV);
  for (let i = 1; i <= 3; i++) {
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.05, 0.06), mullionMat);
    mullH.position.set(0, winBaseY + (winH * i) / 4, 0.02);
    group.add(mullH);
  }

  // Gilded curtain rod & velvet valance
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, winW + 0.72, 12), gildedMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, winBaseY + winH + 0.22, 0.24);
  group.add(rod);

  const velvetMat = new THREE.MeshStandardMaterial({
    color: 0x6e1822,
    roughness: 0.92,
    metalness: 0.04,
  });

  // Sculpted folded drape panel builder
  const buildPanel = (): THREE.Group => {
    const p = new THREE.Group();
    const foldCount = 5;
    const panelW = 1.02;
    const panelH = winH + 0.75;
    for (let f = 0; f < foldCount; f++) {
      const fx = -panelW / 2 + ((f + 0.5) / foldCount) * panelW;
      const fold = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.11, panelH, 10),
        velvetMat
      );
      fold.scale.set(1.15, 1, 0.55);
      fold.position.set(fx, 0, f % 2 === 0 ? 0.02 : -0.02);
      fold.castShadow = true;
      fold.receiveShadow = true;
      p.add(fold);
    }
    // Gold braided tie-back tassel accent
    const tassel = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 16), gildedMat);
    tassel.position.set(0, -0.45, 0.08);
    p.add(tassel);
    return p;
  };

  // Drapes rig container centered on window
  const drapesY = winBaseY + winH / 2 - 0.12;
  const leftPanel = buildPanel();
  leftPanel.position.set(-0.92, drapesY, 0.24);
  leftPanel.scale.x = 0.58; // Open state gathered to outer sides

  const rightPanel = buildPanel();
  rightPanel.position.set(0.92, drapesY, 0.24);
  rightPanel.scale.x = 0.58;

  const drapesInteractGroup = new THREE.Group();
  drapesInteractGroup.add(leftPanel, rightPanel);
  group.add(drapesInteractGroup);

  registerInteractable(interactables, {
    id: interactableId,
    labelKey,
    verb: 'toggle',
    maxDistance: 3.5,
    object: drapesInteractGroup,
    enabled: true,
  });

  // Volumetric moonlight shaft cone streaming diagonally downward into the room (+Z)
  const shaftGeo = new THREE.CylinderGeometry(0.72, 1.85, 5.4, 20, 1, true);
  const shaftMat = new THREE.MeshBasicMaterial({
    color: 0x9ab8e8,
    transparent: true,
    opacity: 0.09,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const moonlightShaft = new THREE.Mesh(shaftGeo, shaftMat);
  moonlightShaft.position.set(0, 1.95, 2.05);
  moonlightShaft.rotation.x = Math.PI * 0.31;
  group.add(moonlightShaft);

  return {
    group,
    drapes: {
      leftPanel,
      rightPanel,
      moonlightShaft,
    },
  };
}

function createFireplaceHearth(
  textures: PalaceTextures,
  liozMat: THREE.MeshStandardMaterial,
  interactables: Map<string, InteractableConfig>,
  worldProps: Map<string, THREE.Object3D>,
  candleFlames: THREE.Mesh[]
): {
  group: THREE.Group;
  hearthEmberLight: THREE.PointLight;
  hearthMigasMesh: THREE.Object3D;
  hearthWardIIIMesh: THREE.Object3D;
  hearthInteractObject: THREE.Object3D;
} {
  const group = new THREE.Group();
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x221f22, roughness: 0.94 });
  const ironMat = makeDarkIronMaterial();

  // Hearth apron slab on floor (local front faces +Z)
  const apron = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.92), liozMat);
  apron.position.set(0, 0.05, 0.28);
  apron.receiveShadow = true;

  // Carved Pedra Lioz fireplace surround piers & mantel shelf
  const pierL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.55, 0.56), liozMat);
  pierL.position.set(-0.78, 0.78, 0.08);
  const pierR = pierL.clone();
  pierR.position.x = 0.78;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.36, 0.58), liozMat);
  lintel.position.set(0, 1.56, 0.09);
  const mantel = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.12, 0.68), liozMat);
  mantel.position.set(0, 1.78, 0.12);
  const chimneyBreast = new THREE.Mesh(new THREE.BoxGeometry(1.88, 3.3, 0.42), liozMat);
  chimneyBreast.position.set(0, 3.48, 0.0);

  // Firebox dark cavity
  const fireboxBack = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.38, 0.12), darkStoneMat);
  fireboxBack.position.set(0, 0.72, -0.14);

  // Wrought iron grate & glowing ember logs
  const grate = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 0.32), ironMat);
  grate.position.set(0, 0.16, 0.04);
  const log1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.085, 0.72, 10),
    new THREE.MeshStandardMaterial({ color: 0x241612, roughness: 0.95 })
  );
  log1.rotation.z = Math.PI / 2;
  log1.rotation.y = 0.18;
  log1.position.set(0, 0.26, 0.04);

  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff5a18,
    emissive: 0xff4c12,
    emissiveIntensity: 2.2,
    roughness: 0.6,
  });
  const emberBed = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 0.28), emberMat);
  emberBed.position.set(0, 0.2, 0.04);

  // Hearth ember light
  const hearthEmberLight = new THREE.PointLight(0xff7733, 2.4, 7.5, 1.7);
  hearthEmberLight.position.set(0, 0.52, 0.38);
  group.add(hearthEmberLight);

  // Mantelpiece candelabras
  const candL = createCandelabra(candleFlames, 1);
  candL.position.set(-0.78, 1.84, 0.18);
  const candR = createCandelabra(candleFlames, 1);
  candR.position.set(0.78, 1.84, 0.18);

  // Hidden Migas Offering placed on hearthstone apron once player offers it
  const hearthMigasMesh = createWorldPropMesh(ITEM_IDS.MIGAS, textures);
  hearthMigasMesh.position.set(-0.22, 0.105, 0.56);
  hearthMigasMesh.visible = false;

  // Hidden Ward III (Fradinho's Skeleton Key) dropped beside hearth when pacified
  const hearthWardIIIMesh = createWorldPropMesh(ITEM_IDS.WARD_III, textures);
  hearthWardIIIMesh.rotation.x = Math.PI / 2;
  hearthWardIIIMesh.position.set(0.28, 0.125, 0.58);
  hearthWardIIIMesh.visible = false;

  // Hearth interaction target (visible apron + grate + emberBed + forgiving hitbox)
  const hearthInteractGroup = new THREE.Group();
  const hearthHit = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.35, 0.85),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hearthHit.position.set(0, 0.68, 0.28);
  hearthInteractGroup.add(apron, grate, emberBed, hearthHit);
  group.add(
    pierL,
    pierR,
    lintel,
    mantel,
    chimneyBreast,
    fireboxBack,
    log1,
    candL,
    candR,
    hearthMigasMesh,
    hearthWardIIIMesh,
    hearthInteractGroup
  );

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.BIBLIOTECA_HEARTH,
    labelKey: 'interact.biblioteca_hearth',
    verb: 'use',
    maxDistance: 3.1,
    object: hearthInteractGroup,
    enabled: true,
  });

  worldProps.set(INTERACTABLE_IDS.PROP_WARD_III, hearthWardIIIMesh);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_WARD_III,
    labelKey: 'item.ward_iii.name',
    verb: 'pickup',
    maxDistance: 2.9,
    object: hearthWardIIIMesh,
    enabled: false,
  });

  return {
    group,
    hearthEmberLight,
    hearthMigasMesh,
    hearthWardIIIMesh,
    hearthInteractObject: hearthInteractGroup,
  };
}

function createDustMotes(textures: PalaceTextures): THREE.Points {
  const count = 260;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // Spread across Biblioteca (x: -3.6..3.6, z: -4.6..4.4) & Gabinete (x: -9.5..-4.3, z: -4.8..2.2)
    const inGabinete = i > 165;
    positions[i * 3] = inGabinete ? -9.5 + Math.random() * 5.2 : -3.6 + Math.random() * 7.2;
    positions[i * 3 + 1] = 0.4 + Math.random() * 4.2;
    positions[i * 3 + 2] = inGabinete ? -4.8 + Math.random() * 7.0 : -4.6 + Math.random() * 9.0;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    map: textures.dustParticle,
    color: 0xd8e6ff,
    size: 0.075,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}

// ============================================================================
// Main Palace Builder Entrypoint
// ============================================================================
export function buildPalace(scene: THREE.Scene, textures: PalaceTextures): PalaceRefs {
  const root = new THREE.Group();
  scene.add(root);

  const colliders: DynamicCollider[] = [];
  const interactables = new Map<string, InteractableConfig>();
  const worldProps = new Map<string, THREE.Object3D>();
  const candleFlames: THREE.Mesh[] = [];

  // Shared Architectural Materials
  const liozMat = new THREE.MeshStandardMaterial({
    map: textures.pedraLioz.map,
    bumpMap: textures.pedraLioz.bumpMap,
    bumpScale: 0.015,
    roughnessMap: textures.pedraLioz.roughnessMap,
    roughness: 0.78,
    metalness: 0.04,
  });

  const parquetMat = new THREE.MeshStandardMaterial({
    map: textures.parquet.map,
    bumpMap: textures.parquet.bumpMap,
    bumpScale: 0.012,
    roughnessMap: textures.parquet.roughnessMap,
    roughness: 0.48,
    metalness: 0.06,
  });

  const pauSantoMat = new THREE.MeshStandardMaterial({
    map: textures.pauSanto.map,
    bumpMap: textures.pauSanto.bumpMap,
    bumpScale: 0.014,
    roughnessMap: textures.pauSanto.roughnessMap,
    roughness: 0.4,
    metalness: 0.08,
  });

  const ceilingMat = new THREE.MeshStandardMaterial({
    map: textures.estuqueCeiling.map,
    bumpMap: textures.estuqueCeiling.bumpMap,
    bumpScale: 0.025,
    roughnessMap: textures.estuqueCeiling.roughnessMap,
    roughness: 0.65,
    metalness: 0.14,
  });

  const plasterMat = new THREE.MeshStandardMaterial({
    map: textures.plasterWhite.map,
    bumpMap: textures.plasterWhite.bumpMap,
    bumpScale: 0.018,
    roughnessMap: textures.plasterWhite.roughnessMap,
    roughness: 0.88,
  });

  const gildedMat = new THREE.MeshStandardMaterial({
    color: 0xc49a45,
    roughness: 0.3,
    metalness: 0.84,
  });

  const ironMat = makeDarkIronMaterial();

  // ==========================================================================
  // 1. BIBLIOTECA (8m x 10m x 5.2m) — X: [-4, +4], Z: [-5, +5], Y: [0, 5.2]
  // ==========================================================================
  const bibH = 5.2;
  const dadoH = 1.4;

  // Herringbone Parquet Floor + Arraiolos Carpet
  const bibFloor = new THREE.Mesh(new THREE.PlaneGeometry(8.1, 10.1), parquetMat);
  bibFloor.rotation.x = -Math.PI / 2;
  bibFloor.receiveShadow = true;
  root.add(bibFloor);

  const bibCarpet = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 5.6),
    new THREE.MeshStandardMaterial({ map: textures.carpet, roughness: 0.92 })
  );
  bibCarpet.rotation.x = -Math.PI / 2;
  bibCarpet.position.set(-0.2, 0.006, 0.5);
  bibCarpet.receiveShadow = true;
  root.add(bibCarpet);

  // Coffered Gilded Estuque Ceiling
  const bibCeiling = new THREE.Mesh(new THREE.PlaneGeometry(8.1, 10.1), ceilingMat);
  bibCeiling.rotation.x = Math.PI / 2;
  bibCeiling.position.y = bibH;
  root.add(bibCeiling);

  // Hanging Crystal Chandelier
  const chandelier = createChandelier(candleFlames);
  chandelier.position.set(0, 3.6, 0.2);
  root.add(chandelier);

  // --- North Wall (z = -5.0) with tall Arched Moonlit Window & flanking panels ---
  const bibNorthLeft = createWallSegment(3.05, bibH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  bibNorthLeft.position.set(-2.475, 0, -5.0);
  const bibNorthRight = createWallSegment(3.05, bibH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  bibNorthRight.position.set(2.475, 0, -5.0);
  // Lower dado under window & header above window
  const bibWinDado = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, dadoH, 0.16),
    makeAzulejoDadoMaterial(textures, 1.4, 1)
  );
  bibWinDado.position.set(0, dadoH / 2, -5.0);
  const bibWinTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.85, 0.16),
    makeDamaskMaterial(textures.damaskBlue, 1, 0.4)
  );
  bibWinTop.position.set(0, 4.78, -5.0);
  root.add(bibNorthLeft, bibNorthRight, bibWinDado, bibWinTop);

  const bibWindowBuilt = createMoonlitWindowAndDrapes(
    INTERACTABLE_IDS.BIBLIOTECA_DRAPES,
    'interact.biblioteca_drapes',
    interactables,
    liozMat,
    gildedMat
  );
  bibWindowBuilt.group.position.set(0, 0, -4.96);
  root.add(bibWindowBuilt.group);
  addBoxCollider(colliders, 'bib_north_wall', -4.2, 0, -5.3, 4.2, bibH, -4.88);

  // --- South Wall (z = +5.0) with Ceremonial Enfiada Entrance Double Door & Keyhole ---
  const bibSouthWall = createWallSegment(8.0, bibH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  bibSouthWall.position.set(0, 0, 5.0);
  bibSouthWall.rotation.y = Math.PI;
  root.add(bibSouthWall);
  addBoxCollider(colliders, 'bib_south_wall', -4.2, 0, 4.86, 4.2, bibH, 5.3);

  // Ceremonial Enfiada Locked Double Door
  const enfiadaDoorGroup = new THREE.Group();
  enfiadaDoorGroup.position.set(0, 0, 4.9);
  const doorSurround = new THREE.Mesh(new THREE.BoxGeometry(2.26, 3.28, 0.2), liozMat);
  doorSurround.position.y = 1.64;
  const doorLeaves = new THREE.Mesh(new THREE.BoxGeometry(1.92, 3.06, 0.14), pauSantoMat);
  doorLeaves.position.set(0, 1.53, -0.05);
  const centerSeam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 3.04, 0.16), ironMat);
  centerSeam.position.set(0, 1.53, -0.05);
  // Decorative raised wood door panels
  for (const sx of [-0.46, 0.46]) {
    for (const sy of [0.82, 2.24]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.96, 0.04), pauSantoMat);
      panel.position.set(sx, sy, -0.12);
      enfiadaDoorGroup.add(panel);
    }
  }
  // Brass Keyhole Escutcheon Plate (facing -Z into Biblioteca)
  const keyholePlate = new THREE.Group();
  keyholePlate.position.set(0.11, 1.08, -0.14);
  const escMesh = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.22, 0.022), gildedMat);
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 14), gildedMat);
  handle.position.set(0, 0.045, -0.042);
  const holeSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.052, 0.028),
    new THREE.MeshBasicMaterial({ color: 0x060408 })
  );
  holeSlot.position.set(0, -0.035, -0.006);
  keyholePlate.add(escMesh, handle, holeSlot);

  // Crimson Wax Seal Plug (hidden until player seals keyhole with Selo de Cera)
  const keyholeWaxPlugMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.052, 0.026, 20),
    new THREE.MeshPhysicalMaterial({
      color: 0x991624,
      roughness: 0.28,
      clearcoat: 0.55,
    })
  );
  keyholeWaxPlugMesh.rotation.x = Math.PI / 2;
  keyholeWaxPlugMesh.position.set(0, -0.035, -0.02);
  keyholeWaxPlugMesh.visible = false;
  keyholePlate.add(keyholeWaxPlugMesh);

  enfiadaDoorGroup.add(doorSurround, doorLeaves, centerSeam, keyholePlate);
  root.add(enfiadaDoorGroup);

  const keyholePosition = new THREE.Vector3(0.11, 1.08, 4.74);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.BIBLIOTECA_KEYHOLE,
    labelKey: 'interact.biblioteca_keyhole',
    verb: 'use',
    maxDistance: 3.1,
    object: keyholePlate,
    enabled: true,
  });

  // --- West Wall (x = -4.0) with Neo-Manueline Archway to Gabinete (z = -2.2..-0.2) ---
  // North segment: z = -5.0..-2.2 (length 2.8m)
  const bibWestNorth = createWallSegment(2.8, bibH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  bibWestNorth.rotation.y = Math.PI / 2;
  bibWestNorth.position.set(-4.0, 0, -3.6);
  // South segment: z = -0.2..5.0 (length 5.2m)
  const bibWestSouth = createWallSegment(5.2, bibH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  bibWestSouth.rotation.y = Math.PI / 2;
  bibWestSouth.position.set(-4.0, 0, 2.4);
  // Arch lintel above doorway (z = -2.2..-0.2, y = 3.15..5.2)
  const archLintel = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 2.05, 2.04),
    makeDamaskMaterial(textures.damaskBlue, 1, 1)
  );
  archLintel.position.set(-4.0, 4.175, -1.2);
  // Carved Pedra Lioz Neo-Manueline Arch Pillars & Crown
  const archPierN = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.2, 0.22), liozMat);
  archPierN.position.set(-4.0, 1.6, -2.22);
  const archPierS = archPierN.clone();
  archPierS.position.z = -0.18;
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 2.26), liozMat);
  archTop.position.set(-4.0, 3.18, -1.2);
  root.add(bibWestNorth, bibWestSouth, archLintel, archPierN, archPierS, archTop);

  addBoxCollider(colliders, 'bib_west_north', -4.18, 0, -5.2, -3.86, bibH, -2.22);
  addBoxCollider(colliders, 'bib_west_south', -4.18, 0, -0.18, -3.86, bibH, 5.2);

  // Carved Pedra Lioz Fireplace Hearth along West-South Wall (x = -3.82, z = 2.2)
  const hearthBuilt = createFireplaceHearth(textures, liozMat, interactables, worldProps, candleFlames);
  hearthBuilt.group.position.set(-3.82, 0, 2.2);
  hearthBuilt.group.rotation.y = Math.PI / 2;
  root.add(hearthBuilt.group);
  addBoxCollider(colliders, 'bib_fireplace', -4.05, 0, 1.15, -3.32, 1.95, 3.25);

  const hearthPosition = new THREE.Vector3(-3.26, 0.12, 2.2);

  // --- East Wall (x = +4.0) with Secret Bookcase (z = -3.5..-1.9) & Sliding Azulejo Board (z = -0.3) ---
  // North segment: z = -5.0..-3.5 (length 1.5m)
  const bibEastNorth = createWallSegment(1.5, bibH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  bibEastNorth.rotation.y = -Math.PI / 2;
  bibEastNorth.position.set(4.0, 0, -4.25);
  // South segment: z = -1.9..5.0 (length 6.9m)
  const bibEastSouth = createWallSegment(6.9, bibH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  bibEastSouth.rotation.y = -Math.PI / 2;
  bibEastSouth.position.set(4.0, 0, 1.55);
  // Header above secret bookcase opening (z = -3.5..-1.9, y = 3.2..5.2)
  const secretHeader = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 2.0, 1.64),
    makeDamaskMaterial(textures.damaskBlue, 1, 1)
  );
  secretHeader.position.set(4.0, 4.2, -2.7);
  root.add(bibEastNorth, bibEastSouth, secretHeader);

  addBoxCollider(colliders, 'bib_east_north', 3.86, 0, -5.2, 4.18, bibH, -3.5);
  addBoxCollider(colliders, 'bib_east_south', 3.86, 0, -1.9, 4.18, bibH, 5.2);

  // Pivoted Secret Neo-Manueline Bookcase (hinged at (3.94, 0, -3.5), spanning z = 0..1.6 in local space)
  const secretBookcasePivot = new THREE.Group();
  secretBookcasePivot.position.set(3.94, 0, -3.5);
  const secretBookcaseMesh = createBookcase(textures, 1.58, 3.18, 0.42);
  secretBookcaseMesh.rotation.y = -Math.PI / 2;
  secretBookcaseMesh.position.set(-0.12, 0, 0.8);
  secretBookcasePivot.add(secretBookcaseMesh);
  root.add(secretBookcasePivot);

  const secretBookcaseCollider = addBoxCollider(
    colliders,
    'secret_bookcase_blocker',
    3.62,
    0,
    -3.52,
    4.22,
    3.2,
    -1.88,
    true
  );

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.SECRET_BOOKCASE,
    labelKey: 'interact.secret_bookcase',
    verb: 'examine',
    maxDistance: 3.2,
    object: secretBookcaseMesh,
    enabled: true,
  });

  // Sliding 3x3 Azulejo Dado Mosaic Panel on East Wall at (3.9, 1.42, -0.3)
  const azulejoBoard = createAzulejoBoard(textures, interactables);
  azulejoBoard.group.position.set(3.9, 1.42, -0.3);
  azulejoBoard.group.rotation.y = -Math.PI / 2;
  root.add(azulejoBoard.group);

  // Floor-to-ceiling Pau-Santo Bookcases flanking North Window + Rolling Ladder
  const northBookcaseL = createBookcase(textures, 2.2, 4.35, 0.46);
  northBookcaseL.position.set(-2.65, 0, -4.68);
  const northBookcaseR = createBookcase(textures, 2.2, 4.35, 0.46);
  northBookcaseR.position.set(2.65, 0, -4.68);
  const ladder = createRollingLadder(textures, 3.3);
  ladder.position.set(-2.1, 0, -4.18);
  root.add(northBookcaseL, northBookcaseR, ladder);
  addBoxCollider(colliders, 'bib_bookcase_nl', -3.8, 0, -4.95, -1.5, 4.4, -4.35);
  addBoxCollider(colliders, 'bib_bookcase_nr', 1.5, 0, -4.95, 3.8, 4.4, -4.35);

  // Indo-Portuguese Contador on East-South wall (3.32, 0, 2.55) facing West (-X)
  const contador = createContador(textures, interactables, worldProps);
  contador.group.position.set(3.32, 0, 2.55);
  contador.group.rotation.y = -Math.PI / 2;
  root.add(contador.group);
  addBoxCollider(colliders, 'bib_contador', 2.92, 0, 1.85, 3.92, 1.8, 3.25);

  // Central Library Reading Table (-0.3, 0, 0.8) + Key Tabletop Artefacts
  const libraryTable = createLibraryTable(textures);
  libraryTable.position.set(-0.3, 0, 0.8);
  root.add(libraryTable);
  addBoxCollider(colliders, 'bib_reading_table', -1.4, 0, 0.25, 0.8, 1.0, 1.35);

  const tableCandelabra = createCandelabra(candleFlames, 3);
  tableCandelabra.position.set(-0.98, 0.8, 0.55);
  root.add(tableCandelabra);

  // Prop: Carta Selada de Vasconcelos (right in view on Reading Table)
  const letterProp = createWorldPropMesh(ITEM_IDS.LETTER_VASCONCELOS, textures);
  letterProp.rotation.x = -Math.PI / 2;
  letterProp.rotation.z = 0.18;
  letterProp.position.set(0.15, 0.815, 0.96);
  root.add(letterProp);
  worldProps.set(INTERACTABLE_IDS.PROP_LETTER_VASCONCELOS, letterProp);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_LETTER_VASCONCELOS,
    labelKey: 'item.letter_vasconcelos.name',
    verb: 'examine',
    maxDistance: 2.7,
    object: letterProp,
    enabled: true,
  });

  // Prop: Relógio de Bolso Savonnette (on Reading Table)
  const watchProp = createWorldPropMesh(ITEM_IDS.POCKET_WATCH, textures);
  watchProp.rotation.x = -Math.PI / 2;
  watchProp.rotation.z = -0.35;
  watchProp.position.set(-0.35, 0.822, 0.88);
  root.add(watchProp);
  worldProps.set(INTERACTABLE_IDS.PROP_POCKET_WATCH, watchProp);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_POCKET_WATCH,
    labelKey: 'item.pocket_watch.name',
    verb: 'pickup',
    maxDistance: 2.7,
    object: watchProp,
    enabled: true,
  });

  // Prop: Amuleto Signo-Saimão (on Reading Table)
  const signoProp = createWorldPropMesh(ITEM_IDS.SIGNO_SAIMAO, textures);
  signoProp.rotation.x = -Math.PI / 2;
  signoProp.position.set(0.45, 0.818, 0.62);
  root.add(signoProp);
  worldProps.set(INTERACTABLE_IDS.PROP_SIGNO_SAIMAO, signoProp);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_SIGNO_SAIMAO,
    labelKey: 'item.signo_saimao.name',
    verb: 'pickup',
    maxDistance: 2.7,
    object: signoProp,
    enabled: true,
  });

  // Side Table near South-East corner holding Sal Grosso & Vista Alegre Saucer
  const sideTable = createSideTable(textures);
  sideTable.position.set(2.35, 0, 4.15);
  root.add(sideTable);
  addBoxCollider(colliders, 'bib_side_table', 1.88, 0, 3.68, 2.82, 0.9, 4.62);

  const salProp = createWorldPropMesh(ITEM_IDS.SAL_GROSSO, textures);
  salProp.position.set(2.18, 0.768, 4.08);
  root.add(salProp);
  worldProps.set(INTERACTABLE_IDS.PROP_SAL_GROSSO, salProp);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_SAL_GROSSO,
    labelKey: 'item.sal_grosso.name',
    verb: 'pickup',
    maxDistance: 2.7,
    object: salProp,
    enabled: true,
  });

  const piresProp = createWorldPropMesh(ITEM_IDS.PIRES_VISTA_ALEGRE, textures);
  piresProp.position.set(2.52, 0.778, 4.22);
  root.add(piresProp);
  worldProps.set(INTERACTABLE_IDS.PROP_PIRES_VISTA_ALEGRE, piresProp);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_PIRES_VISTA_ALEGRE,
    labelKey: 'item.pires_vista_alegre.name',
    verb: 'pickup',
    maxDistance: 2.7,
    object: piresProp,
    enabled: true,
  });

  // ==========================================================================
  // 2. GABINETE DE CURIOSIDADES (6m x 8m x 4.8m) — X: [-10, -4], Z: [-5.2, +2.8]
  // ==========================================================================
  const gabH = 4.8;

  const gabFloor = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 8.1), parquetMat);
  gabFloor.rotation.x = -Math.PI / 2;
  gabFloor.position.set(-7.0, 0, -1.2);
  gabFloor.receiveShadow = true;
  root.add(gabFloor);

  const gabCeiling = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 8.1), ceilingMat);
  gabCeiling.rotation.x = Math.PI / 2;
  gabCeiling.position.set(-7.0, gabH, -1.2);
  root.add(gabCeiling);

  // Gabinete North Wall (z = -5.2) with Arched Moonlit Window centered at x = -7.0
  const gabNorthL = createWallSegment(2.05, gabH, dadoH, textures, textures.damaskCrimson, liozMat, gildedMat);
  gabNorthL.position.set(-8.975, 0, -5.2);
  const gabNorthR = createWallSegment(2.05, gabH, dadoH, textures, textures.damaskCrimson, liozMat, gildedMat);
  gabNorthR.position.set(-5.025, 0, -5.2);
  const gabWinDado = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, dadoH, 0.16),
    makeAzulejoDadoMaterial(textures, 1.4, 1)
  );
  gabWinDado.position.set(-7.0, dadoH / 2, -5.2);
  const gabWinTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.45, 0.16),
    makeDamaskMaterial(textures.damaskCrimson, 1, 0.3)
  );
  gabWinTop.position.set(-7.0, 4.58, -5.2);
  root.add(gabNorthL, gabNorthR, gabWinDado, gabWinTop);

  const gabWindowBuilt = createMoonlitWindowAndDrapes(
    INTERACTABLE_IDS.GABINETE_DRAPES,
    'interact.gabinete_drapes',
    interactables,
    liozMat,
    gildedMat
  );
  gabWindowBuilt.group.position.set(-7.0, 0, -5.16);
  root.add(gabWindowBuilt.group);
  addBoxCollider(colliders, 'gab_north_wall', -10.2, 0, -5.48, -3.9, gabH, -5.08);

  // Gabinete South Wall (z = +2.8)
  const gabSouthWall = createWallSegment(6.0, gabH, dadoH, textures, textures.damaskCrimson, liozMat, gildedMat);
  gabSouthWall.rotation.y = Math.PI;
  gabSouthWall.position.set(-7.0, 0, 2.8);
  root.add(gabSouthWall);
  addBoxCollider(colliders, 'gab_south_wall', -10.2, 0, 2.68, -3.9, gabH, 3.1);

  // Gabinete West Wall (x = -10.0)
  const gabWestWall = createWallSegment(8.0, gabH, dadoH, textures, textures.damaskCrimson, liozMat, gildedMat);
  gabWestWall.rotation.y = Math.PI / 2;
  gabWestWall.position.set(-10.0, 0, -1.2);
  root.add(gabWestWall);
  addBoxCollider(colliders, 'gab_west_wall', -10.32, 0, -5.3, -9.88, gabH, 2.95);

  // Gabinete East Interior Cladding facing West (-X) around doorway
  const gabEastNorth = createWallSegment(3.0, gabH, dadoH, textures, textures.damaskCrimson, liozMat, gildedMat);
  gabEastNorth.rotation.y = -Math.PI / 2;
  gabEastNorth.position.set(-4.12, 0, -3.7);
  const gabEastSouth = createWallSegment(3.0, gabH, dadoH, textures, textures.damaskCrimson, liozMat, gildedMat);
  gabEastSouth.rotation.y = -Math.PI / 2;
  gabEastSouth.position.set(-4.12, 0, 1.3);
  root.add(gabEastNorth, gabEastSouth);

  // Hero Puzzle 2: Brass Esfera Armilar in moonlit center of Gabinete (-6.8, 0, -1.2)
  const armillary = createArmillarySphere(textures, interactables, worldProps);
  armillary.group.position.set(-6.8, 0, -1.2);
  root.add(armillary.group);
  addBoxCollider(colliders, 'gab_armillary', -7.22, 0, -1.62, -6.38, 1.8, -0.78);

  // Dark Jacarandá Study Desk (-8.85, 0, -2.45) facing East
  const studyDesk = createStudyDesk(textures);
  studyDesk.position.set(-8.85, 0, -2.45);
  studyDesk.rotation.y = Math.PI / 2;
  root.add(studyDesk);
  addBoxCollider(colliders, 'gab_study_desk', -9.32, 0, -3.32, -8.38, 1.0, -1.58);

  const deskCandle = createCandelabra(candleFlames, 1);
  deskCandle.position.set(-9.02, 0.798, -3.02);
  root.add(deskCandle);

  // Prop: Daguerreótipo do Solstício on Study Desk catching moonlight
  const dagProp = createWorldPropMesh(ITEM_IDS.DAGUERREOTIPO, textures);
  dagProp.position.set(-8.72, 0.835, -2.35);
  dagProp.rotation.y = Math.PI * 0.4;
  root.add(dagProp);
  worldProps.set(INTERACTABLE_IDS.PROP_DAGUERREOTIPO, dagProp);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_DAGUERREOTIPO,
    labelKey: 'item.daguerreotipo.name',
    verb: 'pickup',
    maxDistance: 2.7,
    object: dagProp,
    enabled: true,
  });

  // Locked Glass Display Vitrine against South Wall (-7.0, 0, 2.38) facing North (-Z)
  const vitrine = createVitrine(textures, interactables);
  vitrine.group.position.set(-7.0, 0, 2.38);
  vitrine.group.rotation.y = Math.PI;
  root.add(vitrine.group);
  addBoxCollider(colliders, 'gab_vitrine', -7.64, 0, 2.04, -6.36, 1.95, 2.72);

  // Prop: Pão e Vinho do Porto Doce inside the locked Vitrine (enabled once unlocked)
  const paoVinhoProp = createWorldPropMesh(ITEM_IDS.PAO_VINHO, textures);
  paoVinhoProp.position.set(-7.0, 1.1, 2.36);
  root.add(paoVinhoProp);
  worldProps.set(INTERACTABLE_IDS.PROP_PAO_VINHO, paoVinhoProp);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_PAO_VINHO,
    labelKey: 'item.pao_vinho.name',
    verb: 'pickup',
    maxDistance: 2.8,
    object: paoVinhoProp,
    enabled: false,
  });

  // Botanical Specimen Shelf against West Wall (-9.58, 0, 0.85) facing East
  const botanicalShelf = createBotanicalShelf(textures);
  botanicalShelf.position.set(-9.58, 0, 0.85);
  botanicalShelf.rotation.y = Math.PI / 2;
  root.add(botanicalShelf);
  addBoxCollider(colliders, 'gab_botanical_shelf', -9.92, 0, 0.06, -9.28, 1.95, 1.64);

  // Prop: Moura's Ouro Falso trap resting gleaming on the Botanical Shelf velvet cushion
  const ouroFalsoProp = createWorldPropMesh(ITEM_IDS.OURO_FALSO, textures);
  ouroFalsoProp.rotation.x = -Math.PI / 2;
  ouroFalsoProp.rotation.z = 0.6;
  ouroFalsoProp.position.set(-9.52, 0.925, 0.85);
  root.add(ouroFalsoProp);
  worldProps.set(INTERACTABLE_IDS.PROP_OURO_FALSO, ouroFalsoProp);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_OURO_FALSO,
    labelKey: 'item.ouro_falso.name',
    verb: 'examine',
    maxDistance: 2.7,
    object: ouroFalsoProp,
    enabled: true,
  });

  // Antique Terrestrial Globe in Northwest Corner
  const globe = createTerrestrialGlobe(textures);
  globe.position.set(-9.05, 0, -4.32);
  root.add(globe);
  addBoxCollider(colliders, 'gab_globe', -9.45, 0, -4.72, -8.65, 1.45, -3.92);

  // ==========================================================================
  // 3. ESCADA DE SERVIÇO / ESCAPE PASSAGE (2.2m x 6m x 3.8m)
  //    X: [+4.0, +6.2], Z: [-4.2, +1.8], Y: [0, 3.8]
  // ==========================================================================
  const escH = 3.8;

  // Worn Pedra Lioz Stone Floor (PlayerController switches to 'stone' footsteps at x > 4.2!)
  const escFloor = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 6.1), liozMat);
  escFloor.rotation.x = -Math.PI / 2;
  escFloor.position.set(5.1, 0, -1.2);
  escFloor.receiveShadow = true;
  root.add(escFloor);

  const escCeiling = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 6.1), plasterMat);
  escCeiling.rotation.x = Math.PI / 2;
  escCeiling.position.set(5.1, escH, -1.2);
  root.add(escCeiling);

  // Whitewashed Servant Passage Walls
  const escEastWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, escH, 6.1), plasterMat);
  escEastWall.position.set(6.2, escH / 2, -1.2);
  escEastWall.receiveShadow = true;
  const escNorthWall = new THREE.Mesh(new THREE.BoxGeometry(2.3, escH, 0.18), plasterMat);
  escNorthWall.position.set(5.1, escH / 2, -4.2);
  const escSouthWall = new THREE.Mesh(new THREE.BoxGeometry(2.3, escH, 0.18), plasterMat);
  escSouthWall.position.set(5.1, escH / 2, 1.8);
  // West wall cladding facing east inside passage (south of bookcase opening: z = -1.9..1.8)
  const escWestSouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, escH, 3.7), plasterMat);
  escWestSouth.position.set(4.12, escH / 2, -0.05);
  const escWestNorth = new THREE.Mesh(new THREE.BoxGeometry(0.14, escH, 0.75), plasterMat);
  escWestNorth.position.set(4.12, escH / 2, -3.85);
  root.add(escEastWall, escNorthWall, escSouthWall, escWestSouth, escWestNorth);

  // Stone transverse ceiling ribs & iron sconce
  for (const rz of [-3.4, -1.2, 0.8]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 0.24), liozMat);
    rib.position.set(5.1, escH - 0.11, rz);
    root.add(rib);
  }
  const sconceLight = new THREE.PointLight(0xffb562, 1.6, 7.0, 1.8);
  sconceLight.position.set(5.85, 2.35, -0.4);
  const sconceBracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.12), ironMat);
  sconceBracket.position.set(6.05, 2.3, -0.4);
  const sconceFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.024, 0.075, 8),
    new THREE.MeshBasicMaterial({ color: 0xffc864 })
  );
  sconceFlame.position.set(5.92, 2.48, -0.4);
  candleFlames.push(sconceFlame);
  root.add(sconceLight, sconceBracket, sconceFlame);

  addBoxCollider(colliders, 'esc_east_wall', 6.08, 0, -4.3, 6.45, escH, 1.95);
  addBoxCollider(colliders, 'esc_north_wall', 3.9, 0, -4.45, 6.3, escH, -4.08);
  addBoxCollider(colliders, 'esc_south_wall', 3.9, 0, 1.68, 6.3, escH, 2.05);

  // Ward-III-Locked Exit Victory Door: Porta da Escada de Serviço (5.1, 0, 1.7)
  const escapeDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.58, 0.22), liozMat);
  escapeDoorFrame.position.set(5.1, 1.29, 1.72);
  root.add(escapeDoorFrame);

  const escapeDoorPivot = new THREE.Group();
  escapeDoorPivot.position.set(4.5, 0, 1.64);
  const escapeDoorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.42, 0.1), pauSantoMat);
  escapeDoorLeaf.position.set(0.6, 1.21, 0);
  // Iron strap hinges & Ward III brass lock plate
  for (const hy of [0.55, 1.85]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.12), ironMat);
    strap.position.set(0.42, hy, 0);
    escapeDoorPivot.add(strap);
  }
  const wardLockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.04), gildedMat);
  wardLockPlate.position.set(1.04, 1.08, -0.06);
  const wardEmblem = new THREE.Mesh(
    new THREE.TorusGeometry(0.045, 0.01, 8, 18),
    new THREE.MeshStandardMaterial({
      color: 0xffae42,
      emissive: 0x994a12,
      emissiveIntensity: 0.75,
      metalness: 0.85,
      roughness: 0.25,
    })
  );
  wardEmblem.position.set(1.04, 1.12, -0.085);
  escapeDoorPivot.add(escapeDoorLeaf, wardLockPlate, wardEmblem);
  root.add(escapeDoorPivot);

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.ESCAPE_DOOR,
    labelKey: 'interact.escape_door',
    verb: 'door',
    maxDistance: 3.1,
    object: escapeDoorPivot,
    enabled: true,
  });

  // ==========================================================================
  // 4. Atmosphere, Viewmodel & Waypoints
  // ==========================================================================
  const dustMotes = createDustMotes(textures);
  root.add(dustMotes);

  const { group: lanternViewmodel, flameMesh: lanternFlameMesh } = createLanternViewmodel();

  const fradinhoWaypoints = {
    keyholeInside: new THREE.Vector3(0.11, 0, 4.18),
    behindDesk: new THREE.Vector3(-0.35, 0, -0.65),
    nearBookcase: new THREE.Vector3(2.85, 0, -2.5),
    hearthOffer: new THREE.Vector3(-2.65, 0, 2.2),
    gabineteCorner: new THREE.Vector3(-5.4, 0, 1.65),
  };

  return {
    root,
    colliders,
    interactables,
    secretBookcasePivot,
    secretBookcaseCollider,
    escapeDoorPivot,
    keyholePosition,
    keyholeWaxPlugMesh,
    hearthPosition,
    hearthMigasMesh: hearthBuilt.hearthMigasMesh,
    hearthWardIIIMesh: hearthBuilt.hearthWardIIIMesh,
    hearthEmberLight: hearthBuilt.hearthEmberLight,
    bibliotecaDrapes: bibWindowBuilt.drapes,
    gabineteDrapes: gabWindowBuilt.drapes,
    vitrineDoorPivot: vitrine.doorPivot,
    contador,
    armillary,
    azulejoBoard,
    lanternViewmodel,
    lanternFlameMesh,
    worldProps,
    dustMotes,
    candleFlames,
    fradinhoWaypoints,
    playerSpawn: new THREE.Vector3(0, 0, 3.45),
    playerSpawnYaw: 0,
  };
}
