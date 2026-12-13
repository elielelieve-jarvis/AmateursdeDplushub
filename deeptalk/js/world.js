/**
 * DeepTalk · Le Refuge — Monde Alpin, Lac de Vallée, Forêt, Herbe au Vent & Pluie 3D
 * Module isolé prêt pour les upgrades visuels V7 (shaders montagnes, eau Fresnel, flore).
 */

import * as THREE from 'three';
import {
  getTerrainHeight,
  getTerrainSlope,
  distToPath,
  fbm,
  smoothstep,
  lerp
} from './terrain.js';

export const QUALITY = {
  eco: { count: 25000, pr: 1.25, label: '25 000 brins' },
  normal: { count: 42000, pr: 1.50, label: '42 000 brins' },
  ultra: { count: 60000, pr: 1.75, label: '60 000 brins' }
};

/**
 * Construit le massif montagneux, le lac, la forêt, les rochers, l'herbe instanciée,
 * les particules de pollen/lucioles et la pluie 3D dynamique.
 */
export function createWorld(scene, skyUniforms) {
  // -------------------------------------------------------------------------
  // 1. TERRAIN ALPIN PROCÉDURAL
  // -------------------------------------------------------------------------
  const terrainGeo = new THREE.PlaneGeometry(580, 580, 176, 176);
  terrainGeo.rotateX(-Math.PI / 2);
  const tPos = terrainGeo.attributes.position;
  const tColors = new Float32Array(tPos.count * 3);

  const cGrassLow = new THREE.Color(0x4c8a36);
  const cGrassHigh = new THREE.Color(0x6da643);
  const cRock = new THREE.Color(0x6d7278);
  const cSnow = new THREE.Color(0xeef5fc);
  const cPath = new THREE.Color(0xa68a64);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    tPos.setY(i, getTerrainHeight(x, z));
  }
  terrainGeo.computeVertexNormals();
  const tNorm = terrainGeo.attributes.normal;

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const y = tPos.getY(i);
    const z = tPos.getZ(i);
    const ny = tNorm.getY(i);

    const meadowMix = 0.5 + 0.5 * fbm(x * 0.04, z * 0.04, 2);
    tmpCol.copy(cGrassLow).lerp(cGrassHigh, meadowMix);

    const slopeRock = smoothstep(0.84, 0.56, ny);
    tmpCol.lerp(cRock, slopeRock * 0.92);

    const snowMix = smoothstep(42, 66, y) * smoothstep(0.45, 0.78, ny);
    tmpCol.lerp(cSnow, snowMix);

    const dp = distToPath(x, z);
    if (dp < 2.2) {
      tmpCol.lerp(cPath, (1 - smoothstep(0.65, 2.2, dp)) * 0.85);
    }

    tColors[i * 3] = tmpCol.r;
    tColors[i * 3 + 1] = tmpCol.g;
    tColors[i * 3 + 2] = tmpCol.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.02
    })
  );
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // -------------------------------------------------------------------------
  // 2. LAC ALPIN EN FOND DE VALLÉE
  // -------------------------------------------------------------------------
  const lakeUniforms = {
    uTime: { value: 0 },
    uSunDir: skyUniforms.uSunDir,
    uNightAlpha: skyUniforms.uNightAlpha
  };
  const lakeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 150),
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
        uniform float uTime, uNightAlpha;
        uniform vec3 uSunDir;
        varying vec2 vUv;
        varying vec3 vW;
        void main() {
          float w = sin(vW.x * 0.16 + uTime * 1.4) * cos(vW.z * 0.19 - uTime * 1.1) * 0.5 + 0.5;
          vec3 dayC = mix(vec3(0.09, 0.36, 0.56), vec3(0.18, 0.54, 0.74), w);
          vec3 nightC = mix(vec3(0.02, 0.06, 0.14), vec3(0.05, 0.12, 0.24), w);
          vec3 col = mix(dayC, nightC, uNightAlpha);
          float spec = pow(max(0.0, w), 6.0) * (1.0 - uNightAlpha * 0.75) * 0.45;
          gl_FragColor = vec4(col + vec3(spec), 0.92);
        }
      `
    })
  );
  lakeMesh.rotation.x = -Math.PI / 2;
  lakeMesh.position.set(0, -32, -104);
  scene.add(lakeMesh);

  // -------------------------------------------------------------------------
  // 3. FORÊT DE SAPINS ALPINS & ROCHERS GRANITIQUES
  // -------------------------------------------------------------------------
  const pineTrunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3524, roughness: 0.92 });
  const pineLeafMat1 = new THREE.MeshStandardMaterial({ color: 0x224c2d, roughness: 0.86 });
  const pineLeafMat2 = new THREE.MeshStandardMaterial({ color: 0x2b5d36, roughness: 0.85 });
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x767c84,
    roughness: 0.92,
    flatShading: true
  });

  function addPine(x, z, sc) {
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y - 0.15, z);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * sc, 0.28 * sc, 1.8 * sc, 7),
      pineTrunkMat
    );
    trunk.position.y = 0.9 * sc;
    trunk.castShadow = true;
    g.add(trunk);

    [
      { r: 1.85, h: 2.6, py: 2.3, m: pineLeafMat1 },
      { r: 1.45, h: 2.4, py: 3.7, m: pineLeafMat2 },
      { r: 1.0, h: 2.1, py: 5.0, m: pineLeafMat1 }
    ].forEach((tier) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(tier.r * sc, tier.h * sc, 7),
        tier.m
      );
      cone.position.y = tier.py * sc;
      cone.castShadow = true;
      cone.receiveShadow = true;
      g.add(cone);
    });

    g.rotation.y = (x * 13.7 + z * 7.3) % (Math.PI * 2);
    scene.add(g);
  }

  let rng = 918273;
  const rand = () => {
    rng = (rng * 16807) % 2147483647;
    return (rng - 1) / 2147483646;
  };

  for (let i = 0; i < 88; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = 16.5 + rand() * 56;
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    if (z < -12 && Math.abs(x) < 16) continue;
    if (Math.hypot(x + 14, z + 17) < 7.5 || Math.hypot(x - 8.8, z + 8.2) < 6.5) continue;
    if (distToPath(x, z) < 3.5 || getTerrainSlope(x, z) < 0.72) continue;
    addPine(x, z, 0.78 + rand() * 0.72);
  }

  for (let i = 0; i < 42; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = 14 + rand() * 44;
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    if (Math.hypot(x, z) < 13 || distToPath(x, z) < 2.6) continue;
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + rand() * 1.15, 0), rockMat);
    r.position.set(x, getTerrainHeight(x, z) + 0.1, z);
    r.scale.set(1 + rand() * 0.6, 0.55 + rand() * 0.45, 1 + rand() * 0.6);
    r.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    r.castShadow = true;
    r.receiveShadow = true;
    scene.add(r);
  }

  // -------------------------------------------------------------------------
  // 4. OCÉAN D'HERBE AU VENT (InstancedMesh + Shader GLSL)
  // -------------------------------------------------------------------------
  const grassUniforms = {
    uTime: { value: 0 },
    uWindStrength: { value: 0.44 },
    uPlayerPos: { value: new THREE.Vector3(0, 12, 0) },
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
      void main() {
        vH = uv.y;
        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 pos = position;
        float wave = sin(worldBase.x * 0.22 + worldBase.z * 0.14 + uTime * (1.8 + uWindStrength * 2.4))
                   + 0.45 * cos(worldBase.x * 0.48 - worldBase.z * 0.35 + uTime * 2.9);
        float bend = (0.14 + uWindStrength * 0.52) * wave * vH * vH;
        pos.x += bend;
        pos.z += bend * 0.45;
        vec2 toP = worldBase.xz - uPlayerPos.xz;
        float dP = length(toP);
        if (dP < 1.35 && dP > 0.001) {
          float push = (1.0 - dP / 1.35) * 0.55 * vH;
          vec2 dir = normalize(toP);
          pos.x += dir.x * push;
          pos.z += dir.y * push;
        }
        vShade = 0.78 + 0.22 * sin(worldBase.x * 0.18 + worldBase.z * 0.18);
        gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uNightAlpha;
      varying float vH;
      varying float vShade;
      void main() {
        vec3 rootC = vec3(0.16, 0.34, 0.12);
        vec3 tipC  = vec3(0.58, 0.79, 0.25);
        vec3 col = mix(rootC, tipC, smoothstep(0.0, 1.0, vH)) * vShade;
        col = mix(col, col * vec3(0.24, 0.34, 0.56), uNightAlpha * 0.85);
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
    const bladeGeo = new THREE.PlaneGeometry(0.11, 0.62, 1, 3);
    bladeGeo.translate(0, 0.31, 0);
    const bp = bladeGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const y = bp.getY(i);
      const taper = 1.0 - Math.pow(y / 0.62, 1.45);
      bp.setX(i, bp.getX(i) * taper);
    }

    grassMesh = new THREE.InstancedMesh(bladeGeo, grassMat, count);
    const dummy = new THREE.Object3D();
    let placed = 0;
    let attempts = 0;
    while (placed < count && attempts < count * 3) {
      attempts++;
      const rad = Math.sqrt(Math.random()) * 54;
      const ang = Math.random() * Math.PI * 2;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      if (x > -6.3 && x < 6.3 && z > -7.8 && z < 7.0) continue;
      if (Math.hypot(x - 8.8, z + 8.2) < 2.3) continue;
      if (distToPath(x, z) < 1.35) continue;
      if (getTerrainSlope(x, z) < 0.72) continue;

      dummy.position.set(x, getTerrainHeight(x, z) - 0.04, z);
      dummy.rotation.set(0, Math.random() * Math.PI, 0);
      const s = 0.72 + Math.random() * 0.78;
      dummy.scale.set(s, s * (0.85 + Math.random() * 0.45), s);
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
  // 5. PARTICULES PRINTANIÈRES (Pollen le jour / Lucioles chaudes la nuit)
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

  // -------------------------------------------------------------------------
  // 6. PLUIE 3D DYNAMIQUE (liée au curseur Pluie fine de la table de mixage)
  // -------------------------------------------------------------------------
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
   * Met à jour le lac, l'herbe, les particules et la pluie 3D à chaque frame.
   */
  function update(dt, elapsed, playerPos, rainVol, nightFactor) {
    const wind = grassUniforms.uWindStrength.value;
    lakeUniforms.uTime.value = elapsed;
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

    // Pluie 3D si curseur > 15 %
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
