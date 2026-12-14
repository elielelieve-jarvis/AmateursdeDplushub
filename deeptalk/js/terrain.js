/**
 * DeepTalk · Le Refuge — Socle Mathématique, Relief Sculpté & Sentiers 360° (V10)
 *
 * Philosophie V10 :
 *  - Les chemins de montagne ne sont plus posés sur des falaises aléatoires : ils sont
 *    directement SCULPTÉS dans la forme de la montagne avec des pentes douces (10° à 17°),
 *    un bassin glaciaire harmonieux (LAKE_Y = -12) et des clairières planes pour chaque
 *    pont, entrée de tunnel et easter egg.
 *  - Boucle complète 360° autour du lac, du ravin, du tunnel, de la cascade et des deux
 *    grands sommets d'en face (Pic du D+ & Aiguille des Crêtes).
 */

import * as THREE from 'three';

// Constantes d'altitude partagées
export const PLATEAU_Y = 12.0;
export const CHALET_FLOOR_Y = PLATEAU_Y + 0.58;
export const LAKE_Y = -12.0;
export const LAKE_CENTER_X = 0.0;
export const LAKE_CENTER_Z = -104.0;
export const LAKE_RX = 58.0;
export const LAKE_RZ = 38.0;

// Registre de surfaces praticables surélevées (ponts, ponton, pierres sautées, passerelles)
const WALKABLE_SURFACES = [];

export function registerWalkableSurface(fn) {
  WALKABLE_SURFACES.push(fn);
}

// Table de permutation déterministe (graine fixe = relief identique pour tout le salon)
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

export function distSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const denom = vx * vx + vz * vz;
  if (denom < 1e-8) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / denom));
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

// =========================================================================
// RÉSEAU DE SENTIERS SCULPTÉS [ax, az, ay, bx, bz, by, halfWidth, blendRadius]
// Chaque segment a une pente douce (10° à 17°) et s'intègre dans le relief !
// =========================================================================
export const TRAIL_SEGMENTS = [
  // 1. Plateau du chalet -> Belvédère & Feu de camp
  [0, -7.2, 12.0, -13.5, -16.5, 10.6, 2.2, 5.5],
  [0, -7.2, 12.0, 8.8, -8.2, 12.0, 2.2, 5.5],

  // 2. Vers le Grand Pont Suspendu (et descente optionnelle SOUS le pont dans le ravin)
  [-13.5, -16.5, 10.6, -28.0, -24.0, 7.6, 2.5, 6.2],
  [-28.0, -24.0, 7.6, -36.0, -30.0, 6.0, 2.6, 6.2],
  // Sentier discret descendant dans la gorge sous le pont et remontant de l'autre côté
  [-28.0, -24.0, 7.6, -32.0, -44.0, -0.5, 2.2, 5.2],
  [-32.0, -44.0, -0.5, -48.0, -41.0, -5.5, 2.5, 5.5],
  [-48.0, -41.0, -5.5, -62.0, -40.0, -1.2, 2.2, 5.2],
  [-62.0, -40.0, -1.2, -60.0, -52.0, 2.0, 2.4, 5.5],

  // 3. Sortie Pont Suspendu -> Tunnel de la Galerie des Cristaux -> Crique Ouest
  [-60.0, -52.0, 2.0, -68.0, -74.0, -4.0, 2.6, 6.2],
  [-68.0, -74.0, -4.0, -68.0, -104.0, -9.5, 3.3, 6.5], // Sol plat & large du tunnel !
  [-68.0, -104.0, -9.5, -60.0, -115.0, -10.8, 2.8, 6.2],

  // 4. Contournement piéton de la crique ouest (alternative calme aux Pierres Sautées)
  [-60.0, -115.0, -10.8, -66.0, -134.0, -10.5, 2.4, 5.8],
  [-66.0, -134.0, -10.5, -46.0, -148.0, -10.2, 2.4, 5.8],
  [-46.0, -148.0, -10.2, -22.0, -144.0, -10.4, 2.6, 6.0],

  // 5. Descente directe du Belvédère vers la Rive Sud & le Ponton du Lac
  [-13.5, -16.5, 10.6, -2.0, -36.0, 2.5, 2.5, 6.2],
  [-2.0, -36.0, 2.5, 12.0, -50.0, -5.0, 2.5, 6.2],
  [12.0, -50.0, -5.0, 4.0, -64.0, -10.8, 2.7, 6.2],

  // 6. Lacets taillés montant la Grande Montagne d'en face jusqu'au Col du Printemps
  [-22.0, -144.0, -10.4, 10.0, -155.0, -3.5, 2.6, 5.8],
  [10.0, -155.0, -3.5, 36.0, -169.0, 4.5, 2.6, 5.8],
  [36.0, -169.0, 4.5, 4.0, -183.0, 13.5, 2.6, 5.8],
  [4.0, -183.0, 13.5, -26.0, -196.0, 20.5, 2.6, 5.8],
  [-26.0, -196.0, 20.5, -4.0, -208.0, 26.0, 2.8, 6.2],

  // 7. Crête Ouest : Col du Printemps -> Sommet Pic du D+ (3 420 m)
  [-4.0, -208.0, 26.0, -36.0, -219.0, 36.0, 2.7, 6.2],
  [-36.0, -219.0, 36.0, -66.0, -232.0, 46.0, 2.8, 6.5],

  // 8. Crête Est : Col du Printemps -> Passerelle -> Aiguille des Crêtes (3 185 m)
  [-4.0, -208.0, 26.0, 20.0, -217.0, 33.0, 2.7, 6.2],
  // (Passerelle aérienne entre 20,-217 et 38,-225)
  [38.0, -225.0, 38.0, 54.0, -234.0, 43.0, 2.8, 6.5],

  // 9. Boucle panoramique Est (Cascade -> Corniche du Lac -> Promontoire -> Edelweiss -> Feu)
  [36.0, -169.0, 4.5, 56.0, -150.0, 1.5, 2.5, 6.0],
  [56.0, -150.0, 1.5, 68.0, -120.0, -2.5, 2.5, 6.0],
  [68.0, -120.0, -2.5, 70.0, -86.0, -2.0, 2.5, 6.0],
  [70.0, -86.0, -2.0, 62.0, -54.0, 5.0, 2.5, 6.0],
  [62.0, -54.0, 5.0, 48.0, -32.0, 12.2, 2.6, 6.2],
  [48.0, -32.0, 12.2, 28.0, -20.0, 11.4, 2.5, 6.0],
  [28.0, -20.0, 11.4, 8.8, -8.2, 12.0, 2.4, 5.8],

  // 10. Boucle forestière Sud derrière le chalet (Stèle de l'Alpiniste Inconnu)
  [8.8, -8.2, 12.0, 18.0, 12.0, 14.5, 2.4, 5.8],
  [18.0, 12.0, 14.5, 22.0, 38.0, 16.5, 2.6, 6.0],
  [22.0, 38.0, 16.5, -8.0, 32.0, 14.8, 2.4, 5.8],
  [-8.0, 32.0, 14.8, -14.0, 8.0, 12.2, 2.4, 5.8],
  [-14.0, 8.0, 12.2, -13.5, -16.5, 10.6, 2.4, 5.8]
];

// Plateformes / clairières planes garanties autour des lieux clés & Easter Eggs
// Format : [cx, cz, targetY, innerRadius, outerRadius]
export const FLAT_CLEARINGS = [
  [0, 0.5, PLATEAU_Y, 13.5, 23.0],       // Plateau du Chalet & Feu de camp
  [-13.5, -16.5, 10.6, 4.2, 9.5],        // Esplanade du Belvédère
  [-36.0, -30.0, 6.0, 3.8, 8.5],         // Ancrage A Pont Suspendu
  [-60.0, -52.0, 2.0, 3.8, 8.5],         // Ancrage B Pont Suspendu
  [-48.0, -41.0, -5.5, 4.2, 9.5],        // Fond du Ravin sous le Pont (Carnet)
  [-60.0, -115.0, -10.8, 4.2, 9.0],      // Crique Ouest (départ Pierres Sautées)
  [-22.0, -144.0, -10.4, 4.5, 9.5],      // Rive Nord (Cairn des Voyageurs)
  [4.0, -64.0, -10.8, 4.5, 9.5],         // Rive Sud (départ Ponton du Lac)
  [-4.0, -208.0, 26.0, 7.0, 14.0],       // Col du Printemps (Arche & Arbre Doré)
  [-66.0, -232.0, 46.0, 6.8, 14.0],      // Sommet Pic du D+ (Croix & Sablier)
  [54.0, -234.0, 43.0, 6.2, 13.0],       // Sommet Aiguille des Crêtes (Lanterne)
  [28.0, -20.0, 11.4, 4.2, 8.8],         // Éperon de l'Edelweiss
  [48.0, -32.0, 12.2, 5.2, 10.5],        // Promontoire Oriental (Cercle des Étoiles)
  [22.0, 38.0, 16.5, 5.2, 10.5]          // Clairière Sud (Stèle de l'Alpiniste)
];

/**
 * Distance minimale au réseau complet de sentiers (utilisé pour la couleur de piste et l'exclusion d'arbres).
 */
export function distToPath(x, z) {
  let minD = 999;
  for (let i = 0; i < TRAIL_SEGMENTS.length; i++) {
    const s = TRAIL_SEGMENTS[i];
    const d = distSeg(x, z, s[0], s[1], s[3], s[4]);
    if (d < minD) minD = d;
  }
  return minD;
}

/**
 * Distance normalisée au centre du lac (< 1.0 = dans le bassin du lac).
 */
export function getLakeNormDist(x, z) {
  return Math.hypot((x - LAKE_CENTER_X) / LAKE_RX, (z - LAKE_CENTER_Z) / LAKE_RZ);
}

/**
 * Retourne l'altitude exacte du terrain alpin à la position (x, z).
 * Combine un massif harmonieux + un lac glaciaire central + la sculpture fluide
 * de tout le réseau de chemins et de clairières (zéro paroi bloquante !).
 */
export function getTerrainHeight(x, z) {
  // 1. Relief naturel de base (massif doux et lisible façon Firewatch / Zelda)
  const macro = fbm(x * 0.0068, z * 0.0068, 4) * 18.0;
  const detail = fbm(x * 0.026, z * 0.026, 3) * 1.9;

  // Bassin du lac central (z = -66..-142, x = -58..+58) + crique ouest pour les pierres sautées
  const lakeNorm = getLakeNormDist(x, z);
  const lakeCove = fbm(x * 0.02 + 4.1, z * 0.02 - 2.3, 2) * 0.14;
  const lakeBowl = (1.0 - smoothstep(0.42, 1.18, lakeNorm + lakeCove)) * -25.0;

  // Pente douce descendant du plateau chalet vers la vallée du lac
  const southToValley = smoothstep(-16, -68, z) * -13.0 * (1.0 - smoothstep(55, 130, Math.abs(x)));

  // Grande montagne d'en face (graduelle de z=-140 à z=-245, puis hauts pics grandioses en toile de fond)
  const frontSlope = smoothstep(-140, -238, z) * 44.0;
  const farBackdrop =
    smoothstep(-230, -325, z) * (58.0 + ridgeNoise(x * 0.009 + 1.4, z * 0.009 - 2.1, 4) * 42.0);
  const sideRanges =
    smoothstep(86, 240, Math.abs(x)) *
    smoothstep(50, -180, z) *
    (36.0 + ridgeNoise(x * 0.011, z * 0.011, 3) * 38.0);

  // Pics principaux alignés avec les deux sommets explorables
  const picLeft = Math.exp(-Math.pow((x + 68) / 48, 2) - Math.pow((z + 234) / 46, 2)) * 22.0;
  const picRight = Math.exp(-Math.pow((x - 56) / 46, 2) - Math.pow((z + 236) / 44, 2)) * 20.0;
  const colSaddle = Math.exp(-Math.pow((x + 4) / 30, 2) - Math.pow((z + 208) / 34, 2)) * -10.0;

  // Collines boisées douces derrière le chalet (au sud)
  const backHills = smoothstep(22, 115, z) * (18.0 + ridgeNoise(x * 0.012, z * 0.012, 3) * 20.0);

  let h = 11.6 + macro + detail + southToValley + lakeBowl + frontSlope + farBackdrop + sideRanges + picLeft + picRight + colSaddle + backHills;

  // Ravin creusé sous le Grand Pont Suspendu (centre vers -48, -41)
  const rGorge = Math.hypot((x + 48) / 13.0, (z + 41) / 13.0);
  if (rGorge < 1.35) {
    h = lerp(h, -6.2, 1.0 - smoothstep(0.2, 1.35, rGorge));
  }

  // Brèche rocheuse dramatique sous la Passerelle de l'Aiguille (29, -221)
  const rNotch = Math.hypot((x - 29) / 8.5, (z + 221) / 8.5);
  if (rNotch < 1.2) {
    h -= (1.0 - smoothstep(0.1, 1.2, rNotch)) * 8.5;
  }

  // Crique turquoise creusée sous les Pierres Sautées (-54,-118 -> -26,-138)
  const dJumps = distSeg(x, z, -52, -119, -27, -138);
  if (dJumps < 9.0) {
    h = Math.min(h, lerp(LAKE_Y - 3.2, h, smoothstep(3.8, 9.0, dJumps)));
  }

  // 2. Sculpture fluide de TOUS les sentiers (moyenne pondérée douce sans arêtes dures)
  let sumW = 0;
  let sumWY = 0;
  let maxBlend = 0;
  for (let i = 0; i < TRAIL_SEGMENTS.length; i++) {
    const s = TRAIL_SEGMENTS[i];
    const vx = s[3] - s[0];
    const vz = s[4] - s[1];
    const lenSq = vx * vx + vz * vz;
    const t = Math.max(0, Math.min(1, ((x - s[0]) * vx + (z - s[1]) * vz) / lenSq));
    const d = Math.hypot(x - (s[0] + t * vx), z - (s[1] + t * vz));
    if (d < s[7]) {
      const w = 1.0 - smoothstep(s[6], s[7], d);
      if (w > 0.0001) {
        const segY = lerp(s[2], s[5], t);
        const sharpW = w * w + 0.0001;
        sumW += sharpW;
        sumWY += sharpW * segY;
        if (w > maxBlend) maxBlend = w;
      }
    }
  }
  if (maxBlend > 0.0001) {
    h = lerp(h, sumWY / sumW, maxBlend);
  }

  // 3. Plateformes planes garanties autour du chalet, ponts, sommets & Easter Eggs
  for (let i = 0; i < FLAT_CLEARINGS.length; i++) {
    const c = FLAT_CLEARINGS[i];
    const d = Math.hypot(x - c[0], z - c[1]);
    if (d < c[4]) {
      h = lerp(h, c[2], 1.0 - smoothstep(c[3], c[4], d));
    }
  }

  return h;
}

/**
 * Retourne la composante Y de la normale du sol (1 = plat, proche de 0 = falaise).
 */
export function getTerrainSlope(x, z) {
  const e = 0.65;
  return new THREE.Vector3(
    getTerrainHeight(x - e, z) - getTerrainHeight(x + e, z),
    2 * e,
    getTerrainHeight(x, z - e) - getTerrainHeight(x, z + e)
  ).normalize().y;
}

/**
 * Retourne l'altitude praticable (terrain + chalet + ponts/plateformes surélevées + flottabilité lac).
 */
export function getWalkableHeight(x, z, refFootY = null) {
  let y = getTerrainHeight(x, z);

  // Flottabilité douce sur le lac glaciaire
  y = Math.max(y, LAKE_Y - 0.55);

  if (x >= -5.85 && x <= 5.85 && z >= -5.65 && z <= 6.45) {
    if (refFootY === null || refFootY >= CHALET_FLOOR_Y - 1.45) {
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
    if (sy !== null && (refFootY === null || refFootY >= sy - 1.45)) {
      y = Math.max(y, sy);
    }
  }
  return y;
}

/**
 * Collisions murs du chalet + limites larges de tout le massif alpin (-265..+265).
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
    x: Math.max(-255, Math.min(255, nx)),
    z: Math.max(-265, Math.min(130, nz))
  };
}
