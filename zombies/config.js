import { WEAPONS } from "../../estetik/zombies_models.js";

// --- PARAMÈTRES PHYSIQUES (SAUT, GRAVITÉ & RELIEF ORGANIQUE) ---
export const PLAYER_RADIUS = 0.48;
export const PLAYER_HEIGHT = 1.78;
export const EYE_STAND = 1.54;
export const EYE_CROUCH = 1.02;
export const EYE_DOWN = 0.52;
export const STEP_HEIGHT = 0.56;
export const GRAVITY = 32;
export const JUMP_VEL = 9.4;
export const JUMP_VEL_STAMINA = 10.4;
export const BLEEDOUT_MS = 25000;
export const MAX_REPAIR_PTS_PER_WAVE = 140;

// --- 4 MODES DE DIFFICULTÉ À PROGRESSION MAÎTRISÉE ---
export const DIFFICULTIES = {
  facile: {
    id: "facile",
    label: "Facile",
    icon: "🟢",
    color: "#22c55e",
    desc: "Progression fluide : zombies accessibles même après la manche 15, bonus généreux, 1 Boss toutes les 5 manches.",
    startPoints: 650,
    hpMult: 0.84,
    spdMult: 0.96,
    dmg: 28,
    bossDmg: 50,
    biteCd: 880,
    waveMult: 0.92,
    maxActive: 16,
    bossHpMult: 6.5,
    bossCount: () => 1,
    maxSprinters: (w) => (w < 3 ? 0 : (w < 8 ? 1 : 2)),
    maxSlows: (w) => (w < 2 ? 1 : 2),
    dropChance: 0.14,
    bossDropChance: 0.92,
    maxDropsPerWave: 4,
    buffDurationMs: 22000,
    dropLifetimeMs: 22000,
    ripMult: 0.95,
    regenDelay: 3600,
    spawnDelayMult: 1.04
  },
  moyen: {
    id: "moyen",
    label: "Moyen",
    icon: "🟡",
    color: "#facc15",
    desc: "Équilibre arcade : vagues denses, Sprinteurs dès la manche 2, 2 Boss dès la manche 15, Pack-a-Punch II-III conseillé.",
    startPoints: 550,
    hpMult: 1.12,
    spdMult: 1.08,
    dmg: 38,
    bossDmg: 68,
    biteCd: 740,
    waveMult: 1.15,
    maxActive: 20,
    bossHpMult: 9.0,
    bossCount: (w) => (w >= 15 ? 2 : 1),
    maxSprinters: (w) => (w < 2 ? 0 : Math.min(4, Math.floor(w / 3) + 1)),
    maxSlows: () => 1,
    dropChance: 0.10,
    bossDropChance: 0.72,
    maxDropsPerWave: 3,
    buffDurationMs: 18000,
    dropLifetimeMs: 18000,
    ripMult: 1.15,
    regenDelay: 4400,
    spawnDelayMult: 0.90
  },
  difficile: {
    id: "difficile",
    label: "Difficile",
    icon: "🔴",
    color: "#f97316",
    desc: "Survie tendue : 2 coups = à terre sans Mastodonte, hordes rapides, bonus rares & escouades de Boss.",
    startPoints: 500,
    hpMult: 1.46,
    spdMult: 1.20,
    dmg: 50,
    bossDmg: 90,
    biteCd: 620,
    waveMult: 1.42,
    maxActive: 24,
    bossHpMult: 12.5,
    bossCount: (w) => Math.min(4, Math.floor(w / 5) + 1),
    maxSprinters: (w) => Math.min(6, Math.ceil(w * 0.65) + 1),
    maxSlows: () => 0,
    dropChance: 0.06,
    bossDropChance: 0.48,
    maxDropsPerWave: 2,
    buffDurationMs: 14000,
    dropLifetimeMs: 14000,
    ripMult: 1.42,
    regenDelay: 5400,
    spawnDelayMult: 0.76
  },
  impossible: {
    id: "impossible",
    label: "Impossible",
    icon: "💀",
    color: "#ef4444",
    desc: "Mode bâtard sans pitié : hordes ultra-rapides, 2 claques = cimetière, bonus rares & Boss blindés en meute.",
    startPoints: 450,
    hpMult: 2.02,
    spdMult: 1.34,
    dmg: 70,
    bossDmg: 130,
    biteCd: 480,
    waveMult: 1.82,
    maxActive: 30,
    bossHpMult: 17.5,
    bossCount: (w) => Math.min(6, Math.floor(w / 5) + 1),
    maxSprinters: (w) => Math.min(10, Math.ceil(w * 1.1) + 2),
    maxSlows: () => 0,
    dropChance: 0.028,
    bossDropChance: 0.25,
    maxDropsPerWave: 1,
    buffDurationMs: 11000,
    dropLifetimeMs: 11000,
    ripMult: 1.85,
    regenDelay: 6800,
    spawnDelayMult: 0.56
  }
};

export const DIFF_ORDER = ["facile", "moyen", "difficile", "impossible"];

export const RARITY_BOX_WEIGHTS = {
  common:   2.6,
  uncommon: 3.4,
  rare:     4.6,
  epic:     4.2,
  miracle:  3.2
};

export const DROP_META = {
  maxammo: { label: "📦 MUNITIONS MAX",   color: "#facc15", hex: 0xfacc15 },
  insta:   { label: "💀 MORT INSTANTANÉE", color: "#ef4444", hex: 0xef4444 },
  double:  { label: "✨ DOUBLE POINTS",    color: "#38bdf8", hex: 0x38bdf8 },
  nuke:    { label: "☢️ BOMBE NUCLÉAIRE",  color: "#22c55e", hex: 0x22c55e }
};

export function computeWaveTotal(wave, nbPlayers, diffCfg) {
  const base = 5 + wave * 3.5 + Math.max(0, nbPlayers - 1) * 3;
  const total = Math.max(6, Math.round(base * diffCfg.waveMult));
  const minBosses = (wave % 5 === 0) ? diffCfg.bossCount(wave) : 0;
  return Math.max(total, minBosses + 3);
}

// Courbe de PV progressive (fini le mur manche 10 !)
export function computeZombieBaseHp(wave, diffCfg) {
  const w = Math.max(1, wave || 1);
  let raw = 75 + (w - 1) * 38;
  if (w > 5) raw += (w - 5) * 52;
  if (w > 12) raw += Math.pow(w - 12, 1.24) * 44;
  return Math.round(raw * diffCfg.hpMult);
}

export function pickWeightedBoxWeapon(pool, recentIds = []) {
  if (!pool || pool.length === 0) return WEAPONS[1] || WEAPONS[0];
  const recentSet = new Set(recentIds);
  let totalW = 0;
  const weights = pool.map((w) => {
    let wt = RARITY_BOX_WEIGHTS[w.rarity] || 3.2;
    if (recentSet.has(w.id)) wt *= 0.22;
    totalW += wt;
    return wt;
  });
  let r = Math.random() * totalW;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

// Dégâts fidèles aux stats affichées (zéro nerf caché par manche !)
export function computeWeaponHitDamage(effDef, hasDoubleTap, isBoss) {
  const base = effDef?.dmg || 30;
  const dtMult = hasDoubleTap ? 1.40 : 1.0;
  const bossArmor = isBoss ? 0.85 : 1.0;
  return Math.max(10, Math.round(base * dtMult * bossArmor));
}
