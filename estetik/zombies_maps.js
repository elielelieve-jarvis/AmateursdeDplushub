import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

// --- MÉTADONNÉES DES 3 CARTES ---
export const MAPS = {
  urbain: {
    id: "urbain",
    zombieTheme: "bunker",
    name: "Centre-Ville Maudit",
    icon: "🏙️",
    desc: "Carrefour urbain de nuit, Café-Tabac D+ à étages, avenue barrée, passerelle, Station-Service & Garage.",
    sky: 0x070b17,
    fog: 0x0c1222,
    fogNear: 24,
    fogFar: 92,
    ambientSky: 0x52658f,
    ambientGround: 0x111827,
    sunCol: 0xdbeafe,
    sunInt: 0.58
  },
  ferme: {
    id: "ferme",
    zombieTheme: "labo",
    name: "La Ferme Maudite",
    icon: "🚜",
    desc: "Corps de ferme au clair de lune : Maison, puits, Grande Grange à fenil, Moulin qui tourne & Silo PaP.",
    sky: 0x150e1c,
    fog: 0x1e1526,
    fogNear: 24,
    fogFar: 95,
    ambientSky: 0x856474,
    ambientGround: 0x1e150e,
    sunCol: 0xfed7aa,
    sunInt: 0.66
  },
  nore: {
    id: "nore",
    zombieTheme: "nore",
    name: "Montagne Noire (Pic de Nore)",
    icon: "🏔️",
    desc: "Refuge D+ et feu de camp, vraie Passerelle de Mazamet suspendue, Croix de Prat & Tour Relais du Pic de Nore.",
    sky: 0x061224,
    fog: 0x0d213d,
    fogNear: 24,
    fogFar: 98,
    ambientSky: 0x6283b0,
    ambientGround: 0x1e293b,
    sunCol: 0xe0f2fe,
    sunInt: 0.74
  }
};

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

// Caillebotis acier galvanisé (tablier de la Passerelle de Mazamet)
function makeSteelGratingTex() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#64748b";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#334155";
  for (let x = 2; x < 128; x += 16) {
    for (let y = 2; y < 128; y += 16) {
      g.fillRect(x, y, 11, 11);
    }
  }
  g.strokeStyle = "#cbd5e1";
  g.lineWidth = 2;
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

// Grillage latéral semi-transparent de la Passerelle de Mazamet
function makeWireMeshTex() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = "rgba(203, 213, 225, 0.72)";
  g.lineWidth = 2;
  for (let i = -128; i < 256; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
    g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke();
  }
  g.fillStyle = "rgba(226, 232, 240, 0.9)";
  g.fillRect(0, 0, 128, 6);
  g.fillRect(0, 122, 128, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSignSprite(text, borderCol, bg = "rgba(10,14,26,0.92)", scaleX = 3.0) {
  const c = document.createElement("canvas");
  c.width = 384; c.height = 74;
  const g = c.getContext("2d");
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(8, 8, 368, 58, 14); g.fill();
  g.strokeStyle = borderCol; g.lineWidth = 4; g.stroke();
  g.fillStyle = "#ffffff"; g.font = "900 21px 'Segoe UI', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 192, 38);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(scaleX, 0.58, 1);
  return sp;
}

// =========================================================
// CONSTRUCTEUR PRINCIPAL DE MAP 3D ORGANIQUE
// =========================================================
export function buildZombieMap(scene, mapId) {
  const mapCfg = MAPS[mapId] || MAPS.urbain;
  const colliders = [];
  const worldMeshes = [];
  const doorObjects = new Map();
  const barricadeObjects = new Map();
  const stations = [];
  const ladders = [];
  const navNodes = [];
  const animatedProps = [];

  // Matériaux communs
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

  // --- GRAPHE DE NAVIGATION STRICT ---
  function pushNode(id, x, y, z, links = [], extra = {}) {
    const node = { id, x, y, z, links: [], ...extra };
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
        minY: y, maxY: y + h,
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
    const postCount = Math.max(2, Math.ceil(len / 3.0) + 1);
    for (let i = 0; i < postCount; i++) {
      const px = x1 + (i / (postCount - 1)) * len;
      addBox(px, 0, z, 0.28, height, 0.28, postMat, { solid: false, raycast: false });
    }
    [0.55, 1.35, 2.15].forEach((ry) => {
      if (ry < height) addBox(cx, ry, z, len, 0.16, 0.16, railMat, { solid: false, raycast: false });
    });
    colliders.push({ minX: x1, maxX: x2, minY: 0, maxY: 3.6, minZ: z - 0.32, maxZ: z + 0.32, active: true });
  }

  function addOpenFenceX(x, z1, z2, postMat, railMat, height = 2.6) {
    const len = z2 - z1;
    if (len < 0.3) return;
    const cz = (z1 + z2) / 2;
    const postCount = Math.max(2, Math.ceil(len / 3.0) + 1);
    for (let i = 0; i < postCount; i++) {
      const pz = z1 + (i / (postCount - 1)) * len;
      addBox(x, 0, pz, 0.28, height, 0.28, postMat, { solid: false, raycast: false });
    }
    [0.55, 1.35, 2.15].forEach((ry) => {
      if (ry < height) addBox(x, ry, cz, 0.16, 0.16, len, railMat, { solid: false, raycast: false });
    });
    colliders.push({ minX: x - 0.32, maxX: x + 0.32, minY: 0, maxY: 3.6, minZ: z1, maxZ: z2, active: true });
  }

  function addStairsWithNav(prefix, x0, z0, y0, y1, dirX, dirZ, width, runLen, mat, botConnect = [], topConnect = []) {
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

    const bx = x0 - dirX * 0.85;
    const bz = z0 - dirZ * 0.85;
    const mx = x0 + dirX * (runLen * 0.5);
    const mz = z0 + dirZ * (runLen * 0.5);
    const tx = x0 + dirX * (runLen + 0.75);
    const tz = z0 + dirZ * (runLen + 0.75);

    pushNode(`${prefix}_bot`, bx, y0, bz, botConnect);
    pushNode(`${prefix}_mid`, mx, (y0 + y1) * 0.5, mz, [`${prefix}_bot`], { isStair: true });
    pushNode(`${prefix}_top`, tx, y1, tz, [`${prefix}_mid`, ...topConnect]);
  }

  function addLadderWithNav(id, x, z, minY, maxY, faceX, faceZ, topX, topZ, botConnect = [], topConnect = []) {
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
    pushNode(`${id}_bot`, footX, minY, footZ, botConnect);
    pushNode(`${id}_top`, footX, maxY, footZ, [], { isLadderTop: true });
    linkNodes(`${id}_bot`, `${id}_top`, { climb: true });
    pushNode(`${id}_exit`, topX, maxY, topZ, [`${id}_top`, ...topConnect]);
  }

  // Passerelle himalayenne de Mazamet (acier galvanisé, câbles courbes, suspentes, grillage & LEDs de nuit)
  function buildPasserelleMazamet({ x1, x2, y, z, width = 3.0 }) {
    const len = x2 - x1;
    const cx = (x1 + x2) / 2;
    const halfW = width / 2;

    const gratingMat = new THREE.MeshLambertMaterial({ map: makeSteelGratingTex() });
    const meshMat = new THREE.MeshBasicMaterial({
      map: makeWireMeshTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false
    });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    // 1. Tablier caillebotis acier galvanisé (100% plat et praticable)
    addBox(cx, y - 0.26, z, len + 0.4, 0.26, width, gratingMat);

    // 2. Portiques d'ancrage en acier galvanisé aux deux extrémités (totalement dégagés au milieu)
    const pylonH = 3.1;
    [x1, x2].forEach((px) => {
      [-halfW - 0.12, halfW + 0.12].forEach((dz) => {
        addBox(px, y, z + dz, 0.34, pylonH, 0.34, galvaSteelMat, { solid: false, raycast: false });
        // Socle béton d'ancrage
        addBox(px, y - 0.3, z + dz, 0.56, 0.55, 0.56, rockMat, { solid: false, raycast: false });
      });
      // Arche haute au-dessus de l'entrée (y + pylonH)
      addBox(px, y + pylonH - 0.18, z, 0.28, 0.24, width + 0.52, galvaSteelMat, { solid: false, raycast: false });
    });

    // 3. Gros câbles porteurs en chaînette + grillages + suspentes + LEDs des deux côtés
    [-1, 1].forEach((side) => {
      const zEdge = z + side * (halfW + 0.08);
      const yTopEnd = y + pylonH - 0.22;
      const yMidSag = y + 1.55;

      // Câble porteur courbe (TubeGeometry sur QuadraticBezierCurve3)
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x1, yTopEnd, zEdge),
        new THREE.Vector3(cx, yMidSag, zEdge),
        new THREE.Vector3(x2, yTopEnd, zEdge)
      );
      const mainCable = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.065, 6, false), cableMat);
      scene.add(mainCable);

      // Haubans d'ancrage inclinés qui partent derrière chaque portique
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

      // Câble au vent stabilisateur sous le tablier (signature technique de la Passerelle de Mazamet !)
      const windCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x1, y - 0.35, zEdge),
        new THREE.Vector3(cx, y - 1.55, zEdge + side * 0.95),
        new THREE.Vector3(x2, y - 0.35, zEdge)
      );
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(windCurve, 14, 0.045, 5, false), cableMat));

      // Grillage de protection semi-transparent (1.32m de haut)
      const fencePlane = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.32), meshMat);
      fencePlane.position.set(cx, y + 0.66, zEdge);
      scene.add(fencePlane);

      // Main courante acier + fine rampe LED lumineuse
      addBox(cx, y + 1.30, zEdge, len, 0.08, 0.10, galvaSteelMat, { solid: false, raycast: false });
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.06), ledMat);
      ledStrip.position.set(cx, y + 1.24, zEdge - side * 0.05);
      scene.add(ledStrip);

      // Garde-corps physique léger (empêche de glisser par erreur, mais sautable avec Espace si besoin)
      colliders.push({
        minX: x1 + 0.1, maxX: x2 - 0.1, minY: y, maxY: y + 1.05,
        minZ: zEdge - 0.09, maxZ: zEdge + 0.09, active: true, playerOnly: true
      });
    });

    // 4. Cadres / suspentes métalliques réguliers + traverses sous le tablier
    const frameCount = 7;
    for (let i = 1; i <= frameCount; i++) {
      const t = i / (frameCount + 1);
      const fx = x1 + len * t;
      // Hauteur exacte sur la parabole de Bézier : (1-t)²*y0 + 2(1-t)t*ym + t²*y0
      const yEnd = y + pylonH - 0.22;
      const yMid = y + 1.55;
      const cableY = (1 - t) * (1 - t) * yEnd + 2 * (1 - t) * t * yMid + t * t * yEnd;
      const rodH = Math.max(1.32, cableY - y);

      [-1, 1].forEach((side) => {
        const zEdge = z + side * (halfW + 0.08);
        addBox(fx, y, zEdge, 0.08, rodH, 0.08, galvaSteelMat, { solid: false, raycast: false });
      });
      // Traverse acier sous le tablier
      addBox(fx, y - 0.36, z, 0.14, 0.12, width + 0.35, galvaSteelMat, { solid: false, raycast: false });
    }

    // Animation nocturne douce des LEDs de la Passerelle de Mazamet
    let ledT = 0;
    const ledPalette = [new THREE.Color(0x38bdf8), new THREE.Color(0x60a5fa), new THREE.Color(0xc084fc), new THREE.Color(0xf43f5e)];
    animatedProps.push((dt) => {
      ledT += dt * 0.45;
      const idx = Math.floor(ledT) % ledPalette.length;
      const next = (idx + 1) % ledPalette.length;
      const frac = ledT - Math.floor(ledT);
      ledMat.color.copy(ledPalette[idx]).lerp(ledPalette[next], frac);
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
      [-1.7, 0, 1.7].forEach((off) => {
        const px = isWideX ? x + off : x;
        const pz = isWideX ? z : z + off;
        addPart(new THREE.BoxGeometry(isWideX ? 1.45 : 0.75, 0.95, isWideX ? 0.75 : 1.45), lightMetalMat, px, 0.48, pz);
        addPart(new THREE.BoxGeometry(isWideX ? 1.55 : 0.22, 0.48, isWideX ? 0.22 : 1.55), hazardMat, px, 1.42, pz);
      });
      const siren = addPart(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2244 }), x, 1.85, z);
      let st = 0;
      animatedProps.push((dt) => {
        if (!grp.visible) return;
        st += dt * 7;
        siren.material.color.setHex(Math.sin(st) > 0 ? 0xff2244 : 0x3b82f6);
      });
    } else if (style === "shutter") {
      addPart(new THREE.BoxGeometry(w, 3.1, d), darkMetalMat, x, 1.55, z);
      for (let py = 0.45; py < 2.9; py += 0.52) {
        addPart(new THREE.BoxGeometry(w + 0.08, 0.14, d + 0.08), lightMetalMat, x, py, z);
      }
      addPart(new THREE.BoxGeometry(w + 0.12, 0.32, d + 0.12), hazardMat, x, 0.22, z);
    } else if (style === "gate") {
      const posts = 6;
      for (let i = 0; i < posts; i++) {
        const off = -span / 2 + 0.35 + (i / (posts - 1)) * (span - 0.7);
        addPart(new THREE.BoxGeometry(0.14, 2.7, 0.14), darkMetalMat, isWideX ? x + off : x, 1.35, isWideX ? z : z + off);
      }
      addPart(new THREE.BoxGeometry(isWideX ? span : 0.18, 0.2, isWideX ? 0.18 : span), hazardMat, x, 1.45, z);
      addPart(new THREE.BoxGeometry(isWideX ? span : 0.16, 0.16, isWideX ? 0.16 : span), darkMetalMat, x, 2.55, z);
    } else if (style === "barn_doors") {
      addPart(new THREE.BoxGeometry(w, 3.2, d), redPaintMat, x, 1.6, z);
      addPart(new THREE.BoxGeometry(w + 0.12, 0.24, d + 0.12), whiteMat, x, 1.6, z);
      addPart(new THREE.BoxGeometry(isWideX ? 0.28 : w + 0.14, 3.2, isWideX ? d + 0.14 : 0.28), darkWoodMat, x, 1.6, z);
    } else if (style === "cart") {
      addPart(new THREE.BoxGeometry(isWideX ? 2.6 : 1.3, 1.0, isWideX ? 1.3 : 2.6), darkWoodMat, x, 0.75, z, 0, 0.18, 0.25);
      addPart(new THREE.CylinderGeometry(0.65, 0.65, 0.18, 12), plankMat, x, 1.25, z + (isWideX ? 0.5 : 1.1), Math.PI / 2, 0, 0);
      addPart(new THREE.BoxGeometry(1.5, 1.2, 1.4), hayMat, isWideX ? x - 1.9 : x, 0.6, isWideX ? z : z - 1.8);
      addPart(new THREE.BoxGeometry(1.5, 1.3, 1.4), hayMat, isWideX ? x + 1.9 : x, 0.65, isWideX ? z : z + 1.8);
    } else if (style === "logs") {
      addPart(new THREE.CylinderGeometry(0.45, 0.52, span + 0.6, 8), trunkMat, x, 0.45, z, isWideX ? 0 : Math.PI / 2, 0.06, isWideX ? Math.PI / 2 : 0);
      addPart(new THREE.CylinderGeometry(0.42, 0.48, span + 0.4, 8), darkWoodMat, x, 1.22, z + (isWideX ? 0.25 : 0), isWideX ? 0 : Math.PI / 2, -0.08, isWideX ? Math.PI / 2 : 0);
      addPart(new THREE.DodecahedronGeometry(0.85, 0), leafSnow, isWideX ? x - 1.6 : x, 1.65, isWideX ? z : z - 1.5);
    } else if (style === "rocks") {
      [-1.8, -0.5, 0.7, 1.9].forEach((off, idx) => {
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
    sign.position.set(x, 2.55, z);
    grp.add(sign);
    scene.add(grp);

    const col = {
      minX: x - w / 2, maxX: x + w / 2,
      minY: 0, maxY: 3.6,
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
      addBox(x - openW / 2 - 0.18, 0, z, 0.36, 2.85, 0.72, frameMat);
      addBox(x + openW / 2 + 0.18, 0, z, 0.36, 2.85, 0.72, frameMat);
      addBox(x, 2.7, z, openW + 0.72, 0.36, 0.72, frameMat);
      colliders.push({
        minX: x - openW / 2, maxX: x + openW / 2, minY: 0.8, maxY: 3.2,
        minZ: z - 0.55, maxZ: z + 0.55, active: true, playerOnly: true
      });
    } else {
      addBox(x, 0, z, 0.65, 0.85, openW, frameMat);
      addBox(x, 0, z - openW / 2 - 0.18, 0.72, 2.85, 0.36, frameMat);
      addBox(x, 0, z + openW / 2 + 0.18, 0.72, 2.85, 0.36, frameMat);
      addBox(x, 2.7, z, 0.72, 0.36, openW + 0.72, frameMat);
      colliders.push({
        minX: x - 0.55, maxX: x + 0.55, minY: 0.8, maxY: 3.2,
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
    lamp.position.set(x + (isZWall ? 0 : inwardSign * 0.45), 2.68, z + (isZWall ? inwardSign * 0.45 : 0));
    grp.add(lamp);
    scene.add(grp);

    const outerPos = { x: isZWall ? x : x - inwardSign * 1.45, z: isZWall ? z - inwardSign * 1.45 : z };
    const spawnPos = { x: isZWall ? x : x - inwardSign * 5.6,  z: isZWall ? z - inwardSign * 5.6 : z };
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

    const hw = isBox ? 1.2 : 0.68;
    colliders.push({
      minX: st.x - hw, maxX: st.x + hw, minY: st.y, maxY: st.y + 2.3,
      minZ: st.z - 0.6, maxZ: st.z + 0.6, active: true
    });
  }

  function addLamp(x, y, z, col = 0xffe4b5, intensity = 28, dist = 34) {
    const pt = new THREE.PointLight(col, intensity, dist, 1.45);
    pt.position.set(x, y, z);
    scene.add(pt);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, y, 6), darkMetalMat);
    pole.position.set(x, y / 2, z);
    scene.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshBasicMaterial({ color: col }));
    bulb.position.set(x, y, z);
    scene.add(bulb);
  }

  function addPineTree(x, z, scale = 1.0, snowy = false, solid = true) {
    if (solid) addBox(x, 0, z, 0.55 * scale, 2.6 * scale, 0.55 * scale, trunkMat);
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

  function addDeciduousTree(x, z, scale = 1.0, solid = true) {
    if (solid) addBox(x, 0, z, 0.55 * scale, 2.8 * scale, 0.55 * scale, trunkMat);
    else {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.34 * scale, 2.8 * scale, 6), trunkMat);
      tr.position.set(x, 1.4 * scale, z); scene.add(tr);
    }
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1 * scale, 0), leafMid);
    crown.position.set(x, 4.3 * scale, z); scene.add(crown);
  }

  function addCar(x, z, rotY, bodyColor) {
    const g = new THREE.Group();
    const bm = new THREE.MeshLambertMaterial({ color: bodyColor });
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.85, 4.1), bm);
    base.position.y = 0.65;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 2.0), bm);
    cabin.position.set(0, 1.4, -0.15);
    const wMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    [[-0.95, 1.25], [0.95, 1.25], [-0.95, -1.25], [0.95, -1.25]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 10), wMat);
      w.rotation.z = Math.PI / 2; w.position.set(wx, 0.36, wz); g.add(w);
    });
    const headL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.2, 0.08), windowGlowMat);
    headL.position.set(-0.65, 0.75, 2.06);
    const headR = headL.clone(); headR.position.x = 0.65;
    g.add(base, cabin, headL, headR);
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
    worldMeshes.push(base, cabin);
    const isRot = Math.abs(Math.sin(rotY)) > 0.5;
    const hw = isRot ? 2.1 : 1.05;
    const hd = isRot ? 1.05 : 2.1;
    colliders.push({ minX: x - hw, maxX: x + hw, minY: 0, maxY: 1.7, minZ: z - hd, maxZ: z + hd, active: true });
  }

  function buildHeroStartBuilding({ wallMat, floorMat, roofMat, railMat, stairMat, signLabel, signCol, signBg, pitchedRoof = false }) {
    addBox(-10.35, 0, 8, 3.3, 3.5, 0.45, wallMat);
    addBox(-3.65, 0, 8, 3.3, 3.5, 0.45, wallMat);
    addBox(-7.0, 2.75, 8, 3.4, 0.75, 0.45, wallMat);
    addBox(-7.0, 0, -1, 10.0, 3.5, 0.45, wallMat);
    addBox(-12.0, 0, 3.5, 0.45, 3.5, 9.0, wallMat);
    addBox(-2.0, 0, 0.4, 0.45, 3.5, 2.8, wallMat);
    addBox(-2.0, 0, 6.6, 0.45, 3.5, 2.8, wallMat);
    addBox(-2.0, 2.75, 3.5, 0.45, 0.75, 3.4, wallMat);

    addBox(-1.74, 1.5, 6.6, 0.08, 1.1, 1.4, windowGlowMat, { solid: false, raycast: false });
    addBox(-3.6, 1.5, 8.26, 1.4, 1.1, 0.08, windowGlowMat, { solid: false, raycast: false });

    addBox(-6.75, 3.30, 3.7, 11.1, 0.35, 11.0, floorMat);
    addBox(-13.6, 3.30, -0.5, 2.8, 0.35, 2.6, floorMat);

    addBox(-12.2, 3.65, 5.0, 0.20, 0.90, 8.4, railMat);
    addBox(-8.1, 3.65, -1.7, 13.8, 0.90, 0.20, railMat);
    addBox(-14.9, 3.65, -0.5, 0.20, 0.90, 2.5, railMat);
    addBox(-8.8, 3.65, 9.1, 6.8, 0.90, 0.20, railMat);

    addBox(-7.0, 3.65, 3.1, 5.0, 2.85, 5.0, wallMat);
    addBox(-7.0, 6.50, 3.1, 5.8, 0.30, 5.8, roofMat);
    addBox(-7.0, 6.80, pitchedRoof ? 0.4 : 0.3, 5.6, pitchedRoof ? 0.55 : 0.60, 0.22, railMat);

    const sp = makeSignSprite(signLabel, signCol, signBg, 3.8);
    sp.position.set(-7.0, 7.9, 6.1);
    scene.add(sp);

    pushNode("b1_in", -7.0, 0, 3.5, []);
    pushNode("b1_door_s", -7.0, 0, 9.5, ["b1_in", "s_sw", "s_center"]);
    pushNode("b1_door_e", 0.2, 0, 3.5, ["b1_in", "s_center", "s_n_gate"]);

    pushNode("b1_balc_nw", -10.9, 3.65, -0.4, []);
    pushNode("b1_balc_sw", -10.9, 3.65, 7.2, ["b1_balc_nw"]);
    pushNode("b1_balc_se", -2.8, 3.65, 7.2, ["b1_balc_sw"]);
    pushNode("b1_balc_ne", -2.8, 3.65, 3.1, ["b1_balc_se"]);
    pushNode("b1_roof", -7.0, 6.80, 3.1, []);

    addStairsWithNav("st_b1", -13.6, 7.8, 0, 3.65, 0, -1, 2.6, 7.0, stairMat, ["s_w_gate", "s_sw"], ["b1_balc_nw"]);
    addLadderWithNav("lad_b1", -4.42, 3.1, 3.65, 6.80, 1, 0, -5.8, 3.1, ["b1_balc_ne", "b1_balc_se"], ["b1_roof"]);
  }

  // --- NŒUDS DE NAVIGATION AU SOL ---
  pushNode("s_center", 4.5, 0, 10.5, []);
  pushNode("s_sw", -10.0, 0, 16.5, ["s_center"]);
  pushNode("s_se", 10.0, 0, 16.5, ["s_center", "s_sw"]);
  pushNode("s_n_gate", 1.0, 0, -3.5, ["s_center"]);
  pushNode("s_w_gate", -13.5, 0, 12.0, ["s_sw"]);
  pushNode("s_e_gate", 12.5, 0, 6.0, ["s_center", "s_se"]);

  pushNode("n_gate", 1.0, 0, -8.5, []);
  pushNode("n_mid", 0.5, 0, -15.5, ["n_gate"]);
  pushNode("n_nw", -10.0, 0, -21.5, ["n_mid"]);
  pushNode("n_ne", 10.0, 0, -21.5, ["n_mid", "n_gate"]);

  pushNode("w_gate", -18.5, 0, 12.0, []);
  pushNode("w_mid", -27.5, 0, 6.0, ["w_gate"]);
  pushNode("w_s", -22.5, 0, 16.0, ["w_gate", "w_mid"]);
  pushNode("w_n", -18.5, 0, 4.5, ["w_gate", "w_mid"]);

  pushNode("e_gate", 17.5, 0, 6.0, []);
  pushNode("e_mid", 27.5, 0, 6.0, ["e_gate"]);
  pushNode("e_s", 22.0, 0, 15.0, ["e_gate", "e_mid"]);
  pushNode("e_n", 27.2, 0, -3.0, ["e_mid"]);

  const commonBars = [
    { id: "bar_1", x: -10, z: 20,  axis: "z", inwardSign: -1, zone: "start", entryNodeId: "s_sw" },
    { id: "bar_2", x: 10,  z: 20,  axis: "z", inwardSign: -1, zone: "start", entryNodeId: "s_se" },
    { id: "bar_3", x: -10, z: -24, axis: "z", inwardSign: 1,  zone: "nord",  entryNodeId: "n_nw" },
    { id: "bar_4", x: 10,  z: -24, axis: "z", inwardSign: 1,  zone: "nord",  entryNodeId: "n_ne" },
    { id: "bar_5", x: -30, z: 6,   axis: "x", inwardSign: 1,  zone: "ouest", entryNodeId: "w_mid" },
    { id: "bar_6", x: 30,  z: 6,   axis: "x", inwardSign: -1, zone: "est",   entryNodeId: "e_mid" }
  ];

  function buildOrganicPerimeter({ useOpenFences, wallMat, postMat, railMat, barFrameMat, doors }) {
    const segZ = (z, x1, x2) => useOpenFences ? addOpenFenceZ(z, x1, x2, postMat, railMat) : addBox((x1 + x2) / 2, 0, z, x2 - x1, 3.8, 0.65, wallMat);
    const segX = (x, z1, z2) => useOpenFences ? addOpenFenceX(x, z1, z2, postMat, railMat) : addBox(x, 0, (z1 + z2) / 2, 0.65, 3.8, z2 - z1, wallMat);

    segZ(20, -30, -11.4);
    segZ(20, -8.6, 8.6);
    segZ(20, 11.4, 30);

    segZ(-24, -18, -11.4);
    segZ(-24, -8.6, 8.6);
    segZ(-24, 11.4, 18);
    segX(-18, -24, -8);
    segX(18, -24, -10);

    segZ(-8, -30, -18);
    segZ(-10, 18, 30);

    segX(-30, -8, 4.6);
    segX(-30, 7.4, 20);
    segX(30, -10, 4.6);
    segX(30, 7.4, 20);

    segZ(-6, -18, -2);
    segZ(-6, 4, 15);
    segZ(-6, 15, 18);
    segX(-16, -8, 9);
    segX(-16, 15, 20);
    segX(15, -10, 3);
    segX(15, 9, 20);

    doors.forEach((d) => addNaturalDoor(d));
    commonBars.forEach((b) => addBarricade(b.id, b.x, b.z, b.axis, b.inwardSign, b.zone, b.entryNodeId, barFrameMat));
    linkNodes("s_n_gate", "n_gate", { doorReq: "door_n" });
    linkNodes("s_w_gate", "w_gate", { doorReq: "door_w" });
    linkNodes("s_e_gate", "e_gate", { doorReq: "door_e" });
  }

  // =========================================================
  // MAP 1 : 🏙️ CENTRE-VILLE MAUDIT (URBAIN)
  // =========================================================
  if (mapCfg.id === "urbain") {
    const asphaltMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#1e232d", "#1a1f28", 32, 32) });
    const sidewalkMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
    const concreteMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#4e5666", "#353b47", 4, 2) });
    const brickMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#854436", "#4b261e", 3, 2) });
    const cafeWallMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#3e4c61", "#252f3d", 3, 2) });
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x2c3645 });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), asphaltMat);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground); worldMeshes.push(ground);

    for (let z = -22; z <= 18; z += 4.5) {
      addBox(1.0, 0.01, z, 0.25, 0.02, 2.2, whiteMat, { solid: false, raycast: false });
    }
    for (let x = -26; x <= 26; x += 4.5) {
      addBox(x, 0.01, 12.0, 2.2, 0.02, 0.25, whiteMat, { solid: false, raycast: false });
    }
    addBox(-7.0, 0.01, 3.5, 13.5, 0.06, 12.5, sidewalkMat, { solid: false, raycast: false });

    buildOrganicPerimeter({
      useOpenFences: true,
      wallMat: concreteMat,
      postMat: darkMetalMat,
      railMat: lightMetalMat,
      barFrameMat: concreteMat,
      doors: [
        { id: "door_n", name: "Barrage Avenue Nord",  cost: 750,  x: 1,   z: -6, w: 6.0, d: 1.0, zone: "nord",  style: "police" },
        { id: "door_w", name: "Station-Service",      cost: 1000, x: -16, z: 12, w: 0.9, d: 6.0, zone: "ouest", style: "gate" },
        { id: "door_e", name: "Entrepôt Pack-a-Punch",cost: 1500, x: 15,  z: 6,  w: 0.9, d: 6.0, zone: "est",   style: "shutter" }
      ]
    });

    buildHeroStartBuilding({
      wallMat: cafeWallMat, floorMat: roofMat, roofMat, railMat: darkMetalMat, stairMat: concreteMat,
      signLabel: "☕ CAFÉ-TABAC D+", signCol: "#f97316", signBg: "rgba(30,12,8,0.92)"
    });
    addBox(-9.5, 0, 0.4, 3.6, 1.05, 0.85, plankMat);
    addCar(8.0, 2.5, 0.12, 0x1d4ed8);

    addBox(-10.0, 0, -19.0, 8.0, 3.5, 0.45, brickMat);
    addBox(-14.0, 0, -15.0, 0.45, 3.5, 8.0, brickMat);
    addBox(-6.0, 0, -15.0, 0.45, 3.5, 8.0, brickMat);
    addBox(-12.75, 0, -11.0, 2.5, 3.5, 0.45, brickMat);
    addBox(-7.25, 0, -11.0, 2.5, 3.5, 0.45, brickMat);
    addBox(-10.0, 2.75, -11.0, 3.0, 0.75, 0.45, brickMat);
    addBox(-10.0, 3.30, -15.0, 8.4, 0.35, 8.4, roofMat);
    addBox(0.2, 3.35, -16.0, 12.2, 0.30, 3.0, lightMetalMat);
    addBox(9.6, 0, -15.5, 6.8, 3.65, 7.0, brickMat);
    addBox(9.6, 3.65, -18.9, 6.6, 0.85, 0.20, darkMetalMat);

    pushNode("u_imm_door", -10.0, 0, -9.6, ["n_gate", "n_mid"]);
    pushNode("u_imm_in", -10.0, 0, -15.0, ["u_imm_door"]);
    pushNode("u_imm_top", -9.0, 3.65, -16.0, []);
    pushNode("u_bridge", 0.2, 3.65, -16.0, ["u_imm_top"]);
    pushNode("u_balc_e", 9.6, 3.65, -16.0, ["u_bridge"]);
    addStairsWithNav("st_u_imm", -4.4, -10.2, 0, 3.65, 0, -1, 2.4, 6.4, concreteMat, ["n_gate", "n_mid"], ["u_imm_top"]);
    addLadderWithNav("lad_u_east", 9.6, -11.92, 0, 3.65, 0, 1, 9.6, -13.6, ["n_mid", "n_gate"], ["u_balc_e"]);

    addBox(-22.5, 0, -5.5, 7.6, 3.5, 3.6, cafeWallMat);
    addBox(-22.5, 3.50, -1.0, 8.6, 0.35, 10.6, redPaintMat);
    addBox(-26.2, 0, 3.6, 0.45, 3.5, 0.45, whiteMat);
    addBox(-18.8, 0, 3.6, 0.45, 3.5, 0.45, whiteMat);
    addBox(-22.5, 0, 0.5, 1.2, 1.65, 0.8, redPaintMat);

    pushNode("u_gas_roof", -22.5, 3.85, -0.5, []);
    addStairsWithNav("st_u_gas", -19.8, 11.4, 0, 3.85, 0, -1, 2.4, 6.8, concreteMat, ["w_gate", "w_s"], ["u_gas_roof"]);
    addLadderWithNav("lad_u_gas", -18.12, -0.5, 0, 3.85, 1, 0, -19.6, -0.5, ["w_n", "w_gate"], ["u_gas_roof"]);

    addBox(21.8, 0, -8.0, 7.6, 3.5, 0.45, concreteMat);
    addBox(25.5, 0, -3.0, 0.45, 3.5, 10.0, concreteMat);
    addBox(21.8, 0, 2.0, 7.6, 3.5, 0.45, concreteMat);
    addBox(21.8, 3.30, -3.0, 8.0, 0.35, 10.4, roofMat);
    addCar(21.5, 15.6, Math.PI / 2, 0xd97706);

    pushNode("u_gar_in", 21.5, 0, -3.0, ["e_gate", "e_mid"]);
    pushNode("u_gar_top", 21.8, 3.65, -3.0, []);
    addStairsWithNav("st_u_gar", 19.6, 9.2, 0, 3.65, 0, -1, 2.5, 7.0, concreteMat, ["e_gate", "e_s"], ["u_gar_top"]);
    addLadderWithNav("lad_u_gar", 24.0, 2.28, 0, 3.65, 0, 1, 24.0, 0.6, ["e_mid", "e_gate"], ["u_gar_top"]);

    const skylineMat = new THREE.MeshLambertMaterial({ color: 0x151c2c });
    const skylineSpots = [
      [-48, -32, 12, 26, 12], [-30, -44, 14, 34, 10], [-10, -46, 12, 28, 12], [12, -46, 15, 38, 12],
      [34, -42, 12, 24, 12], [48, -22, 12, 32, 14], [48, 4, 12, 26, 14], [46, 30, 14, 30, 12],
      [24, 42, 14, 24, 10], [0, 44, 16, 36, 12], [-24, 42, 14, 28, 10], [-46, 28, 12, 26, 12],
      [-48, 2, 12, 34, 14], [-46, -16, 10, 22, 10]
    ];
    skylineSpots.forEach(([bx, bz, bw, bh, bd], idx) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), skylineMat);
      m.position.set(bx, bh / 2, bz);
      scene.add(m);
      const winMat = idx % 2 === 0 ? windowGlowMat : windowCyanMat;
      for (let wy = 4; wy < bh - 3; wy += 4.5) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.15, 0.9, bd + 0.15), winMat);
        strip.position.set(bx, wy, bz);
        scene.add(strip);
      }
    });

    addLamp(4.5, 5.6, 12, 0xffe4b5, 32, 36);
    addLamp(1.0, 5.6, -15, 0x93c5fd, 28, 34);
    addLamp(-22, 5.6, 11, 0xfef08a, 28, 32);
    addLamp(22, 5.6, 10, 0xfde68a, 28, 32);

    addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -10.5,y: 0,    z: 6.2,   color: "#38bdf8", icon: "💙" });
    addStation({ id: "box",     type: "box",                   name: "Boîte Mystère",       cost: 950,  x: 11.5, y: 0,    z: 14.5,  color: "#facc15", icon: "🎁" });
    addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: 10.0, y: 3.65, z: -17.2, color: "#ef4444", icon: "❤️" });
    addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: -10.0,y: 0,    z: -17.2, color: "#f59e0b", icon: "📦" });
    addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -26.5,y: 0,    z: 16.5,  color: "#10b981", icon: "🔄" });
    addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -22.5,y: 3.85, z: -3.5,  color: "#22c55e", icon: "⚡" });
    addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 23.6, y: 0,    z: -6.2,  color: "#f97316", icon: "🔥" });
    addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 21.8, y: 3.65, z: -6.2,  color: "#c084fc", icon: "✨" });
  }

  // =========================================================
  // MAP 2 : 🚜 LA FERME MAUDITE
  // =========================================================
  else if (mapCfg.id === "ferme") {
    const fieldGrassMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#3f592c", "#385026", 30, 30) });
    const dirtYardMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#6b5139", "#5e4630", 16, 16) });
    const barnRedMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#991b1b", "#5c0f0f", 2) });
    const houseStoneMat = new THREE.MeshLambertMaterial({ map: makeBrickTex("#a3a8b0", "#6f7580", 3, 2) });
    const tileRoofMat = new THREE.MeshLambertMaterial({ color: 0x7c2d12 });

    const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), fieldGrassMat);
    outerGround.rotation.x = -Math.PI / 2;
    scene.add(outerGround); worldMeshes.push(outerGround);

    const yard = new THREE.Mesh(new THREE.PlaneGeometry(58, 42), dirtYardMat);
    yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.02, -2);
    scene.add(yard);

    buildOrganicPerimeter({
      useOpenFences: true,
      wallMat: darkWoodMat,
      postMat: trunkMat,
      railMat: plankMat,
      barFrameMat: darkWoodMat,
      doors: [
        { id: "door_n", name: "Portes de la Grange", cost: 750,  x: 1,   z: -6, w: 6.0, d: 1.0, zone: "nord",  style: "barn_doors" },
        { id: "door_w", name: "Chariot du Moulin",   cost: 1000, x: -16, z: 12, w: 1.4, d: 6.0, zone: "ouest", style: "cart" },
        { id: "door_e", name: "Barrière du Silo",    cost: 1500, x: 15,  z: 6,  w: 0.9, d: 6.0, zone: "est",   style: "gate" }
      ]
    });

    buildHeroStartBuilding({
      wallMat: houseStoneMat, floorMat: plankMat, roofMat: tileRoofMat, railMat: darkWoodMat, stairMat: plankMat,
      signLabel: "🚜 MAISON DE LA FERME", signCol: "#f59e0b", signBg: "rgba(35,20,8,0.92)", pitchedRoof: true
    });

    const well = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 1.05, 10), houseStoneMat);
    well.position.set(5.5, 0.52, 8.5); scene.add(well); worldMeshes.push(well);
    addBox(4.6, 0, 8.5, 0.18, 2.5, 0.18, darkWoodMat, { solid: false, raycast: false });
    addBox(6.4, 0, 8.5, 0.18, 2.5, 0.18, darkWoodMat, { solid: false, raycast: false });
    addBox(5.5, 2.4, 8.5, 2.4, 0.32, 1.6, tileRoofMat, { solid: false, raycast: false });
    colliders.push({ minX: 4.3, maxX: 6.7, minY: 0, maxY: 1.5, minZ: 7.3, maxZ: 9.7, active: true });
    addBox(10.5, 0, 0.5, 2.2, 1.35, 1.6, hayMat);

    addBox(-10.0, 0, -19.0, 8.2, 3.5, 0.45, barnRedMat);
    addBox(-14.0, 0, -15.0, 0.45, 3.5, 8.2, barnRedMat);
    addBox(-6.0, 0, -15.0, 0.45, 3.5, 8.2, barnRedMat);
    addBox(-12.75, 0, -11.0, 2.5, 3.5, 0.45, barnRedMat);
    addBox(-7.25, 0, -11.0, 2.5, 3.5, 0.45, barnRedMat);
    addBox(-10.0, 2.75, -11.0, 3.0, 0.75, 0.45, barnRedMat);
    addBox(-10.0, 3.30, -15.0, 8.6, 0.35, 8.6, plankMat);
    addBox(0.2, 3.35, -16.0, 12.2, 0.30, 3.0, plankMat);
    addBox(9.6, 0, -15.5, 6.8, 3.65, 7.0, barnRedMat);
    addBox(9.6, 3.65, -18.9, 6.6, 0.85, 0.20, whiteMat);

    pushNode("f_barn_door", -10.0, 0, -9.6, ["n_gate", "n_mid"]);
    pushNode("f_barn_in", -10.0, 0, -15.0, ["f_barn_door"]);
    pushNode("f_barn_top", -9.0, 3.65, -16.0, []);
    pushNode("f_bridge", 0.2, 3.65, -16.0, ["f_barn_top"]);
    pushNode("f_loft_e", 9.6, 3.65, -16.0, ["f_bridge"]);
    addStairsWithNav("st_f_barn", -4.4, -10.2, 0, 3.65, 0, -1, 2.4, 6.4, plankMat, ["n_gate", "n_mid"], ["f_barn_top"]);
    addLadderWithNav("lad_f_east", 9.6, -11.92, 0, 3.65, 0, 1, 9.6, -13.6, ["n_mid", "n_gate"], ["f_loft_e"]);

    addBox(-23.0, 0, -5.2, 4.6, 8.2, 4.6, houseStoneMat);
    addBox(-22.5, 3.50, -0.5, 7.2, 0.35, 5.6, plankMat);
    const blades = new THREE.Group();
    blades.position.set(-23.0, 6.8, -2.75);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.48, 3.9, 0.14), plankMat);
      arm.position.set(Math.sin(i * Math.PI / 2) * 1.95, Math.cos(i * Math.PI / 2) * 1.95, 0);
      arm.rotation.z = -i * Math.PI / 2;
      blades.add(arm);
    }
    scene.add(blades);
    animatedProps.push((dt) => { blades.rotation.z += dt * 0.65; });
    addDeciduousTree(-26.2, 16.0, 1.0, true);
    addDeciduousTree(-18.5, 17.5, 0.9, true);

    pushNode("f_mill_top", -22.5, 3.85, -0.4, []);
    addStairsWithNav("st_f_mill", -20.0, 9.6, 0, 3.85, 0, -1, 2.4, 7.0, plankMat, ["w_gate", "w_s"], ["f_mill_top"]);
    addLadderWithNav("lad_f_mill", -18.82, -0.5, 0, 3.85, 1, 0, -20.2, -0.5, ["w_n", "w_gate"], ["f_mill_top"]);

    addCar(21.5, 15.6, 0.35, 0xdc2626);
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 12, 16), lightMetalMat);
    silo.position.set(27.2, 6.0, -7.2); scene.add(silo); worldMeshes.push(silo);
    colliders.push({ minX: 25.1, maxX: 29.3, minY: 0, maxY: 12, minZ: -9.3, maxZ: -5.1, active: true });
    addBox(21.5, 3.30, -2.7, 7.2, 0.35, 9.6, tileRoofMat);
    addBox(18.2, 0, -7.1, 0.48, 3.3, 0.48, darkWoodMat);
    addBox(24.8, 0, -7.1, 0.48, 3.3, 0.48, darkWoodMat);
    addBox(18.2, 0, 1.7, 0.48, 3.3, 0.48, darkWoodMat);
    addBox(24.8, 0, 1.7, 0.48, 3.3, 0.48, darkWoodMat);

    pushNode("f_silo_top", 21.5, 3.65, -2.5, []);
    addStairsWithNav("st_f_silo", 19.6, 9.2, 0, 3.65, 0, -1, 2.5, 7.0, plankMat, ["e_gate", "e_s"], ["f_silo_top"]);
    addLadderWithNav("lad_f_silo", 23.8, 2.18, 0, 3.65, 0, 1, 23.8, 0.5, ["e_mid", "e_gate"], ["f_silo_top"]);

    const hillMat = new THREE.MeshLambertMaterial({ color: 0x2c4220 });
    const wheatMat = new THREE.MeshLambertMaterial({ color: 0x856622 });
    [[-52, -38, 22, 11], [0, -54, 28, 13], [52, -36, 24, 12], [56, 22, 24, 10], [-56, 24, 26, 11], [0, 50, 30, 12]].forEach(([hx, hz, hr, hh]) => {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 8), hillMat);
      hill.position.set(hx, hh / 2 - 1, hz); scene.add(hill);
    });
    [[-42, -16], [42, -16], [-38, 28], [38, 28]].forEach(([wx, wz]) => {
      const patch = new THREE.Mesh(new THREE.BoxGeometry(16, 0.9, 12), wheatMat);
      patch.position.set(wx, 0.45, wz); scene.add(patch);
    });
    [[-36, 14], [-38, -2], [38, 14], [38, -2], [-18, -32], [18, -32], [-18, 30], [18, 30]].forEach(([tx, tz]) => {
      addDeciduousTree(tx, tz, 1.3, false);
    });

    addLamp(4.5, 5.2, 12, 0xffd7a8, 32, 36);
    addLamp(1.0, 5.2, -15, 0xfdba74, 28, 34);
    addLamp(-22, 5.2, 10, 0xfef08a, 28, 32);
    addLamp(22, 5.2, 10, 0xfdba74, 28, 32);

    addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -10.5,y: 0,    z: 6.2,   color: "#38bdf8", icon: "💙" });
    addStation({ id: "box",     type: "box",                   name: "Boîte Mystère",       cost: 950,  x: 11.5, y: 0,    z: 14.5,  color: "#facc15", icon: "🎁" });
    addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: 10.0, y: 3.65, z: -17.2, color: "#ef4444", icon: "❤️" });
    addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: -10.0,y: 0,    z: -17.2, color: "#f59e0b", icon: "📦" });
    addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -26.5,y: 0,    z: 16.5,  color: "#10b981", icon: "🔄" });
    addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -22.5,y: 3.85, z: -2.0,  color: "#22c55e", icon: "⚡" });
    addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 25.5, y: 0,    z: 16.0,  color: "#f97316", icon: "🔥" });
    addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 21.5, y: 3.65, z: -5.8,  color: "#c084fc", icon: "✨" });
  }

  // =========================================================
  // MAP 3 : 🏔️ MONTAGNE NOIRE (PIC DE NORE, PASSERELLE & CROIX DE PRAT)
  // =========================================================
  else {
    const snowMat = new THREE.MeshLambertMaterial({ map: makeGroundTex("#cbd5e1", "#b7c6d8", 30, 30) });
    const trailDirtMat = new THREE.MeshLambertMaterial({ color: 0x6b5845 });
    const chaletWoodMat = new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#7c4a21", "#4b2b11", 2) });
    const slateRoofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(195, 195), snowMat);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground); worldMeshes.push(ground);

    addBox(1.0, 0.01, -2.0, 4.6, 0.03, 38.0, trailDirtMat, { solid: false, raycast: false });
    addBox(0.0, 0.01, 11.5, 52.0, 0.03, 4.4, trailDirtMat, { solid: false, raycast: false });

    buildOrganicPerimeter({
      useOpenFences: true,
      wallMat: rockMat,
      postMat: trunkMat,
      railMat: chaletWoodMat,
      barFrameMat: rockMat,
      doors: [
        { id: "door_n", name: "Troncs — Passerelle",  cost: 750,  x: 1,   z: -6, w: 6.0, d: 1.4, zone: "nord",  style: "logs" },
        { id: "door_w", name: "Éboulement Croix Prat",cost: 1000, x: -16, z: 12, w: 1.5, d: 6.0, zone: "ouest", style: "rocks" },
        { id: "door_e", name: "Barrière Pic de Nore", cost: 1500, x: 15,  z: 6,  w: 1.2, d: 6.0, zone: "est",   style: "onf" }
      ]
    });

    // BÂTIMENT 1 : REFUGE DE MONTAGNE D+
    buildHeroStartBuilding({
      wallMat: chaletWoodMat, floorMat: chaletWoodMat, roofMat: slateRoofMat, railMat: plankMat, stairMat: chaletWoodMat,
      signLabel: "🏔️ REFUGE D+ • 1211m", signCol: "#38bdf8", signBg: "rgba(10,20,38,0.92)", pitchedRoof: true
    });
    addBox(-10.8, 0, 0.2, 1.3, 3.3, 1.3, rockMat);
    addBox(-10.1, 0.4, 0.2, 0.18, 0.9, 0.75, new THREE.MeshBasicMaterial({ color: 0xf97316 }), { solid: false, raycast: false });

    // Feu de camp
    const fireLight = new THREE.PointLight(0xf97316, 24, 18, 1.5);
    fireLight.position.set(5.5, 1.2, 6.5);
    scene.add(fireLight);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.0, 6), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    flame.position.set(5.5, 0.55, 6.5); scene.add(flame);
    addBox(5.5, 0, 6.5, 1.3, 0.28, 1.3, darkRockMat);
    let fireT = 0;
    animatedProps.push((dt) => {
      fireT += dt * 9;
      flame.scale.set(1 + Math.sin(fireT) * 0.12, 0.95 + Math.cos(fireT * 1.3) * 0.18, 1);
      fireLight.intensity = 22 + Math.sin(fireT * 1.7) * 5;
    });

    // NORD : CABANE + VRAIE PASSERELLE DE MAZAMET (Z=-17.0) + PITON D'HAUTPOUL
    addBox(-10.0, 0, -19.0, 8.0, 3.4, 0.45, chaletWoodMat);
    addBox(-14.0, 0, -15.0, 0.45, 3.4, 8.0, chaletWoodMat);
    addBox(-6.0, 0, -15.0, 0.45, 3.4, 8.0, chaletWoodMat);
    addBox(-12.75, 0, -11.0, 2.5, 3.4, 0.45, chaletWoodMat);
    addBox(-7.25, 0, -11.0, 2.5, 3.4, 0.45, chaletWoodMat);
    addBox(-10.0, 2.7, -11.0, 3.0, 0.7, 0.45, chaletWoodMat);
    addBox(-10.0, 3.25, -15.0, 8.4, 0.35, 8.4, slateRoofMat); // Toit y = 3.60
    // Palier haut d'escalier (Z: -15.2..-12.6, X: -5.8..-3.2) bien au Sud du garde-corps de la Passerelle !
    addBox(-4.5, 3.25, -13.9, 2.6, 0.35, 2.6, chaletWoodMat);

    // Piton rocheux Est (Hautpoul)
    addBox(9.6, 0, -15.5, 6.8, 3.60, 7.0, rockMat);

    // PASSERELLE DE MAZAMET SUSPENDUE (X: -5.8..+6.2, Z: -17.0, y: 3.60)
    buildPasserelleMazamet({ x1: -5.8, x2: 6.2, y: 3.60, z: -17.0, width: 3.0 });

    pushNode("n_cab_door", -10.0, 0, -9.6, ["n_gate", "n_mid"]);
    pushNode("n_cab_in", -10.0, 0, -15.0, ["n_cab_door"]);
    pushNode("n_cab_roof", -7.2, 3.60, -13.9, []);
    pushNode("n_pass_w", -7.2, 3.60, -17.0, ["n_cab_roof"]);
    pushNode("n_pass_mid", 0.2, 3.60, -17.0, ["n_pass_w"]);
    pushNode("n_pass_e", 8.6, 3.60, -17.0, ["n_pass_mid"]);
    addStairsWithNav("st_n_cab", -4.5, -8.4, 0, 3.60, 0, -1, 2.4, 5.4, chaletWoodMat, ["n_gate", "n_mid"], ["n_cab_roof"]);
    addLadderWithNav("lad_n_rock", 9.6, -11.92, 0, 3.60, 0, 1, 9.6, -13.6, ["n_mid", "n_gate"], ["n_pass_e"]);

    // OUEST : LA CROIX DE PRAT (avec son CERCLE ROUGE central !)
    addBox(-22.2, 0, -2.2, 8.0, 3.0, 8.4, rockMat);
    addBox(-22.2, 3.0, -5.0, 0.52, 7.4, 0.52, galvaSteelMat);
    addBox(-22.2, 7.6, -5.0, 4.0, 0.48, 0.48, galvaSteelMat);
    // Cercle rouge emblématique au centre de la Croix de Prat !
    const croixRing = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.16, 10, 26), brightRedMat);
    croixRing.position.set(-22.2, 7.84, -5.0);
    scene.add(croixRing);
    const croixGlow = new THREE.PointLight(0xef4444, 16, 14, 1.6);
    croixGlow.position.set(-22.2, 7.84, -3.9);
    scene.add(croixGlow);

    const croixSign = makeSignSprite("✝️ CROIX DE PRAT", "#ef4444", "rgba(32,10,16,0.92)", 3.2);
    croixSign.position.set(-22.2, 11.1, -5.0); scene.add(croixSign);
    addBox(-26.8, 3.0, -4.0, 3.4, 2.4, 4.4, darkRockMat);
    addPineTree(-18.2, 16.5, 1.05, true);
    addPineTree(-26.0, 16.5, 1.15, true);

    pushNode("n_croix_top", -21.5, 3.0, -1.2, []);
    pushNode("n_croix_hi", -26.6, 5.4, -4.0, []);
    addStairsWithNav("st_n_croix", -20.5, 8.2, 0, 3.0, 0, -1, 2.8, 6.2, darkRockMat, ["w_gate", "w_s"], ["n_croix_top"]);
    addLadderWithNav("lad_n_croix", -25.02, -4.0, 3.0, 5.4, 1, 0, -26.4, -4.0, ["n_croix_top"], ["n_croix_hi"]);

    // EST : SOMMET DU PIC DE NORE & TOUR RELAIS 26m
    addBox(21.9, 0, -3.0, 7.8, 3.65, 10.0, rockMat);
    for (let s = 0; s < 6; s++) {
      const colMat = s % 2 === 0 ? redPaintMat : whiteMat;
      const rBot = 1.5 - s * 0.2;
      const rTop = 1.5 - (s + 1) * 0.2;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.25, rTop), rBot, 3.6, 8), colMat);
      seg.position.set(23.5, 3.65 + s * 3.6 + 1.8, -5.4);
      scene.add(seg);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff0033 }));
    beacon.position.set(23.5, 25.5, -5.4);
    scene.add(beacon);
    let beaconT = 0;
    animatedProps.push((dt) => { beaconT += dt * 4.5; beacon.visible = Math.sin(beaconT) > -0.2; });
    addBox(23.5, 6.55, -5.4, 4.4, 0.30, 4.4, darkMetalMat);
    const picSign = makeSignSprite("📡 PIC DE NORE • 1211m", "#ef4444", "rgba(35,8,12,0.92)", 3.4);
    picSign.position.set(23.5, 9.7, -5.4); scene.add(picSign);

    pushNode("n_pic_top", 21.5, 3.65, -0.8, []);
    pushNode("n_pic_deck", 23.5, 6.85, -4.2, []);
    addStairsWithNav("st_n_pic", 20.0, 9.2, 0, 3.65, 0, -1, 2.8, 7.0, darkRockMat, ["e_gate", "e_s"], ["n_pic_top"]);
    addLadderWithNav("lad_n_pic", 23.5, -3.12, 3.65, 6.85, 0, 1, 23.5, -4.4, ["n_pic_top"], ["n_pic_deck"]);

    // HORIZON MONTAGNE NOIRE
    const peakMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    [
      [-54, -44, 24, 30], [-18, -56, 28, 36], [22, -56, 26, 34], [56, -40, 26, 32],
      [60, 10, 24, 28], [52, 46, 26, 26], [8, 56, 30, 32], [-34, 52, 26, 28],
      [-58, 22, 24, 26], [-60, -14, 24, 30]
    ].forEach(([mx, mz, mr, mh]) => {
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), peakMat);
      mtn.position.set(mx, mh / 2 - 2, mz); scene.add(mtn);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.42, mh * 0.42, 6), leafSnow);
      cap.position.set(mx, mh * 0.78 - 2, mz); scene.add(cap);
    });
    [[-38, 16], [-38, -2], [38, 16], [38, -2], [-22, -32], [22, -32], [-22, 30], [22, 30], [0, 32], [0, -34]].forEach(([tx, tz]) => {
      addPineTree(tx, tz, 1.45, true, false);
    });

    addLamp(4.5, 5.2, 13, 0xffe4b5, 30, 36);
    addLamp(1.0, 5.2, -15, 0xbae6fd, 28, 34);
    addLamp(-22, 7.0, 2, 0xfef08a, 30, 34);
    addLamp(22, 7.6, 2, 0xe0f2fe, 32, 36);

    addStation({ id: "revive",  type: "perk", perk: "revive",  name: "Quick Revive",        cost: 500,  x: -10.5,y: 0,    z: 6.2,   color: "#38bdf8", icon: "💙" });
    addStation({ id: "box",     type: "box",                   name: "Boîte Mystère",       cost: 950,  x: 11.5, y: 0,    z: 14.5,  color: "#facc15", icon: "🎁" });
    addStation({ id: "jugg",    type: "perk", perk: "jugg",    name: "Mastodonte (250 HP)", cost: 2500, x: 11.4, y: 3.60, z: -17.2, color: "#ef4444", icon: "❤️" });
    addStation({ id: "ammo",    type: "ammo",                  name: "Caisse Munitions",    cost: 1250, x: -10.0,y: 0,    z: -17.2, color: "#f59e0b", icon: "📦" });
    addStation({ id: "speed",   type: "perk", perk: "speed",   name: "Recharge Rapide",     cost: 2000, x: -26.5,y: 0,    z: 16.5,  color: "#10b981", icon: "🔄" });
    addStation({ id: "stamina", type: "perk", perk: "stamina", name: "Endurance D+",        cost: 1500, x: -22.2,y: 3.0,  z: -2.4,  color: "#22c55e", icon: "⚡" });
    addStation({ id: "double",  type: "perk", perk: "double",  name: "Dégâts x2",           cost: 2000, x: 25.5, y: 0,    z: 16.0,  color: "#f97316", icon: "🔥" });
    addStation({ id: "pap",     type: "pap",                   name: "Pack-a-Punch",        cost: 5000, x: 19.8, y: 3.65, z: -5.2,  color: "#c084fc", icon: "✨" });
  }

  const playerSpawns = [
    { x: 4.5, y: 0, z: 12.0, yaw: 0 },
    { x: 2.0, y: 0, z: 12.0, yaw: 0 },
    { x: 7.0, y: 0, z: 12.0, yaw: 0 },
    { x: 4.5, y: 0, z: 9.5,  yaw: 0 },
    { x: 2.0, y: 0, z: 9.5,  yaw: 0 },
    { x: 7.0, y: 0, z: 9.5,  yaw: 0 }
  ];

  return {
    mapCfg,
    mapBounds: { minX: -29.2, maxX: 29.2, minZ: -23.2, maxZ: 19.2 },
    playerSpawns,
    colliders,
    worldMeshes,
    doorObjects,
    barricadeObjects,
    stations,
    ladders,
    navNodes,
    animatedProps
  };
}
