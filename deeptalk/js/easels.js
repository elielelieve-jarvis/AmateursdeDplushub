/**
 * DeepTalk · Le Refuge — Système de Chevalets 3D Illimités & 100 % Coopératifs
 * Correctif V6.5 inclus : béquille arrière pivotée dans le bon sens (+0.32 rad) avec
 * traverse de renfort et barre basse entre les pieds avant.
 */

import * as THREE from 'three';
import { CHALET_FLOOR_Y, getWalkableHeight } from './terrain.js';
import { addBox } from './textures.js';

export const BOARD_W = 1280;
export const BOARD_H = 820;

/**
 * Échappe les caractères spéciaux HTML pour un affichage sûr dans le DOM.
 */
export function escHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

/**
 * Crée le gestionnaire complet des chevalets 3D, du dessin, des post-its,
 * du carnet de notes, de la modal de confirmation interne et de l'export PDF.
 */
export function createEaselSystem({
  scene,
  camera,
  renderer,
  interactables,
  matBeam,
  getPlayerPose,
  getIdentity,
  getMultiplayer,
  onRequestWalkMode,
  onEnterEditMode,
  onExitEditMode,
  onTeleportToEasel,
  showToast
}) {
  const easelsMap = new Map();
  let activeEaselId = null;
  let localStrokePreview = null;

  const editCamPos = new THREE.Vector3();
  const editLookAt = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const mouseNDC = new THREE.Vector2();

  // État des outils d'édition
  let ebTool = 'pen';
  let ebColor = '#1e293b';
  let ebSize = 6;
  let postItColor = '#FEF08A';
  let isDrawing = false;
  let draggingPostIt = null;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let lastPostItSyncAt = 0;
  let modalEditId = null;
  let modalPosUV = null;
  let modalColor = '#FEF08A';

  // -------------------------------------------------------------------------
  // 1. MODAL DE CONFIRMATION INTERNE (sans jamais utiliser confirm())
  // -------------------------------------------------------------------------
  let confirmCallback = null;
  function openConfirmModal(title, msg, onConfirm) {
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-msg').textContent = msg;
    confirmCallback = onConfirm;
    const m = document.getElementById('confirm-modal');
    m.classList.remove('hidden');
    m.classList.add('flex');
  }

  document.getElementById('confirm-cancel').addEventListener('click', () => {
    confirmCallback = null;
    const m = document.getElementById('confirm-modal');
    m.classList.add('hidden');
    m.classList.remove('flex');
  });

  document.getElementById('confirm-ok').addEventListener('click', () => {
    const cb = confirmCallback;
    confirmCallback = null;
    const m = document.getElementById('confirm-modal');
    m.classList.add('hidden');
    m.classList.remove('flex');
    if (cb) cb();
  });

  // -------------------------------------------------------------------------
  // 2. RENDU 2D DES TRAITS & COMPOSITION DU TABLEAU
  // -------------------------------------------------------------------------
  function renderStrokeToCtx(ctx, stroke) {
    if (!stroke || !Array.isArray(stroke.pts) || stroke.pts.length === 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = (stroke.size || 6) * 4.2;
    } else {
      ctx.strokeStyle = stroke.color || '#1e293b';
      ctx.lineWidth = stroke.size || 6;
    }
    ctx.beginPath();
    ctx.moveTo(stroke.pts[0][0], stroke.pts[0][1]);
    if (stroke.pts.length === 1) {
      ctx.lineTo(stroke.pts[0][0] + 0.2, stroke.pts[0][1] + 0.2);
    } else {
      for (let i = 1; i < stroke.pts.length; i++) {
        ctx.lineTo(stroke.pts[i][0], stroke.pts[i][1]);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  function rebuildEaselInkLayer(easel) {
    easel.dCtx.clearRect(0, 0, BOARD_W, BOARD_H);
    const list = Object.entries(easel.strokes || {})
      .map(([k, v]) => ({ key: k, ...(v || {}) }))
      .sort((a, b) => (a.ts || 0) - (b.ts || 0));
    list.forEach((st) => renderStrokeToCtx(easel.dCtx, st));
    if (localStrokePreview && localStrokePreview.easelId === easel.id) {
      renderStrokeToCtx(easel.dCtx, localStrokePreview);
    }
  }

  function compositeEasel(easel) {
    if (!easel) return;
    const bCtx = easel.bCtx;
    bCtx.fillStyle = '#fcfaf2';
    bCtx.fillRect(0, 0, BOARD_W, BOARD_H);

    // Quadrillage léger
    bCtx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    bCtx.lineWidth = 1;
    for (let gx = 40; gx < BOARD_W; gx += 40) {
      bCtx.beginPath();
      bCtx.moveTo(gx, 80);
      bCtx.lineTo(gx, BOARD_H);
      bCtx.stroke();
    }
    for (let gy = 80; gy < BOARD_H; gy += 40) {
      bCtx.beginPath();
      bCtx.moveTo(0, gy);
      bCtx.lineTo(BOARD_W, gy);
      bCtx.stroke();
    }

    // Bandeau supérieur
    bCtx.fillStyle = '#1e293b';
    bCtx.fillRect(0, 0, BOARD_W, 74);
    bCtx.fillStyle = '#ffffff';
    bCtx.font = 'bold 26px Inter, sans-serif';
    bCtx.fillText(`🏔️  ${(easel.title || 'Tableau Coopératif').slice(0, 44)}`, 32, 46);

    bCtx.fillStyle = '#fbbf24';
    bCtx.font = '600 18px Inter, sans-serif';
    const creatorTxt = `Par ${easel.createdByName || 'Refuge'} · Édition ouverte`;
    const tw = bCtx.measureText(creatorTxt).width;
    bCtx.fillText(creatorTxt, BOARD_W - tw - 32, 44);

    // Couche d'encre
    bCtx.drawImage(easel.drawCanvas, 0, 0);

    // Post-its triés par Z-index
    const piList = Object.values(easel.postIts || {}).sort((a, b) => (a.z || 0) - (b.z || 0));
    piList.forEach((p) => {
      bCtx.save();
      bCtx.translate(p.x + p.w * 0.5, p.y + p.h * 0.5);
      bCtx.rotate(p.rot || 0);
      bCtx.shadowColor = 'rgba(15, 23, 42, 0.24)';
      bCtx.shadowBlur = 16;
      bCtx.shadowOffsetY = 8;
      bCtx.fillStyle = p.color || '#FEF08A';
      bCtx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);

      bCtx.shadowColor = 'transparent';
      bCtx.fillStyle = 'rgba(0,0,0,0.06)';
      bCtx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, 22);

      bCtx.fillStyle = '#1e293b';
      bCtx.font = '600 21px Inter, sans-serif';
      const lines = String(p.text || '').split('\n');
      lines.slice(0, 4).forEach((ln, idx) => {
        bCtx.fillText(ln.slice(0, 26), -p.w * 0.5 + 18, -p.h * 0.5 + 52 + idx * 28);
      });
      bCtx.restore();
    });

    easel.boardTex.needsUpdate = true;
  }

  // -------------------------------------------------------------------------
  // 3. GESTION DES INSTANCES 3D (BÉQUILLE ARRIÈRE CORRIGÉE +0.32 RAD)
  // -------------------------------------------------------------------------
  function upsertEaselInstance(id, data) {
    let easel = easelsMap.get(id);
    if (!easel) {
      const drawCanvas = document.createElement('canvas');
      drawCanvas.width = BOARD_W;
      drawCanvas.height = BOARD_H;
      const dCtx = drawCanvas.getContext('2d');

      const boardCanvas = document.createElement('canvas');
      boardCanvas.width = BOARD_W;
      boardCanvas.height = BOARD_H;
      const bCtx = boardCanvas.getContext('2d');
      const boardTex = new THREE.CanvasTexture(boardCanvas);
      boardTex.colorSpace = THREE.SRGBColorSpace;

      const group = new THREE.Group();

      // Pieds avant en A (inclinés vers le haut central)
      addBox(group, 0.08, 2.35, 0.08, matBeam, -0.62, 1.15, -0.05, true).rotation.z = -0.14;
      addBox(group, 0.08, 2.35, 0.08, matBeam, 0.62, 1.15, -0.05, true).rotation.z = 0.14;
      // Traverse basse entre les pieds avant
      addBox(group, 1.44, 0.07, 0.07, matBeam, 0, 0.44, -0.05, true);

      // Béquille arrière CORRIGÉE : haut collé au dos du cadre (-0.07), pied ancré au sol derrière (-0.77)
      addBox(group, 0.08, 2.22, 0.08, matBeam, 0, 1.06, -0.42, true).rotation.x = 0.32;
      // Entretoise horizontale reliant la béquille arrière au dos du chevalet
      addBox(group, 0.06, 0.06, 0.44, matBeam, 0, 0.94, -0.25, true);

      // Rebords, cadre & surface du tableau
      addBox(group, 2.26, 0.12, 0.18, matBeam, 0, 0.94, 0.08, true);
      addBox(group, 2.22, 1.44, 0.07, matBeam, 0, 1.66, 0.0, true);

      const surfaceMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.55 });
      const eSurface = new THREE.Mesh(new THREE.PlaneGeometry(2.08, 1.32), surfaceMat);
      eSurface.position.set(0, 1.66, 0.042);
      group.add(eSurface);
      scene.add(group);

      easel = {
        id,
        group,
        eSurface,
        surfaceMat,
        drawCanvas,
        dCtx,
        boardCanvas,
        bCtx,
        boardTex,
        targetPos: new THREE.Vector3(
          data.x ?? -4.1,
          data.y ?? CHALET_FLOOR_Y,
          data.z ?? -3.55
        ),
        targetYaw: data.yaw ?? 0.35,
        title: data.title || 'Tableau Coopératif',
        createdBy: data.createdBy || '',
        createdByName: data.createdByName || 'Refuge',
        notes: data.notes || '',
        strokes: data.strokes || {},
        postIts: data.postIts || {},
        strokesSig: ''
      };

      group.position.copy(easel.targetPos);
      group.rotation.y = easel.targetYaw;
      eSurface.userData = {
        interactType: 'easel',
        easelId: id,
        label: `🎨 Éditer « ${easel.title} » [Clic / F]`
      };
      interactables.push(eSurface);
      easelsMap.set(id, easel);
    }

    easel.targetPos.set(
      typeof data.x === 'number' ? data.x : easel.targetPos.x,
      typeof data.y === 'number' ? data.y : easel.targetPos.y,
      typeof data.z === 'number' ? data.z : easel.targetPos.z
    );
    if (typeof data.yaw === 'number') easel.targetYaw = data.yaw;

    easel.title = data.title || 'Tableau Coopératif';
    easel.createdBy = data.createdBy || easel.createdBy;
    easel.createdByName = data.createdByName || easel.createdByName;
    easel.notes = data.notes || '';
    easel.eSurface.userData.label = `🎨 Éditer « ${easel.title} » [Clic / F]`;

    // Préserve le post-it en cours de glisser-déposer localement
    const remotePostIts = data.postIts ? JSON.parse(JSON.stringify(data.postIts)) : {};
    if (draggingPostIt && draggingPostIt.easelId === id && remotePostIts[draggingPostIt.id]) {
      remotePostIts[draggingPostIt.id].x = draggingPostIt.x;
      remotePostIts[draggingPostIt.id].y = draggingPostIt.y;
      remotePostIts[draggingPostIt.id].z = draggingPostIt.z;
    }
    easel.postIts = remotePostIts;

    // Reconstruire l'encre uniquement si les traits ont changé
    const nextStrokes = data.strokes || {};
    const nextSig = Object.keys(nextStrokes).sort().join('|');
    if (nextSig !== easel.strokesSig) {
      easel.strokes = nextStrokes;
      easel.strokesSig = nextSig;
      rebuildEaselInkLayer(easel);
    }
    compositeEasel(easel);

    if (activeEaselId === id) {
      updateActiveEaselHeaderUI();
      const titleEl = document.getElementById('note-title');
      const notesEl = document.getElementById('note-content');
      if (document.activeElement !== titleEl) titleEl.value = easel.title;
      if (document.activeElement !== notesEl) notesEl.value = easel.notes;
    }
  }

  function removeEaselInstance(id, isEditingNow = false) {
    const easel = easelsMap.get(id);
    if (!easel) return;
    const idx = interactables.indexOf(easel.eSurface);
    if (idx !== -1) interactables.splice(idx, 1);
    scene.remove(easel.group);
    easel.boardTex.dispose();
    easel.surfaceMat.dispose();
    easelsMap.delete(id);

    if (activeEaselId === id) {
      activeEaselId = easelsMap.size > 0 ? easelsMap.keys().next().value : null;
      if (isEditingNow) {
        exitEditMode();
        showToast('🗑️ Ce chevalet a été retiré du refuge');
      }
    }
  }

  function getActiveEasel() {
    if (activeEaselId && easelsMap.has(activeEaselId)) return easelsMap.get(activeEaselId);
    const first = easelsMap.values().next().value || null;
    if (first) activeEaselId = first.id;
    return first;
  }

  function seedStarterEasel() {
    const id = 'easel_terrasse';
    const me = getIdentity();
    const starterData = {
      id,
      title: 'Tableau de la Terrasse',
      x: -4.1,
      y: CHALET_FLOOR_Y,
      z: -3.55,
      yaw: 0.35,
      createdBy: me.myId,
      createdByName: 'Le Refuge',
      notes:
        "Bienvenue dans DeepTalk !\nTout le monde peut dessiner ici, déplacer les post-its ou créer d'autres chevalets (T).",
      postIts: {
        pi_welcome_1: {
          id: 'pi_welcome_1',
          x: 75,
          y: 150,
          w: 280,
          h: 165,
          color: '#FEF08A',
          text: 'Sortie D+ dimanche :\nDépart 7h30 au col\n+1 450m D+',
          rot: -0.03,
          z: 1
        },
        pi_welcome_2: {
          id: 'pi_welcome_2',
          x: 890,
          y: 185,
          w: 280,
          h: 165,
          color: '#BAE6FD',
          text: 'Coop illimité :\nTouche T = Nouveau chevalet\nTouche E = Audio & Multi',
          rot: 0.025,
          z: 2
        }
      },
      createdAt: Date.now()
    };

    const mp = getMultiplayer();
    if (mp && mp.isOnline()) {
      mp.writeEasel(id, starterData);
    } else {
      upsertEaselInstance(id, starterData);
      renderInventoryEaselsList();
    }
  }

  // -------------------------------------------------------------------------
  // 4. CRÉATION, DÉPLACEMENT, SUPPRESSION & LISTE D'INVENTAIRE
  // -------------------------------------------------------------------------
  function createNewEaselInFront(autoEdit = false) {
    onRequestWalkMode();
    const { playerPos, playerYaw } = getPlayerPose();
    const me = getIdentity();

    const fx = playerPos.x - Math.sin(playerYaw) * 3.1;
    const fz = playerPos.z - Math.cos(playerYaw) * 3.1;
    const fy = getWalkableHeight(fx, fz);
    const id = 'easel_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    const num = easelsMap.size + 1;

    const newEaselData = {
      id,
      title: `Tableau #${num}`,
      x: Number(fx.toFixed(2)),
      y: Number(fy.toFixed(2)),
      z: Number(fz.toFixed(2)),
      yaw: Number(playerYaw.toFixed(3)),
      createdBy: me.myId,
      createdByName: me.myPseudo,
      notes: '',
      createdAt: Date.now()
    };

    upsertEaselInstance(id, newEaselData);
    activeEaselId = id;
    getMultiplayer()?.writeEasel(id, newEaselData);
    renderInventoryEaselsList();
    showToast(`➕ Nouveau chevalet « Tableau #${num} » créé · Tout le monde peut le modifier !`);
    if (autoEdit) enterEditMode(id);
  }

  function moveEaselInFront(id) {
    const ea = easelsMap.get(id);
    if (!ea) return;
    onRequestWalkMode();
    const { playerPos, playerYaw } = getPlayerPose();
    const fx = Number((playerPos.x - Math.sin(playerYaw) * 3.1).toFixed(2));
    const fz = Number((playerPos.z - Math.cos(playerYaw) * 3.1).toFixed(2));
    const fy = Number(getWalkableHeight(fx, fz).toFixed(2));
    const nyaw = Number(playerYaw.toFixed(3));
    ea.targetPos.set(fx, fy, fz);
    ea.targetYaw = nyaw;
    getMultiplayer()?.updateEasel(id, { x: fx, y: fy, z: fz, yaw: nyaw });
    showToast(`🚚 « ${ea.title} » déplacé devant vous`);
  }

  function requestDeleteEasel(id) {
    const ea = easelsMap.get(id);
    if (!ea) return;
    openConfirmModal(
      'Supprimer ce chevalet ?',
      `« ${ea.title} » (créé par ${ea.createdByName}) sera retiré du refuge 3D pour tous les joueurs du salon.`,
      () => {
        removeEaselInstance(id, true);
        getMultiplayer()?.deleteEasel(id);
        renderInventoryEaselsList();
        showToast('🗑️ Chevalet supprimé pour tout le salon');
      }
    );
  }

  function renderInventoryEaselsList() {
    const listEl = document.getElementById('inv-easels-list');
    const countEl = document.getElementById('inv-easels-count');
    if (!listEl || !countEl) return;

    const { playerPos } = getPlayerPose();
    const list = Array.from(easelsMap.values());
    countEl.textContent = String(list.length);

    if (list.length === 0) {
      listEl.innerHTML = `<div class="text-xs text-white/55 text-center py-4">Aucun chevalet dans le refuge. Cliquez sur « ➕ Créer un nouveau Chevalet 3D » ou appuyez sur T !</div>`;
      return;
    }

    listEl.innerHTML = list
      .map((ea) => {
        const piCount = Object.keys(ea.postIts || {}).length;
        const stCount = Object.keys(ea.strokes || {}).length;
        const dist = Math.round(ea.targetPos.distanceTo(playerPos));
        const isCurrent = ea.id === activeEaselId;
        return `
          <div class="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border ${
            isCurrent ? 'bg-amber-400/10 border-amber-400/35' : 'bg-white/[0.03] border-white/10'
          }">
            <div class="min-w-0">
              <div class="text-xs font-semibold text-white truncate">🎨 ${escHtml(ea.title)}</div>
              <div class="text-[11px] text-white/60">Par ${escHtml(ea.createdByName)} · ${piCount} post-it(s) · ${stCount} trait(s) · à ${dist} m</div>
            </div>
            <div class="flex items-center gap-1.5">
              <button data-ea-act="edit" data-ea-id="${escHtml(ea.id)}" class="ea-act-btn hud-btn px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-semibold text-[11px]">✏️ Éditer</button>
              <button data-ea-act="goto" data-ea-id="${escHtml(ea.id)}" class="ea-act-btn hud-btn px-2 py-1 rounded-lg bg-white/10 text-[11px]" title="Se téléporter devant">📍 Voir</button>
              <button data-ea-act="bring" data-ea-id="${escHtml(ea.id)}" class="ea-act-btn hud-btn px-2 py-1 rounded-lg bg-white/10 text-[11px]" title="Amener devant moi">🚚 Ici</button>
              <button data-ea-act="del" data-ea-id="${escHtml(ea.id)}" class="ea-act-btn hud-btn px-2 py-1 rounded-lg bg-red-500/20 text-red-200 text-[11px]" title="Supprimer ce chevalet">🗑️</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function updateActiveEaselHeaderUI() {
    const ea = getActiveEasel();
    if (!ea) return;
    document.getElementById('eb-active-title').textContent = `🎨 ${ea.title}`;
    document.getElementById('eb-active-meta').textContent = `Créé par ${ea.createdByName} · Coop ouvert`;

    const editors = [];
    const mp = getMultiplayer();
    if (mp) {
      mp.getRemotePlayers().forEach((rp) => {
        if (rp.data.activeEaselId === ea.id) editors.push(rp.data.name);
      });
    }
    const edEl = document.getElementById('eb-active-editors');
    if (editors.length > 0) {
      edEl.textContent = `✏️ Avec ${editors.join(', ')}`;
      edEl.classList.remove('hidden');
    } else {
      edEl.classList.add('hidden');
    }
  }

  // -------------------------------------------------------------------------
  // 5. MODE ÉDITION EN DIRECT (DESSIN, GOMME, POST-ITS & EXPORT PDF)
  // -------------------------------------------------------------------------
  function enterEditMode(easelId = null) {
    const ea = easelId ? easelsMap.get(easelId) : getActiveEasel();
    if (!ea) {
      createNewEaselInFront(true);
      return;
    }
    activeEaselId = ea.id;

    const fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), ea.targetYaw);
    editLookAt.set(ea.targetPos.x, ea.targetPos.y + 1.64, ea.targetPos.z);
    editCamPos.copy(editLookAt).addScaledVector(fwd, 2.38);

    document.getElementById('note-title').value = ea.title || '';
    document.getElementById('note-content').value = ea.notes || '';
    updateActiveEaselHeaderUI();
    document.getElementById('easel-toolbar').classList.remove('hidden');
    renderer.domElement.style.cursor = 'crosshair';
    onEnterEditMode(ea.id);
  }

  function exitEditMode() {
    isDrawing = false;
    localStrokePreview = null;
    draggingPostIt = null;
    document.getElementById('easel-toolbar').classList.add('hidden');
    document.getElementById('notes-drawer').classList.add('hidden');
    document.getElementById('postit-modal').classList.add('hidden');
    renderer.domElement.style.cursor = 'default';
    onExitEditMode();
  }

  function getBoardUV(cx, cy) {
    const ea = getActiveEasel();
    if (!ea) return null;
    mouseNDC.x = (cx / window.innerWidth) * 2 - 1;
    mouseNDC.y = -(cy / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouseNDC, camera);
    const hits = raycaster.intersectObject(ea.eSurface, false);
    return hits.length > 0 && hits[0].uv
      ? { x: hits[0].uv.x * BOARD_W, y: (1 - hits[0].uv.y) * BOARD_H }
      : null;
  }

  function hitTestPostIt(ea, u, v) {
    const piList = Object.values(ea.postIts || {}).sort((a, b) => (a.z || 0) - (b.z || 0));
    for (let i = piList.length - 1; i >= 0; i--) {
      const p = piList[i];
      if (u >= p.x && u <= p.x + p.w && v >= p.y && v <= p.y + p.h) return p;
    }
    return null;
  }

  function flushLocalStroke(keepContinuingFrom = null) {
    if (!localStrokePreview || localStrokePreview.pts.length === 0) {
      localStrokePreview = null;
      return;
    }
    const ea = easelsMap.get(localStrokePreview.easelId);
    const payload = {
      tool: localStrokePreview.tool,
      color: localStrokePreview.color,
      size: localStrokePreview.size,
      pts: localStrokePreview.pts,
      by: getIdentity().myId,
      ts: Date.now()
    };
    if (ea) {
      const key =
        getMultiplayer()?.pushStroke(ea.id, payload) ||
        'st_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
      ea.strokes[key] = payload;
      ea.strokesSig = Object.keys(ea.strokes).sort().join('|');
    }
    if (keepContinuingFrom) {
      localStrokePreview = { ...localStrokePreview, pts: [keepContinuingFrom] };
    } else {
      localStrokePreview = null;
    }
  }

  function openPostItModal(cx, cy, existingPi = null, uv = null) {
    const m = document.getElementById('postit-modal');
    modalEditId = existingPi ? existingPi.id : null;
    modalPosUV = uv;
    modalColor = existingPi ? existingPi.color : postItColor;

    document.getElementById('postit-modal-title').textContent = existingPi
      ? 'Modifier le Post-it'
      : 'Nouveau Post-it';
    document.getElementById('postit-delete-btn').classList.toggle('hidden', !existingPi);
    document.getElementById('postit-input').value = existingPi ? existingPi.text : '';
    document
      .querySelectorAll('.pm-color')
      .forEach((b) => b.classList.toggle('ring-2', b.dataset.mcolor === modalColor));

    m.style.left = `${Math.min(window.innerWidth - 300, Math.max(12, cx - 100))}px`;
    m.style.top = `${Math.min(window.innerHeight - 210, Math.max(12, cy - 80))}px`;
    m.classList.remove('hidden');
    setTimeout(() => document.getElementById('postit-input').focus(), 20);
  }

  function handlePointerDown(e) {
    const ea = getActiveEasel();
    const uv = getBoardUV(e.clientX, e.clientY);
    if (!ea || !uv) return;

    const hitPi = hitTestPostIt(ea, uv.x, uv.y);
    if (hitPi && (ebTool === 'move' || ebTool === 'postit')) {
      draggingPostIt = { ...hitPi, easelId: ea.id };
      dragOffsetX = uv.x - hitPi.x;
      dragOffsetY = uv.y - hitPi.y;
      hitPi.z = Date.now();
      draggingPostIt.z = hitPi.z;
      compositeEasel(ea);
      return;
    }
    if (ebTool === 'postit') {
      openPostItModal(e.clientX, e.clientY, null, uv);
      return;
    }
    if (ebTool === 'move') return;

    isDrawing = true;
    localStrokePreview = {
      easelId: ea.id,
      tool: ebTool,
      color: ebColor,
      size: ebSize,
      pts: [[Math.round(uv.x), Math.round(uv.y)]]
    };
    renderStrokeToCtx(ea.dCtx, localStrokePreview);
    compositeEasel(ea);
  }

  function handlePointerMove(e) {
    const ea = getActiveEasel();
    const uv = getBoardUV(e.clientX, e.clientY);
    if (draggingPostIt && ea && uv) {
      const nx = Math.round(Math.max(20, Math.min(BOARD_W - draggingPostIt.w - 20, uv.x - dragOffsetX)));
      const ny = Math.round(Math.max(95, Math.min(BOARD_H - draggingPostIt.h - 20, uv.y - dragOffsetY)));
      draggingPostIt.x = nx;
      draggingPostIt.y = ny;
      if (ea.postIts[draggingPostIt.id]) {
        ea.postIts[draggingPostIt.id].x = nx;
        ea.postIts[draggingPostIt.id].y = ny;
        ea.postIts[draggingPostIt.id].z = draggingPostIt.z;
      }
      compositeEasel(ea);

      const now = performance.now();
      if (now - lastPostItSyncAt > 85) {
        lastPostItSyncAt = now;
        getMultiplayer()?.updatePostIt(ea.id, draggingPostIt.id, {
          x: nx,
          y: ny,
          z: draggingPostIt.z
        });
      }
      return;
    }
    if (isDrawing && localStrokePreview && ea && uv) {
      const px = Math.round(uv.x);
      const py = Math.round(uv.y);
      const lastPt = localStrokePreview.pts[localStrokePreview.pts.length - 1];
      if (Math.hypot(px - lastPt[0], py - lastPt[1]) >= 4) {
        localStrokePreview.pts.push([px, py]);
        renderStrokeToCtx(ea.dCtx, { ...localStrokePreview, pts: [lastPt, [px, py]] });
        compositeEasel(ea);
        if (localStrokePreview.pts.length >= 45) flushLocalStroke([px, py]);
      }
    }
  }

  function handlePointerUp() {
    if (isDrawing) {
      isDrawing = false;
      flushLocalStroke(null);
    }
    if (draggingPostIt) {
      getMultiplayer()?.updatePostIt(draggingPostIt.easelId, draggingPostIt.id, {
        x: draggingPostIt.x,
        y: draggingPostIt.y,
        z: draggingPostIt.z
      });
      draggingPostIt = null;
    }
  }

  function handleDblClick(e) {
    const ea = getActiveEasel();
    const uv = getBoardUV(e.clientX, e.clientY);
    if (!ea || !uv) return;
    const hitPi = hitTestPostIt(ea, uv.x, uv.y);
    if (hitPi) openPostItModal(e.clientX, e.clientY, hitPi, uv);
  }

  function exportPDF() {
    const ea = getActiveEasel();
    if (!ea) {
      showToast('Aucun chevalet à exporter');
      return;
    }
    try {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const title = ea.title || 'DeepTalk — Le Refuge';
      const notes = (ea.notes || '').trim();
      const roomCode = getIdentity().roomCode;

      doc.setFillColor(18, 30, 44);
      doc.rect(0, 0, 297, 22, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text(title, 14, 13);
      doc.setTextColor(245, 185, 66);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.text(`DeepTalk (${roomCode})   |   ${new Date().toLocaleDateString('fr-FR')}`, 283, 13, {
        align: 'right'
      });

      const imgW = notes ? 198 : 265;
      const imgH = imgW * (BOARD_H / BOARD_W);
      doc.addImage(ea.boardCanvas.toDataURL('image/png'), 'PNG', 14, 28, imgW, imgH);
      if (notes) {
        doc.setTextColor(30, 41, 59);
        doc.setFontSize(10);
        doc.text(doc.splitTextToSize(notes, 65), 220, 36);
      }
      doc.save(`deeptalk_${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.pdf`);
      showToast('📄 PDF exporté !');
    } catch {
      showToast('Erreur export PDF');
    }
  }

  // -------------------------------------------------------------------------
  // 6. BRANCHEMENTS UI DE LA BARRE D'OUTILS, DU CARNET & DES POST-ITS
  // -------------------------------------------------------------------------
  document.getElementById('inv-easels-list').addEventListener('click', (e) => {
    const btn = e.target.closest('.ea-act-btn');
    if (!btn) return;
    const id = btn.dataset.eaId;
    const act = btn.dataset.eaAct;
    const ea = easelsMap.get(id);
    if (act === 'edit') enterEditMode(id);
    else if (act === 'goto' && ea) onTeleportToEasel(ea);
    else if (act === 'bring') moveEaselInFront(id);
    else if (act === 'del') requestDeleteEasel(id);
  });

  document.getElementById('inv-deploy-easel').addEventListener('click', () => createNewEaselInFront(false));
  document.getElementById('inv-export-pdf').addEventListener('click', exportPDF);
  document.getElementById('eb-new-easel').addEventListener('click', () => createNewEaselInFront(true));
  document.getElementById('eb-delete-easel').addEventListener('click', () => {
    const ea = getActiveEasel();
    if (ea) requestDeleteEasel(ea.id);
  });

  let noteSyncTimer = null;
  function scheduleNoteTitleSync() {
    const ea = getActiveEasel();
    if (!ea) return;
    ea.title = document.getElementById('note-title').value.trim() || 'Tableau Coopératif';
    ea.notes = document.getElementById('note-content').value;
    compositeEasel(ea);
    updateActiveEaselHeaderUI();
    clearTimeout(noteSyncTimer);
    noteSyncTimer = setTimeout(() => {
      getMultiplayer()?.updateEasel(ea.id, { title: ea.title, notes: ea.notes });
    }, 320);
  }
  document.getElementById('note-title').addEventListener('input', scheduleNoteTitleSync);
  document.getElementById('note-content').addEventListener('input', scheduleNoteTitleSync);

  document.querySelectorAll('.eb-tool').forEach((b) =>
    b.addEventListener('click', () => {
      ebTool = b.dataset.tool;
      document.querySelectorAll('.eb-tool').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      const isPi = ebTool === 'postit';
      document.getElementById('pen-colors-group').classList.toggle('hidden', isPi);
      document.getElementById('postit-colors-group').classList.toggle('hidden', !isPi);
      document.getElementById('postit-colors-group').classList.toggle('flex', isPi);
    })
  );

  document.querySelectorAll('.eb-color').forEach((b) =>
    b.addEventListener('click', () => {
      ebColor = b.dataset.color;
      document.querySelectorAll('.eb-color').forEach((x) => x.classList.remove('ring-2', 'ring-amber-400'));
      b.classList.add('ring-2', 'ring-amber-400');
    })
  );

  document.querySelectorAll('.pi-color').forEach((b) =>
    b.addEventListener('click', () => {
      postItColor = b.dataset.pcolor;
      document.querySelectorAll('.pi-color').forEach((x) => x.classList.remove('ring-2', 'ring-amber-400'));
      b.classList.add('ring-2', 'ring-amber-400');
    })
  );

  document.getElementById('eb-size').addEventListener('input', (e) => {
    ebSize = parseInt(e.target.value, 10);
  });

  document.getElementById('eb-undo').addEventListener('click', () => {
    const ea = getActiveEasel();
    if (!ea) return;
    const entries = Object.entries(ea.strokes || {}).sort((a, b) => (a[1]?.ts || 0) - (b[1]?.ts || 0));
    if (entries.length === 0) return;
    const lastKey = entries[entries.length - 1][0];
    delete ea.strokes[lastKey];
    ea.strokesSig = Object.keys(ea.strokes).sort().join('|');
    rebuildEaselInkLayer(ea);
    compositeEasel(ea);
    getMultiplayer()?.removeStroke(ea.id, lastKey);
  });

  document.getElementById('eb-clear').addEventListener('click', () => {
    const ea = getActiveEasel();
    if (!ea) return;
    openConfirmModal(
      'Effacer le contenu du tableau ?',
      `Tous les traits et post-its de « ${ea.title} » seront effacés pour tout le monde.`,
      () => {
        ea.strokes = {};
        ea.strokesSig = '';
        ea.postIts = {};
        rebuildEaselInkLayer(ea);
        compositeEasel(ea);
        getMultiplayer()?.updateEasel(ea.id, { strokes: null, postIts: null });
        showToast('🧹 Tableau effacé');
      }
    );
  });

  document.getElementById('eb-notes-toggle').addEventListener('click', () => {
    const d = document.getElementById('notes-drawer');
    d.classList.toggle('hidden');
    d.classList.toggle('flex');
  });
  document.getElementById('btn-close-notes').addEventListener('click', () => {
    const d = document.getElementById('notes-drawer');
    d.classList.add('hidden');
    d.classList.remove('flex');
  });
  document.getElementById('eb-pdf').addEventListener('click', exportPDF);
  document.getElementById('eb-done').addEventListener('click', exitEditMode);

  document.querySelectorAll('.pm-color').forEach((b) =>
    b.addEventListener('click', () => {
      modalColor = b.dataset.mcolor;
      document.querySelectorAll('.pm-color').forEach((x) => x.classList.remove('ring-2', 'ring-white'));
      b.classList.add('ring-2', 'ring-white');
    })
  );
  document.getElementById('postit-cancel-btn').addEventListener('click', () => {
    document.getElementById('postit-modal').classList.add('hidden');
  });
  document.getElementById('postit-delete-btn').addEventListener('click', () => {
    const ea = getActiveEasel();
    if (ea && modalEditId !== null) {
      delete ea.postIts[modalEditId];
      compositeEasel(ea);
      getMultiplayer()?.removePostIt(ea.id, modalEditId);
    }
    document.getElementById('postit-modal').classList.add('hidden');
  });
  document.getElementById('postit-save-btn').addEventListener('click', () => {
    const ea = getActiveEasel();
    const txt = document.getElementById('postit-input').value.trim();
    document.getElementById('postit-modal').classList.add('hidden');
    if (!ea || !txt) return;

    if (modalEditId !== null && ea.postIts[modalEditId]) {
      const pi = ea.postIts[modalEditId];
      pi.text = txt;
      pi.color = modalColor;
      pi.z = Date.now();
      getMultiplayer()?.setPostIt(ea.id, pi.id, pi);
    } else if (modalPosUV) {
      const pid = 'pi_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
      const pi = {
        id: pid,
        x: Math.round(Math.max(30, Math.min(BOARD_W - 310, modalPosUV.x - 140))),
        y: Math.round(Math.max(100, Math.min(BOARD_H - 190, modalPosUV.y - 80))),
        w: 280,
        h: 165,
        color: modalColor,
        text: txt,
        rot: Number(((Math.random() - 0.5) * 0.05).toFixed(3)),
        z: Date.now()
      };
      ea.postIts[pid] = pi;
      getMultiplayer()?.setPostIt(ea.id, pid, pi);
    }
    compositeEasel(ea);
  });

  /**
   * Interpolation douce de tous les chevalets 3D à chaque frame.
   */
  function update(dt) {
    easelsMap.forEach((ea) => {
      ea.group.position.lerp(ea.targetPos, Math.min(1, dt * 7));
      let dYaw = ea.targetYaw - ea.group.rotation.y;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      ea.group.rotation.y += dYaw * Math.min(1, dt * 7);
    });
  }

  return {
    easelsMap,
    getActiveEaselId: () => activeEaselId,
    getEditCameraTargets: () => ({ editCamPos, editLookAt }),
    upsertEaselInstance,
    removeEaselInstance,
    seedStarterEasel,
    createNewEaselInFront,
    enterEditMode,
    exitEditMode,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleDblClick,
    renderInventoryEaselsList,
    updateActiveEaselHeaderUI,
    update
  };
}
