import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";
import {
  WEAPONS,
  WEAPON_BY_ID,
  getWeaponStats,
  createThirdPersonWeaponMesh
} from "../estetik/zombies_models.js";
import { pickWeightedBoxWeapon } from "./config.js";
import { createLabelSprite } from "./fx_chaos.js";

export const BOX_COST = 950;
const BOX_ROLL_MS = 3600;
const BOX_CLAIM_MS = 10500;
const BOX_TEDDY_MS = 3400;

// Probabilité d'apparition du Nounours selon le nombre de tirages effectués sur le même spot
function getTeddyChance(rollsAtSpot) {
  if (rollsAtSpot < 3) return 0;      // 3 premiers tirages garantis sans Nounours
  if (rollsAtSpot === 3) return 0.18;
  if (rollsAtSpot === 4) return 0.35;
  if (rollsAtSpot === 5) return 0.55;
  return 0.85;
}

// Sélection du spot initial : zone "start" (index 0) forcée en Difficile / Impossible
export function pickInitialBoxSpotIdx(mapId, diffId, spotCount = 4) {
  if (diffId === "difficile" || diffId === "impossible") return 0;
  return Math.floor(Math.random() * Math.max(1, spotCount));
}

function makeQuestionTex(bg = "#4a2c11", fg = "#facc15") {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = "#2b1707"; g.lineWidth = 8;
  g.strokeRect(4, 4, 120, 120);
  g.fillStyle = fg; g.font = "900 84px 'Segoe UI', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("?", 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTeddyBearMesh() {
  const g = new THREE.Group();
  const furMat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b });
  const snoutMat = new THREE.MeshLambertMaterial({ color: 0xd4a373 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff1133 });
  const bowMat = new THREE.MeshLambertMaterial({ color: 0xdc2626 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), furMat);
  body.scale.set(1.0, 1.15, 0.9);
  body.position.y = 0.28;

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), snoutMat);
  belly.position.set(0, 0.27, 0.14);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 10), furMat);
  head.position.y = 0.62;

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), snoutMat);
  snout.position.set(0, 0.58, 0.17);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), new THREE.MeshBasicMaterial({ color: 0x111827 }));
  nose.position.set(0, 0.61, 0.24);

  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), furMat);
  earL.position.set(-0.16, 0.78, 0);
  const earR = earL.clone(); earR.position.x = 0.16;

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
  eyeL.position.set(-0.075, 0.66, 0.17);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.075;

  const bow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.05), bowMat);
  bow.position.set(0, 0.45, 0.19);

  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.16, 4, 6), furMat);
  armL.position.set(-0.24, 0.40, 0.06); armL.rotation.z = 0.75; armL.rotation.x = -0.4;
  const armR = armL.clone(); armR.position.x = 0.24; armR.rotation.z = -0.75;

  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.16, 4, 6), furMat);
  legL.position.set(-0.12, 0.10, 0.12); legL.rotation.x = Math.PI / 2;
  const legR = legL.clone(); legR.position.x = 0.12;

  g.add(body, belly, head, snout, nose, earL, earR, eyeL, eyeR, bow, armL, armR, legL, legR);
  g.scale.setScalar(1.25);
  return g;
}

// Micro-synthé local pour les clics de roulette casino & le rire du Nounours
function createBoxAudio() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };

  function tick(pitch = 720) {
    const a = ensure(); if (!a) return;
    const now = a.currentTime;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.55, now + 0.045);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g); g.connect(a.destination);
    osc.start(now); osc.stop(now + 0.055);
  }

  function teddyLaugh() {
    const a = ensure(); if (!a) return;
    const now = a.currentTime;
    // "Hi-hi-hi-ha-haaa !" sinistre façon boîte COD
    const notes = [880, 988, 784, 932, 698, 523, 392];
    notes.forEach((f, i) => {
      const d = i * 0.13;
      const osc = a.createOscillator();
      const g = a.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f, now + d);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + d + 0.12);
      g.gain.setValueAtTime(0.001, now + d);
      g.gain.linearRampToValueAtTime(0.18, now + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + d + 0.14);
      osc.connect(g); g.connect(a.destination);
      osc.start(now + d); osc.stop(now + d + 0.16);
    });
  }

  function teleportWhoosh() {
    const a = ensure(); if (!a) return;
    const now = a.currentTime;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(1400, now + 0.45);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.50);
    osc.connect(g); g.connect(a.destination);
    osc.start(now); osc.stop(now + 0.52);
  }

  function dispose() {
    if (ac && ac.state !== "closed") ac.close().catch(() => {});
    ac = null;
  }

  return { tick, teddyLaugh, teleportWhoosh, dispose };
}

export function createMysteryBox(G) {
  const spots = Array.isArray(G.boxSpots) ? G.boxSpots : [];
  if (spots.length === 0) {
    return {
      sync() {},
      update() {},
      hostTick() {},
      findNearestBoxInteract() { return null; },
      handleInteract() { return false; },
      dispose() {}
    };
  }

  const boxAudio = createBoxAudio();
  const getNow = () => (typeof G.serverNow === "function" ? G.serverNow() : Date.now());

  // --- CONSTRUCTION DU COFFRE 3D ARTICULÉ ---
  const chestGroup = new THREE.Group();
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x6b3e1b });
  const darkTrimMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const qMat = new THREE.MeshLambertMaterial({ map: makeQuestionTex() });

  // Socle de terrain sous le coffre (pour épouser les pentes sans léviter)
  const plinthMesh = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.3, 1.28), darkTrimMat);
  plinthMesh.position.y = -0.64;
  chestGroup.add(plinthMesh);

  // Corps du coffre (ajouté à worldMeshes pour le raycast)
  const baseBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.22, 0.86, 1.06),
    [woodMat, woodMat, woodMat, woodMat, qMat, qMat]
  );
  baseBox.position.y = 0.43;
  chestGroup.add(baseBox);
  G.worldMeshes.push(baseBox);

  // Coins métalliques & fermoirs dorés
  [-1.08, 1.08].forEach((cx) => {
    [-0.50, 0.50].forEach((cz) => {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.88, 0.10), darkTrimMat);
      corner.position.set(cx, 0.44, cz);
      chestGroup.add(corner);
    });
  });
  [-0.65, 0.65].forEach((cx) => {
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 1.12), goldMat);
    clasp.position.set(cx, 0.78, 0);
    chestGroup.add(clasp);
  });

  // Lueur intérieure dorée quand le coffre s'ouvre
  const innerGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfde047, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending
  });
  const innerGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.02, 0.88), innerGlowMat);
  innerGlow.rotation.x = -Math.PI / 2;
  innerGlow.position.y = 0.865;
  chestGroup.add(innerGlow);

  const boxLight = new THREE.PointLight(0xfacc15, 0, 16, 1.5);
  boxLight.position.set(0, 1.45, 0);
  chestGroup.add(boxLight);

  // Couvercle articulé sur charnière arrière (z = -0.53)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.86, -0.53);
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.18, 1.12), woodMat);
  lidMesh.position.set(0, 0.09, 0.53);
  const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.06, 1.16), goldMat);
  lidTrim.position.set(0, 0.02, 0.53);
  lidPivot.add(lidMesh, lidTrim);
  chestGroup.add(lidPivot);

  // Pilier lumineux vers le ciel (repère l'emplacement actif sur toute la map)
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.48, 34, 10, 1, true), beamMat);
  skyBeam.position.y = 17.2;
  chestGroup.add(skyBeam);

  // Panneau flottant
  const signSprite = createLabelSprite(`🎁 BOÎTE MYSTÈRE (${BOX_COST})`, "#facc15", "rgba(12,16,28,0.92)", 3.1);
  signSprite.position.y = 2.35;
  chestGroup.add(signSprite);

  // Pivot d'affichage de l'arme en roulette ou du Nounours
  const displayPivot = new THREE.Group();
  displayPivot.position.set(0, 0.9, 0);
  displayPivot.visible = false;
  chestGroup.add(displayPivot);

  const teddyMesh = createTeddyBearMesh();
  teddyMesh.visible = false;
  displayPivot.add(teddyMesh);

  const previewCache = new Map();
  let shownPreviewMesh = null;
  let resultLabelSprite = null;

  G.scene.add(chestGroup);

  // Collider dynamique unique qui suit la boîte active
  const boxCollider = {
    minX: -1, maxX: 1, minY: 0, maxY: 1.2, minZ: -1, maxZ: 1, active: true
  };
  G.colliders.push(boxCollider);

  // --- SOCLES INACTIFS AUX AUTRES EMPLACEMENTS ---
  const padGroups = spots.map((sp) => {
    const pg = new THREE.Group();
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.12, 1.15),
      new THREE.MeshLambertMaterial({ color: 0x1e293b })
    );
    pad.position.y = 0.06;
    const border = new THREE.Mesh(
      new THREE.BoxGeometry(2.36, 0.04, 1.21),
      new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.55 })
    );
    border.position.y = 0.13;
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), new THREE.MeshBasicMaterial({
      map: makeQuestionTex("#0f172a", "#475569"), transparent: true, opacity: 0.75
    }));
    mark.rotation.x = -Math.PI / 2;
    mark.position.y = 0.14;
    pg.add(pad, border, mark);
    pg.position.set(sp.x, sp.y, sp.z);
    pg.rotation.y = sp.rotY || 0;
    G.scene.add(pg);
    return pg;
  });

  // --- ÉTAT SYNCHRONISÉ ---
  let state = {
    spotIdx: 0,
    rollsAtSpot: 0,
    status: "idle", // "idle" | "rolling" | "ready" | "teddy"
    ownerId: "",
    ownerName: "",
    weaponId: "",
    isTeddy: false,
    startedAt: 0,
    readyAt: 0,
    expiresAt: 0,
    nextSpotIdx: 0,
    rollId: ""
  };

  let appliedSpotIdx = -1;
  let lastRollIdPlayed = "";
  let lastTeddyLaughRollId = "";
  let lastRefundRollId = "";
  let lastFinalLabelRollId = "";
  let rouletteNextSwapAt = 0;
  let rouletteTickCount = 0;
  let lidAngle = 0;

  const roulettePool = WEAPONS.filter((w) => w.id !== "m1911");

  function setActiveSpotPosition(idx) {
    const safeIdx = ((idx % spots.length) + spots.length) % spots.length;
    const sp = spots[safeIdx];
    const prevIdx = appliedSpotIdx;
    appliedSpotIdx = safeIdx;

    chestGroup.position.set(sp.x, sp.y, sp.z);
    chestGroup.rotation.y = sp.rotY || 0;
    plinthMesh.visible = Boolean(sp.onTerrain);

    const rotated = Math.abs(Math.sin(sp.rotY || 0)) > 0.5;
    const hw = rotated ? 0.58 : 1.14;
    const hd = rotated ? 1.14 : 0.58;
    boxCollider.minX = sp.x - hw;
    boxCollider.maxX = sp.x + hw;
    boxCollider.minY = sp.onTerrain ? sp.y - 0.5 : sp.y;
    boxCollider.maxY = sp.y + 1.15;
    boxCollider.minZ = sp.z - hd;
    boxCollider.maxZ = sp.z + hd;
    boxCollider.active = true;

    padGroups.forEach((pg, i) => { pg.visible = i !== safeIdx; });

    if (prevIdx !== -1 && prevIdx !== safeIdx) {
      boxAudio.teleportWhoosh();
      G.vfx.spawnSparkleBurst(new THREE.Vector3(sp.x, sp.y + 0.9, sp.z), 0xfacc15, 28);
      G.hud.showToast(`🎁 La Boîte Mystère s'est téléportée : ${sp.name} !`, "#facc15");
    }
  }

  function showWeaponPreview(wId) {
    teddyMesh.visible = false;
    if (shownPreviewMesh) shownPreviewMesh.visible = false;
    if (!wId) return;
    if (!previewCache.has(wId)) {
      const m = createThirdPersonWeaponMesh(wId, 0, false);
      m.scale.setScalar(1.25);
      // Centre approximativement le modèle au-dessus du coffre
      m.position.set(0, 0, 0.22);
      displayPivot.add(m);
      previewCache.set(wId, m);
    }
    shownPreviewMesh = previewCache.get(wId);
    shownPreviewMesh.visible = true;
  }

  function clearResultLabel() {
    if (resultLabelSprite) {
      chestGroup.remove(resultLabelSprite);
      resultLabelSprite.material.map?.dispose();
      resultLabelSprite.material.dispose();
      resultLabelSprite = null;
    }
  }

  function setResultLabel(text, borderCol) {
    clearResultLabel();
    resultLabelSprite = createLabelSprite(text, borderCol, "rgba(12,16,28,0.94)", 3.5);
    resultLabelSprite.position.set(0, 2.95, 0);
    chestGroup.add(resultLabelSprite);
  }

  function getEffectivePhase(nowDate) {
    if (state.status === "idle") return "idle";
    if (nowDate < (state.readyAt || 0)) return "rolling";
    if (state.isTeddy) {
      return nowDate < (state.expiresAt || 0) ? "teddy" : "idle";
    }
    return nowDate < (state.expiresAt || 0) ? "ready" : "idle";
  }

  function sync(remoteBox) {
    if (!remoteBox || typeof remoteBox.spotIdx !== "number") {
      if (appliedSpotIdx === -1) setActiveSpotPosition(0);
      return;
    }
    state = { ...state, ...remoteBox };
    if (appliedSpotIdx !== state.spotIdx) {
      setActiveSpotPosition(state.spotIdx);
    }

    // Joue le jingle dès qu'un nouveau tirage démarre (pour tous les joueurs proches)
    if (state.rollId && state.rollId !== lastRollIdPlayed && state.status !== "idle") {
      lastRollIdPlayed = state.rollId;
      rouletteNextSwapAt = 0;
      rouletteTickCount = 0;
      clearResultLabel();
      const sp = spots[appliedSpotIdx];
      if (sp) {
        const dist = Math.hypot(G.pos.x - sp.x, G.pos.z - sp.z);
        const w = WEAPON_BY_ID[state.weaponId];
        const isWonder = Boolean(w && (w.rarity === "miracle" || w.rarity === "epic" || w.cat === "Tourelle"));
        if (dist < 32) G.fx.mysteryBox(isWonder);
      }
    }
  }

  function update(dt, nowDate) {
    const phase = getEffectivePhase(nowDate);
    const sp = spots[appliedSpotIdx];
    if (!sp) return;

    const wantLid = phase === "idle" ? 0 : -Math.PI * 0.62;
    lidAngle += (wantLid - lidAngle) * Math.min(1, dt * 8);
    lidPivot.rotation.x = lidAngle;

    if (phase === "idle") {
      displayPivot.visible = false;
      teddyMesh.visible = false;
      if (shownPreviewMesh) shownPreviewMesh.visible = false;
      clearResultLabel();
      boxLight.intensity = Math.max(0, boxLight.intensity - dt * 30);
      innerGlowMat.opacity = 0.18 + Math.sin(nowDate * 0.004) * 0.06;
      beamMat.opacity = 0.14;
      beamMat.color.setHex(0xfacc15);
      signSprite.visible = true;
      return;
    }

    signSprite.visible = false;
    displayPivot.visible = true;

    if (phase === "rolling") {
      const t = Math.max(0, Math.min(1, (nowDate - state.startedAt) / BOX_ROLL_MS));
      const easeOut = 1 - Math.pow(1 - t, 3);
      displayPivot.position.y = 0.72 + easeOut * 1.18;
      displayPivot.rotation.y += dt * (4.5 - t * 2.2);
      boxLight.intensity = 18 + t * 24;
      boxLight.color.setHex(0xfacc15);
      innerGlowMat.opacity = 0.65 + Math.sin(nowDate * 0.02) * 0.2;
      beamMat.opacity = 0.28;

      // Roulette qui ralentit progressivement façon machine à sous
      if (nowDate >= rouletteNextSwapAt) {
        const stepMs = 75 + Math.pow(t, 2.2) * 260;
        rouletteNextSwapAt = nowDate + stepMs;
        rouletteTickCount++;
        const randW = roulettePool[Math.floor(Math.random() * roulettePool.length)];
        showWeaponPreview(randW.id);
        const dist = Math.hypot(G.pos.x - sp.x, G.pos.z - sp.z);
        if (dist < 24) boxAudio.tick(580 + (rouletteTickCount % 6) * 75);
      }
      return;
    }

    if (phase === "teddy") {
      if (shownPreviewMesh) shownPreviewMesh.visible = false;
      teddyMesh.visible = true;
      const t = Math.max(0, Math.min(1, (nowDate - state.readyAt) / BOX_TEDDY_MS));

      // Rire + remboursement unique + annonce dès l'apparition du Nounours
      if (state.rollId !== lastTeddyLaughRollId) {
        lastTeddyLaughRollId = state.rollId;
        boxAudio.teddyLaugh();
        setResultLabel("🧸 NOUNOURS ! LA BOÎTE S'ENVOLE !", "#ef4444");
        G.vfx.spawnSparkleBurst(new THREE.Vector3(sp.x, sp.y + 1.5, sp.z), 0xef4444, 26);
        if (state.ownerId === G.ctx.myId && state.rollId !== lastRefundRollId) {
          lastRefundRollId = state.rollId;
          G.myPoints += BOX_COST;
          G.syncMyStats();
          G.hud.showToast("🧸 NOUNOURS ! +950 pts remboursés — La Boîte déménage !", "#ef4444");
        } else {
          G.hud.showToast("🧸 NOUNOURS ! La Boîte Mystère change d'emplacement !", "#ef4444");
        }
      }

      // Le Nounours s'envole dans le faisceau rouge vers le ciel
      displayPivot.position.y = 1.9 + Math.pow(t, 1.8) * 7.5;
      displayPivot.rotation.y += dt * (4 + t * 14);
      boxLight.intensity = 34 * (1 - t * 0.6);
      boxLight.color.setHex(0xef4444);
      beamMat.color.setHex(0xef4444);
      beamMat.opacity = 0.42 * (1 - t * 0.5);
      return;
    }

    // phase === "ready" : l'arme gagnée flotte et attend d'être récupérée
    const wDef = WEAPON_BY_ID[state.weaponId] || WEAPONS[0];
    showWeaponPreview(wDef.id);
    if (state.rollId !== lastFinalLabelRollId) {
      lastFinalLabelRollId = state.rollId;
      const isWonder = wDef.rarity === "miracle" || wDef.rarity === "epic" || wDef.cat === "Tourelle";
      setResultLabel(`${isWonder ? "🌟" : "🎁"} ${wDef.name} (${wDef.cat})`, wDef.tr || "#facc15");
      G.vfx.spawnSparkleBurst(new THREE.Vector3(sp.x, sp.y + 1.5, sp.z), wDef.tr || "#facc15", isWonder ? 28 : 16);
      if (state.ownerId === G.ctx.myId && isWonder) {
        G.hud.triggerScreenFlash("power", "rgba(250,204,21,0.42)");
      }
    }

    const remMs = Math.max(0, state.expiresAt - nowDate);
    const sinkFrac = remMs < 3000 ? (1 - remMs / 3000) : 0;
    displayPivot.position.y = 1.92 - sinkFrac * 1.05 + Math.sin(nowDate * 0.005) * 0.06;
    displayPivot.rotation.y += dt * 1.9;
    boxLight.intensity = 26 * (1 - sinkFrac * 0.7);
    boxLight.color.setHex(new THREE.Color(wDef.tr || "#facc15").getHex());
    beamMat.opacity = 0.26 * (1 - sinkFrac * 0.5);
  }

  function hostTick(nowDate) {
    if (!G.ctx.isHost() || G.matchEnded) return;
    if (state.status === "idle") return;

    if (nowDate >= (state.expiresAt || 0)) {
      if (state.isTeddy) {
        const nextIdx = typeof state.nextSpotIdx === "number" ? state.nextSpotIdx : ((state.spotIdx + 1) % spots.length);
        G.ctx.setData("mysteryBox", {
          spotIdx: nextIdx,
          rollsAtSpot: 0,
          status: "idle",
          ownerId: "",
          ownerName: "",
          weaponId: "",
          isTeddy: false,
          startedAt: 0,
          readyAt: 0,
          expiresAt: 0,
          nextSpotIdx: nextIdx,
          rollId: ""
        });
      } else {
        G.ctx.setData("mysteryBox", {
          spotIdx: state.spotIdx,
          rollsAtSpot: state.rollsAtSpot || 0,
          status: "idle",
          ownerId: "",
          ownerName: "",
          weaponId: "",
          isTeddy: false,
          startedAt: 0,
          readyAt: 0,
          expiresAt: 0,
          nextSpotIdx: state.spotIdx,
          rollId: ""
        });
      }
    }
  }

  function findNearestBoxInteract() {
    const sp = spots[appliedSpotIdx];
    if (!sp) return null;
    const distXZ = Math.hypot(G.pos.x - sp.x, G.pos.z - sp.z);
    const distY = Math.abs(G.pos.y - sp.y);

    if (distXZ < 3.4 && distY < 2.2) {
      const nowDate = getNow();
      const phase = getEffectivePhase(nowDate);
      return {
        kind: "mystery_box",
        phase,
        spot: sp,
        state: { ...state },
        remSec: Math.max(0, Math.ceil(((state.expiresAt || 0) - nowDate) / 1000))
      };
    }

    // Si le joueur s'approche d'un socle vide, on l'informe que la boîte est ailleurs
    for (let i = 0; i < spots.length; i++) {
      if (i === appliedSpotIdx) continue;
      const other = spots[i];
      if (Math.hypot(G.pos.x - other.x, G.pos.z - other.z) < 2.6 && Math.abs(G.pos.y - other.y) < 1.8) {
        return { kind: "mystery_box_empty", spot: other };
      }
    }
    return null;
  }

  function startRoll() {
    if (!G.spendPoints(BOX_COST)) return;

    const heldIds = new Set(G.weaponSlots.map((w) => w.id));
    const willAddNewSlot = G.weaponSlots.length < 2;
    const otherSlotIsTurret = willAddNewSlot
      ? G.weaponSlots.some((w) => w.isTurret)
      : G.weaponSlots.some((w, i) => i !== G.activeSlot && w.isTurret);

    const pool = WEAPONS.filter((w) => {
      if (w.id === "m1911" || heldIds.has(w.id)) return false;
      if (otherSlotIsTurret && w.isTurret) return false;
      return true;
    });

    const picked = pickWeightedBoxWeapon(pool, G.recentBoxIds);
    G.recentBoxIds.push(picked.id);
    if (G.recentBoxIds.length > 4) G.recentBoxIds.shift();

    const curRolls = state.rollsAtSpot || 0;
    const isTeddy = spots.length > 1 && Math.random() < getTeddyChance(curRolls);

    let nextSpotIdx = state.spotIdx;
    if (isTeddy && spots.length > 1) {
      const others = spots.map((_, i) => i).filter((i) => i !== state.spotIdx);
      nextSpotIdx = others[Math.floor(Math.random() * others.length)];
    }

    const nowDate = getNow();
    const readyAt = nowDate + BOX_ROLL_MS;
    const expiresAt = readyAt + (isTeddy ? BOX_TEDDY_MS : BOX_CLAIM_MS);

    const nextPayload = {
      spotIdx: state.spotIdx,
      rollsAtSpot: isTeddy ? curRolls : curRolls + 1,
      status: "rolling",
      ownerId: G.ctx.myId,
      ownerName: G.ctx.myPseudo || "Joueur",
      weaponId: isTeddy ? "" : picked.id,
      isTeddy,
      startedAt: nowDate,
      readyAt,
      expiresAt,
      nextSpotIdx,
      rollId: `bx_${G.ctx.myId}_${nowDate}`
    };

    state = nextPayload;
    G.ctx.setData("mysteryBox", nextPayload);
    G.hud.showToast("🎰 BOÎTE MYSTÈRE — Tirage en cours...", "#facc15");
  }

  function claimWeapon() {
    const wDef = WEAPON_BY_ID[state.weaponId];
    if (!wDef) return;

    const eff = getWeaponStats(wDef.id, 0);
    const newSlot = {
      id: eff.id,
      pap: 0,
      ammo: eff.mag,
      reserve: eff.res,
      magMax: eff.mag,
      resMax: eff.res,
      isTurret: Boolean(eff.isTurret),
      deployedGid: null,
      deployedAt: 0
    };

    const willAddNewSlot = G.weaponSlots.length < 2;
    let replacedTurret = false;
    if (willAddNewSlot) {
      G.weaponSlots.push(newSlot);
      G.activeSlot = 1;
    } else {
      const oldSlot = G.weaponSlots[G.activeSlot];
      if (oldSlot?.deployedGid) {
        G.ctx.setData(`gadgets/${oldSlot.deployedGid}`, null);
        G.activeGadgets.delete(oldSlot.deployedGid);
        replacedTurret = true;
      }
      G.weaponSlots[G.activeSlot] = newSlot;
    }

    G.reloadUntil = 0;
    G.fx.buy();
    G.hud.updateWeaponUI();
    G.syncMyPose(true);

    const idlePayload = {
      spotIdx: state.spotIdx,
      rollsAtSpot: state.rollsAtSpot || 0,
      status: "idle",
      ownerId: "",
      ownerName: "",
      weaponId: "",
      isTeddy: false,
      startedAt: 0,
      readyAt: 0,
      expiresAt: 0,
      nextSpotIdx: state.spotIdx,
      rollId: ""
    };
    state = idlePayload;
    G.ctx.setData("mysteryBox", idlePayload);

    const isWonder = wDef.rarity === "miracle" || wDef.rarity === "epic" || wDef.cat === "Tourelle";
    G.hud.showToast(
      `${isWonder ? "🌟 ARME ÉQUIPÉE : " : "🎁 ÉQUIPÉE : "}${wDef.name} (${wDef.cat})${replacedTurret ? " • Ancienne tourelle démontée" : ""} !`,
      wDef.tr || "#facc15"
    );
  }

  function handleInteract(target) {
    if (!target) return false;
    if (target.kind === "mystery_box_empty") {
      G.hud.showToast("📦 La Boîte Mystère est ailleurs — suis le pilier doré dans le ciel !", "#94a3b8");
      return true;
    }
    if (target.kind !== "mystery_box") return false;

    const nowDate = getNow();
    const phase = getEffectivePhase(nowDate);

    if (phase === "idle") {
      startRoll();
      return true;
    }
    if (phase === "ready") {
      if (state.ownerId === G.ctx.myId) {
        claimWeapon();
      } else {
        G.hud.showToast(`⏳ Cette arme est réservée à ${state.ownerName} !`, "#facc15");
      }
      return true;
    }
    if (phase === "rolling") {
      G.hud.showToast("🎰 Patiente ! La boîte est déjà en train de tourner...", "#facc15");
      return true;
    }
    return true;
  }

  function dispose() {
    clearResultLabel();
    G.scene.remove(chestGroup);
    padGroups.forEach((pg) => G.scene.remove(pg));
    boxCollider.active = false;
    boxAudio.dispose();
  }

  setActiveSpotPosition(0);

  return {
    sync,
    update,
    hostTick,
    findNearestBoxInteract,
    handleInteract,
    dispose
  };
}
