import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

// --- MÉTADONNÉES DES 3 CARTES UNIQUES ---
export const MAPS = {
  nore: {
    id: "nore",
    zombieTheme: "nore",
    name: "Amateurs de D+ (Montagne Noire)",
    icon: "🏔️",
    desc: "Cabane La Gachal, colline naturelle de la Croix de Prat, Gorge & Passerelle de Mazamet, sommet du Pic de Nore.",
    sky: 0x061224,
    fog: 0x0d213d,
    fogNear: 28,
    fogFar: 112,
    ambientSky: 0x6789b8,
    ambientGround: 0x1e293b,
    sunCol: 0xe0f2fe,
    sunInt: 0.78
  },
  urbain: {
    id: "urbain",
    zombieTheme: "bunker",
    name: "Néo-Gare & Toits Cyberpunk",
    icon: "🏙️",
    desc: "Passerelle néon dès le spawn, Grand Hall à double mezzanine & pont suspendu, rampe Parking-Héliport & Centrale Tesla.",
    sky: 0x060a16,
    fog: 0x0c1324,
    fogNear: 28,
    fogFar: 108,
    ambientSky: 0x566b96,
    ambientGround: 0x111827,
    sunCol: 0xdbeafe,
    sunInt: 0.64
  },
  ferme: {
    id: "ferme",
    zombieTheme: "labo",
    name: "Domaine de la Ferme Maudite",
    icon: "🚜",
    desc: "Cour & toit du corps de ferme, Grande Grange & clocher, colline traversante du Moulin géant & double passerelle des Silos.",
    sky: 0x180f1f,
    fog: 0x22162b,
    fogNear: 28,
    fogFar: 110,
    ambientSky: 0x8d6a7b,
    ambientGround: 0x1e150e,
    sunCol: 0xfed7aa,
    sunInt: 0.72
  }
};

export function getMapSpawns(mapId) {
  if (mapId === "urbain") {
    return [
      { x: 0.0,  y: 0, z: 21.0, yaw: 0 },
      { x: -3.2, y: 0, z: 21.0, yaw: 0 },
      { x: 3.2,  y: 0, z: 21.0, yaw: 0 },
      { x: 0.0,  y: 0, z: 18.6, yaw: 0 },
      { x: -3.2, y: 0, z: 18.6, yaw: 0 },
      { x: 3.2,  y: 0, z: 18.6, yaw: 0 }
    ];
  }
  if (mapId === "ferme") {
    return [
      { x: 0.0,  y: 0, z: 18.0, yaw: 0 },
      { x: -3.0, y: 0, z: 18.0, yaw: 0 },
      { x: 3.0,  y: 0, z: 18.0, yaw: 0 },
      { x: 0.0,  y: 0, z: 15.2, yaw: 0 },
      { x: -3.0, y: 0, z: 15.2, yaw: 0 },
      { x: 3.0,  y: 0, z: 15.2, yaw: 0 }
    ];
  }
  // Montagne Noire — clairière face à La Gachal
  return [
    { x: -6.0, y: 0, z: 18.5, yaw: 0 },
    { x: -9.0, y: 0, z: 18.5, yaw: 0 },
    { x: -3.0, y: 0, z: 18.5, yaw: 0 },
    { x: -6.0, y: 0, z: 20.6, yaw: 0 },
    { x: -9.0, y: 0, z: 20.6, yaw: 0 },
    { x: -3.0, y: 0, z: 20.6, yaw: 0 }
  ];
}

// --- TEXTURES PROCÉDURALES ---
function makeGroundTex(c1, c2, repeatX = 24, repeatY = 24) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = c1; g.fillRect(0, 0, 128, 128);
  g.fillStyle = c2; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  for (let i = 0; i < 200; i++) {
    g.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.07)";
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
      g.fillStyle = (r + x) % 3 === 0 ? "rgba(0,0,0,0.09)" : "rgba(255,255,255,0.04)";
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
// CONSTRUCTEUR PRINCIPAL DES 3 CARTES UNIQUES & BLINDÉES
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
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const darkRockMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const redPaintMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
  const brightRedMat = new THREE.MeshLambertMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.55 });
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  const hazardMat = new THREE.MeshLambertMaterial({ map: makeHazardTex() });
  const hayMat = new THREE.MeshLambertMaterial({ color: 0xd9a036 });

  // --- GRAPHE DE NAVIGATION STRICT ---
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

  // --- HELPERS GÉOMÉTRIQUES BLINDÉS ANTI-OOB ---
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

  // Clôtures & murs périmétriques : collider montant à 30m -> ZERO sortie de map possible !
  function addOpenFenceZ(z, x1, x2, postMat, railMat, height = 2.6, maxColY = 30) {
    const len = x2 - x1;
    if (len < 0.25) return;
    const cx = (x1 + x2) / 2;
    const postCount = Math.max(2, Math.ceil(len / 3.2) + 1);
    for (let i = 0; i < postCount; i++) {
      const px = x1 + (i / (postCount - 1)) * len;
      addBox(px, 0, z, 0.28, height, 0.28, postMat, { solid: false, raycast: false });
    }
    [0.55, 1.35, 2.15].forEach((ry) => {
      if (ry < height) addBox(cx, ry, z, len, 0.16, 0.16, railMat, { solid: false, raycast: false });
    });
    colliders.push({ minX: x1, maxX: x2, minY: -2, maxY: maxColY, minZ: z - 0.36, maxZ: z + 0.36, active: true });
  }

  function addOpenFenceX(x, z1, z2, postMat, railMat, height = 2.6, maxColY = 30) {
    const len = z2 - z1;
    if (len < 0.25) return;
    const cz = (z1 + z2) / 2;
    const postCount = Math.max(2, Math.ceil(len / 3.2) + 1);
    for (let i = 0; i < postCount; i++) {
      const pz = z1 + (i / (postCount - 1)) * len;
      addBox(x, 0, pz, 0.28, height, 0.28, postMat, { solid: false, raycast: false });
    }
    [0.55, 1.35, 2.15].forEach((ry) => {
      if (ry < height) addBox(x, ry, cz, 0.16, 0.16, len, railMat, { solid: false, raycast: false });
    });
    colliders.push({ minX: x - 0.36, maxX: x + 0.36, minY: -2, maxY: maxColY, minZ: z1, maxZ: z2, active: true });
  }

  // Mur rocheux / falaise naturelle séparant deux zones (hauteur visuelle organique + mur invisible 30m)
  function addRockRidgeX(x, z1, z2, mat = rockMat, snowCap = false) {
    const len = z2 - z1;
    const cz = (z1 + z2) / 2;
    addBox(x, 0, cz, 1.0, 3.2, len, mat, { solid: false });
    const count = Math.max(3, Math.ceil(len / 3.4));
    for (let i = 0; i <= count; i++) {
      const pz = z1 + (i / count) * len;
      const r = 1.35 + (i % 3) * 0.32;
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), i % 2 === 0 ? mat : darkRockMat);
      m.position.set(x, r * 0.8 + 1.8, pz);
      m.scale.set(0.75, 1.15, 1.25);
      scene.add(m);
      if (snowCap) {
        const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.65, 0), leafSnow);
        cap.position.set(x, r * 1.45 + 2.0, pz);
        scene.add(cap);
      }
    }
    colliders.push({ minX: x - 0.65, maxX: x + 0.65, minY: -2, maxY: 30, minZ: z1, maxZ: z2, active: true });
  }

  function addRockRidgeZ(z, x1, x2, mat = rockMat, snowCap = false) {
    const len = x2 - x1;
    const cx = (x1 + x2) / 2;
    addBox(cx, 0, z, len, 3.2, 1.0, mat, { solid: false });
    const count = Math.max(2, Math.ceil(len / 3.2));
    for (let i = 0; i <= count; i++) {
      const px = x1 + (i / count) * len;
      const r = 1.3 + (i % 2) * 0.35;
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mat);
      m.position.set(px, r * 0.8 + 1.7, z);
      m.scale.set(1.2, 1.1, 0.75);
      scene.add(m);
      if (snowCap) {
        const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.65, 0), leafSnow);
        cap.position.set(px, r * 1.4 + 1.9, z);
        scene.add(cap);
      }
    }
    colliders.push({ minX: x1, maxX: x2, minY: -2, maxY: 30, minZ: z - 0.65, maxZ: z + 0.65, active: true });
  }

  // Escalier fluide (marches <= 0.28m) + 3 nœuds navNodes exacts
  function addStairsWithNav(prefix, zone, x0, z0, y0, y1, dirX, dirZ, width, runLen, mat, botConnect = [], topConnect = []) {
    const steps = Math.max(8, Math.ceil((y1 - y0) / 0.26));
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

  // Vraie colline / rampe naturelle ou béton inclinée (visuel lisse + micro-marches <= 0.22m ultra-fluides)
  function addNaturalHillSlope({ prefix, zone, x0, z0, dirX, dirZ, y0 = 0, y1 = 3.6, width = 5.4, runLen = 9.0, topMat, sideMat, organicSides = true, botConnect = [], topConnect = [] }) {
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

    const steps = Math.max(15, Math.ceil((y1 - y0) / 0.22));
    const stepH = (y1 - y0) / steps;
    const stepD = runLen / steps;
    for (let i = 0; i < steps; i++) {
      const sy = y0 + (i + 1) * stepH;
      const sx = x0 + dirX * (i + 0.5) * stepD;
      const sz = z0 + dirZ * (i + 0.5) * stepD;
      const bw = Math.abs(dirX) > 0 ? stepD + 0.08 : width;
      const bd = Math.abs(dirZ) > 0 ? stepD + 0.08 : width;
      colliders.push({
        minX: sx - bw / 2, maxX: sx + bw / 2,
        minY: y0, maxY: sy,
        minZ: sz - bd / 2, maxZ: sz + bd / 2,
        active: true, isStep: true
      });
      if (i % 2 === 1) {
        const fill = new THREE.Mesh(new THREE.BoxGeometry(bw * 1.04, Math.max(0.2, sy - 0.18), bd * 1.04), sideMat);
        fill.position.set(sx, (sy - 0.18) / 2, sz);
        scene.add(fill);
      }
      if (organicSides && i % 3 === 1) {
        const perpX = -dirZ, perpZ = dirX;
        [-1, 1].forEach((side) => {
          const r = 0.8 + (i / steps) * 0.72;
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

    const footX = x + faceX * 0.85;
    const footZ = z + faceZ * 0.85;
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

    addBox(cx, y - 0.26, z, len + 0.5, 0.26, width, gratingMat);

    const pylonH = 3.2;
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
      const yMidSag = y + 1.58;

      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x1, yTopEnd, zEdge),
        new THREE.Vector3(cx, yMidSag, zEdge),
        new THREE.Vector3(x2, yTopEnd, zEdge)
      );
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.065, 6, false), cableMat));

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

      // Garde-corps joueur (empêche de tomber involontairement de la passerelle)
      colliders.push({
        minX: x1 + 0.1, maxX: x2 - 0.1, minY: y, maxY: y + 1.15,
        minZ: zEdge - 0.09, maxZ: zEdge + 0.09, active: true, playerOnly: true
      });
    });

    const frameCount = 7;
    for (let i = 1; i <= frameCount; i++) {
      const t = i / (frameCount + 1);
      const fx = x1 + len * t;
      const yEnd = y + pylonH - 0.22;
      const yMid = y + 1.58;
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

    const passSign = makeSignSprite("🌉 PASSERELLE DE MAZAMET", "#38bdf8", "rgba(8,20,38,0.92)", 3.9);
    passSign.position.set(cx, y + 3.55, z);
    scene.add(passSign);
  }

  // Porte / Obstacle naturel : collider maxY = 30 tant qu'elle est verrouillée (impossible de sauter par-dessus !)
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
      addPart(new THREE.BoxGeometry(w, 3.4, d), darkMetalMat, x, 1.7, z);
      for (let py = 0.45; py < 3.2; py += 0.52) {
        addPart(new THREE.BoxGeometry(w + 0.08, 0.14, d + 0.08), lightMetalMat, x, py, z);
      }
      addPart(new THREE.BoxGeometry(w + 0.12, 0.32, d + 0.12), hazardMat, x, 0.22, z);
    } else if (style === "gate") {
      const posts = 7;
      for (let i = 0; i < posts; i++) {
        const off = -span / 2 + 0.35 + (i / (posts - 1)) * (span - 0.7);
        addPart(new THREE.BoxGeometry(0.14, 2.9, 0.14), darkMetalMat, isWideX ? x + off : x, 1.45, isWideX ? z : z + off);
      }
      addPart(new THREE.BoxGeometry(isWideX ? span : 0.18, 0.2, isWideX ? 0.18 : span), hazardMat, x, 1.45, z);
      addPart(new THREE.BoxGeometry(isWideX ? span : 0.16, 0.16, isWideX ? 0.16 : span), darkMetalMat, x, 2.75, z);
    } else if (style === "barn_doors") {
      addPart(new THREE.BoxGeometry(w, 3.5, d), redPaintMat, x, 1.75, z);
      addPart(new THREE.BoxGeometry(w + 0.12, 0.26, d + 0.12), whiteMat, x, 1.75, z);
      addPart(new THREE.BoxGeometry(isWideX ? 0.28 : w + 0.14, 3.5, isWideX ? d + 0.14 : 0.28), darkWoodMat, x, 1.75, z);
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

    const sign = makeSignSprite(`🔓 ${name} — ${cost} PTS`, "#facc15", "rgba(12,16,30,0.94)", 3.7);
    sign.position.set(x, 2.7, z);
    grp.add(sign);
    scene.add(grp);

    const col = {
      minX: x - w / 2, maxX: x + w / 2,
      minY: -2, maxY: 30,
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

  // Barricade intégrée au décor avec blindage anti-sortie maxY = 30
  function addBarricade(id, x, z, axis, inwardSign, zone, entryNodeId, frameMat) {
    const openW = 2.8;
    const grp = new THREE.Group();
    const isZWall = axis === "z";

    if (isZWall) {
      addBox(x, 0, z, openW, 0.85, 0.68, frameMat);
      addBox(x - openW / 2 - 0.20, 0, z, 0.40, 3.0, 0.75, frameMat, { colH: 30 });
      addBox(x + openW / 2 + 0.20, 0, z, 0.40, 3.0, 0.75, frameMat, { colH: 30 });
      addBox(x, 2.8, z, openW + 0.80, 0.38, 0.75, frameMat, { solid: false });
      colliders.push({
        minX: x - openW / 2 - 0.1, maxX: x + openW / 2 + 0.1, minY: 0.5, maxY: 30,
        minZ: z - 0.58, maxZ: z + 0.58, active: true, playerOnly: true
      });
    } else {
      addBox(x, 0, z, 0.68, 0.85, openW, frameMat);
      addBox(x, 0, z - openW / 2 - 0.20, 0.75, 3.0, 0.40, frameMat, { colH: 30 });
      addBox(x, 0, z + openW / 2 + 0.20, 0.75, 3.0, 0.40, frameMat, { colH: 30 });
      addBox(x, 2.8, z, 0.75, 0.38, openW + 0.80, frameMat, { solid: false });
      colliders.push({
        minX: x - 0.58, maxX: x + 0.58, minY: 0.5, maxY: 30,
        minZ: z - openW / 2 - 0.1, maxZ: z + openW / 2 + 0.1, active: true, playerOnly: true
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
    lamp.position.set(x + (isZWall ? 0 : inwardSign * 0.45), 2.74, z + (isZWall ? inwardSign * 0.45 : 0));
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
      new THREE.BoxGeometry(isBox ? 2.2 : 1.25, isBox ? 0.92 : 2.25, isBox ? 1.05 : 1.05),
      new THREE.MeshLambertMaterial({ color: isBox ? 0x78350f : 0x1e293b })
    );
    body.position.y = isBox ? 0.46 : 1.12;
    g.add(body);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(isBox ? 2.3 : 1.32, 0.24, isBox ? 1.12 : 1.12),
      new THREE.MeshBasicMaterial({ color: colHex })
    );
    trim.position.y = isBox ? 0.94 : 2.22;
    g.add(trim);

    if (isBox || isPap) {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.44, 24, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.y = 12;
      g.add(beam);
    }

    const sp = makeSignSprite(`${st.icon} ${st.name} (${st.cost})`, st.color);
    sp.position.y = isBox ? 2.0 : 3.0;
    g.add(sp);
    scene.add(g);

    // Collider anti-perchoir haut (4.5m) pour empêcher tout glitch sur les machines !
    const hw = isBox ? 1.15 : 0.68;
    colliders.push({
      minX: st.x - hw, maxX: st.x + hw, minY: st.y, maxY: st.y + 4.5,
      minZ: st.z - 0.58, maxZ: st.z + 0.58, active: true
    });
  }

  function addLamp(x, y, z, col = 0xffe4b5, intensity = 30, dist = 38, withPole = true) {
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

  function addPineTree(x, z, scale = 1.0, snowy = false, solid = false) {
    if (solid) addBox(x, 0, z, 0.6 * scale, 2.8 * scale, 0.6 * scale, trunkMat, { colH: 4.5 });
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

  function addDeciduousTree(x, z, scale = 1.0) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.34 * scale, 2.8 * scale, 6), trunkMat);
    tr.position.set(x, 1.4 * scale, z); scene.add(tr);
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
    }

    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
    const isRot = Math.abs(Math.sin(rotY)) > 0.5;
    const chW = isRot ? hd : hw;
    const chD = isRot ? hw : hd;
    colliders.push({ minX: x - chW, maxX: x + chW, minY: 0, maxY: 4.5, minZ: z - chD, maxZ: z + chD, active: true });
  }

  // =========================================================================
  // MAP 1 : 🏔️ AMATEURS DE D+ — MONTAGNE NOIRE (RELIEF ALPIN COMPLET)
  // Layout unique : Circuit montagnard en 4 secteurs avec dénivelé omniprésent
  // =========================================================================
  if (mapCfg.id === "nore") {
    const snowMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#cbd5e1", "#b5c6da", 32, 32) });
    const snowSlopeMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#e2e8f0", "#cbd5e1", 4, 6) });
    const trailDirtMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#6e5843", "#5c4835", 8, 8) });
    const chaletWoodMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#7c4a21", "#4b2b11", 2) });
    const slateRoofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(230, 230), snowMat);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground); worldMeshes.push(ground);

    // Sentiers GR / Trail balisés qui serpentent sur le relief
    addBox(-14.0, 0.02, 11.0, 4.2, 0.03, 24.0, trailDirtMat, { solid: false, raycast: false });
    addBox(6.0, 0.02, 15.0, 38.0, 0.03, 4.0, trailDirtMat, { solid: false, raycast: false });
    addBox(14.0, 0.02, -10.0, 4.4, 0.03, 30.0, trailDirtMat, { solid: false, raycast: false });

    // Enceinte montagnarde hermétique (X: -32..32, Z: -26..24, maxColY = 30 !)
    // Sud (z = 24) avec bar_1 (x=-22), bar_2 (x=-4), bar_5 (x=20)
    addOpenFenceZ(24, -32, -23.5, trunkMat, chaletWoodMat);
    addOpenFenceZ(24, -20.5, -5.5, trunkMat, chaletWoodMat);
    addOpenFenceZ(24, -2.5, 18.5, trunkMat, chaletWoodMat);
    addOpenFenceZ(24, 21.5, 32, trunkMat, chaletWoodMat);
    // Nord (z = -26) avec bar_6 (x=14)
    addOpenFenceZ(-26, -32, 12.5, trunkMat, chaletWoodMat);
    addOpenFenceZ(-26, 15.5, 32, trunkMat, chaletWoodMat);
    // Ouest (x = -32) avec bar_3 (z=-10)
    addOpenFenceX(-32, -26, -11.5, trunkMat, chaletWoodMat);
    addOpenFenceX(-32, -8.5, 24, trunkMat, chaletWoodMat);
    // Est (x = 32) avec bar_4 (z=14)
    addOpenFenceX(32, -26, 12.5, trunkMat, chaletWoodMat);
    addOpenFenceX(32, 15.5, 24, trunkMat, chaletWoodMat);

    // Séparations naturelles entre les 4 secteurs (TOUTES blindées maxY = 30)
    // Z = 4 : start <-> croix (door_w à x=-14), crête rocheuse X:0..6, pic <-> nore (door_n à x=18)
    addOpenFenceZ(4, -32, -17.2, trunkMat, chaletWoodMat);
    addOpenFenceZ(4, -10.8, 0, trunkMat, chaletWoodMat);
    addRockRidgeZ(4, 0, 6, rockMat, true);
    addOpenFenceZ(4, 6, 14.8, trunkMat, chaletWoodMat);
    addOpenFenceZ(4, 21.2, 32, trunkMat, chaletWoodMat);
    // X = 6 (Z: 4..24) : start <-> pic (door_e à z=14)
    addOpenFenceX(6, 4, 10.8, trunkMat, chaletWoodMat);
    addOpenFenceX(6, 17.2, 24, trunkMat, chaletWoodMat);
    // X = 0 (Z: -26..4) : grande crête rocheuse entre croix & gorge nore
    addRockRidgeX(0, -26, 4, rockMat, true);

    // 3 Obstacles naturels
    addNaturalDoor({ id: "door_w", name: "Troncs — Croix de Prat",  cost: 750,  x: -14.0, z: 4.0,  w: 6.4, d: 1.5, zone: "croix", style: "logs" });
    addNaturalDoor({ id: "door_e", name: "Barrière — Combe Mazamet",cost: 1000, x: 6.0,   z: 14.0, w: 1.5, d: 6.4, zone: "pic",   style: "onf" });
    addNaturalDoor({ id: "door_n", name: "Éboulement — Pic de Nore",cost: 1500, x: 18.0,  z: 4.0,  w: 6.4, d: 1.5, zone: "nore",  style: "rocks" });

    // 6 Barricades intégrées dans le périmètre rocheux/bois
    addBarricade("bar_1", -22, 24,  "z", -1, "start", "n_s_sw",   rockMat);
    addBarricade("bar_2", -4,  24,  "z", -1, "start", "n_s_se",   rockMat);
    addBarricade("bar_3", -32, -10, "x", 1,  "croix", "n_c_bar",  rockMat);
    addBarricade("bar_4", 32,  14,  "x", -1, "pic",   "n_p_bar1", rockMat);
    addBarricade("bar_5", 20,  24,  "z", -1, "pic",   "n_p_bar2", rockMat);
    addBarricade("bar_6", 14,  -26, "z", 1,  "nore",  "n_n_bar",  rockMat);

    // --- SECTEUR START : 🦌 CABANE DE CHASSEURS "LA GACHAL" ---
    // RDC spacieux (X: -20..-10, Z: 8..16)
    addBox(-18.4, 0, 16, 3.2, 3.5, 0.45, chaletWoodMat);
    addBox(-11.6, 0, 16, 3.2, 3.5, 0.45, chaletWoodMat);
    addBox(-15.0, 2.75, 16, 3.6, 0.75, 0.45, chaletWoodMat);
    addBox(-15.0, 0, 8, 10.0, 3.5, 0.45, chaletWoodMat);
    addBox(-20.0, 0, 12, 0.45, 3.5, 8.0, chaletWoodMat);
    addBox(-10.0, 0, 9.1, 0.45, 3.5, 2.2, chaletWoodMat);
    addBox(-10.0, 0, 14.9, 0.45, 3.5, 2.2, chaletWoodMat);
    addBox(-10.0, 2.75, 12, 0.45, 0.75, 3.6, chaletWoodMat);
    // Cheminée pierre chaude plaquée mur Ouest
    addBox(-19.1, 0, 10.2, 1.3, 3.4, 1.6, rockMat);
    addBox(-18.4, 0.4, 10.2, 0.16, 0.9, 0.85, new THREE.MeshBasicMaterial({ color: 0xf97316 }), { solid: false, raycast: false });
    addBox(-9.74, 1.5, 14.9, 0.08, 1.1, 1.3, windowGlowMat, { solid: false, raycast: false });

    // Balcon panoramique La Gachal (y = 3.6) + palier escalier Ouest
    addBox(-14.8, 3.25, 12.2, 11.2, 0.35, 9.6, chaletWoodMat);
    addBox(-22.0, 3.25, 8.8, 3.2, 0.35, 2.8, chaletWoodMat);
    addBox(-20.3, 3.60, 13.6, 0.20, 0.90, 6.8, plankMat);
    addBox(-16.1, 3.60, 7.5, 14.0, 0.90, 0.20, plankMat);
    addBox(-23.5, 3.60, 8.8, 0.20, 0.90, 2.7, plankMat);
    addBox(-17.0, 3.60, 16.9, 6.4, 0.90, 0.20, plankMat); // Sud-Est ouvert pour sauter !

    // Étage supérieur & Toit Guetteur (y = 6.6)
    addBox(-15.0, 3.60, 11.8, 5.0, 2.70, 4.6, chaletWoodMat);
    addBox(-15.0, 6.30, 11.8, 5.6, 0.30, 5.2, slateRoofMat);
    addBox(-15.0, 6.60, 9.3, 5.4, 0.55, 0.22, plankMat);
    const gachalSign = makeSignSprite("🦌 LA GACHAL • 1211m", "#38bdf8", "rgba(10,20,38,0.94)", 3.9);
    gachalSign.position.set(-15.0, 7.9, 14.5); scene.add(gachalSign);

    // Feu de camp montagnard
    const fireLight = new THREE.PointLight(0xf97316, 26, 20, 1.5);
    fireLight.position.set(-1.5, 1.3, 14.2); scene.add(fireLight);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.0, 6), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    flame.position.set(-1.5, 0.55, 14.2); scene.add(flame);
    const fireRing = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.25, 10), darkRockMat);
    fireRing.position.set(-1.5, 0.12, 14.2); scene.add(fireRing);
    let fireT = 0;
    animatedProps.push((dt) => {
      fireT += dt * 9;
      flame.scale.set(1 + Math.sin(fireT) * 0.12, 0.95 + Math.cos(fireT * 1.3) * 0.18, 1);
      fireLight.intensity = 24 + Math.sin(fireT * 1.7) * 5;
    });

    // Petite butte rocheuse naturelle dans la clairière (relief doux traversable)
    addBox(-27.0, 0, 12.0, 5.4, 0.35, 7.0, snowSlopeMat, { isStep: true });

    // --- SECTEUR CROIX : ✝️ COLLINE NATURELLE DE LA CROIX DE PRAT ---
    addBox(-15.0, 0, -17.0, 18.0, 3.8, 12.0, rockMat);
    addBox(-15.0, 3.74, -17.0, 18.2, 0.14, 12.2, snowSlopeMat, { solid: false, raycast: false });
    [[-24.2, -21, 2.5], [-24.2, -13, 2.4], [-5.8, -21, 2.3], [-5.8, -13, 2.2], [-20.5, -10.8, 2.2], [-9.2, -10.8, 2.1]].forEach(([rx, rz, rr]) => {
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), rockMat);
      b.position.set(rx, rr * 0.72, rz); b.scale.set(1.2, 1.0, 1.2); scene.add(b);
      const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(rr * 0.65, 0), leafSnow);
      cap.position.set(rx, rr * 1.34, rz); scene.add(cap);
    });
    // Grande Croix de Prat + Cercle Rouge Lumineux
    addBox(-15.0, 3.8, -20.8, 0.55, 8.2, 0.55, galvaSteelMat);
    addBox(-15.0, 8.8, -20.8, 4.4, 0.50, 0.50, galvaSteelMat);
    const croixRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.18, 10, 26), brightRedMat);
    croixRing.position.set(-15.0, 9.05, -20.8); scene.add(croixRing);
    const croixGlow = new THREE.PointLight(0xef4444, 20, 18, 1.5);
    croixGlow.position.set(-15.0, 9.05, -19.5); scene.add(croixGlow);
    const croixSign = makeSignSprite("✝️ CROIX DE PRAT", "#ef4444", "rgba(32,10,16,0.92)", 3.5);
    croixSign.position.set(-15.0, 12.6, -20.8); scene.add(croixSign);

    // --- SECTEUR PIC (BAS) : ⛰️ COMBE DE MAZAMET & TERRASSE ROCHEUSE ---
    addBox(26.5, 0, 8.5, 9.6, 2.4, 7.6, rockMat);
    addBox(26.5, 2.34, 8.5, 9.8, 0.12, 7.8, snowSlopeMat, { solid: false, raycast: false });
    const combeSign = makeSignSprite("⛰️ COMBE DE MAZAMET", "#10b981", "rgba(8,28,20,0.92)", 3.4);
    combeSign.position.set(26.5, 4.8, 8.5); scene.add(combeSign);

    // --- SECTEUR NORE : 🌉 GORGE, PASSERELLE DE MAZAMET & SOMMET DU PIC DE NORE ---
    // Falaise Ouest (Belvédère d'Hautpoul, y = 3.8)
    addBox(4.4, 0, -13.0, 7.6, 3.8, 14.0, rockMat);
    addBox(4.4, 3.74, -13.0, 7.8, 0.12, 14.2, snowSlopeMat, { solid: false, raycast: false });
    // Falaise Est (Sommet du Pic de Nore, y = 3.8)
    addBox(25.9, 0, -14.0, 11.0, 3.8, 16.0, rockMat);
    addBox(25.9, 3.74, -14.0, 11.2, 0.12, 16.2, snowSlopeMat, { solid: false, raycast: false });
    // La vraie Passerelle de Mazamet suspendue au-dessus de la gorge !
    buildPasserelleMazamet({ x1: 8.2, x2: 20.4, y: 3.8, z: -13.0, width: 3.2 });

    // Tour Relais géante du Pic de Nore (rouge & blanche) + plateforme haute (y = 6.8)
    for (let s = 0; s < 6; s++) {
      const colMat = s % 2 === 0 ? redPaintMat : whiteMat;
      const rBot = 1.5 - s * 0.2;
      const rTop = 1.5 - (s + 1) * 0.2;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.25, rTop), rBot, 3.8, 8), colMat);
      seg.position.set(27.4, 3.8 + s * 3.8 + 1.9, -18.5);
      scene.add(seg);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff0033 }));
    beacon.position.set(27.4, 27.0, -18.5); scene.add(beacon);
    let beaconT = 0;
    animatedProps.push((dt) => { beaconT += dt * 4.5; beacon.visible = Math.sin(beaconT) > -0.2; });
    addBox(27.0, 6.50, -18.2, 4.8, 0.30, 4.8, darkMetalMat);
    const picSign = makeSignSprite("📡 PIC DE NORE • 1211m", "#ef4444", "rgba(35,8,12,0.92)", 3.8);
    picSign.position.set(27.0, 10.2, -18.2); scene.add(picSign);

    // --- GRAPHE DE NAVIGATION COMPLET MONTAGNE NOIRE ---
    pushNode("n_s_center", -6.0, 0, 18.0, "start");
    pushNode("n_s_sw", -22.0, 0, 21.0, "start", ["n_s_center"]);
    pushNode("n_s_se", -4.0, 0, 21.0, "start", ["n_s_center", "n_s_sw"]);
    pushNode("n_s_w", -26.0, 0, 14.0, "start", ["n_s_sw"]);
    pushNode("n_s_wgate", -14.0, 0, 6.2, "start", ["n_s_w"]);
    pushNode("n_s_egate", 3.4, 0, 14.0, "start", ["n_s_center", "n_s_se"]);
    pushNode("n_gach_in", -15.0, 0, 12.0, "start");
    pushNode("n_gach_ds", -15.0, 0, 17.5, "start", ["n_gach_in", "n_s_sw", "n_s_center"]);
    pushNode("n_gach_de", -7.8, 0, 12.0, "start", ["n_gach_in", "n_s_center", "n_s_egate", "n_s_wgate"]);
    pushNode("n_gach_bnw", -19.0, 3.6, 8.8, "start");
    pushNode("n_gach_bsw", -19.0, 3.6, 15.5, "start", ["n_gach_bnw"]);
    pushNode("n_gach_bse", -10.8, 3.6, 15.5, "start", ["n_gach_bsw"]);
    pushNode("n_gach_bne", -10.8, 3.6, 12.0, "start", ["n_gach_bse"]);
    pushNode("n_gach_roof", -15.0, 6.6, 11.8, "start");
    addStairsWithNav("st_gach", "start", -22.0, 16.5, 0, 3.6, 0, -1, 2.6, 6.4, chaletWoodMat, ["n_s_sw", "n_s_w"], ["n_gach_bnw"]);
    addLadderWithNav("lad_gach", "start", -12.42, 12.0, 3.6, 6.6, 1, 0, -13.8, 12.0, ["n_gach_bne", "n_gach_bse"], ["n_gach_roof"]);

    pushNode("n_c_gate", -14.0, 0, 1.5, "croix");
    pushNode("n_c_sw", -26.0, 0, -1.0, "croix", ["n_c_gate"]);
    pushNode("n_c_bar", -29.2, 0, -10.0, "croix", ["n_c_sw"]);
    pushNode("n_c_nw", -28.0, 0, -19.0, "croix", ["n_c_bar"]);
    pushNode("n_c_top", -15.0, 3.8, -14.5, "croix");
    pushNode("n_c_top_w", -21.5, 3.8, -15.5, "croix", ["n_c_top"]);
    addNaturalHillSlope({
      prefix: "hill_croix", zone: "croix",
      x0: -14.0, z0: -1.5, dirX: 0, dirZ: -1, y0: 0, y1: 3.8,
      width: 5.8, runLen: 9.5, topMat: snowSlopeMat, sideMat: rockMat,
      botConnect: ["n_c_gate", "n_c_sw"], topConnect: ["n_c_top"]
    });
    addLadderWithNav("lad_croix", "croix", -24.1, -15.5, 0, 3.8, -1, 0, -22.2, -15.5, ["n_c_bar", "n_c_nw"], ["n_c_top_w"]);

    pushNode("n_p_gate", 8.8, 0, 14.0, "pic");
    pushNode("n_p_mid", 18.0, 0, 14.0, "pic", ["n_p_gate"]);
    pushNode("n_p_bar1", 29.2, 0, 14.0, "pic", ["n_p_mid"]);
    pushNode("n_p_bar2", 20.0, 0, 21.0, "pic", ["n_p_mid", "n_p_bar1"]);
    pushNode("n_p_ngate", 18.0, 0, 6.2, "pic", ["n_p_mid"]);
    pushNode("n_p_terr", 26.5, 2.4, 8.5, "pic");
    addNaturalHillSlope({
      prefix: "hill_pic_low", zone: "pic",
      x0: 25.5, z0: 18.8, dirX: 0, dirZ: -1, y0: 0, y1: 2.4,
      width: 4.6, runLen: 6.5, topMat: snowSlopeMat, sideMat: rockMat,
      botConnect: ["n_p_bar1", "n_p_bar2", "n_p_mid"], topConnect: ["n_p_terr"]
    });

    pushNode("n_n_gate", 18.0, 0, 1.5, "nore");
    pushNode("n_n_gorge_s", 14.0, 0, -4.0, "nore", ["n_n_gate"]);
    pushNode("n_n_gorge_m", 14.0, 0, -14.0, "nore", ["n_n_gorge_s"]);
    pushNode("n_n_bar", 14.0, 0, -23.5, "nore", ["n_n_gorge_m"]);
    pushNode("n_n_haut", 4.6, 3.8, -13.0, "nore");
    pushNode("n_n_pass_mid", 14.3, 3.8, -13.0, "nore", ["n_n_haut"]);
    pushNode("n_n_pic", 24.0, 3.8, -13.0, "nore", ["n_n_pass_mid"]);
    pushNode("n_n_pic_n", 23.0, 3.8, -18.5, "nore", ["n_n_pic"]);
    pushNode("n_n_deck", 27.0, 6.8, -17.5, "nore");
    addNaturalHillSlope({
      prefix: "hill_haut", zone: "nore",
      x0: 4.4, z0: 1.5, dirX: 0, dirZ: -1, y0: 0, y1: 3.8,
      width: 4.4, runLen: 7.5, topMat: snowSlopeMat, sideMat: rockMat,
      botConnect: ["n_n_gorge_s", "n_n_gate"], topConnect: ["n_n_haut"]
    });
    addNaturalHillSlope({
      prefix: "hill_pic_top", zone: "nore",
      x0: 25.0, z0: 1.5, dirX: 0, dirZ: -1, y0: 0, y1: 3.8,
      width: 4.8, runLen: 7.5, topMat: snowSlopeMat, sideMat: darkRockMat,
      botConnect: ["n_n_gate", "n_n_gorge_s"], topConnect: ["n_n_pic"]
    });
    addLadderWithNav("lad_n_north", "nore", 20.3, -18.5, 0, 3.8, -1, 0, 22.0, -18.5, ["n_n_gorge_m", "n_n_bar"], ["n_n_pic_n"]);
    addLadderWithNav("lad_n_tower", "nore", 27.0, -15.72, 3.8, 6.8, 0, 1, 27.0, -17.5, ["n_n_pic", "n_n_pic_n"], ["n_n_deck"]);

    linkNodes("n_s_wgate", "n_c_gate", { doorReq: "door_w" });
    linkNodes("n_s_egate", "n_p_gate", { doorReq: "door_e" });
    linkNodes("n_p_ngate", "n_n_gate", { doorReq: "door_n" });

    // Horizon montagnes enneigées + sapins hors-map
    const peakMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    [
      [-60, -48, 25, 32], [-18, -60, 28, 38], [24, -60, 26, 36], [60, -44, 26, 32],
      [64, 12, 24, 28], [56, 50, 26, 26], [8, 60, 30, 32], [-34, 56, 26, 28],
      [-62, 22, 24, 26], [-64, -14, 24, 30]
    ].forEach(([mx, mz, mr, mh]) => {
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), peakMat);
      mtn.position.set(mx, mh / 2 - 2, mz); scene.add(mtn);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.42, mh * 0.42, 6), leafSnow);
      cap.position.set(mx, mh * 0.78 - 2, mz); scene.add(cap);
    });
    [[-40, 18], [-40, -4], [40, 18], [40, -4], [-22, -34], [22, -34], [-22, 34], [22, 34], [0, 36], [0, -38]].forEach(([tx, tz]) => {
      addPineTree(tx, tz, 1.5, true, false);
    });

    addLamp(-6.0, 5.4, 18, 0xffe4b5, 34, 40);
    addLamp(-15.0, 8.2, -14, 0xfef08a, 34, 40);
    addLamp(18.0, 5.4, 14, 0xbae6fd, 32, 38);
    addLamp(14.5, 7.6, -13, 0x7dd3fc, 36, 42, false);

    // 8 Stations placées de manière 100% spécifique à Montagne Noire
    addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -15.0, y: 0,   z: 8.9,   color: "#38bdf8", icon: "💙" });
    addStation({ id: "box",     type: "box",                   name: "Boîte Mystère",       cost: 950,  x: -15.0, y: 3.6, z: 15.6,  color: "#facc15", icon: "🎁" });
    addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: 4.8,   y: 0,   z: 8.2,   color: "#f59e0b", icon: "📦" });
    addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -8.2,  y: 3.8, z: -21.8, color: "#22c55e", icon: "⚡" });
    addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: -1.6,  y: 0,   z: -2.5,  color: "#f97316", icon: "🔥" });
    addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: 29.8,  y: 2.4, z: 7.5,   color: "#10b981", icon: "🔄" });
    addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: 2.0,   y: 3.8, z: -13.0, color: "#ef4444", icon: "❤️" });
    addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 30.0,  y: 3.8, z: -11.5, color: "#c084fc", icon: "✨" });

    return {
      mapCfg,
      mapBounds: { minX: -31.2, maxX: 31.2, minZ: -25.2, maxZ: 23.2 },
      playerSpawns: getMapSpawns("nore"),
      colliders, worldMeshes, doorObjects, barricadeObjects, stations, ladders, navNodes, animatedProps
    };
  }

  // =========================================================================
  // MAP 2 : 🏙️ NÉO-GARE & TOITS CYBERPUNK (VILLE VERTICALE ALLONGÉE)
  // Layout unique : 3 strates urbaines + passerelle dès le spawn + héliport
  // =========================================================================
  if (mapCfg.id === "urbain") {
    const asphaltMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#1b202a", "#151a23", 32, 36) });
    const sidewalkMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#475569", "#3c4859", 10, 14) });
    const tileFloorMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#334155", "#293548", 16, 16) });
    const concreteMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#475569", "#2f3a4a", 4, 2) });
    const stationWallMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#64748b", "#3f4b5b", 4, 2) });
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const heliMat = new THREE.MeshLambertMaterial({ map: makeHelipadTex() });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(210, 210), asphaltMat);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground); worldMeshes.push(ground);

    // Sol carrelé dans le Grand Hall (Z: -12..8)
    const hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(52, 20), tileFloorMat);
    hallFloor.rotation.x = -Math.PI / 2; hallFloor.position.set(0, 0.02, -2);
    scene.add(hallFloor);

    // Trottoirs urbains surélevés (y = 0.28, isStep: true -> montée fluide sans saut !)
    addBox(-21.8, 0, 17.0, 8.2, 0.28, 17.5, sidewalkMat, { isStep: true });
    addBox(21.8, 0, 17.0, 8.2, 0.28, 17.5, sidewalkMat, { isStep: true });

    // Passages piétons & lignes de route néon
    for (let x = -12; x <= 12; x += 2.4) {
      addBox(x, 0.03, 21.0, 1.1, 0.02, 2.8, whiteMat, { solid: false, raycast: false });
    }
    for (let z = 10; z <= 24; z += 4.0) {
      addBox(0, 0.03, z, 0.26, 0.02, 1.9, neonCyanMat, { solid: false, raycast: false });
    }

    // Périmètre urbain hermétique (X: -26..26, Z: -32..26, maxColY = 30 !)
    // Sud (z = 26) avec bar_1 (x=-16) et bar_2 (x=16)
    addOpenFenceZ(26, -26, -17.5, darkMetalMat, lightMetalMat);
    addOpenFenceZ(26, -14.5, 14.5, darkMetalMat, lightMetalMat);
    addOpenFenceZ(26, 17.5, 26, darkMetalMat, lightMetalMat);
    // Nord (z = -32)
    addBox(0, 0, -32, 52, 8.5, 0.8, stationWallMat, { colH: 30 });
    // Ouest (x = -26) avec bar_3 (z=-2) et bar_5 (z=-22)
    addOpenFenceX(-26, 8, 26, darkMetalMat, lightMetalMat);
    addBox(-26, 0, 3.75, 0.7, 8.5, 8.5, stationWallMat, { colH: 30 });
    addBox(-26, 0, -7.75, 0.7, 8.5, 8.5, stationWallMat, { colH: 30 });
    addOpenFenceX(-26, -20.5, -12, darkMetalMat, lightMetalMat);
    addOpenFenceX(-26, -32, -23.5, darkMetalMat, lightMetalMat);
    // Est (x = 26) avec bar_4 (z=-2) et bar_6 (z=-22)
    addOpenFenceX(26, 8, 26, darkMetalMat, lightMetalMat);
    addBox(26, 0, 3.75, 0.7, 8.5, 8.5, stationWallMat, { colH: 30 });
    addBox(26, 0, -7.75, 0.7, 8.5, 8.5, stationWallMat, { colH: 30 });
    addOpenFenceX(26, -20.5, -12, darkMetalMat, lightMetalMat);
    addOpenFenceX(26, -32, -23.5, darkMetalMat, lightMetalMat);

    // Séparations internes blindées (maxColY = 30)
    // Façade Sud Néo-Gare (z = 8, ouverture centrale door_n x=0, w=6.8)
    addBox(-14.7, 0, 8, 22.6, 8.5, 0.8, stationWallMat, { colH: 30 });
    addBox(14.7, 0, 8, 22.6, 8.5, 0.8, stationWallMat, { colH: 30 });
    addBox(0, 3.8, 8, 6.8, 4.7, 0.8, stationWallMat, { solid: false });
    const gareSign = makeSignSprite("🚉 NÉO-GARE CENTRALE • HALL", "#00d4ff", "rgba(8,14,32,0.95)", 4.8);
    gareSign.position.set(0, 6.4, 8.8); scene.add(gareSign);

    // Façade Nord du Hall (z = -12) : door_w (x=-13, w=6.4) et door_e (x=13, w=6.4)
    addBox(-21.1, 0, -12, 9.8, 8.5, 0.8, stationWallMat, { colH: 30 });
    addBox(0.0, 0, -12, 19.6, 8.5, 0.8, stationWallMat, { colH: 30 });
    addBox(21.1, 0, -12, 9.8, 8.5, 0.8, stationWallMat, { colH: 30 });
    addBox(-13.0, 3.8, -12, 6.4, 4.7, 0.8, stationWallMat, { solid: false });
    addBox(13.0, 3.8, -12, 6.4, 4.7, 0.8, stationWallMat, { solid: false });

    // Cloison entre Parking-Héliport (Ouest) & Centrale Tesla (Est) : X = 0, Z = -32..-12
    addOpenFenceX(0, -32, -12, darkMetalMat, neonPurpleMat, 3.2, 30);

    // 3 Obstacles urbains
    addNaturalDoor({ id: "door_n", name: "Grille Néo-Gare",        cost: 750,  x: 0.0,   z: 8.0,   w: 6.8, d: 1.2, zone: "hall",    style: "gate" });
    addNaturalDoor({ id: "door_w", name: "Barrage — Héliport",     cost: 1000, x: -13.0, z: -12.0, w: 6.4, d: 1.2, zone: "rooftop", style: "police" });
    addNaturalDoor({ id: "door_e", name: "Rideau — Centrale Tesla",cost: 1500, x: 13.0,  z: -12.0, w: 6.4, d: 1.2, zone: "reactor", style: "shutter" });

    // 6 Barricades
    addBarricade("bar_1", -16, 26,  "z", -1, "start",   "u_s_sw",   concreteMat);
    addBarricade("bar_2", 16,  26,  "z", -1, "start",   "u_s_se",   concreteMat);
    addBarricade("bar_3", -26, -2,  "x", 1,  "hall",    "u_h_wbar", stationWallMat);
    addBarricade("bar_4", 26,  -2,  "x", -1, "hall",    "u_h_ebar", stationWallMat);
    addBarricade("bar_5", -26, -22, "x", 1,  "rooftop", "u_r_bar",  concreteMat);
    addBarricade("bar_6", 26,  -22, "x", -1, "reactor", "u_e_bar",  concreteMat);

    // --- SECTEUR START : CARREFOUR NÉON + PASSERELLE PIÉTONNE DÈS LA MANCHE 1 ! ---
    addVehicle(-9.5, 19.5, 0.12, 0xeab308, true, false); // Bus jaune urbain
    // Passerelle piétonne néon (y = 3.6) traversant toute la rue !
    addBox(0.0, 3.30, 13.0, 38.4, 0.30, 3.8, roofMat);
    addBox(-19.2, 0, 11.4, 0.55, 3.3, 0.55, darkMetalMat);
    addBox(19.2, 0, 11.4, 0.55, 3.3, 0.55, darkMetalMat);
    addBox(-19.2, 0, 14.6, 0.55, 3.3, 0.55, darkMetalMat);
    addBox(19.2, 0, 14.6, 0.55, 3.3, 0.55, darkMetalMat);
    addBox(0.0, 3.60, 11.2, 38.0, 0.90, 0.18, neonPinkMat);
    addBox(-11.0, 3.60, 14.8, 12.0, 0.90, 0.18, neonCyanMat);
    addBox(11.0, 3.60, 14.8, 12.0, 0.90, 0.18, neonCyanMat); // Centre ouvert pour sauter sur l'avenue !
    // Paliers d'escalier sur les trottoirs Ouest & Est
    addBox(-21.5, 3.30, 13.0, 4.6, 0.30, 3.8, roofMat);
    addBox(21.5, 3.30, 13.0, 4.6, 0.30, 3.8, roofMat);

    // --- SECTEUR HALL : GRAND HALL CATHÉDRALE + DOUBLE MEZZANINE + PONT + POSTE DE CONTRÔLE ---
    for (let ax = -18; ax <= 18; ax += 9) {
      addBox(ax, 8.4, -2.0, 0.55, 0.45, 20.0, darkMetalMat, { solid: false, raycast: false });
    }
    const depSign = makeSignSprite("🚆 PROCHAIN TRAIN : ENFER — VOIE 666", "#facc15", "rgba(18,12,8,0.94)", 6.2);
    depSign.position.set(0, 7.2, -11.0); scene.add(depSign);

    // Mezzanines Ouest & Est (y = 3.8) + Pont central suspendu (Z: -4.2..-0.2)
    addBox(-21.2, 3.50, -2.0, 8.8, 0.30, 18.8, roofMat);
    addBox(21.2, 3.50, -2.0, 8.8, 0.30, 18.8, roofMat);
    addBox(0.0, 3.50, -2.2, 33.6, 0.30, 4.2, roofMat);
    addBox(-16.9, 3.80, 3.6, 0.20, 0.90, 7.4, neonCyanMat);
    addBox(16.9, 3.80, 3.6, 0.20, 0.90, 7.4, neonCyanMat);
    addBox(-16.9, 3.80, -7.8, 0.20, 0.90, 6.8, neonCyanMat);
    addBox(16.9, 3.80, -7.8, 0.20, 0.90, 6.8, neonCyanMat);
    // Poste de contrôle surélevé (y = 6.6) au-dessus de la mezzanine Nord-Est
    addBox(21.2, 6.30, -8.2, 5.2, 0.30, 5.2, darkMetalMat);
    addBox(18.7, 6.60, -8.2, 0.18, 0.80, 5.0, neonPinkMat);

    // --- SECTEUR ROOFTOP (NORD-OUEST) : RAMPE PARKING & HÉLIPORT ---
    addBox(-13.0, 0, -25.2, 24.4, 3.8, 12.6, concreteMat);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.5), heliMat);
    pad.rotation.x = -Math.PI / 2; pad.position.set(-13.0, 3.83, -25.2); scene.add(pad);
    // Feux d'héliport clignotants
    const heliLights = [];
    [[-18.5, -30.5], [-7.5, -30.5], [-18.5, -19.8], [-7.5, -19.8]].forEach(([hx, hz]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      m.position.set(hx, 4.05, hz); scene.add(m); heliLights.push(m);
    });
    let hT = 0;
    animatedProps.push((dt) => {
      hT += dt * 5;
      const on = Math.sin(hT) > 0;
      heliLights.forEach((m) => { m.visible = on; });
    });
    // Tour ventilation haute sur l'héliport (y = 6.6)
    addBox(-22.2, 3.8, -28.0, 4.6, 2.8, 4.6, darkMetalMat);
    const heliSign = makeSignSprite("🚁 HÉLIPORT TOUR D+", "#facc15", "rgba(28,22,8,0.94)", 3.8);
    heliSign.position.set(-13.0, 6.6, -25.2); scene.add(heliSign);

    // --- SECTEUR REACTOR (NORD-EST) : CENTRALE TESLA ---
    addBox(13.0, 3.50, -25.2, 24.4, 0.30, 12.6, roofMat);
    addBox(1.5, 0, -30.8, 0.6, 3.5, 0.6, darkMetalMat);
    addBox(24.5, 0, -30.8, 0.6, 3.5, 0.6, darkMetalMat);
    addBox(1.5, 0, -19.5, 0.6, 3.5, 0.6, darkMetalMat);
    addBox(24.5, 0, -19.5, 0.6, 3.5, 0.6, darkMetalMat);
    // 2 Bobines Tesla animées
    const coilRings = [];
    [4.5, 21.5].forEach((tx) => {
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 5.2, 8), darkMetalMat);
      coil.position.set(tx, 6.4, -29.0); scene.add(coil);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 6, 16), neonPurpleMat);
      ring.rotation.x = Math.PI / 2; ring.position.set(tx, 8.8, -29.0); scene.add(ring);
      coilRings.push(ring);
    });
    animatedProps.push((dt) => { coilRings.forEach((r) => { r.rotation.z += dt * 2.2; }); });
    const elecSign = makeSignSprite("⚡ CENTRALE TESLA • PaP", "#c084fc", "rgba(28,10,42,0.94)", 4.2);
    elecSign.position.set(13.0, 6.4, -25.0); scene.add(elecSign);

    // --- GRAPHE DE NAVIGATION COMPLET VILLE ---
    pushNode("u_s_center", 0.0, 0, 20.5, "start");
    pushNode("u_s_sw", -16.0, 0, 22.5, "start", ["u_s_center"]);
    pushNode("u_s_se", 16.0, 0, 22.5, "start", ["u_s_center"]);
    pushNode("u_s_wside", -21.5, 0.28, 22.5, "start", ["u_s_sw"]);
    pushNode("u_s_eside", 21.5, 0.28, 22.5, "start", ["u_s_se"]);
    pushNode("u_s_ngate", 0.0, 0, 10.6, "start", ["u_s_center"]);
    pushNode("u_s_ovw", -19.0, 3.6, 13.0, "start");
    pushNode("u_s_ovc", 0.0, 3.6, 13.0, "start", ["u_s_ovw"]);
    pushNode("u_s_ove", 19.0, 3.6, 13.0, "start", ["u_s_ovc"]);
    addStairsWithNav("st_u_ovw", "start", -21.5, 22.2, 0.28, 3.6, 0, -1, 2.8, 7.2, concreteMat, ["u_s_wside", "u_s_sw"], ["u_s_ovw"]);
    addStairsWithNav("st_u_ove", "start", 21.5, 22.2, 0.28, 3.6, 0, -1, 2.8, 7.2, concreteMat, ["u_s_eside", "u_s_se"], ["u_s_ove"]);

    pushNode("u_h_gate", 0.0, 0, 5.2, "hall");
    pushNode("u_h_mid", 0.0, 0, -2.0, "hall", ["u_h_gate"]);
    pushNode("u_h_wbar", -23.0, 0, -2.0, "hall", ["u_h_mid"]);
    pushNode("u_h_ebar", 23.0, 0, -2.0, "hall", ["u_h_mid"]);
    pushNode("u_h_wgate", -13.0, 0, -9.4, "hall", ["u_h_mid", "u_h_wbar"]);
    pushNode("u_h_egate", 13.0, 0, -9.4, "hall", ["u_h_mid", "u_h_ebar"]);
    pushNode("u_h_mw", -21.0, 3.8, -2.2, "hall");
    pushNode("u_h_sky", 0.0, 3.8, -2.2, "hall", ["u_h_mw"]);
    pushNode("u_h_me", 21.0, 3.8, -2.2, "hall", ["u_h_sky"]);
    pushNode("u_h_ctrl", 21.2, 6.6, -8.2, "hall");
    addStairsWithNav("st_u_mw", "hall", -12.0, 5.4, 0, 3.8, -1, 0, 2.8, 6.8, concreteMat, ["u_h_gate", "u_h_mid"], ["u_h_mw"]);
    addStairsWithNav("st_u_me", "hall", 12.0, 5.4, 0, 3.8, 1, 0, 2.8, 6.8, concreteMat, ["u_h_gate", "u_h_mid"], ["u_h_me"]);
    addLadderWithNav("lad_u_ctrl", "hall", 21.2, -5.52, 3.8, 6.6, 0, 1, 21.2, -7.2, ["u_h_me"], ["u_h_ctrl"]);

    pushNode("u_r_gate", -13.0, 0, -14.5, "rooftop");
    pushNode("u_r_bar", -23.0, 0, -22.0, "rooftop", ["u_r_gate"]);
    pushNode("u_r_heli", -13.0, 3.8, -24.5, "rooftop");
    pushNode("u_r_heliw", -20.0, 3.8, -22.5, "rooftop", ["u_r_heli"]);
    pushNode("u_r_vent", -22.2, 6.6, -28.0, "rooftop");
    addNaturalHillSlope({
      prefix: "ramp_u_park", zone: "rooftop",
      x0: -7.5, z0: -12.8, dirX: 0, dirZ: -1, y0: 0, y1: 3.8,
      width: 4.8, runLen: 6.2, topMat: concreteMat, sideMat: darkMetalMat, organicSides: false,
      botConnect: ["u_r_gate"], topConnect: ["u_r_heli"]
    });
    addLadderWithNav("lad_u_heli", "rooftop", -21.0, -18.8, 0, 3.8, 0, 1, -21.0, -21.0, ["u_r_bar", "u_r_gate"], ["u_r_heliw"]);
    addLadderWithNav("lad_u_vent", "rooftop", -22.2, -25.6, 3.8, 6.6, 0, 1, -22.2, -27.5, ["u_r_heliw", "u_r_heli"], ["u_r_vent"]);

    pushNode("u_e_gate", 13.0, 0, -14.5, "reactor");
    pushNode("u_e_bar", 23.0, 0, -22.0, "reactor", ["u_e_gate"]);
    pushNode("u_e_under", 13.0, 0, -24.0, "reactor", ["u_e_gate", "u_e_bar"]);
    pushNode("u_e_deck", 13.0, 3.8, -24.5, "reactor");
    addStairsWithNav("st_u_elec", "reactor", 5.2, -13.0, 0, 3.8, 0, -1, 2.8, 6.2, concreteMat, ["u_e_gate", "u_e_under"], ["u_e_deck"]);
    addLadderWithNav("lad_u_elec", "reactor", 21.5, -18.8, 0, 3.8, 0, 1, 21.5, -21.0, ["u_e_bar", "u_e_under"], ["u_e_deck"]);

    linkNodes("u_s_ngate", "u_h_gate", { doorReq: "door_n" });
    linkNodes("u_h_wgate", "u_r_gate", { doorReq: "door_w" });
    linkNodes("u_h_egate", "u_e_gate", { doorReq: "door_e" });

    // Skyline cyberpunk hors-map
    const skylineMat = new THREE.MeshLambertMaterial({ color: 0x131a2a });
    [
      [-48, -40, 14, 34, 12], [-22, -52, 16, 42, 12], [12, -52, 18, 46, 12], [46, -38, 14, 36, 14],
      [48, -2, 14, 32, 14], [46, 32, 14, 36, 12], [18, 50, 16, 30, 12],
      [-14, 50, 16, 38, 12], [-46, 30, 14, 32, 12], [-48, -4, 14, 38, 14]
    ].forEach(([bx, bz, bw, bh, bd], idx) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), skylineMat);
      m.position.set(bx, bh / 2, bz); scene.add(m);
      const winMat = idx % 3 === 0 ? windowCyanMat : (idx % 3 === 1 ? windowGlowMat : neonPinkMat);
      for (let wy = 4; wy < bh - 3; wy += 4.8) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.16, 0.85, bd + 0.16), winMat);
        strip.position.set(bx, wy, bz); scene.add(strip);
      }
    });

    addLamp(0, 6.2, 18, 0x7dd3fc, 34, 42, false);
    addLamp(0, 7.6, -2, 0xffe4b5, 40, 44, false);
    addLamp(-13, 8.2, -24, 0xfef08a, 34, 38, false);
    addLamp(13, 8.2, -24, 0xc084fc, 36, 40, false);

    // 8 Stations placées de façon totalement différente de Montagne Noire !
    addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -13.5, y: 3.6,  z: 11.9,  color: "#38bdf8", icon: "💙" });
    addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 24.8,  y: 0.28, z: 18.8,  color: "#f97316", icon: "🔥" });
    addStation({ id: "box",     type: "box",                   name: "Boîte Mystère",       cost: 950,  x: 0.0,   y: 3.8,  z: -3.4,  color: "#facc15", icon: "🎁" });
    addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -24.6, y: 0,    z: 4.5,   color: "#10b981", icon: "🔄" });
    addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: 24.6,  y: 3.8,  z: 3.2,   color: "#f59e0b", icon: "📦" });
    addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -1.6,  y: 0,    z: -15.5, color: "#22c55e", icon: "⚡" });
    addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: -13.0, y: 3.8,  z: -30.6, color: "#ef4444", icon: "❤️" });
    addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 13.0,  y: 3.8,  z: -30.6, color: "#c084fc", icon: "✨" });

    return {
      mapCfg,
      mapBounds: { minX: -25.2, maxX: 25.2, minZ: -31.2, maxZ: 25.2 },
      playerSpawns: getMapSpawns("urbain"),
      colliders, worldMeshes, doorObjects, barricadeObjects, stations, ladders, navNodes, animatedProps
    };
  }

  // =========================================================================
  // MAP 3 : 🚜 DOMAINE DE LA FERME MAUDITE (ARCHITECTURE EN ÉTOILE + COLLINES)
  // Layout unique : Cour centrale rayonnante, vraie colline traversante, double silos
  // =========================================================================
  const fieldGrassMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#3d592a", "#334d22", 34, 34) });
  const hillGrassMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#4b6e33", "#3e5c29", 4, 6) });
  const dirtYardMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#6b5139", "#5c452f", 18, 18) });
  const barnRedMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#991b1b", "#5c0f0f", 2) });
  const houseStoneMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#a3a8b0", "#6f7580", 3, 2) });
  const tileRoofMat = new THREE.MeshLambertMaterial({ color: 0x7c2d12 });
  const haySlopeMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#d9a036", "#9a6d1c", 2) });

  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(230, 230), fieldGrassMat);
  outerGround.rotation.x = -Math.PI / 2;
  scene.add(outerGround); worldMeshes.push(outerGround);

  // Cour de ferme en terre battue au centre + allée vers les silos
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(28, 50), dirtYardMat);
  yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.02, -1);
  scene.add(yard);

  // Enceinte rurale hermétique (X: -34..34, Z: -26..24, maxColY = 30 !)
  // Sud (z = 24) avec bar_1 (x=-8) et bar_2 (x=8)
  addOpenFenceZ(24, -34, -9.5, trunkMat, plankMat);
  addOpenFenceZ(24, -6.5, 6.5, trunkMat, plankMat);
  addOpenFenceZ(24, 9.5, 34, trunkMat, plankMat);
  // Nord (z = -26) avec bar_3 (x=-8) et bar_4 (x=8) dans la Grande Grange
  addOpenFenceZ(-26, -34, -14, trunkMat, plankMat);
  addBox(-11.75, 0, -26, 4.5, 8.0, 0.7, barnRedMat, { colH: 30 });
  addBox(0.0, 0, -26, 13.0, 8.0, 0.7, barnRedMat, { colH: 30 });
  addBox(11.75, 0, -26, 4.5, 8.0, 0.7, barnRedMat, { colH: 30 });
  addOpenFenceZ(-26, 14, 34, trunkMat, plankMat);
  // Ouest (x = -34) avec bar_5 (z=11)
  addOpenFenceX(-34, -26, 9.5, trunkMat, plankMat);
  addOpenFenceX(-34, 12.5, 24, trunkMat, plankMat);
  // Est (x = 34) avec bar_6 (z=11)
  addOpenFenceX(34, -26, 9.5, trunkMat, plankMat);
  addOpenFenceX(34, 12.5, 24, trunkMat, plankMat);

  // Séparations internes hermétiques (maxColY = 30)
  // Murs latéraux de la Grande Grange (X = -14 & X = 14, Z: -26..-2)
  addBox(-14, 0, -14, 0.7, 8.0, 24, barnRedMat, { colH: 30 });
  addBox(14, 0, -14, 0.7, 8.0, 24, barnRedMat, { colH: 30 });
  // Façade Sud Grange (Z = -2, door_n à x=0, w=6.4)
  addBox(-8.6, 0, -2, 10.8, 8.0, 0.7, barnRedMat, { colH: 30 });
  addBox(8.6, 0, -2, 10.8, 8.0, 0.7, barnRedMat, { colH: 30 });
  addBox(0.0, 3.6, -2, 6.4, 4.4, 0.7, barnRedMat, { solid: false });
  const barnSign = makeSignSprite("🏚️ GRANDE GRANGE MAUDITE", "#f59e0b", "rgba(38,14,8,0.94)", 4.4);
  barnSign.position.set(0.0, 6.2, -1.2); scene.add(barnSign);

  // Clôtures Cour <-> Moulin (X = -14, Z: -2..24, door_w à z=11) & Cour <-> Silos (X = 14, Z: -2..24, door_e à z=11)
  addOpenFenceX(-14, -2, 7.8, trunkMat, plankMat);
  addOpenFenceX(-14, 14.2, 24, trunkMat, plankMat);
  addOpenFenceX(14, -2, 7.8, trunkMat, plankMat);
  addOpenFenceX(14, 14.2, 24, trunkMat, plankMat);

  // 3 Obstacles ruraux naturels
  addNaturalDoor({ id: "door_n", name: "Portes de la Grange", cost: 750,  x: 0.0,   z: -2.0, w: 6.4, d: 1.2, zone: "grange", style: "barn_doors" });
  addNaturalDoor({ id: "door_w", name: "Chariot — Moulin",    cost: 1000, x: -14.0, z: 11.0, w: 1.4, d: 6.4, zone: "moulin", style: "cart" });
  addNaturalDoor({ id: "door_e", name: "Portail des Silos",   cost: 1500, x: 14.0,  z: 11.0, w: 1.2, d: 6.4, zone: "silos",  style: "gate" });

  // 6 Barricades
  addBarricade("bar_1", -8,  24,  "z", -1, "start",  "f_s_sw",  darkWoodMat);
  addBarricade("bar_2", 8,   24,  "z", -1, "start",  "f_s_se",  darkWoodMat);
  addBarricade("bar_3", -8,  -26, "z", 1,  "grange", "f_g_nw",  barnRedMat);
  addBarricade("bar_4", 8,   -26, "z", 1,  "grange", "f_g_ne",  barnRedMat);
  addBarricade("bar_5", -34, 11,  "x", 1,  "moulin", "f_m_bar", darkWoodMat);
  addBarricade("bar_6", 34,  11,  "x", -1, "silos",  "f_e_bar", darkWoodMat);

  // --- SECTEUR START : CORPS DE FERME + TERRASSE HAUTE + PUITS ---
  // Maison de ferme collée au coin Nord-Ouest de la cour (X: -13.6..-5.2, Z: -1.4..6.6)
  addBox(-9.4, 0, 2.6, 8.4, 3.25, 8.0, houseStoneMat);
  addBox(-9.4, 3.25, 2.6, 8.8, 0.25, 8.4, tileRoofMat); // Terrasse walkable y = 3.5 !
  addBox(-9.4, 3.50, -1.5, 8.6, 0.85, 0.20, darkWoodMat);
  addBox(-13.5, 3.50, 2.6, 0.20, 0.85, 8.2, darkWoodMat);
  addBox(-5.18, 1.6, 3.5, 0.08, 1.2, 1.5, windowGlowMat, { solid: false, raycast: false });
  addBox(-8.6, 1.6, 6.64, 1.5, 1.2, 0.08, windowGlowMat, { solid: false, raycast: false });
  addBox(-3.6, 3.25, 0.4, 2.8, 0.25, 2.8, plankMat); // Palier escalier
  const farmSign = makeSignSprite("🏡 CORPS DE FERME D+", "#f59e0b", "rgba(35,20,8,0.94)", 3.8);
  farmSign.position.set(-9.4, 5.2, 6.4); scene.add(farmSign);

  // Puits en pierre dans la cour
  const well = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 1.05, 10), houseStoneMat);
  well.position.set(6.5, 0.52, 10.5); scene.add(well); worldMeshes.push(well);
  addBox(5.5, 0, 10.5, 0.18, 2.6, 0.18, darkWoodMat, { solid: false, raycast: false });
  addBox(7.5, 0, 10.5, 0.18, 2.6, 0.18, darkWoodMat, { solid: false, raycast: false });
  addBox(6.5, 2.5, 10.5, 2.6, 0.34, 1.7, tileRoofMat, { solid: false, raycast: false });
  colliders.push({ minX: 5.2, maxX: 7.8, minY: 0, maxY: 4.5, minZ: 9.2, maxZ: 11.8, active: true });

  // --- SECTEUR GRANGE : GRANDE GRANGE + RAMPE DE FOIN + FENIL + CLOCHER (6.6m) ---
  for (let gz = -22; gz <= -4; gz += 6) {
    addBox(0, 7.8, gz, 28.0, 0.45, 0.55, darkWoodMat, { solid: false, raycast: false });
  }
  addBox(0.0, 3.30, -20.8, 27.2, 0.30, 6.4, plankMat);    // Fenil Nord (y = 3.6)
  addBox(-10.8, 3.30, -13.0, 5.6, 0.30, 9.4, plankMat);   // Galerie Ouest (y = 3.6)
  addBox(-8.1, 3.60, -13.0, 0.20, 0.85, 9.2, whiteMat);
  addBox(-4.5, 3.60, -17.7, 7.6, 0.85, 0.20, whiteMat);   // Centre-Est ouvert pour sauter !
  // Clocher / Plateforme haute à 6.6m au Nord-Est de la Grange
  addBox(9.2, 6.30, -21.2, 4.8, 0.30, 4.8, darkWoodMat);
  addVehicle(0.0, -11.0, 0.35, 0xdc2626, false, true);    // Tracteur rouge

  // --- SECTEUR MOULIN (OUEST) : VRAIE COLLINE TRAVERSANTE (SUD <-> SOMMET <-> NORD) ---
  addBox(-24.0, 0, -9.2, 18.4, 3.8, 13.4, hillGrassMat);
  [[-33.2, -14, 2.4], [-33.2, -5, 2.3], [-14.8, -14, 2.2], [-14.8, -5, 2.2]].forEach(([rx, rz, rr]) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), fieldGrassMat);
    m.position.set(rx, rr * 0.65, rz); m.scale.set(1.2, 0.9, 1.3); scene.add(m);
  });
  // Moulin en pierre géant + pales tournantes + Balcon du Meunier (y = 6.8)
  const millTower = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.7, 10.5, 10), houseStoneMat);
  millTower.position.set(-25.8, 3.8 + 5.25, -10.5); scene.add(millTower); worldMeshes.push(millTower);
  const millRoof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 3.2, 10), tileRoofMat);
  millRoof.position.set(-25.8, 3.8 + 11.9, -10.5); scene.add(millRoof);
  colliders.push({ minX: -28.6, maxX: -23.0, minY: 3.8, maxY: 16, minZ: -13.3, maxZ: -7.7, active: true });
  addBox(-25.8, 6.50, -6.4, 4.6, 0.30, 3.6, plankMat); // Balcon du Meunier y = 6.8 !
  const blades = new THREE.Group();
  blades.position.set(-25.8, 3.8 + 8.6, -7.8);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.2, 0.14), plankMat);
    arm.position.set(Math.sin(i * Math.PI / 2) * 2.6, Math.cos(i * Math.PI / 2) * 2.6, 0);
    arm.rotation.z = -i * Math.PI / 2;
    blades.add(arm);
  }
  scene.add(blades);
  animatedProps.push((dt) => { blades.rotation.z += dt * 0.55; });
  const millSign = makeSignSprite("🌾 MOULIN DE LA COLLINE", "#facc15", "rgba(35,24,8,0.92)", 3.9);
  millSign.position.set(-25.8, 17.2, -10.5); scene.add(millSign);

  // --- SECTEUR SILOS (EST) : 3 SILOS GÉANTS + DOUBLE PASSERELLE ACIER (3.8m & 6.8m) ---
  [18.5, 24.0, 29.5].forEach((sx) => {
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 13.5, 14), galvaSteelMat);
    silo.position.set(sx, 6.75, -19.5); scene.add(silo); worldMeshes.push(silo);
    const dome = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.2, 14), lightMetalMat);
    dome.position.set(sx, 14.6, -19.5); scene.add(dome);
    colliders.push({ minX: sx - 2.2, maxX: sx + 2.2, minY: 0, maxY: 16, minZ: -21.7, maxZ: -17.3, active: true });
  });
  // Passerelle principale acier (y = 3.8, Z: -16.8..-5.0)
  addBox(24.0, 3.50, -10.9, 18.4, 0.30, 11.8, lightMetalMat);
  addBox(15.4, 0, -5.4, 0.5, 3.5, 0.5, darkMetalMat);
  addBox(32.6, 0, -5.4, 0.5, 3.5, 0.5, darkMetalMat);
  // Passerelle supérieure d'observation (y = 6.8)
  addBox(24.0, 6.50, -15.2, 14.0, 0.30, 3.6, darkMetalMat);
  const siloSign = makeSignSprite("🏭 COUR DES SILOS • PaP", "#c084fc", "rgba(25,14,38,0.92)", 3.8);
  siloSign.position.set(24.0, 9.5, -15.2); scene.add(siloSign);

  // --- GRAPHE DE NAVIGATION COMPLET FERME ---
  pushNode("f_s_center", 0.0, 0, 17.0, "start");
  pushNode("f_s_sw", -8.0, 0, 21.0, "start", ["f_s_center"]);
  pushNode("f_s_se", 8.0, 0, 21.0, "start", ["f_s_center"]);
  pushNode("f_s_ngate", 0.0, 0, 1.0, "start", ["f_s_center"]);
  pushNode("f_s_wgate", -11.4, 0, 11.0, "start", ["f_s_sw", "f_s_center"]);
  pushNode("f_s_egate", 11.4, 0, 11.0, "start", ["f_s_se", "f_s_ngate"]);
  pushNode("f_s_roof", -8.8, 3.5, 2.6, "start");
  addStairsWithNav("st_f_house", "start", -3.6, 8.4, 0, 3.5, 0, -1, 2.4, 6.6, plankMat, ["f_s_center", "f_s_ngate"], ["f_s_roof"]);

  pushNode("f_g_gate", 0.0, 0, -4.6, "grange");
  pushNode("f_g_w", -6.5, 0, -11.0, "grange", ["f_g_gate"]);
  pushNode("f_g_e", 6.5, 0, -11.0, "grange", ["f_g_gate"]);
  pushNode("f_g_nw", -8.0, 0, -23.0, "grange", ["f_g_w"]);
  pushNode("f_g_ne", 8.0, 0, -23.0, "grange", ["f_g_e", "f_g_nw"]);
  pushNode("f_g_le", 10.6, 3.6, -20.8, "grange");
  pushNode("f_g_ln", 0.0, 3.6, -20.8, "grange", ["f_g_le"]);
  pushNode("f_g_lw", -10.8, 3.6, -13.0, "grange", ["f_g_ln"]);
  pushNode("f_g_bell", 9.2, 6.6, -21.2, "grange");
  addNaturalHillSlope({
    prefix: "ramp_f_hay", zone: "grange",
    x0: 10.8, z0: -9.2, dirX: 0, dirZ: -1, y0: 0, y1: 3.6,
    width: 3.6, runLen: 8.4, topMat: haySlopeMat, sideMat: hayMat,
    botConnect: ["f_g_e", "f_g_gate"], topConnect: ["f_g_le"]
  });
  addLadderWithNav("lad_f_loft", "grange", -10.8, -8.22, 0, 3.6, 0, 1, -10.8, -10.4, ["f_g_w", "f_g_gate"], ["f_g_lw"]);
  addLadderWithNav("lad_f_bell", "grange", 9.2, -18.72, 3.6, 6.6, 0, 1, 9.2, -20.4, ["f_g_le", "f_g_ln"], ["f_g_bell"]);

  pushNode("f_m_gate", -16.6, 0, 11.0, "moulin");
  pushNode("f_m_bar", -31.0, 0, 11.0, "moulin", ["f_m_gate"]);
  pushNode("f_m_s", -24.0, 0, 18.5, "moulin", ["f_m_gate", "f_m_bar"]);
  pushNode("f_m_top", -20.0, 3.8, -8.5, "moulin");
  pushNode("f_m_balc", -25.8, 6.8, -6.4, "moulin");
  pushNode("f_m_north", -21.0, 0, -24.2, "moulin");
  // Colline à DOUBLE VERSANT (montée Sud + descente Nord !)
  addNaturalHillSlope({
    prefix: "hill_f_ms", zone: "moulin",
    x0: -20.5, z0: 7.0, dirX: 0, dirZ: -1, y0: 0, y1: 3.8,
    width: 5.8, runLen: 9.5, topMat: hillGrassMat, sideMat: fieldGrassMat,
    botConnect: ["f_m_gate", "f_m_bar", "f_m_s"], topConnect: ["f_m_top"]
  });
  addNaturalHillSlope({
    prefix: "hill_f_mn", zone: "moulin",
    x0: -20.5, z0: -24.0, dirX: 0, dirZ: 1, y0: 0, y1: 3.8,
    width: 5.4, runLen: 8.1, topMat: hillGrassMat, sideMat: fieldGrassMat,
    botConnect: ["f_m_north"], topConnect: ["f_m_top"]
  });
  addLadderWithNav("lad_f_mill", "moulin", -23.4, -6.4, 3.8, 6.8, 1, 0, -25.2, -6.4, ["f_m_top"], ["f_m_balc"]);

  pushNode("f_e_gate", 16.6, 0, 11.0, "silos");
  pushNode("f_e_bar", 31.0, 0, 11.0, "silos", ["f_e_gate"]);
  pushNode("f_e_s", 24.0, 0, 18.5, "silos", ["f_e_gate", "f_e_bar"]);
  pushNode("f_e_mid", 24.0, 0, 4.5, "silos", ["f_e_gate", "f_e_bar"]);
  pushNode("f_e_cat", 24.0, 3.8, -10.5, "silos");
  pushNode("f_e_top2", 24.0, 6.8, -15.2, "silos");
  addNaturalHillSlope({
    prefix: "ramp_f_silo", zone: "silos",
    x0: 19.5, z0: 3.5, dirX: 0, dirZ: -1, y0: 0, y1: 3.8,
    width: 4.4, runLen: 8.5, topMat: dirtYardMat, sideMat: rockMat,
    botConnect: ["f_e_mid", "f_e_gate"], topConnect: ["f_e_cat"]
  });
  addLadderWithNav("lad_f_silo", "silos", 29.0, -4.9, 0, 3.8, 0, 1, 29.0, -7.0, ["f_e_mid", "f_e_bar"], ["f_e_cat"]);
  addLadderWithNav("lad_f_silo2", "silos", 24.0, -13.3, 3.8, 6.8, 0, 1, 24.0, -15.0, ["f_e_cat"], ["f_e_top2"]);

  linkNodes("f_s_ngate", "f_g_gate", { doorReq: "door_n" });
  linkNodes("f_s_wgate", "f_m_gate", { doorReq: "door_w" });
  linkNodes("f_s_egate", "f_e_gate", { doorReq: "door_e" });

  // Horizon rural (collines, champs de blé & bosquets hors-map)
  const hillMat = new THREE.MeshLambertMaterial({ color: 0x2a401f });
  const wheatMat = new THREE.MeshLambertMaterial({ color: 0x8a6a24 });
  [[-60, -42, 24, 14], [0, -58, 30, 16], [60, -40, 24, 14], [62, 22, 24, 12], [-62, 24, 26, 12], [0, 56, 30, 12]].forEach(([hx, hz, hr, hh]) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 8), hillMat);
    hill.position.set(hx, hh / 2 - 1, hz); scene.add(hill);
  });
  [[-46, -14], [46, -14], [-44, 32], [44, 32]].forEach(([wx, wz]) => {
    const patch = new THREE.Mesh(new THREE.BoxGeometry(16, 0.9, 12), wheatMat);
    patch.position.set(wx, 0.45, wz); scene.add(patch);
  });
  [[-40, 16], [-40, -2], [40, 16], [40, -2], [-20, -34], [20, -34], [-20, 34], [20, 34]].forEach(([tx, tz]) => {
    addDeciduousTree(tx, tz, 1.35);
  });

  addLamp(2.0, 5.4, 16, 0xffd7a8, 36, 40);
  addLamp(0.0, 6.8, -12, 0xfdba74, 40, 44, false);
  addLamp(-22, 8.2, -6, 0xfef08a, 34, 38);
  addLamp(24, 8.2, -6, 0xfdba74, 34, 38);

  // 8 Stations placées de façon 100% différente des deux autres cartes !
  addStation({ id: "box",     type: "box",                   name: "Boîte Mystère",       cost: 950,  x: 12.2,  y: 0,   z: 19.5,  color: "#facc15", icon: "🎁" });
  addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -12.2, y: 3.5, z: 3.0,   color: "#22c55e", icon: "⚡" });
  addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -12.4, y: 0,   z: -5.2,  color: "#38bdf8", icon: "💙" });
  addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: 0.0,   y: 3.6, z: -22.8, color: "#ef4444", icon: "❤️" });
  addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: -24.0, y: 0,   z: 22.8,  color: "#f59e0b", icon: "📦" });
  addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -16.0, y: 3.8, z: -9.0,  color: "#10b981", icon: "🔄" });
  addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 24.0,  y: 0,   z: 22.8,  color: "#f97316", icon: "🔥" });
  addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 24.0,  y: 3.8, z: -13.6, color: "#c084fc", icon: "✨" });

  return {
    mapCfg,
    mapBounds: { minX: -33.2, maxX: 33.2, minZ: -25.2, maxZ: 23.2 },
    playerSpawns: getMapSpawns("ferme"),
    colliders, worldMeshes, doorObjects, barricadeObjects, stations, ladders, navNodes, animatedProps
  };
}
