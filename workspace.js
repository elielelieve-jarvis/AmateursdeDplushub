// =========================================================
// FENÊTRES FLOTTANTES NÉON FAÇON WINDOWS + ONGLETS TÉLÉPHONE
// Superposition & priorité de calque • Redimensionnement L×H • Compact auto • Zéro coupure audio
// =========================================================

const STORAGE_KEY = "dplus_neon_windows_v1";

function loadSavedState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (raw && typeof raw === "object") return raw;
  } catch {}
  return {};
}

function injectWindowStyles() {
  if (document.getElementById("dplus-neon-win-css")) return;
  const st = document.createElement("style");
  st.id = "dplus-neon-win-css";
  st.textContent = `
    /* Empêche les iframes (YouTube) de capturer la souris pendant un drag/resize */
    body.nw-interacting iframe { pointer-events: none !important; }
    body.nw-interacting { user-select: none !important; -webkit-user-select: none !important; }

    /* Boutons d'onglets néon dans la barre du haut originale */
    .nw-top-btn {
      position: relative;
      display: inline-flex; align-items: center; gap: 6px;
      padding: 6px 11px; border-radius: 99px;
      background: rgba(10, 14, 28, 0.86);
      border: 1.5px solid color-mix(in srgb, var(--wc, #00d4ff) 52%, rgba(255,255,255,0.18));
      color: #e2e8f0; font-size: 0.8rem; font-weight: 800;
      cursor: pointer; white-space: nowrap; transition: 0.14s;
    }
    .nw-top-btn:hover {
      border-color: var(--wc, #00d4ff); color: #ffffff;
      box-shadow: 0 0 12px color-mix(in srgb, var(--wc, #00d4ff) 38%, transparent);
    }
    .nw-top-btn.is-open {
      background: color-mix(in srgb, var(--wc, #00d4ff) 22%, rgba(10, 14, 28, 0.96));
      border-color: var(--wc, #00d4ff); color: #ffffff;
      box-shadow: 0 0 16px color-mix(in srgb, var(--wc, #00d4ff) 45%, transparent);
    }
    .nw-top-btn.is-alert {
      border-color: #facc15 !important; color: #fef08a !important;
      animation: nwPulse 0.9s infinite alternate;
    }
    @keyframes nwPulse { from { transform: scale(1); } to { transform: scale(1.04); } }

    .nw-badge {
      display: inline-flex; align-items: center; justify-content: center;
      min-width: 17px; height: 17px; padding: 0 5px; border-radius: 99px;
      font-size: 0.66rem; font-weight: 900;
      background: #ff006e; color: #ffffff;
    }
    .nw-badge.green { background: #22c55e; color: #052e16; }
    .nw-badge.hidden { display: none; }

    /* === FENÊTRE BULLE NÉON FLOTTANTE (STYLE WINDOWS) === */
    .nw-win {
      position: fixed;
      display: flex; flex-direction: column;
      background: rgba(9, 12, 24, 0.94);
      backdrop-filter: blur(14px);
      border-radius: 18px;
      border: 1.5px solid color-mix(in srgb, var(--wc, #00d4ff) 55%, rgba(255,255,255,0.16));
      box-shadow:
        0 14px 38px rgba(0, 0, 0, 0.68),
        0 0 16px color-mix(in srgb, var(--wc, #00d4ff) 18%, transparent);
      overflow: hidden;
      transition: box-shadow 0.14s ease, border-color 0.14s ease;
    }
    .nw-win.focused {
      border-color: var(--wc, #00d4ff);
      box-shadow:
        0 20px 54px rgba(0, 0, 0, 0.8),
        0 0 26px color-mix(in srgb, var(--wc, #00d4ff) 44%, transparent),
        inset 0 0 0 1px color-mix(in srgb, var(--wc, #00d4ff) 25%, transparent);
    }

    /* Fermée MAIS vivante dans le DOM -> zéro coupure YouTube / Vocal ! */
    .nw-win.nw-keepalive {
      left: -9999px !important;
      top: 0 !important;
      width: 320px !important;
      height: 200px !important;
      opacity: 0.001 !important;
      pointer-events: none !important;
      z-index: -1 !important;
    }

    .nw-head {
      height: 38px; min-height: 38px;
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 0 11px;
      background: linear-gradient(90deg,
        color-mix(in srgb, var(--wc, #00d4ff) 20%, rgba(14, 19, 36, 0.98)),
        rgba(12, 16, 30, 0.96)
      );
      border-bottom: 1px solid color-mix(in srgb, var(--wc, #00d4ff) 32%, rgba(255,255,255,0.08));
      cursor: grab; user-select: none; touch-action: none;
    }
    .nw-head:active { cursor: grabbing; }
    .nw-title {
      display: flex; align-items: center; gap: 7px; min-width: 0;
      font-size: 0.83rem; font-weight: 900; color: #ffffff;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .nw-title-dot {
      width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0;
      background: var(--wc, #00d4ff);
      box-shadow: 0 0 10px var(--wc, #00d4ff);
    }
    .nw-ctrls { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
    .nw-cbtn {
      width: 24px; height: 24px; border-radius: 50%; padding: 0;
      display: inline-flex; align-items: center; justify-content: center;
      background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16);
      color: #cbd5e1; font-size: 0.74rem; font-weight: 900; cursor: pointer; transition: 0.12s;
    }
    .nw-cbtn:hover { background: rgba(255,255,255,0.2); color: #ffffff; }
    .nw-cbtn.active { background: var(--wc, #00d4ff); border-color: #ffffff; color: #090b14; }
    .nw-cbtn.close:hover { background: #ef4444; border-color: #fca5a5; color: #ffffff; }

    .nw-body {
      flex: 1; min-height: 0; min-width: 0;
      overflow-y: auto; overflow-x: hidden;
      display: flex; flex-direction: column;
      position: relative;
    }

    /* Poignées de redimensionnement Windows (droite, gauche, bas, coins) */
    .nw-rz { position: absolute; z-index: 20; touch-action: none; }
    .nw-rz-e  { top: 38px; right: 0; bottom: 14px; width: 7px; cursor: ew-resize; }
    .nw-rz-w  { top: 38px; left: 0;  bottom: 14px; width: 7px; cursor: ew-resize; }
    .nw-rz-s  { left: 14px; right: 14px; bottom: 0; height: 7px; cursor: ns-resize; }
    .nw-rz-se {
      right: 0; bottom: 0; width: 18px; height: 18px; cursor: nwse-resize;
      background: linear-gradient(135deg, transparent 52%, color-mix(in srgb, var(--wc, #00d4ff) 75%, #fff) 56%, transparent 86%);
      border-bottom-right-radius: 17px;
    }
    .nw-rz-sw { left: 0; bottom: 0; width: 16px; height: 16px; cursor: nesw-resize; }

    /* =========================================================
       ADAPTATION DU CONTENU SELON LA TAILLE ÉTIRÉE (L × H)
       ========================================================= */
    .nw-body .mus-drawer,
    .nw-body .voc-drawer,
    .nw-body .cht-drawer {
      position: static !important;
      top: auto !important; right: auto !important;
      width: 100% !important; max-width: none !important;
      height: 100% !important; max-height: none !important;
      opacity: 1 !important; pointer-events: auto !important;
      transform: none !important;
      border: 0 !important; border-radius: 0 !important;
      box-shadow: none !important; background: transparent !important;
      padding: 10px !important;
      overflow-y: auto !important;
    }
    .nw-body #mus-close,
    .nw-body #voc-close,
    .nw-body #cht-close { display: none !important; }
    .nw-body .mus-head > strong,
    .nw-body .voc-head > strong,
    .nw-body .cht-head > strong { display: none !important; }

    /* --- 1. MUSIQUE YOUTUBE ADAPTATIVE (VIDÉO REPLIÉE SANS COUPER LE SON) --- */
    .nw-win[data-wid="music"][data-h="medium"] .mus-yt-wrap {
      max-height: 124px; aspect-ratio: auto; height: 116px;
    }
    .nw-win[data-wid="music"][data-h="compact"] .mus-yt-wrap,
    .nw-win[data-wid="music"][data-h="mini"] .mus-yt-wrap {
      position: fixed !important; left: -9999px !important; top: 0 !important;
      width: 240px !important; height: 135px !important;
      opacity: 0.001 !important; pointer-events: none !important;
    }
    .nw-win[data-wid="music"][data-h="compact"] .mus-head,
    .nw-win[data-wid="music"][data-h="compact"] #mus-dj-form,
    .nw-win[data-wid="music"][data-h="compact"] #mus-queue-wrap,
    .nw-win[data-wid="music"][data-h="compact"] .mus-drawer > div:nth-last-child(2),
    .nw-win[data-wid="music"][data-h="compact"] .mus-drawer > div:nth-last-child(3) {
      display: none !important;
    }
    /* Ultra-compact (mini) : uniquement Titre + ⏮ ▶/⏸ ⏭ + Volume */
    .nw-win[data-wid="music"][data-h="mini"] .mus-drawer {
      padding: 5px 8px !important; gap: 5px !important; overflow: hidden !important;
    }
    .nw-win[data-wid="music"][data-h="mini"] .mus-head,
    .nw-win[data-wid="music"][data-h="mini"] #mus-track-meta,
    .nw-win[data-wid="music"][data-h="mini"] .mus-seek-row,
    .nw-win[data-wid="music"][data-h="mini"] #mus-dj-form,
    .nw-win[data-wid="music"][data-h="mini"] #mus-queue-wrap,
    .nw-win[data-wid="music"][data-h="mini"] .mus-drawer > div:nth-last-child(2),
    .nw-win[data-wid="music"][data-h="mini"] .mus-drawer > div:nth-last-child(3) {
      display: none !important;
    }
    .nw-win[data-wid="music"][data-h="mini"] .mus-now {
      padding: 3px 6px !important; gap: 5px !important; background: transparent !important; border: 0 !important;
    }
    .nw-win[data-wid="music"][data-h="mini"] .mus-vol-box {
      padding: 4px 7px !important; font-size: 0.72rem !important;
    }
    .nw-win[data-wid="music"][data-h="mini"] .mus-vol-box > span:first-of-type { display: none; }

    /* --- 2. CHAT ADAPTATIF --- */
    .nw-win[data-wid="chat"][data-h="compact"] .cht-react-bar,
    .nw-win[data-wid="chat"][data-h="mini"] .cht-react-bar,
    .nw-win[data-wid="chat"][data-h="mini"] .cht-head { display: none !important; }
    .nw-win[data-wid="chat"][data-h="mini"] .cht-drawer { padding: 5px 7px !important; gap: 4px !important; }
    .nw-win[data-wid="chat"][data-h="mini"] .cht-msg { padding: 3px 6px !important; }

    /* --- 3. VOCAL ADAPTATIF --- */
    .nw-win[data-wid="voice"][data-h="compact"] .voc-mode-banner,
    .nw-win[data-wid="voice"][data-h="compact"] #voc-share-box,
    .nw-win[data-wid="voice"][data-h="compact"] .voc-peer-vol { display: none !important; }
    .nw-win[data-wid="voice"][data-h="mini"] .voc-drawer { padding: 5px 8px !important; gap: 5px !important; }
    .nw-win[data-wid="voice"][data-h="mini"] .voc-head,
    .nw-win[data-wid="voice"][data-h="mini"] .voc-mode-banner,
    .nw-win[data-wid="voice"][data-h="mini"] #voc-share-box,
    .nw-win[data-wid="voice"][data-h="mini"] #voc-leave-btn,
    .nw-win[data-wid="voice"][data-h="mini"] .voc-drawer > div:last-child { display: none !important; }

    /* --- 4. RECORDS / SCORES ADAPTATIF --- */
    .nw-body .sc-lobby-strip {
      margin: 0 !important; border: 0 !important; background: transparent !important;
      box-shadow: none !important; padding: 10px 12px !important; gap: 9px !important;
    }
    .nw-win[data-wid="scores"][data-w="narrow"] .sc-lobby-cards {
      grid-template-columns: 1fr !important;
    }
    .nw-win[data-wid="scores"][data-h="compact"] .sc-lobby-cards,
    .nw-win[data-wid="scores"][data-h="mini"] .sc-lobby-cards { display: none !important; }
    .nw-win[data-wid="scores"][data-h="mini"] .sc-trophy-strip { display: none !important; }

    /* =========================================================
       MODE APP TÉLÉPHONE (<= 820px) : BARRE D'ONGLETS EN BAS
       ========================================================= */
    .nw-mobile-bar { display: none; }

    @media (max-width: 820px) {
      body.nw-room-active { padding-bottom: 66px !important; }
      .nw-top-btn { display: none !important; }

      .nw-win.nw-mob-active {
        top: 0 !important; left: 0 !important; right: 0 !important; bottom: 60px !important;
        width: auto !important; height: auto !important;
        border-radius: 0 !important; border: 0 !important;
        z-index: 750 !important;
        background: rgba(8, 11, 22, 0.99) !important;
      }
      .nw-win .nw-rz,
      .nw-win [data-w-mini] { display: none !important; }
      .nw-win .nw-head { cursor: default; }

      .nw-mobile-bar.show {
        position: fixed; left: 0; right: 0; bottom: 0; height: 60px; z-index: 820;
        display: grid; grid-template-columns: repeat(5, 1fr);
        background: rgba(8, 11, 22, 0.97); backdrop-filter: blur(12px);
        border-top: 1.5px solid rgba(251, 86, 7, 0.45);
        box-shadow: 0 -6px 24px rgba(0, 0, 0, 0.6);
        padding-bottom: env(safe-area-inset-bottom, 0px);
      }
      .nw-mob-tab {
        position: relative;
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
        background: transparent; border: 0; color: #94a3b8;
        font-size: 0.65rem; font-weight: 800; cursor: pointer; padding: 4px 2px;
        -webkit-tap-highlight-color: transparent;
      }
      .nw-mob-tab .m-ic { font-size: 1.24rem; line-height: 1; }
      .nw-mob-tab.active {
        color: #ffffff;
        background: radial-gradient(circle at top, color-mix(in srgb, var(--wc, #fb5607) 26%, transparent), transparent 76%);
      }
      .nw-mob-tab.active::before {
        content: ""; position: absolute; top: 0; left: 18%; right: 18%; height: 2.5px;
        background: var(--wc, #fb5607); border-radius: 0 0 4px 4px;
        box-shadow: 0 0 10px var(--wc, #fb5607);
      }
      .nw-mob-dot {
        position: absolute; top: 5px; right: 16%;
        min-width: 15px; height: 15px; padding: 0 4px; border-radius: 99px;
        background: #ff006e; color: #ffffff; font-size: 0.6rem; font-weight: 900;
        display: inline-flex; align-items: center; justify-content: center;
      }
      .nw-mob-dot.green { background: #22c55e; color: #052e16; }
      .nw-mob-dot.hidden { display: none; }
    }
  `;
  document.head.appendChild(st);
}

export function createWindowManager() {
  injectWindowStyles();

  const saved = loadSavedState();
  const windows = new Map(); // id -> { id, title, shortTitle, icon, color, el, bodyEl, state, topBtns, mobBtn, onOpenChange }
  let zOrder = [];           // ordre de calque (du fond vers le premier plan)
  let roomActive = false;
  let isMobile = window.matchMedia("(max-width: 820px)").matches;
  let mobileTab = "games";

  // Barre d'onglets bas (mode téléphone uniquement)
  const mobileBar = document.createElement("nav");
  mobileBar.className = "nw-mobile-bar";
  mobileBar.innerHTML = `
    <button type="button" class="nw-mob-tab active" data-mtab="games" style="--wc:#fb5607;">
      <span class="m-ic">🎮</span><span>Jeux</span>
    </button>
  `;
  document.body.appendChild(mobileBar);
  mobileBar.querySelector('[data-mtab="games"]').addEventListener("click", () => setMobileTab("games"));

  function saveAll() {
    const out = {};
    windows.forEach((w, id) => {
      out[id] = {
        open: Boolean(w.state.open),
        mini: Boolean(w.state.mini),
        x: Math.round(w.state.x),
        y: Math.round(w.state.y),
        w: Math.round(w.state.w),
        h: Math.round(w.state.h),
        prevH: Math.round(w.state.prevH || w.state.h)
      };
    });
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(out)); } catch {}
  }

  function clampRect(st) {
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    st.w = Math.max(215, Math.min(vw - 24, st.w || 350));
    st.h = Math.max(88, Math.min(vh - 48, st.h || 340));
    st.x = Math.max(8, Math.min(vw - Math.min(st.w, 160) - 8, st.x ?? 40));
    st.y = Math.max(12, Math.min(vh - 64, st.y ?? 76));
  }

  function updateSizeCategory(winObj) {
    if (!winObj || winObj.el.classList.contains("nw-keepalive")) return;
    const h = winObj.bodyEl.clientHeight;
    const w = winObj.bodyEl.clientWidth;
    if (h <= 0 || w <= 0) return;

    const hCat = h < 92 ? "mini" : (h < 195 ? "compact" : (h < 315 ? "medium" : "full"));
    const wCat = w < 290 ? "narrow" : (w < 500 ? "normal" : "wide");
    if (winObj.el.dataset.h !== hCat) winObj.el.dataset.h = hCat;
    if (winObj.el.dataset.w !== wCat) winObj.el.dataset.w = wCat;
  }

  function applyZOrder() {
    // Normalise les z-index entre 700 et 720 -> toujours sous les modales (1000+) !
    const topId = zOrder[zOrder.length - 1] || null;
    zOrder.forEach((id, idx) => {
      const w = windows.get(id);
      if (!w) return;
      if (!w.el.classList.contains("nw-keepalive")) {
        w.el.style.zIndex = String(700 + idx);
      }
      w.el.classList.toggle("focused", id === topId && w.state.open && roomActive && !isMobile);
    });
  }

  function bringToFront(id) {
    if (!windows.has(id)) return;
    zOrder = zOrder.filter((x) => x !== id);
    zOrder.push(id);
    applyZOrder();
  }

  function syncWindowDOM(id) {
    const winObj = windows.get(id);
    if (!winObj) return;
    const st = winObj.state;

    const visibleDesktop = roomActive && !isMobile && st.open;
    const visibleMobile = roomActive && isMobile && mobileTab === id;
    const visible = visibleDesktop || visibleMobile;

    winObj.el.classList.toggle("nw-keepalive", !visible);
    winObj.el.classList.toggle("nw-mob-active", visibleMobile);
    winObj.el.querySelector(`[data-w-mini="${id}"]`)?.classList.toggle("active", Boolean(st.mini));

    if (visibleDesktop) {
      clampRect(st);
      winObj.el.style.left = `${st.x}px`;
      winObj.el.style.top = `${st.y}px`;
      winObj.el.style.width = `${st.w}px`;
      winObj.el.style.height = `${st.mini ? (winObj.miniHeight || 126) : st.h}px`;
    } else if (visibleMobile) {
      winObj.el.style.left = "";
      winObj.el.style.top = "";
      winObj.el.style.width = "";
      winObj.el.style.height = "";
    }

    winObj.topBtns.forEach((b) => b.classList.toggle("is-open", Boolean(st.open)));
    applyZOrder();

    if (visible) {
      requestAnimationFrame(() => updateSizeCategory(winObj));
    }
  }

  function syncAll() {
    document.body.classList.toggle("nw-room-active", roomActive);
    mobileBar.classList.toggle("show", roomActive && isMobile);
    mobileBar.querySelectorAll(".nw-mob-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.mtab === mobileTab);
    });
    windows.forEach((_, id) => syncWindowDOM(id));
  }

  function setMobileTab(tabId) {
    mobileTab = tabId || "games";
    syncAll();
    windows.forEach((w, id) => {
      w.onOpenChange?.(roomActive && isMobile && mobileTab === id);
    });
  }

  function setWindowOpen(id, open) {
    const winObj = windows.get(id);
    if (!winObj) return;
    if (isMobile) {
      setMobileTab(open ? id : "games");
      return;
    }
    winObj.state.open = Boolean(open);
    if (winObj.state.open) bringToFront(id);
    saveAll();
    syncWindowDOM(id);
    winObj.onOpenChange?.(winObj.state.open);
  }

  function toggleWindow(id) {
    const winObj = windows.get(id);
    if (!winObj) return;
    if (isMobile) {
      setMobileTab(mobileTab === id ? "games" : id);
      return;
    }
    setWindowOpen(id, !winObj.state.open);
  }

  // --- DRAG LIBRE (FENÊTRE WINDOWS) ---
  function wireDrag(winObj, headEl) {
    headEl.addEventListener("pointerdown", (e) => {
      if (isMobile || e.target.closest("button")) return;
      e.preventDefault();
      bringToFront(winObj.id);
      const st = winObj.state;
      const startX = e.clientX, startY = e.clientY;
      const origX = st.x, origY = st.y;
      document.body.classList.add("nw-interacting");

      const onMove = (ev) => {
        st.x = Math.max(8, Math.min(window.innerWidth - 110, origX + (ev.clientX - startX)));
        st.y = Math.max(8, Math.min(window.innerHeight - 54, origY + (ev.clientY - startY)));
        winObj.el.style.left = `${st.x}px`;
        winObj.el.style.top = `${st.y}px`;
      };
      const onUp = () => {
        document.body.classList.remove("nw-interacting");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        saveAll();
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });
  }

  // --- REDIMENSIONNEMENT LIBRE L × H (TOUS BORDS & COINS) ---
  function wireResize(winObj, handleEl, dirs) {
    handleEl.addEventListener("pointerdown", (e) => {
      if (isMobile) return;
      e.preventDefault();
      e.stopPropagation();
      bringToFront(winObj.id);

      const st = winObj.state;
      const startX = e.clientX, startY = e.clientY;
      const origX = st.x, origY = st.y;
      const origW = winObj.el.offsetWidth;
      const origH = winObj.el.offsetHeight;
      st.mini = false;
      winObj.el.querySelector(`[data-w-mini="${winObj.id}"]`)?.classList.remove("active");
      document.body.classList.add("nw-interacting");

      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        const maxW = window.innerWidth - 20;
        const maxH = window.innerHeight - 24;

        if (dirs.includes("e")) {
          st.w = Math.max(215, Math.min(maxW - st.x, origW + dx));
        }
        if (dirs.includes("w")) {
          const nextW = Math.max(215, Math.min(origX + origW - 8, origW - dx));
          st.x = origX + (origW - nextW);
          st.w = nextW;
        }
        if (dirs.includes("s")) {
          st.h = Math.max(88, Math.min(maxH - st.y, origH + dy));
          st.prevH = st.h;
        }

        winObj.el.style.left = `${st.x}px`;
        winObj.el.style.width = `${st.w}px`;
        winObj.el.style.height = `${st.h}px`;
      };
      const onUp = () => {
        document.body.classList.remove("nw-interacting");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        saveAll();
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });
  }

  // --- ENREGISTREMENT D'UNE FENÊTRE ---
  function registerWindow({
    id,
    title,
    shortTitle,
    icon,
    color = "#00d4ff",
    contentEl,
    defaultRect = { x: 80, y: 82, w: 350, h: 380, open: false },
    miniHeight = 126,
    onOpenChange = null
  }) {
    const prev = saved[id] || {};
    const state = {
      open: typeof prev.open === "boolean" ? prev.open : Boolean(defaultRect.open),
      mini: Boolean(prev.mini),
      x: typeof prev.x === "number" ? prev.x : defaultRect.x,
      y: typeof prev.y === "number" ? prev.y : defaultRect.y,
      w: typeof prev.w === "number" ? prev.w : defaultRect.w,
      h: typeof prev.h === "number" ? prev.h : defaultRect.h,
      prevH: typeof prev.prevH === "number" ? prev.prevH : defaultRect.h
    };
    clampRect(state);

    const el = document.createElement("section");
    el.className = "nw-win nw-keepalive";
    el.dataset.wid = id;
    el.style.setProperty("--wc", color);
    el.innerHTML = `
      <div class="nw-head">
        <div class="nw-title">
          <span class="nw-title-dot"></span>
          <span>${icon}</span>
          <span>${title}</span>
        </div>
        <div class="nw-ctrls">
          <button type="button" class="nw-cbtn" data-w-mini="${id}" title="Mode mini-barre / Taille normale">—</button>
          <button type="button" class="nw-cbtn close" data-w-close="${id}" title="Fermer la fenêtre">✕</button>
        </div>
      </div>
      <div class="nw-body"></div>
      <div class="nw-rz nw-rz-e"></div>
      <div class="nw-rz nw-rz-w"></div>
      <div class="nw-rz nw-rz-s"></div>
      <div class="nw-rz nw-rz-se"></div>
      <div class="nw-rz nw-rz-sw"></div>
    `;

    const bodyEl = el.querySelector(".nw-body");
    if (contentEl) bodyEl.appendChild(contentEl);
    document.body.appendChild(el);

    // Onglet mobile dans la barre du bas
    const mobBtn = document.createElement("button");
    mobBtn.type = "button";
    mobBtn.className = "nw-mob-tab";
    mobBtn.dataset.mtab = id;
    mobBtn.style.setProperty("--wc", color);
    mobBtn.innerHTML = `<span class="m-ic">${icon}</span><span>${shortTitle || title}</span><span class="nw-mob-dot hidden"></span>`;
    mobBtn.addEventListener("click", () => setMobileTab(mobileTab === id ? "games" : id));
    mobileBar.appendChild(mobBtn);

    const winObj = {
      id, title, shortTitle: shortTitle || title, icon, color,
      el, bodyEl, state, miniHeight, topBtns: [], mobBtn, onOpenChange
    };
    windows.set(id, winObj);
    zOrder.push(id);

    // Clic n'importe où sur la fenêtre = priorité de calque (premier plan Windows)
    el.addEventListener("pointerdown", () => {
      if (!isMobile) bringToFront(id);
    }, true);

    el.querySelector(`[data-w-close="${id}"]`).addEventListener("click", (e) => {
      e.stopPropagation();
      setWindowOpen(id, false);
    });

    el.querySelector(`[data-w-mini="${id}"]`).addEventListener("click", (e) => {
      e.stopPropagation();
      state.mini = !state.mini;
      saveAll();
      syncWindowDOM(id);
    });

    wireDrag(winObj, el.querySelector(".nw-head"));
    wireResize(winObj, el.querySelector(".nw-rz-e"), "e");
    wireResize(winObj, el.querySelector(".nw-rz-w"), "w");
    wireResize(winObj, el.querySelector(".nw-rz-s"), "s");
    wireResize(winObj, el.querySelector(".nw-rz-se"), "se");
    wireResize(winObj, el.querySelector(".nw-rz-sw"), "sw");

    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(() => updateSizeCategory(winObj));
      ro.observe(bodyEl);
    }

    syncWindowDOM(id);
  }

  // Crée les boutons d'onglets néon dans la barre du haut originale (Lobby et Jeu)
  function attachTopbarButtons(parentEl, insertFirst = true) {
    if (!parentEl) return;
    const anchor = insertFirst ? parentEl.firstChild : null;

    windows.forEach((winObj, id) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nw-top-btn";
      btn.style.setProperty("--wc", winObj.color);
      btn.innerHTML = `<span>${winObj.icon} ${winObj.shortTitle}</span><span class="nw-badge hidden"></span>`;
      btn.addEventListener("click", () => toggleWindow(id));

      if (anchor) parentEl.insertBefore(btn, anchor);
      else parentEl.appendChild(btn);

      winObj.topBtns.push(btn);
      btn.classList.toggle("is-open", Boolean(winObj.state.open));
    });
  }

  function setBadge(id, text, { green = false, alert = false } = {}) {
    const winObj = windows.get(id);
    if (!winObj) return;
    const show = Boolean(text);
    winObj.topBtns.forEach((btn) => {
      btn.classList.toggle("is-alert", Boolean(alert));
      const b = btn.querySelector(".nw-badge");
      if (b) {
        b.textContent = text || "";
        b.classList.toggle("hidden", !show);
        b.classList.toggle("green", Boolean(green));
      }
    });
    const mb = winObj.mobBtn.querySelector(".nw-mob-dot");
    if (mb) {
      mb.textContent = text || "";
      mb.classList.toggle("hidden", !show);
      mb.classList.toggle("green", Boolean(green));
    }
  }

  function isWindowVisible(id) {
    const w = windows.get(id);
    if (!w || !roomActive) return false;
    return isMobile ? mobileTab === id : Boolean(w.state.open);
  }

  const mq = window.matchMedia("(max-width: 820px)");
  const onMqChange = (e) => {
    isMobile = e.matches;
    syncAll();
  };
  mq.addEventListener?.("change", onMqChange);

  window.addEventListener("resize", () => {
    if (!isMobile && roomActive) syncAll();
  });

  return {
    registerWindow,
    attachTopbarButtons,
    setWindowOpen,
    toggleWindow,
    bringToFront,
    setBadge,
    isWindowVisible,
    setMobileTab,
    setRoomActive(active) {
      roomActive = Boolean(active);
      if (!roomActive) mobileTab = "games";
      syncAll();
    }
  };
}
