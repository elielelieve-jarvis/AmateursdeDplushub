import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";
import { computeWaveTotal, computeZombieBaseHp } from "./config.js";
import { createStyledZombieMesh } from "./fx_chaos.js";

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

const SPECIAL_PRIORITY = {
  vortex: 5, knockback: 4, freeze: 3, toxic: 3, chain: 2, fire: 2, flame: 2, knife: 1, nuke: 6
};

export function createHostHorde(G) {
  // File de dégâts batchés côté client (1 seule écriture Firebase / 60 ms au lieu de 100+)
  const pendingClientHits = new Map();
  let lastHitFlushAt = 0;

  // Cumul des kills/points des alliés côté hôte (fusionné dans le patch périodique)
  const pendingAllyStats = new Map();

  function saveCurrentRecord(finalizeLeaderboard = false) {
    const latestState = G.getLatestState();
    if (!G.ctx.isHost() || !latestState) return;
    const stats = latestState.stats || {};
    const roster = latestState.roster || {};
    const names = Object.values(roster).map((p) => p.name);
    if (names.length === 0) return;

    const getKills = (pid) => (pid === G.ctx.myId ? Math.max(G.myKills, stats[pid]?.kills || 0) : (stats[pid]?.kills || 0));
    const totalKills = Object.keys(roster).reduce((s, pid) => s + getKills(pid), 0);
    const wave = Math.max(G.hostWave || 1, latestState.wave || 1);

    if (wave <= 1 && totalKills < 3 && !finalizeLeaderboard) return;
    if (wave <= 1 && totalKills === 0) return;

    const recId = `zm_${G.diffCfg.id}_${G.matchIdVal}`;
    const recPayload = {
      difficulty: G.diffCfg.id,
      difficultyLabel: G.diffCfg.label,
      difficultyIcon: G.diffCfg.icon,
      mapId: G.mapCfg.id,
      mapName: G.mapCfg.name,
      wave,
      totalKills,
      title: `${G.mapCfg.icon} ${G.mapCfg.name} — ${names.join(", ")}`,
      scoreLabel: `Manche ${wave} (${totalKills} kills)`,
      detail: `${G.diffCfg.icon} ${G.diffCfg.label} • ` + Object.entries(roster).map(([pid, p]) => `${p.name}: ${getKills(pid)} kills`).join(" • "),
      sortValue: wave * 100000 + totalKills,
      ts: Date.now()
    };

    if (G.ctx.saveRecord) {
      safeFire(G.ctx.saveRecord("zombies", recId, recPayload));
    }

    if (finalizeLeaderboard && !G.matchStatsRecorded && G.ctx.recordMatch) {
      G.matchStatsRecorded = true;
      safeFire(G.ctx.recordMatch("zombies", {
        matchKey: `zm_${G.matchIdVal}`,
        record: {
          ...recPayload,
          title: `${G.diffCfg.icon} [${G.diffCfg.label}] ${G.mapCfg.icon} ${G.mapCfg.name} — ${names.join(", ")}`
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
      }));
    }
  }

  function hydrateHostFromState(latestState, activePlayerCount, nowPerf) {
    const stWave = Math.max(1, Number(latestState.wave) || 1);
    G.hostWave = Math.max(G.hostWave || 1, stWave);
    G.hostWaveTotal = (typeof latestState.waveTotal === "number" && latestState.waveTotal > 0)
      ? latestState.waveTotal
      : computeWaveTotal(G.hostWave, Math.max(1, activePlayerCount), G.diffCfg);
    G.hostWaveKilled = Math.max(0, Math.min(G.hostWaveTotal, Number(latestState.waveKilled) || 0));
    G.hostNextWaveAt = 0;
    G.hostNextSpawnAt = nowPerf + 900;

    // Reconstruit les zombies actifs depuis Firebase si l'hôte change en pleine manche
    G.hostZombies.clear();
    pendingAllyStats.clear();
    const openZones = G.physics.getOpenZones(latestState.unlockedDoors || {});
    const baseHp = computeZombieBaseHp(G.hostWave, G.diffCfg);
    const baseSpd = (3.35 + Math.min(3.6, (G.hostWave - 1) * 0.22)) * G.diffCfg.spdMult;
    const coopBossScale = 1 + Math.max(0, activePlayerCount - 1) * 0.40;
    const defaultBarId = [...G.barricadeObjects.keys()][0] || "bar_1";

    let restoredBosses = 0;
    let restoredSprinters = 0;
    let restoredSlows = 0;

    Object.entries(latestState.zombies || {}).forEach(([zid, z]) => {
      if (!z) return;
      const isBoss = Boolean(z.b || z.isBoss);
      const kind = z.k === "s" ? "sprinter" : (z.k === "l" ? "slow" : "normal");
      if (isBoss) restoredBosses++;
      else if (kind === "sprinter") restoredSprinters++;
      else if (kind === "slow") restoredSlows++;

      const zx = safeNum(Number(z.x), 0);
      const zz = safeNum(Number(z.z), 0);
      const zy = safeNum(z.y, G.getTerrainY(zx, zz));
      const maxHp = Math.max(1, isBoss
        ? safeNum(z.mhp, Math.round(baseHp * G.diffCfg.bossHpMult * coopBossScale))
        : (kind === "sprinter" ? Math.round(baseHp * 0.78) : (kind === "slow" ? Math.round(baseHp * 1.40) : baseHp)));
      const hp = isBoss && Number.isFinite(z.hp) ? Math.max(1, z.hp) : maxHp;
      const speed = isBoss
        ? Math.min(7.5, baseSpd * 1.10)
        : (kind === "sprinter" ? Math.min(9.2, baseSpd * 1.62) : (kind === "slow" ? Math.max(1.1, baseSpd * 0.38) : baseSpd));
      const nearNode = G.physics.findNearestNavNode(zx, zy, zz, openZones);

      G.hostZombies.set(zid, {
        id: zid,
        variant: z.v || 0,
        kind,
        barId: defaultBarId,
        phase: "walk",
        climbT: 0,
        ripAccum: 0,
        fromNodeId: nearNode?.id || null,
        toNodeId: null,
        segStartX: zx, segStartY: zy, segStartZ: zz, segLen: 1,
        x: zx, y: zy, z: zz,
        yaw: safeNum(z.yaw, 0),
        hp, maxHp, speed, isBoss,
        slowUntil: (z.f || z.frozen) ? Date.now() + 1800 : 0,
        animState: z.st || "walk",
        lastCheckAt: nowPerf, lastCheckX: zx, lastCheckZ: zz
      });
    });

    G.hostBossesThisWave = Math.max(G.hostBossesThisWave || 0, restoredBosses);
    G.hostSprintersThisWave = Math.max(G.hostSprintersThisWave || 0, restoredSprinters);
    G.hostSlowsThisWave = Math.max(G.hostSlowsThisWave || 0, restoredSlows);
    // Alignement exact anti-deadlock : waveSpawned ne dépasse jamais waveKilled + vivants
    G.hostWaveSpawned = Math.min(G.hostWaveTotal, G.hostWaveKilled + G.hostZombies.size);
    G.hostSpawnSeq = Math.max(G.hostSpawnSeq || 0, G.hostWaveSpawned + 20);
  }

  function maybeSpawnDrop(x, y, z, isBoss = false) {
    if (G.hostDropsThisWave >= G.diffCfg.maxDropsPerWave) return;
    const chance = isBoss ? G.diffCfg.bossDropChance : G.diffCfg.dropChance;
    if (Math.random() > chance) return;
    G.hostDropsThisWave++;
    const types = ["maxammo", "insta", "double", "nuke"];
    const type = types[Math.floor(Math.random() * types.length)];
    const did = `dr_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    safeFire(G.ctx.setData(`drops/${did}`, {
      id: did, type,
      x: round1(x),
      y: round1(y),
      z: round1(z),
      exp: Date.now() + G.diffCfg.dropLifetimeMs
    }));
  }

  function applyZombieDamageOnHost(zId, fromId, dmg, headshot, special, px = null, pz = null, isInsta = false) {
    const z = G.hostZombies.get(zId);
    if (!z) return;

    if (z.isBoss && special === "nuke") return;

    if (special === "freeze" || special === "toxic") {
      z.slowUntil = Date.now() + (z.isBoss ? 1800 : 4200);
    }
    if (special === "vortex" && !z.isBoss && Number.isFinite(px) && Number.isFinite(pz) && z.phase === "walk") {
      const tx = Math.max(G.mapBounds.minX + 0.8, Math.min(G.mapBounds.maxX - 0.8, z.x + (px - z.x) * 0.55));
      const tz = Math.max(G.mapBounds.minZ + 0.8, Math.min(G.mapBounds.maxZ - 0.8, z.z + (pz - z.z) * 0.55));
      if (!G.physics.pointHitsWallXZ(tx, tz, z.y, 0.42)) {
        z.x = tx; z.z = tz;
        z.y = Math.max(z.y, G.getTerrainY(tx, tz));
        z.toNodeId = null;
      }
    }
    if (special === "knockback" && Number.isFinite(px) && Number.isFinite(pz) && z.phase === "walk") {
      const dx = z.x - px, dz = z.z - pz;
      const d = Math.hypot(dx, dz) || 1;
      const pushDist = z.isBoss ? 1.8 : 4.6;
      const steps = 6;
      for (let s = 1; s <= steps; s++) {
        const nx = z.x + (dx / d) * (pushDist / steps);
        const nz = z.z + (dz / d) * (pushDist / steps);
        if (nx < G.mapBounds.minX + 0.8 || nx > G.mapBounds.maxX - 0.8 || nz < G.mapBounds.minZ + 0.8 || nz > G.mapBounds.maxZ - 0.8) break;
        if (G.physics.pointHitsWallXZ(nx, nz, z.y, 0.45)) break;
        z.x = nx; z.z = nz;
      }
      z.y = Math.max(z.y, G.getTerrainY(z.x, z.z));
      z.toNodeId = null;
      z.slowUntil = Math.max(z.slowUntil || 0, Date.now() + 900);
    }

    let appliedDmg = safeNum(Number(dmg), 30);
    if (appliedDmg <= 0) appliedDmg = 30;
    if (z.isBoss && (isInsta || appliedDmg >= 5000)) {
      appliedDmg = Math.min(appliedDmg, 240);
    }

    z.hp = safeNum(z.hp, z.maxHp || 100) - appliedDmg;
    const zmRef = G.zombieMeshes.get(zId);
    if (zmRef && z.isBoss) {
      zmRef.userData.hp = Math.max(0, z.hp);
      zmRef.userData.maxHp = z.maxHp;
    }

    if (z.hp <= 0) {
      const deathPos = new THREE.Vector3(safeNum(z.x), safeNum(z.y), safeNum(z.z));
      const wasBoss = z.isBoss;
      G.hostZombies.delete(zId);
      if (zmRef) { G.scene.remove(zmRef); G.zombieMeshes.delete(zId); }
      G.triggerDoomZombieDeathAt(deathPos, wasBoss, headshot);

      G.hostWaveKilled++;
      if (z.phase === "walk" && special !== "nuke") maybeSpawnDrop(deathPos.x, deathPos.y, deathPos.z, wasBoss);
      const latestState = G.getLatestState();
      const mult = (latestState?.doubleUntil || 0) > Date.now() ? 2 : 1;
      const baseKillPts = special === "knife" ? 130 : (headshot ? 100 : 60);
      const bonus = Math.round(baseKillPts * (wasBoss ? 8 : (z.kind === "sprinter" ? 1.5 : 1)) * mult);
      if (fromId === G.ctx.myId) {
        G.myKills++; G.myPoints += bonus; G.syncMyStats(false);
      } else if (fromId) {
        // Cumul sans perte ni rafale d'écritures Firebase !
        const acc = pendingAllyStats.get(fromId) || { points: 0, kills: 0 };
        acc.points += bonus;
        acc.kills += 1;
        pendingAllyStats.set(fromId, acc);
      }
    }
  }

  // Exécution locale côté hôte de la Nuke (zéro flood de 30 zHits !)
  function handleNukeOnHost() {
    if (!G.ctx.isHost() || G.matchEnded) return;
    for (const [zid, z] of [...G.hostZombies.entries()]) {
      if (z.isBoss) continue;
      applyZombieDamageOnHost(zid, G.ctx.myId, 99999, false, "nuke", null, null, false);
    }
  }

  function sendZombieDamage(zId, dmg, headshot, special, pullPos = null, isInsta = false) {
    const cleanDmg = Math.max(1, Math.round(safeNum(Number(dmg), 30)));
    if (G.ctx.isHost()) {
      applyZombieDamageOnHost(
        zId, G.ctx.myId, cleanDmg, Boolean(headshot), special || null,
        Number.isFinite(pullPos?.x) ? pullPos.x : null,
        Number.isFinite(pullPos?.z) ? pullPos.z : null,
        Boolean(isInsta)
      );
      return;
    }
    // Client : agrège tous les hits sur le même zombie dans une fenêtre de 60 ms !
    const existing = pendingClientHits.get(zId);
    const px = Number.isFinite(pullPos?.x) ? round1(pullPos.x) : null;
    const pz = Number.isFinite(pullPos?.z) ? round1(pullPos.z) : null;
    if (existing) {
      existing.dmg = Math.min(99999, existing.dmg + cleanDmg);
      existing.headshot = existing.headshot || Boolean(headshot);
      existing.insta = existing.insta || Boolean(isInsta);
      if (special && (SPECIAL_PRIORITY[special] || 0) >= (SPECIAL_PRIORITY[existing.special] || 0)) {
        existing.special = special;
      }
      if (px !== null && pz !== null) { existing.px = px; existing.pz = pz; }
    } else {
      pendingClientHits.set(zId, {
        zId,
        dmg: cleanDmg,
        headshot: Boolean(headshot),
        special: special || null,
        insta: Boolean(isInsta),
        px,
        pz
      });
    }
  }

  // Envoie 1 SEUL paquet compact contenant tous les dégâts accumulés côté client
  function flushPendingHits(nowPerf) {
    if (G.ctx.isHost() || G.matchEnded || pendingClientHits.size === 0) return;
    if (nowPerf - lastHitFlushAt < 60) return;
    lastHitFlushAt = nowPerf;

    const hits = [];
    for (const h of pendingClientHits.values()) {
      hits.push({
        zId: h.zId,
        dmg: Math.max(1, Math.round(safeNum(h.dmg, 30))),
        h: h.headshot ? 1 : 0,
        sp: h.special || null,
        i: h.insta ? 1 : 0,
        px: h.px,
        pz: h.pz
      });
    }
    pendingClientHits.clear();

    const hid = `zb_${G.ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    safeFire(G.ctx.setData(`zHits/${hid}`, {
      id: hid,
      fromId: G.ctx.myId,
      hits,
      ts: Date.now()
    }));
  }

  function pickActiveBarricadeDef(unlockedDoors) {
    const openZones = G.physics.getOpenZones(unlockedDoors);
    const list = [];
    for (const obj of G.barricadeObjects.values()) {
      if (openZones.has(obj.def.zone)) list.push(obj.def);
    }
    return list[Math.floor(Math.random() * list.length)] || [...G.barricadeObjects.values()][0].def;
  }

  async function triggerGameOver() {
    if (G.matchEnded) return;
    safeFire(G.ctx.updateData("", { phase: "ended" }));
    saveCurrentRecord(true);
  }

  function rescueZombieIfCorrupted(z, openZones) {
    if (!Number.isFinite(z.hp) || z.hp <= 0) z.hp = Math.max(1, safeNum(z.maxHp, 100));
    if (!Number.isFinite(z.maxHp) || z.maxHp <= 0) z.maxHp = z.hp;
    if (!Number.isFinite(z.x) || !Number.isFinite(z.y) || !Number.isFinite(z.z) || !Number.isFinite(z.yaw)) {
      const safeNode = G.navNodes.find((n) => openZones.has(n.zone)) || G.navNodes[0];
      z.x = safeNode ? safeNode.x : 0;
      z.z = safeNode ? safeNode.z : 0;
      z.y = safeNode ? (safeNode.onTerrain ? G.getTerrainY(safeNode.x, safeNode.z) : safeNode.y) : G.getTerrainY(0, 0);
      z.yaw = 0;
      z.phase = "walk";
      z.fromNodeId = safeNode?.id || null;
      z.toNodeId = null;
    }
  }

  function hostTickZombies(nowPerf, dt) {
    const latestState = G.getLatestState();
    if (!G.ctx.isHost() || G.matchEnded || !latestState) return;

    const nowDate = Date.now();
    const unlockedDoors = latestState.unlockedDoors || {};
    const openZones = G.physics.getOpenZones(unlockedDoors);
    const pStates = latestState.playersState || {};
    const connected = G.ctx.getPlayers() || {};

    const activePlayers = Object.entries(latestState.roster || {}).filter(([pid]) => connected[pid]);

    // Migration d'hôte transparente
    if (!G.wasHost || (Number(latestState.wave) || 1) > G.hostWave) {
      hydrateHostFromState(latestState, activePlayers.length, nowPerf);
      G.wasHost = true;
    }

    // Garde-fou horloge sur les timers de spawn / vague
    if (G.hostNextSpawnAt > nowPerf + 6000) G.hostNextSpawnAt = nowPerf + 800;
    if (G.hostNextWaveAt > nowPerf + 8000) G.hostNextWaveAt = nowPerf + 4000;

    // Filtre strict anti-NaN sur les positions des cibles vivantes
    const aliveTargets = Object.entries(latestState.roster || {})
      .filter(([pid]) => {
        if (!connected[pid]) return false;
        if (pid === G.ctx.myId) return G.myStatus === "alive" && Number.isFinite(G.pos.x) && Number.isFinite(G.pos.z);
        const ps = pStates[pid];
        return ps?.status === "alive" && Number.isFinite(ps.x) && Number.isFinite(ps.z);
      })
      .map(([pid]) => (pid === G.ctx.myId
        ? { id: pid, x: G.pos.x, y: safeNum(G.pos.y, G.getTerrainY(G.pos.x, G.pos.z)), z: G.pos.z }
        : { id: pid, x: pStates[pid].x, y: safeNum(pStates[pid].y, G.getTerrainY(pStates[pid].x, pStates[pid].z)), z: pStates[pid].z }));

    const anyAliveOrSoloReviving = activePlayers.some(([pid]) => {
      const stP = pid === G.ctx.myId ? G.myStatus : pStates[pid]?.status;
      if (stP === "alive") return true;
      if (activePlayers.length === 1 && stP === "down" && G.perks.revive) return true;
      return false;
    });
    if (activePlayers.length > 0 && !anyAliveOrSoloReviving) {
      triggerGameOver();
      return;
    }

    // Garde-fou ANTI-DEADLOCK DE VAGUE : si tous ont spawn et 0 survivant, on valide la fin de manche !
    if (G.hostZombies.size === 0 && G.hostWaveSpawned >= G.hostWaveTotal && G.hostWaveKilled < G.hostWaveTotal) {
      G.hostWaveKilled = G.hostWaveTotal;
    }

    if (G.hostWaveKilled >= G.hostWaveTotal) {
      if (!G.hostNextWaveAt) {
        G.hostNextWaveAt = nowPerf + 4000;
        const endPatch = { nextWaveAt: nowDate + 4000, waveKilled: G.hostWaveKilled, zombies: null };
        for (const [allyId, acc] of pendingAllyStats.entries()) {
          const curSt = latestState?.stats?.[allyId] || { points: G.diffCfg.startPoints, kills: 0, downs: 0, revives: 0 };
          endPatch[`stats/${allyId}/points`] = Math.round((curSt.points || 0) + acc.points);
          endPatch[`stats/${allyId}/kills`] = (curSt.kills || 0) + acc.kills;
        }
        pendingAllyStats.clear();
        safeFire(G.ctx.updateData("", endPatch));
        saveCurrentRecord(false);
      } else if (nowPerf >= G.hostNextWaveAt) {
        G.hostWave = Math.max(G.hostWave, Number(latestState.wave) || 1) + 1;
        G.hostWaveSpawned = 0;
        G.hostWaveKilled = 0;
        G.hostSpawnSeq = 0;
        G.hostSprintersThisWave = 0;
        G.hostSlowsThisWave = 0;
        G.hostBossesThisWave = 0;
        G.hostDropsThisWave = 0;
        G.hostWaveTotal = computeWaveTotal(G.hostWave, Math.max(1, activePlayers.length), G.diffCfg);
        G.hostNextWaveAt = 0;
        G.hostZombies.clear();
        if (G.pendingHitDeletes) G.pendingHitDeletes.clear();
        for (const zm of G.zombieMeshes.values()) G.scene.remove(zm);
        G.zombieMeshes.clear();
        safeFire(G.ctx.updateData("", {
          wave: G.hostWave, waveTotal: G.hostWaveTotal, waveSpawned: 0, waveKilled: 0,
          nextWaveAt: 0, zombies: null, zHits: null, tracers: null
        }));
        saveCurrentRecord(false);
      }
      return;
    }

    // Spawn de nouveaux zombies
    if (G.hostZombies.size < G.diffCfg.maxActive && G.hostWaveSpawned < G.hostWaveTotal && nowPerf >= G.hostNextSpawnAt) {
      const bossesNeeded = (G.hostWave % 5 === 0) ? G.diffCfg.bossCount(G.hostWave) : 0;
      const bossesLeft = bossesNeeded - G.hostBossesThisWave;
      const remainingSpawns = G.hostWaveTotal - G.hostWaveSpawned;
      const bossStride = bossesNeeded > 0 ? Math.max(2, Math.floor(G.hostWaveTotal / (bossesNeeded + 1))) : 999;

      const isBoss = bossesLeft > 0 && (
        remainingSpawns <= bossesLeft ||
        (G.hostWaveSpawned > 0 && G.hostWaveSpawned % bossStride === 0)
      );

      let kind = "normal";
      if (isBoss) {
        G.hostBossesThisWave++;
        G.fx.sprintScream();
        G.hud.showToast(`👹 BOSS BLINDÉ EN APPROCHE (${G.hostBossesThisWave}/${bossesNeeded}) !`, "#ef4444");
      } else {
        const maxSprinters = G.diffCfg.maxSprinters(G.hostWave);
        const maxSlows = G.diffCfg.maxSlows(G.hostWave);
        const sprintersLeft = maxSprinters - G.hostSprintersThisWave;
        if (sprintersLeft > 0 && (Math.random() < 0.28 || remainingSpawns - bossesLeft <= sprintersLeft)) {
          kind = "sprinter";
          G.hostSprintersThisWave++;
          G.fx.sprintScream();
          G.hud.showToast("⚡ UN ZOMBIE SPRINTEUR ARRIVE !", "#ff006e");
        } else if (G.hostSlowsThisWave < maxSlows && Math.random() < 0.18) {
          kind = "slow";
          G.hostSlowsThisWave++;
        }
      }

      const barDef = pickActiveBarricadeDef(unlockedDoors);
      const baseHp = computeZombieBaseHp(G.hostWave, G.diffCfg);
      const baseSpd = (3.35 + Math.min(3.6, (G.hostWave - 1) * 0.22)) * G.diffCfg.spdMult;

      let hp = baseHp;
      let speed = baseSpd * (0.92 + Math.random() * 0.16);
      if (isBoss) {
        const coopBossScale = 1 + Math.max(0, activePlayers.length - 1) * 0.40;
        hp = Math.round(baseHp * G.diffCfg.bossHpMult * coopBossScale);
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
      const spY = G.getTerrainY(spX, spZ);
      G.hostSpawnSeq = (G.hostSpawnSeq || 0) + 1;
      const zid = `z_${G.hostWave}_${G.hostSpawnSeq}`;
      G.hostZombies.set(zid, {
        id: zid, variant: G.hostWaveSpawned % 2, kind, barId: barDef.id,
        phase: "approach", climbT: 0, ripAccum: 0,
        fromNodeId: barDef.entryNodeId, toNodeId: null,
        segStartX: barDef.innerPos.x, segStartY: barDef.innerPos.y ?? spY, segStartZ: barDef.innerPos.z, segLen: 1,
        x: spX, y: spY, z: spZ,
        yaw: 0, hp: Math.max(1, hp), maxHp: Math.max(1, hp), speed, isBoss, slowUntil: 0, animState: "walk",
        lastCheckAt: nowPerf, lastCheckX: spX, lastCheckZ: spZ
      });
      G.hostWaveSpawned++;
      const rawDelay = Math.max(380, 1380 - G.hostWave * 55) * G.diffCfg.spawnDelayMult;
      G.hostNextSpawnAt = nowPerf + Math.max(250, rawDelay);
    }

    const activeMonkeys = [];
    for (const gd of G.activeGadgets.values()) {
      if (gd.kind === "monkey" && nowDate < gd.expAt && Number.isFinite(gd.x) && Number.isFinite(gd.z)) {
        activeMonkeys.push(gd);
      }
    }

    // Déplacement de la horde
    for (const z of G.hostZombies.values()) {
      rescueZombieIfCorrupted(z, openZones);

      const spd = z.speed * (nowDate < (z.slowUntil || 0) ? (z.isBoss ? 0.65 : 0.32) : 1.0);
      const barObj = G.barricadeObjects.get(z.barId);
      const barDef = barObj?.def;

      if (z.phase !== "walk" && !barDef) {
        z.phase = "walk";
      }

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
        z.y = G.getTerrainY(z.x, z.z);
        continue;
      }

      if (z.phase === "rip" && barDef) {
        const planks = G.barricadeCounts[z.barId] ?? 5;
        z.yaw = Math.atan2(-(barDef.x - z.x), -(barDef.z - z.z));
        z.y = G.getTerrainY(z.x, z.z);
        if (planks <= 0) { z.phase = "climb"; z.climbT = 0; z.animState = "climb"; }
        else {
          z.animState = "rip";
          z.ripAccum += dt * G.diffCfg.ripMult * (nowDate < (z.slowUntil || 0) ? 0.35 : 1.0);
          const ripTime = z.isBoss ? 0.55 : (z.kind === "sprinter" ? 0.80 : (z.kind === "slow" ? 2.1 : 1.30));
          if (z.ripAccum >= ripTime) {
            z.ripAccum = 0;
            const nextP = Math.max(0, planks - 1);
            G.barricadeCounts[z.barId] = nextP;
            barObj.setPlanks(nextP);
            safeFire(G.ctx.setData(`barricades/${z.barId}`, nextP));
            G.fx.woodBreak();
          }
        }
        continue;
      }

      if (z.phase === "climb" && barDef) {
        z.climbT = Math.min(1, z.climbT + dt * (z.kind === "sprinter" ? 1.55 : (z.kind === "slow" ? 0.65 : 1.15)));
        z.animState = "climb";
        z.x = barDef.outerPos.x + (barDef.innerPos.x - barDef.outerPos.x) * z.climbT;
        z.z = barDef.outerPos.z + (barDef.innerPos.z - barDef.outerPos.z) * z.climbT;
        const yOut = barDef.outerPos.y ?? G.getTerrainY(barDef.outerPos.x, barDef.outerPos.z);
        const yIn = barDef.innerPos.y ?? G.getTerrainY(barDef.innerPos.x, barDef.innerPos.z);
        z.y = yOut + (yIn - yOut) * z.climbT + Math.sin(z.climbT * Math.PI) * 0.95;
        z.yaw = Math.atan2(-(barDef.innerPos.x - barDef.outerPos.x), -(barDef.innerPos.z - barDef.outerPos.z));
        if (z.climbT >= 1) {
          z.y = G.getTerrainY(z.x, z.z);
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
          if (d <= pullRange && d < bestD) { bestD = d; bestT = { x: mk.x, y: safeNum(mk.y, G.getTerrainY(mk.x, mk.z)), z: mk.z }; }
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

      const curNode = (z.fromNodeId && G.navNodeById.has(z.fromNodeId))
        ? G.navNodeById.get(z.fromNodeId)
        : G.physics.findNearestNavNode(z.x, z.y, z.z, openZones);
      const tgtNode = G.physics.findNearestNavNode(bestT.x, bestT.y, bestT.z, openZones);

      if (z.toNodeId) {
        const toN = G.navNodeById.get(z.toNodeId);
        if (!toN) { z.toNodeId = null; continue; }
        const isLadderEdge = Boolean(curNode?.edgeClimb?.[toN.id]);
        const isStairEdge = Boolean(curNode?.isStair || toN.isStair);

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
            z.y = toN.onTerrain ? G.getTerrainY(toN.x, toN.z) : toN.y;
            z.fromNodeId = toN.id; z.toNodeId = null; z.animState = "walk";
          } else {
            const step = Math.min(distXZ, spd * dt);
            const vx = (dx / distXZ) * step;
            const vz = (dz / distXZ) * step;
            z.yaw = Math.atan2(-dx, -dz); z.animState = "walk";

            if (isStairEdge) {
              z.x += vx; z.z += vz;
            } else {
              let moved = false;
              const yForX = (curNode?.onTerrain && toN.onTerrain) ? G.getTerrainY(z.x + vx, z.z) : z.y;
              if (!G.physics.pointHitsWallXZ(z.x + vx, z.z, yForX, 0.36)) { z.x += vx; moved = true; }
              const yForZ = (curNode?.onTerrain && toN.onTerrain) ? G.getTerrainY(z.x, z.z + vz) : z.y;
              if (!G.physics.pointHitsWallXZ(z.x, z.z + vz, yForZ, 0.36)) { z.z += vz; moved = true; }
              if (!moved) {
                const side = (z.variant % 2 === 0 ? 1 : -1);
                const tx = (-vz) * side, tz = (vx) * side;
                if (!G.physics.pointHitsWallXZ(z.x + tx, z.z + tz, z.y, 0.36)) { z.x += tx; z.z += tz; }
                else if (!G.physics.pointHitsWallXZ(z.x - tx, z.z - tz, z.y, 0.36)) { z.x -= tx; z.z -= tz; }
                else { z.toNodeId = null; }
              }
            }

            if (curNode?.onTerrain && toN.onTerrain) {
              z.y = G.getTerrainY(z.x, z.z);
            } else {
              const remFrac = Math.max(0, Math.min(1, 1 - (distXZ - step) / Math.max(0.1, z.segLen)));
              const interpY = z.segStartY + (toN.y - z.segStartY) * remFrac;
              z.y = Math.max(interpY, G.getTerrainY(z.x, z.z));
            }
          }
        }
        continue;
      }

      const bothOnTerrain = Boolean(curNode?.onTerrain && tgtNode?.onTerrain && Math.abs(bestT.y - G.getTerrainY(bestT.x, bestT.z)) < 0.85);
      const onSameSlope = Boolean(curNode?.isStair && tgtNode && curNode.id === tgtNode.id && Math.abs(bestT.y - z.y) < 1.5);
      const sameZoneDirect = curNode && tgtNode && curNode.zone === tgtNode.zone &&
        ((bothOnTerrain && Math.hypot(bestT.x - z.x, bestT.z - z.z) < 12.0) ||
         (!bothOnTerrain && Math.abs(bestT.y - z.y) < 0.85 && (curNode.id === tgtNode.id || (Math.hypot(bestT.x - z.x, bestT.z - z.z) < 8.5 && Math.abs(curNode.y - tgtNode.y) < 0.35)))) &&
        !G.physics.segmentHitsWallXZ(z.x, z.z, bestT.x, bestT.z, z.y, 0.32, bestT.y);

      if (sameZoneDirect || onSameSlope) {
        const dx = bestT.x - z.x, dz = bestT.z - z.z;
        const distXZ = Math.hypot(dx, dz) || 0.001;
        z.yaw = Math.atan2(-dx, -dz); z.animState = "walk";

        const step = Math.min(distXZ, spd * dt);
        const vx = (dx / distXZ) * step, vz = (dz / distXZ) * step;
        let movedDirect = false;
        const yTestX = bothOnTerrain ? G.getTerrainY(z.x + vx, z.z) : z.y;
        if (!G.physics.pointHitsWallXZ(z.x + vx, z.z, yTestX, 0.38)) { z.x += vx; movedDirect = true; }
        const yTestZ = bothOnTerrain ? G.getTerrainY(z.x, z.z + vz) : z.y;
        if (!G.physics.pointHitsWallXZ(z.x, z.z + vz, yTestZ, 0.38)) { z.z += vz; movedDirect = true; }
        if (!movedDirect) {
          const side = (z.variant % 2 === 0 ? 1 : -1);
          const tx = (-vz) * side, tz = (vx) * side;
          if (!G.physics.pointHitsWallXZ(z.x + tx, z.z + tz, z.y, 0.38)) { z.x += tx; z.z += tz; }
          else if (!G.physics.pointHitsWallXZ(z.x - tx, z.z - tz, z.y, 0.38)) { z.x -= tx; z.z -= tz; }
        }
        z.x = Math.max(G.mapBounds.minX, Math.min(G.mapBounds.maxX, z.x));
        z.z = Math.max(G.mapBounds.minZ, Math.min(G.mapBounds.maxZ, z.z));

        if (bothOnTerrain) {
          z.y = G.getTerrainY(z.x, z.z);
        } else if (onSameSlope) {
          const dy = bestT.y - z.y;
          z.y = Math.max(G.getTerrainY(z.x, z.z), z.y + Math.sign(dy) * Math.min(Math.abs(dy), spd * 0.7 * dt));
        } else {
          z.y = Math.max(curNode.y, G.getTerrainY(z.x, z.z));
        }

        const freshNode = G.physics.findNearestNavNode(z.x, z.y, z.z, openZones);
        if (freshNode && Math.abs(freshNode.y - z.y) < 1.1) z.fromNodeId = freshNode.id;
      } else if (curNode && tgtNode) {
        const nextN = G.physics.getNextPathNode(curNode.id, tgtNode.id, unlockedDoors);
        if (nextN && nextN.id !== curNode.id) {
          const distToCur = Math.hypot(curNode.x - z.x, curNode.z - z.z);
          const needsAlign = (Boolean(curNode.edgeClimb?.[nextN.id]) || (!curNode.onTerrain && Math.abs(nextN.y - curNode.y) > 0.25) || G.physics.segmentHitsWallXZ(z.x, z.z, nextN.x, nextN.z, z.y, 0.30, nextN.y)) && distToCur > 0.7;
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
            if (!G.physics.pointHitsWallXZ(z.x + vx, z.z, z.y, 0.38)) z.x += vx;
            if (!G.physics.pointHitsWallXZ(z.x, z.z + vz, z.y, 0.38)) z.z += vz;
            if (curNode.onTerrain) z.y = G.getTerrainY(z.x, z.z);
            z.yaw = Math.atan2(-vx, -vz);
          }
        }
      }

      if (nowPerf - z.lastCheckAt > 2400) {
        const moved = Math.hypot(z.x - z.lastCheckX, z.z - z.lastCheckZ);
        z.lastCheckAt = nowPerf; z.lastCheckX = z.x; z.lastCheckZ = z.z;
        if (moved < 0.30 && bestD > 2.0 && curNode) {
          const rescue = (tgtNode && G.physics.getNextPathNode(curNode.id, tgtNode.id, unlockedDoors)) || curNode;
          z.x = rescue.x; z.z = rescue.z;
          z.y = rescue.onTerrain ? G.getTerrainY(rescue.x, rescue.z) : rescue.y;
          z.fromNodeId = rescue.id; z.toNodeId = null;
        }
      }
    }

    // Synchro locale des meshes zombies sur l'hôte
    for (const [zid, zm] of G.zombieMeshes.entries()) {
      if (!G.hostZombies.has(zid)) { G.scene.remove(zm); G.zombieMeshes.delete(zid); }
    }
    for (const [zid, z] of G.hostZombies.entries()) {
      let zm = G.zombieMeshes.get(zid);
      if (!zm) {
        zm = createStyledZombieMesh({
          isBoss: z.isBoss, mapId: G.mapCfg.zombieTheme || "bunker", variant: z.variant, kind: z.kind
        });
        zm.position.set(safeNum(z.x), safeNum(z.y), safeNum(z.z));
        G.scene.add(zm); G.zombieMeshes.set(zid, zm);
      }
      zm.visible = true;
      zm.userData.targetPos.set(safeNum(z.x), safeNum(z.y), safeNum(z.z));
      zm.userData.targetYaw = safeNum(z.yaw);
      zm.userData.state = z.animState;
      zm.userData.frozen = nowDate < (z.slowUntil || 0);
      if (z.isBoss) { zm.userData.hp = Math.max(0, safeNum(z.hp)); zm.userData.maxHp = Math.max(1, safeNum(z.maxHp, 1)); }
    }

    // Synchro réseau groupée unique (zombies + stats alliés + purge zHits + GC) toutes les 160 ms
    if (nowPerf - G.lastHostSimSync >= 160) {
      G.lastHostSimSync = nowPerf;
      const zOut = {};
      for (const [id, z] of G.hostZombies.entries()) {
        const entry = {
          id, v: z.variant || 0, k: z.kind === "sprinter" ? "s" : (z.kind === "slow" ? "l" : "n"),
          x: round1(z.x), y: round1(z.y), z: round1(z.z),
          yaw: round2(z.yaw), st: z.animState || "walk",
          b: z.isBoss ? 1 : 0, f: nowDate < (z.slowUntil || 0) ? 1 : 0
        };
        if (z.isBoss) {
          entry.hp = Math.max(0, Math.round(safeNum(z.hp, 1)));
          entry.mhp = Math.max(1, Math.round(safeNum(z.maxHp, 1)));
        }
        zOut[id] = entry;
      }

      const patch = {
        zombies: Object.keys(zOut).length > 0 ? zOut : null,
        waveSpawned: G.hostWaveSpawned,
        waveKilled: G.hostWaveKilled
      };

      // Intègre les kills/points cumulés des alliés dans le MÊME patch atomique
      for (const [allyId, acc] of pendingAllyStats.entries()) {
        const curSt = latestState?.stats?.[allyId] || { points: G.diffCfg.startPoints, kills: 0, downs: 0, revives: 0 };
        patch[`stats/${allyId}/points`] = Math.round((curSt.points || 0) + acc.points);
        patch[`stats/${allyId}/kills`] = (curSt.kills || 0) + acc.kills;
      }
      pendingAllyStats.clear();

      // Purge les zHits déjà traités dans le MÊME patch (stoppe la boucle ping-pong onValue !)
      if (G.pendingHitDeletes && G.pendingHitDeletes.size > 0) {
        for (const hk of G.pendingHitDeletes) {
          patch[`zHits/${hk}`] = null;
        }
        G.pendingHitDeletes.clear();
      }

      // GC périodique anti-engorgement RTDB
      if (nowPerf - G.lastGcAt > 1800) {
        G.lastGcAt = nowPerf;
        const tracerEntries = Object.entries(latestState?.tracers || {});
        const excessTracers = tracerEntries.length > 18;
        tracerEntries.forEach(([tid, t]) => {
          if (excessTracers || nowDate - (t?.ts || 0) > 1500) patch[`tracers/${tid}`] = null;
        });
        Object.entries(latestState?.revives || {}).forEach(([rid, r]) => {
          if (nowDate - (r?.ts || 0) > 9000) patch[`revives/${rid}`] = null;
        });
        Object.entries(latestState?.heals || {}).forEach(([hid, h]) => {
          if (nowDate - (h?.ts || 0) > 6000) patch[`heals/${hid}`] = null;
        });
        Object.entries(latestState?.drops || {}).forEach(([did, d]) => {
          if (nowDate > (d?.exp || 0)) patch[`drops/${did}`] = null;
        });
        Object.entries(latestState?.zHits || {}).forEach(([hk, h]) => {
          if (nowDate - (h?.ts || 0) > 5000) patch[`zHits/${hk}`] = null;
        });
      }

      safeFire(G.ctx.updateData("", patch));
    }
  }

  return {
    saveCurrentRecord,
    maybeSpawnDrop,
    applyZombieDamageOnHost,
    handleNukeOnHost,
    sendZombieDamage,
    flushPendingHits,
    pickActiveBarricadeDef,
    triggerGameOver,
    hostTickZombies
  };
}
