import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";
import {
  createArticulatedZombie,
  createThirdPersonWeaponMesh,
  normalizePapLevel
} from "../estetik/zombies_models.js";

// --- MOTEUR AUDIO SPATIALISÉ BOOSTÉ (TIRS ALLIÉS + GROGNEMENTS + GORE DOOM) ---
export function createChaosAudioEngine() {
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
export function createDoomGoreFX(scene, terrainHeightFn) {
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

// --- SPRITES & MESHES JOUEURS / ZOMBIES ---
export function createLabelSprite(text, borderCol, bg = "rgba(10,14,26,0.92)", scaleX = 2.5) {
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

export function createAvatarFaceTexture(avatarUrl, name, color) {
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

export function createRemotePlayerMesh(info) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: info.color || "#fb5607" });
  const pantsMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.24), pantsMat);
  legL.position.set(-0.15, 0.34, 0);
  const legR = legL.clone(); legR.position.x = 0.15;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.34), bodyMat);
  torso.position.set(0, 1.02, 0);

  // Point d'ancrage pour afficher l'arme 3D tenue par l'allié
  const weaponAnchor = new THREE.Group();
  weaponAnchor.position.set(0.38, 0.98, -0.34);

  const faceTex = createAvatarFaceTexture(info.avatar, info.name, info.color);
  const sideMat = new THREE.MeshLambertMaterial({ color: info.color || "#334155" });
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.52, 0.52),
    [sideMat, sideMat, sideMat, sideMat, sideMat, new THREE.MeshBasicMaterial({ map: faceTex })]
  );
  head.position.set(0, 1.6, 0);
  const tag = createLabelSprite(info.name, info.color);
  tag.position.y = 2.3;
  const helpTag = createLabelSprite("🆘 À TERRE — [E] RÉANIMER", "#ef4444", "rgba(60,10,10,0.94)");
  helpTag.position.y = 1.65;
  helpTag.visible = false;

  g.add(legL, legR, torso, head, weaponAnchor, tag, helpTag);
  g.userData = {
    legL, legR, torso, head, weaponAnchor, helpTag,
    weaponCache: new Map(),
    weaponMesh: null,
    curWeaponKey: "",
    targetPos: new THREE.Vector3(),
    targetYaw: 0,
    status: "alive",
    phase: 0,
    shootKick: 0
  };
  return g;
}

export function setRemotePlayerWeapon(rm, wId, papInput = 0) {
  if (!rm?.userData?.weaponAnchor) return;
  const id = wId || "m1911";
  const papLvl = normalizePapLevel(papInput);
  const key = `${id}_p${papLvl}`;
  if (rm.userData.curWeaponKey === key) return;

  rm.userData.curWeaponKey = key;
  const cache = rm.userData.weaponCache;
  if (rm.userData.weaponMesh) rm.userData.weaponMesh.visible = false;

  if (!cache.has(key)) {
    const mesh = createThirdPersonWeaponMesh(id, papLvl);
    rm.userData.weaponAnchor.add(mesh);
    cache.set(key, mesh);
  }
  const active = cache.get(key);
  active.visible = true;
  rm.userData.weaponMesh = active;
}

export function createStyledZombieMesh({ isBoss, mapId, variant, kind }) {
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
