/**
 * DeepTalk · Le Refuge — Monde Alpin Ultime V10 (Esthétique Stylisée Épurée & 60 FPS)
 *
 * Philosophie V10 :
 *  - Rendu propre, lisible et stylisé (façon Firewatch / Zelda) : couleurs alpines veloutées
 *    sans grain bruyant ni shader pixel lourd -> gros gain de FPS réinvesti en détails sur la map !
 *  - Harmonisation totale sur TOUT le massif :
 *      • ~480 sapins & mélèzes répartis du plateau sud jusqu'aux rives du lac, au ravin,
 *        à la corniche Est et aux premiers flancs de la grande montagne d'en face.
 *      • Océan d'herbe au vent étendu à TOUTES les zones vertes de la carte (plus seulement le chalet !).
 *      • 3 600 fleurs alpines colorées réparties jusque sur le Col du Printemps & les clairières.
 *      • Cascade alpine animée se jetant dans la crique Nord-Est du lac + brume d'écume.
 *      • Lac turquoise stylisé à reflets doux & miroitement solaire/lunaire.
 */

import * as THREE from 'three';
import {
  LAKE_Y,
  LAKE_CENTER_X,
  LAKE_CENTER_Z,
  LAKE_RX,
  LAKE_RZ,
  FLAT_CLEARINGS,
  getTerrainHeight,
  getTerrainSlope,
  distToPath,
  getLakeNormDist,
  fbm,
  lerp,
  smoothstep
} from './terrain.js';
import { createSmokeTexture } from './textures.js';

export const QUALITY = {
  eco: { count: 28000, pr: 1.25, label: '28 000 brins' },
  normal: { count: 48000, pr: 1.50, label: '48 000 brins' },
  ultra: { count: 72000, pr: 1.75, label: '72 000 brins' }
};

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
 * Sapin alpin stylisé à 4 couronnes étagées (silhouette nette, zéro lag en InstancedMesh).
 */
function createStylizedPineGeo() {
  const tiers = [
    { r: 2.05, h: 2.45, y: 2.25, segs: 8, colTop: 0x356c3c, colBot: 0x1b3c25 },
    { r: 1.65, h: 2.30, y: 3.55, segs: 8, colTop: 0x3e7b44, colBot: 0x1f452a },
    { r: 1.22, h: 2.10, y: 4.78, segs: 7, colTop: 0x48894d, colBot: 0x255132 },
    { r: 0.72, h: 1.75, y: 5.95, segs: 7, colTop: 0x559a57, colBot: 0x2c5c39 }
  ];

  const parts = tiers.map((t, idx) => {
    const g = new THREE.ConeGeometry(t.r, t.h, t.segs, 1, false);
    const pos = g.attributes.position;
    const cTop = new THREE.Color(t.colTop);
    const cBot = new THREE.Color(t.colBot);
    const cTmp = new THREE.Color();
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i);
      let vy = pos.getY(i);
      let vz = pos.getZ(i);
      const normY = (vy + t.h * 0.5) / t.h;
      const ang = Math.atan2(vz, vx);
      if (Math.hypot(vx, vz) > 0.05) {
        const wave = 1.0 + Math.sin(ang * 4 + idx * 1.7) * 0.09 * (1.0 - normY);
        vx *= wave;
        vz *= wave;
      }
      pos.setXYZ(i, vx, vy + t.y, vz);
      cTmp.copy(cBot).lerp(cTop, Math.max(0, Math.min(1, normY)));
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

function createWildflowerGeo() {
  const parts = [];
  const stem = new THREE.CylinderGeometry(0.012, 0.016, 0.30, 4);
  stem.translate(0, 0.15, 0);
  parts.push({ geo: stem, color: 0x3b7a2c });
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    const pet = new THREE.PlaneGeometry(0.07, 0.095);
    pet.rotateX(-Math.PI * 0.36);
    pet.rotateY(a);
    pet.translate(Math.sin(a) * 0.044, 0.31, Math.cos(a) * 0.044);
    parts.push({ geo: pet, color: 0xffffff });
  }
  const center = new THREE.OctahedronGeometry(0.028, 0);
  center.scale(1, 0.55, 1);
  center.translate(0, 0.315, 0);
  parts.push({ geo: center, color: 0xfacc15 });
  return mergeColoredGeometries(parts);
}

/**
 * Vérifie si un point (x, z) est dans une zone réservée (chalet, clairière d'easter egg, pont, tunnel).
 */
function isNearLandmarkOrTunnel(x, z) {
  if (x > -8.5 && x < 8.5 && z > -9.5 && z < 8.5) return true; // Chalet + terrasse
  if (Math.hypot(x - 8.8, z + 8.2) < 5.2) return true; // Feu de camp
  if (x > -76 && x < -60 && z < -68 && z > -110) return true; // Couloir du Tunnel
  if (Math.hypot(x + 48, z + 41) < 12.5) return true; // Pont suspendu & ravin
  if (Math.hypot(x - 29, z + 221) < 10.5) return true; // Passerelle de l'Aiguille
  for (let i = 0; i < FLAT_CLEARINGS.length; i++) {
    const c = FLAT_CLEARINGS[i];
    if (Math.hypot(x - c[0], z - c[1]) < c[3] + 1.8) return true;
  }
  return false;
}

export function createWorld(scene, skyUniforms) {
  // -------------------------------------------------------------------------
  // 1. TERRAIN ALPIN STYLISÉ & NET (256x256, VERTEX COLORS HARMONIEUX, 0 LAG)
  // -------------------------------------------------------------------------
  const terrainGeo = new THREE.PlaneGeometry(660, 660, 256, 256);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    tPos.setY(i, getTerrainHeight(tPos.getX(i), tPos.getZ(i)));
  }
  terrainGeo.computeVertexNormals();

  const tNorm = terrainGeo.attributes.normal;
  const tColors = new Float32Array(tPos.count * 3);

  // Palette stylisée douce et riche (façon Firewatch / Breath of the Wild)
  const cGrassDeep = new THREE.Color(0x3f7b34);
  const cGrassLush = new THREE.Color(0x5c9a3f);
  const cGrassWarm = new THREE.Color(0x7baa46);
  const cAlpineTundra = new THREE.Color(0x7c8f4a);
  const cRockSlate = new THREE.Color(0x6b727d);
  const cRockWarm = new THREE.Color(0x7f796f);
  const cSnowClean = new THREE.Color(0xe6eef7);
  const cShoreSand = new THREE.Color(0x9a8f79);
  const cPathDirt = new THREE.Color(0xa68963);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const y = tPos.getY(i);
    const z = tPos.getZ(i);
    const ny = tNorm.getY(i);

    const nMacro = 0.5 + 0.5 * fbm(x * 0.018, z * 0.018, 3);
    const nPatch = 0.5 + 0.5 * fbm(x * 0.055 + 3.1, z * 0.055 - 1.7, 2);

    // Prairie printanière douce -> alpage doré en altitude
    tmpCol.copy(cGrassDeep).lerp(cGrassLush, nMacro);
    tmpCol.lerp(cGrassWarm, smoothstep(0.45, 0.85, nPatch) * 0.45);
    tmpCol.lerp(cAlpineTundra, smoothstep(19, 34, y) * 0.65);

    // Roche propre sur les pentes raides et hauts sommets
    const rockCol = cRockSlate.clone().lerp(cRockWarm, nMacro * 0.55);
    const rockMask = Math.min(1, smoothstep(0.84, 0.58, ny) * 0.94 + smoothstep(32, 46, y) * 0.45);
    tmpCol.lerp(rockCol, rockMask);

    // Neige alpine propre sur les cimes (sans éblouir)
    const snowLine = 39 + (nMacro - 0.5) * 9;
    const snowMask = smoothstep(snowLine, snowLine + 13, y) * smoothstep(0.42, 0.78, ny);
    tmpCol.lerp(cSnowClean, snowMask);

    // Rive de galets clairs autour du lac glaciaire
    const shoreMask = 1.0 - smoothstep(LAKE_Y - 0.2, LAKE_Y + 3.2, y);
    if (shoreMask > 0.01 && getLakeNormDist(x, z) < 1.35) {
      tmpCol.lerp(cShoreSand, shoreMask * 0.85);
    }

    // Sentiers ocre bien lisibles sur TOUTE la boucle 360°
    const dp = distToPath(x, z);
    if (dp < 2.65 && y > LAKE_Y + 0.25) {
      const pathMask = 1.0 - smoothstep(1.15, 2.65, dp);
      tmpCol.lerp(cPathDirt, pathMask * 0.86);
    }

    tColors[i * 3] = tmpCol.r;
    tColors[i * 3 + 1] = tmpCol.g;
    tColors[i * 3 + 2] = tmpCol.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.02
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // -------------------------------------------------------------------------
  // 2. LAC ALPIN TURQUOISE STYLISÉ + CASCADE ALPINE ANIMÉE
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
    new THREE.PlaneGeometry(LAKE_RX * 2.55, LAKE_RZ * 2.55, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: lakeUniforms,
      transparent: true,
      vertexShader: `
        varying vec3 vW;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vW = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime, uWindStrength, uNightAlpha;
        uniform vec3 uSunDir, uSunColor, uHorizonColor, uZenithColor;
        varying vec3 vW;

        void main() {
          float t = uTime;
          float w1 = sin(vW.x * 0.22 + t * 1.15) * cos(vW.z * 0.20 - t * 0.95);
          float w2 = sin((vW.x - vW.z) * 0.38 + t * 1.65) * 0.45;
          float wave = (w1 + w2) * 0.5 + 0.5;

          // Normale douce pour un reflet Fresnel propre et lisible
          vec3 N = normalize(vec3(
            cos(vW.x * 0.22 + t * 1.15) * 0.06 * (0.5 + uWindStrength),
            1.0,
            sin(vW.z * 0.20 - t * 0.95) * 0.06 * (0.5 + uWindStrength)
          ));
          vec3 V = normalize(cameraPosition - vW);
          float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);

          float distCenter = length(vec2(vW.x / 56.0, (vW.z + 104.0) / 36.0));
          vec3 deepDay = vec3(0.05, 0.27, 0.45);
          vec3 shallowDay = vec3(0.14, 0.54, 0.62);
          vec3 deepNight = vec3(0.02, 0.06, 0.13);
          vec3 shallowNight = vec3(0.04, 0.12, 0.22);

          vec3 baseDay = mix(deepDay, shallowDay, smoothstep(0.32, 1.02, distCenter));
          vec3 baseNight = mix(deepNight, shallowNight, smoothstep(0.32, 1.02, distCenter));
          vec3 water = mix(baseDay, baseNight, uNightAlpha);
          water *= (0.93 + 0.14 * wave);

          // Reflet doux du ciel & miroitement soleil / lune
          vec3 skyRefl = mix(uZenithColor, uHorizonColor, 0.55);
          vec3 col = mix(water, skyRefl, clamp(0.15 + fresnel * 0.58, 0.0, 0.72));

          vec3 Lsun = normalize(uSunDir);
          vec3 Hsun = normalize(Lsun + V);
          float specSun = pow(max(dot(N, Hsun), 0.0), 110.0) * 0.72;
          col += uSunColor * specSun * (1.0 - uNightAlpha * 0.9);

          vec3 Lmoon = normalize(-uSunDir);
          vec3 Hmoon = normalize(Lmoon + V);
          float specMoon = pow(max(dot(N, Hmoon), 0.0), 75.0) * 0.42;
          col += vec3(0.70, 0.82, 1.0) * specMoon * uNightAlpha;

          // Légère écume stylisée près du rivage & de la cascade
          float foamLine = smoothstep(0.88, 1.04, distCenter) * (0.4 + 0.6 * wave) * 0.18;
          col += vec3(0.85, 0.95, 1.0) * foamLine * (1.0 - uNightAlpha * 0.65);

          gl_FragColor = vec4(col, 0.92);
        }
      `
    })
  );
  lakeMesh.rotation.x = -Math.PI / 2;
  lakeMesh.position.set(LAKE_CENTER_X, LAKE_Y, LAKE_CENTER_Z);
  scene.add(lakeMesh);

  // Cascade Alpine animée se jetant dans la crique Nord-Est du lac (x = 46, z = -132)
  const waterfallUniforms = { uTime: { value: 0 }, uNightAlpha: skyUniforms.uNightAlpha };
  const waterfallMat = new THREE.ShaderMaterial({
    uniforms: waterfallUniforms,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uNightAlpha;
      varying vec2 vUv;
      void main() {
        float flow1 = sin(vUv.x * 24.0) * 0.5 + 0.5;
        float flow2 = sin(vUv.y * 18.0 + uTime * 7.5 + flow1 * 2.5) * 0.5 + 0.5;
        float streak = smoothstep(0.25, 0.85, flow1 * 0.55 + flow2 * 0.55);
        float edgeFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        float topBot = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        vec3 col = mix(vec3(0.32, 0.72, 0.88), vec3(0.92, 0.98, 1.0), streak);
        col = mix(col, col * vec3(0.28, 0.42, 0.68), uNightAlpha * 0.75);
        gl_FragColor = vec4(col, edgeFade * topBot * (0.55 + 0.35 * streak));
      }
    `
  });
  const waterfallMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 17.5), waterfallMat);
  waterfallMesh.position.set(45.5, LAKE_Y + 7.2, -135.5);
  waterfallMesh.rotation.y = -0.58;
  waterfallMesh.rotation.x = -0.22;
  scene.add(waterfallMesh);

  // Nuage d'écume doux au pied de la cascade
  const mistTex = createSmokeTexture();
  const waterfallMist = [];
  for (let i = 0; i < 5; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: mistTex, color: 0xeaf7ff, transparent: true, opacity: 0.32, depthWrite: false })
    );
    sp.position.set(43.5 + (i - 2) * 1.4, LAKE_Y + 0.9 + (i % 2) * 0.6, -132.5 + (i % 3) * 0.8);
    sp.scale.set(5.2, 3.2, 1);
    scene.add(sp);
    waterfallMist.push({ sp, baseY: sp.position.y, phase: i * 1.3 });
  }

  // -------------------------------------------------------------------------
  // 3. FORÊT ALPINE HARMONISÉE SUR TOUT LE MASSIF (~480 SAPINS EN 2 DRAW CALLS)
  // -------------------------------------------------------------------------
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x767d87,
    roughness: 0.90,
    flatShading: true
  });

  let rng = 918273;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return (rng - 1) / 2147483646;
  };

  const pinePositions = [];
  const tryAddPine = (x, z, scMin = 0.78, scMax = 1.52) => {
    if (isNearLandmarkOrTunnel(x, z)) return false;
    if (distToPath(x, z) < 4.2) return false;
    if (getLakeNormDist(x, z) < 1.08) return false;
    const y = getTerrainHeight(x, z);
    if (y < LAKE_Y + 1.2 || y > 22.5) return false; // Limite naturelle des arbres (treeline)
    if (getTerrainSlope(x, z) < 0.70) return false;
    pinePositions.push({
      x,
      y,
      z,
      sc: scMin + rand() * (scMax - scMin),
      ry: rand() * Math.PI * 2,
      tiltX: (rand() - 0.5) * 0.05,
      tiltZ: (rand() - 0.5) * 0.05,
      tint: rand()
    });
    return true;
  };

  // Zone A : Autour du chalet & bois du Sud (~145 sapins)
  for (let i = 0; i < 320 && pinePositions.length < 145; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = 16 + Math.pow(rand(), 0.78) * 76;
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    if (z < -12 && Math.abs(x) < 17) continue; // Garde la vue panoramique de la terrasse dégagée !
    tryAddPine(x, z, 0.80, 1.55);
  }

  // Zone B : Harmonisation sur TOUTE la carte (rives du lac, ravin, corniche Est, flancs Nord) (~335 sapins)
  for (let i = 0; i < 1600 && pinePositions.length < 480; i++) {
    const x = -185 + rand() * 370;
    const z = -205 + rand() * 295;
    // Petit regroupement naturel par bosquets (fbm) pour un rendu forestier crédible
    if (fbm(x * 0.025 + 1.5, z * 0.025 - 2.2, 2) < -0.18 && rand() > 0.25) continue;
    if (z > -22 && z < 8 && Math.abs(x) < 18) continue;
    tryAddPine(x, z, 0.75, 1.65);
  }

  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.30, 2.3, 6);
  trunkGeo.translate(0, 1.15, 0);
  const pineTrunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3524, roughness: 0.94 });
  const pineFoliageGeo = createStylizedPineGeo();
  const pineFoliageMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });

  const trunksInst = new THREE.InstancedMesh(trunkGeo, pineTrunkMat, pinePositions.length);
  const foliageInst = new THREE.InstancedMesh(pineFoliageGeo, pineFoliageMat, pinePositions.length);
  trunksInst.castShadow = true;
  trunksInst.receiveShadow = true;
  foliageInst.castShadow = true;
  foliageInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cPineA = new THREE.Color(0xd7e7d2);
  const cPineB = new THREE.Color(0xffffff);
  const cPineC = new THREE.Color(0xbcd9d4);
  const cLarchGold = new THREE.Color(0xd8c878); // Quelques mélèzes dorés subtils en altitude
  const cInst = new THREE.Color();

  pinePositions.forEach((p, i) => {
    dummy.position.set(p.x, p.y - 0.2, p.z);
    dummy.rotation.set(p.tiltX, p.ry, p.tiltZ);
    dummy.scale.set(p.sc, p.sc * (0.9 + p.tint * 0.25), p.sc);
    dummy.updateMatrix();
    trunksInst.setMatrixAt(i, dummy.matrix);
    foliageInst.setMatrixAt(i, dummy.matrix);

    if (p.y > 17.5 && p.tint > 0.84) cInst.copy(cLarchGold);
    else if (p.tint < 0.35) cInst.copy(cPineA);
    else if (p.tint < 0.78) cInst.copy(cPineB);
    else cInst.copy(cPineC);
    foliageInst.setColorAt(i, cInst);
  });
  trunksInst.instanceMatrix.needsUpdate = true;
  foliageInst.instanceMatrix.needsUpdate = true;
  if (foliageInst.instanceColor) foliageInst.instanceColor.needsUpdate = true;
  scene.add(trunksInst, foliageInst);

  // Rochers granitiques harmonisés sur tout le massif (sans jamais gêner les chemins)
  const boulderGeo = new THREE.DodecahedronGeometry(1.0, 0);
  const boulderList = [];
  for (let i = 0; i < 420 && boulderList.length < 155; i++) {
    const x = -180 + rand() * 360;
    const z = -235 + rand() * 310;
    if (isNearLandmarkOrTunnel(x, z)) continue;
    if (distToPath(x, z) < 3.8) continue;
    if (getLakeNormDist(x, z) < 0.96) continue;
    const y = getTerrainHeight(x, z);
    if (y < LAKE_Y - 0.3) continue;
    boulderList.push({ x, y, z, r: 0.55 + rand() * 1.65 });
  }
  const bouldersInst = new THREE.InstancedMesh(boulderGeo, rockMat, boulderList.length);
  bouldersInst.castShadow = true;
  bouldersInst.receiveShadow = true;
  boulderList.forEach((b, i) => {
    dummy.position.set(b.x, b.y + b.r * 0.15, b.z);
    dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    dummy.scale.set(b.r * (0.9 + rand() * 0.5), b.r * (0.55 + rand() * 0.4), b.r * (0.9 + rand() * 0.5));
    dummy.updateMatrix();
    bouldersInst.setMatrixAt(i, dummy.matrix);
  });
  bouldersInst.instanceMatrix.needsUpdate = true;
  scene.add(bouldersInst);

  // -------------------------------------------------------------------------
  // 4. OCÉAN D'HERBE HARMONISÉ SUR TOUTE LA CARTE (CHALET + LAC + MONTAGNE)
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
      varying float vPatch;

      void main() {
        vH = uv.y;
        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 pos = position;

        float gust = sin(worldBase.x * 0.075 + worldBase.z * 0.055 - uTime * (0.95 + uWindStrength * 1.45)) * 0.5 + 0.5;
        float flutter = sin(worldBase.x * 0.24 + worldBase.z * 0.16 + uTime * (1.85 + uWindStrength * 2.5));
        float bend = (0.12 + uWindStrength * 0.52) * (flutter * 0.65 + gust * 0.80) * vH * vH;
        pos.x += bend;
        pos.z += bend * 0.42;

        vec2 toP = worldBase.xz - uPlayerPos.xz;
        float dP = length(toP);
        if (dP < 1.45 && dP > 0.001) {
          float push = (1.0 - dP / 1.45) * 0.58 * vH;
          vec2 dir = normalize(toP);
          pos.x += dir.x * push;
          pos.z += dir.y * push;
        }

        vPatch = 0.5 + 0.5 * sin(worldBase.x * 0.06 + cos(worldBase.z * 0.06));
        vShade = 0.80 + 0.20 * sin(worldBase.x * 0.18 + worldBase.z * 0.16);
        gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uNightAlpha, uGoldenAlpha;
      varying float vH;
      varying float vShade;
      varying float vPatch;

      void main() {
        vec3 rootC = vec3(0.14, 0.32, 0.11);
        vec3 tipLush = vec3(0.42, 0.67, 0.20);
        vec3 tipWarm = vec3(0.58, 0.68, 0.24);
        vec3 col = mix(rootC, mix(tipLush, tipWarm, vPatch * 0.55), smoothstep(0.0, 1.0, vH)) * vShade;
        col = mix(col, col * vec3(1.14, 0.88, 0.74), uGoldenAlpha * 0.42);
        col = mix(col, col * vec3(0.22, 0.32, 0.54), uNightAlpha * 0.85);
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
    const bladeGeo = new THREE.PlaneGeometry(0.12, 0.64, 1, 3);
    bladeGeo.translate(0, 0.32, 0);
    const bp = bladeGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const y = bp.getY(i);
      bp.setX(i, bp.getX(i) * (1.0 - Math.pow(y / 0.64, 1.45)));
    }

    grassMesh = new THREE.InstancedMesh(bladeGeo, grassMat, count);
    let placed = 0;
    const homeQuota = Math.floor(count * 0.52);

    // 1. 52 % d'herbe dense autour du chalet, du Belvédère et des bois Sud
    let attempts = 0;
    while (placed < homeQuota && attempts < homeQuota * 3) {
      attempts++;
      const rad = Math.sqrt(Math.random()) * 62;
      const ang = Math.random() * Math.PI * 2;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (x > -6.3 && x < 6.3 && z > -7.8 && z < 7.0) continue;
      if (Math.hypot(x - 8.8, z + 8.2) < 2.3) continue;
      if (distToPath(x, z) < 1.8) continue;
      if (getTerrainSlope(x, z) < 0.72) continue;
      const y = getTerrainHeight(x, z);
      if (y < LAKE_Y + 0.9 || y > 28) continue;

      dummy.position.set(x, y - 0.04, z);
      dummy.rotation.set(0, Math.random() * Math.PI, 0);
      const s = 0.75 + Math.random() * 0.85;
      dummy.scale.set(s, s * (0.85 + Math.random() * 0.45), s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(placed++, dummy.matrix);
    }

    // 2. 48 % d'herbe harmonisée sur TOUT le reste du massif (rives du lac, ravin, corniche Est, flancs Nord & Col)
    attempts = 0;
    while (placed < count && attempts < (count - homeQuota) * 5) {
      attempts++;
      const x = -135 + Math.random() * 270;
      const z = -220 + Math.random() * 285;
      if (x > -6.5 && x < 6.5 && z > -8.0 && z < 7.2) continue;
      if (x > -72 && x < -64 && z < -72 && z > -106) continue; // Pas d'herbe dans le tunnel
      if (getLakeNormDist(x, z) < 1.03) continue;
      if (distToPath(x, z) < 2.1) continue;
      const y = getTerrainHeight(x, z);
      if (y < LAKE_Y + 0.9 || y > 29.5) continue;
      if (getTerrainSlope(x, z) < 0.70) continue;

      dummy.position.set(x, y - 0.04, z);
      dummy.rotation.set(0, Math.random() * Math.PI, 0);
      const s = 0.85 + Math.random() * 0.95; // Brins légèrement plus généreux pour bien habiller les alpages
      dummy.scale.set(s, s * (0.9 + Math.random() * 0.45), s);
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
  // 5. 3 600 FLEURS ALPINES SAUVAGES HARMONISÉES SUR TOUT LE MASSIF
  // -------------------------------------------------------------------------
  const flowerCount = 3600;
  const flowerGeo = createWildflowerGeo();
  const flowerPalette = [
    new THREE.Color(0xfef08a), // Bouton d'or
    new THREE.Color(0xf8fafc), // Marguerite / Edelweiss
    new THREE.Color(0x60a5fa), // Gentiane bleue
    new THREE.Color(0xfb7185), // Rhododendron alpin
    new THREE.Color(0xc084fc)  // Campanule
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
    vertexColors: true,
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
        float flutter = sin(worldBase.x * 0.24 + worldBase.z * 0.16 + uTime * (1.8 + uWindStrength * 2.4));
        pos.x += (0.09 + uWindStrength * 0.35) * flutter * h * h;
        vec2 toP = worldBase.xz - uPlayerPos.xz;
        float dP = length(toP);
        if (dP < 1.45 && dP > 0.001) {
          float push = (1.0 - dP / 1.45) * 0.45 * h;
          vec2 dir = normalize(toP);
          pos.x += dir.x * push;
          pos.z += dir.y * push;
        }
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
        vec3 col = vCol * (0.94 + 0.12 * vIsPetal);
        col = mix(col, col * vec3(0.26, 0.36, 0.58), uNightAlpha * 0.82);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  let fPlaced = 0;
  let fAttempts = 0;
  while (fPlaced < flowerCount && fAttempts < flowerCount * 6) {
    fAttempts++;
    const nearHome = fPlaced < flowerCount * 0.48;
    const x = nearHome ? (rand() - 0.5) * 110 : -125 + rand() * 250;
    const z = nearHome ? (rand() - 0.5) * 110 : -218 + rand() * 275;
    if (x > -6.5 && x < 6.5 && z > -8.0 && z < 7.2) continue;
    if (x > -72 && x < -64 && z < -72 && z > -106) continue;
    if (getLakeNormDist(x, z) < 1.04) continue;
    if (distToPath(x, z) < 2.0) continue;
    const y = getTerrainHeight(x, z);
    if (y < LAKE_Y + 1.1 || y > 30.0) continue;
    if (getTerrainSlope(x, z) < 0.74) continue;

    const cluster = fbm(x * 0.09 + 4.2, z * 0.09 - 2.1, 2);
    if (cluster < -0.06 && rand() > 0.22) continue;

    dummy.position.set(x, y - 0.02, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    const fs = 0.85 + rand() * 0.72;
    dummy.scale.set(fs, fs, fs);
    dummy.updateMatrix();
    flowerMesh.setMatrixAt(fPlaced, dummy.matrix);

    const speciesIdx =
      Math.abs(Math.floor((fbm(x * 0.07, z * 0.07, 2) + 0.6) * 5.2 + rand() * 0.6)) %
      flowerPalette.length;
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
  // 6. PARTICULES PRINTANIÈRES (POLLEN / LUCIOLES) & PLUIE 3D
  // -------------------------------------------------------------------------
  const pCount = 260;
  const pPositions = new Float32Array(pCount * 3);
  const pSeed = new Float32Array(pCount);
  for (let i = 0; i < pCount; i++) {
    pPositions[i * 3] = (Math.random() - 0.5) * 70;
    pPositions[i * 3 + 1] = 10 + Math.random() * 14;
    pPositions[i * 3 + 2] = (Math.random() - 0.5) * 70;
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

  function update(dt, elapsed, playerPos, rainVol, nightFactor) {
    const wind = grassUniforms.uWindStrength.value;
    lakeUniforms.uTime.value = elapsed;
    lakeUniforms.uWindStrength.value = wind;
    waterfallUniforms.uTime.value = elapsed;
    grassUniforms.uTime.value = elapsed;
    grassUniforms.uPlayerPos.value.copy(playerPos);

    // Animation douce de la brume au pied de la cascade
    waterfallMist.forEach((m) => {
      m.sp.position.y = m.baseY + Math.sin(elapsed * 1.4 + m.phase) * 0.45;
      m.sp.material.opacity = lerp(0.30, 0.12, nightFactor);
    });

    // Lucioles qui suivent doucement la zone du joueur
    pollenMat.color.set(0xfff2b2).lerp(cFirefly, nightFactor);
    pollenMat.size = lerp(0.15, 0.24, nightFactor);

    const pa = pollenPoints.geometry.attributes.position;
    for (let i = 0; i < pCount; i++) {
      let px = pa.getX(i) + (0.35 + wind * 1.2) * dt;
      let py = pa.getY(i) + Math.sin(elapsed * 0.9 + pSeed[i]) * 0.16 * dt;
      let pz = pa.getZ(i) + Math.cos(elapsed * 0.7 + pSeed[i]) * 0.22 * dt;
      if (px - playerPos.x > 36) px -= 72;
      else if (px - playerPos.x < -36) px += 72;
      if (pz - playerPos.z > 36) pz -= 72;
      else if (pz - playerPos.z < -36) pz += 72;
      if (py < playerPos.y - 6 || py > playerPos.y + 12) py = playerPos.y - 1 + Math.random() * 8;
      pa.setXYZ(i, px, py, pz);
    }
    pa.needsUpdate = true;

    // Pluie 3D autour du joueur
    if (rainVol > 0.15) {
      rainLines.visible = true;
      rainMat.opacity = Math.min(0.55, (rainVol - 0.15) * 0.72);
      const rp = rainLines.geometry.attributes.position;
      for (let i = 0; i < rainCount; i++) {
        let y = rp.getY(i * 2) - (16 + rainVol * 10) * dt;
        let x = rp.getX(i * 2) + wind * 2.5 * dt;
        let z = rp.getZ(i * 2);
        if (y < playerPos.y - 6) {
          y = playerPos.y + 14 + Math.random() * 6;
          x = playerPos.x + (Math.random() - 0.5) * 44;
          z = playerPos.z + (Math.random() - 0.5) * 44;
        }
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
