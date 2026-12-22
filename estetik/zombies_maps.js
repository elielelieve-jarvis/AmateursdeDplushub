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

  // 1. Colline organique de la Croix de Prat (NW) -> sommet à ~5.4m
  h += 5.1 * gauss(x, z, -16.0, -16.5, 11.8, 11.2);

  // 2. Combe & crête de Mazamet (SE) -> relief doux jusqu'à ~3.1m
  h += 2.75 * gauss(x, z, 25.5, 10.5, 9.5, 8.2);

  // 3. Gorge de l'Arnette creusée sous la Passerelle de Mazamet -> -2.2m
  const dGorge = distToSeg2D(x, z, 14.0, -23.5, 14.0, -1.5);
  h -= 2.85 * Math.exp(-(dGorge * dGorge) / (4.8 * 4.8));

  // 4. Promontoire d'Hautpoul (rive Ouest de la gorge) -> ~4.5m
  h += 4.55 * gauss(x, z, 4.2, -13.0, 5.4, 8.2);

  // 5. Sommet du Pic de Nore (rive Est de la gorge) -> ~6.0m
  h += 6.0 * gauss(x, z, 26.2, -14.8, 8.8, 10.6);

  // 6. Replat propre sous la cabane La Gachal (-15, 12)
  const gachalFlat = gauss(x, z, -15.0, 12.0, 7.6, 6.8);
  h = h * (1 - gachalFlat * 0.94) + 0.65 * (gachalFlat * 0.94);

  // 7. Replat doux au spawn pour un passage fluide
  const startClear = gauss(x, z, -6.0, 19.0, 7.0, 4.5);
  h = h * (1 - startClear * 0.55) + 0.35 * (startClear * 0.55);

  // 8. Massif extérieur 360° de la Montagne Noire (hors enceinte X:-32..32, Z:-26..24)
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

  // 1. Bassin / Plaza du Métro encaissé au centre du spawn -> -1.25m
  h -= 1.35 * gauss(x, z, 0.0, 18.2, 8.8, 5.0);

  // 2. Boulevards latéraux surélevés à l'Ouest & l'Est du spawn -> +1.1m
  const sideMask = smoothstep(12.5, 18.0, Math.abs(x)) * smoothstep(6.0, 12.0, z);
  h += 1.10 * sideMask;

  // 3. Montée progressive vers le Grand Hall de la Néo-Gare -> +1.6m
  const hallRise = smoothstep(9.5, 1.5, z);
  h += 1.60 * hallRise;

  // 4. Colline Nord-Ouest vers l'Héliport -> ~5.0m
  const heliHill = gauss(x, z, -13.0, -24.5, 12.2, 9.4);
  h += 3.55 * heliHill;
  const padFlat = gauss(x, z, -13.0, -25.2, 6.8, 5.8);
  h = h * (1 - padFlat * 0.90) + 4.95 * (padFlat * 0.90);

  // 5. Promontoire Nord-Est sous la Centrale Tesla -> ~3.4m
  h += 1.95 * gauss(x, z, 13.0, -24.0, 12.0, 9.2);

  // 6. Légère ondulation urbaine
  h += Math.sin(x * 0.09) * Math.cos(z * 0.08) * 0.12;

  // 7. Collines périphériques pour la skyline (hors X:-26..26, Z:-32..26)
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

// --- TEXTURES PROCÉDURALES ENRICHIES ---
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

function makeStoneWallTex(repX = 3, repY = 2) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#26303d"; g.fillRect(0, 0, 256, 128);
  const shades = ["#64748b", "#5b6a7f", "#4f5e72", "#6d7d94"];
  for (let r = 0; r < 4; r++) {
    const off = (r % 2) * 30;
    for (let x = -32; x < 256; x += 64) {
      g.fillStyle = shades[(r * 3 + Math.abs(x)) % shades.length];
      g.fillRect(x + off + 3, r * 32 + 3, 58, 26);
      g.fillStyle = "rgba(255,255,255,0.08)";
      g.fillRect(x + off + 3, r * 32 + 3, 58, 6);
      g.fillStyle = "rgba(0,0,0,0.14)";
      g.fillRect(x + off + 3, r * 32 + 23, 58, 6);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCyberPanelTex(base, seam, accent, repX = 4, repY = 2) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = seam; g.fillRect(0, 0, 256, 128);
  for (let r = 0; r < 2; r++) {
    for (let x = 0; x < 256; x += 64) {
      g.fillStyle = base;
      g.fillRect(x + 3, r * 64 + 3, 58, 58);
      g.fillStyle = "rgba(255,255,255,0.05)";
      g.fillRect(x + 3, r * 64 + 3, 58, 12);
      g.fillStyle = "rgba(0,0,0,0.16)";
      g.fillRect(x + 10, r * 64 + 46, 44, 6);
    }
  }
  g.fillStyle = accent;
  g.globalAlpha = 0.42;
  g.fillRect(0, 62, 256, 4);
  g.globalAlpha = 1.0;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWoodPlankTex(base = "#8b5a2b", line = "#543416", rep = 2) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 24) {
    g.fillStyle = (y / 24) % 2 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)";
    g.fillRect(0, y, 128, 24);
  }
  g.strokeStyle = line; g.lineWidth = 3;
  for (let y = 0; y <= 128; y += 24) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rep, rep);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHazardTex() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#dc2626"; g.fillRect(0, 0, 128, 64);
  g.fillStyle = "#f8fafc";
  for (let i = -64; i < 192; i += 32) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 14, 0); g.lineTo(i - 10, 64); g.lineTo(i - 24, 64); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSteelGratingTex() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#64748b"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#334155";
  for (let x = 2; x < 128; x += 16) {
    for (let y = 2; y < 128; y += 16) g.fillRect(x, y, 11, 11);
  }
  g.strokeStyle = "#cbd5e1"; g.lineWidth = 2;
  for (let i = 0; i <= 128; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWireMeshTex() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = "rgba(203, 213, 225, 0.72)"; g.lineWidth = 2;
  for (let i = -128; i < 256; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
    g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke();
  }
  g.fillStyle = "rgba(226, 232, 240, 0.9)";
  g.fillRect(0, 0, 128, 6); g.fillRect(0, 122, 128, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHelipadTex() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#1e293b"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#facc15"; g.lineWidth = 12;
  g.beginPath(); g.arc(128, 128, 104, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#f8fafc";
  g.fillRect(82, 66, 22, 124);
  g.fillRect(152, 66, 22, 124);
  g.fillRect(82, 116, 92, 24);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBillboardTex(title, subtitle, accentCol) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 160;
  const g = c.getContext("2d");
  g.fillStyle = "#080d1a"; g.fillRect(0, 0, 512, 160);
  g.strokeStyle = accentCol; g.lineWidth = 8;
  g.strokeRect(8, 8, 496, 144);
  g.fillStyle = accentCol; g.font = "900 48px 'Segoe UI', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(title, 256, 62);
  g.fillStyle = "#e2e8f0"; g.font = "700 24px 'Segoe UI', sans-serif";
  g.fillText(subtitle, 256, 118);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSignSprite(text, borderCol, bg = "rgba(10,14,26,0.92)", scaleX = 3.1) {
  const c = document.createElement("canvas");
  c.width = 440; c.height = 80;
  const g = c.getContext("2d");
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(8, 8, 424, 64, 14); g.fill();
  g.strokeStyle = borderCol; g.lineWidth = 4; g.stroke();
  g.fillStyle = "#ffffff"; g.font = "900 22px 'Segoe UI', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 220, 41);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(scaleX, 0.58, 1);
  return sp;
}

// =========================================================
// CONSTRUCTION DU MAILLAGE ORGANIQUE SCULPTÉ (HEIGHTMAP 128×128)
// =========================================================
function buildOrganicTerrainMesh(mapId, heightFn) {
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

  const mat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    map: makeGrainTex(36)
  });
  return new THREE.Mesh(geo, mat);
}

// --- CIEL ÉTOILÉ + LUNE + HALO + PARTICULES MÉTÉO ---
function addAtmosphere(scene, mapId, animatedProps) {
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

// =========================================================
// CONSTRUCTEUR PRINCIPAL DES 2 CARTES ORGANIQUES & BLINDÉES
// =========================================================
export function buildZombieMap(scene, mapId) {
  const safeId = MAPS[mapId] ? mapId : "nore";
  const mapCfg = MAPS[safeId];
  const heightFn = (x, z) => getTerrainHeight(safeId, x, z);

  const colliders = [];
  const worldMeshes = [];
  const doorObjects = new Map();
  const barricadeObjects = new Map();
  const stations = [];
  const ladders = [];
  const navNodes = [];
  const animatedProps = [];

  const terrainMesh = buildOrganicTerrainMesh(safeId, heightFn);
  scene.add(terrainMesh);
  worldMeshes.push(terrainMesh);
  addAtmosphere(scene, safeId, animatedProps);

  // Matériaux partagés
  const plankMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#a47148", "#5c3a1d", 1) });
  const darkWoodMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#6b4423", "#3d2511", 2) });
  const stoneWallMat = new THREE.MeshLambertMaterial({ map: makeStoneWallTex(3, 2) });
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const lightMetalMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const galvaSteelMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const cableMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const ladderRailMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b, emissive: 0x78350f, emissiveIntensity: 0.3 });
  const ladderRungMat = new THREE.MeshLambertMaterial({ color: 0xfef08a });
  const windowGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  const windowCyanMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
  const neonPinkMat = new THREE.MeshBasicMaterial({ color: 0xff006e });
  const neonCyanMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff });
  const neonPurpleMat = new THREE.MeshBasicMaterial({ color: 0xc084fc });
  const neonYellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const leafDark = new THREE.MeshLambertMaterial({ color: 0x194225 });
  const leafMid = new THREE.MeshLambertMaterial({ color: 0x286336 });
  const leafSnow = new THREE.MeshLambertMaterial({ color: 0xe8f1fa });
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c3a21 });
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const darkRockMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const redPaintMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
  const brightRedMat = new THREE.MeshLambertMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.65 });
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  const hazardMat = new THREE.MeshLambertMaterial({ map: makeHazardTex() });

  // --- GRAPHE DE NAVIGATION STRICT ---
  function pushNode(id, x, y, z, zone, links = [], extra = {}) {
    const resolvedY = y === "terrain" ? heightFn(x, z) : y;
    const node = {
      id, x, y: Math.round(resolvedY * 100) / 100, z, zone, links: [],
      onTerrain: y === "terrain" || Boolean(extra.onTerrain),
      ...extra
    };
    navNodes.push(node);
    links.forEach((otherId) => linkNodes(id, otherId));
    return node;
  }

  function linkNodes(idA, idB, meta = {}) {
    const a = navNodes.find((n) => n.id === idA);
    const b = navNodes.find((n) => n.id === idB);
    if (!a || !b) return;
    if (!a.links.includes(idB)) a.links.push(idB);
    if (!b.links.includes(idA)) b.links.push(idA);
    if (meta.doorReq) {
      if (!a.edgeDoors) a.edgeDoors = {};
      if (!b.edgeDoors) b.edgeDoors = {};
      a.edgeDoors[idB] = meta.doorReq;
      b.edgeDoors[idA] = meta.doorReq;
    }
    if (meta.climb) {
      if (!a.edgeClimb) a.edgeClimb = {};
      if (!b.edgeClimb) b.edgeClimb = {};
      a.edgeClimb[idB] = true;
      b.edgeClimb[idA] = true;
    }
  }

  // --- HELPERS GÉOMÉTRIQUES PRÉCIS (ZÉRO MUR INVISIBLE) ---
  function addBox(x, y, z, w, h, d, mat, opts = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z);
    if (opts.rotY) m.rotation.y = opts.rotY;
    scene.add(m);
    if (opts.raycast !== false) worldMeshes.push(m);
    let col = null;
    if (opts.solid !== false) {
      col = {
        minX: x - w / 2, maxX: x + w / 2,
        minY: opts.minY ?? y, maxY: y + (opts.colH ?? h),
        minZ: z - d / 2, maxZ: z + d / 2,
        active: true,
        playerOnly: Boolean(opts.playerOnly),
        isStep: Boolean(opts.isStep)
      };
      colliders.push(col);
    }
    return { mesh: m, col };
  }

  function addSlopedFenceZ(z, x1, x2, postMat, railMat, height = 2.9, colMaxY = 40) {
    const len = x2 - x1;
    if (len < 0.25) return;
    const segs = Math.max(2, Math.ceil(len / 3.0));
    for (let i = 0; i <= segs; i++) {
      const px = x1 + (i / segs) * len;
      const py = heightFn(px, z);
      addBox(px, py - 0.9, z, 0.28, height + 0.9, 0.28, postMat, { solid: false, raycast: false });
      if (i < segs) {
        const nx = x1 + ((i + 1) / segs) * len;
        const ny = heightFn(nx, z);
        const mx = (px + nx) * 0.5;
        const my = (py + ny) * 0.5;
        const segLen = Math.hypot(nx - px, ny - py);
        const tilt = Math.atan2(ny - py, nx - px);
        [0.65, 1.45, 2.25, 2.8].forEach((ry) => {
          if (ry > height) return;
          const r = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.06, 0.14, 0.14), railMat);
          r.position.set(mx, my + ry, z);
          r.rotation.z = tilt;
          scene.add(r);
        });
      }
    }
    colliders.push({ minX: x1, maxX: x2, minY: -10, maxY: colMaxY, minZ: z - 0.34, maxZ: z + 0.34, active: true });
  }

  function addSlopedFenceX(x, z1, z2, postMat, railMat, height = 2.9, colMaxY = 40) {
    const len = z2 - z1;
    if (len < 0.25) return;
    const segs = Math.max(2, Math.ceil(len / 3.0));
    for (let i = 0; i <= segs; i++) {
      const pz = z1 + (i / segs) * len;
      const py = heightFn(x, pz);
      addBox(x, py - 0.9, pz, 0.28, height + 0.9, 0.28, postMat, { solid: false, raycast: false });
      if (i < segs) {
        const nz = z1 + ((i + 1) / segs) * len;
        const ny = heightFn(x, nz);
        const mz = (pz + nz) * 0.5;
        const my = (py + ny) * 0.5;
        const segLen = Math.hypot(nz - pz, ny - py);
        const tilt = Math.atan2(ny - py, nz - pz);
        [0.65, 1.45, 2.25, 2.8].forEach((ry) => {
          if (ry > height) return;
          const r = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, segLen + 0.06), railMat);
          r.position.set(x, my + ry, mz);
          r.rotation.x = -tilt;
          scene.add(r);
        });
      }
    }
    colliders.push({ minX: x - 0.34, maxX: x + 0.34, minY: -10, maxY: colMaxY, minZ: z1, maxZ: z2, active: true });
  }

  function addRockRidgeX(x, z1, z2, mat = rockMat, snowCap = false) {
    const len = z2 - z1;
    const count = Math.max(4, Math.ceil(len / 2.4));
    for (let i = 0; i <= count; i++) {
      const pz = z1 + (i / count) * len;
      const py = heightFn(x, pz);
      const r = 1.45 + (i % 3) * 0.32;
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), i % 2 === 0 ? mat : darkRockMat);
      m.position.set(x, py + r * 0.65, pz);
      m.scale.set(0.75, 1.55, 1.25);
      scene.add(m);
      worldMeshes.push(m);
      if (snowCap) {
        const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.62, 0), leafSnow);
        cap.position.set(x, py + r * 1.45, pz);
        scene.add(cap);
      }
    }
    colliders.push({ minX: x - 1.05, maxX: x + 1.05, minY: -10, maxY: 40, minZ: z1, maxZ: z2, active: true });
  }

  function addRockRidgeZ(z, x1, x2, mat = rockMat, snowCap = false) {
    const len = x2 - x1;
    const count = Math.max(3, Math.ceil(len / 2.4));
    for (let i = 0; i <= count; i++) {
      const px = x1 + (i / count) * len;
      const py = heightFn(px, z);
      const r = 1.45 + (i % 2) * 0.32;
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mat);
      m.position.set(px, py + r * 0.65, z);
      m.scale.set(1.25, 1.5, 0.75);
      scene.add(m);
      worldMeshes.push(m);
      if (snowCap) {
        const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.6, 0), leafSnow);
        cap.position.set(px, py + r * 1.42, z);
        scene.add(cap);
      }
    }
    colliders.push({ minX: x1, maxX: x2, minY: -10, maxY: 40, minZ: z - 1.05, maxZ: z + 1.05, active: true });
  }

  // Escalier fluide avec marches <= 0.21m + garde-corps décoratifs non bloquants
  function addStairsWithNav(prefix, zone, x0, z0, y0Input, y1, dirX, dirZ, width, runLen, mat, botConnect = [], topConnect = [], railMat = null) {
    const y0 = y0Input === "terrain" ? heightFn(x0, z0) : y0Input;
    const steps = Math.max(10, Math.ceil(Math.abs(y1 - y0) / 0.21));
    const stepH = (y1 - y0) / steps;
    const stepD = runLen / steps;

    for (let i = 0; i < steps; i++) {
      const sy = y0 + (i + 1) * stepH;
      const cx = x0 + dirX * (i + 0.5) * stepD;
      const cz = z0 + dirZ * (i + 0.5) * stepD;
      const bw = Math.abs(dirX) > 0 ? stepD + 0.06 : width;
      const bd = Math.abs(dirZ) > 0 ? stepD + 0.06 : width;
      const baseFoot = Math.min(y0, heightFn(cx, cz)) - 1.4;
      addBox(cx, baseFoot, cz, bw, sy - baseFoot, bd, mat, { isStep: true });
    }

    if (railMat) {
      const perpX = -dirZ, perpZ = dirX;
      const diagLen = Math.hypot(runLen, y1 - y0);
      const pitch = Math.atan2(y1 - y0, runLen);
      const midX = x0 + dirX * runLen * 0.5;
      const midZ = z0 + dirZ * runLen * 0.5;
      const midY = (y0 + y1) * 0.5 + 0.88;
      [-width / 2 + 0.06, width / 2 - 0.06].forEach((side) => {
        const rx = midX + perpX * side;
        const rz = midZ + perpZ * side;
        const geo = Math.abs(dirZ) > 0
          ? new THREE.BoxGeometry(0.10, 0.10, diagLen)
          : new THREE.BoxGeometry(diagLen, 0.10, 0.10);
        const rail = new THREE.Mesh(geo, railMat);
        rail.position.set(rx, midY, rz);
        if (Math.abs(dirZ) > 0) rail.rotation.x = dirZ > 0 ? -pitch : pitch;
        else rail.rotation.z = dirX > 0 ? pitch : -pitch;
        scene.add(rail);
      });
    }

    const bx = x0 - dirX * 0.85, bz = z0 - dirZ * 0.85;
    const mx = x0 + dirX * (runLen * 0.5), mz = z0 + dirZ * (runLen * 0.5);
    const tx = x0 + dirX * (runLen + 0.75), tz = z0 + dirZ * (runLen + 0.75);

    pushNode(`${prefix}_bot`, bx, y0Input === "terrain" ? "terrain" : y0, bz, zone, botConnect);
    pushNode(`${prefix}_mid`, mx, (y0 + y1) * 0.5, mz, zone, [`${prefix}_bot`], { isStair: true, onTerrain: false });
    pushNode(`${prefix}_top`, tx, y1, tz, zone, [`${prefix}_mid`, ...topConnect], { onTerrain: false });
  }

  function addLadderWithNav(id, zone, x, z, minYInput, maxY, faceX, faceZ, topX, topZ, botConnect = [], topConnect = []) {
    const footX = x + faceX * 0.85;
    const footZ = z + faceZ * 0.85;
    const minY = minYInput === "terrain" ? heightFn(footX, footZ) : minYInput;
    const h = maxY - minY;
    const g = new THREE.Group();
    const perpX = -faceZ, perpZ = faceX;
    [-0.38, 0.38].forEach((side) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.38, 0.08), ladderRailMat);
      rail.position.set(x + perpX * side, minY + h / 2, z + perpZ * side);
      g.add(rail);
    });
    const rungs = Math.floor(h / 0.36);
    for (let i = 1; i <= rungs; i++) {
      const rw = Math.abs(perpX) > 0 ? 0.76 : 0.07;
      const rd = Math.abs(perpZ) > 0 ? 0.76 : 0.07;
      const r = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.06, rd), ladderRungMat);
      r.position.set(x, minY + i * 0.36, z);
      g.add(r);
    }
    scene.add(g);
    ladders.push({ id, x, z, minY, maxY, faceX, faceZ, topX, topZ });

    pushNode(`${id}_bot`, footX, minYInput === "terrain" ? "terrain" : minY, footZ, zone, botConnect);
    pushNode(`${id}_top`, footX, maxY, footZ, zone, [], { isLadderTop: true, onTerrain: false });
    linkNodes(`${id}_bot`, `${id}_top`, { climb: true });
    pushNode(`${id}_exit`, topX, maxY, topZ, zone, [`${id}_top`, ...topConnect], { onTerrain: false });
  }

  function buildPasserelleMazamet({ x1, x2, y, z, width = 3.4 }) {
    const len = x2 - x1;
    const cx = (x1 + x2) / 2;
    const halfW = width / 2;

    const gratingMat = new THREE.MeshLambertMaterial({ map: makeSteelGratingTex() });
    const meshMat = new THREE.MeshBasicMaterial({
      map: makeWireMeshTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false
    });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    addBox(cx, y - 0.28, z, len + 0.6, 0.28, width, gratingMat);

    const pylonH = 3.5;
    [x1, x2].forEach((px) => {
      [-halfW - 0.12, halfW + 0.12].forEach((dz) => {
        addBox(px, y, z + dz, 0.36, pylonH, 0.36, galvaSteelMat, { solid: false, raycast: false });
        addBox(px, y - 1.2, z + dz, 0.64, 1.5, 0.64, stoneWallMat, { solid: false, raycast: false });
      });
      addBox(px, y + pylonH - 0.18, z, 0.30, 0.24, width + 0.55, galvaSteelMat, { solid: false, raycast: false });
    });

    [-1, 1].forEach((side) => {
      const zEdge = z + side * (halfW + 0.08);
      const yTopEnd = y + pylonH - 0.22;
      const yMidSag = y + 1.65;

      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x1, yTopEnd, zEdge),
        new THREE.Vector3(cx, yMidSag, zEdge),
        new THREE.Vector3(x2, yTopEnd, zEdge)
      );
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.068, 6, false), cableMat));

      const windCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x1, y - 0.35, zEdge),
        new THREE.Vector3(cx, y - 1.7, zEdge + side * 1.05),
        new THREE.Vector3(x2, y - 0.35, zEdge)
      );
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(windCurve, 14, 0.048, 5, false), cableMat));

      const fencePlane = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.32), meshMat);
      fencePlane.position.set(cx, y + 0.66, zEdge);
      scene.add(fencePlane);

      addBox(cx, y + 1.30, zEdge, len, 0.08, 0.10, galvaSteelMat, { solid: false, raycast: false });
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.06), ledMat);
      ledStrip.position.set(cx, y + 1.24, zEdge - side * 0.05);
      scene.add(ledStrip);

      colliders.push({
        minX: x1 + 0.05, maxX: x2 - 0.05, minY: y, maxY: y + 1.35,
        minZ: zEdge - 0.10, maxZ: zEdge + 0.10, active: true, playerOnly: true
      });
    });

    const frameCount = 8;
    for (let i = 1; i <= frameCount; i++) {
      const t = i / (frameCount + 1);
      const fx = x1 + len * t;
      const yEnd = y + pylonH - 0.22;
      const yMid = y + 1.65;
      const cableY = (1 - t) * (1 - t) * yEnd + 2 * (1 - t) * t * yMid + t * t * yEnd;
      const rodH = Math.max(1.32, cableY - y);
      [-1, 1].forEach((side) => {
        const zEdge = z + side * (halfW + 0.08);
        addBox(fx, y, zEdge, 0.08, rodH, 0.08, galvaSteelMat, { solid: false, raycast: false });
      });
      addBox(fx, y - 0.36, z, 0.14, 0.12, width + 0.38, galvaSteelMat, { solid: false, raycast: false });
    }

    let ledT = 0;
    const ledPalette = [new THREE.Color(0x38bdf8), new THREE.Color(0x60a5fa), new THREE.Color(0xc084fc), new THREE.Color(0xf43f5e)];
    animatedProps.push((dt) => {
      ledT += dt * 0.45;
      const idx = Math.floor(ledT) % ledPalette.length;
      const next = (idx + 1) % ledPalette.length;
      ledMat.color.copy(ledPalette[idx]).lerp(ledPalette[next], ledT - Math.floor(ledT));
    });

    const passSign = makeSignSprite("🌉 PASSERELLE DE MAZAMET • 70m", "#38bdf8", "rgba(8,20,38,0.92)", 4.2);
    passSign.position.set(cx, y + 3.85, z);
    scene.add(passSign);
  }

  function addNaturalDoor({ id, name, cost, x, z, w, d, zone, style }) {
    const baseY = heightFn(x, z);
    const grp = new THREE.Group();
    const isWideX = w >= d;
    const span = isWideX ? w : d;

    const addPart = (geo, mat, px, py, pz, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(px, baseY + py, pz);
      m.rotation.set(rx, ry, rz);
      grp.add(m);
      return m;
    };

    if (style === "police") {
      [-1.8, 0, 1.8].forEach((off) => {
        const px = isWideX ? x + off : x;
        const pz = isWideX ? z : z + off;
        addPart(new THREE.BoxGeometry(isWideX ? 1.5 : 0.75, 1.35, isWideX ? 0.75 : 1.5), lightMetalMat, px, 0.5, pz);
        addPart(new THREE.BoxGeometry(isWideX ? 1.6 : 0.22, 0.50, isWideX ? 0.22 : 1.6), hazardMat, px, 1.55, pz);
      });
      const siren = addPart(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2244 }), x, 2.0, z);
      let st = 0;
      animatedProps.push((dt) => {
        if (!grp.visible) return;
        st += dt * 7;
        siren.material.color.setHex(Math.sin(st) > 0 ? 0xff2244 : 0x3b82f6);
      });
    } else if (style === "shutter") {
      addPart(new THREE.BoxGeometry(w, 3.8, d), darkMetalMat, x, 1.6, z);
      for (let py = 0.45; py < 3.2; py += 0.52) {
        addPart(new THREE.BoxGeometry(w + 0.08, 0.14, d + 0.08), lightMetalMat, x, py, z);
      }
      addPart(new THREE.BoxGeometry(w + 0.12, 0.32, d + 0.12), hazardMat, x, 0.25, z);
    } else if (style === "gate") {
      const posts = 7;
      for (let i = 0; i < posts; i++) {
        const off = -span / 2 + 0.35 + (i / (posts - 1)) * (span - 0.7);
        addPart(new THREE.BoxGeometry(0.14, 3.3, 0.14), darkMetalMat, isWideX ? x + off : x, 1.45, isWideX ? z : z + off);
      }
      addPart(new THREE.BoxGeometry(isWideX ? span : 0.18, 0.22, isWideX ? 0.18 : span), hazardMat, x, 1.48, z);
      addPart(new THREE.BoxGeometry(isWideX ? span : 0.16, 0.16, isWideX ? 0.16 : span), darkMetalMat, x, 2.85, z);
    } else if (style === "logs") {
      addPart(new THREE.CylinderGeometry(0.48, 0.56, span + 0.4, 8), trunkMat, x, 0.45, z, isWideX ? 0 : Math.PI / 2, 0.05, isWideX ? Math.PI / 2 : 0);
      addPart(new THREE.CylinderGeometry(0.45, 0.52, span + 0.2, 8), darkWoodMat, x, 1.25, z + (isWideX ? 0.22 : 0), isWideX ? 0 : Math.PI / 2, -0.06, isWideX ? Math.PI / 2 : 0);
      addPart(new THREE.CylinderGeometry(0.40, 0.46, span - 0.4, 8), trunkMat, x, 1.98, z - (isWideX ? 0.15 : 0), isWideX ? 0 : Math.PI / 2, 0.04, isWideX ? Math.PI / 2 : 0);
      addPart(new THREE.DodecahedronGeometry(0.85, 0), leafSnow, isWideX ? x - 1.5 : x, 2.35, isWideX ? z : z - 1.4);
    } else if (style === "rocks") {
      [-1.9, -0.6, 0.7, 2.0].forEach((off, idx) => {
        const r = 1.15 + (idx % 2) * 0.36;
        const px = isWideX ? x + off : x + (idx % 2 === 0 ? -0.22 : 0.22);
        const pz = isWideX ? z + (idx % 2 === 0 ? -0.22 : 0.22) : z + off;
        addPart(new THREE.DodecahedronGeometry(r, 0), idx % 2 === 0 ? rockMat : darkRockMat, px, r * 0.75, pz);
        addPart(new THREE.DodecahedronGeometry(r * 0.62, 0), leafSnow, px, r * 1.38, pz);
      });
    } else {
      addPart(new THREE.BoxGeometry(0.35, 2.2, 0.35), darkMetalMat, isWideX ? x - span / 2 + 0.3 : x, 0.9, isWideX ? z : z - span / 2 + 0.3);
      addPart(new THREE.BoxGeometry(0.35, 2.2, 0.35), darkMetalMat, isWideX ? x + span / 2 - 0.3 : x, 0.9, isWideX ? z : z + span / 2 - 0.3);
      addPart(new THREE.BoxGeometry(isWideX ? span : 0.24, 0.36, isWideX ? 0.24 : span), hazardMat, x, 1.45, z);
      addPart(new THREE.DodecahedronGeometry(1.05, 0), leafSnow, isWideX ? x - 1.2 : x, 0.62, isWideX ? z : z - 1.2);
      addPart(new THREE.DodecahedronGeometry(0.95, 0), leafSnow, isWideX ? x + 1.3 : x, 0.58, isWideX ? z : z + 1.3);
    }

    const sign = makeSignSprite(`🔓 ${name} — ${cost} PTS`, "#facc15", "rgba(12,16,30,0.94)", 3.8);
    sign.position.set(x, baseY + 3.05, z);
    grp.add(sign);
    scene.add(grp);

    const col = {
      minX: x - w / 2, maxX: x + w / 2,
      minY: -10, maxY: 40,
      minZ: z - d / 2, maxZ: z + d / 2,
      active: true
    };
    colliders.push(col);

    doorObjects.set(id, {
      def: { id, name, cost, x, y: baseY, z, w, d, zone },
      mesh: grp,
      col
    });
  }

  // Barricade avec option ceilingY pour ne jamais traverser une mezzanine au-dessus
  function addBarricade(id, x, z, axis, inwardSign, zone, entryNodeId, frameMat, opts = {}) {
    const by = heightFn(x, z);
    const openW = 2.8;
    const grp = new THREE.Group();
    const isZWall = axis === "z";
    const postColH = opts.ceilingY ? Math.max(3.2, opts.ceilingY - (by - 2.0)) : 42;
    const windowMaxY = opts.ceilingY ? opts.ceilingY : 40;

    if (isZWall) {
      addBox(x, by - 2.0, z, openW, 2.85, 0.68, frameMat);
      addBox(x - openW / 2 - 0.20, by - 2.0, z, 0.40, 5.0, 0.75, frameMat, { colH: postColH });
      addBox(x + openW / 2 + 0.20, by - 2.0, z, 0.40, 5.0, 0.75, frameMat, { colH: postColH });
      addBox(x, by + 2.8, z, openW + 0.80, 0.40, 0.78, frameMat, { solid: false });
      colliders.push({
        minX: x - openW / 2 - 0.1, maxX: x + openW / 2 + 0.1, minY: by + 0.45, maxY: windowMaxY,
        minZ: z - 0.44, maxZ: z + 0.44, active: true, playerOnly: true
      });
    } else {
      addBox(x, by - 2.0, z, 0.68, 2.85, openW, frameMat);
      addBox(x, by - 2.0, z - openW / 2 - 0.20, 0.75, 5.0, 0.40, frameMat, { colH: postColH });
      addBox(x, by - 2.0, z + openW / 2 + 0.20, 0.75, 5.0, 0.40, frameMat, { colH: postColH });
      addBox(x, by + 2.8, z, 0.78, 0.40, openW + 0.80, frameMat, { solid: false });
      colliders.push({
        minX: x - 0.44, maxX: x + 0.44, minY: by + 0.45, maxY: windowMaxY,
        minZ: z - openW / 2 - 0.1, maxZ: z + openW / 2 + 0.1, active: true, playerOnly: true
      });
    }

    const plankMeshes = [];
    for (let i = 0; i < 5; i++) {
      const py = by + 1.05 + i * 0.34;
      const pw = isZWall ? openW + 0.18 : 0.13;
      const pd = isZWall ? 0.13 : openW + 0.18;
      const pm = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.22, pd), plankMat);
      pm.position.set(x, py, z);
      pm.rotation.z = isZWall ? ((i % 2 === 0 ? 1 : -1) * 0.045) : 0;
      pm.rotation.x = !isZWall ? ((i % 2 === 0 ? 1 : -1) * 0.045) : 0;
      grp.add(pm);
      plankMeshes.push(pm);
    }

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.14, 0.40), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    lamp.position.set(x + (isZWall ? 0 : inwardSign * 0.45), by + 2.74, z + (isZWall ? inwardSign * 0.45 : 0));
    grp.add(lamp);
    scene.add(grp);

    const ox = isZWall ? x : x - inwardSign * 1.45, oz = isZWall ? z - inwardSign * 1.45 : z;
    const sx = isZWall ? x : x - inwardSign * 5.6,  sz = isZWall ? z - inwardSign * 5.6 : z;
    const ix = isZWall ? x : x + inwardSign * 1.85, iz = isZWall ? z + inwardSign * 1.85 : z;

    barricadeObjects.set(id, {
      def: {
        id, x, y: by, z, axis, inwardSign, zone, entryNodeId,
        outerPos: { x: ox, y: heightFn(ox, oz), z: oz },
        spawnPos: { x: sx, y: heightFn(sx, sz), z: sz },
        innerPos: { x: ix, y: heightFn(ix, iz), z: iz }
      },
      plankMeshes,
      setPlanks(count) {
        const c = Math.max(0, Math.min(5, Math.round(count)));
        plankMeshes.forEach((m, idx) => { m.visible = idx < c; });
      }
    });
  }

  // Stations détaillées + hitbox exacte (zéro bloc invisible dessous/dessus)
  function addStation(stInput) {
    const onTerrain = stInput.y === "terrain";
    const sy = onTerrain ? heightFn(stInput.x, stInput.z) : stInput.y;
    const st = { ...stInput, y: Math.round(sy * 100) / 100 };
    stations.push(st);

    const g = new THREE.Group();
    g.position.set(st.x, st.y, st.z);
    const colHex = parseInt(st.color.replace("#", ""), 16);
    const isBox = st.type === "box";
    const isPap = st.type === "pap";
    const isAmmo = st.type === "ammo";

    if (onTerrain) {
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(isBox ? 2.45 : 1.5, 1.3, 1.3),
        darkMetalMat
      );
      plinth.position.y = -0.64;
      g.add(plinth);
    } else {
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(isBox ? 2.35 : 1.4, 0.10, 1.2),
        darkMetalMat
      );
      pad.position.y = 0.05;
      g.add(pad);
    }

    const accentMat = new THREE.MeshBasicMaterial({ color: colHex });
    let colH = 2.35;

    if (isBox) {
      colH = 1.15;
      const chest = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.88, 1.05), darkWoodMat);
      chest.position.y = 0.44;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.16, 1.12), plankMat);
      lid.position.y = 0.94;
      const glowSeam = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.07, 1.09), accentMat);
      glowSeam.position.y = 0.84;
      [-0.7, 0.7].forEach((cx) => {
        const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 1.14), accentMat);
        clasp.position.set(cx, 0.80, 0);
        g.add(clasp);
      });
      g.add(chest, lid, glowSeam);
    } else if (isPap) {
      colH = 2.55;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.25, 1.15), darkMetalMat);
      base.position.y = 1.12;
      const forge = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.78, 1.22), new THREE.MeshBasicMaterial({ color: 0x3b0764 }));
      forge.position.y = 1.32;
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), accentMat);
      core.position.set(0, 1.32, 0.45);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 1.22), accentMat);
      crown.position.y = 2.32;
      g.add(base, forge, core, crown);
      animatedProps.push((dt) => { core.rotation.y += dt * 2.5; core.rotation.x += dt * 1.4; });
    } else if (isAmmo) {
      colH = 1.25;
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.95, 1.0), new THREE.MeshLambertMaterial({ color: 0x365314 }));
      crate.position.y = 0.48;
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.18, 1.05), accentMat);
      band.position.y = 0.88;
      g.add(crate, band);
    } else {
      colH = 2.40;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.15, 1.02), darkMetalMat);
      body.position.y = 1.08;
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.96, 1.08), accentMat);
      screen.position.y = 1.48;
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 1.06), new THREE.MeshLambertMaterial({ color: 0x0f172a }));
      slot.position.y = 0.56;
      const topCap = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.22, 1.12), accentMat);
      topCap.position.y = 2.22;
      g.add(body, screen, slot, topCap);
    }

    if (isBox || isPap) {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.42, 26, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.y = 13;
      g.add(beam);
    }

    const sp = makeSignSprite(`${st.icon} ${st.name} (${st.cost})`, st.color);
    sp.position.y = (isBox || isAmmo) ? 2.05 : 3.05;
    g.add(sp);
    scene.add(g);

    const hw = isBox ? 1.12 : (isPap ? 0.88 : 0.66);
    const hd = 0.56;
    colliders.push({
      minX: st.x - hw, maxX: st.x + hw,
      minY: onTerrain ? st.y - 0.5 : st.y,
      maxY: st.y + colH,
      minZ: st.z - hd, maxZ: st.z + hd,
      active: true
    });
  }

  function addLamp(x, hAboveGround, z, col = 0xffe4b5, intensity = 32, dist = 42, withPole = true) {
    const gy = heightFn(x, z);
    const pt = new THREE.PointLight(col, intensity, dist, 1.35);
    pt.position.set(x, gy + hAboveGround, z);
    scene.add(pt);
    if (withPole) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, hAboveGround + 0.8, 6), darkMetalMat);
      pole.position.set(x, gy + hAboveGround / 2 - 0.4, z);
      scene.add(pole);
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.25, 8), darkMetalMat);
      hood.position.set(x, gy + hAboveGround + 0.18, z);
      scene.add(hood);
    }
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshBasicMaterial({ color: col }));
    bulb.position.set(x, gy + hAboveGround, z);
    scene.add(bulb);
  }

  function addPineTree(x, z, scale = 1.0, snowy = true, solid = false) {
    const gy = heightFn(x, z);
    if (solid) {
      addBox(x, gy - 0.4, z, 0.55 * scale, 3.0 * scale, 0.55 * scale, trunkMat);
    } else {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.34 * scale, 3.0 * scale, 6), trunkMat);
      tr.position.set(x, gy + 1.1 * scale, z); scene.add(tr);
    }
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.1 * scale, 3.7 * scale, 7), leafDark);
    c1.position.set(x, gy + 3.4 * scale, z); scene.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.5 * scale, 3.0 * scale, 7), leafMid);
    c2.position.set(x, gy + 5.3 * scale, z); scene.add(c2);
    if (snowy) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.96 * scale, 1.65 * scale, 7), leafSnow);
      cap.position.set(x, gy + 6.6 * scale, z); scene.add(cap);
    }
  }

  function addBoulder(x, z, r = 1.1, snowy = true, solid = false) {
    const gy = heightFn(x, z);
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
    b.position.set(x, gy + r * 0.42, z);
    b.rotation.set(x * 0.7, z * 0.5, 0.2);
    b.scale.set(1.2, 0.85, 1.1);
    scene.add(b);
    if (snowy) {
      const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.65, 0), leafSnow);
      cap.position.set(x, gy + r * 0.88, z);
      scene.add(cap);
    }
    if (solid) {
      colliders.push({ minX: x - r, maxX: x + r, minY: gy - 0.5, maxY: gy + r * 1.2, minZ: z - r, maxZ: z + r, active: true });
    }
  }

  function addTrailPost(x, z, label = null) {
    const gy = heightFn(x, z);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.55, 0.18), trunkMat);
    post.position.set(x, gy + 0.65, z); scene.add(post);
    const wBand = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.20), whiteMat);
    wBand.position.set(x, gy + 1.18, z); scene.add(wBand);
    const rBand = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.20), redPaintMat);
    rBand.position.set(x, gy + 1.02, z); scene.add(rBand);
    if (label) {
      const sp = makeSignSprite(label, "#ef4444", "rgba(24,14,14,0.88)", 2.3);
      sp.position.set(x, gy + 1.85, z); scene.add(sp);
    }
  }

  function addBus(x, z, bodyColor) {
    const gy = heightFn(x, z);
    const g = new THREE.Group();
    const bm = new THREE.MeshLambertMaterial({ color: bodyColor });
    const wMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.25, 7.2), bm);
    body.position.y = 1.52;
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.72, 6.2), windowCyanMat);
    winBand.position.y = 1.92;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.22, 7.22), whiteMat);
    stripe.position.y = 1.12;
    const ac1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.26, 1.5), darkMetalMat);
    ac1.position.set(0, 2.75, -1.5);
    const ac2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.26, 1.5), darkMetalMat);
    ac2.position.set(0, 2.75, 1.6);
    [-0.85, 0.85].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), windowGlowMat);
      hl.position.set(lx, 0.95, -3.62); g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), brightRedMat);
      tl.position.set(lx, 0.95, 3.62); g.add(tl);
    });
    g.add(body, winBand, stripe, ac1, ac2);
    [[-1.2, 2.2], [1.2, 2.2], [-1.2, -2.2], [1.2, -2.2]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.30, 10), wMat);
      w.rotation.z = Math.PI / 2; w.position.set(wx, 0.45, wz); g.add(w);
    });
    g.position.set(x, gy - 0.08, z);
    scene.add(g);
    worldMeshes.push(body);
    colliders.push({
      minX: x - 1.32, maxX: x + 1.32,
      minY: gy - 0.5, maxY: gy + 2.85,
      minZ: z - 3.68, maxZ: z + 3.68,
      active: true
    });
  }

  // =========================================================================
  // MAP 1 : 🏔️ AMATEURS DE D+ — MONTAGNE NOIRE (VRAI MASSIF ALPIN SCULPTÉ)
  // =========================================================================
  if (safeId === "nore") {
    const chaletWoodMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#7c4a21", "#4b2b11", 2) });
    const slateRoofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

    // Torrent animé de l'Arnette + écume
    const waterMat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.64 });
    const stream = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 21.5), waterMat);
    stream.rotation.x = -Math.PI / 2;
    stream.position.set(14.0, -1.78, -12.0);
    scene.add(stream);

    const foamBars = [];
    for (let i = 0; i < 6; i++) {
      const fb = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 0.35),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55 })
      );
      fb.rotation.x = -Math.PI / 2;
      fb.position.set(14.0 + (i % 2 === 0 ? -0.9 : 0.9), -1.74, -20.0 + i * 3.4);
      scene.add(fb);
      foamBars.push(fb);
    }
    let waterT = 0;
    animatedProps.push((dt) => {
      waterT += dt * 3.0;
      waterMat.opacity = 0.56 + Math.sin(waterT) * 0.08;
      foamBars.forEach((fb) => {
        fb.position.z += dt * 2.4;
        if (fb.position.z > -2.5) fb.position.z = -21.5;
      });
    });

    // Enceinte alpine hermétique (X: -32..32, Z: -26..24)
    addSlopedFenceZ(24, -32, -23.5, trunkMat, chaletWoodMat);
    addSlopedFenceZ(24, -20.5, -5.5, trunkMat, chaletWoodMat);
    addSlopedFenceZ(24, -2.5, 16.5, trunkMat, chaletWoodMat);
    addSlopedFenceZ(24, 19.5, 32, trunkMat, chaletWoodMat);
    addSlopedFenceZ(-26, -32, 12.5, trunkMat, chaletWoodMat);
    addSlopedFenceZ(-26, 15.5, 32, trunkMat, chaletWoodMat);
    addSlopedFenceX(-32, -26, -11.5, trunkMat, chaletWoodMat);
    addSlopedFenceX(-32, -8.5, 24, trunkMat, chaletWoodMat);
    addSlopedFenceX(32, -26, 12.5, trunkMat, chaletWoodMat);
    addSlopedFenceX(32, 15.5, 24, trunkMat, chaletWoodMat);

    // Séparations organiques entre les 4 secteurs
    addSlopedFenceZ(4, -32, -17.2, trunkMat, chaletWoodMat);
    addSlopedFenceZ(4, -10.8, 0, trunkMat, chaletWoodMat);
    addRockRidgeZ(4, 0, 6, rockMat, true);
    addSlopedFenceZ(4, 6, 10.8, trunkMat, chaletWoodMat);
    addSlopedFenceZ(4, 17.2, 32, trunkMat, chaletWoodMat);
    addSlopedFenceX(6, 4, 10.8, trunkMat, chaletWoodMat);
    addSlopedFenceX(6, 17.2, 24, trunkMat, chaletWoodMat);
    addRockRidgeX(0, -26, 4, rockMat, true);

    // 3 Obstacles naturels
    addNaturalDoor({ id: "door_w", name: "Troncs — Croix de Prat",  cost: 750,  x: -14.0, z: 4.0,  w: 6.4, d: 1.4, zone: "croix", style: "logs" });
    addNaturalDoor({ id: "door_e", name: "Barrière — Combe Mazamet",cost: 1000, x: 6.0,   z: 14.0, w: 1.4, d: 6.4, zone: "combe", style: "onf" });
    addNaturalDoor({ id: "door_n", name: "Éboulement — Pic de Nore",cost: 1500, x: 14.0,  z: 4.0,  w: 6.4, d: 1.4, zone: "nore",  style: "rocks" });

    // 6 Barricades
    addBarricade("bar_1", -22, 24,  "z", -1, "start", "n_s_sw",   stoneWallMat);
    addBarricade("bar_2", -4,  24,  "z", -1, "start", "n_s_se",   stoneWallMat);
    addBarricade("bar_3", -32, -10, "x", 1,  "croix", "n_c_bar",  stoneWallMat);
    addBarricade("bar_4", 32,  14,  "x", -1, "combe", "n_p_bar1", stoneWallMat);
    addBarricade("bar_5", 18,  24,  "z", -1, "combe", "n_p_bar2", stoneWallMat);
    addBarricade("bar_6", 14,  -26, "z", 1,  "nore",  "n_n_bar",  stoneWallMat);

    // --- SECTEUR START : 🦌 CHALET "LA GACHAL" ENRICHI ---
    const gY = 0.65;
    addBox(-15.0, gY - 2.0, 12.0, 10.6, 2.02, 8.6, stoneWallMat, { isStep: true });
    addBox(-18.4, gY, 16, 3.2, 3.5, 0.45, chaletWoodMat);
    addBox(-11.6, gY, 16, 3.2, 3.5, 0.45, chaletWoodMat);
    addBox(-15.0, gY + 2.75, 16, 3.6, 0.75, 0.45, chaletWoodMat);
    addBox(-15.0, gY, 8, 10.0, 3.5, 0.45, chaletWoodMat);
    addBox(-20.0, gY, 12, 0.45, 3.5, 8.0, chaletWoodMat);
    addBox(-10.0, gY, 9.1, 0.45, 3.5, 2.2, chaletWoodMat);
    addBox(-10.0, gY, 14.9, 0.45, 3.5, 2.2, chaletWoodMat);
    addBox(-10.0, gY + 2.75, 12, 0.45, 0.75, 3.6, chaletWoodMat);

    // Cheminée pierre + foyer rougeoyant + conduit + fumée animée
    addBox(-19.1, gY, 10.2, 1.3, 3.4, 1.6, stoneWallMat);
    addBox(-18.4, gY + 0.4, 10.2, 0.16, 0.9, 0.85, new THREE.MeshBasicMaterial({ color: 0xf97316 }), { solid: false, raycast: false });
    addBox(-19.1, gY + 3.4, 10.2, 0.85, 5.2, 0.85, stoneWallMat, { solid: false, raycast: false });
    const smokePuffs = [];
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.42, 0),
        new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.32 })
      );
      sp.position.set(-19.1, gY + 8.9 + i * 1.1, 10.2);
      scene.add(sp);
      smokePuffs.push({ m: sp, phase: i * 0.25 });
    }
    animatedProps.push((dt) => {
      smokePuffs.forEach((p) => {
        p.phase = (p.phase + dt * 0.28) % 1;
        p.m.position.y = gY + 8.8 + p.phase * 4.5;
        p.m.position.x = -19.1 + Math.sin(p.phase * 5) * 0.45;
        p.m.scale.setScalar(0.7 + p.phase * 1.1);
        p.m.material.opacity = 0.35 * (1 - p.phase);
      });
    });

    // Fenêtres à croisillons + pile de bois
    [[-18.4, 16.25, true], [-11.6, 16.25, true], [-9.74, 14.9, false]].forEach(([wx, wz, isZ]) => {
      addBox(wx, gY + 1.4, wz, isZ ? 1.2 : 0.08, 1.05, isZ ? 0.08 : 1.2, windowGlowMat, { solid: false, raycast: false });
      addBox(wx, gY + 1.88, wz, isZ ? 1.24 : 0.11, 0.08, isZ ? 0.11 : 1.24, darkWoodMat, { solid: false, raycast: false });
      addBox(wx, gY + 1.4, wz, isZ ? 0.08 : 0.11, 1.08, isZ ? 0.11 : 0.08, darkWoodMat, { solid: false, raycast: false });
    });
    addBox(-14.5, gY, 7.35, 2.8, 0.85, 0.72, trunkMat, { solid: false, raycast: false });

    // Balcon panoramique (bY = 4.25) + poteaux d'angle + palier escalier Ouest
    const bY = gY + 3.6;
    addBox(-14.8, bY - 0.35, 12.2, 11.2, 0.35, 9.6, chaletWoodMat);
    addBox(-22.0, bY - 0.35, 8.8, 3.2, 0.35, 2.8, chaletWoodMat);
    [[-23.3, 7.6], [-23.3, 10.0], [-9.4, 7.6], [-9.4, 16.8]].forEach(([px, pz]) => {
      addBox(px, gY - 0.4, pz, 0.28, bY - gY + 0.05, 0.28, trunkMat, { solid: false, raycast: false });
    });
    addBox(-20.3, bY, 13.6, 0.20, 0.90, 6.8, plankMat);
    addBox(-16.1, bY, 7.5, 14.0, 0.90, 0.20, plankMat);
    addBox(-23.5, bY, 8.8, 0.20, 0.90, 2.7, plankMat);
    addBox(-17.0, bY, 16.9, 6.6, 0.90, 0.20, plankMat);

    // Étage supérieur décalé au Nord (couloir Sud large et dégagé devant la Boîte)
    const rY = bY + 3.0;
    addBox(-15.2, bY, 11.2, 4.8, 2.70, 4.2, chaletWoodMat);
    addBox(-15.2, rY - 0.30, 11.2, 5.4, 0.30, 4.8, slateRoofMat);
    addBox(-15.2, rY, 11.2, 5.2, 0.08, 4.6, leafSnow, { solid: false, raycast: false });
    addBox(-15.2, rY, 8.9, 5.2, 0.65, 0.20, plankMat);
    const gachalSign = makeSignSprite("🦌 LA GACHAL • REFUGE AD+", "#38bdf8", "rgba(10,20,38,0.94)", 4.2);
    gachalSign.position.set(-15.2, rY + 1.5, 13.9); scene.add(gachalSign);

    // Feu de camp devant La Gachal (solide bas, contourné par les navNodes)
    const cfY = heightFn(-1.5, 14.6);
    const fireLight = new THREE.PointLight(0xf97316, 30, 24, 1.45);
    fireLight.position.set(-1.5, cfY + 1.4, 14.6); scene.add(fireLight);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.05, 6), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    flame.position.set(-1.5, cfY + 0.58, 14.6); scene.add(flame);
    const flameIn = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.65, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    flameIn.position.set(-1.5, cfY + 0.42, 14.6); scene.add(flameIn);
    const fireRing = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.35, 10), darkRockMat);
    fireRing.position.set(-1.5, cfY + 0.14, 14.6); scene.add(fireRing);
    colliders.push({ minX: -2.4, maxX: -0.6, minY: cfY - 0.5, maxY: cfY + 0.9, minZ: 13.7, maxZ: 15.5, active: true });
    let fireT = 0;
    animatedProps.push((dt) => {
      fireT += dt * 9.5;
      flame.scale.set(1 + Math.sin(fireT) * 0.12, 0.95 + Math.cos(fireT * 1.3) * 0.20, 1);
      flameIn.scale.set(1 + Math.cos(fireT * 1.4) * 0.15, 0.9 + Math.sin(fireT * 1.8) * 0.22, 1);
      fireLight.intensity = 28 + Math.sin(fireT * 1.7) * 6;
    });

    // Balises GR alpines
    addTrailPost(-10.8, 5.4, "↗ CROIX DE PRAT");
    addTrailPost(8.2, 11.4, "→ COMBE MAZAMET");
    addTrailPost(10.8, 2.2, "↗ PASSERELLE & NORE");

    // --- SECTEUR CROIX : ✝️ CROIX DE PRAT + CAIRNS + TABLE D'ORIENTATION ---
    const croixBaseY = heightFn(-16.0, -19.5);
    addBox(-16.0, croixBaseY - 1.5, -19.5, 2.4, 2.1, 2.4, stoneWallMat);
    addBox(-16.0, croixBaseY + 0.5, -19.5, 0.55, 8.6, 0.55, galvaSteelMat);
    addBox(-16.0, croixBaseY + 5.7, -19.5, 4.6, 0.50, 0.50, galvaSteelMat);
    const croixRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.18, 10, 26), brightRedMat);
    croixRing.position.set(-16.0, croixBaseY + 5.95, -19.5); scene.add(croixRing);
    const croixGlow = new THREE.PointLight(0xef4444, 26, 22, 1.4);
    croixGlow.position.set(-16.0, croixBaseY + 5.95, -18.0); scene.add(croixGlow);
    const croixSign = makeSignSprite("✝️ CROIX DE PRAT", "#ef4444", "rgba(32,10,16,0.92)", 3.7);
    croixSign.position.set(-16.0, croixBaseY + 10.0, -19.5); scene.add(croixSign);

    const tabY = heightFn(-10.5, -12.8);
    addBox(-10.5, tabY - 0.5, -12.8, 1.3, 1.55, 1.3, stoneWallMat);
    addBox(-10.5, tabY + 1.05, -12.8, 1.5, 0.14, 1.5, galvaSteelMat, { solid: false, raycast: false });
    [[-21.0, -6.5], [-21.5, -14.5]].forEach(([cx, cz]) => {
      const cy = heightFn(cx, cz);
      [0.45, 0.32, 0.22].forEach((r, idx) => {
        const st = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), idx % 2 === 0 ? rockMat : darkRockMat);
        st.position.set(cx, cy + 0.28 + idx * 0.44, cz); scene.add(st);
      });
    });

    // --- SECTEUR COMBE : ABRI BOIS ONF ---
    const abriY = heightFn(22.5, 18.5);
    addBox(22.5, abriY - 0.5, 18.5, 3.6, 1.25, 1.6, trunkMat);
    addBox(22.5, abriY + 1.6, 18.5, 4.0, 0.22, 2.2, slateRoofMat, { solid: false, raycast: false });

    // --- SECTEUR NORE : 🌉 PASSERELLE + ESCALIERS D'ACCÈS + PIC DE NORE ---
    const passY = 4.95;
    addBox(5.6, -2.5, -13.0, 4.0, passY + 2.5, 4.4, stoneWallMat, { isStep: true });
    addBox(22.4, -2.5, -13.0, 4.0, passY + 2.5, 4.4, stoneWallMat, { isStep: true });
    buildPasserelleMazamet({ x1: 7.6, x2: 20.4, y: passY, z: -13.0, width: 3.4 });

    // Tour Relais rouge & blanche (solide, décalée NE du deck) + radar rotatif
    const towerX = 28.6, towerZ = -21.0;
    const towerY = heightFn(towerX, towerZ);
    for (let s = 0; s < 6; s++) {
      const colMat = s % 2 === 0 ? redPaintMat : whiteMat;
      const rBot = 1.45 - s * 0.18;
      const rTop = 1.45 - (s + 1) * 0.18;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.25, rTop), rBot, 3.8, 8), colMat);
      seg.position.set(towerX, towerY - 0.5 + s * 3.8 + 1.9, towerZ);
      scene.add(seg);
      worldMeshes.push(seg);
    }
    colliders.push({ minX: towerX - 1.35, maxX: towerX + 1.35, minY: towerY - 1, maxY: towerY + 23, minZ: towerZ - 1.35, maxZ: towerZ + 1.35, active: true });

    const radarDish = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 0.22), galvaSteelMat);
    radarDish.position.set(towerX, towerY + 12.5, towerZ);
    scene.add(radarDish);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff0033 }));
    beacon.position.set(towerX, towerY + 22.8, towerZ); scene.add(beacon);
    let beaconT = 0;
    animatedProps.push((dt) => {
      beaconT += dt * 4.5;
      beacon.visible = Math.sin(beaconT) > -0.2;
      radarDish.rotation.y += dt * 0.9;
    });

    // Plateforme d'observation du Pic de Nore
    const picY = heightFn(26.2, -18.0);
    const deckY = picY + 3.1;
    addBox(26.2, deckY - 0.30, -18.0, 4.6, 0.30, 4.6, darkMetalMat);
    [[24.1, -20.1], [28.3, -20.1], [24.1, -15.9], [28.3, -15.9]].forEach(([px, pz]) => {
      addBox(px, picY - 1.2, pz, 0.26, deckY - picY + 0.95, 0.26, darkMetalMat, { solid: false, raycast: false });
    });
    addBox(26.2, deckY, -20.2, 4.4, 0.80, 0.18, galvaSteelMat);
    addBox(24.0, deckY, -18.0, 0.18, 0.80, 4.4, galvaSteelMat);
    const picSign = makeSignSprite("📡 PIC DE NORE • 1211m", "#ef4444", "rgba(35,8,12,0.92)", 4.0);
    picSign.position.set(26.2, deckY + 3.2, -18.0); scene.add(picSign);

    // Rochers & sapins alpins
    [[-27, 17, 1.2], [-27, 7, 1.0], [11, 20, 1.1], [28, 19, 1.3], [-4, -18, 1.4], [-28, -22, 1.3], [29, -3, 1.2]].forEach(([bx, bz, br]) => {
      addBoulder(bx, bz, br, true, false);
    });
    [
      [-38, 18, 1.5], [-40, 2, 1.6], [-39, -16, 1.7], [-34, -29, 1.4], [-24, -35, 1.6],
      [-6, -36, 1.8], [14, -36, 1.5], [36, -32, 1.7], [40, -10, 1.6], [40, 14, 1.5],
      [35, 28, 1.4], [26, 33, 1.6], [4, 34, 1.5], [-18, 34, 1.6], [-36, 28, 1.5]
    ].forEach(([tx, tz, sc]) => addPineTree(tx, tz, sc, true, false));

    // --- GRAPHE DE NAVIGATION SANS TRAVERSÉE DE MUR (MONTAGNE NOIRE) ---
    pushNode("n_s_center", -6.0, "terrain", 18.0, "start");
    pushNode("n_s_sw", -22.0, "terrain", 21.0, "start", ["n_s_center"]);
    pushNode("n_s_se", -4.0, "terrain", 21.0, "start", ["n_s_center", "n_s_sw"]);
    pushNode("n_s_w", -26.5, "terrain", 14.0, "start", ["n_s_sw"]);
    pushNode("n_s_nw", -24.5, "terrain", 6.2, "start", ["n_s_w"]);
    pushNode("n_s_wgate", -14.0, "terrain", 6.2, "start", ["n_s_nw"]);
    pushNode("n_s_ne", -7.0, "terrain", 6.4, "start", ["n_s_wgate"]);
    pushNode("n_s_se_mid", -1.5, "terrain", 18.0, "start", ["n_s_center", "n_s_se"]);
    pushNode("n_s_egate", 3.4, "terrain", 14.0, "start", ["n_s_se_mid", "n_s_ne"]);

    // Intérieur & abords La Gachal (contournement strict des murs et du feu de camp)
    pushNode("n_gach_in", -15.0, gY, 12.0, "start", [], { onTerrain: false });
    pushNode("n_gach_ds", -15.0, "terrain", 17.5, "start", ["n_gach_in", "n_s_sw", "n_s_center"]);
    pushNode("n_gach_de", -7.5, "terrain", 12.0, "start", ["n_gach_in", "n_s_center", "n_s_ne"]);

    // Balcon & Toit La Gachal
    pushNode("n_gach_bnw", -19.0, bY, 8.8, "start", [], { onTerrain: false });
    pushNode("n_gach_bsw", -19.0, bY, 14.3, "start", ["n_gach_bnw"], { onTerrain: false });
    pushNode("n_gach_bse", -10.8, bY, 14.3, "start", ["n_gach_bsw"], { onTerrain: false });
    pushNode("n_gach_bne", -10.8, bY, 11.2, "start", ["n_gach_bse"], { onTerrain: false });
    pushNode("n_gach_roof", -15.2, rY, 11.2, "start", [], { onTerrain: false });
    addStairsWithNav("st_gach", "start", -22.0, 16.6, "terrain", bY, 0, -1, 2.6, 6.4, chaletWoodMat, ["n_s_sw", "n_s_w"], ["n_gach_bnw"], plankMat);
    addLadderWithNav("lad_gach", "start", -12.72, 11.2, bY, rY, 1, 0, -13.8, 11.2, ["n_gach_bne", "n_gach_bse"], ["n_gach_roof"]);

    // Croix de Prat
    pushNode("n_c_gate", -14.0, "terrain", 1.5, "croix");
    pushNode("n_c_sw", -24.5, "terrain", -2.0, "croix", ["n_c_gate"]);
    pushNode("n_c_bar", -29.0, "terrain", -10.0, "croix", ["n_c_sw"]);
    pushNode("n_c_mid", -15.5, "terrain", -7.5, "croix", ["n_c_gate", "n_c_sw"]);
    pushNode("n_c_top", -16.0, "terrain", -15.5, "croix", ["n_c_mid", "n_c_bar"]);
    pushNode("n_c_nw", -26.0, "terrain", -19.5, "croix", ["n_c_bar", "n_c_top"]);
    pushNode("n_c_ne", -10.0, "terrain", -19.5, "croix", ["n_c_top"]);

    // Combe de Mazamet
    pushNode("n_p_gate", 8.8, "terrain", 14.0, "combe");
    pushNode("n_p_mid", 18.0, "terrain", 14.0, "combe", ["n_p_gate"]);
    pushNode("n_p_bar1", 29.0, "terrain", 14.0, "combe", ["n_p_mid"]);
    pushNode("n_p_bar2", 18.0, "terrain", 21.0, "combe", ["n_p_mid", "n_p_bar1"]);
    pushNode("n_p_ngate", 14.0, "terrain", 6.2, "combe", ["n_p_mid"]);
    pushNode("n_p_ridge", 25.5, "terrain", 10.0, "combe", ["n_p_mid", "n_p_bar1", "n_p_ngate"]);

    // Gorge, Passerelle (via escaliers en pierre) & Pic de Nore
    pushNode("n_n_gate", 14.0, "terrain", 1.5, "nore");
    pushNode("n_n_gorge_s", 14.0, "terrain", -5.5, "nore", ["n_n_gate"]);
    pushNode("n_n_gorge_m", 14.0, "terrain", -14.0, "nore", ["n_n_gorge_s"]);
    pushNode("n_n_bar", 14.0, "terrain", -23.0, "nore", ["n_n_gorge_m"]);

    pushNode("n_n_haut_s", 5.2, "terrain", -4.8, "nore", ["n_n_gate", "n_n_gorge_s"]);
    pushNode("n_n_haut", 5.2, passY, -13.0, "nore", [], { onTerrain: false });
    pushNode("n_n_pass_mid", 14.0, passY, -13.0, "nore", ["n_n_haut"], { onTerrain: false });
    pushNode("n_n_pic_w", 22.6, passY, -13.0, "nore", ["n_n_pass_mid"], { onTerrain: false });
    pushNode("n_n_pic_s", 22.6, "terrain", -4.8, "nore", ["n_n_gate", "n_n_gorge_s"]);

    addStairsWithNav("st_pass_w", "nore", 5.2, -6.0, "terrain", passY, 0, -1, 3.0, 4.8, stoneWallMat, ["n_n_haut_s"], ["n_n_haut"], galvaSteelMat);
    addStairsWithNav("st_pass_e", "nore", 22.6, -6.0, "terrain", passY, 0, -1, 3.0, 4.8, stoneWallMat, ["n_n_pic_s"], ["n_n_pic_w"], galvaSteelMat);

    pushNode("n_n_pic_top", 25.8, "terrain", -14.0, "nore", ["n_n_pic_w", "n_n_bar"]);
    pushNode("n_n_deck", 26.2, deckY, -17.6, "nore", [], { onTerrain: false });
    addLadderWithNav("lad_n_tower", "nore", 26.2, -15.62, "terrain", deckY, 0, 1, 26.2, -17.6, ["n_n_pic_top"], ["n_n_deck"]);

    linkNodes("n_s_wgate", "n_c_gate", { doorReq: "door_w" });
    linkNodes("n_s_egate", "n_p_gate", { doorReq: "door_e" });
    linkNodes("n_p_ngate", "n_n_gate", { doorReq: "door_n" });

    addLamp(-6.0, 5.4, 18.0, 0xffe4b5, 34, 42);
    addLamp(-15.5, 5.5, -14.0, 0xfef08a, 34, 42);
    addLamp(20.0, 5.4, 13.0, 0xbae6fd, 32, 40);
    addLamp(14.0, 9.0, -13.0, 0x7dd3fc, 40, 46, false);

    // 8 Stations placées proprement
    addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -15.0, y: gY,        z: 9.0,   color: "#38bdf8", icon: "💙" });
    addStation({ id: "box",     type: "box",                   name: "Boîte Mystère",       cost: 950,  x: -15.2, y: bY,        z: 16.0,  color: "#facc15", icon: "🎁" });
    addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: 4.5,   y: "terrain", z: 8.5,   color: "#f59e0b", icon: "📦" });
    addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -10.5, y: "terrain", z: -21.5, color: "#22c55e", icon: "⚡" });
    addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -27.5, y: "terrain", z: -2.5,  color: "#10b981", icon: "🔄" });
    addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 26.8,  y: "terrain", z: 9.5,   color: "#f97316", icon: "🔥" });
    addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: 2.2,   y: "terrain", z: -13.0, color: "#ef4444", icon: "❤️" });
    addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 29.0,  y: "terrain", z: -11.5, color: "#c084fc", icon: "✨" });

    return {
      mapCfg,
      getTerrainHeight: heightFn,
      mapBounds: { minX: -31.2, maxX: 31.2, minZ: -25.2, maxZ: 23.2 },
      playerSpawns: getMapSpawns("nore"),
      colliders, worldMeshes, doorObjects, barricadeObjects, stations, ladders, navNodes, animatedProps
    };
  }

  // =========================================================================
  // MAP 2 : 🏙️ NÉO-GARE & COLLINE CYBERPUNK (MÉTROPOLE EN DÉNIVELÉ)
  // =========================================================================
  const concreteMat = new THREE.MeshLambertMaterial({ map: makeCyberPanelTex("#475569", "#243040", "#38bdf8", 4, 2) });
  const stationWallMat = new THREE.MeshLambertMaterial({ map: makeCyberPanelTex("#5b6b80", "#2d3a4b", "#00d4ff", 4, 2) });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const heliMat = new THREE.MeshLambertMaterial({ map: makeHelipadTex() });

  // Bassin lumineux + onde animée dans la Plaza du Métro
  const puddleMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.28 });
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(5.4, 24), puddleMat);
  puddle.rotation.x = -Math.PI / 2; puddle.position.set(0, -1.06, 18.2);
  scene.add(puddle);
  const ripple = new THREE.Mesh(
    new THREE.RingGeometry(1.0, 1.25, 24),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  ripple.rotation.x = -Math.PI / 2; ripple.position.set(0, -1.04, 18.2);
  scene.add(ripple);
  let ripT = 0;
  animatedProps.push((dt) => {
    ripT = (ripT + dt * 0.55) % 1;
    ripple.scale.setScalar(0.6 + ripT * 3.8);
    ripple.material.opacity = 0.48 * (1 - ripT);
  });

  // Bornes néon autour de la Plaza
  [[-6.2, 18.2], [6.2, 18.2], [-4.5, 22.0], [4.5, 22.0]].forEach(([bx, bz]) => {
    const by = heightFn(bx, bz);
    addBox(bx, by - 0.2, bz, 0.32, 0.95, 0.32, darkMetalMat, { solid: false, raycast: false });
    addBox(bx, by + 0.72, bz, 0.34, 0.16, 0.34, neonCyanMat, { solid: false, raycast: false });
  });

  // Périmètre urbain hermétique (X: -26..26, Z: -32..26)
  addSlopedFenceZ(26, -26, -17.5, darkMetalMat, lightMetalMat);
  addSlopedFenceZ(26, -14.5, 14.5, darkMetalMat, lightMetalMat);
  addSlopedFenceZ(26, 17.5, 26, darkMetalMat, lightMetalMat);
  addBox(0, -2, -32, 52, 14.0, 0.9, stationWallMat, { colH: 45 });
  addSlopedFenceX(-26, 8, 26, darkMetalMat, lightMetalMat);
  addBox(-26, -2, 3.75, 0.8, 12.5, 8.5, stationWallMat, { colH: 45 });
  addBox(-26, -2, -7.75, 0.8, 12.5, 8.5, stationWallMat, { colH: 45 });
  addBox(-26, 5.05, -2.0, 0.8, 5.6, 3.4, stationWallMat, { colH: 38 });
  addBox(26, 5.05, -2.0, 0.8, 5.6, 3.4, stationWallMat, { colH: 38 });
  addSlopedFenceX(-26, -20.5, -12, darkMetalMat, lightMetalMat);
  addSlopedFenceX(-26, -32, -23.5, darkMetalMat, lightMetalMat);
  addSlopedFenceX(26, 8, 26, darkMetalMat, lightMetalMat);
  addBox(26, -2, 3.75, 0.8, 12.5, 8.5, stationWallMat, { colH: 45 });
  addBox(26, -2, -7.75, 0.8, 12.5, 8.5, stationWallMat, { colH: 45 });
  addSlopedFenceX(26, -20.5, -12, darkMetalMat, lightMetalMat);
  addSlopedFenceX(26, -32, -23.5, darkMetalMat, lightMetalMat);

  // Séparations internes blindées
  addBox(-14.7, -2, 8, 22.6, 12.5, 0.9, stationWallMat, { colH: 45 });
  addBox(14.7, -2, 8, 22.6, 12.5, 0.9, stationWallMat, { colH: 45 });
  addBox(0, 4.6, 8, 6.8, 5.9, 0.9, stationWallMat, { solid: false });
  const gareSign = makeSignSprite("🚉 NÉO-GARE CENTRALE • HALL", "#00d4ff", "rgba(8,14,32,0.95)", 4.8);
  gareSign.position.set(0, 7.6, 8.9); scene.add(gareSign);

  addBox(-21.1, -1, -12, 9.8, 12.0, 0.9, stationWallMat, { colH: 45 });
  addBox(0.0, -1, -12, 19.6, 12.0, 0.9, stationWallMat, { colH: 45 });
  addBox(21.1, -1, -12, 9.8, 12.0, 0.9, stationWallMat, { colH: 45 });
  addBox(-13.0, 5.4, -12, 6.4, 5.6, 0.9, stationWallMat, { solid: false });
  addBox(13.0, 5.4, -12, 6.4, 5.6, 0.9, stationWallMat, { solid: false });
  addSlopedFenceX(0, -32, -12, darkMetalMat, neonPurpleMat, 3.8);

  // 3 Obstacles urbains
  addNaturalDoor({ id: "door_n", name: "Grille Néo-Gare",        cost: 750,  x: 0.0,   z: 8.0,   w: 6.8, d: 1.2, zone: "hall",    style: "gate" });
  addNaturalDoor({ id: "door_w", name: "Barrage — Colline Héli", cost: 1000, x: -13.0, z: -12.0, w: 6.4, d: 1.2, zone: "rooftop", style: "police" });
  addNaturalDoor({ id: "door_e", name: "Rideau — Centrale Tesla",cost: 1500, x: 13.0,  z: -12.0, w: 6.4, d: 1.2, zone: "reactor", style: "shutter" });

  // 6 Barricades (bar_3 & bar_4 plafonnées sous la mezzanine)
  const mezY = 5.4;
  addBarricade("bar_1", -16, 26,  "z", -1, "start",   "u_s_sw",   concreteMat);
  addBarricade("bar_2", 16,  26,  "z", -1, "start",   "u_s_se",   concreteMat);
  addBarricade("bar_3", -26, -2,  "x", 1,  "hall",    "u_h_wbar", stationWallMat, { ceilingY: mezY - 0.35 });
  addBarricade("bar_4", 26,  -2,  "x", -1, "hall",    "u_h_ebar", stationWallMat, { ceilingY: mezY - 0.35 });
  addBarricade("bar_5", -26, -22, "x", 1,  "rooftop", "u_r_bar",  concreteMat);
  addBarricade("bar_6", 26,  -22, "x", -1, "reactor", "u_e_bar",  concreteMat);

  // --- SECTEUR START : BASSIN MÉTRO + BUS + PASSERELLE NÉON (ovY = 4.2) ---
  addBus(-9.5, 19.8, 0xeab308);
  const ovY = 4.2;
  addBox(0.0, ovY - 0.30, 13.0, 47.4, 0.30, 3.8, roofMat);
  [-19.2, 19.2].forEach((px) => {
    [11.4, 14.6].forEach((pz) => addBox(px, -2.0, pz, 0.55, ovY + 1.7, 0.55, darkMetalMat));
  });
  addBox(0.0, ovY, 11.2, 47.0, 0.90, 0.18, neonPinkMat);
  addBox(-11.8, ovY, 14.8, 14.8, 0.90, 0.18, neonCyanMat);
  addBox(11.8, ovY, 14.8, 14.8, 0.90, 0.18, neonCyanMat);

  const bb1 = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 2.0),
    new THREE.MeshBasicMaterial({ map: makeBillboardTex("NÉO-TRANSIT", "LIGNE D+ • EXPRESS 24/7", "#00d4ff"), side: THREE.DoubleSide })
  );
  bb1.position.set(-11.5, ovY + 1.8, 15.0); scene.add(bb1);
  const bb2 = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 2.0),
    new THREE.MeshBasicMaterial({ map: makeBillboardTex("AD+ CYBER", "SURVIE ZONE ROUGE", "#ff006e"), side: THREE.DoubleSide })
  );
  bb2.position.set(11.5, ovY + 1.8, 15.0); scene.add(bb2);

  // --- SECTEUR HALL : DOUBLE MEZZANINE (5.4m) + POSTE CONTRÔLE (8.2m) ---
  const ctrlY = 8.2;
  for (let ax = -18; ax <= 18; ax += 9) {
    addBox(ax, 10.4, -2.0, 0.55, 0.45, 20.0, darkMetalMat, { solid: false, raycast: false });
    addBox(ax, 10.22, -2.0, 0.18, 0.14, 16.0, neonCyanMat, { solid: false, raycast: false });
  }
  const depSign = makeSignSprite("🚆 PROCHAIN TRAIN : ENFER — VOIE 666", "#facc15", "rgba(18,12,8,0.94)", 6.4);
  depSign.position.set(0, 8.9, -11.0); scene.add(depSign);

  addBox(-21.2, mezY - 0.30, -2.0, 8.8, 0.30, 18.8, roofMat);
  addBox(21.2, mezY - 0.30, -2.0, 8.8, 0.30, 18.8, roofMat);
  addBox(0.0, mezY - 0.30, -2.2, 33.6, 0.30, 4.2, roofMat);
  addBox(0.0, mezY - 0.38, -4.2, 33.4, 0.10, 0.12, neonPinkMat, { solid: false, raycast: false });
  addBox(0.0, mezY - 0.38, -0.2, 33.4, 0.10, 0.12, neonCyanMat, { solid: false, raycast: false });

  // Garde-corps ouverts face au skybridge (-4.3..-0.1) ET face aux escaliers (3.7..7.4)
  addBox(-16.9, mezY, 1.8, 0.20, 0.90, 3.8, neonCyanMat);
  addBox(16.9, mezY, 1.8, 0.20, 0.90, 3.8, neonCyanMat);
  addBox(-16.9, mezY, -7.85, 0.20, 0.90, 7.1, neonCyanMat);
  addBox(16.9, mezY, -7.85, 0.20, 0.90, 7.1, neonCyanMat);

  addBox(21.2, ctrlY - 0.30, -8.2, 5.2, 0.30, 5.2, darkMetalMat);
  addBox(18.7, ctrlY, -8.2, 0.18, 0.82, 5.0, neonPinkMat);
  addBox(23.2, ctrlY, -8.2, 0.7, 1.0, 3.2, darkMetalMat, { solid: false, raycast: false });
  addBox(22.82, ctrlY + 0.72, -8.2, 0.08, 0.45, 2.8, windowCyanMat, { solid: false, raycast: false });

  // --- SECTEUR ROOFTOP (NW) : HÉLIPORT (~5.0m) + TOUR VENTILATION (8.0m) ---
  const heliY = 5.02;
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 11.0), heliMat);
  pad.rotation.x = -Math.PI / 2; pad.position.set(-13.0, heliY, -25.2); scene.add(pad);
  const heliLights = [];
  [[-18.6, -30.6], [-7.4, -30.6], [-18.6, -19.8], [-7.4, -19.8]].forEach(([hx, hz]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    m.position.set(hx, heliY + 0.26, hz); scene.add(m); heliLights.push(m);
  });
  let hT = 0;
  animatedProps.push((dt) => {
    hT += dt * 5;
    const on = Math.sin(hT) > 0;
    heliLights.forEach((m) => { m.visible = on; });
  });

  const ventY = heliY + 3.0;
  addBox(-22.2, heliY - 1.5, -28.0, 4.6, 4.5, 4.6, darkMetalMat);
  const fanGroup = new THREE.Group();
  fanGroup.position.set(-22.2, ventY + 0.08, -28.0);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.42), galvaSteelMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 3.2), galvaSteelMat);
  fanGroup.add(blade1, blade2);
  scene.add(fanGroup);
  animatedProps.push((dt) => { fanGroup.rotation.y += dt * 2.6; });

  const heliSign = makeSignSprite("🚁 HÉLIPORT COLLINE D+", "#facc15", "rgba(28,22,8,0.94)", 3.9);
  heliSign.position.set(-13.0, heliY + 3.2, -25.2); scene.add(heliSign);

  // --- SECTEUR REACTOR (NE) : CENTRALE TESLA (6.8m) + ARC PLASMA ---
  const teslaY = 6.8;
  addBox(13.0, teslaY - 0.30, -25.4, 23.2, 0.30, 11.6, roofMat);
  [[2.0, -30.6], [24.0, -30.6], [2.0, -20.0], [24.0, -20.0]].forEach(([px, pz]) => {
    addBox(px, 0, pz, 0.65, teslaY - 0.3, 0.65, darkMetalMat);
  });
  addBox(3.1, teslaY, -19.7, 3.2, 0.85, 0.18, neonPurpleMat);
  addBox(13.9, teslaY, -19.7, 12.2, 0.85, 0.18, neonPurpleMat);
  addBox(23.7, teslaY, -19.7, 1.6, 0.85, 0.18, neonPurpleMat);

  const coilRings = [];
  [4.5, 21.5].forEach((tx) => {
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.68, 5.2, 8), darkMetalMat);
    coil.position.set(tx, teslaY + 2.6, -29.2); scene.add(coil);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.14, 6, 16), neonPurpleMat);
    ring.rotation.x = Math.PI / 2; ring.position.set(tx, teslaY + 5.0, -29.2); scene.add(ring);
    coilRings.push(ring);
  });
  const arcMesh = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
  arcMesh.position.set(13.0, teslaY + 5.0, -29.2);
  scene.add(arcMesh);
  let arcT = 0;
  animatedProps.push((dt) => {
    arcT += dt * 16;
    coilRings.forEach((r) => { r.rotation.z += dt * 2.4; });
    arcMesh.visible = Math.sin(arcT) > -0.35;
    arcMesh.position.y = teslaY + 5.0 + Math.sin(arcT * 2.3) * 0.28;
    arcMesh.scale.y = 0.7 + Math.abs(Math.cos(arcT * 1.7)) * 1.2;
  });

  const elecSign = makeSignSprite("⚡ CENTRALE TESLA • PaP", "#c084fc", "rgba(28,10,42,0.94)", 4.3);
  elecSign.position.set(13.0, teslaY + 2.8, -25.2); scene.add(elecSign);

  // Skyline cyberpunk + flèches lumineuses
  const skylineMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  [
    [-46, -40, 14, 38, 12], [-22, -52, 16, 46, 12], [12, -52, 18, 52, 12], [46, -38, 14, 40, 14],
    [48, -2, 14, 36, 14], [46, 32, 14, 42, 12], [18, 50, 16, 34, 12],
    [-14, 50, 16, 44, 12], [-46, 30, 14, 36, 12], [-48, -4, 14, 42, 14]
  ].forEach(([bx, bz, bw, bh, bd], idx) => {
    const gy = heightFn(bx, bz);
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), skylineMat);
    m.position.set(bx, gy - 2 + bh / 2, bz); scene.add(m);
    const winMat = idx % 3 === 0 ? windowCyanMat : (idx % 3 === 1 ? neonYellowMat : neonPinkMat);
    for (let wy = 4; wy < bh - 3; wy += 4.6) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.16, 0.85, bd + 0.16), winMat);
      strip.position.set(bx, gy - 2 + wy, bz); scene.add(strip);
    }
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 8, 6), darkMetalMat);
    spire.position.set(bx, gy - 2 + bh + 4, bz); scene.add(spire);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), brightRedMat);
    tip.position.set(bx, gy - 2 + bh + 8, bz); scene.add(tip);
  });

  // --- GRAPHE DE NAVIGATION SANS TRAVERSÉE DE MUR (NÉO-GARE) ---
  pushNode("u_s_center", 0.0, "terrain", 22.8, "start");
  pushNode("u_s_plaza", 0.0, "terrain", 17.5, "start", ["u_s_center"]);
  pushNode("u_s_sw", -16.0, "terrain", 23.2, "start");
  pushNode("u_s_bus_s", -9.5, "terrain", 24.5, "start", ["u_s_sw", "u_s_center"]);
  pushNode("u_s_bus_nw", -14.5, "terrain", 16.2, "start", ["u_s_sw"]);
  pushNode("u_s_bus_n", -9.5, "terrain", 14.8, "start", ["u_s_bus_nw", "u_s_plaza"]);
  pushNode("u_s_se", 16.0, "terrain", 23.2, "start", ["u_s_center", "u_s_plaza"]);
  pushNode("u_s_wside", -21.5, "terrain", 23.2, "start", ["u_s_sw"]);
  pushNode("u_s_eside", 21.5, "terrain", 23.2, "start", ["u_s_se"]);
  pushNode("u_s_ngate", 0.0, "terrain", 10.6, "start", ["u_s_plaza", "u_s_bus_n"]);

  pushNode("u_s_ovw", -19.0, ovY, 13.0, "start", [], { onTerrain: false });
  pushNode("u_s_ovc", 0.0, ovY, 13.0, "start", ["u_s_ovw"], { onTerrain: false });
  pushNode("u_s_ove", 19.0, ovY, 13.0, "start", ["u_s_ovc"], { onTerrain: false });
  addStairsWithNav("st_u_ovw", "start", -21.5, 22.1, "terrain", ovY, 0, -1, 2.8, 7.2, concreteMat, ["u_s_wside"], ["u_s_ovw"], neonCyanMat);
  addStairsWithNav("st_u_ove", "start", 21.5, 22.1, "terrain", ovY, 0, -1, 2.8, 7.2, concreteMat, ["u_s_eside"], ["u_s_ove"], neonCyanMat);

  // Hall & Double Mezzanine
  pushNode("u_h_gate", 0.0, "terrain", 5.2, "hall");
  pushNode("u_h_mid", 0.0, "terrain", -2.0, "hall", ["u_h_gate"]);
  pushNode("u_h_wbar", -23.0, "terrain", -2.0, "hall", ["u_h_mid"]);
  pushNode("u_h_ebar", 23.0, "terrain", -2.0, "hall", ["u_h_mid"]);
  pushNode("u_h_wgate", -13.0, "terrain", -9.4, "hall", ["u_h_mid", "u_h_wbar"]);
  pushNode("u_h_egate", 13.0, "terrain", -9.4, "hall", ["u_h_mid", "u_h_ebar"]);

  pushNode("u_h_mws", -20.8, mezY, 5.4, "hall", [], { onTerrain: false });
  pushNode("u_h_mw", -20.8, mezY, -2.2, "hall", ["u_h_mws"], { onTerrain: false });
  pushNode("u_h_sky", 0.0, mezY, -2.2, "hall", ["u_h_mw"], { onTerrain: false });
  pushNode("u_h_me", 20.8, mezY, -2.2, "hall", ["u_h_sky"], { onTerrain: false });
  pushNode("u_h_mes", 20.8, mezY, 5.4, "hall", ["u_h_me"], { onTerrain: false });
  pushNode("u_h_ctrl", 21.2, ctrlY, -8.2, "hall", [], { onTerrain: false });

  addStairsWithNav("st_u_mw", "hall", -10.0, 5.4, "terrain", mezY, -1, 0, 2.8, 6.8, concreteMat, ["u_h_gate", "u_h_mid"], ["u_h_mws"], neonCyanMat);
  addStairsWithNav("st_u_me", "hall", 10.0, 5.4, "terrain", mezY, 1, 0, 2.8, 6.8, concreteMat, ["u_h_gate", "u_h_mid"], ["u_h_mes"], neonCyanMat);
  addLadderWithNav("lad_u_ctrl", "hall", 21.2, -5.52, mezY, ctrlY, 0, 1, 21.2, -7.2, ["u_h_me"], ["u_h_ctrl"]);

  // Colline organique de l'Héliport
  pushNode("u_r_gate", -13.0, "terrain", -14.5, "rooftop");
  pushNode("u_r_bar", -23.0, "terrain", -22.0, "rooftop", ["u_r_gate"]);
  pushNode("u_r_heli", -13.0, "terrain", -24.5, "rooftop", ["u_r_gate", "u_r_bar"]);
  pushNode("u_r_vent", -22.2, ventY, -28.0, "rooftop", [], { onTerrain: false });
  addLadderWithNav("lad_u_vent", "rooftop", -22.2, -25.62, "terrain", ventY, 0, 1, -22.2, -27.5, ["u_r_heli", "u_r_bar"], ["u_r_vent"]);

  // Centrale Tesla
  pushNode("u_e_gate", 13.0, "terrain", -14.5, "reactor");
  pushNode("u_e_sw", 6.2, "terrain", -13.4, "reactor", ["u_e_gate"]);
  pushNode("u_e_mid", 13.0, "terrain", -17.5, "reactor", ["u_e_gate"]);
  pushNode("u_e_under", 13.0, "terrain", -24.0, "reactor", ["u_e_mid"]);
  pushNode("u_e_bar", 23.0, "terrain", -22.0, "reactor", ["u_e_mid", "u_e_under"]);

  pushNode("u_e_deck_w", 6.2, teslaY, -24.5, "reactor", [], { onTerrain: false });
  pushNode("u_e_deck", 13.0, teslaY, -24.5, "reactor", ["u_e_deck_w"], { onTerrain: false });
  pushNode("u_e_deck_e", 21.5, teslaY, -24.5, "reactor", ["u_e_deck"], { onTerrain: false });

  addStairsWithNav("st_u_elec", "reactor", 6.2, -14.1, "terrain", teslaY, 0, -1, 2.8, 5.5, concreteMat, ["u_e_sw"], ["u_e_deck_w"], neonPurpleMat);
  addLadderWithNav("lad_u_elec", "reactor", 21.5, -19.52, "terrain", teslaY, 0, 1, 21.5, -21.2, ["u_e_bar", "u_e_mid"], ["u_e_deck_e"]);

  linkNodes("u_s_ngate", "u_h_gate", { doorReq: "door_n" });
  linkNodes("u_h_wgate", "u_r_gate", { doorReq: "door_w" });
  linkNodes("u_h_egate", "u_e_gate", { doorReq: "door_e" });

  addLamp(0, 7.5, 18, 0x7dd3fc, 38, 46, false);
  addLamp(0, 7.8, -2, 0xffe4b5, 42, 48, false);
  addLamp(-13, 5.5, -24, 0xfef08a, 36, 42, false);
  addLamp(13, 6.8, -24, 0xc084fc, 40, 44, false);

  // 8 Stations placées sans aucune collision parasite
  addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -13.5, y: ovY,       z: 11.9,  color: "#38bdf8", icon: "💙" });
  addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 24.6,  y: "terrain", z: 18.8,  color: "#f97316", icon: "🔥" });
  addStation({ id: "box",     type: "box",                   name: "Boîte Mystère",       cost: 950,  x: 0.0,   y: mezY,      z: -3.5,  color: "#facc15", icon: "🎁" });
  addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -24.6, y: "terrain", z: 4.5,   color: "#10b981", icon: "🔄" });
  addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: 24.6,  y: mezY,      z: 3.2,   color: "#f59e0b", icon: "📦" });
  addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -1.8,  y: "terrain", z: -15.5, color: "#22c55e", icon: "⚡" });
  addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: -13.0, y: "terrain", z: -30.5, color: "#ef4444", icon: "❤️" });
  addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 13.0,  y: teslaY,    z: -30.2, color: "#c084fc", icon: "✨" });

  return {
    mapCfg,
    getTerrainHeight: heightFn,
    mapBounds: { minX: -25.2, maxX: 25.2, minZ: -31.2, maxZ: 25.2 },
    playerSpawns: getMapSpawns("urbain"),
    colliders, worldMeshes, doorObjects, barricadeObjects, stations, ladders, navNodes, animatedProps
  };
}
