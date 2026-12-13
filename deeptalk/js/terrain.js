/**
 * DeepTalk · Le Refuge — Socle Mathématique, Relief Alpin & Collisions
 * Module pur sans dépendance cyclique : importable par world.js, chalet.js, easels.js et main.js.
 */

import * as THREE from 'three';

// Constantes d'altitude du plateau et du plancher du chalet
export const PLATEAU_Y = 12.0;
export const CHALET_FLOOR_Y = PLATEAU_Y + 0.58;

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
 * Bruit de gradient 2D déterministe.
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
 * Fractional Brownian Motion (relief naturel multi-octaves).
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
 * Bruit de crêtes acérées (sommets alpins).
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
 * Distance d'un point (px, pz) à un segment 2D [a, b].
 */
export function distSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

/**
 * Distance au sentier qui relie le chalet, le Belvédère et le feu de camp.
 */
export function distToPath(x, z) {
  return Math.min(
    distSeg(x, z, 0, -7.2, -13.5, -16.5),
    distSeg(x, z, 0, -7.2, 8.8, -8.2)
  );
}

/**
 * Retourne l'altitude exacte du terrain naturel à la position (x, z).
 */
export function getTerrainHeight(x, z) {
  const rCenter = Math.hypot(x, z - 0.5);
  const rBelv = Math.hypot(x + 14, z + 17);
  const macro = fbm(x * 0.008, z * 0.008, 4) * 26;
  const detail = fbm(x * 0.032, z * 0.032, 3) * 2.8;
  const valleyDrop = smoothstep(-20, -98, z) * -60;
  const farNorth = smoothstep(-115, -265, z);
  const farSides = smoothstep(88, 235, Math.abs(x)) * smoothstep(20, -145, z);
  const peaks =
    (farNorth * 144 + farSides * 88) *
    (0.45 + 0.95 * ridgeNoise(x * 0.0072 + 2.5, z * 0.0072 - 1.3, 4));
  const backRidge =
    smoothstep(24, 98, z) * (24 + ridgeNoise(x * 0.013, z * 0.013, 3) * 28);

  let h = 11.4 + macro + detail + valleyDrop + peaks + backRidge;
  h = lerp(h, PLATEAU_Y, 1.0 - smoothstep(13.5, 24.0, rCenter));
  h = lerp(h, 10.6, 1.0 - smoothstep(3.8, 9.2, rBelv));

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
 * Retourne l'altitude praticable (incluant la terrasse, le plancher du chalet et les marches).
 */
export function getWalkableHeight(x, z) {
  let y = getTerrainHeight(x, z);
  if (x >= -5.85 && x <= 5.85 && z >= -5.65 && z <= 6.45) {
    y = Math.max(y, CHALET_FLOOR_Y);
  }
  if (x >= -1.55 && x <= 1.55 && z < -5.65 && z >= -7.5) {
    const stairT = Math.max(0, Math.min(1, (z + 7.5) / 1.85));
    y = Math.max(y, lerp(getTerrainHeight(x, -7.5), CHALET_FLOOR_Y, stairT));
  }
  return y;
}

/**
 * Empêche le joueur de traverser les murs du chalet (avec passage par la porte ouverte) et la limite du monde.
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
    x: Math.max(-72, Math.min(72, nx)),
    z: Math.max(-72, Math.min(72, nz))
  };
}
