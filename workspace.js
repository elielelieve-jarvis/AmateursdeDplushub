// =========================================================
// WORKSPACE PRO (STYLE PREMIERE PRO) + MODE APP TÉLÉPHONE
// Fenêtres déplaçables/ancrables • Redimensionnement L×H • Compactness auto • Onglets mobile
// =========================================================

const STORAGE_KEY = "dplus_workspace_layout_v1";

function createDefaultLayout() {
  return {
    dockSizes: { left: 265, right: 345, top: 138, bottom: 185 },
    panels: {
      players: { open: true,  dock: "left",   order: 0, weight: 0.42, mini: false, customH: 0, x: 40,  y: 90,  w: 280, h: 280 },
      voice:   { open: true,  dock: "left",   order: 1, weight: 0.58, mini: false, customH: 0, x: 40,  y: 380, w: 310, h: 340 },
      scores:  { open: true,  dock: "top",    order: 0, weight: 1.0,  mini: false, customH: 0, x: 180, y: 80,  w: 580, h: 170 },
      music:   { open: true,  dock: "right",  order: 0, weight: 0.54, mini: false, customH: 0, x: 700, y: 90,  w: 360, h: 420 },
      chat:    { open: true,  dock: "right",  order: 1, weight: 0.46, mini: false, customH: 0, x: 700, y: 520, w: 340, h: 360 }
    }
  };
}

function loadLayout() {
  const def = createDefaultLayout();
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!raw || !raw.panels) return def;
    const merged = {
      dockSizes: { ...def.dockSizes, ...(raw.dockSizes || {}) },
      panels: {}
    };
    Object.keys(def.panels).forEach((id) => {
      merged.panels[id] = { ...def.panels[id], ...(raw.panels[id] || {}) };
    });
    return merged;
  } catch {
    return def;
  }
}

function injectWorkspaceStyles() {
  if (document.getElementById("dplus-workspace-css")) return;
  const st = document.createElement("style");
  st.id = "dplus-workspace-css";
  st.textContent = `
    /* Neutralise le conteneur étroit lorsque le workspace est actif */
    body.ws-active {
      overflow: hidden;
      margin: 0;
      padding: 0;
    }
    #ws-app {
      position: fixed; inset: 0; z-index: 500;
      display: flex; flex-direction: column;
      background: radial-gradient(circle at top, #0f1629 0%, #070a14 68%, #04060d 100%);
      color: #f8fafc;
      font-family: inherit;
    }
    #ws-app.hidden { display: none !important; }

    /* === BARRE DU HAUT : CENTRE D'ONGLETS === */
    .ws-topbar {
      height: 52px; min-height: 52px;
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 0 12px;
      background: rgba(8, 11, 22, 0.96);
      border-bottom: 1.5px solid rgba(255, 255, 255, 0.12);
      box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45);
      z-index: 40;
      user-select: none;
    }
    .ws-brand {
      display: flex; align-items: center; gap: 8px; flex-shrink: 0;
    }
    .ws-logo {
      width: 30px; height: 30px; border-radius: 8px;
      background: linear-gradient(135deg, #fb5607, #ff006e);
      display: inline-flex; align-items: center; justify-content: center;
      font-weight: 900; font-size: 0.85rem; color: #fff;
      box-shadow: 0 0 12px rgba(251, 86, 7, 0.45);
    }
    .ws-room-meta {
      display: flex; flex-direction: column; line-height: 1.1;
    }
    .ws-room-meta strong { font-size: 0.78rem; color: #ffb703; letter-spacing: 0.4px; }
    .ws-room-meta span { font-size: 0.72rem; color: #cbd5e1; font-weight: 800; }

    .ws-tabs-center {
      display: flex; align-items: center; justify-content: center; gap: 6px;
      flex: 1; overflow-x: auto; padding: 2px 4px;
      scrollbar-width: none;
    }
    .ws-tabs-center::-webkit-scrollbar { display: none; }

    .ws-tab-btn {
      position: relative;
      display: inline-flex; align-items: center; gap: 6px;
      padding: 6px 11px; border-radius: 9px;
      background: rgba(255, 255, 255, 0.05);
      border: 1.5px solid rgba(255, 255, 255, 0.14);
      color: #94a3b8; font-size: 0.78rem; font-weight: 800;
      cursor: pointer; white-space: nowrap; transition: 0.14s;
    }
    .ws-tab-btn:hover { color: #ffffff; border-color: rgba(255,255,255,0.34); }
    .ws-tab-btn.is-open {
      background: color-mix(in srgb, var(--tc, #38bdf8) 18%, rgba(15, 23, 42, 0.96));
      border-color: var(--tc, #38bdf8);
      color: #ffffff;
      box-shadow: 0 0 12px color-mix(in srgb, var(--tc, #38bdf8) 28%, transparent);
    }
    .ws-tab-badge {
      display: inline-flex; align-items: center; justify-content: center;
      min-width: 17px; height: 17px; padding: 0 5px; border-radius: 99px;
      font-size: 0.66rem; font-weight: 900;
      background: #ef4444; color: #ffffff;
    }
    .ws-tab-badge.green { background: #22c55e; color: #052e16; }
    .ws-tab-badge.hidden { display: none; }

    .ws-top-right {
      display: flex; align-items: center; gap: 6px; flex-shrink: 0;
    }
    .ws-top-btn {
      padding: 6px 10px; border-radius: 8px; font-size: 0.76rem; font-weight: 800;
      background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
      color: #e2e8f0; cursor: pointer; white-space: nowrap; transition: 0.12s;
    }
    .ws-top-btn:hover { background: rgba(255,255,255,0.14); color: #fff; }
    .ws-top-btn.active { border-color: #facc15; background: rgba(250, 204, 21, 0.22); color: #fef08a; }
    .ws-top-btn.danger { border-color: rgba(239, 68, 68, 0.45); color: #fca5a5; }
    .ws-top-btn.back { border-color: rgba(56, 189, 248, 0.55); color: #7dd3fc; background: rgba(56, 189, 248, 0.14); }
    .ws-top-btn.hidden { display: none !important; }

    .ws-role-pill {
      padding: 4px 9px; border-radius: 99px; font-size: 0.72rem; font-weight: 900;
      background: rgba(251, 86, 7, 0.18); border: 1px solid rgba(251, 86, 7, 0.55); color: #ffb703;
      white-space: nowrap;
    }

    /* === CORPS WORKSPACE DESKTOP (ZÉRO MARGE PERDUE) === */
    .ws-body {
      flex: 1; min-height: 0;
      display: flex; flex-direction: row;
      position: relative; overflow: hidden;
    }
    .ws-center-col {
      flex: 1; min-width: 280px; min-height: 0;
      display: flex; flex-direction: column;
      position: relative; overflow: hidden;
    }

    /* DOCKS PREMIERE PRO */
    .ws-dock {
      display: flex; position: relative; overflow: hidden;
      background: rgba(5, 8, 18, 0.72);
      flex-shrink: 0;
    }
    .ws-dock-left, .ws-dock-right {
      flex-direction: column; height: 100%;
    }
    .ws-dock-left  { border-right: 1px solid rgba(255,255,255,0.09); }
    .ws-dock-right { border-left: 1px solid rgba(255,255,255,0.09); }
    .ws-dock-top, .ws-dock-bottom {
      flex-direction: row; width: 100%;
    }
    .ws-dock-top    { border-bottom: 1px solid rgba(255,255,255,0.09); }
    .ws-dock-bottom { border-top: 1px solid rgba(255,255,255,0.09); }

    /* Dock vide : 0px mais JAMAIS display:none pour ne jamais couper un iframe YouTube keepalive */
    .ws-dock.ws-dock-empty {
      width: 0 !important; min-width: 0 !important;
      height: 0 !important; min-height: 0 !important;
      border: 0 !important; padding: 0 !important; margin: 0 !important;
      overflow: visible !important;
    }

    /* SÉPARATEURS REDIMENSIONNABLES (SPLITTERS) */
    .ws-split-v {
      width: 6px; min-width: 6px; cursor: col-resize; flex-shrink: 0;
      background: rgba(255,255,255,0.04); position: relative; z-index: 10;
      transition: background 0.12s;
    }
    .ws-split-v:hover, .ws-split-v.active { background: #38bdf8; }
    .ws-split-v.hidden { display: none; }

    .ws-split-h {
      height: 6px; min-height: 6px; cursor: row-resize; flex-shrink: 0;
      background: rgba(255,255,255,0.04); position: relative; z-index: 10;
      transition: background 0.12s;
    }
    .ws-split-h:hover, .ws-split-h.active { background: #38bdf8; }
    .ws-split-h.hidden { display: none; }

    .ws-inner-split-h {
      height: 7px; min-height: 7px; cursor: row-resize; flex-shrink: 0;
      background: rgba(255,255,255,0.03);
      display: flex; align-items: center; justify-content: center;
      transition: background 0.12s;
    }
    .ws-inner-split-h::after {
      content: ""; width: 34px; height: 2px; border-radius: 2px; background: rgba(255,255,255,0.22);
    }
    .ws-inner-split-h:hover, .ws-inner-split-h.active { background: rgba(56, 189, 248, 0.45); }

    .ws-inner-split-v {
      width: 7px; min-width: 7px; cursor: col-resize; flex-shrink: 0;
      background: rgba(255,255,255,0.03);
      display: flex; align-items: center; justify-content: center;
      transition: background 0.12s;
    }
    .ws-inner-split-v::after {
      content: ""; height: 34px; width: 2px; border-radius: 2px; background: rgba(255,255,255,0.22);
    }
    .ws-inner-split-v:hover, .ws-inner-split-v.active { background: rgba(56, 189, 248, 0.45); }

    /* === ZONE CENTRALE : BIBLIOTHÈQUE DE JEUX / JEU ACTIF === */
    .ws-stage {
      flex: 1; min-height: 0; min-width: 0;
      overflow-y: auto; overflow-x: hidden;
      padding: 14px 16px 24px;
      position: relative;
    }
    .ws-stage-view.hidden { display: none !important; }
    .ws-stage .games-grid, #ws-stage-lobby #games-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
      gap: 12px;
    }
    .ws-game-header {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;
      margin-bottom: 10px; padding: 8px 12px; border-radius: 12px;
      background: rgba(12, 16, 30, 0.85); border: 1px solid rgba(255,255,255,0.1);
    }

    /* === FENÊTRE / PANNEAU PREMIERE PRO === */
    .ws-panel {
      display: flex; flex-direction: column;
      min-width: 0; min-height: 0;
      background: rgba(10, 14, 26, 0.94);
      border: 1px solid rgba(255, 255, 255, 0.11);
      border-radius: 10px;
      margin: 4px;
      overflow: hidden;
      position: relative;
    }
    .ws-panel.is-mini {
      flex: 0 0 auto !important;
      height: 106px !important;
      min-height: 92px !important;
    }
    .ws-panel.is-mini[data-pid="music"] { height: 112px !important; }
    .ws-panel.is-mini[data-pid="voice"] { height: 96px !important; }
    .ws-panel.is-mini[data-pid="scores"] { height: 102px !important; }
    .ws-panel.is-mini[data-pid="players"] { height: 92px !important; }
    .ws-panel.is-mini[data-pid="chat"] { height: 122px !important; }

    /* Panneau masqué MAIS gardé vivant dans le DOM -> ZÉRO coupure YouTube / Vocal ! */
    .ws-panel.ws-hidden-keepalive {
      position: fixed !important;
      left: -9999px !important;
      top: 0 !important;
      width: 320px !important;
      height: 200px !important;
      opacity: 0.001 !important;
      pointer-events: none !important;
      z-index: -1 !important;
      margin: 0 !important;
    }

    /* Panneau en mode Flottant (déplaçable & redimensionnable L×H) */
    .ws-panel.ws-floating {
      position: fixed !important;
      z-index: 620;
      margin: 0 !important;
      border: 1.5px solid color-mix(in srgb, var(--pc, #38bdf8) 70%, #ffffff);
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.78);
    }

    .ws-panel-head {
      height: 32px; min-height: 32px;
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      padding: 0 8px;
      background: rgba(15, 23, 42, 0.96);
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      cursor: grab; user-select: none; touch-action: none;
    }
    .ws-panel-head:active { cursor: grabbing; }
    .ws-panel-title {
      display: flex; align-items: center; gap: 6px; min-width: 0;
      font-size: 0.77rem; font-weight: 900; color: var(--pc, #f8fafc);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .ws-grip { color: #64748b; font-size: 0.85rem; letter-spacing: -1px; }
    .ws-panel-ctrls {
      display: flex; align-items: center; gap: 3px; flex-shrink: 0;
    }
    .ws-pbtn {
      width: 22px; height: 22px; border-radius: 6px; padding: 0;
      display: inline-flex; align-items: center; justify-content: center;
      background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12);
      color: #cbd5e1; font-size: 0.72rem; font-weight: 900; cursor: pointer;
    }
    .ws-pbtn:hover { background: rgba(255,255,255,0.18); color: #ffffff; }
    .ws-pbtn.active { background: rgba(250, 204, 21, 0.28); border-color: #facc15; color: #fef08a; }

    .ws-panel-body {
      flex: 1; min-height: 0; min-width: 0;
      overflow-y: auto; overflow-x: hidden;
      display: flex; flex-direction: column;
      position: relative;
    }

    /* Poignée de redimensionnement L×H (angle bas-droit en flottant, bord bas en dock) */
    .ws-float-resizer {
      display: none;
      position: absolute; right: 0; bottom: 0; width: 18px; height: 18px;
      cursor: nwse-resize; z-index: 15; touch-action: none;
      background: linear-gradient(135deg, transparent 48%, rgba(56, 189, 248, 0.85) 52%, rgba(56, 189, 248, 0.35) 100%);
      border-bottom-right-radius: 9px;
    }
    .ws-panel.ws-floating .ws-float-resizer { display: block; }

    .ws-bottom-resizer {
      display: none;
      height: 7px; width: 100%; cursor: row-resize; flex-shrink: 0;
      background: transparent; position: relative;
    }
    .ws-bottom-resizer::after {
      content: ""; position: absolute; left: 50%; top: 2px; transform: translateX(-50%);
      width: 30px; height: 2px; border-radius: 2px; background: rgba(255,255,255,0.2);
    }
    .ws-bottom-resizer:hover { background: rgba(56, 189, 248, 0.35); }
    .ws-dock-left .ws-panel.ws-solo-resizable .ws-bottom-resizer,
    .ws-dock-right .ws-panel.ws-solo-resizable .ws-bottom-resizer { display: block; }

    /* === OVERLAY DE DROP PREMIERE PRO === */
    .ws-drop-overlay {
      position: fixed; inset: 52px 0 0 0; z-index: 900;
      pointer-events: none; display: none;
    }
    .ws-drop-overlay.show { display: block; }
    .ws-drop-zone {
      position: absolute;
      border: 2.5px dashed rgba(56, 189, 248, 0.55);
      background: rgba(56, 189, 248, 0.1);
      border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      font-weight: 900; font-size: 0.9rem; color: #bae6fd;
      text-shadow: 0 2px 8px #000;
      transition: background 0.1s, border-color 0.1s, transform 0.1s;
    }
    .ws-drop-zone.hover {
      background: rgba(56, 189, 248, 0.32);
      border-color: #facc15; border-style: solid;
      color: #ffffff;
      box-shadow: inset 0 0 28px rgba(56, 189, 248, 0.5);
    }
    .ws-dz-left   { left: 8px; top: 8px; bottom: 8px; width: 19%; min-width: 120px; }
    .ws-dz-right  { right: 8px; top: 8px; bottom: 8px; width: 19%; min-width: 120px; }
    .ws-dz-top    { left: 21%; right: 21%; top: 8px; height: 18%; min-height: 76px; }
    .ws-dz-bottom { left: 21%; right: 21%; bottom: 8px; height: 18%; min-height: 76px; }
    .ws-dz-float  { left: 34%; right: 34%; top: 34%; bottom: 34%; border-color: rgba(192, 132, 252, 0.55); background: rgba(168, 85, 247, 0.09); color: #e9d5ff; }
    .ws-dz-float.hover { background: rgba(168, 85, 247, 0.3); border-color: #facc15; }

    .ws-drag-ghost {
      position: fixed; z-index: 950; pointer-events: none; display: none;
      padding: 7px 14px; border-radius: 10px;
      background: rgba(15, 23, 42, 0.95); border: 2px solid #38bdf8;
      color: #ffffff; font-weight: 900; font-size: 0.84rem;
      box-shadow: 0 12px 28px rgba(0,0,0,0.7);
      transform: translate(-50%, -50%);
    }

    /* =========================================================
       ADAPTATION PROGRESSIVE DES PANNEAUX SELON LA TAILLE (L × H)
       ========================================================= */

    /* Normalisation des anciens drawers quand montés dans le workspace */
    .ws-panel-body .mus-drawer,
    .ws-panel-body .voc-drawer,
    .ws-panel-body .cht-drawer {
      position: static !important;
      top: auto !important; right: auto !important;
      width: 100% !important; max-width: none !important;
      height: 100% !important; max-height: none !important;
      opacity: 1 !important; pointer-events: auto !important;
      transform: none !important;
      border: 0 !important; border-radius: 0 !important;
      box-shadow: none !important; background: transparent !important;
      padding: 9px !important;
      overflow-y: auto !important;
    }
    .ws-panel-body #mus-close,
    .ws-panel-body #voc-close,
    .ws-panel-body #cht-close { display: none !important; }
    .ws-panel-body .mus-head,
    .ws-panel-body .voc-head,
    .ws-panel-body .cht-head {
      padding-bottom: 4px;
    }
    .ws-panel-body .mus-head > strong,
    .ws-panel-body .voc-head > strong,
    .ws-panel-body .cht-head > strong { display: none; }

    /* --- 1. MUSIQUE YOUTUBE ADAPTATIVE (ZÉRO COUPURE AUDIO) --- */
    .ws-panel[data-pid="music"][data-h="medium"] .mus-yt-wrap {
      max-height: 120px; aspect-ratio: auto; height: 112px;
    }
    /* Compact (< 215px) : cache la vidéo visuellement (garde 1px vivant pour l'audio !) + garde lecture/pause/volume */
    .ws-panel[data-pid="music"][data-h="compact"] .mus-yt-wrap,
    .ws-panel[data-pid="music"][data-h="mini"] .mus-yt-wrap {
      position: fixed !important; left: -9999px !important; top: 0 !important;
      width: 240px !important; height: 135px !important;
      opacity: 0.001 !important; pointer-events: none !important;
    }
    .ws-panel[data-pid="music"][data-h="compact"] .mus-head,
    .ws-panel[data-pid="music"][data-h="compact"] #mus-dj-form,
    .ws-panel[data-pid="music"][data-h="compact"] #mus-presets,
    .ws-panel[data-pid="music"][data-h="compact"] #mus-queue-wrap,
    .ws-panel[data-pid="music"][data-h="compact"] .mus-drawer > div:nth-last-child(2),
    .ws-panel[data-pid="music"][data-h="compact"] .mus-drawer > div:nth-last-child(3) {
      display: none !important;
    }
    /* Mini (< 115px) : UNIQUEMENT Titre + Lecture/Pause/Prev/Next + Volume ! */
    .ws-panel[data-pid="music"][data-h="mini"] .mus-drawer {
      padding: 5px 8px !important; gap: 5px !important; overflow: hidden !important;
    }
    .ws-panel[data-pid="music"][data-h="mini"] .mus-head,
    .ws-panel[data-pid="music"][data-h="mini"] #mus-track-meta,
    .ws-panel[data-pid="music"][data-h="mini"] .mus-seek-row,
    .ws-panel[data-pid="music"][data-h="mini"] #mus-dj-form,
    .ws-panel[data-pid="music"][data-h="mini"] #mus-queue-wrap,
    .ws-panel[data-pid="music"][data-h="mini"] .mus-drawer > div:nth-last-child(2),
    .ws-panel[data-pid="music"][data-h="mini"] .mus-drawer > div:nth-last-child(3) {
      display: none !important;
    }
    .ws-panel[data-pid="music"][data-h="mini"] .mus-now {
      padding: 4px 6px !important; gap: 4px !important; background: transparent !important; border: 0 !important;
    }
    .ws-panel[data-pid="music"][data-h="mini"] .mus-vol-box {
      padding: 3px 6px !important; font-size: 0.72rem !important;
    }
    .ws-panel[data-pid="music"][data-h="mini"] .mus-vol-box > span:first-of-type { display: none; }

    /* --- 2. CHAT ADAPTATIF --- */
    .ws-panel[data-pid="chat"][data-h="compact"] .cht-react-bar,
    .ws-panel[data-pid="chat"][data-h="mini"] .cht-react-bar,
    .ws-panel[data-pid="chat"][data-h="mini"] .cht-head { display: none !important; }
    .ws-panel[data-pid="chat"][data-h="mini"] .cht-drawer { padding: 5px 7px !important; gap: 4px !important; }
    .ws-panel[data-pid="chat"][data-h="mini"] .cht-msg { padding: 3px 6px !important; }

    /* --- 3. VOCAL ADAPTATIF --- */
    .ws-panel[data-pid="voice"][data-h="compact"] .voc-mode-banner,
    .ws-panel[data-pid="voice"][data-h="compact"] #voc-share-box,
    .ws-panel[data-pid="voice"][data-h="compact"] .voc-peer-vol { display: none !important; }
    .ws-panel[data-pid="voice"][data-h="mini"] .voc-drawer { padding: 5px 8px !important; gap: 5px !important; }
    .ws-panel[data-pid="voice"][data-h="mini"] .voc-head,
    .ws-panel[data-pid="voice"][data-h="mini"] .voc-mode-banner,
    .ws-panel[data-pid="voice"][data-h="mini"] #voc-share-box,
    .ws-panel[data-pid="voice"][data-h="mini"] #voc-leave-btn,
    .ws-panel[data-pid="voice"][data-h="mini"] .voc-drawer > div:last-child { display: none !important; }

    /* --- 4. RECORDS / SCORES ADAPTATIF --- */
    .ws-panel-body .sc-lobby-strip {
      margin: 0 !important; border: 0 !important; background: transparent !important;
      box-shadow: none !important; padding: 8px 10px !important; gap: 8px !important;
    }
    .ws-panel[data-pid="scores"][data-w="narrow"] .sc-lobby-cards {
      grid-template-columns: 1fr !important;
    }
    .ws-panel[data-pid="scores"][data-h="compact"] .sc-lobby-cards,
    .ws-panel[data-pid="scores"][data-h="mini"] .sc-lobby-cards { display: none !important; }
    .ws-panel[data-pid="scores"][data-h="mini"] .sc-trophy-strip { display: none !important; }

    /* --- 5. JOUEURS CONNECTÉS ADAPTATIF --- */
    .ws-panel[data-pid="players"] .ws-players-inner {
      padding: 9px 10px; display: flex; flex-direction: column; gap: 8px;
    }
    .ws-panel[data-pid="players"][data-h="mini"] .ws-players-hint,
    .ws-panel[data-pid="players"][data-h="compact"] .ws-players-hint { display: none !important; }
    .ws-panel[data-pid="players"][data-h="mini"] #players-list {
      display: flex !important; flex-direction: row !important; flex-wrap: wrap !important; gap: 5px !important;
    }
    .ws-panel[data-pid="players"][data-h="mini"] .player-item {
      padding: 3px 7px !important; font-size: 0.74rem !important;
    }

    /* === MODE APP TÉLÉPHONE (<= 820px) : ONGLETS EN BAS, 1 SEUL ONGLET À LA FOIS === */
    .ws-mobile-bar { display: none; }

    #ws-app.ws-mobile .ws-tabs-center,
    #ws-app.ws-mobile .ws-split-v,
    #ws-app.ws-mobile .ws-split-h,
    #ws-app.ws-mobile .ws-inner-split-h,
    #ws-app.ws-mobile .ws-inner-split-v,
    #ws-app.ws-mobile #ws-btn-focus,
    #ws-app.ws-mobile #ws-btn-reset,
    #ws-app.ws-mobile .ws-panel-head,
    #ws-app.ws-mobile .ws-float-resizer,
    #ws-app.ws-mobile .ws-bottom-resizer {
      display: none !important;
    }

    #ws-app.ws-mobile .ws-topbar { height: 48px; min-height: 48px; padding: 0 10px; }
    #ws-app.ws-mobile .ws-body {
      padding-bottom: 60px;
    }
    #ws-app.ws-mobile .ws-stage {
      padding: 10px 10px 18px;
    }
    #ws-app.ws-mobile .ws-stage.ws-mob-stage-hidden {
      visibility: hidden; pointer-events: none;
    }

    #ws-app.ws-mobile .ws-panel.ws-mob-active {
      position: fixed !important;
      top: 48px !important; left: 0 !important; right: 0 !important; bottom: 60px !important;
      width: auto !important; height: auto !important;
      margin: 0 !important; border-radius: 0 !important; border: 0 !important;
      z-index: 35 !important;
      opacity: 1 !important; pointer-events: auto !important;
      background: #080c18 !important;
    }

    #ws-app.ws-mobile .ws-mobile-bar {
      position: fixed; left: 0; right: 0; bottom: 0; height: 60px; z-index: 45;
      display: grid; grid-template-columns: repeat(6, 1fr);
      background: rgba(7, 10, 20, 0.98); backdrop-filter: blur(10px);
      border-top: 1.5px solid rgba(255, 255, 255, 0.14);
      padding-bottom: env(safe-area-inset-bottom, 0px);
    }
    .ws-mob-tab {
      position: relative;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
      background: transparent; border: 0; color: #94a3b8;
      font-size: 0.63rem; font-weight: 800; cursor: pointer; padding: 4px 2px;
      -webkit-tap-highlight-color: transparent;
    }
    .ws-mob-tab .m-ic { font-size: 1.22rem; line-height: 1; }
    .ws-mob-tab.active {
      color: #ffffff;
      background: radial-gradient(circle at top, rgba(56, 189, 248, 0.22), transparent 75%);
    }
    .ws-mob-tab.active::before {
      content: ""; position: absolute; top: 0; left: 20%; right: 20%; height: 2.5px;
      background: #38bdf8; border-radius: 0 0 4px 4px;
    }
    .ws-mob-dot {
      position: absolute; top: 6px; right: 16%;
      min-width: 15px; height: 15px; padding: 0 4px; border-radius: 99px;
      background: #ef4444; color: #fff; font-size: 0.6rem; font-weight: 900;
      display: inline-flex; align-items: center; justify-content: center;
    }
    .ws-mob-dot.green { background: #22c55e; color: #052e16; }
    .ws-mob-dot.hidden { display: none; }
  `;
  document.head.appendChild(st);
}

export function createWorkspace({ onBackLobby, onLeave }) {
  injectWorkspaceStyles();

  let layout = loadLayout();
  let focusMode = false;
  let preFocusOpenMap = null;
  let isMobile = window.matchMedia("(max-width: 820px)").matches;
  let mobileTab = "games"; // "games" | "chat" | "music" | "voice" | "scores" | "players"
  let currentMode = "lobby"; // "lobby" | "game"
  let topZ = 625;

  const panelMeta = new Map(); // id -> { id, title, icon, color, el, bodyEl, tabBtn, mobBtn, onToggle }
  const roMap = new Map();

  // --- CONSTRUCTION DU SHELL PRINCIPAL ---
  const appEl = document.createElement("div");
  appEl.id = "ws-app";
  appEl.className = "hidden";
  appEl.innerHTML = `
    <header class="ws-topbar">
      <div class="ws-brand">
        <span class="ws-logo">A+</span>
        <div class="ws-room-meta">
          <strong>AMATEURS DE D+</strong>
          <span>SALON : <span id="ws-room-code">DPLUS</span></span>
        </div>
      </div>

      <div id="ws-tabs-center" class="ws-tabs-center"></div>

      <div class="ws-top-right">
        <button type="button" id="ws-btn-back" class="ws-top-btn back hidden">← Lobby</button>
        <button type="button" id="ws-btn-focus" class="ws-top-btn" title="Masquer / restaurer les panneaux pour jouer en plein espace">⛶ Focus</button>
        <button type="button" id="ws-btn-reset" class="ws-top-btn" title="Réinitialiser la disposition des fenêtres">↺</button>
        <span id="ws-role-pill" class="ws-role-pill">JOUEUR</span>
        <button type="button" id="ws-btn-leave" class="ws-top-btn danger">Quitter</button>
      </div>
    </header>

    <div class="ws-body" id="ws-body">
      <aside id="ws-dock-left" class="ws-dock ws-dock-left"></aside>
      <div id="ws-split-left" class="ws-split-v"></div>

      <div class="ws-center-col" id="ws-center-col">
        <div id="ws-dock-top" class="ws-dock ws-dock-top"></div>
        <div id="ws-split-top" class="ws-split-h"></div>

        <main id="ws-stage" class="ws-stage">
          <div id="ws-stage-lobby" class="ws-stage-view"></div>
          <div id="ws-stage-game" class="ws-stage-view hidden">
            <div class="ws-game-header">
              <strong id="ws-game-title" style="color:#ffb703;font-size:1rem;"></strong>
              <span id="ws-game-sub" style="font-size:0.75rem;color:#94a3b8;"></span>
            </div>
            <div id="ws-stage-game-inner"></div>
          </div>
        </main>

        <div id="ws-split-bottom" class="ws-split-h"></div>
        <div id="ws-dock-bottom" class="ws-dock ws-dock-bottom"></div>
      </div>

      <div id="ws-split-right" class="ws-split-v"></div>
      <aside id="ws-dock-right" class="ws-dock ws-dock-right"></aside>
    </div>

    <div id="ws-float-layer"></div>

    <div id="ws-drop-overlay" class="ws-drop-overlay">
      <div class="ws-drop-zone ws-dz-left"   data-dz="left">⬅️ Ancrer à Gauche</div>
      <div class="ws-drop-zone ws-dz-right"  data-dz="right">Ancrer à Droite ➡️</div>
      <div class="ws-drop-zone ws-dz-top"    data-dz="top">⬆️ Ancrer en Haut</div>
      <div class="ws-drop-zone ws-dz-bottom" data-dz="bottom">⬇️ Ancrer en Bas</div>
      <div class="ws-drop-zone ws-dz-float"  data-dz="floating">⧉ Fenêtre Flottante</div>
    </div>
    <div id="ws-drag-ghost" class="ws-drag-ghost"></div>

    <nav id="ws-mobile-bar" class="ws-mobile-bar">
      <button type="button" class="ws-mob-tab active" data-mtab="games">
        <span class="m-ic">🎮</span><span>Jeux</span>
      </button>
    </nav>
  `;
  document.body.appendChild(appEl);

  const docks = {
    left:   appEl.querySelector("#ws-dock-left"),
    right:  appEl.querySelector("#ws-dock-right"),
    top:    appEl.querySelector("#ws-dock-top"),
    bottom: appEl.querySelector("#ws-dock-bottom"),
    floating: appEl.querySelector("#ws-float-layer")
  };
  const splits = {
    left:   appEl.querySelector("#ws-split-left"),
    right:  appEl.querySelector("#ws-split-right"),
    top:    appEl.querySelector("#ws-split-top"),
    bottom: appEl.querySelector("#ws-split-bottom")
  };

  const tabsCenter = appEl.querySelector("#ws-tabs-center");
  const mobileBar = appEl.querySelector("#ws-mobile-bar");
  const stageEl = appEl.querySelector("#ws-stage");
  const stageLobbyEl = appEl.querySelector("#ws-stage-lobby");
  const stageGameEl = appEl.querySelector("#ws-stage-game");
  const stageGameInner = appEl.querySelector("#ws-stage-game-inner");
  const elGameTitle = appEl.querySelector("#ws-game-title");
  const elRoomCode = appEl.querySelector("#ws-room-code");
  const elRolePill = appEl.querySelector("#ws-role-pill");
  const btnBack = appEl.querySelector("#ws-btn-back");
  const btnFocus = appEl.querySelector("#ws-btn-focus");
  const btnReset = appEl.querySelector("#ws-btn-reset");
  const btnLeave = appEl.querySelector("#ws-btn-leave");
  const dropOverlay = appEl.querySelector("#ws-drop-overlay");
  const dragGhost = appEl.querySelector("#ws-drag-ghost");

  function saveLayout() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(layout)); } catch {}
  }

  function updatePanelSizeAttrs(panelEl, bodyEl) {
    if (!panelEl || !bodyEl || panelEl.classList.contains("ws-hidden-keepalive")) return;
    const h = bodyEl.clientHeight;
    const w = bodyEl.clientWidth;
    if (h <= 0 || w <= 0) return;

    const hCat = h < 92 ? "mini" : (h < 190 ? "compact" : (h < 310 ? "medium" : "full"));
    const wCat = w < 285 ? "narrow" : (w < 500 ? "normal" : "wide");
    if (panelEl.dataset.h !== hCat) panelEl.dataset.h = hCat;
    if (panelEl.dataset.w !== wCat) panelEl.dataset.w = wCat;
  }

  // --- ENREGISTREMENT D'UN PANNEAU ---
  function registerPanel({ id, title, shortTitle, icon, color = "#38bdf8", contentEl, onOpenChange = null }) {
    if (!layout.panels[id]) {
      layout.panels[id] = { open: false, dock: "right", order: 9, weight: 0.5, mini: false, customH: 0, x: 120, y: 120, w: 340, h: 320 };
    }

    // 1. Carte Panneau Premiere Pro
    const panelEl = document.createElement("section");
    panelEl.className = "ws-panel";
    panelEl.dataset.pid = id;
    panelEl.style.setProperty("--pc", color);
    panelEl.innerHTML = `
      <div class="ws-panel-head" data-drag-pid="${id}">
        <div class="ws-panel-title">
          <span class="ws-grip">⠿</span>
          <span>${icon}</span>
          <span>${title}</span>
        </div>
        <div class="ws-panel-ctrls">
          <button type="button" class="ws-pbtn" data-p-mini="${id}" title="Réduire en mini-barre / Restaurer">—</button>
          <button type="button" class="ws-pbtn" data-p-float="${id}" title="Détacher en fenêtre flottante / Ancrer">⧉</button>
          <button type="button" class="ws-pbtn" data-p-close="${id}" title="Masquer (rouvrir en haut)">✕</button>
        </div>
      </div>
      <div class="ws-panel-body"></div>
      <div class="ws-bottom-resizer" data-bresize="${id}"></div>
      <div class="ws-float-resizer" data-fresize="${id}"></div>
    `;

    const bodyEl = panelEl.querySelector(".ws-panel-body");
    if (contentEl) bodyEl.appendChild(contentEl);

    // Observer pour adapter automatiquement l'UI selon la largeur & hauteur du panneau
    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(() => updatePanelSizeAttrs(panelEl, bodyEl));
      ro.observe(bodyEl);
      roMap.set(id, ro);
    }

    // 2. Bouton onglet dans la barre du haut (Desktop)
    const tabBtn = document.createElement("button");
    tabBtn.type = "button";
    tabBtn.className = "ws-tab-btn";
    tabBtn.style.setProperty("--tc", color);
    tabBtn.innerHTML = `<span>${icon} ${shortTitle || title}</span><span class="ws-tab-badge hidden"></span>`;
    tabBtn.addEventListener("click", () => togglePanel(id));
    tabsCenter.appendChild(tabBtn);

    // 3. Bouton onglet dans la barre du bas (Téléphone)
    const mobBtn = document.createElement("button");
    mobBtn.type = "button";
    mobBtn.className = "ws-mob-tab";
    mobBtn.dataset.mtab = id;
    mobBtn.innerHTML = `<span class="m-ic">${icon}</span><span>${shortTitle || title}</span><span class="ws-mob-dot hidden"></span>`;
    mobBtn.addEventListener("click", () => setMobileTab(id));
    mobileBar.appendChild(mobBtn);

    panelMeta.set(id, { id, title, shortTitle: shortTitle || title, icon, color, el: panelEl, bodyEl, tabBtn, mobBtn, onOpenChange });

    // Événements du header de panneau
    panelEl.querySelector(`[data-p-close="${id}"]`).addEventListener("click", (e) => {
      e.stopPropagation();
      setPanelOpen(id, false);
    });
    panelEl.querySelector(`[data-p-mini="${id}"]`).addEventListener("click", (e) => {
      e.stopPropagation();
      layout.panels[id].mini = !layout.panels[id].mini;
      layout.panels[id].customH = 0;
      saveLayout();
      applyLayout();
    });
    panelEl.querySelector(`[data-p-float="${id}"]`).addEventListener("click", (e) => {
      e.stopPropagation();
      const cfg = layout.panels[id];
      if (cfg.dock === "floating") {
        cfg.dock = cfg.lastDock || "right";
      } else {
        cfg.lastDock = cfg.dock;
        cfg.dock = "floating";
        cfg.x = Math.max(24, Math.min(window.innerWidth - (cfg.w || 340) - 24, cfg.x || 160));
        cfg.y = Math.max(66, Math.min(window.innerHeight - (cfg.h || 300) - 24, cfg.y || 90));
      }
      saveLayout();
      applyLayout();
    });

    panelEl.addEventListener("pointerdown", () => {
      if (layout.panels[id]?.dock === "floating") {
        panelEl.style.zIndex = String(++topZ);
      }
    });

    wirePanelDrag(id, panelEl.querySelector(".ws-panel-head"));
    wireFloatResize(id, panelEl.querySelector(".ws-float-resizer"));
    wireSoloBottomResize(id, panelEl.querySelector(".ws-bottom-resizer"));

    // Monte initialement dans son dock (ne sera déplacé QUE si l'utilisateur change de dock !)
    const targetDock = docks[layout.panels[id].dock] || docks.right;
    targetDock.appendChild(panelEl);
    applyLayout();
  }

  function setPanelBadge(id, text, isGreen = false) {
    const meta = panelMeta.get(id);
    if (!meta) return;
    const tb = meta.tabBtn.querySelector(".ws-tab-badge");
    const mb = meta.mobBtn.querySelector(".ws-mob-dot");
    const show = Boolean(text);
    [tb, mb].forEach((b) => {
      if (!b) return;
      b.textContent = text || "";
      b.classList.toggle("hidden", !show);
      b.classList.toggle("green", Boolean(isGreen));
    });
  }

  function setPanelOpen(id, open) {
    const cfg = layout.panels[id];
    if (!cfg) return;
    if (isMobile) {
      setMobileTab(open ? id : "games");
      return;
    }
    focusMode = false;
    preFocusOpenMap = null;
    btnFocus.classList.remove("active");
    cfg.open = Boolean(open);
    if (cfg.open && cfg.dock === "floating") {
      const m = panelMeta.get(id);
      if (m) m.el.style.zIndex = String(++topZ);
    }
    saveLayout();
    applyLayout();
    panelMeta.get(id)?.onOpenChange?.(cfg.open);
  }

  function togglePanel(id) {
    if (isMobile) {
      setMobileTab(mobileTab === id ? "games" : id);
      return;
    }
    const cur = Boolean(layout.panels[id]?.open);
    setPanelOpen(id, !cur);
  }

  function setMobileTab(tabId) {
    mobileTab = tabId || "games";
    mobileBar.querySelectorAll(".ws-mob-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.mtab === mobileTab);
    });
    applyLayout();
    panelMeta.forEach((m, pid) => {
      m.onOpenChange?.(mobileTab === pid);
    });
  }

  // --- DRAG & DROP DES FENÊTRES (FAÇON PREMIERE PRO) ---
  function wirePanelDrag(pid, headEl) {
    headEl.addEventListener("pointerdown", (e) => {
      if (isMobile || e.target.closest("button")) return;
      e.preventDefault();
      const meta = panelMeta.get(pid);
      const cfg = layout.panels[pid];
      if (!meta || !cfg) return;

      const startX = e.clientX, startY = e.clientY;
      const startLeft = cfg.x || 120, startTop = cfg.y || 90;
      let startedDrag = false;
      let hoveredDock = null;

      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!startedDrag && Math.hypot(dx, dy) < 8) return;
        startedDrag = true;

        // Si flottant et pas sur une zone d'ancrage -> déplace en direct
        if (cfg.dock === "floating") {
          cfg.x = Math.max(8, Math.min(window.innerWidth - 120, startLeft + dx));
          cfg.y = Math.max(56, Math.min(window.innerHeight - 60, startTop + dy));
          meta.el.style.left = `${cfg.x}px`;
          meta.el.style.top = `${cfg.y}px`;
        }

        dropOverlay.classList.add("show");
        dragGhost.style.display = "block";
        dragGhost.textContent = `${meta.icon} ${meta.title}`;
        dragGhost.style.left = `${ev.clientX}px`;
        dragGhost.style.top = `${ev.clientY}px`;

        hoveredDock = null;
        dropOverlay.querySelectorAll(".ws-drop-zone").forEach((dz) => {
          const r = dz.getBoundingClientRect();
          const inside = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
          dz.classList.toggle("hover", inside);
          if (inside) hoveredDock = dz.dataset.dz;
        });
      };

      const onUp = (ev) => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        dropOverlay.classList.remove("show");
        dragGhost.style.display = "none";
        dropOverlay.querySelectorAll(".ws-drop-zone").forEach((dz) => dz.classList.remove("hover"));

        if (!startedDrag) return;

        if (hoveredDock) {
          if (hoveredDock === "floating") {
            cfg.lastDock = cfg.dock !== "floating" ? cfg.dock : (cfg.lastDock || "right");
            cfg.dock = "floating";
            cfg.x = Math.max(12, Math.min(window.innerWidth - (cfg.w || 340) - 12, ev.clientX - (cfg.w || 340) / 2));
            cfg.y = Math.max(58, Math.min(window.innerHeight - 120, ev.clientY - 16));
            meta.el.style.zIndex = String(++topZ);
          } else {
            // Détermine l'ordre (haut/bas ou gauche/droite) dans le dock cible
            const dockEl = docks[hoveredDock];
            const rect = dockEl.getBoundingClientRect();
            const isVertical = hoveredDock === "left" || hoveredDock === "right";
            const relPos = isVertical
              ? (rect.height > 20 ? (ev.clientY - rect.top) / rect.height : 0.5)
              : (rect.width > 20 ? (ev.clientX - rect.left) / rect.width : 0.5);

            cfg.dock = hoveredDock;
            cfg.customH = 0;
            cfg.order = relPos < 0.5 ? -1 : 99;
            normalizeDockOrders(hoveredDock);
          }
          saveLayout();
          applyLayout();
        } else if (cfg.dock === "floating") {
          saveLayout();
        }
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });
  }

  function normalizeDockOrders(dockName) {
    const ids = Object.keys(layout.panels)
      .filter((id) => layout.panels[id].dock === dockName)
      .sort((a, b) => (layout.panels[a].order || 0) - (layout.panels[b].order || 0));
    ids.forEach((id, idx) => { layout.panels[id].order = idx; });
  }

  // --- REDIMENSIONNEMENT L×H D'UNE FENÊTRE FLOTTANTE ---
  function wireFloatResize(pid, handleEl) {
    handleEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const cfg = layout.panels[pid];
      const meta = panelMeta.get(pid);
      if (!cfg || !meta) return;
      const startX = e.clientX, startY = e.clientY;
      const startW = meta.el.offsetWidth, startH = meta.el.offsetHeight;
      cfg.mini = false;

      const onMove = (ev) => {
        cfg.w = Math.max(210, Math.min(window.innerWidth - 40, startW + (ev.clientX - startX)));
        cfg.h = Math.max(82, Math.min(window.innerHeight - 70, startH + (ev.clientY - startY)));
        meta.el.style.width = `${cfg.w}px`;
        meta.el.style.height = `${cfg.h}px`;
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        saveLayout();
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });
  }

  // --- REDIMENSIONNEMENT HAUTEUR D'UN PANNEAU SOLO DANS DOCK GAUCHE/DROITE ---
  function wireSoloBottomResize(pid, handleEl) {
    handleEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const cfg = layout.panels[pid];
      const meta = panelMeta.get(pid);
      if (!cfg || !meta) return;
      const startY = e.clientY;
      const startH = meta.el.offsetHeight;
      cfg.mini = false;

      const onMove = (ev) => {
        const nextH = Math.max(84, Math.min(window.innerHeight - 90, startH + (ev.clientY - startY)));
        cfg.customH = nextH;
        meta.el.style.flex = `0 0 ${nextH}px`;
        meta.el.style.height = `${nextH}px`;
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        saveLayout();
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });
    handleEl.addEventListener("dblclick", () => {
      layout.panels[pid].customH = 0;
      saveLayout();
      applyLayout();
    });
  }

  // --- SPLITTERS EXTERNES DES 4 DOCKS ---
  function wireOuterSplitter(side, splitEl) {
    splitEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      splitEl.classList.add("active");
      const startX = e.clientX, startY = e.clientY;
      const startSize = layout.dockSizes[side];

      const onMove = (ev) => {
        let next = startSize;
        if (side === "left") next = startSize + (ev.clientX - startX);
        else if (side === "right") next = startSize - (ev.clientX - startX);
        else if (side === "top") next = startSize + (ev.clientY - startY);
        else if (side === "bottom") next = startSize - (ev.clientY - startY);

        if (side === "left" || side === "right") {
          next = Math.max(195, Math.min(Math.round(window.innerWidth * 0.44), next));
          layout.dockSizes[side] = next;
          docks[side].style.width = `${next}px`;
        } else {
          next = Math.max(76, Math.min(Math.round(window.innerHeight * 0.45), next));
          layout.dockSizes[side] = next;
          docks[side].style.height = `${next}px`;
        }
      };
      const onUp = () => {
        splitEl.classList.remove("active");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        saveLayout();
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });
  }

  wireOuterSplitter("left", splits.left);
  wireOuterSplitter("right", splits.right);
  wireOuterSplitter("top", splits.top);
  wireOuterSplitter("bottom", splits.bottom);

  // --- SPLITTERS INTERNES ENTRE 2 PANNEAUX EMPILÉS DANS UN MÊME DOCK ---
  function createInnerSplitter(dockName, idA, idB) {
    const isVert = dockName === "left" || dockName === "right";
    const el = document.createElement("div");
    el.className = isVert ? "ws-inner-split-h" : "ws-inner-split-v";

    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      el.classList.add("active");
      const pA = panelMeta.get(idA)?.el;
      const pB = panelMeta.get(idB)?.el;
      const cfgA = layout.panels[idA], cfgB = layout.panels[idB];
      if (!pA || !pB || !cfgA || !cfgB) return;

      cfgA.mini = false; cfgB.mini = false;
      cfgA.customH = 0; cfgB.customH = 0;
      pA.classList.remove("is-mini"); pB.classList.remove("is-mini");

      const startPos = isVert ? e.clientY : e.clientX;
      const sizeA0 = isVert ? pA.offsetHeight : pA.offsetWidth;
      const sizeB0 = isVert ? pB.offsetHeight : pB.offsetWidth;
      const totalPx = Math.max(160, sizeA0 + sizeB0);
      const totalW = (cfgA.weight || 0.5) + (cfgB.weight || 0.5);

      const onMove = (ev) => {
        const delta = (isVert ? ev.clientY : ev.clientX) - startPos;
        const minPx = isVert ? 78 : 160;
        const newA = Math.max(minPx, Math.min(totalPx - minPx, sizeA0 + delta));
        const ratioA = newA / totalPx;
        cfgA.weight = Math.max(0.08, totalW * ratioA);
        cfgB.weight = Math.max(0.08, totalW * (1 - ratioA));
        pA.style.flex = `${cfgA.weight} 1 0px`;
        pB.style.flex = `${cfgB.weight} 1 0px`;
      };
      const onUp = () => {
        el.classList.remove("active");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        saveLayout();
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });
    return el;
  }

  // --- APPLICATION DE LA DISPOSITION (SANS RECHARGER L'IFRAME YOUTUBE !) ---
  function applyLayout() {
    appEl.classList.toggle("ws-mobile", isMobile);

    // 1. MODE TÉLÉPHONE : 1 seul onglet visible en plein écran, zéro démontage DOM !
    if (isMobile) {
      ["left", "right", "top", "bottom"].forEach((d) => {
        docks[d].classList.add("ws-dock-empty");
        splits[d].classList.add("hidden");
      });
      stageEl.classList.toggle("ws-mob-stage-hidden", mobileTab !== "games");

      panelMeta.forEach((meta, pid) => {
        const active = mobileTab === pid;
        meta.el.classList.remove("ws-floating", "is-mini", "ws-solo-resizable");
        meta.el.classList.toggle("ws-mob-active", active);
        meta.el.classList.toggle("ws-hidden-keepalive", !active);
        meta.el.style.flex = "";
        meta.el.style.width = "";
        meta.el.style.height = "";
        meta.el.style.left = "";
        meta.el.style.top = "";
        if (active) {
          requestAnimationFrame(() => updatePanelSizeAttrs(meta.el, meta.bodyEl));
        }
      });
      return;
    }

    // 2. MODE DESKTOP PREMIERE PRO
    stageEl.classList.remove("ws-mob-stage-hidden");

    const byDock = { left: [], right: [], top: [], bottom: [], floating: [] };
    panelMeta.forEach((meta, pid) => {
      const cfg = layout.panels[pid];
      meta.el.classList.remove("ws-mob-active");
      meta.tabBtn.classList.toggle("is-open", Boolean(cfg.open));
      meta.el.querySelector(`[data-p-mini="${pid}"]`)?.classList.toggle("active", Boolean(cfg.mini));
      meta.el.querySelector(`[data-p-float="${pid}"]`)?.classList.toggle("active", cfg.dock === "floating");

      const dk = byDock[cfg.dock] ? cfg.dock : "right";
      if (cfg.open) byDock[dk].push(pid);
    });

    // Place chaque panneau dans son dock UNIQUEMENT s'il a changé de parent (protège l'iframe YouTube)
    ["left", "right", "top", "bottom"].forEach((dk) => {
      const dockEl = docks[dk];
      const openIds = byDock[dk].sort((a, b) => (layout.panels[a].order || 0) - (layout.panels[b].order || 0));

      // Retire les anciens splitters internes sans toucher aux panneaux eux-mêmes
      dockEl.querySelectorAll(".ws-inner-split-h, .ws-inner-split-v").forEach((s) => s.remove());

      // Déplace les panneaux ouverts qui viennent d'un autre dock
      openIds.forEach((pid) => {
        const el = panelMeta.get(pid).el;
        if (el.parentElement !== dockEl) {
          dockEl.appendChild(el);
        }
      });

      // Vérifie l'ordre des panneaux ouverts (réordonne seulement si nécessaire)
      const currentOpenChildren = Array.from(dockEl.children).filter((ch) => ch.classList.contains("ws-panel") && openIds.includes(ch.dataset.pid));
      const orderMatches = currentOpenChildren.length === openIds.length && currentOpenChildren.every((ch, i) => ch.dataset.pid === openIds[i]);
      if (!orderMatches) {
        openIds.forEach((pid) => dockEl.appendChild(panelMeta.get(pid).el));
      }

      // Insère les splitters internes entre les panneaux ouverts
      for (let i = 0; i < openIds.length - 1; i++) {
        const sp = createInnerSplitter(dk, openIds[i], openIds[i + 1]);
        const nextPanelEl = panelMeta.get(openIds[i + 1]).el;
        dockEl.insertBefore(sp, nextPanelEl);
      }

      // Applique styles des panneaux ouverts
      const isSide = dk === "left" || dk === "right";
      openIds.forEach((pid) => {
        const meta = panelMeta.get(pid);
        const cfg = layout.panels[pid];
        meta.el.classList.remove("ws-hidden-keepalive", "ws-floating");
        meta.el.classList.toggle("is-mini", Boolean(cfg.mini));
        meta.el.classList.toggle("ws-solo-resizable", isSide && openIds.length === 1);
        meta.el.style.left = "";
        meta.el.style.top = "";
        meta.el.style.width = "";

        if (cfg.mini) {
          meta.el.style.flex = "";
          meta.el.style.height = "";
        } else if (isSide && openIds.length === 1 && cfg.customH > 0) {
          meta.el.style.flex = `0 0 ${cfg.customH}px`;
          meta.el.style.height = `${cfg.customH}px`;
        } else {
          meta.el.style.height = "";
          meta.el.style.flex = `${cfg.weight || 0.5} 1 0px`;
        }
      });

      // Dimensionne le dock (ou 0px si vide)
      const isEmpty = openIds.length === 0;
      dockEl.classList.toggle("ws-dock-empty", isEmpty);
      splits[dk].classList.toggle("hidden", isEmpty);
      if (!isEmpty) {
        if (isSide) {
          dockEl.style.width = `${layout.dockSizes[dk]}px`;
          dockEl.style.height = "";
        } else {
          dockEl.style.height = `${layout.dockSizes[dk]}px`;
          dockEl.style.width = "";
        }
      }
    });

    // Panneaux flottants ouverts
    byDock.floating.forEach((pid) => {
      const meta = panelMeta.get(pid);
      const cfg = layout.panels[pid];
      if (meta.el.parentElement !== docks.floating) docks.floating.appendChild(meta.el);
      meta.el.classList.remove("ws-hidden-keepalive", "ws-solo-resizable");
      meta.el.classList.add("ws-floating");
      meta.el.classList.toggle("is-mini", Boolean(cfg.mini));
      meta.el.style.flex = "";
      meta.el.style.left = `${Math.max(8, Math.min(window.innerWidth - 180, cfg.x || 140))}px`;
      meta.el.style.top = `${Math.max(56, Math.min(window.innerHeight - 90, cfg.y || 86))}px`;
      meta.el.style.width = `${cfg.w || 340}px`;
      meta.el.style.height = cfg.mini ? "" : `${cfg.h || 320}px`;
    });

    // Panneaux fermés : restent dans leur parent actuel mais classés ws-hidden-keepalive (zéro reload YouTube !)
    panelMeta.forEach((meta, pid) => {
      if (!layout.panels[pid].open) {
        meta.el.classList.add("ws-hidden-keepalive");
        meta.el.classList.remove("ws-floating", "is-mini", "ws-solo-resizable");
      }
    });

    requestAnimationFrame(() => {
      panelMeta.forEach((meta) => updatePanelSizeAttrs(meta.el, meta.bodyEl));
    });
  }

  // --- BOUTONS TOPBAR ---
  btnFocus.addEventListener("click", () => {
    if (isMobile) return;
    if (!focusMode) {
      preFocusOpenMap = {};
      Object.keys(layout.panels).forEach((id) => {
        preFocusOpenMap[id] = layout.panels[id].open;
        layout.panels[id].open = false;
      });
      focusMode = true;
    } else {
      Object.keys(layout.panels).forEach((id) => {
        layout.panels[id].open = preFocusOpenMap ? Boolean(preFocusOpenMap[id]) : true;
      });
      focusMode = false;
    }
    btnFocus.classList.toggle("active", focusMode);
    applyLayout();
  });

  btnReset.addEventListener("click", () => {
    focusMode = false;
    preFocusOpenMap = null;
    btnFocus.classList.remove("active");
    layout = createDefaultLayout();
    saveLayout();
    applyLayout();
  });

  btnBack.addEventListener("click", () => onBackLobby?.());
  btnLeave.addEventListener("click", () => onLeave?.());

  mobileBar.querySelector('[data-mtab="games"]').addEventListener("click", () => setMobileTab("games"));

  // Détection responsive Desktop <-> Téléphone
  const mq = window.matchMedia("(max-width: 820px)");
  const onMqChange = (e) => {
    isMobile = e.matches;
    applyLayout();
  };
  mq.addEventListener?.("change", onMqChange);

  // --- API PUBLIQUE ---
  return {
    registerPanel,
    setPanelBadge,
    setPanelOpen,
    togglePanel,
    setMobileTab,

    show() {
      appEl.classList.remove("hidden");
      document.body.classList.add("ws-active");
      applyLayout();
    },
    hide() {
      appEl.classList.add("hidden");
      document.body.classList.remove("ws-active");
    },
    setRoomInfo({ roomCode, isHost }) {
      if (roomCode !== undefined) elRoomCode.textContent = roomCode;
      elRolePill.textContent = isHost ? "👑 HÔTE" : "JOUEUR";
      btnBack.classList.toggle("hidden", !(currentMode === "game" && isHost));
    },
    setMode(mode, { gameTitle = "", isHost = false } = {}) {
      currentMode = mode;
      stageLobbyEl.classList.toggle("hidden", mode !== "lobby");
      stageGameEl.classList.toggle("hidden", mode !== "game");
      if (gameTitle) elGameTitle.textContent = gameTitle;
      btnBack.classList.toggle("hidden", !(mode === "game" && isHost));
      if (isMobile && mode === "game") {
        setMobileTab("games");
      }
    },
    getLobbyStage: () => stageLobbyEl,
    getGameStageHost: () => stageGameInner
  };
}
