import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";
import {
  PAP_TIERS,
  normalizePapLevel,
  getWeaponStats
} from "../estetik/zombies_models.js";
import { computeWeaponHitDamage } from "./config.js";
import { createLabelSprite } from "./fx_chaos.js";

const TURRET_DEPLOY_MS = 3000;

const TURRET_META = {
  mortar: { icon: "💣", name: "MORTIER",    color: "#f97316" },
  burst:  { icon: "🔥", name: "RAFALE",     color: "#2dd4bf" },
  pierce: { icon: "⚡", name: "PERFORANTE", color: "#c084fc" }
};

const TURRET_TURN_CFG = {
  mortar: { yaw: 1.05, pitch: 0.85, scanSpeed: 0.55, scanArc: 0.95 },
  pierce: { yaw: 1.85, pitch: 1.50, scanSpeed: 0.85, scanArc: 1.15 },
  burst:  { yaw: 2.75, pitch: 2.25, scanSpeed: 1.15, scanArc: 1.25 }
};

function safeNum(v, fallback = 0) {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}
function round1(v, fallback = 0) {
  return Math.round(safeNum(v, fallback) * 10) / 10;
}
function round2(v, fallback = 0) {
  return Math.round(safeNum(v, fallback) * 100) / 100;
}
function safeFire(promise) {
  if (promise && typeof promise.catch === "function") promise.catch(() => {});
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function stepAngle(cur, target, maxStep) {
  const diff = wrapAngle(target - cur);
  if (Math.abs(diff) <= maxStep) return { val: wrapAngle(target), rem: 0 };
  return { val: wrapAngle(cur + Math.sign(diff) * maxStep), rem: Math.abs(diff) - maxStep };
}

function stepLinear(cur, target, maxStep) {
  const diff = target - cur;
  if (Math.abs(diff) <= maxStep) return { val: target, rem: 0 };
  return { val: cur + Math.sign(diff) * maxStep, rem: Math.abs(diff) - maxStep };
}

function isObjectActuallyVisible(obj) {
  let cur = obj;
  while (cur) {
    if (cur.visible === false) return false;
    cur = cur.parent;
  }
  return true;
}

export function makeWeaponSlot(wId, papInput = 0) {
  const pap = normalizePapLevel(papInput);
  const eff = getWeaponStats(wId, pap);
  return {
    id: eff.id,
    pap,
    ammo: eff.mag,
    reserve: eff.res,
    magMax: eff.mag,
    resMax: eff.res,
    isTurret: Boolean(eff.isTurret),
    deployedGid: null,
    deployedAt: 0
  };
}

export function createCombatGadgets(G) {
  const raycaster = new THREE.Raycaster();
  const losRaycaster = new THREE.Raycaster();
  const downRaycaster = new THREE.Raycaster();
  const laserRaycaster = new THREE.Raycaster();
  const gadgetRuntime = new Map();

  // Slots rotatifs anti-spam pour zones de feu, mines et soins réseau
  let firezoneSlotIdx = 0;
  let lastFirezoneAt = 0;
  let mineSlotIdx = 0;
  let lastHealNetAt = 0;
  const recentlyRemovedGadgets = new Map(); // gid -> ts (évite résurrection avant ack Firebase)

  const tmpOrigin = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpTarget = new THREE.Vector3();

  // --- HOLOGRAMME DE PLACEMENT AU SOL FAÇON COD ---
  const previewGroup = new THREE.Group();
  const previewRingMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false
  });
  const previewFillMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false
  });
  const previewRing = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.64, 24), previewRingMat);
  previewRing.rotation.x = -Math.PI / 2;
  const previewDisc = new THREE.Mesh(new THREE.CircleGeometry(0.46, 20), previewFillMat);
  previewDisc.rotation.x = -Math.PI / 2;
  const previewPillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.34, 0.85, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
  );
  previewPillar.position.y = 0.44;
  const previewArrow = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 4), previewRingMat);
  previewArrow.rotation.x = -Math.PI / 2;
  previewArrow.position.set(0, 0.14, -0.78);
  previewGroup.add(previewRing, previewDisc, previewPillar, previewArrow);
  previewGroup.visible = false;
  G.scene.add(previewGroup);

  const previewState = { valid: false, x: 0, y: 0, z: 0 };

  function removeGadgetLocallyAndRemote(gid) {
    recentlyRemovedGadgets.set(gid, Date.now());
    G.activeGadgets.delete(gid);
    gadgetRuntime.delete(gid);
    const gm = G.gadgetMeshes.get(gid);
    if (gm) {
      G.scene.remove(gm);
      G.gadgetMeshes.delete(gid);
    }
    safeFire(G.ctx.setData(`gadgets/${gid}`, null));
  }

  function getVisibleWorldHits(rc) {
    return rc.intersectObjects(G.worldMeshes, false).filter((h) => h.object && isObjectActuallyVisible(h.object));
  }

  function hasLineOfSight(fromPt, toPt) {
    const dir = toPt.clone().sub(fromPt);
    const dist = dir.length();
    if (dist < 0.4) return true;
    losRaycaster.set(fromPt, dir.normalize());
    losRaycaster.far = dist;
    const hits = getVisibleWorldHits(losRaycaster);
    return hits.length === 0 || hits[0].distance >= dist - 0.35;
  }

  function getOrCreateRuntime(gid, gd) {
    let rt = gadgetRuntime.get(gid);
    if (!rt) {
      rt = {
        nextTick: 0,
        burstLeft: 0,
        yaw: typeof gd?.yaw === "number" && Number.isFinite(gd.yaw) ? gd.yaw : 0,
        pitch: -0.04,
        scanPhase: Math.random() * Math.PI * 2,
        locked: false,
        wasLocked: false,
        hasTarget: false,
        lastTargetId: null,
        laserTimer: 0,
        lastBeamLen: 12,
        lastTracerAt: 0
      };
      gadgetRuntime.set(gid, rt);
    }
    return rt;
  }

  function computeTurretPlacement() {
    const origin = G.camera.position.clone();
    const baseDir = new THREE.Vector3();
    G.camera.getWorldDirection(baseDir);

    raycaster.set(origin, baseDir);
    raycaster.far = 5.5;
    const wHits = getVisibleWorldHits(raycaster);

    let rawX, rawZ;
    if (wHits.length > 0) {
      const safeDist = Math.max(1.35, wHits[0].distance - 0.65);
      const pt = origin.clone().addScaledVector(baseDir, safeDist);
      rawX = pt.x;
      rawZ = pt.z;
    } else {
      const horiz = new THREE.Vector3(baseDir.x, 0, baseDir.z);
      if (horiz.lengthSq() < 0.001) horiz.set(-Math.sin(G.yaw), 0, -Math.cos(G.yaw));
      horiz.normalize();
      rawX = G.pos.x + horiz.x * 2.6;
      rawZ = G.pos.z + horiz.z * 2.6;
    }

    const x = Math.max(G.mapBounds.minX + 0.85, Math.min(G.mapBounds.maxX - 0.85, safeNum(rawX, G.pos.x)));
    const z = Math.max(G.mapBounds.minZ + 0.85, Math.min(G.mapBounds.maxZ - 0.85, safeNum(rawZ, G.pos.z)));
    const groundY = G.getTerrainY(x, z);

    let y = groundY;
    downRaycaster.set(
      new THREE.Vector3(x, Math.max(G.pos.y + 1.4, groundY + 1.4), z),
      new THREE.Vector3(0, -1, 0)
    );
    downRaycaster.far = 14;
    const floorHits = getVisibleWorldHits(downRaycaster);
    if (floorHits.length > 0) {
      const hitY = floorHits[0].point.y;
      if (hitY <= G.pos.y + 0.9 && hitY >= groundY - 0.25) y = Math.max(groundY, hitY);
    }

    const blockedByWall = G.physics.pointHitsWallXZ(x, z, y, 0.48);
    const tooHighOrLow = Math.abs(y - G.pos.y) > 2.2;
    const tooClose = Math.hypot(x - G.pos.x, z - G.pos.z) < 0.95;
    const valid = !blockedByWall && !tooHighOrLow && !tooClose;

    return { valid, x, y, z };
  }

  function updateTurretPreview(nowDate) {
    const s = G.curSlot();
    const d = G.curDef();
    const shouldShow = Boolean(
      G.isLocked &&
      !G.matchEnded &&
      G.myStatus === "alive" &&
      !G.isRepairingNow &&
      !G.perkAnim?.isPlaying() &&
      d?.isTurret &&
      !s?.deployedGid
    );

    previewGroup.visible = shouldShow;
    if (!shouldShow) {
      previewState.valid = false;
      return;
    }

    const place = computeTurretPlacement();
    previewState.valid = place.valid;
    previewState.x = place.x;
    previewState.y = place.y;
    previewState.z = place.z;

    previewGroup.position.set(place.x, place.y + 0.08, place.z);
    previewGroup.rotation.y = G.yaw;

    const pulse = 0.94 + Math.sin(nowDate * 0.008) * 0.06;
    previewRing.scale.setScalar(pulse);

    const colHex = place.valid ? 0x22c55e : 0xef4444;
    previewRingMat.color.setHex(colHex);
    previewFillMat.color.setHex(colHex);
    previewPillar.material.color.setHex(colHex);
  }

  function switchWeapon(idx) {
    if (G.weaponSlots.length < 2) return;
    const next = (idx + G.weaponSlots.length) % G.weaponSlots.length;
    if (next === G.activeSlot) return;
    G.activeSlot = next;
    G.reloadUntil = 0;
    G.hud.updateWeaponUI();
    G.syncMyPose(true);
  }

  function startReload() {
    const s = G.curSlot(), d = G.curDef();
    if (d.isTurret || G.perkAnim?.isPlaying()) return;
    if (performance.now() < G.reloadUntil || s.ammo >= s.magMax || s.reserve <= 0) return;
    G.reloadDur = (G.perks.speed ? d.rel * 0.5 : d.rel) * 1000;
    G.reloadUntil = performance.now() + G.reloadDur;
    G.hud.updateWeaponUI();
  }

  function clearMyDeployedTurret() {
    let removed = false;
    G.weaponSlots.forEach((sl) => {
      if (sl.deployedGid) {
        removeGadgetLocallyAndRemote(sl.deployedGid);
        sl.deployedGid = null;
        sl.deployedAt = 0;
        removed = true;
      }
    });
    const fallbackId = `tur_${G.ctx.myId}`;
    if (G.activeGadgets.has(fallbackId)) {
      removeGadgetLocallyAndRemote(fallbackId);
      removed = true;
    }
    return removed;
  }

  function deployTurret(def, papLvl, slot) {
    const place = computeTurretPlacement();
    if (!place.valid) {
      G.hud.showToast("❌ Impossible de poser la tourelle ici (obstacle ou pente) !", "#ef4444");
      return;
    }

    const gid = `tur_${G.ctx.myId}`;
    const now = Date.now();
    const readyAt = now + TURRET_DEPLOY_MS;
    const tType = def.turretType || "burst";

    const payload = {
      id: gid,
      kind: "turret",
      turretType: tType,
      wId: def.id,
      ownerId: G.ctx.myId,
      ownerName: G.ctx.myPseudo || "Allié",
      x: round1(place.x),
      y: round1(place.y),
      z: round1(place.z),
      yaw: round2(G.yaw),
      dmg: Math.round(safeNum(def.dmg, 32)),
      rpm: safeNum(def.rpm, 78),
      pierce: def.pierce || 1,
      splash: def.splash || 0,
      range: def.range || 24,
      burstCount: def.burstCount || 1,
      pap: normalizePapLevel(papLvl),
      permanent: true,
      bornAt: now,
      readyAt,
      expAt: 0
    };

    recentlyRemovedGadgets.delete(gid);
    slot.deployedGid = gid;
    slot.deployedAt = now;
    gadgetRuntime.delete(gid);
    G.activeGadgets.set(gid, payload);
    safeFire(G.ctx.setData(`gadgets/${gid}`, payload));

    const endPt = new THREE.Vector3(place.x, place.y + 0.5, place.z);
    const origin = G.camera.position.clone();
    const baseDir = new THREE.Vector3();
    G.camera.getWorldDirection(baseDir);
    const muzzleStart = origin.clone().addScaledVector(baseDir, 0.72);
    G.vfx.spawnShotFX(muzzleStart, endPt, def, papLvl);
    G.fx.shoot(def, papLvl);

    if (G.weaponSlots.length > 1) {
      const gunIdx = G.weaponSlots.findIndex((sl, idx) => idx !== G.activeSlot && !sl.isTurret);
      if (gunIdx >= 0) G.activeSlot = gunIdx;
    }

    G.hud.updateWeaponUI();
    G.syncMyPose(true);

    const meta = TURRET_META[tType] || TURRET_META.burst;
    G.hud.showToast(
      `⏳ ${meta.icon} ${def.displayName} : déploiement (3s)... [E] dessus pour la déplacer !`,
      papLvl > 0 ? PAP_TIERS[papLvl].accent : meta.color
    );
  }

  function deployGadget(kind, pt, def, pap, customId = null, customDurMs = null) {
    const now = Date.now();
    let gid = customId;

    if (!gid) {
      if (kind === "firezone") {
        // Max 2 zones de feu rotatives par joueur + délai 350 ms anti-flood
        if (now - lastFirezoneAt < 350) return;
        lastFirezoneAt = now;
        firezoneSlotIdx = (firezoneSlotIdx + 1) % 2;
        gid = `fz_${G.ctx.myId}_${firezoneSlotIdx}`;
      } else if (kind === "mine") {
        // Max 4 mines rotatives par joueur
        mineSlotIdx = (mineSlotIdx + 1) % 4;
        gid = `mn_${G.ctx.myId}_${mineSlotIdx}`;
      } else {
        gid = `g_${kind}_${G.ctx.myId}_${now}_${Math.random().toString(36).slice(2, 5)}`;
      }
    }

    const px = safeNum(pt?.x, G.pos.x);
    const pz = safeNum(pt?.z, G.pos.z);
    const clampedX = Math.max(G.mapBounds.minX + 0.6, Math.min(G.mapBounds.maxX - 0.6, px));
    const clampedZ = Math.max(G.mapBounds.minZ + 0.6, Math.min(G.mapBounds.maxZ - 0.6, pz));
    const groundY = G.getTerrainY(clampedX, clampedZ);
    const gy = Math.max(groundY, Math.min(groundY + 12, safeNum(pt?.y, groundY)));

    const durMap = { monkey: 4200, mine: 45000, firezone: 5000, orbital: 950 };
    const dur = customDurMs ?? durMap[kind] ?? 5000;
    const payload = {
      id: gid,
      kind,
      ownerId: G.ctx.myId,
      x: round1(clampedX),
      y: round1(gy),
      z: round1(clampedZ),
      dmg: Math.max(10, Math.round(safeNum(computeWeaponHitDamage(def, G.perks.double, false), 120))),
      splash: safeNum(def?.splash, 5.0),
      pap: normalizePapLevel(pap),
      bornAt: now,
      expAt: now + dur
    };

    recentlyRemovedGadgets.delete(gid);
    safeFire(G.ctx.setData(`gadgets/${gid}`, payload));
    if (kind === "monkey") G.fx.monkeyChime();
    else if (kind === "mine") G.fx.mineBeep();
  }

  function makeTurretLabelText(gd) {
    const tType = gd.turretType || "burst";
    const meta = TURRET_META[tType] || TURRET_META.burst;
    const papLvl = normalizePapLevel(gd.pap);
    const stars = papLvl > 0 ? ` ${"★".repeat(papLvl)}` : "";
    const mine = gd.ownerId === G.ctx.myId ? " (TOI)" : (gd.ownerName ? ` (${gd.ownerName.slice(0, 8)})` : "");
    return `${meta.icon} ${meta.name}${stars}${mine}`;
  }

  function syncGadgetVisuals(gadgetsObj) {
    const gMap = gadgetsObj || {};
    const validIds = new Set(Object.keys(gMap));
    const nowDate = Date.now();

    // Purge la mémoire des suppressions récentes (> 3s)
    for (const [rgid, rts] of recentlyRemovedGadgets.entries()) {
      if (nowDate - rts > 3000) recentlyRemovedGadgets.delete(rgid);
    }

    for (const [gid, gm] of G.gadgetMeshes.entries()) {
      if (!validIds.has(gid)) {
        G.scene.remove(gm);
        G.gadgetMeshes.delete(gid);
        gadgetRuntime.delete(gid);
      }
    }
    for (const gid of [...G.activeGadgets.keys()]) {
      if (!validIds.has(gid)) {
        const cached = G.activeGadgets.get(gid);
        const isFreshLocalTurret = cached?.kind === "turret" && cached?.ownerId === G.ctx.myId && (nowDate - (cached.bornAt || 0) < 2500);
        if (!isFreshLocalTurret) G.activeGadgets.delete(gid);
      }
    }

    for (const [gid, gd] of Object.entries(gMap)) {
      if (!gd || !Number.isFinite(gd.x) || !Number.isFinite(gd.z)) continue;
      // Ignore les gadgets qu'on vient de faire exploser/supprimer localement en attendant l'ack Firebase
      const removedAt = recentlyRemovedGadgets.get(gid);
      if (removedAt && (gd.bornAt || 0) <= removedAt) continue;

      const prevGd = G.activeGadgets.get(gid);
      G.activeGadgets.set(gid, gd);

      const papLvl = normalizePapLevel(gd.pap);
      const tType = gd.turretType || "burst";
      const existingMesh = G.gadgetMeshes.get(gid);
      const gy = Number.isFinite(gd.y) ? gd.y : G.getTerrainY(gd.x, gd.z);

      if (existingMesh) {
        if (gd.kind === "turret") {
          const needRebuild =
            existingMesh.userData.papLevel !== papLvl ||
            existingMesh.userData.turretType !== tType;
          if (needRebuild) {
            const oldYaw = existingMesh.userData.animPart?.rotation?.y || 0;
            const oldPitch = existingMesh.userData.pitchPivot?.rotation?.x || 0;
            G.scene.remove(existingMesh);
            G.gadgetMeshes.delete(gid);
            const rebuilt = G.vfx.createDeployableMesh("turret", papLvl, tType);
            rebuilt.position.set(gd.x, gy, gd.z);
            if (rebuilt.userData.animPart) rebuilt.userData.animPart.rotation.y = oldYaw;
            if (rebuilt.userData.pitchPivot) rebuilt.userData.pitchPivot.rotation.x = oldPitch;
            const meta = TURRET_META[tType] || TURRET_META.burst;
            const borderCol = papLvl > 0 ? PAP_TIERS[papLvl].accent : meta.color;
            const lbl = createLabelSprite(makeTurretLabelText(gd), borderCol, "rgba(10,14,26,0.9)", 2.15);
            lbl.position.y = 1.92;
            rebuilt.add(lbl);
            G.scene.add(rebuilt);
            G.gadgetMeshes.set(gid, rebuilt);
            if (prevGd && prevGd.pap !== gd.pap) {
              G.vfx.spawnSparkleBurst(new THREE.Vector3(gd.x, gy + 0.8, gd.z), borderCol, 22);
            }
          } else {
            existingMesh.position.set(gd.x, gy, gd.z);
          }
        } else {
          // Met à jour la position si un slot rotatif (firezone / mine) est réutilisé ailleurs
          existingMesh.position.set(gd.x, gd.kind === "firezone" || gd.kind === "orbital" ? gy + 0.14 : gy, gd.z);
        }
        continue;
      }

      if (gd.kind === "monkey" || gd.kind === "mine") {
        const mesh = G.vfx.createDeployableMesh(gd.kind, papLvl);
        mesh.position.set(gd.x, gy, gd.z);
        G.scene.add(mesh);
        G.gadgetMeshes.set(gid, mesh);
        if (gd.ownerId !== G.ctx.myId && gd.kind === "monkey") G.fx.monkeyChime();
      } else if (gd.kind === "turret") {
        const mesh = G.vfx.createDeployableMesh("turret", papLvl, tType);
        mesh.position.set(gd.x, gy, gd.z);
        if (mesh.userData.animPart && Number.isFinite(gd.yaw)) {
          mesh.userData.animPart.rotation.y = gd.yaw;
        }
        const meta = TURRET_META[tType] || TURRET_META.burst;
        const borderCol = papLvl > 0 ? PAP_TIERS[papLvl].accent : meta.color;
        const lbl = createLabelSprite(makeTurretLabelText(gd), borderCol, "rgba(10,14,26,0.9)", 2.15);
        lbl.position.y = 1.92;
        mesh.add(lbl);
        G.scene.add(mesh);
        G.gadgetMeshes.set(gid, mesh);
      } else if (gd.kind === "firezone" || gd.kind === "orbital") {
        const ringCol = gd.kind === "orbital"
          ? (papLvl >= 3 ? 0xff2a6d : 0x38bdf8)
          : (papLvl >= 3 ? 0xfacc15 : 0xf97316);
        const m = new THREE.Mesh(
          new THREE.RingGeometry(Math.max(0.3, (gd.splash || 4) * 0.25), Math.max(0.9, (gd.splash || 4) * 0.65), 18),
          new THREE.MeshBasicMaterial({ color: ringCol, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
        );
        m.rotation.x = -Math.PI / 2;
        m.position.set(gd.x, gy + 0.14, gd.z);
        G.scene.add(m);
        G.gadgetMeshes.set(gid, m);
      }
    }

    let slotChanged = false;
    G.weaponSlots.forEach((sl) => {
      if (sl.deployedGid && !validIds.has(sl.deployedGid) && (nowDate - (sl.deployedAt || 0) > 2500)) {
        sl.deployedGid = null;
        sl.deployedAt = 0;
        slotChanged = true;
      }
    });
    if (slotChanged) {
      G.hud.updateWeaponUI();
      G.syncMyPose(true);
    }
  }

  function emitTurretTracer(gd, rt, tOrigin, tTarget, tType, papLvl, colHex) {
    const nbOnline = Object.keys(G.ctx.getPlayers()).length;
    if (nbOnline <= 1) return;
    const now = Date.now();
    const minInterval = tType === "burst" ? 220 : 140;
    if (now - (rt.lastTracerAt || 0) < minInterval) return;
    rt.lastTracerAt = now;

    const tid = `tt_${gd.id}_${now}_${Math.random().toString(36).slice(2, 5)}`;
    safeFire(G.ctx.setData(`tracers/${tid}`, {
      id: tid,
      gid: gd.id,
      fromId: G.ctx.myId,
      turret: tType,
      pap: papLvl,
      sp: tType === "mortar" ? (gd.splash || 4.4) : 0,
      x1: round1(tOrigin.x), y1: round1(tOrigin.y), z1: round1(tOrigin.z),
      x2: round1(tTarget.x), y2: round1(tTarget.y), z2: round1(tTarget.z),
      col: colHex,
      ts: now
    }));
  }

  function onRemoteTurretShot(t) {
    if (!t?.gid) return;
    const rt = gadgetRuntime.get(t.gid);
    const gm = G.gadgetMeshes.get(t.gid);
    if (!rt || !gm) return;
    const dx = t.x2 - t.x1;
    const dy = t.y2 - t.y1;
    const dz = t.z2 - t.z1;
    const hDist = Math.hypot(dx, dz) || 0.001;
    rt.yaw = Math.atan2(-dx, -dz);
    rt.pitch = Math.max(-0.85, Math.min(0.75, Math.atan2(dy, hDist)));
    rt.locked = true;
    if (gm.userData?.animPart) gm.userData.animPart.rotation.y = rt.yaw;
    if (gm.userData?.pitchPivot) gm.userData.pitchPivot.rotation.x = rt.pitch;
  }

  function stepTurretAim(gid, gd, rt, bestTargetPt, bestTargetId, dt) {
    const tType = gd.turretType || "burst";
    const papLvl = normalizePapLevel(gd.pap);
    const cfg = TURRET_TURN_CFG[tType] || TURRET_TURN_CFG.burst;
    const papMult = 1 + papLvl * 0.30;
    const yawStep = cfg.yaw * papMult * dt;
    const pitchStep = cfg.pitch * papMult * dt;

    const gy = Number.isFinite(gd.y) ? gd.y : G.getTerrainY(gd.x, gd.z);
    const headY = gy + 0.80;

    if (bestTargetPt) {
      const dx = bestTargetPt.x - gd.x;
      const dy = bestTargetPt.y - headY;
      const dz = bestTargetPt.z - gd.z;
      const hDist = Math.hypot(dx, dz) || 0.001;
      const wantYaw = Math.atan2(-dx, -dz);
      const wantPitch = Math.max(-0.85, Math.min(0.75, Math.atan2(dy, hDist)));

      const yRes = stepAngle(rt.yaw, wantYaw, yawStep);
      const pRes = stepLinear(rt.pitch, wantPitch, pitchStep);
      rt.yaw = yRes.val;
      rt.pitch = pRes.val;
      rt.hasTarget = true;
      rt.lastTargetId = bestTargetId;
      rt.locked = yRes.rem <= 0.11 && pRes.rem <= 0.13;
    } else {
      rt.hasTarget = false;
      rt.locked = false;
      rt.wasLocked = false;
      rt.lastTargetId = null;
      rt.scanPhase += dt * cfg.scanSpeed;
      const baseYaw = Number.isFinite(gd.yaw) ? gd.yaw : 0;
      const scanYaw = wrapAngle(baseYaw + Math.sin(rt.scanPhase) * cfg.scanArc);
      rt.yaw = stepAngle(rt.yaw, scanYaw, yawStep * 0.65).val;
      rt.pitch = stepLinear(rt.pitch, -0.04, pitchStep * 0.65).val;
    }

    const gm = G.gadgetMeshes.get(gid);
    if (gm?.userData?.animPart) gm.userData.animPart.rotation.y = rt.yaw;
    if (gm?.userData?.pitchPivot) gm.userData.pitchPivot.rotation.x = rt.pitch;
  }

  function updateTurretsVisuals(nowDate, dt) {
    const isHost = G.ctx.isHost();

    for (const [gid, gm] of G.gadgetMeshes.entries()) {
      const gd = G.activeGadgets.get(gid);
      if (!gd || gd.kind !== "turret") continue;

      const u = gm.userData;
      const rt = getOrCreateRuntime(gid, gd);
      const deploying = Boolean(gd.readyAt && gd.readyAt > nowDate);

      if (deploying) {
        if (u.laserBeam) u.laserBeam.visible = false;
        if (u.laserDot) u.laserDot.visible = false;
        if (u.pitchPivot) u.pitchPivot.rotation.x = -0.15;
        continue;
      }

      if (!isHost) {
        const gy = Number.isFinite(gd.y) ? gd.y : G.getTerrainY(gd.x, gd.z);
        const tOrigin = new THREE.Vector3(gd.x, gy + 0.84, gd.z);
        const tType = gd.turretType || "burst";
        const range = gd.range || (tType === "pierce" ? 30 : (tType === "mortar" ? 28 : 24));
        const inRange = [];

        for (const [zid, zm] of G.zombieMeshes.entries()) {
          if (!zm.visible) continue;
          const d = Math.hypot(zm.position.x - gd.x, zm.position.z - gd.z);
          if (d < range && Math.abs(zm.position.y - gy) < 12) {
            const score = zid === rt.lastTargetId ? d * 0.85 : d;
            inRange.push({ zid, zm, score });
          }
        }
        inRange.sort((a, b) => a.score - b.score);

        let bestPt = null, bestId = null;
        for (let i = 0; i < Math.min(8, inRange.length); i++) {
          const cand = inRange[i];
          const sc = cand.zm.userData.isBoss ? 1.46 : 1.0;
          const pt = new THREE.Vector3(cand.zm.position.x, cand.zm.position.y + 1.05 * sc, cand.zm.position.z);
          if (hasLineOfSight(tOrigin, pt)) {
            bestPt = pt;
            bestId = cand.zid;
            break;
          }
        }
        stepTurretAim(gid, gd, rt, bestPt, bestId, dt);
      }

      if (u.laserBeam && u.laserDot && u.pitchPivot) {
        u.laserBeam.visible = true;
        u.laserDot.visible = true;

        rt.laserTimer -= dt;
        if (rt.laserTimer <= 0) {
          rt.laserTimer = 0.06;
          const range = gd.range || 24;
          gm.updateMatrixWorld(true);
          tmpOrigin.copy(u.laserOffset);
          u.pitchPivot.localToWorld(tmpOrigin);
          u.pitchPivot.getWorldQuaternion(tmpQuat);
          tmpDir.set(0, 0, -1).applyQuaternion(tmpQuat).normalize();

          laserRaycaster.set(tmpOrigin, tmpDir);
          laserRaycaster.far = range;
          const wHits = getVisibleWorldHits(laserRaycaster);
          let beamLen = wHits.length > 0 ? wHits[0].distance : range;

          for (const zm of G.zombieMeshes.values()) {
            if (!zm.visible) continue;
            const sc = zm.userData.isBoss ? 1.46 : 1.0;
            tmpTarget.set(zm.position.x, zm.position.y + 1.05 * sc, zm.position.z);
            const tProj = tmpTarget.clone().sub(tmpOrigin).dot(tmpDir);
            if (tProj > 0.2 && tProj < beamLen) {
              const distToRay = tmpOrigin.clone().addScaledVector(tmpDir, tProj).distanceTo(tmpTarget);
              if (distToRay <= 0.70 * sc) beamLen = tProj;
            }
          }
          rt.lastBeamLen = Math.max(0.25, beamLen);
        }

        const len = rt.lastBeamLen;
        const thick = rt.locked ? 1.55 : (rt.hasTarget ? 1.15 : 0.85);
        u.laserBeam.scale.set(thick, thick, len);
        u.laserDot.position.set(u.laserOffset.x, u.laserOffset.y, u.laserOffset.z - len);
        u.laserDot.scale.setScalar(rt.locked ? 1.45 : 0.9);

        const colHex = rt.locked ? 0xff2244 : (u.baseAccentHex || 0x2dd4bf);
        const op = rt.locked ? 0.82 : (rt.hasTarget ? 0.55 : 0.30);
        u.laserMat.color.setHex(colHex);
        u.laserMat.opacity = op;
        u.laserDotMat.color.setHex(colHex);
        u.laserDotMat.opacity = rt.locked ? 1.0 : 0.72;
      }
    }
  }

  function hostTickGadgets(nowDate, dt = 0.016) {
    if (!G.ctx.isHost() || G.matchEnded) return;
    const connected = G.ctx.getPlayers() || {};
    const hasConnectedMap = Object.keys(connected).length > 0;
    const pStates = G.getLatestState()?.playersState || {};

    const latestTurretByOwner = new Map();
    for (const [gid, gd] of [...G.activeGadgets.entries()]) {
      if (!gd || !Number.isFinite(gd.x) || !Number.isFinite(gd.z)) {
        removeGadgetLocallyAndRemote(gid);
        continue;
      }
      if (gd.kind !== "turret") continue;
      const prev = latestTurretByOwner.get(gd.ownerId);
      if (!prev || (gd.bornAt || 0) >= (prev.bornAt || 0)) {
        if (prev) removeGadgetLocallyAndRemote(prev.gid);
        latestTurretByOwner.set(gd.ownerId, { gid, bornAt: gd.bornAt || 0 });
      } else {
        removeGadgetLocallyAndRemote(gid);
      }
    }

    for (const [gid, gd] of [...G.activeGadgets.entries()]) {
      if (!gd) continue;
      const gy = Number.isFinite(gd.y) ? gd.y : G.getTerrainY(gd.x, gd.z);
      const gPt = new THREE.Vector3(gd.x, gy + 0.5, gd.z);
      const rt = getOrCreateRuntime(gid, gd);

      if (gd.kind === "monkey" && nowDate >= gd.expAt) {
        // Retire IMMÉDIATEMENT en local pour empêcher l'explosion en boucle 60 FPS !
        removeGadgetLocallyAndRemote(gid);
        G.vfx.spawnExplosion(gPt, (gd.splash || 7.2) * 0.72, gd.pap >= 3 ? "#ff2a6d" : "#facc15", "fire");
        const sp = G.computeSpatialParams(gPt);
        G.chaosAudio.playRemoteExplosion(sp.dist, sp.pan, false);
        if (sp.dist < 16) G.triggerCamShake(0.04, 420);
        const dmgVal = Math.round((gd.dmg || 360) * 1.45);
        for (const [zid, z] of [...G.hostZombies.entries()]) {
          if (Math.hypot(z.x - gd.x, z.z - gd.z) <= (gd.splash || 7.2)) {
            G.horde.applyZombieDamageOnHost(zid, gd.ownerId, z.isBoss ? dmgVal * 0.8 : dmgVal, false, "fire", null, null, false);
          }
        }
        continue;
      }

      if (gd.kind === "orbital" && nowDate >= gd.expAt) {
        removeGadgetLocallyAndRemote(gid);
        G.vfx.spawnOrbitalBeam(new THREE.Vector3(gd.x, gy, gd.z), gd.splash || 7.2, gd.pap || 0);
        G.fx.orbitalStrike();
        G.triggerCamShake(0.055, 620);
        const dmgVal = Math.round((gd.dmg || 540) * 1.35);
        for (const [zid, z] of [...G.hostZombies.entries()]) {
          if (Math.hypot(z.x - gd.x, z.z - gd.z) <= (gd.splash || 7.2)) {
            G.horde.applyZombieDamageOnHost(zid, gd.ownerId, z.isBoss ? dmgVal * 0.85 : dmgVal, true, "orbital", null, null, false);
          }
        }
        continue;
      }

      if (gd.kind === "mine") {
        if (nowDate >= gd.expAt) { removeGadgetLocallyAndRemote(gid); continue; }
        let triggered = false;
        for (const z of G.hostZombies.values()) {
          if (Math.hypot(z.x - gd.x, z.z - gd.z) <= 2.2 && Math.abs((z.y || 0) - gy) < 2.2) {
            triggered = true; break;
          }
        }
        if (triggered) {
          removeGadgetLocallyAndRemote(gid);
          G.vfx.spawnExplosion(gPt, (gd.splash || 5.6) * 0.7, gd.pap >= 3 ? "#00f5ff" : "#ef4444", "fire");
          const sp = G.computeSpatialParams(gPt);
          G.chaosAudio.playRemoteExplosion(sp.dist, sp.pan, false);
          const dmgVal = Math.round((gd.dmg || 340) * 1.3);
          for (const [zid, z] of [...G.hostZombies.entries()]) {
            if (Math.hypot(z.x - gd.x, z.z - gd.z) <= (gd.splash || 5.6)) {
              G.horde.applyZombieDamageOnHost(zid, gd.ownerId, z.isBoss ? dmgVal * 0.82 : dmgVal, false, "fire", null, null, false);
            }
          }
          if ((gd.pap || 0) >= 3) {
            deployGadget("firezone", gPt, { dmg: Math.round(dmgVal * 0.4), splash: 4.5 }, 3, `mfz_mine_${gd.ownerId}`, 4500);
          }
        }
        continue;
      }

      if (gd.kind === "firezone") {
        if (nowDate >= gd.expAt) { removeGadgetLocallyAndRemote(gid); continue; }
        if (nowDate >= rt.nextTick) {
          rt.nextTick = nowDate + 450;
          const rad = Math.max(2.6, (gd.splash || 4.8) * 0.72);
          const tickDmg = Math.max(25, Math.round((gd.dmg || 160) * 0.34));
          for (const [zid, z] of [...G.hostZombies.entries()]) {
            if (Math.hypot(z.x - gd.x, z.z - gd.z) <= rad && Math.abs((z.y || 0) - gy) < 2.4) {
              z.slowUntil = Math.max(z.slowUntil || 0, nowDate + 650);
              G.horde.applyZombieDamageOnHost(zid, gd.ownerId, tickDmg, false, "flame", null, null, false);
            }
          }
        }
        continue;
      }

      if (gd.kind === "turret") {
        const ownerDead = gd.ownerId === G.ctx.myId ? G.myStatus === "dead" : pStates[gd.ownerId]?.status === "dead";
        const ownerDisconnected = hasConnectedMap && !connected[gd.ownerId];
        if (ownerDisconnected || ownerDead) {
          removeGadgetLocallyAndRemote(gid);
          continue;
        }
        if (latestTurretByOwner.get(gd.ownerId)?.gid !== gid) continue;
        if (gd.readyAt && nowDate < gd.readyAt) continue;

        const tType = gd.turretType || "burst";
        const papLvl = normalizePapLevel(gd.pap);
        const range = gd.range || (tType === "pierce" ? 30 : (tType === "mortar" ? 28 : 24));
        const rpm = Math.max(15, gd.rpm || 78);
        const tOrigin = new THREE.Vector3(gd.x, gy + 0.84, gd.z);

        const inRange = [];
        for (const z of G.hostZombies.values()) {
          if (z.phase !== "walk") continue;
          const d = Math.hypot(z.x - gd.x, z.z - gd.z);
          if (d < range && Math.abs((z.y || 0) - gy) < 12) {
            const score = z.id === rt.lastTargetId ? d * 0.82 : d;
            inRange.push({ z, score });
          }
        }
        inRange.sort((a, b) => a.score - b.score);

        let bestZ = null;
        let bestPt = null;
        for (let i = 0; i < Math.min(10, inRange.length); i++) {
          const cand = inRange[i].z;
          const sc = cand.isBoss ? 1.46 : 1.0;
          const candPt = new THREE.Vector3(cand.x, (cand.y || 0) + 1.05 * sc, cand.z);
          if (hasLineOfSight(tOrigin, candPt)) {
            bestZ = cand;
            bestPt = candPt;
            break;
          }
        }

        stepTurretAim(gid, gd, rt, bestPt, bestZ?.id || null, dt);

        if (!bestZ) {
          rt.burstLeft = 0;
          continue;
        }

        const sp = G.computeSpatialParams(tOrigin);
        if (rt.locked && !rt.wasLocked && sp.dist < 30) {
          G.fx.turretLockBeep();
        }
        rt.wasLocked = rt.locked;

        if (!rt.locked || nowDate < rt.nextTick) continue;

        const tTarget = bestPt;
        const colHex = papLvl > 0 ? PAP_TIERS[papLvl].accent : (TURRET_META[tType]?.color || "#2dd4bf");

        if (tType === "mortar") {
          rt.nextTick = nowDate + Math.round(60000 / rpm);
          const splashR = gd.splash || 4.4;
          G.vfx.spawnTurretShotFX(tOrigin, tTarget, "mortar", papLvl);
          G.vfx.spawnExplosion(tTarget, splashR * 0.68, colHex, "fire");
          if (sp.dist < 38) G.fx.turretShot("mortar", papLvl);
          const expSp = G.computeSpatialParams(tTarget);
          G.chaosAudio.playRemoteExplosion(expSp.dist, expSp.pan, false);
          emitTurretTracer(gd, rt, tOrigin, tTarget, "mortar", papLvl, colHex);

          for (const [zid, z] of [...G.hostZombies.entries()]) {
            const dist = Math.hypot(z.x - tTarget.x, z.z - tTarget.z);
            if (dist <= splashR && Math.abs((z.y || 0) - tTarget.y) < 3.6) {
              const factor = Math.max(0.45, 1 - dist / (splashR + 1.4));
              const dmgVal = Math.round((gd.dmg || 145) * factor * (z.isBoss ? 0.85 : 1.0));
              G.horde.applyZombieDamageOnHost(zid, gd.ownerId, dmgVal, false, "fire", null, null, false);
            }
          }

          if (papLvl >= 3) {
            const fzId = `mfz_${gd.ownerId}`;
            const fzGy = G.getTerrainY(bestZ.x, bestZ.z);
            recentlyRemovedGadgets.delete(fzId);
            safeFire(G.ctx.setData(`gadgets/${fzId}`, {
              id: fzId,
              kind: "firezone",
              ownerId: gd.ownerId,
              x: round1(bestZ.x),
              y: round1(fzGy),
              z: round1(bestZ.z),
              dmg: Math.round((gd.dmg || 566) * 0.35),
              splash: 4.5,
              pap: 3,
              bornAt: nowDate,
              expAt: nowDate + 2800
            }));
          }
        } else if (tType === "pierce") {
          rt.nextTick = nowDate + Math.round(60000 / rpm);
          const rayVec = tTarget.clone().sub(tOrigin);
          const rayDir3D = rayVec.clone().normalize();

          losRaycaster.set(tOrigin, rayDir3D);
          losRaycaster.far = range + 4;
          const wallHits = getVisibleWorldHits(losRaycaster);
          const maxRay = wallHits.length > 0 ? wallHits[0].distance : (range + 4);

          const tdx = bestZ.x - gd.x;
          const tdz = bestZ.z - gd.z;
          const tLen = Math.hypot(tdx, tdz) || 1;
          const dirX = tdx / tLen;
          const dirZ = tdz / tLen;

          const candidates = [];
          for (const z of G.hostZombies.values()) {
            if (z.phase !== "walk") continue;
            const rx = z.x - gd.x;
            const rz = z.z - gd.z;
            const proj = rx * dirX + rz * dirZ;
            if (proj < -0.2 || proj > maxRay) continue;
            const perp = Math.abs(rx * (-dirZ) + rz * dirX);
            const hitRad = z.isBoss ? 1.15 : 0.82;
            if (perp <= hitRad && Math.abs((z.y || 0) - gy) < 10) {
              candidates.push({ z, proj });
            }
          }
          candidates.sort((a, b) => a.proj - b.proj);
          const hitList = candidates.slice(0, Math.max(1, gd.pierce || 4));
          const farEntry = hitList[hitList.length - 1];
          const beamEnd = farEntry
            ? new THREE.Vector3(farEntry.z.x, (farEntry.z.y || 0) + 1.0, farEntry.z.z)
            : tTarget;

          G.vfx.spawnTurretShotFX(tOrigin, beamEnd, "pierce", papLvl);
          if (sp.dist < 38) G.fx.turretShot("pierce", papLvl);
          emitTurretTracer(gd, rt, tOrigin, beamEnd, "pierce", papLvl, colHex);

          for (const entry of hitList) {
            const z = entry.z;
            const dmgVal = Math.round((gd.dmg || 115) * (z.isBoss ? 0.85 : 1.0));
            G.horde.applyZombieDamageOnHost(z.id, gd.ownerId, dmgVal, false, "turret", null, null, false);
          }
        } else {
          const burstCount = Math.max(2, gd.burstCount || 3);
          const intraDelay = 105;
          if (rt.burstLeft <= 0) rt.burstLeft = burstCount;
          rt.burstLeft--;
          if (rt.burstLeft > 0) {
            rt.nextTick = nowDate + intraDelay;
          } else {
            const fullCycle = (burstCount * 60000) / rpm;
            rt.nextTick = nowDate + Math.max(180, Math.round(fullCycle - (burstCount - 1) * intraDelay));
          }

          G.vfx.spawnTurretShotFX(tOrigin, tTarget, "burst", papLvl);
          if (sp.dist < 36) G.fx.turretShot("burst", papLvl);
          emitTurretTracer(gd, rt, tOrigin, tTarget, "burst", papLvl, colHex);

          const dmgVal = Math.round((gd.dmg || 32) * (bestZ.isBoss ? 0.85 : 1.0));
          G.horde.applyZombieDamageOnHost(bestZ.id, gd.ownerId, dmgVal, false, "turret", null, null, false);
        }
      }
    }
  }

  function collectZombieHitsOnRay(rayOrig, rayDir, maxDist) {
    const hits = [];
    for (const [zid, zm] of G.zombieMeshes.entries()) {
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

  function fireWeapon() {
    const nowPerf = performance.now();
    if (!G.isLocked || G.matchEnded || G.myStatus === "dead" || nowPerf < G.reloadUntil || G.isRepairingNow || G.perkAnim?.isPlaying()) return;

    const isDowned = G.myStatus === "down";
    const s = G.curSlot();
    const papLvl = isDowned ? 0 : s.pap;
    const d = isDowned ? getWeaponStats("m1911", 0) : G.curDef();

    if (!isDowned && d.isTurret) {
      if (nowPerf - G.lastFireAt < 350) return;
      G.lastFireAt = nowPerf;
      if (s.deployedGid && G.activeGadgets.has(s.deployedGid)) {
        G.hud.showToast("⚠️ Tourelle déjà posée ! Approche-toi et fais [E] dessus pour la déplacer.", "#facc15");
        return;
      }
      s.deployedGid = null;
      s.deployedAt = 0;
      deployTurret(d, papLvl, s);
      return;
    }

    const rpm = d.rpm * (G.perks.double ? 1.15 : 1.0);
    if (nowPerf - G.lastFireAt < (60000 / rpm)) return;

    if (!isDowned) {
      if (s.ammo <= 0) { startReload(); return; }
      s.ammo--;
      G.hud.updateWeaponUI();
      if (s.ammo === 0 && s.reserve > 0) setTimeout(startReload, 120);
    }

    G.lastFireAt = nowPerf;
    const powerFactor = Math.min(2.2, Math.max(0.7, d.dmg / 95));
    G.gunRecoil = Math.min(1.6, 0.72 + powerFactor * 0.40);
    G.kickPitch = Math.min(0.06, 0.008 + powerFactor * 0.015);
    G.flashUntil = nowPerf + 60;
    G.fpGun.userData.triggerShotFlip();

    G.fx.shoot(d, papLvl);
    G.vfx.flashMuzzle(papLvl > 0 ? PAP_TIERS[papLvl].accent : (d.special ? d.tr : "#ff5500"), 12 + powerFactor * 10);

    const st = G.getLatestState();
    const insta = (st?.instaUntil || 0) > Date.now();
    const normalDmg = computeWeaponHitDamage(d, G.perks.double, false);
    const bossNormalDmg = computeWeaponHitDamage(d, G.perks.double, true);

    const maxRange = d.range || 95;
    const spread = G.isAiming ? d.spr * 0.35 : d.spr;
    const origin = G.camera.position.clone();
    const baseDir = new THREE.Vector3();
    G.camera.getWorldDirection(baseDir);

    const rightVec = new THREE.Vector3(1, 0, 0).applyQuaternion(G.camera.quaternion);
    const upVec = new THREE.Vector3(0, 1, 0).applyQuaternion(G.camera.quaternion);
    const gunMuzzleStart = origin.clone()
      .addScaledVector(baseDir, 0.72)
      .addScaledVector(rightVec, G.isAiming ? 0.0 : 0.24)
      .addScaledVector(upVec, G.isAiming ? -0.10 : -0.16);

    let firstEnd = null;
    const damagedThisShot = new Set();

    if (d.special === "heal" && nowPerf - lastHealNetAt >= 200) {
      for (const [pid, rm] of G.remoteMeshes.entries()) {
        if (!rm.visible) continue;
        const allyC = rm.position.clone().add(new THREE.Vector3(0, 1.1, 0));
        const tA = allyC.clone().sub(origin).dot(baseDir);
        if (tA > 0 && tA < 42) {
          const distToRay = origin.clone().addScaledVector(baseDir, tA).distanceTo(allyC);
          if (distToRay <= (papLvl >= 3 ? 2.6 : 1.4)) {
            lastHealNetAt = nowPerf;
            const healAmt = papLvl >= 3 ? 75 : (papLvl >= 2 ? 50 : 35);
            const hid = `hl_${G.ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
            safeFire(G.ctx.setData(`heals/${hid}`, { id: hid, toId: pid, fromName: G.ctx.myPseudo, amount: healAmt, revive: papLvl >= 3, ts: Date.now() }));
            G.fx.healPulse();
            G.addPoints(35);
            G.hud.showToast(`💚 Allié soigné (+${healAmt} HP) !`, "#34d399");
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
      const wHits = getVisibleWorldHits(raycaster);
      const wallDist = wHits.length > 0 ? wHits[0].distance : maxRange;
      const endPt = origin.clone().addScaledVector(dir, wallDist);
      if (!firstEnd) firstEnd = endPt;

      if (d.special === "decoy" || d.special === "mine" || d.special === "orbital") {
        if (p === 0) {
          const dropPt = endPt.clone();
          if (wHits.length === 0) dropPt.y = G.getTerrainY(dropPt.x, dropPt.z);
          const kind = d.special === "decoy" ? "monkey" : d.special;
          deployGadget(kind, dropPt, d, papLvl);
          G.vfx.spawnShotFX(gunMuzzleStart, dropPt, d, papLvl);
          const labelMap = {
            monkey: "🐒 Singe à Cymbales lancé ! La horde accourt !",
            mine: "🔴 Mine Claymore laser posée !",
            orbital: "🛰️ Frappe Orbitale verrouillée — IMPACT IMMINENT !"
          };
          G.hud.showToast(labelMap[kind], d.tr || "#facc15");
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

        G.hud.triggerHitm(h.head || Boolean(d.special));
        G.vfx.spawnImpact(h.pt, true, h.head ? 0xff0033 : 0xb91c1c);
        G.gore.spawnBloodSpray(h.pt, h.head ? 11 : 6, h.head);

        if (!damagedThisShot.has(h.zid)) {
          damagedThisShot.add(h.zid);
          G.addPoints(10);
        }

        const knockRef = d.special === "knockback" ? G.pos : null;
        G.horde.sendZombieDamage(h.zid, dmg, h.head, d.special, knockRef, useInsta);

        if (d.special === "lifesteal" && G.myStatus === "alive") {
          G.myHp = Math.min(G.myMaxHp, G.myHp + (papLvl >= 3 ? 10 : 6));
          G.hud.updateHpPerksUI();
        } else if (d.special === "heal" && G.myStatus === "alive") {
          G.myHp = Math.min(G.myMaxHp, G.myHp + 4);
          G.hud.updateHpPerksUI();
        }

        if (d.special === "chain") {
          let chainCount = 0;
          const maxChains = papLvl >= 3 ? 6 : 4;
          for (const [ozId, ozm] of G.zombieMeshes.entries()) {
            if (!ozm.visible || ozId === h.zid || chainCount >= maxChains) continue;
            const op = ozm.position.clone().add(new THREE.Vector3(0, 1.1, 0));
            if (op.distanceTo(h.pt) <= 8.5) {
              G.vfx.spawnChainLightning(h.pt, op);
              const ozBoss = Boolean(ozm.userData.isBoss);
              const chainUseInsta = insta && !ozBoss;
              const chainDmg = chainUseInsta ? 9999 : (ozBoss ? bossNormalDmg : normalDmg) * 0.65;
              G.horde.sendZombieDamage(ozId, chainDmg, false, "chain", null, chainUseInsta);
              chainCount++;
            }
          }
        }
      }

      if (d.special === "boomerang" && hits.length > 0) {
        const returnTargets = hits.slice(0, maxTargets).map((h) => ({ zid: h.zid, isBoss: h.isBoss, head: h.head }));
        setTimeout(() => {
          if (G.matchEnded) return;
          returnTargets.forEach((rt) => {
            if (!G.zombieMeshes.has(rt.zid)) return;
            const retDmg = (rt.isBoss ? bossNormalDmg : normalDmg) * 0.85;
            G.horde.sendZombieDamage(rt.zid, retDmg, rt.head, "boomerang", null, insta && !rt.isBoss);
            G.hud.triggerHitm(true);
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
          const bwHits = getVisibleWorldHits(raycaster);
          const bDist = bwHits.length > 0 ? bwHits[0].distance : 28;
          const bEnd = curOrig.clone().addScaledVector(curDir, bDist);
          G.vfx.spawnShotFX(curOrig, bEnd, d, papLvl);
          const bZHits = collectZombieHitsOnRay(curOrig, curDir, bDist);
          for (let j = 0; j < Math.min(maxTargets, bZHits.length); j++) {
            const bh = bZHits[j];
            const useBInsta = insta && !bh.isBoss;
            const bDmg = useBInsta ? 9999 : (bh.isBoss ? bossNormalDmg : normalDmg) * 0.92;
            G.hud.triggerHitm(bh.head);
            G.gore.spawnBloodSpray(bh.pt, 6, bh.head);
            G.horde.sendZombieDamage(bh.zid, bDmg, bh.head, "ricochet", null, useBInsta);
          }
          if (bwHits.length === 0 || !bwHits[0].face) break;
          curOrig = bEnd.clone();
          curNorm = bwHits[0].face.normal.clone();
        }
      }

      if (!hitZombie && wHits.length > 0 && p === 0) {
        G.vfx.spawnImpact(hitPt, false, d.special ? d.tr : "#ff8c00");
      }

      if (d.special === "firezone" && p === 0) {
        deployGadget("firezone", hitPt, d, papLvl);
      }

      if (d.splash > 0) {
        if (p === 0) {
          G.vfx.spawnExplosion(hitPt, d.splash * 0.62, papLvl > 0 ? PAP_TIERS[papLvl].accent : d.tr, d.special);
          G.fx.explode(d.special === "vortex" ? "vortex" : "fire");
        }
        const splashOrigin = d.special === "knockback"
          ? origin.clone().addScaledVector(dir, Math.min(wallDist, 6.5))
          : hitPt;
        for (const [ozId, ozm] of G.zombieMeshes.entries()) {
          if (!ozm.visible) continue;
          const op = ozm.position.clone().add(new THREE.Vector3(0, 1.0, 0));
          const dist = op.distanceTo(splashOrigin);
          if (dist <= d.splash) {
            const ozBoss = Boolean(ozm.userData.isBoss);
            const factor = Math.max(0.40, 1 - dist / (d.splash + 1.5));
            const splashUseInsta = insta && !ozBoss;
            const spDmg = splashUseInsta ? 9999 : (ozBoss ? bossNormalDmg : normalDmg) * factor;
            G.hud.triggerHitm(d.special === "vortex" || d.special === "knockback");
            if (p === 0) G.gore.spawnBloodSpray(op, 4, false);
            const extraPos = d.special === "vortex" ? hitPt : (d.special === "knockback" ? G.pos : null);
            G.horde.sendZombieDamage(ozId, spDmg, false, d.special, extraPos, splashUseInsta);
          }
        }
      }

      G.vfx.spawnShotFX(gunMuzzleStart, hitPt, d, papLvl);
    }

    // Cadence réseau strictement plafonnée pour les tracers (anti-saturation à 4 joueurs)
    const nbOnline = Object.keys(G.ctx.getPlayers()).length;
    const minTracerMs = d.splash > 0 ? 90 : 120;
    if (nbOnline > 1 && firstEnd && nowPerf - G.lastTracerNetAt >= minTracerMs) {
      G.lastTracerNetAt = nowPerf;
      const tid = `t_${G.ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      safeFire(G.ctx.setData(`tracers/${tid}`, {
        id: tid, fromId: G.ctx.myId,
        wId: d.id,
        pap: papLvl,
        sp: d.splash || 0,
        spc: d.special || "",
        pel: Math.min(5, d.pel || 1),
        x1: round1(gunMuzzleStart.x), y1: round1(gunMuzzleStart.y), z1: round1(gunMuzzleStart.z),
        x2: round1(firstEnd.x), y2: round1(firstEnd.y), z2: round1(firstEnd.z),
        col: papLvl > 0 ? PAP_TIERS[papLvl].accent : (d.special ? d.tr : "#ff6a00"),
        rad: d.dmg >= 150 ? 0.062 : 0.042,
        ts: Date.now()
      }));
    }
  }

  function performKnife() {
    const nowPerf = performance.now();
    if (!G.isLocked || G.myStatus !== "alive" || G.matchEnded || nowPerf - G.lastKnifeAt < 580) return;
    G.perkAnim?.cancel();
    G.lastKnifeAt = nowPerf; G.knifeProg = 1.0; G.fx.knife();
    const fwd = new THREE.Vector3(); G.camera.getWorldDirection(fwd);
    const insta = (G.getLatestState()?.instaUntil || 0) > Date.now();
    for (const [zid, zm] of G.zombieMeshes.entries()) {
      if (!zm.visible) continue;
      const zc = zm.position.clone().add(new THREE.Vector3(0, 1.0, 0));
      const toZ = zc.clone().sub(G.camera.position);
      if (toZ.length() <= 3.3 && fwd.dot(toZ.normalize()) > 0.45) {
        const isBoss = Boolean(zm.userData.isBoss);
        const useInsta = insta && !isBoss;
        G.hud.triggerHitm(true);
        G.vfx.spawnImpact(zc, true, 0xdc2626);
        G.gore.spawnBloodSpray(zc, 10, true);
        G.addPoints(15);
        G.horde.sendZombieDamage(zid, useInsta ? 9999 : 130, true, "knife", null, useInsta);
        break;
      }
    }
  }

  function findNearestInteractable() {
    if (G.myStatus !== "alive") return null;
    const st = G.getLatestState();
    const unlocked = st?.unlockedDoors || {};

    for (const [pid, rm] of G.remoteMeshes.entries()) {
      if (rm.visible && rm.userData.status === "down") {
        if (rm.position.distanceTo(G.pos) <= 3.2) {
          const info = st?.roster?.[pid];
          return { kind: "revive", pid, name: info?.name || "Allié" };
        }
      }
    }

    for (const [bid, obj] of G.barricadeObjects.entries()) {
      const planks = G.barricadeCounts[bid] ?? 5;
      if (planks >= 5) continue;
      const dist = Math.hypot(G.pos.x - obj.def.x, G.pos.z - obj.def.z);
      const by = obj.def.y ?? G.getTerrainY(obj.def.x, obj.def.z);
      if (dist <= 3.3 && Math.abs(G.pos.y - by) < 2.2) {
        return { kind: "barricade", id: bid, planks, def: obj.def };
      }
    }

    let bestDoor = null, bestDist = 2.8;
    for (const [did, obj] of G.doorObjects.entries()) {
      if (unlocked[did]) continue;
      const dist = G.physics.distToBoxXZ(G.pos.x, G.pos.z, obj.col);
      const dy = obj.def.y ?? G.getTerrainY(obj.def.x, obj.def.z);
      if (dist < bestDist && Math.abs(G.pos.y - dy) < 2.8) {
        bestDist = dist;
        bestDoor = { kind: "door", def: obj.def };
      }
    }
    if (bestDoor) return bestDoor;

    const boxNear = G.mysteryBox?.findNearestBoxInteract?.();
    if (boxNear && boxNear.kind === "mystery_box") return boxNear;

    for (const sta of G.stations) {
      const distXZ = Math.hypot(G.pos.x - sta.x, G.pos.z - sta.z);
      const distY = Math.abs(G.pos.y - (sta.y ?? 0));
      if (distXZ < 3.3 && distY < 2.0) return { kind: "station", def: sta };
    }

    for (const [gid, gd] of G.activeGadgets.entries()) {
      if (gd.kind !== "turret" || gd.ownerId !== G.ctx.myId) continue;
      const distXZ = Math.hypot(G.pos.x - gd.x, G.pos.z - gd.z);
      const ty = Number.isFinite(gd.y) ? gd.y : G.getTerrainY(gd.x, gd.z);
      if (distXZ <= 3.4 && Math.abs(G.pos.y - ty) < 2.4) {
        const meta = TURRET_META[gd.turretType || "burst"] || TURRET_META.burst;
        return { kind: "turret_pickup", gid, gd, label: `${meta.icon} Tourelle ${meta.name}` };
      }
    }

    if (boxNear) return boxNear;
    return null;
  }

  function handleInteractTap() {
    const target = findNearestInteractable();
    if (!target || target.kind === "revive" || target.kind === "barricade") return;

    if (G.mysteryBox?.handleInteract?.(target)) return;

    if (target.kind === "turret_pickup") {
      removeGadgetLocallyAndRemote(target.gid);
      let turretSlotIdx = -1;
      G.weaponSlots.forEach((sl, idx) => {
        if (sl.deployedGid === target.gid || sl.isTurret) {
          sl.deployedGid = null;
          sl.deployedAt = 0;
          turretSlotIdx = idx;
        }
      });
      if (turretSlotIdx >= 0) {
        G.activeSlot = turretSlotIdx;
        G.reloadUntil = 0;
      }
      G.fx.turretPickup();
      G.hud.updateWeaponUI();
      G.syncMyPose(true);
      G.hud.showToast(`🔧 ${target.label} en main — Clic gauche pour la reposer (3s) !`, "#2dd4bf");
      return;
    }

    if (target.kind === "door") {
      const d = target.def;
      if (!G.spendPoints(d.cost)) return;
      G.seenOpenedDoors.add(d.id);
      G.fx.doorOpen();
      G.vfx.spawnSparkleBurst(new THREE.Vector3(d.x, (d.y ?? 0) + 1.0, d.z), 0xfacc15, 24);
      G.triggerCamShake(0.02, 260);
      safeFire(G.ctx.setData(`unlockedDoors/${d.id}`, true));
      G.hud.showToast(`🔓 ${d.name} débloqué !`, "#22c55e");
      return;
    }

    const st = target.def;
    const stPos = new THREE.Vector3(st.x, (st.y ?? 0) + 0.8, st.z);

    if (st.type === "perk") {
      if (G.perks[st.perk]) { G.hud.showToast(`✅ Tu as déjà ${st.name} !`, "#94a3b8"); return; }
      if (st.perk === "revive" && Object.keys(G.getLatestState()?.roster || {}).length === 1 && G.soloRevivesUsed >= 3) {
        G.hud.showToast("❌ Limite de 3 Quick Revive en solo atteinte", "#ef4444"); return;
      }
      if (!G.spendPoints(st.cost)) return;
      G.fx.perkDrink(st.perk);
      G.vfx.spawnSparkleBurst(stPos, st.color, 22);
      G.hud.triggerScreenFlash("power", st.color + "66");
      G.perks[st.perk] = true;
      if (st.perk === "jugg") { G.myMaxHp = 250; G.myHp = 250; }
      G.reloadUntil = 0;
      G.perkAnim?.play(st.perk);
      G.hud.updateHpPerksUI();
      G.syncMyPose(true);
      const actionMsg = {
        stamina: "⚡ Gel aux glucides avalé — Endurance D+ active !",
        jugg: "❤️ Plastron Mastodonte équipé — 250 HP !",
        revive: "💙 Sérum Quick Revive injecté !",
        speed: "🔄 Speed Cola avalé — Rechargement x2 !",
        double: "🔥 Double Tap avalé — Dégâts +40% !"
      };
      G.hud.showToast(actionMsg[st.perk] || `${st.icon} ${st.name} activé !`, st.color);
    } else if (st.type === "ammo") {
      if (!G.spendPoints(st.cost)) return;
      G.fx.ammoRefill();
      G.vfx.spawnSparkleBurst(stPos, "#f59e0b", 18);
      G.weaponSlots.forEach((sl) => {
        if (!sl.isTurret) { sl.ammo = sl.magMax; sl.reserve = sl.resMax; }
      });
      G.hud.updateWeaponUI();
      G.hud.showToast("📦 Munitions rechargées au maximum !", "#facc15");
    } else if (st.type === "pap") {
      const s = G.curSlot();
      const curLvl = normalizePapLevel(s.pap);
      if (curLvl >= 3) {
        G.hud.showToast(`✦ ${G.curDef().displayName} est déjà au niveau MAX (PaP III) !`, "#fb7185");
        return;
      }
      const nextLvl = curLvl + 1;
      const nextTier = PAP_TIERS[nextLvl];
      if (!G.spendPoints(nextTier.cost)) return;

      G.fx.packAPunch(nextLvl);
      G.vfx.spawnSparkleBurst(stPos, nextTier.accent, 26 + nextLvl * 8);
      G.hud.triggerScreenFlash("power", `${nextTier.accent}77`);
      G.triggerCamShake(0.02 + nextLvl * 0.008, 350);

      const prevDeployedGid = s.deployedGid || null;
      const prevDeployedAt = s.deployedAt || 0;
      const upgradedSlot = makeWeaponSlot(s.id, nextLvl);
      const nextStats = getWeaponStats(s.id, nextLvl);

      if (prevDeployedGid && G.activeGadgets.has(prevDeployedGid)) {
        upgradedSlot.deployedGid = prevDeployedGid;
        upgradedSlot.deployedAt = prevDeployedAt;
        safeFire(G.ctx.updateData(`gadgets/${prevDeployedGid}`, {
          wId: nextStats.id,
          turretType: nextStats.turretType || "burst",
          dmg: Math.round(nextStats.dmg || 32),
          rpm: nextStats.rpm || 78,
          pierce: nextStats.pierce || 1,
          splash: nextStats.splash || 0,
          range: nextStats.range || 24,
          burstCount: nextStats.burstCount || 1,
          pap: nextLvl
        }));
      }

      G.weaponSlots[G.activeSlot] = upgradedSlot;
      G.reloadUntil = 0;
      G.hud.updateWeaponUI();
      G.syncMyPose(true);
      const extra = nextStats.transformNote
        ? ` — ${nextStats.transformNote}`
        : ` (💥 ${nextStats.burstDmg} dmg)`;
      G.hud.showToast(
        `${nextTier.short} ${nextStats.displayName}${upgradedSlot.deployedGid ? " (améliorée sur le terrain !)" : ""}${extra}`,
        nextTier.accent
      );
    }
  }

  function dispose() {
    G.scene.remove(previewGroup);
    previewRing.geometry.dispose();
    previewDisc.geometry.dispose();
    previewPillar.geometry.dispose();
    previewArrow.geometry.dispose();
    previewRingMat.dispose();
    previewFillMat.dispose();
    previewPillar.material.dispose();
  }

  return {
    switchWeapon,
    startReload,
    clearMyDeployedTurret,
    deployGadget,
    syncGadgetVisuals,
    hostTickGadgets,
    updateTurretsVisuals,
    onRemoteTurretShot,
    updateTurretPreview,
    collectZombieHitsOnRay,
    fireWeapon,
    performKnife,
    findNearestInteractable,
    handleInteractTap,
    dispose
  };
}
