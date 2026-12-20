import * as THREE from 'three';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface PalaceTextures {
  azulejoDado: PBRTextureSet;
  azulejoPuzzleTiles: THREE.CanvasTexture[];
  pedraLioz: PBRTextureSet;
  parquet: PBRTextureSet;
  pauSanto: PBRTextureSet;
  damaskBlue: PBRTextureSet;
  damaskCrimson: PBRTextureSet;
  estuqueCeiling: PBRTextureSet;
  plasterWhite: PBRTextureSet;
  daguerreotype: THREE.CanvasTexture;
  parchmentLetter: THREE.CanvasTexture;
  watchDial: THREE.CanvasTexture;
  watchInscription: THREE.CanvasTexture;
  carpet: THREE.CanvasTexture;
  bookSpines: THREE.CanvasTexture;
  globeMap: THREE.CanvasTexture;
  dustParticle: THREE.CanvasTexture;

  // Milestone 2 procedural PBR & artefact textures
  marbleCheckered: PBRTextureSet;
  vaultStone: PBRTextureSet;
  cisternaWater: THREE.CanvasTexture;
  signoMedallion: THREE.CanvasTexture;
  modinhaSheet: THREE.CanvasTexture;
  mirrorMercury: THREE.CanvasTexture;
  relogioDial: THREE.CanvasTexture;

  // Milestone 3 procedural PBR & artefact textures
  damaskGreen: PBRTextureSet;
  stainedGlassChapel: THREE.CanvasTexture;
  confessionLetter: THREE.CanvasTexture;
  afonsoDiaryPage: THREE.CanvasTexture;
}

// Deterministic PRNG for reproducible procedural craftsmanship
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D context for procedural texture');
  }
  return [canvas, ctx];
}

function toTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function createAzulejoDadoTextures(): PBRTextureSet {
  const size = 1024;
  const tiles = 4;
  const tilePx = size / tiles;
  const rng = mulberry32(188401);

  const [cMap, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);

  // Base ceramic glaze
  ctx.fillStyle = '#ECECE4';
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#D8D8D8';
  bCtx.fillRect(0, 0, size, size);

  // Glossy ceramic baseline (low roughness = dark), grout will be bright (matte)
  rCtx.fillStyle = '#2A2A2A';
  rCtx.fillRect(0, 0, size, size);

  const cobaltDark = '#163560';
  const cobaltMid = '#1F4578';
  const cobaltLight = '#3A6BA5';
  const cobaltWash = 'rgba(46, 95, 161, 0.28)';

  for (let row = 0; row < tiles; row++) {
    for (let col = 0; col < tiles; col++) {
      const ox = col * tilePx;
      const oy = row * tilePx;
      const cx = ox + tilePx / 2;
      const cy = oy + tilePx / 2;

      // Subtle hand-glazed tonal variation per tile
      const tint = (rng() - 0.5) * 10;
      const baseR = Math.round(236 + tint);
      const baseG = Math.round(236 + tint);
      const baseB = Math.round(228 + tint * 0.7);
      ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      ctx.fillRect(ox + 4, oy + 4, tilePx - 8, tilePx - 8);

      // Pillowy glaze undulation on bump map
      const bumpGrad = bCtx.createRadialGradient(cx, cy, tilePx * 0.08, cx, cy, tilePx * 0.65);
      bumpGrad.addColorStop(0, '#FFFFFF');
      bumpGrad.addColorStop(0.78, '#E0E0E0');
      bumpGrad.addColorStop(1, '#989898');
      bCtx.fillStyle = bumpGrad;
      bCtx.fillRect(ox + 4, oy + 4, tilePx - 8, tilePx - 8);

      // Subtle roughness undulation across ceramic face
      rCtx.fillStyle = `rgb(${32 + Math.floor(rng() * 16)},${32 + Math.floor(rng() * 16)},${32 + Math.floor(rng() * 16)})`;
      rCtx.fillRect(ox + 4, oy + 4, tilePx - 8, tilePx - 8);

      // Top & bottom row: ornate floral cercadura border
      if (row === 0 || row === tiles - 1) {
        ctx.strokeStyle = cobaltDark;
        ctx.lineWidth = 4;
        ctx.strokeRect(ox + 12, oy + 12, tilePx - 24, tilePx - 24);

        ctx.strokeStyle = cobaltMid;
        ctx.lineWidth = 2;
        ctx.strokeRect(ox + 22, oy + 22, tilePx - 44, tilePx - 44);

        // Cobalt acanthus scroll wave
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = cobaltWash;
        ctx.beginPath();
        ctx.ellipse(0, 0, tilePx * 0.34, tilePx * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < 8; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI) / 4);
          ctx.fillStyle = i % 2 === 0 ? cobaltMid : cobaltLight;
          ctx.beginPath();
          ctx.ellipse(tilePx * 0.16, 0, tilePx * 0.12, tilePx * 0.045, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        // Central gold-ochre Viúva Lamego accent dot
        ctx.fillStyle = '#C49A45';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = cobaltDark;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      } else {
        // Interior Sacavém / Viúva Lamego padrão star-and-tulip rosette
        ctx.save();
        ctx.translate(cx, cy);

        // Soft blue watercolor wash halo
        ctx.fillStyle = cobaltWash;
        ctx.beginPath();
        ctx.arc(0, 0, tilePx * 0.31, 0, Math.PI * 2);
        ctx.fill();

        // Diagonal diamond lattice connecting neighboring tiles
        ctx.strokeStyle = cobaltLight;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -tilePx * 0.48);
        ctx.lineTo(tilePx * 0.48, 0);
        ctx.lineTo(0, tilePx * 0.48);
        ctx.lineTo(-tilePx * 0.48, 0);
        ctx.closePath();
        ctx.stroke();

        // 4 cardinal cobalt tulips
        for (let k = 0; k < 4; k++) {
          ctx.save();
          ctx.rotate((k * Math.PI) / 2);
          ctx.fillStyle = cobaltDark;
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.quadraticCurveTo(22, -46, 0, -tilePx * 0.36);
          ctx.quadraticCurveTo(-22, -46, 0, -14);
          ctx.fill();

          // Fine highlight vein inside petal
          ctx.strokeStyle = '#ECECE4';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(0, -24);
          ctx.lineTo(0, -tilePx * 0.27);
          ctx.stroke();
          ctx.restore();
        }

        // 4 diagonal acanthus fronds
        for (let k = 0; k < 4; k++) {
          ctx.save();
          ctx.rotate((k * Math.PI) / 2 + Math.PI / 4);
          ctx.fillStyle = cobaltMid;
          ctx.beginPath();
          ctx.moveTo(0, -12);
          ctx.quadraticCurveTo(14, -36, 0, -tilePx * 0.29);
          ctx.quadraticCurveTo(-14, -36, 0, -12);
          ctx.fill();
          ctx.restore();
        }

        // Corner quarter-rosettes (complete full flower where 4 tiles meet)
        const corners = [
          [-tilePx / 2, -tilePx / 2],
          [tilePx / 2, -tilePx / 2],
          [tilePx / 2, tilePx / 2],
          [-tilePx / 2, tilePx / 2],
        ];
        for (const [qx, qy] of corners) {
          ctx.fillStyle = cobaltMid;
          ctx.beginPath();
          ctx.arc(qx, qy, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ECECE4';
          ctx.beginPath();
          ctx.arc(qx, qy, 11, 0, Math.PI * 2);
          ctx.fill();
        }

        // Center rosette button
        ctx.fillStyle = '#ECECE4';
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = cobaltDark;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = cobaltDark;
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // Subtle ceramic craze micro-lines
      ctx.strokeStyle = 'rgba(130, 125, 115, 0.14)';
      ctx.lineWidth = 1;
      for (let c = 0; c < 3; c++) {
        ctx.beginPath();
        const sx = ox + 18 + rng() * (tilePx - 36);
        const sy = oy + 18 + rng() * (tilePx - 36);
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (rng() - 0.5) * 44, sy + (rng() - 0.5) * 44);
        ctx.stroke();
      }
    }
  }

  // Recessed matte lime grout grid
  const drawGrout = (
    target: CanvasRenderingContext2D,
    color: string,
    lineWidth: number
  ) => {
    target.strokeStyle = color;
    target.lineWidth = lineWidth;
    for (let i = 0; i <= tiles; i++) {
      const p = i * tilePx;
      target.beginPath();
      target.moveTo(p, 0);
      target.lineTo(p, size);
      target.stroke();
      target.beginPath();
      target.moveTo(0, p);
      target.lineTo(size, p);
      target.stroke();
    }
  };

  drawGrout(ctx, '#B5AEA0', 7);
  drawGrout(bCtx, '#1E1E1E', 9);
  drawGrout(rCtx, '#E8E8E8', 9);

  return {
    map: toTexture(cMap, 1, 1, true),
    bumpMap: toTexture(cBump, 1, 1, false),
    roughnessMap: toTexture(cRough, 1, 1, false),
  };
}

function createAzulejoPuzzleTileTextures(): THREE.CanvasTexture[] {
  // Draw a cohesive 3x3 mural first (1536x1536), then slice tiles 0..7 cleanly
  const tileSize = 512;
  const fullSize = tileSize * 3;
  const [fullCanvas, fCtx] = makeCanvas(fullSize, fullSize);

  // Off-white glaze base
  fCtx.fillStyle = '#EFEFE7';
  fCtx.fillRect(0, 0, fullSize, fullSize);

  // Outer baroque cobalt frame across the entire 3x3 composition
  fCtx.strokeStyle = '#183B6B';
  fCtx.lineWidth = 28;
  fCtx.strokeRect(32, 32, fullSize - 64, fullSize - 64);
  fCtx.strokeStyle = '#C49A45';
  fCtx.lineWidth = 8;
  fCtx.strokeRect(58, 58, fullSize - 116, fullSize - 116);
  fCtx.strokeStyle = '#2B5B99';
  fCtx.lineWidth = 6;
  fCtx.strokeRect(78, 78, fullSize - 156, fullSize - 156);

  // Central maritime compass & Signo-Saimão astrolabe mural
  const cx = fullSize / 2;
  const cy = fullSize / 2;

  // Soft cobalt celestial halo
  const halo = fCtx.createRadialGradient(cx, cy, 80, cx, cy, 620);
  halo.addColorStop(0, 'rgba(31, 69, 120, 0.26)');
  halo.addColorStop(0.65, 'rgba(46, 95, 161, 0.14)');
  halo.addColorStop(1, 'rgba(239, 239, 231, 0)');
  fCtx.fillStyle = halo;
  fCtx.fillRect(0, 0, fullSize, fullSize);

  // Concentric astrolabe rings
  const rings = [560, 490, 380, 260];
  rings.forEach((r, idx) => {
    fCtx.strokeStyle = idx % 2 === 0 ? '#1F4578' : '#C49A45';
    fCtx.lineWidth = idx === 0 ? 14 : 8;
    fCtx.beginPath();
    fCtx.arc(cx, cy, r, 0, Math.PI * 2);
    fCtx.stroke();
  });

  // 16 compass rose rays
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const len = i % 2 === 0 ? 540 : 410;
    fCtx.save();
    fCtx.translate(cx, cy);
    fCtx.rotate(a);
    fCtx.fillStyle = i % 2 === 0 ? '#183B6B' : '#3A6BA5';
    fCtx.beginPath();
    fCtx.moveTo(0, -len);
    fCtx.lineTo(i % 2 === 0 ? 28 : 16, -120);
    fCtx.lineTo(0, 0);
    fCtx.closePath();
    fCtx.fill();
    fCtx.fillStyle = '#C49A45';
    fCtx.beginPath();
    fCtx.moveTo(0, -len);
    fCtx.lineTo(i % 2 === 0 ? -28 : -16, -120);
    fCtx.lineTo(0, 0);
    fCtx.closePath();
    fCtx.fill();
    fCtx.restore();
  }

  // Signo-Saimão 5-pointed star in the heart
  fCtx.strokeStyle = '#183B6B';
  fCtx.lineWidth = 14;
  fCtx.beginPath();
  for (let i = 0; i <= 5; i++) {
    const idx = (i * 2) % 5;
    const a = -Math.PI / 2 + (idx * Math.PI * 2) / 5;
    const px = cx + Math.cos(a) * 245;
    const py = cy + Math.sin(a) * 245;
    if (i === 0) fCtx.moveTo(px, py);
    else fCtx.lineTo(px, py);
  }
  fCtx.stroke();

  // Slice into 8 individual ceramic tiles with crisp tile borders & Roman/Arabic numerals
  const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const textures: THREE.CanvasTexture[] = [];

  for (let id = 0; id < 8; id++) {
    const r = Math.floor(id / 3);
    const c = id % 3;
    const [tc, tCtx] = makeCanvas(tileSize, tileSize);

    // Copy mural section
    tCtx.drawImage(
      fullCanvas,
      c * tileSize,
      r * tileSize,
      tileSize,
      tileSize,
      0,
      0,
      tileSize,
      tileSize
    );

    // Individual ceramic tile inner bevel & cobalt hairline
    tCtx.strokeStyle = '#C4BEB0';
    tCtx.lineWidth = 14;
    tCtx.strokeRect(7, 7, tileSize - 14, tileSize - 14);
    tCtx.strokeStyle = '#1F4578';
    tCtx.lineWidth = 5;
    tCtx.strokeRect(20, 20, tileSize - 40, tileSize - 40);

    // Corner cartouche with Roman numeral & subtle Arabic digit so player can solve easily
    const bx = 94;
    const by = 94;
    tCtx.fillStyle = 'rgba(239, 239, 231, 0.94)';
    tCtx.beginPath();
    tCtx.arc(bx, by, 58, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.strokeStyle = '#1F4578';
    tCtx.lineWidth = 6;
    tCtx.stroke();
    tCtx.strokeStyle = '#C49A45';
    tCtx.lineWidth = 2.5;
    tCtx.beginPath();
    tCtx.arc(bx, by, 50, 0, Math.PI * 2);
    tCtx.stroke();

    tCtx.fillStyle = '#163560';
    tCtx.font = 'bold 44px Georgia, serif';
    tCtx.textAlign = 'center';
    tCtx.textBaseline = 'middle';
    tCtx.fillText(romans[id], bx, by - 4);

    tCtx.fillStyle = '#8C6B2C';
    tCtx.font = 'bold 20px Georgia, serif';
    tCtx.fillText(String(id + 1), bx, by + 32);

    const tex = toTexture(tc, 1, 1, true);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    textures.push(tex);
  }

  return textures;
}

function createPedraLiozTextures(): PBRTextureSet {
  const size = 512;
  const rng = mulberry32(188402);
  const [cMap, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#DDD3C2';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#A8A8A8';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#B8B8B8';
  rCtx.fillRect(0, 0, size, size);

  // Limestone blotches and fossils
  for (let i = 0; i < 650; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 4 + rng() * 28;
    const shade = rng() > 0.5 ? 'rgba(202, 188, 165, 0.20)' : 'rgba(235, 227, 212, 0.22)';
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    const bv = Math.floor(135 + rng() * 65);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.22)`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.7, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Subtle ochre mineral veins
  ctx.strokeStyle = 'rgba(164, 146, 120, 0.25)';
  ctx.lineWidth = 2;
  for (let v = 0; v < 18; v++) {
    ctx.beginPath();
    let vx = rng() * size;
    let vy = rng() * size;
    ctx.moveTo(vx, vy);
    for (let s = 0; s < 6; s++) {
      vx += (rng() - 0.35) * 70;
      vy += (rng() - 0.5) * 40;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }

  // Ashlar block joints
  const rows = 4;
  const rowH = size / rows;
  ctx.strokeStyle = 'rgba(128, 118, 102, 0.45)';
  ctx.lineWidth = 3;
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 4;
  rCtx.strokeStyle = '#E6E6E6';
  rCtx.lineWidth = 4;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    for (const target of [ctx, bCtx, rCtx]) {
      target.beginPath();
      target.moveTo(0, y);
      target.lineTo(size, y);
      target.stroke();
      const offset = r % 2 === 0 ? 0 : size / 4;
      for (let c = 0; c < 2; c++) {
        const x = (c * (size / 2) + offset) % size;
        target.beginPath();
        target.moveTo(x, y);
        target.lineTo(x, y + rowH);
        target.stroke();
      }
    }
  }

  return {
    map: toTexture(cMap, 2, 2, true),
    bumpMap: toTexture(cBump, 2, 2, false),
    roughnessMap: toTexture(cRough, 2, 2, false),
  };
}

function createParquetTextures(): PBRTextureSet {
  const size = 512;
  const rng = mulberry32(188403);
  const [cMap, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#5A3A20';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#787878';
  rCtx.fillRect(0, 0, size, size);

  // Herringbone oak/mahogany planks
  const step = 64;
  for (let row = -2; row < size / step + 4; row++) {
    for (let col = -2; col < size / step + 4; col++) {
      const isEven = (row + col) % 2 === 0;
      const x = col * step;
      const y = row * step;

      const tone = rng();
      const r = Math.floor(118 + tone * 34);
      const g = Math.floor(78 + tone * 26);
      const b = Math.floor(44 + tone * 18);

      const drawPlank = (px: number, py: number, w: number, h: number, horizontal: boolean) => {
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(px + 1, py + 1, w - 2, h - 2);

        // Wood grain lines
        ctx.strokeStyle = `rgba(48, 28, 14, ${0.14 + rng() * 0.16})`;
        ctx.lineWidth = 1.2;
        const lines = 7;
        for (let i = 0; i < lines; i++) {
          ctx.beginPath();
          if (horizontal) {
            const ly = py + 3 + (i / lines) * (h - 6);
            ctx.moveTo(px + 2, ly);
            ctx.lineTo(px + w - 2, ly + (rng() - 0.5) * 3);
          } else {
            const lx = px + 3 + (i / lines) * (w - 6);
            ctx.moveTo(lx, py + 2);
            ctx.lineTo(lx + (rng() - 0.5) * 3, py + h - 2);
          }
          ctx.stroke();
        }

        // Plank bevel on bump & satin wax variation on roughness
        bCtx.fillStyle = `rgb(${155 + Math.floor(tone * 35)},${155 + Math.floor(tone * 35)},${155 + Math.floor(tone * 35)})`;
        bCtx.fillRect(px + 2, py + 2, w - 4, h - 4);
        bCtx.strokeStyle = '#222222';
        bCtx.lineWidth = 2;
        bCtx.strokeRect(px + 1, py + 1, w - 2, h - 2);

        const rv = Math.floor(68 + (1 - tone) * 44);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(px + 1, py + 1, w - 2, h - 2);
      };

      if (isEven) {
        drawPlank(x, y, step * 2, step, true);
      } else {
        drawPlank(x, y, step, step * 2, false);
      }
    }
  }

  return {
    map: toTexture(cMap, 4, 5, true),
    bumpMap: toTexture(cBump, 4, 5, false),
    roughnessMap: toTexture(cRough, 4, 5, false),
  };
}

function createPauSantoTextures(): PBRTextureSet {
  const size = 512;
  const rng = mulberry32(188404);
  const [cMap, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#2A1914';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#626262';
  rCtx.fillRect(0, 0, size, size);

  // Sweeping jacarandá / pau-santo vertical cathedral wood grain
  for (let x = 0; x < size; x += 2) {
    const wave = Math.sin(x * 0.045) * 14 + Math.cos(x * 0.13) * 6;
    const band = (Math.sin((x + wave) * 0.19) + 1) * 0.5;
    const r = Math.floor(34 + band * 34 + rng() * 6);
    const g = Math.floor(19 + band * 21 + rng() * 4);
    const b = Math.floor(14 + band * 14 + rng() * 3);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(x, 0, 2, size);

    const bv = Math.floor(110 + band * 60);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, 0, 2, size);

    const rv = Math.floor(72 + (1 - band) * 42);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, 0, 2, size);
  }

  // Fine dark resin pores
  ctx.fillStyle = 'rgba(12, 6, 4, 0.35)';
  for (let i = 0; i < 420; i++) {
    ctx.fillRect(rng() * size, rng() * size, 1.5, 10 + rng() * 26);
  }

  return {
    map: toTexture(cMap, 1, 1, true),
    bumpMap: toTexture(cBump, 1, 1, false),
    roughnessMap: toTexture(cRough, 1, 1, false),
  };
}

function createDamaskTextures(baseHex: string, darkHex: string, sheenHex: string, seed: number): PBRTextureSet {
  const size = 512;
  const rng = mulberry32(seed);
  const [cMap, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#C0C0C0';
  rCtx.fillRect(0, 0, size, size);

  // Vertical silk weave stripes
  for (let x = 0; x < size; x += 32) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.fillRect(x, 0, 12, size);
    rCtx.fillStyle = '#9A9A9A';
    rCtx.fillRect(x, 0, 12, size);
  }

  // Baroque damask floral medallions (2x2 offset repeat)
  const centers = [
    [128, 128],
    [384, 128],
    [0, 384],
    [256, 384],
    [512, 384],
  ];

  const drawMedallion = (
    target: CanvasRenderingContext2D,
    fillPrimary: string,
    strokeSecondary: string
  ) => {
    for (const [cx, cy] of centers) {
      target.save();
      target.translate(cx, cy);
      target.fillStyle = fillPrimary;
      target.strokeStyle = strokeSecondary;
      target.lineWidth = 4;

      // Central fleur-de-lis / botanical urn
      target.beginPath();
      target.moveTo(0, -82);
      target.bezierCurveTo(44, -46, 56, 12, 0, 82);
      target.bezierCurveTo(-56, 12, -44, -46, 0, -82);
      target.fill();
      target.stroke();

      // Side scrolled acanthus leaves
      for (const s of [-1, 1]) {
        target.beginPath();
        target.moveTo(s * 14, 10);
        target.bezierCurveTo(s * 88, -42, s * 96, 48, s * 16, 62);
        target.fill();

        target.beginPath();
        target.moveTo(s * 12, -26);
        target.bezierCurveTo(s * 68, -74, s * 80, -18, s * 22, -6);
        target.fill();
      }

      // Crown finial
      target.beginPath();
      target.arc(0, -96, 12, 0, Math.PI * 2);
      target.fill();
      target.restore();
    }
  };

  drawMedallion(ctx, darkHex, sheenHex);
  drawMedallion(bCtx, '#CECECE', '#EFEFEF');
  drawMedallion(rCtx, '#7A7A7A', '#606060');

  // Fine woven linen noise
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  for (let i = 0; i < 1200; i++) {
    ctx.fillRect(rng() * size, rng() * size, 2, 1);
  }

  return {
    map: toTexture(cMap, 4, 2, true),
    bumpMap: toTexture(cBump, 4, 2, false),
    roughnessMap: toTexture(cRough, 4, 2, false),
  };
}

function createEstuqueCeilingTextures(): PBRTextureSet {
  const size = 512;
  const [cMap, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#E8E2D5';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#D0D0D0';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#C8C8C8';
  rCtx.fillRect(0, 0, size, size);

  // Coffered recessed square moldings
  ctx.fillStyle = '#D9D1C0';
  ctx.fillRect(36, 36, size - 72, size - 72);
  ctx.fillStyle = '#E5DEC9';
  ctx.fillRect(72, 72, size - 144, size - 144);

  bCtx.fillStyle = '#7A7A7A';
  bCtx.fillRect(36, 36, size - 72, size - 72);
  bCtx.fillStyle = '#4B4B4B';
  bCtx.fillRect(72, 72, size - 144, size - 144);

  // Tarnished gilded estuque trim (#C49A45)
  ctx.strokeStyle = '#C49A45';
  ctx.lineWidth = 10;
  ctx.strokeRect(36, 36, size - 72, size - 72);
  ctx.lineWidth = 6;
  ctx.strokeRect(72, 72, size - 144, size - 144);

  rCtx.strokeStyle = '#444444';
  rCtx.lineWidth = 10;
  rCtx.strokeRect(36, 36, size - 72, size - 72);
  rCtx.lineWidth = 6;
  rCtx.strokeRect(72, 72, size - 144, size - 144);

  // Center gilded rosette
  const cx = size / 2;
  const cy = size / 2;
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * Math.PI) / 6);
    ctx.fillStyle = i % 2 === 0 ? '#C49A45' : '#EFEAE0';
    ctx.beginPath();
    ctx.ellipse(54, 0, 42, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    bCtx.save();
    bCtx.translate(cx, cy);
    bCtx.rotate((i * Math.PI) / 6);
    bCtx.fillStyle = '#FFFFFF';
    bCtx.beginPath();
    bCtx.ellipse(54, 0, 42, 14, 0, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();
  }

  ctx.fillStyle = '#C49A45';
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();

  return {
    map: toTexture(cMap, 4, 5, true),
    bumpMap: toTexture(cBump, 4, 5, false),
    roughnessMap: toTexture(cRough, 4, 5, false),
  };
}

function createWhitewashPlasterTextures(): PBRTextureSet {
  const size = 512;
  const rng = mulberry32(188407);
  const [cMap, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#D5CFC3';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#9C9C9C';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#D8D8D8';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 800; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 8 + rng() * 40;
    ctx.fillStyle =
      rng() > 0.5 ? 'rgba(170, 162, 148, 0.14)' : 'rgba(232, 228, 218, 0.16)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    const bv = Math.floor(125 + rng() * 55);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.22)`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.8, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Subtle vertical Sintra damp patina along bottom
  const grad = ctx.createLinearGradient(0, size * 0.65, 0, size);
  grad.addColorStop(0, 'rgba(92, 86, 74, 0)');
  grad.addColorStop(1, 'rgba(92, 86, 74, 0.34)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, size * 0.65, size, size * 0.35);

  return {
    map: toTexture(cMap, 3, 2, true),
    bumpMap: toTexture(cBump, 3, 2, false),
    roughnessMap: toTexture(cRough, 3, 2, false),
  };
}

function createDaguerreotypeTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);

  // Silvered copperplate reflective gradient
  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#5A554E');
  bg.addColorStop(0.35, '#A6A095');
  bg.addColorStop(0.55, '#D2CCC0');
  bg.addColorStop(0.8, '#7A7266');
  bg.addColorStop(1, '#3D3731');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Tarnished silver oxidation vignette
  const vig = ctx.createRadialGradient(size / 2, size / 2, 110, size / 2, size / 2, 320);
  vig.addColorStop(0, 'rgba(255,250,240,0.08)');
  vig.addColorStop(0.7, 'rgba(54, 42, 34, 0.38)');
  vig.addColorStop(1, 'rgba(28, 20, 16, 0.88)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);

  // Ghostly 1854 Viscount silhouette & Armillary Sphere etching
  ctx.save();
  ctx.translate(size / 2, size / 2 - 22);
  ctx.strokeStyle = 'rgba(34, 28, 22, 0.65)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 110, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 110, 42, 0.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 110, 42, -0.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 46, 110, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Sun & Crescent Solstice symbols
  ctx.fillStyle = 'rgba(235, 220, 185, 0.78)';
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Hidden Solstice Glyph (III · VI · IX) etched brightly across the copperplate
  ctx.save();
  ctx.fillStyle = 'rgba(248, 232, 186, 0.92)';
  ctx.shadowColor = 'rgba(255, 220, 140, 0.65)';
  ctx.shadowBlur = 10;
  ctx.font = 'bold 46px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('III  ·  VI  ·  IX', size / 2, size - 102);

  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = 'rgba(236, 226, 204, 0.86)';
  ctx.fillText('SOLSTÍCIO DE SÃO JOÃO · 1854', size / 2, size - 58);
  ctx.restore();

  // Engraved brass mat border
  ctx.strokeStyle = '#B89448';
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, size - 36, size - 36);

  const tex = toTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createParchmentLetterTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 640);
  const rng = mulberry32(188408);

  ctx.fillStyle = '#E8DEC6';
  ctx.fillRect(0, 0, 512, 640);

  for (let i = 0; i < 300; i++) {
    ctx.fillStyle = 'rgba(154, 128, 86, 0.08)';
    ctx.beginPath();
    ctx.arc(rng() * 512, rng() * 640, 8 + rng() * 34, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(130, 96, 56, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 464, 592);

  ctx.fillStyle = '#3B281B';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PALÁCIO DE VAL-DA-NÉVOA', 256, 86);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText('Sintra, 20 de Junho de 1884', 256, 120);

  ctx.textAlign = 'left';
  ctx.font = 'italic 19px Georgia, serif';
  const lines = [
    'Exmo. Sr. Dr. Duarte Álvares,',
    '',
    'Urge catalogar o espólio do falecido',
    '3.º Visconde antes da Véspera de',
    'São João. Comece pelo Contador',
    'Indo-Português — as gavetas pares',
    'guardam a mola do segredo.',
    '',
    'Jamais deixe uma fechadura aberta',
    'após a meia-noite.',
    '',
    '— Casa de Vasconcelos',
  ];
  lines.forEach((line, idx) => {
    ctx.fillText(line, 56, 178 + idx * 32);
  });

  const tex = toTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createWatchDialTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#F5F0E4';
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#2B241E';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#1E1A16';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 12;
    ctx.fillText(romans[i], cx + Math.cos(a) * 182, cy + Math.sin(a) * 182);
  }

  // Blued steel hands frozen at midnight (00:00)
  ctx.strokeStyle = '#193252';
  ctx.lineCap = 'round';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 20);
  ctx.lineTo(cx, cy - 150);
  ctx.stroke();

  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 16);
  ctx.lineTo(cx, cy - 108);
  ctx.stroke();

  ctx.fillStyle = '#C49A45';
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();

  const tex = toTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createWatchInscriptionTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 250);
  grad.addColorStop(0, '#DCD6CA');
  grad.addColorStop(1, '#8D857A');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#4B443B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 220, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#2B231C';
  ctx.font = 'italic bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('GAVETAS II & IV', cx, cy - 58);
  ctx.fillText('ACORDAM O SEGREDO', cx, cy - 16);
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('Pão e Vinho Doce', cx, cy + 44);
  ctx.fillText('apaziguam o Fradinho', cx, cy + 80);

  const tex = toTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createCarpetTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#5E1822';
  ctx.fillRect(0, 0, 512, 512);

  // Ornate cobalt & gold Arraiolos border
  ctx.strokeStyle = '#C49A45';
  ctx.lineWidth = 24;
  ctx.strokeRect(24, 24, 464, 464);
  ctx.strokeStyle = '#1B365D';
  ctx.lineWidth = 18;
  ctx.strokeRect(52, 52, 408, 408);
  ctx.strokeStyle = '#D9C8A2';
  ctx.lineWidth = 6;
  ctx.strokeRect(76, 76, 360, 360);

  // Central diamond medallion
  ctx.save();
  ctx.translate(256, 256);
  ctx.fillStyle = '#1B365D';
  ctx.beginPath();
  ctx.moveTo(0, -142);
  ctx.lineTo(142, 0);
  ctx.lineTo(0, 142);
  ctx.lineTo(-142, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#C49A45';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = '#7A202D';
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#E5D5AE';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  const tex = toTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createBookSpinesTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  const rng = mulberry32(188410);
  const palette = ['#5C1A22', '#1B3554', '#264432', '#6C4A22', '#442636', '#7C623E', '#2B2420'];

  ctx.fillStyle = '#1A110E';
  ctx.fillRect(0, 0, 512, 256);

  let x = 0;
  while (x < 512) {
    const w = 16 + Math.floor(rng() * 22);
    const h = 195 + Math.floor(rng() * 54);
    const y = 256 - h;
    ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
    ctx.fillRect(x + 1, y, w - 2, h);

    // Gilded leather bands
    ctx.fillStyle = '#C49A45';
    ctx.fillRect(x + 2, y + 18, w - 4, 4);
    ctx.fillRect(x + 2, y + 32, w - 4, 2);
    ctx.fillRect(x + 2, 232, w - 4, 4);

    // Subtle spine shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(x + w - 4, y, 3, h);
    x += w;
  }

  return toTexture(canvas, 2, 1, true);
}

function createGlobeMapTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  const rng = mulberry32(188411);

  ctx.fillStyle = '#D5C39C';
  ctx.fillRect(0, 0, 512, 256);

  // Vintage parchment oceans & landmasses
  ctx.fillStyle = '#8F7B56';
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.ellipse(
      rng() * 512,
      36 + rng() * 184,
      20 + rng() * 54,
      14 + rng() * 34,
      rng() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Latitude & longitude graticule
  ctx.strokeStyle = 'rgba(64, 46, 26, 0.45)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Crimson equator & ecliptic band
  ctx.strokeStyle = '#7C2424';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(512, 128);
  ctx.stroke();

  return toTexture(canvas, 1, 1, true);
}

function createDustParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const [canvas, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(235, 242, 255, 0.95)');
  grad.addColorStop(0.4, 'rgba(205, 222, 250, 0.45)');
  grad.addColorStop(1, 'rgba(180, 200, 240, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = toTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createMarbleCheckeredTextures(): PBRTextureSet {
  const size = 512;
  const rng = mulberry32(188420);
  const [cMap, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);

  const tiles = 4;
  const step = size / tiles;

  bCtx.fillStyle = '#DEDEDE';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#383838';
  rCtx.fillRect(0, 0, size, size);

  for (let row = 0; row < tiles; row++) {
    for (let col = 0; col < tiles; col++) {
      const isLight = (row + col) % 2 === 0;
      const ox = col * step;
      const oy = row * step;

      // Cream-white Lioz marble vs. dark charcoal Sintra marble
      ctx.fillStyle = isLight ? '#E2DACB' : '#1E2229';
      ctx.fillRect(ox, oy, step, step);

      // Subtle polished marble stone blotches
      for (let i = 0; i < 16; i++) {
        const bx = ox + rng() * step;
        const by = oy + rng() * step;
        const br = 8 + rng() * 26;
        ctx.fillStyle = isLight
          ? 'rgba(188, 174, 152, 0.14)'
          : 'rgba(64, 72, 86, 0.16)';
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }

      // Delicate mineral marble veins clipped to tile
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox + 2, oy + 2, step - 4, step - 4);
      ctx.clip();
      ctx.strokeStyle = isLight
        ? 'rgba(136, 122, 102, 0.28)'
        : 'rgba(176, 168, 152, 0.19)';
      ctx.lineWidth = 1.6;
      for (let v = 0; v < 4; v++) {
        ctx.beginPath();
        let vx = ox + rng() * step;
        let vy = oy + rng() * step;
        ctx.moveTo(vx, vy);
        for (let s = 0; s < 4; s++) {
          vx += (rng() - 0.35) * 48;
          vy += (rng() - 0.5) * 42;
          ctx.lineTo(vx, vy);
        }
        ctx.stroke();
      }
      ctx.restore();

      const rv = isLight ? 52 + Math.floor(rng() * 18) : 34 + Math.floor(rng() * 16);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(ox + 2, oy + 2, step - 4, step - 4);
    }
  }

  // Fine inlaid stone mortar seams
  for (let i = 0; i <= tiles; i++) {
    const p = i * step;
    for (const [target, col, lw] of [
      [ctx, '#6E685D', 3],
      [bCtx, '#303030', 5],
      [rCtx, '#DADADA', 5],
    ] as const) {
      target.strokeStyle = col;
      target.lineWidth = lw;
      target.beginPath();
      target.moveTo(p, 0);
      target.lineTo(p, size);
      target.stroke();
      target.beginPath();
      target.moveTo(0, p);
      target.lineTo(size, p);
      target.stroke();
    }
  }

  return {
    map: toTexture(cMap, 4, 4, true),
    bumpMap: toTexture(cBump, 4, 4, false),
    roughnessMap: toTexture(cRough, 4, 4, false),
  };
}

function createVaultStoneTextures(): PBRTextureSet {
  const size = 512;
  const rng = mulberry32(188421);
  const [cMap, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#4B4A46';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#2A2A2A';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#D8D8D8';
  rCtx.fillRect(0, 0, size, size);

  const rows = 6;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 3;
    const colW = size / cols;
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const shade = Math.floor(66 + rng() * 32);
      const dampGreen = rng() > 0.65 ? Math.floor(rng() * 14) : 0;
      ctx.fillStyle = `rgb(${shade + 4},${shade + 2 + dampGreen},${shade - 6})`;
      ctx.fillRect(bx + 4, by + 4, colW - 8, rowH - 8);

      // Chiseled stone bump face
      const bv = Math.floor(150 + rng() * 75);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(bx + 5, by + 5, colW - 10, rowH - 10);

      // Damp patches are glossier (lower roughness), dry stone is matte
      const rv = dampGreen > 6 ? 115 : 195 + Math.floor(rng() * 35);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(bx + 4, by + 4, colW - 8, rowH - 8);
    }
  }

  // Subterranean mineral efflorescence & moss damp streaks
  for (let i = 0; i < 480; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 3 + rng() * 18;
    const roll = rng();
    ctx.fillStyle =
      roll < 0.35
        ? 'rgba(34, 48, 36, 0.24)'
        : roll < 0.7
          ? 'rgba(28, 26, 24, 0.22)'
          : 'rgba(136, 132, 118, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vertical damp seepage drips
  for (let d = 0; d < 22; d++) {
    const dx = rng() * size;
    const dy = rng() * size * 0.4;
    const dh = 80 + rng() * 220;
    const grad = ctx.createLinearGradient(dx, dy, dx, dy + dh);
    grad.addColorStop(0, 'rgba(24, 38, 32, 0.35)');
    grad.addColorStop(1, 'rgba(24, 38, 32, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(dx, dy, 6 + rng() * 12, dh);
  }

  return {
    map: toTexture(cMap, 3, 2, true),
    bumpMap: toTexture(cBump, 3, 2, false),
    roughnessMap: toTexture(cRough, 3, 2, false),
  };
}

function createCisternaWaterTexture(): THREE.CanvasTexture {
  const size = 512;
  const rng = mulberry32(188422);
  const [canvas, ctx] = makeCanvas(size, size);

  // Deep subterranean emerald-teal water base
  ctx.fillStyle = '#0A2E2B';
  ctx.fillRect(0, 0, size, size);

  // Seamless wrapped caustic shimmer cells
  for (let i = 0; i < 42; i++) {
    const cx = rng() * size;
    const cy = rng() * size;
    const rx = 28 + rng() * 58;
    const ry = 22 + rng() * 48;
    const rot = rng() * Math.PI;
    const isGold = rng() > 0.62;

    // Draw wrapped across edges so tiling is 100% seamless
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.save();
        ctx.translate(cx + ox, cy + oy);
        ctx.rotate(rot);
        ctx.strokeStyle = isGold
          ? 'rgba(226, 194, 108, 0.36)'
          : 'rgba(54, 214, 168, 0.42)';
        ctx.lineWidth = isGold ? 2.5 : 3.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = isGold
          ? 'rgba(255, 232, 152, 0.16)'
          : 'rgba(130, 255, 224, 0.18)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Subtle diagonal ripple highlights
  for (let i = 0; i < 26; i++) {
    const y = (i / 26) * size;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(220, 188, 104, 0.14)' : 'rgba(68, 224, 180, 0.15)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const wy = y + Math.sin((x / size) * Math.PI * 4 + i) * 10;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  return toTexture(canvas, 3, 3, true);
}

function createSignoMedallionTexture(): THREE.CanvasTexture {
  const size = 1024;
  const [canvas, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Outer carved dark marble & cream Lioz stone disc
  ctx.fillStyle = '#1B2028';
  ctx.beginPath();
  ctx.arc(cx, cy, 496, 0, Math.PI * 2);
  ctx.fill();

  const innerStone = ctx.createRadialGradient(cx, cy, 60, cx, cy, 460);
  innerStone.addColorStop(0, '#2B303A');
  innerStone.addColorStop(0.65, '#1D222B');
  innerStone.addColorStop(1, '#12161E');
  ctx.fillStyle = innerStone;
  ctx.beginPath();
  ctx.arc(cx, cy, 464, 0, Math.PI * 2);
  ctx.fill();

  // Outer brass inlay rings
  const ringRadii = [484, 454, 396, 376, 176];
  ringRadii.forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? '#D8AE52' : '#9E7830';
    ctx.lineWidth = idx === 0 ? 12 : idx === 2 ? 9 : 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Radial solstice compass ticks around rim
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI * 2) / 36;
    ctx.strokeStyle = i % 3 === 0 ? '#E5C068' : 'rgba(196, 154, 69, 0.5)';
    ctx.lineWidth = i % 3 === 0 ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 398, cy + Math.sin(a) * 398);
    ctx.lineTo(cx + Math.cos(a) * 452, cy + Math.sin(a) * 452);
    ctx.stroke();
  }

  // Glowing golden Signo-Saimão 5-pointed star (Pentalfa)
  ctx.save();
  ctx.shadowColor = 'rgba(255, 206, 94, 0.78)';
  ctx.shadowBlur = 22;
  ctx.strokeStyle = '#F2CA66';
  ctx.lineWidth = 18;
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  for (let i = 0; i <= 5; i++) {
    const idx = (i * 2) % 5;
    const a = -Math.PI / 2 + (idx * Math.PI * 2) / 5;
    const px = cx + Math.cos(a) * 368;
    const py = cy + Math.sin(a) * 368;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Inner luminous crescent & solstice sun in center
  ctx.fillStyle = '#F2CA66';
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1D222B';
  ctx.beginPath();
  ctx.arc(cx + 16, cy - 10, 34, 0, Math.PI * 2);
  ctx.fill();

  // Three Ward conduit medallions (I, II, III)
  const wardAngles = [(-Math.PI * 5) / 6, -Math.PI / 6, Math.PI / 2];
  const wardLabels = ['I', 'II', 'III'];
  wardAngles.forEach((a, idx) => {
    const wx = cx + Math.cos(a) * 424;
    const wy = cy + Math.sin(a) * 424;
    ctx.fillStyle = '#182232';
    ctx.beginPath();
    ctx.arc(wx, wy, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F2CA66';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#F8DE94';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(wardLabels[idx], wx, wy + 2);
  });

  // Subtle fractured solstice crack lines across stone
  ctx.strokeStyle = 'rgba(132, 188, 255, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 280, cy - 120);
  ctx.lineTo(cx - 80, cy - 18);
  ctx.lineTo(cx + 110, cy + 44);
  ctx.lineTo(cx + 260, cy + 165);
  ctx.stroke();

  const tex = toTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createModinhaSheetTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 640);
  const rng = mulberry32(188423);

  // Aged ivory music parchment
  ctx.fillStyle = '#EFE4CA';
  ctx.fillRect(0, 0, 512, 640);

  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = 'rgba(148, 120, 74, 0.08)';
    ctx.beginPath();
    ctx.arc(rng() * 512, rng() * 640, 10 + rng() * 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ornate Romantic border
  ctx.strokeStyle = '#6A4726';
  ctx.lineWidth = 5;
  ctx.strokeRect(20, 20, 472, 600);
  ctx.strokeStyle = '#C49A45';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, 452, 580);

  // Header typography
  ctx.fillStyle = '#2B1B12';
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('MODINHA DE SINTRA', 256, 82);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillStyle = '#5A3A22';
  ctx.fillText('Para Piano Erard · Salão de Baile (1884)', 256, 114);

  // Five-line musical staff
  const staffTop = 210;
  const lineGap = 24;
  ctx.strokeStyle = '#3A281C';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const y = staffTop + i * lineGap;
    ctx.beginPath();
    ctx.moveTo(48, y);
    ctx.lineTo(464, y);
    ctx.stroke();
  }

  // Stylised treble clef G-scroll at left
  ctx.save();
  ctx.strokeStyle = '#23160E';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(74, staffTop + 114);
  ctx.bezierCurveTo(60, staffTop + 60, 104, staffTop + 34, 80, staffTop - 16);
  ctx.bezierCurveTo(64, staffTop + 14, 92, staffTop + 82, 70, staffTop + 88);
  ctx.stroke();
  ctx.restore();

  // Exact 5-note sequence matching translations & PuzzleController:
  // Dó (I) -> Mi (III) -> Sol (V) -> Fá (IV) -> Lá (VI)
  const notes: Array<{
    x: number;
    y: number;
    order: string;
    name: string;
    roman: string;
    ledger?: boolean;
  }> = [
    { x: 138, y: staffTop + lineGap * 5, order: '1', name: 'Dó', roman: 'I', ledger: true },
    { x: 208, y: staffTop + lineGap * 4, order: '2', name: 'Mi', roman: 'III' },
    { x: 278, y: staffTop + lineGap * 3, order: '3', name: 'Sol', roman: 'V' },
    { x: 348, y: staffTop + lineGap * 3.5, order: '4', name: 'Fá', roman: 'IV' },
    { x: 418, y: staffTop + lineGap * 2.5, order: '5', name: 'Lá', roman: 'VI' },
  ];

  // Connecting melodic slur arc
  ctx.strokeStyle = 'rgba(138, 30, 38, 0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  notes.forEach((n, i) => {
    if (i === 0) ctx.moveTo(n.x, n.y);
    else ctx.lineTo(n.x, n.y);
  });
  ctx.stroke();
  ctx.setLineDash([]);

  for (const n of notes) {
    if (n.ledger) {
      ctx.strokeStyle = '#3A281C';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(n.x - 20, n.y);
      ctx.lineTo(n.x + 20, n.y);
      ctx.stroke();
    }

    // Note head (rich crimson ink highlight)
    ctx.fillStyle = '#7A1922';
    ctx.beginPath();
    ctx.ellipse(n.x, n.y, 13, 10, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Note stem
    ctx.strokeStyle = '#2B1A12';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(n.x + 11, n.y);
    ctx.lineTo(n.x + 11, n.y - 68);
    ctx.stroke();

    // Order badge above staff
    ctx.fillStyle = '#1E3C66';
    ctx.beginPath();
    ctx.arc(n.x, staffTop - 36, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8F0DC';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(n.order, n.x, staffTop - 35);

    // Clear note name & Roman numeral below staff
    ctx.fillStyle = '#2B1B12';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(n.name, n.x, staffTop + 170);
    ctx.fillStyle = '#8C2029';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(n.roman, n.x, staffTop + 198);
  }

  // Summary clue box at bottom
  ctx.fillStyle = 'rgba(122, 25, 34, 0.08)';
  ctx.fillRect(54, 464, 404, 114);
  ctx.strokeStyle = '#9C7332';
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 464, 404, 114);

  ctx.fillStyle = '#2B1B12';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Dó · Mi · Sol · Fá · Lá', 256, 502);
  ctx.fillStyle = '#7A1922';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('I  →  III  →  V  →  IV  →  VI', 256, 540);
  ctx.fillStyle = '#523B26';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('"Abre a caixa de ressonância do Piano Erard"', 256, 566);

  const tex = toTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createMirrorMercuryTexture(): THREE.CanvasTexture {
  const size = 512;
  const rng = mulberry32(188424);
  const [canvas, ctx] = makeCanvas(size, size);

  // Silvered antique mercury glass gradient
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#5E7278');
  grad.addColorStop(0.28, '#B8CCD0');
  grad.addColorStop(0.52, '#DFF2F0');
  grad.addColorStop(0.76, '#7DA29E');
  grad.addColorStop(1, '#3B4F54');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Rippling liquid-mercury & Moura emerald concentric waves
  const cx = size * 0.5;
  const cy = size * 0.48;
  for (let i = 1; i <= 9; i++) {
    const r = i * 32;
    ctx.strokeStyle =
      i % 2 === 0
        ? 'rgba(72, 214, 174, 0.24)'
        : 'rgba(235, 248, 255, 0.34)';
    ctx.lineWidth = i % 2 === 0 ? 5 : 3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 0.85, r * 1.15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle vertical liquid distortion streaks
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(22, 46, 48, 0.1)';
    ctx.fillRect(rng() * size, 0, 3 + rng() * 10, size);
  }

  // Aged silver foxing vignette around edges
  const vig = ctx.createRadialGradient(cx, cy, 130, cx, cy, 330);
  vig.addColorStop(0, 'rgba(255,255,255,0)');
  vig.addColorStop(0.78, 'rgba(30, 36, 38, 0.22)');
  vig.addColorStop(1, 'rgba(18, 20, 22, 0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);

  return toTexture(canvas, 1, 1, true);
}

function createRelogioDialTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size * 0.56;

  // Tarnished brass square spandrel plate
  ctx.fillStyle = '#B08738';
  ctx.fillRect(0, 0, size, size);

  // Painted indigo solstice moon-phase arch at top
  ctx.fillStyle = '#132444';
  ctx.beginPath();
  ctx.arc(cx, 132, 108, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#E6C26B';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Golden full solstice moon & stars
  ctx.fillStyle = '#F6D986';
  ctx.beginPath();
  ctx.arc(cx, 96, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E8EEF8';
  for (const [sx, sy] of [
    [cx - 62, 86],
    [cx + 62, 86],
    [cx - 42, 62],
    [cx + 44, 60],
  ]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cream porcelain chapter ring
  ctx.fillStyle = '#F3EBDA';
  ctx.beginPath();
  ctx.arc(cx, cy, 178, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2B2016';
  ctx.lineWidth = 6;
  ctx.stroke();

  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#1C1612';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 12;
    ctx.fillText(romans[i], cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
  }

  ctx.fillStyle = '#7A1A22';
  ctx.font = 'italic bold 16px Georgia, serif';
  ctx.fillText('SÃO JOÃO · 00:00', cx, cy + 62);

  const tex = toTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createStainedGlassChapelTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 1024;
  const [canvas, ctx] = makeCanvas(w, h);

  // Deep midnight-indigo gothic glass base
  ctx.fillStyle = '#0E1F42';
  ctx.fillRect(0, 0, w, h);

  // Jewel-toned diamond quarries
  const step = 64;
  const jewelColors = ['#183E7A', '#22529A', '#6E1728', '#1C5E4E', '#B8892E', '#2A4E8C'];
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const idx = ((x / step) * 3 + (y / step) * 5) % jewelColors.length;
      ctx.fillStyle = jewelColors[idx];
      ctx.beginPath();
      ctx.moveTo(x + step / 2, y + 3);
      ctx.lineTo(x + step - 3, y + step / 2);
      ctx.lineTo(x + step / 2, y + step - 3);
      ctx.lineTo(x + 3, y + step / 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#111012';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }

  // Luminous golden solstice rose & silver processional cross in upper lancet
  const cx = w / 2;
  const cy = 280;
  const halo = ctx.createRadialGradient(cx, cy, 24, cx, cy, 195);
  halo.addColorStop(0, 'rgba(255, 224, 128, 0.92)');
  halo.addColorStop(0.5, 'rgba(224, 168, 56, 0.58)');
  halo.addColorStop(1, 'rgba(24, 62, 122, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 195, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#121014';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 136, 0, Math.PI * 2);
  ctx.stroke();

  // Stained-glass cross emblem
  ctx.fillStyle = '#F6D884';
  ctx.fillRect(cx - 24, 430, 48, 360);
  ctx.fillRect(cx - 120, 520, 240, 46);
  ctx.strokeStyle = '#121014';
  ctx.lineWidth = 8;
  ctx.strokeRect(cx - 24, 430, 48, 360);
  ctx.strokeRect(cx - 120, 520, 240, 46);

  // Heavy outer Gothic lead border
  ctx.strokeStyle = '#141216';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, w - 22, h - 22);

  const tex = toTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createConfessionLetterTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 640);
  const rng = mulberry32(188430);

  ctx.fillStyle = '#E4D8BC';
  ctx.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = 'rgba(120, 96, 62, 0.09)';
    ctx.beginPath();
    ctx.arc(rng() * 512, rng() * 640, 8 + rng() * 30, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#4A3828';
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 22, 468, 596);

  ctx.fillStyle = '#2B1F16';
  ctx.textAlign = 'center';
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText('CONFISSÃO DO PADRE BALTAZAR', 256, 78);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText('Cripta de Val-da-Névoa · 1879', 256, 110);

  ctx.textAlign = 'left';
  ctx.font = 'italic 18px Georgia, serif';
  const lines = [
    'Perdoa-me, Senhor, a missa que',
    'não ousei concluir.',
    '',
    'A Procissão das Almas vagueia',
    'enquanto a Capela não for limpa:',
    '',
    '1. Ata Alecrim ao Incenso da Cripta.',
    '2. Queima o Feixe no Braseiro do Altar.',
    '3. Dobra o Sino da Capela TRÊS vezes.',
    '',
    'Apaga o candeeiro ou entra no',
    'Signo-Saimão quando a Companha',
    'passar. — Pe. Baltazar',
  ];
  lines.forEach((line, idx) => {
    ctx.fillText(line, 48, 168 + idx * 32);
  });

  const tex = toTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createAfonsoDiaryTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 640);
  const rng = mulberry32(188431);

  ctx.fillStyle = '#EAE0CA';
  ctx.fillRect(0, 0, 512, 640);
  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = 'rgba(72, 92, 78, 0.08)';
    ctx.beginPath();
    ctx.arc(rng() * 512, rng() * 640, 8 + rng() * 28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#1E3F33';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, 472, 600);

  ctx.fillStyle = '#1D2924';
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('DIÁRIO DE DOM AFONSO', 256, 78);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText('O Sétimo Filho · Sala Verde', 256, 110);

  ctx.textAlign = 'left';
  ctx.font = 'italic 18px Georgia, serif';
  const lines = [
    'O luar da Véspera de São João',
    'rasga-me os ossos. Cerra os',
    'cortinados verdes para me deter.',
    '',
    'Dois caminhos quebram o meu fado:',
    '• A Casaca de Veludo no Torreão:',
    '  vira-a do avesso e queima-a',
    '  na lareira!',
    '• Ou a Lanceta de Prata da botica:',
    '  faz-me sangue ao aproximar-me.',
    '',
    'Alinha depois a Esfera Mestre',
    'no Torreão com o meu Anel (IV).',
  ];
  lines.forEach((line, idx) => {
    ctx.fillText(line, 48, 166 + idx * 32);
  });

  const tex = toTexture(canvas, 1, 1, true);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createPalaceTextures(): PalaceTextures {
  return {
    azulejoDado: createAzulejoDadoTextures(),
    azulejoPuzzleTiles: createAzulejoPuzzleTileTextures(),
    pedraLioz: createPedraLiozTextures(),
    parquet: createParquetTextures(),
    pauSanto: createPauSantoTextures(),
    damaskBlue: createDamaskTextures('#1F3B5C', '#142842', '#355B86', 188405),
    damaskCrimson: createDamaskTextures('#5C1620', '#3C0C13', '#842632', 188406),
    estuqueCeiling: createEstuqueCeilingTextures(),
    plasterWhite: createWhitewashPlasterTextures(),
    daguerreotype: createDaguerreotypeTexture(),
    parchmentLetter: createParchmentLetterTexture(),
    watchDial: createWatchDialTexture(),
    watchInscription: createWatchInscriptionTexture(),
    carpet: createCarpetTexture(),
    bookSpines: createBookSpinesTexture(),
    globeMap: createGlobeMapTexture(),
    dustParticle: createDustParticleTexture(),
    marbleCheckered: createMarbleCheckeredTextures(),
    vaultStone: createVaultStoneTextures(),
    cisternaWater: createCisternaWaterTexture(),
    signoMedallion: createSignoMedallionTexture(),
    modinhaSheet: createModinhaSheetTexture(),
    mirrorMercury: createMirrorMercuryTexture(),
    relogioDial: createRelogioDialTexture(),
    damaskGreen: createDamaskTextures('#1E3F33', '#122920', '#356B57', 188429),
    stainedGlassChapel: createStainedGlassChapelTexture(),
    confessionLetter: createConfessionLetterTexture(),
    afonsoDiaryPage: createAfonsoDiaryTexture(),
  };
}
