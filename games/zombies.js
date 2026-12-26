import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";
import {
  PAP_TIERS,
  WEAPON_BY_ID,
  normalizePapLevel,
  getWeaponStats,
  animateZombieMesh,
  createFirstPersonWeaponRig
} from "../estetik/zombies_models.js";
import { MAPS, buildZombieMap, getMapSpawns, getTerrainHeight } from "../estetik/zombies_maps.js";
import { createZombieAudioFX, createZombieVFX } from "../estetik/zombies_fx.js";

import {
  EYE_STAND,
  EYE_CROUCH,
  EYE_DOWN,
  JUMP_VEL,
  JUMP_VEL_STAMINA,
  BLEEDOUT_MS,
  MAX_REPAIR_PTS_PER_WAVE,
  DIFFICULTIES,
  DROP_META,
  computeWaveTotal
} from "../zombies/config.js";
import {
  createChaosAudioEngine,
  createDoomGoreFX,
  createLabelSprite,
  createRemotePlayerMesh,
  setRemotePlayerWeapon,
  createStyledZombieMesh
} from "../zombies/fx_chaos.js";
import { ZOMBIE_STYLES, renderZombieLobby } from "../zombies/ui_lobby.js";
import { createZombieHud } from "../zombies/ui_hud.js";
import { createPhysicsNav } from "../zombies/physics_nav.js";
import { createHostHorde } from "../zombies/host_horde.js";
import { createCombatGadgets, makeWeaponSlot } from "../zombies/combat_gadgets.js";
import { createMysteryBox, pickInitialBoxSpotIdx, BOX_COST } from "../zombies/mystery_box.js";
import { createPowerupDropMesh, animatePowerupDropMesh } from "../zombies/powerups_3d.js";
import { createPerkConsumableRig } from "../zombies/perk_anim.js";

let activeCleanup = null;

function safeNum(v, fallback = 0) {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}
function safeFire(promise) {
  if (promise && typeof promise.catch === "function") promise.catch(() => {});
}
function pruneSet(set, maxSize = 600) {
  if (set.size <= maxSize) return;
  const toDelete = set.size - Math.floor(maxSize * 0.5);
  let i = 0;
  for (const k of set) {
    set.delete(k);
    if (++i >= toDelete) break;
  }
}

function isMeshVisibleInTree(obj) {
  let cur = obj;
  while (cur) {
    if (cur.visible === false) return false;
    cur = cur.parent;
  }
  return true;
}

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  let latestState = null;
  let allRecords = {};
  let recordTabDiff = null;
  let showLobbyArsenal = false;
  let currentMatchId = null;
  let engine = null;
  let isUnmounted = false;

  container.innerHTML = `
    <style>${ZOMBIE_STYLES}</style>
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
    if (engine) {
      try { engine.destroy(); } catch {}
      engine = null;
    }
  }

  async function startMatch(overrideMapId = null, overrideDiffId = null) {
    if (isUnmounted || !ctx.isHost()) return;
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
        wId: "m1911", pap: 0,
        hp: 100, maxHp: 100, status: "alive", downAt: 0, ts: Date.now()
      };
      stats[p.id] = { points: diffCfg.startPoints, kills: 0, downs: 0, revives: 0 };
    });

    const initialBoxSpot = pickInitialBoxSpotIdx(mapId, diffId, 4);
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
      mysteryBox: {
        spotIdx: initialBoxSpot,
        rollsAtSpot: 0,
        status: "idle",
        ownerId: "",
        ownerName: "",
        weaponId: "",
        isTeddy: false,
        startedAt: 0,
        readyAt: 0,
        expiresAt: 0,
        nextSpotIdx: initialBoxSpot,
        rollId: ""
      },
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

  // --- MOTEUR ZOMBIES 3D ORCHESTRÉ ---
  function startZombieEngine(initialState) {
    if (isUnmounted) return;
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
    const initWave = Math.max(1, Number(initialState.wave) || 1);
    const initRosterCount = Math.max(1, Object.keys(initialState.roster || {}).length);

    const G = {
      ctx, fx, chaosAudio, mapId, diffId, mapCfg, diffCfg, matchIdVal, amInRoster, fallbackSpawn,
      serverNow,
      getLatestState: () => latestState,

      // Armes
      weaponSlots: [makeWeaponSlot("m1911", 0)],
      activeSlot: 0,
      recentBoxIds: [],
      curSlot() { return G.weaponSlots[G.activeSlot] || G.weaponSlots[0]; },
      curDef() { return getWeaponStats(G.curSlot().id, G.curSlot().pap); },

      // Joueur
      pos: new THREE.Vector3(),
      vy: 0, yaw: myInit.yaw || 0, pitch: 0, onGround: true, lastOnGroundAt: 0,
      isCrouching: false, curEye: EYE_STAND,
      myHp: 100, myMaxHp: 100, myStatus: amInRoster ? "alive" : "dead",
      downAt: 0, lastHitAt: 0, invulnUntil: 0,
      myPoints: initialState.stats?.[ctx.myId]?.points ?? diffCfg.startPoints,
      myKills: 0, myDowns: 0, myRevives: 0,
      repairPtsThisWave: 0,
      perks: { revive: false, jugg: false, double: false, speed: false, stamina: false },
      soloRevivesUsed: 0,

      // Contrôles & timers
      sensitivity: 1.3,
      isLocked: false, isAiming: false, isLeftDown: false, matchEnded: false,
      lastFireAt: 0, reloadUntil: 0, reloadDur: 1000, gunRecoil: 0, flashUntil: 0,
      kickPitch: 0, camShakeUntil: 0, camShakeAmt: 0,
      knifeProg: 0, lastKnifeAt: 0,
      lastNetSync: 0, lastStatsSyncAt: 0, statsDirty: false,
      lastTracerNetAt: 0, lastHostSimSync: 0, lastGcAt: 0,
      isRepairingNow: false,
      matchStatsRecorded: false,
      rematchAt: 0, rematchMapId: null, rematchDiffId: null, rematchFired: false,

      // Collections & monde
      keys: {},
      barricadeCounts: { bar_1: 5, bar_2: 5, bar_3: 5, bar_4: 5, bar_5: 5, bar_6: 5 },
      seenOpenedDoors: new Set(Object.keys(initialState.unlockedDoors || {})),
      pendingHitDeletes: new Set(),
      remoteMeshes: new Map(),
      zombieMeshes: new Map(),
      dropMeshes: new Map(),
      gadgetMeshes: new Map(),
      activeGadgets: new Map(),

      // Simulation hôte (initialisée sur l'état réel de la partie)
      wasHost: ctx.isHost(),
      hostZombies: new Map(),
      hostWave: initWave,
      hostWaveTotal: initialState.waveTotal || computeWaveTotal(initWave, initRosterCount, diffCfg),
      hostWaveSpawned: Number(initialState.waveSpawned) || 0,
      hostWaveKilled: Number(initialState.waveKilled) || 0,
      hostSpawnSeq: (Number(initialState.waveSpawned) || 0) + 10,
      hostSprintersThisWave: 0, hostSlowsThisWave: 0, hostBossesThisWave: 0, hostDropsThisWave: 0,
      hostNextSpawnAt: performance.now() + 1800, hostNextWaveAt: 0
    };

    const hud = createZombieHud(root, G);
    G.hud = hud;
    G.sensitivity = parseFloat(hud.els.sensSlider.value) || 1.3;
    const hostEl = hud.els.hostEl;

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
    const getTerrainY = builtMap.getTerrainHeight || ((x, z) => getTerrainHeight(mapId, x, z));
    const vfx = createZombieVFX(scene, camera);
    const gore = createDoomGoreFX(scene, getTerrainY);
    const fpGun = createFirstPersonWeaponRig();
    camera.add(fpGun);
    const perkAnim = createPerkConsumableRig(camera);

    Object.assign(G, {
      scene, camera, renderer, vfx, gore, fpGun, perkAnim, getTerrainY,
      mapBounds: builtMap.mapBounds,
      playerSpawns: builtMap.playerSpawns,
      colliders: builtMap.colliders,
      worldMeshes: builtMap.worldMeshes,
      doorObjects: builtMap.doorObjects,
      barricadeObjects: builtMap.barricadeObjects,
      stations: builtMap.stations,
      boxSpots: builtMap.boxSpots || [],
      ladders: builtMap.ladders,
      navNodes: builtMap.navNodes,
      animatedProps: builtMap.animatedProps,
      navNodeById: new Map(builtMap.navNodes.map((n) => [n.id, n]))
    });

    const startX = safeNum(myInit.x, fallbackSpawn.x);
    const startZ = safeNum(myInit.z, fallbackSpawn.z);
    const startY = Math.max(safeNum(myInit.y, fallbackSpawn.y), getTerrainY(startX, startZ));
    G.pos.set(startX, startY, startZ);

    // Raycast léger pour le laser tactique 1re personne
    const fpLaserRay = new THREE.Raycaster();
    const fpLaserDir = new THREE.Vector3();
    const fpTmpZ = new THREE.Vector3();
    const fpTmpClosest = new THREE.Vector3();
    let fpLaserDist = 28;
    let fpLaserTimer = 0;

    // Helpers partagés
    G.triggerCamShake = (amount = 0.04, durMs = 450) => {
      G.camShakeAmt = Math.max(G.camShakeAmt, amount);
      G.camShakeUntil = Math.max(G.camShakeUntil, performance.now() + durMs);
    };

    G.computeSpatialParams = (worldPt) => {
      const toPt = new THREE.Vector3().subVectors(worldPt, camera.position);
      const dist = toPt.length();
      if (dist < 0.001) return { dist: 0, pan: 0 };
      const rightVec = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      return { dist, pan: toPt.normalize().dot(rightVec) };
    };

    G.triggerDoomZombieDeathAt = (worldPos, isBoss, isHeadshot) => {
      gore.spawnDoomDeath(worldPos, isBoss, isHeadshot);
      const { dist, pan } = G.computeSpatialParams(worldPos);
      chaosAudio.playZombieDeathGore(dist, pan, isBoss, isHeadshot);
      if (isBoss && dist < 24) G.triggerCamShake(0.055, 650);
      else if (dist < 5.5) G.triggerCamShake(0.014, 150);
    };

    // Throttle anti-flood sur les stats joueur (max 1 écriture / 220 ms sauf achat/mort/réa)
    G.syncMyStats = (force = false) => {
      if (isUnmounted || !amInRoster) return;
      const now = performance.now();
      if (!force && now - G.lastStatsSyncAt < 220) {
        G.statsDirty = true;
        return;
      }
      G.lastStatsSyncAt = now;
      G.statsDirty = false;
      safeFire(ctx.updateData(`stats/${ctx.myId}`, {
        points: Math.max(0, Math.round(safeNum(G.myPoints, 0))),
        kills: Math.max(0, Math.round(safeNum(G.myKills, 0))),
        downs: Math.max(0, Math.round(safeNum(G.myDowns, 0))),
        revives: Math.max(0, Math.round(safeNum(G.myRevives, 0)))
      }));
    };

    G.addPoints = (amount) => {
      const mult = (latestState?.doubleUntil || 0) > Date.now() ? 2 : 1;
      G.myPoints += Math.round(safeNum(amount, 0) * mult);
      G.syncMyStats(false);
    };

    G.spendPoints = (cost) => {
      if (G.myPoints < cost) { hud.showToast(`❌ Pas assez de points (${cost} pts requis)`, "#ef4444"); return false; }
      G.myPoints -= cost;
      G.syncMyStats(true);
      return true;
    };

    G.syncMyPose = (force = false) => {
      if (isUnmounted || !amInRoster || G.matchEnded) return;
      const now = performance.now();
      if (!force && now - G.lastNetSync < 95) return;
      G.lastNetSync = now;
      const s = G.curSlot();
      const heldId = G.myStatus === "down" ? "m1911" : s.id;
      const heldPap = G.myStatus === "down" ? 0 : normalizePapLevel(s.pap);
      const px = safeNum(G.pos.x, fallbackSpawn.x);
      const pz = safeNum(G.pos.z, fallbackSpawn.z);
      const py = safeNum(G.pos.y, getTerrainY(px, pz));
      safeFire(ctx.updateData(`playersState/${ctx.myId}`, {
        x: Math.round(px * 100) / 100,
        y: Math.round(py * 100) / 100,
        z: Math.round(pz * 100) / 100,
        yaw: Math.round(safeNum(G.yaw, 0) * 1000) / 1000,
        wId: heldId,
        pap: heldPap,
        hp: Math.max(0, Math.round(safeNum(G.myHp, 0))),
        maxHp: Math.max(100, Math.round(safeNum(G.myMaxHp, 100))),
        status: G.myStatus,
        downAt: G.downAt || 0,
        ts: Date.now()
      }));
    };

    function takeZombieHit(dmg) {
      const now = Date.now();
      if (G.myStatus !== "alive" || G.matchEnded || now < G.invulnUntil) return;
      G.lastHitAt = now;
      G.myHp = Math.max(0, G.myHp - dmg);
      hud.flashHurt(); fx.hurt();
      G.triggerCamShake(0.024, 180);
      if (G.myHp <= 0) {
        G.myStatus = "down"; G.downAt = now; G.myDowns++; G.isAiming = false;
        perkAnim.cancel();
        G.syncMyStats(true);
        const solo = Object.keys(latestState?.roster || {}).length <= 1;
        hud.showToast(
          solo && G.perks.revive
            ? "💙 QUICK REVIVE — Auto-réanimation en cours (4s) !"
            : "🆘 TU ES À TERRE ! Un allié peut te réanimer avec [E] !",
          solo && G.perks.revive ? "#38bdf8" : "#ef4444"
        );
      }
      hud.updateHpPerksUI();
      G.syncMyPose(true);
    }

    // Modules métier
    const physics = createPhysicsNav(G);
    const horde = createHostHorde(G);
    const combat = createCombatGadgets(G);
    const mysteryBox = createMysteryBox(G);
    G.physics = physics;
    G.horde = horde;
    G.combat = combat;
    G.mysteryBox = mysteryBox;

    let lastMaxAmmoPulse = initialState.maxAmmoPulse || 0;
    let lastNukePulse = initialState.nukePulse || 0;
    let lastInstaUntil = initialState.instaUntil || 0;
    let lastDoubleUntil = initialState.doubleUntil || 0;
    let lastSeenWave = initWave;
    let nextZombieGroanAt = performance.now() + 2000;
    let reviveHoldTime = 0, reviveTargetId = null;
    let repairHoldTime = 0, repairTargetId = null;

    const seenTracers = new Set();
    const seenZHits = new Set();
    const seenRevives = new Set();
    const seenHeals = new Set();

    // --- SYNCHRO FIREBASE (PROTÉGÉE CONTRE LES EXCEPTIONS) ---
    function handleStateUpdate(st) {
      if (isUnmounted || !st) return;

      G.rematchAt = st.rematchAt || 0;
      G.rematchMapId = st.rematchMapId || mapCfg.id;
      G.rematchDiffId = st.rematchDiffId || diffCfg.id;
      if (!G.rematchAt) hud.resetRematchCountdown();

      const remoteWave = Math.max(1, Number(st.wave) || 1);
      if (!ctx.isHost()) {
        if (G.wasHost) {
          G.wasHost = false;
          G.hostZombies.clear();
        }
        G.hostWave = Math.max(G.hostWave, remoteWave);
        if (typeof st.waveTotal === "number" && st.waveTotal > 0) G.hostWaveTotal = st.waveTotal;
        if (typeof st.waveSpawned === "number") G.hostWaveSpawned = Math.max(0, st.waveSpawned);
        if (typeof st.waveKilled === "number") G.hostWaveKilled = Math.max(0, st.waveKilled);
        G.hostNextWaveAt = 0;
      }

      const waveChanged = Boolean(remoteWave > lastSeenWave);
      if (waveChanged) {
        lastSeenWave = remoteWave;
        G.repairPtsThisWave = 0;
        fx.wave();
        const isBossWave = remoteWave % 5 === 0;
        const nbBoss = isBossWave ? diffCfg.bossCount(remoteWave) : 0;
        hud.showToast(
          isBossWave
            ? `👹 MANCHE ${remoteWave} — ALERTE ${nbBoss > 1 ? nbBoss + " BOSS BLINDÉS" : "BOSS BLINDÉ"} !`
            : `🧟 MANCHE ${remoteWave} • Record sauvegardé`,
          isBossWave ? "#ef4444" : "#facc15"
        );
        if (amInRoster && G.myStatus === "dead") {
          G.myStatus = "alive"; G.myHp = 100; G.myMaxHp = 100;
          G.perks = { revive: false, jugg: false, double: false, speed: false, stamina: false };
          G.weaponSlots = [makeWeaponSlot("m1911", 0)]; G.activeSlot = 0;
          const sp = G.playerSpawns?.[0] || fallbackSpawn;
          G.pos.set(sp.x, getTerrainY(sp.x, sp.z), sp.z);
          G.myPoints = Math.max(G.myPoints, diffCfg.startPoints);
          hud.updateWeaponUI(); hud.updateHpPerksUI(); G.syncMyPose(true); G.syncMyStats(true);
        }
      }

      if (st.maxAmmoPulse && st.maxAmmoPulse > lastMaxAmmoPulse) {
        lastMaxAmmoPulse = st.maxAmmoPulse;
        G.weaponSlots.forEach((sl) => {
          if (!sl.isTurret) { sl.ammo = sl.magMax; sl.reserve = sl.resMax; }
        });
        hud.updateWeaponUI();
        fx.powerup("maxammo");
        hud.triggerScreenFlash("power", "rgba(250,204,21,0.48)");
        hud.showToast("📦 MUNITIONS MAX !", "#facc15");
      }

      if (st.nukePulse && st.nukePulse > lastNukePulse) {
        lastNukePulse = st.nukePulse;
        fx.powerup("nuke");
        hud.triggerScreenFlash("nuke");
        G.triggerCamShake(0.065, 900);
        const np = st.nukePos
          ? new THREE.Vector3(safeNum(st.nukePos.x, G.pos.x), safeNum(st.nukePos.y, getTerrainY(safeNum(st.nukePos.x, G.pos.x), safeNum(st.nukePos.z, G.pos.z))), safeNum(st.nukePos.z, G.pos.z))
          : G.pos.clone();
        vfx.spawnNukeShockwave(np);
        const hasBoss = [...G.zombieMeshes.values()].some((zm) => zm.visible && zm.userData.isBoss);
        hud.showToast(hasBoss ? "☢️ KABOOOOOM ! +400 PTS (Les Boss résistent !)" : "☢️ KABOOOOOM ! +400 PTS !", "#4ade80");
        G.addPoints(400);
        // Exécution Nuke 100 % locale sur l'hôte (zéro flood réseau de zHits !)
        if (ctx.isHost()) horde.handleNukeOnHost();
      }

      const buffSec = Math.round(diffCfg.buffDurationMs / 1000);
      if (st.instaUntil && st.instaUntil > lastInstaUntil + 1000) {
        lastInstaUntil = st.instaUntil;
        fx.powerup("insta");
        hud.triggerScreenFlash("power", "rgba(239,68,68,0.5)");
        hud.showToast(`💀 MORT INSTANTANÉE (${buffSec}s — hors Boss) !`, "#ef4444");
      }
      if (st.doubleUntil && st.doubleUntil > lastDoubleUntil + 1000) {
        lastDoubleUntil = st.doubleUntil;
        fx.powerup("double");
        hud.triggerScreenFlash("power", "rgba(56,189,248,0.48)");
        hud.showToast(`✨ DOUBLE POINTS (${buffSec}s) !`, "#38bdf8");
      }

      const unlocked = st.unlockedDoors || {};
      for (const [did, obj] of G.doorObjects.entries()) {
        const isOpen = Boolean(unlocked[did]);
        if (isOpen && !G.seenOpenedDoors.has(did)) {
          G.seenOpenedDoors.add(did);
          fx.doorOpen();
          vfx.spawnSparkleBurst(new THREE.Vector3(obj.def.x, (obj.def.y ?? 0) + 1.0, obj.def.z), 0xfacc15, 22);
          hud.showToast(`🔓 ${obj.def.name} ouvert !`, "#22c55e");
        }
        obj.mesh.visible = !isOpen;
        obj.col.active = !isOpen;
      }

      const bars = st.barricades || {};
      for (const [bid, obj] of G.barricadeObjects.entries()) {
        const count = typeof bars[bid] === "number" ? bars[bid] : 5;
        G.barricadeCounts[bid] = count;
        obj.setPlanks(count);
      }

      combat.syncGadgetVisuals(st.gadgets);
      mysteryBox.sync(st.mysteryBox);

      const pStates = st.playersState || {};
      const connected = ctx.getPlayers();
      Object.entries(st.roster || {}).forEach(([pid, info]) => {
        if (pid === ctx.myId) return;
        const ps = pStates[pid];
        const show = Boolean(connected[pid] && ps && ps.status !== "dead" && Number.isFinite(ps.x) && Number.isFinite(ps.z));
        if (!show) { if (G.remoteMeshes.has(pid)) G.remoteMeshes.get(pid).visible = false; return; }
        let rm = G.remoteMeshes.get(pid);
        const py = Number.isFinite(ps.y) ? ps.y : getTerrainY(ps.x, ps.z);
        if (!rm) {
          rm = createRemotePlayerMesh(info);
          rm.position.set(ps.x, py, ps.z);
          scene.add(rm); G.remoteMeshes.set(pid, rm);
        }
        rm.visible = true;
        rm.userData.targetPos.set(ps.x, py + (ps.status === "down" ? -0.65 : 0), ps.z);
        rm.userData.targetYaw = safeNum(ps.yaw, 0);
        rm.userData.status = ps.status;
        rm.userData.helpTag.visible = ps.status === "down";
        setRemotePlayerWeapon(
          rm,
          ps.status === "down" ? "m1911" : (ps.wId || "m1911"),
          ps.status === "down" ? 0 : (ps.pap || 0)
        );
      });

      Object.values(st.revives || {}).forEach((rv) => {
        if (!rv || seenRevives.has(rv.id)) return;
        seenRevives.add(rv.id);
        if (rv.toId === ctx.myId && G.myStatus === "down" && Date.now() - (rv.ts || 0) < 8000) {
          G.myStatus = "alive"; G.myHp = G.myMaxHp; G.invulnUntil = Date.now() + 2500;
          hud.updateHpPerksUI(); G.syncMyPose(true);
          fx.perkDrink("revive");
          hud.showToast(`💙 Réanimé par ${rv.fromName} !`, "#38bdf8");
        }
      });
      pruneSet(seenRevives, 200);

      Object.values(st.heals || {}).forEach((hl) => {
        if (!hl || seenHeals.has(hl.id)) return;
        seenHeals.add(hl.id);
        if (hl.toId === ctx.myId && Date.now() - (hl.ts || 0) < 5000) {
          if (G.myStatus === "alive") {
            G.myHp = Math.min(G.myMaxHp, G.myHp + (hl.amount || 35));
            hud.updateHpPerksUI(); G.syncMyPose(true);
            fx.healPulse();
            hud.triggerScreenFlash("power", "rgba(52,211,153,0.45)");
            hud.showToast(`💚 Soigné par ${hl.fromName} (+${hl.amount || 35} HP) !`, "#34d399");
          } else if (G.myStatus === "down" && hl.revive) {
            G.myStatus = "alive"; G.myHp = G.myMaxHp; G.invulnUntil = Date.now() + 2500;
            hud.updateHpPerksUI(); G.syncMyPose(true);
            fx.healPulse();
            hud.showToast(`💚 Réanimé à distance par ${hl.fromName} (Panacée) !`, "#34d399");
          }
        }
      });
      pruneSet(seenHeals, 200);

      if (!ctx.isHost()) {
        const zMap = st.zombies || {};
        const zIds = new Set(Object.keys(zMap));
        for (const [zid, zm] of G.zombieMeshes.entries()) {
          if (!zIds.has(zid)) {
            if (!waveChanged && st.phase === "playing") {
              G.triggerDoomZombieDeathAt(zm.position.clone(), Boolean(zm.userData.isBoss), false);
            }
            scene.remove(zm); G.zombieMeshes.delete(zid);
          }
        }
        for (const [zid, z] of Object.entries(zMap)) {
          if (!z || !Number.isFinite(z.x) || !Number.isFinite(z.z)) continue;
          let zm = G.zombieMeshes.get(zid);
          const kind = z.k === "s" ? "sprinter" : (z.k === "l" ? "slow" : "normal");
          const isB = Boolean(z.b || z.isBoss);
          const zy = Number.isFinite(z.y) ? z.y : getTerrainY(z.x, z.z);
          if (!zm) {
            zm = createStyledZombieMesh({
              isBoss: isB, mapId: mapCfg.zombieTheme || "bunker", variant: z.v || 0, kind
            });
            zm.position.set(z.x, zy, z.z);
            scene.add(zm); G.zombieMeshes.set(zid, zm);
          }
          zm.visible = true;
          zm.userData.targetPos.set(z.x, zy, z.z);
          zm.userData.targetYaw = safeNum(z.yaw, 0);
          zm.userData.state = z.st || "walk";
          zm.userData.frozen = Boolean(z.f || z.frozen);
          if (isB) { zm.userData.hp = z.hp ?? zm.userData.hp ?? 1; zm.userData.maxHp = z.mhp ?? zm.userData.maxHp ?? 1; }
        }
      }

      // Traitement des zHits batchés côté hôte (purgés dans le patch 160 ms -> 0 ping-pong !)
      if (ctx.isHost() && st.phase === "playing" && st.zHits) {
        Object.entries(st.zHits).forEach(([hk, h]) => {
          if (!h) return;
          G.pendingHitDeletes.add(hk);
          const dedupKey = h.id || hk;
          if (seenZHits.has(dedupKey)) return;
          seenZHits.add(dedupKey);

          if (Array.isArray(h.hits)) {
            const fromId = h.fromId;
            h.hits.forEach((item) => {
              if (!item || !item.zId) return;
              horde.applyZombieDamageOnHost(
                item.zId, fromId, item.dmg, Boolean(item.h), item.sp || null,
                item.px ?? null, item.pz ?? null, Boolean(item.i)
              );
            });
          } else if (h.zId) {
            horde.applyZombieDamageOnHost(h.zId, h.fromId, h.dmg, h.headshot, h.special, h.px, h.pz, Boolean(h.insta));
          }
        });
        pruneSet(seenZHits, 700);
      } else if (!ctx.isHost() && st.stats?.[ctx.myId]) {
        const remoteSt = st.stats[ctx.myId];
        if ((remoteSt.kills || 0) > G.myKills) {
          const diffPts = (remoteSt.points || 0) - G.myPoints;
          if (diffPts > 0) G.myPoints = remoteSt.points;
          G.myKills = remoteSt.kills;
        }
      }

      const dropsData = st.drops || {};
      const dIds = new Set(Object.keys(dropsData));
      for (const [did, dm] of G.dropMeshes.entries()) {
        if (!dIds.has(did)) { scene.remove(dm); G.dropMeshes.delete(did); }
      }
      for (const [did, d] of Object.entries(dropsData)) {
        if (!d || Date.now() > (d.exp || 0) || !Number.isFinite(d.x) || !Number.isFinite(d.z)) continue;
        if (!G.dropMeshes.has(did)) {
          const meta = DROP_META[d.type] || DROP_META.maxammo;
          const dy = Number.isFinite(d.y) ? d.y : getTerrainY(d.x, d.z);
          const g = createPowerupDropMesh(d.type, meta);
          const sp = createLabelSprite(meta.label, meta.color);
          sp.position.y = 1.22;
          g.add(sp);
          g.position.set(d.x, dy + 0.85, d.z);
          g.userData.drop = d;
          g.userData.baseY = dy + 0.85;
          scene.add(g); G.dropMeshes.set(did, g);
        }
      }

      // Rendu des tracers distants (plafonné à 8 par frame pour garder 60 FPS en manche 20+)
      let tracersSpawnedThisTick = 0;
      Object.values(st.tracers || {}).forEach((t) => {
        if (!t || seenTracers.has(t.id) || t.fromId === ctx.myId) return;
        seenTracers.add(t.id);
        if (tracersSpawnedThisTick >= 8) return;
        if (Date.now() - (t.ts || 0) < 1600 && Number.isFinite(t.x1) && Number.isFinite(t.x2)) {
          tracersSpawnedThisTick++;
          const startPt = new THREE.Vector3(t.x1, safeNum(t.y1), safeNum(t.z1));
          const endPt = new THREE.Vector3(t.x2, safeNum(t.y2), safeNum(t.z2));
          const papLvl = normalizePapLevel(t.pap);

          if (t.turret) {
            combat.onRemoteTurretShot(t);
            vfx.spawnTurretShotFX(startPt, endPt, t.turret, papLvl);
            const sp = G.computeSpatialParams(startPt);
            if (sp.dist < 38) fx.turretShot(t.turret, papLvl);
            if (t.turret === "mortar") {
              vfx.spawnExplosion(endPt, (t.sp || 4.4) * 0.68, t.col, "fire");
              const expSp = G.computeSpatialParams(endPt);
              chaosAudio.playRemoteExplosion(expSp.dist, expSp.pan, false);
            }
            return;
          }

          const wDef = t.wId ? getWeaponStats(t.wId, papLvl) : null;

          vfx.spawnRemoteShotFX(startPt, endPt, wDef, papLvl);
          if ((t.pel || 1) > 1) {
            for (let k = 1; k < Math.min(4, t.pel); k++) {
              const jitterEnd = endPt.clone().add(new THREE.Vector3(
                (Math.random() - 0.5) * 1.3, (Math.random() - 0.5) * 1.0, (Math.random() - 0.5) * 1.3
              ));
              vfx.spawnRemoteTracer(startPt, jitterEnd, t.col, 0.032);
            }
          }

          gore.spawnRemoteMuzzleFlash(startPt, t.col, (t.rad || 0.04) * 34);

          if (t.sp && t.sp > 0 && t.spc !== "decoy" && t.spc !== "mine" && t.spc !== "turret" && t.spc !== "orbital") {
            vfx.spawnExplosion(endPt, t.sp * 0.58, t.col, t.spc || null);
            const expSp = G.computeSpatialParams(endPt);
            chaosAudio.playRemoteExplosion(expSp.dist, expSp.pan, t.spc === "vortex");
          } else {
            vfx.spawnImpact(endPt, false, t.col);
          }

          const shooterSp = G.computeSpatialParams(startPt);
          chaosAudio.playRemoteShot(shooterSp.dist, shooterSp.pan, wDef, papLvl);

          const rm = G.remoteMeshes.get(t.fromId);
          if (rm) rm.userData.shootKick = 1.0;
        }
      });
      pruneSet(seenTracers, 600);

      hud.updateScoreboard(st);

      if (st.phase === "ended" && !G.matchEnded) {
        G.matchEnded = true;
        G.isAiming = false; G.isLeftDown = false;
        perkAnim.cancel();
        if (document.pointerLockElement) { try { document.exitPointerLock(); } catch {} }
        hud.showGameOver(st);
      }
    }

    // --- ÉVÉNEMENTS ---
    function requestLock() {
      if (isUnmounted || G.matchEnded) return;
      hud.hideArsenalOverlay();
      try { const p = renderer.domElement.requestPointerLock(); if (p?.catch) p.catch(() => {}); } catch {}
    }

    const onLockChange = () => {
      if (isUnmounted) return;
      G.isLocked = document.pointerLockElement === renderer.domElement;
      if (!G.matchEnded) hud.els.overlay.classList.toggle("hidden", G.isLocked);
      if (!G.isLocked) {
        G.isAiming = false; G.isLeftDown = false;
        Object.keys(G.keys).forEach((k) => { G.keys[k] = false; });
      }
    };
    const onMouseMove = (e) => {
      if (!G.isLocked) return;
      const aimFactor = G.isAiming ? (camera.fov / 75) * 0.72 : 1.0;
      const f = 0.0018 * G.sensitivity * aimFactor;
      G.yaw -= e.movementX * f;
      G.pitch = Math.max(-Math.PI / 2 + 0.08, Math.min(Math.PI / 2 - 0.08, G.pitch - e.movementY * f));
    };
    const onMouseDown = (e) => {
      if (!G.isLocked || G.matchEnded) return;
      if (e.button === 0) { G.isLeftDown = true; combat.fireWeapon(); }
      else if (e.button === 2 && G.myStatus === "alive") G.isAiming = true;
    };
    const onMouseUp = (e) => {
      if (e.button === 0) G.isLeftDown = false;
      if (e.button === 2) G.isAiming = false;
    };
    const onWheel = (e) => {
      if (!G.isLocked || G.myStatus !== "alive") return;
      combat.switchWeapon(G.activeSlot + (e.deltaY > 0 ? 1 : -1));
    };
    const onKeyDown = (e) => {
      if (!G.isLocked) return;
      G.keys[e.code] = true;
      if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
      if (e.code === "KeyR" && !e.repeat) combat.startReload();
      if (e.code === "KeyE" && !e.repeat) combat.handleInteractTap();
      if (e.code === "KeyV" && !e.repeat) combat.performKnife();
      if (e.code === "KeyC" && !e.repeat && G.myStatus === "alive") { G.isCrouching = !G.isCrouching; hud.updateHpPerksUI(); }
      if (e.code === "Digit1") combat.switchWeapon(0);
      if (e.code === "Digit2") combat.switchWeapon(1);
    };
    const onKeyUp = (e) => { G.keys[e.code] = false; };
    const onCtxMenu = (e) => { if (G.isLocked) e.preventDefault(); };
    const onResize = () => {
      if (isUnmounted || !hostEl.clientWidth || !hostEl.clientHeight) return;
      camera.aspect = hostEl.clientWidth / hostEl.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    };
    const onBeforeUnload = () => { try { horde.saveCurrentRecord(true); } catch {} };

    const triggerCountdownRematch = () => {
      if (isUnmounted || !ctx.isHost() || G.rematchAt > 0) return;
      horde.saveCurrentRecord(true);
      safeFire(ctx.updateData("", {
        rematchAt: serverNow() + 3100,
        rematchMapId: mapCfg.id,
        rematchDiffId: diffCfg.id
      }));
    };
    const goSetup = () => {
      if (isUnmounted || !ctx.isHost()) return;
      horde.saveCurrentRecord(true);
      safeFire(ctx.updateData("", { phase: "setup", rematchAt: 0 }));
    };

    hud.els.playBtn.addEventListener("click", requestLock);
    hud.els.ovArsenalBtn.addEventListener("click", () => hud.toggleInGameArsenal());
    hud.els.tbArsenal.addEventListener("click", () => hud.toggleInGameArsenal(true));
    renderer.domElement.addEventListener("click", () => { if (!G.isLocked && !G.matchEnded) requestLock(); });
    hud.els.sensSlider.addEventListener("input", () => {
      G.sensitivity = parseFloat(hud.els.sensSlider.value) || 1.3;
      localStorage.setItem("dplus_fps_sens", String(G.sensitivity));
    });
    hud.els.fullscreenBtn?.addEventListener("click", toggleFullscreen);
    hud.els.ovRematch.addEventListener("click", triggerCountdownRematch);
    hud.els.tbRematch.addEventListener("click", triggerCountdownRematch);
    hud.els.ovSetup.addEventListener("click", goSetup);
    hud.els.tbSetup.addEventListener("click", goSetup);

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
      if (isUnmounted) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - prevT) / 1000));
      prevT = now;
      const nowDate = Date.now();
      const srvNow = serverNow();

      if (!ctx.isHost() && G.wasHost) {
        G.wasHost = false;
        G.hostZombies.clear();
      }

      if (G.statsDirty) G.syncMyStats(false);

      G.animatedProps.forEach((fn) => { try { fn(dt); } catch {} });

      for (const [gid, gm] of G.gadgetMeshes.entries()) {
        const gd = G.activeGadgets.get(gid);
        if (!gd) continue;
        if (gd.kind === "monkey" && gm.userData?.animPart) {
          gm.userData.animPart.rotation.y += dt * 14;
          gm.rotation.y += dt * 2.5;
        } else if (gd.kind === "mine" && gm.userData?.animPart) {
          gm.userData.animPart.visible = Math.sin(now * 0.015) > 0;
        } else if (gd.kind === "turret") {
          const readyAt = gd.readyAt || 0;
          if (readyAt > nowDate) {
            const p = Math.max(0, Math.min(1, 1 - (readyAt - nowDate) / 3000));
            gm.scale.set(0.72 + 0.28 * p, 0.22 + 0.78 * p, 0.72 + 0.28 * p);
            if (gm.userData?.animPart) gm.userData.animPart.rotation.y += dt * 6.5;
            gm.userData._wasDeploying = true;
          } else {
            gm.scale.set(1, 1, 1);
            if (gm.userData._wasDeploying) {
              gm.userData._wasDeploying = false;
              const gy = typeof gd.y === "number" ? gd.y : getTerrainY(gd.x, gd.z);
              vfx.spawnSparkleBurst(new THREE.Vector3(gd.x, gy + 0.75, gd.z), 0x22c55e, 18);
              fx.mineBeep();
              if (gd.ownerId === ctx.myId) {
                hud.updateWeaponUI();
                hud.showToast("✅ Tourelle déployée et opérationnelle !", "#22c55e");
              }
            }
          }
          if (gm.userData?.papHalo) {
            gm.userData.papHalo.rotation.z += dt * 2.8;
            gm.userData.papHalo.rotation.y += dt * 1.9;
          }
        } else if (gd.kind === "firezone" && Math.random() < dt * 7) {
          vfx.spawnFirePoolTick(new THREE.Vector3(gd.x, gd.y ?? getTerrainY(gd.x, gd.z), gd.z), (gd.splash || 4.8) * 0.75, gd.pap || 0);
        }
      }

      if (G.rematchAt > 0) {
        const remMs = G.rematchAt - srvNow;
        hud.updateRematchCountdown(remMs);
        if (remMs <= 0 && ctx.isHost() && !G.rematchFired) {
          G.rematchFired = true;
          startMatch(G.rematchMapId || mapCfg.id, G.rematchDiffId || diffCfg.id);
          return;
        }
      }

      if (G.reloadUntil > 0 && now >= G.reloadUntil) {
        G.reloadUntil = 0;
        const s = G.curSlot();
        const take = Math.min(s.magMax - s.ammo, s.reserve);
        s.ammo += take; s.reserve -= take;
        hud.updateWeaponUI();
      }

      const perkPlaying = perkAnim.update(dt);

      if (G.isLeftDown && G.myStatus === "alive" && G.curDef().auto && now >= G.reloadUntil && !perkPlaying) {
        combat.fireWeapon();
      }

      if (G.myStatus === "alive" && G.myHp < G.myMaxHp && nowDate - G.lastHitAt > diffCfg.regenDelay) {
        G.myHp = Math.min(G.myMaxHp, G.myHp + 30 * dt);
        hud.updateHpPerksUI();
      }

      if (G.myStatus === "down") {
        const solo = Object.keys(latestState?.roster || {}).length <= 1;
        if (solo && G.perks.revive && nowDate - G.downAt >= 4000) {
          G.perks.revive = false; G.soloRevivesUsed++;
          G.myStatus = "alive"; G.myHp = G.myMaxHp; G.invulnUntil = nowDate + 3000;
          fx.perkDrink("revive");
          hud.showToast("💙 AUTO-RÉANIMATION RÉUSSIE !", "#38bdf8");
          hud.updateHpPerksUI(); G.syncMyPose(true);
        } else if (nowDate - G.downAt >= BLEEDOUT_MS) {
          G.myStatus = "dead";
          combat.clearMyDeployedTurret();
          hud.showToast("💀 Tu as succombé — retour à la manche suivante", "#ef4444");
          hud.updateHpPerksUI(); G.syncMyPose(true);
        } else {
          hud.updateHpPerksUI();
        }
      }

      const fwd = (G.keys.KeyW || G.keys.ArrowUp ? 1 : 0) - (G.keys.KeyS || G.keys.ArrowDown ? 1 : 0);
      const str = (G.keys.KeyD || G.keys.ArrowRight ? 1 : 0) - (G.keys.KeyA || G.keys.ArrowLeft ? 1 : 0);
      let mx = -Math.sin(G.yaw) * fwd + Math.cos(G.yaw) * str;
      let mz = -Math.cos(G.yaw) * fwd - Math.sin(G.yaw) * str;
      const mLen = Math.hypot(mx, mz);
      if (mLen > 0) { mx /= mLen; mz /= mLen; }

      let climbingLadder = false;
      if (G.myStatus !== "dead") {
        const wBonus = G.curDef().speedBonus || 1.0;
        const perkSpd = G.perks.stamina ? 1.32 : 1.0;
        const airCtrl = G.onGround ? 1.0 : 0.84;
        const spd = (G.myStatus === "down" ? 2.2 : (G.isCrouching ? 3.8 : (G.isAiming ? 4.3 : ((G.keys.ShiftLeft || G.keys.ShiftRight) ? 8.8 : 6.4)))) * perkSpd * wBonus * airCtrl;
        const canCoyoteJump = G.onGround || (now - G.lastOnGroundAt < 85);
        if (G.keys.Space && canCoyoteJump && G.vy <= 0.1 && G.myStatus === "alive" && !physics.findActiveLadder()) {
          G.vy = G.perks.stamina ? JUMP_VEL_STAMINA : JUMP_VEL;
          G.onGround = false; G.lastOnGroundAt = 0; G.isCrouching = false;
        }
        climbingLadder = physics.movePlayer(mx * spd * dt, mz * spd * dt, dt, fwd, now);
        const tgtEye = G.myStatus === "down" ? EYE_DOWN : (G.isCrouching ? EYE_CROUCH : EYE_STAND);
        G.curEye += (tgtEye - G.curEye) * Math.min(1, dt * 16);
        camera.position.set(G.pos.x, G.pos.y + G.curEye, G.pos.z);
      } else {
        camera.position.set(G.pos.x, Math.max(12.0, getTerrainY(G.pos.x, G.pos.z) + 9.5), G.pos.z);
      }

      G.kickPitch = Math.max(0, G.kickPitch - dt * 0.24);
      let shakeX = 0, shakeY = 0;
      if (now < G.camShakeUntil) {
        const sAmp = G.camShakeAmt * ((G.camShakeUntil - now) / 900);
        shakeX = (Math.random() - 0.5) * sAmp;
        shakeY = (Math.random() - 0.5) * sAmp;
      } else G.camShakeAmt = 0;
      camera.rotation.y = G.yaw + shakeY;
      camera.rotation.x = Math.min(Math.PI / 2 - 0.04, G.pitch + G.kickPitch + shakeX);

      const aimingNow = G.myStatus === "alive" && G.isAiming && !G.isRepairingNow && !G.curDef().isTurret && !perkPlaying;
      hud.els.aimVig.classList.toggle("show", aimingNow);
      hud.els.hudCh.classList.toggle("aiming", aimingNow);
      const tgtFov = aimingNow ? (G.curDef().zoom || 46) : 75;
      camera.fov += (tgtFov - camera.fov) * Math.min(1, dt * 15);
      camera.updateProjectionMatrix();

      combat.updateTurretPreview(nowDate);
      if (G.curDef().isTurret) hud.updateTurretAmmoText(nowDate);

      const near = combat.findNearestInteractable();
      G.isRepairingNow = false;
      if (near && G.isLocked && !G.matchEnded) {
        hud.els.hudPrompt.classList.add("show");
        if (near.kind === "revive") {
          hud.els.hudPromptTxt.textContent = `💙 Maintiens [E] pour réanimer ${near.name}`;
          hud.els.hudProgBar.classList.remove("hidden");
          hud.els.hudProgFill.style.background = "#38bdf8";
          if (G.keys.KeyE) {
            if (reviveTargetId !== near.pid) { reviveTargetId = near.pid; reviveHoldTime = 0; }
            reviveHoldTime += dt;
            const req = G.perks.revive ? 1.5 : 3.0;
            hud.els.hudProgFill.style.width = `${Math.min(100, (reviveHoldTime / req) * 100)}%`;
            if (reviveHoldTime >= req) {
              reviveHoldTime = 0; reviveTargetId = null;
              G.myRevives++; G.addPoints(250); G.syncMyStats(true); fx.perkDrink("revive");
              const rid = `rv_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
              safeFire(ctx.setData(`revives/${rid}`, { id: rid, toId: near.pid, fromId: ctx.myId, fromName: ctx.myPseudo, ts: Date.now() }));
              hud.showToast(`💙 ${near.name} réanimé (+250 pts) !`, "#38bdf8");
            }
          } else { reviveHoldTime = 0; hud.els.hudProgFill.style.width = "0%"; }
        } else if (near.kind === "barricade") {
          hud.els.hudPromptTxt.textContent = `🔨 Maintiens [E] pour réparer la barricade (${near.planks}/5 planches)`;
          hud.els.hudProgBar.classList.remove("hidden");
          hud.els.hudProgFill.style.background = "#f59e0b";
          if (G.keys.KeyE) {
            perkAnim.cancel();
            G.isRepairingNow = true;
            if (repairTargetId !== near.id) { repairTargetId = near.id; repairHoldTime = 0; }
            repairHoldTime += dt;
            const req = 0.72;
            hud.els.hudProgFill.style.width = `${Math.min(100, (repairHoldTime / req) * 100)}%`;
            if (repairHoldTime >= req) {
              repairHoldTime = 0;
              const nextP = Math.min(5, (G.barricadeCounts[near.id] ?? 0) + 1);
              G.barricadeCounts[near.id] = nextP;
              G.barricadeObjects.get(near.id)?.setPlanks(nextP);
              safeFire(ctx.setData(`barricades/${near.id}`, nextP));
              fx.repairPlank();
              if (G.repairPtsThisWave < MAX_REPAIR_PTS_PER_WAVE) { G.repairPtsThisWave += 10; G.addPoints(10); }
            }
          } else { repairHoldTime = 0; hud.els.hudProgFill.style.width = "0%"; }
        } else if (near.kind === "mystery_box") {
          const bx = near.state;
          if (near.phase === "idle") {
            hud.els.hudProgBar.classList.add("hidden");
            hud.els.hudPromptTxt.textContent = `🎁 [E] Boîte Mystère — ${BOX_COST} pts`;
          } else if (near.phase === "rolling") {
            const dur = Math.max(1, (bx.readyAt || 0) - (bx.startedAt || 0));
            const pct = Math.max(0, Math.min(100, ((srvNow - (bx.startedAt || 0)) / dur) * 100));
            hud.els.hudPromptTxt.textContent = `🎰 Roulette Boîte Mystère (${bx.ownerName})...`;
            hud.els.hudProgBar.classList.remove("hidden");
            hud.els.hudProgFill.style.background = "#facc15";
            hud.els.hudProgFill.style.width = `${pct}%`;
          } else if (near.phase === "ready") {
            const wName = WEAPON_BY_ID[bx.weaponId]?.name || "Arme";
            hud.els.hudProgBar.classList.add("hidden");
            hud.els.hudPromptTxt.textContent = bx.ownerId === ctx.myId
              ? `🎁 [E] Prendre ${wName} (${near.remSec}s)`
              : `⏳ ${wName} réservé à ${bx.ownerName} (${near.remSec}s)`;
          } else {
            hud.els.hudProgBar.classList.add("hidden");
            hud.els.hudPromptTxt.textContent = "🍆 La Boîte Mystère s'envole !";
          }
        } else if (near.kind === "mystery_box_empty") {
          hud.els.hudProgBar.classList.add("hidden");
          hud.els.hudPromptTxt.textContent = "📦 Emplacement vide — suis le pilier doré dans le ciel";
        } else if (near.kind === "turret_pickup") {
          const remMs = (near.gd?.readyAt || 0) - nowDate;
          if (remMs > 0) {
            hud.els.hudPromptTxt.textContent = `⏳ Déploiement ${near.label} (${(remMs / 1000).toFixed(1)}s) — [E] Annuler`;
            hud.els.hudProgBar.classList.remove("hidden");
            hud.els.hudProgFill.style.background = "#f97316";
            hud.els.hudProgFill.style.width = `${Math.max(0, Math.min(100, (1 - remMs / 3000) * 100))}%`;
          } else {
            hud.els.hudProgBar.classList.add("hidden");
            hud.els.hudPromptTxt.textContent = `🔧 [E] Reprendre ${near.label} pour la déplacer`;
          }
        } else if (near.kind === "door") {
          hud.els.hudProgBar.classList.add("hidden");
          hud.els.hudPromptTxt.textContent = `🔓 [E] Débloquer : ${near.def.name} (${near.def.cost} pts)`;
        } else if (near.def.type === "pap") {
          hud.els.hudProgBar.classList.add("hidden");
          const s = G.curSlot();
          const curLvl = normalizePapLevel(s.pap);
          if (curLvl >= 3) {
            hud.els.hudPromptTxt.textContent = `✦ ${G.curDef().displayName} est déjà PaP III MAX !`;
          } else {
            const nextTier = PAP_TIERS[curLvl + 1];
            const preview = getWeaponStats(s.id, curLvl + 1);
            const tag = s.isTurret ? "Améliorer Tourelle" : "Pack-a-Punch";
            hud.els.hudPromptTxt.textContent = `✨ [E] ${tag} → ${nextTier.short} (${preview.displayName}) — ${nextTier.cost} pts`;
          }
        } else {
          hud.els.hudProgBar.classList.add("hidden");
          hud.els.hudPromptTxt.textContent = `${near.def.icon} [E] ${near.def.name} — ${near.def.cost} pts`;
        }
      } else if (physics.findActiveLadder() && G.isLocked && !G.matchEnded) {
        hud.els.hudPrompt.classList.add("show");
        hud.els.hudProgBar.classList.add("hidden");
        hud.els.hudPromptTxt.textContent = climbingLadder ? "🪜 Escalade en cours..." : "🪜 Avance [Z] ou [Espace] pour grimper l'échelle";
      } else {
        hud.els.hudPrompt.classList.remove("show");
        reviveHoldTime = 0; repairHoldTime = 0;
      }

      // Raycast laser 1re personne
      if (G.myStatus === "alive" && fpGun.userData.hasActiveLaser() && !perkPlaying) {
        fpLaserTimer -= dt;
        if (fpLaserTimer <= 0) {
          fpLaserTimer = 0.035;
          camera.getWorldDirection(fpLaserDir);
          fpLaserRay.set(camera.position, fpLaserDir);
          fpLaserRay.far = 75;
          const hits = fpLaserRay.intersectObjects(G.worldMeshes, false);
          let bestDist = 75;
          for (let i = 0; i < hits.length; i++) {
            if (hits[i].object && isMeshVisibleInTree(hits[i].object)) {
              bestDist = hits[i].distance;
              break;
            }
          }
          for (const zm of G.zombieMeshes.values()) {
            if (!zm.visible) continue;
            const sc = zm.userData.isBoss ? 1.46 : 1.0;
            fpTmpZ.set(zm.position.x, zm.position.y + 1.08 * sc, zm.position.z);
            const proj = fpTmpZ.clone().sub(camera.position).dot(fpLaserDir);
            if (proj > 0.6 && proj < bestDist) {
              fpTmpClosest.copy(camera.position).addScaledVector(fpLaserDir, proj);
              if (fpTmpClosest.distanceTo(fpTmpZ) <= 0.68 * sc) bestDist = proj;
            }
          }
          fpLaserDist = bestDist;
        }
      }

      if (G.gunRecoil > 0) G.gunRecoil = Math.max(0, G.gunRecoil - dt * 8);
      if (G.knifeProg > 0) G.knifeProg = Math.max(0, G.knifeProg - dt * 4.5);
      const relProg = G.reloadUntil > now ? 1 - (G.reloadUntil - now) / G.reloadDur : 0;
      const walkBob = (G.myStatus === "alive" && G.onGround && mLen > 0 && !aimingNow) ? Math.sin(now * 0.012) * 0.012 : 0;
      fpGun.visible = !perkPlaying;
      if (!perkPlaying) {
        fpGun.userData.update(
          aimingNow, G.gunRecoil, relProg, G.knifeProg, now < G.flashUntil,
          walkBob, G.isRepairingNow, dt, G.myStatus === "alive" ? fpLaserDist : 0
        );
      }

      hud.updateBuffsHud(nowDate);

      for (const [did, dm] of G.dropMeshes.entries()) {
        animatePowerupDropMesh(dm, dt, nowDate);
        const dropFloorY = (dm.userData.baseY ?? dm.position.y) - 0.85;
        if (G.myStatus === "alive" && Math.hypot(G.pos.x - dm.position.x, G.pos.z - dm.position.z) <= 1.75 && Math.abs(G.pos.y - dropFloorY) < 2.0) {
          const d = dm.userData.drop;
          const dropPt = dm.position.clone();
          scene.remove(dm); G.dropMeshes.delete(did);
          safeFire(ctx.setData(`drops/${did}`, null));

          if (d.type === "maxammo") {
            vfx.spawnSparkleBurst(dropPt, 0xfacc15, 22);
            safeFire(ctx.updateData("", { maxAmmoPulse: Date.now() }));
          } else if (d.type === "insta") {
            vfx.spawnSparkleBurst(dropPt, 0xef4444, 24);
            safeFire(ctx.updateData("", { instaUntil: Date.now() + diffCfg.buffDurationMs }));
          } else if (d.type === "double") {
            vfx.spawnSparkleBurst(dropPt, 0x38bdf8, 24);
            safeFire(ctx.updateData("", { doubleUntil: Date.now() + diffCfg.buffDurationMs }));
          } else if (d.type === "nuke") {
            vfx.spawnSparkleBurst(dropPt, 0x4ade80, 26);
            // Déclenche nukePulse : l'hôte exécute la destruction locale (zéro rafale de zHits !)
            safeFire(ctx.updateData("", {
              nukePulse: Date.now(),
              nukePos: { x: Math.round(dropPt.x * 10) / 10, y: Math.round(dropPt.y * 10) / 10, z: Math.round(dropPt.z * 10) / 10 }
            }));
          }
        }
      }

      // Boucles critiques isolées : une erreur ponctuelle ne peut plus geler la partie
      try { combat.hostTickGadgets(nowDate, dt); } catch (e) { console.warn("[zm] hostTickGadgets:", e); }
      try { combat.updateTurretsVisuals(nowDate, dt); } catch (e) { console.warn("[zm] updateTurretsVisuals:", e); }
      try { mysteryBox.update(dt, srvNow); mysteryBox.hostTick(srvNow); } catch (e) { console.warn("[zm] mysteryBox:", e); }
      try { horde.flushPendingHits(now); } catch (e) { console.warn("[zm] flushPendingHits:", e); }
      try { horde.hostTickZombies(now, dt); } catch (e) { console.warn("[zm] hostTickZombies:", e); }

      if (!G.matchEnded && now >= nextZombieGroanAt && G.zombieMeshes.size > 0) {
        let closestZm = null, closestD = 26;
        for (const zm of G.zombieMeshes.values()) {
          if (!zm.visible) continue;
          const d = zm.position.distanceTo(camera.position);
          const priorityDist = zm.userData.isBoss ? d * 0.65 : d;
          if (priorityDist < closestD) { closestD = priorityDist; closestZm = zm; }
        }
        if (closestZm) {
          const sp = G.computeSpatialParams(closestZm.position);
          chaosAudio.playZombieGroan(sp.dist, sp.pan, closestZm.userData.kind, Boolean(closestZm.userData.isBoss));
        }
        const crowdFactor = Math.max(0.45, 1.3 - G.zombieMeshes.size * 0.04);
        nextZombieGroanAt = now + (950 + Math.random() * 1450) * crowdFactor;
      }

      const lerpFactor = ctx.isHost() ? 1.0 : Math.min(1, dt * 11);
      for (const zm of G.zombieMeshes.values()) {
        if (!zm.visible) continue;
        if (lerpFactor >= 1.0) zm.position.copy(zm.userData.targetPos);
        else zm.position.lerp(zm.userData.targetPos, lerpFactor);
        let diff = zm.userData.targetYaw - zm.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        zm.rotation.y += diff * Math.min(1, dt * 12);

        animateZombieMesh(zm, dt * (zm.userData.animSpeed || 1.0));

        if (G.myStatus === "alive" && now - lastZombieBiteAt > diffCfg.biteCd) {
          const reach = zm.userData.isBoss ? 2.1 : 1.45;
          if (Math.hypot(zm.position.x - G.pos.x, zm.position.z - G.pos.z) <= reach && Math.abs(zm.position.y - G.pos.y) < 1.65) {
            lastZombieBiteAt = now;
            const sp = G.computeSpatialParams(zm.position);
            chaosAudio.playZombieGroan(sp.dist, sp.pan, zm.userData.kind, Boolean(zm.userData.isBoss));
            takeZombieHit(zm.userData.isBoss ? diffCfg.bossDmg : diffCfg.dmg);
          }
        }
      }

      for (const rm of G.remoteMeshes.values()) {
        if (!rm.visible) continue;
        rm.position.lerp(rm.userData.targetPos, Math.min(1, dt * 12));
        let d = rm.userData.targetYaw - rm.rotation.y;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        rm.rotation.y += d * Math.min(1, dt * 12);

        const kick = rm.userData.shootKick || 0;
        if (kick > 0) {
          rm.userData.shootKick = Math.max(0, kick - dt * 10);
          if (rm.userData.torso) rm.userData.torso.rotation.x = -kick * 0.22;
          if (rm.userData.weaponAnchor) {
            rm.userData.weaponAnchor.position.z = -0.34 + kick * 0.12;
            rm.userData.weaponAnchor.rotation.x = kick * 0.20;
          }
        } else {
          if (rm.userData.torso) rm.userData.torso.rotation.x = 0;
          if (rm.userData.weaponAnchor) {
            rm.userData.weaponAnchor.position.z = -0.34;
            rm.userData.weaponAnchor.rotation.x = 0;
          }
        }

        const wm = rm.userData.weaponMesh;
        if (wm?.userData?.spinPart) {
          wm.userData.spinPart.rotation.z += dt * (kick > 0.05 ? 24 : 2.6);
          wm.userData.spinPart.rotation.y += dt * 1.8;
        }
        if (wm?.userData?.papHalo) {
          wm.userData.papHalo.rotation.z += dt * (kick > 0.05 ? 14 : 3.2);
          wm.userData.papHalo.rotation.y += dt * 2.1;
        }
      }

      hud.updateBossHud();
      vfx.update(dt, now);
      gore.update(dt);
      G.syncMyPose(false);
      renderer.render(scene, camera);
    }

    hud.updateWeaponUI();
    hud.updateHpPerksUI();
    try { handleStateUpdate(initialState); } catch (e) { console.warn("[zm] initState:", e); }
    rafId = requestAnimationFrame(animate);

    engine = {
      onStateUpdate(st) {
        try { handleStateUpdate(st); } catch (e) { console.warn("[zm] onStateUpdate:", e); }
      },
      destroy() {
        try { if (!isUnmounted) combat.clearMyDeployedTurret(); } catch {}
        try { horde.saveCurrentRecord(true); } catch {}
        cancelAnimationFrame(rafId);
        if (document.pointerLockElement === renderer.domElement) { try { document.exitPointerLock(); } catch {} }
        document.removeEventListener("pointerlockchange", onLockChange);
        document.removeEventListener("fullscreenchange", onResize);
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mousedown", onMouseDown);
        document.removeEventListener("mouseup", onMouseUp);
        document.removeEventListener("contextmenu", onCtxMenu);
        window.removeEventListener("wheel", onWheel, { passive: true });
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("resize", onResize);
        window.removeEventListener("beforeunload", onBeforeUnload);
        try { perkAnim.dispose(); } catch {}
        try { mysteryBox.dispose(); } catch {}
        try { combat.dispose(); } catch {}
        try { hud.dispose(); } catch {}
        try { vfx.dispose(); } catch {}
        try { gore.dispose(); } catch {}
        try { chaosAudio.dispose(); } catch {}
        try { renderer.dispose(); } catch {}
        try { scene.clear(); } catch {}
      }
    };
  }

  function renderSetup() {
    if (isUnmounted) return;
    destroyEngine();
    renderZombieLobby({
      root,
      ctx,
      selMap: getSelectedMapId(),
      selDiff: getSelectedDiffId(),
      recordTabDiff,
      allRecords,
      showLobbyArsenal,
      onToggleArsenal: (force) => {
        showLobbyArsenal = typeof force === "boolean" ? force : !showLobbyArsenal;
        renderSetup();
      },
      onToggleFullscreen: toggleFullscreen,
      onSelectRecordTab: (tab) => { recordTabDiff = tab; renderSetup(); },
      onSelectMap: (mapId) => safeFire(ctx.updateData("", { lobbyMap: mapId })),
      onSelectDiff: (diffId) => {
        recordTabDiff = diffId;
        safeFire(ctx.updateData("", { lobbyDiff: diffId }));
      },
      onLaunch: (mapId, diffId) => startMatch(mapId, diffId)
    });
  }

  if (ctx.listenRecords) {
    ctx.listenRecords("zombies", (recs) => {
      if (isUnmounted) return;
      allRecords = recs || {};
      if (!latestState || !latestState.phase || latestState.phase === "setup") renderSetup();
    });
  }

  if (ctx.onPlayersChange) {
    ctx.onPlayersChange(() => {
      if (isUnmounted) return;
      if (!latestState || !latestState.phase || latestState.phase === "setup") renderSetup();
      else if (engine) engine.onStateUpdate(latestState);
    });
  }

  ctx.listenData("", (data) => {
    if (isUnmounted) return;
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
    isUnmounted = true;
    destroyEngine();
    if (document.fullscreenElement === fsShell) { try { document.exitFullscreen(); } catch {} }
    container.innerHTML = "";
  };
}

export function unmount() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
}
