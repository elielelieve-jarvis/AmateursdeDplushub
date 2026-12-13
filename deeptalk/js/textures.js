/**
 * DeepTalk · Le Refuge — Générateur de Textures Procédurales PBR HD (V7 ULTRA)
 * Génère les maps Albedo + Bump + Roughness pour le bois de mélèze (avec nœuds),
 * les pierres sèches moussues, les bardeaux vieillis, la brique réfractaire,
 * ainsi que la surface lunaire, le tableau alpin, le tapis et les sprites de lueur/fumée.
 */

import * as THREE from 'three';

function makeCanvasTriple(size = 512) {
  const cCol = document.createElement('canvas');
  cCol.width = cCol.height = size;
  const cBmp = document.createElement('canvas');
  cBmp.width = cBmp.height = size;
  const cRgh = document.createElement('canvas');
  cRgh.width = cRgh.height = size;
  return {
    cCol,
    ctxC: cCol.getContext('2d'),
    cBmp,
    ctxB: cBmp.getContext('2d'),
    cRgh,
    ctxR: cRgh.getContext('2d')
  };
}

/**
 * Génère un pack bois alpin réaliste (veines organiques, nœuds, chanfreins, rugosité variée).
 */
function createWoodPack(baseHex, grainHex, plankCount = 8, knotChance = 0.55) {
  const { cCol, ctxC, cBmp, ctxB, cRgh, ctxR } = makeCanvasTriple(512);
  ctxC.fillStyle = baseHex;
  ctxC.fillRect(0, 0, 512, 512);
  ctxB.fillStyle = '#cfcfcf';
  ctxB.fillRect(0, 0, 512, 512);
  ctxR.fillStyle = '#c8c8c8';
  ctxR.fillRect(0, 0, 512, 512);

  const ph = 512 / plankCount;

  for (let i = 0; i < plankCount; i++) {
    const y0 = i * ph;
    // Légère nuance naturelle d'une planche à l'autre
    const toneShift = (i % 3 === 0 ? 1 : i % 3 === 1 ? -1 : 0.35);
    ctxC.fillStyle = toneShift > 0 ? 'rgba(255,242,218,0.065)' : 'rgba(34,16,4,0.075)';
    ctxC.fillRect(0, y0, 512, ph);
    ctxR.fillStyle = toneShift > 0 ? 'rgba(220,220,220,0.22)' : 'rgba(155,155,155,0.22)';
    ctxR.fillRect(0, y0, 512, ph);

    // Fibres du bois ondulées
    for (let g = 0; g < 26; g++) {
      const gy = y0 + Math.random() * ph;
      const wave1 = (Math.random() - 0.5) * 10;
      const wave2 = (Math.random() - 0.5) * 10;
      ctxC.strokeStyle = grainHex;
      ctxC.globalAlpha = 0.07 + Math.random() * 0.16;
      ctxC.lineWidth = 0.8 + Math.random() * 1.9;
      ctxC.beginPath();
      ctxC.moveTo(0, gy);
      ctxC.bezierCurveTo(170, gy + wave1, 340, gy + wave2, 512, gy);
      ctxC.stroke();

      ctxB.strokeStyle = '#929292';
      ctxB.globalAlpha = 0.22;
      ctxB.lineWidth = 1.1;
      ctxB.beginPath();
      ctxB.moveTo(0, gy);
      ctxB.bezierCurveTo(170, gy + wave1, 340, gy + wave2, 512, gy);
      ctxB.stroke();

      ctxR.strokeStyle = '#a4a4a4';
      ctxR.globalAlpha = 0.18;
      ctxR.beginPath();
      ctxR.moveTo(0, gy);
      ctxR.lineTo(512, gy);
      ctxR.stroke();
    }

    // Nœuds de mélèze réalistes
    if (Math.random() < knotChance) {
      const kx = 56 + Math.random() * 400;
      const ky = y0 + ph * (0.28 + Math.random() * 0.44);
      const krx = 7 + Math.random() * 9;
      const kry = Math.min(ph * 0.26, 3.5 + Math.random() * 4.5);
      ctxC.globalAlpha = 0.42;
      ctxC.fillStyle = grainHex;
      ctxC.beginPath();
      ctxC.ellipse(kx, ky, krx, kry, 0, 0, Math.PI * 2);
      ctxC.fill();
      ctxC.globalAlpha = 0.55;
      ctxC.strokeStyle = '#241206';
      ctxC.lineWidth = 1.4;
      ctxC.beginPath();
      ctxC.ellipse(kx, ky, krx * 0.65, kry * 0.6, 0, 0, Math.PI * 2);
      ctxC.stroke();
      ctxB.globalAlpha = 0.45;
      ctxB.fillStyle = '#505050';
      ctxB.beginPath();
      ctxB.ellipse(kx, ky, krx * 0.8, kry * 0.8, 0, 0, Math.PI * 2);
      ctxB.fill();
    }

    ctxC.globalAlpha = 1;
    ctxB.globalAlpha = 1;
    ctxR.globalAlpha = 1;

    // Rainure chanfreinée entre planches + léger filet de lumière sur l'arête
    ctxC.fillStyle = 'rgba(24, 12, 4, 0.62)';
    ctxC.fillRect(0, y0, 512, 3.2);
    ctxC.fillStyle = 'rgba(255, 240, 215, 0.10)';
    ctxC.fillRect(0, y0 + 3.2, 512, 1.5);

    ctxB.fillStyle = '#181818';
    ctxB.fillRect(0, y0, 512, 4.5);
    ctxR.fillStyle = '#f2f2f2';
    ctxR.fillRect(0, y0, 512, 4.5);
  }
  return { cCol, cBmp, cRgh };
}

/**
 * Génère un appareillage de pierres sèches alpines avec mortier creux, micro-grain et lichen subtil.
 */
function createStonePack() {
  const { cCol, ctxC, cBmp, ctxB, cRgh, ctxR } = makeCanvasTriple(512);
  ctxC.fillStyle = '#47443f';
  ctxC.fillRect(0, 0, 512, 512);
  ctxB.fillStyle = '#1d1d1d';
  ctxB.fillRect(0, 0, 512, 512);
  ctxR.fillStyle = '#f4f4f4';
  ctxR.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rh = 512 / rows;

  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -38;
    while (x < 512) {
      const w = 52 + Math.random() * 58;
      const s = 104 + Math.floor(Math.random() * 56);
      const warm = Math.floor(Math.random() * 18) - 4;

      const grad = ctxC.createLinearGradient(x, r * rh, x, (r + 1) * rh);
      grad.addColorStop(0, `rgb(${s + warm + 10}, ${s + Math.floor(warm * 0.6) + 8}, ${s + 6})`);
      grad.addColorStop(1, `rgb(${s + warm - 10}, ${s + Math.floor(warm * 0.6) - 10}, ${s - 12})`);
      ctxC.fillStyle = grad;
      ctxC.beginPath();
      ctxC.roundRect(x + 3.5, r * rh + 3.5, w - 7, rh - 7, 8);
      ctxC.fill();

      // Micro-grain minéral + légère touche de mousse/lichen
      for (let d = 0; d < 18; d++) {
        ctxC.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(20,20,25,0.12)';
        ctxC.fillRect(x + 6 + Math.random() * (w - 14), r * rh + 6 + Math.random() * (rh - 14), 3, 3);
      }
      if (Math.random() < 0.16) {
        ctxC.fillStyle = 'rgba(78, 108, 56, 0.28)';
        ctxC.beginPath();
        ctxC.arc(x + 12 + Math.random() * (w - 24), r * rh + 12 + Math.random() * (rh - 24), 5 + Math.random() * 6, 0, Math.PI * 2);
        ctxC.fill();
      }

      const bv = 195 + Math.floor(Math.random() * 48);
      ctxB.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
      ctxB.beginPath();
      ctxB.roundRect(x + 4, r * rh + 4, w - 8, rh - 8, 8);
      ctxB.fill();

      const rv = 175 + Math.floor(Math.random() * 45);
      ctxR.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
      ctxR.beginPath();
      ctxR.roundRect(x + 4, r * rh + 4, w - 8, rh - 8, 8);
      ctxR.fill();

      x += w;
    }
  }
  return { cCol, cBmp, cRgh };
}

/**
 * Génère des bardeaux de mélèze/tavaillons alpins vieillis avec ombres portées et variation de patine.
 */
function createShinglePack() {
  const { cCol, ctxC, cBmp, ctxB, cRgh, ctxR } = makeCanvasTriple(512);
  ctxC.fillStyle = '#261f1b';
  ctxC.fillRect(0, 0, 512, 512);
  ctxB.fillStyle = '#222222';
  ctxB.fillRect(0, 0, 512, 512);
  ctxR.fillStyle = '#e5e5e5';
  ctxR.fillRect(0, 0, 512, 512);

  const rows = 12;
  const cols = 10;
  const rh = 512 / rows;
  const cw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + (r % 2) * (cw * 0.5);
      const y = r * rh;
      const v = 48 + Math.floor(Math.random() * 32);
      const silver = Math.random() < 0.22 ? 12 : 0; // Patine gris argenté du bois d'altitude
      ctxC.fillStyle = `rgb(${v + 12 + silver}, ${v + 6 + silver}, ${v + silver})`;
      ctxC.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);

      // Grain vertical du bardeau
      ctxC.fillStyle = 'rgba(0,0,0,0.16)';
      ctxC.fillRect(x + cw * 0.35, y + 2, 1.5, rh - 5);
      ctxC.fillStyle = 'rgba(255,255,255,0.06)';
      ctxC.fillRect(x + 2, y + 2, cw - 4, 2);
      ctxC.fillStyle = 'rgba(0,0,0,0.48)';
      ctxC.fillRect(x, y + rh - 4, cw, 4);

      const bv = 190 + Math.floor(Math.random() * 45);
      ctxB.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
      ctxB.fillRect(x + 2, y + 2, cw - 4, rh - 5);

      const rv = 185 + Math.floor(Math.random() * 45);
      ctxR.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
      ctxR.fillRect(x + 2, y + 2, cw - 4, rh - 5);
    }
  }
  return { cCol, cBmp, cRgh };
}

/**
 * Génère de la brique réfractaire patinée par la suie pour l'âtre de la cheminée.
 */
function createBrickPack() {
  const { cCol, ctxC, cBmp, ctxB, cRgh, ctxR } = makeCanvasTriple(512);
  ctxC.fillStyle = '#201c1a';
  ctxC.fillRect(0, 0, 512, 512);
  ctxB.fillStyle = '#282828';
  ctxB.fillRect(0, 0, 512, 512);
  ctxR.fillStyle = '#f0f0f0';
  ctxR.fillRect(0, 0, 512, 512);

  const rows = 10;
  const cols = 5;
  const rh = 512 / rows;
  const cw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + (r % 2) * (cw * 0.5);
      const y = r * rh;
      const v = 44 + Math.floor(Math.random() * 28);
      ctxC.fillStyle = `rgb(${v + 28}, ${v + 9}, ${v + 2})`;
      ctxC.fillRect(x + 3, y + 3, cw - 6, rh - 6);
      ctxB.fillStyle = '#cccccc';
      ctxB.fillRect(x + 3, y + 3, cw - 6, rh - 6);
      ctxR.fillStyle = '#d8d8d8';
      ctxR.fillRect(x + 3, y + 3, cw - 6, rh - 6);
    }
  }
  // Patine de suie en haut de l'âtre
  const soot = ctxC.createLinearGradient(0, 0, 0, 260);
  soot.addColorStop(0, 'rgba(10, 8, 7, 0.65)');
  soot.addColorStop(1, 'rgba(10, 8, 7, 0.0)');
  ctxC.fillStyle = soot;
  ctxC.fillRect(0, 0, 512, 260);

  return { cCol, cBmp, cRgh };
}

/**
 * Tapis alpin tissé chaleureux avec motifs géométriques traditionnels.
 */
export function createRugTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8b2f24';
  ctx.fillRect(0, 0, 512, 512);

  // Trame de laine subtile
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,245,230,0.04)' : 'rgba(20,5,0,0.05)';
    ctx.fillRect(0, y, 512, 2);
  }

  ctx.strokeStyle = '#efe0c6';
  ctx.lineWidth = 14;
  ctx.strokeRect(24, 24, 464, 464);
  ctx.strokeStyle = '#d89f3c';
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, 416, 416);

  ctx.fillStyle = '#efe0c6';
  for (let y = 110; y <= 402; y += 73) {
    for (let x = 110; x <= 402; x += 73) {
      ctx.beginPath();
      ctx.moveTo(x, y - 19);
      ctx.lineTo(x + 19, y);
      ctx.lineTo(x, y + 19);
      ctx.lineTo(x - 19, y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#c85a32';
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#efe0c6';
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * Nuage de fumée / brume organique doux à plusieurs lobes.
 */
export function createSmokeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  [
    { x: 128, y: 128, r: 100, a: 0.34 },
    { x: 96, y: 112, r: 68, a: 0.24 },
    { x: 158, y: 118, r: 66, a: 0.22 },
    { x: 126, y: 156, r: 60, a: 0.18 }
  ].forEach((p) => {
    const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.r);
    g.addColorStop(0, `rgba(255,255,255,${p.a})`);
    g.addColorStop(0.55, `rgba(255,255,255,${p.a * 0.45})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Sprite de halo lumineux doux (soleil, lune, lanternes, braises volantes, astrolabe).
 */
export function createGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 124);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.18, 'rgba(255, 252, 240, 0.72)');
  g.addColorStop(0.45, 'rgba(255, 242, 215, 0.22)');
  g.addColorStop(1.0, 'rgba(255, 240, 210, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Texture lunaire réaliste (mers sombres + cratères lumineux).
 */
export function createMoonTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7edf7';
  ctx.fillRect(0, 0, 512, 512);

  // Mers lunaires (zones gris-bleu subtiles)
  const maria = [
    [170, 190, 90, 0.24],
    [290, 165, 78, 0.20],
    [335, 260, 84, 0.22],
    [210, 310, 68, 0.16],
    [130, 280, 58, 0.15]
  ];
  maria.forEach(([x, y, r, a]) => {
    const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, `rgba(115, 130, 155, ${a})`);
    g.addColorStop(1, 'rgba(115, 130, 155, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Cratères détaillés
  let seed = 7331;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 65; i++) {
    const cx = rnd() * 512;
    const cy = rnd() * 512;
    const cr = 3 + rnd() * 18;
    ctx.fillStyle = 'rgba(105, 118, 138, 0.16)';
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx - 1, cy - 1, cr * 0.92, -0.4, 2.2);
    ctx.stroke();
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Tableau paysager peint pour le manteau de la cheminée du chalet.
 */
export function createPaintingTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d');

  const skyG = ctx.createLinearGradient(0, 0, 0, 210);
  skyG.addColorStop(0, '#2a4a7c');
  skyG.addColorStop(0.55, '#c9785d');
  skyG.addColorStop(1, '#f7c580');
  ctx.fillStyle = skyG;
  ctx.fillRect(0, 0, 512, 320);

  // Soleil doré
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(330, 115, 26, 0, Math.PI * 2);
  ctx.fill();

  // Chaîne lointaine
  ctx.fillStyle = '#536280';
  ctx.beginPath();
  ctx.moveTo(0, 220);
  ctx.lineTo(95, 115);
  ctx.lineTo(185, 175);
  ctx.lineTo(280, 95);
  ctx.lineTo(395, 165);
  ctx.lineTo(512, 118);
  ctx.lineTo(512, 320);
  ctx.lineTo(0, 320);
  ctx.closePath();
  ctx.fill();

  // Neige dorée sur les versants éclairés
  ctx.fillStyle = 'rgba(255, 232, 198, 0.65)';
  ctx.beginPath();
  ctx.moveTo(280, 95);
  ctx.lineTo(325, 138);
  ctx.lineTo(270, 148);
  ctx.closePath();
  ctx.fill();

  // Crête boisée avant-plan
  ctx.fillStyle = '#243c2c';
  ctx.beginPath();
  ctx.moveTo(0, 255);
  ctx.quadraticCurveTo(180, 200, 340, 245);
  ctx.quadraticCurveTo(440, 220, 512, 235);
  ctx.lineTo(512, 320);
  ctx.lineTo(0, 320);
  ctx.closePath();
  ctx.fill();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const PACKS = {
  larch: createWoodPack('#be8148', '#683b18', 10, 0.65),
  darkWood: createWoodPack('#4b2e1b', '#221308', 6, 0.45),
  deck: createWoodPack('#9d6d41', '#56361c', 12, 0.55),
  parquet: createWoodPack('#c98e54', '#7b4d24', 14, 0.35),
  stone: createStonePack(),
  shingle: createShinglePack(),
  brick: createBrickPack()
};

/**
 * Retourne un MeshStandardMaterial PBR complet (Albedo + Bump + Roughness + Anisotropie).
 */
export function getPropMat(packName, repX, repY, roughness = 0.85, bumpScale = 0.035) {
  const p = PACKS[packName];
  const rx = Math.max(0.25, repX);
  const ry = Math.max(0.25, repY);

  const map = new THREE.CanvasTexture(p.cCol);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(rx, ry);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bump = new THREE.CanvasTexture(p.cBmp);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(rx, ry);
  bump.anisotropy = 4;

  const rough = new THREE.CanvasTexture(p.cRgh);
  rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(rx, ry);

  return new THREE.MeshStandardMaterial({
    map,
    bumpMap: bump,
    bumpScale,
    roughnessMap: rough,
    roughness
  });
}

/**
 * Helper rapide de création de boîte texturée avec ombres.
 */
export function addBox(parent, w, h, d, mat, x, y, z, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
