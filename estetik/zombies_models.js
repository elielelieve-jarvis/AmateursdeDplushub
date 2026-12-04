import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

// --- ARSENAL : 33 ARMES (20 CLASSIQUES + 13 SPÉCIALES / MIRACLES) ---
export const WEAPONS = [
  // 20 CLASSIQUES
  { id: "m1911",       name: "M1911",                 cat: "Pistolet",  shape: "pistol",      dmg: 26,  rpm: 380,  mag: 8,   res: 64,  rel: 1.35, auto: false, spr: 0.015, pel: 1, zoom: 55, col: "#64748b", tr: "#fde68a", len: 0.34 },
  { id: "python",      name: "Colt Python",           cat: "Revolver",  shape: "revolver",    dmg: 95,  rpm: 170,  mag: 6,   res: 60,  rel: 1.9,  auto: false, spr: 0.01,  pel: 1, zoom: 48, col: "#cbd5e1", tr: "#fef08a", len: 0.42 },
  { id: "deagle",      name: "Desert Eagle",          cat: "Pistolet",  shape: "deagle",      dmg: 115, rpm: 220,  mag: 7,   res: 70,  rel: 1.65, auto: false, spr: 0.012, pel: 1, zoom: 50, col: "#e2e8f0", tr: "#facc15", len: 0.44 },
  { id: "beretta",     name: "Double Beretta",        cat: "Akimbo",    shape: "akimbo",      dmg: 34,  rpm: 720,  mag: 24,  res: 192, rel: 1.85, auto: true,  spr: 0.032, pel: 1, zoom: 58, col: "#475569", tr: "#fde68a", len: 0.36 },
  { id: "mp40",        name: "MP40",                  cat: "PM",        shape: "smg",         dmg: 38,  rpm: 560,  mag: 32,  res: 224, rel: 1.7,  auto: true,  spr: 0.024, pel: 1, zoom: 50, col: "#475569", tr: "#fde047", len: 0.56 },
  { id: "thompson",    name: "Thompson",              cat: "PM",        shape: "thompson",    dmg: 40,  rpm: 680,  mag: 40,  res: 240, rel: 1.9,  auto: true,  spr: 0.028, pel: 1, zoom: 50, col: "#78350f", tr: "#fde047", len: 0.58 },
  { id: "p90",         name: "P90",                   cat: "PM",        shape: "p90",         dmg: 33,  rpm: 860,  mag: 50,  res: 300, rel: 1.8,  auto: true,  spr: 0.026, pel: 1, zoom: 48, col: "#334155", tr: "#fef08a", len: 0.50 },
  { id: "ump45",       name: "UMP-45",                cat: "PM",        shape: "smg",         dmg: 48,  rpm: 520,  mag: 25,  res: 200, rel: 1.65, auto: true,  spr: 0.02,  pel: 1, zoom: 48, col: "#1e293b", tr: "#fde68a", len: 0.54 },
  { id: "ak47",        name: "AK-47",                 cat: "Assaut",    shape: "ak47",        dmg: 58,  rpm: 560,  mag: 30,  res: 240, rel: 1.95, auto: true,  spr: 0.022, pel: 1, zoom: 44, col: "#92400e", tr: "#facc15", len: 0.70 },
  { id: "m4a1",        name: "M4A1",                  cat: "Assaut",    shape: "rifle",       dmg: 48,  rpm: 720,  mag: 30,  res: 270, rel: 1.75, auto: true,  spr: 0.016, pel: 1, zoom: 42, col: "#334155", tr: "#fef08a", len: 0.68 },
  { id: "famas",       name: "FAMAS",                 cat: "Assaut",    shape: "famas",       dmg: 44,  rpm: 880,  mag: 30,  res: 270, rel: 1.85, auto: true,  spr: 0.02,  pel: 1, zoom: 44, col: "#1e293b", tr: "#fde047", len: 0.62 },
  { id: "scarh",       name: "SCAR-H",                cat: "Assaut",    shape: "rifle",       dmg: 74,  rpm: 480,  mag: 24,  res: 192, rel: 2.0,  auto: true,  spr: 0.015, pel: 1, zoom: 42, col: "#b45309", tr: "#facc15", len: 0.72 },
  { id: "olympia",     name: "Olympia",               cat: "Pompe",     shape: "doublebarrel",dmg: 38,  rpm: 200,  mag: 2,   res: 48,  rel: 1.55, auto: false, spr: 0.075, pel: 8, zoom: 56, col: "#7c2d12", tr: "#fb923c", len: 0.74 },
  { id: "spas12",      name: "SPAS-12",               cat: "Pompe",     shape: "shotgun",     dmg: 34,  rpm: 145,  mag: 8,   res: 64,  rel: 2.2,  auto: false, spr: 0.068, pel: 8, zoom: 54, col: "#1f2937", tr: "#fb923c", len: 0.72 },
  { id: "aa12",        name: "AA-12 Auto",            cat: "Pompe",     shape: "aa12",        dmg: 26,  rpm: 310,  mag: 16,  res: 96,  rel: 2.4,  auto: true,  spr: 0.085, pel: 6, zoom: 56, col: "#374151", tr: "#fdba74", len: 0.70 },
  { id: "rpk",         name: "RPK",                   cat: "Mitraill.", shape: "lmg",         dmg: 56,  rpm: 620,  mag: 65,  res: 325, rel: 2.8,  auto: true,  spr: 0.025, pel: 1, zoom: 46, col: "#78350f", tr: "#facc15", len: 0.84 },
  { id: "mg42",        name: "MG42",                  cat: "Mitraill.", shape: "lmg",         dmg: 44,  rpm: 1050, mag: 100, res: 400, rel: 3.1,  auto: true,  spr: 0.036, pel: 1, zoom: 48, col: "#334155", tr: "#fbbf24", len: 0.88 },
  { id: "kar98k",      name: "Kar98k",                cat: "Sniper",    shape: "sniper",      dmg: 210, rpm: 85,   mag: 5,   res: 55,  rel: 2.0,  auto: false, spr: 0.002, pel: 1, zoom: 26, col: "#92400e", tr: "#ffffff", len: 0.90, pierce: 3 },
  { id: "barrett",     name: "Barrett .50",           cat: "Sniper",    shape: "barrett",     dmg: 340, rpm: 110,  mag: 6,   res: 48,  rel: 2.6,  auto: false, spr: 0.002, pel: 1, zoom: 22, col: "#1e293b", tr: "#fef08a", len: 0.98, pierce: 5 },
  { id: "rpg7",        name: "RPG-7",                 cat: "Lanceur",   shape: "rpg",         dmg: 280, rpm: 65,   mag: 1,   res: 20,  rel: 2.2,  auto: false, spr: 0.01,  pel: 1, zoom: 46, col: "#3f6212", tr: "#f97316", len: 0.92, splash: 5.2 },

  // 13 SPÉCIALES & MIRACLES
  { id: "raygun",      name: "Ray Gun",               cat: "Miracle",   shape: "raygun",      dmg: 220, rpm: 230,  mag: 20,  res: 140, rel: 1.9,  auto: true,  spr: 0.01,  pel: 1, zoom: 50, col: "#dc2626", tr: "#4ade80", len: 0.44, splash: 3.0, special: "ray" },
  { id: "raygun2",     name: "Ray Gun Mk II",         cat: "Miracle",   shape: "raygun2",     dmg: 140, rpm: 520,  mag: 24,  res: 168, rel: 1.8,  auto: true,  spr: 0.006, pel: 1, zoom: 42, col: "#111827", tr: "#22d3ee", len: 0.56, pierce: 4, special: "ray" },
  { id: "wunderwaffe", name: "Wunderwaffe DG-2",      cat: "Miracle",   shape: "wunderwaffe", dmg: 240, rpm: 95,   mag: 3,   res: 24,  rel: 2.4,  auto: false, spr: 0.008, pel: 1, zoom: 45, col: "#0284c7", tr: "#38bdf8", len: 0.80, special: "chain" },
  { id: "zeus",        name: "Canon Zeus",            cat: "Miracle",   shape: "zeus",        dmg: 340, rpm: 75,   mag: 2,   res: 18,  rel: 2.3,  auto: false, spr: 0.04,  pel: 1, zoom: 55, col: "#64748b", tr: "#e0f2fe", len: 0.86, splash: 6.2, special: "zeus" },
  { id: "cryo",        name: "Cryo-Blaster",          cat: "Spécial",   shape: "cryo",        dmg: 68,  rpm: 460,  mag: 36,  res: 216, rel: 1.9,  auto: true,  spr: 0.02,  pel: 1, zoom: 46, col: "#06b6d4", tr: "#a5f3fc", len: 0.66, splash: 2.4, special: "freeze" },
  { id: "flamethrower",name: "Lance-Flammes M2",      cat: "Spécial",   shape: "flamethrower",dmg: 32,  rpm: 900,  mag: 80,  res: 320, rel: 2.4,  auto: true,  spr: 0.09,  pel: 2, zoom: 58, col: "#ea580c", tr: "#fb923c", len: 0.78, range: 11, splash: 2.2, special: "flame" },
  { id: "deathmachine",name: "Machine de Mort",       cat: "Miracle",   shape: "minigun",     dmg: 52,  rpm: 1200, mag: 200, res: 400, rel: 3.4,  auto: true,  spr: 0.038, pel: 1, zoom: 52, col: "#18181b", tr: "#facc15", len: 0.94 },
  { id: "crossbow",    name: "Arbalète Explosive D+", cat: "Spécial",   shape: "crossbow",    dmg: 260, rpm: 105,  mag: 3,   res: 30,  rel: 1.9,  auto: false, spr: 0.005, pel: 1, zoom: 34, col: "#fb5607", tr: "#facc15", len: 0.72, splash: 4.6 },
  { id: "railgun",     name: "Railgun TRON",          cat: "Miracle",   shape: "railgun",     dmg: 420, rpm: 75,   mag: 4,   res: 32,  rel: 2.3,  auto: false, spr: 0.001, pel: 1, zoom: 28, col: "#7c3aed", tr: "#c084fc", len: 0.92, pierce: 8, special: "ray" },
  { id: "fecal",       name: "Bazooka Fécal 3000",    cat: "Brainrot",  shape: "fecal",       dmg: 195, rpm: 115,  mag: 5,   res: 40,  rel: 2.1,  auto: false, spr: 0.02,  pel: 1, zoom: 48, col: "#78350f", tr: "#84cc16", len: 0.82, splash: 5.5, special: "toxic" },
  { id: "banana",      name: "Pistolet Banane",       cat: "Brainrot",  shape: "banana",      dmg: 105, rpm: 360,  mag: 16,  res: 144, rel: 1.4,  auto: true,  spr: 0.015, pel: 1, zoom: 50, col: "#facc15", tr: "#fef08a", len: 0.42, special: "freeze" },
  { id: "trailpole",   name: "Canon Bâtons de Trail", cat: "AD+",       shape: "trailpole",   dmg: 165, rpm: 240,  mag: 12,  res: 108, rel: 1.6,  auto: false, spr: 0.008, pel: 1, zoom: 40, col: "#00d4ff", tr: "#00d4ff", len: 0.82, pierce: 4, speedBonus: 1.2 },
  { id: "blackhole",   name: "Trou Noir de l'Ohio",   cat: "Miracle",   shape: "blackhole",   dmg: 320, rpm: 55,   mag: 2,   res: 14,  rel: 2.6,  auto: false, spr: 0.01,  pel: 1, zoom: 46, col: "#090b14", tr: "#a855f7", len: 0.78, splash: 8.5, special: "vortex" }
];

export const WEAPON_BY_ID = Object.fromEntries(WEAPONS.map((w) => [w.id, w]));

// =========================================================
// 1. GÉOMÉTRIES PARTAGÉES POUR ZOMBIES ARTICULÉS (60 FPS)
// =========================================================
const ZG = {
  pelvis:   new THREE.BoxGeometry(0.46, 0.2, 0.26),
  torso:    new THREE.BoxGeometry(0.54, 0.56, 0.30),
  rib:      new THREE.BoxGeometry(0.36, 0.05, 0.32),
  neck:     new THREE.CylinderGeometry(0.09, 0.11, 0.14, 6),
  head:     new THREE.BoxGeometry(0.38, 0.34, 0.36),
  jaw:      new THREE.BoxGeometry(0.30, 0.12, 0.28),
  eye:      new THREE.BoxGeometry(0.085, 0.06, 0.05),
  upperArm: new THREE.BoxGeometry(0.15, 0.36, 0.15),
  foreArm:  new THREE.BoxGeometry(0.13, 0.34, 0.13),
  hand:     new THREE.BoxGeometry(0.12, 0.13, 0.10),
  thigh:    new THREE.BoxGeometry(0.19, 0.40, 0.19),
  shin:     new THREE.BoxGeometry(0.16, 0.38, 0.16),
  boot:     new THREE.BoxGeometry(0.18, 0.11, 0.28),
  horn:     new THREE.ConeGeometry(0.08, 0.34, 5),
  helmet:   new THREE.BoxGeometry(0.44, 0.18, 0.42),
  backpack: new THREE.BoxGeometry(0.38, 0.42, 0.18)
};

function createLabelSprite(text, borderCol, bg = "rgba(35,8,8,0.92)") {
  const c = document.createElement("canvas");
  c.width = 300; c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(8, 8, 284, 48, 12); g.fill();
  g.strokeStyle = borderCol; g.lineWidth = 4; g.stroke();
  g.fillStyle = "#ffffff"; g.font = "900 20px 'Segoe UI', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 150, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(2.4, 0.52, 1);
  return sp;
}

const ZOMBIE_PALETTES = {
  bunker: [
    { skin: 0x5d7a42, shirt: 0x3f4739, pants: 0x262b24, eye: 0xef4444, hat: "helmet" },
    { skin: 0x6b7c59, shirt: 0x4b5563, pants: 0x1f2937, eye: 0xf97316, hat: null }
  ],
  nore: [
    { skin: 0x7c9cb0, shirt: 0x991b1b, pants: 0x1e293b, eye: 0x38bdf8, hat: "beanie" },
    { skin: 0x6d8b89, shirt: 0x1e3a5f, pants: 0x111827, eye: 0x60a5fa, hat: null }
  ],
  labo: [
    { skin: 0x65a30d, shirt: 0xd97706, pants: 0x78350f, eye: 0xa3e635, hat: "hazmat" },
    { skin: 0x84a98c, shirt: 0xe2e8f0, pants: 0x334155, eye: 0x22c55e, hat: null }
  ]
};

export function createArticulatedZombie({ isBoss = false, mapId = "bunker", variant = 0 } = {}) {
  const root = new THREE.Group();
  const sc = isBoss ? 1.46 : 1.0;

  const list = ZOMBIE_PALETTES[mapId] || ZOMBIE_PALETTES.bunker;
  const pal = isBoss
    ? { skin: 0x7f1d1d, shirt: 0x18181b, pants: 0x09090b, eye: 0xfacc15, hat: "boss" }
    : list[Math.abs(variant) % list.length];

  const skinMat = new THREE.MeshLambertMaterial({ color: pal.skin });
  const shirtMat = new THREE.MeshLambertMaterial({ color: pal.shirt });
  const pantsMat = new THREE.MeshLambertMaterial({ color: pal.pants });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const boneMat = new THREE.MeshLambertMaterial({ color: 0xd6d3d1 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: pal.eye });

  // Buste + hanches (corps principal qui bascule/oscille)
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.86, 0);
  root.add(bodyPivot);

  const pelvis = new THREE.Mesh(ZG.pelvis, pantsMat);
  pelvis.position.set(0, 0, 0);
  bodyPivot.add(pelvis);

  const torso = new THREE.Mesh(ZG.torso, shirtMat);
  torso.position.set(0, 0.38, -0.03);
  torso.rotation.x = 0.14; // posture légèrement voûtée de zombie
  bodyPivot.add(torso);

  // Côtes apparentes / tache sanglante
  const rib1 = new THREE.Mesh(ZG.rib, boneMat);
  rib1.position.set(0, 0.42, -0.05);
  const rib2 = new THREE.Mesh(ZG.rib, boneMat);
  rib2.position.set(0, 0.30, -0.05);
  bodyPivot.add(rib1, rib2);

  if (pal.hat === "hazmat") {
    const tank = new THREE.Mesh(ZG.backpack, new THREE.MeshLambertMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.3 }));
    tank.position.set(0, 0.4, 0.22);
    bodyPivot.add(tank);
  }

  // Tête articulée + mâchoire
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.72, -0.08);
  bodyPivot.add(headPivot);

  const neck = new THREE.Mesh(ZG.neck, skinMat);
  neck.position.set(0, 0.04, 0);
  const head = new THREE.Mesh(ZG.head, skinMat);
  head.position.set(0, 0.24, 0);
  const jaw = new THREE.Mesh(ZG.jaw, skinMat);
  jaw.position.set(0, 0.06, -0.05);
  const eyeL = new THREE.Mesh(ZG.eye, eyeMat);
  eyeL.position.set(-0.095, 0.27, -0.18);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.095;
  headPivot.add(neck, head, jaw, eyeL, eyeR);

  if (pal.hat === "helmet") {
    const h = new THREE.Mesh(ZG.helmet, new THREE.MeshLambertMaterial({ color: 0x365314 }));
    h.position.set(0, 0.41, 0);
    headPivot.add(h);
  } else if (pal.hat === "beanie") {
    const h = new THREE.Mesh(ZG.helmet, new THREE.MeshLambertMaterial({ color: 0x0284c7 }));
    h.position.set(0, 0.41, 0);
    headPivot.add(h);
  } else if (pal.hat === "boss") {
    const hornMat = new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.4 });
    const hL = new THREE.Mesh(ZG.horn, hornMat);
    hL.position.set(-0.18, 0.48, 0); hL.rotation.z = 0.45;
    const hR = new THREE.Mesh(ZG.horn, hornMat);
    hR.position.set(0.18, 0.48, 0); hR.rotation.z = -0.45;
    headPivot.add(hL, hR);
  }

  // Bras gauche & droit articulés (épaule -> bras -> coude -> avant-bras -> main)
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.35, 0.58, -0.04);
    const upper = new THREE.Mesh(ZG.upperArm, shirtMat);
    upper.position.set(0, -0.16, 0);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.34, 0);
    const fore = new THREE.Mesh(ZG.foreArm, skinMat);
    fore.position.set(0, -0.15, 0);
    const hand = new THREE.Mesh(ZG.hand, skinMat);
    hand.position.set(0, -0.34, 0);
    elbow.add(fore, hand);
    shoulder.add(upper, elbow);
    bodyPivot.add(shoulder);
    return { shoulder, elbow };
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Jambes gauche & droite articulées (hanche -> cuisse -> genou -> tibia -> botte)
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.14, 0.80, 0);
    const thigh = new THREE.Mesh(ZG.thigh, pantsMat);
    thigh.position.set(0, -0.18, 0);
    const knee = new THREE.Group();
    knee.position.set(0, -0.38, 0);
    const shin = new THREE.Mesh(ZG.shin, pantsMat);
    shin.position.set(0, -0.17, 0);
    const boot = new THREE.Mesh(ZG.boot, darkMat);
    boot.position.set(0, -0.38, -0.05);
    knee.add(shin, boot);
    hip.add(thigh, knee);
    root.add(hip);
    return { hip, knee };
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  if (isBoss) {
    const tag = createLabelSprite("👹 BOSS ZOMBIE", "#ef4444");
    tag.position.y = 2.25;
    root.add(tag);
  }

  root.scale.set(sc, sc, sc);
  root.userData = {
    bodyPivot, headPivot, jaw, armL, armR, legL, legR,
    skinMat, baseSkinColor: pal.skin,
    isBoss,
    targetPos: new THREE.Vector3(),
    targetYaw: 0,
    phase: Math.random() * 6.28,
    state: "walk",
    frozen: false
  };
  return root;
}

// Animation procédurale 100% locale (marche, arrachage de barricade, escalade)
export function animateZombieMesh(mesh, dt) {
  const u = mesh.userData;
  if (!u || !u.armL) return;

  // Teinte givrée si touché par Cryo / Banane
  if (u.skinMat) {
    const wantHex = u.frozen ? 0x38bdf8 : u.baseSkinColor;
    if (u.skinMat.color.getHex() !== wantHex) {
      u.skinMat.color.setHex(wantHex);
    }
  }

  const speedMult = u.frozen ? 0.32 : 1.0;
  u.phase += dt * (u.state === "rip" ? 13 : (u.state === "climb" ? 10 : 9.5)) * speedMult;
  const p = u.phase;

  if (u.state === "rip") {
    // Arrache les planches de la barricade à coups de bras alternés !
    u.legL.hip.rotation.x = 0.12;
    u.legR.hip.rotation.x = -0.12;
    u.legL.knee.rotation.x = 0.15;
    u.legR.knee.rotation.x = 0.15;
    u.bodyPivot.rotation.x = 0.22 + Math.sin(p * 2) * 0.1;
    u.bodyPivot.rotation.z = Math.sin(p) * 0.12;
    u.armL.shoulder.rotation.x = 1.55 + Math.sin(p) * 0.85;
    u.armR.shoulder.rotation.x = 1.55 - Math.sin(p) * 0.85;
    u.armL.elbow.rotation.x = 0.55;
    u.armR.elbow.rotation.x = 0.55;
    u.headPivot.rotation.x = -0.15;
    u.jaw.position.y = 0.04 + Math.abs(Math.sin(p)) * 0.04;
  } else if (u.state === "climb") {
    // Enjambe la barricade ouverte
    u.bodyPivot.rotation.x = 0.45;
    u.bodyPivot.rotation.z = Math.sin(p) * 0.16;
    u.armL.shoulder.rotation.x = 1.9 + Math.sin(p) * 0.4;
    u.armR.shoulder.rotation.x = 1.9 - Math.sin(p) * 0.4;
    u.armL.elbow.rotation.x = 0.65;
    u.armR.elbow.rotation.x = 0.65;
    u.legL.hip.rotation.x = 0.9 + Math.sin(p) * 0.5;
    u.legR.hip.rotation.x = 0.9 - Math.sin(p) * 0.5;
    u.legL.knee.rotation.x = -1.0;
    u.legR.knee.rotation.x = -1.0;
  } else {
    // Démarche de zombie boitillante + bras tendus vers l'avant
    const s = Math.sin(p);
    u.legL.hip.rotation.x = s * 0.65;
    u.legR.hip.rotation.x = -s * 0.65;
    u.legL.knee.rotation.x = Math.min(0, -Math.cos(p) * 0.55 - 0.15);
    u.legR.knee.rotation.x = Math.min(0, Math.cos(p) * 0.55 - 0.15);

    u.bodyPivot.position.y = 0.86 + Math.abs(s) * 0.05;
    u.bodyPivot.rotation.x = 0.12;
    u.bodyPivot.rotation.z = s * 0.09;

    u.armL.shoulder.rotation.x = 1.38 + Math.sin(p + 0.5) * 0.18;
    u.armR.shoulder.rotation.x = 1.38 - Math.sin(p + 0.5) * 0.18;
    u.armL.elbow.rotation.x = 0.35;
    u.armR.elbow.rotation.x = 0.35;

    u.headPivot.rotation.z = Math.sin(p * 0.5) * 0.16;
    u.headPivot.rotation.x = -0.06;
    u.jaw.position.y = 0.06 - Math.abs(s) * 0.025;
  }
}

// =========================================================
// 2. MODÈLES 3D DISTINCTS POUR CHACUNE DES 33 ARMES
// =========================================================
function buildWeaponModel(w, isPap) {
  const g = new THREE.Group();
  const mainMat = new THREE.MeshLambertMaterial({ color: isPap ? 0xfacc15 : w.col });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x18181b });
  const metalMat = new THREE.MeshLambertMaterial({ color: isPap ? 0xfde047 : 0x475569 });
  const woodMat = new THREE.MeshLambertMaterial({ color: isPap ? 0xd97706 : 0x7c4a21 });
  const glowMat = new THREE.MeshBasicMaterial({ color: isPap ? 0xe879f9 : w.tr });

  const addBox = (sx, sy, sz, x, y, z, mat, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    g.add(m); return m;
  };
  const addCyl = (rt, rb, h, x, y, z, mat, rx = Math.PI / 2, ry = 0, rz = 0, seg = 8) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    g.add(m); return m;
  };

  let spinPart = null;
  let muzzleZ = -0.62;
  let isAkimbo = false;
  let leftPistol = null;
  let rightPistol = null;

  switch (w.shape) {
    case "pistol":
    case "deagle": {
      const heavy = w.shape === "deagle";
      addBox(heavy ? 0.08 : 0.06, heavy ? 0.095 : 0.075, heavy ? 0.42 : 0.33, 0, 0.02, -0.14, mainMat);
      addBox(0.055, 0.16, 0.085, 0, -0.09, 0.0, darkMat, 0.26, 0, 0);
      addBox(0.02, 0.025, 0.02, 0, 0.07, -0.30, glowMat);
      muzzleZ = heavy ? -0.38 : -0.33;
      break;
    }

    case "revolver": {
      addBox(0.055, 0.07, 0.16, 0, 0.01, -0.06, metalMat);
      addCyl(0.048, 0.048, 0.11, 0, 0.025, -0.12, darkMat, Math.PI / 2, 0, 0, 6);
      addCyl(0.022, 0.024, 0.34, 0, 0.055, -0.31, mainMat);
      addBox(0.052, 0.17, 0.075, 0, -0.09, 0.03, woodMat, 0.34, 0, 0);
      addBox(0.015, 0.025, 0.02, 0, 0.08, -0.45, glowMat);
      muzzleZ = -0.50;
      break;
    }

    case "akimbo": {
      isAkimbo = true;
      const makeOne = (xOff) => {
        const pg = new THREE.Group();
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.07, 0.32), mainMat);
        s.position.set(0, 0.02, -0.12);
        const gr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 0.075), darkMat);
        gr.position.set(0, -0.08, 0.0); gr.rotation.x = 0.25;
        const si = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.02, 0.02), glowMat);
        si.position.set(0, 0.065, -0.25);
        pg.add(s, gr, si);
        pg.position.set(xOff, 0, 0);
        g.add(pg);
        return pg;
      };
      leftPistol = makeOne(-0.46);
      rightPistol = makeOne(0.04);
      muzzleZ = -0.34;
      break;
    }

    case "smg": {
      addBox(0.075, 0.10, 0.42, 0, 0.01, -0.12, mainMat);
      addCyl(0.02, 0.02, 0.24, 0, 0.02, -0.42, darkMat);
      addBox(0.04, 0.24, 0.055, 0, -0.15, -0.22, darkMat, -0.12, 0, 0); // chargeur droit
      addBox(0.055, 0.15, 0.075, 0, -0.10, 0.04, darkMat, 0.22, 0, 0);
      addBox(0.02, 0.03, 0.03, 0, 0.075, -0.28, glowMat);
      muzzleZ = -0.56;
      break;
    }

    case "thompson": {
      addBox(0.08, 0.10, 0.44, 0, 0.01, -0.12, metalMat);
      addCyl(0.022, 0.024, 0.28, 0, 0.02, -0.45, darkMat);
      // Chargeur camembert iconique !
      addCyl(0.11, 0.11, 0.07, 0, -0.11, -0.18, darkMat, Math.PI / 2, 0, 0, 14);
      addBox(0.06, 0.08, 0.20, 0, -0.02, -0.34, woodMat);
      addBox(0.055, 0.15, 0.075, 0, -0.10, 0.05, woodMat, 0.25, 0, 0);
      muzzleZ = -0.62;
      break;
    }

    case "p90": {
      addBox(0.085, 0.15, 0.48, 0, -0.02, -0.12, mainMat);
      // Chargeur transparent sur le dessus
      addBox(0.065, 0.04, 0.34, 0, 0.075, -0.14, new THREE.MeshBasicMaterial({ color: isPap ? 0xe879f9 : 0xfacc15, transparent: true, opacity: 0.7 }));
      addBox(0.04, 0.055, 0.08, 0, 0.11, -0.25, darkMat);
      addCyl(0.022, 0.022, 0.16, 0, 0.01, -0.40, darkMat);
      muzzleZ = -0.50;
      break;
    }

    case "ak47": {
      addBox(0.08, 0.10, 0.44, 0, 0.01, -0.10, darkMat);
      addBox(0.085, 0.085, 0.26, 0, 0.0, -0.40, woodMat); // garde-main bois
      addCyl(0.02, 0.02, 0.34, 0, 0.02, -0.64, metalMat);
      // Chargeur courbe banane
      addBox(0.045, 0.16, 0.07, 0, -0.11, -0.22, woodMat, -0.2, 0, 0);
      addBox(0.045, 0.14, 0.065, 0, -0.23, -0.27, woodMat, -0.5, 0, 0);
      addBox(0.055, 0.15, 0.075, 0, -0.10, 0.05, woodMat, 0.24, 0, 0);
      addBox(0.02, 0.035, 0.02, 0, 0.06, -0.76, glowMat);
      muzzleZ = -0.84;
      break;
    }

    case "rifle": {
      addBox(0.085, 0.11, 0.50, 0, 0.01, -0.14, mainMat);
      addCyl(0.022, 0.022, 0.36, 0, 0.02, -0.54, darkMat);
      addBox(0.045, 0.20, 0.075, 0, -0.14, -0.20, darkMat, -0.15, 0, 0);
      // Viseur point rouge sur rail
      addBox(0.055, 0.055, 0.11, 0, 0.09, -0.12, darkMat);
      addBox(0.03, 0.03, 0.02, 0, 0.095, -0.12, glowMat);
      addBox(0.055, 0.15, 0.075, 0, -0.10, 0.04, darkMat, 0.22, 0, 0);
      muzzleZ = -0.74;
      break;
    }

    case "famas": {
      addBox(0.08, 0.12, 0.52, 0, -0.01, -0.12, mainMat);
      // Grande poignée de transport bullpup iconique
      addBox(0.05, 0.035, 0.42, 0, 0.11, -0.14, darkMat);
      addBox(0.045, 0.07, 0.05, 0, 0.07, 0.04, darkMat);
      addBox(0.045, 0.07, 0.05, 0, 0.07, -0.32, darkMat);
      addBox(0.042, 0.18, 0.07, 0, -0.14, 0.08, darkMat); // chargeur à l'arrière
      addCyl(0.02, 0.02, 0.24, 0, 0.01, -0.48, metalMat);
      muzzleZ = -0.62;
      break;
    }

    case "doublebarrel": {
      addBox(0.095, 0.085, 0.28, 0, -0.01, 0.02, woodMat);
      // Deux canons parallèles
      addCyl(0.026, 0.026, 0.62, -0.03, 0.035, -0.40, metalMat);
      addCyl(0.026, 0.026, 0.62, 0.03, 0.035, -0.40, metalMat);
      addBox(0.09, 0.05, 0.22, 0, -0.01, -0.28, woodMat);
      muzzleZ = -0.74;
      break;
    }

    case "shotgun": {
      addBox(0.085, 0.11, 0.42, 0, 0.0, -0.08, mainMat);
      addCyl(0.028, 0.028, 0.56, 0, 0.04, -0.48, metalMat);
      addCyl(0.022, 0.022, 0.48, 0, -0.015, -0.44, darkMat); // tube magasin dessous
      addBox(0.095, 0.065, 0.22, 0, -0.025, -0.42, woodMat); // pompe
      muzzleZ = -0.78;
      break;
    }

    case "aa12": {
      addBox(0.10, 0.14, 0.58, 0, 0.0, -0.16, mainMat);
      addCyl(0.032, 0.032, 0.24, 0, 0.02, -0.54, darkMat);
      addCyl(0.115, 0.115, 0.09, 0, -0.14, -0.22, darkMat, Math.PI / 2, 0, 0, 14); // gros tambour
      muzzleZ = -0.68;
      break;
    }

    case "lmg": {
      addBox(0.11, 0.13, 0.56, 0, 0.01, -0.14, mainMat);
      addCyl(0.032, 0.036, 0.52, 0, 0.03, -0.62, metalMat);
      addBox(0.16, 0.17, 0.14, 0, -0.14, -0.20, darkMat); // grosse caisse munitions
      addBox(0.03, 0.05, 0.03, 0, 0.09, -0.82, glowMat);
      muzzleZ = -0.90;
      break;
    }

    case "sniper":
    case "barrett": {
      const is50 = w.shape === "barrett";
      addBox(is50 ? 0.10 : 0.075, is50 ? 0.12 : 0.09, 0.54, 0, 0.0, -0.12, mainMat);
      addCyl(is50 ? 0.028 : 0.02, is50 ? 0.03 : 0.022, is50 ? 0.68 : 0.56, 0, 0.025, is50 ? -0.68 : -0.62, darkMat);
      if (is50) {
        addBox(0.085, 0.055, 0.10, 0, 0.025, -1.03, metalMat); // frein de bouche .50
        addBox(0.055, 0.16, 0.12, 0, -0.13, -0.18, darkMat);
      }
      // Lunette de visée avec lentille brillante
      addCyl(0.036, 0.03, 0.34, 0, 0.115, -0.16, darkMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.034, 0.034, 0.02, 0, 0.115, 0.01, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), Math.PI / 2, 0, 0, 10);
      muzzleZ = is50 ? -1.08 : -0.92;
      break;
    }

    case "rpg": {
      addCyl(0.052, 0.052, 0.88, 0, 0.02, -0.22, mainMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.085, 0.05, 0.18, 0, 0.02, 0.26, darkMat, Math.PI / 2, 0, 0, 10); // tuyère arrière
      // Ogive de roquette qui dépasse devant !
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.28, 10), new THREE.MeshLambertMaterial({ color: 0x365314 }));
      cone.rotation.x = -Math.PI / 2; cone.position.set(0, 0.02, -0.78);
      g.add(cone);
      addBox(0.055, 0.14, 0.07, 0, -0.09, -0.18, woodMat, 0.2, 0, 0);
      muzzleZ = -0.94;
      break;
    }

    case "raygun":
    case "raygun2": {
      const mk2 = w.shape === "raygun2";
      addBox(0.085, 0.10, mk2 ? 0.44 : 0.30, 0, 0.02, -0.14, mainMat);
      addCyl(0.032, 0.055, mk2 ? 0.38 : 0.26, 0, 0.03, mk2 ? -0.46 : -0.36, metalMat, Math.PI / 2, 0, 0, 10);
      // 3 anneaux rétro sci-fi lumineux
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055 - i * 0.008, 0.011, 6, 14), glowMat);
        ring.position.set(0, 0.03, -0.28 - i * 0.08);
        g.add(ring);
      }
      addBox(0.055, 0.16, 0.08, 0, -0.09, 0.02, darkMat, 0.3, 0, 0);
      muzzleZ = mk2 ? -0.68 : -0.52;
      break;
    }

    case "wunderwaffe": {
      addBox(0.095, 0.12, 0.56, 0, 0.0, -0.16, mainMat);
      addCyl(0.032, 0.032, 0.44, 0, 0.02, -0.62, metalMat);
      // 3 ampoules Tesla bleues lumineuses sur le côté/dessus
      for (let i = 0; i < 3; i++) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), glowMat);
        bulb.position.set(0.055, 0.085, -0.10 - i * 0.11);
        g.add(bulb);
      }
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 6, 14), glowMat);
      coil.position.set(0, 0.02, -0.78);
      g.add(coil);
      muzzleZ = -0.88;
      break;
    }

    case "zeus": {
      addBox(0.14, 0.15, 0.54, 0, 0.0, -0.18, mainMat);
      // Enorme parabole à onde de choc devant
      addCyl(0.16, 0.08, 0.28, 0, 0.02, -0.56, metalMat, Math.PI / 2, 0, 0, 12);
      const dishGlow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 6, 16), glowMat);
      dishGlow.position.set(0, 0.02, -0.68);
      g.add(dishGlow);
      muzzleZ = -0.74;
      break;
    }

    case "cryo": {
      addBox(0.095, 0.11, 0.50, 0, 0.0, -0.16, mainMat);
      // Bonbonne de givre lumineuse dessus
      addCyl(0.055, 0.055, 0.28, 0, 0.11, -0.18, glowMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.042, 0.03, 0.24, 0, 0.01, -0.50, metalMat);
      muzzleZ = -0.66;
      break;
    }

    case "flamethrower": {
      addBox(0.10, 0.12, 0.48, 0, 0.0, -0.14, darkMat);
      // Double réservoir orange
      addCyl(0.055, 0.055, 0.34, -0.075, -0.05, -0.12, mainMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.055, 0.055, 0.34, 0.075, -0.05, -0.12, mainMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.028, 0.028, 0.42, 0, 0.03, -0.56, metalMat);
      // Petite flamme pilote au bout du canon
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.10, 6), glowMat);
      flame.position.set(0, 0.08, -0.78);
      g.add(flame);
      muzzleZ = -0.80;
      break;
    }

    case "minigun": {
      addBox(0.15, 0.17, 0.36, 0, -0.03, -0.06, darkMat);
      // 6 canons rotatifs !
      spinPart = new THREE.Group();
      spinPart.position.set(0, 0.0, -0.54);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 6), metalMat);
        b.rotation.x = Math.PI / 2;
        b.position.set(Math.cos(ang) * 0.06, Math.sin(ang) * 0.06, 0);
        spinPart.add(b);
      }
      const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.05, 12), glowMat);
      clamp.rotation.x = Math.PI / 2; clamp.position.z = -0.22;
      spinPart.add(clamp);
      g.add(spinPart);
      muzzleZ = -0.88;
      break;
    }

    case "crossbow": {
      addBox(0.07, 0.085, 0.56, 0, 0.0, -0.22, darkMat);
      // Arc horizontal devant
      const limbs = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 6, 16, Math.PI), mainMat);
      limbs.rotation.x = Math.PI / 2; limbs.rotation.z = Math.PI;
      limbs.position.set(0, 0.03, -0.44);
      g.add(limbs);
      // Carreau explosif brillant
      addCyl(0.012, 0.012, 0.48, 0, 0.055, -0.34, glowMat);
      muzzleZ = -0.62;
      break;
    }

    case "railgun": {
      addBox(0.11, 0.14, 0.42, 0, 0.0, -0.10, darkMat);
      // Double rail TRON avec cœur néon violet
      addBox(0.025, 0.035, 0.60, -0.055, 0.035, -0.55, mainMat);
      addBox(0.025, 0.035, 0.60, 0.055, 0.035, -0.55, mainMat);
      addBox(0.035, 0.025, 0.56, 0, 0.035, -0.54, glowMat);
      muzzleZ = -0.88;
      break;
    }

    case "fecal": {
      // Gros tuyau marron + cuve toxique verte fluo !
      addCyl(0.085, 0.095, 0.72, 0, 0.02, -0.26, mainMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.075, 0.075, 0.24, 0, 0.13, -0.20, glowMat, 0, 0, 0, 10);
      const splat = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 12), glowMat);
      splat.position.set(0, 0.02, -0.62);
      g.add(splat);
      muzzleZ = -0.68;
      break;
    }

    case "banana": {
      // Véritable banane jaune courbée !
      const curve = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.044, 8, 16, Math.PI * 0.72), mainMat);
      curve.rotation.y = Math.PI / 2; curve.rotation.z = -0.55;
      curve.position.set(0, -0.10, -0.16);
      g.add(curve);
      addBox(0.032, 0.05, 0.032, 0, 0.06, -0.30, new THREE.MeshLambertMaterial({ color: 0x451a03 }));
      muzzleZ = -0.36;
      break;
    }

    case "trailpole": {
      // Double bâton de trail carbone + rondelles bleues !
      [-0.045, 0.045].forEach((xOff) => {
        addCyl(0.013, 0.016, 0.84, xOff, 0.02, -0.36, darkMat);
        addCyl(0.024, 0.024, 0.16, xOff, 0.02, 0.02, mainMat); // poignée liège/néon
        const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.012, 10), glowMat);
        basket.rotation.x = Math.PI / 2; basket.position.set(xOff, 0.02, -0.70);
        g.add(basket);
      });
      muzzleZ = -0.80;
      break;
    }

    case "blackhole": {
      // Canon sombre avec sphère Trou Noir + anneau orbital en rotation !
      addBox(0.11, 0.12, 0.44, 0, -0.02, -0.10, darkMat);
      addBox(0.025, 0.03, 0.34, -0.075, 0.02, -0.44, metalMat);
      addBox(0.025, 0.03, 0.34, 0.075, 0.02, -0.44, metalMat);
      spinPart = new THREE.Group();
      spinPart.position.set(0, 0.03, -0.48);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), new THREE.MeshBasicMaterial({ color: 0x000000 }));
      const halo1 = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 6, 16), glowMat);
      const halo2 = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.01, 6, 16), new THREE.MeshBasicMaterial({ color: 0x00d4ff }));
      halo2.rotation.x = Math.PI / 2;
      spinPart.add(orb, halo1, halo2);
      g.add(spinPart);
      muzzleZ = -0.62;
      break;
    }

    default: {
      addBox(0.09, 0.12, 0.45, 0, 0, -0.12, mainMat);
      addCyl(0.025, 0.025, 0.4, 0, 0.03, -0.48, darkMat);
      muzzleZ = -0.70;
    }
  }

  // Bande Pack-a-Punch lumineuse sur les côtés si améliorée
  if (isPap && !isAkimbo) {
    addBox(0.12, 0.018, 0.24, 0, 0.055, -0.14, glowMat);
  }

  const muzzle = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 6, 6),
    new THREE.MeshBasicMaterial({ color: isPap ? 0xe879f9 : w.tr, transparent: true, opacity: 0.92 })
  );
  muzzle.position.set(0, 0.03, muzzleZ);
  muzzle.visible = false;
  g.add(muzzle);

  return { group: g, muzzle, spinPart, isAkimbo, leftPistol, rightPistol };
}

export function createFirstPersonWeaponRig() {
  const rootG = new THREE.Group();
  const weaponAnchor = new THREE.Group();
  rootG.add(weaponAnchor);

  const modelCache = new Map();
  let activeModel = null;
  let akimboFlip = false;

  // Couteau de corps à corps (V)
  const knifeG = new THREE.Group();
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.36, 0.07),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0, emissive: 0x38bdf8, emissiveIntensity: 0.35 })
  );
  blade.position.y = 0.17;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.025, 0.04), new THREE.MeshLambertMaterial({ color: 0xfacc15 }));
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.18, 6), new THREE.MeshLambertMaterial({ color: 0x1e293b }));
  handle.position.y = -0.1;
  knifeG.add(blade, guard, handle);
  knifeG.visible = false;
  rootG.add(knifeG);

  // Planche / marteau lors de la réparation d'une barricade
  const repairG = new THREE.Group();
  const plank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.04), new THREE.MeshLambertMaterial({ color: 0xb07d4f }));
  plank.position.set(0, -0.16, -0.52);
  repairG.add(plank);
  repairG.visible = false;
  rootG.add(repairG);

  rootG.userData = {
    applyWeapon(w, isPap) {
      const key = `${w.id}_${isPap ? 1 : 0}`;
      if (activeModel) activeModel.group.visible = false;
      if (!modelCache.has(key)) {
        const built = buildWeaponModel(w, isPap);
        weaponAnchor.add(built.group);
        modelCache.set(key, built);
      }
      activeModel = modelCache.get(key);
      activeModel.group.visible = true;
    },
    triggerShotFlip() {
      akimboFlip = !akimboFlip;
    },
    update(aiming, recoil, reloadProg, knifeProg, flashOn, walkBob, repairing = false, dt = 0.016) {
      knifeG.visible = knifeProg > 0;
      repairG.visible = repairing && knifeProg <= 0;
      weaponAnchor.visible = knifeProg <= 0 && !repairing;

      if (knifeProg > 0) {
        const t = 1 - knifeProg;
        knifeG.position.set(0.45 - t * 0.85, -0.2 + Math.sin(t * Math.PI) * 0.14, -0.52);
        knifeG.rotation.set(-0.6, 0.4 - t * 1.4, 0.6 + t * 1.6);
        return;
      }

      if (repairing) {
        const pulse = Math.sin(performance.now() * 0.018);
        repairG.position.set(0, pulse * 0.05, -Math.abs(pulse) * 0.14);
        repairG.rotation.z = pulse * 0.12;
        return;
      }

      if (!activeModel) return;
      activeModel.muzzle.visible = flashOn;
      if (activeModel.spinPart) {
        activeModel.spinPart.rotation.z += dt * (recoil > 0.05 ? 24 : 2.2);
        activeModel.spinPart.rotation.y += dt * 1.4;
      }

      if (activeModel.isAkimbo) {
        weaponAnchor.position.set(0.20, -0.22 - Math.sin(reloadProg * Math.PI) * 0.22 + walkBob, -0.48);
        weaponAnchor.rotation.set(-Math.sin(reloadProg * Math.PI) * 0.4, 0, 0);
        if (activeModel.leftPistol && activeModel.rightPistol) {
          activeModel.leftPistol.position.z = akimboFlip ? recoil * 0.10 : 0;
          activeModel.rightPistol.position.z = !akimboFlip ? recoil * 0.10 : 0;
        }
      } else {
        const bx = aiming ? 0.0 : 0.28;
        const by = (aiming ? -0.16 : -0.23) - Math.sin(reloadProg * Math.PI) * 0.24 + walkBob;
        const bz = (aiming ? -0.44 : -0.52) + recoil * 0.11;
        weaponAnchor.position.set(bx, by, bz);
        weaponAnchor.rotation.set(recoil * 0.16 - Math.sin(reloadProg * Math.PI) * 0.55, 0, 0);
      }
    }
  };
  return rootG;
}
