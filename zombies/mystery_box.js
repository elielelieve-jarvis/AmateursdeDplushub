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
const BOX_TROLL_MS = 4600;

// Probabilité d'apparition du Maxi Pénis (aussi rare voire plus rare qu'une arme parmi 44)
function getTrollChance(rollsAtSpot) {
  if (rollsAtSpot < 3) return 0;      // 3 premiers tirages garantis sans déménagement
  if (rollsAtSpot < 8) return 0.02;   // 2 % (tirages 4 à 8)
  if (rollsAtSpot < 14) return 0.04;  // 4 % (tirages 9 à 14)
  return 0.07;                        // 7 % max au-delà de 14 tirages au même spot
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

// =========================================================
// MODÈLE 3D DU MAXI PÉNIS + MAIN ANIMÉE + JET BLANC DE PROPULSION
// =========================================================
function createMaxiPhallusRig() {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1b894 });
  const skinDarkMat = new THREE.MeshLambertMaterial({ color: 0xdf9f78 });
  const tipMat = new THREE.MeshLambertMaterial({ color: 0xe67e96 });
  const handMat = new THREE.MeshLambertMaterial({ color: 0xe8b08a });
  const cuffMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const whiteGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.94, depthWrite: false
  });

  // Base (bourses)
  const ballGeo = new THREE.SphereGeometry(0.24, 12, 10);
  const ballL = new THREE.Mesh(ballGeo, skinDarkMat);
  ballL.position.set(-0.19, 0.16, 0.06);
  ballL.scale.set(1.0, 1.12, 1.0);
  const ballR = new THREE.Mesh(ballGeo, skinDarkMat);
  ballR.position.set(0.19, 0.16, 0.06);
  ballR.scale.set(1.0, 1.12, 1.0);
  group.add(ballL, ballR);

  // Corps & gland (groupe qui gonfle pendant l'action)
  const shaftGroup = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.195, 1.08, 14), skinMat);
  shaft.position.y = 0.68;

  // Veine stylisée en relief
  const vein = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.025, 0.88, 6), skinDarkMat);
  vein.position.set(0.06, 0.66, 0.175);
  vein.rotation.z = -0.06;

  // Couronne + gland
  const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.042, 8, 16), tipMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.y = 1.22;

  const glans = new THREE.Mesh(new THREE.SphereGeometry(0.215, 14, 12), tipMat);
  glans.scale.set(1.0, 1.22, 1.0);
  glans.position.y = 1.36;

  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0x9d174d }));
  slit.position.set(0, 1.59, 0.02);

  shaftGroup.add(shaft, vein, ridge, glans, slit);
  group.add(shaftGroup);

  // Main enroulée autour du fût qui coulisse de haut en bas
  const handPivot = new THREE.Group();
  handPivot.position.set(0, 0.62, 0);

  const gripRing = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.062, 8, 14), handMat);
  gripRing.rotation.x = Math.PI / 2;

  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.18, 4, 6), handMat);
    f.rotation.z = Math.PI / 2;
    f.position.set(0.02, -0.10 + i * 0.068, 0.215);
    handPivot.add(f);
  }
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.24), handMat);
  palm.position.set(0.24, 0, 0.02);
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.14, 4, 6), handMat);
  thumb.position.set(0.12, 0.14, -0.18);
  thumb.rotation.set(0.4, 0, 0.7);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.34, 8), cuffMat);
  wrist.rotation.z = Math.PI / 2;
  wrist.position.set(0.45, -0.02, 0.02);

  handPivot.add(gripRing, palm, thumb, wrist);
  group.add(handPivot);

  // Jet blanc propulsif sortant du sommet au climax
  const jetGroup = new THREE.Group();
  jetGroup.position.set(0, 1.62, 0);
  jetGroup.visible = false;

  const jetGeo = new THREE.CylinderGeometry(0.22, 0.065, 1.0, 10, 1, true);
  jetGeo.translate(0, 0.5, 0);
  const jetBeam = new THREE.Mesh(jetGeo, whiteGlowMat);

  const jetCoreGeo = new THREE.CylinderGeometry(0.09, 0.035, 1.0, 8, 1, true);
  jetCoreGeo.translate(0, 0.5, 0);
  const jetCore = new THREE.Mesh(jetCoreGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));

  const splashCrown = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.075, 6, 14),
    whiteGlowMat
  );
  splashCrown.rotation.x = Math.PI / 2;
  splashCrown.position.y = 0.08;

  jetGroup.add(jetBeam, jetCore, splashCrown);
  group.add(jetGroup);

  group.scale.setScalar(1.32);
  return { group, shaftGroup, handPivot, jetGroup, jetBeam, jetCore, splashCrown };
}

// Micro-synthé local : roulette casino, va-et-vient accéléré, tir blanc & téléportation
function createBoxAudio() {
  let ac = null;
  let noiseBuf = null;

  const ensure = () => {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        const len = Math.floor(ac.sampleRate * 1.0);
        noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
        const ch = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      }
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

  function strokeTick(intensity = 0.5) {
    const a = ensure(); if (!a || !noiseBuf) return;
    const now = a.currentTime;
    const src = a.createBufferSource();
    src.buffer = noiseBuf;
    const bp = a.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(420 + intensity * 720, now);
    bp.frequency.exponentialRampToValueAtTime(190 + intensity * 240, now + 0.065);
    bp.Q.value = 3.2;
    const g = a.createGain();
    g.gain.setValueAtTime(0.18 + intensity * 0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    src.connect(bp); bp.connect(g); g.connect(a.destination);
    src.start(now, Math.random() * 0.4, 0.08);

    // Petit couinement comique qui monte en fréquence
    const osc = a.createOscillator();
    const og = a.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(175 + intensity * 260, now);
    osc.frequency.exponentialRampToValueAtTime(240 + intensity * 380, now + 0.055);
    og.gain.setValueAtTime(0.10, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(og); og.connect(a.destination);
    osc.start(now); osc.stop(now + 0.065);
  }

  function climaxBlast() {
    const a = ensure(); if (!a || !noiseBuf) return;
    const now = a.currentTime;

    // Pression + gros geyser liquide + envolée vers le ciel
    const src = a.createBufferSource();
    src.buffer = noiseBuf;
    const flt = a.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(1600, now);
    flt.frequency.exponentialRampToValueAtTime(320, now + 0.95);
    flt.Q.value = 1.6;
    const ng = a.createGain();
    ng.gain.setValueAtTime(0.55, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    src.connect(flt); flt.connect(ng); ng.connect(a.destination);
    src.start(now, 0, 1.0);

    const osc = a.createOscillator();
    const og = a.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.55);
    osc.frequency.exponentialRampToValueAtTime(260, now + 1.05);
    og.gain.setValueAtTime(0.24, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    osc.connect(og); og.connect(a.destination);
    osc.start(now); osc.stop(now + 1.12);
  }

  function teleportWhoosh() {
    const a = ensure(); if (!a) return;
    const now = a.currentTime;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(1350, now + 0.42);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    osc.connect(g); g.connect(a.destination);
    osc.start(now); osc.stop(now + 0.48);
  }

  function dispose() {
    if (ac && ac.state !== "closed") ac.close().catch(() => {});
    ac = null;
  }

  return { tick, strokeTick, climaxBlast, teleportWhoosh, dispose };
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
  const chestVisualGroup = new THREE.Group(); // Se soulève dans le jet blanc sans casser les coordonnées du spot
  chestGroup.add(chestVisualGroup);

  const woodMat = new THREE.MeshLambertMaterial({ color: 0x6b3e1b });
  const darkTrimMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const goldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const qMat = new THREE.MeshLambertMaterial({ map: makeQuestionTex() });

  // Socle fixe au sol
  const plinthMesh = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.3, 1.28), darkTrimMat);
  plinthMesh.position.y = -0.64;
  chestGroup.add(plinthMesh);

  // Corps du coffre
  const baseBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.22, 0.86, 1.06),
    [woodMat, woodMat, woodMat, woodMat, qMat, qMat]
  );
  baseBox.position.y = 0.43;
  chestVisualGroup.add(baseBox);
  G.worldMeshes.push(baseBox);

  [-1.08, 1.08].forEach((cx) => {
    [-0.50, 0.50].forEach((cz) => {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.88, 0.10), darkTrimMat);
      corner.position.set(cx, 0.44, cz);
      chestVisualGroup.add(corner);
    });
  });
  [-0.65, 0.65].forEach((cx) => {
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 1.12), goldMat);
    clasp.position.set(cx, 0.78, 0);
    chestVisualGroup.add(clasp);
  });

  const innerGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfde047, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending
  });
  const innerGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.02, 0.88), innerGlowMat);
  innerGlow.rotation.x = -Math.PI / 2;
  innerGlow.position.y = 0.865;
  chestVisualGroup.add(innerGlow);

  const boxLight = new THREE.PointLight(0xfacc15, 0, 18, 1.5);
  boxLight.position.set(0, 1.45, 0);
  chestVisualGroup.add(boxLight);

  // Couvercle articulé sur charnière arrière
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.86, -0.53);
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.18, 1.12), woodMat);
  lidMesh.position.set(0, 0.09, 0.53);
  const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.06, 1.16), goldMat);
  lidTrim.position.set(0, 0.02, 0.53);
  lidPivot.add(lidMesh, lidTrim);
  chestVisualGroup.add(lidPivot);

  // Pilier lumineux vers le ciel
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

  // Pivot d'affichage de l'arme en roulette ou du Maxi Pénis
  const displayPivot = new THREE.Group();
  displayPivot.position.set(0, 0.9, 0);
  displayPivot.visible = false;
  chestVisualGroup.add(displayPivot);

  const phallusRig = createMaxiPhallusRig();
  phallusRig.group.visible = false;
  displayPivot.add(phallusRig.group);

  const previewCache = new Map();
  let shownPreviewMesh = null;
  let resultLabelSprite = null;

  // Projectiles blancs qui transportent la boîte en arc de cercle vers le nouveau spot !
  const dropGeo = new THREE.SphereGeometry(0.24, 8, 8);
  const dropMatBase = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96 });
  const flightDrops = [];

  G.scene.add(chestGroup);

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
    status: "idle",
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
  let hasSyncedOnce = false;
  let lastRollIdPlayed = "";
  let lastTrollStartRollId = "";
  let lastClimaxRollId = "";
  let lastRefundRollId = "";
  let lastFinalLabelRollId = "";
  let rouletteNextSwapAt = 0;
  let rouletteTickCount = 0;
  let strokePhase = 0;
  let lastStrokeHalf = 0;
  let lidAngle = 0;

  const roulettePool = WEAPONS.filter((w) => w.id !== "m1911");

  function resetChestVisualTransform() {
    chestVisualGroup.position.set(0, 0, 0);
    chestVisualGroup.rotation.set(0, 0, 0);
    chestVisualGroup.scale.set(1, 1, 1);
  }

  function spawnWhiteArcStream(fromSpot, toSpot) {
    const p0 = new THREE.Vector3(fromSpot.x, fromSpot.y + 2.4, fromSpot.z);
    const p2 = new THREE.Vector3(toSpot.x, toSpot.y + 1.2, toSpot.z);
    const dist = p0.distanceTo(p2);
    const p1 = p0.clone().lerp(p2, 0.5);
    p1.y = Math.max(p0.y, p2.y) + Math.min(22, Math.max(10, dist * 0.42));

    const nowMs = performance.now();
    // 26 gouttes/comètes blanches qui volent en arc vers la nouvelle destination
    for (let i = 0; i < 26; i++) {
      const mat = dropMatBase.clone();
      const mesh = new THREE.Mesh(dropGeo, mat);
      const isHead = i === 0;
      const sc = isHead ? 2.4 : (0.55 + Math.random() * 1.15);
      mesh.scale.set(sc, sc * 1.35, sc);
      mesh.position.copy(p0);
      G.scene.add(mesh);

      const jitter = new THREE.Vector3(
        (Math.random() - 0.5) * (isHead ? 0 : 1.6),
        (Math.random() - 0.5) * (isHead ? 0 : 1.4),
        (Math.random() - 0.5) * (isHead ? 0 : 1.6)
      );
      flightDrops.push({
        mesh,
        mat,
        p0: p0.clone(),
        p1: p1.clone().add(jitter),
        p2: p2.clone(),
        bornAt: nowMs + i * 38,
        dur: 1350 + Math.random() * 250,
        isHead
      });
    }
  }

  function updateFlightDrops(nowPerf) {
    for (let i = flightDrops.length - 1; i >= 0; i--) {
      const d = flightDrops[i];
      if (nowPerf < d.bornAt) {
        d.mesh.visible = false;
        continue;
      }
      d.mesh.visible = true;
      const t = (nowPerf - d.bornAt) / d.dur;
      if (t >= 1) {
        if (d.isHead) {
          G.vfx.spawnSparkleBurst(d.p2, 0xffffff, 26);
        }
        G.scene.remove(d.mesh);
        d.mat.dispose();
        flightDrops.splice(i, 1);
        continue;
      }
      const u = 1 - t;
      d.mesh.position.set(
        u * u * d.p0.x + 2 * u * t * d.p1.x + t * t * d.p2.x,
        u * u * d.p0.y + 2 * u * t * d.p1.y + t * t * d.p2.y,
        u * u * d.p0.z + 2 * u * t * d.p1.z + t * t * d.p2.z
      );
      d.mat.opacity = t > 0.8 ? (1 - t) * 4.5 : 0.94;
    }
  }

  function setActiveSpotPosition(idx, silent = false) {
    const safeIdx = ((idx % spots.length) + spots.length) % spots.length;
    const sp = spots[safeIdx];
    const prevIdx = appliedSpotIdx;
    appliedSpotIdx = safeIdx;

    chestGroup.position.set(sp.x, sp.y, sp.z);
    chestGroup.rotation.y = sp.rotY || 0;
    plinthMesh.visible = Boolean(sp.onTerrain);
    resetChestVisualTransform();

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

    if (!silent && prevIdx !== -1 && prevIdx !== safeIdx) {
      boxAudio.teleportWhoosh();
      G.vfx.spawnSparkleBurst(new THREE.Vector3(sp.x, sp.y + 0.9, sp.z), 0xffffff, 28);
      G.hud.showToast(`💦 La Boîte Mystère a atterri : ${sp.name} !`, "#facc15");
    }
  }

  function showWeaponPreview(wId) {
    phallusRig.group.visible = false;
    phallusRig.jetGroup.visible = false;
    if (shownPreviewMesh) shownPreviewMesh.visible = false;
    if (!wId) return;
    if (!previewCache.has(wId)) {
      const m = createThirdPersonWeaponMesh(wId, 0, false);
      m.scale.setScalar(1.25);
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
    resultLabelSprite = createLabelSprite(text, borderCol, "rgba(12,16,28,0.94)", 3.8);
    resultLabelSprite.position.set(0, 3.1, 0);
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
      if (appliedSpotIdx === -1) setActiveSpotPosition(0, true);
      return;
    }
    const isFirstSync = !hasSyncedOnce;
    hasSyncedOnce = true;

    state = { ...state, ...remoteBox };
    if (appliedSpotIdx !== state.spotIdx) {
      setActiveSpotPosition(state.spotIdx, isFirstSync);
    }

    if (state.rollId && state.rollId !== lastRollIdPlayed && state.status !== "idle") {
      lastRollIdPlayed = state.rollId;
      rouletteNextSwapAt = 0;
      rouletteTickCount = 0;
      strokePhase = 0;
      lastStrokeHalf = 0;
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
    updateFlightDrops(performance.now());

    const phase = getEffectivePhase(nowDate);
    const sp = spots[appliedSpotIdx];
    if (!sp) return;

    const wantLid = phase === "idle" ? 0 : -Math.PI * 0.62;
    lidAngle += (wantLid - lidAngle) * Math.min(1, dt * 8);
    lidPivot.rotation.x = lidAngle;

    if (phase === "idle") {
      resetChestVisualTransform();
      displayPivot.visible = false;
      phallusRig.group.visible = false;
      phallusRig.jetGroup.visible = false;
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
      resetChestVisualTransform();
      const t = Math.max(0, Math.min(1, (nowDate - state.startedAt) / BOX_ROLL_MS));
      const easeOut = 1 - Math.pow(1 - t, 3);
      displayPivot.position.y = 0.72 + easeOut * 1.18;
      displayPivot.rotation.y += dt * (4.5 - t * 2.2);
      boxLight.intensity = 18 + t * 24;
      boxLight.color.setHex(0xfacc15);
      innerGlowMat.opacity = 0.65 + Math.sin(nowDate * 0.02) * 0.2;
      beamMat.opacity = 0.28;
      beamMat.color.setHex(0xfacc15);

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
      phallusRig.group.visible = true;
      const t = Math.max(0, Math.min(1, (nowDate - state.readyAt) / BOX_TROLL_MS));

      // Début de la séquence Maxi Pénis + remboursement unique
      if (state.rollId !== lastTrollStartRollId) {
        lastTrollStartRollId = state.rollId;
        strokePhase = 0;
        lastStrokeHalf = 0;
        setResultLabel("🍆 OH NON ! LE MAXI CHIBRE !", "#f472b6");
        G.vfx.spawnSparkleBurst(new THREE.Vector3(sp.x, sp.y + 1.4, sp.z), 0xf472b6, 22);
        if (state.ownerId === G.ctx.myId && state.rollId !== lastRefundRollId) {
          lastRefundRollId = state.rollId;
          G.myPoints += BOX_COST;
          G.syncMyStats();
          G.hud.showToast("🍆 MAXI CHIBRE ! +950 pts remboursés — Ça va gicler !", "#f472b6");
        } else {
          G.hud.showToast("🍆 MAXI CHIBRE dans la boîte ! Elle va bientôt s'envoler !", "#f472b6");
        }
      }

      if (t < 0.62) {
        // Phase 1 : va-et-vient accéléré + gonflement + vibrations du coffre
        const p = t / 0.62;
        displayPivot.position.y = 0.85 + Math.min(1, p * 2.5) * 0.45;
        displayPivot.rotation.y += dt * (1.2 + p * 1.4);

        const speed = 13 + p * 28;
        strokePhase += dt * speed;
        const halfIdx = Math.floor(strokePhase / Math.PI);
        if (halfIdx !== lastStrokeHalf) {
          lastStrokeHalf = halfIdx;
          const dist = Math.hypot(G.pos.x - sp.x, G.pos.z - sp.z);
          if (dist < 30) boxAudio.strokeTick(p);
        }

        phallusRig.handPivot.position.y = 0.64 + Math.sin(strokePhase) * 0.30;
        phallusRig.handPivot.rotation.z = Math.sin(strokePhase) * 0.14;
        phallusRig.shaftGroup.scale.set(1 + p * 0.16, 1 + p * 0.18, 1 + p * 0.16);
        phallusRig.group.rotation.z = Math.sin(strokePhase * 0.5) * (0.04 + p * 0.09);
        phallusRig.jetGroup.visible = false;

        // Le coffre tremble de plus en plus juste avant le climax
        if (p > 0.65) {
          const vib = (p - 0.65) * 0.14;
          chestVisualGroup.position.set(
            (Math.random() - 0.5) * vib,
            0,
            (Math.random() - 0.5) * vib
          );
        } else {
          chestVisualGroup.position.set(0, 0, 0);
        }

        boxLight.color.setHex(0xf472b6);
        boxLight.intensity = 20 + p * 22;
        beamMat.color.setHex(0xf472b6);
        beamMat.opacity = 0.25 + p * 0.20;
      } else {
        // Phase 2 : CLIMAX — Tir blanc propulsif qui emporte la boîte vers le nouveau spot !
        const c = (t - 0.62) / 0.38;
        if (state.rollId !== lastClimaxRollId) {
          lastClimaxRollId = state.rollId;
          boxAudio.climaxBlast();
          setResultLabel("💦 PROPULSION LACTÉE ! LA BOÎTE S'ENVOLE !", "#ffffff");
          G.vfx.spawnSparkleBurst(new THREE.Vector3(sp.x, sp.y + 2.2, sp.z), 0xffffff, 36);
          const dist = Math.hypot(G.pos.x - sp.x, G.pos.z - sp.z);
          if (dist < 20) G.triggerCamShake(0.032, 480);

          const nextIdx = typeof state.nextSpotIdx === "number" ? state.nextSpotIdx : ((appliedSpotIdx + 1) % spots.length);
          const nextSpot = spots[nextIdx] || spots[0];
          spawnWhiteArcStream(sp, nextSpot);
        }

        phallusRig.handPivot.position.y = 0.52;
        phallusRig.jetGroup.visible = true;
        const jetHeight = 1.5 + Math.min(1, c * 3.5) * 18.0;
        const pulse = 1 + Math.sin(nowDate * 0.05) * 0.22;
        phallusRig.jetBeam.scale.set(pulse * (1.2 + c * 0.6), jetHeight, pulse * (1.2 + c * 0.6));
        phallusRig.jetCore.scale.set(pulse, jetHeight, pulse);
        phallusRig.splashCrown.scale.setScalar(1 + c * 3.2);

        // Le coffre entier décolle dans le jet blanc vers le ciel
        const liftY = Math.pow(c, 1.55) * 15.5;
        chestVisualGroup.position.set(0, liftY, 0);
        chestVisualGroup.rotation.y = c * Math.PI * 3.5;
        chestVisualGroup.rotation.z = Math.sin(c * Math.PI) * 0.25;
        const shrink = c > 0.72 ? Math.max(0.05, 1 - (c - 0.72) / 0.28) : 1.0;
        chestVisualGroup.scale.setScalar(shrink);

        boxLight.color.setHex(0xffffff);
        boxLight.intensity = 46 * (1 - c * 0.7);
        beamMat.color.setHex(0xffffff);
        beamMat.opacity = 0.58 * (1 - c * 0.65);
      }
      return;
    }

    // phase === "ready" : l'arme gagnée flotte et attend d'être récupérée
    resetChestVisualTransform();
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
    beamMat.color.setHex(0xfacc15);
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
    const isTeddy = spots.length > 1 && Math.random() < getTrollChance(curRolls);

    let nextSpotIdx = state.spotIdx;
    if (isTeddy && spots.length > 1) {
      const others = spots.map((_, i) => i).filter((i) => i !== state.spotIdx);
      nextSpotIdx = others[Math.floor(Math.random() * others.length)];
    }

    const nowDate = getNow();
    const readyAt = nowDate + BOX_ROLL_MS;
    const expiresAt = readyAt + (isTeddy ? BOX_TROLL_MS : BOX_CLAIM_MS);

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
    flightDrops.forEach((d) => {
      G.scene.remove(d.mesh);
      d.mat.dispose();
    });
    flightDrops.length = 0;
    dropGeo.dispose();
    dropMatBase.dispose();
    G.scene.remove(chestGroup);
    padGroups.forEach((pg) => G.scene.remove(pg));
    boxCollider.active = false;
    boxAudio.dispose();
  }

  setActiveSpotPosition(0, true);

  return {
    sync,
    update,
    hostTick,
    findNearestBoxInteract,
    handleInteract,
    dispose
  };
}
