import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

// --- MÉTADONNÉES DES 3 CARTES ---
export const MAPS = {
  nore: {
    id: "nore",
    zombieTheme: "nore",
    name: "Montagne Noire (La Gachal)",
    icon: "🏔️",
    desc: "Cabane de chasseurs La Gachal, colline naturelle de la Croix de Prat, Passerelle de Mazamet & Pic de Nore.",
    sky: 0x061224,
    fog: 0x0d213d,
    fogNear: 26,
    fogFar: 105,
    ambientSky: 0x6283b0,
    ambientGround: 0x1e293b,
    sunCol: 0xe0f2fe,
    sunInt: 0.74
  },
  urbain: {
    id: "urbain",
    zombieTheme: "bunker",
    name: "Néo-Gare & Boulevard",
    icon: "🏙️",
    desc: "Parvis à fontaine néon, Grand Hall de Gare avec mezzanine en U, boulevard du bus & centrale électrique PaP.",
    sky: 0x070b17,
    fog: 0x0c1222,
    fogNear: 26,
    fogFar: 100,
    ambientSky: 0x52658f,
    ambientGround: 0x111827,
    sunCol: 0xdbeafe,
    sunInt: 0.60
  },
  ferme: {
    id: "ferme",
    zombieTheme: "labo",
    name: "Domaine de la Ferme",
    icon: "🚜",
    desc: "Corps de ferme & puits, Grange Cathédrale avec rampe de foin & fenil, colline du Moulin géant & 3 Silos PaP.",
    sky: 0x160e1d,
    fog: 0x201528,
    fogNear: 26,
    fogFar: 102,
    ambientSky: 0x876576,
    ambientGround: 0x1e150e,
    sunCol: 0xfed7aa,
    sunInt: 0.68
  }
};

export function getMapSpawns(mapId) {
  if (mapId === "urbain") {
    return [
      { x: 0.0,  y: 0, z: 16.5, yaw: 0 },
      { x: -3.0, y: 0, z: 16.5, yaw: 0 },
      { x: 3.0,  y: 0, z: 16.5, yaw: 0 },
      { x: 0.0,  y: 0, z: 14.2, yaw: 0 },
      { x: -3.0, y: 0, z: 14.2, yaw: 0 },
      { x: 3.0,  y: 0, z: 14.2, yaw: 0 }
    ];
  }
  if (mapId === "ferme") {
    return [
      { x: 1.5,  y: 0, z: 15.5, yaw: 0 },
      { x: -1.5, y: 0, z: 15.5, yaw: 0 },
      { x: 4.5,  y: 0, z: 15.5, yaw: 0 },
      { x: 1.5,  y: 0, z: 13.0, yaw: 0 },
      { x: -1.5, y: 0, z: 13.0, yaw: 0 },
      { x: 4.5,  y: 0, z: 13.0, yaw: 0 }
    ];
  }
  return [
    { x: 5.0, y: 0, z: 14.0, yaw: 0 },
    { x: 2.2, y: 0, z: 14.0, yaw: 0 },
    { x: 7.8, y: 0, z: 14.0, yaw: 0 },
    { x: 5.0, y: 0, z: 11.2, yaw: 0 },
    { x: 2.2, y: 0, z: 11.2, yaw: 0 },
    { x: 7.8, y: 0, z: 11.2, yaw: 0 }
  ];
}

// --- TEXTURES PROCÉDURALES ---
function makeGroundTex(c1, c2, repeatX = 24, repeatY = 24) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = c1; g.fillRect(0, 0, 128, 128);
  g.fillStyle = c2; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  for (let i = 0; i < 180; i++) {
    g.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.06)";
    g.fillRect((i * 47) % 128, (i * 89) % 128, 5, 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBrickTex(base, mortar, repX = 3, repY = 2) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = mortar; g.fillRect(0, 0, 256, 128);
  for (let r = 0; r < 4; r++) {
    const off = (r % 2) * 32;
    for (let x = -32; x < 256; x += 64) {
      g.fillStyle = base;
      g.fillRect(x + off + 3, r * 32 + 3, 58, 26);
      g.fillStyle = (r + x) % 3 === 0 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.04)";
      g.fillRect(x + off + 3, r * 32 + 3, 58, 12);
    }
  }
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

function makeSignSprite(text, borderCol, bg = "rgba(10,14,26,0.92)", scaleX = 3.1) {
  const c = document.createElement("canvas");
  c.width = 400; c.height = 76;
  const g = c.getContext("2d");
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(8, 8, 384, 60, 14); g.fill();
  g.strokeStyle = borderCol; g.lineWidth = 4; g.stroke();
  g.fillStyle = "#ffffff"; g.font = "900 21px 'Segoe UI', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 200, 39);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(scaleX, 0.58, 1);
  return sp;
}

// =========================================================
// CONSTRUCTEUR PRINCIPAL DES 3 CARTES UNIQUES
// =========================================================
export function buildZombieMap(scene, mapId) {
  const mapCfg = MAPS[mapId] || MAPS.nore;
  const colliders = [];
  const worldMeshes = [];
  const doorObjects = new Map();
  const barricadeObjects = new Map();
  const stations = [];
  const ladders = [];
  const navNodes = [];
  const animatedProps = [];

  // Matériaux partagés
  const plankMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#a47148", "#5c3a1d", 1) });
  const darkWoodMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#6b4423", "#3d2511", 2) });
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const lightMetalMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const galvaSteelMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const cableMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const ladderRailMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b, emissive: 0x78350f, emissiveIntensity: 0.28 });
  const ladderRungMat = new THREE.MeshLambertMaterial({ color: 0xfef08a });
  const windowGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  const windowCyanMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
  const neonPinkMat = new THREE.MeshBasicMaterial({ color: 0xff006e });
  const neonCyanMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff });
  const neonPurpleMat = new THREE.MeshBasicMaterial({ color: 0xc084fc });
  const leafDark = new THREE.MeshLambertMaterial({ color: 0x1e4d2b });
  const leafMid = new THREE.MeshLambertMaterial({ color: 0x2b6b3a });
  const leafSnow = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c3a21 });
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x6b7280 });
  const darkRockMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const redPaintMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
  const brightRedMat = new THREE.MeshLambertMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.55 });
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  const hazardMat = new THREE.MeshLambertMaterial({ map: makeHazardTex() });
  const hayMat = new THREE.MeshLambertMaterial({ color: 0xd9a036 });

  // --- GRAPHE DE NAVIGATION STRICT AVEC ZONE PAR NŒUD (ANTI-BLOCAGE 100%) ---
  function pushNode(id, x, y, z, zone, links = [], extra = {}) {
    const node = { id, x, y, z, zone, links: [], ...extra };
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

  // --- HELPERS GÉOMÉTRIQUES ---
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
        minY: y, maxY: y + (opts.colH ?? h),
        minZ: z - d / 2, maxZ: z + d / 2,
        active: true,
        playerOnly: Boolean(opts.playerOnly),
        isStep: Boolean(opts.isStep)
      };
      colliders.push(col);
    }
    return { mesh: m, col };
  }

  function addOpenFenceZ(z, x1, x2, postMat, railMat, height = 2.6) {
    const len = x2 - x1;
    if (len < 0.3) return;
    const cx = (x1 + x2) / 2;
    const postCount = Math.max(2, Math.ceil(len / 3.2) + 1);
    for (let i = 0; i < postCount; i++) {
      const px = x1 + (i / (postCount - 1)) * len;
      addBox(px, 0, z, 0.28, height, 0.28, postMat, { solid: false, raycast: false });
    }
    [0.55, 1.35, 2.15].forEach((ry) => {
      if (ry < height) addBox(cx, ry, z, len, 0.16, 0.16, railMat, { solid: false, raycast: false });
    });
    colliders.push({ minX: x1, maxX: x2, minY: 0, maxY: 4.0, minZ: z - 0.32, maxZ: z + 0.32, active: true });
  }

  function addOpenFenceX(x, z1, z2, postMat, railMat, height = 2.6) {
    const len = z2 - z1;
    if (len < 0.3) return;
    const cz = (z1 + z2) / 2;
    const postCount = Math.max(2, Math.ceil(len / 3.2) + 1);
    for (let i = 0; i < postCount; i++) {
      const pz = z1 + (i / (postCount - 1)) * len;
      addBox(x, 0, pz, 0.28, height, 0.28, postMat, { solid: false, raycast: false });
    }
    [0.55, 1.35, 2.15].forEach((ry) => {
      if (ry < height) addBox(x, ry, cz, 0.16, 0.16, len, railMat, { solid: false, raycast: false });
    });
    colliders.push({ minX: x - 0.32, maxX: x + 0.32, minY: 0, maxY: 4.0, minZ: z1, maxZ: z2, active: true });
  }

  // Escalier fluide (marches <= 0.28m) + 3 nœuds navNodes exacts
  function addStairsWithNav(prefix, zone, x0, z0, y0, y1, dirX, dirZ, width, runLen, mat, botConnect = [], topConnect = []) {
    const steps = Math.max(7, Math.ceil((y1 - y0) / 0.28));
    const stepH = (y1 - y0) / steps;
    const stepD = runLen / steps;
    for (let i = 0; i < steps; i++) {
      const sy = y0 + (i + 1) * stepH;
      const cx = x0 + dirX * (i + 0.5) * stepD;
      const cz = z0 + dirZ * (i + 0.5) * stepD;
      const bw = Math.abs(dirX) > 0 ? stepD + 0.06 : width;
      const bd = Math.abs(dirZ) > 0 ? stepD + 0.06 : width;
      addBox(cx, y0, cz, bw, sy - y0, bd, mat, { isStep: true });
    }
    const bx = x0 - dirX * 0.85, bz = z0 - dirZ * 0.85;
    const mx = x0 + dirX * (runLen * 0.5), mz = z0 + dirZ * (runLen * 0.5);
    const tx = x0 + dirX * (runLen + 0.75), tz = z0 + dirZ * (runLen + 0.75);

    pushNode(`${prefix}_bot`, bx, y0, bz, zone, botConnect);
    pushNode(`${prefix}_mid`, mx, (y0 + y1) * 0.5, mz, zone, [`${prefix}_bot`], { isStair: true });
    pushNode(`${prefix}_top`, tx, y1, tz, zone, [`${prefix}_mid`, ...topConnect]);
  }

  // VRAIE COLLINE / PENTE NATURELLE (visuel lisse incliné + micro-paliers invisibles ultra-fluides, zéro escalier !)
  function addNaturalHillSlope({ prefix, zone, x0, z0, dirX, dirZ, y0 = 0, y1 = 3.6, width = 5.4, runLen = 9.0, topMat, sideMat, botConnect = [], topConnect = [] }) {
    // 1. Plan visuel incliné lisse (donne l'aspect d'une vraie pente de colline !)
    const slopeLen = Math.hypot(runLen, y1 - y0);
    const angle = Math.atan2(y1 - y0, runLen);
    const cx = x0 + dirX * (runLen * 0.5);
    const cz = z0 + dirZ * (runLen * 0.5);
    const cy = (y0 + y1) * 0.5;

    const geoW = Math.abs(dirX) > 0 ? slopeLen + 0.35 : width;
    const geoD = Math.abs(dirZ) > 0 ? slopeLen + 0.35 : width;
    const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(geoW, 0.38, geoD), topMat);
    rampMesh.position.set(cx, cy - 0.14, cz);
    if (dirZ < 0) rampMesh.rotation.x = angle;
    else if (dirZ > 0) rampMesh.rotation.x = -angle;
    else if (dirX > 0) rampMesh.rotation.z = angle;
    else if (dirX < 0) rampMesh.rotation.z = -angle;
    scene.add(rampMesh);
    worldMeshes.push(rampMesh);

    // Remplissage massif sous la pente + talus organiques sur les flancs (rochers / herbe)
    const steps = Math.max(14, Math.ceil((y1 - y0) / 0.22));
    const stepH = (y1 - y0) / steps;
    const stepD = runLen / steps;
    for (let i = 0; i < steps; i++) {
      const sy = y0 + (i + 1) * stepH;
      const sx = x0 + dirX * (i + 0.5) * stepD;
      const sz = z0 + dirZ * (i + 0.5) * stepD;
      const bw = Math.abs(dirX) > 0 ? stepD + 0.08 : width;
      const bd = Math.abs(dirZ) > 0 ? stepD + 0.08 : width;
      // Collider micro-marche (0.22m = glisse comme du velours sans sauter)
      colliders.push({
        minX: sx - bw / 2, maxX: sx + bw / 2,
        minY: y0, maxY: sy,
        minZ: sz - bd / 2, maxZ: sz + bd / 2,
        active: true, isStep: true
      });
      // Volume solide sous la pente (masque tout jour en dessous)
      if (i % 2 === 1) {
        const fill = new THREE.Mesh(new THREE.BoxGeometry(bw * 1.05, Math.max(0.2, sy - 0.18), bd * 1.05), sideMat);
        fill.position.set(sx, (sy - 0.18) / 2, sz);
        scene.add(fill);
      }
      // Talus organiques sur les deux bords de la colline
      if (i % 3 === 1) {
        const perpX = -dirZ, perpZ = dirX;
        [-1, 1].forEach((side) => {
          const r = 0.85 + (i / steps) * 0.75;
          const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), sideMat);
          mound.position.set(sx + perpX * side * (width * 0.52), sy * 0.52, sz + perpZ * side * (width * 0.52));
          mound.scale.set(1.1, 0.85, 1.1);
          scene.add(mound);
        });
      }
    }

    const bx = x0 - dirX * 1.0, bz = z0 - dirZ * 1.0;
    const mx = x0 + dirX * (runLen * 0.5), mz = z0 + dirZ * (runLen * 0.5);
    const tx = x0 + dirX * (runLen + 0.9), tz = z0 + dirZ * (runLen + 0.9);
    pushNode(`${prefix}_bot`, bx, y0, bz, zone, botConnect);
    pushNode(`${prefix}_mid`, mx, (y0 + y1) * 0.5, mz, zone, [`${prefix}_bot`], { isStair: true });
    pushNode(`${prefix}_top`, tx, y1, tz, zone, [`${prefix}_mid`, ...topConnect]);
  }

  function addLadderWithNav(id, zone, x, z, minY, maxY, faceX, faceZ, topX, topZ, botConnect = [], topConnect = []) {
    const h = maxY - minY;
    const g = new THREE.Group();
    const perpX = -faceZ, perpZ = faceX;
    [-0.38, 0.38].forEach((side) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.25, 0.08), ladderRailMat);
      rail.position.set(x + perpX * side, minY + h / 2, z + perpZ * side);
      g.add(rail);
    });
    const rungs = Math.floor(h / 0.38);
    for (let i = 1; i <= rungs; i++) {
      const rw = Math.abs(perpX) > 0 ? 0.76 : 0.07;
      const rd = Math.abs(perpZ) > 0 ? 0.76 : 0.07;
      const r = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.06, rd), ladderRungMat);
      r.position.set(x, minY + i * 0.38, z);
      g.add(r);
    }
    scene.add(g);
    ladders.push({ id, x, z, minY, maxY, faceX, faceZ, topX, topZ });

    const footX = x + faceX * 0.82;
    const footZ = z + faceZ * 0.82;
    pushNode(`${id}_bot`, footX, minY, footZ, zone, botConnect);
    pushNode(`${id}_top`, footX, maxY, footZ, zone, [], { isLadderTop: true });
    linkNodes(`${id}_bot`, `${id}_top`, { climb: true });
    pushNode(`${id}_exit`, topX, maxY, topZ, zone, [`${id}_top`, ...topConnect]);
  }

  function buildPasserelleMazamet({ x1, x2, y, z, width = 3.2 }) {
    const len = x2 - x1;
    const cx = (x1 + x2) / 2;
    const halfW = width / 2;

    const gratingMat = new THREE.MeshLambertMaterial({ map: makeSteelGratingTex() });
    const meshMat = new THREE.MeshBasicMaterial({
      map: makeWireMeshTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false
    });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    addBox(cx, y - 0.26, z, len + 0.4, 0.26, width, gratingMat);

    const pylonH = 3.1;
    [x1, x2].forEach((px) => {
      [-halfW - 0.12, halfW + 0.12].forEach((dz) => {
        addBox(px, y, z + dz, 0.34, pylonH, 0.34, galvaSteelMat, { solid: false, raycast: false });
        addBox(px, y - 0.3, z + dz, 0.56, 0.55, 0.56, rockMat, { solid: false, raycast: false });
      });
      addBox(px, y + pylonH - 0.18, z, 0.28, 0.24, width + 0.52, galvaSteelMat, { solid: false, raycast: false });
    });

    [-1, 1].forEach((side) => {
      const zEdge = z + side * (halfW + 0.08);
      const yTopEnd = y + pylonH - 0.22;
      const yMidSag = y + 1.55;

      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x1, yTopEnd, zEdge),
        new THREE.Vector3(cx, yMidSag, zEdge),
        new THREE.Vector3(x2, yTopEnd, zEdge)
      );
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.065, 6, false), cableMat));

      const anchorL = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x1, yTopEnd, zEdge),
        new THREE.Vector3(x1 - 1.1, y + 1.4, zEdge),
        new THREE.Vector3(x1 - 2.0, y, zEdge)
      );
      const anchorR = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x2, yTopEnd, zEdge),
        new THREE.Vector3(x2 + 1.1, y + 1.4, zEdge),
        new THREE.Vector3(x2 + 2.0, y, zEdge)
      );
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(anchorL, 6, 0.05, 5, false), cableMat));
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(anchorR, 6, 0.05, 5, false), cableMat));

      const windCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x1, y - 0.35, zEdge),
        new THREE.Vector3(cx, y - 1.55, zEdge + side * 0.95),
        new THREE.Vector3(x2, y - 0.35, zEdge)
      );
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(windCurve, 14, 0.045, 5, false), cableMat));

      const fencePlane = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.32), meshMat);
      fencePlane.position.set(cx, y + 0.66, zEdge);
      scene.add(fencePlane);

      addBox(cx, y + 1.30, zEdge, len, 0.08, 0.10, galvaSteelMat, { solid: false, raycast: false });
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.06), ledMat);
      ledStrip.position.set(cx, y + 1.24, zEdge - side * 0.05);
      scene.add(ledStrip);

      colliders.push({
        minX: x1 + 0.1, maxX: x2 - 0.1, minY: y, maxY: y + 1.05,
        minZ: zEdge - 0.09, maxZ: zEdge + 0.09, active: true, playerOnly: true
      });
    });

    const frameCount = 7;
    for (let i = 1; i <= frameCount; i++) {
      const t = i / (frameCount + 1);
      const fx = x1 + len * t;
      const yEnd = y + pylonH - 0.22;
      const yMid = y + 1.55;
      const cableY = (1 - t) * (1 - t) * yEnd + 2 * (1 - t) * t * yMid + t * t * yEnd;
      const rodH = Math.max(1.32, cableY - y);

      [-1, 1].forEach((side) => {
        const zEdge = z + side * (halfW + 0.08);
        addBox(fx, y, zEdge, 0.08, rodH, 0.08, galvaSteelMat, { solid: false, raycast: false });
      });
      addBox(fx, y - 0.36, z, 0.14, 0.12, width + 0.35, galvaSteelMat, { solid: false, raycast: false });
    }

    let ledT = 0;
    const ledPalette = [new THREE.Color(0x38bdf8), new THREE.Color(0x60a5fa), new THREE.Color(0xc084fc), new THREE.Color(0xf43f5e)];
    animatedProps.push((dt) => {
      ledT += dt * 0.45;
      const idx = Math.floor(ledT) % ledPalette.length;
      const next = (idx + 1) % ledPalette.length;
      ledMat.color.copy(ledPalette[idx]).lerp(ledPalette[next], ledT - Math.floor(ledT));
    });

    const passSign = makeSignSprite("🌉 PASSERELLE DE MAZAMET", "#38bdf8", "rgba(8,20,38,0.92)", 3.7);
    passSign.position.set(cx, y + 3.45, z);
    scene.add(passSign);
  }

  function addNaturalDoor({ id, name, cost, x, z, w, d, zone, style }) {
    const grp = new THREE.Group();
    const isWideX = w >= d;
    const span = isWideX ? w : d;

    const addPart = (geo, mat, px, py, pz, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(px, py, pz);
      m.rotation.set(rx, ry, rz);
      grp.add(m);
      return m;
    };

    if (style === "police") {
      [-1.8, 0, 1.8].forEach((off) => {
        const px = isWideX ? x + off : x;
        const pz = isWideX ? z : z + off;
        addPart(new THREE.BoxGeometry(isWideX ? 1.5 : 0.75, 0.95, isWideX ? 0.75 : 1.5), lightMetalMat, px, 0.48, pz);
        addPart(new THREE.BoxGeometry(isWideX ? 1.6 : 0.22, 0.48, isWideX ? 0.22 : 1.6), hazardMat, px, 1.42, pz);
      });
      const siren = addPart(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2244 }), x, 1.85, z);
      let st = 0;
      animatedProps.push((dt) => {
        if (!grp.visible) return;
        st += dt * 7;
        siren.material.color.setHex(Math.sin(st) > 0 ? 0xff2244 : 0x3b82f6);
      });
    } else if (style === "shutter") {
      addPart(new THREE.BoxGeometry(w, 3.2, d), darkMetalMat, x, 1.6, z);
      for (let py = 0.45; py < 3.0; py += 0.52) {
        addPart(new THREE.BoxGeometry(w + 0.08, 0.14, d + 0.08), lightMetalMat, x, py, z);
      }
      addPart(new THREE.BoxGeometry(w + 0.12, 0.32, d + 0.12), hazardMat, x, 0.22, z);
    } else if (style === "gate") {
      const posts = 7;
      for (let i = 0; i < posts; i++) {
        const off = -span / 2 + 0.35 + (i / (posts - 1)) * (span - 0.7);
        addPart(new THREE.BoxGeometry(0.14, 2.8, 0.14), darkMetalMat, isWideX ? x + off : x, 1.4, isWideX ? z : z + off);
      }
      addPart(new THREE.BoxGeometry(isWideX ? span : 0.18, 0.2, isWideX ? 0.18 : span), hazardMat, x, 1.45, z);
      addPart(new THREE.BoxGeometry(isWideX ? span : 0.16, 0.16, isWideX ? 0.16 : span), darkMetalMat, x, 2.65, z);
    } else if (style === "barn_doors") {
      addPart(new THREE.BoxGeometry(w, 3.3, d), redPaintMat, x, 1.65, z);
      addPart(new THREE.BoxGeometry(w + 0.12, 0.26, d + 0.12), whiteMat, x, 1.65, z);
      addPart(new THREE.BoxGeometry(isWideX ? 0.28 : w + 0.14, 3.3, isWideX ? d + 0.14 : 0.28), darkWoodMat, x, 1.65, z);
    } else if (style === "cart") {
      addPart(new THREE.BoxGeometry(isWideX ? 2.7 : 1.3, 1.0, isWideX ? 1.3 : 2.7), darkWoodMat, x, 0.75, z, 0, 0.18, 0.25);
      addPart(new THREE.CylinderGeometry(0.65, 0.65, 0.18, 12), plankMat, x, 1.25, z + (isWideX ? 0.5 : 1.1), Math.PI / 2, 0, 0);
      addPart(new THREE.BoxGeometry(1.5, 1.2, 1.4), hayMat, isWideX ? x - 2.0 : x, 0.6, isWideX ? z : z - 1.9);
      addPart(new THREE.BoxGeometry(1.5, 1.3, 1.4), hayMat, isWideX ? x + 2.0 : x, 0.65, isWideX ? z : z + 1.9);
    } else if (style === "logs") {
      addPart(new THREE.CylinderGeometry(0.45, 0.52, span + 0.6, 8), trunkMat, x, 0.45, z, isWideX ? 0 : Math.PI / 2, 0.06, isWideX ? Math.PI / 2 : 0);
      addPart(new THREE.CylinderGeometry(0.42, 0.48, span + 0.4, 8), darkWoodMat, x, 1.22, z + (isWideX ? 0.25 : 0), isWideX ? 0 : Math.PI / 2, -0.08, isWideX ? Math.PI / 2 : 0);
      addPart(new THREE.DodecahedronGeometry(0.85, 0), leafSnow, isWideX ? x - 1.6 : x, 1.65, isWideX ? z : z - 1.5);
    } else if (style === "rocks") {
      [-1.9, -0.6, 0.7, 2.0].forEach((off, idx) => {
        const r = 1.05 + (idx % 2) * 0.35;
        const px = isWideX ? x + off : x + (idx % 2 === 0 ? -0.25 : 0.25);
        const pz = isWideX ? z + (idx % 2 === 0 ? -0.25 : 0.25) : z + off;
        addPart(new THREE.DodecahedronGeometry(r, 0), idx % 2 === 0 ? rockMat : darkRockMat, px, r * 0.72, pz);
        addPart(new THREE.DodecahedronGeometry(r * 0.6, 0), leafSnow, px, r * 1.25, pz);
      });
    } else {
      addPart(new THREE.BoxGeometry(0.35, 1.5, 0.35), darkMetalMat, isWideX ? x - span / 2 + 0.3 : x, 0.75, isWideX ? z : z - span / 2 + 0.3);
      addPart(new THREE.BoxGeometry(0.35, 1.5, 0.35), darkMetalMat, isWideX ? x + span / 2 - 0.3 : x, 0.75, isWideX ? z : z + span / 2 - 0.3);
      addPart(new THREE.BoxGeometry(isWideX ? span : 0.24, 0.32, isWideX ? 0.24 : span), hazardMat, x, 1.25, z);
      addPart(new THREE.DodecahedronGeometry(1.1, 0), leafSnow, isWideX ? x - 1.2 : x, 0.65, isWideX ? z : z - 1.2);
      addPart(new THREE.DodecahedronGeometry(1.0, 0), leafSnow, isWideX ? x + 1.3 : x, 0.6, isWideX ? z : z + 1.3);
    }

    const sign = makeSignSprite(`🔓 ${name} — ${cost} PTS`, "#facc15", "rgba(12,16,30,0.94)", 3.5);
    sign.position.set(x, 2.6, z);
    grp.add(sign);
    scene.add(grp);

    const col = {
      minX: x - w / 2, maxX: x + w / 2,
      minY: 0, maxY: 4.0,
      minZ: z - d / 2, maxZ: z + d / 2,
      active: true
    };
    colliders.push(col);

    doorObjects.set(id, {
      def: { id, name, cost, x, z, w, d, zone },
      mesh: grp,
      col
    });
  }

  function addBarricade(id, x, z, axis, inwardSign, zone, entryNodeId, frameMat) {
    const openW = 2.8;
    const grp = new THREE.Group();
    const isZWall = axis === "z";

    if (isZWall) {
      addBox(x, 0, z, openW, 0.85, 0.65, frameMat);
      addBox(x - openW / 2 - 0.18, 0, z, 0.36, 2.95, 0.72, frameMat);
      addBox(x + openW / 2 + 0.18, 0, z, 0.36, 2.95, 0.72, frameMat);
      addBox(x, 2.75, z, openW + 0.72, 0.36, 0.72, frameMat);
      colliders.push({
        minX: x - openW / 2, maxX: x + openW / 2, minY: 0.8, maxY: 3.8,
        minZ: z - 0.55, maxZ: z + 0.55, active: true, playerOnly: true
      });
    } else {
      addBox(x, 0, z, 0.65, 0.85, openW, frameMat);
      addBox(x, 0, z - openW / 2 - 0.18, 0.72, 2.95, 0.36, frameMat);
      addBox(x, 0, z + openW / 2 + 0.18, 0.72, 2.95, 0.36, frameMat);
      addBox(x, 2.75, z, 0.72, 0.36, openW + 0.72, frameMat);
      colliders.push({
        minX: x - 0.55, maxX: x + 0.55, minY: 0.8, maxY: 3.8,
        minZ: z - openW / 2, maxZ: z + openW / 2, active: true, playerOnly: true
      });
    }

    const plankMeshes = [];
    for (let i = 0; i < 5; i++) {
      const py = 1.05 + i * 0.34;
      const pw = isZWall ? openW + 0.18 : 0.12;
      const pd = isZWall ? 0.12 : openW + 0.18;
      const pm = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.22, pd), plankMat);
      pm.position.set(x, py, z);
      pm.rotation.z = isZWall ? ((i % 2 === 0 ? 1 : -1) * 0.045) : 0;
      pm.rotation.x = !isZWall ? ((i % 2 === 0 ? 1 : -1) * 0.045) : 0;
      grp.add(pm);
      plankMeshes.push(pm);
    }

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.36), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    lamp.position.set(x + (isZWall ? 0 : inwardSign * 0.45), 2.72, z + (isZWall ? inwardSign * 0.45 : 0));
    grp.add(lamp);
    scene.add(grp);

    const outerPos = { x: isZWall ? x : x - inwardSign * 1.45, z: isZWall ? z - inwardSign * 1.45 : z };
    const spawnPos = { x: isZWall ? x : x - inwardSign * 5.8,  z: isZWall ? z - inwardSign * 5.8 : z };
    const innerPos = { x: isZWall ? x : x + inwardSign * 1.85, z: isZWall ? z + inwardSign * 1.85 : z };

    barricadeObjects.set(id, {
      def: { id, x, z, axis, inwardSign, zone, entryNodeId, outerPos, spawnPos, innerPos },
      plankMeshes,
      setPlanks(count) {
        const c = Math.max(0, Math.min(5, Math.round(count)));
        plankMeshes.forEach((m, idx) => { m.visible = idx < c; });
      }
    });
  }

  function addStation(st) {
    stations.push(st);
    const g = new THREE.Group();
    g.position.set(st.x, st.y, st.z);
    const colHex = parseInt(st.color.replace("#", ""), 16);
    const isBox = st.type === "box";
    const isPap = st.type === "pap";

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(isBox ? 2.3 : 1.25, isBox ? 0.92 : 2.25, isBox ? 1.05 : 1.05),
      new THREE.MeshLambertMaterial({ color: isBox ? 0x78350f : 0x1e293b })
    );
    body.position.y = isBox ? 0.46 : 1.12;
    g.add(body);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(isBox ? 2.4 : 1.32, 0.24, isBox ? 1.12 : 1.12),
      new THREE.MeshBasicMaterial({ color: colHex })
    );
    trim.position.y = isBox ? 0.94 : 2.22;
    g.add(trim);

    if (isBox || isPap) {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.42, 22, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.y = 11;
      g.add(beam);
    }

    const sp = makeSignSprite(`${st.icon} ${st.name} (${st.cost})`, st.color);
    sp.position.y = isBox ? 2.0 : 3.0;
    g.add(sp);
    scene.add(g);

    // Collider anti-perchoir (impossible de sauter dessus pour glitcher les zombies !)
    const hw = isBox ? 1.2 : 0.68;
    colliders.push({
      minX: st.x - hw, maxX: st.x + hw, minY: st.y, maxY: st.y + 3.4,
      minZ: st.z - 0.6, maxZ: st.z + 0.6, active: true
    });
  }

  function addLamp(x, y, z, col = 0xffe4b5, intensity = 28, dist = 36, withPole = true) {
    const pt = new THREE.PointLight(col, intensity, dist, 1.4);
    pt.position.set(x, y, z);
    scene.add(pt);
    if (withPole) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, y, 6), darkMetalMat);
      pole.position.set(x, y / 2, z);
      scene.add(pole);
    }
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshBasicMaterial({ color: col }));
    bulb.position.set(x, y, z);
    scene.add(bulb);
  }

  function addPineTree(x, z, scale = 1.0, snowy = false, solid = true) {
    if (solid) addBox(x, 0, z, 0.6 * scale, 2.8 * scale, 0.6 * scale, trunkMat, { colH: 4.0 });
    else {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.32 * scale, 2.6 * scale, 6), trunkMat);
      tr.position.set(x, 1.3 * scale, z); scene.add(tr);
    }
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.1 * scale, 3.6 * scale, 7), leafDark);
    c1.position.set(x, 3.5 * scale, z); scene.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.5 * scale, 2.9 * scale, 7), leafMid);
    c2.position.set(x, 5.4 * scale, z); scene.add(c2);
    if (snowy) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95 * scale, 1.6 * scale, 7), leafSnow);
      cap.position.set(x, 6.7 * scale, z); scene.add(cap);
    }
  }

  function addDeciduousTree(x, z, scale = 1.0, solid = false) {
    if (solid) addBox(x, 0, z, 0.6 * scale, 2.8 * scale, 0.6 * scale, trunkMat, { colH: 4.0 });
    else {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.34 * scale, 2.8 * scale, 6), trunkMat);
      tr.position.set(x, 1.4 * scale, z); scene.add(tr);
    }
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2 * scale, 0), leafMid);
    crown.position.set(x, 4.4 * scale, z); scene.add(crown);
  }

  function addVehicle(x, z, rotY, bodyColor, isBus = false, isTractor = false) {
    const g = new THREE.Group();
    const bm = new THREE.MeshLambertMaterial({ color: bodyColor });
    const wMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    let hw = 1.1, hd = 2.1;

    if (isBus) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.3, 7.2), bm);
      body.position.y = 1.55;
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.72, 6.2), windowCyanMat);
      winBand.position.y = 1.95;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.22, 7.22), whiteMat);
      stripe.position.y = 1.15;
      g.add(body, winBand, stripe);
      [[-1.15, 2.2], [1.15, 2.2], [-1.15, -2.2], [1.15, -2.2]].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.28, 10), wMat);
        w.rotation.z = Math.PI / 2; w.position.set(wx, 0.45, wz); g.add(w);
      });
      worldMeshes.push(body);
      hw = 1.3; hd = 3.7;
    } else if (isTractor) {
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 2.3), bm);
      hood.position.set(0, 1.05, 0.65);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.45, 1.45), bm);
      cab.position.set(0, 1.75, -0.75);
      const cabWin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.65, 1.1), windowGlowMat);
      cabWin.position.set(0, 2.0, -0.75);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 6), darkMetalMat);
      pipe.position.set(0.55, 2.0, 1.15);
      // Grosses roues arrière + petites roues avant
      [-0.9, 0.9].forEach((wx) => {
        const bigW = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.36, 12), wMat);
        bigW.rotation.z = Math.PI / 2; bigW.position.set(wx, 0.75, -0.75);
        const smW = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 10), wMat);
        smW.rotation.z = Math.PI / 2; smW.position.set(wx, 0.42, 1.25);
        g.add(bigW, smW);
      });
      g.add(hood, cab, cabWin, pipe);
      worldMeshes.push(hood, cab);
      hw = 1.2; hd = 2.0;
    } else {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.85, 4.1), bm);
      base.position.y = 0.65;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 2.0), bm);
      cabin.position.set(0, 1.4, -0.15);
      g.add(base, cabin);
      [[-0.95, 1.25], [0.95, 1.25], [-0.95, -1.25], [0.95, -1.25]].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 10), wMat);
        w.rotation.z = Math.PI / 2; w.position.set(wx, 0.36, wz); g.add(w);
      });
      worldMeshes.push(base, cabin);
    }

    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
    const isRot = Math.abs(Math.sin(rotY)) > 0.5;
    const chW = isRot ? hd : hw;
    const chD = isRot ? hw : hd;
    // Collider anti-perchoir (maxY: 3.4) pour qu'on ne puisse pas sauter sur un véhicule pour glitcher les zombies
    colliders.push({ minX: x - chW, maxX: x + chW, minY: 0, maxY: 3.4, minZ: z - chD, maxZ: z + chD, active: true });
  }

  // =========================================================================
  // MAP 1 : 🏔️ MONTAGNE NOIRE — LA GACHAL, COLLINE CROIX DE PRAT, PASSERELLE & PIC DE NORE
  // =========================================================================
  if (mapCfg.id === "nore") {
    const snowMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#cbd5e1", "#b7c6d8", 30, 30) });
    const snowSlopeMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#dce5f0", "#c2d0e0", 4, 6) });
    const trailDirtMat = new THREE.MeshLambertMaterial({ color: 0x6b5845 });
    const chaletWoodMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#7c4a21", "#4b2b11", 2) });
    const slateRoofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(210, 210), snowMat);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground); worldMeshes.push(ground);

    // Sentiers de trail balisés au sol
    addBox(1.5, 0.01, -2.0, 4.6, 0.03, 44.0, trailDirtMat, { solid: false, raycast: false });
    addBox(0.0, 0.01, 13.0, 56.0, 0.03, 4.4, trailDirtMat, { solid: false, raycast: false });

    // Enceinte extérieure aérée (clôtures bois & pierre)
    addOpenFenceZ(22, -32, -12.4, trunkMat, chaletWoodMat);
    addOpenFenceZ(22, -9.6, 9.6, trunkMat, chaletWoodMat);
    addOpenFenceZ(22, 12.4, 32, trunkMat, chaletWoodMat);
    addOpenFenceZ(-26, -18, -11.4, trunkMat, chaletWoodMat);
    addOpenFenceZ(-26, -8.6, 8.6, trunkMat, chaletWoodMat);
    addOpenFenceZ(-26, 11.4, 18, trunkMat, chaletWoodMat);
    addOpenFenceX(-18, -26, -8, trunkMat, chaletWoodMat);
    addOpenFenceX(18, -26, -8, trunkMat, chaletWoodMat);
    addOpenFenceZ(-8, -32, -18, trunkMat, chaletWoodMat);
    addOpenFenceZ(-8, 18, 32, trunkMat, chaletWoodMat);
    addOpenFenceX(-32, -8, 5.6, trunkMat, chaletWoodMat);
    addOpenFenceX(-32, 8.4, 22, trunkMat, chaletWoodMat);
    addOpenFenceX(32, -8, 5.6, trunkMat, chaletWoodMat);
    addOpenFenceX(32, 8.4, 22, trunkMat, chaletWoodMat);

    // Séparations naturelles internes (passages 6.4m ultra-larges !)
    addOpenFenceZ(-6, -18, -2.2, trunkMat, chaletWoodMat);
    addOpenFenceZ(-6, 4.2, 18, trunkMat, chaletWoodMat);
    addOpenFenceX(-16, -8, 9.8, trunkMat, chaletWoodMat);
    addOpenFenceX(-16, 16.2, 22, trunkMat, chaletWoodMat);
    addOpenFenceX(16, -8, 3.8, trunkMat, chaletWoodMat);
    addOpenFenceX(16, 10.2, 22, trunkMat, chaletWoodMat);

    // 3 Obstacles naturels
    addNaturalDoor({ id: "door_n", name: "Troncs — Passerelle",  cost: 750,  x: 1.0, z: -6.0, w: 6.4, d: 1.4, zone: "nord",  style: "logs" });
    addNaturalDoor({ id: "door_w", name: "Éboulement Croix Prat",cost: 1000, x: -16, z: 13.0, w: 1.5, d: 6.4, zone: "ouest", style: "rocks" });
    addNaturalDoor({ id: "door_e", name: "Barrière Pic de Nore", cost: 1500, x: 16,  z: 7.0,  w: 1.2, d: 6.4, zone: "est",   style: "onf" });

    // 6 Barricades à 5 planches
    addBarricade("bar_1", -11, 22,  "z", -1, "start", "s_sw", rockMat);
    addBarricade("bar_2", 11,  22,  "z", -1, "start", "s_se", rockMat);
    addBarricade("bar_3", -10, -26, "z", 1,  "nord",  "n_nw", rockMat);
    addBarricade("bar_4", 10,  -26, "z", 1,  "nord",  "n_ne", rockMat);
    addBarricade("bar_5", -32, 7,   "x", 1,  "ouest", "w_bar", rockMat);
    addBarricade("bar_6", 32,  7,   "x", -1, "est",   "e_bar", rockMat);

    // --- NŒUDS DE NAVIGATION (TAGGÉS PAR ZONE) ---
    pushNode("s_center", 5.5, 0, 12.5, "start");
    pushNode("s_sw", -11.0, 0, 18.2, "start", ["s_center"]);
    pushNode("s_se", 11.0, 0, 18.2, "start", ["s_center", "s_sw"]);
    pushNode("s_n_gate", 1.0, 0, -3.5, "start", ["s_center"]);
    pushNode("s_w_gate", -13.5, 0, 13.0, "start", ["s_sw"]);
    pushNode("s_e_gate", 13.5, 0, 7.0, "start", ["s_center", "s_se", "s_n_gate"]);

    pushNode("n_gate", 1.0, 0, -8.8, "nord");
    pushNode("n_mid", 1.0, 0, -16.5, "nord", ["n_gate"]);
    pushNode("n_nw", -10.0, 0, -23.0, "nord", ["n_mid"]);
    pushNode("n_ne", 10.0, 0, -23.0, "nord", ["n_mid", "n_gate"]);

    pushNode("w_gate", -18.5, 0, 13.0, "ouest");
    pushNode("w_valley", -28.2, 0, 13.5, "ouest", ["w_gate"]);
    pushNode("w_bar", -29.2, 0, 7.0, "ouest", ["w_valley"]);
    pushNode("w_s", -24.0, 0, 18.0, "ouest", ["w_gate", "w_valley"]);

    pushNode("e_gate", 18.5, 0, 7.0, "est");
    pushNode("e_bar", 29.2, 0, 7.0, "est", ["e_gate"]);
    pushNode("e_s", 23.5, 0, 15.5, "est", ["e_gate", "e_bar"]);

    linkNodes("s_n_gate", "n_gate", { doorReq: "door_n" });
    linkNodes("s_w_gate", "w_gate", { doorReq: "door_w" });
    linkNodes("s_e_gate", "e_gate", { doorReq: "door_e" });

    // --- ZONE START : 🦌 CABANE DE CHASSEURS "LA GACHAL" ---
    // RDC spacieux (X: -10..0, Z: 0..8) — laisse 3.1m libres entre l'escalier Ouest et la clôture !
    addBox(-8.4, 0, 8, 3.2, 3.5, 0.45, chaletWoodMat);
    addBox(-1.6, 0, 8, 3.2, 3.5, 0.45, chaletWoodMat);
    addBox(-5.0, 2.75, 8, 3.6, 0.75, 0.45, chaletWoodMat);
    addBox(-5.0, 0, 0, 10.0, 3.5, 0.45, chaletWoodMat);
    addBox(-10.0, 0, 4, 0.45, 3.5, 8.0, chaletWoodMat);
    addBox(0.0, 0, 1.1, 0.45, 3.5, 2.2, chaletWoodMat);
    addBox(0.0, 0, 6.9, 0.45, 3.5, 2.2, chaletWoodMat);
    addBox(0.0, 2.75, 4, 0.45, 0.75, 3.6, chaletWoodMat);
    // Cheminée pierre chaude plaquée contre le mur Ouest (zéro espace derrière !)
    addBox(-9.1, 0, 2.0, 1.3, 3.4, 1.6, rockMat);
    addBox(-8.4, 0.4, 2.0, 0.16, 0.9, 0.85, new THREE.MeshBasicMaterial({ color: 0xf97316 }), { solid: false, raycast: false });
    addBox(0.26, 1.5, 6.9, 0.08, 1.1, 1.3, windowGlowMat, { solid: false, raycast: false });

    // Balcon panoramique La Gachal (y = 3.65) + palier escalier Ouest
    addBox(-4.8, 3.30, 4.2, 11.0, 0.35, 9.6, chaletWoodMat);
    addBox(-11.6, 3.30, 0.8, 2.8, 0.35, 2.8, chaletWoodMat);
    addBox(-10.2, 3.65, 5.6, 0.20, 0.90, 6.8, plankMat);
    addBox(-6.1, 3.65, -0.5, 13.8, 0.90, 0.20, plankMat);
    addBox(-12.9, 3.65, 0.8, 0.20, 0.90, 2.7, plankMat);
    addBox(-6.9, 3.65, 8.9, 6.6, 0.90, 0.20, plankMat); // Sud-Est ouvert pour sauter !

    // Étage supérieur & Toit guetteur (y = 6.80)
    addBox(-5.0, 3.65, 3.9, 5.0, 2.85, 4.6, chaletWoodMat);
    addBox(-5.0, 6.50, 3.9, 5.6, 0.30, 5.2, slateRoofMat);
    addBox(-5.0, 6.80, 1.4, 5.4, 0.55, 0.22, plankMat);

    const gachalSign = makeSignSprite("🦌 LA GACHAL • 1211m", "#38bdf8", "rgba(10,20,38,0.94)", 3.9);
    gachalSign.position.set(-5.0, 7.9, 6.6);
    scene.add(gachalSign);

    pushNode("gach_in", -5.0, 0, 4.0, "start");
    pushNode("gach_ds", -5.0, 0, 9.6, "start", ["gach_in", "s_sw", "s_center"]);
    pushNode("gach_de", 2.0, 0, 4.0, "start", ["gach_in", "s_center", "s_n_gate"]);
    pushNode("gach_bnw", -8.9, 3.65, 0.8, "start");
    pushNode("gach_bsw", -8.9, 3.65, 7.5, "start", ["gach_bnw"]);
    pushNode("gach_bse", -0.8, 3.65, 7.5, "start", ["gach_bsw"]);
    pushNode("gach_bne", -0.8, 3.65, 3.9, "start", ["gach_bse"]);
    pushNode("gach_roof", -5.0, 6.80, 3.9, "start");

    addStairsWithNav("st_gach", "start", -11.6, 9.0, 0, 3.65, 0, -1, 2.6, 6.8, chaletWoodMat, ["s_w_gate", "s_sw"], ["gach_bnw"]);
    addLadderWithNav("lad_gach", "start", -2.42, 3.9, 3.65, 6.80, 1, 0, -3.8, 3.9, ["gach_bne", "gach_bse"], ["gach_roof"]);

    // Feu de camp central (décor sans recoin, petit foyer rond)
    const fireLight = new THREE.PointLight(0xf97316, 26, 20, 1.5);
    fireLight.position.set(6.5, 1.3, 8.2);
    scene.add(fireLight);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.0, 6), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    flame.position.set(6.5, 0.55, 8.2); scene.add(flame);
    const fireRing = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.25, 10), darkRockMat);
    fireRing.position.set(6.5, 0.12, 8.2); scene.add(fireRing);
    let fireT = 0;
    animatedProps.push((dt) => {
      fireT += dt * 9;
      flame.scale.set(1 + Math.sin(fireT) * 0.12, 0.95 + Math.cos(fireT * 1.3) * 0.18, 1);
      fireLight.intensity = 24 + Math.sin(fireT * 1.7) * 5;
    });

    // --- ZONE NORD : 🌉 VRAIE PASSERELLE DE MAZAMET ---
    // Promontoire Ouest plein (zéro recoin dessous) + Piton d'Hautpoul Est
    addBox(-11.0, 0, -16.8, 9.0, 3.6, 7.6, rockMat);
    addBox(-11.0, 3.55, -16.8, 9.1, 0.12, 7.7, snowSlopeMat, { solid: false, raycast: false });
    // Palier accès Sud-Est du promontoire
    addBox(-7.8, 0, -11.6, 2.8, 3.6, 2.8, rockMat);

    addBox(11.0, 0, -16.8, 9.0, 3.6, 7.6, rockMat);
    addBox(11.0, 3.55, -16.8, 9.1, 0.12, 7.7, snowSlopeMat, { solid: false, raycast: false });

    buildPasserelleMazamet({ x1: -6.5, x2: 6.5, y: 3.6, z: -17.0, width: 3.2 });

    pushNode("n_prom", -8.2, 3.6, -14.5, "nord");
    pushNode("n_pass_w", -8.2, 3.6, -17.0, "nord", ["n_prom"]);
    pushNode("n_pass_mid", 0.0, 3.6, -17.0, "nord", ["n_pass_w"]);
    pushNode("n_pass_e", 9.8, 3.6, -17.0, "nord", ["n_pass_mid"]);

    addStairsWithNav("st_n_prom", "nord", -0.8, -11.6, 0, 3.6, -1, 0, 2.6, 5.6, chaletWoodMat, ["n_gate", "n_mid"], ["n_prom"]);
    addLadderWithNav("lad_n_rock", "nord", 10.5, -12.92, 0, 3.6, 0, 1, 10.5, -14.8, ["n_mid", "n_gate"], ["n_pass_e"]);

    // --- ZONE OUEST : ✝️ COLLINE NATURELLE DE LA CROIX DE PRAT (SANS ESCALIER !) ---
    // Sommet large arrondi + colline en pente douce de 9m de long !
    addBox(-24.2, 0, -2.2, 13.0, 3.6, 9.6, rockMat);
    addBox(-24.2, 3.55, -2.2, 13.2, 0.14, 9.8, snowSlopeMat, { solid: false, raycast: false });
    // Flancs rocheux/enneigés autour du sommet pour un look 100% colline montagneuse
    [[-30.8, -5.5, 2.4], [-30.8, 0.5, 2.2], [-17.6, -5.5, 2.3], [-17.6, 0.5, 2.1], [-27.5, 2.6, 2.2], [-18.5, 2.6, 2.0]].forEach(([rx, rz, rr]) => {
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), rockMat);
      b.position.set(rx, rr * 0.72, rz); b.scale.set(1.2, 1.0, 1.2); scene.add(b);
      const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(rr * 0.65, 0), leafSnow);
      cap.position.set(rx, rr * 1.32, rz); scene.add(cap);
    });

    // Grande Croix de Prat + Cercle Rouge Lumineux au sommet de la colline
    addBox(-24.2, 3.6, -5.2, 0.52, 7.6, 0.52, galvaSteelMat);
    addBox(-24.2, 8.3, -5.2, 4.2, 0.48, 0.48, galvaSteelMat);
    const croixRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.17, 10, 26), brightRedMat);
    croixRing.position.set(-24.2, 8.54, -5.2); scene.add(croixRing);
    const croixGlow = new THREE.PointLight(0xef4444, 18, 16, 1.6);
    croixGlow.position.set(-24.2, 8.54, -4.0); scene.add(croixGlow);
    const croixSign = makeSignSprite("✝️ CROIX DE PRAT", "#ef4444", "rgba(32,10,16,0.92)", 3.3);
    croixSign.position.set(-24.2, 11.9, -5.2); scene.add(croixSign);

    pushNode("w_croix", -24.2, 3.6, -1.8, "ouest");
    addNaturalHillSlope({
      prefix: "hill_croix", zone: "ouest",
      x0: -22.8, z0: 11.5, dirX: 0, dirZ: -1, y0: 0, y1: 3.6,
      width: 5.4, runLen: 9.0, topMat: snowSlopeMat, sideMat: rockMat,
      botConnect: ["w_gate", "w_valley", "w_s"], topConnect: ["w_croix"]
    });

    // --- ZONE EST : 📡 SOMMET DU PIC DE NORE & TOUR RELAIS ---
    addBox(24.0, 0, -2.5, 12.2, 3.65, 9.2, rockMat);
    addBox(24.0, 3.60, -2.5, 12.4, 0.12, 9.4, snowSlopeMat, { solid: false, raycast: false });
    for (let s = 0; s < 6; s++) {
      const colMat = s % 2 === 0 ? redPaintMat : whiteMat;
      const rBot = 1.5 - s * 0.2;
      const rTop = 1.5 - (s + 1) * 0.2;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.25, rTop), rBot, 3.6, 8), colMat);
      seg.position.set(26.5, 3.65 + s * 3.6 + 1.8, -4.8);
      scene.add(seg);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff0033 }));
    beacon.position.set(26.5, 25.6, -4.8); scene.add(beacon);
    let beaconT = 0;
    animatedProps.push((dt) => { beaconT += dt * 4.5; beacon.visible = Math.sin(beaconT) > -0.2; });
    addBox(26.5, 6.55, -4.8, 4.6, 0.30, 4.6, darkMetalMat);
    const picSign = makeSignSprite("📡 PIC DE NORE • 1211m", "#ef4444", "rgba(35,8,12,0.92)", 3.5);
    picSign.position.set(26.5, 9.7, -4.8); scene.add(picSign);

    pushNode("e_pic_top", 22.8, 3.65, -0.5, "est");
    pushNode("e_pic_deck", 26.5, 6.85, -3.8, "est");
    addNaturalHillSlope({
      prefix: "hill_pic", zone: "est",
      x0: 22.0, z0: 11.0, dirX: 0, dirZ: -1, y0: 0, y1: 3.65,
      width: 5.0, runLen: 8.8, topMat: snowSlopeMat, sideMat: darkRockMat,
      botConnect: ["e_gate", "e_bar", "e_s"], topConnect: ["e_pic_top"]
    });
    addLadderWithNav("lad_n_pic", "est", 26.5, -2.42, 3.65, 6.85, 0, 1, 26.5, -3.8, ["e_pic_top"], ["e_pic_deck"]);

    // Horizon montagnes enneigées + sapins hors-map
    const peakMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    [
      [-58, -46, 24, 30], [-18, -58, 28, 36], [22, -58, 26, 34], [58, -42, 26, 32],
      [62, 10, 24, 28], [54, 48, 26, 26], [8, 58, 30, 32], [-34, 54, 26, 28],
      [-60, 22, 24, 26], [-62, -14, 24, 30]
    ].forEach(([mx, mz, mr, mh]) => {
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), peakMat);
      mtn.position.set(mx, mh / 2 - 2, mz); scene.add(mtn);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.42, mh * 0.42, 6), leafSnow);
      cap.position.set(mx, mh * 0.78 - 2, mz); scene.add(cap);
    });
    [[-40, 18], [-40, -2], [40, 18], [40, -2], [-22, -34], [22, -34], [-22, 32], [22, 32], [0, 34], [0, -36]].forEach(([tx, tz]) => {
      addPineTree(tx, tz, 1.5, true, false);
    });

    addLamp(5.5, 5.4, 14, 0xffe4b5, 32, 38);
    addLamp(1.0, 5.4, -15, 0xbae6fd, 30, 36);
    addLamp(-24, 7.6, 2, 0xfef08a, 32, 36);
    addLamp(23, 7.6, 2, 0xe0f2fe, 32, 36);

    // 8 Stations plaquées contre murs/clôtures (ZÉRO recoin derrière !)
    addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -5.0, y: 0,    z: 0.9,   color: "#38bdf8", icon: "💙" });
    addStation({ id: "box",     type: "box",                   name: "Boîte Mystère",       cost: 950,  x: 14.4, y: 0,    z: 16.0,  color: "#facc15", icon: "🎁" });
    addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: 14.4, y: 3.6,  z: -17.0, color: "#ef4444", icon: "❤️" });
    addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: -16.8,y: 0,    z: -14.0, color: "#f59e0b", icon: "📦" });
    addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -24.5,y: 0,    z: 20.9,  color: "#10b981", icon: "🔄" });
    addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -29.8,y: 3.6,  z: -3.2,  color: "#22c55e", icon: "⚡" });
    addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 24.5, y: 0,    z: 20.9,  color: "#f97316", icon: "🔥" });
    addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 19.6, y: 3.65, z: -6.0,  color: "#c084fc", icon: "✨" });

    return {
      mapCfg,
      mapBounds: { minX: -31.2, maxX: 31.2, minZ: -25.2, maxZ: 21.2 },
      playerSpawns: getMapSpawns("nore"),
      colliders, worldMeshes, doorObjects, barricadeObjects, stations, ladders, navNodes, animatedProps
    };
  }

  // =========================================================================
  // MAP 2 : 🏙️ NÉO-GARE & BOULEVARD NOCTURNE (ARCHITECTURE 100% UNIQUE !)
  // =========================================================================
  if (mapCfg.id === "urbain") {
    const asphaltMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#1c212b", "#171c25", 34, 34) });
    const tileFloorMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#334155", "#293548", 16, 16) });
    const concreteMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#475569", "#2f3a4a", 4, 2) });
    const stationWallMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#64748b", "#3f4b5b", 4, 2) });
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), asphaltMat);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground); worldMeshes.push(ground);

    // Sol carrelé dans le Grand Hall de la Gare + Parvis
    const hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(28, 48), tileFloorMat);
    hallFloor.rotation.x = -Math.PI / 2; hallFloor.position.set(0, 0.02, -2);
    scene.add(hallFloor);

    // Marquages routiers sur le Boulevard Ouest & Parvis
    for (let z = -16; z <= 18; z += 4.2) {
      addBox(-22.0, 0.02, z, 0.28, 0.02, 2.0, whiteMat, { solid: false, raycast: false });
    }
    for (let x = -12; x <= 12; x += 2.2) {
      addBox(x, 0.03, 18.5, 1.1, 0.02, 2.8, whiteMat, { solid: false, raycast: false });
    }

    // Périmètre urbain (clôtures métalliques aérées + façades)
    addOpenFenceZ(22, -30, -8.4, darkMetalMat, lightMetalMat);
    addOpenFenceZ(22, -5.6, 5.6, darkMetalMat, lightMetalMat);
    addOpenFenceZ(22, 8.4, 30, darkMetalMat, lightMetalMat);

    // Mur Nord du Hall de la Gare (z = -26, avec 2 barricades en x=-8 et x=8)
    addBox(-11.7, 0, -26, 4.6, 8.5, 0.7, stationWallMat);
    addBox(0.0, 0, -26, 13.2, 8.5, 0.7, stationWallMat);
    addBox(11.7, 0, -26, 4.6, 8.5, 0.7, stationWallMat);
    // Murs hauts latéraux du Hall de la Gare (X=-14 et X=14, Z=-26..2)
    addBox(-14, 0, -12, 0.7, 8.5, 28, stationWallMat);
    addBox(14, 0, -12, 0.7, 8.5, 28, stationWallMat);

    // Clôtures Nord/Ouest/Est des ailes Boulevard & Centrale
    addOpenFenceZ(-20, -30, -14, darkMetalMat, lightMetalMat);
    addOpenFenceZ(-20, 14, 30, darkMetalMat, lightMetalMat);
    addOpenFenceX(-30, -20, 6.6, darkMetalMat, lightMetalMat);
    addOpenFenceX(-30, 9.4, 22, darkMetalMat, lightMetalMat);
    addOpenFenceX(30, -20, 6.6, darkMetalMat, lightMetalMat);
    addOpenFenceX(30, 9.4, 22, darkMetalMat, lightMetalMat);

    // Séparations internes avec 3 grands passages de 6.4m !
    // Façade Sud de la Gare (z = 2, ouverture centrale X: -3.2..3.2)
    addBox(-8.6, 0, 2, 10.8, 8.5, 0.7, stationWallMat);
    addBox(8.6, 0, 2, 10.8, 8.5, 0.7, stationWallMat);
    addBox(0.0, 3.8, 2, 6.4, 4.7, 0.7, stationWallMat);
    const gareSign = makeSignSprite("🚉 GARE CENTRALE D+ • HALL", "#00d4ff", "rgba(8,14,32,0.95)", 4.6);
    gareSign.position.set(0, 6.2, 2.7); scene.add(gareSign);

    // Séparations Parvis <-> Boulevard Ouest (x=-14, Z=2..22) et Parvis <-> Centrale Est (x=14, Z=2..22)
    addOpenFenceX(-14, 2, 7.8, darkMetalMat, lightMetalMat);
    addOpenFenceX(-14, 14.2, 22, darkMetalMat, lightMetalMat);
    addOpenFenceX(14, 2, 7.8, darkMetalMat, lightMetalMat);
    addOpenFenceX(14, 14.2, 22, darkMetalMat, lightMetalMat);

    // 3 Obstacles urbains naturels
    addNaturalDoor({ id: "door_n", name: "Grille Gare Centrale",  cost: 750,  x: 0.0,   z: 2.0,  w: 6.4, d: 1.0, zone: "hall",      style: "gate" });
    addNaturalDoor({ id: "door_w", name: "Barrage Boulevard Néon",cost: 1000, x: -14.0, z: 11.0, w: 1.0, d: 6.4, zone: "boulevard", style: "police" });
    addNaturalDoor({ id: "door_e", name: "Rideau Centrale PaP",   cost: 1500, x: 14.0,  z: 11.0, w: 1.0, d: 6.4, zone: "usine",     style: "shutter" });

    // 6 Barricades
    addBarricade("bar_1", -7,  22,  "z", -1, "start",     "u_s_sw",   concreteMat);
    addBarricade("bar_2", 7,   22,  "z", -1, "start",     "u_s_se",   concreteMat);
    addBarricade("bar_3", -8,  -26, "z", 1,  "hall",      "u_h_nw",   stationWallMat);
    addBarricade("bar_4", 8,   -26, "z", 1,  "hall",      "u_h_ne",   stationWallMat);
    addBarricade("bar_5", -30, 8,   "x", 1,  "boulevard", "u_b_bar",  concreteMat);
    addBarricade("bar_6", 30,  8,   "x", -1, "usine",     "u_e_bar",  concreteMat);

    // --- ZONE START : PARVIS & FONTAINE NÉON ---
    // Fontaine lumineuse au centre (super agréable pour tourner les zombies en 360° !)
    addBox(0, 0, 11.0, 3.0, 1.0, 3.0, concreteMat, { colH: 3.4 });
    addBox(0, 0.95, 11.0, 2.4, 0.14, 2.4, neonCyanMat, { solid: false, raycast: false });
    addBox(0, 1.0, 11.0, 0.7, 2.4, 0.7, lightMetalMat, { solid: false, raycast: false });
    const fOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), neonCyanMat);
    fOrb.position.set(0, 3.8, 11.0); scene.add(fOrb);
    animatedProps.push((dt) => { fOrb.rotation.y += dt * 1.6; });

    pushNode("u_s_center", 0.0, 0, 15.5, "start");
    pushNode("u_s_sw", -7.5, 0, 18.0, "start", ["u_s_center"]);
    pushNode("u_s_se", 7.5, 0, 18.0, "start", ["u_s_center"]);
    pushNode("u_s_nw", -6.5, 0, 6.5, "start", ["u_s_sw"]);
    pushNode("u_s_ne", 6.5, 0, 6.5, "start", ["u_s_se", "u_s_nw"]);
    pushNode("u_s_ngate", 0.0, 0, 4.5, "start", ["u_s_nw", "u_s_ne"]);
    pushNode("u_s_wgate", -11.6, 0, 11.0, "start", ["u_s_sw", "u_s_nw"]);
    pushNode("u_s_egate", 11.6, 0, 11.0, "start", ["u_s_se", "u_s_ne"]);

    // --- ZONE HALL : GRAND HALL DE GARE CATHÉDRALE + DOUBLE ESCALIER + MEZZANINE EN U ---
    // Arches métalliques au plafond (y = 8.8)
    for (let az = -22; az <= -2; az += 5) {
      addBox(0, 8.4, az, 28.0, 0.45, 0.55, darkMetalMat, { solid: false, raycast: false });
    }
    // Panneau géant lumineux
    const depSign = makeSignSprite("🚆 PROCHAIN TRAIN : ENFER — VOIE 666", "#facc15", "rgba(18,12,8,0.94)", 6.2);
    depSign.position.set(0, 7.2, -25.0); scene.add(depSign);

    // Mezzanine en U (y = 3.85) — tout est ouvert dessous (y = 0..3.50) !
    addBox(0.0, 3.55, -20.8, 27.2, 0.30, 6.6, roofMat);     // Pont Nord (Z: -24.1..-17.5)
    addBox(-11.7, 3.55, -12.5, 3.8, 0.30, 10.0, roofMat);   // Galerie Ouest (Z: -17.5..-7.5)
    addBox(11.7, 3.55, -12.5, 3.8, 0.30, 10.0, roofMat);    // Galerie Est (Z: -17.5..-7.5)
    // Garde-corps avec ouverture centrale au Nord pour sauter dans le hall !
    addBox(-7.2, 3.85, -17.6, 5.4, 0.90, 0.18, neonCyanMat, { colH: 0.9 });
    addBox(7.2, 3.85, -17.6, 5.4, 0.90, 0.18, neonCyanMat, { colH: 0.9 });
    addBox(-9.9, 3.85, -12.5, 0.18, 0.90, 9.8, darkMetalMat);
    addBox(9.9, 3.85, -12.5, 0.18, 0.90, 9.8, darkMetalMat);
    // Guichet central dans le hall
    addBox(0.0, 0, -10.5, 2.8, 1.4, 3.6, concreteMat, { colH: 3.4 });
    addBox(0.0, 1.4, -10.5, 2.9, 0.12, 3.7, neonCyanMat, { solid: false, raycast: false });

    pushNode("u_h_gate", 0.0, 0, -0.5, "hall");
    pushNode("u_h_w", -6.2, 0, -10.5, "hall", ["u_h_gate"]);
    pushNode("u_h_e", 6.2, 0, -10.5, "hall", ["u_h_gate"]);
    pushNode("u_h_nw", -8.0, 0, -23.0, "hall", ["u_h_w"]);
    pushNode("u_h_ne", 8.0, 0, -23.0, "hall", ["u_h_e", "u_h_nw"]);
    pushNode("u_h_mw", -11.7, 3.85, -13.0, "hall");
    pushNode("u_h_me", 11.7, 3.85, -13.0, "hall");
    pushNode("u_h_mnw", -11.2, 3.85, -20.5, "hall", ["u_h_mw"]);
    pushNode("u_h_mn", 0.0, 3.85, -20.5, "hall", ["u_h_mnw"]);
    pushNode("u_h_mne", 11.2, 3.85, -20.5, "hall", ["u_h_mn", "u_h_me"]);

    addStairsWithNav("st_uh_w", "hall", -11.7, -0.5, 0, 3.85, 0, -1, 2.8, 7.0, concreteMat, ["u_h_gate", "u_h_w"], ["u_h_mw"]);
    addStairsWithNav("st_uh_e", "hall", 11.7, -0.5, 0, 3.85, 0, -1, 2.8, 7.0, concreteMat, ["u_h_gate", "u_h_e"], ["u_h_me"]);

    // --- ZONE BOULEVARD (OUEST) : BUS DE VILLE & TOIT STATION-SERVICE ---
    addVehicle(-22.0, 3.5, 0, 0xeab308, true, false); // Bus jaune urbain !
    // Station-Service néon au Nord du boulevard (Z: -18.5..-10.5)
    addBox(-22.2, 3.55, -14.5, 13.4, 0.30, 8.0, redPaintMat); // Auvent walkable y = 3.85
    addBox(-28.4, 0, -18.0, 0.55, 3.55, 0.55, whiteMat);
    addBox(-16.0, 0, -18.0, 0.55, 3.55, 0.55, whiteMat);
    addBox(-28.4, 0, -11.0, 0.55, 3.55, 0.55, whiteMat);
    addBox(-16.0, 0, -11.0, 0.55, 3.55, 0.55, whiteMat);
    addBox(-22.2, 3.85, -18.4, 13.2, 0.25, 0.2, neonPinkMat, { solid: false, raycast: false });
    const gasSign = makeSignSprite("⛽ STATION D+ 24/7", "#ff006e", "rgba(38,6,20,0.94)", 3.8);
    gasSign.position.set(-22.2, 5.4, -10.4); scene.add(gasSign);

    pushNode("u_b_gate", -16.6, 0, 11.0, "boulevard");
    pushNode("u_b_bar", -27.5, 0, 8.0, "boulevard", ["u_b_gate"]);
    pushNode("u_b_s", -22.5, 0, 16.5, "boulevard", ["u_b_gate", "u_b_bar"]);
    pushNode("u_b_e", -17.0, 0, 2.0, "boulevard", ["u_b_gate"]);
    pushNode("u_b_w", -27.0, 0, 2.0, "boulevard", ["u_b_bar"]);
    pushNode("u_b_n", -22.0, 0, -13.5, "boulevard", ["u_b_e", "u_b_w"]);
    pushNode("u_b_roof", -22.2, 3.85, -14.5, "boulevard");

    addStairsWithNav("st_ub_gas", "boulevard", -17.2, -3.5, 0, 3.85, 0, -1, 2.6, 7.0, concreteMat, ["u_b_e", "u_b_n"], ["u_b_roof"]);
    addLadderWithNav("lad_ub_gas", "boulevard", -26.5, -10.42, 0, 3.85, 0, 1, -26.5, -12.4, ["u_b_w", "u_b_n"], ["u_b_roof"]);

    // --- ZONE USINE (EST) : CENTRALE ÉLECTRIQUE & PLATEFORME PACK-A-PUNCH ---
    addBox(22.2, 3.55, -14.5, 13.4, 0.30, 8.0, roofMat); // Plateforme Haute Tension y = 3.85
    addBox(16.0, 0, -18.0, 0.55, 3.55, 0.55, darkMetalMat);
    addBox(28.4, 0, -18.0, 0.55, 3.55, 0.55, darkMetalMat);
    addBox(16.0, 0, -11.0, 0.55, 3.55, 0.55, darkMetalMat);
    addBox(28.4, 0, -11.0, 0.55, 3.55, 0.55, darkMetalMat);
    // 2 Bobines Tesla géantes sur les coins de la centrale !
    [16.2, 28.2].forEach((tx) => {
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 4.6, 8), darkMetalMat);
      coil.position.set(tx, 6.1, -18.0); scene.add(coil);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.12, 6, 16), neonPurpleMat);
      ring.rotation.x = Math.PI / 2; ring.position.set(tx, 8.2, -18.0); scene.add(ring);
    });
    const elecSign = makeSignSprite("⚡ CENTRALE HAUTE TENSION", "#c084fc", "rgba(28,10,42,0.94)", 4.2);
    elecSign.position.set(22.2, 5.5, -10.4); scene.add(elecSign);

    pushNode("u_e_gate", 16.6, 0, 11.0, "usine");
    pushNode("u_e_bar", 27.5, 0, 8.0, "usine", ["u_e_gate"]);
    pushNode("u_e_s", 22.5, 0, 16.5, "usine", ["u_e_gate", "u_e_bar"]);
    pushNode("u_e_mid", 22.0, 0, -2.0, "usine", ["u_e_gate", "u_e_bar"]);
    pushNode("u_e_n", 22.0, 0, -14.0, "usine", ["u_e_mid"]);
    pushNode("u_e_roof", 22.2, 3.85, -14.5, "usine");

    addStairsWithNav("st_ue_pap", "usine", 17.2, -3.5, 0, 3.85, 0, -1, 2.6, 7.0, concreteMat, ["u_e_mid", "u_e_gate"], ["u_e_roof"]);
    addLadderWithNav("lad_ue_pap", "usine", 26.5, -10.42, 0, 3.85, 0, 1, 26.5, -12.4, ["u_e_mid", "u_e_n"], ["u_e_roof"]);

    linkNodes("u_s_ngate", "u_h_gate", { doorReq: "door_n" });
    linkNodes("u_s_wgate", "u_b_gate", { doorReq: "door_w" });
    linkNodes("u_s_egate", "u_e_gate", { doorReq: "door_e" });

    // Horizon skyline cyberpunk
    const skylineMat = new THREE.MeshLambertMaterial({ color: 0x131a2a });
    [
      [-50, -34, 14, 30, 12], [-28, -46, 14, 38, 12], [0, -48, 18, 42, 12], [28, -46, 14, 36, 12],
      [50, -30, 14, 32, 14], [52, 4, 14, 28, 14], [48, 32, 14, 34, 12], [22, 46, 14, 26, 12],
      [-6, 46, 16, 36, 12], [-30, 44, 14, 28, 12], [-50, 26, 14, 30, 12], [-52, 0, 14, 36, 14]
    ].forEach(([bx, bz, bw, bh, bd], idx) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), skylineMat);
      m.position.set(bx, bh / 2, bz); scene.add(m);
      const winMat = idx % 3 === 0 ? windowCyanMat : (idx % 3 === 1 ? windowGlowMat : neonPinkMat);
      for (let wy = 4; wy < bh - 3; wy += 4.8) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.16, 0.85, bd + 0.16), winMat);
        strip.position.set(bx, wy, bz); scene.add(strip);
      }
    });

    addLamp(0, 6.0, 11, 0x7dd3fc, 34, 38, false);
    addLamp(0, 7.6, -12, 0xffe4b5, 38, 42, false);
    addLamp(-22, 5.8, 12, 0xff99c8, 30, 34);
    addLamp(22, 5.8, 12, 0xc084fc, 30, 34);

    // 8 Stations plaquées contre murs/clôtures (ZÉRO recoin !)
    addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -12.8,y: 0,    z: 16.5,  color: "#38bdf8", icon: "💙" });
    addStation({ id: "box",     type: "box",                   name: "Boîte Mystère",       cost: 950,  x: 12.2, y: 0,    z: 16.5,  color: "#facc15", icon: "🎁" });
    addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: 0.0,  y: 3.85, z: -23.0, color: "#ef4444", icon: "❤️" });
    addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: -12.8,y: 0,    z: -14.0, color: "#f59e0b", icon: "📦" });
    addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -22.0,y: 0,    z: 20.9,  color: "#10b981", icon: "🔄" });
    addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -22.2,y: 3.85, z: -17.2, color: "#22c55e", icon: "⚡" });
    addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 22.0, y: 0,    z: 20.9,  color: "#f97316", icon: "🔥" });
    addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 22.2, y: 3.85, z: -17.0, color: "#c084fc", icon: "✨" });

    return {
      mapCfg,
      mapBounds: { minX: -29.2, maxX: 29.2, minZ: -25.2, maxZ: 21.2 },
      playerSpawns: getMapSpawns("urbain"),
      colliders, worldMeshes, doorObjects, barricadeObjects, stations, ladders, navNodes, animatedProps
    };
  }

  // =========================================================================
  // MAP 3 : 🚜 DOMAINE DE LA FERME MAUDITE (ARCHITECTURE 100% UNIQUE !)
  // =========================================================================
  const fieldGrassMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#3d592a", "#354f24", 32, 32) });
  const hillGrassMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#4b6e33", "#3f5d2a", 4, 6) });
  const dirtYardMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#6b5139", "#5c452f", 18, 18) });
  const barnRedMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#991b1b", "#5c0f0f", 2) });
  const houseStoneMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#a3a8b0", "#6f7580", 3, 2) });
  const tileRoofMat = new THREE.MeshLambertMaterial({ color: 0x7c2d12 });
  const haySlopeMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#d9a036", "#9a6d1c", 2) });

  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(210, 210), fieldGrassMat);
  outerGround.rotation.x = -Math.PI / 2;
  scene.add(outerGround); worldMeshes.push(outerGround);

  // Cour de ferme en terre battue + sol plancher de la Grange
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(62, 46), dirtYardMat);
  yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.02, -2);
  scene.add(yard);

  // Enceinte rurale aérée (barrières bois)
  addOpenFenceZ(22, -32, -9.4, trunkMat, plankMat);
  addOpenFenceZ(22, -6.6, 7.6, trunkMat, plankMat);
  addOpenFenceZ(22, 10.4, 32, trunkMat, plankMat);

  // Murs extérieurs de la Grande Grange Cathédrale (Nord, X: -16..16, Z: -26..2)
  addBox(-13.2, 0, -26, 5.6, 7.8, 0.65, barnRedMat);
  addBox(0.0, 0, -26, 15.2, 7.8, 0.65, barnRedMat);
  addBox(13.2, 0, -26, 5.6, 7.8, 0.65, barnRedMat);
  addBox(-16, 0, -12, 0.65, 7.8, 28, barnRedMat);
  addBox(16, 0, -12, 0.65, 7.8, 28, barnRedMat);
  // Façade Sud de la Grange (z = 2, porte géante de 6.4m centrée en x=3)
  addBox(-8.1, 0, 2, 15.8, 7.8, 0.65, barnRedMat);
  addBox(11.1, 0, 2, 9.8, 7.8, 0.65, barnRedMat);
  addBox(3.0, 3.6, 2, 6.4, 4.2, 0.65, barnRedMat);
  const barnSign = makeSignSprite("🏚️ GRANDE GRANGE MAUDITE", "#f59e0b", "rgba(38,14,8,0.94)", 4.4);
  barnSign.position.set(3.0, 6.0, 2.7); scene.add(barnSign);

  // Clôtures des ailes Moulin (Ouest) & Silos (Est)
  addOpenFenceZ(-18, -32, -16, trunkMat, plankMat);
  addOpenFenceZ(-18, 16, 32, trunkMat, plankMat);
  addOpenFenceX(-32, -18, 12.6, trunkMat, plankMat);
  addOpenFenceX(-32, 15.4, 22, trunkMat, plankMat);
  addOpenFenceX(32, -18, 7.6, trunkMat, plankMat);
  addOpenFenceX(32, 10.4, 22, trunkMat, plankMat);

  // Séparations Cour <-> Moulin (x=-16, Z=2..22) et Cour <-> Silos (x=16, Z=2..22)
  addOpenFenceX(-16, 2, 11.8, trunkMat, plankMat);
  addOpenFenceX(-16, 18.2, 22, trunkMat, plankMat);
  addOpenFenceX(16, 2, 5.8, trunkMat, plankMat);
  addOpenFenceX(16, 12.2, 22, trunkMat, plankMat);

  // 3 Obstacles ruraux naturels
  addNaturalDoor({ id: "door_n", name: "Portes de la Grange", cost: 750,  x: 3.0,  z: 2.0,  w: 6.4, d: 1.2, zone: "grange", style: "barn_doors" });
  addNaturalDoor({ id: "door_w", name: "Chariot du Moulin",   cost: 1000, x: -16,  z: 15.0, w: 1.4, d: 6.4, zone: "moulin", style: "cart" });
  addNaturalDoor({ id: "door_e", name: "Portail des Silos",   cost: 1500, x: 16,   z: 9.0,  w: 1.0, d: 6.4, zone: "silos",  style: "gate" });

  // 6 Barricades
  addBarricade("bar_1", -8,  22,  "z", -1, "start",  "f_s_sw",  darkWoodMat);
  addBarricade("bar_2", 9,   22,  "z", -1, "start",  "f_s_se",  darkWoodMat);
  addBarricade("bar_3", -9,  -26, "z", 1,  "grange", "f_g_nw",  barnRedMat);
  addBarricade("bar_4", 9,   -26, "z", 1,  "grange", "f_g_ne",  barnRedMat);
  addBarricade("bar_5", -32, 14,  "x", 1,  "moulin", "f_m_bar", darkWoodMat);
  addBarricade("bar_6", 32,  9,   "x", -1, "silos",  "f_e_bar", darkWoodMat);

  // --- ZONE START : CORPS DE FERME PLAQUÉ AU COIN N-O + PUITS CENTRAL ---
  // Maison de ferme en pierre collée au coin (-16, 2) -> ZÉRO recoin derrière !
  addBox(-11.2, 0, 6.2, 9.0, 3.45, 7.6, houseStoneMat);
  addBox(-11.2, 3.40, 6.2, 9.4, 0.25, 8.0, tileRoofMat); // Terrasse/Toit ferme walkable y = 3.65 !
  addBox(-11.2, 3.65, 2.3, 9.2, 0.85, 0.20, darkWoodMat);
  addBox(-15.6, 3.65, 6.2, 0.20, 0.85, 7.8, darkWoodMat);
  // Fenêtres chaleureuses sur la façade de la maison
  addBox(-6.68, 1.6, 7.5, 0.08, 1.2, 1.5, windowGlowMat, { solid: false, raycast: false });
  addBox(-9.5, 1.6, 10.04, 1.5, 1.2, 0.08, windowGlowMat, { solid: false, raycast: false });
  // Palier escalier Est collé à la façade Nord
  addBox(-5.3, 3.40, 3.8, 2.8, 0.25, 2.8, plankMat);
  const farmSign = makeSignSprite("🏡 CORPS DE FERME D+", "#f59e0b", "rgba(35,20,8,0.94)", 3.8);
  farmSign.position.set(-11.2, 5.2, 9.8); scene.add(farmSign);

  // Puits en pierre dans la grande cour ouverte Est
  const well = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 1.05, 10), houseStoneMat);
  well.position.set(5.5, 0.52, 11.0); scene.add(well); worldMeshes.push(well);
  addBox(4.5, 0, 11.0, 0.18, 2.6, 0.18, darkWoodMat, { solid: false, raycast: false });
  addBox(6.5, 0, 11.0, 0.18, 2.6, 0.18, darkWoodMat, { solid: false, raycast: false });
  addBox(5.5, 2.5, 11.0, 2.6, 0.34, 1.7, tileRoofMat, { solid: false, raycast: false });
  colliders.push({ minX: 4.2, maxX: 6.8, minY: 0, maxY: 3.4, minZ: 9.7, maxZ: 12.3, active: true });

  pushNode("f_s_center", 1.5, 0, 15.0, "start");
  pushNode("f_s_sw", -8.0, 0, 18.2, "start", ["f_s_center"]);
  pushNode("f_s_se", 9.0, 0, 18.2, "start", ["f_s_center"]);
  pushNode("f_s_ngate", 3.0, 0, 4.8, "start", ["f_s_center"]);
  pushNode("f_s_wgate", -13.4, 0, 15.0, "start", ["f_s_sw"]);
  pushNode("f_s_egate", 13.4, 0, 9.0, "start", ["f_s_se", "f_s_ngate"]);
  pushNode("f_s_roof", -10.5, 3.65, 6.2, "start");

  addStairsWithNav("st_f_house", "start", -5.2, 11.8, 0, 3.65, 0, -1, 2.4, 6.6, plankMat, ["f_s_center", "f_s_sw"], ["f_s_roof"]);

  // --- ZONE GRANGE : IMMENSE GRANGE CATHÉDRALE + RAMPE DE FOIN + FENIL EN U ---
  // Charpente haute en bois (y = 7.8..10.5)
  for (let gz = -22; gz <= -2; gz += 6) {
    addBox(0, 7.6, gz, 32.0, 0.45, 0.55, darkWoodMat, { solid: false, raycast: false });
  }
  // Fenil en hauteur (y = 3.6) : grand pont Nord + galerie Ouest
  addBox(0.0, 3.30, -20.5, 31.2, 0.30, 6.4, plankMat);    // Pont Nord (Z: -23.7..-17.3)
  addBox(-12.6, 3.30, -12.0, 5.8, 0.30, 10.6, plankMat);  // Galerie Ouest (Z: -17.3..-6.7)
  addBox(-9.8, 3.60, -12.0, 0.20, 0.85, 10.4, whiteMat);
  addBox(-4.8, 3.60, -17.4, 10.0, 0.85, 0.20, whiteMat);  // Ouvert côté Est/Centre pour sauter !
  // Tracteur rouge au centre de la grange (6m+ libres tout autour !)
  addVehicle(-1.0, -9.5, 0.35, 0xdc2626, false, true);

  pushNode("f_g_gate", 3.0, 0, -0.8, "grange");
  pushNode("f_g_w", -6.5, 0, -9.5, "grange", ["f_g_gate"]);
  pushNode("f_g_e", 7.2, 0, -9.5, "grange", ["f_g_gate"]);
  pushNode("f_g_nw", -9.0, 0, -23.0, "grange", ["f_g_w"]);
  pushNode("f_g_ne", 9.0, 0, -23.0, "grange", ["f_g_e", "f_g_nw"]);
  pushNode("f_g_loft_e", 11.8, 3.6, -20.5, "grange");
  pushNode("f_g_loft_n", 0.0, 3.6, -20.5, "grange", ["f_g_loft_e"]);
  pushNode("f_g_loft_w", -12.4, 3.6, -13.0, "grange", ["f_g_loft_n"]);

  // Rampe naturelle en bottes de foin dorées sur le côté Est !
  addNaturalHillSlope({
    prefix: "ramp_hay", zone: "grange",
    x0: 12.2, z0: -9.0, dirX: 0, dirZ: -1, y0: 0, y1: 3.6,
    width: 3.6, runLen: 8.2, topMat: haySlopeMat, sideMat: hayMat,
    botConnect: ["f_g_e", "f_g_gate"], topConnect: ["f_g_loft_e"]
  });
  addLadderWithNav("lad_f_loft", "grange", -12.4, -6.62, 0, 3.6, 0, 1, -12.4, -8.8, ["f_g_w", "f_g_gate"], ["f_g_loft_w"]);

  // --- ZONE MOULIN (OUEST) : COLLINE HERBEUSE NATURELLE & MOULIN À VENT GÉANT ---
  addBox(-24.0, 0, -7.8, 13.8, 3.5, 18.6, hillGrassMat);
  // Flancs verts vallonnés autour du plateau
  [[-31.0, -14, 2.4], [-31.0, -4, 2.3], [-17.0, -12, 2.2], [-28.5, 2.0, 2.2], [-18.2, 2.0, 2.0]].forEach(([rx, rz, rr]) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), fieldGrassMat);
    m.position.set(rx, rr * 0.65, rz); m.scale.set(1.3, 0.9, 1.3); scene.add(m);
  });

  // Grand Moulin en pierre au sommet de la colline + Pales géantes qui tournent !
  const millTower = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.7, 10.5, 10), houseStoneMat);
  millTower.position.set(-24.2, 3.5 + 5.25, -12.5); scene.add(millTower); worldMeshes.push(millTower);
  const millRoof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.0, 10), tileRoofMat);
  millRoof.position.set(-24.2, 3.5 + 11.8, -12.5); scene.add(millRoof);
  colliders.push({ minX: -27.0, maxX: -21.4, minY: 3.5, maxY: 14, minZ: -15.3, maxZ: -9.7, active: true });

  const blades = new THREE.Group();
  blades.position.set(-24.2, 3.5 + 8.6, -9.9);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.0, 0.14), plankMat);
    arm.position.set(Math.sin(i * Math.PI / 2) * 2.5, Math.cos(i * Math.PI / 2) * 2.5, 0);
    arm.rotation.z = -i * Math.PI / 2;
    blades.add(arm);
  }
  scene.add(blades);
  animatedProps.push((dt) => { blades.rotation.z += dt * 0.55; });

  const millSign = makeSignSprite("🌾 MOULIN DE LA COLLINE", "#facc15", "rgba(35,24,8,0.92)", 3.7);
  millSign.position.set(-24.2, 16.5, -12.5); scene.add(millSign);

  pushNode("f_m_gate", -18.5, 0, 15.0, "moulin");
  pushNode("f_m_bar", -29.2, 0, 14.0, "moulin", ["f_m_gate"]);
  pushNode("f_m_s", -24.0, 0, 19.0, "moulin", ["f_m_gate", "f_m_bar"]);
  pushNode("f_m_top", -24.0, 3.5, -3.5, "moulin");

  addNaturalHillSlope({
    prefix: "hill_mill", zone: "moulin",
    x0: -22.5, z0: 11.0, dirX: 0, dirZ: -1, y0: 0, y1: 3.5,
    width: 5.4, runLen: 9.5, topMat: hillGrassMat, sideMat: fieldGrassMat,
    botConnect: ["f_m_gate", "f_m_bar", "f_m_s"], topConnect: ["f_m_top"]
  });

  // --- ZONE SILOS (EST) : 3 SILOS GÉANTS & PASSERELLE PACK-A-PUNCH ---
  [19.5, 24.5, 29.5].forEach((sx) => {
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 13.0, 14), galvaSteelMat);
    silo.position.set(sx, 6.5, -15.5); scene.add(silo); worldMeshes.push(silo);
    const dome = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.2, 14), lightMetalMat);
    dome.position.set(sx, 14.1, -15.5); scene.add(dome);
    colliders.push({ minX: sx - 2.2, maxX: sx + 2.2, minY: 0, maxY: 14, minZ: -17.7, maxZ: -13.3, active: true });
  });
  // Passerelle acier haute devant les 3 silos (y = 3.8, Z: -13.2..-6.5)
  addBox(24.0, 3.50, -9.8, 13.6, 0.30, 6.8, lightMetalMat);
  addBox(17.6, 0, -6.8, 0.5, 3.5, 0.5, darkMetalMat);
  addBox(30.4, 0, -6.8, 0.5, 3.5, 0.5, darkMetalMat);
  const siloSign = makeSignSprite("🏭 COUR DES SILOS", "#c084fc", "rgba(25,14,38,0.92)", 3.5);
  siloSign.position.set(24.5, 6.2, -6.6); scene.add(siloSign);

  pushNode("f_e_gate", 18.6, 0, 9.0, "silos");
  pushNode("f_e_bar", 29.2, 0, 9.0, "silos", ["f_e_gate"]);
  pushNode("f_e_s", 24.0, 0, 16.5, "silos", ["f_e_gate", "f_e_bar"]);
  pushNode("f_e_mid", 24.0, 0, 0.5, "silos", ["f_e_gate", "f_e_bar"]);
  pushNode("f_e_top", 24.0, 3.8, -9.8, "silos");

  addStairsWithNav("st_fe_silo", "silos", 19.2, 0.8, 0, 3.8, 0, -1, 2.6, 7.3, plankMat, ["f_e_mid", "f_e_gate"], ["f_e_top"]);
  addLadderWithNav("lad_fe_silo", "silos", 28.2, -6.32, 0, 3.8, 0, 1, 28.2, -8.4, ["f_e_mid", "f_e_bar"], ["f_e_top"]);

  linkNodes("f_s_ngate", "f_g_gate", { doorReq: "door_n" });
  linkNodes("f_s_wgate", "f_m_gate", { doorReq: "door_w" });
  linkNodes("f_s_egate", "f_e_gate", { doorReq: "door_e" });

  // Horizon rural (collines, champs de blé & bosquets hors-map)
  const hillMat = new THREE.MeshLambertMaterial({ color: 0x2a401f });
  const wheatMat = new THREE.MeshLambertMaterial({ color: 0x8a6a24 });
  [[-56, -40, 24, 12], [0, -56, 30, 14], [56, -38, 24, 12], [58, 22, 24, 11], [-58, 24, 26, 12], [0, 52, 30, 12]].forEach(([hx, hz, hr, hh]) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 8), hillMat);
    hill.position.set(hx, hh / 2 - 1, hz); scene.add(hill);
  });
  [[-44, -14], [44, -14], [-40, 30], [40, 30]].forEach(([wx, wz]) => {
    const patch = new THREE.Mesh(new THREE.BoxGeometry(16, 0.9, 12), wheatMat);
    patch.position.set(wx, 0.45, wz); scene.add(patch);
  });
  [[-38, 16], [-38, -2], [38, 16], [38, -2], [-20, -34], [20, -34], [-20, 32], [20, 32]].forEach(([tx, tz]) => {
    addDeciduousTree(tx, tz, 1.35, false);
  });

  addLamp(4.5, 5.4, 14, 0xffd7a8, 34, 38);
  addLamp(0.0, 6.8, -11, 0xfdba74, 38, 42, false);
  addLamp(-24, 7.2, 2, 0xfef08a, 32, 36);
  addLamp(24, 6.2, 4, 0xfdba74, 32, 36);

  // 8 Stations plaquées (ZÉRO recoin !)
  addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -2.0, y: 0,    z: 3.0,   color: "#38bdf8", icon: "💙" });
  addStation({ id: "box",     type: "box",                   name: "Boîte Mystère",       cost: 950,  x: 14.4, y: 0,    z: 16.5,  color: "#facc15", icon: "🎁" });
  addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: 0.0,  y: 3.6,  z: -22.8, color: "#ef4444", icon: "❤️" });
  addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: -14.8,y: 0,    z: -12.0, color: "#f59e0b", icon: "📦" });
  addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -24.0,y: 0,    z: 20.9,  color: "#10b981", icon: "🔄" });
  addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -29.8,y: 3.5,  z: -4.5,  color: "#22c55e", icon: "⚡" });
  addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 24.0, y: 0,    z: 20.9,  color: "#f97316", icon: "🔥" });
  addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 24.5, y: 3.8,  z: -12.2, color: "#c084fc", icon: "✨" });

  return {
    mapCfg,
    mapBounds: { minX: -31.2, maxX: 31.2, minZ: -25.2, maxZ: 21.2 },
    playerSpawns: getMapSpawns("ferme"),
    colliders, worldMeshes, doorObjects, barricadeObjects, stations, ladders, navNodes, animatedProps
  };
}
