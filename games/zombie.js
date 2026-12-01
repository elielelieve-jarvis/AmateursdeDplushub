import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

// --- PARAMÈTRES GÉNÉRAUX ---
const MAP_HALF = 32;
const INNER_HALF = 11;
const PLAYER_RADIUS = 0.52;
const PLAYER_HEIGHT = 1.8;
const EYE_STAND = 1.54;
const EYE_CROUCH = 1.02;
const EYE_DOWN = 0.52;
const GRAVITY = 22;
const MAX_ACTIVE_ZOMBIES = 16;
const BLEEDOUT_MS = 25000;

// --- 3 CARTES JOUABLES ---
const MAPS = {
  bunker: {
    id: "bunker",
    name: "Bunker Maudit",
    icon: "🏚️",
    desc: "Nuit d'orage, béton armé et projecteurs jaunes.",
    sky: 0x0a0d16,
    fog: 0x0d1220,
    fogFar: 58,
    floorA: "#374151",
    floorB: "#2d3748",
    wallA: "#4b5563",
    wallB: "#334155",
    accent: 0xfacc15,
    lightCol: 0xffe4b5,
    ambient: 0x3b4a66
  },
  nore: {
    id: "nore",
    name: "Refuge du Pic de Nore",
    icon: "🏔️",
    desc: "Nuit neigeuse en montagne, chalet bois et sapins givrés.",
    sky: 0x0b1628,
    fog: 0x13233d,
    fogFar: 64,
    floorA: "#cbd5e1",
    floorB: "#b6c5d8",
    wallA: "#6b4423",
    wallB: "#4e3118",
    accent: 0x38bdf8,
    lightCol: 0xffd7a8,
    ambient: 0x4b6387
  },
  labo: {
    id: "labo",
    name: "Laboratoire Brainrot",
    icon: "🧪",
    desc: "Cuves toxiques vertes, parois vitrées et néons radioactifs.",
    sky: 0x050e0c,
    fog: 0x071a14,
    fogFar: 56,
    floorA: "#1e293b",
    floorB: "#162030",
    wallA: "#2a3b4c",
    wallB: "#172330",
    accent: 0x22c55e,
    lightCol: 0xa7f3d0,
    ambient: 0x285443
  }
};

// --- 4 PORTES PAYANTES ---
const DOORS_DEF = [
  { id: "door_n", name: "Aile Nord (Mastodonte & Munitions)", cost: 750,  x: 0,   z: -11, w: 3.8, d: 0.7, zone: "N" },
  { id: "door_e", name: "Aile Est (Dégâts x2 & Endurance)",     cost: 1000, x: 11,  z: 0,   w: 0.7, d: 3.8, zone: "E" },
  { id: "door_w", name: "Aile Ouest (Recharge Rapide)",         cost: 1000, x: -11, z: 0,   w: 0.7, d: 3.8, zone: "W" },
  { id: "door_s", name: "Sanctuaire Sud (Pack-a-Punch)",        cost: 1500, x: 0,   z: 11,  w: 3.8, d: 0.7, zone: "S" }
];

// --- STATIONS ACHETABLES ---
const STATIONS_DEF = [
  { id: "box",       type: "box",    name: "Boîte Mystère (33 armes)", cost: 950,  x: 0,   z: -8.6, color: "#facc15", icon: "🎁" },
  { id: "revive",    type: "perk",   perk: "revive", name: "Quick Revive",             cost: 500,  x: -8.6, z: -8.6, color: "#38bdf8", icon: "💙" },
  { id: "jugg",      type: "perk",   perk: "jugg",   name: "Mastodonte (250 HP)",      cost: 2500, x: 0,   z: -28.5, color: "#ef4444", icon: "❤️" },
  { id: "ammo",      type: "ammo",   name: "Caisse Munitions",                         cost: 1250, x: 8.5, z: -26,   color: "#f59e0b", icon: "📦" },
  { id: "double",    type: "perk",   perk: "double", name: "Dégâts x2",                cost: 2000, x: 28.5, z: -5,   color: "#f97316", icon: "🔥" },
  { id: "stamina",   type: "perk",   perk: "stamina",name: "Endurance D+ (Vitesse)",   cost: 1500, x: 28.5, z: 6,    color: "#22c55e", icon: "⚡" },
  { id: "speed",     type: "perk",   perk: "speed",  name: "Recharge Rapide",          cost: 2000, x: -28.5, z: 0,   color: "#10b981", icon: "🔄" },
  { id: "pap",       type: "pap",    name: "Pack-a-Punch (Améliorer)",                 cost: 5000, x: 0,   z: 28.5,  color: "#c084fc", icon: "✨" }
];

// --- ARSENAL : 33 ARMES (20 CLASSIQUES + 13 SPÉCIALES / MIRACLES) ---
const WEAPONS = [
  // 20 CLASSIQUES
  { id: "m1911",       name: "M1911",               cat: "Pistolet",  dmg: 26,  rpm: 380, mag: 8,   res: 64,  rel: 1.35, auto: false, spr: 0.015, pel: 1, zoom: 55, col: "#94a3b8", tr: "#fde68a", len: 0.34 },
  { id: "python",      name: "Colt Python",         cat: "Revolver",  dmg: 95,  rpm: 170, mag: 6,   res: 60,  rel: 1.9,  auto: false, spr: 0.01,  pel: 1, zoom: 48, col: "#cbd5e1", tr: "#fef08a", len: 0.42 },
  { id: "deagle",      name: "Desert Eagle",        cat: "Pistolet",  dmg: 115, rpm: 220, mag: 7,   res: 70,  rel: 1.65, auto: false, spr: 0.012, pel: 1, zoom: 50, col: "#e2e8f0", tr: "#facc15", len: 0.44 },
  { id: "beretta",     name: "Double Beretta",      cat: "Akimbo",    dmg: 34,  rpm: 720, mag: 24,  res: 192, rel: 1.85, auto: true,  spr: 0.032, pel: 1, zoom: 58, col: "#64748b", tr: "#fde68a", len: 0.36 },
  { id: "mp40",        name: "MP40",                cat: "PM",        dmg: 38,  rpm: 560, mag: 32,  res: 224, rel: 1.7,  auto: true,  spr: 0.024, pel: 1, zoom: 50, col: "#475569", tr: "#fde047", len: 0.56 },
  { id: "thompson",    name: "Thompson",            cat: "PM",        dmg: 40,  rpm: 680, mag: 40,  res: 240, rel: 1.9,  auto: true,  spr: 0.028, pel: 1, zoom: 50, col: "#78350f", tr: "#fde047", len: 0.58 },
  { id: "p90",         name: "P90",                 cat: "PM",        dmg: 33,  rpm: 860, mag: 50,  res: 300, rel: 1.8,  auto: true,  spr: 0.026, pel: 1, zoom: 48, col: "#334155", tr: "#fef08a", len: 0.50 },
  { id: "ump45",       name: "UMP-45",              cat: "PM",        dmg: 48,  rpm: 520, mag: 25,  res: 200, rel: 1.65, auto: true,  spr: 0.02,  pel: 1, zoom: 48, col: "#1e293b", tr: "#fde68a", len: 0.54 },
  { id: "ak47",        name: "AK-47",               cat: "Assaut",    dmg: 58,  rpm: 560, mag: 30,  res: 240, rel: 1.95, auto: true,  spr: 0.022, pel: 1, zoom: 44, col: "#92400e", tr: "#facc15", len: 0.70 },
  { id: "m4a1",        name: "M4A1",                cat: "Assaut",    dmg: 48,  rpm: 720, mag: 30,  res: 270, rel: 1.75, auto: true,  spr: 0.016, pel: 1, zoom: 42, col: "#334155", tr: "#fef08a", len: 0.68 },
  { id: "famas",       name: "FAMAS",               cat: "Assaut",    dmg: 44,  rpm: 880, mag: 30,  res: 270, rel: 1.85, auto: true,  spr: 0.02,  pel: 1, zoom: 44, col: "#1e293b", tr: "#fde047", len: 0.62 },
  { id: "scarh",       name: "SCAR-H",              cat: "Assaut",    dmg: 74,  rpm: 480, mag: 24,  res: 192, rel: 2.0,  auto: true,  spr: 0.015, pel: 1, zoom: 42, col: "#b45309", tr: "#facc15", len: 0.72 },
  { id: "olympia",     name: "Olympia",             cat: "Pompe",     dmg: 38,  rpm: 200, mag: 2,   res: 48,  rel: 1.55, auto: false, spr: 0.075, pel: 8, zoom: 56, col: "#7c2d12", tr: "#fb923c", len: 0.74 },
  { id: "spas12",      name: "SPAS-12",             cat: "Pompe",     dmg: 34,  rpm: 145, mag: 8,   res: 64,  rel: 2.2,  auto: false, spr: 0.068, pel: 8, zoom: 54, col: "#1f2937", tr: "#fb923c", len: 0.72 },
  { id: "aa12",        name: "AA-12 Auto",          cat: "Pompe",     dmg: 26,  rpm: 310, mag: 16,  res: 96,  rel: 2.4,  auto: true,  spr: 0.085, pel: 6, zoom: 56, col: "#374151", tr: "#fdba74", len: 0.70 },
  { id: "rpk",         name: "RPK",                 cat: "Mitraill.", dmg: 56,  rpm: 620, mag: 65,  res: 325, rel: 2.8,  auto: true,  spr: 0.025, pel: 1, zoom: 46, col: "#78350f", tr: "#facc15", len: 0.84 },
  { id: "mg42",        name: "MG42",                cat: "Mitraill.", dmg: 44,  rpm: 1050,mag: 100, res: 400, rel: 3.1,  auto: true,  spr: 0.036, pel: 1, zoom: 48, col: "#334155", tr: "#fbbf24", len: 0.88 },
  { id: "kar98k",      name: "Kar98k",              cat: "Sniper",    dmg: 210, rpm: 85,  mag: 5,   res: 55,  rel: 2.0,  auto: false, spr: 0.002, pel: 1, zoom: 26, col: "#92400e", tr: "#ffffff", len: 0.90, pierce: 3 },
  { id: "barrett",     name: "Barrett .50",         cat: "Sniper",    dmg: 340, rpm: 110, mag: 6,   res: 48,  rel: 2.6,  auto: false, spr: 0.002, pel: 1, zoom: 22, col: "#1e293b", tr: "#fef08a", len: 0.98, pierce: 5 },
  { id: "rpg7",        name: "RPG-7",               cat: "Lanceur",   dmg: 280, rpm: 65,  mag: 1,   res: 20,  rel: 2.2,  auto: false, spr: 0.01,  pel: 1, zoom: 46, col: "#3f6212", tr: "#f97316", len: 0.92, splash: 5.2 },

  // 13 SPÉCIALES & MIRACLES
  { id: "raygun",      name: "Ray Gun",             cat: "Miracle",   dmg: 220, rpm: 230, mag: 20,  res: 140, rel: 1.9,  auto: true,  spr: 0.01,  pel: 1, zoom: 50, col: "#dc2626", tr: "#4ade80", len: 0.44, splash: 3.0, special: "ray" },
  { id: "raygun2",     name: "Ray Gun Mk II",       cat: "Miracle",   dmg: 140, rpm: 520, mag: 24,  res: 168, rel: 1.8,  auto: true,  spr: 0.006, pel: 1, zoom: 42, col: "#111827", tr: "#22d3ee", len: 0.56, pierce: 4, special: "ray" },
  { id: "wunderwaffe", name: "Wunderwaffe DG-2",    cat: "Miracle",   dmg: 240, rpm: 95,  mag: 3,   res: 24,  rel: 2.4,  auto: false, spr: 0.008, pel: 1, zoom: 45, col: "#0284c7", tr: "#38bdf8", len: 0.80, special: "chain" },
  { id: "zeus",        name: "Canon Zeus",          cat: "Miracle",   dmg: 340, rpm: 75,  mag: 2,   res: 18,  rel: 2.3,  auto: false, spr: 0.04,  pel: 1, zoom: 55, col: "#64748b", tr: "#e0f2fe", len: 0.86, splash: 6.2, special: "zeus" },
  { id: "cryo",        name: "Cryo-Blaster",        cat: "Spécial",   dmg: 68,  rpm: 460, mag: 36,  res: 216, rel: 1.9,  auto: true,  spr: 0.02,  pel: 1, zoom: 46, col: "#06b6d4", tr: "#a5f3fc", len: 0.66, splash: 2.4, special: "freeze" },
  { id: "flamethrower",name: "Lance-Flammes M2",    cat: "Spécial",   dmg: 32,  rpm: 900, mag: 80,  res: 320, rel: 2.4,  auto: true,  spr: 0.09,  pel: 2, zoom: 58, col: "#ea580c", tr: "#fb923c", len: 0.78, range: 11, splash: 2.2, special: "flame" },
  { id: "deathmachine",name: "Machine de Mort",     cat: "Miracle",   dmg: 52,  rpm: 1200,mag: 200, res: 400, rel: 3.4,  auto: true,  spr: 0.038, pel: 1, zoom: 52, col: "#18181b", tr: "#facc15", len: 0.94 },
  { id: "crossbow",    name: "Arbalète Explosive D+",cat: "Spécial",  dmg: 260, rpm: 105, mag: 3,   res: 30,  rel: 1.9,  auto: false, spr: 0.005, pel: 1, zoom: 34, col: "#fb5607", tr: "#facc15", len: 0.72, splash: 4.6 },
  { id: "railgun",     name: "Railgun TRON",        cat: "Miracle",   dmg: 420, rpm: 75,  mag: 4,   res: 32,  rel: 2.3,  auto: false, spr: 0.001, pel: 1, zoom: 28, col: "#7c3aed", tr: "#c084fc", len: 0.92, pierce: 8, special: "ray" },
  { id: "fecal",       name: "Bazooka Fécal 3000",  cat: "Brainrot",  dmg: 195, rpm: 115, mag: 5,   res: 40,  rel: 2.1,  auto: false, spr: 0.02,  pel: 1, zoom: 48, col: "#78350f", tr: "#84cc16", len: 0.82, splash: 5.5, special: "toxic" },
  { id: "banana",      name: "Pistolet Banane",     cat: "Brainrot",  dmg: 105, rpm: 360, mag: 16,  res: 144, rel: 1.4,  auto: true,  spr: 0.015, pel: 1, zoom: 50, col: "#facc15", tr: "#fef08a", len: 0.42, special: "freeze" },
  { id: "trailpole",   name: "Canon Bâtons de Trail",cat: "AD+",      dmg: 165, rpm: 240, mag: 12,  res: 108, rel: 1.6,  auto: false, spr: 0.008, pel: 1, zoom: 40, col: "#00d4ff", tr: "#00d4ff", len: 0.82, pierce: 4, speedBonus: 1.2 },
  { id: "blackhole",   name: "Trou Noir de l'Ohio", cat: "Miracle",   dmg: 320, rpm: 55,  mag: 2,   res: 14,  rel: 2.6,  auto: false, spr: 0.01,  pel: 1, zoom: 46, col: "#090b14", tr: "#a855f7", len: 0.78, splash: 8.5, special: "vortex" }
];

const WEAPON_BY_ID = Object.fromEntries(WEAPONS.map((w) => [w.id, w]));

const DROP_META = {
  maxammo: { label: "📦 MUNITIONS MAX", color: "#facc15", hex: 0xfacc15 },
  insta:   { label: "💀 MORT INSTANTANÉE", color: "#ef4444", hex: 0xef4444 },
  double:  { label: "✨ DOUBLE POINTS", color: "#38bdf8", hex: 0x38bdf8 },
  nuke:    { label: "☢️ BOMBE NUCLÉAIRE", color: "#22c55e", hex: 0x22c55e }
};

// --- TEXTURES PROCÉDURALES ---
function createTileTexture(c1, c2, repeat = 16) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = c1; g.fillRect(0, 0, 128, 128);
  g.fillStyle = c2; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  g.strokeStyle = "rgba(0,0,0,0.22)"; g.lineWidth = 2;
  g.strokeRect(1, 1, 126, 126);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDoorTexture(cost) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#1f2937"; g.fillRect(0, 0, 256, 256);
  // Rayures chantier jaune/noir
  g.fillStyle = "#facc15";
  for (let i = -256; i < 512; i += 44) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 20, 0); g.lineTo(i - 60, 256); g.lineTo(i - 80, 256); g.fill();
  }
  g.fillStyle = "rgba(10, 14, 24, 0.88)";
  g.beginPath(); g.roundRect(22, 82, 212, 92, 14); g.fill();
  g.strokeStyle = "#facc15"; g.lineWidth = 4; g.stroke();
  g.fillStyle = "#ffffff"; g.font = "900 26px sans-serif"; g.textAlign = "center";
  g.fillText("🔒 VERROUILLÉ", 128, 120);
  g.fillStyle = "#facc15"; g.font = "900 28px sans-serif";
  g.fillText(`${cost} PTS`, 128, 156);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLabelSprite(text, borderCol, bg = "rgba(10,14,26,0.9)") {
  const c = document.createElement("canvas");
  c.width = 340; c.height = 70;
  const g = c.getContext("2d");
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(8, 8, 324, 54, 14); g.fill();
  g.strokeStyle = borderCol; g.lineWidth = 4; g.stroke();
  g.fillStyle = "#ffffff"; g.font = "900 21px 'Segoe UI', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 170, 36);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(2.8, 0.58, 1);
  return sp;
}

function createAvatarFaceTexture(avatarUrl, name, color) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = color || "#fb5607"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#ffffff"; g.font = "900 54px sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText((name || "?").slice(0, 2).toUpperCase(), 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (avatarUrl && avatarUrl.startsWith("data:image/png;base64,")) {
    const img = new Image();
    img.onload = () => { g.clearRect(0, 0, 128, 128); g.drawImage(img, 0, 0, 128, 128); tex.needsUpdate = true; };
    img.src = avatarUrl;
  }
  return tex;
}

// --- BRUITAGES WEB AUDIO ---
function createAudioFX() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };
  return {
    shoot(w) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      if (w.special === "ray" || w.special === "chain" || w.special === "vortex") {
        const osc = a.createOscillator(), g = a.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(w.special === "vortex" ? 260 : 880, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.16);
        g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        osc.connect(g); g.connect(a.destination); osc.start(now); osc.stop(now + 0.18);
      } else {
        const dur = w.pel > 1 || w.splash ? 0.16 : 0.08;
        const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        const src = a.createBufferSource(); src.buffer = buf;
        const flt = a.createBiquadFilter(); flt.type = "lowpass";
        flt.frequency.setValueAtTime(w.dmg > 120 ? 1100 : 2200, now);
        const g = a.createGain();
        g.gain.setValueAtTime(w.dmg > 120 ? 0.28 : 0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(flt); flt.connect(g); g.connect(a.destination);
        src.start(now); src.stop(now + dur + 0.01);
      }
    },
    hit(head) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator(), g = a.createGain();
      osc.type = head ? "sine" : "triangle";
      osc.frequency.setValueAtTime(head ? 1250 : 620, now);
      osc.frequency.exponentialRampToValueAtTime(head ? 1750 : 340, now + 0.07);
      g.gain.setValueAtTime(0.14, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(g); g.connect(a.destination); osc.start(now); osc.stop(now + 0.09);
    },
    buy() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      [523, 659, 784].forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = "triangle"; o.frequency.setValueAtTime(f, now + i * 0.06);
        g.gain.setValueAtTime(0.18, now + i * 0.06); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.15);
        o.connect(g); g.connect(a.destination); o.start(now + i * 0.06); o.stop(now + i * 0.06 + 0.16);
      });
    },
    wave() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      [140, 175, 130].forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = "sawtooth"; o.frequency.setValueAtTime(f, now + i * 0.22);
        g.gain.setValueAtTime(0.14, now + i * 0.22); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.22 + 0.35);
        o.connect(g); g.connect(a.destination); o.start(now + i * 0.22); o.stop(now + i * 0.22 + 0.36);
      });
    },
    hurt() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(135, now); o.frequency.exponentialRampToValueAtTime(45, now + 0.2);
      g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      o.connect(g); g.connect(a.destination); o.start(now); o.stop(now + 0.22);
    },
    knife() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const buf = a.createBuffer(1, Math.floor(a.sampleRate * 0.12), a.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = a.createBufferSource(); src.buffer = buf;
      const flt = a.createBiquadFilter(); flt.type = "bandpass"; flt.frequency.setValueAtTime(2400, now);
      const g = a.createGain(); g.gain.setValueAtTime(0.24, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      src.connect(flt); flt.connect(g); g.connect(a.destination); src.start(now); src.stop(now + 0.13);
    }
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  let latestState = null;
  let allRecords = {};
  let currentMatchId = null;
  let engine = null;

  container.innerHTML = `
    <style>
      .zm-fs-shell { display: flex; flex-direction: column; gap: 12px; width: 100%; }
      .zm-fs-shell:fullscreen { background: #05070e; padding: 12px 16px; overflow-y: auto; }
      .zm-fs-shell:fullscreen .zm-wrap { height: calc(100vh - 68px); min-height: 0; border-radius: 10px; }
      #zm-root { display: flex; flex-direction: column; gap: 14px; width: 100%; }
      .zm-card { display: flex; flex-direction: column; gap: 14px; }
      .zm-map-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
      .zm-map-btn {
        padding: 14px; border-radius: 12px; text-align: left;
        background: rgba(12, 16, 30, 0.92); border: 1.5px solid rgba(255,255,255,0.16);
        color: #f8fafc; transition: 0.15s;
      }
      .zm-map-btn.active {
        border-color: #fb5607; background: rgba(251, 86, 7, 0.18);
        box-shadow: 0 0 18px rgba(251, 86, 7, 0.3);
      }
      .zm-map-btn strong { display: block; font-size: 1rem; margin-bottom: 4px; }
      .zm-map-btn small { color: #94a3b8; font-size: 0.8rem; }

      .zm-records-box {
        background: rgba(8, 12, 24, 0.85); border: 1px solid rgba(255, 183, 3, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px;
      }
      .zm-rec-row {
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
        font-size: 0.84rem; padding: 6px 10px; border-radius: 8px;
        background: rgba(255,255,255,0.04);
      }

      .zm-toolbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
      .zm-keys { display: flex; flex-wrap: wrap; gap: 6px; font-size: 0.76rem; color: #cbd5e1; }
      .zm-key { padding: 3px 8px; border-radius: 7px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16); }
      .zm-key strong { color: #ffb703; }

      .zm-wrap {
        position: relative; width: 100%; height: 68vh; min-height: 460px;
        border-radius: 16px; overflow: hidden; background: #070a12;
        border: 2px solid rgba(255,255,255,0.2); user-select: none;
      }
      .zm-canvas-host { width: 100%; height: 100%; }
      .zm-canvas-host canvas { display: block; width: 100%; height: 100%; }

      .zm-hud { position: absolute; inset: 0; pointer-events: none; font-family: 'Segoe UI', system-ui, sans-serif; }

      .zm-aim-vig {
        position: absolute; inset: 0;
        background: radial-gradient(circle at center, transparent 50%, rgba(0,0,0,0.62) 100%);
        opacity: 0; transition: opacity 0.1s;
      }
      .zm-aim-vig.show { opacity: 1; }
      .zm-hurt-vig {
        position: absolute; inset: 0;
        box-shadow: inset 0 0 110px rgba(220, 38, 38, 0.9);
        opacity: 0; transition: opacity 0.15s;
      }
      .zm-hurt-vig.show { opacity: 1; }

      .zm-crosshair {
        position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
        width: 28px; height: 28px;
      }
      .zm-ch-dot {
        position: absolute; top: 50%; left: 50%; width: 4px; height: 4px;
        background: #ffffff; border-radius: 50%; transform: translate(-50%, -50%);
        box-shadow: 0 0 3px #000;
      }
      .zm-ch-l { position: absolute; background: #ffffff; box-shadow: 0 0 3px #000; }
      .zm-crosshair.aiming .zm-ch-dot, .zm-crosshair.aiming .zm-ch-l { background: #facc15; }
      .zm-hitm {
        position: absolute; top: 50%; left: 50%; width: 24px; height: 24px;
        transform: translate(-50%, -50%) scale(0.8); opacity: 0; transition: 0.1s;
      }
      .zm-hitm.show { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
      .zm-hitm::before, .zm-hitm::after {
        content: ""; position: absolute; top: 50%; left: 50%; width: 22px; height: 3px; background: #fff;
      }
      .zm-hitm.crit::before, .zm-hitm.crit::after { background: #ef4444; }
      .zm-hitm::before { transform: translate(-50%, -50%) rotate(45deg); }
      .zm-hitm::after { transform: translate(-50%, -50%) rotate(-45deg); }

      /* Haut gauche : Manche + Scoreboard permanent */
      .zm-sb {
        position: absolute; top: 12px; left: 12px;
        background: rgba(10, 14, 24, 0.84); backdrop-filter: blur(5px);
        border: 1px solid rgba(255,255,255,0.2); border-radius: 12px;
        padding: 9px 12px; min-width: 225px; display: flex; flex-direction: column; gap: 6px;
      }
      .zm-wave-row {
        display: flex; justify-content: space-between; align-items: baseline; gap: 8px;
        border-bottom: 1px solid rgba(255,255,255,0.12); padding-bottom: 5px;
      }
      .zm-wave-num { font-size: 1.35rem; font-weight: 900; color: #ef4444; text-shadow: 0 0 10px rgba(239,68,68,0.6); }
      .zm-sb-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 0.78rem; font-weight: 700; padding: 2px 5px; border-radius: 5px;
      }
      .zm-sb-row.me { background: rgba(0, 212, 255, 0.16); }
      .zm-sb-pts { color: #facc15; font-weight: 900; }

      .zm-buffs {
        position: absolute; top: 12px; left: 50%; transform: translateX(-50%);
        display: flex; gap: 8px; flex-wrap: wrap; justify-content: center;
      }
      .zm-buff-pill {
        padding: 5px 12px; border-radius: 99px; font-size: 0.82rem; font-weight: 900;
        background: rgba(15, 23, 42, 0.9); border: 1.5px solid var(--bc); box-shadow: 0 0 12px var(--bc);
      }

      /* Prompt d'interaction [E] au centre bas */
      .zm-prompt {
        position: absolute; bottom: 112px; left: 50%; transform: translateX(-50%);
        background: rgba(10, 14, 26, 0.92); color: #f8fafc;
        border: 1.5px solid #facc15; border-radius: 11px; padding: 8px 16px;
        font-size: 0.92rem; font-weight: 800; text-align: center;
        display: none; flex-direction: column; gap: 5px; min-width: 240px;
      }
      .zm-prompt.show { display: flex; }
      .zm-rev-bar { width: 100%; height: 8px; background: rgba(255,255,255,0.18); border-radius: 99px; overflow: hidden; }
      .zm-rev-fill { height: 100%; width: 0%; background: #38bdf8; }

      .zm-toast {
        position: absolute; top: 21%; left: 50%; transform: translateX(-50%);
        background: rgba(10, 14, 26, 0.9); color: #facc15;
        padding: 7px 16px; border-radius: 99px; font-weight: 900; font-size: 0.96rem;
        border: 1px solid rgba(250, 204, 21, 0.55); opacity: 0; transition: opacity 0.18s;
      }
      .zm-toast.show { opacity: 1; }

      /* Bas gauche : Santé + Atouts */
      .zm-bottom-left {
        position: absolute; bottom: 14px; left: 14px;
        background: rgba(10, 14, 26, 0.86); padding: 10px 14px; border-radius: 12px;
        border: 1px solid rgba(255,255,255,0.2); min-width: 210px;
        display: flex; flex-direction: column; gap: 6px;
      }
      .zm-hp-bar { width: 100%; height: 10px; background: rgba(255,255,255,0.16); border-radius: 99px; overflow: hidden; }
      .zm-hp-fill { height: 100%; width: 100%; background: #22c55e; transition: width 0.1s; }
      .zm-perks-row { display: flex; gap: 5px; flex-wrap: wrap; min-height: 22px; }
      .zm-perk-ic {
        font-size: 0.78rem; font-weight: 800; padding: 2px 7px; border-radius: 6px;
        background: rgba(255,255,255,0.1); border: 1px solid var(--pc);
      }

      /* Bas droite : Arme active + Munitions + 2 slots */
      .zm-bottom-right {
        position: absolute; bottom: 14px; right: 14px;
        background: rgba(10, 14, 26, 0.88); padding: 10px 14px; border-radius: 12px;
        border: 1px solid rgba(255,255,255,0.2); min-width: 235px; text-align: right;
        display: flex; flex-direction: column; gap: 4px;
      }
      .zm-wname { font-size: 0.98rem; font-weight: 900; color: #f8fafc; }
      .zm-wname.pap { color: #e879f9; text-shadow: 0 0 10px rgba(232,121,249,0.6); }
      .zm-ammo { font-size: 1.55rem; font-weight: 900; color: #facc15; line-height: 1.1; }
      .zm-slots { display: flex; justify-content: flex-end; gap: 6px; font-size: 0.74rem; color: #94a3b8; }
      .zm-slot-pill { padding: 2px 7px; border-radius: 6px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); }
      .zm-slot-pill.active { border-color: #00d4ff; color: #ffffff; background: rgba(0,212,255,0.16); }

      .zm-overlay {
        position: absolute; inset: 0; background: rgba(6, 9, 18, 0.78); backdrop-filter: blur(5px);
        display: flex; align-items: center; justify-content: center; padding: 20px; z-index: 5;
      }
      .zm-overlay.hidden { display: none; }
      .zm-ov-box {
        background: rgba(14, 19, 34, 0.96); border: 1.5px solid rgba(255,255,255,0.22);
        border-radius: 16px; padding: 22px 26px; max-width: 490px; width: 100%;
        display: flex; flex-direction: column; gap: 12px; text-align: center;
      }
    </style>
    <div id="zm-fs-shell" class="zm-fs-shell"><div id="zm-root"></div></div>
  `;

  const fsShell = container.querySelector("#zm-fs-shell");
  const root = container.querySelector("#zm-root");

  function toggleFullscreen() {
    if (!document.fullscreenElement) fsShell.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  function getSelectedMapId() {
    const id = latestState?.lobbyMap;
    return MAPS[id] ? id : "bunker";
  }

  function destroyEngine() {
    if (engine) { engine.destroy(); engine = null; }
  }

  // --- LANCEMENT D'UNE PARTIE PAR L'HÔTE ---
  async function startMatch(overrideMapId = null) {
    if (!ctx.isHost()) return;
    const mapId = overrideMapId || getSelectedMapId();
    const currentPlayers = Object.values(ctx.getPlayers());
    if (currentPlayers.length < 1) return;

    const roster = {};
    const playersState = {};
    const stats = {};
    currentPlayers.forEach((p, i) => {
      const ang = (i / Math.max(1, currentPlayers.length)) * Math.PI * 2;
      roster[p.id] = { id: p.id, name: p.name, color: p.color, avatar: p.avatar || "" };
      playersState[p.id] = {
        x: Math.round(Math.cos(ang) * 3 * 100) / 100,
        y: 0,
        z: Math.round(Math.sin(ang) * 3 * 100) / 100,
        yaw: 0, hp: 100, maxHp: 100, status: "alive", downAt: 0, ts: Date.now()
      };
      stats[p.id] = { points: 500, kills: 0, downs: 0, revives: 0 };
    });

    const waveTotal = 6 + (currentPlayers.length - 1) * 3;
    await ctx.setData("", {
      matchId: Date.now(),
      phase: "playing",
      mapId,
      lobbyMap: mapId,
      wave: 1,
      waveTotal,
      waveSpawned: 0,
      waveKilled: 0,
      nextWaveAt: 0,
      instaUntil: 0,
      doubleUntil: 0,
      maxAmmoPulse: 0,
      unlockedDoors: {},
      roster,
      playersState,
      stats,
      zombies: null,
      zHits: null,
      drops: null,
      tracers: null,
      revives: null
    });
  }

  // --- CONSTRUCTION DE LA CARTE 3D (3 THÈMES + 4 PORTES + 8 STATIONS) ---
  function buildMap(scene, mapCfg) {
    const colliders = [];
    const worldMeshes = [];
    const doorObjects = new Map();
    const stationMeshes = new Map();

    const floorTex = createTileTexture(mapCfg.floorA, mapCfg.floorB, 22);
    const wallTex = createTileTexture(mapCfg.wallA, mapCfg.wallB, 4);
    const floorMat = new THREE.MeshLambertMaterial({ map: floorTex });
    const wallMat = new THREE.MeshLambertMaterial({ map: wallTex });
    const pillarMat = new THREE.MeshLambertMaterial({ color: mapCfg.id === "nore" ? 0x5c3a21 : 0x334155 });
    const glassMat = new THREE.MeshLambertMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25, side: THREE.DoubleSide });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(MAP_HALF * 2, MAP_HALF * 2), floorMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    worldMeshes.push(ground);

    function addBox(x, y, z, w, h, d, mat, pushCollider = true) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y + h / 2, z);
      m.castShadow = true; m.receiveShadow = true;
      scene.add(m);
      worldMeshes.push(m);
      const col = { minX: x - w / 2, maxX: x + w / 2, minY: y, maxY: y + h, minZ: z - d / 2, maxZ: z + d / 2, active: true };
      if (pushCollider) colliders.push(col);
      return { mesh: m, col };
    }

    // Murs extérieurs (64x64)
    const H = 5.4;
    addBox(0, 0, -MAP_HALF, MAP_HALF * 2 + 1, H, 1.2, wallMat);
    addBox(0, 0, MAP_HALF, MAP_HALF * 2 + 1, H, 1.2, wallMat);
    addBox(-MAP_HALF, 0, 0, 1.2, H, MAP_HALF * 2, wallMat);
    addBox(MAP_HALF, 0, 0, 1.2, H, MAP_HALF * 2, wallMat);

    // Enceinte de la salle de départ (-11..11) avec 4 ouvertures de 3.8m
    // Nord (z = -11) & Sud (z = 11)
    [-11, 11].forEach((z) => {
      addBox(-6.6, 0, z, 9.2, 4.4, 0.8, wallMat);
      addBox(6.6, 0, z, 9.2, 4.4, 0.8, wallMat);
      addBox(0, 3.2, z, 4.0, 1.2, 0.8, wallMat, false);
    });
    // Ouest (x = -11) & Est (x = 11)
    [-11, 11].forEach((x) => {
      addBox(x, 0, -6.6, 0.8, 4.4, 9.2, wallMat);
      addBox(x, 0, 6.6, 0.8, 4.4, 9.2, wallMat);
      addBox(x, 3.2, 0, 0.8, 1.2, 4.0, wallMat, false);
    });

    // Cloisons partielles entre les ailes (laissant un couloir périphérique ouvert pour entraîner la horde !)
    addBox(-11, 0, -17.5, 0.8, 4.2, 11, wallMat);
    addBox(11, 0, -17.5, 0.8, 4.2, 11, wallMat);
    addBox(-11, 0, 17.5, 0.8, 4.2, 11, wallMat);
    addBox(11, 0, 17.5, 0.8, 4.2, 11, wallMat);

    // Piliers & décors spécifiques à chaque carte
    const pillars = [
      [-19, -22], [19, -22], [-19, 22], [19, 22],
      [-22, -6], [-22, 6], [22, -6], [22, 6]
    ];
    pillars.forEach(([px, pz]) => {
      if (mapCfg.id === "nore") {
        // Sapin enneigé
        addBox(px, 0, pz, 0.7, 3.0, 0.7, pillarMat);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(2.0, 4.4, 7), new THREE.MeshLambertMaterial({ color: 0x1e5631 }));
        cone.position.set(px, 4.6, pz); scene.add(cone);
        const snow = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.8, 7), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
        snow.position.set(px, 6.2, pz); scene.add(snow);
      } else if (mapCfg.id === "labo") {
        // Cuve toxique lumineuse
        addBox(px, 0, pz, 1.6, 0.8, 1.6, pillarMat);
        const vat = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 2.8, 10), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.55 }));
        vat.position.set(px, 2.2, pz); scene.add(vat);
        addBox(px, 3.6, pz, 1.6, 0.5, 1.6, pillarMat, false);
      } else {
        // Pilier béton + caisses bunker
        addBox(px, 0, pz, 1.6, 4.4, 1.6, pillarMat);
      }
    });

    if (mapCfg.id === "labo") {
      // Parois vitrées décoratives dans le labo
      addBox(-5.5, 0, -22, 0.25, 3.2, 5, glassMat);
      addBox(5.5, 0, 22, 0.25, 3.2, 5, glassMat);
    }

    // 4 Portes verrouillées
    DOORS_DEF.forEach((d) => {
      const mat = new THREE.MeshLambertMaterial({ map: createDoorTexture(d.cost) });
      const { mesh, col } = addBox(d.x, 0, d.z, d.w, 3.2, d.d, mat);
      doorObjects.set(d.id, { def: d, mesh, col });
    });

    // 8 Machines / Stations interactives (Boîte, Atouts, Munitions, Pack-a-Punch)
    STATIONS_DEF.forEach((st) => {
      const g = new THREE.Group();
      g.position.set(st.x, 0, st.z);
      const colHex = parseInt(st.color.replace("#", ""), 16);
      const isBox = st.type === "box";
      const isPap = st.type === "pap";

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(isBox ? 2.4 : 1.3, isBox ? 0.95 : 2.3, isBox ? 1.1 : 1.1),
        new THREE.MeshLambertMaterial({ color: isBox ? 0x78350f : 0x1e293b })
      );
      body.position.y = isBox ? 0.48 : 1.15;
      body.castShadow = true;
      g.add(body);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(isBox ? 2.5 : 1.38, 0.24, isBox ? 1.18 : 1.18),
        new THREE.MeshBasicMaterial({ color: colHex })
      );
      trim.position.y = isBox ? 0.96 : 2.25;
      g.add(trim);

      // Rayon lumineux au-dessus de la Boîte Mystère & du Pack-a-Punch
      if (isBox || isPap) {
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.45, 22, 10, 1, true),
          new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
        );
        beam.position.y = 11;
        g.add(beam);
      }

      const sp = createLabelSprite(`${st.icon} ${st.name} (${st.cost})`, st.color);
      sp.position.y = isBox ? 2.0 : 3.05;
      g.add(sp);
      scene.add(g);

      const hw = isBox ? 1.25 : 0.72;
      colliders.push({ minX: st.x - hw, maxX: st.x + hw, minY: 0, maxY: 2.4, minZ: st.z - 0.65, maxZ: st.z + 0.65, active: true });
      stationMeshes.set(st.id, g);
    });

    // Éclairages d'ambiance (lampadaires dans chaque zone)
    const lampSpots = [[0, 0], [0, -22], [0, 22], [-22, 0], [22, 0]];
    lampSpots.forEach(([lx, lz]) => {
      const pt = new THREE.PointLight(mapCfg.lightCol, 28, 30, 1.5);
      pt.position.set(lx, 5.2, lz);
      scene.add(pt);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshBasicMaterial({ color: mapCfg.accent }));
      bulb.position.set(lx, 5.2, lz);
      scene.add(bulb);
    });

    return { colliders, worldMeshes, doorObjects, stationMeshes };
  }

  // --- MODÈLES 3D : ZOMBIES, JOUEURS DISTANTS & ARME 1ÈRE PERSONNE ---
  function createZombieMesh(isBoss) {
    const g = new THREE.Group();
    const sc = isBoss ? 1.48 : 1.0;
    const skinMat = new THREE.MeshLambertMaterial({ color: isBoss ? 0x991b1b : 0x4d7c0f });
    const clothMat = new THREE.MeshLambertMaterial({ color: isBoss ? 0x1e1b4b : 0x334155 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: isBoss ? 0xfacc15 : 0xef4444 });

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), clothMat);
    legL.position.set(-0.15, 0.36, 0);
    const legR = legL.clone(); legR.position.x = 0.15;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.34), clothMat);
    torso.position.set(0, 1.04, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), skinMat);
    head.position.set(0, 1.62, 0);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.06), eyeMat);
    eyeL.position.set(-0.12, 1.66, -0.24);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.12;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.72), skinMat);
    armL.position.set(-0.42, 1.24, -0.32);
    const armR = armL.clone(); armR.position.x = 0.42;

    g.add(legL, legR, torso, head, eyeL, eyeR, armL, armR);
    g.scale.set(sc, sc, sc);

    // Barre de vie flottante pour Boss uniquement (lisibilité)
    let hpSprite = null;
    if (isBoss) {
      hpSprite = createLabelSprite("👹 BOSS ZOMBIE", "#ef4444", "rgba(40,8,8,0.92)");
      hpSprite.position.y = 2.4;
      g.add(hpSprite);
    }

    g.userData = { legL, legR, armL, armR, isBoss, targetPos: new THREE.Vector3(), targetYaw: 0, phase: Math.random() * 6, frozen: false };
    return g;
  }

  function createRemotePlayerMesh(info) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshLambertMaterial({ color: info.color || "#fb5607" });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.24), pantsMat);
    legL.position.set(-0.15, 0.34, 0);
    const legR = legL.clone(); legR.position.x = 0.15;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.34), bodyMat);
    torso.position.set(0, 1.02, 0);
    const faceTex = createAvatarFaceTexture(info.avatar, info.name, info.color);
    const sideMat = new THREE.MeshLambertMaterial({ color: info.color || "#334155" });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), [sideMat, sideMat, sideMat, sideMat, sideMat, new THREE.MeshBasicMaterial({ map: faceTex })]);
    head.position.set(0, 1.6, 0);
    const tag = createLabelSprite(info.name, info.color);
    tag.position.y = 2.3;
    const helpTag = createLabelSprite("🆘 À TERRE — [E] RÉANIMER", "#ef4444", "rgba(60,10,10,0.94)");
    helpTag.position.y = 1.65;
    helpTag.visible = false;
    g.add(legL, legR, torso, head, tag, helpTag);
    g.userData = { legL, legR, helpTag, targetPos: new THREE.Vector3(), targetYaw: 0, status: "alive", phase: 0 };
    return g;
  }

  function createFirstPersonGun() {
    const rootG = new THREE.Group();
    const gunG = new THREE.Group();
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const barrelMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const accentMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.45), bodyMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.55, 8), barrelMat);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.03, -0.35);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.03, 0.32), accentMat);
    stripe.position.set(0, 0.04, -0.05);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 }));
    muzzle.position.set(0, 0.03, -0.68);
    muzzle.visible = false;
    gunG.add(body, barrel, stripe, muzzle);
    rootG.add(gunG);

    // Couteau 1re personne (touche V)
    const knifeG = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.34, 0.07), new THREE.MeshLambertMaterial({ color: 0xe2e8f0, emissive: 0x38bdf8, emissiveIntensity: 0.3 }));
    blade.position.y = 0.16;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 6), barrelMat);
    handle.position.y = -0.1;
    knifeG.add(blade, handle);
    knifeG.visible = false;
    rootG.add(knifeG);

    rootG.userData = {
      applyWeapon(w, isPap) {
        bodyMat.color.set(isPap ? "#facc15" : w.col);
        accentMat.color.set(isPap ? "#e879f9" : w.tr);
        barrel.scale.set(1, w.len / 0.55, 1);
        barrel.position.z = -0.18 - w.len * 0.45;
        muzzle.position.z = -0.22 - w.len * 0.9;
      },
      update(aiming, recoil, reloadProg, knifeProg, flashOn, walkBob) {
        muzzle.visible = flashOn;
        knifeG.visible = knifeProg > 0;
        gunG.visible = knifeProg <= 0;
        if (knifeProg > 0) {
          const t = 1 - knifeProg;
          knifeG.position.set(0.45 - t * 0.85, -0.2 + Math.sin(t * Math.PI) * 0.14, -0.52);
          knifeG.rotation.set(-0.6, 0.4 - t * 1.4, 0.6 + t * 1.6);
        } else {
          const bx = aiming ? 0.0 : 0.28;
          const by = (aiming ? -0.17 : -0.24) - Math.sin(reloadProg * Math.PI) * 0.22 + walkBob;
          const bz = (aiming ? -0.44 : -0.52) + recoil * 0.11;
          gunG.position.set(bx, by, bz);
          gunG.rotation.set(recoil * 0.16 - Math.sin(reloadProg * Math.PI) * 0.5, 0, 0);
        }
      }
    };
    return rootG;
  }

  // --- MOTEUR ZOMBIES 3D ---
  function startZombieEngine(initialState) {
    destroyEngine();
    const fx = createAudioFX();
    const mapCfg = MAPS[initialState.mapId] || MAPS.bunker;
    const amInRoster = Boolean(initialState.roster?.[ctx.myId]);
    const myInit = initialState.playersState?.[ctx.myId] || { x: 0, y: 0, z: 3 };

    root.innerHTML = `
      <div class="zm-toolbar">
        <div class="zm-keys">
          <span class="zm-key"><strong>ZQSD</strong> Bouger</span>
          <span class="zm-key"><strong>Clic G / D</strong> Tirer / Viser</span>
          <span class="zm-key"><strong>Molette / 1-2</strong> Armes</span>
          <span class="zm-key"><strong>R</strong> Recharger</span>
          <span class="zm-key"><strong>E</strong> Acheter / Réanimer</span>
          <span class="zm-key"><strong>V</strong> Cut 🔪</span>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" id="zm-fullscreen" class="btn-ghost btn-mini">⛶ Plein écran</button>
          <button type="button" id="zm-tb-rematch" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">🔄 Relancer</button>
          <button type="button" id="zm-tb-setup" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">🗺️ Cartes</button>
        </div>
      </div>

      <div class="zm-wrap">
        <div id="zm-canvas-host" class="zm-canvas-host"></div>

        <div class="zm-hud">
          <div id="zm-aim-vig" class="zm-aim-vig"></div>
          <div id="zm-hurt-vig" class="zm-hurt-vig"></div>

          <div class="zm-sb" id="zm-sb"></div>
          <div class="zm-buffs" id="zm-buffs"></div>

          <div class="zm-crosshair" id="zm-ch">
            <div class="zm-ch-dot"></div>
            <div class="zm-ch-l" style="width:2px;height:7px;left:50%;top:0;transform:translateX(-50%);"></div>
            <div class="zm-ch-l" style="width:2px;height:7px;left:50%;bottom:0;transform:translateX(-50%);"></div>
            <div class="zm-ch-l" style="height:2px;width:7px;top:50%;left:0;transform:translateY(-50%);"></div>
            <div class="zm-ch-l" style="height:2px;width:7px;top:50%;right:0;transform:translateY(-50%);"></div>
          </div>
          <div class="zm-hitm" id="zm-hitm"></div>

          <div class="zm-toast" id="zm-toast"></div>
          <div class="zm-prompt" id="zm-prompt">
            <span id="zm-prompt-txt"></span>
            <div id="zm-rev-bar" class="zm-rev-bar hidden"><div id="zm-rev-fill" class="zm-rev-fill"></div></div>
          </div>

          <div class="zm-bottom-left">
            <div style="display:flex;justify-content:space-between;font-size:0.82rem;font-weight:800;">
              <span id="zm-hp-lbl">❤️ SANTÉ</span>
              <span id="zm-hp-txt">100 / 100</span>
            </div>
            <div class="zm-hp-bar"><div id="zm-hp-fill" class="zm-hp-fill"></div></div>
            <div id="zm-perks-row" class="zm-perks-row"></div>
          </div>

          <div class="zm-bottom-right">
            <div id="zm-wname" class="zm-wname">M1911</div>
            <div id="zm-ammo" class="zm-ammo">8 / 64</div>
            <div id="zm-slots" class="zm-slots"></div>
          </div>
        </div>

        <div id="zm-overlay" class="zm-overlay">
          <div class="zm-ov-box">
            <h2 id="zm-ov-title" style="color:#ffb703;">🧟 ${ctx.esc(mapCfg.icon + " " + mapCfg.name)}</h2>
            <p id="zm-ov-sub" style="color:#cbd5e1; font-size:0.88rem;">
              Utilise la <strong>🎁 Boîte Mystère (950 pts)</strong> pour tirer parmi <strong>33 armes</strong>, achète les portes (<strong>E</strong>) pour débloquer les atouts & le <strong>Pack-a-Punch</strong> !
            </p>
            <div id="zm-ov-recap" class="hidden" style="background:rgba(255,255,255,0.05);border-radius:10px;padding:10px;text-align:left;font-size:0.84rem;"></div>
            <label id="zm-sens-row" style="display:flex;align-items:center;justify-content:space-between;gap:10px;color:#f8fafc;font-size:0.84rem;">
              Sensibilité souris :
              <input id="zm-sens" type="range" min="0.5" max="3.0" step="0.1" value="${localStorage.getItem("dplus_fps_sens") || "1.3"}" style="width:160px;padding:0;" />
            </label>
            <button type="button" id="zm-play-btn" class="btn-primary">CLIQUE POUR SURVIVRE</button>
            <button type="button" id="zm-ov-rematch" class="btn-primary hidden">🔄 REJOUER CETTE CARTE</button>
            <button type="button" id="zm-ov-setup" class="btn-ghost hidden">🗺️ Changer de carte</button>
          </div>
        </div>
      </div>
    `;

    const hostEl = root.querySelector("#zm-canvas-host");
    const overlay = root.querySelector("#zm-overlay");
    const ovTitle = root.querySelector("#zm-ov-title");
    const ovSub = root.querySelector("#zm-ov-sub");
    const ovRecap = root.querySelector("#zm-ov-recap");
    const sensRow = root.querySelector("#zm-sens-row");
    const sensSlider = root.querySelector("#zm-sens");
    const playBtn = root.querySelector("#zm-play-btn");
    const ovRematch = root.querySelector("#zm-ov-rematch");
    const ovSetup = root.querySelector("#zm-ov-setup");
    const tbRematch = root.querySelector("#zm-tb-rematch");
    const tbSetup = root.querySelector("#zm-tb-setup");

    const aimVig = root.querySelector("#zm-aim-vig");
    const hurtVig = root.querySelector("#zm-hurt-vig");
    const hudSb = root.querySelector("#zm-sb");
    const hudBuffs = root.querySelector("#zm-buffs");
    const hudCh = root.querySelector("#zm-ch");
    const hudHitm = root.querySelector("#zm-hitm");
    const hudToast = root.querySelector("#zm-toast");
    const hudPrompt = root.querySelector("#zm-prompt");
    const hudPromptTxt = root.querySelector("#zm-prompt-txt");
    const hudRevBar = root.querySelector("#zm-rev-bar");
    const hudRevFill = root.querySelector("#zm-rev-fill");
    const hudHpLbl = root.querySelector("#zm-hp-lbl");
    const hudHpTxt = root.querySelector("#zm-hp-txt");
    const hudHpFill = root.querySelector("#zm-hp-fill");
    const hudPerks = root.querySelector("#zm-perks-row");
    const hudWname = root.querySelector("#zm-wname");
    const hudAmmo = root.querySelector("#zm-ammo");
    const hudSlots = root.querySelector("#zm-slots");

    // --- SCÈNE THREE.JS ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(mapCfg.sky);
    scene.fog = new THREE.Fog(mapCfg.fog, 14, mapCfg.fogFar);

    const camera = new THREE.PerspectiveCamera(75, hostEl.clientWidth / hostEl.clientHeight, 0.1, 140);
    camera.rotation.order = "YXZ";
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    hostEl.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(mapCfg.ambient, 0x111827, 1.15));
    const dirLight = new THREE.DirectionalLight(mapCfg.lightCol, 0.65);
    dirLight.position.set(18, 30, 14);
    scene.add(dirLight);

    const { colliders, worldMeshes, doorObjects } = buildMap(scene, mapCfg);
    const fpGun = createFirstPersonGun();
    camera.add(fpGun);

    // --- INVENTAIRE 2 ARMES ---
    function makeWeaponSlot(wId, pap = false) {
      const def = WEAPON_BY_ID[wId] || WEAPONS[0];
      const magMax = pap ? Math.ceil(def.mag * 1.5) : def.mag;
      const resMax = pap ? Math.ceil(def.res * 1.5) : def.res;
      return { id: def.id, pap, ammo: magMax, reserve: resMax, magMax, resMax };
    }

    let weaponSlots = [makeWeaponSlot("m1911", false)];
    let activeSlot = 0;

    function curSlot() { return weaponSlots[activeSlot] || weaponSlots[0]; }
    function curDef() { return WEAPON_BY_ID[curSlot().id] || WEAPONS[0]; }

    // --- ÉTAT DU JOUEUR LOCAL ---
    const pos = new THREE.Vector3(myInit.x || 0, 0, myInit.z || 3);
    let vy = 0, yaw = 0, pitch = 0, onGround = true, isCrouching = false, curEye = EYE_STAND;
    let myHp = 100, myMaxHp = 100, myStatus = amInRoster ? "alive" : "dead";
    let downAt = 0, lastHitAt = 0, invulnUntil = 0;
    let myPoints = 500, myKills = 0, myDowns = 0, myRevives = 0;
    let perks = { revive: false, jugg: false, double: false, speed: false, stamina: false };
    let soloRevivesUsed = 0;

    let sensitivity = parseFloat(sensSlider.value) || 1.3;
    let isLocked = false, isAiming = false, isLeftDown = false, matchEnded = false;
    let lastFireAt = 0, reloadUntil = 0, reloadDur = 1000, gunRecoil = 0, flashUntil = 0;
    let knifeProg = 0, lastKnifeAt = 0;
    let lastMaxAmmoPulse = 0, lastSeenWave = 1, lastNetSync = 0, lastHostSimSync = 0;
    let reviveHoldTime = 0, reviveTargetId = null;
    let recordSaved = false;

    const keys = {};
    const remoteMeshes = new Map();
    const zombieMeshes = new Map();
    const dropMeshes = new Map();
    const tracersFX = [];
    const explosionsFX = [];
    const seenTracers = new Set();
    const seenZHits = new Set();
    const seenRevives = new Set();
    const raycaster = new THREE.Raycaster();

    // Simulation horde (pilotée par l'hôte)
    const hostZombies = new Map();
    let hostWave = 1, hostWaveTotal = initialState.waveTotal || 6, hostWaveSpawned = 0, hostWaveKilled = 0;
    let hostNextSpawnAt = performance.now() + 1800, hostNextWaveAt = 0;

    let toastTimer = null, hitmTimer = null, hurtTimer = null;
    function showToast(msg, col = "#facc15") {
      hudToast.textContent = msg; hudToast.style.color = col;
      hudToast.classList.add("show");
      clearTimeout(toastTimer); toastTimer = setTimeout(() => hudToast.classList.remove("show"), 1900);
    }
    function triggerHitm(crit) {
      hudHitm.classList.toggle("crit", crit); hudHitm.classList.add("show");
      fx.hit(crit);
      clearTimeout(hitmTimer); hitmTimer = setTimeout(() => hudHitm.classList.remove("show"), 140);
    }
    function flashHurt() {
      hurtVig.classList.add("show");
      clearTimeout(hurtTimer); hurtTimer = setTimeout(() => hurtVig.classList.remove("show"), 260);
    }

    function updateWeaponUI() {
      const s = curSlot(), d = curDef();
      fpGun.userData.applyWeapon(d, s.pap);
      hudWname.textContent = `${s.pap ? "✨ " : ""}${d.name}${s.pap ? " PaP" : ""} (${d.cat})`;
      hudWname.classList.toggle("pap", s.pap);
      hudAmmo.textContent = performance.now() < reloadUntil ? "RECHARGEMENT..." : `${s.ammo} / ${s.reserve}`;
      hudAmmo.style.color = s.ammo <= Math.ceil(s.magMax * 0.25) ? "#ef4444" : "#facc15";
      hudSlots.innerHTML = weaponSlots.map((sl, i) => {
        const wd = WEAPON_BY_ID[sl.id];
        return `<span class="zm-slot-pill ${i === activeSlot ? "active" : ""}">[${i + 1}] ${ctx.esc(wd.name)}${sl.pap ? " ✨" : ""}</span>`;
      }).join("");
    }

    function updateHpPerksUI() {
      myMaxHp = perks.jugg ? 250 : 100;
      if (myStatus === "down") {
        const rem = Math.max(0, Math.ceil((BLEEDOUT_MS - (Date.now() - downAt)) / 1000));
        hudHpLbl.textContent = `🆘 À TERRE (${rem}s)`;
        hudHpTxt.textContent = "RAMPANT";
        hudHpFill.style.width = `${(rem / 25) * 100}%`;
        hudHpFill.style.background = "#ef4444";
      } else if (myStatus === "dead") {
        hudHpLbl.textContent = "💀 SPECTATEUR";
        hudHpTxt.textContent = "Prochaine manche";
        hudHpFill.style.width = "0%";
      } else {
        hudHpLbl.textContent = isCrouching ? "🥷 ACCROUPI" : "❤️ SANTÉ";
        hudHpTxt.textContent = `${Math.round(myHp)} / ${myMaxHp}`;
        hudHpFill.style.width = `${Math.max(0, Math.min(100, (myHp / myMaxHp) * 100))}%`;
        hudHpFill.style.background = myHp > myMaxHp * 0.5 ? "#22c55e" : (myHp > myMaxHp * 0.25 ? "#f59e0b" : "#ef4444");
      }
      const pList = [];
      if (perks.revive) pList.push(`<span class="zm-perk-ic" style="--pc:#38bdf8;">💙 Revive</span>`);
      if (perks.jugg) pList.push(`<span class="zm-perk-ic" style="--pc:#ef4444;">❤️ 250 HP</span>`);
      if (perks.double) pList.push(`<span class="zm-perk-ic" style="--pc:#f97316;">🔥 Dégâts x2</span>`);
      if (perks.speed) pList.push(`<span class="zm-perk-ic" style="--pc:#10b981;">🔄 Recharge</span>`);
      if (perks.stamina) pList.push(`<span class="zm-perk-ic" style="--pc:#22c55e;">⚡ Vitesse</span>`);
      hudPerks.innerHTML = pList.join("");
    }

    function syncMyStats() {
      if (!amInRoster) return;
      ctx.updateData(`stats/${ctx.myId}`, {
        points: Math.round(myPoints), kills: myKills, downs: myDowns, revives: myRevives
      });
    }

    function addPoints(amount) {
      const mult = (latestState?.doubleUntil || 0) > Date.now() ? 2 : 1;
      myPoints += Math.round(amount * mult);
      syncMyStats();
    }

    function spendPoints(cost) {
      if (myPoints < cost) { showToast(`❌ Pas assez de points (${cost} pts requis)`, "#ef4444"); return false; }
      myPoints -= cost;
      syncMyStats();
      return true;
    }

    function syncMyPose(force = false) {
      if (!amInRoster || matchEnded) return;
      const now = performance.now();
      if (!force && now - lastNetSync < 75) return;
      lastNetSync = now;
      ctx.updateData(`playersState/${ctx.myId}`, {
        x: Math.round(pos.x * 100) / 100,
        y: Math.round(pos.y * 100) / 100,
        z: Math.round(pos.z * 100) / 100,
        yaw: Math.round(yaw * 1000) / 1000,
        hp: Math.round(myHp), maxHp: myMaxHp, status: myStatus, downAt, ts: Date.now()
      });
    }

    function switchWeapon(idx) {
      if (weaponSlots.length < 2) return;
      const next = (idx + weaponSlots.length) % weaponSlots.length;
      if (next === activeSlot) return;
      activeSlot = next;
      reloadUntil = 0;
      updateWeaponUI();
    }

    function startReload() {
      const s = curSlot(), d = curDef();
      if (performance.now() < reloadUntil || s.ammo >= s.magMax || s.reserve <= 0) return;
      reloadDur = (perks.speed ? d.rel * 0.5 : d.rel) * 1000;
      reloadUntil = performance.now() + reloadDur;
      updateWeaponUI();
    }

    // --- EFFETS VISUELS : TRACERS & EXPLOSIONS ---
    function spawnTracer(from, to, color) {
      const geo = new THREE.BufferGeometry().setFromPoints([from.clone(), to.clone()]);
      const mat = new THREE.LineBasicMaterial({ color: color || "#facc15", transparent: true, opacity: 0.95 });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      tracersFX.push({ line, bornAt: performance.now(), dur: 110 });
    }

    function spawnExplosion(pt, radius, color) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(1, 12, 10),
        new THREE.MeshBasicMaterial({ color: color || "#f97316", transparent: true, opacity: 0.72 })
      );
      m.position.copy(pt); m.scale.set(0.3, 0.3, 0.3);
      scene.add(m);
      explosionsFX.push({ mesh: m, radius, bornAt: performance.now(), dur: 320 });
    }

    // --- TIR HITSCAN (33 ARMES + EFFETS SPÉCIAUX) ---
    function sendZombieDamage(zId, dmg, headshot, special, pullPos = null) {
      const hid = `zh_${ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      ctx.setData(`zHits/${hid}`, {
        id: hid, zId, fromId: ctx.myId, dmg: Math.round(dmg),
        headshot: Boolean(headshot), special: special || null,
        px: pullPos ? Math.round(pullPos.x * 10) / 10 : null,
        pz: pullPos ? Math.round(pullPos.z * 10) / 10 : null,
        ts: Date.now()
      });
    }

    function fireWeapon() {
      const nowPerf = performance.now();
      if (!isLocked || matchEnded || myStatus === "dead" || nowPerf < reloadUntil) return;

      // Si à terre, tire au M1911 de secours (munitions infinies lentes)
      const isDowned = myStatus === "down";
      const s = curSlot();
      const d = isDowned ? WEAPON_BY_ID.m1911 : curDef();
      const rpm = d.rpm * (perks.double ? 1.2 : 1.0);
      if (nowPerf - lastFireAt < (60000 / rpm)) return;

      if (!isDowned) {
        if (s.ammo <= 0) { startReload(); return; }
        s.ammo--;
        updateWeaponUI();
        if (s.ammo === 0 && s.reserve > 0) setTimeout(startReload, 120);
      }

      lastFireAt = nowPerf;
      gunRecoil = 1.0;
      flashUntil = nowPerf + 55;
      fx.shoot(d);

      const insta = (latestState?.instaUntil || 0) > Date.now();
      const baseDmg = insta ? 9999 : d.dmg * (s.pap && !isDowned ? 2.2 : 1.0) * (perks.double ? 2.0 : 1.0);
      const maxRange = d.range || 75;
      const spread = isAiming ? d.spr * 0.35 : d.spr;
      const origin = camera.position.clone();
      const baseDir = new THREE.Vector3();
      camera.getWorldDirection(baseDir);

      let firstEnd = null;
      const damagedThisShot = new Set();

      for (let p = 0; p < (d.pel || 1); p++) {
        const dir = baseDir.clone();
        dir.x += (Math.random() - 0.5) * spread * 2;
        dir.y += (Math.random() - 0.5) * spread * 2;
        dir.z += (Math.random() - 0.5) * spread * 2;
        dir.normalize();

        // Distance au mur
        raycaster.set(origin, dir);
        raycaster.far = maxRange;
        const wHits = raycaster.intersectObjects(worldMeshes, false);
        const wallDist = wHits.length > 0 ? wHits[0].distance : maxRange;
        const endPt = origin.clone().addScaledVector(dir, wallDist);
        if (!firstEnd) firstEnd = endPt;

        // Test zombies touchés le long du rayon
        const hits = [];
        for (const [zid, zm] of zombieMeshes.entries()) {
          if (!zm.visible) continue;
          const zp = zm.position;
          const sc = zm.userData.isBoss ? 1.48 : 1.0;
          const bodyC = new THREE.Vector3(zp.x, zp.y + 1.0 * sc, zp.z);
          const headC = new THREE.Vector3(zp.x, zp.y + 1.62 * sc, zp.z);
          const tB = bodyC.clone().sub(origin).dot(dir);
          if (tB < 0 || tB > wallDist) continue;
          const dHead = origin.clone().addScaledVector(dir, Math.max(0, headC.clone().sub(origin).dot(dir))).distanceTo(headC);
          const dBody = origin.clone().addScaledVector(dir, tB).distanceTo(bodyC);
          if (dHead <= 0.42 * sc) hits.push({ zid, dist: tB, head: true, pt: headC });
          else if (dBody <= 0.65 * sc) hits.push({ zid, dist: tB, head: false, pt: bodyC });
        }
        hits.sort((a, b) => a.dist - b.dist);

        const maxTargets = d.pierce || 1;
        let hitPt = endPt;
        for (let hIdx = 0; hIdx < Math.min(maxTargets, hits.length); hIdx++) {
          const h = hits[hIdx];
          hitPt = h.pt;
          const dmg = h.head ? baseDmg * 1.85 : baseDmg;
          triggerHitm(h.head || Boolean(d.special));
          if (!damagedThisShot.has(h.zid)) {
            damagedThisShot.add(h.zid);
            addPoints(10);
          }
          sendZombieDamage(h.zid, dmg, h.head, d.special);

          // Wunderwaffe : éclairs en chaîne vers 5 zombies proches !
          if (d.special === "chain") {
            let chainCount = 0;
            for (const [ozId, ozm] of zombieMeshes.entries()) {
              if (!ozm.visible || ozId === h.zid || chainCount >= 5) continue;
              const op = ozm.position.clone().add(new THREE.Vector3(0, 1.1, 0));
              if (op.distanceTo(h.pt) <= 8.5) {
                spawnTracer(h.pt, op, "#38bdf8");
                sendZombieDamage(ozId, baseDmg * 0.9, false, "chain");
                chainCount++;
              }
            }
          }
        }

        // Dégâts de zone (RPG, Ray Gun, Zeus, Bazooka Fécal, Trou Noir, Cryo, Flammes)
        if (d.splash) {
          spawnExplosion(hitPt, d.splash * 0.55, d.tr);
          for (const [ozId, ozm] of zombieMeshes.entries()) {
            if (!ozm.visible) continue;
            const op = ozm.position.clone().add(new THREE.Vector3(0, 1.0, 0));
            const dist = op.distanceTo(hitPt);
            if (dist <= d.splash) {
              const factor = Math.max(0.4, 1 - dist / (d.splash + 1));
              triggerHitm(d.special === "vortex");
              sendZombieDamage(ozId, baseDmg * factor, false, d.special, d.special === "vortex" ? hitPt : null);
            }
          }
        }

        const gunOrigin = origin.clone().addScaledVector(dir, 0.7).add(new THREE.Vector3(0, -0.15, 0));
        spawnTracer(gunOrigin, hitPt, s.pap ? "#e879f9" : d.tr);
      }

      // Diffuse un seul tracer léger pour les coéquipiers (sans surcharger Firebase)
      if (firstEnd && Math.random() < (d.rpm > 700 ? 0.35 : 0.9)) {
        const tid = `t_${ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 4)}`;
        ctx.setData(`tracers/${tid}`, {
          id: tid, fromId: ctx.myId,
          x1: Math.round(origin.x * 10) / 10, y1: Math.round((origin.y - 0.15) * 10) / 10, z1: Math.round(origin.z * 10) / 10,
          x2: Math.round(firstEnd.x * 10) / 10, y2: Math.round(firstEnd.y * 10) / 10, z2: Math.round(firstEnd.z * 10) / 10,
          col: s.pap ? "#e879f9" : d.tr, ts: Date.now()
        });
      }
    }

    // --- CUT CORPS À CORPS (V) ---
    function performKnife() {
      const nowPerf = performance.now();
      if (!isLocked || myStatus !== "alive" || matchEnded || nowPerf - lastKnifeAt < 550) return;
      lastKnifeAt = nowPerf; knifeProg = 1.0; fx.knife();
      const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
      const insta = (latestState?.instaUntil || 0) > Date.now();
      for (const [zid, zm] of zombieMeshes.entries()) {
        if (!zm.visible) continue;
        const zc = zm.position.clone().add(new THREE.Vector3(0, 1.0, 0));
        const toZ = zc.sub(camera.position);
        if (toZ.length() <= 3.3 && fwd.dot(toZ.normalize()) > 0.45) {
          triggerHitm(true);
          addPoints(15);
          sendZombieDamage(zid, insta ? 9999 : 145, true, "knife");
          break;
        }
      }
    }

    // --- INTERACTION [E] : PORTES, BOÎTE MYSTÈRE, ATOUTS, PACK-A-PUNCH ---
    function findNearestInteractable() {
      if (myStatus !== "alive") return null;
      const unlocked = latestState?.unlockedDoors || {};

      // 1. Coéquipier à terre prioritaire
      for (const [pid, rm] of remoteMeshes.entries()) {
        if (rm.visible && rm.userData.status === "down") {
          if (rm.position.distanceTo(pos) <= 3.1) {
            const info = latestState?.roster?.[pid];
            return { kind: "revive", pid, name: info?.name || "Allié" };
          }
        }
      }

      // 2. Portes verrouillées
      let best = null, bestDist = 3.6;
      for (const d of DOORS_DEF) {
        if (unlocked[d.id]) continue;
        const dist = Math.hypot(pos.x - d.x, pos.z - d.z);
        if (dist < bestDist) { bestDist = dist; best = { kind: "door", def: d }; }
      }
      if (best) return best;

      // 3. Stations (Boîte, Atouts, Munitions, Pack-a-Punch)
      for (const st of STATIONS_DEF) {
        const dist = Math.hypot(pos.x - st.x, pos.z - st.z);
        if (dist < 3.4) return { kind: "station", def: st };
      }
      return null;
    }

    function handleInteractTap() {
      const target = findNearestInteractable();
      if (!target || target.kind === "revive") return;

      if (target.kind === "door") {
        const d = target.def;
        if (!spendPoints(d.cost)) return;
        fx.buy();
        ctx.setData(`unlockedDoors/${d.id}`, true);
        showToast(`🔓 ${d.name} ouverte !`, "#22c55e");
        return;
      }

      const st = target.def;
      if (st.type === "box") {
        if (!spendPoints(st.cost)) return;
        fx.buy();
        const heldIds = new Set(weaponSlots.map((w) => w.id));
        const pool = WEAPONS.filter((w) => w.id !== "m1911" && !heldIds.has(w.id));
        const picked = pool[Math.floor(Math.random() * pool.length)] || WEAPONS[1];
        const newSlot = makeWeaponSlot(picked.id, false);
        if (weaponSlots.length < 2) {
          weaponSlots.push(newSlot);
          activeSlot = 1;
        } else {
          weaponSlots[activeSlot] = newSlot;
        }
        reloadUntil = 0;
        updateWeaponUI();
        showToast(`🎁 BOÎTE MYSTÈRE : ${picked.name} (${picked.cat}) !`, picked.tr || "#facc15");
      } else if (st.type === "perk") {
        if (perks[st.perk]) { showToast(`✅ Tu as déjà ${st.name} !`, "#94a3b8"); return; }
        if (st.perk === "revive" && Object.keys(latestState?.roster || {}).length === 1 && soloRevivesUsed >= 3) {
          showToast("❌ Limite de 3 Quick Revive en solo atteinte", "#ef4444"); return;
        }
        if (!spendPoints(st.cost)) return;
        fx.buy();
        perks[st.perk] = true;
        if (st.perk === "jugg") { myMaxHp = 250; myHp = 250; }
        updateHpPerksUI();
        syncMyPose(true);
        showToast(`${st.icon} ${st.name} acheté !`, st.color);
      } else if (st.type === "ammo") {
        if (!spendPoints(st.cost)) return;
        fx.buy();
        weaponSlots.forEach((sl) => { sl.ammo = sl.magMax; sl.reserve = sl.resMax; });
        updateWeaponUI();
        showToast("📦 Munitions rechargées au maximum !", "#facc15");
      } else if (st.type === "pap") {
        const s = curSlot();
        if (s.pap) { showToast("✨ Cette arme est déjà Pack-a-Punch !", "#c084fc"); return; }
        if (!spendPoints(st.cost)) return;
        fx.buy();
        const upgraded = makeWeaponSlot(s.id, true);
        weaponSlots[activeSlot] = upgraded;
        reloadUntil = 0;
        updateWeaponUI();
        showToast(`✨ ${curDef().name} PACK-A-PUNCH ! Dégâts x2,2 !`, "#e879f9");
      }
    }

    // --- COLLISIONS & MOUVEMENT ---
    function movePlayer(dx, dz, dt) {
      let nx = pos.x + dx;
      for (const b of colliders) {
        if (!b.active) continue;
        if (nx + PLAYER_RADIUS > b.minX && nx - PLAYER_RADIUS < b.maxX && pos.z + PLAYER_RADIUS > b.minZ && pos.z - PLAYER_RADIUS < b.maxZ && pos.y < b.maxY) {
          nx = pos.x; break;
        }
      }
      pos.x = Math.max(-MAP_HALF + 1.2, Math.min(MAP_HALF - 1.2, nx));

      let nz = pos.z + dz;
      for (const b of colliders) {
        if (!b.active) continue;
        if (pos.x + PLAYER_RADIUS > b.minX && pos.x - PLAYER_RADIUS < b.maxX && nz + PLAYER_RADIUS > b.minZ && nz - PLAYER_RADIUS < b.maxZ && pos.y < b.maxY) {
          nz = pos.z; break;
        }
      }
      pos.z = Math.max(-MAP_HALF + 1.2, Math.min(MAP_HALF - 1.2, nz));

      vy -= GRAVITY * dt;
      pos.y += vy * dt;
      if (pos.y <= 0) { pos.y = 0; vy = 0; onGround = true; }
    }

    // --- PRISE DE DÉGÂTS & PASSAGE À TERRE ---
    function takeZombieHit(dmg) {
      const now = Date.now();
      if (myStatus !== "alive" || matchEnded || now < invulnUntil) return;
      lastHitAt = now;
      myHp = Math.max(0, myHp - dmg);
      flashHurt(); fx.hurt();
      if (myHp <= 0) {
        myStatus = "down";
        downAt = now;
        myDowns++;
        isAiming = false;
        syncMyStats();
        const solo = Object.keys(latestState?.roster || {}).length <= 1;
        if (solo && perks.revive) {
          showToast("💙 QUICK REVIVE — Auto-réanimation en cours (4s) !", "#38bdf8");
        } else {
          showToast("🆘 TU ES À TERRE ! Un allié peut te réanimer avec [E] !", "#ef4444");
        }
      }
      updateHpPerksUI();
      syncMyPose(true);
    }

    // --- IA DE LA HORDE (EXÉCUTÉE UNIQUEMENT PAR L'HÔTE) ---
    function getZombieSpawnPoint(unlocked) {
      const spots = [[-9, -9], [9, -9], [-9, 9], [9, 9]];
      if (unlocked.door_n) spots.push([-6, -28], [6, -28], [0, -24]);
      if (unlocked.door_e) spots.push([28, -8], [28, 8], [24, 0]);
      if (unlocked.door_w) spots.push([-28, -8], [-28, 8], [-24, 0]);
      if (unlocked.door_s) spots.push([-6, 28], [6, 28], [0, 24]);
      const pick = spots[Math.floor(Math.random() * spots.length)];
      return { x: pick[0] + (Math.random() - 0.5) * 2, z: pick[1] + (Math.random() - 0.5) * 2 };
    }

    function steerZombie(z, tx, tz, dt) {
      const inCenter = (x, zc) => Math.abs(x) < 10.4 && Math.abs(zc) < 10.4;
      let gx = tx, gz = tz;
      const zIn = inCenter(z.x, z.z);
      const tIn = inCenter(tx, tz);
      const unlocked = latestState?.unlockedDoors || {};

      if (zIn !== tIn) {
        // Passe par la porte ouverte la plus logique
        const candidates = [];
        if (unlocked.door_n) candidates.push({ x: 0, z: -11 });
        if (unlocked.door_s) candidates.push({ x: 0, z: 11 });
        if (unlocked.door_w) candidates.push({ x: -11, z: 0 });
        if (unlocked.door_e) candidates.push({ x: 11, z: 0 });
        if (candidates.length > 0) {
          candidates.sort((a, b) => (Math.hypot(a.x - tx, a.z - tz) + Math.hypot(a.x - z.x, a.z - z.z)) - (Math.hypot(b.x - tx, b.z - tz) + Math.hypot(b.x - z.x, b.z - z.z)));
          const d = candidates[0];
          if (Math.hypot(d.x - z.x, d.z - z.z) > 1.4) { gx = d.x; gz = d.z; }
        }
      }

      const dx = gx - z.x, dz = gz - z.z;
      const len = Math.hypot(dx, dz) || 1;
      const spd = z.speed * (Date.now() < (z.slowUntil || 0) ? 0.3 : 1.0);
      const vx = (dx / len) * spd * dt;
      const vz = (dz / len) * spd * dt;

      let nx = z.x + vx;
      for (const b of colliders) {
        if (!b.active) continue;
        if (nx + 0.45 > b.minX && nx - 0.45 < b.maxX && z.z + 0.45 > b.minZ && z.z - 0.45 < b.maxZ) { nx = z.x; break; }
      }
      z.x = Math.max(-MAP_HALF + 1, Math.min(MAP_HALF - 1, nx));

      let nz = z.z + vz;
      for (const b of colliders) {
        if (!b.active) continue;
        if (z.x + 0.45 > b.minX && z.x - 0.45 < b.maxX && nz + 0.45 > b.minZ && nz - 0.45 < b.maxZ) { nz = z.z; break; }
      }
      z.z = Math.max(-MAP_HALF + 1, Math.min(MAP_HALF - 1, nz));
      z.yaw = Math.atan2(-dx, -dz);
    }

    function hostTickZombies(nowPerf, dt) {
      if (!ctx.isHost() || matchEnded || !latestState) return;
      const nowDate = Date.now();
      const pStates = latestState.playersState || {};
      const connected = ctx.getPlayers();
      const aliveTargets = Object.entries(latestState.roster || {})
        .filter(([pid]) => connected[pid] && pStates[pid]?.status === "alive")
        .map(([pid]) => ({ id: pid, x: pStates[pid].x, z: pStates[pid].z }));

      // Vérifie GAME OVER (plus aucun joueur debout et aucun en cours d'auto-revive solo)
      const activePlayers = Object.entries(latestState.roster || {}).filter(([pid]) => connected[pid]);
      const anyAliveOrSoloReviving = activePlayers.some(([pid]) => {
        const ps = pStates[pid];
        if (!ps) return false;
        if (ps.status === "alive") return true;
        if (activePlayers.length === 1 && ps.status === "down" && perks.revive) return true;
        return false;
      });
      if (activePlayers.length > 0 && !anyAliveOrSoloReviving) {
        triggerGameOver();
        return;
      }

      // Transition vers manche suivante
      if (hostWaveKilled >= hostWaveTotal) {
        if (!hostNextWaveAt) {
          hostNextWaveAt = nowPerf + 4200;
          ctx.updateData("", { nextWaveAt: nowDate + 4200 });
        } else if (nowPerf >= hostNextWaveAt) {
          hostWave++;
          hostWaveSpawned = 0;
          hostWaveKilled = 0;
          hostWaveTotal = 5 + hostWave * 4 + Math.max(0, activePlayers.length - 1) * 3;
          hostNextWaveAt = 0;
          hostZombies.clear();
          ctx.updateData("", {
            wave: hostWave, waveTotal: hostWaveTotal, waveSpawned: 0, waveKilled: 0,
            nextWaveAt: 0, zombies: null, zHits: null
          });
        }
        return;
      }

      // Spawn progressif
      if (hostZombies.size < MAX_ACTIVE_ZOMBIES && hostWaveSpawned < hostWaveTotal && nowPerf >= hostNextSpawnAt) {
        const isBoss = (hostWave % 5 === 0) && (hostWaveSpawned === hostWaveTotal - 1);
        const sp = getZombieSpawnPoint(latestState.unlockedDoors || {});
        const baseHp = 65 + (hostWave - 1) * 38;
        const zid = `z_${hostWave}_${hostWaveSpawned}`;
        hostZombies.set(zid, {
          id: zid,
          x: sp.x, z: sp.z, yaw: 0,
          hp: isBoss ? Math.round(baseHp * 4.5) : baseHp,
          maxHp: isBoss ? Math.round(baseHp * 4.5) : baseHp,
          speed: (3.3 + Math.min(3.8, (hostWave - 1) * 0.28)) * (isBoss ? 1.12 : (0.9 + Math.random() * 0.25)),
          isBoss, slowUntil: 0
        });
        hostWaveSpawned++;
        hostNextSpawnAt = nowPerf + Math.max(450, 1400 - hostWave * 70);
      }

      // Déplacement vers le survivant le plus proche
      for (const z of hostZombies.values()) {
        if (aliveTargets.length === 0) continue;
        let bestT = aliveTargets[0], bestD = Infinity;
        for (const t of aliveTargets) {
          const d = Math.hypot(t.x - z.x, t.z - z.z);
          if (d < bestD) { bestD = d; bestT = t; }
        }
        steerZombie(z, bestT.x, bestT.z, dt);
      }

      // Synchro groupée toutes les 210 ms
      if (nowPerf - lastHostSimSync >= 210) {
        lastHostSimSync = nowPerf;
        const zOut = {};
        for (const [id, z] of hostZombies.entries()) {
          zOut[id] = {
            id, x: Math.round(z.x * 10) / 10, z: Math.round(z.z * 10) / 10,
            yaw: Math.round(z.yaw * 100) / 100, hp: Math.round(z.hp),
            isBoss: z.isBoss, frozen: nowDate < (z.slowUntil || 0)
          };
        }
        ctx.updateData("", { zombies: zOut, waveSpawned: hostWaveSpawned, waveKilled: hostWaveKilled });
      }
    }

    function maybeSpawnDrop(x, z, force = false) {
      if (!force && Math.random() > 0.13) return;
      const types = ["maxammo", "insta", "double", "nuke"];
      const type = types[Math.floor(Math.random() * types.length)];
      const did = `dr_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      ctx.setData(`drops/${did}`, { id: did, type, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, exp: Date.now() + 20000 });
    }

    async function triggerGameOver() {
      if (matchEnded) return;
      await ctx.updateData("", { phase: "ended" });

      if (ctx.isHost() && !recordSaved && ctx.saveRecord) {
        recordSaved = true;
        const stats = latestState?.stats || {};
        const roster = latestState?.roster || {};
        const names = Object.values(roster).map((p) => p.name);
        const totalKills = Object.values(stats).reduce((s, x) => s + (x.kills || 0), 0);
        const wave = latestState?.wave || hostWave;
        const recId = `zm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        ctx.saveRecord("zombies", recId, {
          mapId: mapCfg.id,
          mapName: mapCfg.name,
          wave,
          totalKills,
          title: `${mapCfg.icon} ${mapCfg.name} — ${names.join(", ")}`,
          scoreLabel: `Manche ${wave} (${totalKills} kills)`,
          detail: Object.entries(roster).map(([pid, p]) => `${p.name}: ${stats[pid]?.kills || 0} kills`).join(" • "),
          sortValue: wave * 100000 + totalKills,
          ts: Date.now()
        });
      }
    }

    // --- SYNCHRO FIREBASE ---
    function handleStateUpdate(st) {
      if (!st) return;

      // Changement de manche (respawn des morts + effet sonore)
      if (st.wave && st.wave !== lastSeenWave) {
        lastSeenWave = st.wave;
        fx.wave();
        showToast(`🧟 MANCHE ${st.wave}${st.wave % 5 === 0 ? " — ATTENTION BOSS !" : ""}`, "#ef4444");
        if (amInRoster && myStatus === "dead") {
          myStatus = "alive"; myHp = 100; myMaxHp = 100;
          perks = { revive: false, jugg: false, double: false, speed: false, stamina: false };
          weaponSlots = [makeWeaponSlot("m1911", false)]; activeSlot = 0;
          pos.set(0, 0, 2); myPoints = Math.max(myPoints, 500);
          updateWeaponUI(); updateHpPerksUI(); syncMyPose(true); syncMyStats();
        }
      }

      // Munitions Max global
      if (st.maxAmmoPulse && st.maxAmmoPulse > lastMaxAmmoPulse) {
        lastMaxAmmoPulse = st.maxAmmoPulse;
        weaponSlots.forEach((sl) => { sl.ammo = sl.magMax; sl.reserve = sl.resMax; });
        updateWeaponUI();
        showToast("📦 MUNITIONS MAX !", "#facc15");
      }

      // Portes ouvertes
      const unlocked = st.unlockedDoors || {};
      for (const [did, obj] of doorObjects.entries()) {
        const isOpen = Boolean(unlocked[did]);
        obj.mesh.visible = !isOpen;
        obj.col.active = !isOpen;
      }

      // Coéquipiers 3D
      const pStates = st.playersState || {};
      const connected = ctx.getPlayers();
      Object.entries(st.roster || {}).forEach(([pid, info]) => {
        if (pid === ctx.myId) return;
        const ps = pStates[pid];
        const show = Boolean(connected[pid] && ps && ps.status !== "dead");
        if (!show) { if (remoteMeshes.has(pid)) remoteMeshes.get(pid).visible = false; return; }
        let rm = remoteMeshes.get(pid);
        if (!rm) {
          rm = createRemotePlayerMesh(info);
          rm.position.set(ps.x, 0, ps.z);
          scene.add(rm); remoteMeshes.set(pid, rm);
        }
        rm.visible = true;
        rm.userData.targetPos.set(ps.x, ps.status === "down" ? -0.65 : 0, ps.z);
        rm.userData.targetYaw = ps.yaw || 0;
        rm.userData.status = ps.status;
        rm.userData.helpTag.visible = ps.status === "down";
      });

      // Signaux de réanimation reçus
      Object.values(st.revives || {}).forEach((rv) => {
        if (seenRevives.has(rv.id)) return;
        seenRevives.add(rv.id);
        if (rv.toId === ctx.myId && myStatus === "down" && Date.now() - (rv.ts || 0) < 8000) {
          myStatus = "alive"; myHp = myMaxHp; invulnUntil = Date.now() + 2500;
          updateHpPerksUI(); syncMyPose(true);
          showToast(`💙 Réanimé par ${rv.fromName} !`, "#38bdf8");
        }
      });

      // Zombies 3D
      const zMap = st.zombies || {};
      const zIds = new Set(Object.keys(zMap));
      for (const [zid, zm] of zombieMeshes.entries()) {
        if (!zIds.has(zid)) { scene.remove(zm); zombieMeshes.delete(zid); }
      }
      for (const [zid, z] of Object.entries(zMap)) {
        let zm = zombieMeshes.get(zid);
        if (!zm) {
          zm = createZombieMesh(Boolean(z.isBoss));
          zm.position.set(z.x, 0, z.z);
          scene.add(zm); zombieMeshes.set(zid, zm);
        }
        zm.visible = true;
        zm.userData.targetPos.set(z.x, 0, z.z);
        zm.userData.targetYaw = z.yaw || 0;
        zm.userData.frozen = Boolean(z.frozen);
      }

      // Traitement des dégâts zombies (Hôte uniquement)
      if (ctx.isHost() && st.phase === "playing") {
        Object.values(st.zHits || {}).forEach((h) => {
          if (seenZHits.has(h.id)) return;
          seenZHits.add(h.id);
          const z = hostZombies.get(h.zId);
          if (!z) return;
          if (h.special === "freeze" || h.special === "toxic") z.slowUntil = Date.now() + 4000;
          if (h.special === "vortex" && typeof h.px === "number") {
            z.x += (h.px - z.x) * 0.72; z.z += (h.pz - z.z) * 0.72;
          }
          z.hp -= (h.dmg || 30);
          if (z.hp <= 0) {
            hostZombies.delete(h.zId);
            hostWaveKilled++;
            maybeSpawnDrop(z.x, z.z, z.isBoss);
            // Attribue points + kill au tireur
            const mult = (latestState?.doubleUntil || 0) > Date.now() ? 2 : 1;
            const bonus = (h.special === "knife" ? 130 : (h.headshot ? 100 : 60)) * (z.isBoss ? 5 : 1) * mult;
            if (h.fromId === ctx.myId) {
              myKills++; myPoints += bonus; syncMyStats();
            } else {
              const curSt = latestState?.stats?.[h.fromId] || { points: 500, kills: 0, downs: 0, revives: 0 };
              ctx.updateData(`stats/${h.fromId}`, {
                points: (curSt.points || 0) + bonus,
                kills: (curSt.kills || 0) + 1
              });
            }
          }
        });
      } else if (st.stats?.[ctx.myId]) {
        // Les non-hôtes récupèrent les kills / bonus crédités par l'hôte
        const remoteSt = st.stats[ctx.myId];
        if ((remoteSt.kills || 0) > myKills) {
          const diffPts = (remoteSt.points || 0) - myPoints;
          if (diffPts > 0) myPoints = remoteSt.points;
          myKills = remoteSt.kills;
        }
      }

      // Bonus au sol (Drops)
      const dropsData = st.drops || {};
      const dIds = new Set(Object.keys(dropsData));
      for (const [did, dm] of dropMeshes.entries()) {
        if (!dIds.has(did)) { scene.remove(dm); dropMeshes.delete(did); }
      }
      for (const [did, d] of Object.entries(dropsData)) {
        if (Date.now() > (d.exp || 0)) continue;
        if (!dropMeshes.has(did)) {
          const meta = DROP_META[d.type] || DROP_META.maxammo;
          const g = new THREE.Group();
          g.position.set(d.x, 0.85, d.z);
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: meta.hex }));
          const sp = createLabelSprite(meta.label, meta.color);
          sp.position.y = 1.0;
          g.add(orb, sp);
          g.userData = { drop: d, orb };
          scene.add(g); dropMeshes.set(did, g);
        }
      }

      // Tracers des coéquipiers
      Object.values(st.tracers || {}).forEach((t) => {
        if (seenTracers.has(t.id) || t.fromId === ctx.myId) return;
        seenTracers.add(t.id);
        if (Date.now() - (t.ts || 0) < 1500) {
          spawnTracer(new THREE.Vector3(t.x1, t.y1, t.z1), new THREE.Vector3(t.x2, t.y2, t.z2), t.col);
        }
      });

      // Scoreboard HUD permanent
      const remZ = Math.max(0, (st.waveTotal || 0) - (st.waveKilled || 0));
      const rosterArr = Object.values(st.roster || {});
      const rows = rosterArr.map((p) => {
        const ps = pStates[p.id] || {};
        const stP = p.id === ctx.myId ? { points: myPoints, kills: myKills } : (st.stats?.[p.id] || { points: 0, kills: 0 });
        const icon = ps.status === "down" ? "🆘" : (ps.status === "dead" ? "💀" : "🟢");
        return `
          <div class="zm-sb-row ${p.id === ctx.myId ? "me" : ""}">
            <span>${icon} ${ctx.esc(p.name)} <small style="color:#94a3b8;">(${stP.kills || 0}k)</small></span>
            <span class="zm-sb-pts">${Math.round(stP.points || 0)} pts</span>
          </div>
        `;
      }).join("");

      hudSb.innerHTML = `
        <div class="zm-wave-row">
          <span class="zm-wave-num">MANCHE ${st.wave || 1}</span>
          <span style="font-size:0.78rem;color:#cbd5e1;font-weight:700;">🧟 ${remZ} restants</span>
        </div>
        ${rows}
      `;

      // Fin de partie (GAME OVER)
      const isHost = ctx.isHost();
      tbRematch.classList.toggle("hidden", !isHost);
      tbSetup.classList.toggle("hidden", !isHost);

      if (st.phase === "ended" && !matchEnded) {
        matchEnded = true;
        isAiming = false; isLeftDown = false;
        if (document.pointerLockElement) { try { document.exitPointerLock(); } catch {} }
        ovTitle.textContent = `💀 GAME OVER — MANCHE ${st.wave || 1}`;
        ovSub.innerHTML = `Score enregistré dans les <strong>🏆 Records All-Time</strong> !`;
        ovRecap.innerHTML = rosterArr.map((p) => {
          const stP = st.stats?.[p.id] || {};
          return `<div style="display:flex;justify-content:space-between;padding:3px 0;">
            <strong>${ctx.esc(p.name)}</strong>
            <span>🧟 ${stP.kills || 0} kills • 💙 ${stP.revives || 0} revives • 💰 ${stP.points || 0} pts</span>
          </div>`;
        }).join("");
        ovRecap.classList.remove("hidden");
        sensRow.style.display = "none";
        playBtn.classList.add("hidden");
        ovRematch.classList.toggle("hidden", !isHost);
        ovSetup.classList.toggle("hidden", !isHost);
        overlay.classList.remove("hidden");
      }
    }

    // --- ÉVÉNEMENTS ---
    function requestLock() {
      if (matchEnded) return;
      try { const p = renderer.domElement.requestPointerLock(); if (p?.catch) p.catch(() => {}); } catch {}
    }

    const onLockChange = () => {
      isLocked = document.pointerLockElement === renderer.domElement;
      if (!matchEnded) overlay.classList.toggle("hidden", isLocked);
      if (!isLocked) { isAiming = false; isLeftDown = false; Object.keys(keys).forEach((k) => { keys[k] = false; }); }
    };
    const onMouseMove = (e) => {
      if (!isLocked) return;
      const aimFactor = isAiming ? (camera.fov / 75) * 0.72 : 1.0;
      const f = 0.0018 * sensitivity * aimFactor;
      yaw -= e.movementX * f;
      pitch = Math.max(-Math.PI / 2 + 0.08, Math.min(Math.PI / 2 - 0.08, pitch - e.movementY * f));
    };
    const onMouseDown = (e) => {
      if (!isLocked || matchEnded) return;
      if (e.button === 0) { isLeftDown = true; fireWeapon(); }
      else if (e.button === 2 && myStatus === "alive") isAiming = true;
    };
    const onMouseUp = (e) => {
      if (e.button === 0) isLeftDown = false;
      if (e.button === 2) isAiming = false;
    };
    const onWheel = (e) => {
      if (!isLocked || myStatus !== "alive") return;
      switchWeapon(activeSlot + (e.deltaY > 0 ? 1 : -1));
    };
    const onKeyDown = (e) => {
      if (!isLocked) return;
      keys[e.code] = true;
      if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
      if (e.code === "KeyR" && !e.repeat) startReload();
      if (e.code === "KeyE" && !e.repeat) handleInteractTap();
      if (e.code === "KeyV" && !e.repeat) performKnife();
      if (e.code === "KeyC" && !e.repeat && myStatus === "alive") { isCrouching = !isCrouching; updateHpPerksUI(); }
      if (e.code === "Digit1") switchWeapon(0);
      if (e.code === "Digit2") switchWeapon(1);
    };
    const onKeyUp = (e) => { keys[e.code] = false; };
    const onCtxMenu = (e) => { if (isLocked) e.preventDefault(); };
    const onResize = () => {
      if (!hostEl.clientWidth || !hostEl.clientHeight) return;
      camera.aspect = hostEl.clientWidth / hostEl.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    };

    playBtn.addEventListener("click", requestLock);
    renderer.domElement.addEventListener("click", () => { if (!isLocked && !matchEnded) requestLock(); });
    sensSlider.addEventListener("input", () => {
      sensitivity = parseFloat(sensSlider.value) || 1.3;
      localStorage.setItem("dplus_fps_sens", String(sensitivity));
    });
    root.querySelector("#zm-fullscreen")?.addEventListener("click", toggleFullscreen);
    const goRematch = () => { if (ctx.isHost()) startMatch(mapCfg.id); };
    const goSetup = () => { if (ctx.isHost()) ctx.updateData("", { phase: "setup" }); };
    ovRematch.addEventListener("click", goRematch);
    tbRematch.addEventListener("click", goRematch);
    ovSetup.addEventListener("click", goSetup);
    tbSetup.addEventListener("click", goSetup);

    document.addEventListener("pointerlockchange", onLockChange);
    document.addEventListener("fullscreenchange", onResize);
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("mouseup", onMouseUp);
    document.addEventListener("contextmenu", onCtxMenu);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", onResize);

    // --- BOUCLE 60 FPS ---
    let rafId = null, prevT = performance.now();
    let lastZombieBiteAt = 0;

    function animate(now) {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevT) / 1000);
      prevT = now;
      const nowDate = Date.now();

      // Fin de rechargement
      if (reloadUntil > 0 && now >= reloadUntil) {
        reloadUntil = 0;
        const s = curSlot();
        const need = s.magMax - s.ammo;
        const take = Math.min(need, s.reserve);
        s.ammo += take; s.reserve -= take;
        updateWeaponUI();
      }

      // Tir automatique maintenu
      if (isLeftDown && myStatus === "alive" && curDef().auto && now >= reloadUntil) {
        fireWeapon();
      }

      // Régénération naturelle (hors combat depuis 4s)
      if (myStatus === "alive" && myHp < myMaxHp && nowDate - lastHitAt > 4000) {
        myHp = Math.min(myMaxHp, myHp + 28 * dt);
        updateHpPerksUI();
      }

      // Gestion état À TERRE (auto-revive solo ou hémorragie 25s)
      if (myStatus === "down") {
        const solo = Object.keys(latestState?.roster || {}).length <= 1;
        if (solo && perks.revive && nowDate - downAt >= 4000) {
          perks.revive = false; soloRevivesUsed++;
          myStatus = "alive"; myHp = myMaxHp; invulnUntil = nowDate + 3000;
          showToast("💙 AUTO-RÉANIMATION RÉUSSIE !", "#38bdf8");
          updateHpPerksUI(); syncMyPose(true);
        } else if (nowDate - downAt >= BLEEDOUT_MS) {
          myStatus = "dead";
          showToast("💀 Tu as succombé — retour à la manche suivante", "#ef4444");
          updateHpPerksUI(); syncMyPose(true);
        } else {
          updateHpPerksUI();
        }
      }

      // Mouvement joueur
      const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
      const str = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      let mx = -Math.sin(yaw) * fwd + Math.cos(yaw) * str;
      let mz = -Math.cos(yaw) * fwd - Math.sin(yaw) * str;
      const mLen = Math.hypot(mx, mz);
      if (mLen > 0) { mx /= mLen; mz /= mLen; }

      if (myStatus !== "dead") {
        const wBonus = curDef().speedBonus || 1.0;
        const perkSpd = perks.stamina ? 1.35 : 1.0;
        let spd = (myStatus === "down" ? 2.2 : (isCrouching ? 4.0 : (isAiming ? 4.4 : ((keys.ShiftLeft || keys.ShiftRight) ? 9.4 : 6.8)))) * perkSpd * wBonus;
        if (keys.Space && onGround && myStatus === "alive") {
          vy = perks.stamina ? 9.8 : 8.4; onGround = false; isCrouching = false;
        }
        movePlayer(mx * spd * dt, mz * spd * dt, dt);
        const tgtEye = myStatus === "down" ? EYE_DOWN : (isCrouching ? EYE_CROUCH : EYE_STAND);
        curEye += (tgtEye - curEye) * Math.min(1, dt * 14);
        camera.position.set(pos.x, pos.y + curEye, pos.z);
      } else {
        camera.position.set(pos.x, 7.5, pos.z);
      }
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      // Zoom visée Clic Droit
      const aimingNow = myStatus === "alive" && isAiming;
      aimVig.classList.toggle("show", aimingNow);
      hudCh.classList.toggle("aiming", aimingNow);
      const tgtFov = aimingNow ? (curDef().zoom || 46) : 75;
      camera.fov += (tgtFov - camera.fov) * Math.min(1, dt * 15);
      camera.updateProjectionMatrix();

      // Animation arme 1re personne
      if (gunRecoil > 0) gunRecoil = Math.max(0, gunRecoil - dt * 8);
      if (knifeProg > 0) knifeProg = Math.max(0, knifeProg - dt * 4.5);
      const relProg = reloadUntil > now ? 1 - (reloadUntil - now) / reloadDur : 0;
      const walkBob = (myStatus === "alive" && onGround && mLen > 0 && !aimingNow) ? Math.sin(now * 0.012) * 0.012 : 0;
      fpGun.userData.update(aimingNow, gunRecoil, relProg, knifeProg, now < flashUntil, walkBob);

      // Prompt interactif [E] + Réanimation allié
      const near = findNearestInteractable();
      if (near && isLocked && !matchEnded) {
        hudPrompt.classList.add("show");
        if (near.kind === "revive") {
          hudPromptTxt.textContent = `💙 Maintiens [E] pour réanimer ${near.name}`;
          hudRevBar.classList.remove("hidden");
          if (keys.KeyE) {
            if (reviveTargetId !== near.pid) { reviveTargetId = near.pid; reviveHoldTime = 0; }
            reviveHoldTime += dt;
            const req = perks.revive ? 1.5 : 3.0;
            hudRevFill.style.width = `${Math.min(100, (reviveHoldTime / req) * 100)}%`;
            if (reviveHoldTime >= req) {
              reviveHoldTime = 0; reviveTargetId = null;
              myRevives++; addPoints(250); fx.buy();
              const rid = `rv_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
              ctx.setData(`revives/${rid}`, { id: rid, toId: near.pid, fromId: ctx.myId, fromName: ctx.myPseudo, ts: Date.now() });
              showToast(`💙 ${near.name} réanimé (+250 pts) !`, "#38bdf8");
            }
          } else {
            reviveHoldTime = 0; hudRevFill.style.width = "0%";
          }
        } else if (near.kind === "door") {
          hudRevBar.classList.add("hidden");
          hudPromptTxt.textContent = `🔒 [E] Ouvrir ${near.def.name} (${near.def.cost} pts)`;
        } else {
          hudRevBar.classList.add("hidden");
          hudPromptTxt.textContent = `${near.def.icon} [E] ${near.def.name} — ${near.def.cost} pts`;
        }
      } else {
        hudPrompt.classList.remove("show");
        reviveHoldTime = 0;
      }

      // Bonus actifs (Insta-Kill / Double Points)
      const buffsHtml = [];
      const instaS = Math.max(0, Math.ceil(((latestState?.instaUntil || 0) - nowDate) / 1000));
      const dblS = Math.max(0, Math.ceil(((latestState?.doubleUntil || 0) - nowDate) / 1000));
      if (instaS > 0) buffsHtml.push(`<span class="zm-buff-pill" style="--bc:#ef4444;">💀 MORT INSTANTANÉE ${instaS}s</span>`);
      if (dblS > 0) buffsHtml.push(`<span class="zm-buff-pill" style="--bc:#38bdf8;">✨ DOUBLE POINTS ${dblS}s</span>`);
      hudBuffs.innerHTML = buffsHtml.join("");

      // Ramassage des drops au sol
      for (const [did, dm] of dropMeshes.entries()) {
        dm.userData.orb.rotation.y += dt * 2.5;
        if (myStatus === "alive" && Math.hypot(pos.x - dm.position.x, pos.z - dm.position.z) <= 1.65) {
          const d = dm.userData.drop;
          scene.remove(dm); dropMeshes.delete(did);
          ctx.setData(`drops/${did}`, null);
          fx.buy();
          if (d.type === "maxammo") {
            ctx.updateData("", { maxAmmoPulse: Date.now() });
          } else if (d.type === "insta") {
            ctx.updateData("", { instaUntil: Date.now() + 20000 });
            showToast("💀 MORT INSTANTANÉE (20s) !", "#ef4444");
          } else if (d.type === "double") {
            ctx.updateData("", { doubleUntil: Date.now() + 20000 });
            showToast("✨ DOUBLE POINTS (20s) !", "#38bdf8");
          } else if (d.type === "nuke") {
            showToast("☢️ KABOOM ! +400 PTS !", "#22c55e");
            addPoints(400);
            for (const zid of zombieMeshes.keys()) sendZombieDamage(zid, 99999, false, "nuke");
          }
        }
      }

      // IA Hôte + lissage des zombies + morsures sur joueur local
      hostTickZombies(now, dt);

      for (const zm of zombieMeshes.values()) {
        if (!zm.visible) continue;
        zm.position.lerp(zm.userData.targetPos, Math.min(1, dt * 8));
        let diff = zm.userData.targetYaw - zm.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        zm.rotation.y += diff * Math.min(1, dt * 8);
        zm.userData.phase += dt * (zm.userData.frozen ? 3 : 10);
        const sw = Math.sin(zm.userData.phase) * 0.5;
        zm.userData.legL.rotation.x = sw; zm.userData.legR.rotation.x = -sw;

        if (myStatus === "alive" && now - lastZombieBiteAt > 850) {
          const reach = zm.userData.isBoss ? 2.0 : 1.45;
          if (Math.hypot(zm.position.x - pos.x, zm.position.z - pos.z) <= reach && pos.y < 1.8) {
            lastZombieBiteAt = now;
            takeZombieHit(zm.userData.isBoss ? 55 : 34);
          }
        }
      }

      // Lissage coéquipiers
      for (const rm of remoteMeshes.values()) {
        if (!rm.visible) continue;
        rm.position.lerp(rm.userData.targetPos, Math.min(1, dt * 12));
        let d = rm.userData.targetYaw - rm.rotation.y;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        rm.rotation.y += d * Math.min(1, dt * 12);
      }

      // Nettoyage FX
      for (let i = tracersFX.length - 1; i >= 0; i--) {
        const tr = tracersFX[i];
        const age = now - tr.bornAt;
        if (age >= tr.dur) { scene.remove(tr.line); tr.line.geometry.dispose(); tr.line.material.dispose(); tracersFX.splice(i, 1); }
        else tr.line.material.opacity = 1 - age / tr.dur;
      }
      for (let i = explosionsFX.length - 1; i >= 0; i--) {
        const ex = explosionsFX[i];
        const age = now - ex.bornAt;
        if (age >= ex.dur) { scene.remove(ex.mesh); ex.mesh.geometry.dispose(); ex.mesh.material.dispose(); explosionsFX.splice(i, 1); }
        else { const t = age / ex.dur; const sc = 0.3 + t * ex.radius; ex.mesh.scale.set(sc, sc, sc); ex.mesh.material.opacity = 0.72 * (1 - t); }
      }

      syncMyPose(false);
      renderer.render(scene, camera);
    }

    updateWeaponUI();
    updateHpPerksUI();
    handleStateUpdate(initialState);
    rafId = requestAnimationFrame(animate);

    engine = {
      onStateUpdate: handleStateUpdate,
      destroy() {
        cancelAnimationFrame(rafId);
        if (document.pointerLockElement === renderer.domElement) { try { document.exitPointerLock(); } catch {} }
        document.removeEventListener("pointerlockchange", onLockChange);
        document.removeEventListener("fullscreenchange", onResize);
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mousedown", onMouseDown);
        document.removeEventListener("mouseup", onMouseUp);
        document.removeEventListener("contextmenu", onCtxMenu);
        window.removeEventListener("wheel", onWheel);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("resize", onResize);
        clearTimeout(toastTimer); clearTimeout(hitmTimer); clearTimeout(hurtTimer);
        renderer.dispose(); scene.clear();
      }
    };
  }

  // --- ÉCRAN DE SÉLECTION DE CARTE + RECORDS ALL-TIME ---
  function renderSetup() {
    destroyEngine();
    const isHost = ctx.isHost();
    const selMap = getSelectedMapId();
    const nbPlayers = Object.keys(ctx.getPlayers()).length;
    const recList = Object.values(allRecords || {}).sort((a, b) => (b.sortValue || 0) - (a.sortValue || 0));

    root.innerHTML = `
      <div class="card zm-card">
        <div class="zm-toolbar">
          <div class="zm-keys">
            <span class="zm-key"><strong>33 armes</strong> en Boîte Mystère</span>
            <span class="zm-key"><strong>Molette</strong> Switch</span>
            <span class="zm-key"><strong>Clic D</strong> Viser</span>
            <span class="zm-key"><strong>E</strong> Acheter / Réanimer</span>
            <span class="zm-key"><strong>V</strong> Cut 🔪</span>
          </div>
          <button type="button" id="zm-setup-fs" class="btn-ghost btn-mini">⛶ Plein écran</button>
        </div>

        <h3 style="color:#ffb703;">🗺️ Choisis la carte Zombies (${nbPlayers} survivant${nbPlayers > 1 ? "s" : ""})</h3>

        <div class="zm-map-grid">
          ${Object.values(MAPS).map((m) => `
            <button type="button" class="zm-map-btn ${selMap === m.id ? "active" : ""}" data-map="${m.id}" ${isHost ? "" : "disabled"}>
              <strong>${m.icon} ${m.name}</strong>
              <small>${m.desc}</small>
            </button>
          `).join("")}
        </div>

        <div class="zm-records-box">
          <strong style="color:#ffb703;font-size:0.9rem;">🏆 Records All-Time Zombies 3D</strong>
          ${recList.length > 0 ? recList.slice(0, 6).map((r, i) => `
            <div class="zm-rec-row">
              <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`))} <strong>${ctx.esc(r.title || "Partie")}</strong></span>
              <span style="color:#00d4ff;font-weight:900;">${ctx.esc(r.scoreLabel || "")}</span>
            </div>
          `).join("") : `<div style="font-size:0.82rem;color:#94a3b8;">Aucun record enregistré pour l'instant — sois le premier à survivre !</div>`}
        </div>

        ${isHost ? `
          <button type="button" id="zm-launch" class="btn-primary">
            🧟 LANCER SUR ${MAPS[selMap].name.toUpperCase()}
          </button>
        ` : `<p class="hint" style="text-align:center;">En attente que l'hôte (👑) choisisse la carte et lance la survie...</p>`}
      </div>
    `;

    root.querySelector("#zm-setup-fs")?.addEventListener("click", toggleFullscreen);
    if (isHost) {
      root.querySelectorAll("[data-map]").forEach((btn) => {
        btn.addEventListener("click", () => ctx.updateData("", { lobbyMap: btn.dataset.map }));
      });
      root.querySelector("#zm-launch")?.addEventListener("click", () => startMatch(selMap));
    }
  }

  if (ctx.listenRecords) {
    ctx.listenRecords("zombies", (recs) => {
      allRecords = recs || {};
      if (!latestState || !latestState.phase || latestState.phase === "setup") renderSetup();
    });
  }

  if (ctx.onPlayersChange) {
    ctx.onPlayersChange(() => {
      if (!latestState || !latestState.phase || latestState.phase === "setup") renderSetup();
      else if (engine) engine.onStateUpdate(latestState);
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
      startZombieEngine(data);
    } else {
      engine.onStateUpdate(data);
    }
  });

  activeCleanup = () => {
    destroyEngine();
    if (document.fullscreenElement === fsShell) { try { document.exitFullscreen(); } catch {} }
  };
}

export function unmount() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
}
