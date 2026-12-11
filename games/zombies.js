import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";
import {
  WEAPONS,
  WEAPON_BY_ID,
  createArticulatedZombie,
  animateZombieMesh,
  createFirstPersonWeaponRig
} from "../estetik/zombies_models.js";
import { MAPS, buildZombieMap, getMapSpawns } from "../estetik/zombies_maps.js";
import { createZombieAudioFX, createZombieVFX } from "../estetik/zombies_fx.js";

// --- PARAMÈTRES PHYSIQUES (SAUT & GRAVITÉ FAÇON MINECRAFT) ---
const PLAYER_RADIUS = 0.48;
const PLAYER_HEIGHT = 1.78;
const EYE_STAND = 1.54;
const EYE_CROUCH = 1.02;
const EYE_DOWN = 0.52;
const STEP_HEIGHT = 0.52;
const GRAVITY = 32;
const JUMP_VEL = 9.4;
const JUMP_VEL_STAMINA = 10.4;
const BLEEDOUT_MS = 25000;
const MAX_REPAIR_PTS_PER_WAVE = 120;

// --- 4 MODES DE DIFFICULTÉ (DÉCALÉS + VRAI MODE IMPOSSIBLE) ---
const DIFFICULTIES = {
  facile: {
    id: "facile",
    label: "Facile",
    icon: "🟢",
    color: "#22c55e",
    desc: "Ex-Moyen : vagues progressives, Sprinteurs dès la manche 2, 1 Boss blindé tous les 5 niveaux, bonus standards.",
    startPoints: 500,
    hpMult: 1.0,
    spdMult: 1.0,
    dmg: 34,
    bossDmg: 58,
    biteCd: 850,
    waveMult: 1.0,
    maxActive: 16,
    bossHpMult: 9.5,
    bossCount: () => 1,
    maxSprinters: (w) => (w < 2 ? 0 : (w < 5 ? 1 : 2)),
    maxSlows: (w) => (w < 2 ? 1 : 2),
    dropChance: 0.12,
    bossDropChance: 0.90,
    maxDropsPerWave: 4,
    buffDurationMs: 20000,
    dropLifetimeMs: 20000,
    ripMult: 1.0,
    regenDelay: 4000,
    spawnDelayMult: 1.0
  },
  moyen: {
    id: "moyen",
    label: "Moyen",
    icon: "🟡",
    color: "#facc15",
    desc: "Ex-Difficile : horde dense, zombies solides & rapides, bonus réduits, 2 Boss blindés dès la manche 10.",
    startPoints: 500,
    hpMult: 1.38,
    spdMult: 1.14,
    dmg: 46,
    bossDmg: 78,
    biteCd: 720,
    waveMult: 1.30,
    maxActive: 20,
    bossHpMult: 13.0,
    bossCount: (w) => (w >= 10 ? 2 : 1),
    maxSprinters: (w) => (w < 2 ? 0 : Math.min(4, Math.floor(w / 2) + 1)),
    maxSlows: () => 1,
    dropChance: 0.075,
    bossDropChance: 0.65,
    maxDropsPerWave: 3,
    buffDurationMs: 16000,
    dropLifetimeMs: 16000,
    ripMult: 1.25,
    regenDelay: 4800,
    spawnDelayMult: 0.85
  },
  difficile: {
    id: "difficile",
    label: "Difficile",
    icon: "🔴",
    color: "#f97316",
    desc: "Ex-Impossible : 2 coups = à terre, Sprinteurs dès la manche 1, bonus rares & escouades de Boss.",
    startPoints: 500,
    hpMult: 1.80,
    spdMult: 1.26,
    dmg: 55,
    bossDmg: 98,
    biteCd: 600,
    waveMult: 1.60,
    maxActive: 24,
    bossHpMult: 17.5,
    bossCount: (w) => Math.min(4, Math.floor(w / 5) + 1),
    maxSprinters: (w) => Math.min(6, Math.ceil(w * 0.8) + 1),
    maxSlows: () => 0,
    dropChance: 0.04,
    bossDropChance: 0.40,
    maxDropsPerWave: 2,
    buffDurationMs: 13000,
    dropLifetimeMs: 13000,
    ripMult: 1.55,
    regenDelay: 5800,
    spawnDelayMult: 0.70
  },
  impossible: {
    id: "impossible",
    label: "Impossible",
    icon: "💀",
    color: "#ef4444",
    desc: "Mode bâtard sans pitié : 2 claques = cimetière, hordes démentes ultra-rapides, bonus quasi inexistants & Boss increvables (2 dès la manche 5).",
    startPoints: 450,
    hpMult: 2.55,
    spdMult: 1.42,
    dmg: 75,
    bossDmg: 140,
    biteCd: 460,
    waveMult: 2.05,
    maxActive: 30,
    bossHpMult: 25.0,
    bossCount: (w) => Math.min(6, Math.floor(w / 5) + 1),
    maxSprinters: (w) => Math.min(12, Math.ceil(w * 1.4) + 3),
    maxSlows: () => 0,
    dropChance: 0.015,
    bossDropChance: 0.18,
    maxDropsPerWave: 1,
    buffDurationMs: 10000,
    dropLifetimeMs: 10000,
    ripMult: 2.10,
    regenDelay: 7400,
    spawnDelayMult: 0.50
  }
};

const DIFF_ORDER = ["facile", "moyen", "difficile", "impossible"];

function computeWaveTotal(wave, nbPlayers, diffCfg) {
  const base = 4 + wave * 4 + Math.max(0, nbPlayers - 1) * 3;
  const total = Math.max(6, Math.round(base * diffCfg.waveMult));
  const minBosses = (wave % 5 === 0) ? diffCfg.bossCount(wave) : 0;
  return Math.max(total, minBosses + 3);
}

// --- ÉQUILIBRAGE DES ARMES & RARETÉ BOÎTE MYSTÈRE ---
const RARE_WEAPON_CATS = new Set(["Miracle", "Spécial", "Brainrot", "AD+"]);

function getWeaponRarityWeight(w) {
  if (!w) return 1;
  if (RARE_WEAPON_CATS.has(w.cat) || w.dmg >= 280) return 0.55;
  if (w.dmg >= 170 || (w.splash && w.splash > 0) || (w.pierce && w.pierce >= 3) || w.cat === "Sniper") return 1.5;
  if (w.dmg >= 95) return 4.5;
  return 10.0;
}

function pickWeightedBoxWeapon(pool) {
  if (!pool || pool.length === 0) return WEAPONS[1] || WEAPONS[0];
  let totalW = 0;
  const weights = pool.map((w) => {
    const wt = getWeaponRarityWeight(w);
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

function computeBalancedWeaponDamage(def, isPap, hasDoubleTap, wave, isBoss) {
  const rawDmg = def?.dmg || 30;
  // Compression des armes à dégâts démesurés pour éviter le one-shot gratuit
  const compressed = rawDmg <= 120
    ? rawDmg * 0.84
    : (120 * 0.84) + Math.pow(rawDmg - 120, 0.76) * 1.12;

  const isHeavyBurst = rawDmg >= 140 || Boolean(def?.splash) || Boolean(def?.special) || RARE_WEAPON_CATS.has(def?.cat);
  // Les armes one-shot/burst perdent vite leur efficacité au fil des manches
  const waveFalloff = isHeavyBurst
    ? 1 / (1 + Math.max(0, (wave || 1) - 2) * 0.17)
    : 1 / (1 + Math.max(0, (wave || 1) - 5) * 0.05);

  const papMult = isPap ? 1.65 : 1.0;
  const dtMult = hasDoubleTap ? 1.45 : 1.0;
  const bossArmor = isBoss ? (isHeavyBurst ? 0.58 : 0.82) : 1.0;

  return Math.max(8, compressed * waveFalloff * papMult * dtMult * bossArmor);
}

// --- MOTEUR AUDIO SPATIALISÉ (CHAOS MULTI + GROGNEMENTS + GORE DOOM) ---
function createChaosAudioEngine() {
  let ac = null;
  let noiseBuf = null;
  let activeVoices = 0;
  const MAX_VOICES = 14;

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

  function makeSpatialOut(ctx, dist, pan, baseVol) {
    const atten = baseVol / (1 + Math.max(0, dist) * 0.085);
    if (atten < 0.012) return null;
    const g = ctx.createGain();
    g.gain.value = Math.min(0.85, atten);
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

  function playRemoteShot(dist, pan, wDef, isPap) {
    if (activeVoices >= MAX_VOICES) return;
    const ctx = ensureCtx();
    if (!ctx || !noiseBuf) return;
    const out = makeSpatialOut(ctx, dist, pan, 0.42);
    if (!out) return;

    const t = ctx.currentTime;
    const heavy = (wDef?.dmg || 40) >= 120 || Boolean(wDef?.splash);
    const dur = heavy ? 0.24 : 0.13;
    trackVoice(dur);

    // Claquement balistique
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(heavy ? 650 : 1450, t);
    flt.frequency.exponentialRampToValueAtTime(220, t + dur);
    flt.Q.value = 1.2;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(heavy ? 0.9 : 0.65, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt); flt.connect(ng); ng.connect(out);
    src.start(t); src.stop(t + dur);

    // Punch graves / laser PaP ou spécial
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    if (isPap || wDef?.special) {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(isPap ? 920 : 640, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + dur);
      og.gain.setValueAtTime(0.32, t);
    } else {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(heavy ? 185 : 260, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + dur);
      og.gain.setValueAtTime(heavy ? 0.7 : 0.42, t);
    }
    og.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(og); og.connect(out);
    osc.start(t); osc.stop(t + dur);
  }

  function playRemoteExplosion(dist, pan, isVortex = false) {
    if (activeVoices >= MAX_VOICES) return;
    const ctx = ensureCtx();
    if (!ctx || !noiseBuf) return;
    const out = makeSpatialOut(ctx, dist, pan, 0.58);
    if (!out) return;

    const t = ctx.currentTime;
    const dur = 0.55;
    trackVoice(dur);

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(isVortex ? 1100 : 520, t);
    flt.frequency.exponentialRampToValueAtTime(75, t + dur);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.95, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt); flt.connect(ng); ng.connect(out);
    src.start(t); src.stop(t + dur);

    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(isVortex ? 160 : 95, t);
    sub.frequency.exponentialRampToValueAtTime(24, t + dur);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.85, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + dur);
    sub.connect(sg); sg.connect(out);
    sub.start(t); sub.stop(t + dur);
  }

  function playZombieGroan(dist, pan, kind, isBoss) {
    if (activeVoices >= MAX_VOICES) return;
    const ctx = ensureCtx();
    if (!ctx || !noiseBuf) return;
    const out = makeSpatialOut(ctx, dist, pan, isBoss ? 0.62 : 0.34);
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

    // Modulation gutturale (LFO râpeux)
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = isBoss ? 19 : (kind === "sprinter" ? 38 : 26);
    lfoG.gain.value = isBoss ? 22 : 18;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);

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
    const out = makeSpatialOut(ctx, dist, pan, isBoss ? 0.78 : (isHeadshot ? 0.52 : 0.44));
    if (!out) return;

    const t = ctx.currentTime;
    const dur = isBoss ? 0.85 : 0.36;
    trackVoice(dur);

    // 1. Éclaboussure sanglante (DOOM wet crunch)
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

    // 2. Craquement / impact viscéral grave
    const thump = ctx.createOscillator();
    thump.type = isBoss ? "sawtooth" : "triangle";
    thump.frequency.setValueAtTime(isBoss ? 140 : (isHeadshot ? 310 : 180), t);
    thump.frequency.exponentialRampToValueAtTime(isBoss ? 26 : 38, t + (isBoss ? 0.75 : 0.24));
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(isBoss ? 0.9 : 0.65, t);
    tg.gain.exponentialRampToValueAtTime(0.001, t + (isBoss ? 0.78 : 0.26));
    thump.connect(tg); tg.connect(out);
    thump.start(t); thump.stop(t + (isBoss ? 0.8 : 0.28));

    // 3. Râle d'agonie guttural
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

// --- MOTEUR VISUEL GORE DOOM PRIME + FLASHES DE CANON ALLIÉS ---
function createDoomGoreFX(scene) {
  const particles = [];
  const pools = [];
  const flashes = [];
  const MAX_PARTICLES = 180;
  const MAX_POOLS = 50;

  const dropGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  const gibGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const poolGeo = new THREE.CircleGeometry(0.55, 10);
  const flashGeo = new THREE.OctahedronGeometry(0.24, 0);

  const bloodBrightMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
  const bloodDarkMat = new THREE.MeshLambertMaterial({ color: 0x7f1d1d });
  const meatMat = new THREE.MeshLambertMaterial({ color: 0x450a0a });
  const poolBaseMat = new THREE.MeshBasicMaterial({
    color: 0x6b0505, transparent: true, opacity: 0.78, depthWrite: false
  });

  function spawnBloodSpray(pt, count = 7, isCrit = false) {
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
        floorY: Math.max(0.03, Math.floor(pt.y * 0.35) * 0.02 + 0.03)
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
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.random() * Math.PI * 2;
    mesh.position.set(x, y + 0.025, z);
    const sx = scale * (0.75 + Math.random() * 0.7);
    const sy = scale * (0.75 + Math.random() * 0.7);
    mesh.scale.set(0.2, 0.2, 1);
    scene.add(mesh);
    pools.push({ mesh, mat, targetSx: sx, targetSy: sy, age: 0, maxAge: 22 });
  }

  function spawnDoomDeath(basePos, isBoss = false, isHeadshot = false) {
    const center = new THREE.Vector3(basePos.x, basePos.y + (isBoss ? 1.35 : 1.0), basePos.z);
    const count = isBoss ? 34 : (isHeadshot ? 22 : 16);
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
        floorY: Math.max(0.05, basePos.y + 0.05)
      });
    }

    spawnBloodPool(basePos.x, basePos.y, basePos.z, isBoss ? 2.6 : (isHeadshot ? 1.5 : 1.2));
    if (isBoss) {
      spawnBloodPool(basePos.x + (Math.random() - 0.5) * 1.4, basePos.y, basePos.z + (Math.random() - 0.5) * 1.4, 1.6);
      spawnBloodPool(basePos.x + (Math.random() - 0.5) * 1.4, basePos.y, basePos.z + (Math.random() - 0.5) * 1.4, 1.4);
    }
  }

  function spawnRemoteMuzzleFlash(pt, col = "#ff9900", scale = 1.0) {
    const mat = new THREE.MeshBasicMaterial({
      color: col || "#ff9900", transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const mesh = new THREE.Mesh(flashGeo, mat);
    mesh.position.copy(pt);
    mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    mesh.scale.setScalar(Math.max(0.7, Math.min(2.2, scale)));
    scene.add(mesh);
    flashes.push({ mesh, mat, life: 0.085, maxLife: 0.085 });
  }

  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
        continue;
      }
      p.vy -= 22 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rot * dt;
      p.mesh.rotation.y += p.rot * 0.7 * dt;
      if (p.mesh.position.y <= p.floorY) {
        p.mesh.position.y = p.floorY;
        p.vy *= -0.25;
        p.vx *= 0.62;
        p.vz *= 0.62;
      }
      if (p.life < 0.25) p.mesh.scale.multiplyScalar(Math.max(0.82, 1 - dt * 3.5));
    }

    for (let i = pools.length - 1; i >= 0; i--) {
      const pl = pools[i];
      pl.age += dt;
      if (pl.age >= pl.maxAge) {
        scene.remove(pl.mesh);
        pl.mat.dispose();
        pools.splice(i, 1);
        continue;
      }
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
      if (f.life <= 0) {
        scene.remove(f.mesh);
        f.mat.dispose();
        flashes.splice(i, 1);
        continue;
      }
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

      .zm-screen-flash {
        position: absolute; inset: 0; opacity: 0; pointer-events: none;
        transition: opacity 0.9s ease-out;
      }
      .zm-screen-flash.nuke {
        background: radial-gradient(circle at center, rgba(255,255,255,0.96), rgba(74,222,128,0.85));
        opacity: 0.95; transition: none;
      }
      .zm-screen-flash.power {
        background: radial-gradient(circle at center, transparent 35%, var(--fl-col, rgba(250,204,21,0.45)) 100%);
        opacity: 0.85; transition: none;
      }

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

      .zm-sb {
        position: absolute; top: 12px; left: 12px;
        background: rgba(10, 14, 24, 0.86); backdrop-filter: blur(5px);
        border: 1px solid rgba(255,255,255,0.2); border-radius: 12px;
        padding: 9px 12px; min-width: 235px; display: flex; flex-direction: column; gap: 6px;
      }
      .zm-wave-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        border-bottom: 1px solid rgba(255,255,255,0.12); padding-bottom: 5px;
      }
      .zm-wave-num { font-size: 1.32rem; font-weight: 900; color: #ef4444; text-shadow: 0 0 10px rgba(239,68,68,0.6); }
      .zm-diff-tag {
        font-size: 0.68rem; font-weight: 900; padding: 2px 7px; border-radius: 99px;
        border: 1px solid var(--dc); color: var(--dc); background: rgba(0,0,0,0.45);
        letter-spacing: 0.4px; text-transform: uppercase;
      }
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

      .zm-boss-hud {
        position: absolute; top: 52px; left: 50%; transform: translateX(-50%);
        width: min(420px, 60vw); background: rgba(24, 6, 10, 0.9);
        border: 1.5px solid #ef4444; border-radius: 10px; padding: 7px 12px;
        box-shadow: 0 0 22px rgba(239, 68, 68, 0.45);
        display: none; flex-direction: column; gap: 4px;
      }
      .zm-boss-hud.show { display: flex; }
      .zm-boss-top {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 0.78rem; font-weight: 900; color: #fecaca; letter-spacing: 0.4px;
      }
      .zm-boss-track {
        width: 100%; height: 10px; border-radius: 99px; overflow: hidden;
        background: rgba(255,255,255,0.14);
      }
      .zm-boss-fill {
        height: 100%; width: 100%;
        background: linear-gradient(90deg, #991b1b, #ef4444, #f97316);
        transition: width 0.12s linear;
      }

      .zm-prompt {
        position: absolute; bottom: 112px; left: 50%; transform: translateX(-50%);
        background: rgba(10, 14, 26, 0.92); color: #f8fafc;
        border: 1.5px solid #facc15; border-radius: 11px; padding: 8px 16px;
        font-size: 0.92rem; font-weight: 800; text-align: center;
        display: none; flex-direction: column; gap: 5px; min-width: 250px;
      }
      .zm-prompt.show { display: flex; }
      .zm-prog-bar { width: 100%; height: 8px; background: rgba(255,255,255,0.18); border-radius: 99px; overflow: hidden; }
      .zm-prog-fill { height: 100%; width: 0%; background: #38bdf8; }

      .zm-toast {
        position: absolute; top: 22%; left: 50%; transform: translateX(-50%);
        background: rgba(10, 14, 26, 0.9); color: #facc15;
        padding: 7px 16px; border-radius: 99px; font-weight: 900; font-size: 0.96rem;
        border: 1px solid rgba(250, 204, 21, 0.55); opacity: 0; transition: opacity 0.18s;
      }
      .zm-toast.show { opacity: 1; }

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

      .zm-bottom-right {
        position: absolute; bottom: 14px; right: 14px;
        background: rgba(10, 14, 26, 0.88); padding: 10px 14px; border-radius: 12px;
        border: 1px solid rgba(255,255,255,0.2); min-width: 245px; text-align: right;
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
        border-radius: 16px; padding: 22px 26px; max-width: 500px; width: 100%;
        display: flex; flex-direction: column; gap: 12px; text-align: center;
      }

      .zm-rematch-cd {
        position: absolute; inset: 0; z-index: 15; pointer-events: none;
        background: rgba(5, 7, 15, 0.65); backdrop-filter: blur(4px);
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
      }
      .zm-rematch-cd.hidden { display: none; }
      .zm-cd-label {
        font-size: 1.05rem; font-weight: 900; letter-spacing: 2px; color: #ffb703;
        text-shadow: 0 2px 12px #000;
      }
      .zm-cd-num {
        font-size: 5.5rem; font-weight: 900; line-height: 1; color: #ef4444;
        text-shadow: 0 0 32px rgba(239, 68, 68, 0.85), 0 4px 16px #000;
        animation: zmCdPop 0.4s ease-out;
      }
      @keyframes zmCdPop {
        from { transform: scale(1.45); opacity: 0.35; }
        to { transform: scale(1); opacity: 1; }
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
      revives: null
    });
  }

  // --- MOTEUR ZOMBIES 3D ---
  function startZombieEngine(initialState) {
    destroyEngine();
    const fx = createZombieAudioFX();
    const chaosAudio = createChaosAudioEngine();
    const mapId = MAPS[initialState.mapId] ? initialState.mapId : "nore";
    const diffId = DIFFICULTIES[initialState.difficulty] ? initialState.difficulty : "facile";
    const mapCfg = MAPS[mapId];
    const diffCfg = DIFFICULTIES[diffId];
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
          <span class="zm-key"><strong>E</strong> Acheter / Réparer / Réanimer</span>
          <span class="zm-key"><strong>V</strong> Cut 🔪</span>
        </div>
        <div style="display:flex; gap:8px;">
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
            <div id="zm-ammo" class="zm-ammo">8 / 64</div>
            <div id="zm-slots" class="zm-slots"></div>
          </div>
        </div>

        <div id="zm-overlay" class="zm-overlay">
          <div class="zm-ov-box">
            <h2 id="zm-ov-title" style="color:#ffb703;">🧟 ${ctx.esc(mapCfg.icon + " " + mapCfg.name)}</h2>
            <div style="display:inline-flex;align-self:center;padding:3px 12px;border-radius:99px;font-weight:900;font-size:0.82rem;border:1.5px solid ${diffCfg.color};color:${diffCfg.color};background:rgba(0,0,0,0.4);">
              ${diffCfg.icon} MODE ${diffCfg.label.toUpperCase()} • BOSS BLINDÉS TOUTES LES 5 MANCHES
            </div>
            <p id="zm-ov-sub" style="color:#cbd5e1; font-size:0.86rem;">
              ${ctx.esc(diffCfg.desc)}
            </p>
            <div id="zm-ov-recap" class="hidden" style="background:rgba(255,255,255,0.05);border-radius:10px;padding:10px;text-align:left;font-size:0.84rem;"></div>
            <label id="zm-sens-row" style="display:flex;align-items:center;justify-content:space-between;gap:10px;color:#f8fafc;font-size:0.84rem;">
              Sensibilité souris :
              <input id="zm-sens" type="range" min="0.5" max="3.0" step="0.1" value="${localStorage.getItem("dplus_fps_sens") || "1.3"}" style="width:160px;padding:0;" />
            </label>
            <button type="button" id="zm-play-btn" class="btn-primary">CLIQUE POUR SURVIVRE</button>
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
    const hudAmmo = root.querySelector("#zm-ammo");
    const hudSlots = root.querySelector("#zm-slots");

    // --- SCÈNE THREE.JS + MAP + VFX + GORE DOOM ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(mapCfg.sky);
    scene.fog = new THREE.Fog(mapCfg.fog, mapCfg.fogNear || 26, mapCfg.fogFar || 100);

    const camera = new THREE.PerspectiveCamera(75, hostEl.clientWidth / hostEl.clientHeight, 0.1, 220);
    camera.rotation.order = "YXZ";
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    hostEl.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(mapCfg.ambientSky, mapCfg.ambientGround, 1.25));
    const dirLight = new THREE.DirectionalLight(mapCfg.sunCol, mapCfg.sunInt || 0.65);
    dirLight.position.set(22, 36, 18);
    scene.add(dirLight);

    const builtMap = buildZombieMap(scene, mapId);
    const {
      mapBounds, playerSpawns, colliders, worldMeshes, doorObjects,
      barricadeObjects, stations, ladders, navNodes, animatedProps
    } = builtMap;
    const navNodeById = new Map(navNodes.map((n) => [n.id, n]));
    const vfx = createZombieVFX(scene, camera);
    const gore = createDoomGoreFX(scene);

    const fpGun = createFirstPersonWeaponRig();
    camera.add(fpGun);

    function makeWeaponSlot(wId, pap = false) {
      const def = WEAPON_BY_ID[wId] || WEAPONS[0];
      const magMax = pap ? Math.ceil(def.mag * 1.35) : def.mag;
      const resMax = pap ? Math.ceil(def.res * 1.35) : def.res;
      return { id: def.id, pap, ammo: magMax, reserve: resMax, magMax, resMax };
    }

    let weaponSlots = [makeWeaponSlot("m1911", false)];
    let activeSlot = 0;
    const curSlot = () => weaponSlots[activeSlot] || weaponSlots[0];
    const curDef = () => WEAPON_BY_ID[curSlot().id] || WEAPONS[0];

    // --- ÉTAT DU JOUEUR LOCAL ---
    const pos = new THREE.Vector3(myInit.x ?? fallbackSpawn.x, myInit.y ?? 0, myInit.z ?? fallbackSpawn.z);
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
    let lastSeenWave = 1, lastNetSync = 0, lastHostSimSync = 0, lastGcAt = 0;
    let nextZombieGroanAt = performance.now() + 2000;
    let reviveHoldTime = 0, reviveTargetId = null;
    let repairHoldTime = 0, repairTargetId = null, isRepairingNow = false;
    let recordSaved = false;

    let rematchAt = 0, rematchMapId = null, rematchDiffId = null, rematchFired = false, lastCdShown = null;
    const barricadeCounts = { bar_1: 5, bar_2: 5, bar_3: 5, bar_4: 5, bar_5: 5, bar_6: 5 };
    const seenOpenedDoors = new Set(Object.keys(initialState.unlockedDoors || {}));

    const keys = {};
    const remoteMeshes = new Map();
    const zombieMeshes = new Map();
    const dropMeshes = new Map();
    const seenTracers = new Set();
    const seenZHits = new Set();
    const seenRevives = new Set();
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
      clearTimeout(toastTimer); toastTimer = setTimeout(() => hudToast.classList.remove("show"), 2200);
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
      if (perks.double) pList.push(`<span class="zm-perk-ic" style="--pc:#f97316;">🔥 Dégâts +45%</span>`);
      if (perks.speed) pList.push(`<span class="zm-perk-ic" style="--pc:#10b981;">🔄 Recharge</span>`);
      if (perks.stamina) pList.push(`<span class="zm-perk-ic" style="--pc:#22c55e;">⚡ Vitesse</span>`);
      hudPerks.innerHTML = pList.join("");
    }

    function updateBossHud() {
      let bossCount = 0;
      let totalHp = 0;
      let totalMax = 0;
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

    // --- GESTION UNIFIÉE DES DÉGÂTS ZOMBIES & DROPS DÉGRESSIFS ---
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

      // IMMUNITÉ TOTALE DES BOSS À LA BOMBE NUCLÉAIRE
      if (z.isBoss && special === "nuke") return;

      if (special === "freeze" || special === "toxic") {
        z.slowUntil = Date.now() + (z.isBoss ? 1500 : 4000);
      }
      if (special === "vortex" && !z.isBoss && typeof px === "number" && z.phase === "walk") {
        z.x = Math.max(mapBounds.minX, Math.min(mapBounds.maxX, z.x + (px - z.x) * 0.55));
        z.z = Math.max(mapBounds.minZ, Math.min(mapBounds.maxZ, z.z + (pz - z.z) * 0.55));
        z.toNodeId = null;
      }

      // IMMUNITÉ TOTALE DES BOSS À LA MORT INSTANTANÉE (garde-fou serveur/hôte)
      let appliedDmg = dmg || 30;
      if (z.isBoss && (isInsta || appliedDmg >= 5000)) {
        appliedDmg = Math.min(appliedDmg, 180);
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

    // --- TIR HITSCAN + EFFETS VISUELS & AUDIO + SYNCHRO MULTI CHAOS ---
    function fireWeapon() {
      const nowPerf = performance.now();
      if (!isLocked || matchEnded || myStatus === "dead" || nowPerf < reloadUntil || isRepairingNow) return;

      const isDowned = myStatus === "down";
      const s = curSlot();
      const d = isDowned ? WEAPON_BY_ID.m1911 : curDef();
      const isPapActive = s.pap && !isDowned;
      const rpm = d.rpm * (perks.double ? 1.15 : 1.0);
      if (nowPerf - lastFireAt < (60000 / rpm)) return;

      if (!isDowned) {
        if (s.ammo <= 0) { startReload(); return; }
        s.ammo--;
        updateWeaponUI();
        if (s.ammo === 0 && s.reserve > 0) setTimeout(startReload, 120);
      }

      lastFireAt = nowPerf;
      const powerFactor = Math.min(2.2, Math.max(0.7, d.dmg / 90));
      gunRecoil = Math.min(1.6, 0.75 + powerFactor * 0.45);
      kickPitch = Math.min(0.065, 0.008 + powerFactor * 0.018);
      flashUntil = nowPerf + 60;
      fpGun.userData.triggerShotFlip();

      fx.shoot(d, isPapActive);
      vfx.flashMuzzle(isPapActive ? "#e879f9" : (d.special ? d.tr : "#ff5500"), 12 + powerFactor * 10);

      const waveNow = latestState?.wave || hostWave || 1;
      const insta = (latestState?.instaUntil || 0) > Date.now();
      const normalDmg = computeBalancedWeaponDamage(d, isPapActive, perks.double, waveNow, false);
      const bossNormalDmg = computeBalancedWeaponDamage(d, isPapActive, perks.double, waveNow, true);

      const maxRange = d.range || 85;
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

        const hits = [];
        for (const [zid, zm] of zombieMeshes.entries()) {
          if (!zm.visible) continue;
          const zp = zm.position;
          const sc = zm.userData.isBoss ? 1.46 : 1.0;
          const bodyC = new THREE.Vector3(zp.x, zp.y + 1.0 * sc, zp.z);
          const headC = new THREE.Vector3(zp.x, zp.y + 1.62 * sc, zp.z);
          const tB = bodyC.clone().sub(origin).dot(dir);
          if (tB < 0 || tB > wallDist) continue;
          const dHead = origin.clone().addScaledVector(dir, Math.max(0, headC.clone().sub(origin).dot(dir))).distanceTo(headC);
          const dBody = origin.clone().addScaledVector(dir, tB).distanceTo(bodyC);
          if (dHead <= 0.42 * sc) hits.push({ zid, dist: tB, head: true, pt: headC, isBoss: Boolean(zm.userData.isBoss) });
          else if (dBody <= 0.65 * sc) hits.push({ zid, dist: tB, head: false, pt: bodyC, isBoss: Boolean(zm.userData.isBoss) });
        }
        hits.sort((a, b) => a.dist - b.dist);

        const maxTargets = d.pierce || 1;
        let hitPt = endPt;
        let hitZombie = false;

        for (let hIdx = 0; hIdx < Math.min(maxTargets, hits.length); hIdx++) {
          const h = hits[hIdx];
          hitPt = h.pt;
          hitZombie = true;
          const useInsta = insta && !h.isBoss;
          const baseForTarget = useInsta ? 9999 : (h.isBoss ? bossNormalDmg : normalDmg);
          const dmg = h.head ? baseForTarget * 1.55 : baseForTarget;

          triggerHitm(h.head || Boolean(d.special));
          vfx.spawnImpact(h.pt, true, h.head ? 0xff0033 : 0xb91c1c);
          gore.spawnBloodSpray(h.pt, h.head ? 11 : 6, h.head);

          if (!damagedThisShot.has(h.zid)) {
            damagedThisShot.add(h.zid);
            addPoints(10);
          }
          sendZombieDamage(h.zid, dmg, h.head, d.special, null, useInsta);

          if (d.special === "chain") {
            let chainCount = 0;
            for (const [ozId, ozm] of zombieMeshes.entries()) {
              if (!ozm.visible || ozId === h.zid || chainCount >= 4) continue;
              const op = ozm.position.clone().add(new THREE.Vector3(0, 1.1, 0));
              if (op.distanceTo(h.pt) <= 8.0) {
                vfx.spawnChainLightning(h.pt, op);
                const ozBoss = Boolean(ozm.userData.isBoss);
                const chainUseInsta = insta && !ozBoss;
                const chainDmg = chainUseInsta ? 9999 : (ozBoss ? bossNormalDmg : normalDmg) * 0.55;
                sendZombieDamage(ozId, chainDmg, false, "chain", null, chainUseInsta);
                chainCount++;
              }
            }
          }
        }

        if (!hitZombie && wHits.length > 0 && p === 0) {
          vfx.spawnImpact(hitPt, false, d.special ? d.tr : "#ff8c00");
        }

        if (d.splash) {
          vfx.spawnExplosion(hitPt, d.splash * 0.6, isPapActive ? "#e879f9" : d.tr, d.special);
          if (p === 0) fx.explode(d.special === "vortex" ? "vortex" : "fire");
          for (const [ozId, ozm] of zombieMeshes.entries()) {
            if (!ozm.visible) continue;
            const op = ozm.position.clone().add(new THREE.Vector3(0, 1.0, 0));
            const dist = op.distanceTo(hitPt);
            if (dist <= d.splash) {
              const ozBoss = Boolean(ozm.userData.isBoss);
              const factor = Math.max(0.32, (1 - dist / (d.splash + 1)) * 0.72);
              const splashUseInsta = insta && !ozBoss;
              const spDmg = splashUseInsta ? 9999 : (ozBoss ? bossNormalDmg : normalDmg) * factor;
              triggerHitm(d.special === "vortex");
              gore.spawnBloodSpray(op, 5, false);
              sendZombieDamage(ozId, spDmg, false, d.special, d.special === "vortex" ? hitPt : null, splashUseInsta);
            }
          }
        }

        vfx.spawnShotFX(gunMuzzleStart, hitPt, d, isPapActive);
      }

      // DIFFUSION DES TIRS AUX AUTRES JOUEURS (VISUEL + SON SPATIALISÉ)
      const nbOnline = Object.keys(ctx.getPlayers()).length;
      if (nbOnline > 1 && firstEnd && (d.rpm <= 850 || Math.random() < 0.65)) {
        const tid = `t_${ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        ctx.setData(`tracers/${tid}`, {
          id: tid, fromId: ctx.myId,
          wId: d.id,
          pap: isPapActive ? 1 : 0,
          sp: d.splash || 0,
          spc: d.special || "",
          pel: Math.min(4, d.pel || 1),
          x1: Math.round(gunMuzzleStart.x * 10) / 10, y1: Math.round(gunMuzzleStart.y * 10) / 10, z1: Math.round(gunMuzzleStart.z * 10) / 10,
          x2: Math.round(firstEnd.x * 10) / 10, y2: Math.round(firstEnd.y * 10) / 10, z2: Math.round(firstEnd.z * 10) / 10,
          col: isPapActive ? "#e879f9" : (d.special ? d.tr : "#ff6a00"),
          rad: d.dmg >= 150 ? 0.055 : 0.032,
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
          sendZombieDamage(zid, useInsta ? 9999 : 105, true, "knife", null, useInsta);
          break;
        }
      }
    }

    // --- INTERACTIONS [E] ---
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
        if (dist <= 3.2 && pos.y < 1.8) {
          return { kind: "barricade", id: bid, planks, def: obj.def };
        }
      }

      let bestDoor = null, bestDist = 2.6;
      for (const [did, obj] of doorObjects.entries()) {
        if (unlocked[did]) continue;
        const dist = distToBoxXZ(pos.x, pos.z, obj.col);
        if (dist < bestDist && pos.y < 2.2) { bestDist = dist; bestDoor = { kind: "door", def: obj.def }; }
      }
      if (bestDoor) return bestDoor;

      for (const st of stations) {
        const distXZ = Math.hypot(pos.x - st.x, pos.z - st.z);
        const distY = Math.abs(pos.y - (st.y || 0));
        if (distXZ < 3.2 && distY < 1.8) return { kind: "station", def: st };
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
        vfx.spawnSparkleBurst(new THREE.Vector3(d.x, 1.0, d.z), 0xfacc15, 24);
        triggerCamShake(0.02, 260);
        ctx.setData(`unlockedDoors/${d.id}`, true);
        showToast(`🔓 ${d.name} débloqué !`, "#22c55e");
        return;
      }

      const st = target.def;
      const stPos = new THREE.Vector3(st.x, (st.y || 0) + 0.8, st.z);

      if (st.type === "box") {
        if (!spendPoints(st.cost)) return;
        const heldIds = new Set(weaponSlots.map((w) => w.id));
        const pool = WEAPONS.filter((w) => w.id !== "m1911" && !heldIds.has(w.id));
        const picked = pickWeightedBoxWeapon(pool);
        const isWonder = RARE_WEAPON_CATS.has(picked.cat) || picked.dmg >= 220;
        fx.mysteryBox(isWonder);
        vfx.spawnSparkleBurst(stPos, picked.tr || "#facc15", isWonder ? 28 : 16);
        if (isWonder) triggerScreenFlash("power", "rgba(250,204,21,0.42)");

        const newSlot = makeWeaponSlot(picked.id, false);
        if (weaponSlots.length < 2) { weaponSlots.push(newSlot); activeSlot = 1; }
        else { weaponSlots[activeSlot] = newSlot; }
        reloadUntil = 0;
        updateWeaponUI();
        showToast(
          `${isWonder ? "🌟 TIRAGE RARE — " : "🎁 BOÎTE MYSTÈRE : "}${picked.name} (${picked.cat}) !`,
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
        if (s.pap) { showToast("✨ Cette arme est déjà Pack-a-Punch !", "#c084fc"); return; }
        if (!spendPoints(st.cost)) return;
        fx.packAPunch();
        vfx.spawnSparkleBurst(stPos, "#e879f9", 30);
        triggerScreenFlash("power", "rgba(232,121,249,0.52)");
        triggerCamShake(0.025, 320);
        weaponSlots[activeSlot] = makeWeaponSlot(s.id, true);
        reloadUntil = 0;
        updateWeaponUI();
        showToast(`✨ ${curDef().name} PACK-A-PUNCH ! Dégâts x1,65 !`, "#e879f9");
      }
    }

    // --- PHYSIQUE JOUEUR 3D FAÇON MINECRAFT ---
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
        if (dist <= 1.15 && pos.y >= lad.minY - 0.35 && pos.y <= lad.maxY + 0.15) return lad;
      }
      return null;
    }

    function movePlayer(dx, dz, dt, fwdInput, nowPerf) {
      const lad = findActiveLadder();
      if (lad && (fwdInput !== 0 || keys.Space)) {
        const climbDir = (fwdInput > 0 || keys.Space) ? 1 : -1;
        if (climbDir > 0 || pos.y > lad.minY + 0.15) {
          vy = 0; onGround = false;
          pos.y += climbDir * 5.4 * dt;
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

      let nx = pos.x + dx;
      let stepUpY = pos.y;
      for (const b of colliders) {
        if (overlapsPlayerXZ(nx, pos.z, pos.y, b)) {
          if (b.maxY - pos.y <= STEP_HEIGHT && (onGround || b.isStep)) stepUpY = Math.max(stepUpY, b.maxY);
          else { nx = pos.x; break; }
        }
      }
      pos.x = Math.max(mapBounds.minX, Math.min(mapBounds.maxX, nx));

      let nz = pos.z + dz;
      for (const b of colliders) {
        if (overlapsPlayerXZ(pos.x, nz, stepUpY, b)) {
          if (b.maxY - stepUpY <= STEP_HEIGHT && (onGround || b.isStep)) stepUpY = Math.max(stepUpY, b.maxY);
          else { nz = pos.z; break; }
        }
      }
      pos.z = Math.max(mapBounds.minZ, Math.min(mapBounds.maxZ, nz));
      pos.y = stepUpY;

      const prevY = pos.y;
      const curH = isCrouching ? 1.25 : PLAYER_HEIGHT;
      vy = Math.max(-28, vy - GRAVITY * dt);
      let ny = pos.y + vy * dt;
      onGround = false;

      if (ny <= 0) { ny = 0; vy = 0; onGround = true; }

      for (const b of colliders) {
        if (!b.active) continue;
        const inXZ = pos.x + PLAYER_RADIUS > b.minX && pos.x - PLAYER_RADIUS < b.maxX &&
                     pos.z + PLAYER_RADIUS > b.minZ && pos.z - PLAYER_RADIUS < b.maxZ;
        if (!inXZ) continue;

        if (vy <= 0 && prevY >= b.maxY - 0.28 && ny <= b.maxY) {
          ny = b.maxY; vy = 0; onGround = true;
        } else if (vy > 0 && prevY + curH <= b.minY + 0.16 && ny + curH >= b.minY) {
          ny = b.minY - curH; vy = 0;
        }
      }
      pos.y = ny;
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

    // --- NAVIGATION ANTI-BUG & ANTI-CHEAT PAR ZONES DÉBLOQUÉES ---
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
        if (pointHitsWallXZ(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, y, 0.34)) return true;
      }
      return false;
    }

    function findNearestNavNode(x, y, z, openZones) {
      let best = null, bestScore = Infinity;
      for (const n of navNodes) {
        if (openZones && n.zone && !openZones.has(n.zone)) continue;
        const hDist = Math.hypot(n.x - x, n.z - z);
        const vDist = Math.abs(n.y - y);
        const blocked = (vDist < 1.2 && segmentHitsWallXZ(x, z, n.x, n.z, Math.min(y, n.y))) ? 14.0 : 0;
        const score = hDist + vDist * 6.5 + blocked;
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
      while (parent.get(step) && parent.get(step) !== startId) {
        step = parent.get(step);
      }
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
          : { id: pid, x: pStates[pid].x, y: pStates[pid].y || 0, z: pStates[pid].z }));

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
        }
        return;
      }

      // Spawn progressif adapté à la difficulté & aux manches de Boss blindés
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
        // Courbe de PV non linéaire après la manche 4 pour que les armes ne restent pas OP
        const expBoost = hostWave > 4 ? Math.pow(hostWave - 4, 1.45) * 28 : 0;
        const baseHp = Math.round((68 + (hostWave - 1) * 42 + expBoost) * diffCfg.hpMult);
        const baseSpd = (3.4 + Math.min(3.8, (hostWave - 1) * 0.27)) * diffCfg.spdMult;

        let hp = baseHp;
        let speed = baseSpd * (0.92 + Math.random() * 0.16);
        if (isBoss) {
          const coopBossScale = 1 + Math.max(0, activePlayers.length - 1) * 0.45;
          hp = Math.round(baseHp * diffCfg.bossHpMult * coopBossScale);
          speed = Math.min(7.8, baseSpd * 1.12);
        } else if (kind === "sprinter") {
          hp = Math.round(baseHp * 0.80);
          speed = Math.min(9.5, baseSpd * 1.68);
        } else if (kind === "slow") {
          hp = Math.round(baseHp * 1.50);
          speed = Math.max(1.1, baseSpd * 0.38);
        }

        const zid = `z_${hostWave}_${hostWaveSpawned}`;
        hostZombies.set(zid, {
          id: zid,
          variant: hostWaveSpawned % 2,
          kind,
          barId: barDef.id,
          phase: "approach",
          climbT: 0,
          ripAccum: 0,
          fromNodeId: barDef.entryNodeId,
          toNodeId: null,
          segStartX: barDef.innerPos.x,
          segStartY: 0,
          segStartZ: barDef.innerPos.z,
          segLen: 1,
          x: barDef.spawnPos.x + (Math.random() - 0.5) * 1.4,
          y: 0,
          z: barDef.spawnPos.z + (Math.random() - 0.5) * 1.4,
          yaw: 0,
          hp,
          maxHp: hp,
          speed,
          isBoss,
          slowUntil: 0,
          animState: "walk",
          lastCheckAt: nowPerf,
          lastCheckX: barDef.spawnPos.x,
          lastCheckZ: barDef.spawnPos.z
        });
        hostWaveSpawned++;
        const rawDelay = Math.max(380, 1380 - hostWave * 62) * diffCfg.spawnDelayMult;
        hostNextSpawnAt = nowPerf + Math.max(240, rawDelay);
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
          z.y = 0;
          if (dist <= 0.3) {
            z.x = barDef.outerPos.x; z.z = barDef.outerPos.z;
            z.phase = "rip"; z.ripAccum = 0;
          } else {
            z.x += (dx / dist) * Math.min(dist, spd * dt);
            z.z += (dz / dist) * Math.min(dist, spd * dt);
          }
          continue;
        }

        if (z.phase === "rip" && barDef) {
          const planks = barricadeCounts[z.barId] ?? 5;
          z.yaw = Math.atan2(-(barDef.x - z.x), -(barDef.z - z.z));
          z.y = 0;
          if (planks <= 0) {
            z.phase = "climb"; z.climbT = 0; z.animState = "climb";
          } else {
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
          z.y = Math.sin(z.climbT * Math.PI) * 0.95;
          z.yaw = Math.atan2(-(barDef.innerPos.x - barDef.outerPos.x), -(barDef.innerPos.z - barDef.outerPos.z));
          if (z.climbT >= 1) {
            z.y = 0;
            z.phase = "walk";
            z.animState = "walk";
            z.fromNodeId = barDef.entryNodeId;
            z.toNodeId = null;
            z.lastCheckAt = nowPerf;
            z.lastCheckX = z.x;
            z.lastCheckZ = z.z;
          }
          continue;
        }

        if (aliveTargets.length === 0) continue;
        let bestT = aliveTargets[0], bestD = Infinity;
        for (const t of aliveTargets) {
          const d = Math.hypot(t.x - z.x, t.z - z.z) + Math.abs(t.y - z.y) * 2.0;
          if (d < bestD) { bestD = d; bestT = t; }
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
              z.x += ((toN.x - z.x) / hDist) * s;
              z.z += ((toN.z - z.z) / hDist) * s;
              z.yaw = Math.atan2(-(toN.x - z.x), -(toN.z - z.z));
              z.animState = "walk";
            } else {
              z.x = toN.x; z.z = toN.z;
              const dy = toN.y - z.y;
              z.animState = "climb";
              if (Math.abs(dy) <= 0.12) {
                z.y = toN.y;
                z.fromNodeId = toN.id;
                z.toNodeId = null;
                z.animState = "walk";
              } else {
                z.y += Math.sign(dy) * Math.min(Math.abs(dy), Math.max(2.6, spd * 0.85) * dt);
              }
            }
          } else {
            const dx = toN.x - z.x;
            const dz = toN.z - z.z;
            const distXZ = Math.hypot(dx, dz);
            if (distXZ <= 0.28) {
              z.x = toN.x; z.y = toN.y; z.z = toN.z;
              z.fromNodeId = toN.id;
              z.toNodeId = null;
              z.animState = "walk";
            } else {
              const step = Math.min(distXZ, spd * dt);
              z.x += (dx / distXZ) * step;
              z.z += (dz / distXZ) * step;
              z.yaw = Math.atan2(-dx, -dz);
              z.animState = "walk";
              if (Math.abs(toN.y - z.segStartY) > 0.05) {
                const remFrac = Math.max(0, Math.min(1, 1 - (distXZ - step) / Math.max(0.1, z.segLen)));
                z.y = z.segStartY + (toN.y - z.segStartY) * remFrac;
              } else {
                z.y = toN.y;
              }
            }
          }
          continue;
        }

        const onSameSlope = Boolean(curNode?.isStair && tgtNode && curNode.id === tgtNode.id && Math.abs(bestT.y - z.y) < 1.35);
        const sameFloorClear = curNode && tgtNode &&
          Math.abs(bestT.y - z.y) < 0.75 &&
          (curNode.id === tgtNode.id || (Math.hypot(bestT.x - z.x, bestT.z - z.z) < 8.5 && curNode.zone === tgtNode.zone && Math.abs(curNode.y - tgtNode.y) < 0.3)) &&
          !segmentHitsWallXZ(z.x, z.z, bestT.x, bestT.z, z.y);

        if (sameFloorClear || onSameSlope) {
          const dx = bestT.x - z.x;
          const dz = bestT.z - z.z;
          const distXZ = Math.hypot(dx, dz) || 0.001;
          z.yaw = Math.atan2(-dx, -dz);
          z.animState = "walk";

          if (onSameSlope) {
            const dy = bestT.y - z.y;
            z.y += Math.sign(dy) * Math.min(Math.abs(dy), spd * 0.7 * dt);
          } else {
            z.y = curNode.y;
          }

          const step = Math.min(distXZ, spd * dt);
          const vx = (dx / distXZ) * step;
          const vz = (dz / distXZ) * step;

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
          const freshNode = findNearestNavNode(z.x, z.y, z.z, openZones);
          if (freshNode && Math.abs(freshNode.y - z.y) < 0.6) z.fromNodeId = freshNode.id;
        } else if (curNode && tgtNode) {
          const nextN = getNextPathNode(curNode.id, tgtNode.id, unlockedDoors);
          if (nextN && nextN.id !== curNode.id) {
            const distToCur = Math.hypot(curNode.x - z.x, curNode.z - z.z);
            const needsAlign = (Boolean(curNode.edgeClimb?.[nextN.id]) || Math.abs(nextN.y - curNode.y) > 0.2 || segmentHitsWallXZ(z.x, z.z, nextN.x, nextN.z, z.y)) && distToCur > 0.7;
            const chosen = needsAlign ? curNode : nextN;
            z.toNodeId = chosen.id;
            z.segStartX = z.x;
            z.segStartY = z.y;
            z.segStartZ = z.z;
            z.segLen = Math.max(0.2, Math.hypot(chosen.x - z.x, chosen.z - z.z));
          } else {
            const distToCur = Math.hypot(curNode.x - z.x, curNode.z - z.z);
            if (distToCur > 0.6) {
              z.toNodeId = curNode.id;
              z.segStartX = z.x; z.segStartY = z.y; z.segStartZ = z.z;
              z.segLen = distToCur;
            } else {
              const dx = bestT.x - z.x, dz = bestT.z - z.z;
              const d = Math.hypot(dx, dz) || 1;
              const side = (z.variant % 2 === 0 ? 1 : -1);
              const vx = ((dx / d) * 0.45 - (dz / d) * side * 0.85) * spd * dt;
              const vz = ((dz / d) * 0.45 + (dx / d) * side * 0.85) * spd * dt;
              if (!pointHitsWallXZ(z.x + vx, z.z, z.y)) z.x += vx;
              if (!pointHitsWallXZ(z.x, z.z + vz, z.y)) z.z += vz;
              z.yaw = Math.atan2(-vx, -vz);
            }
          }
        }

        if (nowPerf - z.lastCheckAt > 2400) {
          const moved = Math.hypot(z.x - z.lastCheckX, z.z - z.lastCheckZ);
          z.lastCheckAt = nowPerf;
          z.lastCheckX = z.x;
          z.lastCheckZ = z.z;
          if (moved < 0.30 && bestD > 2.0 && curNode) {
            const rescue = (tgtNode && getNextPathNode(curNode.id, tgtNode.id, unlockedDoors)) || curNode;
            z.x = rescue.x; z.y = rescue.y; z.z = rescue.z;
            z.fromNodeId = rescue.id;
            z.toNodeId = null;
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
            isBoss: z.isBoss,
            mapId: mapCfg.zombieTheme || "bunker",
            variant: z.variant,
            kind: z.kind
          });
          zm.position.set(z.x, z.y, z.z);
          scene.add(zm);
          zombieMeshes.set(zid, zm);
        }
        zm.visible = true;
        zm.userData.targetPos.set(z.x, z.y, z.z);
        zm.userData.targetYaw = z.yaw;
        zm.userData.state = z.animState;
        zm.userData.frozen = nowDate < (z.slowUntil || 0);
        if (z.isBoss) {
          zm.userData.hp = Math.max(0, z.hp);
          zm.userData.maxHp = z.maxHp;
        }
      }

      if (nowPerf - lastHostSimSync >= 140) {
        lastHostSimSync = nowPerf;
        const zOut = {};
        for (const [id, z] of hostZombies.entries()) {
          const entry = {
            id, v: z.variant, k: z.kind === "sprinter" ? "s" : (z.kind === "slow" ? "l" : "n"),
            x: Math.round(z.x * 10) / 10,
            y: Math.round(z.y * 10) / 10,
            z: Math.round(z.z * 10) / 10,
            yaw: Math.round(z.yaw * 100) / 100,
            st: z.animState,
            b: z.isBoss ? 1 : 0,
            f: nowDate < (z.slowUntil || 0) ? 1 : 0
          };
          if (z.isBoss) {
            entry.hp = Math.max(0, Math.round(z.hp));
            entry.mhp = Math.round(z.maxHp);
          }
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
        }
        ctx.updateData("", patch);
      }
    }

    async function triggerGameOver() {
      if (matchEnded) return;
      await ctx.updateData("", { phase: "ended" });

      if (ctx.isHost() && !recordSaved) {
        recordSaved = true;
        const stats = latestState?.stats || {};
        const roster = latestState?.roster || {};
        const names = Object.values(roster).map((p) => p.name);
        const getKills = (pid) => (pid === ctx.myId ? Math.max(myKills, stats[pid]?.kills || 0) : (stats[pid]?.kills || 0));
        const totalKills = Object.keys(roster).reduce((s, pid) => s + getKills(pid), 0);
        const wave = latestState?.wave || hostWave;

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
          const recId = `zm_${diffCfg.id}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
          ctx.saveRecord("zombies", recId, recPayload);
        }

        if (ctx.recordMatch) {
          ctx.recordMatch("zombies", {
            matchKey: `zm_${latestState?.matchId || Date.now()}`,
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
    }

    // --- SYNCHRO FIREBASE ---
    function handleStateUpdate(st) {
      if (!st) return;

      rematchAt = st.rematchAt || 0;
      rematchMapId = st.rematchMapId || mapCfg.id;
      rematchDiffId = st.rematchDiffId || diffCfg.id;
      if (!rematchAt) {
        rematchCdEl.classList.add("hidden");
        lastCdShown = null;
      }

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
            : `🧟 MANCHE ${st.wave}`,
          isBossWave ? "#ef4444" : "#facc15"
        );
        if (amInRoster && myStatus === "dead") {
          myStatus = "alive"; myHp = 100; myMaxHp = 100;
          perks = { revive: false, jugg: false, double: false, speed: false, stamina: false };
          weaponSlots = [makeWeaponSlot("m1911", false)]; activeSlot = 0;
          const sp = playerSpawns?.[0] || fallbackSpawn;
          pos.set(sp.x, sp.y, sp.z); myPoints = Math.max(myPoints, diffCfg.startPoints);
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
        const np = st.nukePos ? new THREE.Vector3(st.nukePos.x, st.nukePos.y || 0.5, st.nukePos.z) : pos.clone();
        vfx.spawnNukeShockwave(np);
        const hasBoss = [...zombieMeshes.values()].some((zm) => zm.visible && zm.userData.isBoss);
        showToast(
          hasBoss ? "☢️ KABOOOOOM ! +400 PTS (Les Boss résistent !)" : "☢️ KABOOOOOM ! +400 PTS !",
          "#4ade80"
        );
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
          vfx.spawnSparkleBurst(new THREE.Vector3(obj.def.x, 1.0, obj.def.z), 0xfacc15, 22);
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
          rm.position.set(ps.x, ps.y || 0, ps.z);
          scene.add(rm); remoteMeshes.set(pid, rm);
        }
        rm.visible = true;
        rm.userData.targetPos.set(ps.x, (ps.y || 0) + (ps.status === "down" ? -0.65 : 0), ps.z);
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

      if (!ctx.isHost()) {
        const zMap = st.zombies || {};
        const zIds = new Set(Object.keys(zMap));
        for (const [zid, zm] of zombieMeshes.entries()) {
          if (!zIds.has(zid)) {
            if (!waveChanged && st.phase === "playing") {
              triggerDoomZombieDeathAt(zm.position.clone(), Boolean(zm.userData.isBoss), false);
            }
            scene.remove(zm);
            zombieMeshes.delete(zid);
          }
        }
        for (const [zid, z] of Object.entries(zMap)) {
          let zm = zombieMeshes.get(zid);
          const kind = z.k === "s" ? "sprinter" : (z.k === "l" ? "slow" : "normal");
          const isB = Boolean(z.b || z.isBoss);
          if (!zm) {
            zm = createStyledZombieMesh({
              isBoss: isB,
              mapId: mapCfg.zombieTheme || "bunker",
              variant: z.v || 0,
              kind
            });
            zm.position.set(z.x, z.y || 0, z.z);
            scene.add(zm); zombieMeshes.set(zid, zm);
          }
          zm.visible = true;
          zm.userData.targetPos.set(z.x, z.y || 0, z.z);
          zm.userData.targetYaw = z.yaw || 0;
          zm.userData.state = z.st || "walk";
          zm.userData.frozen = Boolean(z.f || z.frozen);
          if (isB) {
            zm.userData.hp = z.hp ?? zm.userData.hp ?? 1;
            zm.userData.maxHp = z.mhp ?? zm.userData.maxHp ?? 1;
          }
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
          const g = new THREE.Group();
          g.position.set(d.x, (d.y || 0) + 0.85, d.z);
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: meta.hex }));
          const sp = createLabelSprite(meta.label, meta.color);
          sp.position.y = 1.0;
          g.add(orb, sp);
          g.userData = { drop: d, orb };
          scene.add(g); dropMeshes.set(did, g);
        }
      }

      // RÉCEPTION DES TIRS ALLIÉS : TRACEURS + FLASH CANON + IMPACTS + AUDIO SPATIALISÉ
      Object.values(st.tracers || {}).forEach((t) => {
        if (seenTracers.has(t.id) || t.fromId === ctx.myId) return;
        seenTracers.add(t.id);
        if (Date.now() - (t.ts || 0) < 1600) {
          const startPt = new THREE.Vector3(t.x1, t.y1, t.z1);
          const endPt = new THREE.Vector3(t.x2, t.y2, t.z2);
          const wDef = t.wId ? WEAPON_BY_ID[t.wId] : null;
          const isPap = Boolean(t.pap);

          vfx.spawnRemoteTracer(startPt, endPt, t.col, t.rad || 0.036);
          if ((t.pel || 1) > 1) {
            for (let k = 1; k < Math.min(4, t.pel); k++) {
              const jitterEnd = endPt.clone().add(new THREE.Vector3(
                (Math.random() - 0.5) * 1.1,
                (Math.random() - 0.5) * 0.9,
                (Math.random() - 0.5) * 1.1
              ));
              vfx.spawnRemoteTracer(startPt, jitterEnd, t.col, 0.022);
            }
          }

          gore.spawnRemoteMuzzleFlash(startPt, t.col, (t.rad || 0.032) * 32);

          if (t.sp && t.sp > 0) {
            vfx.spawnExplosion(endPt, t.sp * 0.55, t.col, t.spc || null);
            const expSp = computeSpatialParams(endPt);
            chaosAudio.playRemoteExplosion(expSp.dist, expSp.pan, t.spc === "vortex");
          } else {
            vfx.spawnImpact(endPt, false, t.col);
          }

          const shooterSp = computeSpatialParams(startPt);
          chaosAudio.playRemoteShot(shooterSp.dist, shooterSp.pan, wDef, isPap);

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

    const triggerCountdownRematch = () => {
      if (!ctx.isHost() || rematchAt > 0) return;
      ctx.updateData("", {
        rematchAt: serverNow() + 3100,
        rematchMapId: mapCfg.id,
        rematchDiffId: diffCfg.id
      });
    };
    const goSetup = () => {
      if (!ctx.isHost()) return;
      ctx.updateData("", { phase: "setup", rematchAt: 0 });
    };

    playBtn.addEventListener("click", requestLock);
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

    // --- BOUCLE 60 FPS ---
    let rafId = null, prevT = performance.now();
    let lastZombieBiteAt = 0;

    function animate(now) {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevT) / 1000);
      prevT = now;
      const nowDate = Date.now();

      animatedProps.forEach((fn) => fn(dt));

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
        myHp = Math.min(myMaxHp, myHp + 28 * dt);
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
          onGround = false;
          lastOnGroundAt = 0;
          isCrouching = false;
        }
        climbingLadder = movePlayer(mx * spd * dt, mz * spd * dt, dt, fwd, now);
        const tgtEye = myStatus === "down" ? EYE_DOWN : (isCrouching ? EYE_CROUCH : EYE_STAND);
        curEye += (tgtEye - curEye) * Math.min(1, dt * 16);
        camera.position.set(pos.x, pos.y + curEye, pos.z);
      } else {
        camera.position.set(pos.x, 9.5, pos.z);
      }

      kickPitch = Math.max(0, kickPitch - dt * 0.24);
      let shakeX = 0, shakeY = 0;
      if (now < camShakeUntil) {
        const sAmp = camShakeAmt * ((camShakeUntil - now) / 900);
        shakeX = (Math.random() - 0.5) * sAmp;
        shakeY = (Math.random() - 0.5) * sAmp;
      } else {
        camShakeAmt = 0;
      }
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
              if (repairPtsThisWave < MAX_REPAIR_PTS_PER_WAVE) {
                repairPtsThisWave += 10;
                addPoints(10);
              }
            }
          } else { repairHoldTime = 0; hudProgFill.style.width = "0%"; }
        } else if (near.kind === "door") {
          hudProgBar.classList.add("hidden");
          hudPromptTxt.textContent = `🔓 [E] Débloquer : ${near.def.name} (${near.def.cost} pts)`;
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
        if (myStatus === "alive" && Math.hypot(pos.x - dm.position.x, pos.z - dm.position.z) <= 1.75 && Math.abs(pos.y - (dm.position.y - 0.85)) < 1.8) {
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
            // Les Boss sont totalement immunisés à la Bombe Nucléaire
            for (const [zid, zm] of zombieMeshes.entries()) {
              if (zm.userData.isBoss) continue;
              sendZombieDamage(zid, 99999, false, "nuke");
            }
          }
        }
      }

      hostTickZombies(now, dt);

      // GROGNEMENTS / HURLEMENTS SPATIALISÉS DES ZOMBIES PROCHES
      if (!matchEnded && now >= nextZombieGroanAt && zombieMeshes.size > 0) {
        let closestZm = null;
        let closestD = 26;
        for (const zm of zombieMeshes.values()) {
          if (!zm.visible) continue;
          const d = zm.position.distanceTo(camera.position);
          const priorityDist = zm.userData.isBoss ? d * 0.65 : d;
          if (priorityDist < closestD) {
            closestD = priorityDist;
            closestZm = zm;
          }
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
          if (Math.hypot(zm.position.x - pos.x, zm.position.z - pos.z) <= reach && Math.abs(zm.position.y - pos.y) < 1.55) {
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
        clearTimeout(toastTimer); clearTimeout(hitmTimer); clearTimeout(hurtTimer); clearTimeout(flashTimer);
        vfx.dispose();
        gore.dispose();
        chaosAudio.dispose();
        renderer.dispose(); scene.clear();
      }
    };
  }

  // --- ÉCRAN DE SÉLECTION DE CARTE, DIFFICULTÉ & CLASSEMENTS PAR MODE ---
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
            <span class="zm-key"><strong>33 armes</strong> 3D + FX</span>
            <span class="zm-key"><strong>🩸 Gore DOOM</strong> & Audio 3D</span>
            <span class="zm-key"><strong>👹 Boss blindés</strong> immunes Nuke/Insta</span>
            <span class="zm-key"><strong>🪵 Barricades</strong> 5 planches</span>
            <span class="zm-key"><strong>E</strong> Acheter / Réparer</span>
          </div>
          <button type="button" id="zm-setup-fs" class="btn-ghost btn-mini">⛶ Plein écran</button>
        </div>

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

    root.querySelector("#zm-setup-fs")?.addEventListener("click", toggleFullscreen);

    root.querySelectorAll("[data-rectab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        recordTabDiff = btn.dataset.rectab;
        renderSetup();
      });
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
