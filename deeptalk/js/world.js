/**
 * DeepTalk · Le Refuge — Monde Alpin V7 (Refonte Graphique Terrain, Lac, Forêt & Flore)
 *
 * Contient :
 *  1. Terrain haute résolution (720×720, 240×240) avec shader PBR injecté (onBeforeCompile) :
 *     prairie alpine nuancée, strates granitiques, névés de neige, rive de galets humides,
 *     sentier gravillonné organique, micro-relief bump et brume d'altitude dans la vallée.
 *  2. Lac alpin shader avancé : vagues dual-layer, reflets Fresnel du ciel, miroitement solaire/lunaire.
 *  3. Forêt de sapins sculptés multi-étages 100 % GPU-instanciée (2 draw calls pour ~140 arbres).
 *  4. Rochers granitiques sculptés avec mousse au sommet + buissons alpins + dalles de sentier.
 *  5. Océan d'herbe au vent (vagues de rafales + translucidité dorée au soleil) + 2 600 fleurs alpines.
 *  6. Particules de pollen/lucioles et pluie 3D dynamique qui mouille subtilement le sol.
 */

import * as THREE from 'three';
import {
  getTerrainHeight,
  getTerrainSlope,
  distToPath,
  fbm,
  lerp
} from './terrain.js';

export const QUALITY = {
  eco: { count: 25000, pr: 1.25, label: '25 000 brins' },
  normal: { count: 42000, pr: 1.50, label: '42 000 brins' },
  ultra: { count: 65000, pr: 1.75, label: '65 000 brins' }
};

// =========================================================================
// OUTILS PROCÉDURAUX (BUMP MICRO-GRAIN & FUSION DE GÉOMÉTRIES)
// =========================================================================

/**
 * Génère une texture de micro-relief (bump map) seamless 256x256 pour casser
 * tout aspect lisse sur la terre, la roche et l'alpage de près.
 */
function createMicroGrainBump(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;

  // Bruit multi-échelle périodique pour un raccord invisible
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const n1 = Math.sin(u * 4 + Math.cos(v * 3)) * 0.25 + Math.cos(v * 5 - Math.sin(u * 4)) * 0.25;
      const n2 = Math.sin(u * 11 + v * 7) * 0.16 + Math.cos(u * 13 - v * 11) * 0.14;
      const grain = (Math.random() - 0.5) * 0.55;
      const val = Math.max(0, Math.min(255, Math.round((0.5 + n1 * 0.35 + n2 * 0.35 + grain * 0.45) * 255)));
      const idx = (y * size + x) * 4;
      d[idx] = d[idx + 1] = d[idx + 2] = val;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Fusionne proprement plusieurs BufferGeometries (positions, normales et vertex colors)
 * en une seule géométrie prête pour InstancedMesh.
 */
function mergeColoredGeometries(parts) {
  let totalVerts = 0;
  const prepared = parts.map(({ geo, color }) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    totalVerts += g.attributes.position.count;
    return { g, color: new THREE.Color(color) };
  });

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  let offset = 0;

  prepared.forEach(({ g, color }) => {
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const colAttr = g.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const i3 = (offset + i) * 3;
      positions[i3] = pos.getX(i);
      positions[i3 + 1] = pos.getY(i);
      positions[i3 + 2] = pos.getZ(i);
      normals[i3] = norm.getX(i);
      normals[i3 + 1] = norm.getY(i);
      normals[i3 + 2] = norm.getZ(i);
      if (colAttr) {
        colors[i3] = colAttr.getX(i);
        colors[i3 + 1] = colAttr.getY(i);
        colors[i3 + 2] = colAttr.getZ(i);
      } else {
        colors[i3] = color.r;
        colors[i3 + 1] = color.g;
        colors[i3 + 2] = color.b;
      }
    }
    offset += pos.count;
    g.dispose();
  });

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return merged;
}

/**
 * Crée une géométrie de feuillage de sapin alpin sculpté (5 couronnes irrégulières
 * aux branches tombantes avec ombrage interne pré-calculé).
 */
function createSculptedPineFoliageGeo() {
  const tiers = [
    { r: 2.15, h: 2.35, y: 2.15, segs: 11, droop: 0.24, colTop: 0x346b3e, colBot: 0x163320 },
    { r: 1.82, h: 2.25, y: 3.35, segs: 11, droop: 0.20, colTop: 0x3b7745, colBot: 0x193b24 },
    { r: 1.46, h: 2.10, y: 4.50, segs: 10, droop: 0.16, colTop: 0x42834b, colBot: 0x1e4329 },
    { r: 1.06, h: 1.85, y: 5.55, segs: 9, droop: 0.12, colTop: 0x4b8f51, colBot: 0x244d30 },
    { r: 0.62, h: 1.50, y: 6.50, segs: 8, droop: 0.06, colTop: 0x579e59, colBot: 0x2a5735 }
  ];

  const parts = tiers.map((t, tierIdx) => {
    const g = new THREE.ConeGeometry(t.r, t.h, t.segs, 2, false);
    const pos = g.attributes.position;
    const cTop = new THREE.Color(t.colTop);
    const cBot = new THREE.Color(t.colBot);
    const cTmp = new THREE.Color();
    const cols = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i);
      let vy = pos.getY(i);
      let vz = pos.getZ(i);
      const rad = Math.hypot(vx, vz);
      const ang = Math.atan2(vz, vx);
      const normY = (vy + t.h * 0.5) / t.h; // 0 en bas, 1 au sommet

      // Ondulation organique des branches sur le pourtour
      if (rad > 0.05) {
        const branchWave =
          Math.sin(ang * (4 + (tierIdx % 2)) + tierIdx * 1.9) * 0.14 +
          Math.cos(ang * 7 - tierIdx * 1.1) * 0.08;
        const factor = 1.0 + branchWave * (1.0 - normY * 0.7);
        vx *= factor;
        vz *= factor;
        vy -= (1.0 - normY) * t.droop * (0.5 + 0.5 * Math.sin(ang * 5 + tierIdx));
      }
      pos.setXYZ(i, vx, vy + t.y, vz);

      // Dégradé d'ambiance : cœur/dessous sombre, pointes supérieures lumineuses
      const shade = Math.min(1, Math.max(0, normY * 0.72 + (rad / (t.r + 0.01)) * 0.35));
      cTmp.copy(cBot).lerp(cTop, shade);
      cols[i * 3] = cTmp.r;
      cols[i * 3 + 1] = cTmp.g;
      cols[i * 3 + 2] = cTmp.b;
    }

    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return { geo: g, color: 0xffffff };
  });

  return mergeColoredGeometries(parts);
}

/**
 * Crée une géométrie de rocher alpin anguleux et organique (icosaèdre déformé).
 */
function createAlpineBoulderGeo() {
  const g = new THREE.IcosahedronGeometry(1.0, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    // Déformation déterministe selon la direction pour des facettes granitiques naturelles
    const n =
      0.84 +
      0.16 * Math.sin(vx * 3.7 + vy * 2.3) +
      0.12 * Math.cos(vz * 4.1 - vx * 2.9) +
      0.08 * Math.sin((vx + vz) * 5.3);
    const flatBottom = vy < -0.25 ? 0.65 : 1.0;
    pos.setXYZ(i, vx * n, vy * n * flatBottom, vz * n);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Crée la géométrie d'une petite fleur alpine (tige + 5 pétales + cœur).
 * Les sommets au-dessus de y = 0.24 reçoivent la couleur florale via le shader.
 */
function createWildflowerGeo() {
  const parts = [];
  // Tige fine
  const stem = new THREE.CylinderGeometry(0.012, 0.016, 0.30, 4);
  stem.translate(0, 0.15, 0);
  parts.push({ geo: stem, color: 0x3b7a2c });

  // Corolle de 5 pétales inclinés
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    const pet = new THREE.PlaneGeometry(0.068, 0.095);
    pet.rotateX(-Math.PI * 0.36);
    pet.rotateY(a);
    pet.translate(Math.sin(a) * 0.042, 0.31, Math.cos(a) * 0.042);
    parts.push({ geo: pet, color: 0xffffff });
  }
  // Cœur doré
  const center = new THREE.OctahedronGeometry(0.026, 0);
  center.scale(1, 0.55, 1);
  center.translate(0, 0.315, 0);
  parts.push({ geo: center, color: 0xfacc15 });

  return mergeColoredGeometries(parts);
}

// =========================================================================
// CONSTRUCTION DU MONDE ALPIN V7
// =========================================================================
export function createWorld(scene, skyUniforms) {
  const detailBump = createMicroGrainBump(256);
  detailBump.repeat.set(115, 115);

  // -------------------------------------------------------------------------
  // 1. TERRAIN ALPIN HAUTE DÉFINITION + SHADER PROCÉDURAL PBR (onBeforeCompile)
  // -------------------------------------------------------------------------
  const terrainGeo = new THREE.PlaneGeometry(720, 720, 240, 240);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    tPos.setY(i, getTerrainHeight(tPos.getX(i), tPos.getZ(i)));
  }
  terrainGeo.computeVertexNormals();

  const terrainUniforms = {
    uTime: { value: 0 },
    uSunDir: skyUniforms.uSunDir,
    uHorizonColor: skyUniforms.uHorizonColor,
    uZenithColor: skyUniforms.uZenithColor,
    uGoldenAlpha: skyUniforms.uGoldenAlpha,
    uNightAlpha: skyUniforms.uNightAlpha,
    uRainWetness: { value: 0 }
  };

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.02,
    bumpMap: detailBump,
    bumpScale: 0.16
  });
  terrainMat.customProgramCacheKey = () => 'alpine-terrain-v7';

  terrainMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, terrainUniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vTerrWorldPos;
        varying vec3 vTerrWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 terrWp = modelMatrix * vec4( transformed, 1.0 );
        vTerrWorldPos = terrWp.xyz;
        vTerrWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uGoldenAlpha;
        uniform float uNightAlpha;
        uniform float uRainWetness;
        uniform vec3 uSunDir;
        uniform vec3 uHorizonColor;
        uniform vec3 uZenithColor;
        varying vec3 vTerrWorldPos;
        varying vec3 vTerrWorldNormal;

        float tHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float tNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(tHash(i), tHash(i + vec2(1.0, 0.0)), f.x),
            mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        float tFbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * tNoise(p);
            p = p * 2.03 + vec2(17.3, 9.1);
            a *= 0.5;
          }
          return v;
        }
        float tDistSeg(vec2 p, vec2 a, vec2 b) {
          vec2 pa = p - a;
          vec2 ba = b - a;
          float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
          return length(pa - ba * h);
        }
        float tDistPath(vec2 p) {
          float d1 = tDistSeg(p, vec2(0.0, -7.2), vec2(-13.5, -16.5));
          float d2 = tDistSeg(p, vec2(0.0, -7.2), vec2(8.8, -8.2));
          return min(d1, d2);
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 wp = vTerrWorldPos;
        vec3 wn = normalize(vTerrWorldNormal);
        float slope = clamp(wn.y, 0.0, 1.0);
        float alt = wp.y;

        // Bruits multi-échelles en coordonnées monde (zéro répétition visible)
        float nMacro = tFbm(wp.xz * 0.016);
        float nMid   = tFbm(wp.xz * 0.068);
        float nFine  = tNoise(wp.xz * 0.42);
        float nMicro = tNoise(wp.xz * 2.35);

        // 1. PRAIRIE ALPINE RICHE (mosaïque de verts printaniers, zones ensoleillées & trèfle)
        vec3 meadowDeep = vec3(0.075, 0.22, 0.055);
        vec3 meadowLush = vec3(0.155, 0.37, 0.088);
        vec3 meadowSun  = vec3(0.285, 0.45, 0.115);
        vec3 meadowDry  = vec3(0.34, 0.32, 0.135);

        vec3 grassCol = mix(meadowDeep, meadowLush, smoothstep(0.24, 0.76, nMacro));
        grassCol = mix(grassCol, meadowSun, smoothstep(0.40, 0.80, nMid) * 0.62);
        grassCol = mix(grassCol, meadowDry, smoothstep(18.0, 40.0, alt) * 0.50 * nMacro);
        grassCol *= (0.85 + 0.30 * nFine) * (0.93 + 0.14 * nMicro);

        // 2. ROCHE GRANITIQUE STRATIFIÉE (strates géologiques horizontales + fissures)
        float strataCoord = alt * 0.46 + nMacro * 7.2 + nMid * 2.0;
        float strata = pow(sin(strataCoord * 3.14159) * 0.5 + 0.5, 1.55);
        float rockDetail = tFbm(vec2(wp.x * 0.085 + wp.z * 0.085, alt * 0.18));
        float crevice = smoothstep(0.28, 0.58, tNoise(vec2(wp.x * 0.18 - wp.z * 0.14, alt * 0.35)));

        vec3 graniteDark = vec3(0.095, 0.105, 0.125);
        vec3 graniteMid  = vec3(0.23, 0.24, 0.265);
        vec3 graniteWarm = vec3(0.35, 0.315, 0.27);
        vec3 rockCol = mix(graniteDark, graniteMid, smoothstep(0.20, 0.82, rockDetail));
        rockCol = mix(rockCol, graniteWarm, strata * 0.46);
        rockCol *= (0.72 + 0.28 * crevice) * (0.86 + 0.28 * nFine) * (0.92 + 0.16 * nMicro);

        // Transition organique Prairie -> Éboulis -> Falaise granitique
        float rockMask = smoothstep(0.84, 0.55, slope + (nMid - 0.5) * 0.16);
        rockMask = clamp(rockMask + smoothstep(30.0, 56.0, alt) * 0.58, 0.0, 1.0);
        vec3 col = mix(grassCol, rockCol, rockMask);

        // 3. NEIGE ÉTERNELLE & NÉVÉS ALPINS (s'accroche sur les replats et faces nord)
        float snowLine = 38.0 + (nMacro - 0.5) * 18.0 - (1.0 - slope) * 10.0;
        vec3 snowPure  = vec3(0.70, 0.76, 0.85);
        vec3 snowShade = vec3(0.36, 0.48, 0.68);
        vec3 snowCol = mix(snowShade, snowPure, 0.50 + 0.50 * smoothstep(0.22, 0.80, nFine));
        // Alpenglow rose-orangé sur les cimes enneigées au lever / coucher du soleil
        float sunFacing = clamp(dot(wn, normalize(uSunDir)) * 0.5 + 0.5, 0.0, 1.0);
        snowCol = mix(snowCol, snowCol * vec3(1.22, 0.78, 0.64), uGoldenAlpha * (0.35 + 0.55 * sunFacing));
        col = mix(col, snowCol, snowMask);
        // Légère chaleur crépusculaire sur les falaises hautes exposées
        col = mix(col, col * vec3(1.14, 0.88, 0.80), uGoldenAlpha * rockMask * sunFacing * 0.35);

        // 4. RIVE DU LAC ALPIN (galets clairs puis roche/sable mouillés près de y = -32)
        float shoreDry = 1.0 - smoothstep(-31.8, -22.5, alt + (nMid - 0.5) * 3.8);
        float shoreWet = 1.0 - smoothstep(-32.2, -29.0, alt + (nFine - 0.5) * 1.4);
        vec3 pebbleCol = vec3(0.32, 0.30, 0.25) * (0.82 + 0.34 * nMicro);
        col = mix(col, pebbleCol, shoreDry * 0.88);
        col = mix(col, col * 0.44, shoreWet * 0.84);

        // 5. SENTIER DE MONTAGNE GRAVILLONNÉ (bords organiques)
        float pathWarp = (nFine - 0.5) * 0.72 + (nMid - 0.5) * 0.52;
        float dp = tDistPath(wp.xz) + pathWarp * 0.42;
        float pathMask = (1.0 - smoothstep(0.62, 1.78, dp)) * smoothstep(0.65, 0.85, slope);
        vec3 dirtBase = vec3(0.32, 0.23, 0.14);
        vec3 dirtPebble = vec3(0.47, 0.39, 0.28);
        vec3 pathCol = mix(dirtBase, dirtPebble, smoothstep(0.35, 0.78, nMicro)) * (0.88 + 0.24 * nFine);
        float pathEdge = smoothstep(0.95, 1.55, dp) * (1.0 - smoothstep(1.55, 2.15, dp));
        col = mix(col, col * 0.80, pathEdge * 0.36);
        col = mix(col, pathCol, pathMask * 0.90);

        // Sol légèrement assombri sous la pluie
        col *= (1.0 - uRainWetness * 0.22);

        diffuseColor.rgb = col;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float rSnow = smoothstep(38.0, 56.0, vTerrWorldPos.y) * smoothstep(0.42, 0.74, vTerrWorldNormal.y);
        float rWet = 1.0 - smoothstep(-32.2, -28.8, vTerrWorldPos.y);
        roughnessFactor = clamp(0.93 - rSnow * 0.36 - rWet * 0.56 - uRainWetness * 0.32, 0.20, 0.96);`
      )
      .replace(
        '#include <fog_fragment>',
        `// Brume d'altitude dans la vallée & perspective atmosphérique douce sur les sommets lointains
        float terrDist = length(vTerrWorldPos - cameraPosition);
        float valleyMist = smoothstep(-2.0, -34.0, vTerrWorldPos.y) * smoothstep(36.0, 150.0, terrDist) * 0.40;
        float aerialHaze = smoothstep(115.0, 410.0, terrDist) * 0.38;
        float mistAmt = clamp(valleyMist + aerialHaze, 0.0, 0.68);
        vec3 mistTint = mix(uHorizonColor, uZenithColor, 0.24);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, mistTint, mistAmt);
        #include <fog_fragment>`
      );
  };

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // -------------------------------------------------------------------------
  // 2. LAC ALPIN V7 (SHADER FRESNEL, VAGUES DUAL-LAYER & MIROITEMENT SOLAIRE)
  // -------------------------------------------------------------------------
  const lakeUniforms = {
    uTime: { value: 0 },
    uWindStrength: { value: 0.44 },
    uSunDir: skyUniforms.uSunDir,
    uSunColor: skyUniforms.uSunColor,
    uHorizonColor: skyUniforms.uHorizonColor,
    uZenithColor: skyUniforms.uZenithColor,
    uNightAlpha: skyUniforms.uNightAlpha
  };

  const lakeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 230, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: lakeUniforms,
      transparent: true,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vW;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vW = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime, uWindStrength, uNightAlpha;
        uniform vec3 uSunDir, uSunColor, uHorizonColor, uZenithColor;
        varying vec2 vUv;
        varying vec3 vW;

        float wHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float wNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x),
            mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        float waveHeight(vec2 p, float t) {
          float w1 = sin(p.x * 0.22 + t * 1.15) * cos(p.y * 0.19 - t * 0.92);
          float w2 = sin(p.x * 0.51 - p.y * 0.44 + t * 1.85) * 0.45;
          float w3 = (wNoise(p * 0.38 + vec2(t * 0.35, -t * 0.22)) - 0.5) * 0.85;
          float w4 = (wNoise(p * 1.15 - vec2(t * 0.52, t * 0.41)) - 0.5) * 0.35;
          return (w1 * 0.5 + w2 + w3 + w4) * (0.45 + uWindStrength * 0.85);
        }

        void main() {
          float t = uTime;
          float eps = 0.22;
          float hC = waveHeight(vW.xz, t);
          float hX = waveHeight(vW.xz + vec2(eps, 0.0), t);
          float hZ = waveHeight(vW.xz + vec2(0.0, eps), t);
          vec3 N = normalize(vec3((hC - hX) * 0.35, 1.0, (hC - hZ) * 0.35));

          vec3 V = normalize(cameraPosition - vW);
          float ndv = clamp(dot(N, V), 0.0, 1.0);
          float fresnel = pow(1.0 - ndv, 3.4);

          // Profondeur visuelle : turquoise glaciaire sur les bords, bleu alpin profond au centre
          float centerDist = length(vec2(vW.x / 112.0, (vW.z + 108.0) / 58.0));
          vec3 deepDay     = vec3(0.03, 0.19, 0.34);
          vec3 shallowDay  = vec3(0.09, 0.44, 0.52);
          vec3 deepNight   = vec3(0.01, 0.03, 0.08);
          vec3 shallowNight = vec3(0.02, 0.08, 0.15);

          vec3 waterDay = mix(deepDay, shallowDay, smoothstep(0.35, 1.05, centerDist));
          vec3 waterNight = mix(deepNight, shallowNight, smoothstep(0.35, 1.05, centerDist));
          vec3 waterBase = mix(waterDay, waterNight, uNightAlpha);

          // Reflet du ciel (Fresnel)
          vec3 skyRefl = mix(uZenithColor, uHorizonColor, clamp(0.35 + fresnel * 0.65, 0.0, 1.0));
          vec3 col = mix(waterBase, skyRefl * 0.95, clamp(0.16 + fresnel * 0.78, 0.0, 0.92));

          // Miroitement solaire le jour + reflet lunaire argenté la nuit (doux pour les yeux)
          vec3 Lsun = normalize(uSunDir);
          vec3 Hsun = normalize(Lsun + V);
          float specSun = pow(max(dot(N, Hsun), 0.0), 140.0) * 0.92 + pow(max(dot(N, Hsun), 0.0), 26.0) * 0.14;
          col += uSunColor * specSun * (1.0 - uNightAlpha * 0.92);

          vec3 Lmoon = normalize(-uSunDir);
          vec3 Hmoon = normalize(Lmoon + V);
          float specMoon = pow(max(dot(N, Hmoon), 0.0), 90.0) * 0.55;
          col += vec3(0.68, 0.78, 0.98) * specMoon * uNightAlpha;

          // Brume douce de vallée sur les eaux lointaines
          float dist = length(cameraPosition - vW);
          float mist = smoothstep(55.0, 260.0, dist) * 0.42;
          col = mix(col, mix(uHorizonColor, uZenithColor, 0.18), mist);

          gl_FragColor = vec4(col, 0.94);
        }
      `
    })
  );
  lakeMesh.rotation.x = -Math.PI / 2;
  lakeMesh.position.set(0, -32.0, -108);
  scene.add(lakeMesh);

  // -------------------------------------------------------------------------
  // 3. ROCHERS GRANITIQUES MOUSSUS (EXPORTÉ POUR CHALET.JS) + FORÊT INSTANCIÉE
  // -------------------------------------------------------------------------
  const rockBump = detailBump.clone();
  rockBump.needsUpdate = true;
  rockBump.repeat.set(3.5, 3.5);

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x7b8087,
    roughness: 0.90,
    metalness: 0.03,
    flatShading: true,
    bumpMap: rockBump,
    bumpScale: 0.08
  });
  rockMat.customProgramCacheKey = () => 'alpine-mossy-rock-v7';
  rockMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vRockWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vRockWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vRockWorldNormal;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Légère mousse alpine sur les faces supérieures des rochers
        float mossTop = smoothstep(0.62, 0.92, vRockWorldNormal.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.28, 0.11), mossTop * 0.46);`
      );
  };

  // Générateur aléatoire déterministe (paysage identique chez tous les amis)
  let rng = 918273;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return (rng - 1) / 2147483646;
  };

  // Forêt de ~140 sapins sculptés multi-étages en 2 draw calls seulement (InstancedMesh)
  const pinePositions = [];
  for (let i = 0; i < 190 && pinePositions.length < 142; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = 16.0 + Math.pow(rand(), 0.78) * 78;
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    // Couloir panoramique dégagé devant le chalet vers la vallée et le lac
    if (z < -10 && Math.abs(x) < 17) continue;
    if (Math.hypot(x + 14, z + 17) < 7.8 || Math.hypot(x - 8.8, z + 8.2) < 6.8) continue;
    if (distToPath(x, z) < 3.6 || getTerrainSlope(x, z) < 0.70) continue;
    const y = getTerrainHeight(x, z);
    if (y < -22 || y > 36) continue;
    pinePositions.push({
      x,
      y,
      z,
      sc: 0.76 + rand() * 0.82,
      ry: rand() * Math.PI * 2,
      tiltX: (rand() - 0.5) * 0.06,
      tiltZ: (rand() - 0.5) * 0.06,
      tint: rand()
    });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.30, 2.4, 7);
  trunkGeo.translate(0, 1.2, 0);
  const pineTrunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3221, roughness: 0.94 });
  const pineFoliageGeo = createSculptedPineFoliageGeo();
  const pineFoliageMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.01
  });

  const trunksInst = new THREE.InstancedMesh(trunkGeo, pineTrunkMat, pinePositions.length);
  const foliageInst = new THREE.InstancedMesh(pineFoliageGeo, pineFoliageMat, pinePositions.length);
  trunksInst.castShadow = true;
  trunksInst.receiveShadow = true;
  foliageInst.castShadow = true;
  foliageInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cPineA = new THREE.Color(0xdbe8d5);
  const cPineB = new THREE.Color(0xffffff);
  const cPineC = new THREE.Color(0xc2dcd8); // Touche épicéa bleuté
  const cInst = new THREE.Color();

  pinePositions.forEach((p, i) => {
    dummy.position.set(p.x, p.y - 0.22, p.z);
    dummy.rotation.set(p.tiltX, p.ry, p.tiltZ);
    dummy.scale.set(p.sc, p.sc * (0.92 + (p.tint * 0.22)), p.sc);
    dummy.updateMatrix();
    trunksInst.setMatrixAt(i, dummy.matrix);
    foliageInst.setMatrixAt(i, dummy.matrix);

    if (p.tint < 0.35) cInst.copy(cPineA);
    else if (p.tint < 0.78) cInst.copy(cPineB);
    else cInst.copy(cPineC);
    foliageInst.setColorAt(i, cInst);
  });
  trunksInst.instanceMatrix.needsUpdate = true;
  foliageInst.instanceMatrix.needsUpdate = true;
  if (foliageInst.instanceColor) foliageInst.instanceColor.needsUpdate = true;
  scene.add(trunksInst, foliageInst);

  // Grappes de rochers granitiques moussus (InstancedMesh -> 1 draw call)
  const boulderGeo = createAlpineBoulderGeo();
  const boulderList = [];
  for (let i = 0; i < 44; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = 13.5 + rand() * 54;
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    if (Math.hypot(x, z) < 13.2 || distToPath(x, z) < 2.5) continue;
    const y = getTerrainHeight(x, z);
    if (y < -28) continue;
    const mainR = 0.55 + rand() * 1.35;
    boulderList.push({ x, y, z, r: mainR });
    // 1 à 2 petits rochers satellites pour un éboulis naturel
    const sats = 1 + Math.floor(rand() * 2);
    for (let s = 0; s < sats; s++) {
      const sa = rand() * Math.PI * 2;
      const sd = mainR * (0.85 + rand() * 0.85);
      const sx = x + Math.cos(sa) * sd;
      const sz = z + Math.sin(sa) * sd;
      boulderList.push({ x: sx, y: getTerrainHeight(sx, sz), z: sz, r: mainR * (0.35 + rand() * 0.32) });
    }
  }

  const bouldersInst = new THREE.InstancedMesh(boulderGeo, rockMat, boulderList.length);
  bouldersInst.castShadow = true;
  bouldersInst.receiveShadow = true;
  boulderList.forEach((b, i) => {
    dummy.position.set(b.x, b.y + b.r * 0.14, b.z);
    dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    dummy.scale.set(b.r * (0.9 + rand() * 0.5), b.r * (0.55 + rand() * 0.42), b.r * (0.9 + rand() * 0.5));
    dummy.updateMatrix();
    bouldersInst.setMatrixAt(i, dummy.matrix);
  });
  bouldersInst.instanceMatrix.needsUpdate = true;
  scene.add(bouldersInst);

  // Petits buissons alpins (genévriers / myrtilliers) ancrés près des rochers et sapins
  const shrubGeo = new THREE.DodecahedronGeometry(0.45, 1);
  const spAttr = shrubGeo.attributes.position;
  for (let i = 0; i < spAttr.count; i++) {
    const vx = spAttr.getX(i);
    const vy = spAttr.getY(i);
    const vz = spAttr.getZ(i);
    const n = 0.82 + 0.22 * Math.sin(vx * 7 + vz * 5);
    spAttr.setXYZ(i, vx * n, vy * n * 0.68, vz * n);
  }
  shrubGeo.computeVertexNormals();
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x355e2c, roughness: 0.90, flatShading: true });
  const shrubCoords = [];
  boulderList.forEach((b) => {
    if (b.r > 0.75 && rand() < 0.7) {
      const a = rand() * Math.PI * 2;
      const sx = b.x + Math.cos(a) * (b.r * 0.95);
      const sz = b.z + Math.sin(a) * (b.r * 0.95);
      shrubCoords.push({ x: sx, y: getTerrainHeight(sx, sz), z: sz, s: 0.65 + rand() * 0.75 });
    }
  });
  pinePositions.forEach((p) => {
    if (rand() < 0.45) {
      const a = rand() * Math.PI * 2;
      const sx = p.x + Math.cos(a) * (1.2 + rand() * 1.4);
      const sz = p.z + Math.sin(a) * (1.2 + rand() * 1.4);
      if (distToPath(sx, sz) > 2.0) {
        shrubCoords.push({ x: sx, y: getTerrainHeight(sx, sz), z: sz, s: 0.75 + rand() * 0.85 });
      }
    }
  });
  if (shrubCoords.length > 0) {
    const shrubsInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubCoords.length);
    shrubsInst.castShadow = true;
    shrubsInst.receiveShadow = true;
    const cShrub1 = new THREE.Color(0x2e5827);
    const cShrub2 = new THREE.Color(0x4b7432);
    const cShrub3 = new THREE.Color(0x637330);
    shrubCoords.forEach((sh, i) => {
      dummy.position.set(sh.x, sh.y + 0.14 * sh.s, sh.z);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.set(sh.s * 1.15, sh.s * 0.85, sh.s);
      dummy.updateMatrix();
      shrubsInst.setMatrixAt(i, dummy.matrix);
      const r = rand();
      shrubsInst.setColorAt(i, r < 0.4 ? cShrub1 : r < 0.8 ? cShrub2 : cShrub3);
    });
    shrubsInst.instanceMatrix.needsUpdate = true;
    if (shrubsInst.instanceColor) shrubsInst.instanceColor.needsUpdate = true;
    scene.add(shrubsInst);
  }

  // Dalles de pierre (pas japonais) posées le long des sentiers du chalet
  const slabGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.10, 7);
  const slabMat = new THREE.MeshStandardMaterial({ color: 0x8a8780, roughness: 0.92, flatShading: true });
  const slabPoints = [];
  const sampleTrail = (ax, az, bx, bz, steps) => {
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = lerp(ax, bx, t) + (rand() - 0.5) * 0.55;
      const sz = lerp(az, bz, t) + (rand() - 0.5) * 0.55;
      slabPoints.push({ x: sx, y: getTerrainHeight(sx, sz), z: sz });
    }
  };
  sampleTrail(0, -7.8, -12.2, -15.6, 13);
  sampleTrail(0.4, -7.8, 7.0, -8.2, 7);
  const slabsInst = new THREE.InstancedMesh(slabGeo, slabMat, slabPoints.length);
  slabsInst.receiveShadow = true;
  slabPoints.forEach((sp, i) => {
    dummy.position.set(sp.x, sp.y + 0.015, sp.z);
    dummy.rotation.set((rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08);
    dummy.scale.set(0.85 + rand() * 0.55, 1.0, 0.72 + rand() * 0.42);
    dummy.updateMatrix();
    slabsInst.setMatrixAt(i, dummy.matrix);
  });
  slabsInst.instanceMatrix.needsUpdate = true;
  scene.add(slabsInst);

  // -------------------------------------------------------------------------
  // 4. OCÉAN D'HERBE AU VENT (RAFALES ROULANTES + TRANSLUCIDITÉ SOLAIRE)
  // -------------------------------------------------------------------------
  const grassUniforms = {
    uTime: { value: 0 },
    uWindStrength: { value: 0.44 },
    uPlayerPos: { value: new THREE.Vector3(0, 12, 0) },
    uSunDir: skyUniforms.uSunDir,
    uSunColor: skyUniforms.uSunColor,
    uGoldenAlpha: skyUniforms.uGoldenAlpha,
    uNightAlpha: skyUniforms.uNightAlpha
  };

  const grassMat = new THREE.ShaderMaterial({
    uniforms: grassUniforms,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime, uWindStrength;
      uniform vec3 uPlayerPos;
      varying float vH;
      varying float vShade;
      varying float vGust;
      varying float vPatch;

      void main() {
        vH = uv.y;
        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 pos = position;

        // Vagues de rafales lentes qui roulent sur tout l'alpage
        float gust = sin(worldBase.x * 0.075 + worldBase.z * 0.055 - uTime * (0.95 + uWindStrength * 1.45)) * 0.5 + 0.5;
        float flutter = sin(worldBase.x * 0.24 + worldBase.z * 0.16 + uTime * (1.85 + uWindStrength * 2.5))
                      + 0.45 * cos(worldBase.x * 0.52 - worldBase.z * 0.38 + uTime * 3.1);
        float bend = (0.12 + uWindStrength * 0.56) * (flutter * 0.72 + gust * 0.85) * vH * vH;
        pos.x += bend;
        pos.z += bend * 0.42;
        pos.y -= abs(bend) * 0.18 * vH; // Courbure naturelle vers le bas

        // Écartement doux sous les pas du joueur
        vec2 toP = worldBase.xz - uPlayerPos.xz;
        float dP = length(toP);
        if (dP < 1.45 && dP > 0.001) {
          float push = (1.0 - dP / 1.45) * 0.58 * vH;
          vec2 dir = normalize(toP);
          pos.x += dir.x * push;
          pos.z += dir.y * push;
        }

        vGust = gust;
        vPatch = 0.5 + 0.5 * sin(worldBase.x * 0.09 + cos(worldBase.z * 0.08));
        vShade = 0.78 + 0.22 * sin(worldBase.x * 0.21 + worldBase.z * 0.17);
        gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uNightAlpha, uGoldenAlpha;
      uniform vec3 uSunDir, uSunColor;
      varying float vH;
      varying float vShade;
      varying float vGust;
      varying float vPatch;

      void main() {
        vec3 rootC = vec3(0.09, 0.23, 0.07);
        vec3 tipLush = vec3(0.37, 0.61, 0.16);
        vec3 tipGold = vec3(0.56, 0.63, 0.20);
        vec3 tipC = mix(tipLush, tipGold, vPatch * 0.65);

        vec3 col = mix(rootC, tipC, smoothstep(0.0, 1.0, vH)) * vShade;
        // Chaleur dorée subtile au coucher du soleil & léger reflet de rafale
        col = mix(col, col * vec3(1.16, 0.88, 0.72), uGoldenAlpha * 0.48);
        float sunGlow = smoothstep(0.48, 1.0, vH) * (0.12 + vGust * 0.16) * (1.0 - uNightAlpha * 0.92);
        col += uSunColor * sunGlow * 0.15;

        // Ambiance bleutée nocturne profonde
        col = mix(col, col * vec3(0.18, 0.28, 0.50), uNightAlpha * 0.88);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  let grassMesh = null;
  function buildGrass(count) {
    if (grassMesh) {
      scene.remove(grassMesh);
      grassMesh.geometry.dispose();
    }
    const bladeGeo = new THREE.PlaneGeometry(0.115, 0.64, 1, 3);
    bladeGeo.translate(0, 0.32, 0);
    const bp = bladeGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const y = bp.getY(i);
      const taper = 1.0 - Math.pow(y / 0.64, 1.45);
      bp.setX(i, bp.getX(i) * taper);
    }

    grassMesh = new THREE.InstancedMesh(bladeGeo, grassMat, count);
    let placed = 0;
    let attempts = 0;
    while (placed < count && attempts < count * 3) {
      attempts++;
      const rad = Math.sqrt(Math.random()) * 58;
      const ang = Math.random() * Math.PI * 2;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (x > -6.3 && x < 6.3 && z > -7.8 && z < 7.0) continue;
      if (Math.hypot(x - 8.8, z + 8.2) < 2.3) continue;
      if (distToPath(x, z) < 1.35) continue;
      if (getTerrainSlope(x, z) < 0.72) continue;

      dummy.position.set(x, getTerrainHeight(x, z) - 0.04, z);
      dummy.rotation.set(0, Math.random() * Math.PI, 0);
      const s = 0.72 + Math.random() * 0.82;
      dummy.scale.set(s, s * (0.85 + Math.random() * 0.48), s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(placed++, dummy.matrix);
    }
    grassMesh.count = placed;
    grassMesh.instanceMatrix.needsUpdate = true;
    grassMesh.frustumCulled = false;
    scene.add(grassMesh);
  }
  buildGrass(QUALITY.normal.count);

  // -------------------------------------------------------------------------
  // 5. FLEURS ALPINES SAUVAGES AU VENT (2 600 FLEURS EN 1 DRAW CALL)
  // -------------------------------------------------------------------------
  const flowerCount = 2600;
  const flowerGeo = createWildflowerGeo();
  const flowerPalette = [
    new THREE.Color(0xfef08a), // Bouton d'or
    new THREE.Color(0xf8fafc), // Marguerite / Edelweiss
    new THREE.Color(0x60a5fa), // Gentiane alpine
    new THREE.Color(0xfb7185), // Rhododendron rose
    new THREE.Color(0xc084fc)  // Campanule violette
  ];

  const flowerColorArr = new Float32Array(flowerCount * 3);
  const flowerMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: grassUniforms.uTime,
      uWindStrength: grassUniforms.uWindStrength,
      uPlayerPos: grassUniforms.uPlayerPos,
      uNightAlpha: skyUniforms.uNightAlpha
    },
    side: THREE.DoubleSide,
    vertexShader: `
      attribute vec3 aFlowerColor;
      uniform float uTime, uWindStrength;
      uniform vec3 uPlayerPos;
      varying vec3 vCol;
      varying float vIsPetal;

      void main() {
        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 pos = position;
        float h = clamp(pos.y / 0.35, 0.0, 1.0);

        float gust = sin(worldBase.x * 0.075 + worldBase.z * 0.055 - uTime * (0.95 + uWindStrength * 1.45)) * 0.5 + 0.5;
        float flutter = sin(worldBase.x * 0.24 + worldBase.z * 0.16 + uTime * (1.85 + uWindStrength * 2.5));
        float bend = (0.09 + uWindStrength * 0.38) * (flutter * 0.7 + gust * 0.8) * h * h;
        pos.x += bend;
        pos.z += bend * 0.4;

        vec2 toP = worldBase.xz - uPlayerPos.xz;
        float dP = length(toP);
        if (dP < 1.45 && dP > 0.001) {
          float push = (1.0 - dP / 1.45) * 0.45 * h;
          vec2 dir = normalize(toP);
          pos.x += dir.x * push;
          pos.z += dir.y * push;
        }

        // Distinction tige vs corolle de pétales
        vIsPetal = step(0.24, position.y);
        vCol = mix(color, aFlowerColor, vIsPetal * step(0.9, color.b));
        gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uNightAlpha;
      varying vec3 vCol;
      varying float vIsPetal;

      void main() {
        vec3 col = vCol * (0.92 + 0.14 * vIsPetal);
        col = mix(col, col * vec3(0.25, 0.36, 0.60), uNightAlpha * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    vertexColors: true
  });

  const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  let fPlaced = 0;
  let fAttempts = 0;
  while (fPlaced < flowerCount && fAttempts < flowerCount * 5) {
    fAttempts++;
    const rad = Math.sqrt(rand()) * 48;
    const ang = rand() * Math.PI * 2;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (x > -6.5 && x < 6.5 && z > -8.0 && z < 7.2) continue;
    if (Math.hypot(x - 8.8, z + 8.2) < 2.6) continue;
    if (distToPath(x, z) < 1.55) continue;
    if (getTerrainSlope(x, z) < 0.76) continue;

    // Regroupement naturel en bouquets fleuris (fbm)
    const cluster = fbm(x * 0.11 + 4.2, z * 0.11 - 2.1, 2);
    if (cluster < -0.05 && rand() > 0.18) continue;

    dummy.position.set(x, getTerrainHeight(x, z) - 0.02, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    const fs = 0.85 + rand() * 0.65;
    dummy.scale.set(fs, fs, fs);
    dummy.updateMatrix();
    flowerMesh.setMatrixAt(fPlaced, dummy.matrix);

    // Couleur cohérente par massif de fleurs
    const speciesIdx = Math.abs(Math.floor((fbm(x * 0.08, z * 0.08, 2) + 0.6) * 5.2 + rand() * 0.6)) % flowerPalette.length;
    const fc = flowerPalette[speciesIdx];
    flowerColorArr[fPlaced * 3] = fc.r;
    flowerColorArr[fPlaced * 3 + 1] = fc.g;
    flowerColorArr[fPlaced * 3 + 2] = fc.b;
    fPlaced++;
  }
  flowerGeo.setAttribute('aFlowerColor', new THREE.InstancedBufferAttribute(flowerColorArr, 3));
  flowerMesh.count = fPlaced;
  flowerMesh.instanceMatrix.needsUpdate = true;
  flowerMesh.frustumCulled = false;
  scene.add(flowerMesh);

  // -------------------------------------------------------------------------
  // 6. PARTICULES PRINTANIÈRES (Pollen doré / Lucioles chaudes) & PLUIE 3D
  // -------------------------------------------------------------------------
  const pCount = 260;
  const pPositions = new Float32Array(pCount * 3);
  const pSeed = new Float32Array(pCount);
  for (let i = 0; i < pCount; i++) {
    pPositions[i * 3] = (Math.random() - 0.5) * 66;
    pPositions[i * 3 + 1] = 11 + Math.random() * 12;
    pPositions[i * 3 + 2] = (Math.random() - 0.5) * 66;
    pSeed[i] = Math.random() * Math.PI * 2;
  }
  const pollenGeo = new THREE.BufferGeometry();
  pollenGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  const pollenMat = new THREE.PointsMaterial({
    color: 0xfff2b2,
    size: 0.16,
    transparent: true,
    opacity: 0.75,
    depthWrite: false
  });
  const pollenPoints = new THREE.Points(pollenGeo, pollenMat);
  scene.add(pollenPoints);
  const cFirefly = new THREE.Color(0xffd452);

  const rainCount = 650;
  const rainPositions = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 44;
    const ry = 10 + Math.random() * 24;
    const rz = (Math.random() - 0.5) * 44;
    rainPositions[i * 6] = rx;
    rainPositions[i * 6 + 1] = ry;
    rainPositions[i * 6 + 2] = rz;
    rainPositions[i * 6 + 3] = rx;
    rainPositions[i * 6 + 4] = ry - 0.55;
    rainPositions[i * 6 + 5] = rz;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xcbe3ff, transparent: true, opacity: 0 });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  scene.add(rainLines);

  /**
   * Met à jour le terrain, le lac, l'herbe, les fleurs, les particules et la pluie 3D.
   */
  function update(dt, elapsed, playerPos, rainVol, nightFactor) {
    const wind = grassUniforms.uWindStrength.value;
    terrainUniforms.uTime.value = elapsed;
    terrainUniforms.uRainWetness.value = lerp(
      terrainUniforms.uRainWetness.value,
      rainVol > 0.15 ? Math.min(1, (rainVol - 0.15) * 1.25) : 0,
      Math.min(1, dt * 1.6)
    );

    lakeUniforms.uTime.value = elapsed;
    lakeUniforms.uWindStrength.value = wind;
    grassUniforms.uTime.value = elapsed;
    grassUniforms.uPlayerPos.value.copy(playerPos);

    // Teinte & taille pollen -> lucioles nocturnes
    pollenMat.color.set(0xfff2b2).lerp(cFirefly, nightFactor);
    pollenMat.size = lerp(0.15, 0.24, nightFactor);

    const pa = pollenPoints.geometry.attributes.position;
    for (let i = 0; i < pCount; i++) {
      let px = pa.getX(i) + (0.4 + wind * 1.4) * dt;
      let py = pa.getY(i) + Math.sin(elapsed * 0.9 + pSeed[i]) * 0.16 * dt;
      const pz = pa.getZ(i) + Math.cos(elapsed * 0.7 + pSeed[i]) * 0.24 * dt;
      if (px > 35) px = -35;
      if (py < 10) py = 24;
      pa.setXYZ(i, px, py, pz);
    }
    pa.needsUpdate = true;

    // Pluie 3D dynamique liée au curseur Pluie fine (> 15 %)
    if (rainVol > 0.15) {
      rainLines.visible = true;
      rainMat.opacity = Math.min(0.55, (rainVol - 0.15) * 0.72);
      const rp = rainLines.geometry.attributes.position;
      for (let i = 0; i < rainCount; i++) {
        let y = rp.getY(i * 2) - (16 + rainVol * 10) * dt;
        let x = rp.getX(i * 2) + wind * 2.5 * dt;
        if (y < 9) {
          y = 30 + Math.random() * 6;
          x = playerPos.x + (Math.random() - 0.5) * 44;
        }
        const z = rp.getZ(i * 2);
        rp.setXYZ(i * 2, x, y, z);
        rp.setXYZ(i * 2 + 1, x - wind * 0.08, y - 0.55, z);
      }
      rp.needsUpdate = true;
    } else {
      rainLines.visible = false;
    }
  }

  return {
    rockMat,
    grassUniforms,
    buildGrass,
    setWind: (v) => {
      grassUniforms.uWindStrength.value = v;
    },
    getWind: () => grassUniforms.uWindStrength.value,
    update
  };
}
