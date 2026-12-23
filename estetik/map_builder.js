import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

// --- TEXTURES PROCÉDURALES ENRICHIES ---
export function makeStoneWallTex(repX = 3, repY = 2) {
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

export function makeCyberPanelTex(base, seam, accent, repX = 4, repY = 2) {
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

export function makeWoodPlankTex(base = "#8b5a2b", line = "#543416", rep = 2) {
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

export function makeHelipadTex() {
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

export function makeBillboardTex(title, subtitle, accentCol) {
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

export function makeSignSprite(text, borderCol, bg = "rgba(10,14,26,0.92)", scaleX = 3.1) {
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
// CONSTRUCTEUR PHYSIQUE & DÉCOR BLINDÉ (COLLISIONS + RAYCAST)
// =========================================================
export function createMapBuilder(scene, heightFn) {
  const colliders = [];
  const worldMeshes = [];
  const doorObjects = new Map();
  const barricadeObjects = new Map();
  const stations = [];
  const boxSpots = [];
  const ladders = [];
  const navNodes = [];
  const animatedProps = [];

  const invisBlockerMat = new THREE.MeshBasicMaterial({
    transparent: true, opacity: 0, depthWrite: false
  });

  const mats = {
    plankMat: new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#a47148", "#5c3a1d", 1) }),
    darkWoodMat: new THREE.MeshLambertMaterial({ map: makeWoodPlankTex("#6b4423", "#3d2511", 2) }),
    stoneWallMat: new THREE.MeshLambertMaterial({ map: makeStoneWallTex(3, 2) }),
    darkMetalMat: new THREE.MeshLambertMaterial({ color: 0x1e293b }),
    lightMetalMat: new THREE.MeshLambertMaterial({ color: 0x64748b }),
    galvaSteelMat: new THREE.MeshLambertMaterial({ color: 0x94a3b8 }),
    cableMat: new THREE.MeshLambertMaterial({ color: 0x475569 }),
    ladderRailMat: new THREE.MeshLambertMaterial({ color: 0xf59e0b, emissive: 0x78350f, emissiveIntensity: 0.3 }),
    ladderRungMat: new THREE.MeshLambertMaterial({ color: 0xfef08a }),
    windowGlowMat: new THREE.MeshBasicMaterial({ color: 0xfde68a }),
    windowCyanMat: new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
    neonPinkMat: new THREE.MeshBasicMaterial({ color: 0xff006e }),
    neonCyanMat: new THREE.MeshBasicMaterial({ color: 0x00d4ff }),
    neonPurpleMat: new THREE.MeshBasicMaterial({ color: 0xc084fc }),
    neonYellowMat: new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
    leafDark: new THREE.MeshLambertMaterial({ color: 0x194225 }),
    leafMid: new THREE.MeshLambertMaterial({ color: 0x286336 }),
    leafSnow: new THREE.MeshLambertMaterial({ color: 0xe8f1fa }),
    trunkMat: new THREE.MeshLambertMaterial({ color: 0x5c3a21 }),
    rockMat: new THREE.MeshLambertMaterial({ color: 0x64748b }),
    darkRockMat: new THREE.MeshLambertMaterial({ color: 0x475569 }),
    redPaintMat: new THREE.MeshLambertMaterial({ color: 0xb91c1c }),
    brightRedMat: new THREE.MeshLambertMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.65 }),
    whiteMat: new THREE.MeshLambertMaterial({ color: 0xf1f5f9 }),
    hazardMat: new THREE.MeshLambertMaterial({ map: makeHazardTex() })
  };

  function addBoxSpot(spotInput) {
    const onTerrain = spotInput.y === "terrain";
    const sy = onTerrain ? heightFn(spotInput.x, spotInput.z) : spotInput.y;
    boxSpots.push({
      ...spotInput,
      y: Math.round(sy * 100) / 100,
      onTerrain,
      rotY: spotInput.rotY || 0
    });
  }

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

  function addRockRidgeX(x, z1, z2, mat = mats.rockMat, snowCap = false) {
    const len = z2 - z1;
    const count = Math.max(4, Math.ceil(len / 2.4));
    for (let i = 0; i <= count; i++) {
      const pz = z1 + (i / count) * len;
      const py = heightFn(x, pz);
      const r = 1.45 + (i % 3) * 0.32;
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), i % 2 === 0 ? mat : mats.darkRockMat);
      m.position.set(x, py + r * 0.65, pz);
      m.scale.set(0.75, 1.55, 1.25);
      scene.add(m);
      worldMeshes.push(m);
      if (snowCap) {
        const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.62, 0), mats.leafSnow);
        cap.position.set(x, py + r * 1.45, pz);
        scene.add(cap);
      }
    }
    colliders.push({ minX: x - 1.05, maxX: x + 1.05, minY: -10, maxY: 40, minZ: z1, maxZ: z2, active: true });
  }

  function addRockRidgeZ(z, x1, x2, mat = mats.rockMat, snowCap = false) {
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
        const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.6, 0), mats.leafSnow);
        cap.position.set(px, py + r * 1.42, z);
        scene.add(cap);
      }
    }
    colliders.push({ minX: x1, maxX: x2, minY: -10, maxY: 40, minZ: z - 1.05, maxZ: z + 1.05, active: true });
  }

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
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.38, 0.08), mats.ladderRailMat);
      rail.position.set(x + perpX * side, minY + h / 2, z + perpZ * side);
      g.add(rail);
    });
    const rungs = Math.floor(h / 0.36);
    for (let i = 1; i <= rungs; i++) {
      const rw = Math.abs(perpX) > 0 ? 0.76 : 0.07;
      const rd = Math.abs(perpZ) > 0 ? 0.76 : 0.07;
      const r = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.06, rd), mats.ladderRungMat);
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
        addBox(px, y, z + dz, 0.36, pylonH, 0.36, mats.galvaSteelMat, { solid: false, raycast: false });
        addBox(px, y - 1.2, z + dz, 0.64, 1.5, 0.64, mats.stoneWallMat, { solid: false, raycast: false });
      });
      addBox(px, y + pylonH - 0.18, z, 0.30, 0.24, width + 0.55, mats.galvaSteelMat, { solid: false, raycast: false });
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
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.068, 6, false), mats.cableMat));

      const windCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x1, y - 0.35, zEdge),
        new THREE.Vector3(cx, y - 1.7, zEdge + side * 1.05),
        new THREE.Vector3(x2, y - 0.35, zEdge)
      );
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(windCurve, 14, 0.048, 5, false), mats.cableMat));

      const fencePlane = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.32), meshMat);
      fencePlane.position.set(cx, y + 0.66, zEdge);
      scene.add(fencePlane);

      addBox(cx, y + 1.30, zEdge, len, 0.08, 0.10, mats.galvaSteelMat, { solid: false, raycast: false });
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
        addBox(fx, y, zEdge, 0.08, rodH, 0.08, mats.galvaSteelMat, { solid: false, raycast: false });
      });
      addBox(fx, y - 0.36, z, 0.14, 0.12, width + 0.38, mats.galvaSteelMat, { solid: false, raycast: false });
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

    const addPart = (geo, mat, px, py, pz, rx = 0, ry = 0, rz = 0, raycast = true) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(px, baseY + py, pz);
      m.rotation.set(rx, ry, rz);
      grp.add(m);
      if (raycast) worldMeshes.push(m);
      return m;
    };

    if (style === "police") {
      [-1.8, 0, 1.8].forEach((off) => {
        const px = isWideX ? x + off : x;
        const pz = isWideX ? z : z + off;
        addPart(new THREE.BoxGeometry(isWideX ? 1.5 : 0.75, 1.35, isWideX ? 0.75 : 1.5), mats.lightMetalMat, px, 0.5, pz);
        addPart(new THREE.BoxGeometry(isWideX ? 1.6 : 0.22, 0.50, isWideX ? 0.22 : 1.6), mats.hazardMat, px, 1.55, pz);
      });
      const siren = addPart(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2244 }), x, 2.0, z, 0, 0, 0, false);
      let st = 0;
      animatedProps.push((dt) => {
        if (!grp.visible) return;
        st += dt * 7;
        siren.material.color.setHex(Math.sin(st) > 0 ? 0xff2244 : 0x3b82f6);
      });
    } else if (style === "shutter") {
      addPart(new THREE.BoxGeometry(w, 3.8, d), mats.darkMetalMat, x, 1.6, z);
      for (let py = 0.45; py < 3.2; py += 0.52) {
        addPart(new THREE.BoxGeometry(w + 0.08, 0.14, d + 0.08), mats.lightMetalMat, x, py, z, 0, 0, 0, false);
      }
      addPart(new THREE.BoxGeometry(w + 0.12, 0.32, d + 0.12), mats.hazardMat, x, 0.25, z, 0, 0, 0, false);
    } else if (style === "gate") {
      const posts = 7;
      for (let i = 0; i < posts; i++) {
        const off = -span / 2 + 0.35 + (i / (posts - 1)) * (span - 0.7);
        addPart(new THREE.BoxGeometry(0.14, 3.3, 0.14), mats.darkMetalMat, isWideX ? x + off : x, 1.45, isWideX ? z : z + off);
      }
      addPart(new THREE.BoxGeometry(isWideX ? span : 0.18, 0.22, isWideX ? 0.18 : span), mats.hazardMat, x, 1.48, z);
      addPart(new THREE.BoxGeometry(isWideX ? span : 0.16, 0.16, isWideX ? 0.16 : span), mats.darkMetalMat, x, 2.85, z);
    } else if (style === "logs") {
      addPart(new THREE.CylinderGeometry(0.48, 0.56, span + 0.4, 8), mats.trunkMat, x, 0.45, z, isWideX ? 0 : Math.PI / 2, 0.05, isWideX ? Math.PI / 2 : 0);
      addPart(new THREE.CylinderGeometry(0.45, 0.52, span + 0.2, 8), mats.darkWoodMat, x, 1.25, z + (isWideX ? 0.22 : 0), isWideX ? 0 : Math.PI / 2, -0.06, isWideX ? Math.PI / 2 : 0);
      addPart(new THREE.CylinderGeometry(0.40, 0.46, span - 0.4, 8), mats.trunkMat, x, 1.98, z - (isWideX ? 0.15 : 0), isWideX ? 0 : Math.PI / 2, 0.04, isWideX ? Math.PI / 2 : 0);
      addPart(new THREE.DodecahedronGeometry(0.85, 0), mats.leafSnow, isWideX ? x - 1.5 : x, 2.35, isWideX ? z : z - 1.4, 0, 0, 0, false);
    } else if (style === "rocks") {
      [-1.9, -0.6, 0.7, 2.0].forEach((off, idx) => {
        const r = 1.15 + (idx % 2) * 0.36;
        const px = isWideX ? x + off : x + (idx % 2 === 0 ? -0.22 : 0.22);
        const pz = isWideX ? z + (idx % 2 === 0 ? -0.22 : 0.22) : z + off;
        addPart(new THREE.DodecahedronGeometry(r, 0), idx % 2 === 0 ? mats.rockMat : mats.darkRockMat, px, r * 0.75, pz);
        addPart(new THREE.DodecahedronGeometry(r * 0.62, 0), mats.leafSnow, px, r * 1.38, pz, 0, 0, 0, false);
      });
    } else {
      addPart(new THREE.BoxGeometry(0.35, 2.2, 0.35), mats.darkMetalMat, isWideX ? x - span / 2 + 0.3 : x, 0.9, isWideX ? z : z - span / 2 + 0.3);
      addPart(new THREE.BoxGeometry(0.35, 2.2, 0.35), mats.darkMetalMat, isWideX ? x + span / 2 - 0.3 : x, 0.9, isWideX ? z : z + span / 2 - 0.3);
      addPart(new THREE.BoxGeometry(isWideX ? span : 0.24, 0.36, isWideX ? 0.24 : span), mats.hazardMat, x, 1.45, z);
      addPart(new THREE.DodecahedronGeometry(1.05, 0), mats.leafSnow, isWideX ? x - 1.2 : x, 0.62, isWideX ? z : z - 1.2);
      addPart(new THREE.DodecahedronGeometry(0.95, 0), mats.leafSnow, isWideX ? x + 1.3 : x, 0.58, isWideX ? z : z + 1.3);
    }

    if (style === "shutter" || style === "rocks" || style === "logs") {
      addPart(new THREE.BoxGeometry(w, 3.2, d), invisBlockerMat, x, 1.4, z, 0, 0, 0, true);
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
      const pm = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.22, pd), mats.plankMat);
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
        mats.darkMetalMat
      );
      plinth.position.y = -0.64;
      g.add(plinth);
    } else {
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(isBox ? 2.35 : 1.4, 0.10, 1.2),
        mats.darkMetalMat
      );
      pad.position.y = 0.05;
      g.add(pad);
    }

    const accentMat = new THREE.MeshBasicMaterial({ color: colHex });
    let colH = 2.35;

    if (isBox) {
      colH = 1.15;
      const chest = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.88, 1.05), mats.darkWoodMat);
      chest.position.y = 0.44;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.16, 1.12), mats.plankMat);
      lid.position.y = 0.94;
      const glowSeam = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.07, 1.09), accentMat);
      glowSeam.position.y = 0.84;
      [-0.7, 0.7].forEach((cx) => {
        const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 1.14), accentMat);
        clasp.position.set(cx, 0.80, 0);
        g.add(clasp);
      });
      g.add(chest, lid, glowSeam);
      worldMeshes.push(chest);
    } else if (isPap) {
      colH = 2.55;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.25, 1.15), mats.darkMetalMat);
      base.position.y = 1.12;
      const forge = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.78, 1.22), new THREE.MeshBasicMaterial({ color: 0x3b0764 }));
      forge.position.y = 1.32;
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), accentMat);
      core.position.set(0, 1.32, 0.45);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 1.22), accentMat);
      crown.position.y = 2.32;
      g.add(base, forge, core, crown);
      worldMeshes.push(base);
      animatedProps.push((dt) => { core.rotation.y += dt * 2.5; core.rotation.x += dt * 1.4; });
    } else if (isAmmo) {
      colH = 1.25;
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.95, 1.0), new THREE.MeshLambertMaterial({ color: 0x365314 }));
      crate.position.y = 0.48;
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.18, 1.05), accentMat);
      band.position.y = 0.88;
      g.add(crate, band);
      worldMeshes.push(crate);
    } else {
      colH = 2.40;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.15, 1.02), mats.darkMetalMat);
      body.position.y = 1.08;
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.96, 1.08), accentMat);
      screen.position.y = 1.48;
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 1.06), new THREE.MeshLambertMaterial({ color: 0x0f172a }));
      slot.position.y = 0.56;
      const topCap = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.22, 1.12), accentMat);
      topCap.position.y = 2.22;
      g.add(body, screen, slot, topCap);
      worldMeshes.push(body);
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
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, hAboveGround + 0.8, 6), mats.darkMetalMat);
      pole.position.set(x, gy + hAboveGround / 2 - 0.4, z);
      scene.add(pole);
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.25, 8), mats.darkMetalMat);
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
      addBox(x, gy - 0.4, z, 0.55 * scale, 3.0 * scale, 0.55 * scale, mats.trunkMat);
    } else {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.34 * scale, 3.0 * scale, 6), mats.trunkMat);
      tr.position.set(x, gy + 1.1 * scale, z); scene.add(tr);
    }
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.1 * scale, 3.7 * scale, 7), mats.leafDark);
    c1.position.set(x, gy + 3.4 * scale, z); scene.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.5 * scale, 3.0 * scale, 7), mats.leafMid);
    c2.position.set(x, gy + 5.3 * scale, z); scene.add(c2);
    if (snowy) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.96 * scale, 1.65 * scale, 7), mats.leafSnow);
      cap.position.set(x, gy + 6.6 * scale, z); scene.add(cap);
    }
  }

  function addBoulder(x, z, r = 1.1, snowy = true, solid = true) {
    const gy = heightFn(x, z);
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mats.rockMat);
    b.position.set(x, gy + r * 0.42, z);
    b.rotation.set(x * 0.7, z * 0.5, 0.2);
    b.scale.set(1.2, 0.85, 1.1);
    scene.add(b);
    if (snowy) {
      const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.65, 0), mats.leafSnow);
      cap.position.set(x, gy + r * 0.88, z);
      scene.add(cap);
    }
    if (solid) {
      worldMeshes.push(b);
      colliders.push({
        minX: x - r * 1.02, maxX: x + r * 1.02,
        minY: gy - 0.5, maxY: gy + r * 1.25,
        minZ: z - r * 0.96, maxZ: z + r * 0.96,
        active: true
      });
    }
  }

  function addTrailPost(x, z, label = null) {
    const gy = heightFn(x, z);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.55, 0.18), mats.trunkMat);
    post.position.set(x, gy + 0.65, z); scene.add(post);
    const wBand = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.20), mats.whiteMat);
    wBand.position.set(x, gy + 1.18, z); scene.add(wBand);
    const rBand = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.20), mats.redPaintMat);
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
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.72, 6.2), mats.windowCyanMat);
    winBand.position.y = 1.92;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.22, 7.22), mats.whiteMat);
    stripe.position.y = 1.12;
    const ac1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.26, 1.5), mats.darkMetalMat);
    ac1.position.set(0, 2.75, -1.5);
    const ac2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.26, 1.5), mats.darkMetalMat);
    ac2.position.set(0, 2.75, 1.6);
    [-0.85, 0.85].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), mats.windowGlowMat);
      hl.position.set(lx, 0.95, -3.62); g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), mats.brightRedMat);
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

  return {
    scene, heightFn, mats,
    colliders, worldMeshes, doorObjects, barricadeObjects, stations, boxSpots, ladders, navNodes, animatedProps,
    addBoxSpot, pushNode, linkNodes, addBox, addSlopedFenceZ, addSlopedFenceX, addRockRidgeX, addRockRidgeZ,
    addStairsWithNav, addLadderWithNav, buildPasserelleMazamet, addNaturalDoor, addBarricade,
    addStation, addLamp, addPineTree, addBoulder, addTrailPost, addBus
  };
}
