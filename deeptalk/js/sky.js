/**
 * DeepTalk · Le Refuge — Système Atmosphérique, Cycle 24h, Voie Lactée & 6 Constellations
 * Gère le dôme de ciel GLSL, le soleil, la lune, le brouillard, les lumières globales et les étoiles filantes.
 */

import * as THREE from 'three';
import { lerp, smoothstep } from './terrain.js';

/**
 * Formate une heure décimale (0..24) en chaîne "HH:MM".
 */
export function formatHour(h) {
  const hh = Math.floor(((h % 24) + 24) % 24);
  const mm = Math.floor((((h % 1) + 1) % 1) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/**
 * Convertit un azimut / élévation (en degrés) en point 3D sur la voûte céleste.
 */
function skyPoint(azDeg, elDeg, r = 420) {
  const az = THREE.MathUtils.degToRad(azDeg);
  const el = THREE.MathUtils.degToRad(elDeg);
  return new THREE.Vector3(
    Math.sin(az) * Math.cos(el) * r,
    Math.sin(el) * r,
    -Math.cos(az) * Math.cos(el) * r
  );
}

// 6 vraies constellations projetées sur la voûte nord
const CONSTELLATIONS = [
  {
    name: '✨ Grande Ourse',
    stars: [[-42, 42], [-35, 45], [-29, 43], [-24, 39], [-24, 32], [-15, 31], [-14, 38]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]]
  },
  {
    name: '✨ Petite Ourse',
    stars: [[0, 46], [-4, 51], [-8, 55], [-11, 60], [-6, 63], [-2, 61], [-6, 58]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 2]]
  },
  {
    name: '✨ Cassiopée',
    stars: [[24, 52], [30, 48], [35, 53], [41, 49], [46, 55]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4]]
  },
  {
    name: '✨ Orion',
    stars: [[-10, 26], [3, 25], [-5, 19], [-2, 18.5], [1, 18], [-8, 11], [5, 10]],
    edges: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]]
  },
  {
    name: '✨ Le Cygne',
    stars: [[18, 36], [23, 30], [29, 24], [15, 27], [31, 34]],
    edges: [[0, 1], [1, 2], [3, 1], [1, 4]]
  },
  {
    name: '✨ La Lyre',
    stars: [[8, 39], [11, 35], [14, 34], [12, 30], [9, 31]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]]
  }
];

/**
 * Crée et attache tout le système céleste à la scène Three.js.
 */
export function createSkySystem(scene) {
  const fog = new THREE.FogExp2(0xa9d4f5, 0.0024);
  scene.fog = fog;

  const hemiLight = new THREE.HemisphereLight(0x9bd3ff, 0x4b6b3c, 0.88);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4d6, 2.45);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 160;
  const sd = 32;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.035;
  scene.add(sunLight);

  // Dôme de ciel procédural GLSL (cycle 24h + nuages + Voie Lactée + éclairs lointains)
  const skyUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.45, 0.62, -0.64).normalize() },
    uZenithColor: { value: new THREE.Color(0x1b6ed6) },
    uMidColor: { value: new THREE.Color(0x6ec3f5) },
    uHorizonColor: { value: new THREE.Color(0xdcf0ff) },
    uSunColor: { value: new THREE.Color(0xfff6dc) },
    uCloudColor: { value: new THREE.Color(0xffffff) },
    uCloudShadow: { value: new THREE.Color(0xb8d4eb) },
    uNightAlpha: { value: 0.0 },
    uLightning: { value: 0.0 }
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uNightAlpha, uLightning;
      uniform vec3 uSunDir, uZenithColor, uMidColor, uHorizonColor, uSunColor, uCloudColor, uCloudShadow;
      varying vec3 vDir;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float cfbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * vn(p);
          p = p * 2.04 + vec2(11.3, 6.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.30, h));
        sky = mix(sky, uZenithColor, smoothstep(0.24, 0.88, h));

        // Halo solaire
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        sky += uSunColor * (pow(sd, 12.0) * 0.42 + pow(sd, 96.0) * 0.52) * (1.0 - uNightAlpha * 0.85);
        sky = mix(sky, vec3(1.0, 0.99, 0.94), smoothstep(0.9982, 0.9994, sd) * (1.0 - uNightAlpha * 0.95));

        // Voie Lactée nocturne
        if (uNightAlpha > 0.02 && d.y > 0.05) {
          float band = exp(-pow((d.x * 0.65 + d.z * 0.55 - d.y * 0.35) * 3.2, 2.0));
          float mw = cfbm(d.xz * 4.5 + vec2(2.1, -1.4));
          sky += vec3(0.32, 0.42, 0.68) * band * mw * uNightAlpha * 0.38 * smoothstep(0.05, 0.35, d.y);
        }

        // Nuages procéduraux
        if (d.y > 0.02) {
          vec2 uv = d.xz / (d.y + 0.16) * 1.08;
          uv.x += uTime * 0.0065;
          uv.y -= uTime * 0.0022;
          float n = cfbm(uv);
          float n2 = cfbm(uv * 1.75 - vec2(uTime * 0.004, 0.0));
          float dens = smoothstep(0.50, 0.74, n * 0.78 + n2 * 0.25);
          float lit = smoothstep(0.45, 0.78, n2) * 0.6 + pow(sd, 4.0) * 0.45;
          sky = mix(
            sky,
            mix(uCloudShadow, uCloudColor, clamp(lit, 0.0, 1.0)),
            dens * smoothstep(0.02, 0.22, d.y) * (0.82 - uNightAlpha * 0.35)
          );
        }

        // Éclair diffus lointain à l'horizon
        if (uLightning > 0.005) {
          float horizonMask = smoothstep(0.55, 0.02, h) * smoothstep(-0.2, 0.6, -d.z);
          sky += vec3(0.72, 0.84, 1.0) * uLightning * (0.28 + 0.72 * horizonMask);
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });

  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(520, 36, 24), skyMat);
  scene.add(skyMesh);

  // Lune
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(9.5, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xf4f7ff, fog: false })
  );
  scene.add(moonMesh);

  // Voûte étoilée (~2 000 étoiles)
  const starCount = 2000;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xcbdfff),
    new THREE.Color(0xfff1d0),
    new THREE.Color(0xffd7b0)
  ];
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.06 + Math.random() * 0.94);
    const r = 445;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = starPalette[i % starPalette.length];
    starColors[i * 3] = c.r;
    starColors[i * 3 + 1] = c.g;
    starColors[i * 3 + 2] = c.b;
  }
  const starsGeo = new THREE.BufferGeometry();
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starsGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starsMat = new THREE.PointsMaterial({
    size: 2.3,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false
  });
  scene.add(new THREE.Points(starsGeo, starsMat));

  // Constellations (étoiles brillantes + lignes fines + centres pour étiquettes)
  const constStarVerts = [];
  const constLineVerts = [];
  const constLabelPoints = [];
  CONSTELLATIONS.forEach((con) => {
    const pts = con.stars.map(([az, el]) => skyPoint(az, el));
    const center = new THREE.Vector3();
    pts.forEach((p) => {
      constStarVerts.push(p.x, p.y, p.z);
      center.add(p);
    });
    center.divideScalar(pts.length);
    constLabelPoints.push({ name: con.name, pos: center, isNightOnly: true });
    con.edges.forEach(([a, b]) => {
      constLineVerts.push(pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z);
    });
  });

  const constStarsGeo = new THREE.BufferGeometry();
  constStarsGeo.setAttribute('position', new THREE.Float32BufferAttribute(constStarVerts, 3));
  const constStarsMat = new THREE.PointsMaterial({
    color: 0xfff5d6,
    size: 4.5,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false
  });
  scene.add(new THREE.Points(constStarsGeo, constStarsMat));

  const constLinesGeo = new THREE.BufferGeometry();
  constLinesGeo.setAttribute('position', new THREE.Float32BufferAttribute(constLineVerts, 3));
  const constLinesMat = new THREE.LineBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false
  });
  scene.add(new THREE.LineSegments(constLinesGeo, constLinesMat));

  // Étoile filante nocturne
  const shootingStarGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(14, 6.5, 0)
  ]);
  const shootingStarMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    fog: false
  });
  const shootingStar = new THREE.Line(shootingStarGeo, shootingStarMat);
  scene.add(shootingStar);

  let shootTimer = 4;
  let shootLife = 0;
  const shootDir = new THREE.Vector3(-160, -75, 0);

  // Palettes horaires (Jour, Golden Hour, Nuit)
  const cZenDay = new THREE.Color(0x1b6ed6);
  const cMidDay = new THREE.Color(0x6ec3f5);
  const cHorDay = new THREE.Color(0xdcf0ff);
  const cZenGold = new THREE.Color(0x2d4172);
  const cMidGold = new THREE.Color(0xd4765e);
  const cHorGold = new THREE.Color(0xffbe7d);
  const cZenNight = new THREE.Color(0x040916);
  const cMidNight = new THREE.Color(0x0b172e);
  const cHorNight = new THREE.Color(0x132544);

  const cCloudGold = new THREE.Color(0xffb585);
  const cCloudNight = new THREE.Color(0x283a5c);
  const cCloudShGold = new THREE.Color(0x7c556e);
  const cCloudShNight = new THREE.Color(0x0f1a2e);
  const cSunGold = new THREE.Color(0xff9a52);
  const cSunNight = new THREE.Color(0x7aa2f7);
  const cHemiNight = new THREE.Color(0x253b6e);
  const cGndNight = new THREE.Color(0x0f1924);

  let currentHour = 12.5;
  let targetHour = 12.5;
  let nightFactor = 0;
  let showConstellations = true;

  const elClock = document.getElementById('hud-clock');
  const elTimeLarge = document.getElementById('time-display-large');
  const elCompassReadout = document.getElementById('compass-time-readout');

  /**
   * Déclenche un éclair diffus lointain à l'horizon (appelé par audio.js lors d'un orage).
   */
  function triggerLightning() {
    skyUniforms.uLightning.value = 0.85;
    setTimeout(() => {
      skyUniforms.uLightning.value = Math.max(skyUniforms.uLightning.value, 0.45);
    }, 140);
  }

  /**
   * Met à jour le cycle 24h, les couleurs atmosphériques, les constellations et les étoiles filantes.
   */
  function update(dt, elapsed) {
    skyUniforms.uTime.value = elapsed;
    if (skyUniforms.uLightning.value > 0.001) {
      skyUniforms.uLightning.value = Math.max(0, skyUniforms.uLightning.value - dt * 3.8);
    }

    let diff = targetHour - currentHour;
    if (diff > 12) diff -= 24;
    if (diff < -12) diff += 24;
    currentHour = (currentHour + diff * Math.min(1, dt * 4.5) + 24) % 24;

    const sunAngle = ((currentHour - 6) / 24) * Math.PI * 2;
    const sunY = Math.sin(sunAngle);
    const sunX = Math.cos(sunAngle) * 0.78;
    const sunZ = -0.62;
    const sunDir = new THREE.Vector3(sunX, sunY, sunZ).normalize();
    skyUniforms.uSunDir.value.copy(sunDir);

    sunLight.position.copy(sunDir).multiplyScalar(85);
    moonMesh.position.copy(sunDir).multiplyScalar(-410);
    moonMesh.visible = sunY < 0.15;

    const golden = smoothstep(-0.18, 0.14, sunY) * (1 - smoothstep(0.14, 0.44, sunY));
    nightFactor = 1 - smoothstep(-0.14, 0.16, sunY);
    skyUniforms.uNightAlpha.value = nightFactor;

    skyUniforms.uZenithColor.value.copy(cZenDay).lerp(cZenGold, golden).lerp(cZenNight, nightFactor);
    skyUniforms.uMidColor.value.copy(cMidDay).lerp(cMidGold, golden).lerp(cMidNight, nightFactor);
    skyUniforms.uHorizonColor.value.copy(cHorDay).lerp(cHorGold, golden).lerp(cHorNight, nightFactor);
    skyUniforms.uCloudColor.value.set(0xffffff).lerp(cCloudGold, golden).lerp(cCloudNight, nightFactor);
    skyUniforms.uCloudShadow.value.set(0xb8d4eb).lerp(cCloudShGold, golden).lerp(cCloudShNight, nightFactor);

    fog.color.copy(skyUniforms.uHorizonColor.value);
    sunLight.intensity = Math.max(0.08, smoothstep(-0.08, 0.35, sunY) * 2.55);
    sunLight.color.set(0xfff4d6).lerp(cSunGold, golden).lerp(cSunNight, nightFactor);
    hemiLight.intensity = lerp(0.88, 0.28, nightFactor);
    hemiLight.color.set(0x9bd3ff).lerp(cHemiNight, nightFactor);
    hemiLight.groundColor.set(0x4b6b3c).lerp(cGndNight, nightFactor);

    // Étoiles & constellations
    const starVis = smoothstep(0.25, 0.85, nightFactor);
    starsMat.opacity = starVis * 0.95;
    constStarsMat.opacity = starVis;
    constLinesMat.opacity = showConstellations ? starVis * 0.42 : 0;

    // Étoile filante nocturne
    if (nightFactor > 0.5) {
      shootTimer -= dt;
      if (shootTimer <= 0) {
        shootTimer = 5 + Math.random() * 9;
        shootLife = 1.0;
        shootingStar.position.set(
          (Math.random() - 0.5) * 320,
          180 + Math.random() * 140,
          -320
        );
        shootDir.set(-140 - Math.random() * 60, -65 - Math.random() * 35, 0);
      }
      if (shootLife > 0) {
        shootLife -= dt * 1.4;
        shootingStar.position.addScaledVector(shootDir, dt);
        shootingStarMat.opacity = Math.max(0, Math.sin(shootLife * Math.PI) * nightFactor);
      }
    } else {
      shootingStarMat.opacity = 0;
    }

    // Horloges HUD
    const txt = formatHour(currentHour);
    if (elClock) elClock.textContent = txt;
    if (elTimeLarge) elTimeLarge.textContent = txt;
    if (elCompassReadout) elCompassReadout.textContent = txt;

    return { currentHour, nightFactor, sunAngle };
  }

  return {
    skyUniforms,
    sunLight,
    hemiLight,
    fog,
    constLabelPoints,
    getHour: () => currentHour,
    getTargetHour: () => targetHour,
    setTargetHour: (h) => {
      targetHour = ((h % 24) + 24) % 24;
    },
    getNightFactor: () => nightFactor,
    setShowConstellations: (v) => {
      showConstellations = Boolean(v);
    },
    triggerLightning,
    update
  };
}
