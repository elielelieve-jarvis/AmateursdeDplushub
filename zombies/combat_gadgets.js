import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";
import {
  WEAPONS,
  PAP_TIERS,
  normalizePapLevel,
  getWeaponStats
} from "../../estetik/zombies_models.js";
import { pickWeightedBoxWeapon, computeWeaponHitDamage } from "./config.js";

export function makeWeaponSlot(wId, papInput = 0) {
  const pap = normalizePapLevel(papInput);
  const eff = getWeaponStats(wId, pap);
  return { id: eff.id, pap, ammo: eff.mag, reserve: eff.res, magMax: eff.mag, resMax: eff.res };
}

export function createCombatGadgets(G) {
  const raycaster = new THREE.Raycaster();

  function switchWeapon(idx) {
    if (G.weaponSlots.length < 2) return;
    const next = (idx + G.weaponSlots.length) % G.weaponSlots.length;
    if (next === G.activeSlot) return;
    G.activeSlot = next;
    G.reloadUntil = 0;
    G.hud.updateWeaponUI();
  }

  function startReload() {
    const s = G.curSlot(), d = G.curDef();
    if (performance.now() < G.reloadUntil || s.ammo >= s.magMax || s.reserve <= 0) return;
    G.reloadDur = (G.perks.speed ? d.rel * 0.5 : d.rel) * 1000;
    G.reloadUntil = performance.now() + G.reloadDur;
    G.hud.updateWeaponUI();
  }

  // --- GESTION DES GADGETS TACTIQUES ANCRÉS AU RELIEF ---
  function deployGadget(kind, pt, def, pap) {
    const now = Date.now();
    const gid = `g_${kind}_${G.ctx.myId}_${now}_${Math.random().toString(36).slice(2, 5)}`;
    const clampedX = Math.max(G.mapBounds.minX + 0.6, Math.min(G.mapBounds.maxX - 0.6, pt.x));
    const clampedZ = Math.max(G.mapBounds.minZ + 0.6, Math.min(G.mapBounds.maxZ - 0.6, pt.z));
    const groundY = G.getTerrainY(clampedX, clampedZ);
    const gy = Math.max(groundY, Math.min(groundY + 12, pt.y));

    const durMap = { monkey: 4200, mine: 45000, turret: 16000, firezone: 5500, orbital: 950 };
    const payload = {
      id: gid,
      kind,
      ownerId: G.ctx.myId,
      x: Math.round(clampedX * 10) / 10,
      y: Math.round(gy * 10) / 10,
      z: Math.round(clampedZ * 10) / 10,
      dmg: Math.round(computeWeaponHitDamage(def, G.perks.double, false)),
      splash: def.splash || 5.0,
      pap: normalizePapLevel(pap),
      bornAt: now,
      expAt: now + (durMap[kind] || 5000)
    };

    G.ctx.setData(`gadgets/${gid}`, payload);
    if (kind === "monkey") G.fx.monkeyChime();
    else if (kind === "mine") G.fx.mineBeep();
  }

  function syncGadgetVisuals(gadgetsObj) {
    const gMap = gadgetsObj || {};
    const validIds = new Set(Object.keys(gMap));

    for (const [gid, gm] of G.gadgetMeshes.entries()) {
      if (!validIds.has(gid)) {
        G.scene.remove(gm);
        G.gadgetMeshes.delete(gid);
        G.activeGadgets.delete(gid);
      }
    }

    for (const [gid, gd] of Object.entries(gMap)) {
      if (!gd) continue;
      G.activeGadgets.set(gid, gd);
      if (G.gadgetMeshes.has(gid)) continue;

      const gy = typeof gd.y === "number" ? gd.y : G.getTerrainY(gd.x, gd.z);
      if (gd.kind === "monkey" || gd.kind === "mine" || gd.kind === "turret") {
        const mesh = G.vfx.createDeployableMesh(gd.kind, gd.pap || 0);
        mesh.position.set(gd.x, gy, gd.z);
        G.scene.add(mesh);
        G.gadgetMeshes.set(gid, mesh);
        if (gd.ownerId !== G.ctx.myId && gd.kind === "monkey") G.fx.monkeyChime();
      } else if (gd.kind === "firezone" || gd.kind === "orbital") {
        const ringCol = gd.kind === "orbital"
          ? (gd.pap >= 3 ? 0xff2a6d : 0x38bdf8)
          : (gd.pap >= 3 ? 0xfacc15 : 0xf97316);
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
  }

  function hostTickGadgets(nowDate) {
    if (!G.ctx.isHost() || G.matchEnded) return;
    for (const [gid, gd] of G.activeGadgets.entries()) {
      const gy = typeof gd.y === "number" ? gd.y : G.getTerrainY(gd.x, gd.z);
      const gPt = new THREE.Vector3(gd.x, gy + 0.5, gd.z);

      if (gd.kind === "monkey" && nowDate >= gd.expAt) {
        G.ctx.setData(`gadgets/${gid}`, null);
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
        G.ctx.setData(`gadgets/${gid}`, null);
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
        if (nowDate >= gd.expAt) { G.ctx.setData(`gadgets/${gid}`, null); continue; }
        let triggered = false;
        for (const z of G.hostZombies.values()) {
          if (Math.hypot(z.x - gd.x, z.z - gd.z) <= 2.2 && Math.abs((z.y || 0) - gy) < 2.2) {
            triggered = true; break;
          }
        }
        if (triggered) {
          G.ctx.setData(`gadgets/${gid}`, null);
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
            deployGadget("firezone", gPt, { dmg: Math.round(dmgVal * 0.4), splash: 4.5 }, 3);
          }
        }
        continue;
      }

      if (gd.kind === "firezone") {
        if (nowDate >= gd.expAt) { G.ctx.setData(`gadgets/${gid}`, null); continue; }
        if (!gd._nextTick || nowDate >= gd._nextTick) {
          gd._nextTick = nowDate + 450;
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
        if (nowDate >= gd.expAt) { G.ctx.setData(`gadgets/${gid}`, null); continue; }
        const fireCd = (gd.pap || 0) >= 3 ? 165 : ((gd.pap || 0) >= 2 ? 210 : 270);
        if (!gd._nextTick || nowDate >= gd._nextTick) {
          gd._nextTick = nowDate + fireCd;
          let bestZ = null, bestD = 24;
          for (const z of G.hostZombies.values()) {
            if (z.phase !== "walk") continue;
            const d = Math.hypot(z.x - gd.x, z.z - gd.z);
            if (d < bestD) { bestD = d; bestZ = z; }
          }
          if (bestZ) {
            const tOrigin = new THREE.Vector3(gd.x, gy + 0.85, gd.z);
            const tTarget = new THREE.Vector3(bestZ.x, (bestZ.y || 0) + 1.1, bestZ.z);
            const tMesh = G.gadgetMeshes.get(gid);
            if (tMesh?.userData?.animPart) {
              tMesh.userData.animPart.rotation.y = Math.atan2(gd.x - bestZ.x, gd.z - bestZ.z);
            }
            G.vfx.spawnRemoteTracer(tOrigin, tTarget, gd.pap >= 3 ? 0x00f5ff : 0x2dd4bf, gd.pap >= 3 ? 0.045 : 0.032);
            G.fx.turretShot();
            G.horde.applyZombieDamageOnHost(bestZ.id, gd.ownerId, gd.dmg || 70, false, "turret", null, null, false);
          }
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

  // --- TIR HITSCAN + 10 MÉCANIQUES TACTIQUES + SYNCHRO MULTI ---
  function fireWeapon() {
    const nowPerf = performance.now();
    if (!G.isLocked || G.matchEnded || G.myStatus === "dead" || nowPerf < G.reloadUntil || G.isRepairingNow) return;

    const isDowned = G.myStatus === "down";
    const s = G.curSlot();
    const papLvl = isDowned ? 0 : s.pap;
    const d = isDowned ? getWeaponStats("m1911", 0) : G.curDef();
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

    if (d.special === "heal") {
      for (const [pid, rm] of G.remoteMeshes.entries()) {
        if (!rm.visible) continue;
        const allyC = rm.position.clone().add(new THREE.Vector3(0, 1.1, 0));
        const tA = allyC.clone().sub(origin).dot(baseDir);
        if (tA > 0 && tA < 42) {
          const distToRay = origin.clone().addScaledVector(baseDir, tA).distanceTo(allyC);
          if (distToRay <= (papLvl >= 3 ? 2.6 : 1.4)) {
            const healAmt = papLvl >= 3 ? 75 : (papLvl >= 2 ? 50 : 35);
            const hid = `hl_${G.ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
            G.ctx.setData(`heals/${hid}`, { id: hid, toId: pid, fromName: G.ctx.myPseudo, amount: healAmt, revive: papLvl >= 3, ts: Date.now() });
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
      const wHits = raycaster.intersectObjects(G.worldMeshes, false);
      const wallDist = wHits.length > 0 ? wHits[0].distance : maxRange;
      const endPt = origin.clone().addScaledVector(dir, wallDist);
      if (!firstEnd) firstEnd = endPt;

      if (d.special === "decoy" || d.special === "mine" || d.special === "turret" || d.special === "orbital") {
        const dropPt = endPt.clone();
        if (wHits.length === 0) dropPt.y = G.getTerrainY(dropPt.x, dropPt.z);
        const kind = d.special === "decoy" ? "monkey" : d.special;
        deployGadget(kind, dropPt, d, papLvl);
        G.vfx.spawnShotFX(gunMuzzleStart, dropPt, d, papLvl);
        if (p === 0) {
          const labelMap = {
            monkey: "🐒 Singe à Cymbales lancé ! La horde accourt !",
            mine: "🔴 Mine Claymore laser posée !",
            turret: "🤖 Tourelle Sentinelle déployée (16s) !",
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
          const bwHits = raycaster.intersectObjects(G.worldMeshes, false);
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
        G.vfx.spawnExplosion(hitPt, d.splash * 0.62, papLvl > 0 ? PAP_TIERS[papLvl].accent : d.tr, d.special);
        if (p === 0) G.fx.explode(d.special === "vortex" ? "vortex" : "fire");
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
            G.gore.spawnBloodSpray(op, 5, false);
            const extraPos = d.special === "vortex" ? hitPt : (d.special === "knockback" ? G.pos : null);
            G.horde.sendZombieDamage(ozId, spDmg, false, d.special, extraPos, splashUseInsta);
          }
        }
      }

      G.vfx.spawnShotFX(gunMuzzleStart, hitPt, d, papLvl);
    }

    const nbOnline = Object.keys(G.ctx.getPlayers()).length;
    if (nbOnline > 1 && firstEnd && (nowPerf - G.lastTracerNetAt >= 75 || d.rpm <= 600)) {
      G.lastTracerNetAt = nowPerf;
      const tid = `t_${G.ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      G.ctx.setData(`tracers/${tid}`, {
        id: tid, fromId: G.ctx.myId,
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
    if (!G.isLocked || G.myStatus !== "alive" || G.matchEnded || nowPerf - G.lastKnifeAt < 580) return;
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

  // --- INTERACTIONS [E] ADAPTÉES AU RELIEF ---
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

    for (const sta of G.stations) {
      const distXZ = Math.hypot(G.pos.x - sta.x, G.pos.z - sta.z);
      const distY = Math.abs(G.pos.y - (sta.y ?? 0));
      if (distXZ < 3.3 && distY < 2.0) return { kind: "station", def: sta };
    }
    return null;
  }

  function handleInteractTap() {
    const target = findNearestInteractable();
    if (!target || target.kind === "revive" || target.kind === "barricade") return;

    if (target.kind === "door") {
      const d = target.def;
      if (!G.spendPoints(d.cost)) return;
      G.seenOpenedDoors.add(d.id);
      G.fx.doorOpen();
      G.vfx.spawnSparkleBurst(new THREE.Vector3(d.x, (d.y ?? 0) + 1.0, d.z), 0xfacc15, 24);
      G.triggerCamShake(0.02, 260);
      G.ctx.setData(`unlockedDoors/${d.id}`, true);
      G.hud.showToast(`🔓 ${d.name} débloqué !`, "#22c55e");
      return;
    }

    const st = target.def;
    const stPos = new THREE.Vector3(st.x, (st.y ?? 0) + 0.8, st.z);

    if (st.type === "box") {
      if (!G.spendPoints(st.cost)) return;
      const heldIds = new Set(G.weaponSlots.map((w) => w.id));
      const pool = WEAPONS.filter((w) => w.id !== "m1911" && !heldIds.has(w.id));
      const picked = pickWeightedBoxWeapon(pool, G.recentBoxIds);
      G.recentBoxIds.push(picked.id);
      if (G.recentBoxIds.length > 4) G.recentBoxIds.shift();

      const isWonder = picked.rarity === "miracle" || picked.rarity === "epic" || picked.cat === "Tactique";
      G.fx.mysteryBox(isWonder);
      G.vfx.spawnSparkleBurst(stPos, picked.tr || "#facc15", isWonder ? 28 : 16);
      if (isWonder) G.hud.triggerScreenFlash("power", "rgba(250,204,21,0.42)");

      const newSlot = makeWeaponSlot(picked.id, 0);
      if (G.weaponSlots.length < 2) { G.weaponSlots.push(newSlot); G.activeSlot = 1; }
      else { G.weaponSlots[G.activeSlot] = newSlot; }
      G.reloadUntil = 0;
      G.hud.updateWeaponUI();
      G.hud.showToast(
        `${isWonder ? "🌟 TIRAGE FUN — " : "🎁 BOÎTE MYSTÈRE : "}${picked.name} (${picked.cat}) !`,
        picked.tr || "#facc15"
      );
    } else if (st.type === "perk") {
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
      G.hud.updateHpPerksUI();
      G.syncMyPose(true);
      G.hud.showToast(`${st.icon} ${st.name} bu !`, st.color);
    } else if (st.type === "ammo") {
      if (!G.spendPoints(st.cost)) return;
      G.fx.ammoRefill();
      G.vfx.spawnSparkleBurst(stPos, "#f59e0b", 18);
      G.weaponSlots.forEach((sl) => { sl.ammo = sl.magMax; sl.reserve = sl.resMax; });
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

      G.weaponSlots[G.activeSlot] = makeWeaponSlot(s.id, nextLvl);
      G.reloadUntil = 0;
      G.hud.updateWeaponUI();
      const nextStats = G.curDef();
      const extra = nextStats.transformNote ? ` — ${nextStats.transformNote}` : ` (💥 ${nextStats.burstDmg} dmg)`;
      G.hud.showToast(`${nextTier.short} ${nextStats.displayName}${extra}`, nextTier.accent);
    }
  }

  return {
    switchWeapon,
    startReload,
    deployGadget,
    syncGadgetVisuals,
    hostTickGadgets,
    collectZombieHitsOnRay,
    fireWeapon,
    performKnife,
    findNearestInteractable,
    handleInteractTap
  };
}
