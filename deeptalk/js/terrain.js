/**
 * DeepTalk · Le Refuge — Socle Mathématique, Relief Alpin & Collisions (V9.2 Corrigé)
 * Module pur sans dépendance cyclique : importable par world.js, chalet.js, easels.js, exploration.js et main.js.
 */

import * as THREE from 'three';

// Constantes d'altitude du plateau, du plancher du chalet et du lac glaciaire
export const PLATEAU_Y = 12.0;
export const CHALET_FLOOR_Y = PLATEAU_Y + 0.58;
export const LAKE_Y = -32.0;

// Registre de surfaces praticables surélevées (pont suspendu, ponton, pierres sautées, passerelles)
const WALKABLE_SURFACES = [];

/**
 * Enregistre une surface praticable (fn(x, z) -> hauteur Y ou null si hors zone).
 */
export function registerWalkableSurface(fn) {
  WALKABLE_SURFACES.push(fn);
}

// Table de permutation déterministe (graine fixe = relief identique chez tous les joueurs)
const PERM = new Uint8Array(512);
(() => {
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  let seed = 42195;
  for (let i = 255; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    const t = p[i];
    p[i] = p[j];
    p[j] = t;
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
})();

export const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function grad2(h, x, y) {
  const g = h & 7;
  const u = g < 4 ? x : y;
  const v = g < 4 ? y : x;
  return ((g & 1) ? -u : u) + ((g & 2) ? -2.0 * v : 2.0 * v);
}

/**
 * Bruit de Perlin 2D déterministe.
 */
export function noise2D(x, y) {
  const X = Math.floor(x) & 255;
  const Y = Math.floor(y) & 255;
  const xf = x - Math.floor(x);
  const yf = y - Math.floor(y);
  const u = fade(xf);
  const v = fade(yf);
  const aa = PERM[PERM[X] + Y];
  const ab = PERM[PERM[X] + Y + 1];
  const ba = PERM[PERM[X + 1] + Y];
  const bb = PERM[PERM[X + 1] + Y + 1];
  return (
    lerp(
      lerp(grad2(aa, xf, yf), grad2(ba, xf - 1, yf), u),
      lerp(grad2(ab, xf, yf - 1), grad2(bb, xf - 1, yf - 1), u),
      v
    ) * 0.45
  );
}

/**
 * Bruit fractal multi-octaves (FBM) pour les ondulations naturelles du terrain et des bouquets de fleurs.
 */
export function fbm(x, y, oct = 4) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < oct; i++) {
    val += amp * noise2D(x * freq, y * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return val;
}

/**
 * Bruit de crêtes acérées (Ridged Multifractal) pour les pics alpins.
 */
export function ridgeNoise(x, y, oct = 4) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < oct; i++) {
    const n = 1.0 - Math.abs(noise2D(x * freq, y * freq));
    val += amp * n * n;
    freq *= 2.05;
    amp *= 0.5;
  }
  return val;
}

/**
 * Distance euclidienne 2D entre un point (px, pz) et le segment [A, B].
 */
export function distSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const denom = vx * vx + vz * vz;
  if (denom < 1e-8) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / denom));
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

/**
 * Distance au sentier qui relie le chalet, le Belvédère, le feu de camp
 * et les grands circuits d'exploration (pont, tunnel, lac, sommets, sanctuaires).
 */
export function distToPath(x, z) {
  return Math.min(
    distSeg(x, z, 0, -7.2, -13.5, -16.5),
    distSeg(x, z, 0, -7.2, 8.8, -8.2),
    // Vers le Pont Suspendu & le Tunnel
    distSeg(x, z, -13.5, -16.5, -34, -26),
    distSeg(x, z, -62, -56, -72, -84),
    distSeg(x, z, -72, -84, -72, -114),
    distSeg(x, z, -72, -114, -58, -118),
    // Descente vers le Ponton du Lac
    distSeg(x, z, -13.5, -16.5, -8, -42),
    distSeg(x, z, -8, -42, 2, -68),
    // Montée vers le Col du Printemps & les deux sommets d'en face
    distSeg(x, z, -20, -152, 6, -170),
    distSeg(x, z, 6, -170, -24, -192),
    distSeg(x, z, -24, -192, -5, -212),
    distSeg(x, z, -5, -212, -40, -224),
    distSeg(x, z, -40, -224, -74, -236),
    distSeg(x, z, -5, -212, 26, -226),
    distSeg(x, z, 26, -226, 58, -242),
    // Forêt secrète derrière le chalet & Promontoire Est
    distSeg(x, z, 8.8, -8.2, 18, 12),
    distSeg(x, z, 18, 12, 24, 44),
    distSeg(x, z, 8.8, -8.2, 28, -22),
    distSeg(x, z, 28, -22, 48, -32)
  );
}

/**
 * Retourne l'altitude exacte du terrain naturel à la position (x, z).
 * Inclut le massif alpin sculpté, le bassin du lac, le ravin sous le Pont Suspendu,
 * le couloir du Tunnel des Cristaux et les berges des Pierres Sautées & Ponton.
 */
export function getTerrainHeight(x, z) {
  const rCenter = Math.hypot(x, z - 0.5);
  const rBelv = Math.hypot(x + 14, z + 17);

  // Déformation organique des coordonnées (domain warping) pour des arêtes naturelles
  const warpX = x + fbm(x * 0.0045 + 3.1, z * 0.0045 - 1.7, 3) * 34;
  const warpZ = z + fbm(x * 0.0045 - 2.4, z * 0.0045 + 4.2, 3) * 34;

  // Ondulations de l'alpage & micro-relief naturel
  const macro = fbm(x * 0.0075, z * 0.0075, 4) * 24;
  const detail = fbm(x * 0.032, z * 0.032, 3) * 2.6 + fbm(x * 0.085, z * 0.085, 2) * 0.55;

  // Bassin glaciaire elliptique creusé pour le lac alpin (centré vers x = 0, z = -108)
  const lakeDx = x / 118;
  const lakeDz = (z + 108) / 64;
  const lakeDist = Math.hypot(lakeDx, lakeDz);
  const lakeCoveNoise = fbm(x * 0.018 + 5.2, z * 0.018 - 3.4, 3) * 0.24;
  const valleyDrop =
    smoothstep(-19, -86, z) * -44 +
    (1.0 - smoothstep(0.45, 1.18, lakeDist + lakeCoveNoise)) * -20;

  // Chaîne de hauts sommets alpins au nord + arêtes latérales (cirque grandiose)
  const farNorth = smoothstep(-122, -285, z);
  const farSides = smoothstep(82, 245, Math.abs(x)) * smoothstep(26, -155, z);
  const mainRidges = ridgeNoise(warpX * 0.0068 + 2.5, warpZ * 0.0068 - 1.3, 5);
  const sharpCrags = ridgeNoise(warpX * 0.019 - 4.1, warpZ * 0.019 + 2.7, 3);
  const ridgeProfile = 0.32 + 1.05 * Math.pow(mainRidges, 1.15) + 0.28 * sharpCrags;

  // Trois massifs emblématiques alignés avec la longue-vue (Pic du D+, Aiguille, Col)
  const picLeft = Math.exp(-Math.pow((x + 74) / 62, 2) - Math.pow((z + 238) / 56, 2)) * 58;
  const picRight = Math.exp(-Math.pow((x - 58) / 58, 2) - Math.pow((z + 246) / 54, 2)) * 54;
  const colDip = Math.exp(-Math.pow((x + 5) / 38, 2) - Math.pow((z + 215) / 48, 2)) * -18;

  const peaks =
    (farNorth * 148 + farSides * 96) * ridgeProfile +
    (picLeft + picRight + colDip) * (0.65 + 0.55 * mainRidges);

  // Crête boisée protectrice derrière le chalet (au sud)
  const backRidge =
    smoothstep(24, 118, z) *
    (28 + ridgeNoise(warpX * 0.011, warpZ * 0.011, 4) * 44);

  let h = 11.4 + macro + detail + valleyDrop + peaks + backRidge;

  // Ancrage exact du plateau chalet/feu et de l'esplanade du Belvédère
  h = lerp(h, PLATEAU_Y, 1.0 - smoothstep(13.5, 24.0, rCenter));
  h = lerp(h, 10.6, 1.0 - smoothstep(3.8, 9.2, rBelv));

  // Ravin creusé sous le Grand Pont Suspendu (centre vers -48, -41)
  const rGorge = Math.hypot((x + 48) / 13.5, (z + 41) / 13.5);
  if (rGorge < 1.25) {
    h -= (1.0 - smoothstep(0.15, 1.25, rGorge)) * 11.5;
  }

  // Ancrages stables aux deux extrémités du Pont Suspendu
  const rBridgeA = Math.hypot(x + 34, z + 26);
  if (rBridgeA < 8.5) h = lerp(h, 5.2, 1.0 - smoothstep(3.2, 8.5, rBridgeA));
  const rBridgeB = Math.hypot(x + 62, z + 56);
  if (rBridgeB < 8.5) h = lerp(h, -4.8, 1.0 - smoothstep(3.2, 8.5, rBridgeB));

  // Couloir du Tunnel de la Galerie des Cristaux (x = -72, z = -84..-114)
  if (x > -84 && x < -60 && z < -78 && z > -120) {
    const tTun = Math.max(0, Math.min(1, (-84 - z) / 30));
    const dxTun = Math.abs(x + 72);
    const zPad = z > -84 ? z + 84 : z < -114 ? -114 - z : 0;
    const distTun = Math.hypot(dxTun, zPad);
    if (distTun < 7.5) {
      const floorTarget = lerp(-15.5, -27.5, tTun);
      h = lerp(h, floorTarget, 1.0 - smoothstep(2.8, 7.5, distTun));
    }
  }

  // Rives accueillantes pour les Pierres Sautées du Lac & le Ponton Sud
  const rJumpStart = Math.hypot(x + 58, z + 118);
  if (rJumpStart < 8.5) h = lerp(h, LAKE_Y + 0.85, 1.0 - smoothstep(3.0, 8.5, rJumpStart));

  const rJumpEnd = Math.hypot(x + 20, z + 152);
  if (rJumpEnd < 9.5) h = lerp(h, LAKE_Y + 1.35, 1.0 - smoothstep(3.5, 9.5, rJumpEnd));

  const rPierShore = Math.hypot(x - 2, z + 68);
  if (rPierShore < 8.5) h = lerp(h, LAKE_Y + 1.4, 1.0 - smoothstep(3.0, 8.5, rPierShore));

  // Creusement garanti de la crique turquoise sous les Pierres Sautées (-58,-118 -> -20,-152)
  const dCove = distSeg(x, z, -52, -123, -25, -147);
  if (dCove < 9.5) {
    h = Math.min(h, lerp(LAKE_Y - 3.6, h, smoothstep(3.8, 9.5, dCove)));
  }

  const dp = distToPath(x, z);
  if (dp < 2.0) {
    h -= (1.0 - smoothstep(0.6, 2.0, dp)) * 0.12;
  }
  return h;
}

/**
 * Retourne la composante Y de la normale du sol (1 = plat, proche de 0 = falaise).
 */
export function getTerrainSlope(x, z) {
  const e = 0.6;
  return new THREE.Vector3(
    getTerrainHeight(x - e, z) - getTerrainHeight(x + e, z),
    2 * e,
    getTerrainHeight(x, z - e) - getTerrainHeight(x, z + e)
  ).normalize().y;
}

/**
 * Retourne l'altitude praticable (terrain + chalet + ponts/plateformes surélevées + flottabilité lac).
 * @param {number} x
 * @param {number} z
 * @param {number|null} refFootY Altitude actuelle des pieds (permet de passer SOUS un pont sans se téléporter dessus).
 */
export function getWalkableHeight(x, z, refFootY = null) {
  let y = getTerrainHeight(x, z);

  // Flottabilité douce sur le lac glaciaire (impossible de couler au fond)
  y = Math.max(y, LAKE_Y - 0.55);

  if (x >= -5.85 && x <= 5.85 && z >= -5.65 && z <= 6.45) {
    if (refFootY === null || refFootY >= CHALET_FLOOR_Y - 1.35) {
      y = Math.max(y, CHALET_FLOOR_Y);
    }
  }
  if (x >= -1.55 && x <= 1.55 && z < -5.65 && z >= -7.5) {
    const stairT = Math.max(0, Math.min(1, (z + 7.5) / 1.85));
    const stairY = lerp(getTerrainHeight(x, -7.5), CHALET_FLOOR_Y, stairT);
    y = Math.max(y, stairY);
  }

  // Surfaces surélevées enregistrées (Pont Suspendu, Ponton, Pierres Sautées, Passerelles)
  for (let i = 0; i < WALKABLE_SURFACES.length; i++) {
    const sy = WALKABLE_SURFACES[i](x, z);
    if (sy !== null && (refFootY === null || refFootY >= sy - 1.35)) {
      y = Math.max(y, sy);
    }
  }
  return y;
}

/**
 * Empêche le joueur de traverser les murs du chalet (avec passage par la porte ouverte)
 * tout en ouvrant tout le massif alpin jusqu'aux grands sommets (-275..+275).
 */
export function resolveCollisions(nx, nz, playerPos, isDoorOpen) {
  const m = 0.36;
  if (
    Math.abs(nz - -0.8) < m + 0.16 &&
    nx > -4.65 &&
    nx < 4.65 &&
    !(isDoorOpen && Math.abs(nx) < 0.56)
  ) {
    nz = playerPos.z < -0.8 ? -0.8 - m - 0.16 : -0.8 + m + 0.16;
  }
  if (Math.abs(nz - 6.4) < m + 0.16 && nx > -4.65 && nx < 4.65) {
    nz = playerPos.z < 6.4 ? 6.4 - m - 0.16 : 6.4 + m + 0.16;
  }
  if (Math.abs(nx - -4.5) < m + 0.16 && nz > -0.9 && nz < 6.5) {
    nx = playerPos.x < -4.5 ? -4.5 - m - 0.16 : -4.5 + m + 0.16;
  }
  if (Math.abs(nx - 4.5) < m + 0.16 && nz > -0.9 && nz < 6.5) {
    nx = playerPos.x < 4.5 ? 4.5 - m - 0.16 : 4.5 + m + 0.16;
  }
  return {
    x: Math.max(-275, Math.min(275, nx)),
    z: Math.max(-275, Math.min(275, nz))
  };
}
