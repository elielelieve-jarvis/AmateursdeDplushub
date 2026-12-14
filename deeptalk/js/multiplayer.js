/**
 * DeepTalk · Le Refuge — Multijoueur Temps Réel, Avatars Alpins & Synchro Jour/Nuit (V10.1)
 *
 * Contient :
 *  - Avatars 3D articulés avec la photo/mascotte du Hub directement sur la tête + pseudo flottant.
 *  - `frustumCulled = false` + horloge serveur Firebase + heartbeat 10s (zéro joueur fantôme/disparu).
 *  - Synchronisation stricte du moment de la journée (Jour/Nuit) : l'heure du salon est chargée
 *    dès l'arrivée (même après un F5) et synchronisée en temps réel pour tout le monde.
 */

import * as THREE from 'three';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getDatabase,
  ref,
  set,
  update,
  remove,
  push,
  onValue,
  onDisconnect
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';
import { CHALET_FLOOR_Y, lerp } from './terrain.js';
import { escHtml } from './easels.js';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCXzGLBHbUcDlThNsRNqA4mh6qV_QN7Zag',
  authDomain: 'amateurs-de-dplushub.firebaseapp.com',
  databaseURL: 'https://amateurs-de-dplushub-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'amateurs-de-dplushub',
  storageBucket: 'amateurs-de-dplushub.firebasestorage.app',
  messagingSenderId: '583872190273',
  appId: '1:583872190273:web:dd69041e77751ec204b3c0'
};

/**
 * Dessine la texture visage/mascotte appliquée sur la tête 3D du personnage.
 */
function drawAvatarFaceCanvas(canvas, name, color, avatarUrl) {
  const ctx = canvas.getContext('2d');
  const S = canvas.width;
  ctx.clearRect(0, 0, S, S);

  // Fond coloré doux + visage stylisé par défaut (remplacé dès que l'image Hub charge)
  ctx.fillStyle = '#f4cfa8';
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = color || '#f5b942';
  ctx.fillRect(0, 0, S, S * 0.22);

  // Yeux & sourire fallback
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(S * 0.34, S * 0.48, S * 0.06, 0, Math.PI * 2);
  ctx.arc(S * 0.66, S * 0.48, S * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = S * 0.04;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(S * 0.5, S * 0.58, S * 0.16, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.stroke();

  if (avatarUrl && avatarUrl.startsWith('data:image/')) {
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, S, S);
      ctx.drawImage(img, 0, 0, S, S);
      if (canvas._tex) canvas._tex.needsUpdate = true;
    };
    img.src = avatarUrl;
  }
  if (canvas._tex) canvas._tex.needsUpdate = true;
}

/**
 * Dessine le badge flottant (Avatar circulaire + Pseudo + Icône de statut).
 */
function drawPlayerBadge(canvas, name, color, avatarUrl, statusIcon) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(10, 16, 28, 0.86)';
  ctx.strokeStyle = color || '#f5b942';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(10, 14, W - 20, H - 28, 42);
  ctx.fill();
  ctx.stroke();

  const cx = 56;
  const cy = H / 2;
  const r = 30;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = color || '#f5b942';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 30px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((name || '?').slice(0, 1).toUpperCase(), cx, cy + 2);
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const label = `${statusIcon ? statusIcon + ' ' : ''}${(name || 'Ami').slice(0, 14)}`;
  ctx.fillText(label, 102, cy + 1);

  if (avatarUrl && avatarUrl.startsWith('data:image/')) {
    const img = new Image();
    img.onload = () => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
      if (canvas._tex) canvas._tex.needsUpdate = true;
    };
    img.src = avatarUrl;
  }
  if (canvas._tex) canvas._tex.needsUpdate = true;
}

/**
 * Construit un personnage alpin 3D articulé (tête affichant la gueule du Hub, torse, bras,
 * jambes, sac à dos d'alpiniste et badge pseudo flottant).
 */
export function createAlpineAvatar({ name = 'Alpiniste', color = '#f5b942', avatarUrl = '', showBadge = true } = {}) {
  const group = new THREE.Group();
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  const matJacket = new THREE.MeshStandardMaterial({ color: new THREE.Color(color || '#f5b942'), roughness: 0.65 });
  const matPants = new THREE.MeshStandardMaterial({ color: 0x2a313d, roughness: 0.88 });
  const matBoots = new THREE.MeshStandardMaterial({ color: 0x4b2f1c, roughness: 0.9 });
  const matPack = new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.86 });
  const matHeadSide = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });

  // Texture du visage (image PNG du Hub directement sur la face avant -Z de la tête)
  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 256;
  faceCanvas.height = 256;
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceCanvas._tex = faceTex;
  const matFace = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.55 });

  // Jambes articulées (pivots aux hanches y = 0.68)
  const makeLeg = (xOff) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 0.68, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.56, 8), matPants);
    leg.position.y = -0.28;
    leg.castShadow = true;
    pivot.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.24), matBoots);
    boot.position.set(0, -0.60, -0.04);
    boot.castShadow = true;
    pivot.add(boot);
    bodyRoot.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-0.12);
  const rightLeg = makeLeg(0.12);

  // Torse (veste de montagne colorée)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), matJacket);
  torso.position.set(0, 0.98, 0);
  torso.castShadow = true;
  bodyRoot.add(torso);

  // Sac à dos d'alpiniste (+Z = dos)
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.22), matPack);
  pack.position.set(0, 1.02, 0.22);
  pack.castShadow = true;
  bodyRoot.add(pack);

  // Bras articulés (pivots aux épaules y = 1.24)
  const makeArm = (xOff) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOff, 1.24, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.52, 8), matJacket);
    arm.position.y = -0.24;
    arm.castShadow = true;
    pivot.add(arm);
    bodyRoot.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-0.30);
  const rightArm = makeArm(0.30);

  // Tête cubique/arrondie avec la photo du Hub sur la face avant (-Z = index 5 dans BoxGeometry)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.52, 0);
  bodyRoot.add(headGroup);

  const headMats = [matHeadSide, matHeadSide, matHeadSide, matHeadSide, matHeadSide, matFace];
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.44), headMats);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Petit bonnet coloré au sommet de la tête
  const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), matJacket);
  beanie.position.y = 0.16;
  beanie.scale.set(1.04, 0.72, 1.04);
  headGroup.add(beanie);
  const pompon = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), matFace);
  pompon.position.y = 0.34;
  headGroup.add(pompon);

  // Badge pseudo + avatar flottant au-dessus de la tête
  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 440;
  badgeCanvas.height = 112;
  const badgeTex = new THREE.CanvasTexture(badgeCanvas);
  badgeTex.colorSpace = THREE.SRGBColorSpace;
  badgeCanvas._tex = badgeTex;

  const badgeSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: badgeTex, transparent: true, depthTest: false })
  );
  badgeSprite.scale.set(1.72, 0.44, 1);
  badgeSprite.position.set(0, 2.18, 0);
  badgeSprite.renderOrder = 20;
  badgeSprite.visible = showBadge;
  group.add(badgeSprite);

  // Empêche Three.js de masquer par erreur un joueur distant lors d'une animation ou d'un changement de lumière
  group.traverse((obj) => {
    obj.frustumCulled = false;
  });

  const avatar = {
    group,
    bodyRoot,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    matJacket,
    faceCanvas,
    faceTex,
    badgeCanvas,
    badgeTex,
    badgeSprite,
    walkPhase: 0,
    lastSig: '',
    updateAppearance(nextName, nextColor, nextAvatarUrl, statusIcon = '') {
      const col = nextColor || '#f5b942';
      matJacket.color.set(col);
      const sig = `${nextName}|${col}|${(nextAvatarUrl || '').slice(0, 32)}|${statusIcon}`;
      if (sig === avatar.lastSig) return;
      avatar.lastSig = sig;
      drawAvatarFaceCanvas(faceCanvas, nextName, col, nextAvatarUrl);
      drawPlayerBadge(badgeCanvas, nextName, col, nextAvatarUrl, statusIcon);
    },
    dispose() {
      faceTex.dispose();
      badgeTex.dispose();
    }
  };

  avatar.updateAppearance(name, color, avatarUrl, '');
  return avatar;
}

/**
 * Anime un avatar alpin (marche fluide, posture assise sans s'enfoncer, peinture au chevalet).
 */
export function animateAlpineAvatar(avatar, dt, isMoving, mode, lookPitch = 0) {
  const k = Math.min(1, dt * 11);
  const isSitting = mode === 'sit';
  const isEditing = mode === 'edit';

  avatar.headGroup.rotation.x = lerp(avatar.headGroup.rotation.x, Math.max(-0.55, Math.min(0.55, lookPitch * 0.7)), k);

  if (isSitting) {
    // Posture assise naturelle : posé SUR les bûches/bancs/herbe sans s'enfoncer dans le sol
    avatar.bodyRoot.position.y = lerp(avatar.bodyRoot.position.y, -0.22, k);
    avatar.leftLeg.rotation.x = lerp(avatar.leftLeg.rotation.x, 1.38, k);
    avatar.rightLeg.rotation.x = lerp(avatar.rightLeg.rotation.x, 1.38, k);
    avatar.leftArm.rotation.x = lerp(avatar.leftArm.rotation.x, 0.42, k);
    avatar.rightArm.rotation.x = lerp(avatar.rightArm.rotation.x, 0.42, k);
    avatar.leftArm.rotation.z = lerp(avatar.leftArm.rotation.z, 0.14, k);
    avatar.rightArm.rotation.z = lerp(avatar.rightArm.rotation.z, -0.14, k);
    avatar.badgeSprite.position.y = lerp(avatar.badgeSprite.position.y, 1.92, k);
  } else if (isEditing) {
    avatar.walkPhase += dt * 4.5;
    avatar.bodyRoot.position.y = lerp(avatar.bodyRoot.position.y, 0, k);
    avatar.leftLeg.rotation.x = lerp(avatar.leftLeg.rotation.x, 0, k);
    avatar.rightLeg.rotation.x = lerp(avatar.rightLeg.rotation.x, 0, k);
    avatar.leftArm.rotation.x = lerp(avatar.leftArm.rotation.x, 0.15, k);
    avatar.rightArm.rotation.x = lerp(avatar.rightArm.rotation.x, 1.18 + Math.sin(avatar.walkPhase) * 0.18, k);
    avatar.rightArm.rotation.z = lerp(avatar.rightArm.rotation.z, Math.cos(avatar.walkPhase * 0.8) * 0.12, k);
    avatar.leftArm.rotation.z = lerp(avatar.leftArm.rotation.z, 0.08, k);
    avatar.badgeSprite.position.y = lerp(avatar.badgeSprite.position.y, 2.18, k);
  } else if (isMoving) {
    avatar.walkPhase += dt * 9.5;
    const sw = Math.sin(avatar.walkPhase) * 0.62;
    avatar.bodyRoot.position.y = lerp(avatar.bodyRoot.position.y, Math.abs(Math.sin(avatar.walkPhase)) * 0.06, k);
    avatar.leftLeg.rotation.x = lerp(avatar.leftLeg.rotation.x, sw, k);
    avatar.rightLeg.rotation.x = lerp(avatar.rightLeg.rotation.x, -sw, k);
    avatar.leftArm.rotation.x = lerp(avatar.leftArm.rotation.x, -sw * 0.78, k);
    avatar.rightArm.rotation.x = lerp(avatar.rightArm.rotation.x, sw * 0.78, k);
    avatar.leftArm.rotation.z = lerp(avatar.leftArm.rotation.z, 0.06, k);
    avatar.rightArm.rotation.z = lerp(avatar.rightArm.rotation.z, -0.06, k);
    avatar.badgeSprite.position.y = lerp(avatar.badgeSprite.position.y, 2.18, k);
  } else {
    avatar.bodyRoot.position.y = lerp(avatar.bodyRoot.position.y, 0, k);
    avatar.leftLeg.rotation.x = lerp(avatar.leftLeg.rotation.x, 0, k);
    avatar.rightLeg.rotation.x = lerp(avatar.rightLeg.rotation.x, 0, k);
    avatar.leftArm.rotation.x = lerp(avatar.leftArm.rotation.x, 0, k);
    avatar.rightArm.rotation.x = lerp(avatar.rightArm.rotation.x, 0, k);
    avatar.leftArm.rotation.z = lerp(avatar.leftArm.rotation.z, 0.08, k);
    avatar.rightArm.rotation.z = lerp(avatar.rightArm.rotation.z, -0.08, k);
    avatar.badgeSprite.position.y = lerp(avatar.badgeSprite.position.y, 2.18, k);
  }
}

/**
 * Crée et gère le système multijoueur temps réel Firebase Realtime DB.
 */
export function createMultiplayerSystem({
  scene,
  getLocalPlayerState,
  easelSystem,
  onLocalIdentityChange,
  onRemoteWorldPatch,
  onTeleportToFriend,
  showToast
}) {
  const urlParams = new URLSearchParams(window.location.search);
  const savedHubSession = (() => {
    try {
      return JSON.parse(sessionStorage.getItem('dplus_deeptalk_session') || 'null');
    } catch {
      return null;
    }
  })();

  const state = {
    online: false,
    db: null,
    roomCode:
      (urlParams.get('room') || savedHubSession?.roomCode || localStorage.getItem('dplus_room') || 'DPLUS')
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '') || 'DPLUS',
    myId:
      urlParams.get('pid') ||
      savedHubSession?.myId ||
      sessionStorage.getItem('dplus_myId') ||
      'dt_' + Math.random().toString(36).slice(2, 10),
    myPseudo:
      urlParams.get('pseudo') ||
      savedHubSession?.myPseudo ||
      localStorage.getItem('dplus_pseudo') ||
      'Alpiniste_' + Math.floor(10 + Math.random() * 89),
    myColor: urlParams.get('color') || savedHubSession?.myColor || localStorage.getItem('dplus_color') || '#f5b942',
    myAvatar: savedHubSession?.myAvatar || sessionStorage.getItem('dplus_avatar') || '',
    hubAvatarsById: {},
    unsubs: [],
    serverTimeOffset: 0,
    heartbeatTimer: null,
    lastPosSentAt: 0,
    lastSentHash: '',
    lastWorldPushAt: 0,
    lastLocalHourWriteAt: 0,
    lastCursorSentAt: 0
  };
  const serverNow = () => Date.now() + state.serverTimeOffset;
  try {
    sessionStorage.setItem('dplus_myId', state.myId);
  } catch {}

  const remotePlayersMap = new Map();

  function roomPath(sub = '') {
    return `deeptalk_rooms/${state.roomCode}${sub ? '/' + sub : ''}`;
  }

  function notifyLocalIdentity() {
    if (onLocalIdentityChange) {
      onLocalIdentityChange({
        myId: state.myId,
        myPseudo: state.myPseudo,
        myColor: state.myColor,
        myAvatar: state.myAvatar,
        roomCode: state.roomCode
      });
    }
  }

  function upsertRemotePlayer(pid, pdata) {
    if (!pdata || pid === state.myId) return;
    const avatarSrc = pdata.avatar || state.hubAvatarsById[pid] || '';
    const statusIcon =
      pdata.mode === 'edit' ? '🎨' : pdata.mode === 'sit' ? '🪑' : pdata.mode === 'telescope' ? '🔭' : '';
    let rp = remotePlayersMap.get(pid);

    if (!rp) {
      const avatar = createAlpineAvatar({
        name: pdata.name || 'Ami',
        color: pdata.color || '#f5b942',
        avatarUrl: avatarSrc,
        showBadge: true
      });
      scene.add(avatar.group);

      const initFootY =
        typeof pdata.footY === 'number' && Number.isFinite(pdata.footY)
          ? pdata.footY
          : (typeof pdata.y === 'number' ? pdata.y : CHALET_FLOOR_Y + 1.68) - 1.68;

      rp = {
        id: pid,
        avatar,
        group: avatar.group,
        targetPos: new THREE.Vector3(pdata.x ?? 0, initFootY, pdata.z ?? -4.5),
        targetYaw: pdata.yaw ?? 0,
        targetPitch: pdata.pitch ?? 0,
        data: pdata
      };
      avatar.group.position.copy(rp.targetPos);
      avatar.group.rotation.y = rp.targetYaw;
      remotePlayersMap.set(pid, rp);
    }

    rp.data = pdata;
    const footY =
      typeof pdata.footY === 'number' && Number.isFinite(pdata.footY)
        ? pdata.footY
        : (typeof pdata.y === 'number' && Number.isFinite(pdata.y) ? pdata.y : CHALET_FLOOR_Y + 1.68) -
          (pdata.mode === 'sit' ? 1.05 : 1.68);

    rp.targetPos.set(
      typeof pdata.x === 'number' && Number.isFinite(pdata.x) ? pdata.x : rp.targetPos.x,
      footY,
      typeof pdata.z === 'number' && Number.isFinite(pdata.z) ? pdata.z : rp.targetPos.z
    );
    if (typeof pdata.yaw === 'number' && Number.isFinite(pdata.yaw)) rp.targetYaw = pdata.yaw;
    if (typeof pdata.pitch === 'number' && Number.isFinite(pdata.pitch)) rp.targetPitch = pdata.pitch;
    rp.group.visible = true;
    rp.avatar.updateAppearance(pdata.name || 'Ami', pdata.color || '#f5b942', avatarSrc, statusIcon);
  }

  function removeRemotePlayer(pid) {
    const rp = remotePlayersMap.get(pid);
    if (!rp) return;
    scene.remove(rp.group);
    rp.avatar.dispose();
    remotePlayersMap.delete(pid);
  }

  function renderFriendsUI() {
    const total = 1 + remotePlayersMap.size;
    const elCount = document.getElementById('hud-players-count');
    const elRoom = document.getElementById('hud-room-code');
    if (elCount) elCount.textContent = String(total);
    if (elRoom) elRoom.textContent = state.roomCode;

    const listEl = document.getElementById('mp-friends-list');
    if (!listEl) return;

    const myAvImg = state.myAvatar
      ? `<img src="${escHtml(state.myAvatar)}" class="w-6 h-6 rounded-full object-cover border border-white/30 shrink-0" alt="" />`
      : `<span class="w-3 h-3 rounded-full shrink-0" style="background:${escHtml(state.myColor)}"></span>`;

    const cards = [
      `<div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-400/10 border border-amber-400/30">
        <div class="flex items-center gap-2 min-w-0">
          ${myAvImg}
          <span class="text-xs font-semibold truncate">${escHtml(state.myPseudo)} <span class="text-white/55 font-normal">(toi)</span></span>
        </div>
        <span class="text-[10px] text-emerald-300 font-mono">EN LIGNE</span>
      </div>`
    ];

    remotePlayersMap.forEach((rp, pid) => {
      const modeTxt =
        rp.data.mode === 'edit' ? '🎨 Sur un chevalet' : rp.data.mode === 'sit' ? '🪑 Assis' : '🚶 En balade';
      const av = rp.data.avatar || state.hubAvatarsById[pid] || '';
      const avImg = av
        ? `<img src="${escHtml(av)}" class="w-6 h-6 rounded-full object-cover border border-white/25 shrink-0" alt="" />`
        : `<span class="w-3 h-3 rounded-full shrink-0" style="background:${escHtml(rp.data.color || '#f5b942')}"></span>`;
      cards.push(`
        <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
          <div class="flex items-center gap-2 min-w-0">
            ${avImg}
            <div class="min-w-0">
              <div class="text-xs font-medium truncate">${escHtml(rp.data.name || 'Ami')}</div>
              <div class="text-[10px] text-white/55">${modeTxt}</div>
            </div>
          </div>
          <button data-tp-pid="${escHtml(pid)}" class="tp-friend-btn hud-btn px-2 py-1 rounded-lg bg-white/10 text-[11px]">📍 Rejoindre</button>
        </div>
      `);
    });

    listEl.innerHTML = cards.join('');
    easelSystem.updateActiveEaselHeaderUI();
  }

  function pushPresence(force = false) {
    if (!state.online || !state.db) return;
    const now = performance.now();
    if (!force && now - state.lastPosSentAt < 95) return;

    const { playerPos, footY, playerYaw, playerPitch, currentMode, activeEaselId } = getLocalPlayerState();
    const fY = typeof footY === 'number' ? footY : playerPos.y - 1.68;
    const hash = `${playerPos.x.toFixed(2)}|${fY.toFixed(2)}|${playerPos.z.toFixed(2)}|${playerYaw.toFixed(2)}|${currentMode}|${activeEaselId || ''}`;
    if (!force && hash === state.lastSentHash && now - state.lastPosSentAt < 2500) return;

    state.lastPosSentAt = now;
    state.lastSentHash = hash;
    try {
      set(ref(state.db, roomPath(`players/${state.myId}`)), {
        id: state.myId,
        name: state.myPseudo,
        color: state.myColor,
        avatar: state.myAvatar || '',
        x: Number(playerPos.x.toFixed(2)),
        y: Number(playerPos.y.toFixed(2)),
        footY: Number(fY.toFixed(2)),
        z: Number(playerPos.z.toFixed(2)),
        yaw: Number(playerYaw.toFixed(3)),
        pitch: Number((playerPitch || 0).toFixed(3)),
        mode: currentMode,
        activeEaselId: currentMode === 'edit' ? activeEaselId : null,
        updatedAt: serverNow()
      });
    } catch {}
  }

  function syncWorld(patch) {
    if (!state.online || !state.db) return;
    const payload = { ...patch, updatedBy: state.myId, updatedAt: serverNow() };
    if (typeof patch.hour === 'number') {
      state.lastLocalHourWriteAt = performance.now();
      payload.hour = Number(((patch.hour % 24) + 24) % 24);
      payload.hourUpdatedBy = state.myId;
      payload.hourUpdatedAt = serverNow();
    }
    try {
      update(ref(state.db, roomPath('world')), payload);
    } catch {}
  }

  function syncHourThrottled(hourVal, force = false) {
    const now = performance.now();
    if (!force && now - state.lastWorldPushAt < 90) return;
    state.lastWorldPushAt = now;
    syncWorld({ hour: Number(hourVal.toFixed(2)) });
  }

  function connect() {
    state.unsubs.forEach((u) => {
      try {
        u();
      } catch {}
    });
    state.unsubs = [];
    if (state.heartbeatTimer) {
      clearInterval(state.heartbeatTimer);
      state.heartbeatTimer = null;
    }
    remotePlayersMap.forEach((_, pid) => removeRemotePlayer(pid));
    Array.from(easelSystem.easelsMap.keys()).forEach((id) => easelSystem.removeEaselInstance(id, false));

    document.getElementById('mp-pseudo-input').value = state.myPseudo;
    document.getElementById('mp-room-input').value = state.roomCode;
    document.getElementById('hud-room-code').textContent = state.roomCode;
    notifyLocalIdentity();

    try {
      if (!state.db) {
        const fbApp = initializeApp(FIREBASE_CONFIG);
        state.db = getDatabase(fbApp);
      }
      state.online = true;

      const myRef = ref(state.db, roomPath(`players/${state.myId}`));
      onDisconnect(myRef).remove().catch(() => {});

      // Horloge serveur Firebase pour éviter tout décalage PC/téléphone
      state.unsubs.push(
        onValue(ref(state.db, '.info/serverTimeOffset'), (snap) => {
          state.serverTimeOffset = snap.val() || 0;
        })
      );

      // Battement de cœur toutes les 10s
      state.heartbeatTimer = setInterval(() => {
        if (state.online && state.db) pushPresence(true);
      }, 10000);

      pushPresence(true);

      state.unsubs.push(
        onValue(ref(state.db, '.info/connected'), (snap) => {
          const ok = snap.val() === true;
          document.getElementById('mp-status-dot').className = ok
            ? 'w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399] shrink-0'
            : 'w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0';
          document.getElementById('mp-connection-label').textContent = ok
            ? `Connecté au salon ${state.roomCode} · Temps réel actif`
            : 'Reconnexion au salon en cours...';
          if (ok) {
            onDisconnect(myRef).remove().catch(() => {});
            pushPresence(true);
          }
        })
      );

      // Avatars du Hub principal
      state.unsubs.push(
        onValue(ref(state.db, `rooms/${state.roomCode}/players`), (snap) => {
          const hubPlayers = snap.val() || {};
          Object.entries(hubPlayers).forEach(([pid, p]) => {
            if (p && p.avatar) state.hubAvatarsById[pid] = p.avatar;
            if (pid === state.myId && p?.avatar && !state.myAvatar) {
              state.myAvatar = p.avatar;
              notifyLocalIdentity();
              pushPresence(true);
            }
            const rp = remotePlayersMap.get(pid);
            if (rp && p?.avatar) {
              rp.avatar.updateAppearance(rp.data.name || p.name, rp.data.color || p.color, p.avatar, '');
            }
          });
          renderFriendsUI();
        })
      );

      // Joueurs présents dans DeepTalk
      state.unsubs.push(
        onValue(ref(state.db, roomPath('players')), (snap) => {
          const all = snap.val() || {};
          const nowTs = serverNow();
          const aliveIds = new Set();
          Object.entries(all).forEach(([pid, pdata]) => {
            if (pid === state.myId) return;
            if (pdata.updatedAt && nowTs - pdata.updatedAt > 600000) return;
            aliveIds.add(pid);
            upsertRemotePlayer(pid, pdata);
          });
          Array.from(remotePlayersMap.keys()).forEach((pid) => {
            if (!aliveIds.has(pid)) removeRemotePlayer(pid);
          });
          renderFriendsUI();
        })
      );

      // Univers partagé (Jour/Nuit, Vent, Porte, Feux, Guirlande) — 100 % synchronisé pour TOUT le monde !
      let hasLoadedWorld = false;
      state.unsubs.push(
        onValue(ref(state.db, roomPath('world')), (snap) => {
          const w = snap.val();
          if (!w) {
            // Premier arrivant dans un salon vierge : initialise l'état partagé du monde
            if (!hasLoadedWorld) {
              hasLoadedWorld = true;
              syncWorld({
                hour: 12.5,
                wind: 0.44,
                isDoorOpen: true,
                isFireOn: true,
                isHearthOn: true,
                areLightsOn: true
              });
            }
            return;
          }

          const isInitial = !hasLoadedWorld;
          hasLoadedWorld = true;

          // On filtre uniquement l'écho immédiat de notre propre drag de l'heure (< 350ms),
          // mais on applique TOUJOURS à l'arrivée/rechargement et dès qu'un autre joueur modifie l'heure !
          const patch = {};
          const recentlyDraggedHour =
            w.hourUpdatedBy === state.myId && performance.now() - state.lastLocalHourWriteAt < 350;

          if (typeof w.hour === 'number' && (isInitial || !recentlyDraggedHour)) {
            patch.hour = w.hour;
          }
          if (isInitial || w.updatedBy !== state.myId) {
            if (typeof w.wind === 'number') patch.wind = w.wind;
            if (typeof w.isDoorOpen === 'boolean') patch.isDoorOpen = w.isDoorOpen;
            if (typeof w.isFireOn === 'boolean') patch.isFireOn = w.isFireOn;
            if (typeof w.isHearthOn === 'boolean') patch.isHearthOn = w.isHearthOn;
            if (typeof w.areLightsOn === 'boolean') patch.areLightsOn = w.areLightsOn;
          }

          if (Object.keys(patch).length > 0 && onRemoteWorldPatch) {
            onRemoteWorldPatch(patch, isInitial);
          }
        })
      );

      // Chevalets 3D illimités & coopératifs
      let firstEaselLoad = true;
      state.unsubs.push(
        onValue(ref(state.db, roomPath('easels')), (snap) => {
          const allEasels = snap.val();
          if (!allEasels) {
            Array.from(easelSystem.easelsMap.keys()).forEach((id) => easelSystem.removeEaselInstance(id, false));
            if (firstEaselLoad) {
              firstEaselLoad = false;
              easelSystem.seedStarterEasel();
            }
            easelSystem.renderInventoryEaselsList();
            return;
          }
          firstEaselLoad = false;
          const alive = new Set(Object.keys(allEasels));
          Object.entries(allEasels).forEach(([id, data]) => easelSystem.upsertEaselInstance(id, data));
          Array.from(easelSystem.easelsMap.keys()).forEach((id) => {
            if (!alive.has(id)) easelSystem.removeEaselInstance(id, true);
          });
          easelSystem.renderInventoryEaselsList();
        })
      );

      // Curseurs coopératifs en direct sur les chevalets
      state.unsubs.push(
        onValue(ref(state.db, roomPath('easel_cursors')), (snap) => {
          easelSystem.setRemoteCursors(snap.val() || {}, state.myId);
        })
      );

      renderFriendsUI();
    } catch {
      state.online = false;
      document.getElementById('mp-connection-label').textContent = 'Mode hors-ligne local (Firebase indisponible)';
      easelSystem.seedStarterEasel();
      renderFriendsUI();
    }
  }

  // Pont Hub <-> Iframe
  window.addEventListener('message', (event) => {
    const msg = event?.data;
    if (!msg || msg.type !== 'dplus:hub-state') return;
    let changedRoom = false;
    if (msg.roomCode && msg.roomCode !== state.roomCode) {
      state.roomCode = msg.roomCode;
      changedRoom = true;
    }
    if (msg.me) {
      if (msg.me.id) state.myId = msg.me.id;
      if (msg.me.name) state.myPseudo = msg.me.name;
      if (msg.me.color) state.myColor = msg.me.color;
      if (msg.me.avatar) state.myAvatar = msg.me.avatar;
    }
    if (msg.players) {
      Object.entries(msg.players).forEach(([pid, p]) => {
        if (p?.avatar) state.hubAvatarsById[pid] = p.avatar;
      });
    }
    notifyLocalIdentity();
    if (changedRoom) connect();
    else pushPresence(true);
  });
  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'deeptalk:ready' }, '*');
    }
  } catch {}

  // UI changement de pseudo / salon & téléportation vers ami
  document.getElementById('mp-apply-btn').addEventListener('click', () => {
    const np = document.getElementById('mp-pseudo-input').value.trim();
    const nr = document.getElementById('mp-room-input').value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const roomChanged = nr && nr !== state.roomCode;
    if (np) {
      state.myPseudo = np;
      try {
        localStorage.setItem('dplus_pseudo', np);
      } catch {}
    }
    if (nr) {
      state.roomCode = nr;
      try {
        localStorage.setItem('dplus_room', nr);
      } catch {}
    }
    notifyLocalIdentity();
    if (roomChanged) {
      connect();
      showToast(`🏔️ Salon changé : ${state.roomCode}`);
    } else {
      pushPresence(true);
      renderFriendsUI();
      showToast(`Pseudo mis à jour : ${state.myPseudo}`);
    }
  });

  document.getElementById('mp-friends-list').addEventListener('click', (e) => {
    const btn = e.target.closest('.tp-friend-btn');
    if (!btn) return;
    const rp = remotePlayersMap.get(btn.dataset.tpPid);
    if (rp && onTeleportToFriend) onTeleportToFriend(rp);
  });

  function update(dt) {
    remotePlayersMap.forEach((rp) => {
      const distMove = rp.group.position.distanceTo(rp.targetPos);
      rp.group.position.lerp(rp.targetPos, Math.min(1, dt * 11));
      let dy = rp.targetYaw - rp.group.rotation.y;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      rp.group.rotation.y += dy * Math.min(1, dt * 11);
      animateAlpineAvatar(rp.avatar, dt, distMove > 0.045, rp.data.mode, rp.targetPitch || 0);
    });
    pushPresence(false);
  }

  return {
    connect,
    update,
    isOnline: () => state.online && Boolean(state.db),
    getIdentity: () => ({
      myId: state.myId,
      myPseudo: state.myPseudo,
      myColor: state.myColor,
      myAvatar: state.myAvatar,
      roomCode: state.roomCode
    }),
    getRemotePlayers: () => remotePlayersMap,
    renderFriendsUI,
    pushPresence,
    syncWorld,
    syncHourThrottled,
    // Helpers écriture chevalets
    writeEasel: (id, data) => {
      if (state.online && state.db) set(ref(state.db, roomPath(`easels/${id}`)), data).catch(() => {});
    },
    updateEasel: (id, patch) => {
      if (state.online && state.db) update(ref(state.db, roomPath(`easels/${id}`)), patch).catch(() => {});
    },
    deleteEasel: (id) => {
      if (state.online && state.db) remove(ref(state.db, roomPath(`easels/${id}`))).catch(() => {});
    },
    pushStroke: (easelId, payload) => {
      if (!state.online || !state.db) return null;
      const r = push(ref(state.db, roomPath(`easels/${easelId}/strokes`)));
      set(r, payload).catch(() => {});
      return r.key;
    },
    removeStroke: (easelId, strokeKey) => {
      if (state.online && state.db) {
        remove(ref(state.db, roomPath(`easels/${easelId}/strokes/${strokeKey}`))).catch(() => {});
      }
    },
    setPostIt: (easelId, piId, pi) => {
      if (state.online && state.db) set(ref(state.db, roomPath(`easels/${easelId}/postIts/${piId}`)), pi).catch(() => {});
    },
    updatePostIt: (easelId, piId, patch) => {
      if (state.online && state.db) {
        update(ref(state.db, roomPath(`easels/${easelId}/postIts/${piId}`)), patch).catch(() => {});
      }
    },
    removePostIt: (easelId, piId) => {
      if (state.online && state.db) {
        remove(ref(state.db, roomPath(`easels/${easelId}/postIts/${piId}`))).catch(() => {});
      }
    },
    updateEaselCursor: (easelId, x, y) => {
      if (!state.online || !state.db) return;
      const now = performance.now();
      if (now - state.lastCursorSentAt < 75) return;
      state.lastCursorSentAt = now;
      const cRef = ref(state.db, roomPath(`easel_cursors/${easelId}/${state.myId}`));
      onDisconnect(cRef).remove().catch(() => {});
      set(cRef, {
        name: state.myPseudo,
        color: state.myColor,
        x: Math.round(x),
        y: Math.round(y),
        ts: serverNow()
      }).catch(() => {});
    },
    clearEaselCursor: (easelId) => {
      if (state.online && state.db && easelId) {
        remove(ref(state.db, roomPath(`easel_cursors/${easelId}/${state.myId}`))).catch(() => {});
      }
    }
  };
}
