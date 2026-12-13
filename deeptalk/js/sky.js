/**
 * DeepTalk · Le Refuge — Système Atmosphérique V7 ULTRA
 *
 * Contient :
 *  - Dôme de ciel GLSL à diffusion atmosphérique (bande d'alpenglow à l'aube/crépuscule,
 *    nuages cumulus + cirrus multi-couches avec rim-lighting solaire, Voie Lactée cosmique,
 *    disque solaire HDR qui nourrit naturellement le Bloom).
 *  - Vrai clair de lune directionnel avec ombres portées la nuit (transition fluide soleil -> lune).
 *  - Lune texturée avec cratères + halo lunaire doux.
 *  - 2 800 étoiles scintillantes en ShaderMaterial + 6 vraies constellations lumineuses.
 *  - Bancs de brume douce dérivant au-dessus du lac glaciaire.
 */

import * as THREE from 'three';
import { lerp, smoothstep } from './terrain.js';
import { createGlowTexture, createMoonTexture, createSmokeTexture } from './textures.js';

/**
 * Formate une heure décimale (0..24) en chaîne "HH:MM".
 */
export function formatHour(h) {
  const hh = Math.floor(((h % 24) + 24) % 24);
  const mm = Math.floor((((h % 1) + 1) % 1) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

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
 * Crée et attache tout le système céleste et lumineux V7 ULTRA à la scène.
 */
export function createSkySystem(scene) {
  const fog = new THREE.FogExp2(0x9ec4e2, 0.00175);
  scene.fog = fog;

  const hemiLight = new THREE.HemisphereLight(0x88c4f4, 0x3e5932, 0.58);
  scene.add(hemiLight);

  // Lumière directionnelle principale (Soleil le jour, bascule en vrai Clair de Lune la nuit !)
  const sunLight = new THREE.DirectionalLight(0xffefd0, 1.88);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 175;
  const sd = 38;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.032;
  scene.add(sunLight);

  // -------------------------------------------------------------------------
  // 1. DÔME DE CIEL GLSL V7 ULTRA (DIFFUSION, ALPENGLOW, NUAGES 2 COUCHES, VOIE LACTÉE)
  // -------------------------------------------------------------------------
  const skyUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.45, 0.62, -0.64).normalize() },
    uZenithColor: { value: new THREE.Color(0x114ea8) },
    uMidColor: { value: new THREE.Color(0x4599dc) },
    uHorizonColor: { value: new THREE.Color(0xaed3ee) },
    uSunColor: { value: new THREE.Color(0xffefd0) },
    uCloudColor: { value: new THREE.Color(0xf4f6f9) },
    uCloudShadow: { value: new THREE.Color(0x88a7c8) },
    uGoldenAlpha: { value: 0.0 },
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
      uniform float uTime, uGoldenAlpha, uNightAlpha, uLightning;
      uniform vec3 uSunDir, uZenithColor, uMidColor, uHorizonColor, uSunColor, uCloudColor, uCloudShadow;
      varying vec3 vDir;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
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
        for (int i = 0; i < 5; i++) {
          v += a * vn(p);
          p = p * 2.04 + vec2(11.3, 6.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 sDir = normalize(uSunDir);

        // Dégradé céleste principal
        vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        sky = mix(sky, uZenithColor, smoothstep(0.22, 0.85, h));

        // Diffusion atmosphérique solaire (Mie) + ceinture vive d'alpenglow à l'horizon
        float sd = max(dot(d, sDir), 0.0);
        float antiSun = max(dot(d, -sDir), 0.0);
        float dayVis = 1.0 - uNightAlpha * 0.92;

        // Halo solaire velouté & disque calibré sans éblouir les yeux
        sky += uSunColor * (pow(sd, 6.0) * 0.14 + pow(sd, 28.0) * 0.26 + pow(sd, 150.0) * 0.55) * dayVis;
        float sunDisc = smoothstep(0.9984, 0.9994, sd);
        sky = mix(sky, uSunColor * 1.38, sunDisc * (1.0 - uNightAlpha * 0.98));

        // Lueur pourpre-ambrée saturée à l'aube / coucher du soleil
        float horBand = exp(-h * 6.8);
        sky += vec3(0.84, 0.24, 0.18) * horBand * (0.24 + 0.38 * pow(sd, 2.0)) * uGoldenAlpha;
        sky += vec3(0.42, 0.18, 0.54) * horBand * pow(antiSun, 1.5) * uGoldenAlpha * 0.52;

        // Voie Lactée cosmique détaillée la nuit (bande inclinée + poussières + nuance indigo/turquoise)
        if (uNightAlpha > 0.02 && d.y > 0.03) {
          float mwCoord = d.x * 0.62 + d.z * 0.56 - d.y * 0.36;
          float band = exp(-pow(mwCoord * 3.4, 2.0));
          float core = exp(-pow(mwCoord * 8.2, 2.0));
          float dust = cfbm(d.xz * 5.2 + vec2(2.4, -1.7));
          float rift = smoothstep(0.46, 0.72, cfbm(d.xz * 9.0 + vec2(-3.1, 4.2)));
          vec3 mwCol = mix(vec3(0.24, 0.36, 0.66), vec3(0.55, 0.50, 0.78), core);
          float mwMask = band * dust * (1.0 - rift * 0.45) * uNightAlpha * smoothstep(0.03, 0.32, d.y);
          sky += mwCol * mwMask * 0.52;
        }

        // Nuages 2 couches : fins cirrus d'altitude + cumulus sculptés avec rim-lighting
        if (d.y > 0.015) {
          float fadeHor = smoothstep(0.015, 0.24, d.y);

          // Couche 1 : Cirrus légers haute altitude
          vec2 uvCir = d.xz / (d.y + 0.28) * 1.65;
          uvCir.x += uTime * 0.0038;
          uvCir.y -= uTime * 0.0012;
          float cir = smoothstep(0.56, 0.80, cfbm(vec2(uvCir.x * 1.4, uvCir.y * 0.65)));
          sky = mix(sky, mix(uCloudColor, uSunColor, 0.35), cir * fadeHor * (0.24 - uNightAlpha * 0.14));

          // Couche 2 : Cumulus alpins volumétriques à auto-ombrage
          vec2 uv = d.xz / (d.y + 0.17) * 1.05;
          uv.x += uTime * 0.0062;
          uv.y -= uTime * 0.0020;
          float nBase = cfbm(uv);
          float nDetail = cfbm(uv * 2.15 - vec2(uTime * 0.0035, 0.0));
          float dens = smoothstep(0.49, 0.74, nBase * 0.76 + nDetail * 0.26);

          // Échantillonnage décalé vers le soleil pour un vrai relief d'ombre/lumière dans le nuage
          vec2 sunStep = sDir.xz * 0.085;
          float nTowardSun = cfbm(uv + sunStep);
          float selfShadow = clamp(1.0 - (nTowardSun - nBase) * 2.4, 0.18, 1.0);
          float silverLining = pow(sd, 5.0) * (1.0 - dens * 0.45) * 0.38 * dayVis;

          vec3 cLit = mix(uCloudShadow, uCloudColor, clamp(selfShadow * 0.78 + nDetail * 0.22, 0.0, 1.0));
          cLit += uSunColor * silverLining;
          sky = mix(sky, cLit, dens * fadeHor * (0.86 - uNightAlpha * 0.38));
        }

        // Éclair diffus lointain à l'horizon nuageux
        if (uLightning > 0.005) {
          float horizonMask = smoothstep(0.55, 0.02, h) * smoothstep(-0.2, 0.6, -d.z);
          sky += vec3(0.75, 0.88, 1.15) * uLightning * (0.28 + 0.72 * horizonMask);
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });

  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(540, 40, 26), skyMat);
  scene.add(skyMesh);

  // -------------------------------------------------------------------------
  // 2. LUNE TEXTURÉE + HALO LUNAIRE DOUX
  // -------------------------------------------------------------------------
  const glowTex = createGlowTexture();
  const moonTex = createMoonTexture();
  const moonGroup = new THREE.Group();
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(10.5, 28, 28),
    new THREE.MeshBasicMaterial({ map: moonTex, color: 0xf4f8ff, fog: false })
  );
  moonGroup.add(moonMesh);

  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x9ec5ff,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    })
  );
  moonHalo.scale.set(78, 78, 1);
  moonGroup.add(moonHalo);
  scene.add(moonGroup);

  // -------------------------------------------------------------------------
  // 3. 2 800 ÉTOILES SCINTILLANTES (SHADER) + 6 CONSTELLATIONS + ÉTOILE FILANTE
  // -------------------------------------------------------------------------
  const starCount = 2800;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starPhases = new Float32Array(starCount);
  const starPalette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xc2dcff),
    new THREE.Color(0xfff1cc),
    new THREE.Color(0xffd0a8),
    new THREE.Color(0xdcebff)
  ];

  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.05 + Math.random() * 0.95);
    const r = 455;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const c = starPalette[i % starPalette.length];
    starColors[i * 3] = c.r;
    starColors[i * 3 + 1] = c.g;
    starColors[i * 3 + 2] = c.b;
    starSizes[i] = 1.6 + Math.pow(Math.random(), 2.8) * 5.2;
    starPhases[i] = Math.random() * Math.PI * 2;
  }

  const starsGeo = new THREE.BufferGeometry();
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starsGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  starsGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
  starsGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));

  const starsUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.75) }
  };

  const starsMat = new THREE.ShaderMaterial({
    uniforms: starsUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    vertexColors: true,
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime, uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = color;
        vTwinkle = 0.68 + 0.32 * sin(uTime * (1.4 + fract(aPhase) * 2.2) + aPhase * 6.283);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (0.85 + 0.25 * vTwinkle);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.04, d);
        float alpha = core * core * uOpacity * vTwinkle;
        gl_FragColor = vec4(vColor * (1.0 + core * 0.45), alpha);
      }
    `
  });
  scene.add(new THREE.Points(starsGeo, starsMat));

  // 6 Constellations lumineuses avec étoiles circulaires douces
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
    map: glowTex,
    color: 0xfff4d0,
    size: 10.5,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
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
    new THREE.Vector3(18, 8.2, 0)
  ]);
  const shootingStarMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    fog: false
  });
  const shootingStar = new THREE.Line(shootingStarGeo, shootingStarMat);
  scene.add(shootingStar);

  let shootTimer = 4;
  let shootLife = 0;
  const shootDir = new THREE.Vector3(-165, -75, 0);

  // -------------------------------------------------------------------------
  // 4. BANCS DE BRUME DOUCE DÉRIVANT AU-DESSUS DU LAC DE VALLÉE
  // -------------------------------------------------------------------------
  const mistTex = createSmokeTexture();
  const valleyMistSprites = [];
  for (let i = 0; i < 11; i++) {
    const mMat = new THREE.SpriteMaterial({
      map: mistTex,
      color: 0xe6f2ff,
      transparent: true,
      opacity: 0.16,
      depthWrite: false
    });
    const sp = new THREE.Sprite(mMat);
    const baseX = -110 + i * 22 + (Math.random() - 0.5) * 14;
    const baseZ = -88 - Math.random() * 52;
    const baseY = -26 + Math.random() * 10;
    const scaleX = 52 + Math.random() * 44;
    sp.position.set(baseX, baseY, baseZ);
    sp.scale.set(scaleX, scaleX * 0.34, 1);
  // Palettes horaires cinéma (Jour reposant, Coucher de soleil vif & riche, Nuit feutrée & lisible)
  const cZenDay = new THREE.Color(0x114ea8);
  const cMidDay = new THREE.Color(0x4599dc);
  const cHorDay = new THREE.Color(0xaed3ee);
  const cZenGold = new THREE.Color(0x1a2254);
  const cMidGold = new THREE.Color(0xc24838);
  const cHorGold = new THREE.Color(0xf08a38);
  const cZenNight = new THREE.Color(0x02050f);
  const cMidNight = new THREE.Color(0x060e22);
  const cHorNight = new THREE.Color(0x0c1934);

  const cCloudDay = new THREE.Color(0xf4f6f9);
  const cCloudGold = new THREE.Color(0xff8e5c);
  const cCloudNight = new THREE.Color(0x203252);
  const cCloudShDay = new THREE.Color(0x88a7c8);
  const cCloudShGold = new THREE.Color(0x4d2a4c);
  const cCloudShNight = new THREE.Color(0x0a1324);
  const cSunDay = new THREE.Color(0xffefd0);
  const cSunGold = new THREE.Color(0xff7a30);
  const cMoonLight = new THREE.Color(0x7ca8f8);
  const cHemiDay = new THREE.Color(0x88c4f4);
  const cHemiGold = new THREE.Color(0xd98468);
  const cHemiNight = new THREE.Color(0x1f3360);
  const cGndDay = new THREE.Color(0x3e5932);
  const cGndGold = new THREE.Color(0x4a2f2a);
  const cGndNight = new THREE.Color(0x0b131e);

  let currentHour = 12.5;
  let targetHour = 12.5;
  let nightFactor = 0;
  let goldenFactor = 0;
  let showConstellations = true;

  const elClock = document.getElementById('hud-clock');
  const elTimeLarge = document.getElementById('time-display-large');
  const elCompassReadout = document.getElementById('compass-time-readout');

  function triggerLightning() {
    skyUniforms.uLightning.value = 0.92;
    setTimeout(() => {
      skyUniforms.uLightning.value = Math.max(skyUniforms.uLightning.value, 0.48);
    }, 140);
  }

  function update(dt, elapsed) {
    skyUniforms.uTime.value = elapsed;
    starsUniforms.uTime.value = elapsed;

    if (skyUniforms.uLightning.value > 0.001) {
      skyUniforms.uLightning.value = Math.max(0, skyUniforms.uLightning.value - dt * 3.6);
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

    goldenFactor = smoothstep(-0.18, 0.14, sunY) * (1 - smoothstep(0.14, 0.46, sunY));
    nightFactor = 1 - smoothstep(-0.14, 0.16, sunY);
    skyUniforms.uGoldenAlpha.value = goldenFactor;
    skyUniforms.uNightAlpha.value = nightFactor;

    // Position de la lune & transition fluide des ombres Soleil -> Clair de Lune !
    const moonDir = sunDir.clone().negate();
    moonGroup.position.copy(moonDir).multiplyScalar(425);
    moonGroup.visible = sunY < 0.16;
    moonHalo.material.opacity = smoothstep(0.12, -0.15, sunY) * 0.45;

    if (sunY >= -0.04) {
      sunLight.position.copy(sunDir).multiplyScalar(92);
      sunLight.intensity = Math.max(0.10, smoothstep(-0.06, 0.34, sunY) * 1.92);
      sunLight.color.copy(cSunDay).lerp(cSunGold, goldenFactor);
    } else {
      // Vrai clair de lune directionnel avec ombres douces sur la montagne et le chalet
      sunLight.position.copy(moonDir).multiplyScalar(92);
      const moonElev = smoothstep(-0.04, -0.24, sunY);
      sunLight.intensity = 0.09 + moonElev * 0.40;
      sunLight.color.copy(cMoonLight);
    }

    skyUniforms.uZenithColor.value.copy(cZenDay).lerp(cZenGold, goldenFactor).lerp(cZenNight, nightFactor);
    skyUniforms.uMidColor.value.copy(cMidDay).lerp(cMidGold, goldenFactor).lerp(cMidNight, nightFactor);
    skyUniforms.uHorizonColor.value.copy(cHorDay).lerp(cHorGold, goldenFactor).lerp(cHorNight, nightFactor);
    skyUniforms.uSunColor.value.copy(cSunDay).lerp(cSunGold, goldenFactor);
    skyUniforms.uCloudColor.value.copy(cCloudDay).lerp(cCloudGold, goldenFactor).lerp(cCloudNight, nightFactor);
    skyUniforms.uCloudShadow.value.copy(cCloudShDay).lerp(cCloudShGold, goldenFactor).lerp(cCloudShNight, nightFactor);

    fog.color.copy(skyUniforms.uHorizonColor.value);
    hemiLight.intensity = lerp(lerp(0.58, 0.46, goldenFactor), 0.22, nightFactor);
    hemiLight.color.copy(cHemiDay).lerp(cHemiGold, goldenFactor).lerp(cHemiNight, nightFactor);
    hemiLight.groundColor.copy(cGndDay).lerp(cGndGold, goldenFactor).lerp(cGndNight, nightFactor);

    // Étoiles scintillantes & constellations
    const starVis = smoothstep(0.22, 0.84, nightFactor);
    starsUniforms.uOpacity.value = starVis;
    constStarsMat.opacity = starVis * 0.96;
    constLinesMat.opacity = showConstellations ? starVis * 0.44 : 0;

    // Dérive lente des bancs de brume sur le lac de vallée
    const mistOp = lerp(0.14, 0.24, goldenFactor) * lerp(1.0, 0.55, nightFactor);
    valleyMistSprites.forEach((m) => {
      m.sp.position.x = m.baseX + Math.sin(elapsed * 0.04 * m.speed + m.phase) * 18;
      m.sp.position.y = m.baseY + Math.cos(elapsed * 0.07 + m.phase) * 1.6;
      m.sp.material.color.copy(skyUniforms.uHorizonColor.value);
      m.sp.material.opacity = mistOp;
    });

    // Étoile filante nocturne
    if (nightFactor > 0.48) {
      shootTimer -= dt;
      if (shootTimer <= 0) {
        shootTimer = 4.5 + Math.random() * 8.5;
        shootLife = 1.0;
        shootingStar.position.set(
          (Math.random() - 0.5) * 320,
          175 + Math.random() * 145,
          -320
        );
        shootDir.set(-145 - Math.random() * 65, -65 - Math.random() * 35, 0);
      }
      if (shootLife > 0) {
        shootLife -= dt * 1.4;
        shootingStar.position.addScaledVector(shootDir, dt);
        shootingStarMat.opacity = Math.max(0, Math.sin(shootLife * Math.PI) * nightFactor);
      }
    } else {
      shootingStarMat.opacity = 0;
    }

    const txt = formatHour(currentHour);
    if (elClock) elClock.textContent = txt;
    if (elTimeLarge) elTimeLarge.textContent = txt;
    if (elCompassReadout) elCompassReadout.textContent = txt;

    return { currentHour, nightFactor, goldenFactor, sunAngle };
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
