/**
 * DeepTalk · Le Refuge — Système de Chevalets 3D Coopératifs V8
 *
 * Nouveautés V8 :
 *  - Post-its 100 % fiables : repositionnement sans rebond réseau (verrou anti-écho Firebase),
 *    création illimitée, 3 tailles (Petit / Moyen / Grand), 6 couleurs, et icône ✎ cliquable/tactile.
 *  - Nouveaux outils vectoriels : Flèches (➡️), Rectangles (⬜), Cercles/Ellipses (⭕),
 *    Lignes droites (📏) avec aperçu temps réel, et Texte libre (🔤) directement sur le tableau.
 *  - 4 Formats de tableau au choix (Classique 4:3, Allongé Panorama, Très Grand Mur, Portrait Affiche)
 *    avec reconstruction 3D dynamique du châssis en bois et export PDF adapté.
 *  - Zoom & Déplacement (Pan) fluides : molette souris, boutons +/-/100%, clic-droit pour glisser,
 *    et pincement 2 doigts (pinch-to-zoom + pan) sur téléphone !
 *  - Curseurs colorés des amis affichés en direct sur le tableau pendant l'édition simultanée.
 */

import * as THREE from 'three';
import { CHALET_FLOOR_Y, getWalkableHeight } from './terrain.js';
import { addBox } from './textures.js';

export const EASEL_FORMATS = {
  classic: {
    label: 'Classique (4:3)',
    bw: 1280,
    bh: 820,
    w3d: 2.12,
    h3d: 1.36,
    centerY: 1.66,
    camDist: 2.38,
    wideFrame: false,
    pdfOrient: 'landscape'
  },
  wide: {
    label: 'Allongé (Panorama)',
    bw: 1920,
    bh: 780,
    w3d: 3.32,
    h3d: 1.36,
    centerY: 1.68,
    camDist: 3.15,
    wideFrame: true,
    pdfOrient: 'landscape'
  },
  giant: {
    label: 'Très Grand (Mur)',
    bw: 1920,
    bh: 1120,
    w3d: 3.85,
    h3d: 2.25,
    centerY: 2.04,
    camDist: 3.85,
    wideFrame: true,
    pdfOrient: 'landscape'
  },
  portrait: {
    label: 'Portrait (Affiche)',
    bw: 960,
    bh: 1360,
    w3d: 1.48,
    h3d: 2.08,
    centerY: 1.94,
    camDist: 2.95,
    wideFrame: false,
    pdfOrient: 'portrait'
  }
};

const POSTIT_SIZES = {
  sm: { w: 220, h: 132, font: 19, maxLines: 3 },
  md: { w: 290, h: 175, font: 22, maxLines: 4 },
  lg: { w: 380, h: 235, font: 25, maxLines: 6 }
};

export function escHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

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
  let remoteCursorsByEasel = {};
  let localMyIdForCursors = '';

  // Verrou anti-écho Firebase pour empêcher un post-it fraîchement posé de revenir en arrière
  const recentlyMovedPostIts = new Map(); // `${easelId}:${piId}` -> { x, y, z, until }

  // Caméra d'édition avec Zoom & Pan
  const editCamPos = new THREE.Vector3();
  const editLookAt = new THREE.Vector3();
  let editZoom = 1.0;
  let editPanX = 0; // mètres le long de l'axe horizontal local du tableau
  let editPanY = 0; // mètres le long de l'axe vertical du tableau

  const raycaster = new THREE.Raycaster();
  const mouseNDC = new THREE.Vector2();

  // État des outils d'édition
  let ebTool = 'pen'; // 'pen' | 'arrow' | 'rect' | 'circle' | 'line' | 'text' | 'postit' | 'move' | 'eraser'
  let ebColor = '#1e293b';
  let ebSize = 6;
  let postItColor = '#FEF08A';
  let isDrawing = false;

  // Glisser-déposer de post-it
  let draggingPostIt = null;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let lastPostItSyncAt = 0;

  // Panoramique souris (clic droit/milieu) et multi-touch (pinch-to-zoom + pan 2 doigts)
  let isPanningMouse = false;
  let panLastX = 0;
  let panLastY = 0;
  const activePointers = new Map(); // pointerId -> { x, y }
  let pinchState = null;

  // Modal Post-it / Texte libre
  let modalKind = 'postit'; // 'postit' | 'text'
  let modalEditId = null;
  let modalPosUV = null;
  let modalColor = '#FEF08A';
  let modalSizeKey = 'md';

  // -------------------------------------------------------------------------
  // 1. MODAL DE CONFIRMATION INTERNE (sans confirm())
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
  // 2. RENDU 2D DES TRAITS, FORMES, FLÈCHES, TEXTE, POST-ITS & CURSEURS
  // -------------------------------------------------------------------------
  function wrapTextLines(ctx, text, maxW) {
    const paragraphs = String(text || '').split('\n');
    const out = [];
    paragraphs.forEach((para) => {
      const words = para.split(' ');
      let line = '';
      words.forEach((w) => {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > maxW && line) {
          out.push(line);
          line = w;
        } else {
          line = test;
        }
      });
      out.push(line);
    });
    return out;
  }

  function renderStrokeToCtx(ctx, st) {
    if (!st) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const lw = st.size || 6;

    if (st.tool === 'eraser') {
      if (!Array.isArray(st.pts) || st.pts.length === 0) {
        ctx.restore();
        return;
      }
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = lw * 4.4;
      ctx.beginPath();
      ctx.moveTo(st.pts[0][0], st.pts[0][1]);
      if (st.pts.length === 1) ctx.lineTo(st.pts[0][0] + 0.2, st.pts[0][1] + 0.2);
      else for (let i = 1; i < st.pts.length; i++) ctx.lineTo(st.pts[i][0], st.pts[i][1]);
      ctx.stroke();
    } else if (st.tool === 'line' || st.tool === 'arrow') {
      const { x0, y0, x1, y1 } = st;
      if (typeof x0 !== 'number' || typeof x1 !== 'number') {
        ctx.restore();
        return;
      }
      ctx.strokeStyle = st.color || '#1e293b';
      ctx.fillStyle = st.color || '#1e293b';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      if (st.tool === 'arrow') {
        const ang = Math.atan2(y1 - y0, x1 - x0);
        const headLen = Math.max(18, lw * 3.4);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 - headLen * Math.cos(ang - 0.45), y1 - headLen * Math.sin(ang - 0.45));
        ctx.lineTo(x1 - headLen * Math.cos(ang + 0.45), y1 - headLen * Math.sin(ang + 0.45));
        ctx.closePath();
        ctx.fill();
      }
    } else if (st.tool === 'rect') {
      const { x0, y0, x1, y1 } = st;
      if (typeof x0 !== 'number' || typeof x1 !== 'number') {
        ctx.restore();
        return;
      }
      ctx.strokeStyle = st.color || '#1e293b';
      ctx.lineWidth = lw;
      const rx = Math.min(x0, x1);
      const ry = Math.min(y0, y1);
      const rw = Math.abs(x1 - x0);
      const rh = Math.abs(y1 - y0);
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, rh, 10);
      ctx.stroke();
    } else if (st.tool === 'circle') {
      const { x0, y0, x1, y1 } = st;
      if (typeof x0 !== 'number' || typeof x1 !== 'number') {
        ctx.restore();
        return;
      }
      ctx.strokeStyle = st.color || '#1e293b';
      ctx.lineWidth = lw;
      const cx = (x0 + x1) * 0.5;
      const cy = (y0 + y1) * 0.5;
      const rx = Math.max(2, Math.abs(x1 - x0) * 0.5);
      const ry = Math.max(2, Math.abs(y1 - y0) * 0.5);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (st.tool === 'text') {
      if (typeof st.x !== 'number' || !st.text) {
        ctx.restore();
        return;
      }
      const fs = Math.max(20, Math.min(54, 18 + lw * 1.4));
      ctx.fillStyle = st.color || '#1e293b';
      ctx.font = `700 ${fs}px Inter, sans-serif`;
      const lines = String(st.text).split('\n');
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, st.x, st.y + idx * (fs * 1.22));
      });
    } else {
      // Stylo libre par défaut
      if (!Array.isArray(st.pts) || st.pts.length === 0) {
        ctx.restore();
        return;
      }
      ctx.strokeStyle = st.color || '#1e293b';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(st.pts[0][0], st.pts[0][1]);
      if (st.pts.length === 1) ctx.lineTo(st.pts[0][0] + 0.2, st.pts[0][1] + 0.2);
      else for (let i = 1; i < st.pts.length; i++) ctx.lineTo(st.pts[i][0], st.pts[i][1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  function rebuildEaselInkLayer(easel) {
    easel.dCtx.clearRect(0, 0, easel.bw, easel.bh);
    const list = Object.entries(easel.strokes || {})
      .map(([k, v]) => ({ key: k, ...(v || {}) }))
      .sort((a, b) => (a.ts || 0) - (b.ts || 0));
    list.forEach((st) => renderStrokeToCtx(easel.dCtx, st));
  }

  function compositeEasel(easel) {
    if (!easel) return;
    const { bCtx, bw, bh } = easel;

    bCtx.fillStyle = '#fcfaf2';
    bCtx.fillRect(0, 0, bw, bh);

    // Quadrillage doux
    bCtx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    bCtx.lineWidth = 1;
    for (let gx = 40; gx < bw; gx += 40) {
      bCtx.beginPath();
      bCtx.moveTo(gx, 76);
      bCtx.lineTo(gx, bh);
      bCtx.stroke();
    }
    for (let gy = 76; gy < bh; gy += 40) {
      bCtx.beginPath();
      bCtx.moveTo(0, gy);
      bCtx.lineTo(bw, gy);
      bCtx.stroke();
    }

    // Bandeau d'en-tête
    bCtx.fillStyle = '#1e293b';
    bCtx.fillRect(0, 0, bw, 74);
    bCtx.fillStyle = '#ffffff';
    bCtx.font = 'bold 26px Inter, sans-serif';
    bCtx.fillText(`🏔️  ${(easel.title || 'Tableau Coopératif').slice(0, 48)}`, 30, 46);

    bCtx.fillStyle = '#fbbf24';
    bCtx.font = '600 18px Inter, sans-serif';
    const creatorTxt = `Par ${easel.createdByName || 'Refuge'} · ${EASEL_FORMATS[easel.format]?.label || ''}`;
    const tw = bCtx.measureText(creatorTxt).width;
    if (bw - tw - 30 > 380) {
      bCtx.fillText(creatorTxt, bw - tw - 30, 44);
    }

    // Couche d'encre persistée + aperçu du trait/forme en cours localement
    bCtx.drawImage(easel.drawCanvas, 0, 0);
    if (localStrokePreview && localStrokePreview.easelId === easel.id) {
      renderStrokeToCtx(bCtx, localStrokePreview);
    }

    // Post-its triés par ordre Z
    const piList = Object.values(easel.postIts || {}).sort((a, b) => (a.z || 0) - (b.z || 0));
    piList.forEach((p) => {
      const pw = p.w || 290;
      const ph = p.h || 175;
      const isDragged = draggingPostIt && draggingPostIt.easelId === easel.id && draggingPostIt.id === p.id;

      bCtx.save();
      bCtx.translate(p.x + pw * 0.5, p.y + ph * 0.5);
      bCtx.rotate(isDragged ? 0 : p.rot || 0);

      bCtx.shadowColor = isDragged ? 'rgba(245, 158, 11, 0.45)' : 'rgba(15, 23, 42, 0.24)';
      bCtx.shadowBlur = isDragged ? 26 : 16;
      bCtx.shadowOffsetY = isDragged ? 12 : 8;
      bCtx.fillStyle = p.color || '#FEF08A';
      bCtx.fillRect(-pw * 0.5, -ph * 0.5, pw, ph);

      bCtx.shadowColor = 'transparent';
      // Bandeau supérieur du post-it (poignée de déplacement)
      bCtx.fillStyle = 'rgba(0, 0, 0, 0.075)';
      bCtx.fillRect(-pw * 0.5, -ph * 0.5, pw, 30);

      if (isDragged) {
        bCtx.strokeStyle = '#f59e0b';
        bCtx.lineWidth = 4;
        bCtx.strokeRect(-pw * 0.5, -ph * 0.5, pw, ph);
      }

      // Bouton ✎ d'édition dans le coin haut-droit (pratique PC & tactile mobile !)
      bCtx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      bCtx.beginPath();
      bCtx.roundRect(pw * 0.5 - 34, -ph * 0.5 + 3, 30, 24, 6);
      bCtx.fill();
      bCtx.fillStyle = '#1e293b';
      bCtx.font = 'bold 15px Inter, sans-serif';
      bCtx.textAlign = 'center';
      bCtx.fillText('✎', pw * 0.5 - 19, -ph * 0.5 + 20);
      bCtx.textAlign = 'left';

      // Texte avec retour à la ligne automatique
      const sz = POSTIT_SIZES[p.sizeKey] || POSTIT_SIZES.md;
      bCtx.fillStyle = '#1e293b';
      bCtx.font = `600 ${sz.font}px Inter, sans-serif`;
      const wrapped = wrapTextLines(bCtx, p.text || '', pw - 34);
      const lh = Math.round(sz.font * 1.28);
      wrapped.slice(0, sz.maxLines).forEach((ln, idx) => {
        bCtx.fillText(ln, -pw * 0.5 + 16, -ph * 0.5 + 56 + idx * lh);
      });

      bCtx.restore();
    });

    // Curseurs en direct des autres amis éditant ce même tableau
    const cursors = remoteCursorsByEasel[easel.id];
    if (cursors) {
      const now = Date.now();
      Object.entries(cursors).forEach(([pid, cur]) => {
        if (pid === localMyIdForCursors || !cur || now - (cur.ts || 0) > 6000) return;
        const cx = Math.max(10, Math.min(bw - 10, cur.x || 0));
        const cy = Math.max(76, Math.min(bh - 10, cur.y || 0));
        bCtx.save();
        bCtx.fillStyle = cur.color || '#f5b942';
        bCtx.strokeStyle = '#ffffff';
        bCtx.lineWidth = 3;
        bCtx.beginPath();
        bCtx.arc(cx, cy, 9, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.stroke();

        const tag = String(cur.name || 'Ami').slice(0, 12);
        bCtx.font = 'bold 15px Inter, sans-serif';
        const tagW = bCtx.measureText(tag).width + 16;
        bCtx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        bCtx.beginPath();
        bCtx.roundRect(cx + 12, cy - 12, tagW, 24, 8);
        bCtx.fill();
        bCtx.fillStyle = '#ffffff';
        bCtx.fillText(tag, cx + 20, cy + 5);
        bCtx.restore();
      });
    }

    easel.boardTex.needsUpdate = true;
  }

  // -------------------------------------------------------------------------
  // 3. CHÂSSIS 3D ADAPTATIF SELON LE FORMAT CHOISI (4 FORMATS)
  // -------------------------------------------------------------------------
  function buildEasel3DGeometry(group, fmtKey, boardTex) {
    // Nettoie l'ancienne géométrie (utile si on change le format d'un chevalet existant)
    while (group.children.length > 0) {
      const ch = group.children[0];
      group.remove(ch);
      if (ch.geometry) ch.geometry.dispose();
    }

    const fmt = EASEL_FORMATS[fmtKey] || EASEL_FORMATS.classic;
    const { w3d, h3d, centerY, wideFrame } = fmt;
    const bottomY = centerY - h3d * 0.5;
    const topY = centerY + h3d * 0.5;
    const legH = topY + 0.14;

    if (wideFrame) {
      // Double trépied massif pour les formats Allongé & Très Grand Mur
      const xOff = w3d * 0.34;
      [-xOff, xOff].forEach((lx) => {
        addBox(group, 0.09, legH, 0.09, matBeam, lx, legH * 0.5 - 0.04, -0.05, true);
        addBox(group, 0.08, legH * 0.96, 0.08, matBeam, lx, legH * 0.45, -0.48, true).rotation.x = 0.32;
        addBox(group, 0.07, 0.07, 0.52, matBeam, lx, bottomY - 0.04, -0.28, true);
      });
      // Grande traverse basse stabilisatrice
      addBox(group, xOff * 2 + 0.25, 0.08, 0.08, matBeam, 0, 0.42, -0.05, true);
    } else {
      // Chevalet classique en A avec béquille arrière dans le bon sens (+0.32)
      const spread = w3d * 0.30;
      addBox(group, 0.08, legH, 0.08, matBeam, -spread, legH * 0.5 - 0.04, -0.05, true).rotation.z = -0.11;
      addBox(group, 0.08, legH, 0.08, matBeam, spread, legH * 0.5 - 0.04, -0.05, true).rotation.z = 0.11;
      addBox(group, spread * 2.25, 0.07, 0.07, matBeam, 0, 0.44, -0.05, true);
      addBox(group, 0.08, legH * 0.96, 0.08, matBeam, 0, legH * 0.45, -0.44, true).rotation.x = 0.32;
      addBox(group, 0.06, 0.06, 0.48, matBeam, 0, Math.max(0.7, bottomY - 0.04), -0.26, true);
    }

    // Plumier / rebord & cadre bois entourant la toile
    addBox(group, w3d + 0.18, 0.12, 0.20, matBeam, 0, bottomY - 0.05, 0.08, true);
    addBox(group, w3d + 0.14, h3d + 0.14, 0.07, matBeam, 0, centerY, 0.0, true);

    const surfaceMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.52 });
    const eSurface = new THREE.Mesh(new THREE.PlaneGeometry(w3d, h3d), surfaceMat);
    eSurface.position.set(0, centerY, 0.044);
    group.add(eSurface);
    return { eSurface, surfaceMat };
  }

  function applyFormatToEasel(easel, newFormat) {
    const fmtKey = EASEL_FORMATS[newFormat] ? newFormat : 'classic';
    const fmt = EASEL_FORMATS[fmtKey];
    if (easel.format === fmtKey && easel.eSurface) return;

    // Retire l'ancienne surface des interactables
    if (easel.eSurface) {
      const idx = interactables.indexOf(easel.eSurface);
      if (idx !== -1) interactables.splice(idx, 1);
    }
    if (easel.surfaceMat) easel.surfaceMat.dispose();
    if (easel.boardTex) easel.boardTex.dispose();

    easel.format = fmtKey;
    easel.bw = fmt.bw;
    easel.bh = fmt.bh;
    easel.drawCanvas.width = fmt.bw;
    easel.drawCanvas.height = fmt.bh;
    easel.boardCanvas.width = fmt.bw;
    easel.boardCanvas.height = fmt.bh;

    easel.boardTex = new THREE.CanvasTexture(easel.boardCanvas);
    easel.boardTex.colorSpace = THREE.SRGBColorSpace;
    easel.boardTex.anisotropy = 4;

    const { eSurface, surfaceMat } = buildEasel3DGeometry(easel.group, fmtKey, easel.boardTex);
    easel.eSurface = eSurface;
    easel.surfaceMat = surfaceMat;
    eSurface.userData = {
      interactType: 'easel',
      easelId: easel.id,
      label: `🎨 Éditer « ${easel.title} » [Clic / F]`
    };
    interactables.push(eSurface);

    rebuildEaselInkLayer(easel);
    compositeEasel(easel);

    if (activeEaselId === easel.id) {
      updateEditCameraTarget();
      document.getElementById('eb-format-select').value = fmtKey;
    }
  }

  function upsertEaselInstance(id, data) {
    const fmtKey = EASEL_FORMATS[data.format] ? data.format : 'classic';
    const fmt = EASEL_FORMATS[fmtKey];
    let easel = easelsMap.get(id);

    if (!easel) {
      const drawCanvas = document.createElement('canvas');
      drawCanvas.width = fmt.bw;
      drawCanvas.height = fmt.bh;
      const dCtx = drawCanvas.getContext('2d');

      const boardCanvas = document.createElement('canvas');
      boardCanvas.width = fmt.bw;
      boardCanvas.height = fmt.bh;
      const bCtx = boardCanvas.getContext('2d');

      const group = new THREE.Group();
      scene.add(group);

      easel = {
        id,
        format: null,
        bw: fmt.bw,
        bh: fmt.bh,
        group,
        eSurface: null,
        surfaceMat: null,
        drawCanvas,
        dCtx,
        boardCanvas,
        bCtx,
        boardTex: null,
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
      easelsMap.set(id, easel);
      applyFormatToEasel(easel, fmtKey);
    } else if (easel.format !== fmtKey) {
      applyFormatToEasel(easel, fmtKey);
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
    if (easel.eSurface) {
      easel.eSurface.userData.label = `🎨 Éditer « ${easel.title} » [Clic / F]`;
    }

    // Fusion intelligente des post-its avec verrou anti-rebond (fin du bug de repositionnement !)
    const remotePostIts = data.postIts ? JSON.parse(JSON.stringify(data.postIts)) : {};
    const nowPerf = performance.now();
    Object.keys(remotePostIts).forEach((pid) => {
      const lockKey = `${id}:${pid}`;
      const lock = recentlyMovedPostIts.get(lockKey);
      if (lock && nowPerf < lock.until) {
        remotePostIts[pid].x = lock.x;
        remotePostIts[pid].y = lock.y;
        remotePostIts[pid].z = lock.z;
      } else if (lock) {
        recentlyMovedPostIts.delete(lockKey);
      }
    });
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
      document.getElementById('eb-format-select').value = easel.format;
      const titleEl = document.getElementById('note-title');
      const notesEl = document.getElementById('note-content');
      if (document.activeElement !== titleEl) titleEl.value = easel.title;
      if (document.activeElement !== notesEl) notesEl.value = easel.notes;
    }
  }

  function removeEaselInstance(id, isEditingNow = false) {
    const easel = easelsMap.get(id);
    if (!easel) return;
    if (easel.eSurface) {
      const idx = interactables.indexOf(easel.eSurface);
      if (idx !== -1) interactables.splice(idx, 1);
    }
    scene.remove(easel.group);
    easel.boardTex?.dispose();
    easel.surfaceMat?.dispose();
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

  function setRemoteCursors(cursorsMap, myId) {
    remoteCursorsByEasel = cursorsMap || {};
    localMyIdForCursors = myId || '';
    const ea = getActiveEasel();
    if (ea) compositeEasel(ea);
  }

  function seedStarterEasel() {
    const id = 'easel_terrasse';
    const me = getIdentity();
    const starterData = {
      id,
      format: 'classic',
      title: 'Tableau de la Terrasse',
      x: -4.1,
      y: CHALET_FLOOR_Y,
      z: -3.55,
      yaw: 0.35,
      createdBy: me.myId,
      createdByName: 'Le Refuge',
      notes:
        'Bienvenue dans DeepTalk V8 !\nChoisis le format du tableau, zoome, trace des flèches/formes ou déplace les post-its à plusieurs en même temps.',
      postIts: {
        pi_welcome_1: {
          id: 'pi_welcome_1',
          x: 70,
          y: 145,
          w: 290,
          h: 175,
          sizeKey: 'md',
          color: '#FEF08A',
          text: 'Sortie D+ dimanche :\nDépart 7h30 au col\n+1 450m D+',
          rot: -0.025,
          z: 1
        },
        pi_welcome_2: {
          id: 'pi_welcome_2',
          x: 870,
          y: 175,
          w: 290,
          h: 175,
          sizeKey: 'md',
          color: '#BAE6FD',
          text: 'Astuce V8 :\nClique ✎ pour éditer\nZoom molette / 2 doigts !',
          rot: 0.022,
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
  function createNewEaselInFront(autoEdit = false, format = 'classic') {
    onRequestWalkMode();
    const { playerPos, playerYaw } = getPlayerPose();
    const me = getIdentity();
    const fmt = EASEL_FORMATS[format] || EASEL_FORMATS.classic;

    const dist = fmt.wideFrame ? 3.7 : 3.1;
    const fx = playerPos.x - Math.sin(playerYaw) * dist;
    const fz = playerPos.z - Math.cos(playerYaw) * dist;
    const fy = getWalkableHeight(fx, fz);
    const id = 'easel_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    const num = easelsMap.size + 1;

    const newEaselData = {
      id,
      format,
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
    showToast(`➕ Nouveau chevalet « Tableau #${num} » créé !`);
    if (autoEdit) enterEditMode(id);
  }

  function moveEaselInFront(id) {
    const ea = easelsMap.get(id);
    if (!ea) return;
    onRequestWalkMode();
    const { playerPos, playerYaw } = getPlayerPose();
    const fmt = EASEL_FORMATS[ea.format] || EASEL_FORMATS.classic;
    const dist = fmt.wideFrame ? 3.7 : 3.1;
    const fx = Number((playerPos.x - Math.sin(playerYaw) * dist).toFixed(2));
    const fz = Number((playerPos.z - Math.cos(playerYaw) * dist).toFixed(2));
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
      listEl.innerHTML = `<div class="text-xs text-white/55 text-center py-4">Aucun chevalet dans le refuge. Créez-en un avec « ➕ » ou la touche T !</div>`;
      return;
    }

    listEl.innerHTML = list
      .map((ea) => {
        const piCount = Object.keys(ea.postIts || {}).length;
        const stCount = Object.keys(ea.strokes || {}).length;
        const dist = Math.round(ea.targetPos.distanceTo(playerPos));
        const fmtLbl = EASEL_FORMATS[ea.format]?.label || 'Classique';
        const isCurrent = ea.id === activeEaselId;
        return `
          <div class="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border ${
            isCurrent ? 'bg-amber-400/10 border-amber-400/35' : 'bg-white/[0.03] border-white/10'
          }">
            <div class="min-w-0">
              <div class="text-xs font-semibold text-white truncate">🎨 ${escHtml(ea.title)} <span class="text-[10px] font-normal text-amber-300/80">(${escHtml(fmtLbl)})</span></div>
              <div class="text-[11px] text-white/60">Par ${escHtml(ea.createdByName)} · ${piCount} post-it(s) · ${stCount} élément(s) · à ${dist} m</div>
            </div>
            <div class="flex items-center gap-1.5">
              <button data-ea-act="edit" data-ea-id="${escHtml(ea.id)}" class="ea-act-btn hud-btn px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-semibold text-[11px]">✏️ Éditer</button>
              <button data-ea-act="goto" data-ea-id="${escHtml(ea.id)}" class="ea-act-btn hud-btn px-2 py-1 rounded-lg bg-white/10 text-[11px]" title="Se téléporter devant">📍 Voir</button>
              <button data-ea-act="bring" data-ea-id="${escHtml(ea.id)}" class="ea-act-btn hud-btn px-2 py-1 rounded-lg bg-white/10 text-[11px]" title="Amener devant moi">🚚 Ici</button>
              <button data-ea-act="del" data-ea-id="${escHtml(ea.id)}" class="ea-act-btn hud-btn px-2 py-1 rounded-lg bg-red-500/20 text-red-200 text-[11px]" title="Supprimer">🗑️</button>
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
    document.getElementById('eb-active-meta').textContent = `Par ${ea.createdByName} · Coop ouvert`;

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
  // 5. CAMÉRA D'ÉDITION AVEC ZOOM & PAN (PC & MOBILE)
  // -------------------------------------------------------------------------
  function updateEditCameraTarget() {
    const ea = getActiveEasel();
    if (!ea) return;
    const fmt = EASEL_FORMATS[ea.format] || EASEL_FORMATS.classic;

    // Ajuste légèrement la distance sur écrans étroits (téléphone portrait) pour voir tout le tableau
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const mobilePad = aspect < 1 ? Math.min(1.85, 1.05 / Math.max(0.55, aspect)) : 1.0;
    const baseDist = fmt.camDist * mobilePad;

    // Limites de déplacement (pan) proportionnelles au niveau de zoom
    const maxPanX = fmt.w3d * 0.48 * Math.max(0, 1 - 0.72 / editZoom);
    const maxPanY = fmt.h3d * 0.48 * Math.max(0, 1 - 0.72 / editZoom);
    editPanX = Math.max(-maxPanX, Math.min(maxPanX, editPanX));
    editPanY = Math.max(-maxPanY, Math.min(maxPanY, editPanY));

    const fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), ea.targetYaw);
    const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ea.targetYaw);

    editLookAt.set(ea.targetPos.x, ea.targetPos.y + fmt.centerY, ea.targetPos.z);
    editLookAt.addScaledVector(right, editPanX);
    editLookAt.y += editPanY;

    const dist = baseDist / editZoom;
    editCamPos.copy(editLookAt).addScaledVector(fwd, dist);

    const zEl = document.getElementById('eb-zoom-val');
    if (zEl) zEl.textContent = `${Math.round(editZoom * 100)}%`;
  }

  function setZoom(nextZoom) {
    editZoom = Math.max(0.75, Math.min(3.4, nextZoom));
    if (editZoom <= 1.02) {
      editPanX *= 0.5;
      editPanY *= 0.5;
    }
    updateEditCameraTarget();
  }

  function panByScreenPixels(dx, dy) {
    const ea = getActiveEasel();
    if (!ea) return;
    const fmt = EASEL_FORMATS[ea.format] || EASEL_FORMATS.classic;
    const scale = (fmt.w3d / Math.max(360, window.innerWidth)) / editZoom * 1.35;
    editPanX -= dx * scale;
    editPanY += dy * scale;
    updateEditCameraTarget();
  }

  function enterEditMode(easelId = null) {
    const ea = easelId ? easelsMap.get(easelId) : getActiveEasel();
    if (!ea) {
      createNewEaselInFront(true);
      return;
    }
    activeEaselId = ea.id;
    editZoom = 1.0;
    editPanX = 0;
    editPanY = 0;
    activePointers.clear();
    pinchState = null;

    updateEditCameraTarget();

    document.getElementById('eb-format-select').value = ea.format || 'classic';
    document.getElementById('note-title').value = ea.title || '';
    document.getElementById('note-content').value = ea.notes || '';
    updateActiveEaselHeaderUI();
    document.getElementById('easel-toolbar').classList.remove('hidden');
    renderer.domElement.style.cursor = 'crosshair';
    onEnterEditMode(ea.id);
  }

  function exitEditMode() {
    if (activeEaselId) getMultiplayer()?.clearEaselCursor(activeEaselId);
    isDrawing = false;
    isPanningMouse = false;
    localStrokePreview = null;
    draggingPostIt = null;
    activePointers.clear();
    pinchState = null;
    document.getElementById('easel-toolbar').classList.add('hidden');
    document.getElementById('notes-drawer').classList.add('hidden');
    document.getElementById('postit-modal').classList.add('hidden');
    renderer.domElement.style.cursor = 'default';
    onExitEditMode();
  }

  // -------------------------------------------------------------------------
  // 6. INTERACTIONS POINTEUR, FORMES, POST-ITS & MULTI-TOUCH PINCH/PAN
  // -------------------------------------------------------------------------
  function getBoardUV(cx, cy) {
    const ea = getActiveEasel();
    if (!ea || !ea.eSurface) return null;
    mouseNDC.x = (cx / window.innerWidth) * 2 - 1;
    mouseNDC.y = -(cy / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouseNDC, camera);
    const hits = raycaster.intersectObject(ea.eSurface, false);
    return hits.length > 0 && hits[0].uv
      ? { x: hits[0].uv.x * ea.bw, y: (1 - hits[0].uv.y) * ea.bh }
      : null;
  }

  function hitTestPostIt(ea, u, v) {
    const piList = Object.values(ea.postIts || {}).sort((a, b) => (a.z || 0) - (b.z || 0));
    for (let i = piList.length - 1; i >= 0; i--) {
      const p = piList[i];
      const pw = p.w || 290;
      const ph = p.h || 175;
      if (u >= p.x && u <= p.x + pw && v >= p.y && v <= p.y + ph) {
        const hitEditBtn = u >= p.x + pw - 42 && v <= p.y + 38;
        return { postIt: p, hitEditBtn };
      }
    }
    return null;
  }

  function flushLocalStroke(keepContinuingFrom = null) {
    if (!localStrokePreview) return;
    const ea = easelsMap.get(localStrokePreview.easelId);
    const st = localStrokePreview;

    // Ignore les formes de taille nulle
    if (
      (st.tool === 'line' || st.tool === 'arrow' || st.tool === 'rect' || st.tool === 'circle') &&
      Math.hypot((st.x1 ?? 0) - (st.x0 ?? 0), (st.y1 ?? 0) - (st.y0 ?? 0)) < 6
    ) {
      localStrokePreview = null;
      if (ea) compositeEasel(ea);
      return;
    }

    const payload = {
      ...st,
      by: getIdentity().myId,
      ts: Date.now()
    };
    delete payload.easelId;

    if (ea) {
      const key =
        getMultiplayer()?.pushStroke(ea.id, payload) ||
        'st_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
      ea.strokes[key] = payload;
      ea.strokesSig = Object.keys(ea.strokes).sort().join('|');
      renderStrokeToCtx(ea.dCtx, payload);
    }

    if (keepContinuingFrom && (st.tool === 'pen' || st.tool === 'eraser')) {
      localStrokePreview = { ...st, pts: [keepContinuingFrom] };
    } else {
      localStrokePreview = null;
    }
    if (ea) compositeEasel(ea);
  }

  function openPostItOrTextModal(kind, cx, cy, existingPi = null, uv = null) {
    modalKind = kind;
    modalEditId = existingPi ? existingPi.id : null;
    modalPosUV = uv;
    modalColor = existingPi ? existingPi.color : postItColor;
    modalSizeKey = existingPi?.sizeKey || 'md';

    const m = document.getElementById('postit-modal');
    const isText = kind === 'text';

    document.getElementById('postit-modal-title').textContent = isText
      ? '🔤 Ajouter du texte sur le tableau'
      : existingPi
        ? '📌 Modifier le Post-it'
        : '📌 Nouveau Post-it';
    document.getElementById('postit-delete-btn').classList.toggle('hidden', isText || !existingPi);
    document.getElementById('postit-size-row').classList.toggle('hidden', isText);
    document.getElementById('postit-modal-colors').classList.toggle('hidden', isText);
    document.getElementById('postit-input').value = existingPi ? existingPi.text : '';
    document.getElementById('postit-input').placeholder = isText
      ? 'Titre, légende, note directe...'
      : 'Idée, sommet, horaire...';

    document
      .querySelectorAll('.pm-color')
      .forEach((b) => b.classList.toggle('ring-2', b.dataset.mcolor === modalColor));
    document
      .querySelectorAll('.pi-size-btn')
      .forEach((b) => b.classList.toggle('active', b.dataset.pisize === modalSizeKey));

    m.style.left = `${Math.min(window.innerWidth - 300, Math.max(12, cx - 120))}px`;
    m.style.top = `${Math.min(window.innerHeight - 240, Math.max(12, cy - 100))}px`;
    m.classList.remove('hidden');
    setTimeout(() => document.getElementById('postit-input').focus(), 20);
  }

  function finishDraggingPostIt() {
    if (!draggingPostIt) return;
    const ea = easelsMap.get(draggingPostIt.easelId);
    const { id, easelId, x, y, z } = draggingPostIt;

    // Verrouille la position déposée 900 ms pour ignorer tout écho Firebase antérieur
    recentlyMovedPostIts.set(`${easelId}:${id}`, { x, y, z, until: performance.now() + 900 });

    if (ea && ea.postIts[id]) {
      const fullPi = { ...ea.postIts[id], x, y, z };
      ea.postIts[id] = fullPi;
      getMultiplayer()?.setPostIt(easelId, id, fullPi);
    } else {
      getMultiplayer()?.updatePostIt(easelId, id, { x, y, z });
    }
    draggingPostIt = null;
    if (ea) compositeEasel(ea);
  }

  function handlePointerDown(e) {
    // Enregistre le pointeur pour le multi-touch (pinch zoom / 2-finger pan)
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Passage en mode Pinch-to-Zoom + Pan dès qu'il y a 2 doigts sur l'écran
    if (activePointers.size === 2) {
      if (isDrawing) {
        isDrawing = false;
        localStrokePreview = null;
        compositeEasel(getActiveEasel());
      }
      if (draggingPostIt) finishDraggingPostIt();

      const pts = Array.from(activePointers.values());
      pinchState = {
        dist: Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
        zoomStart: editZoom,
        midX: (pts[0].x + pts[1].x) * 0.5,
        midY: (pts[0].y + pts[1].y) * 0.5
      };
      return;
    }

    // Clic droit ou bouton milieu = Pan (déplacement sur le tableau zoomé)
    if (e.button === 2 || e.button === 1) {
      isPanningMouse = true;
      panLastX = e.clientX;
      panLastY = e.clientY;
      renderer.domElement.style.cursor = 'grabbing';
      return;
    }

    if (e.button !== 0) return;

    const ea = getActiveEasel();
    const uv = getBoardUV(e.clientX, e.clientY);
    if (!ea || !uv) return;

    const hit = hitTestPostIt(ea, uv.x, uv.y);

    // Clic sur l'icône ✎ d'un post-it = ouverture immédiate de l'éditeur (PC & Mobile !)
    if (hit && hit.hitEditBtn && (ebTool === 'move' || ebTool === 'postit')) {
      openPostItOrTextModal('postit', e.clientX, e.clientY, hit.postIt, uv);
      return;
    }

    // Déplacement d'un post-it en mode Déplacer ou Post-it
    if (hit && (ebTool === 'move' || ebTool === 'postit')) {
      const pi = hit.postIt;
      const nextZ = Date.now();
      pi.z = nextZ;
      draggingPostIt = {
        id: pi.id,
        easelId: ea.id,
        x: pi.x,
        y: pi.y,
        w: pi.w || 290,
        h: pi.h || 175,
        z: nextZ
      };
      dragOffsetX = uv.x - pi.x;
      dragOffsetY = uv.y - pi.y;
      renderer.domElement.style.cursor = 'grabbing';
      compositeEasel(ea);
      return;
    }

    if (ebTool === 'postit') {
      openPostItOrTextModal('postit', e.clientX, e.clientY, null, uv);
      return;
    }
    if (ebTool === 'text') {
      openPostItOrTextModal('text', e.clientX, e.clientY, null, uv);
      return;
    }
    if (ebTool === 'move') return;

    isDrawing = true;
    const ux = Math.round(uv.x);
    const uy = Math.round(uv.y);

    if (ebTool === 'line' || ebTool === 'arrow' || ebTool === 'rect' || ebTool === 'circle') {
      localStrokePreview = {
        easelId: ea.id,
        tool: ebTool,
        color: ebColor,
        size: ebSize,
        x0: ux,
        y0: uy,
        x1: ux,
        y1: uy
      };
    } else {
      localStrokePreview = {
        easelId: ea.id,
        tool: ebTool,
        color: ebColor,
        size: ebSize,
        pts: [[ux, uy]]
      };
    }
    compositeEasel(ea);
  }

  function handlePointerMove(e) {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Multi-touch Pinch-to-Zoom + 2-finger Pan
    if (activePointers.size === 2 && pinchState) {
      const pts = Array.from(activePointers.values());
      const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      setZoom(pinchState.zoomStart * (dist / pinchState.dist));
      panByScreenPixels(midX - pinchState.midX, midY - pinchState.midY);
      pinchState.midX = midX;
      pinchState.midY = midY;
      return;
    }

    // Pan clic droit / milieu
    if (isPanningMouse) {
      panByScreenPixels(e.clientX - panLastX, e.clientY - panLastY);
      panLastX = e.clientX;
      panLastY = e.clientY;
      return;
    }

    const ea = getActiveEasel();
    const uv = getBoardUV(e.clientX, e.clientY);
    if (!ea || !uv) return;

    // Broadcast discret de notre curseur aux autres éditeurs
    getMultiplayer()?.updateEaselCursor(ea.id, uv.x, uv.y);

    if (draggingPostIt && draggingPostIt.easelId === ea.id) {
      const nx = Math.round(Math.max(16, Math.min(ea.bw - draggingPostIt.w - 16, uv.x - dragOffsetX)));
      const ny = Math.round(Math.max(82, Math.min(ea.bh - draggingPostIt.h - 16, uv.y - dragOffsetY)));
      draggingPostIt.x = nx;
      draggingPostIt.y = ny;
      if (ea.postIts[draggingPostIt.id]) {
        ea.postIts[draggingPostIt.id].x = nx;
        ea.postIts[draggingPostIt.id].y = ny;
        ea.postIts[draggingPostIt.id].z = draggingPostIt.z;
      }
      compositeEasel(ea);

      const now = performance.now();
      if (now - lastPostItSyncAt > 95) {
        lastPostItSyncAt = now;
        getMultiplayer()?.updatePostIt(ea.id, draggingPostIt.id, {
          x: nx,
          y: ny,
          z: draggingPostIt.z
        });
      }
      return;
    }

    if (isDrawing && localStrokePreview) {
      const px = Math.round(uv.x);
      const py = Math.round(uv.y);

      if (
        localStrokePreview.tool === 'line' ||
        localStrokePreview.tool === 'arrow' ||
        localStrokePreview.tool === 'rect' ||
        localStrokePreview.tool === 'circle'
      ) {
        localStrokePreview.x1 = px;
        localStrokePreview.y1 = py;
        compositeEasel(ea);
      } else {
        const lastPt = localStrokePreview.pts[localStrokePreview.pts.length - 1];
        if (Math.hypot(px - lastPt[0], py - lastPt[1]) >= 4) {
          localStrokePreview.pts.push([px, py]);
          compositeEasel(ea);
          if (localStrokePreview.pts.length >= 45) flushLocalStroke([px, py]);
        }
      }
    }
  }

  function handlePointerUp(e) {
    if (e && typeof e.pointerId !== 'undefined') {
      activePointers.delete(e.pointerId);
    } else {
      activePointers.clear();
    }
    if (activePointers.size < 2) pinchState = null;

    if (isPanningMouse) {
      isPanningMouse = false;
      renderer.domElement.style.cursor = 'crosshair';
    }
    if (isDrawing) {
      isDrawing = false;
      flushLocalStroke(null);
    }
    if (draggingPostIt) {
      finishDraggingPostIt();
      renderer.domElement.style.cursor = 'crosshair';
    }
  }

  function handleDblClick(e) {
    const ea = getActiveEasel();
    const uv = getBoardUV(e.clientX, e.clientY);
    if (!ea || !uv) return;
    const hit = hitTestPostIt(ea, uv.x, uv.y);
    if (hit) openPostItOrTextModal('postit', e.clientX, e.clientY, hit.postIt, uv);
  }

  function handleWheel(e) {
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    setZoom(editZoom * factor);
  }

  function exportPDF() {
    const ea = getActiveEasel();
    if (!ea) {
      showToast('Aucun chevalet à exporter');
      return;
    }
    try {
      const { jsPDF } = window.jspdf;
      const fmt = EASEL_FORMATS[ea.format] || EASEL_FORMATS.classic;
      const isPort = fmt.pdfOrient === 'portrait';
      const doc = new jsPDF({ orientation: fmt.pdfOrient, unit: 'mm', format: 'a4' });
      const pageW = isPort ? 210 : 297;
      const pageH = isPort ? 297 : 210;
      const title = ea.title || 'DeepTalk — Le Refuge';
      const notes = (ea.notes || '').trim();
      const roomCode = getIdentity().roomCode;

      doc.setFillColor(18, 30, 44);
      doc.rect(0, 0, pageW, 22, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text(title, 14, 13);
      doc.setTextColor(245, 185, 66);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.text(`DeepTalk (${roomCode}) · ${fmt.label}  |  ${new Date().toLocaleDateString('fr-FR')}`, pageW - 14, 13, {
        align: 'right'
      });

      const availW = notes && !isPort ? pageW - 92 : pageW - 28;
      const availH = pageH - 36;
      const ratio = ea.bw / ea.bh;
      let imgW = availW;
      let imgH = imgW / ratio;
      if (imgH > availH) {
        imgH = availH;
        imgW = imgH * ratio;
      }

      doc.addImage(ea.boardCanvas.toDataURL('image/png'), 'PNG', 14, 28, imgW, imgH);
      if (notes) {
        doc.setTextColor(30, 41, 59);
        doc.setFontSize(10);
        if (!isPort) {
          doc.text(doc.splitTextToSize(notes, 64), 14 + imgW + 8, 36);
        } else {
          doc.text(doc.splitTextToSize(notes, pageW - 28), 14, 28 + imgH + 10);
        }
      }
      doc.save(`deeptalk_${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.pdf`);
      showToast('📄 PDF exporté !');
    } catch {
      showToast('Erreur export PDF');
    }
  }

  // -------------------------------------------------------------------------
  // 7. BRANCHEMENTS UI BARRE D'OUTILS, FORMATS, ZOOM, CARNET & POST-ITS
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
  document.getElementById('eb-new-easel').addEventListener('click', () => {
    const curFmt = document.getElementById('eb-format-select').value || 'classic';
    createNewEaselInFront(true, curFmt);
  });
  document.getElementById('eb-delete-easel').addEventListener('click', () => {
    const ea = getActiveEasel();
    if (ea) requestDeleteEasel(ea.id);
  });

  // Changement de format du tableau en direct (synchronisé pour tous)
  document.getElementById('eb-format-select').addEventListener('change', (e) => {
    const ea = getActiveEasel();
    if (!ea) return;
    const nextFmt = e.target.value;
    applyFormatToEasel(ea, nextFmt);
    editZoom = 1.0;
    editPanX = 0;
    editPanY = 0;
    updateEditCameraTarget();
    getMultiplayer()?.updateEasel(ea.id, { format: nextFmt });
    renderInventoryEaselsList();
    showToast(`📐 Format changé : ${EASEL_FORMATS[nextFmt].label}`);
  });

  // Contrôles de Zoom
  document.getElementById('eb-zoom-in').addEventListener('click', () => setZoom(editZoom * 1.25));
  document.getElementById('eb-zoom-out').addEventListener('click', () => setZoom(editZoom / 1.25));
  document.getElementById('eb-zoom-reset').addEventListener('click', () => {
    editZoom = 1.0;
    editPanX = 0;
    editPanY = 0;
    updateEditCameraTarget();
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
      `Tous les dessins, formes, textes et post-its de « ${ea.title} » seront effacés pour tout le monde.`,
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

  // Modal Post-it / Texte libre
  document.querySelectorAll('.pm-color').forEach((b) =>
    b.addEventListener('click', () => {
      modalColor = b.dataset.mcolor;
      document.querySelectorAll('.pm-color').forEach((x) => x.classList.remove('ring-2', 'ring-white'));
      b.classList.add('ring-2', 'ring-white');
    })
  );

  document.querySelectorAll('.pi-size-btn').forEach((b) =>
    b.addEventListener('click', () => {
      modalSizeKey = b.dataset.pisize;
      document.querySelectorAll('.pi-size-btn').forEach((x) => x.classList.toggle('active', x === b));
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

    if (modalKind === 'text' && modalPosUV) {
      const payload = {
        tool: 'text',
        color: ebColor,
        size: ebSize,
        x: Math.round(Math.max(24, Math.min(ea.bw - 80, modalPosUV.x))),
        y: Math.round(Math.max(110, Math.min(ea.bh - 30, modalPosUV.y))),
        text: txt,
        by: getIdentity().myId,
        ts: Date.now()
      };
      const key =
        getMultiplayer()?.pushStroke(ea.id, payload) ||
        'st_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
      ea.strokes[key] = payload;
      ea.strokesSig = Object.keys(ea.strokes).sort().join('|');
      renderStrokeToCtx(ea.dCtx, payload);
      compositeEasel(ea);
      return;
    }

    const sz = POSTIT_SIZES[modalSizeKey] || POSTIT_SIZES.md;
    if (modalEditId !== null && ea.postIts[modalEditId]) {
      const pi = ea.postIts[modalEditId];
      pi.text = txt;
      pi.color = modalColor;
      pi.sizeKey = modalSizeKey;
      pi.w = sz.w;
      pi.h = sz.h;
      pi.x = Math.round(Math.max(16, Math.min(ea.bw - sz.w - 16, pi.x)));
      pi.y = Math.round(Math.max(82, Math.min(ea.bh - sz.h - 16, pi.y)));
      pi.z = Date.now();
      recentlyMovedPostIts.set(`${ea.id}:${pi.id}`, { x: pi.x, y: pi.y, z: pi.z, until: performance.now() + 900 });
      getMultiplayer()?.setPostIt(ea.id, pi.id, pi);
    } else if (modalPosUV) {
      const pid = 'pi_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
      const pi = {
        id: pid,
        x: Math.round(Math.max(16, Math.min(ea.bw - sz.w - 16, modalPosUV.x - sz.w * 0.5))),
        y: Math.round(Math.max(82, Math.min(ea.bh - sz.h - 16, modalPosUV.y - sz.h * 0.5))),
        w: sz.w,
        h: sz.h,
        sizeKey: modalSizeKey,
        color: modalColor,
        text: txt,
        rot: Number(((Math.random() - 0.5) * 0.045).toFixed(3)),
        z: Date.now()
      };
      ea.postIts[pid] = pi;
      recentlyMovedPostIts.set(`${ea.id}:${pid}`, { x: pi.x, y: pi.y, z: pi.z, until: performance.now() + 900 });
      getMultiplayer()?.setPostIt(ea.id, pid, pi);
    }
    compositeEasel(ea);
  });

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
    panByKeys: (dx, dy) => {
      if (editZoom <= 1.01) return;
      editPanX += dx;
      editPanY += dy;
      updateEditCameraTarget();
    },
    upsertEaselInstance,
    removeEaselInstance,
    setRemoteCursors,
    seedStarterEasel,
    createNewEaselInFront,
    enterEditMode,
    exitEditMode,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleDblClick,
    handleWheel,
    renderInventoryEaselsList,
    updateActiveEaselHeaderUI,
    update
  };
}
