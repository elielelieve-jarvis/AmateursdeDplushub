import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

// --- PARAMÈTRES GÉNÉRAUX ---
const ARENA_HALF = 52;
const PLAYER_RADIUS = 0.55;
const PLAYER_HEIGHT = 1.8;
const EYE_STAND = 1.54;
const EYE_CROUCH = 1.02;
const STEP_HEIGHT = 0.65;
const GRAVITY = 22;
const ARROW_GRAVITY = 18;
const MAX_SHIELD = 50;
const BUFF_DURATION_MS = 12000;
const PICKUP_RESPAWN_MS = 24000;
const OP_AMMO_MAX = 15;
const OP_RESPAWN_MS = 18000;
const MAX_PAINT_DOTS_PER_PLAYER = 140;
const MAX_PVE_MOBS = 10;

const PAINT_COLORS = [
  { name: "Rouge", hex: "#ef4444" },
  { name: "Jaune", hex: "#facc15" },
  { name: "Bleu Cyan", hex: "#06b6d4" },
  { name: "Vert Fluo", hex: "#22c55e" },
  { name: "Rose", hex: "#ec4899" },
  { name: "Orange", hex: "#f97316" },
  { name: "Blanc", hex: "#ffffff" },
  { name: "Noir", hex: "#111827" }
];

const TEAM_META = {
  red:  { name: "Équipe Rouge", short: "ROUGE", color: "#ef4444", icon: "🔴" },
  blue: { name: "Équipe Bleue", short: "BLEUE", color: "#3b82f6", icon: "🔵" }
};

const SPAWN_POINTS_FFA = [
  { x: -36, y: 0.2, z: -36, yaw: -2.35 },
  { x: 36, y: 0.2, z: -36, yaw: 2.35 },
  { x: 36, y: 0.2, z: 36, yaw: 0.78 },
  { x: -36, y: 0.2, z: 36, yaw: -0.78 },
  { x: 0, y: 0.2, z: -42, yaw: Math.PI },
  { x: 0, y: 0.2, z: 42, yaw: 0 },
  { x: -42, y: 0.2, z: 0, yaw: -Math.PI / 2 },
  { x: 42, y: 0.2, z: 0, yaw: Math.PI / 2 },
  { x: -20, y: 0.2, z: -18, yaw: -2.3 },
  { x: 20, y: 0.2, z: 18, yaw: 0.8 }
];

const SPAWN_POINTS_TEAM = {
  red: [
    { x: -42, y: 0.2, z: -16, yaw: -Math.PI / 2 },
    { x: -42, y: 0.2, z: 0, yaw: -Math.PI / 2 },
    { x: -42, y: 0.2, z: 16, yaw: -Math.PI / 2 },
    { x: -36, y: 0.2, z: -32, yaw: -2.2 },
    { x: -36, y: 0.2, z: 32, yaw: -0.9 }
  ],
  blue: [
    { x: 42, y: 0.2, z: -16, yaw: Math.PI / 2 },
    { x: 42, y: 0.2, z: 0, yaw: Math.PI / 2 },
    { x: 42, y: 0.2, z: 16, yaw: Math.PI / 2 },
    { x: 36, y: 0.2, z: -32, yaw: 2.2 },
    { x: 36, y: 0.2, z: 32, yaw: 0.9 }
  ]
};

const INITIAL_PICKUPS = [
  { id: "pk_shield_nw", type: "shield", x: -26, y: 0, z: -25 },
  { id: "pk_shield_se", type: "shield", x: 26, y: 0, z: 25 },
  { id: "pk_shield_mid", type: "shield", x: 0, y: 7.2, z: 0 },
  { id: "pk_speed_n", type: "speed", x: 0, y: 9.25, z: -27 },
  { id: "pk_speed_s", type: "speed", x: 0, y: 9.25, z: 27 },
  { id: "pk_dmg_top", type: "damage", x: 0, y: 10.4, z: 0 }
];

const PICKUP_META = {
  shield: { label: "🛡️ SHIELD +50", color: "#38bdf8", hex: 0x38bdf8 },
  speed:  { label: "⚡ VITESSE",     color: "#22c55e", hex: 0x22c55e },
  damage: { label: "🔥 DÉGÂTS x2",   color: "#f97316", hex: 0xf97316 }
};

const MOB_TYPES = {
  duck:     { name: "Canard Colvert",   icon: "🦆", pts: 1, maxHp: 35,  speed: 4.8, fly: false, hitR: 0.85, color: "#22c55e" },
  flyduck:  { name: "Canard Volant",    icon: "🦆", pts: 2, maxHp: 30,  speed: 7.5, fly: true,  hitR: 0.95, color: "#38bdf8" },
  pikachoc: { name: "Pika-Choc",        icon: "⚡", pts: 2, maxHp: 50,  speed: 6.8, fly: false, hitR: 0.85, color: "#facc15" },
  carapouf: { name: "Cara-Plouf",       icon: "🐢", pts: 2, maxHp: 75,  speed: 3.9, fly: false, hitR: 0.95, color: "#06b6d4" },
  dracoboss:{ name: "Boss Draco-Canard",icon: "🐉", pts: 5, maxHp: 145, speed: 6.2, fly: true,  hitR: 1.55, color: "#f97316" }
};

// --- TEXTURES PROCÉDURALES ---
function createGrassTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#5c9e49";
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(255,255,255,0.045)";
  g.fillRect(0, 0, 128, 128);
  g.fillRect(128, 128, 128, 128);
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    g.fillStyle = i % 2 === 0 ? "rgba(42,84,32,0.22)" : "rgba(155,214,112,0.18)";
    g.fillRect(x, y, 3, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodTexture() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#b07d4f";
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = "#7a5230";
  g.lineWidth = 3;
  for (let y = 0; y <= 128; y += 32) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke();
  }
  g.strokeRect(4, 4, 120, 120);
  g.beginPath(); g.moveTo(4, 4); g.lineTo(124, 124); g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStoneTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#9aa0a6";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#6c737b";
  g.lineWidth = 3;
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
    const off = (row % 2) * 32;
    for (let x = off; x < 256; x += 64) {
      g.fillStyle = ((row + x) % 3 === 0) ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.05)";
      g.fillRect(x + 2, y + 2, 60, 28);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlassTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(180, 236, 255, 0.24)";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(255, 255, 255, 0.42)";
  g.lineWidth = 14;
  g.beginPath();
  g.moveTo(22, 110); g.lineTo(110, 22);
  g.moveTo(46, 152); g.lineTo(152, 46);
  g.moveTo(148, 234); g.lineTo(234, 148);
  g.stroke();
  g.strokeStyle = "rgba(255, 255, 255, 0.22)";
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(28, 228); g.lineTo(228, 28);
  g.stroke();
  g.strokeStyle = "rgba(30, 41, 59, 0.92)";
  g.lineWidth = 14;
  g.strokeRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(226, 232, 240, 0.8)";
  g.lineWidth = 3;
  g.strokeRect(8, 8, 240, 240);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createJumpPadTexture(isSuper = false) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = isSuper ? "#0f172a" : "#1e293b";
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = isSuper ? "#06b6d4" : "#f97316";
  g.lineWidth = 8;
  g.strokeRect(8, 8, 112, 112);
  g.fillStyle = isSuper ? "#38bdf8" : "#facc15";
  for (let i = 0; i < 3; i++) {
    const y = 28 + i * 28;
    g.beginPath();
    g.moveTo(26, y + 18); g.lineTo(64, y); g.lineTo(102, y + 18);
    g.lineTo(92, y + 26); g.lineTo(64, y + 12); g.lineTo(36, y + 26);
    g.closePath();
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTargetTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  const rings = [
    [126, "#f8fafc"], [100, "#ef4444"], [74, "#f8fafc"], [48, "#ef4444"], [22, "#facc15"]
  ];
  rings.forEach(([r, col]) => {
    g.fillStyle = col;
    g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPaintDotTexture() {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 4, 32, 32, 29);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.58, "rgba(255,255,255,0.92)");
  grad.addColorStop(0.82, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = "rgba(255,255,255,0.75)";
  const specs = [[10, 18, 2.2], [52, 14, 1.8], [54, 46, 2.4], [14, 50, 2], [24, 8, 1.6], [42, 55, 1.9]];
  specs.forEach(([x, y, r]) => {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAvatarFaceTexture(avatarUrl, name, color) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = color || "#fb5607";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#ffffff";
  g.font = "900 58px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText((name || "?").slice(0, 2).toUpperCase(), 64, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  if (avatarUrl && avatarUrl.startsWith("data:image/png;base64,")) {
    const img = new Image();
    img.onload = () => {
      g.clearRect(0, 0, 128, 128);
      g.drawImage(img, 0, 0, 128, 128);
      tex.needsUpdate = true;
    };
    img.src = avatarUrl;
  }
  return tex;
}

function createLabelSprite(text, borderColor, bgColor = "rgba(15, 23, 42, 0.88)") {
  const c = document.createElement("canvas");
  c.width = 300; c.height = 68;
  const g = c.getContext("2d");
  g.fillStyle = bgColor;
  g.beginPath(); g.roundRect(10, 8, 280, 52, 14); g.fill();
  g.strokeStyle = borderColor || "#facc15";
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = "#ffffff";
  g.font = "900 22px 'Segoe UI', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 150, 35);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sprite.scale.set(2.4, 0.56, 1);
  return sprite;
}

function createPickupMesh(pk) {
  const meta = PICKUP_META[pk.type] || PICKUP_META.shield;
  const group = new THREE.Group();
  group.position.set(pk.x, pk.y, pk.z);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.68, 24),
    new THREE.MeshBasicMaterial({ color: meta.hex, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);

  let coreGeo;
  if (pk.type === "shield") coreGeo = new THREE.OctahedronGeometry(0.46, 0);
  else if (pk.type === "speed") coreGeo = new THREE.ConeGeometry(0.42, 0.85, 5);
  else coreGeo = new THREE.DodecahedronGeometry(0.44, 0);

  const core = new THREE.Mesh(
    coreGeo,
    new THREE.MeshLambertMaterial({ color: meta.hex, emissive: meta.hex, emissiveIntensity: 0.45 })
  );
  core.position.y = 0.95;
  core.castShadow = true;
  group.add(core);

  const label = createLabelSprite(meta.label, meta.color);
  label.position.y = 1.85;
  group.add(label);

  group.userData = { core, ring, baseY: 0.95, type: pk.type };
  return group;
}

function createOpPedestalMesh() {
  const group = new THREE.Group();
  group.position.set(0, 0, 0);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.3, 0.35, 12),
    new THREE.MeshLambertMaterial({ color: 0x1e293b })
  );
  base.position.y = 0.175;
  group.add(base);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.48, 32),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  group.add(ring);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.6, 28, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false
    })
  );
  beam.position.y = 14;
  group.add(beam);

  const weapon = new THREE.Group();
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.6 });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff006e });
  const limb = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.07, 8, 18, Math.PI), goldMat);
  limb.rotation.z = -Math.PI / 2;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.16), goldMat);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), redMat);
  weapon.add(limb, rail, core);
  weapon.position.y = 1.45;
  group.add(weapon);

  const label = createLabelSprite("⚡ GIGA-ARC EXPLOSIF", "#facc15", "rgba(30, 12, 10, 0.92)");
  label.position.y = 2.65;
  group.add(label);

  group.userData = { weapon, beam, label, ring };
  return group;
}

function createMobMesh(type) {
  const meta = MOB_TYPES[type] || MOB_TYPES.duck;
  const group = new THREE.Group();
  let wingL = null;
  let wingR = null;

  if (type === "duck" || type === "flyduck") {
    const bodyCol = type === "flyduck" ? 0x92400e : 0x78350f;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.95), new THREE.MeshLambertMaterial({ color: bodyCol }));
    body.position.set(0, 0.55, 0);
    body.castShadow = true;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.42), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    collar.position.set(0, 0.88, -0.35);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), new THREE.MeshLambertMaterial({ color: 0x15803d }));
    head.position.set(0, 1.12, -0.38);
    head.castShadow = true;
    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.34), new THREE.MeshLambertMaterial({ color: 0xfacc15 }));
    beak.position.set(0, 1.04, -0.72);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.06), eyeMat);
    eyeL.position.set(-0.22, 1.18, -0.52);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.22;

    const wingMat = new THREE.MeshLambertMaterial({ color: type === "flyduck" ? 0x38bdf8 : 0x573207 });
    wingL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.45), wingMat);
    wingL.position.set(-0.62, 0.65, 0);
    wingR = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.45), wingMat);
    wingR.position.set(0.62, 0.65, 0);
    group.add(body, collar, head, beak, eyeL, eyeR, wingL, wingR);
  } else if (type === "pikachoc") {
    const yellowMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
    const blackMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.56), yellowMat);
    body.position.set(0, 0.55, 0);
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.56), yellowMat);
    head.position.set(0, 1.12, -0.05);
    head.castShadow = true;
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 5), yellowMat);
    earL.position.set(-0.24, 1.58, -0.05); earL.rotation.z = 0.28;
    const earTipL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 5), blackMat);
    earTipL.position.set(-0.31, 1.78, -0.05); earTipL.rotation.z = 0.28;
    const earR = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 5), yellowMat);
    earR.position.set(0.24, 1.58, -0.05); earR.rotation.z = -0.28;
    const earTipR = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 5), blackMat);
    earTipR.position.set(0.31, 1.78, -0.05); earTipR.rotation.z = -0.28;
    const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.08), redMat);
    cheekL.position.set(-0.22, 1.02, -0.33);
    const cheekR = cheekL.clone(); cheekR.position.x = 0.22;
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.06), blackMat);
    eyeL.position.set(-0.14, 1.18, -0.33);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.14;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.3), yellowMat);
    tail.position.set(0, 0.85, 0.42); tail.rotation.x = 0.5;
    group.add(body, head, earL, earTipL, earR, earTipR, cheekL, cheekR, eyeL, eyeR, tail);
  } else if (type === "carapouf") {
    const cyanMat = new THREE.MeshLambertMaterial({ color: 0x38bdf8 });
    const shellMat = new THREE.MeshLambertMaterial({ color: 0x92400e });
    const bellyMat = new THREE.MeshLambertMaterial({ color: 0xfef08a });
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 0.5), shellMat);
    shell.position.set(0, 0.68, 0.16);
    shell.castShadow = true;
    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.7, 0.25), bellyMat);
    belly.position.set(0, 0.66, -0.15);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 0.55), cyanMat);
    head.position.set(0, 1.24, -0.18);
    head.castShadow = true;
    const blackMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.06), blackMat);
    eyeL.position.set(-0.15, 1.3, -0.46);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.15;
    group.add(shell, belly, head, eyeL, eyeR);
  } else {
    const orangeMat = new THREE.MeshLambertMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.35 });
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.4 });
    const wingMat = new THREE.MeshLambertMaterial({ color: 0x0ea5e9, side: THREE.DoubleSide });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.05, 1.8), orangeMat);
    body.position.set(0, 0.9, 0);
    body.castShadow = true;
    const belly = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 1.5), goldMat);
    belly.position.set(0, 0.62, -0.05);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.8, 0.95), orangeMat);
    head.position.set(0, 1.7, -0.85);
    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.65), goldMat);
    beak.position.set(0, 1.52, -1.5);
    const fireTail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.85, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    fireTail.position.set(0, 1.15, 1.35);
    wingL = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.05), wingMat);
    wingL.position.set(-1.55, 1.1, 0);
    wingR = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.05), wingMat);
    wingR.position.set(1.55, 1.1, 0);
    group.add(body, belly, head, beak, fireTail, wingL, wingR);
  }

  const c = document.createElement("canvas");
  c.width = 256; c.height = 68;
  const g = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const updateHp = (hp) => {
    g.clearRect(0, 0, 256, 68);
    g.fillStyle = "rgba(15, 23, 42, 0.82)";
    g.beginPath(); g.roundRect(10, 4, 236, 58, 12); g.fill();
    g.strokeStyle = meta.color;
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = "#ffffff";
    g.font = "800 18px sans-serif";
    g.textAlign = "center";
    g.fillText(`${meta.icon} ${meta.name} (+${meta.pts})`, 128, 27);
    const ratio = Math.max(0, Math.min(1, hp / meta.maxHp));
    g.fillStyle = "rgba(255,255,255,0.2)";
    g.fillRect(28, 40, 200, 11);
    g.fillStyle = meta.color;
    g.fillRect(28, 40, 200 * ratio, 11);
    tex.needsUpdate = true;
  };
  updateHp(meta.maxHp);
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  tag.scale.set(type === "dracoboss" ? 3.2 : 2.1, type === "dracoboss" ? 0.85 : 0.56, 1);
  tag.position.y = type === "dracoboss" ? 2.85 : 2.15;
  group.add(tag);

  group.userData = {
    type, wingL, wingR, updateHp,
    targetPos: new THREE.Vector3(),
    targetYaw: 0,
    hp: meta.maxHp,
    phase: Math.random() * 6.28
  };
  return group;
}

function createNameTagSprite(name, color, team = null) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 84;
  const g = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const borderCol = team ? (TEAM_META[team]?.color || color) : (color || "#ffffff");
  const prefix = team ? (TEAM_META[team]?.icon + " ") : "";

  const update = (hp, shield = 0) => {
    g.clearRect(0, 0, 256, 84);
    g.fillStyle = "rgba(15, 23, 42, 0.82)";
    g.beginPath(); g.roundRect(14, 4, 228, 72, 14); g.fill();
    g.strokeStyle = shield > 0 ? "#38bdf8" : borderCol;
    g.lineWidth = 3.5;
    g.stroke();

    g.fillStyle = "#ffffff";
    g.font = "800 21px sans-serif";
    g.textAlign = "center";
    g.fillText((prefix + (name || "Joueur")).slice(0, 15), 128, 30);

    const sRatio = Math.max(0, Math.min(1, shield / MAX_SHIELD));
    g.fillStyle = "rgba(56, 189, 248, 0.2)";
    g.fillRect(34, 40, 188, 9);
    if (sRatio > 0) {
      g.fillStyle = "#38bdf8";
      g.fillRect(34, 40, 188 * sRatio, 9);
    }

    const ratio = Math.max(0, Math.min(1, hp / 100));
    g.fillStyle = "rgba(255,255,255,0.2)";
    g.fillRect(34, 53, 188, 12);
    g.fillStyle = ratio > 0.5 ? "#22c55e" : (ratio > 0.25 ? "#f59e0b" : "#ef4444");
    g.fillRect(34, 53, 188 * ratio, 12);
    tex.needsUpdate = true;
  };
  update(100, 0);

  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.15, 0.7, 1);
  sprite.userData.updateStats = update;
  return sprite;
}

// --- BRUITAGES PROCÉDURAUX ---
function createAudioFX() {
  let ac = null;
  let lastSpraySfx = 0;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };

  return {
    countdownBeep(isGo = false) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(isGo ? 880 : 520, now);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.26 : 0.14));
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + (isGo ? 0.28 : 0.15));
    },
    bowShoot(power, boosted = false) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = boosted ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime((boosted ? 260 : 175) + power * 130, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.16);
      gain.gain.setValueAtTime(boosted ? 0.24 : 0.21, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.18);
    },
    opShoot() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.13);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.15);
    },
    explosion() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const bufLen = Math.floor(a.sampleRate * 0.35);
      const buf = a.createBuffer(1, bufLen, a.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
      const src = a.createBufferSource(); src.buffer = buf;
      const filter = a.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.setValueAtTime(520, now);
      const gain = a.createGain();
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      src.connect(filter); filter.connect(gain); gain.connect(a.destination);
      src.start(now); src.stop(now + 0.36);
    },
    knifeSlash() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const bufLen = Math.floor(a.sampleRate * 0.14);
      const buf = a.createBuffer(1, bufLen, a.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
      const src = a.createBufferSource(); src.buffer = buf;
      const filter = a.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2800, now);
      filter.frequency.exponentialRampToValueAtTime(900, now + 0.13);
      const gain = a.createGain();
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      src.connect(filter); filter.connect(gain); gain.connect(a.destination);
      src.start(now); src.stop(now + 0.15);
    },
    hitMarker(crit) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = crit ? "sine" : "square";
      osc.frequency.setValueAtTime(crit ? 1180 : 680, now);
      osc.frequency.exponentialRampToValueAtTime(crit ? 1720 : 380, now + 0.09);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.12);
    },
    pickup(type) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const notes = type === "op" ? [440, 554, 659, 880] : (type === "shield" ? [440, 660] : (type === "speed" ? [520, 880] : [330, 660, 990]));
      notes.forEach((freq, i) => {
        const osc = a.createOscillator();
        const gain = a.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        gain.gain.setValueAtTime(0.2, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.16);
        osc.connect(gain); gain.connect(a.destination);
        osc.start(now + i * 0.06); osc.stop(now + i * 0.06 + 0.17);
      });
    },
    hurt(hitShield = false) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = hitShield ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(hitShield ? 420 : 140, now);
      osc.frequency.exponentialRampToValueAtTime(hitShield ? 160 : 48, now + 0.2);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.23);
    },
    jumpPad(isSuper = false) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(isSuper ? 220 : 180, now);
      osc.frequency.exponentialRampToValueAtTime(isSuper ? 880 : 640, now + 0.24);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.27);
    },
    glassHit() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1950, now);
      osc.frequency.exponentialRampToValueAtTime(1200, now + 0.11);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.14);
    },
    sprayTick() {
      const tNow = performance.now();
      if (tNow - lastSpraySfx < 130) return;
      lastSpraySfx = tNow;
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const bufferSize = Math.floor(a.sampleRate * 0.13);
      const buffer = a.createBuffer(1, bufferSize, a.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.35;
      const noise = a.createBufferSource();
      noise.buffer = buffer;
      const filter = a.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(3600, now);
      const gain = a.createGain();
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      noise.connect(filter); filter.connect(gain); gain.connect(a.destination);
      noise.start(now); noise.stop(now + 0.14);
    },
    thud() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.08);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.1);
    }
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  let latestState = null;
  let currentMatchId = null;
  let recordedMatchId = null;
  let engine = null;

  container.innerHTML = `
    <style>
      .br-fs-shell { display: flex; flex-direction: column; gap: 12px; width: 100%; }
      .br-fs-shell:fullscreen {
        background: #060913;
        padding: 12px 16px;
        overflow-y: auto;
        justify-content: flex-start;
      }
      .br-fs-shell:fullscreen .fps-wrap {
        height: calc(100vh - 70px);
        min-height: 0;
        border-radius: 10px;
      }
      #br-root { display: flex; flex-direction: column; gap: 14px; width: 100%; }
      .br-card { display: flex; flex-direction: column; gap: 14px; }
      .br-mode-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(215px, 1fr)); gap: 12px; }
      .br-mode-btn {
        padding: 14px; border-radius: 12px; text-align: left;
        background: rgba(12, 16, 30, 0.9); border: 1.5px solid rgba(255,255,255,0.16);
        color: #f8fafc; transition: 0.15s;
      }
      .br-mode-btn.active {
        border-color: #fb5607; background: rgba(251, 86, 7, 0.18);
        box-shadow: 0 0 16px rgba(251, 86, 7, 0.28);
      }
      .br-mode-btn strong { display: block; font-size: 1rem; margin-bottom: 4px; }
      .br-mode-btn small { color: #94a3b8; font-size: 0.8rem; }

      .br-pills { display: flex; flex-wrap: wrap; gap: 7px; }
      .br-pill-btn {
        padding: 6px 12px; border-radius: 8px; font-size: 0.84rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.18);
        color: #cbd5e1;
      }
      .br-pill-btn.active {
        background: rgba(251, 86, 7, 0.24); border-color: #fb5607; color: #ffffff;
        box-shadow: 0 0 12px rgba(251, 86, 7, 0.3);
      }

      .teams-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
      .team-box {
        background: rgba(8, 12, 24, 0.9); border-radius: 13px; padding: 14px;
        border: 2px solid var(--tc); display: flex; flex-direction: column; gap: 10px;
      }
      .team-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .team-members { display: flex; flex-wrap: wrap; gap: 6px; min-height: 30px; }
      .team-member-chip {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 3px 9px; border-radius: 99px; font-size: 0.8rem; font-weight: 700;
        background: rgba(255,255,255,0.08); border: 1px solid var(--tc);
      }

      .br-controls-help { display: flex; flex-wrap: wrap; gap: 6px; font-size: 0.77rem; color: #cbd5e1; }
      .br-key {
        padding: 3px 8px; border-radius: 7px;
        background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.18);
      }
      .br-key strong { color: #ffb703; }

      .fps-wrap {
        position: relative; width: 100%; height: 68vh; min-height: 460px;
        border-radius: 16px; overflow: hidden; background: #87ceeb;
        border: 2px solid rgba(255,255,255,0.2); user-select: none;
      }
      .fps-canvas-host { width: 100%; height: 100%; }
      .fps-canvas-host canvas { display: block; width: 100%; height: 100%; }

      .hud-layer {
        position: absolute; inset: 0; pointer-events: none;
        font-family: 'Segoe UI', system-ui, sans-serif;
      }

      .aim-vignette {
        position: absolute; inset: 0; pointer-events: none;
        background: radial-gradient(circle at center, transparent 54%, rgba(5, 10, 22, 0.55) 100%);
        opacity: 0; transition: opacity 0.12s;
      }
      .aim-vignette.show { opacity: 1; }

      .crosshair {
        position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
        width: 36px; height: 36px;
      }
      .ch-dot {
        position: absolute; top: 50%; left: 50%; width: 4px; height: 4px;
        background: #ffffff; border-radius: 50%; transform: translate(-50%, -50%);
        box-shadow: 0 0 3px #000;
      }
      .crosshair.aiming .ch-dot { background: #facc15; width: 5px; height: 5px; }
      .crosshair.op-mode .ch-dot, .crosshair.op-mode .ch-line { background: #f97316; }
      .ch-line {
        position: absolute; background: #ffffff; box-shadow: 0 0 3px rgba(0,0,0,0.85);
        transition: transform 0.05s;
      }
      .crosshair.aiming .ch-line { background: #facc15; }
      .ch-top { width: 2px; height: 8px; left: 50%; top: 0; transform: translateX(-50%); }
      .ch-bot { width: 2px; height: 8px; left: 50%; bottom: 0; transform: translateX(-50%); }
      .ch-left { height: 2px; width: 8px; top: 50%; left: 0; transform: translateY(-50%); }
      .ch-right { height: 2px; width: 8px; top: 50%; right: 0; transform: translateY(-50%); }

      .hitmarker {
        position: absolute; top: 50%; left: 50%; width: 28px; height: 28px;
        transform: translate(-50%, -50%) scale(0.8);
        opacity: 0; transition: opacity 0.14s, transform 0.14s;
      }
      .hitmarker.show { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
      .hitmarker::before, .hitmarker::after {
        content: ""; position: absolute; top: 50%; left: 50%;
        width: 24px; height: 3px; background: #ffffff; box-shadow: 0 0 4px #000;
      }
      .hitmarker.headshot::before, .hitmarker.headshot::after { background: #ef4444; }
      .hitmarker::before { transform: translate(-50%, -50%) rotate(45deg); }
      .hitmarker::after { transform: translate(-50%, -50%) rotate(-45deg); }

      .charge-wrap {
        position: absolute; top: calc(50% + 28px); left: 50%; transform: translateX(-50%);
        width: 74px; height: 7px; border-radius: 99px;
        background: rgba(0,0,0,0.55); border: 1px solid rgba(255,255,255,0.4);
        opacity: 0; overflow: hidden; transition: opacity 0.08s;
      }
      .charge-wrap.show { opacity: 1; }
      .charge-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #facc15, #ef4444); }

      .hud-scoreboard {
        position: absolute; top: 12px; left: 12px;
        background: rgba(10, 15, 28, 0.82); backdrop-filter: blur(5px);
        border: 1px solid rgba(255,255,255,0.2); border-radius: 12px;
        padding: 9px 12px; min-width: 215px; max-width: 260px;
        display: flex; flex-direction: column; gap: 6px;
        color: #f8fafc;
      }
      .sb-header {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 0.78rem; font-weight: 900; color: #ffb703; letter-spacing: 0.4px;
        border-bottom: 1px solid rgba(255,255,255,0.12); padding-bottom: 4px;
      }
      .sb-team-bar {
        display: flex; justify-content: space-between; align-items: center; gap: 6px;
        font-size: 0.92rem; font-weight: 900;
        background: rgba(255,255,255,0.06); padding: 5px 8px; border-radius: 8px;
      }
      .sb-pve-bar {
        font-size: 0.9rem; font-weight: 900; text-align: center;
        background: rgba(34, 197, 94, 0.16); border: 1px solid rgba(34, 197, 94, 0.45);
        padding: 5px 8px; border-radius: 8px; color: #86efac;
      }
      .sb-list { display: flex; flex-direction: column; gap: 3px; }
      .sb-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 0.78rem; font-weight: 700; padding: 2px 5px; border-radius: 5px;
      }
      .sb-row.me { background: rgba(0, 212, 255, 0.16); color: #ffffff; }
      .sb-name { display: flex; align-items: center; gap: 5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .sb-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
      .sb-pts { font-weight: 900; color: #facc15; flex-shrink: 0; }

      .hud-buffs {
        position: absolute; top: 12px; left: 50%; transform: translateX(-50%);
        display: flex; gap: 8px; flex-wrap: wrap; justify-content: center;
      }
      .buff-badge {
        padding: 5px 12px; border-radius: 99px; font-size: 0.82rem; font-weight: 900;
        background: rgba(15, 23, 42, 0.88); color: #ffffff;
        border: 1.5px solid var(--bc, #facc15);
        box-shadow: 0 0 14px var(--bc, #facc15);
      }

      .hud-top-right {
        position: absolute; top: 12px; right: 12px;
        display: flex; flex-direction: column; align-items: flex-end; gap: 6px;
      }
      .killfeed-item {
        background: rgba(15, 23, 42, 0.8); color: #f8fafc;
        padding: 4px 10px; border-radius: 7px; font-size: 0.78rem; font-weight: 700;
        border-left: 3px solid #f59e0b;
      }

      .hud-bottom-left {
        position: absolute; bottom: 14px; left: 14px;
        background: rgba(15, 23, 42, 0.84); padding: 10px 14px; border-radius: 12px;
        border: 1px solid rgba(255,255,255,0.2); min-width: 210px;
        display: flex; flex-direction: column; gap: 6px;
      }
      .hp-label { display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 800; }
      .hp-bar { width: 100%; height: 10px; background: rgba(255,255,255,0.16); border-radius: 99px; overflow: hidden; }
      .hp-fill { height: 100%; width: 100%; background: #22c55e; transition: width 0.12s; }
      .shield-bar { width: 100%; height: 8px; background: rgba(56, 189, 248, 0.18); border-radius: 99px; overflow: hidden; }
      .shield-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #0ea5e9, #38bdf8); transition: width 0.12s; }

      .hud-bottom-right {
        position: absolute; bottom: 14px; right: 14px;
        display: flex; flex-direction: column; align-items: flex-end; gap: 6px;
      }
      .hud-pill {
        background: rgba(15, 23, 42, 0.82); color: #ffffff;
        padding: 6px 12px; border-radius: 9px; font-size: 0.82rem; font-weight: 700;
        border: 1px solid rgba(255,255,255,0.18); backdrop-filter: blur(4px);
        display: inline-flex; align-items: center; gap: 7px;
      }
      .paint-swatch-dot {
        width: 14px; height: 14px; border-radius: 50%;
        border: 2px solid #ffffff; display: inline-block; flex-shrink: 0;
      }

      .hud-toast {
        position: absolute; top: 22%; left: 50%; transform: translateX(-50%);
        background: rgba(15, 23, 42, 0.9); color: #facc15;
        padding: 7px 16px; border-radius: 99px; font-weight: 900; font-size: 0.95rem;
        border: 1px solid rgba(250, 204, 21, 0.5);
        opacity: 0; transition: opacity 0.18s;
      }
      .hud-toast.show { opacity: 1; }

      .hurt-vignette {
        position: absolute; inset: 0; pointer-events: none;
        box-shadow: inset 0 0 90px rgba(239, 68, 68, 0.85);
        opacity: 0; transition: opacity 0.15s;
      }
      .hurt-vignette.shield-hit { box-shadow: inset 0 0 85px rgba(56, 189, 248, 0.85); }
      .hurt-vignette.show { opacity: 1; }

      .fps-overlay {
        position: absolute; inset: 0;
        background: rgba(10, 14, 24, 0.76); backdrop-filter: blur(5px);
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 14px; padding: 20px; text-align: center; z-index: 5;
      }
      .fps-overlay.hidden { display: none; }
      .fps-overlay-box {
        background: rgba(15, 23, 42, 0.96); border: 1.5px solid rgba(255,255,255,0.22);
        border-radius: 16px; padding: 22px 26px; max-width: 500px; width: 100%;
        display: flex; flex-direction: column; gap: 12px;
      }
      .ov-final-scores {
        background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.12);
        border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 5px;
        text-align: left; max-height: 200px; overflow-y: auto;
      }
      .ov-actions { display: flex; flex-direction: column; gap: 8px; }
      .fps-toolbar {
        display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;
      }

      /* Compte à rebours 3, 2, 1 avant relance */
      .br-rematch-cd {
        position: absolute; inset: 0; z-index: 15; pointer-events: none;
        background: rgba(6, 9, 18, 0.62); backdrop-filter: blur(4px);
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
      }
      .br-rematch-cd.hidden { display: none; }
      .br-cd-label {
        font-size: 1.05rem; font-weight: 900; letter-spacing: 2px; color: #ffb703;
        text-transform: uppercase; text-shadow: 0 2px 12px rgba(0,0,0,0.9);
      }
      .br-cd-num {
        font-size: 5.5rem; font-weight: 900; line-height: 1; color: #00d4ff;
        text-shadow: 0 0 32px rgba(0, 212, 255, 0.85), 0 4px 16px #000;
        animation: brCdPop 0.4s ease-out;
      }
      @keyframes brCdPop {
        from { transform: scale(1.45); opacity: 0.4; }
        to { transform: scale(1); opacity: 1; }
      }
    </style>
    <div id="br-fs-shell" class="br-fs-shell">
      <div id="br-root"></div>
    </div>
  `;

  const fsShell = container.querySelector("#br-fs-shell");
  const root = container.querySelector("#br-root");

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      fsShell.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function getLobbyConfig() {
    const cfg = latestState?.lobbyConfig || {};
    const mode = ["ffa", "team", "pve"].includes(cfg.mode) ? cfg.mode : "ffa";
    const defaultTarget = mode === "pve" ? 30 : 15;
    const targetScore = typeof cfg.targetScore === "number" ? cfg.targetScore : defaultTarget;
    return { mode, targetScore };
  }

  function getLobbyTeams() {
    return latestState?.lobbyTeams || {};
  }

  function destroyEngine() {
    if (engine) {
      engine.destroy();
      engine = null;
    }
  }

  function computeScoreboard(st) {
    const mode = st?.mode || "ffa";
    const roster = st?.roster || {};
    const kf = Object.values(st?.killfeed || {});
    const playerScores = {};
    Object.values(roster).forEach((p) => {
      playerScores[p.id] = {
        id: p.id,
        name: p.name,
        color: p.color,
        team: p.team || null,
        pts: 0,
        kills: 0,
        deaths: 0
      };
    });

    const teamScores = { red: 0, blue: 0 };
    let pveTotal = 0;

    kf.forEach((k) => {
      const pts = Number(k.pts) || 1;
      if (mode === "pve") {
        if (k.isMob) {
          pveTotal += pts;
          if (playerScores[k.killerId]) {
            playerScores[k.killerId].pts += pts;
            playerScores[k.killerId].kills += 1;
          }
        }
      } else {
        if (k.victimId && playerScores[k.victimId]) {
          playerScores[k.victimId].deaths += 1;
        }
        if (k.killerId && k.killerId !== k.victimId && playerScores[k.killerId]) {
          playerScores[k.killerId].pts += pts;
          playerScores[k.killerId].kills += 1;
          const kt = playerScores[k.killerId].team;
          if (mode === "team" && (kt === "red" || kt === "blue")) {
            teamScores[kt] += pts;
          }
        }
      }
    });

    const ranked = Object.values(playerScores).sort((a, b) => b.pts - a.pts || a.deaths - b.deaths);
    return { ranked, teamScores, pveTotal };
  }

  function makeRandomMob(id) {
    const r = Math.random();
    let type = "duck";
    if (r < 0.30) type = "duck";
    else if (r < 0.55) type = "flyduck";
    else if (r < 0.76) type = "pikachoc";
    else if (r < 0.90) type = "carapouf";
    else type = "dracoboss";

    const meta = MOB_TYPES[type];
    const angle = Math.random() * Math.PI * 2;
    const dist = 14 + Math.random() * 28;
    const x = Math.round(Math.cos(angle) * dist * 10) / 10;
    const z = Math.round(Math.sin(angle) * dist * 10) / 10;
    const y = meta.fly ? (5.5 + Math.random() * 6.5) : 0;
    const moveAngle = Math.random() * Math.PI * 2;
    return {
      id,
      type,
      x, y, z,
      vx: Math.round(Math.cos(moveAngle) * meta.speed * 100) / 100,
      vz: Math.round(Math.sin(moveAngle) * meta.speed * 100) / 100,
      yaw: Math.atan2(-Math.cos(moveAngle), -Math.sin(moveAngle)),
      hp: meta.maxHp,
      alive: true,
      respawnAt: 0
    };
  }

  async function startMatch(overrideCfg = null) {
    if (!ctx.isHost()) return;
    const cfg = overrideCfg || getLobbyConfig();
    const currentPlayers = Object.values(ctx.getPlayers());
    if (currentPlayers.length < 1) return;

    const lobbyTeams = getLobbyTeams();
    const roster = {};
    const playersState = {};

    let redCount = 0;
    let blueCount = 0;
    const assignedTeams = {};
    if (cfg.mode === "team") {
      currentPlayers.forEach((p) => {
        if (lobbyTeams[p.id] === "red") { assignedTeams[p.id] = "red"; redCount++; }
        else if (lobbyTeams[p.id] === "blue") { assignedTeams[p.id] = "blue"; blueCount++; }
      });
      currentPlayers.forEach((p) => {
        if (!assignedTeams[p.id]) {
          if (redCount <= blueCount) { assignedTeams[p.id] = "red"; redCount++; }
          else { assignedTeams[p.id] = "blue"; blueCount++; }
        }
      });
    }

    let redSpIdx = 0;
    let blueSpIdx = 0;
    currentPlayers.forEach((p, idx) => {
      const team = cfg.mode === "team" ? assignedTeams[p.id] : null;
      let sp;
      if (cfg.mode === "team") {
        const list = SPAWN_POINTS_TEAM[team];
        sp = team === "red" ? list[redSpIdx++ % list.length] : list[blueSpIdx++ % list.length];
      } else {
        sp = SPAWN_POINTS_FFA[idx % SPAWN_POINTS_FFA.length];
      }

      roster[p.id] = {
        id: p.id,
        name: p.name,
        color: team ? TEAM_META[team].color : p.color,
        avatar: p.avatar || "",
        team
      };
      playersState[p.id] = {
        x: sp.x, y: sp.y, z: sp.z,
        yaw: sp.yaw, pitch: 0,
        hp: 100, shield: 0, alive: true, crouch: false, hasOp: false,
        ts: serverNow()
      };
    });

    const pickups = {};
    INITIAL_PICKUPS.forEach((pk) => {
      pickups[pk.id] = { ...pk, taken: false, respawnAt: 0 };
    });

    let mobs = null;
    if (cfg.mode === "pve") {
      mobs = {};
      for (let i = 0; i < MAX_PVE_MOBS; i++) {
        const id = `mob_${i}`;
        mobs[id] = makeRandomMob(id);
      }
    }

    await ctx.setData("", {
      matchId: serverNow(),
      phase: "playing",
      mode: cfg.mode,
      targetScore: cfg.targetScore,
      lobbyConfig: cfg,
      lobbyTeams,
      startTime: serverNow(),
      rematchAt: 0,
      rematchCfg: null,
      roster,
      playersState,
      pickups,
      opWeapon: { holderId: null, respawnAt: 0 },
      mobs,
      mobHits: null,
      shots: null,
      hits: null,
      paint: null,
      killfeed: null,
      winnerText: null
    });
  }

  function buildArena(scene) {
    const colliders = [];
    const taggableMeshes = [];
    const targetZones = [];
    const jumpPads = [];

    const grassMat = new THREE.MeshLambertMaterial({ map: createGrassTexture() });
    const woodMat = new THREE.MeshLambertMaterial({ map: createWoodTexture() });
    const stoneMat = new THREE.MeshLambertMaterial({ map: createStoneTexture() });
    const glassMat = new THREE.MeshLambertMaterial({
      map: createGlassTexture(), transparent: true, opacity: 1.0,
      side: THREE.DoubleSide, depthWrite: false
    });
    const jumpPadMat = new THREE.MeshLambertMaterial({ map: createJumpPadTexture(false) });
    const superJumpPadMat = new THREE.MeshLambertMaterial({ map: createJumpPadTexture(true) });
    const darkWoodMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
    const plankMat = new THREE.MeshLambertMaterial({ color: 0x9c6b3f });
    const rockMat = new THREE.MeshLambertMaterial({ color: 0x7a8086 });
    const leafMat1 = new THREE.MeshLambertMaterial({ color: 0x2d6a36 });
    const leafMat2 = new THREE.MeshLambertMaterial({ color: 0x3b8445 });
    const bushMat = new THREE.MeshLambertMaterial({ color: 0x2c7838 });
    const targetMat = new THREE.MeshLambertMaterial({ map: createTargetTexture() });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 2), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    taggableMeshes.push(ground);

    function addBox(x, y, z, w, h, d, mat, taggable = true) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y + h / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      colliders.push({
        minX: x - w / 2, maxX: x + w / 2,
        minY: y, maxY: y + h,
        minZ: z - d / 2, maxZ: z + d / 2
      });
      if (taggable) taggableMeshes.push(mesh);
      return mesh;
    }

    function addGlass(x, y, z, w, h, d) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat);
      mesh.position.set(x, y + h / 2, z);
      mesh.userData.isGlass = true;
      scene.add(mesh);
      colliders.push({
        minX: x - w / 2, maxX: x + w / 2,
        minY: y, maxY: y + h,
        minZ: z - d / 2, maxZ: z + d / 2
      });
      taggableMeshes.push(mesh);
      return mesh;
    }

    function addJumpPad(x, y, z, power = 16.5, isSuper = false) {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.22, 2.3),
        isSuper ? superJumpPadMat : jumpPadMat
      );
      base.position.set(x, y + 0.11, z);
      base.receiveShadow = true;
      scene.add(base);
      jumpPads.push({ x, y, z, radius: 1.4, power, isSuper });
    }

    function addCabin(cx, cz) {
      const W = 7.4, D = 7.4, H = 3.1, T = 0.55;
      addBox(cx, H, cz, W + 0.4, 0.45, D + 0.4, plankMat);
      addGlass(cx, H + 0.45, cz + (cz < 0 ? 3.2 : -3.2), 3.6, 1.5, 0.22);

      addBox(cx - 2.4, 0, cz - D / 2, 2.6, H, T, woodMat);
      addBox(cx + 2.4, 0, cz - D / 2, 2.6, H, T, woodMat);
      addBox(cx, 2.35, cz - D / 2, 2.2, H - 2.35, T, woodMat);

      addBox(cx - 2.4, 0, cz + D / 2, 2.6, H, T, woodMat);
      addBox(cx + 2.4, 0, cz + D / 2, 2.6, H, T, woodMat);
      addBox(cx, 2.35, cz + D / 2, 2.2, H - 2.35, T, woodMat);

      addBox(cx - W / 2, 0, cz, T, 1.15, D, stoneMat);
      addBox(cx - W / 2, 2.25, cz, T, H - 2.25, D, stoneMat);
      addBox(cx - W / 2, 1.15, cz - 2.35, T, 1.1, 2.7, stoneMat);
      addBox(cx - W / 2, 1.15, cz + 2.35, T, 1.1, 2.7, stoneMat);

      addBox(cx + W / 2, 0, cz, T, 0.8, D, stoneMat);
      addBox(cx + W / 2, 2.6, cz, T, H - 2.6, D, stoneMat);
      addBox(cx + W / 2, 0.8, cz - 2.9, T, 1.8, 1.6, stoneMat);
      addBox(cx + W / 2, 0.8, cz + 2.9, T, 1.8, 1.6, stoneMat);
      addGlass(cx + W / 2, 0.8, cz, 0.22, 1.8, 4.2);

      addBox(cx + W / 2 + 1.1, 0, cz - 2.2, 1.6, 1.2, 1.6, woodMat);
      addBox(cx + W / 2 + 1.1, 0, cz - 0.3, 1.6, 2.3, 1.6, woodMat);
    }

    function addWatchtower(tx, tz) {
      const H1 = 5.4;
      const H2 = 9.2;
      const dirX = tx < 0 ? 1 : -1;
      const dirZ = tz < 0 ? 1 : -1;

      addBox(tx - 2.8, 0, tz - 2.8, 0.55, H1, 0.55, darkWoodMat);
      addBox(tx + 2.8, 0, tz - 2.8, 0.55, H1, 0.55, darkWoodMat);
      addBox(tx - 2.8, 0, tz + 2.8, 0.55, H1, 0.55, darkWoodMat);
      addBox(tx + 2.8, 0, tz + 2.8, 0.55, H1, 0.55, darkWoodMat);
      addBox(tx, H1, tz, 6.8, 0.45, 6.8, plankMat);
      addBox(tx - 3.1, H1 + 0.45, tz, 0.35, 1.0, 3.2, woodMat);
      addBox(tx + 3.1, H1 + 0.45, tz, 0.35, 1.0, 3.2, woodMat);

      const topX = tx - dirX * 1.4;
      const topZ = tz - dirZ * 1.4;
      addBox(topX - 1.8, H1 + 0.45, topZ - 1.8, 0.4, H2 - (H1 + 0.45), 0.4, darkWoodMat);
      addBox(topX + 1.8, H1 + 0.45, topZ - 1.8, 0.4, H2 - (H1 + 0.45), 0.4, darkWoodMat);
      addBox(topX - 1.8, H1 + 0.45, topZ + 1.8, 0.4, H2 - (H1 + 0.45), 0.4, darkWoodMat);
      addBox(topX + 1.8, H1 + 0.45, topZ + 1.8, 0.4, H2 - (H1 + 0.45), 0.4, darkWoodMat);
      addBox(topX, H2, topZ, 4.6, 0.4, 4.6, plankMat);

      addGlass(topX + dirX * 2.1, H2 + 0.4, topZ, 0.22, 1.75, 2.8);
      addGlass(topX, H2 + 0.4, topZ + dirZ * 2.1, 2.8, 1.75, 0.22);

      addJumpPad(tx + dirX * 1.8, H1 + 0.45, tz + dirZ * 1.8, 14.5, false);
      addBox(tx + dirX * 4.7, 0, tz + 2.2, 1.8, 1.3, 1.8, woodMat);
      addBox(tx + dirX * 5.4, 0, tz - 0.4, 1.8, 2.6, 1.8, woodMat);
      addBox(tx + dirX * 4.7, 0, tz - 3.0, 1.8, 4.0, 1.8, woodMat);
      addJumpPad(tx + dirX * 0.6, 0, tz + dirZ * 5.4, 16.8, false);
    }

    function addSkyDeck(sx, sz, faceSignZ) {
      const H = 8.8;
      addBox(sx - 3.2, 0, sz - 2.0, 0.75, H, 0.75, stoneMat);
      addBox(sx + 3.2, 0, sz - 2.0, 0.75, H, 0.75, stoneMat);
      addBox(sx - 3.2, 0, sz + 2.0, 0.75, H, 0.75, stoneMat);
      addBox(sx + 3.2, 0, sz + 2.0, 0.75, H, 0.75, stoneMat);
      addBox(sx - 2.6, 0, sz, 2.2, 2.8, 0.9, stoneMat);
      addBox(sx + 2.6, 0, sz, 2.2, 2.8, 0.9, stoneMat);
      addGlass(sx, 0, sz, 3.0, 2.6, 0.22);
      addBox(sx, H, sz, 8.2, 0.45, 5.4, plankMat);
      addGlass(sx, H + 0.45, sz + faceSignZ * 2.5, 4.2, 1.85, 0.22);
      addJumpPad(sx, 0, sz + faceSignZ * 6.0, 22.0, true);
    }

    function addBush(bx, bz, s = 1.0) {
      const g = new THREE.Group();
      const parts = [
        [0, 0.85, 0, 1.35], [-0.75, 0.65, 0.4, 0.95], [0.75, 0.65, -0.35, 0.95],
        [0.2, 0.7, 0.7, 0.9], [-0.3, 1.25, -0.2, 0.85]
      ];
      parts.forEach(([px, py, pz, r]) => {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r * s, 0), bushMat);
        m.position.set(px * s, py * s, pz * s);
        m.castShadow = true;
        g.add(m);
      });
      g.position.set(bx, 0, bz);
      scene.add(g);
    }

    const wallH = 8.0;
    addBox(0, 0, -ARENA_HALF, ARENA_HALF * 2 + 2, wallH, 2, stoneMat);
    addBox(0, 0, ARENA_HALF, ARENA_HALF * 2 + 2, wallH, 2, stoneMat);
    addBox(-ARENA_HALF, 0, 0, 2, wallH, ARENA_HALF * 2, stoneMat);
    addBox(ARENA_HALF, 0, 0, 2, wallH, ARENA_HALF * 2, stoneMat);

    addBox(-4.2, 0, -4.2, 1.4, 3.2, 1.4, stoneMat);
    addBox(4.2, 0, -4.2, 1.4, 3.2, 1.4, stoneMat);
    addBox(-4.2, 0, 4.2, 1.4, 3.2, 1.4, stoneMat);
    addBox(4.2, 0, 4.2, 1.4, 3.2, 1.4, stoneMat);
    addGlass(-4.2, 0, 0, 0.22, 3.0, 4.2);
    addGlass(4.2, 0, 0, 0.22, 3.0, 4.2);

    addBox(0, 3.2, 0, 10.0, 0.5, 10.0, stoneMat);
    addBox(-4.6, 3.7, -3.4, 0.7, 1.15, 2.6, woodMat);
    addBox(4.6, 3.7, 3.4, 0.7, 1.15, 2.6, woodMat);
    addBox(-3.4, 3.7, 4.6, 2.6, 1.15, 0.7, woodMat);
    addBox(3.4, 3.7, -4.6, 2.6, 1.15, 0.7, woodMat);

    for (let i = 0; i < 6; i++) {
      const stepH = (i + 1) * (3.7 / 6);
      addBox(0, 0, -5.7 - (5 - i) * 1.15, 3.2, stepH, 1.2, woodMat);
      addBox(0, 0, 5.7 + (5 - i) * 1.15, 3.2, stepH, 1.2, woodMat);
    }

    addBox(-2.2, 3.7, -2.2, 0.45, 3.1, 0.45, darkWoodMat);
    addBox(2.2, 3.7, -2.2, 0.45, 3.1, 0.45, darkWoodMat);
    addBox(-2.2, 3.7, 2.2, 0.45, 3.1, 0.45, darkWoodMat);
    addBox(2.2, 3.7, 2.2, 0.45, 3.1, 0.45, darkWoodMat);
    addBox(0, 6.8, 0, 5.4, 0.4, 5.4, plankMat);
    addBox(3.6, 3.7, -0.8, 1.5, 1.2, 1.5, woodMat);
    addBox(3.6, 3.7, 1.0, 1.5, 2.3, 1.5, woodMat);

    addBox(-2.3, 7.2, -2.3, 0.35, 2.8, 0.35, darkWoodMat);
    addBox(2.3, 7.2, -2.3, 0.35, 2.8, 0.35, darkWoodMat);
    addBox(-2.3, 7.2, 2.3, 0.35, 2.8, 0.35, darkWoodMat);
    addBox(2.3, 7.2, 2.3, 0.35, 2.8, 0.35, darkWoodMat);
    addBox(0, 10.0, 0, 5.8, 0.4, 5.8, plankMat);
    addGlass(0, 10.4, -2.75, 2.8, 1.8, 0.22);
    addGlass(0, 10.4, 2.75, 2.8, 1.8, 0.22);
    addGlass(-2.75, 10.4, 0, 0.22, 1.8, 2.8);
    addGlass(2.75, 10.4, 0, 0.22, 1.8, 2.8);
    addJumpPad(-3.4, 3.7, 0, 18.8, true);

    addBox(-11.8, 3.3, 0, 9.6, 0.4, 2.4, plankMat);
    addBox(11.8, 3.3, 0, 9.6, 0.4, 2.4, plankMat);
    addGlass(-11.8, 3.7, -1.1, 4.4, 1.4, 0.2);
    addGlass(11.8, 3.7, 1.1, 4.4, 1.4, 0.2);

    addBox(-19.2, 0, 0, 4.8, 3.6, 5.6, stoneMat);
    addBox(19.2, 0, 0, 4.8, 3.6, 5.6, stoneMat);
    addJumpPad(-19.2, 0, 5.6, 16.0, false);
    addJumpPad(19.2, 0, -5.6, 16.0, false);

    addBox(-24.8, 0, 0, 1.1, 7.4, 1.1, stoneMat);
    addBox(-24.8, 7.4, 0, 4.4, 0.45, 5.0, plankMat);
    addGlass(-22.7, 7.85, 0, 0.22, 1.75, 2.8);
    addJumpPad(-19.2, 3.6, -1.4, 15.2, false);

    addBox(24.8, 0, 0, 1.1, 7.4, 1.1, stoneMat);
    addBox(24.8, 7.4, 0, 4.4, 0.45, 5.0, plankMat);
    addGlass(22.7, 7.85, 0, 0.22, 1.75, 2.8);
    addJumpPad(19.2, 3.6, 1.4, 15.2, false);

    addSkyDeck(0, -27, 1);
    addSkyDeck(0, 27, -1);
    addCabin(-26, -25);
    addCabin(26, 25);
    addWatchtower(26, -25);
    addWatchtower(-26, 25);

    addBox(-13, 0, -13, 1.2, 2.6, 1.2, stoneMat);
    addGlass(-10.4, 0, -13, 4.0, 2.4, 0.22);
    addBox(13, 0, 13, 1.2, 2.6, 1.2, stoneMat);
    addGlass(10.4, 0, 13, 4.0, 2.4, 0.22);
    addBox(-12, 0, 13, 2.8, 2.0, 1.6, rockMat);
    addBox(12, 0, -13, 2.8, 2.0, 1.6, rockMat);
    addBox(-36, 0, 0, 1.3, 3.2, 8.5, stoneMat);
    addBox(36, 0, 0, 1.3, 3.2, 8.5, stoneMat);

    const bushSpots = [
      [-14, -22, 1.15], [14, 22, 1.15], [-16, 18, 1.1], [16, -18, 1.1],
      [-32, -12, 1.2], [32, 12, 1.2], [-8, -36, 1.1], [8, 36, 1.1],
      [-36, 16, 1.15], [36, -16, 1.15]
    ];
    bushSpots.forEach(([x, z, s]) => addBush(x, z, s));

    const targets = [
      { x: -16, z: -36, rotY: 0 }, { x: 16, z: 36, rotY: Math.PI },
      { x: -36, z: 10, rotY: Math.PI / 2 }, { x: 36, z: -10, rotY: -Math.PI / 2 }
    ];
    targets.forEach((t) => {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.2, 0.25), darkWoodMat);
      stand.position.set(t.x, 1.1, t.z);
      stand.castShadow = true;
      scene.add(stand);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.24, 20), targetMat);
      disc.rotation.x = Math.PI / 2;
      disc.rotation.z = t.rotY;
      disc.position.set(t.x, 2.1, t.z);
      disc.castShadow = true;
      scene.add(disc);
      taggableMeshes.push(disc);
      targetZones.push({ x: t.x, y: 2.1, z: t.z, r: 1.15, mesh: disc });
    });

    function addPineTree(x, z, scale = 1) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.45 * scale, 3 * scale, 7), darkWoodMat);
      trunk.position.set(x, 1.5 * scale, z);
      trunk.castShadow = true; trunk.receiveShadow = true;
      scene.add(trunk); taggableMeshes.push(trunk);

      const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.3 * scale, 3.6 * scale, 7), leafMat1);
      c1.position.set(x, 3.8 * scale, z); c1.castShadow = true; scene.add(c1);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.7 * scale, 3.0 * scale, 7), leafMat2);
      c2.position.set(x, 5.7 * scale, z); c2.castShadow = true; scene.add(c2);
      const c3 = new THREE.Mesh(new THREE.ConeGeometry(1.05 * scale, 2.2 * scale, 7), leafMat1);
      c3.position.set(x, 7.2 * scale, z); c3.castShadow = true; scene.add(c3);

      colliders.push({
        minX: x - 0.55 * scale, maxX: x + 0.55 * scale,
        minY: 0, maxY: 4 * scale,
        minZ: z - 0.55 * scale, maxZ: z + 0.55 * scale
      });
    }

    const treeSpots = [
      [-45, -45, 1.2], [-42, -16, 1.05], [-45, 16, 1.15], [-43, 44, 1.1],
      [45, -45, 1.15], [42, -14, 1.05], [45, 18, 1.2], [43, 45, 1.1],
      [-16, -45, 1.1], [16, -45, 1.0], [-16, 45, 1.15], [16, 45, 1.05],
      [-38, -28, 0.95], [38, 28, 0.95], [-6, -39, 0.9], [6, 39, 0.9],
      [-39, 32, 1.0], [39, -32, 1.0]
    ];
    treeSpots.forEach(([x, z, s]) => addPineTree(x, z, s));

    return { colliders, taggableMeshes, targetZones, jumpPads };
  }

  function createRemotePlayerMesh(info) {
    const group = new THREE.Group();
    const displayColor = info.team ? TEAM_META[info.team].color : (info.color || "#fb5607");
    const bodyMat = new THREE.MeshLambertMaterial({ color: displayColor });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.24), pantsMat);
    legL.position.set(-0.16, 0.34, 0); legL.castShadow = true;
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.24), pantsMat);
    legR.position.set(0.16, 0.34, 0); legR.castShadow = true;
    group.add(legL, legR);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.68, 0.34), bodyMat);
    torso.position.set(0, 1.02, 0); torso.castShadow = true;
    group.add(torso);

    const faceTex = createAvatarFaceTexture(info.avatar, info.name, displayColor);
    const sideMat = new THREE.MeshLambertMaterial({ color: displayColor });
    const faceMat = new THREE.MeshBasicMaterial({ map: faceTex });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.54), [sideMat, sideMat, sideMat, sideMat, sideMat, faceMat]);
    head.position.set(0, 1.62, 0); head.castShadow = true;
    group.add(head);

    const bowWood = new THREE.MeshLambertMaterial({ color: 0x7c4a21 });
    const bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 6, 12, Math.PI), bowWood);
    bowArc.position.set(0.38, 1.12, -0.35);
    bowArc.rotation.y = Math.PI / 2; bowArc.rotation.z = -Math.PI / 2;
    group.add(bowArc);

    const opAura = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 0.95, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    opAura.rotation.x = -Math.PI / 2;
    opAura.position.y = 0.08;
    opAura.visible = false;
    group.add(opAura);

    const tag = createNameTagSprite(info.name, displayColor, info.team);
    tag.position.set(0, 2.34, 0);
    group.add(tag);

    group.userData = {
      legL, legR, tag, opAura,
      targetPos: new THREE.Vector3(),
      targetYaw: 0,
      walkPhase: 0,
      crouching: false,
      hp: 100,
      shield: 0,
      team: info.team || null
    };
    return group;
  }

  function createFirstPersonWeapons() {
    const rootGroup = new THREE.Group();

    const bowGroup = new THREE.Group();
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b });
    const gripMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const stringMat = new THREE.LineBasicMaterial({ color: 0xf8fafc });
    const limb = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 8, 18, Math.PI), woodMat);
    limb.rotation.y = Math.PI / 2; limb.rotation.z = -Math.PI / 2;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 8), gripMat);
    grip.position.set(0, 0, -0.36);
    const stringGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.36, 0), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.36, 0)
    ]);
    const tipMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const nockedArrow = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.74, 6), new THREE.MeshLambertMaterial({ color: 0xffe4b5 }));
    shaft.rotation.x = Math.PI / 2; shaft.position.z = -0.36;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.1, 6), tipMat);
    tip.rotation.x = -Math.PI / 2; tip.position.z = -0.75;
    nockedArrow.add(shaft, tip);
    bowGroup.add(limb, grip, new THREE.Line(stringGeo, stringMat), nockedArrow);
    bowGroup.position.set(0.34, -0.25, -0.52);
    bowGroup.rotation.set(0.04, 0.08, -0.06);
    rootGroup.add(bowGroup);

    const opGroup = new THREE.Group();
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.45 });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xff006e });
    const opBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.68), darkMat);
    opBody.position.set(0, 0, -0.35);
    const opLimb = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.032, 8, 18, Math.PI), goldMat);
    opLimb.rotation.x = Math.PI / 2; opLimb.rotation.z = Math.PI; opLimb.position.set(0, 0.02, -0.58);
    const opCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), coreMat);
    opCore.position.set(0, 0.09, -0.45);
    opGroup.add(opBody, opLimb, opCore);
    opGroup.position.set(0.3, -0.24, -0.45);
    opGroup.visible = false;
    rootGroup.add(opGroup);

    const knifeGroup = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.18, 8), darkMat);
    handle.position.set(0, -0.1, 0);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.04), goldMat);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.34, 0.065),
      new THREE.MeshLambertMaterial({ color: 0xe2e8f0, emissive: 0x38bdf8, emissiveIntensity: 0.3 })
    );
    blade.position.set(0, 0.18, 0);
    knifeGroup.add(handle, guard, blade);
    knifeGroup.visible = false;
    rootGroup.add(knifeGroup);

    rootGroup.userData = {
      update(charge, aiming, dmgBoosted, hasOp, opRecoil, knifeProgress, walkBob) {
        const slashing = knifeProgress > 0;
        knifeGroup.visible = slashing;
        bowGroup.visible = !hasOp && !slashing;
        opGroup.visible = hasOp && !slashing;

        if (slashing) {
          const t = 1 - knifeProgress;
          const swing = Math.sin(t * Math.PI);
          knifeGroup.position.set(0.45 - t * 0.85, -0.22 + swing * 0.14, -0.52 - swing * 0.25);
          knifeGroup.rotation.set(-0.55 - swing * 0.7, 0.4 - t * 1.4, 0.6 + t * 1.6);
        } else if (hasOp) {
          const baseX = aiming ? 0.16 : 0.3;
          const baseY = aiming ? -0.18 : -0.24;
          opGroup.position.set(baseX, baseY + walkBob, -0.45 + opRecoil * 0.12);
          opCore.rotation.y += 0.12;
        } else {
          const pull = charge * 0.28;
          const posAttr = stringGeo.attributes.position;
          posAttr.setXYZ(1, 0, 0, pull);
          posAttr.needsUpdate = true;
          nockedArrow.position.z = pull;
          tipMat.color.setHex(dmgBoosted ? 0xf97316 : 0xfacc15);
          const baseX = aiming ? 0.22 : 0.34;
          const baseY = aiming ? -0.19 : -0.25;
          const baseZ = aiming ? -0.44 : -0.52;
          bowGroup.position.set(baseX - charge * 0.08, baseY + charge * 0.04 + walkBob, baseZ + charge * 0.05);
        }
      }
    };
    return rootGroup;
  }

  function createArrowMesh(color, boosted = false, explosive = false) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(explosive ? 0.055 : (boosted ? 0.045 : 0.036), explosive ? 0.055 : (boosted ? 0.045 : 0.036), 1.32, 6),
      new THREE.MeshBasicMaterial({ color: explosive ? 0xfacc15 : (boosted ? 0xfde047 : 0xfef3c7) })
    );
    shaft.rotation.x = Math.PI / 2;

    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(explosive ? 0.12 : (boosted ? 0.095 : 0.075), 0.28, 6),
      new THREE.MeshBasicMaterial({ color: explosive ? 0xff006e : (boosted ? 0xf97316 : 0xfacc15) })
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.74;

    const fletchMat = new THREE.MeshBasicMaterial({
      color: explosive ? "#ff006e" : (boosted ? "#f97316" : (color || "#ff006e")),
      side: THREE.DoubleSide
    });
    const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.35), fletchMat);
    f1.position.z = -0.5;
    const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.35), fletchMat);
    f2.position.z = -0.5;

    g.add(shaft, tip, f1, f2);
    return g;
  }

  // --- MOTEUR FPS TEMPS RÉEL ---
  function startFpsEngine(initialState) {
    destroyEngine();
    const fx = createAudioFX();

    const mode = initialState.mode || "ffa";
    const targetScore = typeof initialState.targetScore === "number" ? initialState.targetScore : 15;
    const roster = initialState.roster || {};
    const meInfo = roster[ctx.myId] || null;
    const amInRoster = Boolean(meInfo);
    const myTeam = meInfo?.team || null;
    const myInitial = initialState.playersState?.[ctx.myId] || SPAWN_POINTS_FFA[0];

    root.innerHTML = `
      <div class="fps-toolbar">
        <div class="br-controls-help">
          <span class="br-key"><strong>ZQSD</strong> Bouger</span>
          <span class="br-key"><strong>Espace</strong> Sauter</span>
          <span class="br-key"><strong>C</strong> Accroupir</span>
          <span class="br-key"><strong>Clic G</strong> Tirer</span>
          <span class="br-key"><strong>Clic D</strong> Viser</span>
          <span class="br-key"><strong>E / V</strong> Cut 🔪</span>
          <span class="br-key"><strong>T / Y</strong> Bombe</span>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" id="fps-fullscreen" class="btn-ghost btn-mini">⛶ Plein écran</button>
          <button type="button" id="fps-toolbar-rematch" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">🔄 Relancer (3-2-1)</button>
          <button type="button" id="fps-toolbar-setup" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">⚙️ Réglages</button>
        </div>
      </div>

      <div id="fps-wrap" class="fps-wrap">
        <div id="fps-canvas-host" class="fps-canvas-host"></div>

        <div class="hud-layer">
          <div id="aim-vignette" class="aim-vignette"></div>
          <div id="hurt-vignette" class="hurt-vignette"></div>

          <div class="hud-scoreboard" id="hud-scoreboard"></div>

          <div class="hud-buffs" id="hud-buffs"></div>
          <div class="hud-top-right" id="hud-killfeed"></div>

          <div class="crosshair" id="hud-crosshair">
            <div class="ch-dot"></div>
            <div class="ch-line ch-top" id="ch-top"></div>
            <div class="ch-line ch-bot" id="ch-bot"></div>
            <div class="ch-line ch-left" id="ch-left"></div>
            <div class="ch-line ch-right" id="ch-right"></div>
          </div>
          <div class="hitmarker" id="hud-hitmarker"></div>
          <div class="charge-wrap" id="hud-charge-wrap"><div class="charge-fill" id="hud-charge-fill"></div></div>

          <div class="hud-toast" id="hud-toast"></div>

          <div class="hud-bottom-left" id="hud-hp-box">
            <div class="hp-label" style="color:#38bdf8;">
              <span>🛡️ SHIELD</span>
              <span id="hud-shield-text">0 / ${MAX_SHIELD}</span>
            </div>
            <div class="shield-bar"><div class="shield-fill" id="hud-shield-fill"></div></div>
            <div class="hp-label" style="margin-top:2px;">
              <span id="hud-status-label">❤️ SANTÉ</span>
              <span id="hud-hp-text">100 / 100</span>
            </div>
            <div class="hp-bar"><div class="hp-fill" id="hud-hp-fill"></div></div>
          </div>

          <div class="hud-bottom-right">
            <div class="hud-pill" id="hud-weapon-pill">🏹 Arc • [E] Cut 🔪</div>
            <div class="hud-pill" id="hud-paint-pill">
              <span class="paint-swatch-dot" id="hud-paint-dot" style="background:${PAINT_COLORS[0].hex};"></span>
              <span id="hud-paint-text">[T] Bombe • [Y] ${PAINT_COLORS[0].name}</span>
            </div>
          </div>
        </div>

        <div id="fps-overlay" class="fps-overlay">
          <div class="fps-overlay-box">
            <h2 id="ov-title" style="color:#ffb703;">🏹 Prêt au combat ?</h2>
            <p id="ov-sub" style="color:#cbd5e1; font-size:0.88rem;">
              ${mode === "pve"
                ? "Chasse les <strong>🦆 Canards & ⚡ Pokémons</strong> en équipe ! Choppe le <strong>⚡ Giga-Arc Explosif</strong> au centre ou découpe-les au cut (<strong>E</strong>)."
                : (mode === "team"
                    ? `Tu joues dans l'<strong>${myTeam ? TEAM_META[myTeam].icon + " " + TEAM_META[myTeam].name : "arène"}</strong> ! Vise l'arme cheatée au centre et utilise <strong>E</strong> pour cut au corps à corps.`
                    : "Match à mort ! Récupère le <strong>⚡ Giga-Arc Explosif</strong> au centre et utilise <strong>E</strong> pour cut les ennemis.")}
            </p>
            <div id="ov-final-scores" class="ov-final-scores hidden"></div>
            <label id="ov-sens-row" style="display:flex; align-items:center; justify-content:space-between; gap:10px; color:#f8fafc; font-size:0.84rem;">
              Sensibilité souris :
              <input id="fps-sens" type="range" min="0.5" max="3.0" step="0.1" value="${localStorage.getItem("dplus_fps_sens") || "1.3"}" style="width:160px; padding:0;" />
            </label>
            <div class="ov-actions">
              <button type="button" id="fps-play-btn" class="btn-primary">CLIQUE POUR JOUER</button>
              <button type="button" id="fps-ov-rematch" class="btn-primary hidden">🔄 NOUVELLE PARTIE (3-2-1)</button>
              <button type="button" id="fps-ov-setup" class="btn-ghost hidden">⚙️ Changer de mode / Équipes</button>
            </div>
          </div>
        </div>

        <div id="br-rematch-cd" class="br-rematch-cd hidden">
          <div class="br-cd-label">🔄 NOUVELLE MANCHE DANS</div>
          <div id="br-cd-num" class="br-cd-num">3</div>
        </div>
      </div>
    `;

    const hostEl = root.querySelector("#fps-canvas-host");
    const overlay = root.querySelector("#fps-overlay");
    const ovTitle = root.querySelector("#ov-title");
    const ovSub = root.querySelector("#ov-sub");
    const ovFinalScores = root.querySelector("#ov-final-scores");
    const ovSensRow = root.querySelector("#ov-sens-row");
    const playBtn = root.querySelector("#fps-play-btn");
    const ovRematchBtn = root.querySelector("#fps-ov-rematch");
    const ovSetupBtn = root.querySelector("#fps-ov-setup");
    const toolbarRematchBtn = root.querySelector("#fps-toolbar-rematch");
    const toolbarSetupBtn = root.querySelector("#fps-toolbar-setup");
    const sensSlider = root.querySelector("#fps-sens");
    const rematchCdEl = root.querySelector("#br-rematch-cd");
    const rematchCdNum = root.querySelector("#br-cd-num");

    const aimVignette = root.querySelector("#aim-vignette");
    const hudScoreboard = root.querySelector("#hud-scoreboard");
    const hudBuffs = root.querySelector("#hud-buffs");
    const hudKillfeed = root.querySelector("#hud-killfeed");
    const hudCrosshair = root.querySelector("#hud-crosshair");
    const hudHitmarker = root.querySelector("#hud-hitmarker");
    const hudChargeWrap = root.querySelector("#hud-charge-wrap");
    const hudChargeFill = root.querySelector("#hud-charge-fill");
    const hudToast = root.querySelector("#hud-toast");
    const hurtVignette = root.querySelector("#hurt-vignette");
    const hudHpFill = root.querySelector("#hud-hp-fill");
    const hudHpText = root.querySelector("#hud-hp-text");
    const hudShieldFill = root.querySelector("#hud-shield-fill");
    const hudShieldText = root.querySelector("#hud-shield-text");
    const hudStatusLabel = root.querySelector("#hud-status-label");
    const hudWeaponPill = root.querySelector("#hud-weapon-pill");
    const hudPaintDot = root.querySelector("#hud-paint-dot");
    const hudPaintText = root.querySelector("#hud-paint-text");

    const chTop = root.querySelector("#ch-top");
    const chBot = root.querySelector("#ch-bot");
    const chLeft = root.querySelector("#ch-left");
    const chRight = root.querySelector("#ch-right");

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x9bd3ef, 55, 155);

    const camera = new THREE.PerspectiveCamera(75, hostEl.clientWidth / hostEl.clientHeight, 0.1, 240);
    camera.rotation.order = "YXZ";
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    hostEl.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xdff4ff, 0x4c7c3e, 0.88);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff5dc, 1.05);
    sun.position.set(42, 72, 28);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 180;
    sun.shadow.camera.left = -64;
    sun.shadow.camera.right = 64;
    sun.shadow.camera.top = 64;
    sun.shadow.camera.bottom = -64;
    scene.add(sun);

    const { colliders, taggableMeshes, targetZones, jumpPads } = buildArena(scene);
    const fpWeapons = createFirstPersonWeapons();
    camera.add(fpWeapons);

    const opPedestal = createOpPedestalMesh();
    scene.add(opPedestal);
    let opWeaponState = { holderId: null, respawnAt: 0 };
    let localOpLockUntil = 0;

    const pickupMeshes = new Map();
    const pickupStates = new Map();
    const localPickupLock = new Map();
    INITIAL_PICKUPS.forEach((pk) => {
      const m = createPickupMesh(pk);
      scene.add(m);
      pickupMeshes.set(pk.id, m);
      pickupStates.set(pk.id, { ...pk, taken: false, respawnAt: 0 });
    });

    const mobMeshes = new Map();
    const localMobSim = new Map();
    const seenMobHits = new Set();
    let lastMobSync = 0;

    if (mode === "pve" && initialState.mobs) {
      Object.entries(initialState.mobs).forEach(([id, m]) => {
        localMobSim.set(id, { ...m });
      });
    }

    const paintDotTex = createPaintDotTexture();
    const paintDotGeo = new THREE.PlaneGeometry(0.46, 0.46);
    const paintDotMats = PAINT_COLORS.map((col) => new THREE.MeshBasicMaterial({
      map: paintDotTex, color: col.hex, transparent: true,
      side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false
    }));

    const pos = new THREE.Vector3(myInitial.x || 0, myInitial.y || 0.2, myInitial.z || 36);
    let vy = 0;
    let yaw = myInitial.yaw || 0;
    let pitch = 0;
    let onGround = false;
    let isCrouching = false;
    let currentEyeHeight = EYE_STAND;

    let myHp = amInRoster ? 100 : 0;
    let myShield = 0;
    let myAlive = amInRoster;
    let respawnAt = 0;
    let speedBoostUntil = 0;
    let dmgBoostUntil = 0;
    let opAmmo = 0;
    let opRecoil = 0;
    let lastOpShotTime = 0;

    let lastKnifeTime = 0;
    let knifeAnimProgress = 0;

    let sensitivity = parseFloat(sensSlider.value) || 1.3;
    let isLocked = false;
    let matchEnded = false;

    // État compte à rebours 3, 2, 1 de relance
    let rematchAt = 0;
    let rematchCfg = null;
    let rematchFired = false;
    let lastCdShown = null;

    let isAiming = false;
    let isLeftDown = false;
    let isCharging = false;
    let chargeStart = 0;
    let currentCharge = 0;
    let lastShotTime = 0;

    let paintColorIdx = 0;
    let paintSlot = 0;
    let lastPaintTime = 0;
    let lastPaintPos = null;

    let lastJumpPadTime = 0;
    let lastNetSync = 0;
    let lastBuffHudKey = "";

    const keys = {};
    const remoteMeshes = new Map();
    const activeArrows = [];
    const impactRings = [];
    const explosions = [];
    const seenShots = new Set();
    const seenHits = new Set();
    const paintMeshes = new Map();
    const raycaster = new THREE.Raycaster();

    let toastTimer = null;
    let hitmarkerTimer = null;
    let hurtTimer = null;

    function showToast(msg, color = "#facc15") {
      hudToast.textContent = msg;
      hudToast.style.color = color;
      hudToast.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => hudToast.classList.remove("show"), 1650);
    }

    function triggerHitmarker(crit) {
      hudHitmarker.classList.toggle("headshot", crit);
      hudHitmarker.classList.add("show");
      fx.hitMarker(crit);
      clearTimeout(hitmarkerTimer);
      hitmarkerTimer = setTimeout(() => hudHitmarker.classList.remove("show"), 180);
    }

    function flashHurt(shieldHit = false) {
      hurtVignette.classList.toggle("shield-hit", shieldHit);
      hurtVignette.classList.add("show");
      clearTimeout(hurtTimer);
      hurtTimer = setTimeout(() => hurtVignette.classList.remove("show"), 220);
    }

    function updatePaintHud() {
      const c = PAINT_COLORS[paintColorIdx];
      hudPaintDot.style.background = c.hex;
      hudPaintText.textContent = `[T] Bombe • [Y] ${c.name}`;
    }
    updatePaintHud();

    function updateWeaponHud() {
      hudCrosshair.classList.toggle("op-mode", opAmmo > 0);
      if (opAmmo > 0) {
        hudWeaponPill.textContent = `⚡ GIGA-ARC EXPLOSIF (${opAmmo}/${OP_AMMO_MAX}) • [E] Cut`;
        hudWeaponPill.style.borderColor = "#facc15";
        hudWeaponPill.style.color = "#facc15";
      } else {
        hudWeaponPill.textContent = "🏹 Arc • [E / V] Cut 🔪";
        hudWeaponPill.style.borderColor = "rgba(255,255,255,0.18)";
        hudWeaponPill.style.color = "#ffffff";
      }
    }
    updateWeaponHud();

    function updateBuffsHud(nowPerf) {
      const spSec = Math.max(0, Math.ceil((speedBoostUntil - nowPerf) / 1000));
      const dmSec = Math.max(0, Math.ceil((dmgBoostUntil - nowPerf) / 1000));
      const key = `${spSec}_${dmSec}_${opAmmo}`;
      if (key === lastBuffHudKey) return;
      lastBuffHudKey = key;

      const pills = [];
      if (opAmmo > 0) pills.push(`<span class="buff-badge" style="--bc:#facc15;">⚡ ARME CHEATÉE (${opAmmo})</span>`);
      if (spSec > 0) pills.push(`<span class="buff-badge" style="--bc:#22c55e;">⚡ VITESSE ${spSec}s</span>`);
      if (dmSec > 0) pills.push(`<span class="buff-badge" style="--bc:#f97316;">🔥 DÉGÂTS x2 ${dmSec}s</span>`);
      hudBuffs.innerHTML = pills.join("");
    }

    function updateHpHud() {
      hudShieldText.textContent = `${Math.max(0, Math.round(myShield))} / ${MAX_SHIELD}`;
      hudShieldFill.style.width = `${Math.max(0, Math.min(100, (myShield / MAX_SHIELD) * 100))}%`;

      if (!myAlive) {
        hudStatusLabel.textContent = "⏳ RÉAPPARITION...";
        hudHpText.textContent = "0 / 100";
        hudHpFill.style.width = "0%";
        fpWeapons.visible = false;
      } else {
        hudStatusLabel.textContent = isCrouching ? "🥷 ACCROUPI" : "❤️ SANTÉ";
        hudHpText.textContent = `${Math.max(0, Math.round(myHp))} / 100`;
        hudHpFill.style.width = `${Math.max(0, Math.min(100, myHp))}%`;
        hudHpFill.style.background = myHp > 50 ? "#22c55e" : (myHp > 25 ? "#f59e0b" : "#ef4444");
        fpWeapons.visible = true;
      }
    }
    updateHpHud();

    function renderScoreboardHud(st) {
      const { ranked, teamScores, pveTotal } = computeScoreboard(st);
      const goalTxt = targetScore > 0 ? `Objectif : ${targetScore}` : "Libre (∞)";
      const modeTitle = mode === "team" ? "⚔️ ÉQUIPES" : (mode === "pve" ? "🦆 CHASSE PvE" : "🏹 MATCH À MORT");

      let topBlock = "";
      if (mode === "team") {
        topBlock = `
          <div class="sb-team-bar">
            <span style="color:#ef4444;">🔴 ${teamScores.red}</span>
            <span style="color:#94a3b8; font-size:0.74rem;">VS</span>
            <span style="color:#3b82f6;">${teamScores.blue} 🔵</span>
          </div>
        `;
      } else if (mode === "pve") {
        topBlock = `
          <div class="sb-pve-bar">
            🦆 ÉQUIPE : ${pveTotal}${targetScore > 0 ? ` / ${targetScore}` : ""} pts
          </div>
        `;
      }

      const rowsHtml = ranked.slice(0, 7).map((r, i) => `
        <div class="sb-row ${r.id === ctx.myId ? "me" : ""}">
          <span class="sb-name">
            <span class="sb-dot" style="background:${r.team ? TEAM_META[r.team].color : r.color};"></span>
            <span>#${i + 1} ${ctx.esc(r.name)}</span>
          </span>
          <span class="sb-pts">${r.pts}${mode === "pve" ? " pts" : ""}</span>
        </div>
      `).join("");

      hudScoreboard.innerHTML = `
        <div class="sb-header">
          <span>${modeTitle}</span>
          <span style="color:#00d4ff;">${goalTxt}</span>
        </div>
        ${topBlock}
        <div class="sb-list">${rowsHtml}</div>
      `;

      if (ctx.isHost() && st.phase === "playing" && targetScore > 0) {
        let winMsg = null;
        if (mode === "team") {
          if (teamScores.red >= targetScore) winMsg = `🔴 VICTOIRE DE L'ÉQUIPE ROUGE (${teamScores.red} - ${teamScores.blue}) !`;
          else if (teamScores.blue >= targetScore) winMsg = `🔵 VICTOIRE DE L'ÉQUIPE BLEUE (${teamScores.blue} - ${teamScores.red}) !`;
        } else if (mode === "pve") {
          if (pveTotal >= targetScore) winMsg = `🏆 CHASSE RÉUSSIE ! ${pveTotal} POINTS EN ÉQUIPE !`;
        } else {
          if (ranked[0] && ranked[0].pts >= targetScore) {
            winMsg = `🏆 VICTOIRE DE ${ranked[0].name.toUpperCase()} (${ranked[0].pts} KILLS) !`;
          }
        }
        if (winMsg) {
          ctx.updateData("", { phase: "ended", winnerText: winMsg });
        }
      }

      return { ranked, teamScores, pveTotal };
    }

    function syncHostOverlayControls(st, sbData) {
      const isHost = ctx.isHost();
      const cdActive = rematchAt > 0;
      toolbarRematchBtn.classList.toggle("hidden", !isHost);
      toolbarSetupBtn.classList.toggle("hidden", !isHost);
      toolbarRematchBtn.disabled = cdActive;
      ovRematchBtn.disabled = cdActive;

      if (matchEnded) {
        ovTitle.textContent = st?.winnerText || "🏆 FIN DE LA PARTIE !";
        ovSub.innerHTML = isHost
          ? "Scores enregistrés ! Relance avec compte à rebours 3-2-1 ou change de mode."
          : "Scores enregistrés ! En attente que l'hôte (👑) lance la prochaine partie...";
        ovSensRow.style.display = "none";
        playBtn.classList.add("hidden");
        ovRematchBtn.classList.toggle("hidden", !isHost);
        ovSetupBtn.classList.toggle("hidden", !isHost);

        if (sbData) {
          const rows = sbData.ranked.map((r, i) => `
            <div class="sb-row ${r.id === ctx.myId ? "me" : ""}" style="font-size:0.86rem; padding:4px 6px;">
              <span class="sb-name">
                <span class="sb-dot" style="background:${r.team ? TEAM_META[r.team].color : r.color};"></span>
                <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : "#" + (i + 1)))} ${ctx.esc(r.name)}</span>
              </span>
              <span class="sb-pts">${r.pts} ${mode === "pve" ? "pts" : "kills"}${mode !== "pve" ? ` (${r.deaths} morts)` : ""}</span>
            </div>
          `).join("");
          ovFinalScores.innerHTML = rows;
          ovFinalScores.classList.remove("hidden");
        }
        overlay.classList.remove("hidden");
      } else {
        ovFinalScores.classList.add("hidden");
        ovSensRow.style.display = "flex";
        playBtn.classList.remove("hidden");
        ovRematchBtn.classList.add("hidden");
        ovSetupBtn.classList.toggle("hidden", !isHost);
      }
    }

    function overlapsHorizontal(px, pz, py, box) {
      const h = isCrouching ? 1.25 : PLAYER_HEIGHT;
      if (py + h <= box.minY + 0.05) return false;
      if (py >= box.maxY - 0.02) return false;
      return (
        px + PLAYER_RADIUS > box.minX &&
        px - PLAYER_RADIUS < box.maxX &&
        pz + PLAYER_RADIUS > box.minZ &&
        pz - PLAYER_RADIUS < box.maxZ
      );
    }

    function moveWithCollisions(dx, dz, dt) {
      let nextX = pos.x + dx;
      let stepUpY = pos.y;
      for (const b of colliders) {
        if (overlapsHorizontal(nextX, pos.z, pos.y, b)) {
          if (b.maxY - pos.y <= STEP_HEIGHT && onGround) stepUpY = Math.max(stepUpY, b.maxY);
          else { nextX = pos.x; break; }
        }
      }
      pos.x = Math.max(-ARENA_HALF + 1.4, Math.min(ARENA_HALF - 1.4, nextX));

      let nextZ = pos.z + dz;
      for (const b of colliders) {
        if (overlapsHorizontal(pos.x, nextZ, stepUpY, b)) {
          if (b.maxY - stepUpY <= STEP_HEIGHT && onGround) stepUpY = Math.max(stepUpY, b.maxY);
          else { nextZ = pos.z; break; }
        }
      }
      pos.z = Math.max(-ARENA_HALF + 1.4, Math.min(ARENA_HALF - 1.4, nextZ));
      pos.y = stepUpY;

      const prevY = pos.y;
      const curH = isCrouching ? 1.25 : PLAYER_HEIGHT;
      vy -= GRAVITY * dt;
      let nextY = pos.y + vy * dt;
      onGround = false;

      if (nextY <= 0) { nextY = 0; vy = 0; onGround = true; }

      for (const b of colliders) {
        const insideXZ =
          pos.x + PLAYER_RADIUS > b.minX && pos.x - PLAYER_RADIUS < b.maxX &&
          pos.z + PLAYER_RADIUS > b.minZ && pos.z - PLAYER_RADIUS < b.maxZ;
        if (!insideXZ) continue;

        if (vy <= 0 && prevY >= b.maxY - 0.16 && nextY <= b.maxY) {
          nextY = b.maxY; vy = 0; onGround = true;
        } else if (vy > 0 && prevY + curH <= b.minY + 0.14 && nextY + curH >= b.minY) {
          nextY = b.minY - curH; vy = 0;
        }
      }
      pos.y = nextY;
    }

    function syncMyState(force = false) {
      if (!amInRoster || matchEnded) return;
      const now = performance.now();
      if (!force && now - lastNetSync < 65) return;
      lastNetSync = now;
      ctx.updateData(`playersState/${ctx.myId}`, {
        x: Math.round(pos.x * 100) / 100,
        y: Math.round(pos.y * 100) / 100,
        z: Math.round(pos.z * 100) / 100,
        yaw: Math.round(yaw * 1000) / 1000,
        pitch: Math.round(pitch * 1000) / 1000,
        hp: Math.round(myHp),
        shield: Math.round(myShield),
        alive: myAlive,
        crouch: isCrouching,
        hasOp: opAmmo > 0,
        ts: serverNow()
      });
    }

    function isPickupAvailable(pk, nowDate) {
      if (!pk) return false;
      if (!pk.taken) return true;
      return pk.respawnAt > 0 && nowDate >= pk.respawnAt;
    }

    function collectPickup(pk, nowPerf) {
      const nowDate = serverNow();
      if (pk.type === "shield" && myShield >= MAX_SHIELD) return;
      localPickupLock.set(pk.id, nowPerf + 1200);
      const nextRespawn = nowDate + PICKUP_RESPAWN_MS;
      pk.taken = true;
      pk.respawnAt = nextRespawn;

      ctx.updateData(`pickups/${pk.id}`, { taken: true, respawnAt: nextRespawn, takenBy: ctx.myId });
      fx.pickup(pk.type);

      if (pk.type === "shield") {
        myShield = Math.min(MAX_SHIELD, myShield + MAX_SHIELD);
        updateHpHud();
        syncMyState(true);
        showToast("🛡️ SHIELD +50 RAMASSÉ !", "#38bdf8");
      } else if (pk.type === "speed") {
        speedBoostUntil = nowPerf + BUFF_DURATION_MS;
        updateBuffsHud(nowPerf);
        showToast("⚡ BONUS VITESSE (12s) !", "#22c55e");
      } else if (pk.type === "damage") {
        dmgBoostUntil = nowPerf + BUFF_DURATION_MS;
        updateBuffsHud(nowPerf);
        showToast("🔥 DÉGÂTS x2 (12s) !", "#f97316");
      }
    }

    function claimOpWeapon(nowPerf) {
      localOpLockUntil = nowPerf + 1500;
      opAmmo = OP_AMMO_MAX;
      opWeaponState = { holderId: ctx.myId, respawnAt: 0 };
      ctx.updateData("opWeapon", { holderId: ctx.myId, respawnAt: 0 });
      fx.pickup("op");
      updateWeaponHud();
      updateBuffsHud(nowPerf);
      syncMyState(true);
      showToast("⚡ GIGA-ARC EXPLOSIF ÉQUIPÉ (15 flèches) !", "#facc15");
    }

    function releaseOpWeapon() {
      if (opWeaponState.holderId === ctx.myId || opAmmo > 0) {
        opAmmo = 0;
        const nextResp = serverNow() + OP_RESPAWN_MS;
        opWeaponState = { holderId: null, respawnAt: nextResp };
        ctx.updateData("opWeapon", { holderId: null, respawnAt: nextResp });
        updateWeaponHud();
        syncMyState(true);
      }
    }

    function spawnExplosionVisual(center) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(1, 14, 12),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 })
      );
      mesh.position.copy(center);
      mesh.scale.set(0.4, 0.4, 0.4);
      scene.add(mesh);
      explosions.push({ mesh, bornAt: performance.now(), duration: 340 });
      fx.explosion();
    }

    function applyExplosionSplash(center, excludeTargetId = null) {
      const radius = 4.2;
      const splashDmg = 60;
      if (mode !== "pve") {
        for (const [pid, rMesh] of remoteMeshes.entries()) {
          if (!rMesh.visible || pid === excludeTargetId) continue;
          if (mode === "team" && myTeam && rMesh.userData.team === myTeam) continue;
          const pCenter = rMesh.position.clone().add(new THREE.Vector3(0, 1.0, 0));
          if (pCenter.distanceTo(center) <= radius) {
            triggerHitmarker(false);
            const hitId = `h_${ctx.myId}_${serverNow()}_${Math.random().toString(36).slice(2, 6)}`;
            ctx.setData(`hits/${hitId}`, {
              id: hitId, matchId: initialState.matchId, fromId: ctx.myId, fromName: ctx.myPseudo, toId: pid,
              dmg: splashDmg, headshot: false, weapon: "op", ts: serverNow()
            });
          }
        }
      } else {
        for (const [mid, mMesh] of mobMeshes.entries()) {
          if (!mMesh.visible || mid === excludeTargetId) continue;
          const mCenter = mMesh.position.clone().add(new THREE.Vector3(0, 0.9, 0));
          if (mCenter.distanceTo(center) <= radius + 0.8) {
            triggerHitmarker(false);
            sendMobHit(mid, splashDmg, "op");
          }
        }
      }
    }

    function sendMobHit(mobId, dmg, weapon = "bow") {
      const hitId = `mh_${ctx.myId}_${serverNow()}_${Math.random().toString(36).slice(2, 6)}`;
      ctx.setData(`mobHits/${hitId}`, {
        id: hitId, mobId, fromId: ctx.myId, fromName: ctx.myPseudo, dmg, weapon, ts: serverNow()
      });
    }

    function performKnifeSlash() {
      const nowPerf = performance.now();
      if (!myAlive || !isLocked || matchEnded) return;
      if (nowPerf - lastKnifeTime < 620) return;

      lastKnifeTime = nowPerf;
      knifeAnimProgress = 1.0;
      isCharging = false;
      currentCharge = 0;
      hudChargeWrap.classList.remove("show");
      fx.knifeSlash();

      const camPos = camera.position;
      const forward3D = new THREE.Vector3();
      camera.getWorldDirection(forward3D);

      let hitAny = false;

      if (mode !== "pve") {
        for (const [pid, rMesh] of remoteMeshes.entries()) {
          if (!rMesh.visible) continue;
          if (mode === "team" && myTeam && rMesh.userData.team === myTeam) continue;

          const targetCenter = rMesh.position.clone().add(new THREE.Vector3(0, 1.05, 0));
          const toTarget = targetCenter.clone().sub(camPos);
          const dist = toTarget.length();
          if (dist > 3.5) continue;

          const dirToTarget = toTarget.clone().normalize();
          if (forward3D.dot(dirToTarget) < 0.5) continue;

          const vYaw = rMesh.rotation.y || 0;
          const vFx = -Math.sin(vYaw);
          const vFz = -Math.cos(vYaw);
          const hLen = Math.hypot(rMesh.position.x - pos.x, rMesh.position.z - pos.z) || 1;
          const toHx = (rMesh.position.x - pos.x) / hLen;
          const toHz = (rMesh.position.z - pos.z) / hLen;
          const isBackstab = (vFx * toHx + vFz * toHz) > 0.35;

          const dmg = isBackstab ? 150 : 75;
          triggerHitmarker(isBackstab);
          showToast(isBackstab ? "🔪💀 BACKSTAB ONE-SHOT !" : `🔪 CUT ! -${dmg} HP`, isBackstab ? "#ef4444" : "#facc15");

          const hitId = `h_${ctx.myId}_${serverNow()}_${Math.random().toString(36).slice(2, 6)}`;
          ctx.setData(`hits/${hitId}`, {
            id: hitId, matchId: initialState.matchId, fromId: ctx.myId, fromName: ctx.myPseudo, toId: pid,
            dmg, headshot: isBackstab, weapon: "knife", ts: serverNow()
          });
          hitAny = true;
          break;
        }
      }

      if (mode === "pve" && !hitAny) {
        for (const [mid, mMesh] of mobMeshes.entries()) {
          if (!mMesh.visible) continue;
          const mCenter = mMesh.position.clone().add(new THREE.Vector3(0, 0.9, 0));
          const toM = mCenter.clone().sub(camPos);
          const dist = toM.length();
          if (dist > 3.9) continue;
          if (forward3D.dot(toM.normalize()) < 0.48) continue;

          triggerHitmarker(true);
          showToast("🔪 CUT SUR LA CIBLE ! -100", "#facc15");
          sendMobHit(mid, 100, "knife");
          break;
        }
      }
    }

    function spawnImpactRing(point, normal, colorHex, big = false) {
      const geo = new THREE.RingGeometry(big ? 0.14 : 0.08, big ? 0.34 : 0.2, 20);
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      const n = normal ? normal.clone().normalize() : new THREE.Vector3(0, 1, 0);
      mesh.position.copy(point).addScaledVector(n, 0.04);
      mesh.lookAt(mesh.position.clone().add(n));
      scene.add(mesh);
      impactRings.push({ mesh, bornAt: performance.now(), duration: big ? 4200 : 2500 });
    }

    function fireArrow(charge, isOpShot = false) {
      const now = serverNow();
      if (!isOpShot && now - lastShotTime < 260) return;
      if (isOpShot && now - lastOpShotTime < 210) return;
      if (isOpShot) lastOpShotTime = now;
      else lastShotTime = now;

      const hasDmgBoost = performance.now() < dmgBoostUntil;
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      const origin = camera.position.clone().addScaledVector(dir, 0.5);
      const speed = isOpShot ? 76 : (22 + charge * 48);
      const baseDmg = isOpShot ? 85 : Math.round(20 + charge * 55);
      const dmg = (hasDmgBoost && !isOpShot) ? baseDmg * 2 : baseDmg;
      const shotId = `s_${ctx.myId}_${now}_${Math.random().toString(36).slice(2, 6)}`;

      const shotData = {
        id: shotId,
        matchId: initialState.matchId,
        ownerId: ctx.myId,
        ownerName: ctx.myPseudo,
        color: isOpShot ? "#facc15" : (hasDmgBoost ? "#f97316" : (myTeam ? TEAM_META[myTeam].color : ctx.myColor)),
        boosted: hasDmgBoost,
        explosive: isOpShot,
        x: Math.round(origin.x * 100) / 100,
        y: Math.round(origin.y * 100) / 100,
        z: Math.round(origin.z * 100) / 100,
        vx: Math.round(dir.x * speed * 100) / 100,
        vy: Math.round(dir.y * speed * 100) / 100,
        vz: Math.round(dir.z * speed * 100) / 100,
        dmg,
        ts: now
      };

      spawnArrowLocal(shotData);
      if (isOpShot) {
        opRecoil = 1.0;
        fx.opShoot();
        opAmmo = Math.max(0, opAmmo - 1);
        updateWeaponHud();
        if (opAmmo <= 0) {
          showToast("⚡ Giga-Arc épuisé ! Retour à l'arc classique.", "#94a3b8");
          releaseOpWeapon();
        }
      } else {
        fx.bowShoot(charge, hasDmgBoost);
      }

      ctx.setData(`shots/${shotId}`, shotData);
    }

    function spawnArrowLocal(s) {
      if (seenShots.has(s.id)) return;
      seenShots.add(s.id);

      const mesh = createArrowMesh(s.color, Boolean(s.boosted), Boolean(s.explosive));
      mesh.position.set(s.x, s.y, s.z);
      scene.add(mesh);

      const startVec = new THREE.Vector3(s.x, s.y, s.z);
      const trailPoints = [startVec.clone(), startVec.clone()];
      const trailGeo = new THREE.BufferGeometry().setFromPoints(trailPoints);
      const trailMat = new THREE.LineBasicMaterial({
        color: s.explosive ? 0xfacc15 : (s.boosted ? 0xf97316 : (s.color || 0xffffff)),
        transparent: true, opacity: 0.94
      });
      const trailLine = new THREE.Line(trailGeo, trailMat);
      scene.add(trailLine);

      activeArrows.push({
        id: s.id,
        ownerId: s.ownerId,
        ownerName: s.ownerName,
        color: s.explosive ? "#facc15" : (s.boosted ? "#f97316" : (s.color || "#facc15")),
        boosted: Boolean(s.boosted),
        explosive: Boolean(s.explosive),
        dmg: s.dmg || 35,
        mesh, trailLine, trailPoints,
        originPos: startVec.clone(),
        pos: startVec.clone(),
        vel: new THREE.Vector3(s.vx, s.vy, s.vz),
        stuck: false,
        stuckAt: 0,
        bornAt: performance.now()
      });
    }

    function placePaintDotMesh(key, d) {
      if (paintMeshes.has(key)) {
        const old = paintMeshes.get(key);
        if (old.userData.ts === d.ts) return;
        scene.remove(old);
        paintMeshes.delete(key);
      }
      const cIdx = Math.abs(Number(d.c) || 0) % paintDotMats.length;
      const mesh = new THREE.Mesh(paintDotGeo, paintDotMats[cIdx]);
      const normal = new THREE.Vector3(d.nx, d.ny, d.nz).normalize();
      const p = new THREE.Vector3(d.x, d.y, d.z).addScaledVector(normal, 0.025 + (d.o2 || 0));
      mesh.position.copy(p);
      mesh.lookAt(p.clone().add(normal));
      mesh.rotateZ(d.rot || 0);
      mesh.userData.ts = d.ts;
      scene.add(mesh);
      paintMeshes.set(key, mesh);
    }

    function trySprayContinuous(nowPerf) {
      if (!myAlive || !isLocked || matchEnded) return;
      if (nowPerf - lastPaintTime < 55) return;
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      raycaster.far = 9.5;
      const hits = raycaster.intersectObjects(taggableMeshes, false);
      if (hits.length === 0) return;

      const hit = hits[0];
      if (lastPaintPos && nowPerf - lastPaintTime < 350 && hit.point.distanceTo(lastPaintPos) < 0.14) return;
      lastPaintTime = nowPerf;
      lastPaintPos = hit.point.clone();
      fx.sprayTick();

      const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
      const slot = paintSlot % MAX_PAINT_DOTS_PER_PLAYER;
      paintSlot++;
      const key = `${ctx.myId}_${slot}`;
      const dotData = {
        c: paintColorIdx,
        x: Math.round(hit.point.x * 100) / 100,
        y: Math.round(hit.point.y * 100) / 100,
        z: Math.round(hit.point.z * 100) / 100,
        nx: Math.round(normal.x * 1000) / 1000,
        ny: Math.round(normal.y * 1000) / 1000,
        nz: Math.round(normal.z * 1000) / 1000,
        rot: Math.round(Math.random() * 628) / 100,
        o2: (slot % 10) * 0.0015,
        ts: serverNow()
      };
      placePaintDotMesh(key, dotData);
      ctx.setData(`paint/${key}`, dotData);
    }

    function syncPaintFromFirebase(paintObj) {
      const data = paintObj || {};
      const keysSet = new Set(Object.keys(data));
      for (const [k, mesh] of paintMeshes.entries()) {
        if (!keysSet.has(k)) { scene.remove(mesh); paintMeshes.delete(k); }
      }
      for (const [k, d] of Object.entries(data)) placePaintDotMesh(k, d);
    }

    function applyDamageToMe(dmg, fromId, fromName, headshot, weapon = "bow") {
      if (!myAlive || matchEnded || mode === "pve") return;

      let remaining = dmg;
      let absorbedByShield = false;
      if (myShield > 0) {
        const absorbed = Math.min(myShield, remaining);
        myShield = Math.max(0, myShield - absorbed);
        remaining -= absorbed;
        absorbedByShield = true;
      }
      if (remaining > 0) myHp = Math.max(0, myHp - remaining);

      flashHurt(absorbedByShield && remaining === 0);
      fx.hurt(absorbedByShield && remaining === 0);
      updateHpHud();

      if (myHp <= 0) {
        myAlive = false;
        myShield = 0;
        speedBoostUntil = 0;
        dmgBoostUntil = 0;
        isCharging = false;
        isAiming = false;
        isLeftDown = false;
        isCrouching = false;
        currentCharge = 0;
        hudChargeWrap.classList.remove("show");
        aimVignette.classList.remove("show");
        hudCrosshair.classList.remove("aiming");

        if (opAmmo > 0) releaseOpWeapon();

        const kfKey = `k_${serverNow()}_${Math.random().toString(36).slice(2, 6)}`;
        ctx.setData(`killfeed/${kfKey}`, {
          killerId: fromId || "?",
          killerName: fromName || "Ennemi",
          victimId: ctx.myId,
          victimName: ctx.myPseudo,
          headshot: Boolean(headshot),
          weapon,
          pts: 1,
          ts: serverNow()
        });

        respawnAt = performance.now() + 2600;
        showToast(`💀 Éliminé par ${fromName || "un ennemi"} — Respawn 2.5s`, "#ef4444");
        updateHpHud();
      }
      syncMyState(true);
    }

    function handleStateUpdate(st) {
      if (!st) return;

      // Lecture du compte à rebours 3-2-1 de relance
      rematchAt = st.rematchAt || 0;
      rematchCfg = st.rematchCfg || { mode, targetScore };
      if (!rematchAt) {
        rematchCdEl.classList.add("hidden");
        lastCdShown = null;
      }

      const pStates = st.playersState || {};
      const connected = ctx.getPlayers();

      Object.entries(st.roster || {}).forEach(([pid, info]) => {
        if (pid === ctx.myId) return;
        const ps = pStates[pid];
        const isOnline = Boolean(connected[pid]);
        if (!ps || !ps.alive || !isOnline) {
          if (remoteMeshes.has(pid)) remoteMeshes.get(pid).visible = false;
          return;
        }
        let rMesh = remoteMeshes.get(pid);
        if (!rMesh) {
          rMesh = createRemotePlayerMesh(info);
          rMesh.position.set(ps.x, ps.y, ps.z);
          scene.add(rMesh);
          remoteMeshes.set(pid, rMesh);
        }
        rMesh.visible = true;
        rMesh.userData.targetPos.set(ps.x, ps.y, ps.z);
        rMesh.userData.targetYaw = ps.yaw || 0;
        rMesh.userData.crouching = Boolean(ps.crouch);
        rMesh.userData.hp = ps.hp ?? 100;
        rMesh.userData.shield = ps.shield ?? 0;
        rMesh.userData.opAura.visible = Boolean(ps.hasOp);
        rMesh.userData.tag.userData.updateStats(ps.hp ?? 100, ps.shield ?? 0);
      });

      const remotePickups = st.pickups || {};
      for (const [id, remotePk] of Object.entries(remotePickups)) {
        if (pickupStates.has(id)) {
          const cur = pickupStates.get(id);
          cur.taken = Boolean(remotePk.taken);
          cur.respawnAt = remotePk.respawnAt || 0;
        }
      }

      if (st.opWeapon) {
        opWeaponState = {
          holderId: st.opWeapon.holderId || null,
          respawnAt: st.opWeapon.respawnAt || 0
        };
        if (opWeaponState.holderId !== ctx.myId && opAmmo > 0 && performance.now() > localOpLockUntil) {
          opAmmo = 0;
          updateWeaponHud();
        }
      }

      if (mode === "pve") {
        const remoteMobs = st.mobs || {};
        Object.entries(remoteMobs).forEach(([mid, m]) => {
          if (ctx.isHost() && !localMobSim.has(mid)) {
            localMobSim.set(mid, { ...m });
          }
          let mesh = mobMeshes.get(mid);
          if (!mesh || mesh.userData.type !== m.type) {
            if (mesh) scene.remove(mesh);
            mesh = createMobMesh(m.type);
            mesh.position.set(m.x, m.y, m.z);
            scene.add(mesh);
            mobMeshes.set(mid, mesh);
          }
          mesh.visible = Boolean(m.alive);
          mesh.userData.targetPos.set(m.x, m.y, m.z);
          mesh.userData.targetYaw = m.yaw || 0;
          if (mesh.userData.hp !== m.hp) {
            mesh.userData.hp = m.hp;
            mesh.userData.updateHp(m.hp);
          }
        });

        if (ctx.isHost() && st.phase === "playing") {
          Object.values(st.mobHits || {}).forEach((mh) => {
            if (seenMobHits.has(mh.id)) return;
            seenMobHits.add(mh.id);
            const mob = localMobSim.get(mh.mobId);
            if (!mob || !mob.alive) return;
            mob.hp = Math.max(0, mob.hp - (mh.dmg || 30));
            if (mob.hp <= 0) {
              mob.alive = false;
              mob.respawnAt = serverNow() + 2600;
              const meta = MOB_TYPES[mob.type] || MOB_TYPES.duck;
              const kfKey = `k_${serverNow()}_${Math.random().toString(36).slice(2, 6)}`;
              ctx.setData(`killfeed/${kfKey}`, {
                killerId: mh.fromId,
                killerName: mh.fromName,
                victimName: `${meta.icon} ${meta.name}`,
                isMob: true,
                pts: meta.pts,
                weapon: mh.weapon || "bow",
                ts: serverNow()
              });
              ctx.updateData(`mobs/${mob.id}`, { alive: false, hp: 0, respawnAt: mob.respawnAt });
            } else {
              ctx.updateData(`mobs/${mob.id}`, { hp: mob.hp });
            }
          });
        }
      }

      // Synchro flèches & dégâts reçus (horloge serveur + consommation directe, zéro bug d'immortalité)
      const netClean = {};
      let hasNetClean = false;

      Object.entries(st.shots || {}).forEach(([sk, s]) => {
        if (!s) return;
        const age = serverNow() - (s.ts || 0);
        if ((!s.matchId || s.matchId === initialState.matchId) && age < 15000) {
          spawnArrowLocal(s);
        } else if (ctx.isHost() && age > 20000) {
          netClean[`shots/${sk}`] = null;
          hasNetClean = true;
        }
      });

      Object.entries(st.hits || {}).forEach(([hk, h]) => {
        if (!h) return;
        const hid = h.id || hk;
        if (h.toId === ctx.myId) {
          if (seenHits.has(hid)) return;
          seenHits.add(hid);
          netClean[`hits/${hk}`] = null;
          hasNetClean = true;
          if (!h.matchId || h.matchId === initialState.matchId) {
            applyDamageToMe(h.dmg, h.fromId, h.fromName, h.headshot, h.weapon || "bow");
          }
          return;
        }
        if (ctx.isHost() && serverNow() - (h.ts || 0) > 15000) {
          netClean[`hits/${hk}`] = null;
          hasNetClean = true;
        }
      });

      if (hasNetClean) ctx.updateData("", netClean);

      syncPaintFromFirebase(st.paint);

      const kfList = Object.values(st.killfeed || {}).sort((a, b) => (b.ts || 0) - (a.ts || 0));
      hudKillfeed.innerHTML = kfList.slice(0, 5).map((k) => {
        const icon = k.weapon === "knife" ? (k.headshot ? "🔪💀" : "🔪")
          : (k.weapon === "op" ? "💥⚡" : (k.headshot ? "🎯💥" : "🏹"));
        const ptsTxt = k.isMob ? ` (+${k.pts})` : "";
        return `<div class="killfeed-item">${ctx.esc(k.killerName)} ${icon} ${ctx.esc(k.victimName)}${ptsTxt}</div>`;
      }).join("");

      const sbData = renderScoreboardHud(st);

      if (st.phase === "ended" && !matchEnded) {
        matchEnded = true;
        isAiming = false;
        isCharging = false;
        isLeftDown = false;
        if (document.pointerLockElement) {
          try { document.exitPointerLock(); } catch {}
        }

        // Envoi automatique vers le Grand Tableau des scores (Soirée + All-Time)
        if (ctx.isHost() && ctx.recordMatch && sbData?.ranked?.length > 0 && recordedMatchId !== st.matchId) {
          recordedMatchId = st.matchId;
          const winTeam = sbData.teamScores.red >= sbData.teamScores.blue ? "red" : "blue";
          const top = sbData.ranked[0];
          const playersPayload = sbData.ranked.map((r) => {
            const isWin = mode === "pve"
              ? true
              : (mode === "team" ? r.team === winTeam : r.id === top.id);
            return {
              name: r.name,
              color: r.color,
              pts: (r.pts || 0) + (isWin ? 3 : 0),
              kills: r.kills || 0,
              wins: isWin ? 1 : 0,
              games: 1
            };
          });

          const record = mode === "pve"
            ? {
                title: `🦆 PvE — ${sbData.ranked.map((r) => r.name).join(", ")}`,
                scoreLabel: `${sbData.pveTotal} pts`,
                detail: sbData.ranked.map((r) => `${r.name}: ${r.pts} pts`).join(" • "),
                sortValue: sbData.pveTotal
              }
            : {
                title: `${mode === "team" ? "⚔️" : "🏹"} ${top.name}`,
                scoreLabel: `${top.pts} kills`,
                detail: st.winnerText || "",
                sortValue: top.pts
              };

          ctx.recordMatch("bowroyale", {
            matchKey: `br_${st.matchId || Date.now()}`,
            players: playersPayload,
            record
          });
        }
      }
      syncHostOverlayControls(st, sbData);
    }

    function requestLock() {
      if (matchEnded) return;
      try {
        const p = renderer.domElement.requestPointerLock();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch {}
    }

    const onPointerLockChange = () => {
      isLocked = document.pointerLockElement === renderer.domElement;
      if (!matchEnded) overlay.classList.toggle("hidden", isLocked);
      if (!isLocked) {
        isCharging = false;
        isAiming = false;
        isLeftDown = false;
        currentCharge = 0;
        hudChargeWrap.classList.remove("show");
        aimVignette.classList.remove("show");
        hudCrosshair.classList.remove("aiming");
        Object.keys(keys).forEach((k) => { keys[k] = false; });
      }
    };

    const onMouseMove = (e) => {
      if (!isLocked) return;
      const aimFactor = isAiming ? (camera.fov / 75) * 0.72 : 1.0;
      const factor = 0.0018 * sensitivity * aimFactor;
      yaw -= e.movementX * factor;
      pitch -= e.movementY * factor;
      pitch = Math.max(-Math.PI / 2 + 0.08, Math.min(Math.PI / 2 - 0.08, pitch));
    };

    const onMouseDown = (e) => {
      if (!isLocked || !myAlive || matchEnded) return;
      if (e.button === 0) {
        isLeftDown = true;
        if (opAmmo > 0) {
          fireArrow(1, true);
        } else {
          isCharging = true;
          chargeStart = performance.now();
        }
      } else if (e.button === 2) {
        isAiming = true;
      }
    };

    const onMouseUp = (e) => {
      if (e.button === 2) isAiming = false;
      if (e.button === 0) {
        isLeftDown = false;
        if (isCharging) {
          isCharging = false;
          hudChargeWrap.classList.remove("show");
          if (myAlive && currentCharge >= 0.12) fireArrow(currentCharge, false);
          currentCharge = 0;
        }
      }
    };

    const onContextMenu = (e) => { if (isLocked) e.preventDefault(); };

    const onKeyDown = (e) => {
      if (!isLocked) return;
      keys[e.code] = true;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();

      if ((e.code === "KeyE" || e.code === "KeyV") && !e.repeat) {
        performKnifeSlash();
      }

      if (e.code === "KeyR" && !e.repeat && isCharging) {
        isCharging = false;
        currentCharge = 0;
        hudChargeWrap.classList.remove("show");
      }

      if (e.code === "KeyY" && !e.repeat) {
        paintColorIdx = (paintColorIdx + 1) % PAINT_COLORS.length;
        updatePaintHud();
        showToast(`🎨 Couleur bombe : ${PAINT_COLORS[paintColorIdx].name}`, PAINT_COLORS[paintColorIdx].hex);
      }

      if (e.code === "KeyC" && !e.repeat && myAlive) {
        isCrouching = !isCrouching;
        updateHpHud();
      }
    };

    const onKeyUp = (e) => {
      keys[e.code] = false;
      if (e.code === "KeyT") lastPaintPos = null;
    };

    const onResize = () => {
      if (!hostEl.clientWidth || !hostEl.clientHeight) return;
      camera.aspect = hostEl.clientWidth / hostEl.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    };

    // Déclenche un compte à rebours 3, 2, 1 synchronisé avant de relancer la manche
    const triggerQuickRematch = () => {
      if (!ctx.isHost() || rematchAt > 0) return;
      ctx.updateData("", {
        rematchAt: serverNow() + 3100,
        rematchCfg: { mode, targetScore }
      });
    };
    const triggerGoSetup = () => {
      if (!ctx.isHost()) return;
      ctx.updateData("", { phase: "setup", rematchAt: 0 });
    };

    playBtn.addEventListener("click", requestLock);
    ovRematchBtn.addEventListener("click", triggerQuickRematch);
    ovSetupBtn.addEventListener("click", triggerGoSetup);
    toolbarRematchBtn.addEventListener("click", triggerQuickRematch);
    toolbarSetupBtn.addEventListener("click", triggerGoSetup);
    root.querySelector("#fps-fullscreen")?.addEventListener("click", toggleFullscreen);

    renderer.domElement.addEventListener("click", () => { if (!isLocked && !matchEnded) requestLock(); });
    sensSlider.addEventListener("input", () => {
      sensitivity = parseFloat(sensSlider.value) || 1.3;
      localStorage.setItem("dplus_fps_sens", String(sensitivity));
    });

    document.addEventListener("pointerlockchange", onPointerLockChange);
    document.addEventListener("fullscreenchange", onResize);
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("mouseup", onMouseUp);
    document.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", onResize);

    // --- BOUCLE 60 FPS ---
    let rafId = null;
    let prevTime = performance.now();

    function animate(now) {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const nowDate = serverNow();

      // Gestion du compte à rebours 3, 2, 1... avant relance
      if (rematchAt > 0) {
        const remMs = rematchAt - serverNow();
        const sec = Math.max(0, Math.ceil(remMs / 1000));
        rematchCdEl.classList.remove("hidden");
        const label = sec > 0 ? String(sec) : "GO!";
        if (lastCdShown !== label) {
          lastCdShown = label;
          rematchCdNum.textContent = label;
          rematchCdNum.style.animation = "none";
          void rematchCdNum.offsetWidth;
          rematchCdNum.style.animation = "";
          fx.countdownBeep(sec === 0);
        }
        if (remMs <= 0 && ctx.isHost() && !rematchFired) {
          rematchFired = true;
          startMatch(rematchCfg || { mode, targetScore });
          return;
        }
      }

      if (amInRoster && !myAlive && respawnAt > 0 && now >= respawnAt) {
        const list = (mode === "team" && myTeam) ? SPAWN_POINTS_TEAM[myTeam] : SPAWN_POINTS_FFA;
        const sp = list[Math.floor(Math.random() * list.length)];
        pos.set(sp.x, sp.y, sp.z);
        vy = 0; yaw = sp.yaw; pitch = 0;
        myHp = 100; myShield = 0; myAlive = true; isCrouching = false; respawnAt = 0;
        updateHpHud();
        syncMyState(true);
      }

      if (myAlive && isLocked && !matchEnded && isLeftDown && opAmmo > 0) {
        fireArrow(1, true);
      }

      const hasSpeedBoost = now < speedBoostUntil;
      const hasDmgBoost = now < dmgBoostUntil;
      updateBuffsHud(now);

      const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
      const strafe = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      const fxVec = -Math.sin(yaw);
      const fzVec = -Math.cos(yaw);
      const rxVec = Math.cos(yaw);
      const rzVec = -Math.sin(yaw);
      let mx = fxVec * fwd + rxVec * strafe;
      let mz = fzVec * fwd + rzVec * strafe;
      const mLen = Math.hypot(mx, mz);
      if (mLen > 0) { mx /= mLen; mz /= mLen; }

      if (myAlive) {
        const speedMult = hasSpeedBoost ? 1.45 : 1.0;
        const baseSpeed = (isCrouching ? 4.2 : ((isCharging || isAiming) ? 4.6 : ((keys.ShiftLeft || keys.ShiftRight) ? 10.2 : 7.6))) * speedMult;
        if (keys.Space && onGround) {
          vy = 9.2; onGround = false; isCrouching = false; updateHpHud();
        }
        moveWithCollisions(mx * baseSpeed * dt, mz * baseSpeed * dt, dt);

        if (now - lastJumpPadTime > 420) {
          for (const pad of jumpPads) {
            if (Math.hypot(pos.x - pad.x, pos.z - pad.z) <= pad.radius && Math.abs(pos.y - pad.y) <= 0.85) {
              vy = pad.power; onGround = false; lastJumpPadTime = now;
              fx.jumpPad(pad.isSuper);
              break;
            }
          }
        }

        const targetEye = isCrouching ? EYE_CROUCH : EYE_STAND;
        currentEyeHeight += (targetEye - currentEyeHeight) * Math.min(1, dt * 14);
        camera.position.set(pos.x, pos.y + currentEyeHeight, pos.z);
        camera.rotation.y = yaw;
        camera.rotation.x = pitch;

        if (keys.KeyT) trySprayContinuous(now);
      } else {
        camera.position.set(pos.x, pos.y + 3.2, pos.z);
        camera.rotation.y = yaw;
        camera.rotation.x = Math.min(-0.2, pitch);
      }

      const opAvailable = !opWeaponState.holderId && nowDate >= (opWeaponState.respawnAt || 0);
      opPedestal.userData.weapon.visible = opAvailable;
      opPedestal.userData.beam.visible = opAvailable;
      opPedestal.userData.label.visible = opAvailable;
      opPedestal.userData.ring.material.color.setHex(opAvailable ? 0xfacc15 : 0x475569);
      if (opAvailable) {
        opPedestal.userData.weapon.rotation.y += dt * 2.4;
        opPedestal.userData.weapon.position.y = 1.45 + Math.sin(now * 0.005) * 0.18;
        if (myAlive && !matchEnded && opAmmo <= 0 && now > localOpLockUntil) {
          if (Math.hypot(pos.x, pos.z) <= 1.75 && pos.y <= 1.6) {
            claimOpWeapon(now);
          }
        }
      }

      for (const [id, pk] of pickupStates.entries()) {
        const mesh = pickupMeshes.get(id);
        if (!mesh) continue;
        const avail = isPickupAvailable(pk, nowDate);
        mesh.visible = avail;
        if (!avail) continue;
        mesh.userData.core.rotation.y += dt * 2.1;
        mesh.userData.core.position.y = mesh.userData.baseY + Math.sin(now * 0.004 + pk.x) * 0.16;

        if (myAlive && !matchEnded && (localPickupLock.get(id) || 0) < now) {
          const distXZ = Math.hypot(pos.x - pk.x, pos.z - pk.z);
          const distY = Math.abs((pos.y + 0.9) - (pk.y + 0.95));
          if (distXZ <= 1.45 && distY <= 1.55) collectPickup(pk, now);
        }
      }

      if (mode === "pve") {
        if (ctx.isHost() && !matchEnded) {
          const updates = {};
          let needSync = (now - lastMobSync > 300);

          for (const [mid, m] of localMobSim.entries()) {
            if (!m.alive) {
              if (m.respawnAt > 0 && nowDate >= m.respawnAt) {
                const fresh = makeRandomMob(mid);
                localMobSim.set(mid, fresh);
                updates[mid] = fresh;
                needSync = true;
              }
              continue;
            }
            const meta = MOB_TYPES[m.type] || MOB_TYPES.duck;
            m.x += m.vx * dt;
            m.z += m.vz * dt;
            if (Math.abs(m.x) > 44) { m.x = Math.sign(m.x) * 44; m.vx = -m.vx; }
            if (Math.abs(m.z) > 44) { m.z = Math.sign(m.z) * 44; m.vz = -m.vz; }
            if (Math.random() < dt * 0.7) {
              const ang = Math.atan2(m.vz, m.vx) + (Math.random() - 0.5) * 1.4;
              m.vx = Math.cos(ang) * meta.speed;
              m.vz = Math.sin(ang) * meta.speed;
            }
            if (meta.fly) {
              m.y = 6.5 + Math.sin(now * 0.002 + mid.length * 1.7) * 2.8;
            } else {
              if (Math.hypot(m.x, m.z) < 6.5) {
                const pushAng = Math.atan2(m.z, m.x);
                m.vx = Math.cos(pushAng) * meta.speed;
                m.vz = Math.sin(pushAng) * meta.speed;
              }
            }
            m.yaw = Math.atan2(-m.vx, -m.vz);
            if (needSync) {
              updates[mid] = {
                ...m,
                x: Math.round(m.x * 100) / 100,
                y: Math.round(m.y * 100) / 100,
                z: Math.round(m.z * 100) / 100,
                yaw: Math.round(m.yaw * 100) / 100
              };
            }
          }
          if (needSync && Object.keys(updates).length > 0) {
            lastMobSync = now;
            ctx.updateData("mobs", updates);
          }
        }

        for (const mMesh of mobMeshes.values()) {
          if (!mMesh.visible) continue;
          mMesh.position.lerp(mMesh.userData.targetPos, Math.min(1, dt * 8));
          let diff = mMesh.userData.targetYaw - mMesh.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          mMesh.rotation.y += diff * Math.min(1, dt * 8);

          mMesh.userData.phase += dt * 11;
          if (mMesh.userData.wingL && mMesh.userData.wingR) {
            const flap = Math.sin(mMesh.userData.phase) * 0.65;
            mMesh.userData.wingL.rotation.z = flap;
            mMesh.userData.wingR.rotation.z = -flap;
          } else {
            mMesh.position.y = Math.max(0, mMesh.userData.targetPos.y + Math.abs(Math.sin(mMesh.userData.phase * 0.6)) * 0.35);
          }
        }
      }

      if (knifeAnimProgress > 0) knifeAnimProgress = Math.max(0, knifeAnimProgress - dt * 4.2);
      if (opRecoil > 0) opRecoil = Math.max(0, opRecoil - dt * 6);

      if (isCharging && myAlive && opAmmo <= 0) {
        currentCharge = Math.min(1, (now - chargeStart) / 850);
        hudChargeWrap.classList.add("show");
        hudChargeFill.style.width = `${Math.round(currentCharge * 100)}%`;
      } else {
        currentCharge = 0;
        hudChargeWrap.classList.remove("show");
      }

      const aimingActive = myAlive && isAiming;
      aimVignette.classList.toggle("show", aimingActive);
      hudCrosshair.classList.toggle("aiming", aimingActive);

      let targetFov = 75;
      if (aimingActive) targetFov = 42 - currentCharge * 10;
      else if (myAlive && isCharging) targetFov = 75 - currentCharge * 13;
      else if (myAlive && hasSpeedBoost && mLen > 0) targetFov = 82;
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 13);
      camera.updateProjectionMatrix();

      const spread = aimingActive ? Math.round(5 - currentCharge * 3) : Math.round(10 - currentCharge * 6);
      chTop.style.transform = `translate(-50%, ${-spread}px)`;
      chBot.style.transform = `translate(-50%, ${spread}px)`;
      chLeft.style.transform = `translate(${-spread}px, -50%)`;
      chRight.style.transform = `translate(${spread}px, -50%)`;

      const walkBob = (myAlive && onGround && mLen > 0 && !aimingActive) ? Math.sin(now * 0.012) * 0.014 : 0;
      fpWeapons.userData.update(currentCharge, aimingActive, hasDmgBoost, opAmmo > 0, opRecoil, knifeAnimProgress, walkBob);

      for (const rMesh of remoteMeshes.values()) {
        if (!rMesh.visible) continue;
        const dist = rMesh.position.distanceTo(rMesh.userData.targetPos);
        rMesh.position.lerp(rMesh.userData.targetPos, Math.min(1, dt * 14));
        let diff = rMesh.userData.targetYaw - rMesh.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rMesh.rotation.y += diff * Math.min(1, dt * 14);
        const targetScaleY = rMesh.userData.crouching ? 0.72 : 1.0;
        rMesh.scale.y += (targetScaleY - rMesh.scale.y) * Math.min(1, dt * 14);
        if (dist > 0.04) {
          rMesh.userData.walkPhase += dt * 12;
          const swing = Math.sin(rMesh.userData.walkPhase) * 0.45;
          rMesh.userData.legL.rotation.x = swing;
          rMesh.userData.legR.rotation.x = -swing;
        } else {
          rMesh.userData.legL.rotation.x *= 0.85;
          rMesh.userData.legR.rotation.x *= 0.85;
        }
      }

      for (let i = explosions.length - 1; i >= 0; i--) {
        const ex = explosions[i];
        const age = now - ex.bornAt;
        if (age >= ex.duration) {
          scene.remove(ex.mesh);
          ex.mesh.geometry.dispose();
          ex.mesh.material.dispose();
          explosions.splice(i, 1);
        } else {
          const t = age / ex.duration;
          const sc = 0.5 + t * 3.6;
          ex.mesh.scale.set(sc, sc, sc);
          ex.mesh.material.opacity = 0.85 * (1 - t);
        }
      }

      for (let i = impactRings.length - 1; i >= 0; i--) {
        const r = impactRings[i];
        const age = now - r.bornAt;
        if (age >= r.duration) {
          scene.remove(r.mesh);
          r.mesh.geometry.dispose();
          r.mesh.material.dispose();
          impactRings.splice(i, 1);
        } else {
          const t = age / r.duration;
          r.mesh.material.opacity = 1 - t;
          const sc = 1 + t * 0.45;
          r.mesh.scale.set(sc, sc, 1);
        }
      }

      for (let i = activeArrows.length - 1; i >= 0; i--) {
        const a = activeArrows[i];
        if (now - a.bornAt > 18000) {
          scene.remove(a.mesh);
          if (a.trailLine) { scene.remove(a.trailLine); a.trailLine.geometry.dispose(); a.trailLine.material.dispose(); }
          activeArrows.splice(i, 1);
          continue;
        }
        if (a.stuck) {
          if (a.trailLine) {
            const stuckAge = now - a.stuckAt;
            if (stuckAge > 1400) {
              scene.remove(a.trailLine); a.trailLine.geometry.dispose(); a.trailLine.material.dispose(); a.trailLine = null;
            } else {
              a.trailLine.material.opacity = 0.9 * (1 - stuckAge / 1400);
            }
          }
          continue;
        }

        const prevPos = a.pos.clone();
        a.vel.y -= (a.explosive ? ARROW_GRAVITY * 0.22 : ARROW_GRAVITY) * dt;
        a.pos.addScaledVector(a.vel, dt);

        if (a.trailLine) {
          a.trailPoints.push(a.pos.clone());
          if (a.trailPoints.length > 18) a.trailPoints.shift();
          a.trailLine.geometry.dispose();
          a.trailLine.geometry = new THREE.BufferGeometry().setFromPoints(a.trailPoints);
        }

        const seg = a.pos.clone().sub(prevPos);
        const segLen = seg.length();
        if (segLen < 0.0001) continue;
        const segDir = seg.clone().divideScalar(segLen);

        raycaster.set(prevPos, segDir);
        raycaster.far = segLen + 0.08;
        const wallHits = raycaster.intersectObjects(taggableMeshes, false);
        const wallHit = wallHits.length > 0 ? wallHits[0] : null;
        const maxCheckDist = wallHit ? wallHit.distance : segLen;

        let hitSomething = false;
        if (a.ownerId === ctx.myId) {
          if (mode !== "pve") {
            for (const [pid, rMesh] of remoteMeshes.entries()) {
              if (!rMesh.visible) continue;
              if (mode === "team" && myTeam && rMesh.userData.team === myTeam) continue;
              const rp = rMesh.position;
              const scaleY = rMesh.scale.y || 1;

              const headCenter = new THREE.Vector3(rp.x, rp.y + 1.62 * scaleY, rp.z);
              const tHead = Math.max(0, Math.min(maxCheckDist, headCenter.clone().sub(prevPos).dot(segDir)));
              const closestHead = prevPos.clone().addScaledVector(segDir, tHead);

              const bodyCenter = new THREE.Vector3(rp.x, rp.y + 0.9 * scaleY, rp.z);
              const tBody = Math.max(0, Math.min(maxCheckDist, bodyCenter.clone().sub(prevPos).dot(segDir)));
              const closestBody = prevPos.clone().addScaledVector(segDir, tBody);

              const isHead = closestHead.distanceTo(headCenter) <= 0.46;
              const isBody = !isHead &&
                Math.hypot(closestBody.x - rp.x, closestBody.z - rp.z) <= 0.58 &&
                closestBody.y >= rp.y && closestBody.y <= rp.y + 1.45 * scaleY;

              if (isHead || isBody) {
                const finalDmg = isHead ? Math.round(a.dmg * 1.65) : a.dmg;
                const hitPt = isHead ? closestHead : closestBody;
                triggerHitmarker(isHead || a.explosive);
                if (isHead) showToast(`🎯 HEADSHOT ! -${finalDmg}`, "#ef4444");
                else if (a.explosive) showToast(`💥 EXPLOSION DIRECTE ! -${finalDmg}`, "#facc15");

                const hitId = `h_${ctx.myId}_${serverNow()}_${Math.random().toString(36).slice(2, 6)}`;
                ctx.setData(`hits/${hitId}`, {
                  id: hitId, matchId: initialState.matchId, fromId: ctx.myId, fromName: ctx.myPseudo, toId: pid,
                  dmg: finalDmg, headshot: isHead, weapon: a.explosive ? "op" : "bow", ts: serverNow()
                });

                if (a.explosive) {
                  spawnExplosionVisual(hitPt);
                  applyExplosionSplash(hitPt, pid);
                }

                scene.remove(a.mesh);
                if (a.trailLine) { scene.remove(a.trailLine); a.trailLine.geometry.dispose(); a.trailLine.material.dispose(); }
                activeArrows.splice(i, 1);
                hitSomething = true;
                break;
              }
            }
            if (hitSomething) continue;
          } else {
            for (const [mid, mMesh] of mobMeshes.entries()) {
              if (!mMesh.visible) continue;
              const meta = MOB_TYPES[mMesh.userData.type] || MOB_TYPES.duck;
              const mCenter = mMesh.position.clone().add(new THREE.Vector3(0, 0.95, 0));
              const tProj = Math.max(0, Math.min(maxCheckDist, mCenter.clone().sub(prevPos).dot(segDir)));
              const closest = prevPos.clone().addScaledVector(segDir, tProj);
              if (closest.distanceTo(mCenter) <= meta.hitR) {
                triggerHitmarker(true);
                showToast(`${meta.icon} ${meta.name} touché ! -${a.dmg}`, meta.color);
                sendMobHit(mid, a.dmg, a.explosive ? "op" : "bow");
                if (a.explosive) {
                  spawnExplosionVisual(closest);
                  applyExplosionSplash(closest, mid);
                }
                scene.remove(a.mesh);
                if (a.trailLine) { scene.remove(a.trailLine); a.trailLine.geometry.dispose(); a.trailLine.material.dispose(); }
                activeArrows.splice(i, 1);
                hitSomething = true;
                break;
              }
            }
            if (hitSomething) continue;
          }

          for (const tz of targetZones) {
            const tc = new THREE.Vector3(tz.x, tz.y, tz.z);
            const tProj = Math.max(0, Math.min(maxCheckDist, tc.clone().sub(prevPos).dot(segDir)));
            const closest = prevPos.clone().addScaledVector(segDir, tProj);
            const dCenter = closest.distanceTo(tc);
            if (dCenter <= tz.r) {
              const bullseye = dCenter <= 0.34;
              const distM = Math.round(a.originPos.distanceTo(closest));
              triggerHitmarker(bullseye);
              showToast(bullseye ? `🎯 PLEIN MILLE ! (${distM}m)` : `🏹 Cible touchée ! (${distM}m)`, bullseye ? "#facc15" : "#22c55e");
              a.stuck = true; a.stuckAt = now;
              a.mesh.position.copy(closest);
              a.mesh.lookAt(closest.clone().add(a.vel));
              spawnImpactRing(closest, segDir.clone().negate(), bullseye ? "#facc15" : "#22c55e", true);
              hitSomething = true;
              break;
            }
          }
          if (hitSomething) continue;
        }

        if (wallHit || a.pos.y <= 0.04) {
          const isGlass = Boolean(wallHit?.object?.userData?.isGlass);
          const impactPoint = wallHit ? wallHit.point : new THREE.Vector3(a.pos.x, 0.04, a.pos.z);
          const impactNormal = wallHit
            ? wallHit.face.normal.clone().transformDirection(wallHit.object.matrixWorld)
            : new THREE.Vector3(0, 1, 0);

          if (a.explosive) {
            spawnExplosionVisual(impactPoint);
            if (a.ownerId === ctx.myId) applyExplosionSplash(impactPoint);
            scene.remove(a.mesh);
            if (a.trailLine) { scene.remove(a.trailLine); a.trailLine.geometry.dispose(); a.trailLine.material.dispose(); }
            activeArrows.splice(i, 1);
            continue;
          }

          a.stuck = true; a.stuckAt = now;
          a.mesh.position.copy(impactPoint);
          a.mesh.lookAt(impactPoint.clone().add(a.vel));
          spawnImpactRing(impactPoint, impactNormal, isGlass ? "#38bdf8" : a.color, isGlass);
          if (a.ownerId === ctx.myId) {
            if (isGlass) { fx.glassHit(); showToast("🪟 Bloqué par la vitre !", "#38bdf8"); }
            else fx.thud();
          }
          continue;
        }

        a.mesh.position.copy(a.pos);
        a.mesh.lookAt(a.pos.clone().add(a.vel));
      }

      syncMyState(false);
      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(animate);
    handleStateUpdate(initialState);

    engine = {
      onStateUpdate: handleStateUpdate,
      destroy() {
        cancelAnimationFrame(rafId);
        if (document.pointerLockElement === renderer.domElement) {
          try { document.exitPointerLock(); } catch {}
        }
        document.removeEventListener("pointerlockchange", onPointerLockChange);
        document.removeEventListener("fullscreenchange", onResize);
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mousedown", onMouseDown);
        document.removeEventListener("mouseup", onMouseUp);
        document.removeEventListener("contextmenu", onContextMenu);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("resize", onResize);
        clearTimeout(toastTimer);
        clearTimeout(hitmarkerTimer);
        clearTimeout(hurtTimer);
        paintDotGeo.dispose();
        paintDotTex.dispose();
        paintDotMats.forEach((m) => m.dispose());
        renderer.dispose();
        scene.clear();
      }
    };
  }

  function renderSetup() {
    destroyEngine();
    const isHost = ctx.isHost();
    const cfg = getLobbyConfig();
    const lobbyTeams = getLobbyTeams();
    const currentPlayers = Object.values(ctx.getPlayers());
    const nbPlayers = currentPlayers.length;

    const scoreOptions = cfg.mode === "pve"
      ? [15, 30, 50, 75, 100, 0]
      : [5, 10, 15, 20, 30, 0];

    const redMembers = currentPlayers.filter((p) => lobbyTeams[p.id] === "red");
    const blueMembers = currentPlayers.filter((p) => lobbyTeams[p.id] === "blue");
    const myTeamChoice = lobbyTeams[ctx.myId] || null;

    root.innerHTML = `
      <div class="card br-card">
        <div class="fps-toolbar">
          <div class="br-controls-help">
            <span class="br-key"><strong>ZQSD</strong> Bouger</span>
            <span class="br-key"><strong>Clic G / D</strong> Arc / Zoom</span>
            <span class="br-key"><strong>E / V</strong> Cut 🔪</span>
            <span class="br-key"><strong>⚡ Centre</strong> Arme Cheatée</span>
            <span class="br-key"><strong>T / Y</strong> Bombe</span>
          </div>
          <button type="button" id="setup-fullscreen" class="btn-ghost btn-mini">⛶ Plein écran</button>
        </div>

        <h3 style="color:#ffb703;">Mode de jeu (${nbPlayers} joueur${nbPlayers > 1 ? "s" : ""})</h3>

        <div class="br-mode-row">
          <button type="button" class="br-mode-btn ${cfg.mode === "ffa" ? "active" : ""}" data-mode="ffa" ${isHost ? "" : "disabled"}>
            <strong>🏹 Match à mort (FFA)</strong>
            <small>Chacun pour soi, loots, arme cheatée au centre et tableau des kills permanent.</small>
          </button>
          <button type="button" class="br-mode-btn ${cfg.mode === "team" ? "active" : ""}" data-mode="team" ${isHost ? "" : "disabled"}>
            <strong>⚔️ Par équipe (Rouge vs Bleu)</strong>
            <small>Choisis ton camp ci-dessous ! Zéro tir allié, la première équipe à l'objectif gagne.</small>
          </button>
          <button type="button" class="br-mode-btn ${cfg.mode === "pve" ? "active" : ""}" data-mode="pve" ${isHost ? "" : "disabled"}>
            <strong>🦆 Mode PvE (Canards & Pokémons)</strong>
            <small>Chasse coop en équipe : Canards, Pika-Choc, Cara-Plouf et Boss Draco-Canard !</small>
          </button>
        </div>

        <div>
          <label style="display:block; margin-bottom:7px;">🎯 Objectif de score pour gagner (${cfg.mode === "pve" ? "points équipe" : "kills"}) :</label>
          <div class="br-pills">
            ${scoreOptions.map((val) => `
              <button type="button" class="br-pill-btn ${cfg.targetScore === val ? "active" : ""}" data-score="${val}" ${isHost ? "" : "disabled"}>
                ${val === 0 ? "∞ Libre" : `${val} ${cfg.mode === "pve" ? "pts" : "kills"}`}
              </button>
            `).join("")}
          </div>
        </div>

        ${cfg.mode === "team" ? `
          <div>
            <label style="display:block; margin-bottom:8px;">⚔️ Choisis ton équipe :</label>
            <div class="teams-grid">
              <div class="team-box" style="--tc:#ef4444;">
                <div class="team-head">
                  <strong style="color:#ef4444;">🔴 Équipe Rouge (${redMembers.length})</strong>
                  <button type="button" id="join-red" class="btn-ghost btn-mini" style="border-color:#ef4444; ${myTeamChoice === "red" ? "background:#ef4444;color:#fff;" : ""}">
                    ${myTeamChoice === "red" ? "✓ Dans l'équipe" : "Rejoindre"}
                  </button>
                </div>
                <div class="team-members">
                  ${redMembers.length > 0
                    ? redMembers.map((p) => `<span class="team-member-chip" style="--tc:#ef4444;">${ctx.esc(p.name)}</span>`).join("")
                    : `<span style="font-size:0.78rem; color:#64748b;">Personne encore...</span>`}
                </div>
              </div>

              <div class="team-box" style="--tc:#3b82f6;">
                <div class="team-head">
                  <strong style="color:#3b82f6;">🔵 Équipe Bleue (${blueMembers.length})</strong>
                  <button type="button" id="join-blue" class="btn-ghost btn-mini" style="border-color:#3b82f6; ${myTeamChoice === "blue" ? "background:#3b82f6;color:#fff;" : ""}">
                    ${myTeamChoice === "blue" ? "✓ Dans l'équipe" : "Rejoindre"}
                  </button>
                </div>
                <div class="team-members">
                  ${blueMembers.length > 0
                    ? blueMembers.map((p) => `<span class="team-member-chip" style="--tc:#3b82f6;">${ctx.esc(p.name)}</span>`).join("")
                    : `<span style="font-size:0.78rem; color:#64748b;">Personne encore...</span>`}
                </div>
              </div>
            </div>
            <p class="hint" style="margin-top:6px;">Les joueurs sans équipe choisie seront répartis automatiquement au lancement.</p>
          </div>
        ` : ""}

        ${isHost ? `
          <button type="button" id="br-launch" class="btn-primary">
            🏹 LANCER LA PARTIE (${cfg.mode === "pve" ? "CHASSE PvE" : (cfg.mode === "team" ? "ROUGE VS BLEU" : "MATCH À MORT")}${cfg.targetScore > 0 ? ` — ${cfg.targetScore}` : ""})
          </button>
        ` : `
          <p class="hint" style="text-align:center; padding:8px 0;">En attente que l'hôte (👑) lance la partie...</p>
        `}
      </div>
    `;

    root.querySelector("#setup-fullscreen")?.addEventListener("click", toggleFullscreen);

    root.querySelector("#join-red")?.addEventListener("click", () => {
      ctx.setData(`lobbyTeams/${ctx.myId}`, "red");
    });
    root.querySelector("#join-blue")?.addEventListener("click", () => {
      ctx.setData(`lobbyTeams/${ctx.myId}`, "blue");
    });

    if (isHost) {
      root.querySelectorAll("[data-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const nextMode = btn.dataset.mode;
          const nextTarget = nextMode === "pve" ? 30 : 15;
          ctx.updateData("lobbyConfig", { mode: nextMode, targetScore: nextTarget });
        });
      });
      root.querySelectorAll("[data-score]").forEach((btn) => {
        btn.addEventListener("click", () => {
          ctx.updateData("lobbyConfig", { mode: cfg.mode, targetScore: Number(btn.dataset.score) });
        });
      });
      root.querySelector("#br-launch")?.addEventListener("click", () => startMatch(cfg));
    }
  }

  if (ctx.onPlayersChange) {
    ctx.onPlayersChange(() => {
      if (!latestState || !latestState.phase || latestState.phase === "setup") {
        renderSetup();
      } else if (engine) {
        engine.onStateUpdate(latestState);
      }
    });
  }

  ctx.listenData("", (data) => {
    latestState = data;
    if (!data || !data.phase || data.phase === "setup") {
      currentMatchId = null;
      renderSetup();
      return;
    }

    if (data.matchId !== currentMatchId || !engine) {
      currentMatchId = data.matchId;
      startFpsEngine(data);
    } else {
      engine.onStateUpdate(data);
    }
  });

  activeCleanup = () => {
    destroyEngine();
    if (document.fullscreenElement === fsShell) {
      try { document.exitFullscreen(); } catch {}
    }
  };
}

export function unmount() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
