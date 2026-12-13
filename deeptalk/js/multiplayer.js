/**
 * DeepTalk · Le Refuge — Multijoueur Temps Réel Firebase & Avatars 3D Articulés (V8)
 *
 * Nouveautés V8 :
 *  - Constructeur d'avatar partagé (`createAlpineAvatar` / `animateAlpineAvatar`) utilisable
 *    aussi bien pour le joueur local (en 3ème personne) que pour tous les amis connectés.
 *  - "Notre gueule sur la tête" : la photo / mascotte PNG du Hub est plaquée directement
 *    en médaillon haute netteté sur la face avant de la tête 3D + dans le badge pseudo flottant.
 *  - Membres articulés : balancement des bras et jambes en marchant, vraie posture assise
 *    (jambes pliées + buste abaissé) quand on s'assoit n'importe où, et bras levé en mode Chevalet.
 *  - Curseurs coopératifs temps réel sur les chevalets (nœud séparé `easel_cursors` pour 0 lag).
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
 * Dessine la texture du visage 3D (la photo/mascotte PNG du Hub ou un visage souriant coloré).
 */
function drawAvatarFaceTexture(canvas, name, color, avatarUrl) {
  const ctx = canvas.getContext('2d');
  const S = canvas.width;
  ctx.clearRect(0, 0, S, S);

  // Fond circulaire doux
  ctx.save();
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S * 0.48, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  const bg = ctx.createRadialGradient(S * 0.5, S * 0.42, S * 0.08, S * 0.5, S * 0.5, S * 0.5);
  bg.addColorStop(0, '#f8dcc0');
  bg.addColorStop(1, '#dfa97c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  // Visage stylisé par défaut (remplacé immédiatement si le joueur a une image PNG du Hub)
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.arc(S * 0.36, S * 0.44, S * 0.06, 0, Math.PI * 2);
  ctx.arc(S * 0.64, S * 0.44, S * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(S * 0.34, S * 0.42, S * 0.022, 0, Math.PI * 2);
  ctx.arc(S * 0.62, S * 0.42, S * 0.022, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3f2a1d';
  ctx.lineWidth = S * 0.04;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(S * 0.5, S * 0.54, S * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();

  // Cercle de contour aux couleurs du joueur
  ctx.strokeStyle = color || '#f5b942';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S * 0.46, 0, Math.PI * 2);
  ctx.stroke();

  if (avatarUrl && avatarUrl.startsWith('data:image/')) {
    const img = new Image();
    img.onload = () => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(S / 2, S / 2, S * 0.44, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.fillStyle = '#0b1020';
      ctx.fillRect(0, 0, S, S);
      ctx.drawImage(img, S * 0.04, S * 0.04, S * 0.92, S * 0.92);
      ctx.restore();
      ctx.strokeStyle = color || '#f5b942';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(S / 2, S / 2, S * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      if (canvas._tex) canvas._tex.needsUpdate = true;
    };
    img.src = avatarUrl;
  }

  if (canvas._tex) canvas._tex.needsUpdate = true;
}

/**
 * Dessine le badge flottant (Avatar PNG du Hub + Pseudo + Icône d'activité).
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
 * Construit un personnage alpin 3D articulé avec la tête/photo du Hub sur le visage,
 * sac à dos, écharpe, jambes/bras animables et badge pseudo flottant.
 */
export function createAlpineAvatar({ name = 'Alpiniste', color = '#f5b942', avatarUrl = '', showBadge = true } = {}) {
  const group = new THREE.Group();
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  const matJacket = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color || '#f5b942'),
    roughness: 0.65
  });
  const matPants = new THREE.MeshStandardMaterial({ color: 0x263242, roughness: 0.85 });
  const matBoots = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.9 });
  const matSkin = new THREE.MeshStandardMaterial({ color: 0xf4cfa8, roughness: 0.72 });
  const matPack = new THREE.MeshStandardMaterial({ color: 0x4b3525, roughness: 0.85 });
  const matScarf = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.88 });

  // Torse (veste de rando colorée)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.66, 12), matJacket);
  torso.position.y = 0.94;
  torso.castShadow = true;
  bodyRoot.add(torso);

  // Écharpe autour du cou
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 16), matScarf);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.26;
  bodyRoot.add(scarf);

  // Sac à dos d'alpiniste (+Z = dos)
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.22), matPack);
  pack.position.set(0, 0.98, 0.25);
  pack.castShadow = true;
  bodyRoot.add(pack);
  const packRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.38, 10), matScarf);
  packRoll.rotation.z = Math.PI / 2;
  packRoll.position.set(0, 1.25, 0.25);
  bodyRoot.add(packRoll);

  // Jambes articulées (pivots aux hanches y = 0.62)
  function makeLeg(xOff) {
    const hip = new THREE.Group();
    hip.position.set(xOff, 0.62, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.52, 8), matPants);
    leg.position.y = -0.26;
    leg.castShadow = true;
    hip.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.22), matBoots);
    boot.position.set(0, -0.56, -0.04);
    boot.castShadow = true;
    hip.add(boot);
    bodyRoot.add(hip);
    return hip;
  }
  const leftLeg = makeLeg(-0.11);
  const rightLeg = makeLeg(0.11);

  // Bras articulés (pivots aux épaules y = 1.18)
  function makeArm(xOff) {
    const sh = new THREE.Group();
    sh.position.set(xOff, 1.18, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.48, 8), matJacket);
    sleeve.position.y = -0.24;
    sleeve.castShadow = true;
    sh.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), matSkin);
    hand.position.y = -0.50;
    sh.add(hand);
    bodyRoot.add(sh);
    return sh;
  }
  const leftArm = makeArm(-0.29);
  const rightArm = makeArm(0.29);

  // Tête articulée + médaillon facial haute netteté ("notre gueule sur la tête")
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.50, 0);
  bodyRoot.add(headGroup);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.245, 16, 16), matSkin);
  headSphere.castShadow = true;
  headGroup.add(headSphere);

  // Bonnet / Casquette alpine assortie au sommet du crâne
  const beanie = new THREE.Mesh(
    new THREE.SphereGeometry(0.255, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
    matJacket
  );
  beanie.position.y = 0.03;
  headGroup.add(beanie);
  const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), matScarf);
  pompom.position.y = 0.30;
  headGroup.add(pompom);

  // Médaillon portrait circulaire sur la face avant (-Z) affichant l'avatar du Hub
  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 256;
  faceCanvas.height = 256;
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceCanvas._tex = faceTex;
  drawAvatarFaceTexture(faceCanvas, name, color, avatarUrl);

  const facePlane = new THREE.Mesh(
    new THREE.CircleGeometry(0.22, 24),
    new THREE.MeshBasicMaterial({ map: faceTex, transparent: true })
  );
  // Orienté vers -Z (face avant du joueur)
  facePlane.rotation.y = Math.PI;
  facePlane.position.set(0, -0.01, -0.242);
  headGroup.add(facePlane);

  // Badge pseudo + avatar flottant au-dessus de la tête
  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 440;
  badgeCanvas.height = 112;
  const badgeTex = new THREE.CanvasTexture(badgeCanvas);
  badgeTex.colorSpace = THREE.SRGBColorSpace;
  badgeCanvas._tex = badgeTex;
  drawPlayerBadge(badgeCanvas, name, color, avatarUrl, '');

  const badgeSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: badgeTex, transparent: true, depthTest: false })
  );
  badgeSprite.scale.set(1.72, 0.44, 1);
  badgeSprite.position.set(0, 2.18, 0);
  badgeSprite.visible = showBadge;
  group.add(badgeSprite);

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
    sig: '',
    updateAppearance(newName, newColor, newAvatarUrl, statusIcon = '') {
      const nextSig = `${newName}|${newColor}|${(newAvatarUrl || '').slice(0, 32)}|${statusIcon}`;
      if (nextSig === avatar.sig) return;
      avatar.sig = nextSig;
      matJacket.color.set(newColor || '#f5b942');
      drawAvatarFaceTexture(faceCanvas, newName, newColor, newAvatarUrl);
      drawPlayerBadge(badgeCanvas, newName, newColor, newAvatarUrl, statusIcon);
    },
    dispose() {
      faceTex.dispose();
      badgeTex.dispose();
    }
  };
  avatar.sig = `${name}|${color}|${(avatarUrl || '').slice(0, 32)}|`;
  return avatar;
}

/**
 * Anime la posture de l'avatar 3D (marche, repos, assis n'importe où, peinture sur chevalet).
 */
export function animateAlpineAvatar(avatar, dt, isMoving, mode, pitch = 0) {
  const k = Math.min(1, dt * 11);
  const isSitting = mode === 'sit';
  const isEditing = mode === 'edit';

  if (isSitting) {
    // Vraie posture assise : buste descendu près du sol/siège, jambes tendues en avant
    avatar.bodyRoot.position.y = lerp(avatar.bodyRoot.position.y, -0.44, k);
    avatar.leftLeg.rotation.x = lerp(avatar.leftLeg.rotation.x, 1.38, k);
    avatar.rightLeg.rotation.x = lerp(avatar.rightLeg.rotation.x, 1.38, k);
    avatar.leftArm.rotation.x = lerp(avatar.leftArm.rotation.x, 0.42, k);
    avatar.rightArm.rotation.x = lerp(avatar.rightArm.rotation.x, 0.42, k);
    avatar.leftArm.rotation.z = lerp(avatar.leftArm.rotation.z, 0.14, k);
    avatar.rightArm.rotation.z = lerp(avatar.rightArm.rotation.z, -0.14, k);
    avatar.badgeSprite.position.y = lerp(avatar.badgeSprite.position.y, 1.72, k);
  } else if (isEditing) {
    // Posture créative : bras droit levé devant le chevalet
    avatar.bodyRoot.position.y = lerp(avatar.bodyRoot.position.y, 0, k);
    avatar.leftLeg.rotation.x = lerp(avatar.leftLeg.rotation.x, 0, k);
    avatar.rightLeg.rotation.x = lerp(avatar.rightLeg.rotation.x, 0, k);
    avatar.leftArm.rotation.x = lerp(avatar.leftArm.rotation.x, 0.15, k);
    avatar.rightArm.rotation.x = lerp(avatar.rightArm.rotation.x, 1.15 + Math.sin(performance.now() * 0.008) * 0.12, k);
    avatar.rightArm.rotation.z = lerp(avatar.rightArm.rotation.z, 0.12, k);
    avatar.badgeSprite.position.y = lerp(avatar.badgeSprite.position.y, 2.18, k);
  } else if (isMoving) {
    // Marche fluide avec balancement opposé bras/jambes
    avatar.walkPhase += dt * 10.5;
    const sw = Math.sin(avatar.walkPhase);
    avatar.bodyRoot.position.y = lerp(avatar.bodyRoot.position.y, Math.abs(sw) * 0.07, k);
    avatar.leftLeg.rotation.x = sw * 0.65;
    avatar.rightLeg.rotation.x = -sw * 0.65;
    avatar.leftArm.rotation.x = -sw * 0.55;
    avatar.rightArm.rotation.x = sw * 0.55;
    avatar.leftArm.rotation.z = lerp(avatar.leftArm.rotation.z, 0.08, k);
    avatar.rightArm.rotation.z = lerp(avatar.rightArm.rotation.z, -0.08, k);
    avatar.badgeSprite.position.y = lerp(avatar.badgeSprite.position.y, 2.18, k);
  } else {
    // Repos debout
    avatar.bodyRoot.position.y = lerp(avatar.bodyRoot.position.y, 0, k);
    avatar.leftLeg.rotation.x = lerp(avatar.leftLeg.rotation.x, 0, k);
    avatar.rightLeg.rotation.x = lerp(avatar.rightLeg.rotation.x, 0, k);
    avatar.leftArm.rotation.x = lerp(avatar.leftArm.rotation.x, 0, k);
    avatar.rightArm.rotation.x = lerp(avatar.rightArm.rotation.x, 0, k);
    avatar.leftArm.rotation.z = lerp(avatar.leftArm.rotation.z, 0.08, k);
    avatar.rightArm.rotation.z = lerp(avatar.rightArm.rotation.z, -0.08, k);
    avatar.badgeSprite.position.y = lerp(avatar.badgeSprite.position.y, 2.18, k);
  }

  // Inclinaison douce de la tête selon le regard
  avatar.headGroup.rotation.x = lerp(avatar.headGroup.rotation.x, Math.max(-0.45, Math.min(0.45, pitch * 0.55)), k);
}

/**
 * Initialise le système multijoueur Firebase, les avatars 3D et le pont postMessage du Hub.
 */
export function createMultiplayerSystem({
  scene,
  getLocalPlayerState,
  easelSystem,
  onRemoteWorldPatch,
  onTeleportToFriend,
  onLocalIdentityChange,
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
      (
        urlParams.get('room') ||
        savedHubSession?.roomCode ||
        localStorage.getItem('dplus_room') ||
        'DPLUS'
      )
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
    myColor:
      urlParams.get('color') ||
      savedHubSession?.myColor ||
      localStorage.getItem('dplus_color') ||
      '#f5b942',
    myAvatar: savedHubSession?.myAvatar || sessionStorage.getItem('dplus_avatar') || '',
    hubAvatarsById: {},
    unsubs: [],
    lastPosSentAt: 0,
    lastSentHash: '',
    lastWorldPushAt: 0,
    lastCursorSentAt: 0
  };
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

      const footY =
        typeof pdata.footY === 'number'
          ? pdata.footY
          : (pdata.y ?? CHALET_FLOOR_Y + 1.68) - (pdata.mode === 'sit' ? 1.05 : 1.68);

      rp = {
        id: pid,
        avatar,
        group: avatar.group,
        targetPos: new THREE.Vector3(pdata.x ?? 0, footY, pdata.z ?? -4.5),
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
      typeof pdata.footY === 'number'
        ? pdata.footY
        : (typeof pdata.y === 'number' ? pdata.y : CHALET_FLOOR_Y + 1.68) - (pdata.mode === 'sit' ? 1.05 : 1.68);
    rp.targetPos.set(
      typeof pdata.x === 'number' ? pdata.x : rp.targetPos.x,
      footY,
      typeof pdata.z === 'number' ? pdata.z : rp.targetPos.z
    );
    if (typeof pdata.yaw === 'number') rp.targetYaw = pdata.yaw;
    if (typeof pdata.pitch === 'number') rp.targetPitch = pdata.pitch;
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
    document.getElementById('hud-players-count').textContent = String(total);
    document.getElementById('hud-room-code').textContent = state.roomCode;
    const listEl = document.getElementById('mp-friends-list');
    if (!listEl) return;

    const cards = [
      `<div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-400/10 border border-amber-400/30">
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-3 h-3 rounded-full shrink-0" style="background:${escHtml(state.myColor)}"></span>
          <span class="text-xs font-semibold truncate">${escHtml(state.myPseudo)} <span class="text-white/55 font-normal">(toi)</span></span>
        </div>
        <span class="text-[10px] text-emerald-300 font-mono">EN LIGNE</span>
      </div>`
    ];

    remotePlayersMap.forEach((rp, pid) => {
      const modeTxt =
        rp.data.mode === 'edit' ? '🎨 Sur un chevalet' : rp.data.mode === 'sit' ? '🪑 Assis' : '🚶 En balade';
      cards.push(`
        <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-3 h-3 rounded-full shrink-0" style="background:${escHtml(rp.data.color || '#f5b942')}"></span>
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
    if (getLocalPlayerState().currentMode === 'edit') {
      easelSystem.updateActiveEaselHeaderUI();
    }
  }

  function syncWorld(patch) {
    if (!state.online || !state.db) return;
    try {
      update(ref(state.db, roomPath('world')), {
        ...patch,
        updatedBy: state.myId,
        updatedAt: Date.now()
      });
    } catch {}
  }

  function syncHourThrottled(hour) {
    const now = performance.now();
    if (now - state.lastWorldPushAt > 120) {
      state.lastWorldPushAt = now;
      syncWorld({ hour: Number(hour.toFixed(2)) });
    }
  }

  function pushPresence(force = false) {
    if (!state.online || !state.db) return;
    const now = performance.now();
    if (!force && now - state.lastPosSentAt < 95) return;

    const { playerPos, footY, playerYaw, playerPitch, currentMode, activeEaselId } = getLocalPlayerState();
    const fY = typeof footY === 'number' ? footY : playerPos.y - 1.68;
    const hash = `${playerPos.x.toFixed(2)}|${fY.toFixed(2)}|${playerPos.z.toFixed(2)}|${playerYaw.toFixed(2)}|${(playerPitch || 0).toFixed(2)}|${currentMode}|${activeEaselId || ''}`;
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
        updatedAt: Date.now()
      });
    } catch {}
  }

  /**
   * Synchronise notre curseur en direct sur un chevalet (nœud dédié pour zéro latence).
   */
  function updateEaselCursor(easelId, u, v) {
    if (!state.online || !state.db || !easelId) return;
    const now = performance.now();
    if (now - state.lastCursorSentAt < 75) return;
    state.lastCursorSentAt = now;
    try {
      set(ref(state.db, roomPath(`easel_cursors/${easelId}/${state.myId}`)), {
        name: state.myPseudo,
        color: state.myColor,
        x: Math.round(u),
        y: Math.round(v),
        ts: Date.now()
      });
    } catch {}
  }

  function clearEaselCursor(easelId) {
    if (!state.online || !state.db || !easelId) return;
    try {
      remove(ref(state.db, roomPath(`easel_cursors/${easelId}/${state.myId}`)));
    } catch {}
  }

  function connect() {
    state.unsubs.forEach((u) => {
      try {
        u();
      } catch {}
    });
    state.unsubs = [];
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
      pushPresence(true);

      state.unsubs.push(
        onValue(ref(state.db, '.info/connected'), (snap) => {
          const ok = snap.val() === true;
          document.getElementById('mp-status-dot').className = ok
            ? 'w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]'
            : 'w-2.5 h-2.5 rounded-full bg-amber-400';
          document.getElementById('mp-connection-label').textContent = ok
            ? `Connecté au salon ${state.roomCode} · Temps réel actif`
            : 'Reconnexion au salon en cours...';
          if (ok) {
            onDisconnect(myRef).remove().catch(() => {});
            pushPresence(true);
          }
        })
      );

      // Récupération automatique des avatars PNG du Hub principal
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
          });
          // Rafraîchit les têtes 3D des joueurs déjà affichés si leur avatar Hub vient d'arriver
          remotePlayersMap.forEach((rp, pid) => {
            const av = rp.data.avatar || state.hubAvatarsById[pid] || '';
            if (av) {
              const st = rp.data.mode === 'edit' ? '🎨' : rp.data.mode === 'sit' ? '🪑' : rp.data.mode === 'telescope' ? '🔭' : '';
              rp.avatar.updateAppearance(rp.data.name || 'Ami', rp.data.color || '#f5b942', av, st);
            }
          });
        })
      );

      // Joueurs présents dans DeepTalk
      state.unsubs.push(
        onValue(ref(state.db, roomPath('players')), (snap) => {
          const all = snap.val() || {};
          const nowTs = Date.now();
          const aliveIds = new Set();
          Object.entries(all).forEach(([pid, pdata]) => {
            if (pid === state.myId) return;
            if (pdata.updatedAt && nowTs - pdata.updatedAt > 90000) return;
            aliveIds.add(pid);
            upsertRemotePlayer(pid, pdata);
          });
          Array.from(remotePlayersMap.keys()).forEach((pid) => {
            if (!aliveIds.has(pid)) removeRemotePlayer(pid);
          });
          renderFriendsUI();
        })
      );

      // État du monde partagé
      state.unsubs.push(
        onValue(ref(state.db, roomPath('world')), (snap) => {
          const w = snap.val();
          if (!w || w.updatedBy === state.myId) return;
          onRemoteWorldPatch(w);
        })
      );

      // Chevalets 3D illimités & coopératifs
      let firstEaselLoad = true;
      state.unsubs.push(
        onValue(ref(state.db, roomPath('easels')), (snap) => {
          const allEasels = snap.val();
          const isEditing = getLocalPlayerState().currentMode === 'edit';
          if (!allEasels) {
            Array.from(easelSystem.easelsMap.keys()).forEach((id) =>
              easelSystem.removeEaselInstance(id, isEditing)
            );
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
            if (!alive.has(id)) easelSystem.removeEaselInstance(id, isEditing);
          });
          easelSystem.renderInventoryEaselsList();
        })
      );

      // Curseurs coopératifs temps réel sur les chevalets
      state.unsubs.push(
        onValue(ref(state.db, roomPath('easel_cursors')), (snap) => {
          easelSystem.setRemoteCursors(snap.val() || {}, state.myId);
        })
      );

      renderFriendsUI();
    } catch {
      state.online = false;
      document.getElementById('mp-connection-label').textContent =
        'Mode hors-ligne local (Firebase indisponible)';
      easelSystem.seedStarterEasel();
      renderFriendsUI();
    }
  }

  // Pont postMessage avec la cartouche Hub (games/deeptalk.js)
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

  // Contrôles UI Salon & Téléportation vers un ami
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
    if (rp) onTeleportToFriend(rp);
  });

  /**
   * Interpolation & animation articulée de tous les amis 3D connectés à chaque frame.
   */
  function update(dt) {
    remotePlayersMap.forEach((rp) => {
      const distMove = rp.group.position.distanceTo(rp.targetPos);
      rp.group.position.lerp(rp.targetPos, Math.min(1, dt * 10));
      let dy = rp.targetYaw - rp.group.rotation.y;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      rp.group.rotation.y += dy * Math.min(1, dt * 10);

      animateAlpineAvatar(rp.avatar, dt, distMove > 0.035, rp.data.mode || 'walk', rp.targetPitch || 0);
    });
    pushPresence(false);
  }

  return {
    connect,
    isOnline: () => state.online,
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
    updateEaselCursor,
    clearEaselCursor,
    writeEasel: (id, data) => {
      if (state.online && state.db) set(ref(state.db, roomPath(`easels/${id}`)), data).catch(() => {});
    },
    updateEasel: (id, patch) => {
      if (state.online && state.db) update(ref(state.db, roomPath(`easels/${id}`)), patch).catch(() => {});
    },
    deleteEasel: (id) => {
      if (state.online && state.db) {
        remove(ref(state.db, roomPath(`easels/${id}`))).catch(() => {});
        remove(ref(state.db, roomPath(`easel_cursors/${id}`))).catch(() => {});
      }
    },
    pushStroke: (easelId, payload) => {
      if (!state.online || !state.db) return null;
      const newRef = push(ref(state.db, roomPath(`easels/${easelId}/strokes`)));
      set(newRef, payload).catch(() => {});
      return newRef.key;
    },
    removeStroke: (easelId, strokeKey) => {
      if (state.online && state.db) {
        remove(ref(state.db, roomPath(`easels/${easelId}/strokes/${strokeKey}`))).catch(() => {});
      }
    },
    setPostIt: (easelId, pid, pi) => {
      if (state.online && state.db) {
        set(ref(state.db, roomPath(`easels/${easelId}/postIts/${pid}`)), pi).catch(() => {});
      }
    },
    updatePostIt: (easelId, pid, patch) => {
      if (state.online && state.db) {
        update(ref(state.db, roomPath(`easels/${easelId}/postIts/${pid}`)), patch).catch(() => {});
      }
    },
    removePostIt: (easelId, pid) => {
      if (state.online && state.db) {
        remove(ref(state.db, roomPath(`easels/${easelId}/postIts/${pid}`))).catch(() => {});
      }
    },
    update
  };
}
