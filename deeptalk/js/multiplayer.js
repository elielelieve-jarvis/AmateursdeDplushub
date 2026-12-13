/**
 * DeepTalk · Le Refuge — Multijoueur Temps Réel Firebase (Amateurs de D+)
 * Gère la présence, les avatars 3D avec badges PNG du Hub, la synchro du monde/heure/chalet
 * et la persistance temps réel des chevalets 3D illimités.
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
 * Initialise le système multijoueur Firebase, les avatars 3D et le pont postMessage du Hub.
 */
export function createMultiplayerSystem({
  scene,
  getLocalPlayerState,
  easelSystem,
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
    lastWorldPushAt: 0
  };
  try {
    sessionStorage.setItem('dplus_myId', state.myId);
  } catch {}

  const remotePlayersMap = new Map();

  function roomPath(sub = '') {
    return `deeptalk_rooms/${state.roomCode}${sub ? '/' + sub : ''}`;
  }

  /**
   * Dessine le badge flottant (Avatar PNG du Hub + Pseudo + Icône d'activité).
   */
  function drawPlayerBadge(canvas, name, color, avatarUrl, statusIcon) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(10, 16, 28, 0.84)';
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

  function upsertRemotePlayer(pid, pdata) {
    if (!pdata || pid === state.myId) return;
    const avatarSrc = pdata.avatar || state.hubAvatarsById[pid] || '';
    const statusIcon =
      pdata.mode === 'edit' ? '🎨' : pdata.mode === 'sit' ? '🪑' : pdata.mode === 'telescope' ? '🔭' : '';
    let rp = remotePlayersMap.get(pid);

    if (!rp) {
      const group = new THREE.Group();
      const matBody = new THREE.MeshStandardMaterial({
        color: new THREE.Color(pdata.color || '#f5b942'),
        roughness: 0.65
      });
      const matSkin = new THREE.MeshStandardMaterial({ color: 0xf4cfa8, roughness: 0.72 });
      const matPack = new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.88 });
      const matEye = new THREE.MeshBasicMaterial({ color: 0x111827 });

      const meshRoot = new THREE.Group();
      group.add(meshRoot);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.88, 12), matBody);
      torso.position.y = 0.82;
      torso.castShadow = true;
      meshRoot.add(torso);

      [-0.11, 0.11].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.48, 8), matPack);
        leg.position.set(lx, 0.24, 0);
        leg.castShadow = true;
        meshRoot.add(leg);
      });

      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.22), matPack);
      pack.position.set(0, 0.92, 0.28);
      pack.castShadow = true;
      meshRoot.add(pack);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 14), matSkin);
      head.position.set(0, 1.48, 0);
      head.castShadow = true;
      meshRoot.add(head);

      [-0.08, 0.08].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), matEye);
        eye.position.set(ex, 1.50, -0.21);
        meshRoot.add(eye);
      });

      const badgeCanvas = document.createElement('canvas');
      badgeCanvas.width = 420;
      badgeCanvas.height = 112;
      const badgeTex = new THREE.CanvasTexture(badgeCanvas);
      badgeTex.colorSpace = THREE.SRGBColorSpace;
      badgeCanvas._tex = badgeTex;
      const badgeSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: badgeTex, transparent: true, depthTest: false })
      );
      badgeSprite.scale.set(1.65, 0.44, 1);
      badgeSprite.position.set(0, 2.08, 0);
      group.add(badgeSprite);

      scene.add(group);
      rp = {
        id: pid,
        group,
        meshRoot,
        matBody,
        badgeCanvas,
        badgeTex,
        badgeSprite,
        targetPos: new THREE.Vector3(
          pdata.x ?? 0,
          (pdata.y ?? CHALET_FLOOR_Y + 1.68) - 1.68,
          pdata.z ?? -4.5
        ),
        targetYaw: pdata.yaw ?? 0,
        walkPhase: 0,
        badgeSig: '',
        data: pdata
      };
      group.position.copy(rp.targetPos);
      group.rotation.y = rp.targetYaw;
      remotePlayersMap.set(pid, rp);
    }

    rp.data = pdata;
    rp.targetPos.set(
      typeof pdata.x === 'number' ? pdata.x : rp.targetPos.x,
      (typeof pdata.y === 'number' ? pdata.y : CHALET_FLOOR_Y + 1.68) - (pdata.mode === 'sit' ? 1.32 : 1.68),
      typeof pdata.z === 'number' ? pdata.z : rp.targetPos.z
    );
    if (typeof pdata.yaw === 'number') rp.targetYaw = pdata.yaw;
    rp.matBody.color.set(pdata.color || '#f5b942');

    const sig = `${pdata.name}|${pdata.color}|${avatarSrc.slice(0, 24)}|${statusIcon}`;
    if (sig !== rp.badgeSig) {
      rp.badgeSig = sig;
      drawPlayerBadge(rp.badgeCanvas, pdata.name, pdata.color, avatarSrc, statusIcon);
    }
  }

  function removeRemotePlayer(pid) {
    const rp = remotePlayersMap.get(pid);
    if (!rp) return;
    scene.remove(rp.group);
    rp.badgeTex.dispose();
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

    const { playerPos, playerYaw, currentMode, activeEaselId } = getLocalPlayerState();
    const hash = `${playerPos.x.toFixed(2)}|${playerPos.y.toFixed(2)}|${playerPos.z.toFixed(2)}|${playerYaw.toFixed(2)}|${currentMode}|${activeEaselId || ''}`;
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
        z: Number(playerPos.z.toFixed(2)),
        yaw: Number(playerYaw.toFixed(3)),
        mode: currentMode,
        activeEaselId: currentMode === 'edit' ? activeEaselId : null,
        updatedAt: Date.now()
      });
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
              pushPresence(true);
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
   * Interpolation fluide des amis 3D connectés à chaque frame.
   */
  function update(dt) {
    remotePlayersMap.forEach((rp) => {
      const distMove = rp.group.position.distanceTo(rp.targetPos);
      rp.group.position.lerp(rp.targetPos, Math.min(1, dt * 10));
      let dy = rp.targetYaw - rp.group.rotation.y;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      rp.group.rotation.y += dy * Math.min(1, dt * 10);

      if (distMove > 0.04 && rp.data.mode !== 'sit') {
        rp.walkPhase += dt * 11;
        rp.meshRoot.position.y = Math.abs(Math.sin(rp.walkPhase)) * 0.08;
      } else {
        rp.meshRoot.position.y = lerp(rp.meshRoot.position.y, 0, Math.min(1, dt * 10));
      }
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
      roomCode: state.roomCode
    }),
    getRemotePlayers: () => remotePlayersMap,
    renderFriendsUI,
    pushPresence,
    syncWorld,
    syncHourThrottled,
    // Helpers d'écriture pour easels.js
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
