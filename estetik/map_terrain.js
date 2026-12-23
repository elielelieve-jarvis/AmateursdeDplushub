import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

// --- MÉTADONNÉES DES 2 CARTES SIGNATURES À RELIEF ORGANIQUE ---
export const MAPS = {
  nore: {
    id: "nore",
    zombieTheme: "nore",
    name: "Amateurs de D+ (Montagne Noire)",
    icon: "🏔️",
    desc: "Vrai relief alpin sculpté : cabane La Gachal, colline de la Croix de Prat, Gorge & Passerelle de Mazamet, sommet du Pic de Nore sous la neige.",
    sky: 0x051022,
    fog: 0x0b1d36,
    fogNear: 30,
    fogFar: 122,
    ambientSky: 0x7398c8,
    ambientGround: 0x1e293b,
    sunCol: 0xe0f2fe,
    sunInt: 0.86
  },
  urbain: {
    id: "urbain",
    zombieTheme: "bunker",
    name: "Néo-Gare & Colline Cyberpunk",
    icon: "🏙️",
    desc: "Métropole en dénivelé sous pluie néon : bassin métro encaissé & passerelle, Grand Hall à double mezzanine, colline de l'Héliport & Centrale Tesla.",
    sky: 0x050914,
    fog: 0x0b1224,
    fogNear: 28,
    fogFar: 115,
    ambientSky: 0x5c74a3,
    ambientGround: 0x111827,
    sunCol: 0xdbeafe,
    sunInt: 0.70
  }
};

// --- OUTILS MATHÉMATIQUES DÉTERMINISTES POUR RELIEF ORGANIQUE ---
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}
function gauss(x, z, cx, cz, rx, rz) {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  return Math.exp(-(dx * dx + dz * dz));
}
function distToSeg2D(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const wx = px - ax, wz = pz - az;
  const c1 = wx * vx + wz * vz;
  if (c1 <= 0) return Math.hypot(px - ax, pz - az);
  const c2 = vx * vx + vz * vz;
  if (c2 <= c1) return Math.hypot(px - bx, pz - bz);
  const t = c1 / c2;
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

// =========================================================
// FONCTIONS DE HAUTEUR CONTINUES (HÔTE & CLIENTS 100% SYNCHRO)
// =========================================================
function noreHeight(x, z) {
  let h =
    Math.sin(x * 0.085) * Math.cos(z * 0.09) * 0.54 +
    Math.sin(x * 0.16 + z * 0.12) * 0.22 +
    Math.cos(x * 0.045 - z * 0.055) * 0.32;

  h += 5.1 * gauss(x, z, -16.0, -16.5, 11.8, 11.2);
  h += 2.75 * gauss(x, z, 25.5, 10.5, 9.5, 8.2);

  const dGorge = distToSeg2D(x, z, 14.0, -23.5, 14.0, -1.5);
  h -= 2.85 * Math.exp(-(dGorge * dGorge) / (4.8 * 4.8));

  h += 4.55 * gauss(x, z, 4.2, -13.0, 5.4, 8.2);
  h += 6.0 * gauss(x, z, 26.2, -14.8, 8.8, 10.6);

  const gachalFlat = gauss(x, z, -15.0, 12.0, 7.6, 6.8);
  h = h * (1 - gachalFlat * 0.94) + 0.65 * (gachalFlat * 0.94);

  const startClear = gauss(x, z, -6.0, 19.0, 7.0, 4.5);
  h = h * (1 - startClear * 0.55) + 0.35 * (startClear * 0.55);

  const outX = Math.max(0, Math.abs(x) - 33.5);
  const outZ = Math.max(0, z > 0 ? z - 25.5 : -27.5 - z);
  const dOut = Math.hypot(outX, outZ);
  if (dOut > 0.01) {
    const t = smoothstep(0, 38, dOut);
    const ridges =
      Math.abs(Math.sin(x * 0.055 + z * 0.04)) * 15 +
      Math.abs(Math.cos(x * 0.09 - z * 0.075)) * 10 +
      Math.sin(x * 0.14 + z * 0.13) * 3.5;
    h += t * (6.5 + ridges);
  }
  return h;
}

function urbainHeight(x, z) {
  let h = 0.0;
  h -= 1.35 * gauss(x, z, 0.0, 18.2, 8.8, 5.0);

  const sideMask = smoothstep(12.5, 18.0, Math.abs(x)) * smoothstep(6.0, 12.0, z);
  h += 1.10 * sideMask;

  const hallRise = smoothstep(9.5, 1.5, z);
  h += 1.60 * hallRise;

  const heliHill = gauss(x, z, -13.0, -24.5, 12.2, 9.4);
  h += 3.55 * heliHill;
  const padFlat = gauss(x, z, -13.0, -25.2, 6.8, 5.8);
  h = h * (1 - padFlat * 0.90) + 4.95 * (padFlat * 0.90);

  h += 1.95 * gauss(x, z, 13.0, -24.0, 12.0, 9.2);
  h += Math.sin(x * 0.09) * Math.cos(z * 0.08) * 0.12;

  const outX = Math.max(0, Math.abs(x) - 27.5);
  const outZ = Math.max(0, z > 0 ? z - 27.5 : -33.5 - z);
  const dOut = Math.hypot(outX, outZ);
  if (dOut > 0.01) {
    const t = smoothstep(0, 32, dOut);
    h += t * (4.5 + Math.abs(Math.sin(x * 0.07 - z * 0.06)) * 10.5);
  }
  return h;
}

export function getTerrainHeight(mapId, x, z) {
  return mapId === "urbain" ? urbainHeight(x, z) : noreHeight(x, z);
}

export function getMapSpawns(mapId) {
  const raw = mapId === "urbain"
    ? [
        { x: 0.0,  z: 22.8, yaw: 0 },
        { x: -3.2, z: 22.8, yaw: 0 },
        { x: 3.2,  z: 22.8, yaw: 0 },
        { x: 0.0,  z: 20.2, yaw: 0 },
        { x: -3.2, z: 20.2, yaw: 0 },
        { x: 3.2,  z: 20.2, yaw: 0 }
      ]
    : [
        { x: -6.0, z: 18.8, yaw: 0 },
        { x: -9.0, z: 18.8, yaw: 0 },
        { x: -3.0, z: 18.8, yaw: 0 },
        { x: -6.0, z: 21.0, yaw: 0 },
        { x: -9.0, z: 21.0, yaw: 0 },
        { x: -3.0, z: 21.0, yaw: 0 }
      ];
  return raw.map((s) => ({ ...s, y: Math.round(getTerrainHeight(mapId, s.x, s.z) * 100) / 100 }));
}

function makeGrainTex(rep = 36) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#e5e7eb"; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 460; i++) {
    g.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.09)";
    g.fillRect((i * 53) % 128, (i * 97) % 128, 3 + (i % 4), 3 + ((i * 3) % 4));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rep, rep);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =========================================================
// CONSTRUCTION DU MAILLAGE ORGANIQUE SCULPTÉ (HEIGHTMAP 128×128)
// =========================================================
export function buildOrganicTerrainMesh(mapId, heightFn) {
  const size = 216;
  const segs = 128;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const posAttr = geo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const c = new THREE.Color();

  const cSnow     = new THREE.Color(0xe2ecf7);
  const cIce      = new THREE.Color(0x9fb8d4);
  const cAlpine   = new THREE.Color(0x365134);
  const cHeather  = new THREE.Color(0x55473a);
  const cTrail    = new THREE.Color(0x7c5e42);
  const cSlate    = new THREE.Color(0x334155);
  const cRiverBed = new THREE.Color(0x163847);

  const cAsphalt  = new THREE.Color(0x1b2230);
  const cSidewalk = new THREE.Color(0x475569);
  const cHallTile = new THREE.Color(0x303e52);
  const cMetroWet = new THREE.Color(0x0d2236);
  const cHillDark = new THREE.Color(0x212c3d);
  const cNeonLine = new THREE.Color(0x00d4ff);

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = heightFn(x, z);
    posAttr.setY(i, y);

    if (mapId === "nore") {
      const dTrail = Math.min(
        distToSeg2D(x, z, -14.0, 20.0, -14.0, -14.0),
        distToSeg2D(x, z, -14.0, 15.0, 22.0, 14.0),
        distToSeg2D(x, z, 18.0, 14.0, 14.0, -2.0),
        distToSeg2D(x, z, 14.0, -2.0, 5.2, -10.0),
        distToSeg2D(x, z, 14.0, -2.0, 22.6, -10.0)
      );
      const isTrail = dTrail < 2.25 && Math.abs(x) < 31 && z > -24 && z < 22;
      const slope = Math.hypot(heightFn(x + 0.8, z) - y, heightFn(x, z + 0.8) - y) / 0.8;

      if (y < -1.15) {
        c.copy(cRiverBed).lerp(cSlate, smoothstep(-2.3, -1.1, y));
      } else if (slope > 0.54) {
        c.copy(cSlate).lerp(cSnow, smoothstep(7, 22, y) * 0.45);
      } else if (isTrail) {
        c.copy(cTrail).lerp(cSnow, smoothstep(3.4, 6.2, y) * 0.42);
      } else if (y > 3.6) {
        c.copy(cIce).lerp(cSnow, smoothstep(3.6, 5.4, y));
      } else {
        const mix = smoothstep(-0.3, 3.6, y);
        const noise = 0.5 + 0.5 * Math.sin(x * 0.25 + z * 0.21);
        c.copy(cAlpine).lerp(cHeather, noise * 0.45).lerp(cSnow, mix * 0.78);
      }
    } else {
      const inHall = Math.abs(x) < 25.5 && z > -11.8 && z < 7.8;
      const inPlaza = Math.hypot(x / 8.2, (z - 18.2) / 4.6) < 1.0;
      const onSidewalk = Math.abs(x) > 15.5 && Math.abs(x) < 26 && z > 8.2 && z < 25.5;
      const isCenterLine = Math.abs(x) < 0.42 && z > 9 && z < 24.5;
      const isHallGuide = inHall && (Math.abs(x) < 0.35 || Math.abs(z + 2.0) < 0.35);

      if (inPlaza) {
        c.copy(cMetroWet).lerp(cAsphalt, smoothstep(-1.25, 0.2, y));
      } else if (isCenterLine || isHallGuide) {
        c.copy(cNeonLine).lerp(cHallTile, isHallGuide ? 0.55 : 0.0);
      } else if (inHall) {
        const checker = ((Math.floor(x * 0.5) + Math.floor(z * 0.5)) & 1) === 0;
        c.copy(cHallTile).offsetHSL(0, 0, checker ? 0.035 : -0.025);
      } else if (onSidewalk) {
        c.copy(cSidewalk);
      } else if (y > 3.6) {
        c.copy(cHillDark).lerp(cSidewalk, smoothstep(3.6, 5.2, y) * 0.4);
      } else {
        c.copy(cAsphalt).lerp(cHillDark, smoothstep(0.5, 4.0, y));
      }
    }

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({
    vertexColors: true,
    map: makeGrainTex(36)
  }));
}

// --- CIEL ÉTOILÉ + LUNE + HALO + PARTICULES MÉTÉO ---
export function addAtmosphere(scene, mapId, animatedProps) {
  const starPos = new Float32Array(360 * 3);
  for (let i = 0; i < 360; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 135;
    starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    starPos[i * 3 + 1] = 16 + Math.sin(phi) * r;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.9, sizeAttenuation: true })));

  const moonCol = mapId === "nore" ? 0xf8fafc : 0xc084fc;
  const mx = mapId === "nore" ? -58 : 54;
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(5.5, 16, 16),
    new THREE.MeshBasicMaterial({ color: moonCol })
  );
  moon.position.set(mx, 58, -76);
  scene.add(moon);

  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(9.2, 16, 16),
    new THREE.MeshBasicMaterial({ color: moonCol, transparent: true, opacity: 0.12, depthWrite: false })
  );
  halo.position.copy(moon.position);
  scene.add(halo);

  const count = 460;
  const pPos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 86;
    pPos[i * 3 + 1] = Math.random() * 26;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 82;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: mapId === "nore" ? 0xf1f5f9 : 0x7dd3fc,
    size: mapId === "nore" ? 0.34 : 0.24,
    transparent: true,
    opacity: mapId === "nore" ? 0.88 : 0.58
  });
  scene.add(new THREE.Points(pGeo, pMat));

  const fallSpd = mapId === "nore" ? 2.8 : 19.0;
  const drift = mapId === "nore" ? 0.95 : 0.45;
  animatedProps.push((dt) => {
    const arr = pGeo.attributes.position.array;
    for (let i = 0; i < count; i++) {
      arr[i * 3] += Math.sin(i + arr[i * 3 + 1] * 0.2) * drift * dt;
      arr[i * 3 + 1] -= fallSpd * dt;
      if (arr[i * 3 + 1] < -2.5) {
        arr[i * 3 + 1] = 24 + Math.random() * 4;
        arr[i * 3] = (Math.random() - 0.5) * 86;
      }
    }
    pGeo.attributes.position.needsUpdate = true;
  });
}
