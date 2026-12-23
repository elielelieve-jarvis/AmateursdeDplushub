import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

// =========================================================
// 0. SYSTÈME PACK-A-PUNCH 3 NIVEAUX (DESIGN, VISÉE, MUTATIONS)
// =========================================================
export const PAP_TIERS = [
  { level: 0, label: "Base",    short: "Base",      cost: 0,     dmgMult: 1.0,  magMult: 1.0,  resMult: 1.0,  relMult: 1.0,  sprMult: 1.0,  zoomDelta: 0,   accent: "#94a3b8", glow: null,     reticle: "classic" },
  { level: 1, label: "PaP I",   short: "★ PaP I",   cost: 4000,  dmgMult: 1.75, magMult: 1.35, resMult: 1.40, relMult: 0.88, sprMult: 0.80, zoomDelta: -4,  accent: "#facc15", glow: 0xe879f9, reticle: "holo"    },
  { level: 2, label: "PaP II",  short: "★★ PaP II", cost: 8500,  dmgMult: 2.65, magMult: 1.70, resMult: 1.85, relMult: 0.78, sprMult: 0.65, zoomDelta: -7,  accent: "#22d3ee", glow: 0x00f5ff, reticle: "prism"   },
  { level: 3, label: "PaP III", short: "✦ PaP III", cost: 15000, dmgMult: 3.90, magMult: 2.15, resMult: 2.35, relMult: 0.68, sprMult: 0.48, zoomDelta: -10, accent: "#fb7185", glow: 0xff2a6d, reticle: "cosmic"  }
];

export function normalizePapLevel(pap) {
  if (typeof pap === "boolean") return pap ? 1 : 0;
  const n = Number(pap) || 0;
  return Math.max(0, Math.min(3, Math.floor(n)));
}

// Armes équipées d'un pointeur laser dès le niveau Base (toutes les autres armes à feu l'obtiennent au PaP III)
const BASE_LASER_IDS = new Set([
  "deagle", "p90", "m4a1", "scarh", "kar98k", "barrett",
  "raygun2", "crossbow", "railgun", "vampire", "medic", "orbital"
]);

const ENERGY_LASER_IDS = new Set(["raygun2", "railgun", "vampire", "medic", "orbital"]);
const NO_LASER_SHAPES = new Set([
  "turret", "turret_mortar", "turret_burst", "turret_pierce", "turret_remote",
  "monkey", "mine", "boomerang"
]);

// --- ARSENAL : 45 ARMES (20 CLASSIQUES + 13 MIRACLES/SPÉCIALES + 9 TACTIQUES + 3 TOURELLES TF2/COD) ---
export const WEAPONS = [
  // 20 CLASSIQUES
  {
    id: "m1911", name: "M1911", cat: "Pistolet", rarity: "common", shape: "pistol",
    dmg: 28, rpm: 390, mag: 8, res: 72, rel: 1.3, auto: false, spr: 0.015, pel: 1, zoom: 55,
    col: "#64748b", tr: "#fde68a", len: 0.34,
    desc: "Pistolet de départ fiable. Ne le jette pas trop vite si tu vises le PaP III...",
    upgrades: {
      1: { name: "M1911-X", rpmMult: 1.15 },
      2: { name: "Mustang Akimbo", shape: "akimbo", auto: true, rpmMult: 1.55, magAdd: 8, note: "Passe en double pistolet automatique !" },
      3: { name: "Mustang & Sally", shape: "akimbo", auto: true, rpmMult: 1.4, splash: 4.6, tr: "#fb7185", dmgBonus: 1.35, note: "RADICAL : Double pistolet lance-grenades explosif !" }
    }
  },
  {
    id: "python", name: "Colt Python", cat: "Revolver", rarity: "uncommon", shape: "revolver",
    dmg: 105, rpm: 180, mag: 6, res: 66, rel: 1.85, auto: false, spr: 0.01, pel: 1, zoom: 48,
    col: "#cbd5e1", tr: "#fef08a", len: 0.42, pierce: 2,
    desc: "Gros calibre précis qui perce déjà 2 têtes.",
    upgrades: {
      2: { name: "Cobra Royal", pierce: 4, rpmMult: 1.2 },
      3: { name: "Jugement du Cobra", pierce: 7, splash: 2.2, tr: "#facc15", note: "Balles à onde de choc qui percent 7 zombies !" }
    }
  },
  {
    id: "deagle", name: "Desert Eagle", cat: "Pistolet", rarity: "uncommon", shape: "deagle",
    dmg: 125, rpm: 230, mag: 7, res: 77, rel: 1.6, auto: false, spr: 0.012, pel: 1, zoom: 50,
    col: "#e2e8f0", tr: "#facc15", len: 0.44, pierce: 2,
    desc: "Canon de poing dévastateur à mi-distance avec laser tactique.",
    upgrades: {
      2: { name: "Aigle Doré", pierce: 4, auto: true },
      3: { name: "Main de Dieu", pierce: 6, splash: 2.8, auto: true, tr: "#ff2a6d", note: "Automatique + cartouches explosives perforantes !" }
    }
  },
  {
    id: "beretta", name: "Double Beretta", cat: "Akimbo", rarity: "common", shape: "akimbo",
    dmg: 36, rpm: 740, mag: 24, res: 216, rel: 1.8, auto: true, spr: 0.03, pel: 1, zoom: 58,
    col: "#475569", tr: "#fde68a", len: 0.36, speedBonus: 1.06,
    desc: "Double cadence nerveuse pour nettoyer au corps-à-corps.",
    upgrades: {
      2: { name: "Tempête Akimbo", rpmMult: 1.22, pierce: 2 },
      3: { name: "Fureur Dual-Arc", rpmMult: 1.35, pierce: 2, special: "chain", tr: "#38bdf8", note: "Balles électriques à arcs sur chaque cible !" }
    }
  },
  {
    id: "mp40", name: "MP40", cat: "PM", rarity: "common", shape: "smg",
    dmg: 40, rpm: 580, mag: 32, res: 256, rel: 1.65, auto: true, spr: 0.022, pel: 1, zoom: 50,
    col: "#475569", tr: "#fde047", len: 0.56,
    desc: "Grand classique équilibré pour farmer les points.",
    upgrades: {
      2: { name: "Afterburner II", rpmMult: 1.18, pierce: 2 },
      3: { name: "Afterburner Infini", rpmMult: 1.3, pierce: 3, special: "firezone", tr: "#fb923c", note: "Balles incendiaires qui enflamment les hordes !" }
    }
  },
  {
    id: "thompson", name: "Thompson", cat: "PM", rarity: "common", shape: "thompson",
    dmg: 42, rpm: 700, mag: 45, res: 270, rel: 1.85, auto: true, spr: 0.026, pel: 1, zoom: 50,
    col: "#78350f", tr: "#fde047", len: 0.58,
    desc: "Chargeur camembert généreux, reine du kiting.",
    upgrades: {
      2: { name: "Speakeasy II", rpmMult: 1.15, pierce: 2 },
      3: { name: "Al Capone Plasma", rpmMult: 1.28, pierce: 3, tr: "#e879f9", note: "Tambour colossal + rafales plasma perforantes !" }
    }
  },
  {
    id: "p90", name: "P90", cat: "PM", rarity: "uncommon", shape: "p90",
    dmg: 36, rpm: 880, mag: 50, res: 350, rel: 1.75, auto: true, spr: 0.024, pel: 1, zoom: 48,
    col: "#334155", tr: "#fef08a", len: 0.50, speedBonus: 1.08,
    desc: "Ultra-rapide, laser tactique intégré et vitesse de course boostée.",
    upgrades: {
      2: { name: "P90-Cryo", special: "freeze", tr: "#67e8f9" },
      3: { name: "Blizzard P9000", special: "freeze", pierce: 3, rpmMult: 1.2, tr: "#00f5ff", note: "Gèle instantanément les hordes à 1050 RPM !" }
    }
  },
  {
    id: "ump45", name: "UMP-45", cat: "PM", rarity: "common", shape: "smg",
    dmg: 52, rpm: 540, mag: 28, res: 224, rel: 1.6, auto: true, spr: 0.018, pel: 1, zoom: 48,
    col: "#1e293b", tr: "#fde68a", len: 0.54,
    desc: "PM lourd précis à fort dégât par balle.",
    upgrades: {
      2: { name: "UMP-45 Tactique", pierce: 2 },
      3: { name: "Faucon Lourd .45", pierce: 4, splash: 1.8, tr: "#facc15", note: "Munitions explosives haute vélocité !" }
    }
  },
  {
    id: "ak47", name: "AK-47", cat: "Assaut", rarity: "uncommon", shape: "ak47",
    dmg: 62, rpm: 580, mag: 30, res: 270, rel: 1.9, auto: true, spr: 0.02, pel: 1, zoom: 44,
    col: "#92400e", tr: "#facc15", len: 0.70, pierce: 2,
    desc: "Puissant et robuste, idéal pour percer les lignes.",
    upgrades: {
      2: { name: "Reznov's Revenge", pierce: 3, rpmMult: 1.12 },
      3: { name: "Kalash Thermite", pierce: 4, splash: 2.0, tr: "#f97316", note: "Perce 4 zombies + micro-détonations thermites !" }
    }
  },
  {
    id: "m4a1", name: "M4A1", cat: "Assaut", rarity: "common", shape: "rifle",
    dmg: 52, rpm: 740, mag: 32, res: 288, rel: 1.7, auto: true, spr: 0.015, pel: 1, zoom: 42,
    col: "#334155", tr: "#fef08a", len: 0.68,
    desc: "Précision chirurgicale avec laser tactique, polyvalente sur toutes les maps.",
    upgrades: {
      2: { name: "M4A1-Pulse", pierce: 2, rpmMult: 1.12 },
      3: { name: "Laser M4-Omega", pierce: 4, special: "ray", tr: "#22d3ee", note: "Passe en fusil laser chirurgical sans dispersion !" }
    }
  },
  {
    id: "famas", name: "FAMAS", cat: "Assaut", rarity: "common", shape: "famas",
    dmg: 48, rpm: 900, mag: 30, res: 300, rel: 1.8, auto: true, spr: 0.018, pel: 1, zoom: 44,
    col: "#1e293b", tr: "#fde047", len: 0.62,
    desc: "Cadence fulgurante qui fait fondre les Boss de près.",
    upgrades: {
      2: { name: "G16-Glaze", rpmMult: 1.15, pierce: 2 },
      3: { name: "Clairon Supersonique", rpmMult: 1.25, pierce: 3, tr: "#e879f9", note: "1125 RPM perforant à recul quasi nul !" }
    }
  },
  {
    id: "scarh", name: "SCAR-H", cat: "Assaut", rarity: "uncommon", shape: "rifle",
    dmg: 80, rpm: 500, mag: 24, res: 216, rel: 1.95, auto: true, spr: 0.014, pel: 1, zoom: 42,
    col: "#b45309", tr: "#facc15", len: 0.72, pierce: 2,
    desc: "Fusil d'assaut lourd à pointeur laser taillé pour les Boss.",
    upgrades: {
      2: { name: "Agarthan Reaper", pierce: 3, rpmMult: 1.12 },
      3: { name: "SCAR-Titans", pierce: 5, splash: 2.2, tr: "#fb7185", note: "Obus perforants anti-Boss à impact explosif !" }
    }
  },
  {
    id: "olympia", name: "Olympia", cat: "Pompe", rarity: "common", shape: "doublebarrel",
    dmg: 42, rpm: 220, mag: 2, res: 54, rel: 1.5, auto: false, spr: 0.072, pel: 8, zoom: 56,
    col: "#7c2d12", tr: "#fb923c", len: 0.74,
    desc: "Double canon brutal. Devient monstrueux en PaP !",
    upgrades: {
      1: { name: "Hadès", magAdd: 2, special: "firezone", tr: "#f97316", note: "Tire du Souffle du Dragon incendiaire !" },
      2: { name: "Hadès Inferno", magAdd: 2, pel: 10, special: "firezone", splash: 2.4 },
      3: { name: "Cendre d'Enfer", magAdd: 4, pel: 12, auto: true, special: "firezone", splash: 3.5, tr: "#ff2a6d", note: "RADICAL : 12 plombs explosifs incendiaires en rafale !" }
    }
  },
  {
    id: "spas12", name: "SPAS-12", cat: "Pompe", rarity: "uncommon", shape: "shotgun",
    dmg: 38, rpm: 160, mag: 8, res: 72, rel: 2.1, auto: false, spr: 0.065, pel: 8, zoom: 54,
    col: "#1f2937", tr: "#fb923c", len: 0.72, pierce: 2,
    desc: "Fusil à pompe tactique capable de coucher un groupe net.",
    upgrades: {
      2: { name: "SPAZ-24", auto: true, rpmMult: 1.5, pel: 10, pierce: 3 },
      3: { name: "Faucheuse Plasma", auto: true, rpmMult: 1.7, pel: 10, pierce: 4, splash: 2.5, tr: "#22d3ee", note: "Pompe auto à grenaille plasma explosive !" }
    }
  },
  {
    id: "aa12", name: "AA-12 Auto", cat: "Pompe", rarity: "rare", shape: "aa12",
    dmg: 30, rpm: 330, mag: 16, res: 112, rel: 2.3, auto: true, spr: 0.08, pel: 6, zoom: 56,
    col: "#374151", tr: "#fdba74", len: 0.70,
    desc: "Pompe automatique à tambour pour raser un couloir entier.",
    upgrades: {
      2: { name: "AA-12 Frag", splash: 2.2, pel: 7 },
      3: { name: "Broyeur Frag-12", splash: 3.4, pel: 8, pierce: 2, tr: "#fb7185", note: "RADICAL : Tambour de cartouches Frag-12 explosives !" }
    }
  },
  {
    id: "rpk", name: "RPK", cat: "Mitraill.", rarity: "uncommon", shape: "lmg",
    dmg: 60, rpm: 640, mag: 65, res: 390, rel: 2.7, auto: true, spr: 0.024, pel: 1, zoom: 46,
    col: "#78350f", tr: "#facc15", len: 0.84, pierce: 2,
    desc: "Mitrailleuse lourde à gros chargeur et bonne tenue de ligne.",
    upgrades: {
      2: { name: "R115 Resonator", pierce: 3, rpmMult: 1.15 },
      3: { name: "R115 Apocalypse", pierce: 5, rpmMult: 1.25, tr: "#e879f9", note: "Chargeur géant + rafales qui traversent 5 zombies !" }
    }
  },
  {
    id: "mg42", name: "MG42", cat: "Mitraill.", rarity: "rare", shape: "lmg",
    dmg: 48, rpm: 1080, mag: 100, res: 500, rel: 3.0, auto: true, spr: 0.034, pel: 1, zoom: 48,
    col: "#334155", tr: "#fbbf24", len: 0.88, pierce: 2,
    desc: "La scie circulaire d'infanterie : 1080 coups/minute.",
    upgrades: {
      2: { name: "Barracuda FU-A11", rpmMult: 1.15, pierce: 3 },
      3: { name: "Barracuda Laser", rpmMult: 1.25, pierce: 4, special: "ray", tr: "#00f5ff", note: "1350 RPM de rayons plasma perforants !" }
    }
  },
  {
    id: "kar98k", name: "Kar98k", cat: "Sniper", rarity: "uncommon", shape: "sniper",
    dmg: 240, rpm: 92, mag: 5, res: 65, rel: 1.9, auto: false, spr: 0.002, pel: 1, zoom: 26,
    col: "#92400e", tr: "#ffffff", len: 0.90, pierce: 4,
    desc: "Fusil à verrou ultra-précis avec laser de visée, aligne les têtes en file indienne.",
    upgrades: {
      2: { name: "Armageddon II", pierce: 7, rpmMult: 1.35 },
      3: { name: "Armageddon Rail", pierce: 10, splash: 2.8, special: "ray", tr: "#facc15", note: "Perce 10 zombies + déflagration à l'impact !" }
    }
  },
  {
    id: "barrett", name: "Barrett .50", cat: "Sniper", rarity: "rare", shape: "barrett",
    dmg: 380, rpm: 120, mag: 6, res: 60, rel: 2.5, auto: false, spr: 0.002, pel: 1, zoom: 22,
    col: "#1e293b", tr: "#fef08a", len: 0.98, pierce: 6,
    desc: "Anti-matériel calibre .50 à pointeur laser : pulvérise les Boss à distance.",
    upgrades: {
      2: { name: "Barrett .50 HE", pierce: 8, splash: 3.0 },
      3: { name: "Canon Électromagnétique", pierce: 12, splash: 4.5, auto: true, special: "chain", tr: "#38bdf8", note: "RADICAL : Semi-auto éclair + perforation 12 + splash !" }
    }
  },
  {
    id: "rpg7", name: "RPG-7", cat: "Lanceur", rarity: "rare", shape: "rpg",
    dmg: 320, rpm: 75, mag: 1, res: 24, rel: 2.1, auto: false, spr: 0.01, pel: 1, zoom: 46,
    col: "#3f6212", tr: "#f97316", len: 0.92, splash: 5.5,
    desc: "Lance-roquettes classique pour vaporiser les paquets de zombies.",
    upgrades: {
      1: { name: "Rocket Propelled Grievance", magAdd: 2, rpmMult: 1.4 },
      2: { name: "Salve RPG-X", magAdd: 4, rpmMult: 1.8, splash: 6.5 },
      3: { name: "Hydre Thermonucléaire", magAdd: 6, auto: true, rpmMult: 2.2, splash: 7.5, special: "firezone", tr: "#ff2a6d", note: "RADICAL : Lance-roquettes automatique napalm !" }
    }
  },

  // 13 SPÉCIALES & MIRACLES
  {
    id: "raygun", name: "Ray Gun", cat: "Miracle", rarity: "miracle", shape: "raygun",
    dmg: 250, rpm: 240, mag: 20, res: 160, rel: 1.85, auto: true, spr: 0.01, pel: 1, zoom: 50,
    col: "#dc2626", tr: "#4ade80", len: 0.44, splash: 3.4, special: "ray",
    desc: "La légende absolue : anneaux plasma explosifs en rafale.",
    upgrades: {
      1: { name: "Porter's X2 Ray Gun", splash: 4.0 },
      2: { name: "Porter's X3 Nova", splash: 4.8, rpmMult: 1.2 },
      3: { name: "Ray Gun Oméga", splash: 5.8, rpmMult: 1.35, pierce: 2, tr: "#ff2a6d", note: "Anneaux plasma géants à cadence démoniaque !" }
    }
  },
  {
    id: "raygun2", name: "Ray Gun Mk II", cat: "Miracle", rarity: "miracle", shape: "raygun2",
    dmg: 165, rpm: 560, mag: 27, res: 189, rel: 1.75, auto: true, spr: 0.005, pel: 1, zoom: 42,
    col: "#111827", tr: "#22d3ee", len: 0.56, pierce: 5, special: "ray",
    desc: "Laser ultra-précis à haute cadence et faisceau guide, tueur de Boss n°1.",
    upgrades: {
      2: { name: "Porter's Mk II-Z", pierce: 7, rpmMult: 1.18 },
      3: { name: "Ray Gun Mk III Prism", pierce: 10, splash: 2.6, rpmMult: 1.3, tr: "#00f5ff", note: "Faisceaux prismatiques perforants + splash laser !" }
    }
  },
  {
    id: "wunderwaffe", name: "Wunderwaffe DG-2", cat: "Miracle", rarity: "miracle", shape: "wunderwaffe",
    dmg: 290, rpm: 105, mag: 3, res: 30, rel: 2.3, auto: false, spr: 0.008, pel: 1, zoom: 45,
    col: "#0284c7", tr: "#38bdf8", len: 0.80, special: "chain", pierce: 2,
    desc: "Chaîne d'éclairs qui foudroie toute une horde reliée.",
    upgrades: {
      1: { name: "Wunderwaffe DG-3 JZ", magAdd: 3 },
      2: { name: "Wunderwaffe DG-4 Storm", magAdd: 5, rpmMult: 1.25 },
      3: { name: "Zeus-Waffe DG-X", magAdd: 7, auto: true, rpmMult: 1.5, splash: 4.5, tr: "#00f5ff", note: "Orage électrique automatique + arcs étendus !" }
    }
  },
  {
    id: "zeus", name: "Canon Zeus", cat: "Miracle", rarity: "miracle", shape: "zeus",
    dmg: 380, rpm: 82, mag: 2, res: 22, rel: 2.2, auto: false, spr: 0.035, pel: 1, zoom: 55,
    col: "#64748b", tr: "#e0f2fe", len: 0.86, splash: 6.5, special: "zeus",
    desc: "Thundergun : énorme onde de choc qui rase tout devant toi.",
    upgrades: {
      1: { name: "Zeus Cannon", magAdd: 2, splash: 7.5 },
      2: { name: "Ouragan Zeus II", magAdd: 3, splash: 8.5, rpmMult: 1.25 },
      3: { name: "Cataclysme de l'Olympe", magAdd: 5, splash: 10.5, rpmMult: 1.5, special: "knockback", tr: "#00f5ff", note: "Onde titanesque qui expulse et vaporise sur 10,5m !" }
    }
  },
  {
    id: "cryo", name: "Cryo-Blaster", cat: "Spécial", rarity: "epic", shape: "cryo",
    dmg: 78, rpm: 480, mag: 36, res: 252, rel: 1.85, auto: true, spr: 0.018, pel: 1, zoom: 46,
    col: "#06b6d4", tr: "#a5f3fc", len: 0.66, splash: 2.8, special: "freeze",
    desc: "Congèle et ralentit toute la horde sur zone.",
    upgrades: {
      2: { name: "Zéro Absolu II", splash: 3.8, pierce: 2 },
      3: { name: "Ère Glaciaire", splash: 5.2, pierce: 3, rpmMult: 1.25, tr: "#00f5ff", note: "Tempête cryogénique qui fige toute une salle !" }
    }
  },
  {
    id: "flamethrower", name: "Lance-Flammes M2", cat: "Spécial", rarity: "epic", shape: "flamethrower",
    dmg: 38, rpm: 920, mag: 80, res: 360, rel: 2.2, auto: true, spr: 0.085, pel: 2, zoom: 58,
    col: "#ea580c", tr: "#fb923c", len: 0.78, range: 13, splash: 2.6, special: "flame",
    desc: "Torrent continu de flammes à courte portée.",
    upgrades: {
      2: { name: "Dragon M2-X", range: 17, splash: 3.4, special: "firezone" },
      3: { name: "Plasma-Inferno", range: 22, splash: 4.5, pel: 3, special: "firezone", tr: "#ff2a6d", note: "Lance-flammes bleu longue portée qui laisse le sol en feu !" }
    }
  },
  {
    id: "deathmachine", name: "Machine de Mort", cat: "Miracle", rarity: "miracle", shape: "minigun",
    dmg: 58, rpm: 1200, mag: 200, res: 500, rel: 3.2, auto: true, spr: 0.034, pel: 1, zoom: 52,
    col: "#18181b", tr: "#facc15", len: 0.94, pierce: 2,
    desc: "Minigun 6 canons rotatifs : un mur de plomb ininterrompu.",
    upgrades: {
      2: { name: "Moissonneuse II", pierce: 3, rpmMult: 1.15 },
      3: { name: "Faucheuse de l'Apocalypse", pierce: 5, splash: 2.0, rpmMult: 1.25, tr: "#ff2a6d", note: "1500 RPM de balles explosives perforantes !" }
    }
  },
  {
    id: "crossbow", name: "Arbalète Explosive D+", cat: "Spécial", rarity: "epic", shape: "crossbow",
    dmg: 290, rpm: 115, mag: 3, res: 36, rel: 1.85, auto: false, spr: 0.004, pel: 1, zoom: 34,
    col: "#fb5607", tr: "#facc15", len: 0.72, splash: 4.8,
    desc: "Carreaux explosifs ultra-précis à grande portée avec viseur laser.",
    upgrades: {
      2: { name: "Awful Lawton II", magAdd: 3, special: "decoy", splash: 5.5, note: "Carreaux leurres qui attirent les zombies avant d'exploser !" },
      3: { name: "Arbalète Singe-Cluster", magAdd: 5, pel: 3, special: "decoy", splash: 6.2, tr: "#fb7185", note: "RADICAL : Triple carreau leurre explosif en éventail !" }
    }
  },
  {
    id: "railgun", name: "Railgun TRON", cat: "Miracle", rarity: "miracle", shape: "railgun",
    dmg: 460, rpm: 82, mag: 4, res: 40, rel: 2.2, auto: false, spr: 0.001, pel: 1, zoom: 28,
    col: "#7c3aed", tr: "#c084fc", len: 0.92, pierce: 10, special: "ray",
    desc: "Rayon néon surpuissant à laser guide qui traverse toute une ligne de zombies.",
    upgrades: {
      2: { name: "Railgun TRON Legacy", pierce: 14, splash: 3.0, rpmMult: 1.2 },
      3: { name: "Canon de la Grille", pierce: 20, splash: 4.8, auto: true, rpmMult: 1.4, tr: "#00f5ff", note: "Rayon continu qui désintègre 20 cibles en ligne + explosion !" }
    }
  },
  {
    id: "fecal", name: "Bazooka Fécal 3000", cat: "Brainrot", rarity: "epic", shape: "fecal",
    dmg: 230, rpm: 125, mag: 5, res: 45, rel: 2.0, auto: false, spr: 0.018, pel: 1, zoom: 48,
    col: "#78350f", tr: "#84cc16", len: 0.82, splash: 5.8, special: "toxic",
    desc: "Explosions toxiques qui ralentissent et écœurent les zombies.",
    upgrades: {
      2: { name: "Diarrhée Tactique 6000", splash: 6.8, rpmMult: 1.25 },
      3: { name: "Cataclysme Fécal 9000", splash: 8.2, auto: true, rpmMult: 1.45, special: "firezone", tr: "#84cc16", note: "RADICAL : Bazooka auto à mares toxiques brûlantes !" }
    }
  },
  {
    id: "banana", name: "Pistolet Banane", cat: "Brainrot", rarity: "epic", shape: "banana",
    dmg: 120, rpm: 380, mag: 16, res: 160, rel: 1.35, auto: true, spr: 0.014, pel: 1, zoom: 50,
    col: "#facc15", tr: "#fef08a", len: 0.42, special: "freeze", speedBonus: 1.12,
    desc: "Fait glisser et geler les zombies. Absurde et redoutable.",
    upgrades: {
      2: { name: "Régime de Bananes", pel: 3, spr: 0.032, rpmMult: 1.15 },
      3: { name: "Banane Nucléaire", pel: 3, splash: 4.0, rpmMult: 1.25, tr: "#facc15", note: "RADICAL : Triple banane explosive & givrante !" }
    }
  },
  {
    id: "trailpole", name: "Canon Bâtons de Trail", cat: "AD+", rarity: "epic", shape: "trailpole",
    dmg: 195, rpm: 260, mag: 12, res: 120, rel: 1.55, auto: false, spr: 0.008, pel: 1, zoom: 40,
    col: "#00d4ff", tr: "#00d4ff", len: 0.82, pierce: 5, speedBonus: 1.22,
    desc: "Arme signature AD+ : vitesse +22 % et brochettes de zombies.",
    upgrades: {
      2: { name: "Bâtons Carbone Pic de Nore", pierce: 8, auto: true, speedBonus: 1.28 },
      3: { name: "Ultra-Trail D+ 10000m", pierce: 12, auto: true, special: "chain", speedBonus: 1.35, tr: "#00f5ff", note: "Vitesse +35 %, perce 12 zombies + éclairs de sommet !" }
    }
  },
  {
    id: "blackhole", name: "Trou Noir de l'Ohio", cat: "Miracle", rarity: "miracle", shape: "blackhole",
    dmg: 350, rpm: 62, mag: 2, res: 18, rel: 2.5, auto: false, spr: 0.01, pel: 1, zoom: 46,
    col: "#090b14", tr: "#a855f7", len: 0.78, splash: 9.0, special: "vortex",
    desc: "Aspire toute la horde vers une singularité gravitationnelle.",
    upgrades: {
      2: { name: "Singularité Omega", magAdd: 2, splash: 11.0, rpmMult: 1.25 },
      3: { name: "Big Crunch de l'Ohio", magAdd: 4, splash: 13.5, rpmMult: 1.45, tr: "#e879f9", note: "Vortex colossal qui avale toute la carte !" }
    }
  },

  // 9 ARMES TACTIQUES & STRATÉGIQUES
  {
    id: "monkey_bomb", name: "Singe à Cymbales", cat: "Tactique", rarity: "miracle", shape: "monkey",
    dmg: 360, rpm: 65, mag: 3, res: 18, rel: 2.1, auto: false, spr: 0.01, pel: 1, zoom: 54,
    col: "#92400e", tr: "#facc15", len: 0.48, range: 28, splash: 7.2, special: "decoy",
    desc: "Le singe COD ! Attire tous les zombies proches pendant 4s puis explose. Idéal pour réanimer un allié.",
    upgrades: {
      1: { name: "Singe Disco", splash: 8.5, magAdd: 1 },
      2: { name: "Singe Pyro-Cymbales", splash: 9.8, magAdd: 2, special: "decoy" },
      3: { name: "Orchestre de Singes", splash: 12.0, magAdd: 3, pel: 2, tr: "#ff2a6d", note: "RADICAL : Double singe à rayon d'attraction géant + explosion thermobarique !" }
    }
  },
  {
    id: "claymore", name: "Mines Claymore", cat: "Tactique", rarity: "rare", shape: "mine",
    dmg: 340, rpm: 95, mag: 4, res: 28, rel: 1.8, auto: false, spr: 0.008, pel: 1, zoom: 54,
    col: "#365314", tr: "#ef4444", len: 0.44, range: 18, splash: 5.6, special: "mine",
    desc: "Pose des mines laser de proximité au sol/barricades. Explose dès qu'un zombie passe.",
    upgrades: {
      1: { name: "Claymore Laser MK2", splash: 6.4, magAdd: 2 },
      2: { name: "Mine Bouncing Betty", splash: 7.4, magAdd: 3, rpmMult: 1.25 },
      3: { name: "Champ de Mines Plasma", splash: 8.8, magAdd: 4, pel: 2, tr: "#00f5ff", note: "RADICAL : Déploie 2 mines plasma par tir + zone brûlante !" }
    }
  },
  {
    id: "boomerang", name: "Boomerang Rasoir D+", cat: "Tactique", rarity: "rare", shape: "boomerang",
    dmg: 145, rpm: 195, mag: 6, res: 90, rel: 1.2, auto: false, spr: 0.008, pel: 1, zoom: 52,
    col: "#0ea5e9", tr: "#38bdf8", len: 0.56, range: 34, pierce: 6, special: "boomerang", speedBonus: 1.15,
    desc: "Lame courbée qui transperce à l'aller ET au retour (double dégât !). Vitesse +15 %.",
    upgrades: {
      1: { name: "Boomerang Carbone", pierce: 8, rpmMult: 1.2 },
      2: { name: "Double Boomerang", pel: 2, pierce: 8, spr: 0.035, auto: true },
      3: { name: "Chakram Solaire", pel: 3, pierce: 12, auto: true, splash: 2.2, tr: "#f97316", note: "RADICAL : 3 lames enflammées en éventail aller-retour !" }
    }
  },
  {
    id: "sawblade", name: "Lance-Scies Ricochet", cat: "Spécial", rarity: "epic", shape: "sawblade",
    dmg: 180, rpm: 165, mag: 8, res: 80, rel: 1.9, auto: true, spr: 0.01, pel: 1, zoom: 48,
    col: "#64748b", tr: "#f43f5e", len: 0.72, pierce: 5, special: "ricochet",
    desc: "Disques de scie circulaire qui rebondissent sur les murs pour découper les couloirs.",
    upgrades: {
      1: { name: "Scie Diamant", pierce: 7, rpmMult: 1.15 },
      2: { name: "Double Disque Néon", pel: 2, pierce: 8, spr: 0.025 },
      3: { name: "Tronçonneuse Plasma", pel: 2, pierce: 14, splash: 2.4, rpmMult: 1.3, tr: "#ff2a6d", note: "RADICAL : Disques plasma multi-rebonds qui découpent toute la salle !" }
    }
  },
  {
    id: "repulsor", name: "Canon Répulseur", cat: "Tactique", rarity: "rare", shape: "repulsor",
    dmg: 130, rpm: 135, mag: 6, res: 60, rel: 1.65, auto: false, spr: 0.03, pel: 1, zoom: 56,
    col: "#38bdf8", tr: "#bae6fd", len: 0.64, range: 18, splash: 5.4, special: "knockback", speedBonus: 1.10,
    desc: "Onde cinétique pure : repousse violemment toute la horde en arrière. Zéro blocage dans un coin.",
    upgrades: {
      1: { name: "Répulseur Sonique", splash: 6.4, range: 22 },
      2: { name: "Impulsion Gravité II", splash: 7.6, range: 26, auto: true, rpmMult: 1.25 },
      3: { name: "Canon Trou Blanc", splash: 9.5, range: 32, auto: true, rpmMult: 1.4, tr: "#00f5ff", note: "RADICAL : Onde de choc colossale qui balaye et fracasse tout !" }
    }
  },
  {
    id: "vampire", name: "Siphon Vampirique", cat: "Spécial", rarity: "epic", shape: "vampire",
    dmg: 74, rpm: 420, mag: 32, res: 224, rel: 1.75, auto: true, spr: 0.012, pel: 1, zoom: 46,
    col: "#881337", tr: "#f43f5e", len: 0.68, pierce: 2, special: "lifesteal",
    desc: "Rayon écarlate à pointeur laser qui vole la vie des zombies et régénère ta santé.",
    upgrades: {
      1: { name: "Croc Pourpre", pierce: 3, rpmMult: 1.15 },
      2: { name: "Dracula Mk II", pierce: 4, splash: 2.2, rpmMult: 1.22 },
      3: { name: "Seigneur Nosferatu", pierce: 6, splash: 3.2, rpmMult: 1.32, tr: "#ff2a6d", note: "RADICAL : Drain de vie de zone qui te rend quasi immortel !" }
    }
  },
  {
    id: "napalm", name: "Lance-Napalm Thermite", cat: "Spécial", rarity: "epic", shape: "napalm",
    dmg: 160, rpm: 115, mag: 6, res: 48, rel: 2.1, auto: false, spr: 0.016, pel: 1, zoom: 48,
    col: "#c2410c", tr: "#fb923c", len: 0.78, splash: 4.8, special: "firezone",
    desc: "Crée des flaques de napalm brûlantes pendant 6s pour bloquer les portes et escaliers.",
    upgrades: {
      1: { name: "Thermite MK2", splash: 5.8, magAdd: 2 },
      2: { name: "Napalm Bleu", splash: 6.8, auto: true, rpmMult: 1.3 },
      3: { name: "Enfer Liquide", splash: 8.2, auto: true, pel: 2, rpmMult: 1.4, tr: "#facc15", note: "RADICAL : Double boule de magma qui ralentit et carbonise toute une zone !" }
    }
  },
  {
    id: "medic", name: "Stim-Médic Bio", cat: "Support", rarity: "rare", shape: "medic",
    dmg: 86, rpm: 360, mag: 24, res: 192, rel: 1.5, auto: true, spr: 0.01, pel: 1, zoom: 46,
    col: "#059669", tr: "#34d399", len: 0.54, pierce: 2, special: "heal", speedBonus: 1.12,
    desc: "Fléchettes bio guidées par laser : acide sur zombies + soin sur alliés !",
    upgrades: {
      1: { name: "Bio-Injecteur II", pierce: 3, rpmMult: 1.18 },
      2: { name: "Sérum d'Émeraude", pierce: 4, splash: 2.8 },
      3: { name: "Nanobots Panacée", pierce: 6, splash: 4.2, rpmMult: 1.3, tr: "#4ade80", note: "RADICAL : Nuage de nanobots — soin de groupe + fonte acide de zone !" }
    }
  },
  {
    id: "orbital", name: "Désignateur Orbital D+", cat: "AD+", rarity: "miracle", shape: "orbital",
    dmg: 540, rpm: 50, mag: 2, res: 16, rel: 2.4, auto: false, spr: 0.002, pel: 1, zoom: 34,
    col: "#1e1b4b", tr: "#38bdf8", len: 0.58, range: 85, splash: 7.2, special: "orbital",
    desc: "Marque un point au laser continu : 0,9s plus tard un pilier orbital tombe du ciel.",
    upgrades: {
      1: { name: "Frappe Satellitaire II", splash: 8.2, magAdd: 1 },
      2: { name: "Canon Ionique AD+", splash: 9.2, magAdd: 2, rpmMult: 1.25 },
      3: { name: "Jugement Dernier", splash: 11.2, magAdd: 3, rpmMult: 1.4, tr: "#ff2a6d", note: "RADICAL : Rayon orbital géant + onde de choc sismique !" }
    }
  },

  // =========================================================
  // 3 TOURELLES PERMANENTES FAÇON COD / TF2 (1 MAX / JOUEUR)
  // =========================================================
  {
    id: "turret_mortar", name: "Tourelle Mortier", cat: "Tourelle", rarity: "epic", shape: "turret_mortar",
    isTurret: true, turretType: "mortar",
    dmg: 145, rpm: 38, mag: 1, res: 0, rel: 1.0, auto: false, spr: 0.01, pel: 1, zoom: 68,
    col: "#b45309", tr: "#f97316", len: 0.60, range: 28, splash: 4.4, pierce: 1, special: "turret",
    desc: "Tourelle permanente (déploiement 3s, 1 max, occupe son slot). Rotation lente + obus explosifs de zone ! [E] pour déplacer.",
    upgrades: {
      1: { name: "Mortier Auto MK2", splash: 5.2, rpmMult: 1.15 },
      2: { name: "Obusier Cyber", splash: 6.0, rpmMult: 1.28 },
      3: { name: "Artillerie Infernale", splash: 7.0, rpmMult: 1.42, tr: "#ff2a6d", note: "Obus géants (7m) + zone de feu au sol à chaque impact !" }
    }
  },
  {
    id: "turret_burst", name: "Tourelle Rafale", cat: "Tourelle", rarity: "rare", shape: "turret_burst",
    isTurret: true, turretType: "burst", burstCount: 3,
    dmg: 32, rpm: 220, mag: 1, res: 0, rel: 1.0, auto: false, spr: 0.012, pel: 1, zoom: 68,
    col: "#0f766e", tr: "#2dd4bf", len: 0.62, range: 24, splash: 0, pierce: 1, special: "turret",
    desc: "Tourelle permanente (déploiement 3s, 1 max, occupe son slot). Rotation vive + rafales rapides sans transpercer. [E] pour déplacer.",
    upgrades: {
      1: { name: "Sentinelle Rafale MK2", burstCount: 4, rpmMult: 1.15 },
      2: { name: "Tourelle Pulsation", burstCount: 4, rpmMult: 1.28 },
      3: { name: "Tempête Vulcan TF2", burstCount: 5, rpmMult: 1.40, tr: "#00f5ff", note: "Salves de 5 balles rapides (zéro perforation, soutien ultra-fiable) !" }
    }
  },
  {
    id: "turret_pierce", name: "Tourelle Perforante", cat: "Tourelle", rarity: "miracle", shape: "turret_pierce",
    isTurret: true, turretType: "pierce",
    dmg: 115, rpm: 78, mag: 1, res: 0, rel: 1.0, auto: false, spr: 0.004, pel: 1, zoom: 68,
    col: "#5b21b6", tr: "#c084fc", len: 0.68, range: 30, splash: 0, pierce: 4, special: "turret",
    desc: "Tourelle permanente (déploiement 3s, 1 max, occupe son slot). Cadence moyenne, gros dégâts et transperce la horde ! [E] pour déplacer.",
    upgrades: {
      1: { name: "Rail-Tourelle MK2", pierce: 5, rpmMult: 1.12 },
      2: { name: "Empaleuse Prismatique", pierce: 6, rpmMult: 1.22 },
      3: { name: "Canon Railgun TF2", pierce: 8, rpmMult: 1.32, tr: "#ff2a6d", note: "Rayons lourds qui transpercent 8 zombies d'affilée !" }
    }
  }
];

export const WEAPON_BY_ID = Object.fromEntries(WEAPONS.map((w) => [w.id, w]));

// =========================================================
// 0B. RÉSOLUTION DES STATS EFFECTIVES PAR NIVEAU PaP (0..3)
// =========================================================
export function getWeaponStats(wOrId, papInput = 0) {
  const base = typeof wOrId === "string" ? WEAPON_BY_ID[wOrId] : wOrId;
  if (!base) return getWeaponStats(WEAPONS[0], papInput);
  const lvl = normalizePapLevel(papInput);
  const tier = PAP_TIERS[lvl];

  const eff = {
    ...base,
    baseName: base.name,
    papLevel: lvl,
    tierLabel: tier.label,
    tierShort: tier.short,
    reticle: tier.reticle,
    tierAccent: tier.accent,
    transformNote: ""
  };

  let rpmMult = 1.0;
  let dmgBonus = 1.0;
  let magAdd = 0;

  if (base.upgrades && lvl > 0) {
    for (let k = 1; k <= lvl; k++) {
      const up = base.upgrades[k];
      if (!up) continue;
      if (up.name) eff.name = up.name;
      if (up.shape) eff.shape = up.shape;
      if (typeof up.auto === "boolean") eff.auto = up.auto;
      if (typeof up.pel === "number") eff.pel = up.pel;
      if (typeof up.pierce === "number") eff.pierce = Math.max(eff.pierce || 1, up.pierce);
      if (typeof up.splash === "number") eff.splash = Math.max(eff.splash || 0, up.splash);
      if (typeof up.range === "number") eff.range = up.range;
      if (typeof up.spr === "number") eff.spr = up.spr;
      if (typeof up.speedBonus === "number") eff.speedBonus = up.speedBonus;
      if (typeof up.burstCount === "number") eff.burstCount = up.burstCount;
      if (up.special) eff.special = up.special;
      if (up.tr) eff.tr = up.tr;
      if (up.rpmMult) rpmMult = Math.max(rpmMult, up.rpmMult);
      if (up.dmgBonus) dmgBonus *= up.dmgBonus;
      if (up.magAdd) magAdd = Math.max(magAdd, up.magAdd);
      if (up.note) eff.transformNote = up.note;
    }
  }

  eff.dmg = Math.round(base.dmg * tier.dmgMult * dmgBonus);
  eff.rpm = Math.round(base.rpm * rpmMult * (1 + lvl * 0.04));
  if (eff.isTurret) {
    eff.mag = 1;
    eff.res = 0;
  } else {
    eff.mag = Math.max(1, Math.ceil(base.mag * tier.magMult) + magAdd);
    eff.res = Math.max(eff.mag * 3, Math.ceil(base.res * tier.resMult) + magAdd * 6);
  }
  eff.rel = Math.max(0.55, Math.round(base.rel * tier.relMult * 100) / 100);
  eff.spr = Math.max(0.001, Math.round(eff.spr * tier.sprMult * 10000) / 10000);
  eff.zoom = eff.isTurret ? 68 : Math.max(18, Math.round((base.zoom || 48) + tier.zoomDelta));
  eff.pierce = eff.pierce || 1;
  eff.splash = eff.splash || 0;
  eff.pel = eff.pel || 1;

  eff.burstDmg = Math.round(eff.dmg * eff.pel * (eff.special === "boomerang" ? 1.85 : 1));
  eff.dps = Math.round(eff.burstDmg * (eff.rpm / 60));
  eff.totalAmmo = eff.isTurret ? 9999 : (eff.mag + eff.res);
  eff.displayName = lvl > 0 && eff.name === base.name ? `${base.name} ${tier.label}` : eff.name;
  return eff;
}

export function getWeaponNormalizedStats(wOrId, papLevel = 0) {
  const s = getWeaponStats(wOrId, papLevel);
  const clamp = (v) => Math.max(4, Math.min(100, Math.round(v)));
  const scale = 1 + normalizePapLevel(papLevel) * 0.85;
  return {
    stats: s,
    bars: [
      { key: "dmg",    label: "💥 Dégâts / tir", value: `${s.burstDmg}${s.pel > 1 ? ` (${s.pel}×${s.dmg})` : ""}`, pct: clamp((s.burstDmg / (480 * scale)) * 100), color: "#ef4444" },
      { key: "dps",    label: "⚡ DPS théorique", value: `${s.dps}/s`,                                            pct: clamp((s.dps / (1300 * scale)) * 100),     color: "#f97316" },
      { key: "rpm",    label: "🔥 Cadence",       value: `${s.rpm} RPM`,                                          pct: clamp((s.rpm / 1350) * 100),               color: "#facc15" },
      { key: "ammo",   label: "📦 Munitions",     value: s.isTurret ? "∞ (COD/TF2)" : `${s.mag} / ${s.res}`,      pct: s.isTurret ? 100 : clamp((s.totalAmmo / 750) * 100), color: "#38bdf8" },
      { key: "rel",    label: "🔄 Rechargement",  value: s.isTurret ? "Déploiement 3s" : `${s.rel.toFixed(2)}s`,  pct: s.isTurret ? 100 : clamp(((3.6 - s.rel) / 3.0) * 100), color: "#10b981" },
      { key: "acc",    label: "🎯 Précision",     value: s.spr <= 0.008 ? "Laser" : (s.spr <= 0.02 ? "Haute" : (s.spr <= 0.04 ? "Moyenne" : "Large")), pct: clamp((1 - Math.min(0.09, s.spr) / 0.095) * 100), color: "#a855f7" },
      { key: "pierce", label: "🗡️ Transperce",    value: `${s.pierce} cible${s.pierce > 1 ? "s" : ""}`,           pct: clamp((s.pierce / 12) * 100),              color: "#22d3ee" },
      { key: "splash", label: "💣 Zone (Splash)", value: s.splash > 0 ? `${s.splash.toFixed(1)} m` : "Aucun",     pct: s.splash > 0 ? clamp((s.splash / 11) * 100) : 0, color: "#fb7185" }
    ]
  };
}

// =========================================================
// 0C. WIDGET GRAPHIQUE INTERACTIF DE L'ARSENAL (LOBBY / PAUSE)
// =========================================================
export function renderArsenalPanel(container, { initialWeaponId = null, initialPap = 0, onClose = null } = {}) {
  const RARITY_META = {
    common:   { label: "Classique", col: "#94a3b8" },
    uncommon: { label: "Avancée",   col: "#22c55e" },
    rare:     { label: "Rare",      col: "#38bdf8" },
    epic:     { label: "Épique",    col: "#c084fc" },
    miracle:  { label: "Miracle",   col: "#facc15" }
  };

  const cats = ["Toutes", ...new Set(WEAPONS.map((w) => w.cat))];
  let activeCat = "Toutes";
  let activePap = normalizePapLevel(initialPap);
  let selectedId = initialWeaponId && WEAPON_BY_ID[initialWeaponId] ? initialWeaponId : WEAPONS[0].id;
  let sortBy = "dps";

  function draw() {
    const filtered = WEAPONS
      .filter((w) => activeCat === "Toutes" || w.cat === activeCat)
      .map((w) => getWeaponStats(w, activePap))
      .sort((a, b) => {
        if (sortBy === "dmg") return b.burstDmg - a.burstDmg;
        if (sortBy === "rpm") return b.rpm - a.rpm;
        if (sortBy === "ammo") return b.totalAmmo - a.totalAmmo;
        return b.dps - a.dps;
      });

    if (!filtered.some((w) => w.id === selectedId) && filtered.length) selectedId = filtered[0].id;
    const { stats: sel, bars } = getWeaponNormalizedStats(selectedId, activePap);
    const maxDpsInList = Math.max(1, ...filtered.map((w) => w.dps));
    const rar = RARITY_META[sel.rarity] || RARITY_META.common;

    container.innerHTML = `
      <style>
        .za-shell { display:flex; flex-direction:column; gap:10px; background:rgba(8,12,24,0.96); border:1.5px solid rgba(56,189,248,0.4); border-radius:14px; padding:14px; color:#f8fafc; font-family:'Segoe UI',system-ui,sans-serif; }
        .za-head { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; }
        .za-pills { display:flex; flex-wrap:wrap; gap:5px; }
        .za-pill { padding:4px 10px; border-radius:99px; font-size:0.75rem; font-weight:800; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.16); color:#cbd5e1; cursor:pointer; }
        .za-pill.on { background:rgba(0,212,255,0.22); border-color:#00d4ff; color:#fff; }
        .za-pap-btn { padding:5px 11px; border-radius:8px; font-size:0.78rem; font-weight:900; background:rgba(255,255,255,0.05); border:1.5px solid rgba(255,255,255,0.16); color:#cbd5e1; cursor:pointer; }
        .za-pap-btn.on { border-color:var(--pc); color:#fff; background:color-mix(in srgb, var(--pc) 28%, rgba(10,14,26,0.95)); box-shadow:0 0 12px color-mix(in srgb, var(--pc) 40%, transparent); }
        .za-body { display:grid; grid-template-columns: minmax(220px, 1fr) minmax(280px, 1.35fr); gap:12px; }
        @media (max-width: 720px) { .za-body { grid-template-columns: 1fr; } }
        .za-list { max-height:360px; overflow-y:auto; display:flex; flex-direction:column; gap:4px; padding-right:4px; }
        .za-item { display:flex; flex-direction:column; gap:3px; padding:7px 9px; border-radius:9px; background:rgba(255,255,255,0.04); border:1px solid transparent; cursor:pointer; text-align:left; color:#f8fafc; }
        .za-item:hover { background:rgba(255,255,255,0.08); }
        .za-item.on { border-color:#facc15; background:rgba(250,204,21,0.14); }
        .za-mini-bar { height:5px; border-radius:99px; background:rgba(255,255,255,0.1); overflow:hidden; }
        .za-mini-fill { height:100%; border-radius:99px; }
        .za-detail { background:rgba(15,23,42,0.75); border:1px solid rgba(255,255,255,0.14); border-radius:12px; padding:12px; display:flex; flex-direction:column; gap:8px; }
        .za-bar-row { display:grid; grid-template-columns: 122px 1fr 96px; align-items:center; gap:8px; font-size:0.78rem; }
        .za-track { height:9px; border-radius:99px; background:rgba(255,255,255,0.12); overflow:hidden; }
        .za-fill { height:100%; border-radius:99px; transition:width 0.2s ease; }
        .za-mut { background:rgba(232,121,249,0.12); border:1px solid rgba(232,121,249,0.45); border-radius:9px; padding:7px 10px; font-size:0.78rem; color:#f5d0fe; }
      </style>
      <div class="za-shell">
        <div class="za-head">
          <div>
            <strong style="font-size:1rem;color:#ffb703;">📊 ARSENAL & GRAPHIQUE DES STATS (${WEAPONS.length} ARMES)</strong>
            <div style="font-size:0.74rem;color:#94a3b8;">Compare les dégâts, DPS, rechargement, précision, transperce & mutations PaP I / II / III</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            ${PAP_TIERS.map((t) => `
              <button type="button" class="za-pap-btn ${activePap === t.level ? "on" : ""}" style="--pc:${t.accent};" data-pap="${t.level}">
                ${t.short}${t.cost ? ` (${t.cost})` : ""}
              </button>
            `).join("")}
            ${onClose ? `<button type="button" class="za-pill" data-close="1">✕ Fermer</button>` : ""}
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;align-items:center;">
          <div class="za-pills">
            ${cats.map((c) => `<button type="button" class="za-pill ${activeCat === c ? "on" : ""}" data-cat="${c}">${c}</button>`).join("")}
          </div>
          <div class="za-pills">
            <span style="font-size:0.72rem;color:#94a3b8;align-self:center;">Tri :</span>
            ${[["dps", "DPS"], ["dmg", "Dégâts"], ["rpm", "Cadence"], ["ammo", "Munitions"]].map(([k, l]) =>
              `<button type="button" class="za-pill ${sortBy === k ? "on" : ""}" data-sort="${k}">${l}</button>`
            ).join("")}
          </div>
        </div>

        <div class="za-body">
          <div class="za-list">
            ${filtered.map((w) => {
              const r = RARITY_META[w.rarity] || RARITY_META.common;
              const pct = Math.max(6, Math.round((w.dps / maxDpsInList) * 100));
              return `
                <button type="button" class="za-item ${w.id === selectedId ? "on" : ""}" data-wid="${w.id}">
                  <div style="display:flex;justify-content:space-between;gap:6px;font-size:0.8rem;font-weight:800;">
                    <span>${w.displayName}</span>
                    <span style="color:${r.col};font-size:0.72rem;">${w.dps} DPS</span>
                  </div>
                  <div style="display:flex;justify-content:space-between;font-size:0.69rem;color:#94a3b8;">
                    <span>${w.cat} • ${r.label}</span>
                    <span>💥 ${w.burstDmg} • 📦 ${w.isTurret ? "∞" : `${w.mag}/${w.res}`}</span>
                  </div>
                  <div class="za-mini-bar"><div class="za-mini-fill" style="width:${pct}%;background:${w.tr || r.col};"></div></div>
                </button>
              `;
            }).join("")}
          </div>

          <div class="za-detail">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <div>
                <div style="font-size:1.1rem;font-weight:900;color:${sel.tierAccent};">${sel.displayName}</div>
                <div style="font-size:0.76rem;color:#94a3b8;">${sel.cat} • <span style="color:${rar.col};font-weight:800;">${rar.label}</span> • ${sel.isTurret ? "Tourelle COD/TF2 Permanente (3s)" : `Tir : ${sel.auto ? "Auto" : "Semi-auto"} • Zoom FOV ${sel.zoom}°`}</div>
              </div>
              <span style="padding:3px 9px;border-radius:99px;font-size:0.72rem;font-weight:900;border:1px solid ${sel.tierAccent};color:${sel.tierAccent};">
                ${sel.tierShort}
              </span>
            </div>

            <div style="font-size:0.8rem;color:#cbd5e1;line-height:1.35;">${sel.desc || ""}</div>

            <div style="display:flex;flex-direction:column;gap:6px;margin-top:2px;">
              ${bars.map((b) => `
                <div class="za-bar-row">
                  <span style="color:#cbd5e1;font-weight:700;">${b.label}</span>
                  <div class="za-track"><div class="za-fill" style="width:${b.pct}%;background:${b.color};"></div></div>
                  <span style="text-align:right;font-weight:900;color:#f8fafc;">${b.value}</span>
                </div>
              `).join("")}
            </div>

            ${sel.transformNote ? `<div class="za-mut">✨ <strong>Effet ${sel.tierLabel} :</strong> ${sel.transformNote}</div>` : ""}
            ${activePap < 3 && WEAPON_BY_ID[sel.id]?.upgrades?.[3]?.note ? `
              <div style="font-size:0.74rem;color:#facc15;opacity:0.9;">
                🔮 <strong>Aperçu PaP III (${WEAPON_BY_ID[sel.id].upgrades[3].name || sel.baseName}) :</strong> ${WEAPON_BY_ID[sel.id].upgrades[3].note}
              </div>
            ` : ""}
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-pap]").forEach((b) => b.addEventListener("click", () => { activePap = Number(b.dataset.pap); draw(); }));
    container.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => { activeCat = b.dataset.cat; draw(); }));
    container.querySelectorAll("[data-sort]").forEach((b) => b.addEventListener("click", () => { sortBy = b.dataset.sort; draw(); }));
    container.querySelectorAll("[data-wid]").forEach((b) => b.addEventListener("click", () => { selectedId = b.dataset.wid; draw(); }));
    container.querySelector("[data-close]")?.addEventListener("click", () => onClose?.());
  }

  draw();
  return { refresh: draw };
}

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

  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.86, 0);
  root.add(bodyPivot);

  const pelvis = new THREE.Mesh(ZG.pelvis, pantsMat);
  bodyPivot.add(pelvis);

  const torso = new THREE.Mesh(ZG.torso, shirtMat);
  torso.position.set(0, 0.38, -0.03);
  torso.rotation.x = 0.14;
  bodyPivot.add(torso);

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

export function animateZombieMesh(mesh, dt) {
  const u = mesh.userData;
  if (!u || !u.armL) return;

  if (u.skinMat) {
    const wantHex = u.frozen ? 0x38bdf8 : u.baseSkinColor;
    if (u.skinMat.color.getHex() !== wantHex) u.skinMat.color.setHex(wantHex);
  }

  const speedMult = u.frozen ? 0.32 : 1.0;
  u.phase += dt * (u.state === "rip" ? 13 : (u.state === "climb" ? 10 : 9.5)) * speedMult;
  const p = u.phase;

  if (u.state === "rip") {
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
// 2. MODÈLES 3D DISTINCTS (45 ARMES + LASERS TACTIQUES / PaP III)
// =========================================================
const TP_LASER_GEO = new THREE.CylinderGeometry(0.008, 0.008, 7.5, 6, 1, true);
TP_LASER_GEO.rotateX(Math.PI / 2);
TP_LASER_GEO.translate(0, 0, -3.75);

const FP_LASER_GEO = new THREE.CylinderGeometry(0.0048, 0.0048, 1.0, 6, 1, true);
FP_LASER_GEO.rotateX(Math.PI / 2);
FP_LASER_GEO.translate(0, 0, -0.5);

function buildWeaponModel(baseWeapon, papInput, forceShape = null) {
  const papLevel = normalizePapLevel(papInput);
  const w = getWeaponStats(baseWeapon, papLevel);
  const activeShape = forceShape || w.shape;
  const g = new THREE.Group();

  const mainColor = papLevel === 0 ? w.col : (papLevel === 1 ? 0xeab308 : (papLevel === 2 ? 0x0f172a : 0x16091f));
  const metalColor = papLevel === 0 ? 0x475569 : (papLevel === 1 ? 0xfde047 : (papLevel === 2 ? 0x38bdf8 : 0xf43f5e));
  const woodColor = papLevel === 0 ? 0x7c4a21 : (papLevel === 1 ? 0xd97706 : (papLevel === 2 ? 0x1e293b : 0x4c0519));
  const glowColor = papLevel === 0 ? w.tr : (papLevel === 1 ? 0xe879f9 : (papLevel === 2 ? 0x00f5ff : 0xff2a6d));

  const mainMat = new THREE.MeshLambertMaterial({
    color: mainColor,
    emissive: papLevel >= 2 ? (papLevel === 2 ? 0x083344 : 0x3b0764) : 0x000000,
    emissiveIntensity: papLevel >= 2 ? 0.5 : 0
  });
  const darkMat = new THREE.MeshLambertMaterial({ color: papLevel === 3 ? 0x09040e : 0x18181b });
  const metalMat = new THREE.MeshLambertMaterial({ color: metalColor });
  const woodMat = new THREE.MeshLambertMaterial({ color: woodColor });
  const glowMat = new THREE.MeshBasicMaterial({ color: glowColor });
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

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
  let papHalo = null;
  let muzzleZ = -0.62;
  let isAkimbo = false;
  let isCarriedTurret = false;
  let leftPistol = null;
  let rightPistol = null;

  switch (activeShape) {
    case "pistol":
    case "deagle": {
      const heavy = activeShape === "deagle";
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
      const isGrenadeLauncher = Boolean(w.splash && w.splash >= 3);
      const makeOne = (xOff) => {
        const pg = new THREE.Group();
        const s = new THREE.Mesh(new THREE.BoxGeometry(isGrenadeLauncher ? 0.075 : 0.055, isGrenadeLauncher ? 0.088 : 0.07, 0.34), mainMat);
        s.position.set(0, 0.02, -0.13);
        const gr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 0.075), darkMat);
        gr.position.set(0, -0.08, 0.0); gr.rotation.x = 0.25;
        const si = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.024, 0.02), glowMat);
        si.position.set(0, 0.072, -0.26);
        pg.add(s, gr, si);
        if (isGrenadeLauncher) {
          const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.16, 8), metalMat);
          tube.rotation.x = Math.PI / 2; tube.position.set(0, 0.025, -0.34);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 12), glowMat);
          ring.position.set(0, 0.025, -0.40);
          pg.add(tube, ring);
        }
        pg.position.set(xOff, 0, 0);
        g.add(pg);
        return pg;
      };
      leftPistol = makeOne(-0.46);
      rightPistol = makeOne(0.04);
      muzzleZ = isGrenadeLauncher ? -0.44 : -0.34;
      break;
    }

    case "smg": {
      addBox(0.075, 0.10, 0.42, 0, 0.01, -0.12, mainMat);
      addCyl(0.02, 0.02, 0.24, 0, 0.02, -0.42, darkMat);
      addBox(0.04, 0.24, 0.055, 0, -0.15, -0.22, darkMat, -0.12, 0, 0);
      addBox(0.055, 0.15, 0.075, 0, -0.10, 0.04, darkMat, 0.22, 0, 0);
      addBox(0.02, 0.03, 0.03, 0, 0.075, -0.28, glowMat);
      muzzleZ = -0.56;
      break;
    }

    case "thompson": {
      addBox(0.08, 0.10, 0.44, 0, 0.01, -0.12, metalMat);
      addCyl(0.022, 0.024, 0.28, 0, 0.02, -0.45, darkMat);
      addCyl(0.11, 0.11, 0.07, 0, -0.11, -0.18, darkMat, Math.PI / 2, 0, 0, 14);
      addBox(0.06, 0.08, 0.20, 0, -0.02, -0.34, woodMat);
      addBox(0.055, 0.15, 0.075, 0, -0.10, 0.05, woodMat, 0.25, 0, 0);
      muzzleZ = -0.62;
      break;
    }

    case "p90": {
      addBox(0.085, 0.15, 0.48, 0, -0.02, -0.12, mainMat);
      addBox(0.065, 0.04, 0.34, 0, 0.075, -0.14, new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.72 }));
      addBox(0.04, 0.055, 0.08, 0, 0.11, -0.25, darkMat);
      addCyl(0.022, 0.022, 0.16, 0, 0.01, -0.40, darkMat);
      muzzleZ = -0.50;
      break;
    }

    case "ak47": {
      addBox(0.08, 0.10, 0.44, 0, 0.01, -0.10, darkMat);
      addBox(0.085, 0.085, 0.26, 0, 0.0, -0.40, woodMat);
      addCyl(0.02, 0.02, 0.34, 0, 0.02, -0.64, metalMat);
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
      addBox(0.055, 0.055, 0.11, 0, 0.09, -0.12, darkMat);
      addBox(0.03, 0.03, 0.02, 0, 0.095, -0.12, glowMat);
      addBox(0.055, 0.15, 0.075, 0, -0.10, 0.04, darkMat, 0.22, 0, 0);
      muzzleZ = -0.74;
      break;
    }

    case "famas": {
      addBox(0.08, 0.12, 0.52, 0, -0.01, -0.12, mainMat);
      addBox(0.05, 0.035, 0.42, 0, 0.11, -0.14, darkMat);
      addBox(0.045, 0.07, 0.05, 0, 0.07, 0.04, darkMat);
      addBox(0.045, 0.07, 0.05, 0, 0.07, -0.32, darkMat);
      addBox(0.042, 0.18, 0.07, 0, -0.14, 0.08, darkMat);
      addCyl(0.02, 0.02, 0.24, 0, 0.01, -0.48, metalMat);
      muzzleZ = -0.62;
      break;
    }

    case "doublebarrel": {
      addBox(0.095, 0.085, 0.28, 0, -0.01, 0.02, woodMat);
      addCyl(0.026, 0.026, 0.62, -0.03, 0.035, -0.40, metalMat);
      addCyl(0.026, 0.026, 0.62, 0.03, 0.035, -0.40, metalMat);
      addBox(0.09, 0.05, 0.22, 0, -0.01, -0.28, woodMat);
      muzzleZ = -0.74;
      break;
    }

    case "shotgun": {
      addBox(0.085, 0.11, 0.42, 0, 0.0, -0.08, mainMat);
      addCyl(0.028, 0.028, 0.56, 0, 0.04, -0.48, metalMat);
      addCyl(0.022, 0.022, 0.48, 0, -0.015, -0.44, darkMat);
      addBox(0.095, 0.065, 0.22, 0, -0.025, -0.42, woodMat);
      muzzleZ = -0.78;
      break;
    }

    case "aa12": {
      addBox(0.10, 0.14, 0.58, 0, 0.0, -0.16, mainMat);
      addCyl(0.032, 0.032, 0.24, 0, 0.02, -0.54, darkMat);
      addCyl(0.115, 0.115, 0.09, 0, -0.14, -0.22, darkMat, Math.PI / 2, 0, 0, 14);
      muzzleZ = -0.68;
      break;
    }

    case "lmg": {
      addBox(0.11, 0.13, 0.56, 0, 0.01, -0.14, mainMat);
      addCyl(0.032, 0.036, 0.52, 0, 0.03, -0.62, metalMat);
      addBox(0.16, 0.17, 0.14, 0, -0.14, -0.20, darkMat);
      addBox(0.03, 0.05, 0.03, 0, 0.09, -0.82, glowMat);
      muzzleZ = -0.90;
      break;
    }

    case "sniper":
    case "barrett": {
      const is50 = activeShape === "barrett";
      addBox(is50 ? 0.10 : 0.075, is50 ? 0.12 : 0.09, 0.54, 0, 0.0, -0.12, mainMat);
      addCyl(is50 ? 0.028 : 0.02, is50 ? 0.03 : 0.022, is50 ? 0.68 : 0.56, 0, 0.025, is50 ? -0.68 : -0.62, darkMat);
      if (is50) {
        addBox(0.085, 0.055, 0.10, 0, 0.025, -1.03, metalMat);
        addBox(0.055, 0.16, 0.12, 0, -0.13, -0.18, darkMat);
      }
      addCyl(0.036, 0.03, 0.34, 0, 0.115, -0.16, darkMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.034, 0.034, 0.02, 0, 0.115, 0.01, new THREE.MeshBasicMaterial({ color: glowColor }), Math.PI / 2, 0, 0, 10);
      muzzleZ = is50 ? -1.08 : -0.92;
      break;
    }

    case "rpg": {
      addCyl(0.052, 0.052, 0.88, 0, 0.02, -0.22, mainMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.085, 0.05, 0.18, 0, 0.02, 0.26, darkMat, Math.PI / 2, 0, 0, 10);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.28, 10), new THREE.MeshLambertMaterial({ color: papLevel > 0 ? metalColor : 0x365314 }));
      cone.rotation.x = -Math.PI / 2; cone.position.set(0, 0.02, -0.78);
      g.add(cone);
      addBox(0.055, 0.14, 0.07, 0, -0.09, -0.18, woodMat, 0.2, 0, 0);
      muzzleZ = -0.94;
      break;
    }

    case "raygun":
    case "raygun2": {
      const mk2 = activeShape === "raygun2";
      addBox(0.085, 0.10, mk2 ? 0.44 : 0.30, 0, 0.02, -0.14, mainMat);
      addCyl(0.032, 0.055, mk2 ? 0.38 : 0.26, 0, 0.03, mk2 ? -0.46 : -0.36, metalMat, Math.PI / 2, 0, 0, 10);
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
      addCyl(0.16, 0.08, 0.28, 0, 0.02, -0.56, metalMat, Math.PI / 2, 0, 0, 12);
      const dishGlow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 6, 16), glowMat);
      dishGlow.position.set(0, 0.02, -0.68);
      g.add(dishGlow);
      muzzleZ = -0.74;
      break;
    }

    case "cryo": {
      addBox(0.095, 0.11, 0.50, 0, 0.0, -0.16, mainMat);
      addCyl(0.055, 0.055, 0.28, 0, 0.11, -0.18, glowMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.042, 0.03, 0.24, 0, 0.01, -0.50, metalMat);
      muzzleZ = -0.66;
      break;
    }

    case "flamethrower": {
      addBox(0.10, 0.12, 0.48, 0, 0.0, -0.14, darkMat);
      addCyl(0.055, 0.055, 0.34, -0.075, -0.05, -0.12, mainMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.055, 0.055, 0.34, 0.075, -0.05, -0.12, mainMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.028, 0.028, 0.42, 0, 0.03, -0.56, metalMat);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.10, 6), glowMat);
      flame.position.set(0, 0.08, -0.78);
      g.add(flame);
      muzzleZ = -0.80;
      break;
    }

    case "minigun": {
      addBox(0.15, 0.17, 0.36, 0, -0.03, -0.06, darkMat);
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
      const limbs = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 6, 16, Math.PI), mainMat);
      limbs.rotation.x = Math.PI / 2; limbs.rotation.z = Math.PI;
      limbs.position.set(0, 0.03, -0.44);
      g.add(limbs);
      addCyl(0.012, 0.012, 0.48, 0, 0.055, -0.34, glowMat);
      muzzleZ = -0.62;
      break;
    }

    case "railgun": {
      addBox(0.11, 0.14, 0.42, 0, 0.0, -0.10, darkMat);
      addBox(0.025, 0.035, 0.60, -0.055, 0.035, -0.55, mainMat);
      addBox(0.025, 0.035, 0.60, 0.055, 0.035, -0.55, mainMat);
      addBox(0.035, 0.025, 0.56, 0, 0.035, -0.54, glowMat);
      muzzleZ = -0.88;
      break;
    }

    case "fecal": {
      addCyl(0.085, 0.095, 0.72, 0, 0.02, -0.26, mainMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.075, 0.075, 0.24, 0, 0.13, -0.20, glowMat, 0, 0, 0, 10);
      const splat = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 12), glowMat);
      splat.position.set(0, 0.02, -0.62);
      g.add(splat);
      muzzleZ = -0.68;
      break;
    }

    case "banana": {
      const curve = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.044, 8, 16, Math.PI * 0.72), mainMat);
      curve.rotation.y = Math.PI / 2; curve.rotation.z = -0.55;
      curve.position.set(0, -0.10, -0.16);
      g.add(curve);
      addBox(0.032, 0.05, 0.032, 0, 0.06, -0.30, new THREE.MeshLambertMaterial({ color: 0x451a03 }));
      muzzleZ = -0.36;
      break;
    }

    case "trailpole": {
      [-0.045, 0.045].forEach((xOff) => {
        addCyl(0.013, 0.016, 0.84, xOff, 0.02, -0.36, darkMat);
        addCyl(0.024, 0.024, 0.16, xOff, 0.02, 0.02, mainMat);
        const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.012, 10), glowMat);
        basket.rotation.x = Math.PI / 2; basket.position.set(xOff, 0.02, -0.70);
        g.add(basket);
      });
      muzzleZ = -0.80;
      break;
    }

    case "blackhole": {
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

    case "monkey": {
      const furMat = new THREE.MeshLambertMaterial({ color: papLevel > 0 ? mainColor : 0x78350f });
      const vestMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
      addBox(0.13, 0.16, 0.11, 0, -0.02, -0.26, vestMat);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), furMat);
      head.position.set(0, 0.11, -0.26);
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.055, 8), vestMat);
      hat.position.set(0, 0.19, -0.26);
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), glowMat);
      eyeL.position.set(-0.028, 0.12, -0.33);
      const eyeR = eyeL.clone(); eyeR.position.x = 0.028;
      spinPart = new THREE.Group();
      spinPart.position.set(0, 0.0, -0.36);
      const cymL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.012, 12), goldMat);
      cymL.rotation.z = Math.PI / 2; cymL.position.x = -0.05;
      const cymR = cymL.clone(); cymR.position.x = 0.05;
      spinPart.add(cymL, cymR);
      g.add(head, hat, eyeL, eyeR, spinPart);
      muzzleZ = -0.42;
      break;
    }

    case "mine": {
      addBox(0.24, 0.14, 0.06, 0, 0.0, -0.28, mainMat);
      addBox(0.20, 0.03, 0.068, 0, 0.035, -0.28, darkMat);
      addBox(0.04, 0.03, 0.04, -0.06, 0.085, -0.28, metalMat);
      addBox(0.04, 0.03, 0.04, 0.06, 0.085, -0.28, metalMat);
      addCyl(0.005, 0.005, 0.28, -0.05, 0.02, -0.44, glowMat, Math.PI / 2, 0.15, 0, 5);
      addCyl(0.005, 0.005, 0.28, 0.05, 0.02, -0.44, glowMat, Math.PI / 2, -0.15, 0, 5);
      muzzleZ = -0.42;
      break;
    }

    case "boomerang": {
      spinPart = new THREE.Group();
      spinPart.position.set(0, 0.0, -0.32);
      const wing1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.07), mainMat);
      wing1.position.set(-0.08, 0, -0.06); wing1.rotation.y = 0.55;
      const wing2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.07), mainMat);
      wing2.position.set(0.08, 0, -0.06); wing2.rotation.y = -0.55;
      const edge = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.01, 6, 16, Math.PI), glowMat);
      edge.rotation.x = Math.PI / 2; edge.position.set(0, 0, -0.04);
      spinPart.add(wing1, wing2, edge);
      g.add(spinPart);
      muzzleZ = -0.45;
      break;
    }

    case "sawblade": {
      addBox(0.11, 0.12, 0.52, 0, -0.02, -0.14, darkMat);
      addBox(0.14, 0.03, 0.24, 0, 0.045, -0.42, mainMat);
      spinPart = new THREE.Group();
      spinPart.position.set(0, 0.02, -0.50);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.018, 14), metalMat);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 6, 16), glowMat);
      rim.rotation.x = Math.PI / 2;
      spinPart.add(disc, rim);
      g.add(spinPart);
      muzzleZ = -0.66;
      break;
    }

    case "repulsor": {
      addBox(0.12, 0.13, 0.44, 0, 0.0, -0.14, darkMat);
      addCyl(0.12, 0.065, 0.22, 0, 0.02, -0.44, mainMat, Math.PI / 2, 0, 0, 12);
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 6, 16), glowMat);
      r1.position.set(0, 0.02, -0.52);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 16), glowMat);
      r2.position.set(0, 0.02, -0.60);
      g.add(r1, r2);
      muzzleZ = -0.64;
      break;
    }

    case "vampire": {
      addBox(0.085, 0.10, 0.52, 0, 0.0, -0.16, darkMat);
      addCyl(0.048, 0.048, 0.30, 0, 0.095, -0.18, glowMat, Math.PI / 2, 0, 0, 10);
      const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.26, 6), metalMat);
      fangL.rotation.x = -Math.PI / 2; fangL.position.set(-0.045, 0.01, -0.55);
      const fangR = fangL.clone(); fangR.position.x = 0.045;
      g.add(fangL, fangR);
      muzzleZ = -0.68;
      break;
    }

    case "napalm": {
      addBox(0.10, 0.12, 0.44, 0, 0.0, -0.12, darkMat);
      addCyl(0.095, 0.095, 0.14, 0, -0.02, -0.28, mainMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.045, 0.045, 0.34, 0, 0.02, -0.52, metalMat, Math.PI / 2, 0, 0, 10);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 12), glowMat);
      ring.position.set(0, 0.02, -0.68);
      g.add(ring);
      muzzleZ = -0.72;
      break;
    }

    case "turret_mortar":
    case "turret_burst":
    case "turret_pierce":
    case "turret": {
      isCarriedTurret = true;
      const tType = activeShape === "turret_mortar" ? "mortar" : (activeShape === "turret_pierce" ? "pierce" : "burst");
      const carryG = new THREE.Group();
      carryG.scale.setScalar(0.46);
      carryG.position.set(0, -0.26, -0.26);

      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.62, 0.09), darkMat);
        leg.position.set(Math.sin(ang) * 0.30, 0.26, Math.cos(ang) * 0.30);
        leg.rotation.z = -Math.sin(ang) * 0.42;
        leg.rotation.x = Math.cos(ang) * 0.42;
        carryG.add(leg);
      }
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.56, 8), darkMat);
      pylon.position.y = 0.34;
      const baseRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.028, 6, 16),
        new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.72 })
      );
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.y = 0.08;
      carryG.add(pylon, baseRing);

      const head = new THREE.Group();
      head.position.y = 0.76;

      if (tType === "mortar") {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.56), mainMat);
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.44, 10), darkMat);
        drum.rotation.z = Math.PI / 2; drum.position.set(0, -0.02, 0.14);
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.74, 10), metalMat);
        tube.rotation.x = Math.PI / 2 - 0.38;
        tube.position.set(0, 0.24, -0.34);
        const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.022, 6, 14), glowMat);
        muzzleRing.position.set(0, 0.38, -0.66);
        muzzleRing.rotation.x = -0.38;
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.04), glowMat);
        eye.position.set(0, 0.06, -0.29);
        head.add(body, drum, tube, muzzleRing, eye);
      } else if (tType === "pierce") {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.32, 0.64), mainMat);
        const railL = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.09, 0.96), metalMat);
        railL.position.set(-0.09, 0.05, -0.58);
        const railR = railL.clone(); railR.position.x = 0.09;
        const core = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.90), glowMat);
        core.position.set(0, 0.05, -0.56);
        const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.32, 8), darkMat);
        scope.rotation.x = Math.PI / 2; scope.position.set(0, 0.23, -0.14);
        const lens = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), glowMat);
        lens.position.set(0, 0.23, -0.30);
        head.add(body, railL, railR, core, scope, lens);
      } else {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.56), mainMat);
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.66, 6), metalMat);
        b1.rotation.x = Math.PI / 2; b1.position.set(-0.08, 0.02, -0.48);
        const b2 = b1.clone(); b2.position.set(0.08, 0.02, -0.48);
        const b3 = b1.clone(); b3.position.set(0, 0.10, -0.48);
        const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 12), glowMat);
        clamp.position.set(0, 0.05, -0.68);
        const sensor = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), glowMat);
        sensor.position.set(0, 0.21, -0.16);
        head.add(body, b1, b2, b3, clamp, sensor);
      }

      if (papLevel >= 2) {
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.38), glowMat);
        wingL.position.set(-0.30, 0.06, -0.02);
        const wingR = wingL.clone(); wingR.position.x = 0.30;
        head.add(wingL, wingR);
      }
      if (papLevel >= 3) {
        papHalo = new THREE.Group();
        papHalo.position.set(0, 1.28, 0);
        const h1 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 6, 18), glowMat);
        const h2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.016, 6, 18), goldMat);
        h2.rotation.x = Math.PI / 3;
        papHalo.add(h1, h2);
        carryG.add(papHalo);
      }

      carryG.add(head);
      g.add(carryG);
      muzzleZ = -0.65;
      break;
    }

    case "turret_remote": {
      addBox(0.16, 0.22, 0.035, 0, -0.02, -0.22, darkMat, -0.45, 0, 0);
      addBox(0.13, 0.12, 0.01, 0, 0.01, -0.236, glowMat, -0.45, 0, 0);
      addBox(0.04, 0.025, 0.015, -0.035, -0.08, -0.20, metalMat, -0.45, 0, 0);
      addBox(0.04, 0.025, 0.015, 0.035, -0.08, -0.20, goldMat, -0.45, 0, 0);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.16, 6), metalMat);
      ant.position.set(0.06, 0.14, -0.26);
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), glowMat);
      beacon.position.set(0.06, 0.23, -0.26);
      spinPart = beacon;
      g.add(ant, beacon);
      muzzleZ = -0.30;
      break;
    }

    case "medic": {
      addBox(0.075, 0.10, 0.40, 0, 0.01, -0.16, new THREE.MeshLambertMaterial({ color: 0xf1f5f9 }));
      addCyl(0.036, 0.036, 0.26, 0, 0.08, -0.18, glowMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.01, 0.014, 0.24, 0, 0.02, -0.46, metalMat);
      addBox(0.09, 0.018, 0.05, 0, 0.01, -0.12, glowMat);
      addBox(0.09, 0.05, 0.018, 0, 0.01, -0.12, glowMat);
      muzzleZ = -0.58;
      break;
    }

    case "orbital": {
      addBox(0.14, 0.10, 0.36, 0, 0.01, -0.20, mainMat);
      addCyl(0.048, 0.042, 0.22, -0.045, 0.02, -0.44, darkMat, Math.PI / 2, 0, 0, 10);
      addCyl(0.048, 0.042, 0.22, 0.045, 0.02, -0.44, darkMat, Math.PI / 2, 0, 0, 10);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), glowMat);
      lens.position.set(0, 0.06, -0.46);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.22, 6), metalMat);
      ant.position.set(0.065, 0.14, -0.14);
      g.add(lens, ant);
      muzzleZ = -0.56;
      break;
    }

    default: {
      addBox(0.09, 0.12, 0.45, 0, 0, -0.12, mainMat);
      addCyl(0.025, 0.025, 0.4, 0, 0.03, -0.48, darkMat);
      muzzleZ = -0.70;
    }
  }

  // AJOUTS VISUELS & OPTIQUES DE VISÉE SELON NIVEAU PaP (1 / 2 / 3)
  if (papLevel >= 1 && !isAkimbo && !isCarriedTurret && activeShape !== "turret_remote") {
    addBox(0.125, 0.016, 0.28, 0, 0.045, -0.16, glowMat);

    const noOpticShapes = ["sniper", "barrett", "monkey", "boomerang"];
    if (!noOpticShapes.includes(activeShape)) {
      if (papLevel === 1) {
        addBox(0.06, 0.012, 0.08, 0, 0.088, -0.10, darkMat);
        addBox(0.008, 0.045, 0.06, -0.028, 0.11, -0.10, metalMat);
        addBox(0.008, 0.045, 0.06, 0.028, 0.11, -0.10, metalMat);
        addBox(0.012, 0.012, 0.012, 0, 0.115, -0.10, glowMat);
      } else if (papLevel === 2) {
        addBox(0.07, 0.015, 0.11, 0, 0.09, -0.10, darkMat);
        const prism = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 6, 4), glowMat);
        prism.position.set(0, 0.125, -0.10); prism.rotation.z = Math.PI / 4;
        g.add(prism);
        addBox(0.012, 0.012, 0.012, 0, 0.125, -0.10, goldMat);
        addBox(0.16, 0.014, 0.22, 0, 0.01, -0.38, metalMat);
      } else if (papLevel === 3) {
        const optic = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.007, 6, 16), glowMat);
        optic.position.set(0, 0.132, -0.10);
        const dot = new THREE.Mesh(new THREE.OctahedronGeometry(0.012, 0), goldMat);
        dot.position.set(0, 0.132, -0.10);
        g.add(optic, dot);

        papHalo = new THREE.Group();
        papHalo.position.set(0, 0.025, Math.min(-0.34, muzzleZ * 0.68));
        const rA = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.009, 6, 18), glowMat);
        const rB = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.007, 6, 18), goldMat);
        rB.rotation.x = Math.PI / 3;
        papHalo.add(rA, rB);
        g.add(papHalo);
      }
    }
  }

  // MODULE POINTEUR LASER (armes tactiques/précision dès Base + TOUTES les armes à feu au PaP III)
  const hasLaser = !NO_LASER_SHAPES.has(activeShape) && (BASE_LASER_IDS.has(w.id) || papLevel >= 3);
  let laserColor = 0x22c55e;
  const laserLocalPos = new THREE.Vector3(0.058, 0.018, Math.max(muzzleZ + 0.04, -0.48));

  if (hasLaser) {
    if (papLevel >= 3) laserColor = 0xff2a6d;
    else if (papLevel === 2) laserColor = 0x00f5ff;
    else if (papLevel === 1) laserColor = 0xe879f9;
    else if (ENERGY_LASER_IDS.has(w.id)) laserColor = new THREE.Color(w.tr || "#00f5ff").getHex();
    else laserColor = 0x22c55e;

    const laserEmitterMat = new THREE.MeshBasicMaterial({ color: laserColor });
    if (isAkimbo && rightPistol) {
      laserLocalPos.set(0.075, 0.005, -0.28);
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.09), darkMat);
      pod.position.set(0.036, 0.005, -0.22);
      const diode = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), laserEmitterMat);
      diode.position.set(0.036, 0.005, -0.27);
      rightPistol.add(pod, diode);
    } else if (activeShape === "orbital") {
      laserLocalPos.set(0, 0.06, -0.49);
    } else {
      const podX = 0.056;
      const podZ = Math.min(-0.22, muzzleZ * 0.55);
      laserLocalPos.set(podX, 0.018, podZ - 0.055);
      addBox(0.028, 0.028, 0.11, podX, 0.018, podZ, darkMat);
      const diode = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), laserEmitterMat);
      diode.position.copy(laserLocalPos);
      g.add(diode);
    }
  }

  const muzzleScale = papLevel === 3 ? 1.45 : (papLevel === 2 ? 1.25 : 1.0);
  const muzzle = new THREE.Mesh(
    new THREE.SphereGeometry(0.085 * muzzleScale, 6, 6),
    new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.94 })
  );
  muzzle.position.set(0, 0.03, muzzleZ);
  muzzle.visible = false;
  g.add(muzzle);

  return {
    group: g, muzzle, spinPart, papHalo,
    isAkimbo, isCarriedTurret, leftPistol, rightPistol,
    papLevel, hasLaser, laserColor, laserLocalPos
  };
}

// =========================================================
// 3. MODÈLE 3E PERSONNE POUR LES ALLIÉS EN MULTI (+ LASER VISIBLE)
// =========================================================
export function createThirdPersonWeaponMesh(wOrId, papInput = 0, isDeployed = false) {
  const base = typeof wOrId === "string" ? (WEAPON_BY_ID[wOrId] || WEAPONS[0]) : (wOrId || WEAPONS[0]);
  const forceShape = base.isTurret && isDeployed ? "turret_remote" : null;
  const built = buildWeaponModel(base, papInput, forceShape);
  built.muzzle.visible = false;

  if (built.isAkimbo && built.leftPistol && built.rightPistol) {
    built.rightPistol.position.set(0, 0, 0);
    built.leftPistol.position.set(-0.76, 0, 0);
  }

  if (built.hasLaser) {
    const beamMat = new THREE.MeshBasicMaterial({
      color: built.laserColor,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const tpBeam = new THREE.Mesh(TP_LASER_GEO, beamMat);
    if (built.isAkimbo && built.rightPistol) {
      tpBeam.position.set(0.036, 0.005, -0.27);
      built.rightPistol.add(tpBeam);
    } else {
      tpBeam.position.copy(built.laserLocalPos);
      built.group.add(tpBeam);
    }
  }

  built.group.scale.setScalar(1.08);
  built.group.userData.spinPart = built.spinPart;
  built.group.userData.papHalo = built.papHalo;
  return built.group;
}

export function createFirstPersonWeaponRig() {
  const rootG = new THREE.Group();
  const weaponAnchor = new THREE.Group();
  rootG.add(weaponAnchor);

  const modelCache = new Map();
  let activeModel = null;
  let akimboFlip = false;

  // Laser 1re personne convergente vers le point exact du viseur
  const fpLaserMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const fpLaserBeam = new THREE.Mesh(FP_LASER_GEO, fpLaserMat);
  fpLaserBeam.visible = false;

  const fpLaserDotMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const fpLaserDot = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 8), fpLaserDotMat);
  fpLaserDot.visible = false;
  rootG.add(fpLaserBeam, fpLaserDot);

  const laserStart = new THREE.Vector3();
  const laserEnd = new THREE.Vector3();
  const laserDir = new THREE.Vector3();
  const negZ = new THREE.Vector3(0, 0, -1);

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

  const repairG = new THREE.Group();
  const plank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.04), new THREE.MeshLambertMaterial({ color: 0xb07d4f }));
  plank.position.set(0, -0.16, -0.52);
  repairG.add(plank);
  repairG.visible = false;
  rootG.add(repairG);

  rootG.userData = {
    applyWeapon(w, papInput = 0, isDeployed = false) {
      const lvl = normalizePapLevel(papInput);
      const useRemote = Boolean(w.isTurret && isDeployed);
      const key = `${w.id}_p${lvl}_${useRemote ? "rem" : "carry"}`;
      if (activeModel) activeModel.group.visible = false;
      if (!modelCache.has(key)) {
        const built = buildWeaponModel(w, lvl, useRemote ? "turret_remote" : null);
        weaponAnchor.add(built.group);
        modelCache.set(key, built);
      }
      activeModel = modelCache.get(key);
      activeModel.group.visible = true;
      if (activeModel.hasLaser) {
        fpLaserMat.color.setHex(activeModel.laserColor);
        fpLaserDotMat.color.setHex(activeModel.laserColor);
      }
    },
    hasActiveLaser() {
      return Boolean(activeModel?.hasLaser);
    },
    triggerShotFlip() {
      akimboFlip = !akimboFlip;
    },
    update(aiming, recoil, reloadProg, knifeProg, flashOn, walkBob, repairing = false, dt = 0.016, laserDist = 28) {
      knifeG.visible = knifeProg > 0;
      repairG.visible = repairing && knifeProg <= 0;
      weaponAnchor.visible = knifeProg <= 0 && !repairing;

      if (knifeProg > 0) {
        fpLaserBeam.visible = false;
        fpLaserDot.visible = false;
        const t = 1 - knifeProg;
        knifeG.position.set(0.45 - t * 0.85, -0.2 + Math.sin(t * Math.PI) * 0.14, -0.52);
        knifeG.rotation.set(-0.6, 0.4 - t * 1.4, 0.6 + t * 1.6);
        return;
      }

      if (repairing) {
        fpLaserBeam.visible = false;
        fpLaserDot.visible = false;
        const pulse = Math.sin(performance.now() * 0.018);
        repairG.position.set(0, pulse * 0.05, -Math.abs(pulse) * 0.14);
        repairG.rotation.z = pulse * 0.12;
        return;
      }

      if (!activeModel) return;
      activeModel.muzzle.visible = flashOn;
      if (activeModel.spinPart) {
        activeModel.spinPart.rotation.z += dt * (recoil > 0.05 ? 24 : 2.6);
        activeModel.spinPart.rotation.y += dt * 1.8;
      }
      if (activeModel.papHalo) {
        activeModel.papHalo.rotation.z += dt * (recoil > 0.05 ? 14 : 3.2);
        activeModel.papHalo.rotation.y += dt * 2.1;
      }

      if (activeModel.isCarriedTurret) {
        weaponAnchor.position.set(0.06, -0.18 + walkBob * 1.4, -0.52);
        weaponAnchor.rotation.set(0.06, -0.12, 0);
      } else if (activeModel.isAkimbo) {
        weaponAnchor.position.set(0.20, -0.22 - Math.sin(reloadProg * Math.PI) * 0.22 + walkBob, -0.48);
        weaponAnchor.rotation.set(-Math.sin(reloadProg * Math.PI) * 0.4, 0, 0);
        if (activeModel.leftPistol && activeModel.rightPistol) {
          activeModel.leftPistol.position.z = akimboFlip ? recoil * 0.10 : 0;
          activeModel.rightPistol.position.z = !akimboFlip ? recoil * 0.10 : 0;
        }
      } else {
        const bx = aiming ? 0.0 : 0.28;
        const aimY = activeModel.papLevel >= 1 ? -0.175 : -0.16;
        const by = (aiming ? aimY : -0.23) - Math.sin(reloadProg * Math.PI) * 0.24 + walkBob;
        const bz = (aiming ? -0.44 : -0.52) + recoil * 0.11;
        weaponAnchor.position.set(bx, by, bz);
        weaponAnchor.rotation.set(recoil * 0.16 - Math.sin(reloadProg * Math.PI) * 0.55, 0, 0);
      }

      // Mise à jour du faisceau laser 1re personne (converge exactement sur le point visé)
      const showLaser = activeModel.hasLaser && reloadProg <= 0.01 && laserDist > 0.85;
      fpLaserBeam.visible = showLaser;
      fpLaserDot.visible = showLaser;
      if (showLaser) {
        laserStart.copy(activeModel.laserLocalPos).applyEuler(weaponAnchor.rotation).add(weaponAnchor.position);
        const clampedD = Math.max(1.0, Math.min(75, laserDist));
        laserEnd.set(0, 0, -clampedD);
        laserDir.copy(laserEnd).sub(laserStart);
        const len = laserDir.length();
        if (len > 0.15) {
          laserDir.divideScalar(len);
          fpLaserBeam.position.copy(laserStart);
          fpLaserBeam.quaternion.setFromUnitVectors(negZ, laserDir);
          const thick = aiming ? 0.65 : 1.05;
          fpLaserBeam.scale.set(thick, thick, len);
          fpLaserMat.opacity = aiming ? 0.22 : 0.46;

          fpLaserDot.position.copy(laserEnd).addScaledVector(laserDir, -0.05);
          const dotSize = Math.max(0.016, Math.min(0.11, clampedD * 0.0042));
          fpLaserDot.scale.setScalar(dotSize);
          fpLaserDotMat.opacity = aiming ? 0.78 : 0.96;
        }
      }
    }
  };
  return rootG;
}
