/**
 * DeepTalk · Le Refuge — Générateur de Textures Procédurales HD & Bump Maps
 * Génère en mémoire les textures bois, pierre sèche, bardeaux, brique, tapis et fumée.
 */

import * as THREE from 'three';

function makeCanvasPair(size = 512) {
  const cCol = document.createElement('canvas');
  cCol.width = cCol.height = size;
  const cBmp = document.createElement('canvas');
  cBmp.width = cBmp.height = size;
  return { cCol, ctxC: cCol.getContext('2d'), cBmp, ctxB: cBmp.getContext('2d') };
}

function createWoodPack(baseHex, grainHex, plankCount = 8) {
  const { cCol, ctxC, cBmp, ctxB } = makeCanvasPair(512);
  ctxC.fillStyle = baseHex;
  ctxC.fillRect(0, 0, 512, 512);
  ctxB.fillStyle = '#c8c8c8';
  ctxB.fillRect(0, 0, 512, 512);
  const ph = 512 / plankCount;

  for (let i = 0; i < plankCount; i++) {
    const y0 = i * ph;
    ctxC.fillStyle = i % 2 === 0 ? 'rgba(255,245,225,0.05)' : 'rgba(40,20,5,0.06)';
    ctxC.fillRect(0, y0, 512, ph);

    for (let g = 0; g < 20; g++) {
      const gy = y0 + Math.random() * ph;
      ctxC.strokeStyle = grainHex;
      ctxC.globalAlpha = 0.08 + Math.random() * 0.14;
      ctxC.lineWidth = 1 + Math.random() * 1.6;
      ctxC.beginPath();
      ctxC.moveTo(0, gy);
      ctxC.bezierCurveTo(
        170,
        gy + (Math.random() - 0.5) * 9,
        340,
        gy + (Math.random() - 0.5) * 9,
        512,
        gy
      );
      ctxC.stroke();

      ctxB.strokeStyle = '#999';
      ctxB.globalAlpha = 0.18;
      ctxB.lineWidth = 1.2;
      ctxB.beginPath();
      ctxB.moveTo(0, gy);
      ctxB.lineTo(512, gy);
      ctxB.stroke();
    }
    ctxC.globalAlpha = 1;
    ctxB.globalAlpha = 1;
    ctxC.fillStyle = 'rgba(28, 15, 6, 0.52)';
    ctxC.fillRect(0, y0, 512, 3);
    ctxB.fillStyle = '#202020';
    ctxB.fillRect(0, y0, 512, 4);
  }
  return { cCol, cBmp };
}

function createStonePack() {
  const { cCol, ctxC, cBmp, ctxB } = makeCanvasPair(512);
  ctxC.fillStyle = '#524f4a';
  ctxC.fillRect(0, 0, 512, 512);
  ctxB.fillStyle = '#282828';
  ctxB.fillRect(0, 0, 512, 512);
  const rows = 8;
  const rh = 512 / rows;

  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -36;
    while (x < 512) {
      const w = 52 + Math.random() * 54;
      const s = 108 + Math.floor(Math.random() * 52);
      const warm = Math.floor(Math.random() * 14);
      ctxC.fillStyle = `rgb(${s + warm}, ${s + Math.floor(warm * 0.6)}, ${s - 3})`;
      ctxC.beginPath();
      ctxC.roundRect(x + 3.5, r * rh + 3.5, w - 7, rh - 7, 7);
      ctxC.fill();

      const bv = 190 + Math.floor(Math.random() * 50);
      ctxB.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
      ctxB.beginPath();
      ctxB.roundRect(x + 4, r * rh + 4, w - 8, rh - 8, 7);
      ctxB.fill();
      x += w;
    }
  }
  return { cCol, cBmp };
}

function createShinglePack() {
  const { cCol, ctxC, cBmp, ctxB } = makeCanvasPair(512);
  ctxC.fillStyle = '#2c2521';
  ctxC.fillRect(0, 0, 512, 512);
  ctxB.fillStyle = '#303030';
  ctxB.fillRect(0, 0, 512, 512);
  const rows = 12;
  const cols = 10;
  const rh = 512 / rows;
  const cw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + (r % 2) * (cw * 0.5);
      const y = r * rh;
      const v = 50 + Math.floor(Math.random() * 26);
      ctxC.fillStyle = `rgb(${v + 12}, ${v + 5}, ${v})`;
      ctxC.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
      ctxC.fillStyle = 'rgba(0,0,0,0.42)';
      ctxC.fillRect(x, y + rh - 3.5, cw, 3.5);
      ctxB.fillStyle = '#d4d4d4';
      ctxB.fillRect(x + 2, y + 2, cw - 4, rh - 5);
    }
  }
  return { cCol, cBmp };
}

function createBrickPack() {
  const { cCol, ctxC, cBmp, ctxB } = makeCanvasPair(512);
  ctxC.fillStyle = '#25211f';
  ctxC.fillRect(0, 0, 512, 512);
  ctxB.fillStyle = '#303030';
  ctxB.fillRect(0, 0, 512, 512);
  const rows = 10;
  const cols = 5;
  const rh = 512 / rows;
  const cw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + (r % 2) * (cw * 0.5);
      const y = r * rh;
      const v = 48 + Math.floor(Math.random() * 24);
      ctxC.fillStyle = `rgb(${v + 24}, ${v + 8}, ${v})`;
      ctxC.fillRect(x + 3, y + 3, cw - 6, rh - 6);
      ctxB.fillStyle = '#c8c8c8';
      ctxB.fillRect(x + 3, y + 3, cw - 6, rh - 6);
    }
  }
  return { cCol, cBmp };
}

export function createRugTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8b3326';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#efe0c6';
  ctx.lineWidth = 14;
  ctx.strokeRect(24, 24, 464, 464);
  ctx.strokeStyle = '#d49a3a';
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, 416, 416);
  ctx.fillStyle = '#efe0c6';

  for (let y = 110; y <= 402; y += 73) {
    for (let x = 110; x <= 402; x += 73) {
      ctx.beginPath();
      ctx.moveTo(x, y - 18);
      ctx.lineTo(x + 18, y);
      ctx.lineTo(x, y + 18);
      ctx.lineTo(x - 18, y);
      ctx.closePath();
      ctx.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createSmokeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  [
    { x: 128, y: 128, r: 96, a: 0.34 },
    { x: 100, y: 112, r: 66, a: 0.25 },
    { x: 156, y: 118, r: 64, a: 0.23 }
  ].forEach((p) => {
    const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.r);
    g.addColorStop(0, `rgba(255,255,255,${p.a})`);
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

export const PACKS = {
  larch: createWoodPack('#b97d46', '#6b3e1b', 10),
  darkWood: createWoodPack('#4b2f1c', '#26160b', 6),
  deck: createWoodPack('#9c6d42', '#59391e', 12),
  parquet: createWoodPack('#c48b52', '#7a4d25', 14),
  stone: createStonePack(),
  shingle: createShinglePack(),
  brick: createBrickPack()
};

/**
 * Retourne un MeshStandardMaterial avec répétition UV proportionnelle et Bump Map.
 */
export function getPropMat(packName, repX, repY, roughness = 0.82, bumpScale = 0.03) {
  const p = PACKS[packName];
  const map = new THREE.CanvasTexture(p.cCol);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(Math.max(0.25, repX), Math.max(0.25, repY));
  map.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(p.cBmp);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(Math.max(0.25, repX), Math.max(0.25, repY));

  return new THREE.MeshStandardMaterial({
    map,
    bumpMap: bump,
    bumpScale,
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
