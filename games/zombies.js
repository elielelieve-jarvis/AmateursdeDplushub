import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";
import {
  WEAPONS,
  WEAPON_BY_ID,
  PAP_TIERS,
  normalizePapLevel,
  getWeaponStats,
  renderArsenalPanel,
  createArticulatedZombie,
  animateZombieMesh,
  createFirstPersonWeaponRig
} from "../estetik/zombies_models.js";
import { MAPS, buildZombieMap, getMapSpawns, getTerrainHeight } from "../estetik/zombies_maps.js";
import { createZombieAudioFX, createZombieVFX } from "../estetik/zombies_fx.js";

// --- PARAMÈTRES PHYSIQUES (SAUT, GRAVITÉ & RELIEF ORGANIQUE) ---
const PLAYER_RADIUS = 0.48;
const PLAYER_HEIGHT = 1.78;
const EYE_STAND = 1.54;
const EYE_CROUCH = 1.02;
const EYE_DOWN = 0.52;
const STEP_HEIGHT = 0.56;
const GRAVITY = 32;
const JUMP_VEL = 9.4;
const JUMP_VEL_STAMINA = 10.4;
const BLEEDOUT_MS = 25000;
const MAX_REPAIR_PTS_PER_WAVE = 140;

// --- 4 MODES DE DIFFICULTÉ À PROGRESSION MAÎTRISÉE ---
const DIFFICULTIES = {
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

const DIFF_ORDER = ["facile", "moyen", "difficile", "impossible"];

function computeWaveTotal(wave, nbPlayers, diffCfg) {
  const base = 5 + wave * 3.5 + Math.max(0, nbPlayers - 1) * 3;
  const total = Math.max(6, Math.round(base * diffCfg.waveMult));
  const minBosses = (wave % 5 === 0) ? diffCfg.bossCount(wave) : 0;
  return Math.max(total, minBosses + 3);
}

// Courbe de PV progressive (fini le mur manche 10 !)
function computeZombieBaseHp(wave, diffCfg) {
  const w = Math.max(1, wave || 1);
  let raw = 75 + (w - 1) * 38;
  if (w > 5) raw += (w - 5) * 52;
  if (w > 12) raw += Math.pow(w - 12, 1.24) * 44;
  return Math.round(raw * diffCfg.hpMult);
}

// --- BOÎTE MYSTÈRE FUN & ÉQUILIBRÉE (~60 % ARMES RARES / TACTIQUES / ÉPIQUES / MIRACLES) ---
const RARITY_BOX_WEIGHTS = {
  common:   2.6,
  uncommon: 3.4,
  rare:     4.6,
  epic:     4.2,
  miracle:  3.2
};

function pickWeightedBoxWeapon(pool, recentIds = []) {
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
function computeWeaponHitDamage(effDef, hasDoubleTap, isBoss) {
  const base = effDef?.dmg || 30;
  const dtMult = hasDoubleTap ? 1.40 : 1.0;
  const bossArmor = isBoss ? 0.85 : 1.0;
  return Math.max(10, Math.round(base * dtMult * bossArmor));
}

// --- MOTEUR AUDIO SPATIALISÉ BOOSTÉ (TIRS ALLIÉS + GROGNEMENTS + GORE DOOM) ---
function createChaosAudioEngine() {
  let ac = null;
  let noiseBuf = null;
  let activeVoices = 0;
  const MAX_VOICES = 20;

  function ensureCtx() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      const len = ac.sampleRate * 1.2;
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ac.state === "suspended") ac.resume().catch(() => {});
    return ac;
  }

  function makeSpatialOut(ctx, dist, pan, baseVol, minFloor = 0.04) {
    const atten = Math.max(minFloor, baseVol / (1 + Math.max(0, dist) * 0.032));
    if (atten < 0.015) return null;
    const g = ctx.createGain();
    g.gain.value = Math.min(0.95, atten);
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-0.92, Math.min(0.92, pan || 0));
      g.connect(p);
      p.connect(ctx.destination);
    } else {
      g.connect(ctx.destination);
    }
    return g;
  }

  function trackVoice(durSec) {
    activeVoices++;
    setTimeout(() => { activeVoices = Math.max(0, activeVoices - 1); }, Math.ceil(durSec * 1000) + 40);
  }

  function playRemoteShot(dist, pan, wDef, papLevel = 0) {
    if (activeVoices >= MAX_VOICES) return;
    const ctx = ensureCtx();
    if (!ctx || !noiseBuf) return;
    const shape = wDef?.shape || "pistol";
    const isEnergy = ["raygun", "raygun2", "wunderwaffe", "railgun", "cryo", "vampire", "medic", "orbital"].includes(shape);
    const isHeavy = (wDef?.dmg || 40) >= 130 || Boolean(wDef?.splash) || ["sniper", "barrett", "shotgun", "doublebarrel", "rpg", "zeus", "repulsor"].includes(shape);
    const out = makeSpatialOut(ctx, dist, pan, isHeavy ? 0.88 : 0.72, isHeavy ? 0.12 : 0.08);
    if (!out) return;

    const t = ctx.currentTime;
    const dur = isHeavy ? 0.30 : (isEnergy ? 0.22 : 0.16);
    trackVoice(dur);

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = isEnergy ? "highpass" : "bandpass";
    flt.frequency.setValueAtTime(isEnergy ? 2400 : (isHeavy ? 820 : 1650), t);
    flt.frequency.exponentialRampToValueAtTime(isEnergy ? 900 : 210, t + dur);
    flt.Q.value = isHeavy ? 0.9 : 1.3;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(isHeavy ? 0.95 : 0.72, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt); flt.connect(ng); ng.connect(out);
    src.start(t); src.stop(t + dur);

    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    if (isEnergy || papLevel > 0) {
      osc.type = "sawtooth";
      const startF = isEnergy ? 1550 : (920 + papLevel * 260);
      osc.frequency.setValueAtTime(startF, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + dur);
      og.gain.setValueAtTime(0.45, t);
    } else {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(isHeavy ? 175 : 270, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + dur);
      og.gain.setValueAtTime(isHeavy ? 0.88 : 0.55, t);
    }
    og.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(og); og.connect(out);
    osc.start(t); osc.stop(t + dur);
  }

  function playRemoteExplosion(dist, pan, isVortex = false) {
    if (activeVoices >= MAX_VOICES) return;
    const ctx = ensureCtx();
    if (!ctx || !noiseBuf) return;
    const out = makeSpatialOut(ctx, dist, pan, 0.92, 0.16);
    if (!out) return;

    const t = ctx.currentTime;
    const dur = 0.65;
    trackVoice(dur);

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(isVortex ? 1200 : 620, t);
    flt.frequency.exponentialRampToValueAtTime(65, t + dur);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(1.0, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt); flt.connect(ng); ng.connect(out);
    src.start(t); src.stop(t + dur);

    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(isVortex ? 170 : 105, t);
    sub.frequency.exponentialRampToValueAtTime(22, t + dur);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.92, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + dur);
    sub.connect(sg); sg.connect(out);
    sub.start(t); sub.stop(t + dur);
  }

  function playZombieGroan(dist, pan, kind, isBoss) {
    if (activeVoices >= MAX_VOICES) return;
    const ctx = ensureCtx();
    if (!ctx || !noiseBuf) return;
    const out = makeSpatialOut(ctx, dist, pan, isBoss ? 0.65 : 0.36, 0.01);
    if (!out) return;

    const t = ctx.currentTime;
    const dur = isBoss ? 0.78 : (kind === "sprinter" ? 0.34 : 0.48);
    trackVoice(dur);

    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    const baseF = isBoss ? 68 : (kind === "sprinter" ? 280 : (kind === "slow" ? 86 : 122 + Math.random() * 42));
    osc.frequency.setValueAtTime(baseF * (0.9 + Math.random() * 0.2), t);
    osc.frequency.linearRampToValueAtTime(baseF * (kind === "sprinter" ? 1.38 : 0.74), t + dur * 0.55);
    osc.frequency.exponentialRampToValueAtTime(Math.max(34, baseF * 0.52), t + dur);

    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = isBoss ? 19 : (kind === "sprinter" ? 38 : 26);
    lfoG.gain.value = isBoss ? 22 : 18;
    lfo.connect(lfoG); lfoG.connect(osc.frequency);

    const formant = ctx.createBiquadFilter();
    formant.type = "bandpass";
    formant.frequency.setValueAtTime(isBoss ? 340 : (kind === "sprinter" ? 1050 : 540), t);
    formant.Q.value = 2.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.55, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(formant); formant.connect(g); g.connect(out);
    osc.start(t); lfo.start(t);
    osc.stop(t + dur); lfo.stop(t + dur);
  }

  function playZombieDeathGore(dist, pan, isBoss, isHeadshot) {
    if (activeVoices >= MAX_VOICES) return;
    const ctx = ensureCtx();
    if (!ctx || !noiseBuf) return;
    const out = makeSpatialOut(ctx, dist, pan, isBoss ? 0.80 : (isHeadshot ? 0.54 : 0.46), 0.015);
    if (!out) return;

    const t = ctx.currentTime;
    const dur = isBoss ? 0.85 : 0.36;
    trackVoice(dur);

    const splat = ctx.createBufferSource();
    splat.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(isHeadshot ? 2100 : 1250, t);
    bp.frequency.exponentialRampToValueAtTime(240, t + dur * 0.85);
    bp.Q.value = 1.6;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.85, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.85);
    splat.connect(bp); bp.connect(sg); sg.connect(out);
    splat.start(t); splat.stop(t + dur);

    const thump = ctx.createOscillator();
    thump.type = isBoss ? "sawtooth" : "triangle";
    thump.frequency.setValueAtTime(isBoss ? 140 : (isHeadshot ? 310 : 180), t);
    thump.frequency.exponentialRampToValueAtTime(isBoss ? 26 : 38, t + (isBoss ? 0.75 : 0.24));
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(isBoss ? 0.9 : 0.65, t);
    tg.gain.exponentialRampToValueAtTime(0.001, t + (isBoss ? 0.78 : 0.26));
    thump.connect(tg); tg.connect(out);
    thump.start(t); thump.stop(t + (isBoss ? 0.8 : 0.28));

    const rattle = ctx.createOscillator();
    rattle.type = "sawtooth";
    rattle.frequency.setValueAtTime(isBoss ? 92 : 165, t + 0.03);
    rattle.frequency.exponentialRampToValueAtTime(isBoss ? 32 : 52, t + dur);
    const rf = ctx.createBiquadFilter();
    rf.type = "lowpass";
    rf.frequency.value = isBoss ? 480 : 720;
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.38, t + 0.03);
    rg.gain.exponentialRampToValueAtTime(0.001, t + dur);
    rattle.connect(rf); rf.connect(rg); rg.connect(out);
    rattle.start(t + 0.03); rattle.stop(t + dur);
  }

  function dispose() {
    if (ac && ac.state !== "closed") ac.close().catch(() => {});
    ac = null;
  }

  return { playRemoteShot, playRemoteExplosion, playZombieGroan, playZombieDeathGore, dispose };
}

// --- MOTEUR VISUEL GORE DOOM PRIME ANCRÉ SUR LE RELIEF ---
function createDoomGoreFX(scene, terrainHeightFn) {
  const getGround = typeof terrainHeightFn === "function" ? terrainHeightFn : () => 0;
  const particles = [];
  const pools = [];
  const flashes = [];
  const MAX_PARTICLES = 180;
  const MAX_POOLS = 50;

  const dropGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  const gibGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const poolGeo = new THREE.CircleGeometry(0.55, 10);
  const flashGeo = new THREE.OctahedronGeometry(0.28, 0);

  const bloodBrightMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
  const bloodDarkMat = new THREE.MeshLambertMaterial({ color: 0x7f1d1d });
  const meatMat = new THREE.MeshLambertMaterial({ color: 0x450a0a });
  const poolBaseMat = new THREE.MeshBasicMaterial({
    color: 0x6b0505, transparent: true, opacity: 0.78, depthWrite: false
  });

  function spawnBloodSpray(pt, count = 7, isCrit = false) {
    const floorRef = getGround(pt.x, pt.z) + 0.04;
    for (let i = 0; i < count; i++) {
      if (particles.length >= MAX_PARTICLES) {
        const old = particles.shift();
        scene.remove(old.mesh);
      }
      const mesh = new THREE.Mesh(dropGeo, (isCrit && i % 2 === 0) ? bloodBrightMat : bloodDarkMat);
      mesh.position.copy(pt);
      const s = (isCrit ? 1.15 : 0.85) * (0.6 + Math.random() * 0.7);
      mesh.scale.setScalar(s);
      scene.add(mesh);
      particles.push({
        mesh,
        vx: (Math.random() - 0.5) * (isCrit ? 6.5 : 4.2),
        vy: 1.2 + Math.random() * (isCrit ? 4.2 : 2.6),
        vz: (Math.random() - 0.5) * (isCrit ? 6.5 : 4.2),
        rot: (Math.random() - 0.5) * 14,
        life: 0.55 + Math.random() * 0.45,
        floorY: floorRef
      });
    }
  }

  function spawnBloodPool(x, y, z, scale = 1.0) {
    if (pools.length >= MAX_POOLS) {
      const old = pools.shift();
      scene.remove(old.mesh);
      old.mat.dispose();
    }
    const mat = poolBaseMat.clone();
    const mesh = new THREE.Mesh(poolGeo, mat);
    // Incline légèrement la flaque selon la pente locale du terrain
    const gy = getGround(x, z);
    const useTerrainSlope = Math.abs(y - gy) < 0.75;
    mesh.position.set(x, (useTerrainSlope ? gy : y) + 0.06, z);
    if (useTerrainSlope) {
      const hx = getGround(x + 0.4, z) - getGround(x - 0.4, z);
      const hz = getGround(x, z + 0.4) - getGround(x, z - 0.4);
      const normal = new THREE.Vector3(-hx, 0.8, -hz).normalize();
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    } else {
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.z = Math.random() * Math.PI * 2;
    }
    const sx = scale * (0.75 + Math.random() * 0.7);
    const sy = scale * (0.75 + Math.random() * 0.7);
    mesh.scale.set(0.2, 0.2, 1);
    scene.add(mesh);
    pools.push({ mesh, mat, targetSx: sx, targetSy: sy, age: 0, maxAge: 22 });
  }

  function spawnDoomDeath(basePos, isBoss = false, isHeadshot = false) {
    const center = new THREE.Vector3(basePos.x, basePos.y + (isBoss ? 1.35 : 1.0), basePos.z);
    const count = isBoss ? 34 : (isHeadshot ? 22 : 16);
    const baseFloor = Math.min(basePos.y, getGround(basePos.x, basePos.z)) + 0.06;
    for (let i = 0; i < count; i++) {
      if (particles.length >= MAX_PARTICLES) {
        const old = particles.shift();
        scene.remove(old.mesh);
      }
      const isGib = i % 3 === 0;
      const mat = isGib ? meatMat : (i % 2 === 0 ? bloodBrightMat : bloodDarkMat);
      const mesh = new THREE.Mesh(isGib ? gibGeo : dropGeo, mat);
      mesh.position.set(
        center.x + (Math.random() - 0.5) * (isBoss ? 0.8 : 0.45),
        center.y + (Math.random() - 0.5) * (isBoss ? 0.9 : 0.5),
        center.z + (Math.random() - 0.5) * (isBoss ? 0.8 : 0.45)
      );
      const s = (isBoss ? 1.55 : 1.0) * (isGib ? (0.85 + Math.random() * 0.9) : (0.7 + Math.random() * 0.9));
      mesh.scale.setScalar(s);
      scene.add(mesh);
      const speedMult = isBoss ? 1.45 : (isHeadshot ? 1.25 : 1.0);
      particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 8.5 * speedMult,
        vy: (2.2 + Math.random() * 5.6) * speedMult,
        vz: (Math.random() - 0.5) * 8.5 * speedMult,
        rot: (Math.random() - 0.5) * 18,
        life: (isBoss ? 1.4 : 0.95) + Math.random() * 0.65,
        floorY: baseFloor
      });
    }
    spawnBloodPool(basePos.x, basePos.y, basePos.z, isBoss ? 2.4 : (isHeadshot ? 1.45 : 1.15));
  }

  function spawnRemoteMuzzleFlash(pt, col = "#ff9900", scale = 1.2) {
    const mat = new THREE.MeshBasicMaterial({
      color: col || "#ff9900", transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const mesh = new THREE.Mesh(flashGeo, mat);
    mesh.position.copy(pt);
    mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    mesh.scale.setScalar(Math.max(0.9, Math.min(2.6, scale)));
    scene.add(mesh);
    flashes.push({ mesh, mat, life: 0.11, maxLife: 0.11 });
  }

  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); continue; }
      p.vy -= 22 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rot * dt;
      p.mesh.rotation.y += p.rot * 0.7 * dt;
      const localFloor = Math.max(p.floorY, getGround(p.mesh.position.x, p.mesh.position.z) + 0.05);
      if (p.mesh.position.y <= localFloor) {
        p.mesh.position.y = localFloor;
        p.vy *= -0.25; p.vx *= 0.62; p.vz *= 0.62;
      }
      if (p.life < 0.25) p.mesh.scale.multiplyScalar(Math.max(0.82, 1 - dt * 3.5));
    }

    for (let i = pools.length - 1; i >= 0; i--) {
      const pl = pools[i];
      pl.age += dt;
      if (pl.age >= pl.maxAge) { scene.remove(pl.mesh); pl.mat.dispose(); pools.splice(i, 1); continue; }
      if (pl.age < 0.35) {
        const k = Math.min(1, pl.age / 0.35);
        pl.mesh.scale.set(pl.targetSx * (0.25 + 0.75 * k), pl.targetSy * (0.25 + 0.75 * k), 1);
      } else if (pl.age > pl.maxAge - 4) {
        pl.mat.opacity = 0.78 * Math.max(0, (pl.maxAge - pl.age) / 4);
      }
    }

    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      f.life -= dt;
      if (f.life <= 0) { scene.remove(f.mesh); f.mat.dispose(); flashes.splice(i, 1); continue; }
      f.mat.opacity = f.life / f.maxLife;
      f.mesh.scale.multiplyScalar(1 + dt * 6);
    }
  }

  function dispose() {
    particles.forEach((p) => scene.remove(p.mesh));
    pools.forEach((pl) => { scene.remove(pl.mesh); pl.mat.dispose(); });
    flashes.forEach((f) => { scene.remove(f.mesh); f.mat.dispose(); });
    particles.length = 0; pools.length = 0; flashes.length = 0;
    dropGeo.dispose(); gibGeo.dispose(); poolGeo.dispose(); flashGeo.dispose();
    bloodBrightMat.dispose(); bloodDarkMat.dispose(); meatMat.dispose(); poolBaseMat.dispose();
  }

  return { spawnBloodSpray, spawnDoomDeath, spawnRemoteMuzzleFlash, update, dispose };
}

const DROP_META = {
  maxammo: { label: "📦 MUNITIONS MAX",   color: "#facc15", hex: 0xfacc15 },
  insta:   { label: "💀 MORT INSTANTANÉE", color: "#ef4444", hex: 0xef4444 },
  double:  { label: "✨ DOUBLE POINTS",    color: "#38bdf8", hex: 0x38bdf8 },
  nuke:    { label: "☢️ BOMBE NUCLÉAIRE",  color: "#22c55e", hex: 0x22c55e }
};

function createLabelSprite(text, borderCol, bg = "rgba(10,14,26,0.92)", scaleX = 2.5) {
  const c = document.createElement("canvas");
  c.width = 320; c.height = 66;
  const g = c.getContext("2d");
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(8, 8, 304, 50, 12); g.fill();
  g.strokeStyle = borderCol; g.lineWidth = 4; g.stroke();
  g.fillStyle = "#ffffff"; g.font = "900 20px 'Segoe UI', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 160, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(scaleX, 0.52, 1);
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
  g.userData = { legL, legR, torso, head, helpTag, targetPos: new THREE.Vector3(), targetYaw: 0, status: "alive", phase: 0, shootKick: 0 };
  return g;
}

function createStyledZombieMesh({ isBoss, mapId, variant, kind }) {
  const zm = createArticulatedZombie({ isBoss, mapId, variant });
  zm.userData.kind = kind || "normal";
  if (isBoss) {
    zm.userData.animSpeed = 1.08;
    const tag = createLabelSprite("👹 BOSS BLINDÉ", "#ef4444", "rgba(65,5,5,0.94)", 2.2);
    tag.position.y = 2.95;
    zm.add(tag);
  } else if (kind === "sprinter") {
    zm.scale.set(0.92, 1.04, 0.92);
    zm.userData.animSpeed = 1.85;
    const tag = createLabelSprite("⚡ SPRINTEUR", "#ff006e", "rgba(50,6,22,0.9)", 1.7);
    tag.position.y = 2.15;
    zm.add(tag);
  } else if (kind === "slow") {
    zm.scale.set(1.12, 0.90, 1.12);
    zm.userData.animSpeed = 0.42;
    const tag = createLabelSprite("🐢 TRAÎNARD", "#84cc16", "rgba(18,32,12,0.88)", 1.65);
    tag.position.y = 2.1;
    zm.add(tag);
  } else {
    zm.userData.animSpeed = 1.0;
  }
  return zm;
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  let latestState = null;
  let allRecords = {};
  let recordTabDiff = null;
  let showLobbyArsenal = false;
  let currentMatchId = null;
  let engine = null;

  container.innerHTML = `
    <style>
      .zm-fs-shell { display: flex; flex-direction: column; gap: 12px; width: 100%; }
      .zm-fs-shell:fullscreen { background: #05070e; padding: 12px 16px; overflow-y: auto; }
      .zm-fs-shell:fullscreen .zm-wrap { height: calc(100vh - 68px); min-height: 0; border-radius: 10px; }
      #zm-root { display: flex; flex-direction: column; gap: 14px; width: 100%; }
      .zm-card { display: flex; flex-direction: column; gap: 14px; }
      .zm-map-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }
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

      .zm-diff-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 10px; }
      .zm-diff-btn {
        padding: 12px; border-radius: 12px; text-align: left;
        background: rgba(10, 14, 26, 0.92); border: 1.5px solid rgba(255,255,255,0.14);
        color: #f8fafc; transition: 0.15s;
      }
      .zm-diff-btn.active {
        border-color: var(--dc);
        background: color-mix(in srgb, var(--dc) 18%, rgba(10, 14, 26, 0.95));
        box-shadow: 0 0 16px color-mix(in srgb, var(--dc) 35%, transparent);
      }
      .zm-diff-btn strong { display: block; font-size: 0.96rem; margin-bottom: 4px; color: var(--dc); }
      .zm-diff-btn small { color: #cbd5e1; font-size: 0.76rem; line-height: 1.3; display: block; }

      .zm-records-box {
        background: rgba(8, 12, 24, 0.88); border: 1px solid rgba(255, 183, 3, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px;
      }
      .zm-rec-tabs { display: flex; flex-wrap: wrap; gap: 6px; }
      .zm-rec-tab {
        padding: 5px 11px; border-radius: 99px; font-size: 0.78rem; font-weight: 800;
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; transition: 0.15s;
      }
      .zm-rec-tab.active {
        border-color: var(--dc); color: #ffffff;
        background: color-mix(in srgb, var(--dc) 25%, rgba(10, 14, 26, 0.9));
        box-shadow: 0 0 12px color-mix(in srgb, var(--dc) 30%, transparent);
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
      .zm-aim-vig { position: absolute; inset: 0; background: radial-gradient(circle at center, transparent 50%, rgba(0,0,0,0.62) 100%); opacity: 0; transition: opacity 0.1s; }
      .zm-aim-vig.show { opacity: 1; }
      .zm-hurt-vig { position: absolute; inset: 0; box-shadow: inset 0 0 110px rgba(220, 38, 38, 0.9); opacity: 0; transition: opacity 0.15s; }
      .zm-hurt-vig.show { opacity: 1; }
      .zm-screen-flash { position: absolute; inset: 0; opacity: 0; pointer-events: none; transition: opacity 0.9s ease-out; }
      .zm-screen-flash.nuke { background: radial-gradient(circle at center, rgba(255,255,255,0.96), rgba(74,222,128,0.85)); opacity: 0.95; transition: none; }
      .zm-screen-flash.power { background: radial-gradient(circle at center, transparent 35%, var(--fl-col, rgba(250,204,21,0.45)) 100%); opacity: 0.85; transition: none; }

      .zm-crosshair { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 30px; height: 30px; transition: transform 0.12s; }
      .zm-ch-dot { position: absolute; top: 50%; left: 50%; width: 4px; height: 4px; background: #ffffff; border-radius: 50%; transform: translate(-50%, -50%); box-shadow: 0 0 3px #000; }
      .zm-ch-l { position: absolute; background: #ffffff; box-shadow: 0 0 3px #000; }
      .zm-ch-ring { position: absolute; inset: 3px; border-radius: 50%; border: 2px solid transparent; opacity: 0; transition: 0.12s; }
      .zm-crosshair.aiming .zm-ch-dot, .zm-crosshair.aiming .zm-ch-l { background: #facc15; }
      .zm-crosshair.ret-holo .zm-ch-dot { background: #e879f9; box-shadow: 0 0 8px #e879f9; width: 5px; height: 5px; }
      .zm-crosshair.ret-holo .zm-ch-ring { opacity: 0.85; border-color: #e879f9; box-shadow: 0 0 8px #e879f9; }
      .zm-crosshair.ret-prism .zm-ch-dot { background: #00f5ff; box-shadow: 0 0 10px #00f5ff; width: 5px; height: 5px; }
      .zm-crosshair.ret-prism .zm-ch-l { background: #00f5ff; }
      .zm-crosshair.ret-prism .zm-ch-ring { opacity: 0.9; border-radius: 3px; transform: rotate(45deg); border-color: #00f5ff; box-shadow: 0 0 10px #00f5ff; }
      .zm-crosshair.ret-cosmic .zm-ch-dot { background: #facc15; box-shadow: 0 0 12px #ff2a6d; width: 6px; height: 6px; }
      .zm-crosshair.ret-cosmic .zm-ch-l { background: #ff2a6d; box-shadow: 0 0 8px #ff2a6d; }
      .zm-crosshair.ret-cosmic .zm-ch-ring { opacity: 1; border-color: #ff2a6d; border-style: dashed; box-shadow: 0 0 12px #ff2a6d; }

      .zm-hitm { position: absolute; top: 50%; left: 50%; width: 24px; height: 24px; transform: translate(-50%, -50%) scale(0.8); opacity: 0; transition: 0.1s; }
      .zm-hitm.show { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
      .zm-hitm::before, .zm-hitm::after { content: ""; position: absolute; top: 50%; left: 50%; width: 22px; height: 3px; background: #fff; }
      .zm-hitm.crit::before, .zm-hitm.crit::after { background: #ef4444; }
      .zm-hitm::before { transform: translate(-50%, -50%) rotate(45deg); }
      .zm-hitm::after { transform: translate(-50%, -50%) rotate(-45deg); }

      .zm-sb { position: absolute; top: 12px; left: 12px; background: rgba(10, 14, 24, 0.86); backdrop-filter: blur(5px); border: 1px solid rgba(255,255,255,0.2); border-radius: 12px; padding: 9px 12px; min-width: 235px; display: flex; flex-direction: column; gap: 6px; }
      .zm-wave-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; border-bottom: 1px solid rgba(255,255,255,0.12); padding-bottom: 5px; }
      .zm-wave-num { font-size: 1.32rem; font-weight: 900; color: #ef4444; text-shadow: 0 0 10px rgba(239,68,68,0.6); }
      .zm-diff-tag { font-size: 0.68rem; font-weight: 900; padding: 2px 7px; border-radius: 99px; border: 1px solid var(--dc); color: var(--dc); background: rgba(0,0,0,0.45); letter-spacing: 0.4px; text-transform: uppercase; }
      .zm-sb-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 0.78rem; font-weight: 700; padding: 2px 5px; border-radius: 5px; }
      .zm-sb-row.me { background: rgba(0, 212, 255, 0.16); }
      .zm-sb-pts { color: #facc15; font-weight: 900; }

      .zm-buffs { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
      .zm-buff-pill { padding: 5px 12px; border-radius: 99px; font-size: 0.82rem; font-weight: 900; background: rgba(15, 23, 42, 0.9); border: 1.5px solid var(--bc); box-shadow: 0 0 12px var(--bc); }

      .zm-boss-hud { position: absolute; top: 52px; left: 50%; transform: translateX(-50%); width: min(420px, 60vw); background: rgba(24, 6, 10, 0.9); border: 1.5px solid #ef4444; border-radius: 10px; padding: 7px 12px; box-shadow: 0 0 22px rgba(239, 68, 68, 0.45); display: none; flex-direction: column; gap: 4px; }
      .zm-boss-hud.show { display: flex; }
      .zm-boss-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 0.78rem; font-weight: 900; color: #fecaca; letter-spacing: 0.4px; }
      .zm-boss-track { width: 100%; height: 10px; border-radius: 99px; overflow: hidden; background: rgba(255,255,255,0.14); }
      .zm-boss-fill { height: 100%; width: 100%; background: linear-gradient(90deg, #991b1b, #ef4444, #f97316); transition: width 0.12s linear; }

      .zm-prompt { position: absolute; bottom: 112px; left: 50%; transform: translateX(-50%); background: rgba(10, 14, 26, 0.92); color: #f8fafc; border: 1.5px solid #facc15; border-radius: 11px; padding: 8px 16px; font-size: 0.92rem; font-weight: 800; text-align: center; display: none; flex-direction: column; gap: 5px; min-width: 260px; }
      .zm-prompt.show { display: flex; }
      .zm-prog-bar { width: 100%; height: 8px; background: rgba(255,255,255,0.18); border-radius: 99px; overflow: hidden; }
      .zm-prog-fill { height: 100%; width: 0%; background: #38bdf8; }

      .zm-toast { position: absolute; top: 20%; left: 50%; transform: translateX(-50%); background: rgba(10, 14, 26, 0.92); color: #facc15; max-width: 82%; padding: 7px 16px; border-radius: 99px; font-weight: 900; font-size: 0.94rem; border: 1px solid rgba(250, 204, 21, 0.55); opacity: 0; transition: opacity 0.18s; text-align: center; }
      .zm-toast.show { opacity: 1; }

      .zm-bottom-left { position: absolute; bottom: 14px; left: 14px; background: rgba(10, 14, 26, 0.86); padding: 10px 14px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.2); min-width: 210px; display: flex; flex-direction: column; gap: 6px; }
      .zm-hp-bar { width: 100%; height: 10px; background: rgba(255,255,255,0.16); border-radius: 99px; overflow: hidden; }
      .zm-hp-fill { height: 100%; width: 100%; background: #22c55e; transition: width 0.1s; }
      .zm-perks-row { display: flex; gap: 5px; flex-wrap: wrap; min-height: 22px; }
      .zm-perk-ic { font-size: 0.78rem; font-weight: 800; padding: 2px 7px; border-radius: 6px; background: rgba(255,255,255,0.1); border: 1px solid var(--pc); }

      .zm-bottom-right { position: absolute; bottom: 14px; right: 14px; background: rgba(10, 14, 26, 0.88); padding: 10px 14px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.2); min-width: 265px; text-align: right; display: flex; flex-direction: column; gap: 4px; }
      .zm-wname { font-size: 0.98rem; font-weight: 900; color: #f8fafc; }
      .zm-wmeta { font-size: 0.72rem; color: #94a3b8; font-weight: 700; }
      .zm-ammo { font-size: 1.55rem; font-weight: 900; color: #facc15; line-height: 1.1; }
      .zm-slots { display: flex; justify-content: flex-end; gap: 6px; font-size: 0.74rem; color: #94a3b8; }
      .zm-slot-pill { padding: 2px 7px; border-radius: 6px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); }
      .zm-slot-pill.active { border-color: #00d4ff; color: #ffffff; background: rgba(0,212,255,0.16); }

      .zm-overlay { position: absolute; inset: 0; background: rgba(6, 9, 18, 0.82); backdrop-filter: blur(5px); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 5; overflow-y: auto; }
      .zm-overlay.hidden { display: none; }
      .zm-ov-box { background: rgba(14, 19, 34, 0.96); border: 1.5px solid rgba(255,255,255,0.22); border-radius: 16px; padding: 20px 24px; max-width: 540px; width: 100%; display: flex; flex-direction: column; gap: 11px; text-align: center; }
      .zm-ov-box.wide { max-width: 820px; text-align: left; }

      .zm-rematch-cd { position: absolute; inset: 0; z-index: 15; pointer-events: none; background: rgba(5, 7, 15, 0.65); backdrop-filter: blur(4px); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; }
      .zm-rematch-cd.hidden { display: none; }
      .zm-cd-label { font-size: 1.05rem; font-weight: 900; letter-spacing: 2px; color: #ffb703; text-shadow: 0 2px 12px #000; }
      .zm-cd-num { font-size: 5.5rem; font-weight: 900; line-height: 1; color: #ef4444; text-shadow: 0 0 32px rgba(239, 68, 68, 0.85), 0 4px 16px #000; animation: zmCdPop 0.4s ease-out; }
      @keyframes zmCdPop { from { transform: scale(1.45); opacity: 0.35; } to { transform: scale(1); opacity: 1; } }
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
    return MAPS[id] ? id : "nore";
  }

  function getSelectedDiffId() {
    const id = latestState?.lobbyDiff;
    return DIFFICULTIES[id] ? id : "facile";
  }

  function destroyEngine() {
    if (engine) { engine.destroy(); engine = null; }
  }

  async function startMatch(overrideMapId = null, overrideDiffId = null) {
    if (!ctx.isHost()) return;
    const mapId = overrideMapId && MAPS[overrideMapId] ? overrideMapId : getSelectedMapId();
    const diffId = overrideDiffId && DIFFICULTIES[overrideDiffId] ? overrideDiffId : getSelectedDiffId();
    const diffCfg = DIFFICULTIES[diffId];
    const currentPlayers = Object.values(ctx.getPlayers());
    if (currentPlayers.length < 1) return;

    const spawnList = getMapSpawns(mapId);

    const roster = {};
    const playersState = {};
    const stats = {};
    currentPlayers.forEach((p, i) => {
      const sp = spawnList[i % spawnList.length];
      roster[p.id] = { id: p.id, name: p.name, color: p.color, avatar: p.avatar || "" };
      playersState[p.id] = {
        x: sp.x, y: sp.y, z: sp.z, yaw: sp.yaw,
        hp: 100, maxHp: 100, status: "alive", downAt: 0, ts: Date.now()
      };
      stats[p.id] = { points: diffCfg.startPoints, kills: 0, downs: 0, revives: 0 };
    });

    const waveTotal = computeWaveTotal(1, currentPlayers.length, diffCfg);
    await ctx.setData("", {
      matchId: Date.now(),
      phase: "playing",
      mapId,
      difficulty: diffId,
      lobbyMap: mapId,
      lobbyDiff: diffId,
      rematchAt: 0,
      rematchMapId: null,
      rematchDiffId: null,
      wave: 1,
      waveTotal,
      waveSpawned: 0,
      waveKilled: 0,
      nextWaveAt: 0,
      instaUntil: 0,
      doubleUntil: 0,
      maxAmmoPulse: 0,
      nukePulse: 0,
      nukePos: null,
      unlockedDoors: {},
      barricades: { bar_1: 5, bar_2: 5, bar_3: 5, bar_4: 5, bar_5: 5, bar_6: 5 },
      roster,
      playersState,
      stats,
      zombies: null,
      zHits: null,
      drops: null,
      tracers: null,
      gadgets: null,
      heals: null,
      revives: null
    });
  }

  // --- MOTEUR ZOMBIES 3D SUR RELIEF ORGANIQUE ---
  function startZombieEngine(initialState) {
    destroyEngine();
    const fx = createZombieAudioFX();
    const chaosAudio = createChaosAudioEngine();
    const mapId = MAPS[initialState.mapId] ? initialState.mapId : "nore";
    const diffId = DIFFICULTIES[initialState.difficulty] ? initialState.difficulty : "facile";
    const mapCfg = MAPS[mapId];
    const diffCfg = DIFFICULTIES[diffId];
    const matchIdVal = initialState.matchId || Date.now();
    const amInRoster = Boolean(initialState.roster?.[ctx.myId]);
    const fallbackSpawn = getMapSpawns(mapId)[0];
    const myInit = initialState.playersState?.[ctx.myId] || fallbackSpawn;

    root.innerHTML = `
      <div class="zm-toolbar">
        <div class="zm-keys">
          <span class="zm-key"><strong>ZQSD</strong> Bouger / Échelle</span>
          <span class="zm-key"><strong>Espace</strong> Sauter</span>
          <span class="zm-key"><strong>Clic G / D</strong> Tirer / Viser</span>
          <span class="zm-key"><strong>Molette / 1-2</strong> Armes</span>
          <span class="zm-key"><strong>R</strong> Recharger</span>
          <span class="zm-key"><strong>E</strong> Acheter / PaP I-III / Réparer</span>
          <span class="zm-key"><strong>V</strong> Cut 🔪</span>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" id="zm-tb-arsenal" class="btn-ghost btn-mini">📊 Arsenal (43)</button>
          <button type="button" id="zm-fullscreen" class="btn-ghost btn-mini">⛶ Plein écran</button>
          <button type="button" id="zm-tb-rematch" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">🔄 Relancer (3-2-1)</button>
          <button type="button" id="zm-tb-setup" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">🗺️ Cartes & Mode</button>
        </div>
      </div>

      <div class="zm-wrap">
        <div id="zm-canvas-host" class="zm-canvas-host"></div>

        <div class="zm-hud">
          <div id="zm-aim-vig" class="zm-aim-vig"></div>
          <div id="zm-hurt-vig" class="zm-hurt-vig"></div>
          <div id="zm-screen-flash" class="zm-screen-flash"></div>

          <div class="zm-sb" id="zm-sb"></div>
          <div class="zm-buffs" id="zm-buffs"></div>
          <div class="zm-boss-hud" id="zm-boss-hud">
            <div class="zm-boss-top">
              <span id="zm-boss-lbl">👹 BOSS BLINDÉ</span>
              <span style="color:#facc15;font-size:0.68rem;">🛡️ IMMUNISÉ BOMBE & MORT INSTANT.</span>
            </div>
            <div class="zm-boss-track"><div id="zm-boss-fill" class="zm-boss-fill"></div></div>
          </div>

          <div class="zm-crosshair ret-classic" id="zm-ch">
            <div class="zm-ch-ring"></div>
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
            <div id="zm-prog-bar" class="zm-prog-bar hidden"><div id="zm-prog-fill" class="zm-prog-fill"></div></div>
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
            <div id="zm-wmeta" class="zm-wmeta">💥 28 • ⚡ 182 DPS</div>
            <div id="zm-ammo" class="zm-ammo">8 / 72</div>
            <div id="zm-slots" class="zm-slots"></div>
          </div>
        </div>

        <div id="zm-overlay" class="zm-overlay">
          <div id="zm-ov-box" class="zm-ov-box">
            <h2 id="zm-ov-title" style="color:#ffb703;">🧟 ${ctx.esc(mapCfg.icon + " " + mapCfg.name)}</h2>
            <div style="display:inline-flex;align-self:center;padding:3px 12px;border-radius:99px;font-weight:900;font-size:0.82rem;border:1.5px solid ${diffCfg.color};color:${diffCfg.color};background:rgba(0,0,0,0.4);">
              ${diffCfg.icon} MODE ${diffCfg.label.toUpperCase()} • PACK-A-PUNCH 3 NIVEAUX • RELIEF ORGANIQUE
            </div>
            <p id="zm-ov-sub" style="color:#cbd5e1; font-size:0.86rem;">
              ${ctx.esc(diffCfg.desc)}
            </p>
            <div id="zm-ov-recap" class="hidden" style="background:rgba(255,255,255,0.05);border-radius:10px;padding:10px;text-align:left;font-size:0.84rem;"></div>
            <div id="zm-ov-arsenal" class="hidden"></div>
            <label id="zm-sens-row" style="display:flex;align-items:center;justify-content:space-between;gap:10px;color:#f8fafc;font-size:0.84rem;">
              Sensibilité souris :
              <input id="zm-sens" type="range" min="0.5" max="3.0" step="0.1" value="${localStorage.getItem("dplus_fps_sens") || "1.3"}" style="width:160px;padding:0;" />
            </label>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
              <button type="button" id="zm-play-btn" class="btn-primary">CLIQUE POUR SURVIVRE</button>
              <button type="button" id="zm-ov-arsenal-btn" class="btn-ghost">📊 Graphique des 43 armes</button>
            </div>
            <button type="button" id="zm-ov-rematch" class="btn-primary hidden">🔄 REJOUER (3-2-1)</button>
            <button type="button" id="zm-ov-setup" class="btn-ghost hidden">🗺️ Changer de carte / difficulté</button>
          </div>
        </div>

        <div id="zm-rematch-cd" class="zm-rematch-cd hidden">
          <div class="zm-cd-label">🔄 NOUVELLE SURVIE DANS</div>
          <div id="zm-cd-num" class="zm-cd-num">3</div>
        </div>
      </div>
    `;

    const hostEl = root.querySelector("#zm-canvas-host");
    const overlay = root.querySelector("#zm-overlay");
    const ovBox = root.querySelector("#zm-ov-box");
    const ovTitle = root.querySelector("#zm-ov-title");
    const ovSub = root.querySelector("#zm-ov-sub");
    const ovRecap = root.querySelector("#zm-ov-recap");
    const ovArsenal = root.querySelector("#zm-ov-arsenal");
    const ovArsenalBtn = root.querySelector("#zm-ov-arsenal-btn");
    const sensRow = root.querySelector("#zm-sens-row");
    const sensSlider = root.querySelector("#zm-sens");
    const playBtn = root.querySelector("#zm-play-btn");
    const ovRematch = root.querySelector("#zm-ov-rematch");
    const ovSetup = root.querySelector("#zm-ov-setup");
    const tbRematch = root.querySelector("#zm-tb-rematch");
    const tbSetup = root.querySelector("#zm-tb-setup");
    const tbArsenal = root.querySelector("#zm-tb-arsenal");
    const rematchCdEl = root.querySelector("#zm-rematch-cd");
    const rematchCdNum = root.querySelector("#zm-cd-num");

    const aimVig = root.querySelector("#zm-aim-vig");
    const hurtVig = root.querySelector("#zm-hurt-vig");
    const screenFlash = root.querySelector("#zm-screen-flash");
    const hudSb = root.querySelector("#zm-sb");
    const hudBuffs = root.querySelector("#zm-buffs");
    const hudBoss = root.querySelector("#zm-boss-hud");
    const hudBossLbl = root.querySelector("#zm-boss-lbl");
    const hudBossFill = root.querySelector("#zm-boss-fill");
    const hudCh = root.querySelector("#zm-ch");
    const hudHitm = root.querySelector("#zm-hitm");
    const hudToast = root.querySelector("#zm-toast");
    const hudPrompt = root.querySelector("#zm-prompt");
    const hudPromptTxt = root.querySelector("#zm-prompt-txt");
    const hudProgBar = root.querySelector("#zm-prog-bar");
    const hudProgFill = root.querySelector("#zm-prog-fill");
    const hudHpLbl = root.querySelector("#zm-hp-lbl");
    const hudHpTxt = root.querySelector("#zm-hp-txt");
    const hudHpFill = root.querySelector("#zm-hp-fill");
    const hudPerks = root.querySelector("#zm-perks-row");
    const hudWname = root.querySelector("#zm-wname");
    const hudWmeta = root.querySelector("#zm-wmeta");
    const hudAmmo = root.querySelector("#zm-ammo");
    const hudSlots = root.querySelector("#zm-slots");

    // --- SCÈNE THREE.JS + MAP ORGANIQUE + VFX + GORE DOOM ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(mapCfg.sky);
    scene.fog = new THREE.Fog(mapCfg.fog, mapCfg.fogNear || 28, mapCfg.fogFar || 120);

    const camera = new THREE.PerspectiveCamera(75, hostEl.clientWidth / hostEl.clientHeight, 0.1, 240);
    camera.rotation.order = "YXZ";
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    hostEl.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(mapCfg.ambientSky, mapCfg.ambientGround, 1.3));
    const dirLight = new THREE.DirectionalLight(mapCfg.sunCol, mapCfg.sunInt || 0.78);
    dirLight.position.set(24, 42, 20);
    scene.add(dirLight);

    const builtMap = buildZombieMap(scene, mapId);
    const {
      mapBounds, playerSpawns, colliders, worldMeshes, doorObjects,
      barricadeObjects, stations, ladders, navNodes, animatedProps
    } = builtMap;
    const getTerrainY = builtMap.getTerrainHeight || ((x, z) => getTerrainHeight(mapId, x, z));
    const navNodeById = new Map(navNodes.map((n) => [n.id, n]));
    const vfx = createZombieVFX(scene, camera);
    const gore = createDoomGoreFX(scene, getTerrainY);

    const fpGun = createFirstPersonWeaponRig();
    camera.add(fpGun);

    function makeWeaponSlot(wId, papInput = 0) {
      const pap = normalizePapLevel(papInput);
      const eff = getWeaponStats(wId, pap);
      return { id: eff.id, pap, ammo: eff.mag, reserve: eff.res, magMax: eff.mag, resMax: eff.res };
    }

    let weaponSlots = [makeWeaponSlot("m1911", 0)];
    let activeSlot = 0;
    const recentBoxIds = [];
    const curSlot = () => weaponSlots[activeSlot] || weaponSlots[0];
    const curDef = () => getWeaponStats(curSlot().id, curSlot().pap);

    // --- ÉTAT DU JOUEUR LOCAL ---
    const startX = myInit.x ?? fallbackSpawn.x;
    const startZ = myInit.z ?? fallbackSpawn.z;
    const startY = Math.max(myInit.y ?? fallbackSpawn.y ?? 0, getTerrainY(startX, startZ));
    const pos = new THREE.Vector3(startX, startY, startZ);
    let vy = 0, yaw = myInit.yaw || 0, pitch = 0, onGround = true, lastOnGroundAt = 0;
    let isCrouching = false, curEye = EYE_STAND;
    let myHp = 100, myMaxHp = 100, myStatus = amInRoster ? "alive" : "dead";
    let downAt = 0, lastHitAt = 0, invulnUntil = 0;
    let myPoints = initialState.stats?.[ctx.myId]?.points ?? diffCfg.startPoints;
    let myKills = 0, myDowns = 0, myRevives = 0;
    let repairPtsThisWave = 0;
    let perks = { revive: false, jugg: false, double: false, speed: false, stamina: false };
    let soloRevivesUsed = 0;

    let sensitivity = parseFloat(sensSlider.value) || 1.3;
    let isLocked = false, isAiming = false, isLeftDown = false, matchEnded = false;
    let lastFireAt = 0, reloadUntil = 0, reloadDur = 1000, gunRecoil = 0, flashUntil = 0;
    let kickPitch = 0, camShakeUntil = 0, camShakeAmt = 0;
    let knifeProg = 0, lastKnifeAt = 0;
    let lastMaxAmmoPulse = initialState.maxAmmoPulse || 0;
    let lastNukePulse = initialState.nukePulse || 0;
    let lastInstaUntil = initialState.instaUntil || 0;
    let lastDoubleUntil = initialState.doubleUntil || 0;
    let lastSeenWave = 1, lastNetSync = 0, lastTracerNetAt = 0, lastHostSimSync = 0, lastGcAt = 0;
    let nextZombieGroanAt = performance.now() + 2000;
    let reviveHoldTime = 0, reviveTargetId = null;
    let repairHoldTime = 0, repairTargetId = null, isRepairingNow = false;
    let matchStatsRecorded = false;

    let rematchAt = 0, rematchMapId = null, rematchDiffId = null, rematchFired = false, lastCdShown = null;
    const barricadeCounts = { bar_1: 5, bar_2: 5, bar_3: 5, bar_4: 5, bar_5: 5, bar_6: 5 };
    const seenOpenedDoors = new Set(Object.keys(initialState.unlockedDoors || {}));

    const keys = {};
    const remoteMeshes = new Map();
    const zombieMeshes = new Map();
    const dropMeshes = new Map();
    const gadgetMeshes = new Map();
    const activeGadgets = new Map();
    const seenTracers = new Set();
    const seenZHits = new Set();
    const seenRevives = new Set();
    const seenHeals = new Set();
    const raycaster = new THREE.Raycaster();

    // Simulation horde (Hôte uniquement)
    const hostZombies = new Map();
    let hostWave = 1;
    let hostWaveTotal = initialState.waveTotal || computeWaveTotal(1, 1, diffCfg);
    let hostWaveSpawned = 0, hostWaveKilled = 0;
    let hostSprintersThisWave = 0, hostSlowsThisWave = 0, hostBossesThisWave = 0;
    let hostDropsThisWave = 0;
    let hostNextSpawnAt = performance.now() + 1800, hostNextWaveAt = 0;

    let toastTimer = null, hitmTimer = null, hurtTimer = null, flashTimer = null;
    function showToast(msg, col = "#facc15") {
      hudToast.textContent = msg; hudToast.style.color = col;
      hudToast.classList.add("show");
      clearTimeout(toastTimer); toastTimer = setTimeout(() => hudToast.classList.remove("show"), 2500);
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
    function triggerScreenFlash(mode = "power", color = "rgba(250,204,21,0.45)") {
      clearTimeout(flashTimer);
      screenFlash.className = "zm-screen-flash";
      screenFlash.style.setProperty("--fl-col", color);
      void screenFlash.offsetWidth;
      screenFlash.classList.add(mode);
      flashTimer = setTimeout(() => {
        screenFlash.classList.remove("nuke", "power");
      }, mode === "nuke" ? 140 : 90);
    }
    function triggerCamShake(amount = 0.04, durMs = 450) {
      camShakeAmt = Math.max(camShakeAmt, amount);
      camShakeUntil = Math.max(camShakeUntil, performance.now() + durMs);
    }

    function computeSpatialParams(worldPt) {
      const toPt = new THREE.Vector3().subVectors(worldPt, camera.position);
      const dist = toPt.length();
      if (dist < 0.001) return { dist: 0, pan: 0 };
      const rightVec = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      const pan = toPt.normalize().dot(rightVec);
      return { dist, pan };
    }

    function triggerDoomZombieDeathAt(worldPos, isBoss, isHeadshot) {
      gore.spawnDoomDeath(worldPos, isBoss, isHeadshot);
      const { dist, pan } = computeSpatialParams(worldPos);
      chaosAudio.playZombieDeathGore(dist, pan, isBoss, isHeadshot);
      if (isBoss && dist < 24) triggerCamShake(0.055, 650);
      else if (dist < 5.5) triggerCamShake(0.014, 150);
    }

    // --- SAUVEGARDE AUTOMATIQUE DES RECORDS (CHECKPOINT PAR MANCHE + AVANT QUIT) ---
    function saveCurrentRecord(finalizeLeaderboard = false) {
      if (!ctx.isHost() || !latestState) return;
      const stats = latestState.stats || {};
      const roster = latestState.roster || {};
      const names = Object.values(roster).map((p) => p.name);
      if (names.length === 0) return;

      const getKills = (pid) => (pid === ctx.myId ? Math.max(myKills, stats[pid]?.kills || 0) : (stats[pid]?.kills || 0));
      const totalKills = Object.keys(roster).reduce((s, pid) => s + getKills(pid), 0);
      const wave = Math.max(hostWave || 1, latestState.wave || 1);

      if (wave <= 1 && totalKills < 3 && !finalizeLeaderboard) return;
      if (wave <= 1 && totalKills === 0) return;

      const recId = `zm_${diffCfg.id}_${matchIdVal}`;
      const recPayload = {
        difficulty: diffCfg.id,
        difficultyLabel: diffCfg.label,
        difficultyIcon: diffCfg.icon,
        mapId: mapCfg.id,
        mapName: mapCfg.name,
        wave,
        totalKills,
        title: `${mapCfg.icon} ${mapCfg.name} — ${names.join(", ")}`,
        scoreLabel: `Manche ${wave} (${totalKills} kills)`,
        detail: `${diffCfg.icon} ${diffCfg.label} • ` + Object.entries(roster).map(([pid, p]) => `${p.name}: ${getKills(pid)} kills`).join(" • "),
        sortValue: wave * 100000 + totalKills,
        ts: Date.now()
      };

      if (ctx.saveRecord) {
        ctx.saveRecord("zombies", recId, recPayload);
      }

      if (finalizeLeaderboard && !matchStatsRecorded && ctx.recordMatch) {
        matchStatsRecorded = true;
        ctx.recordMatch("zombies", {
          matchKey: `zm_${matchIdVal}`,
          record: {
            ...recPayload,
            title: `${diffCfg.icon} [${diffCfg.label}] ${mapCfg.icon} ${mapCfg.name} — ${names.join(", ")}`
          },
          players: Object.values(roster).map((p) => ({
            name: p.name,
            color: p.color,
            pts: wave,
            kills: getKills(p.id),
            best: wave,
            wins: wave >= 5 ? 1 : 0,
            games: 1
          }))
        });
      }
    }

    function updateWeaponUI() {
      const s = curSlot(), d = curDef();
      const tier = PAP_TIERS[s.pap] || PAP_TIERS[0];
      fpGun.userData.applyWeapon(WEAPON_BY_ID[s.id] || WEAPONS[0], s.pap);

      hudWname.textContent = `${s.pap > 0 ? tier.short + " " : ""}${d.displayName} (${d.cat})`;
      hudWname.style.color = s.pap > 0 ? tier.accent : "#f8fafc";
      hudWname.style.textShadow = s.pap > 0 ? `0 0 10px ${tier.accent}88` : "none";

      const metaParts = [`💥 ${d.burstDmg}`, `⚡ ${d.dps} DPS`, `🔄 ${d.rel}s`];
      if (d.pierce > 1) metaParts.push(`🗡️ ×${d.pierce}`);
      if (d.splash > 0) metaParts.push(`💣 ${d.splash}m`);
      hudWmeta.textContent = metaParts.join(" • ");

      hudAmmo.textContent = performance.now() < reloadUntil ? "RECHARGEMENT..." : `${s.ammo} / ${s.reserve}`;
      hudAmmo.style.color = s.ammo <= Math.ceil(s.magMax * 0.25) ? "#ef4444" : "#facc15";

      hudSlots.innerHTML = weaponSlots.map((sl, i) => {
        const wd = getWeaponStats(sl.id, sl.pap);
        const stars = sl.pap > 0 ? ` ${"★".repeat(sl.pap)}` : "";
        return `<span class="zm-slot-pill ${i === activeSlot ? "active" : ""}">[${i + 1}] ${ctx.esc(wd.displayName)}${stars}</span>`;
      }).join("");

      hudCh.classList.remove("ret-classic", "ret-holo", "ret-prism", "ret-cosmic");
      hudCh.classList.add(`ret-${d.reticle || "classic"}`);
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
      if (perks.double) pList.push(`<span class="zm-perk-ic" style="--pc:#f97316;">🔥 Dégâts +40%</span>`);
      if (perks.speed) pList.push(`<span class="zm-perk-ic" style="--pc:#10b981;">🔄 Recharge</span>`);
      if (perks.stamina) pList.push(`<span class="zm-perk-ic" style="--pc:#22c55e;">⚡ Vitesse</span>`);
      hudPerks.innerHTML = pList.join("");
    }

    function updateBossHud() {
      let bossCount = 0, totalHp = 0, totalMax = 0;
      for (const zm of zombieMeshes.values()) {
        if (!zm.visible || !zm.userData.isBoss) continue;
        bossCount++;
        totalHp += Math.max(0, zm.userData.hp ?? 0);
        totalMax += Math.max(1, zm.userData.maxHp ?? 1);
      }
      if (bossCount > 0 && !matchEnded) {
        hudBoss.classList.add("show");
        const pct = Math.max(0, Math.min(100, (totalHp / totalMax) * 100));
        hudBossLbl.textContent = bossCount > 1
          ? `👹 ${bossCount} BOSS BLINDÉS (${Math.round(totalHp)} HP)`
          : `👹 BOSS BLINDÉ — ${Math.round(totalHp)} / ${Math.round(totalMax)} HP`;
        hudBossFill.style.width = `${pct}%`;
      } else {
        hudBoss.classList.remove("show");
      }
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
      if (!force && now - lastNetSync < 85) return;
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

    // --- GESTION DES GADGETS TACTIQUES ANCRÉS AU RELIEF ---
    function deployGadget(kind, pt, def, pap) {
      const now = Date.now();
      const gid = `g_${kind}_${ctx.myId}_${now}_${Math.random().toString(36).slice(2, 5)}`;
      const clampedX = Math.max(mapBounds.minX + 0.6, Math.min(mapBounds.maxX - 0.6, pt.x));
      const clampedZ = Math.max(mapBounds.minZ + 0.6, Math.min(mapBounds.maxZ - 0.6, pt.z));
      const groundY = getTerrainY(clampedX, clampedZ);
      const gy = Math.max(groundY, Math.min(groundY + 12, pt.y));

      const durMap = { monkey: 4200, mine: 45000, turret: 16000, firezone: 5500, orbital: 950 };
      const payload = {
        id: gid,
        kind,
        ownerId: ctx.myId,
        x: Math.round(clampedX * 10) / 10,
        y: Math.round(gy * 10) / 10,
        z: Math.round(clampedZ * 10) / 10,
        dmg: Math.round(computeWeaponHitDamage(def, perks.double, false)),
        splash: def.splash || 5.0,
        pap: normalizePapLevel(pap),
        bornAt: now,
        expAt: now + (durMap[kind] || 5000)
      };

      ctx.setData(`gadgets/${gid}`, payload);
      if (kind === "monkey") fx.monkeyChime();
      else if (kind === "mine") fx.mineBeep();
    }

    function syncGadgetVisuals(gadgetsObj) {
      const gMap = gadgetsObj || {};
      const validIds = new Set(Object.keys(gMap));

      for (const [gid, gm] of gadgetMeshes.entries()) {
        if (!validIds.has(gid)) {
          scene.remove(gm);
          gadgetMeshes.delete(gid);
          activeGadgets.delete(gid);
        }
      }

      for (const [gid, gd] of Object.entries(gMap)) {
        if (!gd) continue;
        activeGadgets.set(gid, gd);
        if (gadgetMeshes.has(gid)) continue;

        const gy = typeof gd.y === "number" ? gd.y : getTerrainY(gd.x, gd.z);
        if (gd.kind === "monkey" || gd.kind === "mine" || gd.kind === "turret") {
          const mesh = vfx.createDeployableMesh(gd.kind, gd.pap || 0);
          mesh.position.set(gd.x, gy, gd.z);
          scene.add(mesh);
          gadgetMeshes.set(gid, mesh);
          if (gd.ownerId !== ctx.myId && gd.kind === "monkey") fx.monkeyChime();
        } else if (gd.kind === "firezone" || gd.kind === "orbital") {
          const ringCol = gd.kind === "orbital" ? (gd.pap >= 3 ? 0xff2a6d : 0x38bdf8) : (gd.pap >= 3 ? 0xfacc15 : 0xf97316);
          const m = new THREE.Mesh(
            new THREE.RingGeometry(Math.max(0.3, (gd.splash || 4) * 0.25), Math.max(0.9, (gd.splash || 4) * 0.65), 18),
            new THREE.MeshBasicMaterial({ color: ringCol, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
          );
          m.rotation.x = -Math.PI / 2;
          m.position.set(gd.x, gy + 0.14, gd.z);
          scene.add(m);
          gadgetMeshes.set(gid, m);
        }
      }
    }

    function hostTickGadgets(nowDate) {
      if (!ctx.isHost() || matchEnded) return;
      for (const [gid, gd] of activeGadgets.entries()) {
        const gy = typeof gd.y === "number" ? gd.y : getTerrainY(gd.x, gd.z);
        const gPt = new THREE.Vector3(gd.x, gy + 0.5, gd.z);

        if (gd.kind === "monkey" && nowDate >= gd.expAt) {
          ctx.setData(`gadgets/${gid}`, null);
          vfx.spawnExplosion(gPt, (gd.splash || 7.2) * 0.72, gd.pap >= 3 ? "#ff2a6d" : "#facc15", "fire");
          const sp = computeSpatialParams(gPt);
          chaosAudio.playRemoteExplosion(sp.dist, sp.pan, false);
          if (sp.dist < 16) triggerCamShake(0.04, 420);
          const dmgVal = Math.round((gd.dmg || 360) * 1.45);
          for (const [zid, z] of [...hostZombies.entries()]) {
            if (Math.hypot(z.x - gd.x, z.z - gd.z) <= (gd.splash || 7.2)) {
              applyZombieDamageOnHost(zid, gd.ownerId, z.isBoss ? dmgVal * 0.8 : dmgVal, false, "fire", null, null, false);
            }
          }
          continue;
        }

        if (gd.kind === "orbital" && nowDate >= gd.expAt) {
          ctx.setData(`gadgets/${gid}`, null);
          vfx.spawnOrbitalBeam(new THREE.Vector3(gd.x, gy, gd.z), gd.splash || 7.2, gd.pap || 0);
          fx.orbitalStrike();
          triggerCamShake(0.055, 620);
          const dmgVal = Math.round((gd.dmg || 540) * 1.35);
          for (const [zid, z] of [...hostZombies.entries()]) {
            if (Math.hypot(z.x - gd.x, z.z - gd.z) <= (gd.splash || 7.2)) {
              applyZombieDamageOnHost(zid, gd.ownerId, z.isBoss ? dmgVal * 0.85 : dmgVal, true, "orbital", null, null, false);
            }
          }
          continue;
        }

        if (gd.kind === "mine") {
          if (nowDate >= gd.expAt) { ctx.setData(`gadgets/${gid}`, null); continue; }
          let triggered = false;
          for (const z of hostZombies.values()) {
            if (Math.hypot(z.x - gd.x, z.z - gd.z) <= 2.2 && Math.abs((z.y || 0) - gy) < 2.2) {
              triggered = true; break;
            }
          }
          if (triggered) {
            ctx.setData(`gadgets/${gid}`, null);
            vfx.spawnExplosion(gPt, (gd.splash || 5.6) * 0.7, gd.pap >= 3 ? "#00f5ff" : "#ef4444", "fire");
            const sp = computeSpatialParams(gPt);
            chaosAudio.playRemoteExplosion(sp.dist, sp.pan, false);
            const dmgVal = Math.round((gd.dmg || 340) * 1.3);
            for (const [zid, z] of [...hostZombies.entries()]) {
              if (Math.hypot(z.x - gd.x, z.z - gd.z) <= (gd.splash || 5.6)) {
                applyZombieDamageOnHost(zid, gd.ownerId, z.isBoss ? dmgVal * 0.82 : dmgVal, false, "fire", null, null, false);
              }
            }
            if ((gd.pap || 0) >= 3) {
              deployGadget("firezone", gPt, { dmg: Math.round(dmgVal * 0.4), splash: 4.5 }, 3);
            }
          }
          continue;
        }

        if (gd.kind === "firezone") {
          if (nowDate >= gd.expAt) { ctx.setData(`gadgets/${gid}`, null); continue; }
          if (!gd._nextTick || nowDate >= gd._nextTick) {
            gd._nextTick = nowDate + 450;
            const rad = Math.max(2.6, (gd.splash || 4.8) * 0.72);
            const tickDmg = Math.max(25, Math.round((gd.dmg || 160) * 0.34));
            for (const [zid, z] of [...hostZombies.entries()]) {
              if (Math.hypot(z.x - gd.x, z.z - gd.z) <= rad && Math.abs((z.y || 0) - gy) < 2.4) {
                z.slowUntil = Math.max(z.slowUntil || 0, nowDate + 650);
                applyZombieDamageOnHost(zid, gd.ownerId, tickDmg, false, "flame", null, null, false);
              }
            }
          }
          continue;
        }

        if (gd.kind === "turret") {
          if (nowDate >= gd.expAt) { ctx.setData(`gadgets/${gid}`, null); continue; }
          const fireCd = (gd.pap || 0) >= 3 ? 165 : ((gd.pap || 0) >= 2 ? 210 : 270);
          if (!gd._nextTick || nowDate >= gd._nextTick) {
            gd._nextTick = nowDate + fireCd;
            let bestZ = null, bestD = 24;
            for (const z of hostZombies.values()) {
              if (z.phase !== "walk") continue;
              const d = Math.hypot(z.x - gd.x, z.z - gd.z);
              if (d < bestD) { bestD = d; bestZ = z; }
            }
            if (bestZ) {
              const tOrigin = new THREE.Vector3(gd.x, gy + 0.85, gd.z);
              const tTarget = new THREE.Vector3(bestZ.x, (bestZ.y || 0) + 1.1, bestZ.z);
              const tMesh = gadgetMeshes.get(gid);
              if (tMesh?.userData?.animPart) {
                tMesh.userData.animPart.rotation.y = Math.atan2(gd.x - bestZ.x, gd.z - bestZ.z);
              }
              vfx.spawnRemoteTracer(tOrigin, tTarget, gd.pap >= 3 ? 0x00f5ff : 0x2dd4bf, gd.pap >= 3 ? 0.045 : 0.032);
              fx.turretShot();
              applyZombieDamageOnHost(bestZ.id, gd.ownerId, gd.dmg || 70, false, "turret", null, null, false);
            }
          }
        }
      }
    }

    // --- GESTION UNIFIÉE DES DÉGÂTS ZOMBIES & DROPS ---
    function maybeSpawnDrop(x, y, z, isBoss = false) {
      if (hostDropsThisWave >= diffCfg.maxDropsPerWave) return;
      const chance = isBoss ? diffCfg.bossDropChance : diffCfg.dropChance;
      if (Math.random() > chance) return;
      hostDropsThisWave++;
      const types = ["maxammo", "insta", "double", "nuke"];
      const type = types[Math.floor(Math.random() * types.length)];
      const did = `dr_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      ctx.setData(`drops/${did}`, {
        id: did, type,
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        z: Math.round(z * 10) / 10,
        exp: Date.now() + diffCfg.dropLifetimeMs
      });
    }

    function applyZombieDamageOnHost(zId, fromId, dmg, headshot, special, px = null, pz = null, isInsta = false) {
      const z = hostZombies.get(zId);
      if (!z) return;

      if (z.isBoss && special === "nuke") return;

      if (special === "freeze" || special === "toxic") {
        z.slowUntil = Date.now() + (z.isBoss ? 1800 : 4200);
      }
      if (special === "vortex" && !z.isBoss && typeof px === "number" && z.phase === "walk") {
        const tx = Math.max(mapBounds.minX + 0.8, Math.min(mapBounds.maxX - 0.8, z.x + (px - z.x) * 0.55));
        const tz = Math.max(mapBounds.minZ + 0.8, Math.min(mapBounds.maxZ - 0.8, z.z + (pz - z.z) * 0.55));
        if (!pointHitsWallXZ(tx, tz, z.y, 0.42)) {
          z.x = tx; z.z = tz;
          z.y = Math.max(z.y, getTerrainY(tx, tz));
          z.toNodeId = null;
        }
      }
      if (special === "knockback" && typeof px === "number" && z.phase === "walk") {
        const dx = z.x - px, dz = z.z - pz;
        const d = Math.hypot(dx, dz) || 1;
        const pushDist = z.isBoss ? 1.8 : 4.6;
        const steps = 6;
        for (let s = 1; s <= steps; s++) {
          const nx = z.x + (dx / d) * (pushDist / steps);
          const nz = z.z + (dz / d) * (pushDist / steps);
          if (nx < mapBounds.minX + 0.8 || nx > mapBounds.maxX - 0.8 || nz < mapBounds.minZ + 0.8 || nz > mapBounds.maxZ - 0.8) break;
          if (pointHitsWallXZ(nx, nz, z.y, 0.45)) break;
          z.x = nx; z.z = nz;
        }
        z.y = Math.max(z.y, getTerrainY(z.x, z.z));
        z.toNodeId = null;
        z.slowUntil = Math.max(z.slowUntil || 0, Date.now() + 900);
      }

      let appliedDmg = dmg || 30;
      if (z.isBoss && (isInsta || appliedDmg >= 5000)) {
        appliedDmg = Math.min(appliedDmg, 240);
      }

      z.hp -= appliedDmg;
      const zmRef = zombieMeshes.get(zId);
      if (zmRef && z.isBoss) {
        zmRef.userData.hp = Math.max(0, z.hp);
        zmRef.userData.maxHp = z.maxHp;
      }

      if (z.hp <= 0) {
        const deathPos = new THREE.Vector3(z.x, z.y, z.z);
        const wasBoss = z.isBoss;
        hostZombies.delete(zId);
        if (zmRef) { scene.remove(zmRef); zombieMeshes.delete(zId); }
        triggerDoomZombieDeathAt(deathPos, wasBoss, headshot);

        hostWaveKilled++;
        if (z.phase === "walk" && special !== "nuke") maybeSpawnDrop(z.x, z.y, z.z, wasBoss);
        const mult = (latestState?.doubleUntil || 0) > Date.now() ? 2 : 1;
        const baseKillPts = special === "knife" ? 130 : (headshot ? 100 : 60);
        const bonus = baseKillPts * (wasBoss ? 8 : (z.kind === "sprinter" ? 1.5 : 1)) * mult;
        if (fromId === ctx.myId) {
          myKills++; myPoints += Math.round(bonus); syncMyStats();
        } else {
          const curSt = latestState?.stats?.[fromId] || { points: diffCfg.startPoints, kills: 0, downs: 0, revives: 0 };
          ctx.updateData(`stats/${fromId}`, {
            points: Math.round((curSt.points || 0) + bonus),
            kills: (curSt.kills || 0) + 1
          });
        }
      }
    }

    function sendZombieDamage(zId, dmg, headshot, special, pullPos = null, isInsta = false) {
      if (ctx.isHost()) {
        applyZombieDamageOnHost(zId, ctx.myId, Math.round(dmg), headshot, special, pullPos?.x ?? null, pullPos?.z ?? null, isInsta);
        return;
      }
      const hid = `zh_${ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      ctx.setData(`zHits/${hid}`, {
        id: hid, zId, fromId: ctx.myId, dmg: Math.round(dmg),
        headshot: Boolean(headshot), special: special || null,
        insta: Boolean(isInsta),
        px: pullPos ? Math.round(pullPos.x * 10) / 10 : null,
        pz: pullPos ? Math.round(pullPos.z * 10) / 10 : null,
        ts: Date.now()
      });
    }

    function collectZombieHitsOnRay(rayOrig, rayDir, maxDist) {
      const hits = [];
      for (const [zid, zm] of zombieMeshes.entries()) {
        if (!zm.visible) continue;
        const zp = zm.position;
        const sc = zm.userData.isBoss ? 1.46 : 1.0;
        const bodyC = new THREE.Vector3(zp.x, zp.y + 1.0 * sc, zp.z);
        const headC = new THREE.Vector3(zp.x, zp.y + 1.62 * sc, zp.z);
        const tB = bodyC.clone().sub(rayOrig).dot(rayDir);
        if (tB < 0 || tB > maxDist) continue;
        const dHead = rayOrig.clone().addScaledVector(rayDir, Math.max(0, headC.clone().sub(rayOrig).dot(rayDir))).distanceTo(headC);
        const dBody = rayOrig.clone().addScaledVector(rayDir, tB).distanceTo(bodyC);
        if (dHead <= 0.44 * sc) hits.push({ zid, dist: tB, head: true, pt: headC, isBoss: Boolean(zm.userData.isBoss) });
        else if (dBody <= 0.66 * sc) hits.push({ zid, dist: tB, head: false, pt: bodyC, isBoss: Boolean(zm.userData.isBoss) });
      }
      hits.sort((a, b) => a.dist - b.dist);
      return hits;
    }

    // --- TIR HITSCAN + 10 MÉCANIQUES TACTIQUES + SYNCHRO MULTI ---
    function fireWeapon() {
      const nowPerf = performance.now();
      if (!isLocked || matchEnded || myStatus === "dead" || nowPerf < reloadUntil || isRepairingNow) return;

      const isDowned = myStatus === "down";
      const s = curSlot();
      const papLvl = isDowned ? 0 : s.pap;
      const d = isDowned ? getWeaponStats("m1911", 0) : curDef();
      const rpm = d.rpm * (perks.double ? 1.15 : 1.0);
      if (nowPerf - lastFireAt < (60000 / rpm)) return;

      if (!isDowned) {
        if (s.ammo <= 0) { startReload(); return; }
        s.ammo--;
        updateWeaponUI();
        if (s.ammo === 0 && s.reserve > 0) setTimeout(startReload, 120);
      }

      lastFireAt = nowPerf;
      const powerFactor = Math.min(2.2, Math.max(0.7, d.dmg / 95));
      gunRecoil = Math.min(1.6, 0.72 + powerFactor * 0.40);
      kickPitch = Math.min(0.06, 0.008 + powerFactor * 0.015);
      flashUntil = nowPerf + 60;
      fpGun.userData.triggerShotFlip();

      fx.shoot(d, papLvl);
      vfx.flashMuzzle(papLvl > 0 ? PAP_TIERS[papLvl].accent : (d.special ? d.tr : "#ff5500"), 12 + powerFactor * 10);

      const insta = (latestState?.instaUntil || 0) > Date.now();
      const normalDmg = computeWeaponHitDamage(d, perks.double, false);
      const bossNormalDmg = computeWeaponHitDamage(d, perks.double, true);

      const maxRange = d.range || 95;
      const spread = isAiming ? d.spr * 0.35 : d.spr;
      const origin = camera.position.clone();
      const baseDir = new THREE.Vector3();
      camera.getWorldDirection(baseDir);

      const rightVec = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      const upVec = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      const gunMuzzleStart = origin.clone()
        .addScaledVector(baseDir, 0.72)
        .addScaledVector(rightVec, isAiming ? 0.0 : 0.24)
        .addScaledVector(upVec, isAiming ? -0.10 : -0.16);

      let firstEnd = null;
      const damagedThisShot = new Set();

      if (d.special === "heal") {
        for (const [pid, rm] of remoteMeshes.entries()) {
          if (!rm.visible) continue;
          const allyC = rm.position.clone().add(new THREE.Vector3(0, 1.1, 0));
          const tA = allyC.clone().sub(origin).dot(baseDir);
          if (tA > 0 && tA < 42) {
            const distToRay = origin.clone().addScaledVector(baseDir, tA).distanceTo(allyC);
            if (distToRay <= (papLvl >= 3 ? 2.6 : 1.4)) {
              const healAmt = papLvl >= 3 ? 75 : (papLvl >= 2 ? 50 : 35);
              const hid = `hl_${ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
              ctx.setData(`heals/${hid}`, { id: hid, toId: pid, fromName: ctx.myPseudo, amount: healAmt, revive: papLvl >= 3, ts: Date.now() });
              fx.healPulse();
              addPoints(35);
              showToast(`💚 Allié soigné (+${healAmt} HP) !`, "#34d399");
            }
          }
        }
      }

      for (let p = 0; p < (d.pel || 1); p++) {
        const dir = baseDir.clone();
        dir.x += (Math.random() - 0.5) * spread * 2;
        dir.y += (Math.random() - 0.5) * spread * 2;
        dir.z += (Math.random() - 0.5) * spread * 2;
        dir.normalize();

        raycaster.set(origin, dir);
        raycaster.far = maxRange;
        const wHits = raycaster.intersectObjects(worldMeshes, false);
        const wallDist = wHits.length > 0 ? wHits[0].distance : maxRange;
        const endPt = origin.clone().addScaledVector(dir, wallDist);
        if (!firstEnd) firstEnd = endPt;

        if (d.special === "decoy" || d.special === "mine" || d.special === "turret" || d.special === "orbital") {
          const dropPt = endPt.clone();
          if (wHits.length === 0) dropPt.y = getTerrainY(dropPt.x, dropPt.z);
          const kind = d.special === "decoy" ? "monkey" : d.special;
          deployGadget(kind, dropPt, d, papLvl);
          vfx.spawnShotFX(gunMuzzleStart, dropPt, d, papLvl);
          if (p === 0) {
            const labelMap = {
              monkey: "🐒 Singe à Cymbales lancé ! La horde accourt !",
              mine: "🔴 Mine Claymore laser posée !",
              turret: "🤖 Tourelle Sentinelle déployée (16s) !",
              orbital: "🛰️ Frappe Orbitale verrouillée — IMPACT IMMINENT !"
            };
            showToast(labelMap[kind], d.tr || "#facc15");
          }
          continue;
        }

        const hits = collectZombieHitsOnRay(origin, dir, wallDist);
        const maxTargets = d.pierce || 1;
        let hitPt = endPt;
        let hitZombie = false;

        for (let hIdx = 0; hIdx < Math.min(maxTargets, hits.length); hIdx++) {
          const h = hits[hIdx];
          hitPt = h.pt;
          hitZombie = true;
          const useInsta = insta && !h.isBoss;
          const baseForTarget = useInsta ? 9999 : (h.isBoss ? bossNormalDmg : normalDmg);
          const dmg = h.head ? baseForTarget * 1.65 : baseForTarget;

          triggerHitm(h.head || Boolean(d.special));
          vfx.spawnImpact(h.pt, true, h.head ? 0xff0033 : 0xb91c1c);
          gore.spawnBloodSpray(h.pt, h.head ? 11 : 6, h.head);

          if (!damagedThisShot.has(h.zid)) {
            damagedThisShot.add(h.zid);
            addPoints(10);
          }

          const knockRef = d.special === "knockback" ? pos : null;
          sendZombieDamage(h.zid, dmg, h.head, d.special, knockRef, useInsta);

          if (d.special === "lifesteal" && myStatus === "alive") {
            myHp = Math.min(myMaxHp, myHp + (papLvl >= 3 ? 10 : 6));
            updateHpPerksUI();
          } else if (d.special === "heal" && myStatus === "alive") {
            myHp = Math.min(myMaxHp, myHp + 4);
            updateHpPerksUI();
          }

          if (d.special === "chain") {
            let chainCount = 0;
            const maxChains = papLvl >= 3 ? 6 : 4;
            for (const [ozId, ozm] of zombieMeshes.entries()) {
              if (!ozm.visible || ozId === h.zid || chainCount >= maxChains) continue;
              const op = ozm.position.clone().add(new THREE.Vector3(0, 1.1, 0));
              if (op.distanceTo(h.pt) <= 8.5) {
                vfx.spawnChainLightning(h.pt, op);
                const ozBoss = Boolean(ozm.userData.isBoss);
                const chainUseInsta = insta && !ozBoss;
                const chainDmg = chainUseInsta ? 9999 : (ozBoss ? bossNormalDmg : normalDmg) * 0.65;
                sendZombieDamage(ozId, chainDmg, false, "chain", null, chainUseInsta);
                chainCount++;
              }
            }
          }
        }

        if (d.special === "boomerang" && hits.length > 0) {
          const returnTargets = hits.slice(0, maxTargets).map((h) => ({ zid: h.zid, isBoss: h.isBoss, head: h.head }));
          setTimeout(() => {
            if (matchEnded) return;
            returnTargets.forEach((rt) => {
              if (!zombieMeshes.has(rt.zid)) return;
              const retDmg = (rt.isBoss ? bossNormalDmg : normalDmg) * 0.85;
              sendZombieDamage(rt.zid, retDmg, rt.head, "boomerang", null, insta && !rt.isBoss);
              triggerHitm(true);
            });
          }, 210);
        }

        if (d.special === "ricochet" && wHits.length > 0 && wHits[0].face) {
          const maxBounces = papLvl >= 3 ? 3 : 2;
          let curOrig = endPt.clone();
          let curDir = dir.clone();
          let curNorm = wHits[0].face.normal.clone();
          for (let b = 0; b < maxBounces; b++) {
            curDir = curDir.reflect(curNorm).normalize();
            curOrig.addScaledVector(curDir, 0.15);
            raycaster.set(curOrig, curDir);
            raycaster.far = 28;
            const bwHits = raycaster.intersectObjects(worldMeshes, false);
            const bDist = bwHits.length > 0 ? bwHits[0].distance : 28;
            const bEnd = curOrig.clone().addScaledVector(curDir, bDist);
            vfx.spawnShotFX(curOrig, bEnd, d, papLvl);
            const bZHits = collectZombieHitsOnRay(curOrig, curDir, bDist);
            for (let j = 0; j < Math.min(maxTargets, bZHits.length); j++) {
              const bh = bZHits[j];
              const useBInsta = insta && !bh.isBoss;
              const bDmg = useBInsta ? 9999 : (bh.isBoss ? bossNormalDmg : normalDmg) * 0.92;
              triggerHitm(bh.head);
              gore.spawnBloodSpray(bh.pt, 6, bh.head);
              sendZombieDamage(bh.zid, bDmg, bh.head, "ricochet", null, useBInsta);
            }
            if (bwHits.length === 0 || !bwHits[0].face) break;
            curOrig = bEnd.clone();
            curNorm = bwHits[0].face.normal.clone();
          }
        }

        if (!hitZombie && wHits.length > 0 && p === 0) {
          vfx.spawnImpact(hitPt, false, d.special ? d.tr : "#ff8c00");
        }

        if (d.special === "firezone" && p === 0) {
          deployGadget("firezone", hitPt, d, papLvl);
        }

        if (d.splash > 0) {
          vfx.spawnExplosion(hitPt, d.splash * 0.62, papLvl > 0 ? PAP_TIERS[papLvl].accent : d.tr, d.special);
          if (p === 0) fx.explode(d.special === "vortex" ? "vortex" : "fire");
          const splashOrigin = d.special === "knockback" ? origin.clone().addScaledVector(dir, Math.min(wallDist, 6.5)) : hitPt;
          for (const [ozId, ozm] of zombieMeshes.entries()) {
            if (!ozm.visible) continue;
            const op = ozm.position.clone().add(new THREE.Vector3(0, 1.0, 0));
            const dist = op.distanceTo(splashOrigin);
            if (dist <= d.splash) {
              const ozBoss = Boolean(ozm.userData.isBoss);
              const factor = Math.max(0.40, 1 - dist / (d.splash + 1.5));
              const splashUseInsta = insta && !ozBoss;
              const spDmg = splashUseInsta ? 9999 : (ozBoss ? bossNormalDmg : normalDmg) * factor;
              triggerHitm(d.special === "vortex" || d.special === "knockback");
              gore.spawnBloodSpray(op, 5, false);
              const extraPos = d.special === "vortex" ? hitPt : (d.special === "knockback" ? pos : null);
              sendZombieDamage(ozId, spDmg, false, d.special, extraPos, splashUseInsta);
            }
          }
        }

        vfx.spawnShotFX(gunMuzzleStart, hitPt, d, papLvl);
      }

      const nbOnline = Object.keys(ctx.getPlayers()).length;
      if (nbOnline > 1 && firstEnd && (nowPerf - lastTracerNetAt >= 75 || d.rpm <= 600)) {
        lastTracerNetAt = nowPerf;
        const tid = `t_${ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        ctx.setData(`tracers/${tid}`, {
          id: tid, fromId: ctx.myId,
          wId: d.id,
          pap: papLvl,
          sp: d.splash || 0,
          spc: d.special || "",
          pel: Math.min(5, d.pel || 1),
          x1: Math.round(gunMuzzleStart.x * 10) / 10, y1: Math.round(gunMuzzleStart.y * 10) / 10, z1: Math.round(gunMuzzleStart.z * 10) / 10,
          x2: Math.round(firstEnd.x * 10) / 10, y2: Math.round(firstEnd.y * 10) / 10, z2: Math.round(firstEnd.z * 10) / 10,
          col: papLvl > 0 ? PAP_TIERS[papLvl].accent : (d.special ? d.tr : "#ff6a00"),
          rad: d.dmg >= 150 ? 0.062 : 0.042,
          ts: Date.now()
        });
      }
    }

    function performKnife() {
      const nowPerf = performance.now();
      if (!isLocked || myStatus !== "alive" || matchEnded || nowPerf - lastKnifeAt < 580) return;
      lastKnifeAt = nowPerf; knifeProg = 1.0; fx.knife();
      const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
      const insta = (latestState?.instaUntil || 0) > Date.now();
      for (const [zid, zm] of zombieMeshes.entries()) {
        if (!zm.visible) continue;
        const zc = zm.position.clone().add(new THREE.Vector3(0, 1.0, 0));
        const toZ = zc.clone().sub(camera.position);
        if (toZ.length() <= 3.3 && fwd.dot(toZ.normalize()) > 0.45) {
          const isBoss = Boolean(zm.userData.isBoss);
          const useInsta = insta && !isBoss;
          triggerHitm(true);
          vfx.spawnImpact(zc, true, 0xdc2626);
          gore.spawnBloodSpray(zc, 10, true);
          addPoints(15);
          sendZombieDamage(zid, useInsta ? 9999 : 130, true, "knife", null, useInsta);
          break;
        }
      }
    }

    // --- INTERACTIONS [E] ADAPTÉES AU RELIEF ---
    function distToBoxXZ(px, pz, col) {
      const cx = Math.max(col.minX, Math.min(col.maxX, px));
      const cz = Math.max(col.minZ, Math.min(col.maxZ, pz));
      return Math.hypot(px - cx, pz - cz);
    }

    function findNearestInteractable() {
      if (myStatus !== "alive") return null;
      const unlocked = latestState?.unlockedDoors || {};

      for (const [pid, rm] of remoteMeshes.entries()) {
        if (rm.visible && rm.userData.status === "down") {
          if (rm.position.distanceTo(pos) <= 3.2) {
            const info = latestState?.roster?.[pid];
            return { kind: "revive", pid, name: info?.name || "Allié" };
          }
        }
      }

      for (const [bid, obj] of barricadeObjects.entries()) {
        const planks = barricadeCounts[bid] ?? 5;
        if (planks >= 5) continue;
        const dist = Math.hypot(pos.x - obj.def.x, pos.z - obj.def.z);
        const by = obj.def.y ?? getTerrainY(obj.def.x, obj.def.z);
        if (dist <= 3.3 && Math.abs(pos.y - by) < 2.2) {
          return { kind: "barricade", id: bid, planks, def: obj.def };
        }
      }

      let bestDoor = null, bestDist = 2.8;
      for (const [did, obj] of doorObjects.entries()) {
        if (unlocked[did]) continue;
        const dist = distToBoxXZ(pos.x, pos.z, obj.col);
        const dy = obj.def.y ?? getTerrainY(obj.def.x, obj.def.z);
        if (dist < bestDist && Math.abs(pos.y - dy) < 2.8) { bestDist = dist; bestDoor = { kind: "door", def: obj.def }; }
      }
      if (bestDoor) return bestDoor;

      for (const st of stations) {
        const distXZ = Math.hypot(pos.x - st.x, pos.z - st.z);
        const distY = Math.abs(pos.y - (st.y ?? 0));
        if (distXZ < 3.3 && distY < 2.0) return { kind: "station", def: st };
      }
      return null;
    }

    function handleInteractTap() {
      const target = findNearestInteractable();
      if (!target || target.kind === "revive" || target.kind === "barricade") return;

      if (target.kind === "door") {
        const d = target.def;
        if (!spendPoints(d.cost)) return;
        seenOpenedDoors.add(d.id);
        fx.doorOpen();
        vfx.spawnSparkleBurst(new THREE.Vector3(d.x, (d.y ?? 0) + 1.0, d.z), 0xfacc15, 24);
        triggerCamShake(0.02, 260);
        ctx.setData(`unlockedDoors/${d.id}`, true);
        showToast(`🔓 ${d.name} débloqué !`, "#22c55e");
        return;
      }

      const st = target.def;
      const stPos = new THREE.Vector3(st.x, (st.y ?? 0) + 0.8, st.z);

      if (st.type === "box") {
        if (!spendPoints(st.cost)) return;
        const heldIds = new Set(weaponSlots.map((w) => w.id));
        const pool = WEAPONS.filter((w) => w.id !== "m1911" && !heldIds.has(w.id));
        const picked = pickWeightedBoxWeapon(pool, recentBoxIds);
        recentBoxIds.push(picked.id);
        if (recentBoxIds.length > 4) recentBoxIds.shift();

        const isWonder = picked.rarity === "miracle" || picked.rarity === "epic" || picked.cat === "Tactique";
        fx.mysteryBox(isWonder);
        vfx.spawnSparkleBurst(stPos, picked.tr || "#facc15", isWonder ? 28 : 16);
        if (isWonder) triggerScreenFlash("power", "rgba(250,204,21,0.42)");

        const newSlot = makeWeaponSlot(picked.id, 0);
        if (weaponSlots.length < 2) { weaponSlots.push(newSlot); activeSlot = 1; }
        else { weaponSlots[activeSlot] = newSlot; }
        reloadUntil = 0;
        updateWeaponUI();
        showToast(
          `${isWonder ? "🌟 TIRAGE FUN — " : "🎁 BOÎTE MYSTÈRE : "}${picked.name} (${picked.cat}) !`,
          picked.tr || "#facc15"
        );
      } else if (st.type === "perk") {
        if (perks[st.perk]) { showToast(`✅ Tu as déjà ${st.name} !`, "#94a3b8"); return; }
        if (st.perk === "revive" && Object.keys(latestState?.roster || {}).length === 1 && soloRevivesUsed >= 3) {
          showToast("❌ Limite de 3 Quick Revive en solo atteinte", "#ef4444"); return;
        }
        if (!spendPoints(st.cost)) return;
        fx.perkDrink(st.perk);
        vfx.spawnSparkleBurst(stPos, st.color, 22);
        triggerScreenFlash("power", st.color + "66");
        perks[st.perk] = true;
        if (st.perk === "jugg") { myMaxHp = 250; myHp = 250; }
        updateHpPerksUI();
        syncMyPose(true);
        showToast(`${st.icon} ${st.name} bu !`, st.color);
      } else if (st.type === "ammo") {
        if (!spendPoints(st.cost)) return;
        fx.ammoRefill();
        vfx.spawnSparkleBurst(stPos, "#f59e0b", 18);
        weaponSlots.forEach((sl) => { sl.ammo = sl.magMax; sl.reserve = sl.resMax; });
        updateWeaponUI();
        showToast("📦 Munitions rechargées au maximum !", "#facc15");
      } else if (st.type === "pap") {
        const s = curSlot();
        const curLvl = normalizePapLevel(s.pap);
        if (curLvl >= 3) {
          showToast(`✦ ${curDef().displayName} est déjà au niveau MAX (PaP III) !`, "#fb7185");
          return;
        }
        const nextLvl = curLvl + 1;
        const nextTier = PAP_TIERS[nextLvl];
        if (!spendPoints(nextTier.cost)) return;

        fx.packAPunch(nextLvl);
        vfx.spawnSparkleBurst(stPos, nextTier.accent, 26 + nextLvl * 8);
        triggerScreenFlash("power", `${nextTier.accent}77`);
        triggerCamShake(0.02 + nextLvl * 0.008, 350);

        weaponSlots[activeSlot] = makeWeaponSlot(s.id, nextLvl);
        reloadUntil = 0;
        updateWeaponUI();
        const nextStats = curDef();
        const extra = nextStats.transformNote ? ` — ${nextStats.transformNote}` : ` (💥 ${nextStats.burstDmg} dmg)`;
        showToast(`${nextTier.short} ${nextStats.displayName}${extra}`, nextTier.accent);
      }
    }

    // --- PHYSIQUE JOUEUR 3D SUR RELIEF CONTINU (MONTÉES & DESCENTES FLUIDES) ---
    function overlapsPlayerXZ(px, pz, py, box) {
      const h = isCrouching ? 1.25 : PLAYER_HEIGHT;
      if (!box.active) return false;
      if (py + h <= box.minY + 0.05) return false;
      if (py >= box.maxY - 0.02) return false;
      return (
        px + PLAYER_RADIUS > box.minX && px - PLAYER_RADIUS < box.maxX &&
        pz + PLAYER_RADIUS > box.minZ && pz - PLAYER_RADIUS < box.maxZ
      );
    }

    function findActiveLadder() {
      if (myStatus !== "alive") return null;
      for (const lad of ladders) {
        const dist = Math.hypot(pos.x - lad.x, pos.z - lad.z);
        if (dist <= 1.2 && pos.y >= lad.minY - 0.45 && pos.y <= lad.maxY + 0.2) return lad;
      }
      return null;
    }

    function movePlayer(dx, dz, dt, fwdInput, nowPerf) {
      const lad = findActiveLadder();
      if (lad && (fwdInput !== 0 || keys.Space)) {
        const climbDir = (fwdInput > 0 || keys.Space) ? 1 : -1;
        if (climbDir > 0 || pos.y > lad.minY + 0.15) {
          vy = 0; onGround = false;
          pos.y += climbDir * 5.5 * dt;
          pos.x += (lad.x + lad.faceX * 0.58 - pos.x) * Math.min(1, dt * 10);
          pos.z += (lad.z + lad.faceZ * 0.58 - pos.z) * Math.min(1, dt * 10);
          if (pos.y >= lad.maxY - 0.08 && climbDir > 0) {
            pos.x = lad.topX; pos.y = lad.maxY + 0.04; pos.z = lad.topZ; onGround = true; lastOnGroundAt = nowPerf;
          } else if (pos.y <= lad.minY) {
            pos.y = lad.minY; onGround = true; lastOnGroundAt = nowPerf;
          }
          return true;
        }
      }

      const wasOnGround = onGround;
      let nx = pos.x + dx;
      let stepUpY = pos.y;
      const gAfterX = getTerrainY(nx, pos.z);
      if (wasOnGround && gAfterX > stepUpY && gAfterX - stepUpY <= STEP_HEIGHT) stepUpY = gAfterX;

      for (const b of colliders) {
        if (overlapsPlayerXZ(nx, pos.z, stepUpY, b)) {
          if (b.maxY - stepUpY <= STEP_HEIGHT && (wasOnGround || b.isStep)) stepUpY = Math.max(stepUpY, b.maxY);
          else { nx = pos.x; break; }
        }
      }
      pos.x = Math.max(mapBounds.minX, Math.min(mapBounds.maxX, nx));

      let nz = pos.z + dz;
      const gAfterZ = getTerrainY(pos.x, nz);
      if (wasOnGround && gAfterZ > stepUpY && gAfterZ - stepUpY <= STEP_HEIGHT) stepUpY = gAfterZ;

      for (const b of colliders) {
        if (overlapsPlayerXZ(pos.x, nz, stepUpY, b)) {
          if (b.maxY - stepUpY <= STEP_HEIGHT && (wasOnGround || b.isStep)) stepUpY = Math.max(stepUpY, b.maxY);
          else { nz = pos.z; break; }
        }
      }
      pos.z = Math.max(mapBounds.minZ, Math.min(mapBounds.maxZ, nz));
      pos.y = stepUpY;

      const prevY = pos.y;
      const curH = isCrouching ? 1.25 : PLAYER_HEIGHT;
      const terrainY = getTerrainY(pos.x, pos.z);

      vy = Math.max(-28, vy - GRAVITY * dt);
      let ny = pos.y + vy * dt;
      onGround = false;

      // Support maximal sous nos pieds (terrain organique OU plateforme/escalier)
      let supportY = terrainY;
      for (const b of colliders) {
        if (!b.active) continue;
        const inXZ = pos.x + PLAYER_RADIUS > b.minX && pos.x - PLAYER_RADIUS < b.maxX &&
                     pos.z + PLAYER_RADIUS > b.minZ && pos.z - PLAYER_RADIUS < b.maxZ;
        if (!inXZ) continue;

        if (vy <= 0 && prevY >= b.maxY - 0.32 && ny <= b.maxY) {
          supportY = Math.max(supportY, b.maxY);
        } else if (vy > 0 && prevY + curH <= b.minY + 0.16 && ny + curH >= b.minY) {
          ny = b.minY - curH; vy = 0;
        }
      }

      if (ny <= supportY) {
        ny = supportY; vy = 0; onGround = true;
      } else if (wasOnGround && vy <= 0 && !keys.Space && (prevY - supportY) > 0 && (prevY - supportY) <= 0.42) {
        // Placage doux en descente sur les collines (zéro micro-rebond)
        ny = supportY; vy = 0; onGround = true;
      }

      pos.y = ny;

      // Garde-fou ultime adapté aux dénivelés négatifs (Gorge Arnette / Bassin Métro)
      if (pos.y < terrainY - 4.5 || Number.isNaN(pos.x) || Number.isNaN(pos.z)) {
        pos.set(fallbackSpawn.x, getTerrainY(fallbackSpawn.x, fallbackSpawn.z) + 0.2, fallbackSpawn.z);
        vy = 0;
      }

      if (onGround) lastOnGroundAt = nowPerf;
      return false;
    }

    function takeZombieHit(dmg) {
      const now = Date.now();
      if (myStatus !== "alive" || matchEnded || now < invulnUntil) return;
      lastHitAt = now;
      myHp = Math.max(0, myHp - dmg);
      flashHurt(); fx.hurt();
      triggerCamShake(0.024, 180);
      if (myHp <= 0) {
        myStatus = "down"; downAt = now; myDowns++; isAiming = false;
        syncMyStats();
        const solo = Object.keys(latestState?.roster || {}).length <= 1;
        showToast(solo && perks.revive
          ? "💙 QUICK REVIVE — Auto-réanimation en cours (4s) !"
          : "🆘 TU ES À TERRE ! Un allié peut te réanimer avec [E] !", solo && perks.revive ? "#38bdf8" : "#ef4444");
      }
      updateHpPerksUI();
      syncMyPose(true);
    }

    // --- NAVIGATION ZOMBIES SUR RELIEF ORGANIQUE ---
    function getOpenZones(unlockedDoors) {
      const open = new Set(["start"]);
      for (const [did, obj] of doorObjects.entries()) {
        if (unlockedDoors[did] && obj.def?.zone) open.add(obj.def.zone);
      }
      return open;
    }

    function pointHitsWallXZ(tx, tz, y, r = 0.40) {
      for (const b of colliders) {
        if (!b.active || b.playerOnly || b.isStep) continue;
        if (y >= b.maxY - 0.15 || y + 1.65 <= b.minY + 0.15) continue;
        if (tx + r > b.minX && tx - r < b.maxX && tz + r > b.minZ && tz - r < b.maxZ) return true;
      }
      return false;
    }

    function segmentHitsWallXZ(x1, z1, x2, z2, y) {
      const dist = Math.hypot(x2 - x1, z2 - z1);
      if (dist < 0.75) return false;
      const steps = Math.min(12, Math.max(3, Math.ceil(dist / 0.85)));
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const sx = x1 + (x2 - x1) * t;
        const sz = z1 + (z2 - z1) * t;
        const sy = Math.max(y, getTerrainY(sx, sz));
        if (pointHitsWallXZ(sx, sz, sy, 0.34)) return true;
      }
      return false;
    }

    function findNearestNavNode(x, y, z, openZones) {
      let best = null, bestScore = Infinity;
      for (const n of navNodes) {
        if (openZones && n.zone && !openZones.has(n.zone)) continue;
        const hDist = Math.hypot(n.x - x, n.z - z);
        const vDist = Math.abs(n.y - y);
        const blocked = (vDist < 1.5 && segmentHitsWallXZ(x, z, n.x, n.z, Math.min(y, n.y))) ? 14.0 : 0;
        const score = hDist + vDist * 5.8 + blocked;
        if (score < bestScore) { bestScore = score; best = n; }
      }
      return best || navNodes[0];
    }

    function getNextPathNode(startId, goalId, unlockedDoors) {
      if (startId === goalId) return navNodeById.get(goalId);
      const queue = [startId];
      const parent = new Map([[startId, null]]);
      while (queue.length > 0) {
        const curId = queue.shift();
        if (curId === goalId) break;
        const node = navNodeById.get(curId);
        if (!node) continue;
        for (const nbId of node.links) {
          if (parent.has(nbId)) continue;
          const reqDoor = node.edgeDoors?.[nbId];
          if (reqDoor && !unlockedDoors[reqDoor]) continue;
          parent.set(nbId, curId);
          queue.push(nbId);
        }
      }
      if (!parent.has(goalId)) return null;
      let step = goalId;
      while (parent.get(step) && parent.get(step) !== startId) step = parent.get(step);
      return navNodeById.get(step);
    }

    function pickActiveBarricadeDef(unlockedDoors) {
      const openZones = getOpenZones(unlockedDoors);
      const list = [];
      for (const obj of barricadeObjects.values()) {
        if (openZones.has(obj.def.zone)) list.push(obj.def);
      }
      return list[Math.floor(Math.random() * list.length)] || [...barricadeObjects.values()][0].def;
    }

    function hostTickZombies(nowPerf, dt) {
      if (!ctx.isHost() || matchEnded || !latestState) return;
      const nowDate = Date.now();
      const unlockedDoors = latestState.unlockedDoors || {};
      const openZones = getOpenZones(unlockedDoors);
      const pStates = latestState.playersState || {};
      const connected = ctx.getPlayers();
      const aliveTargets = Object.entries(latestState.roster || {})
        .filter(([pid]) => connected[pid] && (pid === ctx.myId ? myStatus === "alive" : pStates[pid]?.status === "alive"))
        .map(([pid]) => (pid === ctx.myId
          ? { id: pid, x: pos.x, y: pos.y, z: pos.z }
          : { id: pid, x: pStates[pid].x, y: pStates[pid].y ?? getTerrainY(pStates[pid].x, pStates[pid].z), z: pStates[pid].z }));

      const activePlayers = Object.entries(latestState.roster || {}).filter(([pid]) => connected[pid]);
      const anyAliveOrSoloReviving = activePlayers.some(([pid]) => {
        const stP = pid === ctx.myId ? myStatus : pStates[pid]?.status;
        if (stP === "alive") return true;
        if (activePlayers.length === 1 && stP === "down" && perks.revive) return true;
        return false;
      });
      if (activePlayers.length > 0 && !anyAliveOrSoloReviving) {
        triggerGameOver();
        return;
      }

      if (hostWaveKilled >= hostWaveTotal) {
        if (!hostNextWaveAt) {
          hostNextWaveAt = nowPerf + 4000;
          ctx.updateData("", { nextWaveAt: nowDate + 4000 });
          saveCurrentRecord(false);
        } else if (nowPerf >= hostNextWaveAt) {
          hostWave++;
          hostWaveSpawned = 0;
          hostWaveKilled = 0;
          hostSprintersThisWave = 0;
          hostSlowsThisWave = 0;
          hostBossesThisWave = 0;
          hostDropsThisWave = 0;
          hostWaveTotal = computeWaveTotal(hostWave, activePlayers.length, diffCfg);
          hostNextWaveAt = 0;
          hostZombies.clear();
          for (const zm of zombieMeshes.values()) scene.remove(zm);
          zombieMeshes.clear();
          ctx.updateData("", {
            wave: hostWave, waveTotal: hostWaveTotal, waveSpawned: 0, waveKilled: 0,
            nextWaveAt: 0, zombies: null, zHits: null, tracers: null
          });
          saveCurrentRecord(false);
        }
        return;
      }

      if (hostZombies.size < diffCfg.maxActive && hostWaveSpawned < hostWaveTotal && nowPerf >= hostNextSpawnAt) {
        const bossesNeeded = (hostWave % 5 === 0) ? diffCfg.bossCount(hostWave) : 0;
        const bossesLeft = bossesNeeded - hostBossesThisWave;
        const remainingSpawns = hostWaveTotal - hostWaveSpawned;
        const bossStride = bossesNeeded > 0 ? Math.max(2, Math.floor(hostWaveTotal / (bossesNeeded + 1))) : 999;

        const isBoss = bossesLeft > 0 && (
          remainingSpawns <= bossesLeft ||
          (hostWaveSpawned > 0 && hostWaveSpawned % bossStride === 0)
        );

        let kind = "normal";
        if (isBoss) {
          hostBossesThisWave++;
          fx.sprintScream();
          showToast(`👹 BOSS BLINDÉ EN APPROCHE (${hostBossesThisWave}/${bossesNeeded}) !`, "#ef4444");
        } else {
          const maxSprinters = diffCfg.maxSprinters(hostWave);
          const maxSlows = diffCfg.maxSlows(hostWave);
          const sprintersLeft = maxSprinters - hostSprintersThisWave;
          if (sprintersLeft > 0 && (Math.random() < 0.28 || remainingSpawns - bossesLeft <= sprintersLeft)) {
            kind = "sprinter";
            hostSprintersThisWave++;
            fx.sprintScream();
            showToast("⚡ UN ZOMBIE SPRINTEUR ARRIVE !", "#ff006e");
          } else if (hostSlowsThisWave < maxSlows && Math.random() < 0.18) {
            kind = "slow";
            hostSlowsThisWave++;
          }
        }

        const barDef = pickActiveBarricadeDef(unlockedDoors);
        const baseHp = computeZombieBaseHp(hostWave, diffCfg);
        const baseSpd = (3.35 + Math.min(3.6, (hostWave - 1) * 0.22)) * diffCfg.spdMult;

        let hp = baseHp;
        let speed = baseSpd * (0.92 + Math.random() * 0.16);
        if (isBoss) {
          const coopBossScale = 1 + Math.max(0, activePlayers.length - 1) * 0.40;
          hp = Math.round(baseHp * diffCfg.bossHpMult * coopBossScale);
          speed = Math.min(7.5, baseSpd * 1.10);
        } else if (kind === "sprinter") {
          hp = Math.round(baseHp * 0.78);
          speed = Math.min(9.2, baseSpd * 1.62);
        } else if (kind === "slow") {
          hp = Math.round(baseHp * 1.40);
          speed = Math.max(1.1, baseSpd * 0.38);
        }

        const spX = barDef.spawnPos.x + (Math.random() - 0.5) * 1.4;
        const spZ = barDef.spawnPos.z + (Math.random() - 0.5) * 1.4;
        const spY = getTerrainY(spX, spZ);
        const zid = `z_${hostWave}_${hostWaveSpawned}`;
        hostZombies.set(zid, {
          id: zid, variant: hostWaveSpawned % 2, kind, barId: barDef.id,
          phase: "approach", climbT: 0, ripAccum: 0,
          fromNodeId: barDef.entryNodeId, toNodeId: null,
          segStartX: barDef.innerPos.x, segStartY: barDef.innerPos.y ?? spY, segStartZ: barDef.innerPos.z, segLen: 1,
          x: spX, y: spY, z: spZ,
          yaw: 0, hp, maxHp: hp, speed, isBoss, slowUntil: 0, animState: "walk",
          lastCheckAt: nowPerf, lastCheckX: spX, lastCheckZ: spZ
        });
        hostWaveSpawned++;
        const rawDelay = Math.max(380, 1380 - hostWave * 55) * diffCfg.spawnDelayMult;
        hostNextSpawnAt = nowPerf + Math.max(250, rawDelay);
      }

      const activeMonkeys = [];
      for (const gd of activeGadgets.values()) {
        if (gd.kind === "monkey" && nowDate < gd.expAt) activeMonkeys.push(gd);
      }

      for (const z of hostZombies.values()) {
        const spd = z.speed * (nowDate < (z.slowUntil || 0) ? (z.isBoss ? 0.65 : 0.32) : 1.0);
        const barObj = barricadeObjects.get(z.barId);
        const barDef = barObj?.def;

        if (z.phase === "approach" && barDef) {
          const dx = barDef.outerPos.x - z.x;
          const dz = barDef.outerPos.z - z.z;
          const dist = Math.hypot(dx, dz);
          z.yaw = Math.atan2(-dx, -dz);
          z.animState = "walk";
          if (dist <= 0.3) {
            z.x = barDef.outerPos.x; z.z = barDef.outerPos.z;
            z.phase = "rip"; z.ripAccum = 0;
          } else {
            z.x += (dx / dist) * Math.min(dist, spd * dt);
            z.z += (dz / dist) * Math.min(dist, spd * dt);
          }
          z.y = getTerrainY(z.x, z.z);
          continue;
        }

        if (z.phase === "rip" && barDef) {
          const planks = barricadeCounts[z.barId] ?? 5;
          z.yaw = Math.atan2(-(barDef.x - z.x), -(barDef.z - z.z));
          z.y = getTerrainY(z.x, z.z);
          if (planks <= 0) { z.phase = "climb"; z.climbT = 0; z.animState = "climb"; }
          else {
            z.animState = "rip";
            z.ripAccum += dt * diffCfg.ripMult * (nowDate < (z.slowUntil || 0) ? 0.35 : 1.0);
            const ripTime = z.isBoss ? 0.55 : (z.kind === "sprinter" ? 0.80 : (z.kind === "slow" ? 2.1 : 1.30));
            if (z.ripAccum >= ripTime) {
              z.ripAccum = 0;
              const nextP = Math.max(0, planks - 1);
              barricadeCounts[z.barId] = nextP;
              barObj.setPlanks(nextP);
              ctx.setData(`barricades/${z.barId}`, nextP);
              fx.woodBreak();
            }
          }
          continue;
        }

        if (z.phase === "climb" && barDef) {
          z.climbT = Math.min(1, z.climbT + dt * (z.kind === "sprinter" ? 1.55 : (z.kind === "slow" ? 0.65 : 1.15)));
          z.animState = "climb";
          z.x = barDef.outerPos.x + (barDef.innerPos.x - barDef.outerPos.x) * z.climbT;
          z.z = barDef.outerPos.z + (barDef.innerPos.z - barDef.outerPos.z) * z.climbT;
          const yOut = barDef.outerPos.y ?? getTerrainY(barDef.outerPos.x, barDef.outerPos.z);
          const yIn = barDef.innerPos.y ?? getTerrainY(barDef.innerPos.x, barDef.innerPos.z);
          z.y = yOut + (yIn - yOut) * z.climbT + Math.sin(z.climbT * Math.PI) * 0.95;
          z.yaw = Math.atan2(-(barDef.innerPos.x - barDef.outerPos.x), -(barDef.innerPos.z - barDef.outerPos.z));
          if (z.climbT >= 1) {
            z.y = getTerrainY(z.x, z.z);
            z.phase = "walk"; z.animState = "walk";
            z.fromNodeId = barDef.entryNodeId; z.toNodeId = null;
            z.lastCheckAt = nowPerf; z.lastCheckX = z.x; z.lastCheckZ = z.z;
          }
          continue;
        }

        let bestT = null, bestD = Infinity;
        if (!z.isBoss && activeMonkeys.length > 0) {
          for (const mk of activeMonkeys) {
            const pullRange = (mk.pap || 0) >= 3 ? 28 : 20;
            const d = Math.hypot(mk.x - z.x, mk.z - z.z);
            if (d <= pullRange && d < bestD) { bestD = d; bestT = { x: mk.x, y: mk.y ?? getTerrainY(mk.x, mk.z), z: mk.z }; }
          }
        }
        if (!bestT) {
          if (aliveTargets.length === 0) continue;
          bestT = aliveTargets[0]; bestD = Infinity;
          for (const t of aliveTargets) {
            const d = Math.hypot(t.x - z.x, t.z - z.z) + Math.abs(t.y - z.y) * 1.8;
            if (d < bestD) { bestD = d; bestT = t; }
          }
        }

        const curNode = (z.fromNodeId && navNodeById.has(z.fromNodeId))
          ? navNodeById.get(z.fromNodeId)
          : findNearestNavNode(z.x, z.y, z.z, openZones);
        const tgtNode = findNearestNavNode(bestT.x, bestT.y, bestT.z, openZones);

        if (z.toNodeId) {
          const toN = navNodeById.get(z.toNodeId);
          if (!toN) { z.toNodeId = null; continue; }
          const isLadderEdge = Boolean(curNode?.edgeClimb?.[toN.id]);

          if (isLadderEdge) {
            const hDist = Math.hypot(toN.x - z.x, toN.z - z.z);
            if (hDist > 0.15) {
              const s = Math.min(hDist, spd * dt);
              z.x += ((toN.x - z.x) / hDist) * s; z.z += ((toN.z - z.z) / hDist) * s;
              z.yaw = Math.atan2(-(toN.x - z.x), -(toN.z - z.z)); z.animState = "walk";
            } else {
              z.x = toN.x; z.z = toN.z;
              const dy = toN.y - z.y;
              z.animState = "climb";
              if (Math.abs(dy) <= 0.12) { z.y = toN.y; z.fromNodeId = toN.id; z.toNodeId = null; z.animState = "walk"; }
              else z.y += Math.sign(dy) * Math.min(Math.abs(dy), Math.max(2.6, spd * 0.85) * dt);
            }
          } else {
            const dx = toN.x - z.x, dz = toN.z - z.z;
            const distXZ = Math.hypot(dx, dz);
            if (distXZ <= 0.30) {
              z.x = toN.x; z.z = toN.z;
              z.y = toN.onTerrain ? getTerrainY(toN.x, toN.z) : toN.y;
              z.fromNodeId = toN.id; z.toNodeId = null; z.animState = "walk";
            } else {
              const step = Math.min(distXZ, spd * dt);
              z.x += (dx / distXZ) * step; z.z += (dz / distXZ) * step;
              z.yaw = Math.atan2(-dx, -dz); z.animState = "walk";
              if (curNode?.onTerrain && toN.onTerrain) {
                z.y = getTerrainY(z.x, z.z);
              } else {
                const remFrac = Math.max(0, Math.min(1, 1 - (distXZ - step) / Math.max(0.1, z.segLen)));
                const interpY = z.segStartY + (toN.y - z.segStartY) * remFrac;
                z.y = Math.max(interpY, getTerrainY(z.x, z.z));
              }
            }
          }
          continue;
        }

        const bothOnTerrain = Boolean(curNode?.onTerrain && tgtNode?.onTerrain && Math.abs(bestT.y - getTerrainY(bestT.x, bestT.z)) < 0.85);
        const onSameSlope = Boolean(curNode?.isStair && tgtNode && curNode.id === tgtNode.id && Math.abs(bestT.y - z.y) < 1.5);
        const sameZoneDirect = curNode && tgtNode && curNode.zone === tgtNode.zone &&
          ((bothOnTerrain && Math.hypot(bestT.x - z.x, bestT.z - z.z) < 12.0) ||
           (!bothOnTerrain && Math.abs(bestT.y - z.y) < 0.85 && (curNode.id === tgtNode.id || (Math.hypot(bestT.x - z.x, bestT.z - z.z) < 8.5 && Math.abs(curNode.y - tgtNode.y) < 0.35)))) &&
          !segmentHitsWallXZ(z.x, z.z, bestT.x, bestT.z, z.y);

        if (sameZoneDirect || onSameSlope) {
          const dx = bestT.x - z.x, dz = bestT.z - z.z;
          const distXZ = Math.hypot(dx, dz) || 0.001;
          z.yaw = Math.atan2(-dx, -dz); z.animState = "walk";

          const step = Math.min(distXZ, spd * dt);
          const vx = (dx / distXZ) * step, vz = (dz / distXZ) * step;
          let movedDirect = false;
          if (!pointHitsWallXZ(z.x + vx, z.z, z.y)) { z.x += vx; movedDirect = true; }
          if (!pointHitsWallXZ(z.x, z.z + vz, z.y)) { z.z += vz; movedDirect = true; }
          if (!movedDirect) {
            const side = (z.variant % 2 === 0 ? 1 : -1);
            const tx = (-vz) * side, tz = (vx) * side;
            if (!pointHitsWallXZ(z.x + tx, z.z + tz, z.y)) { z.x += tx; z.z += tz; }
            else if (!pointHitsWallXZ(z.x - tx, z.z - tz, z.y)) { z.x -= tx; z.z -= tz; }
          }
          z.x = Math.max(mapBounds.minX, Math.min(mapBounds.maxX, z.x));
          z.z = Math.max(mapBounds.minZ, Math.min(mapBounds.maxZ, z.z));

          if (bothOnTerrain) {
            z.y = getTerrainY(z.x, z.z);
          } else if (onSameSlope) {
            const dy = bestT.y - z.y;
            z.y = Math.max(getTerrainY(z.x, z.z), z.y + Math.sign(dy) * Math.min(Math.abs(dy), spd * 0.7 * dt));
          } else {
            z.y = Math.max(curNode.y, getTerrainY(z.x, z.z));
          }

          const freshNode = findNearestNavNode(z.x, z.y, z.z, openZones);
          if (freshNode && Math.abs(freshNode.y - z.y) < 1.1) z.fromNodeId = freshNode.id;
        } else if (curNode && tgtNode) {
          const nextN = getNextPathNode(curNode.id, tgtNode.id, unlockedDoors);
          if (nextN && nextN.id !== curNode.id) {
            const distToCur = Math.hypot(curNode.x - z.x, curNode.z - z.z);
            const needsAlign = (Boolean(curNode.edgeClimb?.[nextN.id]) || (!curNode.onTerrain && Math.abs(nextN.y - curNode.y) > 0.25) || segmentHitsWallXZ(z.x, z.z, nextN.x, nextN.z, z.y)) && distToCur > 0.7;
            const chosen = needsAlign ? curNode : nextN;
            z.toNodeId = chosen.id; z.segStartX = z.x; z.segStartY = z.y; z.segStartZ = z.z;
            z.segLen = Math.max(0.2, Math.hypot(chosen.x - z.x, chosen.z - z.z));
          } else {
            const distToCur = Math.hypot(curNode.x - z.x, curNode.z - z.z);
            if (distToCur > 0.65) {
              z.toNodeId = curNode.id; z.segStartX = z.x; z.segStartY = z.y; z.segStartZ = z.z; z.segLen = distToCur;
            } else {
              const dx = bestT.x - z.x, dz = bestT.z - z.z, d = Math.hypot(dx, dz) || 1;
              const side = (z.variant % 2 === 0 ? 1 : -1);
              const vx = ((dx / d) * 0.45 - (dz / d) * side * 0.85) * spd * dt;
              const vz = ((dz / d) * 0.45 + (dx / d) * side * 0.85) * spd * dt;
              if (!pointHitsWallXZ(z.x + vx, z.z, z.y)) z.x += vx;
              if (!pointHitsWallXZ(z.x, z.z + vz, z.y)) z.z += vz;
              if (curNode.onTerrain) z.y = getTerrainY(z.x, z.z);
              z.yaw = Math.atan2(-vx, -vz);
            }
          }
        }

        if (nowPerf - z.lastCheckAt > 2400) {
          const moved = Math.hypot(z.x - z.lastCheckX, z.z - z.lastCheckZ);
          z.lastCheckAt = nowPerf; z.lastCheckX = z.x; z.lastCheckZ = z.z;
          if (moved < 0.30 && bestD > 2.0 && curNode) {
            const rescue = (tgtNode && getNextPathNode(curNode.id, tgtNode.id, unlockedDoors)) || curNode;
            z.x = rescue.x; z.z = rescue.z;
            z.y = rescue.onTerrain ? getTerrainY(rescue.x, rescue.z) : rescue.y;
            z.fromNodeId = rescue.id; z.toNodeId = null;
          }
        }
      }

      for (const [zid, zm] of zombieMeshes.entries()) {
        if (!hostZombies.has(zid)) { scene.remove(zm); zombieMeshes.delete(zid); }
      }
      for (const [zid, z] of hostZombies.entries()) {
        let zm = zombieMeshes.get(zid);
        if (!zm) {
          zm = createStyledZombieMesh({
            isBoss: z.isBoss, mapId: mapCfg.zombieTheme || "bunker", variant: z.variant, kind: z.kind
          });
          zm.position.set(z.x, z.y, z.z);
          scene.add(zm); zombieMeshes.set(zid, zm);
        }
        zm.visible = true;
        zm.userData.targetPos.set(z.x, z.y, z.z);
        zm.userData.targetYaw = z.yaw;
        zm.userData.state = z.animState;
        zm.userData.frozen = nowDate < (z.slowUntil || 0);
        if (z.isBoss) { zm.userData.hp = Math.max(0, z.hp); zm.userData.maxHp = z.maxHp; }
      }

      if (nowPerf - lastHostSimSync >= 140) {
        lastHostSimSync = nowPerf;
        const zOut = {};
        for (const [id, z] of hostZombies.entries()) {
          const entry = {
            id, v: z.variant, k: z.kind === "sprinter" ? "s" : (z.kind === "slow" ? "l" : "n"),
            x: Math.round(z.x * 10) / 10, y: Math.round(z.y * 10) / 10, z: Math.round(z.z * 10) / 10,
            yaw: Math.round(z.yaw * 100) / 100, st: z.animState,
            b: z.isBoss ? 1 : 0, f: nowDate < (z.slowUntil || 0) ? 1 : 0
          };
          if (z.isBoss) { entry.hp = Math.max(0, Math.round(z.hp)); entry.mhp = Math.round(z.maxHp); }
          zOut[id] = entry;
        }
        const patch = { zombies: zOut, waveSpawned: hostWaveSpawned, waveKilled: hostWaveKilled };

        if (nowPerf - lastGcAt > 2200) {
          lastGcAt = nowPerf;
          Object.entries(latestState?.tracers || {}).forEach(([tid, t]) => {
            if (nowDate - (t?.ts || 0) > 1800) patch[`tracers/${tid}`] = null;
          });
          Object.entries(latestState?.revives || {}).forEach(([rid, r]) => {
            if (nowDate - (r?.ts || 0) > 9000) patch[`revives/${rid}`] = null;
          });
          Object.entries(latestState?.heals || {}).forEach(([hid, h]) => {
            if (nowDate - (h?.ts || 0) > 6000) patch[`heals/${hid}`] = null;
          });
        }
        ctx.updateData("", patch);
      }
    }

    async function triggerGameOver() {
      if (matchEnded) return;
      await ctx.updateData("", { phase: "ended" });
      saveCurrentRecord(true);
    }

    // --- SYNCHRO FIREBASE ---
    function handleStateUpdate(st) {
      if (!st) return;

      rematchAt = st.rematchAt || 0;
      rematchMapId = st.rematchMapId || mapCfg.id;
      rematchDiffId = st.rematchDiffId || diffCfg.id;
      if (!rematchAt) { rematchCdEl.classList.add("hidden"); lastCdShown = null; }

      const waveChanged = Boolean(st.wave && st.wave !== lastSeenWave);
      if (waveChanged) {
        lastSeenWave = st.wave;
        repairPtsThisWave = 0;
        fx.wave();
        const isBossWave = st.wave % 5 === 0;
        const nbBoss = isBossWave ? diffCfg.bossCount(st.wave) : 0;
        showToast(
          isBossWave
            ? `👹 MANCHE ${st.wave} — ALERTE ${nbBoss > 1 ? nbBoss + " BOSS BLINDÉS" : "BOSS BLINDÉ"} !`
            : `🧟 MANCHE ${st.wave} • Record sauvegardé`,
          isBossWave ? "#ef4444" : "#facc15"
        );
        if (amInRoster && myStatus === "dead") {
          myStatus = "alive"; myHp = 100; myMaxHp = 100;
          perks = { revive: false, jugg: false, double: false, speed: false, stamina: false };
          weaponSlots = [makeWeaponSlot("m1911", 0)]; activeSlot = 0;
          const sp = playerSpawns?.[0] || fallbackSpawn;
          pos.set(sp.x, getTerrainY(sp.x, sp.z), sp.z); myPoints = Math.max(myPoints, diffCfg.startPoints);
          updateWeaponUI(); updateHpPerksUI(); syncMyPose(true); syncMyStats();
        }
      }

      if (st.maxAmmoPulse && st.maxAmmoPulse > lastMaxAmmoPulse) {
        lastMaxAmmoPulse = st.maxAmmoPulse;
        weaponSlots.forEach((sl) => { sl.ammo = sl.magMax; sl.reserve = sl.resMax; });
        updateWeaponUI();
        fx.powerup("maxammo");
        triggerScreenFlash("power", "rgba(250,204,21,0.48)");
        showToast("📦 MUNITIONS MAX !", "#facc15");
      }

      if (st.nukePulse && st.nukePulse > lastNukePulse) {
        lastNukePulse = st.nukePulse;
        fx.powerup("nuke");
        triggerScreenFlash("nuke");
        triggerCamShake(0.065, 900);
        const np = st.nukePos ? new THREE.Vector3(st.nukePos.x, st.nukePos.y ?? getTerrainY(st.nukePos.x, st.nukePos.z), st.nukePos.z) : pos.clone();
        vfx.spawnNukeShockwave(np);
        const hasBoss = [...zombieMeshes.values()].some((zm) => zm.visible && zm.userData.isBoss);
        showToast(hasBoss ? "☢️ KABOOOOOM ! +400 PTS (Les Boss résistent !)" : "☢️ KABOOOOOM ! +400 PTS !", "#4ade80");
        addPoints(400);
      }

      const buffSec = Math.round(diffCfg.buffDurationMs / 1000);
      if (st.instaUntil && st.instaUntil > lastInstaUntil + 1000) {
        lastInstaUntil = st.instaUntil;
        fx.powerup("insta");
        triggerScreenFlash("power", "rgba(239,68,68,0.5)");
        showToast(`💀 MORT INSTANTANÉE (${buffSec}s — hors Boss) !`, "#ef4444");
      }
      if (st.doubleUntil && st.doubleUntil > lastDoubleUntil + 1000) {
        lastDoubleUntil = st.doubleUntil;
        fx.powerup("double");
        triggerScreenFlash("power", "rgba(56,189,248,0.48)");
        showToast(`✨ DOUBLE POINTS (${buffSec}s) !`, "#38bdf8");
      }

      const unlocked = st.unlockedDoors || {};
      for (const [did, obj] of doorObjects.entries()) {
        const isOpen = Boolean(unlocked[did]);
        if (isOpen && !seenOpenedDoors.has(did)) {
          seenOpenedDoors.add(did);
          fx.doorOpen();
          vfx.spawnSparkleBurst(new THREE.Vector3(obj.def.x, (obj.def.y ?? 0) + 1.0, obj.def.z), 0xfacc15, 22);
          showToast(`🔓 ${obj.def.name} ouvert !`, "#22c55e");
        }
        obj.mesh.visible = !isOpen;
        obj.col.active = !isOpen;
      }

      const bars = st.barricades || {};
      for (const [bid, obj] of barricadeObjects.entries()) {
        const count = typeof bars[bid] === "number" ? bars[bid] : 5;
        barricadeCounts[bid] = count;
        obj.setPlanks(count);
      }

      syncGadgetVisuals(st.gadgets);

      const pStates = st.playersState || {};
      const connected = ctx.getPlayers();
      Object.entries(st.roster || {}).forEach(([pid, info]) => {
        if (pid === ctx.myId) return;
        const ps = pStates[pid];
        const show = Boolean(connected[pid] && ps && ps.status !== "dead");
        if (!show) { if (remoteMeshes.has(pid)) remoteMeshes.get(pid).visible = false; return; }
        let rm = remoteMeshes.get(pid);
        const py = ps.y ?? getTerrainY(ps.x, ps.z);
        if (!rm) {
          rm = createRemotePlayerMesh(info);
          rm.position.set(ps.x, py, ps.z);
          scene.add(rm); remoteMeshes.set(pid, rm);
        }
        rm.visible = true;
        rm.userData.targetPos.set(ps.x, py + (ps.status === "down" ? -0.65 : 0), ps.z);
        rm.userData.targetYaw = ps.yaw || 0;
        rm.userData.status = ps.status;
        rm.userData.helpTag.visible = ps.status === "down";
      });

      Object.values(st.revives || {}).forEach((rv) => {
        if (seenRevives.has(rv.id)) return;
        seenRevives.add(rv.id);
        if (rv.toId === ctx.myId && myStatus === "down" && Date.now() - (rv.ts || 0) < 8000) {
          myStatus = "alive"; myHp = myMaxHp; invulnUntil = Date.now() + 2500;
          updateHpPerksUI(); syncMyPose(true);
          fx.perkDrink("revive");
          showToast(`💙 Réanimé par ${rv.fromName} !`, "#38bdf8");
        }
      });

      Object.values(st.heals || {}).forEach((hl) => {
        if (seenHeals.has(hl.id)) return;
        seenHeals.add(hl.id);
        if (hl.toId === ctx.myId && Date.now() - (hl.ts || 0) < 5000) {
          if (myStatus === "alive") {
            myHp = Math.min(myMaxHp, myHp + (hl.amount || 35));
            updateHpPerksUI(); syncMyPose(true);
            fx.healPulse();
            triggerScreenFlash("power", "rgba(52,211,153,0.45)");
            showToast(`💚 Soigné par ${hl.fromName} (+${hl.amount || 35} HP) !`, "#34d399");
          } else if (myStatus === "down" && hl.revive) {
            myStatus = "alive"; myHp = myMaxHp; invulnUntil = Date.now() + 2500;
            updateHpPerksUI(); syncMyPose(true);
            fx.healPulse();
            showToast(`💚 Réanimé à distance par ${hl.fromName} (Panacée) !`, "#34d399");
          }
        }
      });

      if (!ctx.isHost()) {
        const zMap = st.zombies || {};
        const zIds = new Set(Object.keys(zMap));
        for (const [zid, zm] of zombieMeshes.entries()) {
          if (!zIds.has(zid)) {
            if (!waveChanged && st.phase === "playing") {
              triggerDoomZombieDeathAt(zm.position.clone(), Boolean(zm.userData.isBoss), false);
            }
            scene.remove(zm); zombieMeshes.delete(zid);
          }
        }
        for (const [zid, z] of Object.entries(zMap)) {
          let zm = zombieMeshes.get(zid);
          const kind = z.k === "s" ? "sprinter" : (z.k === "l" ? "slow" : "normal");
          const isB = Boolean(z.b || z.isBoss);
          const zy = z.y ?? getTerrainY(z.x, z.z);
          if (!zm) {
            zm = createStyledZombieMesh({
              isBoss: isB, mapId: mapCfg.zombieTheme || "bunker", variant: z.v || 0, kind
            });
            zm.position.set(z.x, zy, z.z);
            scene.add(zm); zombieMeshes.set(zid, zm);
          }
          zm.visible = true;
          zm.userData.targetPos.set(z.x, zy, z.z);
          zm.userData.targetYaw = z.yaw || 0;
          zm.userData.state = z.st || "walk";
          zm.userData.frozen = Boolean(z.f || z.frozen);
          if (isB) { zm.userData.hp = z.hp ?? zm.userData.hp ?? 1; zm.userData.maxHp = z.mhp ?? zm.userData.maxHp ?? 1; }
        }
      }

      if (ctx.isHost() && st.phase === "playing" && st.zHits) {
        const cleanupHits = {};
        let hasCleanup = false;
        Object.entries(st.zHits).forEach(([hk, h]) => {
          if (!h) return;
          cleanupHits[`zHits/${hk}`] = null;
          hasCleanup = true;
          if (seenZHits.has(h.id)) return;
          seenZHits.add(h.id);
          applyZombieDamageOnHost(h.zId, h.fromId, h.dmg, h.headshot, h.special, h.px, h.pz, Boolean(h.insta));
        });
        if (hasCleanup) ctx.updateData("", cleanupHits);
      } else if (!ctx.isHost() && st.stats?.[ctx.myId]) {
        const remoteSt = st.stats[ctx.myId];
        if ((remoteSt.kills || 0) > myKills) {
          const diffPts = (remoteSt.points || 0) - myPoints;
          if (diffPts > 0) myPoints = remoteSt.points;
          myKills = remoteSt.kills;
        }
      }

      const dropsData = st.drops || {};
      const dIds = new Set(Object.keys(dropsData));
      for (const [did, dm] of dropMeshes.entries()) {
        if (!dIds.has(did)) { scene.remove(dm); dropMeshes.delete(did); }
      }
      for (const [did, d] of Object.entries(dropsData)) {
        if (Date.now() > (d.exp || 0)) continue;
        if (!dropMeshes.has(did)) {
          const meta = DROP_META[d.type] || DROP_META.maxammo;
          const dy = typeof d.y === "number" ? d.y : getTerrainY(d.x, d.z);
          const g = new THREE.Group();
          g.position.set(d.x, dy + 0.85, d.z);
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: meta.hex }));
          const sp = createLabelSprite(meta.label, meta.color);
          sp.position.y = 1.0;
          g.add(orb, sp);
          g.userData = { drop: d, orb };
          scene.add(g); dropMeshes.set(did, g);
        }
      }

      Object.values(st.tracers || {}).forEach((t) => {
        if (seenTracers.has(t.id) || t.fromId === ctx.myId) return;
        seenTracers.add(t.id);
        if (Date.now() - (t.ts || 0) < 1800) {
          const startPt = new THREE.Vector3(t.x1, t.y1, t.z1);
          const endPt = new THREE.Vector3(t.x2, t.y2, t.z2);
          const papLvl = normalizePapLevel(t.pap);
          const wDef = t.wId ? getWeaponStats(t.wId, papLvl) : null;

          vfx.spawnRemoteShotFX(startPt, endPt, wDef, papLvl);
          if ((t.pel || 1) > 1) {
            for (let k = 1; k < Math.min(5, t.pel); k++) {
              const jitterEnd = endPt.clone().add(new THREE.Vector3(
                (Math.random() - 0.5) * 1.3, (Math.random() - 0.5) * 1.0, (Math.random() - 0.5) * 1.3
              ));
              vfx.spawnRemoteTracer(startPt, jitterEnd, t.col, 0.032);
            }
          }

          gore.spawnRemoteMuzzleFlash(startPt, t.col, (t.rad || 0.04) * 34);

          if (t.sp && t.sp > 0 && t.spc !== "decoy" && t.spc !== "mine" && t.spc !== "turret" && t.spc !== "orbital") {
            vfx.spawnExplosion(endPt, t.sp * 0.58, t.col, t.spc || null);
            const expSp = computeSpatialParams(endPt);
            chaosAudio.playRemoteExplosion(expSp.dist, expSp.pan, t.spc === "vortex");
          } else {
            vfx.spawnImpact(endPt, false, t.col);
          }

          const shooterSp = computeSpatialParams(startPt);
          chaosAudio.playRemoteShot(shooterSp.dist, shooterSp.pan, wDef, papLvl);

          const rm = remoteMeshes.get(t.fromId);
          if (rm) rm.userData.shootKick = 1.0;
        }
      });

      const remZ = Math.max(0, (st.waveTotal || 0) - (ctx.isHost() ? hostWaveKilled : (st.waveKilled || 0)));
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
          <span class="zm-diff-tag" style="--dc:${diffCfg.color};">${diffCfg.icon} ${diffCfg.label}</span>
        </div>
        <div style="font-size:0.74rem;color:#cbd5e1;font-weight:700;display:flex;justify-content:space-between;">
          <span>${mapCfg.icon} ${ctx.esc(mapCfg.name)}</span>
          <span>🧟 ${remZ} restants</span>
        </div>
        ${rows}
      `;

      const isHost = ctx.isHost();
      const cdActive = rematchAt > 0;
      tbRematch.classList.toggle("hidden", !isHost);
      tbSetup.classList.toggle("hidden", !isHost);
      tbRematch.disabled = cdActive;
      ovRematch.disabled = cdActive;

      if (st.phase === "ended" && !matchEnded) {
        matchEnded = true;
        isAiming = false; isLeftDown = false;
        if (document.pointerLockElement) { try { document.exitPointerLock(); } catch {} }
        ovTitle.textContent = `💀 GAME OVER — MANCHE ${st.wave || 1}`;
        ovSub.innerHTML = `Score enregistré dans le classement <strong>${diffCfg.icon} ${diffCfg.label}</strong> & le <strong>🏆 Grand Tableau</strong> !`;
        ovRecap.innerHTML = rosterArr.map((p) => {
          const stP = st.stats?.[p.id] || {};
          return `<div style="display:flex;justify-content:space-between;padding:3px 0;">
            <strong>${ctx.esc(p.name)}</strong>
            <span>🧟 ${stP.kills || 0} kills • 💙 ${stP.revives || 0} revives • 💰 ${stP.points || 0} pts</span>
          </div>`;
        }).join("");
        ovRecap.classList.remove("hidden");
        ovArsenal.classList.add("hidden");
        ovBox.classList.remove("wide");
        sensRow.style.display = "none";
        playBtn.classList.add("hidden");
        ovRematch.classList.toggle("hidden", !isHost);
        ovSetup.classList.toggle("hidden", !isHost);
        overlay.classList.remove("hidden");
      }
    }

    function toggleInGameArsenal(forceShow = null) {
      const wantShow = forceShow !== null ? forceShow : ovArsenal.classList.contains("hidden");
      if (wantShow && document.pointerLockElement) {
        try { document.exitPointerLock(); } catch {}
      }
      overlay.classList.remove("hidden");
      ovArsenal.classList.toggle("hidden", !wantShow);
      ovBox.classList.toggle("wide", wantShow);
      if (wantShow) {
        renderArsenalPanel(ovArsenal, {
          initialWeaponId: curSlot().id,
          initialPap: curSlot().pap,
          onClose: () => toggleInGameArsenal(false)
        });
      }
    }

    // --- ÉVÉNEMENTS ---
    function requestLock() {
      if (matchEnded) return;
      ovArsenal.classList.add("hidden");
      ovBox.classList.remove("wide");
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
    const onBeforeUnload = () => { saveCurrentRecord(true); };

    const triggerCountdownRematch = () => {
      if (!ctx.isHost() || rematchAt > 0) return;
      saveCurrentRecord(true);
      ctx.updateData("", {
        rematchAt: serverNow() + 3100,
        rematchMapId: mapCfg.id,
        rematchDiffId: diffCfg.id
      });
    };
    const goSetup = () => {
      if (!ctx.isHost()) return;
      saveCurrentRecord(true);
      ctx.updateData("", { phase: "setup", rematchAt: 0 });
    };

    playBtn.addEventListener("click", requestLock);
    ovArsenalBtn.addEventListener("click", () => toggleInGameArsenal());
    tbArsenal.addEventListener("click", () => toggleInGameArsenal(true));
    renderer.domElement.addEventListener("click", () => { if (!isLocked && !matchEnded) requestLock(); });
    sensSlider.addEventListener("input", () => {
      sensitivity = parseFloat(sensSlider.value) || 1.3;
      localStorage.setItem("dplus_fps_sens", String(sensitivity));
    });
    root.querySelector("#zm-fullscreen")?.addEventListener("click", toggleFullscreen);
    ovRematch.addEventListener("click", triggerCountdownRematch);
    tbRematch.addEventListener("click", triggerCountdownRematch);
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
    window.addEventListener("beforeunload", onBeforeUnload);

    // --- BOUCLE 60 FPS ---
    let rafId = null, prevT = performance.now();
    let lastZombieBiteAt = 0;

    function animate(now) {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevT) / 1000);
      prevT = now;
      const nowDate = Date.now();

      animatedProps.forEach((fn) => fn(dt));

      for (const [gid, gm] of gadgetMeshes.entries()) {
        const gd = activeGadgets.get(gid);
        if (!gd) continue;
        if (gd.kind === "monkey" && gm.userData?.animPart) {
          gm.userData.animPart.rotation.y += dt * 14;
          gm.rotation.y += dt * 2.5;
        } else if (gd.kind === "mine" && gm.userData?.animPart) {
          gm.userData.animPart.visible = Math.sin(now * 0.015) > 0;
        } else if (gd.kind === "firezone" && Math.random() < dt * 7) {
          vfx.spawnFirePoolTick(new THREE.Vector3(gd.x, gd.y ?? getTerrainY(gd.x, gd.z), gd.z), (gd.splash || 4.8) * 0.75, gd.pap || 0);
        }
      }

      if (rematchAt > 0) {
        const remMs = rematchAt - serverNow();
        const sec = Math.max(0, Math.ceil(remMs / 1000));
        rematchCdEl.classList.remove("hidden");
        const lbl = sec > 0 ? String(sec) : "GO!";
        if (lastCdShown !== lbl) {
          lastCdShown = lbl;
          rematchCdNum.textContent = lbl;
          rematchCdNum.style.animation = "none";
          void rematchCdNum.offsetWidth;
          rematchCdNum.style.animation = "";
          fx.countdownBeep(sec === 0);
        }
        if (remMs <= 0 && ctx.isHost() && !rematchFired) {
          rematchFired = true;
          startMatch(rematchMapId || mapCfg.id, rematchDiffId || diffCfg.id);
          return;
        }
      }

      if (reloadUntil > 0 && now >= reloadUntil) {
        reloadUntil = 0;
        const s = curSlot();
        const need = s.magMax - s.ammo;
        const take = Math.min(need, s.reserve);
        s.ammo += take; s.reserve -= take;
        updateWeaponUI();
      }

      if (isLeftDown && myStatus === "alive" && curDef().auto && now >= reloadUntil) {
        fireWeapon();
      }

      if (myStatus === "alive" && myHp < myMaxHp && nowDate - lastHitAt > diffCfg.regenDelay) {
        myHp = Math.min(myMaxHp, myHp + 30 * dt);
        updateHpPerksUI();
      }

      if (myStatus === "down") {
        const solo = Object.keys(latestState?.roster || {}).length <= 1;
        if (solo && perks.revive && nowDate - downAt >= 4000) {
          perks.revive = false; soloRevivesUsed++;
          myStatus = "alive"; myHp = myMaxHp; invulnUntil = nowDate + 3000;
          fx.perkDrink("revive");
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

      const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
      const str = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      let mx = -Math.sin(yaw) * fwd + Math.cos(yaw) * str;
      let mz = -Math.cos(yaw) * fwd - Math.sin(yaw) * str;
      const mLen = Math.hypot(mx, mz);
      if (mLen > 0) { mx /= mLen; mz /= mLen; }

      let climbingLadder = false;
      if (myStatus !== "dead") {
        const wBonus = curDef().speedBonus || 1.0;
        const perkSpd = perks.stamina ? 1.32 : 1.0;
        const airCtrl = onGround ? 1.0 : 0.84;
        const spd = (myStatus === "down" ? 2.2 : (isCrouching ? 3.8 : (isAiming ? 4.3 : ((keys.ShiftLeft || keys.ShiftRight) ? 8.8 : 6.4)))) * perkSpd * wBonus * airCtrl;
        const canCoyoteJump = onGround || (now - lastOnGroundAt < 85);
        if (keys.Space && canCoyoteJump && vy <= 0.1 && myStatus === "alive" && !findActiveLadder()) {
          vy = perks.stamina ? JUMP_VEL_STAMINA : JUMP_VEL;
          onGround = false; lastOnGroundAt = 0; isCrouching = false;
        }
        climbingLadder = movePlayer(mx * spd * dt, mz * spd * dt, dt, fwd, now);
        const tgtEye = myStatus === "down" ? EYE_DOWN : (isCrouching ? EYE_CROUCH : EYE_STAND);
        curEye += (tgtEye - curEye) * Math.min(1, dt * 16);
        camera.position.set(pos.x, pos.y + curEye, pos.z);
      } else {
        camera.position.set(pos.x, Math.max(12.0, getTerrainY(pos.x, pos.z) + 9.5), pos.z);
      }

      kickPitch = Math.max(0, kickPitch - dt * 0.24);
      let shakeX = 0, shakeY = 0;
      if (now < camShakeUntil) {
        const sAmp = camShakeAmt * ((camShakeUntil - now) / 900);
        shakeX = (Math.random() - 0.5) * sAmp;
        shakeY = (Math.random() - 0.5) * sAmp;
      } else camShakeAmt = 0;
      camera.rotation.y = yaw + shakeY;
      camera.rotation.x = Math.min(Math.PI / 2 - 0.04, pitch + kickPitch + shakeX);

      const aimingNow = myStatus === "alive" && isAiming && !isRepairingNow;
      aimVig.classList.toggle("show", aimingNow);
      hudCh.classList.toggle("aiming", aimingNow);
      const tgtFov = aimingNow ? (curDef().zoom || 46) : 75;
      camera.fov += (tgtFov - camera.fov) * Math.min(1, dt * 15);
      camera.updateProjectionMatrix();

      const near = findNearestInteractable();
      isRepairingNow = false;
      if (near && isLocked && !matchEnded) {
        hudPrompt.classList.add("show");
        if (near.kind === "revive") {
          hudPromptTxt.textContent = `💙 Maintiens [E] pour réanimer ${near.name}`;
          hudProgBar.classList.remove("hidden");
          hudProgFill.style.background = "#38bdf8";
          if (keys.KeyE) {
            if (reviveTargetId !== near.pid) { reviveTargetId = near.pid; reviveHoldTime = 0; }
            reviveHoldTime += dt;
            const req = perks.revive ? 1.5 : 3.0;
            hudProgFill.style.width = `${Math.min(100, (reviveHoldTime / req) * 100)}%`;
            if (reviveHoldTime >= req) {
              reviveHoldTime = 0; reviveTargetId = null;
              myRevives++; addPoints(250); fx.perkDrink("revive");
              const rid = `rv_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
              ctx.setData(`revives/${rid}`, { id: rid, toId: near.pid, fromId: ctx.myId, fromName: ctx.myPseudo, ts: Date.now() });
              showToast(`💙 ${near.name} réanimé (+250 pts) !`, "#38bdf8");
            }
          } else { reviveHoldTime = 0; hudProgFill.style.width = "0%"; }
        } else if (near.kind === "barricade") {
          hudPromptTxt.textContent = `🔨 Maintiens [E] pour réparer la barricade (${near.planks}/5 planches)`;
          hudProgBar.classList.remove("hidden");
          hudProgFill.style.background = "#f59e0b";
          if (keys.KeyE) {
            isRepairingNow = true;
            if (repairTargetId !== near.id) { repairTargetId = near.id; repairHoldTime = 0; }
            repairHoldTime += dt;
            const req = 0.72;
            hudProgFill.style.width = `${Math.min(100, (repairHoldTime / req) * 100)}%`;
            if (repairHoldTime >= req) {
              repairHoldTime = 0;
              const nextP = Math.min(5, (barricadeCounts[near.id] ?? 0) + 1);
              barricadeCounts[near.id] = nextP;
              barricadeObjects.get(near.id)?.setPlanks(nextP);
              ctx.setData(`barricades/${near.id}`, nextP);
              fx.repairPlank();
              if (repairPtsThisWave < MAX_REPAIR_PTS_PER_WAVE) { repairPtsThisWave += 10; addPoints(10); }
            }
          } else { repairHoldTime = 0; hudProgFill.style.width = "0%"; }
        } else if (near.kind === "door") {
          hudProgBar.classList.add("hidden");
          hudPromptTxt.textContent = `🔓 [E] Débloquer : ${near.def.name} (${near.def.cost} pts)`;
        } else if (near.def.type === "pap") {
          hudProgBar.classList.add("hidden");
          const s = curSlot();
          const curLvl = normalizePapLevel(s.pap);
          if (curLvl >= 3) {
            hudPromptTxt.textContent = `✦ ${curDef().displayName} est déjà PaP III MAX !`;
          } else {
            const nextTier = PAP_TIERS[curLvl + 1];
            const preview = getWeaponStats(s.id, curLvl + 1);
            hudPromptTxt.textContent = `✨ [E] Pack-a-Punch → ${nextTier.short} (${preview.displayName}) — ${nextTier.cost} pts`;
          }
        } else {
          hudProgBar.classList.add("hidden");
          hudPromptTxt.textContent = `${near.def.icon} [E] ${near.def.name} — ${near.def.cost} pts`;
        }
      } else if (findActiveLadder() && isLocked && !matchEnded) {
        hudPrompt.classList.add("show");
        hudProgBar.classList.add("hidden");
        hudPromptTxt.textContent = climbingLadder ? "🪜 Escalade en cours..." : "🪜 Avance [Z] ou [Espace] pour grimper l'échelle";
      } else {
        hudPrompt.classList.remove("show");
        reviveHoldTime = 0; repairHoldTime = 0;
      }

      if (gunRecoil > 0) gunRecoil = Math.max(0, gunRecoil - dt * 8);
      if (knifeProg > 0) knifeProg = Math.max(0, knifeProg - dt * 4.5);
      const relProg = reloadUntil > now ? 1 - (reloadUntil - now) / reloadDur : 0;
      const walkBob = (myStatus === "alive" && onGround && mLen > 0 && !aimingNow) ? Math.sin(now * 0.012) * 0.012 : 0;
      fpGun.userData.update(aimingNow, gunRecoil, relProg, knifeProg, now < flashUntil, walkBob, isRepairingNow, dt);

      const buffsHtml = [];
      const instaS = Math.max(0, Math.ceil(((latestState?.instaUntil || 0) - nowDate) / 1000));
      const dblS = Math.max(0, Math.ceil(((latestState?.doubleUntil || 0) - nowDate) / 1000));
      if (instaS > 0) buffsHtml.push(`<span class="zm-buff-pill" style="--bc:#ef4444;">💀 MORT INSTANTANÉE ${instaS}s</span>`);
      if (dblS > 0) buffsHtml.push(`<span class="zm-buff-pill" style="--bc:#38bdf8;">✨ DOUBLE POINTS ${dblS}s</span>`);
      hudBuffs.innerHTML = buffsHtml.join("");

      for (const [did, dm] of dropMeshes.entries()) {
        dm.userData.orb.rotation.y += dt * 2.5;
        if (myStatus === "alive" && Math.hypot(pos.x - dm.position.x, pos.z - dm.position.z) <= 1.75 && Math.abs(pos.y - (dm.position.y - 0.85)) < 2.0) {
          const d = dm.userData.drop;
          const dropPt = dm.position.clone();
          scene.remove(dm); dropMeshes.delete(did);
          ctx.setData(`drops/${did}`, null);

          if (d.type === "maxammo") {
            vfx.spawnSparkleBurst(dropPt, 0xfacc15, 22);
            ctx.updateData("", { maxAmmoPulse: Date.now() });
          } else if (d.type === "insta") {
            vfx.spawnSparkleBurst(dropPt, 0xef4444, 24);
            ctx.updateData("", { instaUntil: Date.now() + diffCfg.buffDurationMs });
          } else if (d.type === "double") {
            vfx.spawnSparkleBurst(dropPt, 0x38bdf8, 24);
            ctx.updateData("", { doubleUntil: Date.now() + diffCfg.buffDurationMs });
          } else if (d.type === "nuke") {
            ctx.updateData("", {
              nukePulse: Date.now(),
              nukePos: { x: Math.round(dropPt.x * 10) / 10, y: Math.round(dropPt.y * 10) / 10, z: Math.round(dropPt.z * 10) / 10 }
            });
            for (const [zid, zm] of zombieMeshes.entries()) {
              if (zm.userData.isBoss) continue;
              sendZombieDamage(zid, 99999, false, "nuke");
            }
          }
        }
      }

      hostTickGadgets(nowDate);
      hostTickZombies(now, dt);

      if (!matchEnded && now >= nextZombieGroanAt && zombieMeshes.size > 0) {
        let closestZm = null, closestD = 26;
        for (const zm of zombieMeshes.values()) {
          if (!zm.visible) continue;
          const d = zm.position.distanceTo(camera.position);
          const priorityDist = zm.userData.isBoss ? d * 0.65 : d;
          if (priorityDist < closestD) { closestD = priorityDist; closestZm = zm; }
        }
        if (closestZm) {
          const sp = computeSpatialParams(closestZm.position);
          chaosAudio.playZombieGroan(sp.dist, sp.pan, closestZm.userData.kind, Boolean(closestZm.userData.isBoss));
        }
        const crowdFactor = Math.max(0.45, 1.3 - zombieMeshes.size * 0.04);
        nextZombieGroanAt = now + (950 + Math.random() * 1450) * crowdFactor;
      }

      const lerpFactor = ctx.isHost() ? 1.0 : Math.min(1, dt * 11);
      for (const zm of zombieMeshes.values()) {
        if (!zm.visible) continue;
        if (lerpFactor >= 1.0) zm.position.copy(zm.userData.targetPos);
        else zm.position.lerp(zm.userData.targetPos, lerpFactor);
        let diff = zm.userData.targetYaw - zm.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        zm.rotation.y += diff * Math.min(1, dt * 12);

        animateZombieMesh(zm, dt * (zm.userData.animSpeed || 1.0));

        if (myStatus === "alive" && now - lastZombieBiteAt > diffCfg.biteCd) {
          const reach = zm.userData.isBoss ? 2.1 : 1.45;
          if (Math.hypot(zm.position.x - pos.x, zm.position.z - pos.z) <= reach && Math.abs(zm.position.y - pos.y) < 1.65) {
            lastZombieBiteAt = now;
            const sp = computeSpatialParams(zm.position);
            chaosAudio.playZombieGroan(sp.dist, sp.pan, zm.userData.kind, Boolean(zm.userData.isBoss));
            takeZombieHit(zm.userData.isBoss ? diffCfg.bossDmg : diffCfg.dmg);
          }
        }
      }

      for (const rm of remoteMeshes.values()) {
        if (!rm.visible) continue;
        rm.position.lerp(rm.userData.targetPos, Math.min(1, dt * 12));
        let d = rm.userData.targetYaw - rm.rotation.y;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        rm.rotation.y += d * Math.min(1, dt * 12);
        if (rm.userData.shootKick > 0) {
          rm.userData.shootKick = Math.max(0, rm.userData.shootKick - dt * 10);
          if (rm.userData.torso) rm.userData.torso.rotation.x = -rm.userData.shootKick * 0.22;
        } else if (rm.userData.torso) {
          rm.userData.torso.rotation.x = 0;
        }
      }

      updateBossHud();
      vfx.update(dt, now);
      gore.update(dt);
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
        saveCurrentRecord(true);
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
        window.removeEventListener("beforeunload", onBeforeUnload);
        clearTimeout(toastTimer); clearTimeout(hitmTimer); clearTimeout(hurtTimer); clearTimeout(flashTimer);
        vfx.dispose(); gore.dispose(); chaosAudio.dispose();
        renderer.dispose(); scene.clear();
      }
    };
  }

  // --- ÉCRAN DE SÉLECTION DE CARTE, DIFFICULTÉ, CLASSEMENTS & ARSENAL ---
  function renderSetup() {
    destroyEngine();
    const isHost = ctx.isHost();
    const selMap = getSelectedMapId();
    const selDiff = getSelectedDiffId();
    const activeRecTab = DIFFICULTIES[recordTabDiff] ? recordTabDiff : selDiff;
    const nbPlayers = Object.keys(ctx.getPlayers()).length;

    const recordsByDiff = { facile: [], moyen: [], difficile: [], impossible: [] };
    Object.values(allRecords || {}).forEach((r) => {
      const dKey = DIFFICULTIES[r?.difficulty] ? r.difficulty : "facile";
      recordsByDiff[dKey].push(r);
    });
    DIFF_ORDER.forEach((k) => {
      recordsByDiff[k].sort((a, b) => (b.sortValue || 0) - (a.sortValue || 0));
    });

    const activeRecList = recordsByDiff[activeRecTab] || [];
    const tabDiffCfg = DIFFICULTIES[activeRecTab];
    const selDiffCfg = DIFFICULTIES[selDiff];

    root.innerHTML = `
      <div class="card zm-card">
        <div class="zm-toolbar">
          <div class="zm-keys">
            <span class="zm-key"><strong>${WEAPONS.length} armes</strong> 3D + Tactiques</span>
            <span class="zm-key"><strong>✨ PaP I / II / III</strong> Mutations</span>
            <span class="zm-key"><strong>🏔️ Relief 3D</strong> Organique & Météo</span>
            <span class="zm-key"><strong>💾 Record</strong> Auto-sauvé</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" id="zm-setup-arsenal" class="btn-ghost btn-mini">${showLobbyArsenal ? "✕ Fermer Arsenal" : "📊 Graphique des 43 armes"}</button>
            <button type="button" id="zm-setup-fs" class="btn-ghost btn-mini">⛶ Plein écran</button>
          </div>
        </div>

        <div id="zm-lobby-arsenal-host" class="${showLobbyArsenal ? "" : "hidden"}"></div>

        <h3 style="color:#ffb703;">🗺️ 1. Choisis la carte (${nbPlayers} survivant${nbPlayers > 1 ? "s" : ""})</h3>

        <div class="zm-map-grid">
          ${Object.values(MAPS).map((m) => `
            <button type="button" class="zm-map-btn ${selMap === m.id ? "active" : ""}" data-map="${m.id}" ${isHost ? "" : "disabled"}>
              <strong>${m.icon} ${m.name}</strong>
              <small>${m.desc}</small>
            </button>
          `).join("")}
        </div>

        <h3 style="color:#ffb703;">🔥 2. Choisis la difficulté</h3>

        <div class="zm-diff-grid">
          ${DIFF_ORDER.map((id) => {
            const d = DIFFICULTIES[id];
            return `
              <button type="button" class="zm-diff-btn ${selDiff === d.id ? "active" : ""}" style="--dc:${d.color};" data-diff="${d.id}" ${isHost ? "" : "disabled"}>
                <strong>${d.icon} ${d.label}</strong>
                <small>${d.desc}</small>
              </button>
            `;
          }).join("")}
        </div>

        <div class="zm-records-box">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <strong style="color:#ffb703;font-size:0.92rem;">🏆 Records All-Time par difficulté</strong>
            <div class="zm-rec-tabs">
              ${DIFF_ORDER.map((id) => {
                const d = DIFFICULTIES[id];
                const cnt = recordsByDiff[id].length;
                return `
                  <button type="button" class="zm-rec-tab ${activeRecTab === id ? "active" : ""}" style="--dc:${d.color};" data-rectab="${id}">
                    ${d.icon} ${d.label} (${cnt})
                  </button>
                `;
              }).join("")}
            </div>
          </div>

          ${activeRecList.length > 0 ? activeRecList.slice(0, 6).map((r, i) => `
            <div class="zm-rec-row">
              <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`))} <strong>${ctx.esc(r.title || "Partie")}</strong></span>
              <span style="color:${tabDiffCfg.color};font-weight:900;">${ctx.esc(r.scoreLabel || "")}</span>
            </div>
          `).join("") : `
            <div style="font-size:0.82rem;color:#94a3b8;">
              Aucun record en mode <strong style="color:${tabDiffCfg.color};">${tabDiffCfg.icon} ${tabDiffCfg.label}</strong> pour l'instant — à toi d'inaugurer le classement !
            </div>
          `}
        </div>

        ${isHost ? `
          <button type="button" id="zm-launch" class="btn-primary">
            🧟 LANCER : ${MAPS[selMap].name.toUpperCase()} (${selDiffCfg.icon} ${selDiffCfg.label.toUpperCase()})
          </button>
        ` : `<p class="hint" style="text-align:center;">En attente que l'hôte (👑) lance la survie (${MAPS[selMap].name} — ${selDiffCfg.icon} ${selDiffCfg.label})...</p>`}
      </div>
    `;

    if (showLobbyArsenal) {
      const host = root.querySelector("#zm-lobby-arsenal-host");
      if (host) renderArsenalPanel(host, { onClose: () => { showLobbyArsenal = false; renderSetup(); } });
    }

    root.querySelector("#zm-setup-arsenal")?.addEventListener("click", () => {
      showLobbyArsenal = !showLobbyArsenal;
      renderSetup();
    });
    root.querySelector("#zm-setup-fs")?.addEventListener("click", toggleFullscreen);

    root.querySelectorAll("[data-rectab]").forEach((btn) => {
      btn.addEventListener("click", () => { recordTabDiff = btn.dataset.rectab; renderSetup(); });
    });

    if (isHost) {
      root.querySelectorAll("[data-map]").forEach((btn) => {
        btn.addEventListener("click", () => ctx.updateData("", { lobbyMap: btn.dataset.map }));
      });
      root.querySelectorAll("[data-diff]").forEach((btn) => {
        btn.addEventListener("click", () => {
          recordTabDiff = btn.dataset.diff;
          ctx.updateData("", { lobbyDiff: btn.dataset.diff });
        });
      });
      root.querySelector("#zm-launch")?.addEventListener("click", () => startMatch(selMap, selDiff));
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
