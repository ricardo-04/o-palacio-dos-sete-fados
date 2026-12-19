import * as THREE from 'three';
import {
  INTERACTABLE_IDS,
  ITEM_IDS,
  type DrapesRig,
  type DynamicCollider,
  type FloorZone,
  type InteractableConfig,
  type PalaceRefs,
  type RoomBound,
} from '../types';
import type { PalaceTextures } from './ProceduralTextures';
import {
  createAdegaOpticalMirror,
  createAdegaPikeMechanism,
  createAlecrimUrn,
  createArmillarySphere,
  createAzulejoBoard,
  createBookcase,
  createBotanicalShelf,
  createCandelabra,
  createChandelier,
  createContador,
  createErardGrandPiano,
  createGrandfatherClock,
  createLanternViewmodel,
  createLibraryTable,
  createMusicStand,
  createRollingLadder,
  createSideTable,
  createSilvesWellhead,
  createSinoNiche,
  createStudyDesk,
  createSunkenOuroFalsoCluster,
  createTerrestrialGlobe,
  createTremoMirror,
  createVitrine,
  createWardPedestal,
  createWineCask,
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
  const count = 420;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    if (i < 150) {
      // Biblioteca
      positions[i * 3] = -3.6 + Math.random() * 7.2;
      positions[i * 3 + 1] = 0.4 + Math.random() * 4.2;
      positions[i * 3 + 2] = -4.6 + Math.random() * 9.0;
    } else if (i < 230) {
      // Gabinete
      positions[i * 3] = -9.5 + Math.random() * 5.2;
      positions[i * 3 + 1] = 0.4 + Math.random() * 4.0;
      positions[i * 3 + 2] = -4.8 + Math.random() * 7.0;
    } else if (i < 310) {
      // Saguão Principal
      positions[i * 3] = 4.6 + Math.random() * 9.0;
      positions[i * 3 + 1] = 0.5 + Math.random() * 4.8;
      positions[i * 3 + 2] = 2.4 + Math.random() * 8.8;
    } else if (i < 380) {
      // Salão de Baile
      positions[i * 3] = 14.8 + Math.random() * 10.6;
      positions[i * 3 + 1] = 0.5 + Math.random() * 5.2;
      positions[i * 3 + 2] = 2.4 + Math.random() * 8.8;
    } else {
      // Cisterna shimmering mist spores
      positions[i * 3] = -26.5 + Math.random() * 10.0;
      positions[i * 3 + 1] = -2.8 + Math.random() * 3.4;
      positions[i * 3 + 2] = 3.2 + Math.random() * 10.0;
    }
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

  // South wall around escape_door doorway (open passage x = 4.42..5.78, y = 0..2.52 into Saguão!)
  const escSouthWest = new THREE.Mesh(new THREE.BoxGeometry(0.42, escH, 0.2), plasterMat);
  escSouthWest.position.set(4.21, escH / 2, 1.8);
  const escSouthEast = new THREE.Mesh(new THREE.BoxGeometry(0.42, escH, 0.2), plasterMat);
  escSouthEast.position.set(5.99, escH / 2, 1.8);
  const escSouthLintel = new THREE.Mesh(new THREE.BoxGeometry(1.42, escH - 2.52, 0.2), plasterMat);
  escSouthLintel.position.set(5.1, 2.52 + (escH - 2.52) / 2, 1.8);

  // West wall cladding facing east inside passage (south of bookcase opening: z = -1.9..1.8)
  const escWestSouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, escH, 3.7), plasterMat);
  escWestSouth.position.set(4.12, escH / 2, -0.05);
  const escWestNorth = new THREE.Mesh(new THREE.BoxGeometry(0.14, escH, 0.75), plasterMat);
  escWestNorth.position.set(4.12, escH / 2, -3.85);
  root.add(
    escEastWall,
    escNorthWall,
    escSouthWest,
    escSouthEast,
    escSouthLintel,
    escWestSouth,
    escWestNorth
  );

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

  addBoxCollider(colliders, 'esc_east_wall', 6.08, 0, -4.3, 6.45, escH, 1.9);
  addBoxCollider(colliders, 'esc_north_wall', 3.9, 0, -4.45, 6.3, escH, -4.08);
  addBoxCollider(colliders, 'esc_south_west', 3.9, 0, 1.68, 4.44, escH, 2.02);
  addBoxCollider(colliders, 'esc_south_east', 5.76, 0, 1.68, 6.3, escH, 2.02);

  // Ward-III-Locked Doorway Frame (open arch: left/right jambs + header) into Saguão
  const escFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.58, 0.26), liozMat);
  escFrameL.position.set(4.42, 1.29, 1.76);
  const escFrameR = escFrameL.clone();
  escFrameR.position.x = 5.78;
  const escFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.18, 0.28), liozMat);
  escFrameTop.position.set(5.1, 2.54, 1.76);
  root.add(escFrameL, escFrameR, escFrameTop);

  const escapeDoorPivot = new THREE.Group();
  escapeDoorPivot.position.set(4.5, 0, 1.74);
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

  const escapeDoorCollider = addBoxCollider(
    colliders,
    'escape_door_blocker',
    4.42,
    0,
    1.62,
    5.78,
    2.52,
    1.95,
    true
  );

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.ESCAPE_DOOR,
    labelKey: 'interact.escape_door',
    verb: 'door',
    maxDistance: 3.1,
    object: escapeDoorPivot,
    enabled: true,
  });

  // ==========================================================================
  // 4. SAGUÃO / VESTÍBULO PRINCIPAL (10m x 10m x 5.8m)
  //    X: [+4.1, +14.1], Z: [+1.8, +11.8], Y: [0, 5.8]
  // ==========================================================================
  const sagH = 5.8;

  const marbleMat = new THREE.MeshPhysicalMaterial({
    map: textures.marbleCheckered.map,
    bumpMap: textures.marbleCheckered.bumpMap,
    bumpScale: 0.008,
    roughnessMap: textures.marbleCheckered.roughnessMap,
    roughness: 0.26,
    metalness: 0.05,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
  });

  const vaultStoneMat = new THREE.MeshStandardMaterial({
    map: textures.vaultStone.map,
    bumpMap: textures.vaultStone.bumpMap,
    bumpScale: 0.025,
    roughnessMap: textures.vaultStone.roughnessMap,
    roughness: 0.88,
    metalness: 0.04,
  });

  // Checkered black-and-white lioz marble floor & coffered gilded ceiling
  const sagFloor = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 10.2), marbleMat);
  sagFloor.rotation.x = -Math.PI / 2;
  sagFloor.position.set(9.1, 0, 6.8);
  sagFloor.receiveShadow = true;
  root.add(sagFloor);

  const sagCeiling = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 10.2), ceilingMat);
  sagCeiling.rotation.x = Math.PI / 2;
  sagCeiling.position.set(9.1, sagH, 6.8);
  root.add(sagCeiling);

  // Grand Saguão Chandelier centered above Signo-Saimão medallion
  const sagChandelier = createChandelier(candleFlames);
  sagChandelier.position.set(9.1, 4.2, 6.8);
  sagChandelier.scale.setScalar(1.22);
  root.add(sagChandelier);

  // --- Saguão North Wall (z = 1.8) ---
  // East of escape_door (x = 5.78..14.1, width = 8.32m) + upper lintel over escape_door
  const sagNorthMain = createWallSegment(8.32, sagH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  sagNorthMain.position.set(9.94, 0, 1.82);
  const sagNorthWestStrip = createWallSegment(0.36, sagH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  sagNorthWestStrip.position.set(4.26, 0, 1.82);
  const sagNorthHeader = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, sagH - 2.52, 0.2),
    makeDamaskMaterial(textures.damaskBlue, 1, 1.4)
  );
  sagNorthHeader.position.set(5.1, 2.52 + (sagH - 2.52) / 2, 1.84);
  root.add(sagNorthMain, sagNorthWestStrip, sagNorthHeader);
  addBoxCollider(colliders, 'sag_north_east', 5.76, 0, 1.65, 14.3, sagH, 2.04);

  // --- Saguão East Wall (x = 14.1) with grand 3.0m portal to Salão de Baile (z = 5.3..8.3) ---
  const sagEastNorth = createWallSegment(3.5, sagH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  sagEastNorth.rotation.y = -Math.PI / 2;
  sagEastNorth.position.set(14.1, 0, 3.55);
  const sagEastSouth = createWallSegment(3.5, sagH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  sagEastSouth.rotation.y = -Math.PI / 2;
  sagEastSouth.position.set(14.1, 0, 10.05);
  const sagEastLintel = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, sagH - 4.1, 3.1),
    makeDamaskMaterial(textures.damaskBlue, 1.5, 0.8)
  );
  sagEastLintel.position.set(14.1, 4.1 + (sagH - 4.1) / 2, 6.8);
  // Carved Neo-Manueline portal columns flanking Salão de Baile archway
  for (const pz of [5.28, 8.32]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.2, 0.28), liozMat);
    col.position.set(14.1, 2.1, pz);
    root.add(col);
  }
  const sagEastArchCrown = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 3.4), liozMat);
  sagEastArchCrown.position.set(14.1, 4.15, 6.8);
  root.add(sagEastNorth, sagEastSouth, sagEastLintel, sagEastArchCrown);
  addBoxCollider(colliders, 'sag_east_north', 13.9, 0, 1.7, 14.3, sagH, 5.3);
  addBoxCollider(colliders, 'sag_east_south', 13.9, 0, 8.3, 14.3, sagH, 11.95);

  // --- Saguão West Wall (x = 4.1) with Subsolo Cellar Gate portal at z = 6.9..9.5 ---
  const sagWestNorth = createWallSegment(5.1, sagH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  sagWestNorth.rotation.y = Math.PI / 2;
  sagWestNorth.position.set(4.1, 0, 4.35);
  const sagWestSouth = createWallSegment(2.3, sagH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  sagWestSouth.rotation.y = Math.PI / 2;
  sagWestSouth.position.set(4.1, 0, 10.65);
  const sagWestLintel = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, sagH - 3.0, 2.7),
    makeDamaskMaterial(textures.damaskBlue, 1.2, 1.2)
  );
  sagWestLintel.position.set(4.1, 3.0 + (sagH - 3.0) / 2, 8.2);
  for (const pz of [6.86, 9.54]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.1, 0.24), liozMat);
    pier.position.set(4.1, 1.55, pz);
    root.add(pier);
  }
  const sagWestArchTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 2.95), liozMat);
  sagWestArchTop.position.set(4.1, 3.08, 8.2);
  root.add(sagWestNorth, sagWestSouth, sagWestLintel, sagWestArchTop);
  addBoxCollider(colliders, 'sag_west_north', 3.9, 0, 1.7, 4.28, sagH, 6.9);
  addBoxCollider(colliders, 'sag_west_south', 3.9, 0, 9.5, 4.28, sagH, 11.95);

  // Wrought-Iron Subsolo Cellar Gate (SAGUAO_ADEGA_DOOR) at x = 4.1, z = 6.9..9.5
  const saguaoAdegaDoorPivot = new THREE.Group();
  saguaoAdegaDoorPivot.position.set(4.06, 0, 6.95);
  const gateW = 2.48;
  const gateH = 2.92;
  const gateTopBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, gateW), ironMat);
  gateTopBar.position.set(0, gateH - 0.05, gateW / 2);
  const gateMidBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, gateW), ironMat);
  gateMidBar.position.set(0, 1.32, gateW / 2);
  const gateBotBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, gateW), ironMat);
  gateBotBar.position.set(0, 0.08, gateW / 2);
  saguaoAdegaDoorPivot.add(gateTopBar, gateMidBar, gateBotBar);
  for (let b = 0; b <= 10; b++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, gateH - 0.1, 8), ironMat);
    bar.position.set(0, gateH / 2, 0.08 + (b / 10) * (gateW - 0.16));
    saguaoAdegaDoorPivot.add(bar);
  }
  const adegaLockBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.18), gildedMat);
  adegaLockBox.position.set(0.03, 1.24, gateW - 0.22);
  saguaoAdegaDoorPivot.add(adegaLockBox);
  root.add(saguaoAdegaDoorPivot);

  const saguaoAdegaDoorCollider = addBoxCollider(
    colliders,
    'saguao_adega_door_blocker',
    3.88,
    0,
    6.9,
    4.32,
    3.0,
    9.5,
    true
  );

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.SAGUAO_ADEGA_DOOR,
    labelKey: 'interact.saguao_adega_door',
    verb: 'door',
    maxDistance: 3.3,
    object: saguaoAdegaDoorPivot,
    enabled: true,
  });

  // --- Saguão South Wall (z = 11.8) with Grand Portão Nobre (x = 7.4..10.8) ---
  const sagSouthWest = createWallSegment(3.3, sagH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  sagSouthWest.rotation.y = Math.PI;
  sagSouthWest.position.set(5.75, 0, 11.8);
  const sagSouthEast = createWallSegment(3.3, sagH, dadoH, textures, textures.damaskBlue, liozMat, gildedMat);
  sagSouthEast.rotation.y = Math.PI;
  sagSouthEast.position.set(12.45, 0, 11.8);
  const sagSouthLintel = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, sagH - 4.15, 0.34),
    makeDamaskMaterial(textures.damaskBlue, 1.6, 0.8)
  );
  sagSouthLintel.position.set(9.1, 4.15 + (sagH - 4.15) / 2, 11.8);
  for (const px of [7.35, 10.85]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.25, 0.44), liozMat);
    pier.position.set(px, 2.125, 11.8);
    root.add(pier);
  }
  const portaoArchTop = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.38, 0.48), liozMat);
  portaoArchTop.position.set(9.1, 4.22, 11.8);
  root.add(sagSouthWest, sagSouthEast, sagSouthLintel, portaoArchTop);
  addBoxCollider(colliders, 'sag_south_west', 3.9, 0, 11.62, 7.38, sagH, 12.1);
  addBoxCollider(colliders, 'sag_south_east', 10.82, 0, 11.62, 14.3, sagH, 12.1);

  // Dawn-lit courtyard backdrop beyond Portão Nobre (visible as golden dawn when mist shatters!)
  const dawnBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 5.0),
    new THREE.MeshBasicMaterial({ color: 0xf7c982, side: THREE.DoubleSide })
  );
  dawnBackdrop.position.set(9.1, 2.3, 13.6);
  const dawnFloor = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.2), liozMat);
  dawnFloor.rotation.x = -Math.PI / 2;
  dawnFloor.position.set(9.1, -0.01, 12.7);
  root.add(dawnBackdrop, dawnFloor);

  // Wrought-Iron Double Gates: Portão Nobre
  const buildPortaoLeaf = (width: number, dir: 1 | -1): THREE.Group => {
    const leaf = new THREE.Group();
    const h = 4.02;
    const topB = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, 0.1), ironMat);
    topB.position.set((dir * width) / 2, h - 0.07, 0);
    const midB = new THREE.Mesh(new THREE.BoxGeometry(width, 0.12, 0.1), ironMat);
    midB.position.set((dir * width) / 2, 1.85, 0);
    const botB = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16, 0.1), ironMat);
    botB.position.set((dir * width) / 2, 0.08, 0);
    leaf.add(topB, midB, botB);
    for (let i = 0; i <= 7; i++) {
      const bx = dir * (0.08 + (i / 7) * (width - 0.16));
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, h - 0.1, 8), ironMat);
      bar.position.set(bx, h / 2, 0);
      const spear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.18, 6), gildedMat);
      spear.position.set(bx, h + 0.06, 0);
      leaf.add(bar, spear);
    }
    // Gilded royal monogram scroll
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 10, 24), gildedMat);
    crest.position.set(dir * (width * 0.55), 2.55, 0);
    leaf.add(crest);
    return leaf;
  };

  const saguaoPortaoLeftPivot = new THREE.Group();
  saguaoPortaoLeftPivot.position.set(7.42, 0, 11.74);
  saguaoPortaoLeftPivot.add(buildPortaoLeaf(1.66, 1));

  const saguaoPortaoRightPivot = new THREE.Group();
  saguaoPortaoRightPivot.position.set(10.78, 0, 11.74);
  saguaoPortaoRightPivot.add(buildPortaoLeaf(1.66, -1));

  const portaoInteractGroup = new THREE.Group();
  portaoInteractGroup.add(saguaoPortaoLeftPivot, saguaoPortaoRightPivot);
  root.add(portaoInteractGroup);

  const saguaoPortaoCollider = addBoxCollider(
    colliders,
    'saguao_portao_blocker',
    7.35,
    0,
    11.45,
    10.85,
    4.2,
    12.15,
    true
  );

  // Shimmering Blue-White Solstice Mist Barrier across Portão Nobre
  const saguaoMistBarrier = new THREE.Mesh(
    new THREE.PlaneGeometry(3.46, 4.06),
    new THREE.MeshBasicMaterial({
      color: 0x8cc6ff,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  saguaoMistBarrier.position.set(9.1, 2.04, 11.58);
  root.add(saguaoMistBarrier);

  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.SAGUAO_PORTAO_NOBRE,
    labelKey: 'interact.saguao_portao_nobre',
    verb: 'door',
    maxDistance: 3.8,
    object: portaoInteractGroup,
    enabled: true,
  });

  // --- Fractured Signo-Saimão Floor Medallion + Dawn Beam + 3 Ward Pedestals ---
  const saguaoSignoMedallion = new THREE.Mesh(
    new THREE.CircleGeometry(2.08, 48),
    new THREE.MeshStandardMaterial({
      map: textures.signoMedallion,
      emissive: 0xc49538,
      emissiveMap: textures.signoMedallion,
      emissiveIntensity: 0.42,
      roughness: 0.34,
      metalness: 0.32,
      transparent: true,
    })
  );
  saguaoSignoMedallion.rotation.x = -Math.PI / 2;
  saguaoSignoMedallion.position.set(9.1, 0.015, 6.8);
  root.add(saguaoSignoMedallion);

  const saguaoDawnBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.85, 5.8, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffdf88,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  saguaoDawnBeam.position.set(9.1, 2.9, 6.8);
  saguaoDawnBeam.visible = false;
  root.add(saguaoDawnBeam);

  // 3 Ward Pedestals arranged around Signo-Saimão (I: NW, II: NE, III: South)
  const ped1 = createWardPedestal(1, textures, interactables);
  ped1.group.position.set(7.24, 0, 5.72);
  const ped2 = createWardPedestal(2, textures, interactables);
  ped2.group.position.set(10.96, 0, 5.72);
  const ped3 = createWardPedestal(3, textures, interactables);
  ped3.group.position.set(9.1, 0, 8.95);
  root.add(ped1.group, ped2.group, ped3.group);
  addBoxCollider(colliders, 'sag_ped_1', 6.88, 0, 5.36, 7.6, 1.3, 6.08);
  addBoxCollider(colliders, 'sag_ped_2', 10.6, 0, 5.36, 11.32, 1.3, 6.08);
  addBoxCollider(colliders, 'sag_ped_3', 8.74, 0, 8.59, 9.46, 1.3, 9.31);

  const saguaoWardSockets: [THREE.Object3D, THREE.Object3D, THREE.Object3D] = [
    ped1.socketedMesh,
    ped2.socketedMesh,
    ped3.socketedMesh,
  ];

  // --- Sino de São Jorge Vestry Niche & Relógio de Caixa Alta along North Wall ---
  const sinoNiche = createSinoNiche(textures, interactables, worldProps);
  sinoNiche.group.position.set(7.35, 0, 2.26);
  root.add(sinoNiche.group);
  addBoxCollider(colliders, 'sag_sino_niche', 6.84, 0, 1.88, 7.86, 2.25, 2.58);

  const relogio = createGrandfatherClock(textures, interactables);
  relogio.group.position.set(10.85, 0, 2.28);
  root.add(relogio.group);
  addBoxCollider(colliders, 'sag_relogio', 10.38, 0, 1.88, 11.32, 3.05, 2.62);

  // Flanking Saguão candelabras on North-East corner pedestal
  const sagCandleL = createCandelabra(candleFlames, 3);
  sagCandleL.position.set(5.45, 0.02, 10.95);
  const sagCandleR = createCandelabra(candleFlames, 3);
  sagCandleR.position.set(12.75, 0.02, 10.95);
  root.add(sagCandleL, sagCandleR);

  // ==========================================================================
  // 5. SALÃO DE BAILE / SALA DOS ESPELHOS (12m x 10m x 6.4m)
  //    X: [+14.1, +26.1], Z: [+1.8, +11.8], Y: [0, 6.4]
  // ==========================================================================
  const salH = 6.4;

  const salFloor = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 10.2), parquetMat);
  salFloor.rotation.x = -Math.PI / 2;
  salFloor.position.set(20.1, 0, 6.8);
  salFloor.receiveShadow = true;
  root.add(salFloor);

  const salCeiling = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 10.2), ceilingMat);
  salCeiling.rotation.x = Math.PI / 2;
  salCeiling.position.set(20.1, salH, 6.8);
  root.add(salCeiling);

  // Twin Ballroom Crystal Chandeliers
  const salChand1 = createChandelier(candleFlames);
  salChand1.position.set(17.6, 4.75, 6.8);
  salChand1.scale.setScalar(1.26);
  const salChand2 = createChandelier(candleFlames);
  salChand2.position.set(22.6, 4.75, 6.8);
  salChand2.scale.setScalar(1.26);
  root.add(salChand1, salChand2);

  // --- Salão North Wall (z = 1.8) with Central Moonlit Window & 2 Flanking Tremó Mirrors ---
  const salNorthL = createWallSegment(5.05, salH, dadoH, textures, textures.damaskCrimson, liozMat, gildedMat);
  salNorthL.position.set(16.625, 0, 1.8);
  const salNorthR = createWallSegment(5.05, salH, dadoH, textures, textures.damaskCrimson, liozMat, gildedMat);
  salNorthR.position.set(23.575, 0, 1.8);
  const salWinDado = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, dadoH, 0.16),
    makeAzulejoDadoMaterial(textures, 1.4, 1)
  );
  salWinDado.position.set(20.1, dadoH / 2, 1.8);
  const salWinTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, salH - 4.35, 0.16),
    makeDamaskMaterial(textures.damaskCrimson, 1, 0.8)
  );
  salWinTop.position.set(20.1, 4.35 + (salH - 4.35) / 2, 1.8);
  root.add(salNorthL, salNorthR, salWinDado, salWinTop);

  const salWindowBuilt = createMoonlitWindowAndDrapes(
    INTERACTABLE_IDS.SALAO_WINDOW_DRAPES,
    'interact.salao_window_drapes',
    interactables,
    liozMat,
    gildedMat
  );
  salWindowBuilt.group.position.set(20.1, 0, 1.84);
  root.add(salWindowBuilt.group);
  addBoxCollider(colliders, 'sal_north_wall', 14.0, 0, 1.55, 26.3, salH, 1.96);

  // 2 Tall Gilded Tremó Mirrors with Pullable Velvet Mirror-Drapes
  const mirror1 = createTremoMirror(1, textures, interactables);
  mirror1.group.position.set(16.8, 0, 1.94);
  const mirror2 = createTremoMirror(2, textures, interactables);
  mirror2.group.position.set(23.4, 0, 1.94);
  root.add(mirror1.group, mirror2.group);
  addBoxCollider(colliders, 'sal_mirror_1_col', 15.88, 0, 1.9, 17.72, 1.2, 2.42);
  addBoxCollider(colliders, 'sal_mirror_2_col', 22.48, 0, 1.9, 24.32, 1.2, 2.42);

  // --- Salão South, East & West Interior Walls ---
  const salSouthWall = createWallSegment(12.0, salH, dadoH, textures, textures.damaskCrimson, liozMat, gildedMat);
  salSouthWall.rotation.y = Math.PI;
  salSouthWall.position.set(20.1, 0, 11.8);
  const salEastWall = createWallSegment(10.0, salH, dadoH, textures, textures.damaskCrimson, liozMat, gildedMat);
  salEastWall.rotation.y = -Math.PI / 2;
  salEastWall.position.set(26.1, 0, 6.8);
  const salWestNorth = createWallSegment(3.5, salH, dadoH, textures, textures.damaskCrimson, liozMat, gildedMat);
  salWestNorth.rotation.y = Math.PI / 2;
  salWestNorth.position.set(14.22, 0, 3.55);
  const salWestSouth = createWallSegment(3.5, salH, dadoH, textures, textures.damaskCrimson, liozMat, gildedMat);
  salWestSouth.rotation.y = Math.PI / 2;
  salWestSouth.position.set(14.22, 0, 10.05);
  root.add(salSouthWall, salEastWall, salWestNorth, salWestSouth);

  addBoxCollider(colliders, 'sal_south_wall', 14.0, 0, 11.65, 26.3, salH, 12.1);
  addBoxCollider(colliders, 'sal_east_wall', 25.95, 0, 1.7, 26.4, salH, 11.95);

  // Decorative gilded ballroom pilasters along South & East walls
  for (const px of [16.8, 20.1, 23.4]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.32, salH - 0.3, 0.22), gildedMat);
    pil.position.set(px, (salH - 0.3) / 2, 11.68);
    root.add(pil);
  }

  // --- Erard Grand Piano (East End, keyboard facing West toward Saguão portal) ---
  const piano = createErardGrandPiano(textures, interactables, worldProps);
  piano.group.position.set(23.1, 0, 6.8);
  piano.group.rotation.y = -Math.PI / 2;
  root.add(piano.group);
  // Keep collider strictly behind the keyboard edge (x >= 22.15) so player walks right up to the 5 keys!
  addBoxCollider(colliders, 'sal_piano', 22.18, 0, 5.75, 24.72, 1.5, 7.85);

  // --- Ornate Music Stand + Partitura de Modinha right beside the Piano ---
  const musicStand = createMusicStand(textures);
  musicStand.position.set(21.1, 0, 4.95);
  musicStand.rotation.y = -0.45;
  root.add(musicStand);
  addBoxCollider(colliders, 'sal_music_stand', 20.82, 0, 4.68, 21.38, 1.1, 5.22);

  const partituraProp = createWorldPropMesh(ITEM_IDS.PARTITURA_MODINHA, textures);
  partituraProp.position.set(21.08, 1.16, 4.98);
  partituraProp.rotation.y = -0.45;
  partituraProp.rotation.x = -0.42;
  root.add(partituraProp);
  worldProps.set(INTERACTABLE_IDS.PROP_PARTITURA_MODINHA, partituraProp);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_PARTITURA_MODINHA,
    labelKey: 'item.partitura_modinha.name',
    verb: 'pickup',
    maxDistance: 3.1,
    object: partituraProp,
    enabled: true,
  });

  // --- Botanical Alecrim Urn along South Ballroom Wall ---
  const alecrimUrn = createAlecrimUrn(textures);
  alecrimUrn.position.set(18.6, 0, 11.05);
  root.add(alecrimUrn);
  addBoxCollider(colliders, 'sal_alecrim_urn', 18.22, 0, 10.68, 18.98, 1.2, 11.42);

  const alecrimProp = createWorldPropMesh(ITEM_IDS.ALECRIM, textures);
  alecrimProp.scale.setScalar(1.35);
  alecrimProp.position.set(18.6, 1.34, 11.05);
  root.add(alecrimProp);
  worldProps.set(INTERACTABLE_IDS.PROP_ALECRIM, alecrimProp);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_ALECRIM,
    labelKey: 'item.alecrim.name',
    verb: 'pickup',
    maxDistance: 3.2,
    object: alecrimProp,
    enabled: true,
  });

  // ==========================================================================
  // 6. ESCADA DO SUBSOLO & SUBSOLO — ADEGA ABOBADADA
  //    Stairs: X: [-1.9, +4.1], Z: [+6.9, +9.5], Y descends 0.0 -> -3.0
  //    Adega:  X: [-15.9, -1.9], Z: [+5.2, +11.2], Y: [-3.0, +0.8]
  // ==========================================================================
  // Descending Stone Stairway (16 carved steps; smooth FloorZone handles elevation!)
  const stairSteps = 16;
  const stairRunX = 6.0;
  const stairDropY = 3.0;
  for (let s = 0; s < stairSteps; s++) {
    const t = (s + 0.5) / stairSteps;
    const sx = 4.1 - t * stairRunX;
    const sy = -t * stairDropY;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(stairRunX / stairSteps + 0.06, 0.24, 2.66),
      liozMat
    );
    step.position.set(sx, sy - 0.12, 8.2);
    step.receiveShadow = true;
    root.add(step);
  }
  // Sloped stair walls & vaulted ceiling enclosure
  const stairNorthWall = new THREE.Mesh(new THREE.BoxGeometry(6.3, 6.2, 0.24), vaultStoneMat);
  stairNorthWall.position.set(1.1, 0.1, 6.84);
  const stairSouthWall = stairNorthWall.clone();
  stairSouthWall.position.z = 9.56;
  const stairCeilingSlope = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.28, 2.9), vaultStoneMat);
  stairCeilingSlope.position.set(1.1, 1.85, 8.2);
  stairCeilingSlope.rotation.z = Math.atan2(stairDropY, stairRunX);
  root.add(stairNorthWall, stairSouthWall, stairCeilingSlope);

  // Wrought-iron handrail along south stair wall
  const stairRail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 6.7, 8), ironMat);
  stairRail.rotation.z = Math.PI / 2 + Math.atan2(stairDropY, stairRunX);
  stairRail.position.set(1.1, -0.52, 9.32);
  root.add(stairRail);

  addBoxCollider(colliders, 'subsolo_stair_north', -1.95, -3.5, 6.62, 4.15, 3.4, 6.92);
  addBoxCollider(colliders, 'subsolo_stair_south', -1.95, -3.5, 9.48, 4.15, 3.4, 9.78);

  // --- Adega Abobadada Barrel-Vaulted Cellar (floor Y = -3.0) ---
  const adegaY = -3.0;
  const adegaFloor = new THREE.Mesh(new THREE.PlaneGeometry(14.2, 6.2), vaultStoneMat);
  adegaFloor.rotation.x = -Math.PI / 2;
  adegaFloor.position.set(-8.9, adegaY, 8.2);
  adegaFloor.receiveShadow = true;
  root.add(adegaFloor);

  // Barrel-vaulted stone ceiling cylinder (curved vault spanning Z = 5.2..11.2!)
  const adegaVaultMat = vaultStoneMat.clone();
  adegaVaultMat.side = THREE.BackSide;
  const adegaVault = new THREE.Mesh(
    new THREE.CylinderGeometry(3.08, 3.08, 14.2, 20, 1, true, 0, Math.PI),
    adegaVaultMat
  );
  adegaVault.rotation.z = Math.PI / 2;
  adegaVault.rotation.y = Math.PI / 2;
  adegaVault.position.set(-8.9, adegaY + 1.55, 8.2);
  root.add(adegaVault);

  // Transverse stone vault ribs every 2.8m along Adega
  for (let rx = -14.5; rx <= -3.3; rx += 2.8) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(2.96, 0.14, 8, 24, Math.PI),
      liozMat
    );
    rib.rotation.y = Math.PI / 2;
    rib.position.set(rx, adegaY + 1.55, 8.2);
    root.add(rib);
  }

  // Adega North & South vertical lower stone walls (y = -3.0..-1.1)
  const adegaNorthWall = new THREE.Mesh(new THREE.BoxGeometry(14.2, 3.2, 0.24), vaultStoneMat);
  adegaNorthWall.position.set(-8.9, adegaY + 1.6, 5.16);
  const adegaSouthWall = adegaNorthWall.clone();
  adegaSouthWall.position.z = 11.24;
  root.add(adegaNorthWall, adegaSouthWall);
  addBoxCollider(colliders, 'adega_north_wall', -16.1, adegaY, 4.95, -1.8, adegaY + 4.2, 5.26);
  addBoxCollider(colliders, 'adega_south_wall', -16.1, adegaY, 11.14, -1.8, adegaY + 4.2, 11.45);

  // Adega East End Wall (x = -1.9) flanking Stairway Portal (z = 6.9..9.5)
  const adegaEastN = new THREE.Mesh(new THREE.BoxGeometry(0.26, 4.4, 1.8), vaultStoneMat);
  adegaEastN.position.set(-1.9, adegaY + 2.2, 6.02);
  const adegaEastS = adegaEastN.clone();
  adegaEastS.position.z = 10.38;
  const adegaEastTop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.8, 2.7), vaultStoneMat);
  adegaEastTop.position.set(-1.9, adegaY + 3.85, 8.2);
  root.add(adegaEastN, adegaEastS, adegaEastTop);
  addBoxCollider(colliders, 'adega_east_north', -2.12, adegaY, 5.0, -1.78, adegaY + 4.2, 6.92);
  addBoxCollider(colliders, 'adega_east_south', -2.12, adegaY, 9.48, -1.78, adegaY + 4.2, 11.4);

  // Adega West End Wall (x = -15.9) with Moorish Stone Archway into Cisterna (z = 6.9..9.5)
  const adegaWestN = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.6, 1.8), vaultStoneMat);
  adegaWestN.position.set(-15.9, adegaY + 2.3, 6.02);
  const adegaWestS = adegaWestN.clone();
  adegaWestS.position.z = 10.38;
  const adegaWestTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.9, 2.7), vaultStoneMat);
  adegaWestTop.position.set(-15.9, adegaY + 3.9, 8.2);
  for (const pz of [6.88, 9.52]) {
    const archPier = new THREE.Mesh(new THREE.BoxGeometry(0.46, 3.05, 0.28), liozMat);
    archPier.position.set(-15.9, adegaY + 1.52, pz);
    root.add(archPier);
  }
  const cisArchCrown = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 3.0), liozMat);
  cisArchCrown.position.set(-15.9, adegaY + 3.02, 8.2);
  root.add(adegaWestN, adegaWestS, adegaWestTop, cisArchCrown);
  addBoxCollider(colliders, 'adega_west_north', -16.12, adegaY, 5.0, -15.72, adegaY + 4.2, 6.92);
  addBoxCollider(colliders, 'adega_west_south', -16.12, adegaY, 9.48, -15.72, adegaY + 4.2, 11.4);

  // Oak Wine Pipas (Casks) Forming Stealth Alcoves along North & South Vault Sides
  const caskPlacements: Array<{ x: number; z: number; id: string }> = [
    { x: -4.2, z: 6.05, id: 'adega_cask_n1' },
    { x: -11.1, z: 6.05, id: 'adega_cask_n2' },
    { x: -4.2, z: 10.35, id: 'adega_cask_s1' },
    { x: -12.2, z: 10.35, id: 'adega_cask_s2' },
    { x: -14.1, z: 10.35, id: 'adega_cask_s3' },
  ];
  for (const cp of caskPlacements) {
    const cask = createWineCask(textures);
    cask.position.set(cp.x, adegaY, cp.z);
    root.add(cask);
    addBoxCollider(colliders, cp.id, cp.x - 0.56, adegaY, cp.z - 0.65, cp.x + 0.56, adegaY + 1.25, cp.z + 0.65);
  }

  // Foundation Banish Grate in North-West Corner of Adega (-14.2, -3.0, 6.1)
  const banishGrate = new THREE.Group();
  banishGrate.position.set(-14.2, adegaY + 0.02, 6.1);
  const grateFrame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.2), ironMat);
  const grateHole = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 1.02),
    new THREE.MeshBasicMaterial({ color: 0x05070a })
  );
  grateHole.rotation.x = -Math.PI / 2;
  grateHole.position.y = 0.045;
  banishGrate.add(grateFrame, grateHole);
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 1.15), ironMat);
    bar.position.set(i * 0.18, 0.05, 0);
    banishGrate.add(bar);
  }
  root.add(banishGrate);

  // Rito de Monção: Gilded Optical Mirror (North-East Alcove at (-6.8, -3.0, 6.05))
  const opticalMirror = createAdegaOpticalMirror(textures, interactables);
  opticalMirror.group.position.set(-6.8, adegaY, 6.05);
  // Step 0 initial angle = +Math.PI/4; Step 2 (aligned toward (-9.0, 8.2)) = -Math.PI/4!
  opticalMirror.mirrorPivot.rotation.y = Math.PI / 4;
  root.add(opticalMirror.group);
  addBoxCollider(colliders, 'adega_optical_mirror_col', -7.22, adegaY, 5.65, -6.38, adegaY + 1.8, 6.45);

  // Rito de Monção: Spring-Loaded Lança de São Jorge + Lever (South Alcove at (-9.0, -3.0, 10.35))
  const pikeMech = createAdegaPikeMechanism(textures, interactables);
  pikeMech.group.position.set(-9.0, adegaY, 10.35);
  root.add(pikeMech.group);
  addBoxCollider(colliders, 'adega_pike_frame', -9.62, adegaY, 9.76, -8.38, adegaY + 1.4, 10.95);
  addBoxCollider(colliders, 'adega_pike_lever_stand', -8.25, adegaY, 10.05, -7.85, adegaY + 1.1, 10.45);

  // Ward I: O Brinco da Coca (initially hidden in pike lane; revealed when pike severs Coca's earring!)
  const adegaWardIMesh = createWorldPropMesh(ITEM_IDS.WARD_I, textures);
  adegaWardIMesh.position.set(-9.0, adegaY + 0.16, 8.55);
  adegaWardIMesh.rotation.x = Math.PI / 2;
  adegaWardIMesh.visible = false;
  const wardIHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.45, 0.45),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  adegaWardIMesh.add(wardIHit);
  root.add(adegaWardIMesh);
  worldProps.set(INTERACTABLE_IDS.PROP_WARD_I, adegaWardIMesh);
  registerInteractable(interactables, {
    id: INTERACTABLE_IDS.PROP_WARD_I,
    labelKey: 'item.ward_i.name',
    verb: 'pickup',
    maxDistance: 3.2,
    object: adegaWardIMesh,
    enabled: false,
  });

  // Warm Adega iron wall sconces (visual flames; point lights managed in LightingManager)
  for (const sx of [-4.8, -9.0, -13.4]) {
    for (const [sz, dir] of [
      [5.32, 1],
      [11.08, -1],
    ] as const) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.16), ironMat);
      bracket.position.set(sx, adegaY + 1.9, sz);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.025, 0.08, 8),
        new THREE.MeshBasicMaterial({ color: 0xffbe5c })
      );
      flame.position.set(sx, adegaY + 2.08, sz + dir * 0.1);
      candleFlames.push(flame);
      root.add(bracket, flame);
    }
  }

  // ==========================================================================
  // 7. SUBSOLO — CISTERNA SUBTERRÂNEA (12m x 12m x 5.2m Flooded Arcade)
  //    X: [-27.9, -15.9], Z: [+2.2, +14.2], Catwalk Y = -3.0, Water Y = -3.28
  // ==========================================================================
  const cisCenterX = -21.9;
  const cisCenterZ = 8.2;
  const cisWaterInitialY = -3.28;
  const cisCeilingY = 1.65;

  // Deep submerged stone basin floor (visible when Zuleica drains water!)
  const cisBasinFloor = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 12.2), vaultStoneMat);
  cisBasinFloor.rotation.x = -Math.PI / 2;
  cisBasinFloor.position.set(cisCenterX, -3.68, cisCenterZ);
  root.add(cisBasinFloor);

  // Shimmering Reflective Emerald-Gold Cisterna Water Plane
  const cisWaterTex = textures.cisternaWater.clone();
  cisWaterTex.wrapS = THREE.RepeatWrapping;
  cisWaterTex.wrapT = THREE.RepeatWrapping;
  cisWaterTex.repeat.set(4, 4);
  cisWaterTex.needsUpdate = true;
  const cisternaWaterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(12.1, 12.1),
    new THREE.MeshPhysicalMaterial({
      map: cisWaterTex,
      color: 0x3ec4a2,
      emissive: 0x0d4f40,
      emissiveIntensity: 0.55,
      roughness: 0.08,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.88,
    })
  );
  cisternaWaterMesh.rotation.x = -Math.PI / 2;
  cisternaWaterMesh.position.set(cisCenterX, cisWaterInitialY, cisCenterZ);
  root.add(cisternaWaterMesh);

  // Vaulted Cisterna Ceiling & Outer Perimeter Walls
  const cisCeiling = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 12.2), vaultStoneMat);
  cisCeiling.rotation.x = Math.PI / 2;
  cisCeiling.position.set(cisCenterX, cisCeilingY, cisCenterZ);
  const cisWestWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.6, 12.2), vaultStoneMat);
  cisWestWall.position.set(-27.9, -1.0, cisCenterZ);
  const cisNorthWall = new THREE.Mesh(new THREE.BoxGeometry(12.2, 5.6, 0.28), vaultStoneMat);
  cisNorthWall.position.set(cisCenterX, -1.0, 2.2);
  const cisSouthWall = cisNorthWall.clone();
  cisSouthWall.position.z = 14.2;
  // East walls north & south of Adega archway (z = 2.2..6.9 and z = 9.5..14.2)
  const cisEastN = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.6, 4.75), vaultStoneMat);
  cisEastN.position.set(-15.9, -1.0, 4.55);
  const cisEastS = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.6, 4.75), vaultStoneMat);
  cisEastS.position.set(-15.9, -1.0, 11.85);
  root.add(cisCeiling, cisWestWall, cisNorthWall, cisSouthWall, cisEastN, cisEastS);

  // Flooded Lioz Stone Arcade Columns rising out of the Cisterna waters (perimeter colonnade)
  const arcadeCols: [number, number][] = [
    [-18.6, 4.6],
    [-18.6, 11.8],
    [-25.2, 4.6],
    [-25.2, 11.8],
    [-25.2, 8.2],
  ];
  for (const [cx, cz] of arcadeCols) {
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.9, 0.72), liozMat);
    colBase.position.set(cx, -3.25, cz);
    const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 4.6, 12), liozMat);
    colShaft.position.set(cx, -0.65, cz);
    const colCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.76), liozMat);
    colCap.position.set(cx, 1.5, cz);
    root.add(colBase, colShaft, colCap);
  }
  // Overhead stone arcade tie-beams spanning the colonnade
  for (const bz of [4.6, 11.8]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.44, 0.42), liozMat);
    beam.position.set(cisCenterX, 1.45, bz);
    root.add(beam);
  }

  // Walkable Lioz Stone Catwalk from Adega Archway (-15.9) -> Central Wellhead Island (-23.6..-19.8)
  const catwalkEntry = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.7, 2.68), liozMat);
  catwalkEntry.position.set(-17.9, -3.35, 8.2);
  catwalkEntry.receiveShadow = true;
  const wellIsland = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.7, 3.9), liozMat);
  wellIsland.position.set(-21.75, -3.35, 8.2);
  wellIsland.receiveShadow = true;
  // North stone spur overlooking the sunken Ouro Falso decoy cluster
  const ouroSpur = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.68, 1.55), liozMat);
  ouroSpur.position.set(-21.8, -3.36, 5.55);
  ouroSpur.receiveShadow = true;
  root.add(catwalkEntry, wellIsland, ouroSpur);

  // Invisible Water-Edge Guard Colliders around Catwalk, Well Island & North Spur (prevents walking into deep basin!)
  addBoxCollider(colliders, 'cis_guard_entry_n', -19.8, -3.6, 4.0, -15.9, 0.5, 6.86);
  addBoxCollider(colliders, 'cis_guard_entry_s', -19.8, -3.6, 9.54, -15.9, 0.5, 12.5);
  addBoxCollider(colliders, 'cis_guard_island_w', -24.8, -3.6, 4.0, -23.72, 0.5, 12.5);
  addBoxCollider(colliders, 'cis_guard_island_s', -24.2, -3.6, 10.16, -19.6, 0.5, 12.5);
  addBoxCollider(colliders, 'cis_guard_spur_e', -20.48, -3.6, 4.0, -19.7, 0.5, 6.26);
  addBoxCollider(colliders, 'cis_guard_spur_w', -23.8, -3.6, 4.0, -23.12, 0.5, 6.26);
  addBoxCollider(colliders, 'cis_guard_spur_n', -23.8, -3.6, 4.1, -19.7, 0.5, 4.82);

  // Silves Moorish Carved Wellhead & Marble Offering Lip at (-22.2, -3.0, 8.2)
  const wellhead = createSilvesWellhead(textures, interactables, worldProps);
  wellhead.group.position.set(-22.2, adegaY, 8.2);
  root.add(wellhead.group);
  addBoxCollider(colliders, 'cis_wellhead', -23.16, adegaY, 7.24, -21.24, adegaY + 2.4, 9.16);

  // Gleaming Sunken Ouro Falso Decoy Coins just north of the spur at (-21.8, -3.28, 4.35)
  const sunkenOuro = createSunkenOuroFalsoCluster(interactables);
  sunkenOuro.position.set(-21.8, cisWaterInitialY - 0.03, 4.35);
  root.add(sunkenOuro);

  // ==========================================================================
  // 8. FloorZones, RoomBounds, Atmosphere, Viewmodel & Entity Anchors
  // ==========================================================================
  const floorZones: FloorZone[] = [
    {
      id: 'zone_biblioteca',
      minX: -4.1,
      maxX: 4.1,
      minZ: -5.1,
      maxZ: 5.1,
      yStart: 0,
      yEnd: 0,
      axis: 'flat',
      surface: 'parquet',
      priority: 0,
    },
    {
      id: 'zone_gabinete',
      minX: -10.1,
      maxX: -3.9,
      minZ: -5.3,
      maxZ: 2.9,
      yStart: 0,
      yEnd: 0,
      axis: 'flat',
      surface: 'parquet',
      priority: 0,
    },
    {
      id: 'zone_escada_servico',
      minX: 3.9,
      maxX: 6.3,
      minZ: -4.3,
      maxZ: 1.9,
      yStart: 0,
      yEnd: 0,
      axis: 'flat',
      surface: 'stone',
      priority: 1,
    },
    {
      id: 'zone_saguao',
      minX: 4.0,
      maxX: 14.2,
      minZ: 1.7,
      maxZ: 12.6,
      yStart: 0,
      yEnd: 0,
      axis: 'flat',
      surface: 'marble',
      priority: 1,
    },
    {
      id: 'zone_salao_baile',
      minX: 14.0,
      maxX: 26.2,
      minZ: 1.7,
      maxZ: 11.9,
      yStart: 0,
      yEnd: 0,
      axis: 'flat',
      surface: 'parquet',
      priority: 1,
    },
    {
      id: 'zone_escada_subsolo',
      minX: -1.9,
      maxX: 4.1,
      minZ: 6.8,
      maxZ: 9.6,
      yStart: -3.0,
      yEnd: 0.0,
      axis: 'x',
      surface: 'stone',
      priority: 3,
    },
    {
      id: 'zone_adega',
      minX: -16.0,
      maxX: -1.85,
      minZ: 5.1,
      maxZ: 11.3,
      yStart: -3.0,
      yEnd: -3.0,
      axis: 'flat',
      surface: 'stone',
      priority: 1,
    },
    {
      id: 'zone_cisterna_catwalk',
      minX: -24.0,
      maxX: -15.8,
      minZ: 4.6,
      maxZ: 10.4,
      yStart: -3.0,
      yEnd: -3.0,
      axis: 'flat',
      surface: 'stone',
      priority: 1,
    },
    {
      id: 'zone_cisterna_wet_spur',
      minX: -23.3,
      maxX: -20.3,
      minZ: 4.6,
      maxZ: 6.3,
      yStart: -3.0,
      yEnd: -3.0,
      axis: 'flat',
      surface: 'water',
      priority: 2,
    },
  ];

  const roomBounds: RoomBound[] = [
    { room: 'gabinete', minX: -10.2, maxX: -4.0, minY: -0.6, maxY: 5.0, minZ: -5.3, maxZ: 2.9 },
    { room: 'biblioteca', minX: -4.0, maxX: 4.0, minY: -0.6, maxY: 5.4, minZ: -5.1, maxZ: 5.1 },
    { room: 'escada_servico', minX: 4.0, maxX: 6.3, minY: -0.6, maxY: 4.0, minZ: -4.3, maxZ: 1.8 },
    { room: 'saguao', minX: 4.0, maxX: 14.1, minY: -0.6, maxY: 6.0, minZ: 1.8, maxZ: 12.8 },
    { room: 'salao_baile', minX: 14.1, maxX: 26.3, minY: -0.6, maxY: 6.6, minZ: 1.7, maxZ: 11.9 },
    { room: 'adega', minX: -15.9, maxX: 4.0, minY: -3.8, maxY: 2.0, minZ: 5.1, maxZ: 11.3 },
    { room: 'cisterna', minX: -28.2, maxX: -15.9, minY: -4.0, maxY: 2.2, minZ: 2.0, maxZ: 14.4 },
  ];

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

  const entityAnchors = {
    cocaPatrolStart: new THREE.Vector3(-4.6, adegaY, 8.2),
    cocaPatrolEnd: new THREE.Vector3(-13.6, adegaY, 8.2),
    cocaPikeZone: new THREE.Vector3(-9.0, adegaY, 8.2),
    cocaBanishGrate: new THREE.Vector3(-14.2, adegaY, 6.1),
    adegaSafeThreshold: new THREE.Vector3(-2.55, adegaY, 8.2),
    mouraCisternaHome: new THREE.Vector3(-24.4, adegaY + 0.15, 8.2),
    mouraMirror1Pos: new THREE.Vector3(16.8, 0.25, 2.28),
    mouraMirror2Pos: new THREE.Vector3(23.4, 0.25, 2.28),
    cisternaSafeThreshold: new THREE.Vector3(-16.5, adegaY, 8.2),
    salaoSafeThreshold: new THREE.Vector3(15.2, 0, 6.8),
  };

  return {
    root,
    colliders,
    floorZones,
    roomBounds,
    interactables,
    secretBookcasePivot,
    secretBookcaseCollider,
    escapeDoorPivot,
    escapeDoorCollider,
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
    saguaoAdegaDoorPivot,
    saguaoAdegaDoorCollider,
    saguaoPortaoLeftPivot,
    saguaoPortaoRightPivot,
    saguaoPortaoCollider,
    saguaoMistBarrier,
    saguaoSignoMedallion,
    saguaoDawnBeam,
    saguaoWardSockets,
    relogioMinuteHand: relogio.minuteHand,
    relogioHourHand: relogio.hourHand,
    relogioCompartmentPivot: relogio.compartmentPivot,
    pianoKeys: piano.pianoKeys,
    pianoCompartmentPivot: piano.compartmentPivot,
    pianoChaveAdegaMesh: piano.chaveAdegaMesh,
    salaoMirror1Drape: mirror1.drapeObject,
    salaoMirror2Drape: mirror2.drapeObject,
    salaoMirror1Surface: mirror1.surfaceMesh,
    salaoMirror2Surface: mirror2.surfaceMesh,
    salaoWindowDrapes: salWindowBuilt.drapes,
    adegaOpticalMirrorPivot: opticalMirror.mirrorPivot,
    adegaMirrorBeam: opticalMirror.beamMesh,
    adegaPikePivot: pikeMech.pikePivot,
    adegaPikeLeverPivot: pikeMech.leverPivot,
    adegaWardIMesh,
    cisternaWaterMesh,
    cisternaWaterInitialY: cisWaterInitialY,
    cisternaOfferingPenteMesh: wellhead.offeringPenteMesh,
    cisternaOfferingAlecrimMesh: wellhead.offeringAlecrimMesh,
    cisternaWardIIMesh: wellhead.wardIIMesh,
    lanternViewmodel,
    lanternFlameMesh,
    worldProps,
    dustMotes,
    candleFlames,
    fradinhoWaypoints,
    entityAnchors,
    playerSpawn: new THREE.Vector3(0, 0, 3.45),
    playerSpawnYaw: 0,
  };
}
