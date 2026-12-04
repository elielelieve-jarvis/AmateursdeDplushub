// Lien CSV publié de ton onglet "pictionary" (AmateursdeDplushub)
const PICTIONARY_SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vT4LWHM3O6ZfApnqkWHXrUUUo1po4Ex-tN4pBRuh78ii8zl7pcvUiaNooxLeqPJ_V0uGE-QAER22PuY/pub?gid=801180101&single=true&output=csv";

// Liste de secours utilisée uniquement si le lien CSV n'est pas configuré ou invalide
const FALLBACK_PROMPTS = [
  "Un pigeon qui fait du développé couché",
  "Un chauve qui glisse sur une peau de banane",
  "Shrek qui court un ultra-trail",
  "Un kebab qui vole dans l'espace",
  "Une voiture avec des jambes de marathonien",
  "Un chat qui ragequit sur League of Legends",
  "Une grand-mère en via ferrata",
  "Un dinosaure aux toilettes de festival",
  "Un policier qui mange une glace baveuse",
  "Un cyclope qui rate son créneau",
  "Un requin en trottinette électrique",
  "Un panda qui fait une raclette",
  "Un fantôme coincé dans un grille-pain",
  "Un alien qui boit de la créatine",
  "Un pirate avec une brosse à chiottes",
  "Un ninja qui se cogne le petit orteil",
  "Un bonhomme de neige dans un sauna",
  "Un pingouin qui fait du parapente",
  "Un zombie qui essaie de faire du yoga",
  "Un sanglier en slip de bain"
];

const CANVAS_W = 800;
const CANVAS_H = 560;

const PALETTE = [
  "#111827", "#64748b", "#ffffff", "#78350f",
  "#f6c9a0", "#ef4444", "#f97316", "#facc15",
  "#84cc16", "#16a34a", "#06b6d4", "#2563eb",
  "#4f46e5", "#9333ea", "#ec4899", "#fb7185"
];

const BRUSH_SIZES = [
  { label: "Fin", size: 3 },
  { label: "Moyen", size: 8 },
  { label: "Gros", size: 18 },
  { label: "XL", size: 34 }
];

function normalizeSheetCsvUrl(rawUrl) {
  let url = String(rawUrl || "").trim();
  if (!url || url.includes("COLLE_TON_LIEN")) return "";

  if (url.includes("/pubhtml")) {
    url = url.replace("/pubhtml", "/pub");
  }
  if (url.includes("/pub")) {
    if (!/output=csv/i.test(url)) {
      url += (url.includes("?") ? "&" : "?") + "output=csv";
    }
    return url;
  }

  const idMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (idMatch) {
    const gidMatch = url.match(/[?#&]gid=(\d+)/);
    const gid = gidMatch ? gidMatch[1] : "0";
    return `https://docs.google.com/spreadsheets/d/${idMatch[1]}/export?format=csv&gid=${gid}`;
  }

  return url;
}

function parsePromptCSV(text) {
  if (/^\s*</.test(text) || /<!doctype|<html|<script|<head/i.test(text.slice(0, 1200))) {
    throw new Error("Lien HTML détecté : dans Publier sur le Web, choisis bien l'onglet 'pictionary' ET le format '.csv'");
  }

  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ",") { row.push(cell.trim()); cell = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && next === "\n") i++;
        row.push(cell.trim());
        if (row.some((c) => c !== "")) rows.push(row);
        row = []; cell = "";
      } else cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== "")) rows.push(row);
  }

  const firstHeader = (rows[0]?.[0] || "").toLowerCase();
  if (firstHeader.includes("thème") && (rows[0]?.[1] || "").toLowerCase().includes("civil")) {
    throw new Error("Ce lien pointe vers l'onglet 'Imposteur' (gid=0), pas vers 'pictionary'");
  }

  return rows
    .slice(1)
    .map((r) => (r[0] || "").trim())
    .filter((w) => w.length > 0 && !/function\s*\(|<script|<div/i.test(w));
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function floodFillCanvas(ctx2d, startX, startY, fillHex) {
  const w = ctx2d.canvas.width;
  const h = ctx2d.canvas.height;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sx >= w || sy < 0 || sy >= h) return false;

  const img = ctx2d.getImageData(0, 0, w, h);
  const data = img.data;
  const [fr, fg, fb] = hexToRgb(fillHex);

  const startIdx = (sy * w + sx) * 4;
  const tr = data[startIdx];
  const tg = data[startIdx + 1];
  const tb = data[startIdx + 2];

  if (Math.abs(tr - fr) < 8 && Math.abs(tg - fg) < 8 && Math.abs(tb - fb) < 8) {
    return false;
  }

  const tol = 38;
  const visited = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let top = 0;
  stack[top++] = sy * w + sx;
  visited[sy * w + sx] = 1;

  while (top > 0) {
    const p = stack[--top];
    const px = p % w;
    const py = (p - px) / w;
    const i = p * 4;

    data[i] = fr;
    data[i + 1] = fg;
    data[i + 2] = fb;
    data[i + 3] = 255;

    const neighbors = [
      px > 0 ? p - 1 : -1,
      px < w - 1 ? p + 1 : -1,
      py > 0 ? p - w : -1,
      py < h - 1 ? p + w : -1
    ];

    for (let k = 0; k < 4; k++) {
      const np = neighbors[k];
      if (np < 0 || visited[np]) continue;
      const ni = np * 4;
      if (
        Math.abs(data[ni] - tr) <= tol &&
        Math.abs(data[ni + 1] - tg) <= tol &&
        Math.abs(data[ni + 2] - tb) <= tol
      ) {
        visited[np] = 1;
        stack[top++] = np;
      }
    }
  }

  ctx2d.putImageData(img, 0, 0);
  return true;
}

// Export allégé (640x448 WebP/JPEG 0.72) pour des envois instantanés même sur 4G
function exportCanvasCompact(canvas) {
  const tmp = document.createElement("canvas");
  tmp.width = 640;
  tmp.height = 448;
  const tCtx = tmp.getContext("2d");
  tCtx.fillStyle = "#ffffff";
  tCtx.fillRect(0, 0, tmp.width, tmp.height);
  tCtx.drawImage(canvas, 0, 0, tmp.width, tmp.height);
  try {
    const webp = tmp.toDataURL("image/webp", 0.72);
    if (webp.startsWith("data:image/webp")) return webp;
  } catch {}
  return tmp.toDataURL("image/jpeg", 0.72);
}

function safeImageSrc(src) {
  if (typeof src !== "string") return "";
  if (
    src.startsWith("data:image/webp;base64,") ||
    src.startsWith("data:image/jpeg;base64,") ||
    src.startsWith("data:image/png;base64,")
  ) {
    return src;
  }
  return "";
}

function formatExchangePreview(count) {
  const steps = [];
  for (let i = 0; i < count; i++) {
    if (i === 0) steps.push("✍️ Mot");
    else if (i % 2 === 1) steps.push("🎨 Dessin");
    else steps.push("🤔 Devine");
  }
  return steps.join(" → ");
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());

  let promptsPool = [...FALLBACK_PROMPTS];
  let promptBag = [];
  let sheetStatus = "Liste de secours active (lien Sheets non configuré)";

  let hostRounds = 0;
  let hostWriteSec = 35;
  let hostDrawSec = 75;

  let latestState = null;
  let renderedKey = null;
  let stepCleanup = null;
  let hostAdvancingKey = null;
  let revealScrollKey = null;

  function pickRandomPrompt(exclude = "") {
    if (promptsPool.length === 0) return "Un pigeon en slip";
    if (promptBag.length === 0) {
      promptBag = shuffle(promptsPool);
      if (promptBag.length > 1 && promptBag[promptBag.length - 1] === exclude) {
        [promptBag[0], promptBag[promptBag.length - 1]] = [promptBag[promptBag.length - 1], promptBag[0]];
      }
    }
    return promptBag.pop();
  }

  function avatarMarkup(avatar, color, size = 34) {
    const src = ctx.safeAvatar ? ctx.safeAvatar(avatar) : "";
    if (!src) return "";
    return `<img src="${src}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;border:2px solid ${color};object-fit:cover;background:#0b0d18;flex-shrink:0;" />`;
  }

  function cleanupStep() {
    if (stepCleanup) {
      stepCleanup();
      stepCleanup = null;
    }
  }

  container.innerHTML = `
    <style>
      #pic-root { display: flex; flex-direction: column; gap: 14px; }
      .pic-card { display: flex; flex-direction: column; gap: 14px; }

      .pic-status-pill {
        font-size: 0.8rem; padding: 7px 12px; border-radius: 10px;
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12);
        display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;
      }

      .pic-settings-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(225px, 1fr)); gap: 12px;
      }
      .pic-setting-box {
        background: rgba(8, 11, 22, 0.9); border: 1px solid rgba(255,255,255,0.14);
        border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 10px;
      }
      .pic-setting-wide { grid-column: 1 / -1; }
      .time-pills { display: flex; flex-wrap: wrap; gap: 6px; }
      .time-pill {
        padding: 6px 11px; border-radius: 8px; font-size: 0.82rem; font-weight: 700;
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; transition: 0.14s;
      }
      .time-pill.active {
        background: rgba(251, 86, 7, 0.24); border-color: #fb5607; color: #ffffff;
        box-shadow: 0 0 12px rgba(251, 86, 7, 0.3);
      }
      .rounds-preview {
        font-size: 0.78rem; color: #00d4ff; font-weight: 600;
        padding: 6px 10px; border-radius: 8px;
        background: rgba(0, 212, 255, 0.08); border: 1px solid rgba(0, 212, 255, 0.22);
      }

      .pic-step-bar {
        display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;
        padding: 10px 14px; border-radius: 12px;
        background: rgba(10, 14, 28, 0.92); border: 1px solid rgba(0, 212, 255, 0.32);
      }
      .pic-timer {
        font-size: 1.05rem; font-weight: 900; padding: 4px 12px; border-radius: 99px;
        background: rgba(0, 212, 255, 0.14); border: 1px solid #00d4ff; color: #00d4ff;
        min-width: 78px; text-align: center;
      }
      .pic-timer.urgent {
        background: rgba(255, 0, 110, 0.22); border-color: #ff006e; color: #ff7eb3;
        animation: picPulse 0.7s infinite alternate;
      }
      @keyframes picPulse { from { transform: scale(1); } to { transform: scale(1.06); } }

      .pic-ready-row {
        display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
        font-size: 0.8rem; color: #94a3b8;
      }
      .pic-ready-chip {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 3px 9px 3px 4px; border-radius: 99px;
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.14);
        font-weight: 700; color: #cbd5e1;
      }
      .pic-ready-chip.done {
        border-color: #10b981; background: rgba(16, 185, 129, 0.16); color: #6ee7b7;
      }

      .pic-prompt-banner {
        padding: 14px 18px; border-radius: 13px; text-align: center;
        background: linear-gradient(135deg, rgba(251,86,7,0.16), rgba(255,0,110,0.14));
        border: 1.5px solid rgba(251, 86, 7, 0.55);
      }
      .pic-prompt-word {
        font-size: 1.45rem; font-weight: 900; color: #ffffff; margin-top: 4px;
        text-shadow: 0 0 14px rgba(251, 86, 7, 0.45);
      }
      .pic-guess-img {
        width: 100%; max-width: 640px; max-height: 46vh; object-fit: contain;
        margin: 0 auto; display: block; border-radius: 12px; background: #ffffff;
        border: 2px solid rgba(255,255,255,0.22);
      }

      .pic-write-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: stretch; }
      .pic-write-row input { flex: 1; min-width: 210px; font-size: 1.05rem; }
      .btn-dice {
        background: linear-gradient(135deg, #00d4ff, #4f46e5);
        color: #ffffff; border: none; border-radius: 10px; padding: 10px 15px;
        font-weight: 800; font-size: 0.9rem; white-space: nowrap;
        box-shadow: 0 0 14px rgba(0, 212, 255, 0.3);
        transition: transform 0.12s;
      }
      .btn-dice:hover { transform: translateY(-1px); filter: brightness(1.08); }
      .btn-dice:active { transform: scale(0.96); }

      .btn-ready-done {
        background: linear-gradient(135deg, #10b981, #059669) !important;
        box-shadow: 0 0 18px rgba(16, 185, 129, 0.45) !important;
      }

      .pic-sending-banner {
        padding: 12px 16px; border-radius: 11px; text-align: center; font-weight: 800;
        background: rgba(0, 212, 255, 0.14); border: 1.5px solid #00d4ff; color: #e0f2fe;
      }

      .pic-draw-shell { display: flex; flex-direction: column; gap: 10px; }
      .pic-zoom-bar {
        display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;
        font-size: 0.78rem; color: #94a3b8;
      }
      .pic-zoom-controls { display: flex; align-items: center; gap: 5px; }

      .pic-viewport {
        position: relative; width: 100%; aspect-ratio: 800 / 560; max-height: 58vh;
        margin: 0 auto; overflow: hidden; border-radius: 13px; background: #1e293b;
        border: 2px solid rgba(0, 212, 255, 0.45); box-shadow: 0 0 22px rgba(0, 0, 0, 0.45);
        touch-action: none; user-select: none; -webkit-user-select: none;
      }
      .pic-stage {
        position: absolute; top: 0; left: 0; width: 100%; height: 100%;
        transform-origin: 0 0; will-change: transform;
      }
      #pic-canvas {
        width: 100%; height: 100%; display: block; background: #ffffff;
        cursor: crosshair; touch-action: none;
      }
      .pic-viewport.pan-mode #pic-canvas { cursor: grab; }
      .pic-viewport.pan-mode.grabbing #pic-canvas { cursor: grabbing; }
      .pic-viewport.locked { opacity: 0.75; pointer-events: none; }

      .pic-dock {
        display: flex; flex-direction: column; gap: 8px;
        background: rgba(7, 10, 20, 0.92); border: 1px solid rgba(255,255,255,0.12);
        border-radius: 13px; padding: 10px;
      }
      .pic-dock-row {
        display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap;
      }
      .pic-tool-group { display: flex; gap: 5px; flex-wrap: wrap; align-items: center; }

      .pic-tool-btn {
        min-width: 38px; height: 38px; padding: 0 9px; border-radius: 9px;
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.14);
        color: #e2e8f0; font-size: 0.92rem; font-weight: 700;
        display: inline-flex; align-items: center; justify-content: center; gap: 4px;
        transition: 0.12s;
      }
      .pic-tool-btn:hover { border-color: #00d4ff; }
      .pic-tool-btn.active {
        background: rgba(251, 86, 7, 0.25); border-color: #fb5607; color: #ffffff;
        box-shadow: 0 0 10px rgba(251, 86, 7, 0.35);
      }

      .pic-size-dot { border-radius: 50%; background: currentColor; display: inline-block; }

      .pic-palette { display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; width: 100%; }
      @media (min-width: 680px) {
        .pic-palette { grid-template-columns: repeat(16, 1fr); }
      }
      .pic-color-btn {
        width: 100%; aspect-ratio: 1 / 1; max-height: 32px; border-radius: 8px;
        background: var(--pc); border: 2px solid rgba(255,255,255,0.22);
        transition: transform 0.12s;
      }
      .pic-color-btn.active {
        transform: scale(1.14); border-color: #ffffff;
        box-shadow: 0 0 12px var(--pc);
      }

      .reveal-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
      .reveal-tab {
        display: inline-flex; align-items: center; gap: 6px;
        padding: 6px 12px; border-radius: 99px; font-size: 0.84rem; font-weight: 700;
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1;
      }
      .reveal-tab.active {
        border-color: #fb5607; background: rgba(251, 86, 7, 0.22); color: #ffffff;
        box-shadow: 0 0 12px rgba(251, 86, 7, 0.3);
      }
      .reveal-tab:disabled { opacity: 0.7; cursor: default; }

      .chat-thread {
        display: flex; flex-direction: column; gap: 16px;
        padding: 16px; border-radius: 14px;
        background: rgba(6, 9, 18, 0.86); border: 1px solid rgba(255,255,255,0.1);
        max-height: 62vh; overflow-y: auto; scroll-behavior: smooth;
      }
      .chat-msg {
        display: flex; gap: 10px; align-items: flex-start;
        max-width: 92%;
        animation: msgPop 0.28s ease-out;
      }
      .chat-msg.right { align-self: flex-end; flex-direction: row-reverse; }
      @keyframes msgPop {
        from { opacity: 0; transform: translateY(10px) scale(0.97); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .chat-bubble {
        background: rgba(18, 24, 42, 0.96);
        border: 1.5px solid var(--b-color, #00d4ff);
        border-radius: 15px; padding: 10px 14px;
        display: flex; flex-direction: column; gap: 6px;
        box-shadow: 0 4px 16px rgba(0,0,0,0.3);
      }
      .chat-msg.right .chat-bubble { background: rgba(24, 18, 38, 0.96); }
      .chat-meta {
        display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
        font-size: 0.78rem; color: #94a3b8;
      }
      .chat-meta strong { color: var(--b-color, #f8fafc); font-size: 0.88rem; }
      .chat-text { font-size: 1.18rem; font-weight: 800; color: #ffffff; word-break: break-word; }
      .chat-drawing {
        width: 100%; max-width: 480px; border-radius: 10px; background: #ffffff;
        border: 1px solid rgba(255,255,255,0.2); display: block; cursor: zoom-in;
      }
      .chat-reply-tag {
        font-size: 0.72rem; color: #94a3b8; padding-left: 8px;
        border-left: 2px solid rgba(255,255,255,0.25);
      }
      .reveal-controls { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    </style>
    <div id="pic-root"></div>
  `;

  const root = container.querySelector("#pic-root");

  async function loadSheetPrompts() {
    const cleanUrl = normalizeSheetCsvUrl(PICTIONARY_SHEET_CSV_URL);
    if (!cleanUrl) {
      sheetStatus = `Liste de secours active (${FALLBACK_PROMPTS.length} idées) — colle ton lien CSV ligne 2 de pictionary.js`;
      if (!latestState || !latestState.phase || latestState.phase === "setup") renderSetup();
      return;
    }

    sheetStatus = "Chargement de l'onglet pictionary...";
    if (!latestState || !latestState.phase || latestState.phase === "setup") renderSetup();

    try {
      const sep = cleanUrl.includes("?") ? "&" : "?";
      let res = await fetch(`${cleanUrl}${sep}t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) res = await fetch(cleanUrl, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const parsed = parsePromptCSV(text);

      if (parsed.length === 0) throw new Error("Aucun mot trouvé en colonne A (lignes 2+)");

      promptsPool = parsed;
      promptBag = [];
      sheetStatus = `✅ Onglet pictionary connecté : ${parsed.length} idée${parsed.length > 1 ? "s" : ""} (ex: « ${parsed[0]} »)`;
    } catch (err) {
      promptsPool = [...FALLBACK_PROMPTS];
      promptBag = [];
      sheetStatus = `⚠️ ${err.message} — liste de secours utilisée`;
    }

    if (!latestState || !latestState.phase || latestState.phase === "setup") {
      renderSetup();
    }
  }

  async function startGame() {
    if (!ctx.isHost()) return;
    const currentPlayers = Object.values(ctx.getPlayers());
    if (currentPlayers.length < 1) return;

    const order = shuffle(currentPlayers.map((p) => p.id));
    const roster = {};
    currentPlayers.forEach((p) => {
      roster[p.id] = {
        id: p.id,
        name: p.name,
        color: p.color,
        avatar: p.avatar || ""
      };
    });

    const totalSteps = hostRounds > 0 ? hostRounds : (order.length <= 1 ? 2 : order.length);
    const now = serverNow();

    await ctx.setData("", {
      matchId: now,
      phase: "playing",
      order,
      roster,
      totalSteps,
      writeSec: hostWriteSec,
      drawSec: hostDrawSec,
      step: 0,
      stepEndTime: hostWriteSec > 0 ? now + hostWriteSec * 1000 : 0,
      entries: null,
      ready: null,
      revealBookIdx: 0,
      revealMsgCount: 1
    });
  }

  function getMyAssignment(state) {
    const order = state.order || [];
    const myIdx = order.indexOf(ctx.myId);
    if (myIdx === -1) return null;
    const step = state.step || 0;
    const bookIdx = (myIdx + step) % order.length;
    const bookOwnerId = order[bookIdx];
    const stepType = step % 2 === 0 ? "write" : "draw";
    const prevEntry = step > 0 ? (state.entries?.[bookOwnerId]?.[step - 1] || null) : null;
    const myEntry = state.entries?.[bookOwnerId]?.[step] || null;
    return { bookOwnerId, step, stepType, prevEntry, myEntry };
  }

  async function advanceStep(state) {
    if (!ctx.isHost() || !state || state.phase !== "playing") return;
    const curStep = state.step || 0;
    const guardKey = `${state.matchId}_${curStep}`;
    if (hostAdvancingKey === guardKey) return;
    hostAdvancingKey = guardKey;

    const nextStep = curStep + 1;
    if (nextStep >= (state.totalSteps || 2)) {
      await ctx.updateData("", {
        phase: "reveal",
        revealBookIdx: 0,
        revealMsgCount: 1
      });
    } else {
      const nextIsDraw = nextStep % 2 === 1;
      const durSec = nextIsDraw ? (state.drawSec || 0) : (state.writeSec || 0);
      await ctx.updateData("", {
        step: nextStep,
        stepEndTime: durSec > 0 ? serverNow() + durSec * 1000 : 0
      });
    }
  }

  // Vérifie si l'hôte peut passer à la manche suivante (soit tout le monde est prêt, soit chrono=0 et tout est reçu)
  function checkHostAdvance(state) {
    if (!ctx.isHost() || !state || state.phase !== "playing") return;
    const order = state.order || [];
    if (order.length === 0) return;

    const step = state.step || 0;
    const connected = ctx.getPlayers();
    const activeIds = order.filter((pid) => connected[pid]);
    const trackedIds = activeIds.length > 0 ? activeIds : order;

    const readyMap = state.ready?.[step] || {};
    const allReady = trackedIds.every((pid) => {
      const idx = order.indexOf(pid);
      const bookId = order[(idx + step) % order.length];
      return readyMap[pid] === true && Boolean(state.entries?.[bookId]?.[step]);
    });

    if (allReady) {
      advanceStep(state);
      return;
    }

    const endTs = state.stepEndTime || 0;
    if (endTs > 0) {
      const remMs = endTs - serverNow();
      if (remMs <= 0) {
        const allFinalized = trackedIds.every((pid) => {
          const idx = order.indexOf(pid);
          const bookId = order[(idx + step) % order.length];
          return Boolean(state.entries?.[bookId]?.[step]?.finalized);
        });
        // Passe dès que tous les dessins finaux sont reçus (ou après 4.5s max de sécurité)
        if (allFinalized || remMs <= -4500) {
          advanceStep(state);
        }
      }
    }
  }

  // ==========================================
  // ÉCRAN 1 : CONFIGURATION
  // ==========================================
  function renderSetup() {
    cleanupStep();
    renderedKey = "setup";
    const isHost = ctx.isHost();
    const nbPlayers = Object.keys(ctx.getPlayers()).length;
    const effectiveSteps = hostRounds > 0 ? hostRounds : (nbPlayers <= 1 ? 2 : nbPlayers);

    const roundChoices = [
      { val: 0, label: `Auto (${nbPlayers <= 1 ? 2 : nbPlayers})` },
      { val: 2, label: "2" },
      { val: 3, label: "3" },
      { val: 4, label: "4" },
      { val: 5, label: "5" },
      { val: 6, label: "6" },
      { val: 8, label: "8" },
      { val: 10, label: "10" }
    ];
    const writeChoices = [
      { sec: 20, label: "20s" },
      { sec: 35, label: "35s" },
      { sec: 50, label: "50s" },
      { sec: 75, label: "75s" },
      { sec: 0, label: "∞ Illimité" }
    ];
    const drawChoices = [
      { sec: 45, label: "45s" },
      { sec: 60, label: "1 min" },
      { sec: 75, label: "1m15" },
      { sec: 90, label: "1m30" },
      { sec: 120, label: "2 min" },
      { sec: 0, label: "∞ Illimité" }
    ];

    root.innerHTML = `
      <div class="card pic-card">
        <div class="pic-status-pill">
          <span>${ctx.esc(sheetStatus)}</span>
          <button type="button" id="pic-reload-sheet" class="btn-ghost btn-mini">↻ Actualiser Sheet</button>
        </div>

        ${isHost ? `
          <h3 style="color:#ffb703;">🎨 Pictionary / Téléphone Arabe (${nbPlayers} joueur${nbPlayers > 1 ? "s" : ""})</h3>

          <div class="pic-settings-grid">
            <div class="pic-setting-box pic-setting-wide">
              <div>
                <strong>🔁 Nombre de manches (échanges par discussion)</strong>
                <div style="font-size:0.76rem; color:#94a3b8;">Définit la longueur de chaque fil avant la révélation discussion par discussion</div>
              </div>
              <div class="time-pills">
                ${roundChoices.map((c) => `
                  <button type="button" class="time-pill ${hostRounds === c.val ? "active" : ""}" data-rounds="${c.val}">${c.label}</button>
                `).join("")}
              </div>
              <div class="rounds-preview">
                ${effectiveSteps} échanges par discussion : ${formatExchangePreview(effectiveSteps)}
              </div>
            </div>

            <div class="pic-setting-box">
              <div>
                <strong>✍️ Temps pour écrire un mot</strong>
                <div style="font-size:0.76rem; color:#94a3b8;">Phrase de départ + devinettes</div>
              </div>
              <div class="time-pills">
                ${writeChoices.map((c) => `
                  <button type="button" class="time-pill ${hostWriteSec === c.sec ? "active" : ""}" data-write-sec="${c.sec}">${c.label}</button>
                `).join("")}
              </div>
            </div>

            <div class="pic-setting-box">
              <div>
                <strong>🎨 Temps pour dessiner</strong>
                <div style="font-size:0.76rem; color:#94a3b8;">Zoom tactile 2 doigts & envoi auto à 0s</div>
              </div>
              <div class="time-pills">
                ${drawChoices.map((c) => `
                  <button type="button" class="time-pill ${hostDrawSec === c.sec ? "active" : ""}" data-draw-sec="${c.sec}">${c.label}</button>
                `).join("")}
              </div>
            </div>
          </div>

          <button type="button" id="pic-launch" class="btn-primary">
            ${nbPlayers === 1
              ? `🎨 LANCER EN MODE TEST SOLO (${effectiveSteps} manches)`
              : `🎨 LANCER LA PARTIE (${nbPlayers} discussions × ${effectiveSteps} manches)`}
          </button>
        ` : `
          <div style="text-align:center; padding:28px 10px;">
            <div style="font-size:2.5rem; margin-bottom:10px;">🎨</div>
            <h3>En attente de l'hôte...</h3>
            <p class="subtitle" style="margin-top:6px;">L'hôte choisit le nombre de manches et les chronos d'écriture et de dessin.</p>
          </div>
        `}
      </div>
    `;

    root.querySelector("#pic-reload-sheet")?.addEventListener("click", loadSheetPrompts);
    if (isHost) {
      root.querySelectorAll("[data-rounds]").forEach((btn) => {
        btn.addEventListener("click", () => {
          hostRounds = Number(btn.dataset.rounds);
          renderSetup();
        });
      });
      root.querySelectorAll("[data-write-sec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          hostWriteSec = Number(btn.dataset.writeSec);
          renderSetup();
        });
      });
      root.querySelectorAll("[data-draw-sec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          hostDrawSec = Number(btn.dataset.drawSec);
          renderSetup();
        });
      });
      root.querySelector("#pic-launch")?.addEventListener("click", startGame);
    }
  }

  // ==========================================
  // ÉCRAN 2 : PHASE DE JEU (ÉCRIRE OU DESSINER)
  // ==========================================
  function updateReadyBar(state) {
    const readyRow = root.querySelector("#pic-ready-row");
    const forceBtn = root.querySelector("#pic-force-next");
    if (!readyRow || !state) return;

    const order = state.order || [];
    const step = state.step || 0;
    const roster = state.roster || {};
    const readyMap = state.ready?.[step] || {};

    readyRow.innerHTML = order.map((pid) => {
      const isReady = readyMap[pid] === true;
      const info = roster[pid] || { name: "?", color: "#00d4ff", avatar: "" };
      return `
        <span class="pic-ready-chip ${isReady ? "done" : ""}">
          ${avatarMarkup(info.avatar, info.color, 20)}
          <span>${ctx.esc(info.name)} ${isReady ? "✅" : "⏳"}</span>
        </span>
      `;
    }).join("");

    if (forceBtn) {
      forceBtn.classList.toggle("hidden", !ctx.isHost());
    }

    checkHostAdvance(state);
  }

  function mountPlayStep(state) {
    cleanupStep();
    const step = state.step || 0;
    renderedKey = `play_${state.matchId}_${step}`;

    const assignment = getMyAssignment(state);
    const isDraw = step % 2 === 1;
    const isFirstStep = step === 0;
    const totalSteps = state.totalSteps || 2;

    if (!assignment) {
      root.innerHTML = `
        <div class="card pic-card" style="text-align:center;">
          <div class="pic-step-bar">
            <strong>Manche ${step + 1} / ${totalSteps}</strong>
            <span class="pic-timer" id="pic-timer">--</span>
          </div>
          <div style="padding:26px 10px;">
            <div style="font-size:2.2rem; margin-bottom:8px;">👀</div>
            <h3>Partie en cours</h3>
            <p class="subtitle">Tu as rejoint en cours de route : tu pourras admirer tous les dessins dès la révélation finale !</p>
          </div>
          <div id="pic-ready-row" class="pic-ready-row"></div>
        </div>
      `;
      updateReadyBar(state);
      return;
    }

    const prev = assignment.prevEntry;
    let isMarkedReady = Boolean(state.ready?.[step]?.[ctx.myId]);
    let isTimeUpLocked = false;
    let draftSaveTimer = null;
    let getCurrentPayload = () => "";

    root.innerHTML = `
      <div class="card pic-card">
        <div class="pic-step-bar">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span class="role-badge">MANCHE ${step + 1} / ${totalSteps}</span>
            <strong>${isFirstStep ? "✍️ Invente une phrase ou un mot" : (isDraw ? "🎨 À ton tour de dessiner !" : "🤔 Devine ce que c'est !")}</strong>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="pic-timer" id="pic-timer">∞</span>
            <button type="button" id="pic-force-next" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">⏭️ Forcer suite</button>
          </div>
        </div>

        <div id="pic-ready-row" class="pic-ready-row"></div>
        <div id="pic-sending-banner" class="pic-sending-banner hidden">⏳ Temps écoulé — envoi de ton œuvre en cours...</div>
        <div id="pic-work-area" style="display:flex; flex-direction:column; gap:12px;"></div>
      </div>
    `;

    const timerEl = root.querySelector("#pic-timer");
    const workArea = root.querySelector("#pic-work-area");
    const sendingBanner = root.querySelector("#pic-sending-banner");

    // Si l'hôte clique sur "Forcer suite" avant 0s, on déclenche la fin de chrono pour que tout le monde envoie son dessin proprement
    root.querySelector("#pic-force-next")?.addEventListener("click", () => {
      if (!ctx.isHost() || !latestState) return;
      const endTs = latestState.stepEndTime || 0;
      if (endTs === 0 || endTs - serverNow() > 500) {
        ctx.updateData("", { stepEndTime: serverNow() });
      } else {
        advanceStep(latestState);
      }
    });

    async function saveEntry(finalized = false) {
      let content = getCurrentPayload();
      if (!isDraw) {
        content = String(content || "").trim();
        if (!content) {
          if (!finalized) return; // Ne sauvegarde pas un brouillon texte vide
          content = isFirstStep ? pickRandomPrompt() : "Aucune idée 🤷";
        }
      }

      await ctx.setData(`entries/${assignment.bookOwnerId}/${step}`, {
        type: isDraw ? "draw" : "text",
        authorId: ctx.myId,
        authorName: ctx.myPseudo,
        authorColor: ctx.myColor,
        content,
        finalized: Boolean(finalized),
        ts: serverNow()
      });
    }

    function scheduleDraftSave(delayMs = 2000) {
      if (isTimeUpLocked) return;
      clearTimeout(draftSaveTimer);
      draftSaveTimer = setTimeout(() => {
        if (!isTimeUpLocked) saveEntry(false);
      }, delayMs);
    }

    function unmarkReadyIfNeeded(updateBtnFn) {
      if (!isMarkedReady || isTimeUpLocked) return;
      isMarkedReady = false;
      if (updateBtnFn) updateBtnFn();
      ctx.setData(`ready/${step}/${ctx.myId}`, null);
    }

    async function handleTimeUp() {
      if (isTimeUpLocked) return;
      isTimeUpLocked = true;
      clearTimeout(draftSaveTimer);
      sendingBanner.classList.remove("hidden");

      const vp = workArea.querySelector("#pic-viewport");
      if (vp) vp.classList.add("locked");
      const txtIn = workArea.querySelector("#pic-text-input");
      if (txtIn) txtIn.disabled = true;
      const readyBtn = workArea.querySelector("#pic-ready-toggle");
      if (readyBtn) readyBtn.disabled = true;

      // Capture et envoie immédiatement l'état affiché à l'écran à 0s
      await saveEntry(true);
    }

    // --- SOUS-MODE A : ÉCRIRE ---
    if (!isDraw) {
      const prevImg = prev?.type === "draw" ? safeImageSrc(prev.content) : "";
      const initialVal = assignment.myEntry?.content || "";

      workArea.innerHTML = `
        ${isFirstStep ? `
          <p class="subtitle" style="margin:0;">
            Écris une idée drôle ou absurde à faire dessiner — ou clique sur <strong>🎲 Mot aléatoire</strong> pour piocher dans ton Sheet !
          </p>
        ` : `
          <div style="text-align:center;">
            <p class="subtitle" style="margin-bottom:8px;">Qu'est-ce que c'est censé représenter ?</p>
            ${prevImg
              ? `<img src="${prevImg}" alt="Dessin à deviner" class="pic-guess-img" />`
              : `<div class="pic-prompt-banner">⏱️ Le joueur précédent n'a rien dessiné — improvise !</div>`}
          </div>
        `}

        <form id="pic-text-form" class="pic-write-row">
          <input
            id="pic-text-input"
            type="text"
            maxlength="72"
            placeholder="${isFirstStep ? "Ex: Un pigeon qui fait du développé couché..." : "Décris ce que tu vois sur le dessin..."}"
            value="${ctx.esc(initialVal)}"
            autocomplete="off"
          />
          ${isFirstStep ? `<button type="button" id="pic-random-btn" class="btn-dice" title="Faire défiler des mots de ton Sheet">🎲 Mot aléatoire</button>` : ""}
          <button type="submit" id="pic-ready-toggle" class="btn-primary" style="padding:11px 20px;">TERMINÉ</button>
        </form>
        <p class="hint" style="margin:0;">
          Ton texte est envoyé automatiquement à la fin du chrono. « Terminé » sert à passer plus vite si tout le monde a fini !
        </p>
      `;

      const inputEl = workArea.querySelector("#pic-text-input");
      const readyBtn = workArea.querySelector("#pic-ready-toggle");
      getCurrentPayload = () => inputEl.value;

      const refreshBtn = () => {
        readyBtn.classList.toggle("btn-ready-done", isMarkedReady);
        readyBtn.textContent = isMarkedReady ? "✅ TERMINÉ (modifier)" : "TERMINÉ";
      };
      refreshBtn();

      inputEl.addEventListener("input", () => {
        unmarkReadyIfNeeded(refreshBtn);
        scheduleDraftSave(1200);
      });

      workArea.querySelector("#pic-random-btn")?.addEventListener("click", () => {
        if (isTimeUpLocked) return;
        inputEl.value = pickRandomPrompt(inputEl.value);
        unmarkReadyIfNeeded(refreshBtn);
        scheduleDraftSave(800);
        inputEl.focus();
        inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
      });

      workArea.querySelector("#pic-text-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (isTimeUpLocked) return;
        if (isMarkedReady) {
          isMarkedReady = false;
          refreshBtn();
          await ctx.setData(`ready/${step}/${ctx.myId}`, null);
          inputEl.focus();
          return;
        }
        if (!inputEl.value.trim()) {
          alert("Écris quelque chose (ou clique sur 🎲 Mot aléatoire) avant de marquer Terminé !");
          return;
        }
        isMarkedReady = true;
        refreshBtn();
        clearTimeout(draftSaveTimer);
        await saveEntry(true);
        await ctx.setData(`ready/${step}/${ctx.myId}`, true);
      });

      inputEl.focus();
    } else {
      // --- SOUS-MODE B : ATELIER DE DESSIN ---
      const promptToDraw = prev?.content || "(Aucune phrase reçue — dessine ce que tu veux !)";

      workArea.innerHTML = `
        <div class="pic-prompt-banner">
          <div style="font-size:0.75rem; letter-spacing:1.5px; color:#ffb703; font-weight:800;">DESSINE CECI :</div>
          <div class="pic-prompt-word">${ctx.esc(promptToDraw)}</div>
        </div>

        <div class="pic-draw-shell">
          <div class="pic-zoom-bar">
            <span>📱 2 doigts pour zoomer/glisser • 🖱️ Molette / Espace+glisser</span>
            <div class="pic-zoom-controls">
              <button type="button" id="pic-zoom-out" class="btn-ghost btn-mini">−</button>
              <button type="button" id="pic-zoom-reset" class="btn-ghost btn-mini" style="min-width:56px;">100%</button>
              <button type="button" id="pic-zoom-in" class="btn-ghost btn-mini">+</button>
            </div>
          </div>

          <div id="pic-viewport" class="pic-viewport">
            <div id="pic-stage" class="pic-stage">
              <canvas id="pic-canvas" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>
            </div>
          </div>

          <div class="pic-dock">
            <div class="pic-dock-row">
              <div class="pic-tool-group">
                <button type="button" class="pic-tool-btn active" data-tool="brush" title="Pinceau">✏️</button>
                <button type="button" class="pic-tool-btn" data-tool="fill" title="Pot de peinture">🪣</button>
                <button type="button" class="pic-tool-btn" data-tool="eraser" title="Gomme">🧽</button>
                <button type="button" class="pic-tool-btn" data-tool="line" title="Ligne droite">📏</button>
                <button type="button" class="pic-tool-btn" data-tool="rect" title="Rectangle">⬜</button>
                <button type="button" class="pic-tool-btn" data-tool="circle" title="Cercle">⭕</button>
                <button type="button" class="pic-tool-btn" data-tool="pan" title="Déplacer la feuille">✋</button>
              </div>

              <div class="pic-tool-group">
                ${BRUSH_SIZES.map((b, i) => `
                  <button type="button" class="pic-tool-btn ${i === 1 ? "active" : ""}" data-size="${b.size}" title="${b.label}">
                    <span class="pic-size-dot" style="width:${Math.min(18, b.size + 3)}px;height:${Math.min(18, b.size + 3)}px;"></span>
                  </button>
                `).join("")}
              </div>

              <div class="pic-tool-group">
                <button type="button" class="pic-tool-btn" id="pic-undo" title="Annuler (Ctrl+Z)">↩️</button>
                <button type="button" class="pic-tool-btn" id="pic-redo" title="Rétablir (Ctrl+Y)">↪️</button>
                <button type="button" class="pic-tool-btn" id="pic-clear" title="Effacer la feuille">🗑️</button>
              </div>
            </div>

            <div class="pic-palette">
              ${PALETTE.map((col, idx) => `
                <button type="button" class="pic-color-btn ${idx === 0 ? "active" : ""}" data-pcolor="${col}" style="--pc:${col}" title="${col}"></button>
              `).join("")}
            </div>
          </div>

          <button type="button" id="pic-ready-toggle" class="btn-primary">✅ J'AI TERMINÉ MON DESSIN</button>
          <p class="hint" style="margin:0; text-align:center;">
            Pas de panique si le chrono arrive à 0 : ton dessin tel qu'il est affiché sera envoyé automatiquement !
          </p>
        </div>
      `;

      const viewport = workArea.querySelector("#pic-viewport");
      const stage = workArea.querySelector("#pic-stage");
      const canvas = workArea.querySelector("#pic-canvas");
      const c2d = canvas.getContext("2d", { willReadFrequently: true });
      const zoomResetBtn = workArea.querySelector("#pic-zoom-reset");
      const readyBtn = workArea.querySelector("#pic-ready-toggle");

      c2d.fillStyle = "#ffffff";
      c2d.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Restaure le brouillon si le joueur a rafraîchi sa page en cours de manche
      if (assignment.myEntry?.type === "draw") {
        const existingSrc = safeImageSrc(assignment.myEntry.content);
        if (existingSrc) {
          const img = new Image();
          img.onload = () => {
            c2d.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);
            pushHistory();
          };
          img.src = existingSrc;
        }
      }

      const refreshBtn = () => {
        readyBtn.classList.toggle("btn-ready-done", isMarkedReady);
        readyBtn.textContent = isMarkedReady
          ? "✅ TERMINÉ — EN ATTENTE DES AUTRES (cliquer pour retoucher)"
          : "✅ J'AI TERMINÉ MON DESSIN";
      };
      refreshBtn();

      let activeTool = "brush";
      let activeColor = PALETTE[0];
      let activeSize = BRUSH_SIZES[1].size;

      const undoStack = [c2d.getImageData(0, 0, CANVAS_W, CANVAS_H)];
      const redoStack = [];
      function pushHistory() {
        undoStack.push(c2d.getImageData(0, 0, CANVAS_W, CANVAS_H));
        if (undoStack.length > 26) undoStack.shift();
        redoStack.length = 0;
        unmarkReadyIfNeeded(refreshBtn);
        scheduleDraftSave(2200);
      }
      function doUndo() {
        if (isTimeUpLocked || undoStack.length <= 1) return;
        redoStack.push(undoStack.pop());
        c2d.putImageData(undoStack[undoStack.length - 1], 0, 0);
        unmarkReadyIfNeeded(refreshBtn);
        scheduleDraftSave(2200);
      }
      function doRedo() {
        if (isTimeUpLocked || redoStack.length === 0) return;
        const next = redoStack.pop();
        undoStack.push(next);
        c2d.putImageData(next, 0, 0);
        unmarkReadyIfNeeded(refreshBtn);
        scheduleDraftSave(2200);
      }

      let zoomScale = 1;
      let panX = 0;
      let panY = 0;
      let spaceDown = false;

      function clampPan() {
        const vw = viewport.clientWidth || 1;
        const vh = viewport.clientHeight || 1;
        const minX = vw - vw * zoomScale;
        const minY = vh - vh * zoomScale;
        panX = Math.max(minX, Math.min(0, panX));
        panY = Math.max(minY, Math.min(0, panY));
      }

      function applyTransform() {
        stage.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomScale})`;
        zoomResetBtn.textContent = `${Math.round(zoomScale * 100)}%`;
      }

      function setZoomAt(newScale, pivotX, pivotY) {
        const clamped = Math.max(1, Math.min(4, newScale));
        const ratio = clamped / zoomScale;
        panX = pivotX - (pivotX - panX) * ratio;
        panY = pivotY - (pivotY - panY) * ratio;
        zoomScale = clamped;
        clampPan();
        applyTransform();
      }

      workArea.querySelector("#pic-zoom-in").addEventListener("click", () => {
        setZoomAt(zoomScale * 1.35, viewport.clientWidth / 2, viewport.clientHeight / 2);
      });
      workArea.querySelector("#pic-zoom-out").addEventListener("click", () => {
        setZoomAt(zoomScale / 1.35, viewport.clientWidth / 2, viewport.clientHeight / 2);
      });
      zoomResetBtn.addEventListener("click", () => {
        zoomScale = 1; panX = 0; panY = 0; applyTransform();
      });

      const onWheel = (e) => {
        e.preventDefault();
        const rect = viewport.getBoundingClientRect();
        const factor = e.deltaY < 0 ? 1.18 : 0.84;
        setZoomAt(zoomScale * factor, e.clientX - rect.left, e.clientY - rect.top);
      };
      viewport.addEventListener("wheel", onWheel, { passive: false });

      const pointers = new Map();
      let isDrawing = false;
      let isPanning = false;
      let inPinch = false;
      let strokeStartAt = 0;
      let preStrokeSnap = null;
      let shapeStart = null;
      let lastDrawPt = null;
      let panStart = null;
      let pinchInit = null;

      function getCanvasCoords(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        return {
          x: (clientX - rect.left) * (CANVAS_W / rect.width),
          y: (clientY - rect.top) * (CANVAS_H / rect.height)
        };
      }

      function drawShapePreview(start, end) {
        c2d.putImageData(preStrokeSnap, 0, 0);
        c2d.strokeStyle = activeColor;
        c2d.lineWidth = activeSize;
        c2d.lineCap = "round";
        c2d.lineJoin = "round";
        c2d.beginPath();
        if (activeTool === "line") {
          c2d.moveTo(start.x, start.y);
          c2d.lineTo(end.x, end.y);
        } else if (activeTool === "rect") {
          c2d.rect(start.x, start.y, end.x - start.x, end.y - start.y);
        } else if (activeTool === "circle") {
          const rx = Math.abs(end.x - start.x) / 2;
          const ry = Math.abs(end.y - start.y) / 2;
          const cx = (start.x + end.x) / 2;
          const cy = (start.y + end.y) / 2;
          c2d.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
        }
        c2d.stroke();
      }

      const onPointerDown = (e) => {
        if (isTimeUpLocked) return;
        if (e.button === 1 || e.button === 2) e.preventDefault();
        viewport.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (pointers.size === 2) {
          if (isDrawing && preStrokeSnap && performance.now() - strokeStartAt < 250) {
            c2d.putImageData(preStrokeSnap, 0, 0);
          }
          isDrawing = false;
          isPanning = false;
          inPinch = true;
          const [p1, p2] = [...pointers.values()];
          const rect = viewport.getBoundingClientRect();
          pinchInit = {
            dist: Math.hypot(p1.x - p2.x, p1.y - p2.y) || 1,
            midX: (p1.x + p2.x) / 2 - rect.left,
            midY: (p1.y + p2.y) / 2 - rect.top,
            scale: zoomScale,
            panX,
            panY
          };
          return;
        }

        if (pointers.size > 2 || inPinch) return;

        const wantsPan = activeTool === "pan" || spaceDown || e.button === 1 || e.button === 2;
        if (wantsPan) {
          isPanning = true;
          viewport.classList.add("grabbing");
          panStart = { x: e.clientX, y: e.clientY, panX, panY };
          return;
        }

        const pt = getCanvasCoords(e.clientX, e.clientY);

        if (activeTool === "fill") {
          if (floodFillCanvas(c2d, pt.x, pt.y, activeColor)) {
            pushHistory();
          }
          return;
        }

        preStrokeSnap = c2d.getImageData(0, 0, CANVAS_W, CANVAS_H);
        strokeStartAt = performance.now();
        isDrawing = true;
        shapeStart = pt;
        lastDrawPt = pt;

        if (activeTool === "brush" || activeTool === "eraser") {
          c2d.beginPath();
          c2d.moveTo(pt.x, pt.y);
          c2d.lineTo(pt.x + 0.1, pt.y + 0.1);
          c2d.strokeStyle = activeTool === "eraser" ? "#ffffff" : activeColor;
          c2d.lineWidth = activeTool === "eraser" ? activeSize * 1.45 : activeSize;
          c2d.lineCap = "round";
          c2d.lineJoin = "round";
          c2d.stroke();
        }
      };

      const onPointerMove = (e) => {
        if (isTimeUpLocked || !pointers.has(e.pointerId)) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (inPinch && pointers.size >= 2 && pinchInit) {
          const [p1, p2] = [...pointers.values()];
          const rect = viewport.getBoundingClientRect();
          const curDist = Math.hypot(p1.x - p2.x, p1.y - p2.y) || 1;
          const curMidX = (p1.x + p2.x) / 2 - rect.left;
          const curMidY = (p1.y + p2.y) / 2 - rect.top;
          const nextScale = Math.max(1, Math.min(4, pinchInit.scale * (curDist / pinchInit.dist)));
          const ratio = nextScale / pinchInit.scale;
          panX = curMidX - (pinchInit.midX - pinchInit.panX) * ratio;
          panY = curMidY - (pinchInit.midY - pinchInit.panY) * ratio;
          zoomScale = nextScale;
          clampPan();
          applyTransform();
          return;
        }

        if (isPanning && panStart) {
          panX = panStart.panX + (e.clientX - panStart.x);
          panY = panStart.panY + (e.clientY - panStart.y);
          clampPan();
          applyTransform();
          return;
        }

        if (!isDrawing) return;
        const pt = getCanvasCoords(e.clientX, e.clientY);

        if (activeTool === "brush" || activeTool === "eraser") {
          c2d.beginPath();
          c2d.moveTo(lastDrawPt.x, lastDrawPt.y);
          c2d.lineTo(pt.x, pt.y);
          c2d.strokeStyle = activeTool === "eraser" ? "#ffffff" : activeColor;
          c2d.lineWidth = activeTool === "eraser" ? activeSize * 1.45 : activeSize;
          c2d.lineCap = "round";
          c2d.lineJoin = "round";
          c2d.stroke();
          lastDrawPt = pt;
        } else if (shapeStart && preStrokeSnap) {
          drawShapePreview(shapeStart, pt);
        }
      };

      const onPointerUp = (e) => {
        pointers.delete(e.pointerId);
        if (isDrawing) {
          isDrawing = false;
          pushHistory();
        }
        if (isPanning) {
          isPanning = false;
          viewport.classList.remove("grabbing");
        }
        if (pointers.size === 0) {
          inPinch = false;
          pinchInit = null;
        }
      };

      const onCtxMenu = (e) => e.preventDefault();

      viewport.addEventListener("pointerdown", onPointerDown);
      viewport.addEventListener("pointermove", onPointerMove);
      viewport.addEventListener("pointerup", onPointerUp);
      viewport.addEventListener("pointercancel", onPointerUp);
      viewport.addEventListener("contextmenu", onCtxMenu);

      workArea.querySelectorAll("[data-tool]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTool = btn.dataset.tool;
          workArea.querySelectorAll("[data-tool]").forEach((b) => b.classList.toggle("active", b === btn));
          viewport.classList.toggle("pan-mode", activeTool === "pan");
        });
      });

      workArea.querySelectorAll("[data-size]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeSize = Number(btn.dataset.size);
          workArea.querySelectorAll("[data-size]").forEach((b) => b.classList.toggle("active", b === btn));
        });
      });

      workArea.querySelectorAll("[data-pcolor]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeColor = btn.dataset.pcolor;
          workArea.querySelectorAll("[data-pcolor]").forEach((b) => b.classList.toggle("active", b === btn));
          if (activeTool === "eraser" || activeTool === "pan") {
            activeTool = "brush";
            workArea.querySelectorAll("[data-tool]").forEach((b) => b.classList.toggle("active", b.dataset.tool === "brush"));
            viewport.classList.remove("pan-mode");
          }
        });
      });

      workArea.querySelector("#pic-undo").addEventListener("click", doUndo);
      workArea.querySelector("#pic-redo").addEventListener("click", doRedo);
      workArea.querySelector("#pic-clear").addEventListener("click", () => {
        if (isTimeUpLocked) return;
        c2d.fillStyle = "#ffffff";
        c2d.fillRect(0, 0, CANVAS_W, CANVAS_H);
        pushHistory();
      });

      const onKeyDown = (e) => {
        if (e.code === "Space" && !isTimeUpLocked) {
          spaceDown = true;
          viewport.classList.add("pan-mode");
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
          e.preventDefault();
          if (e.shiftKey) doRedo();
          else doUndo();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
          e.preventDefault();
          doRedo();
        }
      };
      const onKeyUp = (e) => {
        if (e.code === "Space") {
          spaceDown = false;
          if (activeTool !== "pan") viewport.classList.remove("pan-mode");
        }
      };
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);

      getCurrentPayload = () => exportCanvasCompact(canvas);

      // Bouton "Terminé" : sauvegarde + bascule le statut Prêt sans cacher ni supprimer le dessin
      readyBtn.addEventListener("click", async () => {
        if (isTimeUpLocked) return;
        if (isMarkedReady) {
          isMarkedReady = false;
          refreshBtn();
          await ctx.setData(`ready/${step}/${ctx.myId}`, null);
        } else {
          isMarkedReady = true;
          refreshBtn();
          clearTimeout(draftSaveTimer);
          await saveEntry(true);
          await ctx.setData(`ready/${step}/${ctx.myId}`, true);
        }
      });

      const prevCleanup = stepCleanup;
      stepCleanup = () => {
        if (prevCleanup) prevCleanup();
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
      };
    }

    // --- CHRONOMÈTRE SYNCHRONISÉ SUR L'HEURE SERVEUR ---
    const tickTimer = () => {
      const endTs = latestState?.stepEndTime || 0;
      if (!endTs) {
        timerEl.textContent = "∞";
        timerEl.classList.remove("urgent");
        return;
      }

      const remMs = endTs - serverNow();
      const remSec = Math.max(0, Math.ceil(remMs / 1000));
      const m = Math.floor(remSec / 60);
      const s = remSec % 60;
      timerEl.textContent = m > 0 ? `${m}:${String(s).padStart(2, "0")}` : `${s}s`;
      timerEl.classList.toggle("urgent", remSec <= 10);

      if (remMs <= 0 && !isTimeUpLocked) {
        handleTimeUp();
      }

      if (ctx.isHost() && remMs <= 0) {
        checkHostAdvance(latestState);
      }
    };

    tickTimer();
    const timerInterval = setInterval(tickTimer, 200);
    const drawCleanup = stepCleanup;
    stepCleanup = () => {
      clearInterval(timerInterval);
      clearTimeout(draftSaveTimer);
      if (drawCleanup) drawCleanup();
    };

    updateReadyBar(state);
  }

  // ==========================================
  // ÉCRAN 3 : RÉVÉLATION DISCUSSION PAR DISCUSSION
  // ==========================================
  function renderReveal(state) {
    cleanupStep();
    renderedKey = "reveal";

    const isHost = ctx.isHost();
    const order = state.order || [];
    const roster = state.roster || {};
    const totalSteps = state.totalSteps || 2;
    const bookIdx = Math.max(0, Math.min(order.length - 1, state.revealBookIdx || 0));
    const msgCount = Math.max(1, Math.min(totalSteps, state.revealMsgCount || 1));

    const bookOwnerId = order[bookIdx];
    const bookOwner = roster[bookOwnerId] || { name: "Joueur", color: "#fb5607", avatar: "" };
    const bookEntries = state.entries?.[bookOwnerId] || {};

    const bubblesHTML = [];
    for (let s = 0; s < msgCount; s++) {
      const entry = bookEntries[s];
      const fallbackIdx = ((bookIdx - s) % order.length + order.length) % order.length;
      const authorId = entry?.authorId || order[fallbackIdx];
      const author = roster[authorId] || {
        name: entry?.authorName || "Joueur",
        color: entry?.authorColor || "#00d4ff",
        avatar: ""
      };
      const isRight = s % 2 === 1;
      const prevEntry = s > 0 ? bookEntries[s - 1] : null;
      const prevAuthor = prevEntry ? (roster[prevEntry.authorId]?.name || prevEntry.authorName || "le précédent") : "";

      const replyLabel = s === 0
        ? "💡 Idée de départ"
        : (s % 2 === 1
            ? `🎨 A dessiné la phrase de ${prevAuthor}`
            : `🤔 A deviné le dessin de ${prevAuthor}`);

      let bodyHTML = "";
      if (!entry) {
        bodyHTML = `<div class="chat-text" style="color:#94a3b8; font-style:italic;">⏱️ Temps écoulé — rien envoyé</div>`;
      } else if (entry.type === "draw") {
        const imgSrc = safeImageSrc(entry.content);
        bodyHTML = imgSrc
          ? `
            <img src="${imgSrc}" alt="Dessin" class="chat-drawing" />
            <div style="display:flex; justify-content:flex-end;">
              <a href="${imgSrc}" download="pictionary_${ctx.esc(author.name)}_manche${s + 1}.webp" class="btn-ghost btn-mini" style="text-decoration:none;">💾 Enregistrer</a>
            </div>
          `
          : `<div class="chat-text" style="color:#94a3b8;">(Dessin indisponible)</div>`;
      } else {
        bodyHTML = `<div class="chat-text">« ${ctx.esc(entry.content)} »</div>`;
      }

      bubblesHTML.push(`
        <div class="chat-msg ${isRight ? "right" : ""}" style="--b-color:${author.color}">
          ${avatarMarkup(author.avatar, author.color, 38)}
          <div class="chat-bubble">
            <div class="chat-meta">
              <strong>${ctx.esc(author.name)}</strong>
              <span>• ${ctx.esc(replyLabel)}</span>
            </div>
            ${s > 0 && prevEntry?.type === "text" ? `<div class="chat-reply-tag">En réponse à : « ${ctx.esc(prevEntry.content)} »</div>` : ""}
            ${bodyHTML}
          </div>
        </div>
      `);
    }

    const isLastMsgOfBook = msgCount >= totalSteps;
    const isLastBook = bookIdx >= order.length - 1;
    const allFinished = isLastMsgOfBook && isLastBook;

    root.innerHTML = `
      <div class="card pic-card">
        <div class="panel-header">
          <h3 style="color:#ffb703;">💬 Discussion ${bookIdx + 1} / ${order.length} — lancée par <span style="color:${bookOwner.color};">${ctx.esc(bookOwner.name)}</span></h3>
          <span class="role-badge">Échange ${msgCount} / ${totalSteps}</span>
        </div>

        <div class="reveal-tabs">
          ${order.map((pid, i) => {
            const p = roster[pid] || { name: "?", color: "#00d4ff", avatar: "" };
            return `
              <button type="button" class="reveal-tab ${i === bookIdx ? "active" : ""}" data-book-idx="${i}" ${isHost ? "" : "disabled"}>
                ${avatarMarkup(p.avatar, p.color, 20)}
                <span>#${i + 1} ${ctx.esc(p.name)}</span>
              </button>
            `;
          }).join("")}
        </div>

        <div id="pic-chat-thread" class="chat-thread">
          ${bubblesHTML.join("")}
        </div>

        ${isHost ? `
          <div class="reveal-controls">
            ${!isLastMsgOfBook ? `
              <button type="button" id="rev-next-msg" class="btn-primary" style="flex:1;">➡️ ÉCHANGE SUIVANT</button>
              <button type="button" id="rev-all-book" class="btn-ghost">⏩ Tout révéler</button>
            ` : (!isLastBook ? `
              <button type="button" id="rev-next-book" class="btn-primary" style="flex:1; background:linear-gradient(135deg,#00d4ff,#4f46e5);">💬 DISCUSSION SUIVANTE (${bookIdx + 2}/${order.length})</button>
            ` : `
              <button type="button" id="rev-replay" class="btn-primary" style="flex:1; background:linear-gradient(135deg,#10b981,#00d4ff);">🔄 NOUVELLE PARTIE</button>
            `)}
            ${!allFinished ? `<button type="button" id="rev-replay-now" class="btn-ghost">🔄 Rejouer</button>` : ""}
          </div>
        ` : `<p class="hint" style="text-align:center;">L'hôte (👑) fait défiler chaque discussion dans l'ordre pour tout le monde !</p>`}
      </div>
    `;

    const scrollKey = `${bookIdx}_${msgCount}`;
    const thread = root.querySelector("#pic-chat-thread");
    if (thread && scrollKey !== revealScrollKey) {
      revealScrollKey = scrollKey;
      thread.scrollTop = thread.scrollHeight;
    }

    root.querySelectorAll(".chat-drawing").forEach((img) => {
      img.addEventListener("click", () => {
        const w = window.open();
        if (w) {
          w.document.write(`<body style="margin:0;background:#0b0d18;display:flex;align-items:center;justify-content:center;min-height:100vh;"><img src="${img.src}" style="max-width:96vw;max-height:96vh;background:#fff;border-radius:10px;" /></body>`);
        }
      });
    });

    if (isHost) {
      root.querySelectorAll("[data-book-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          ctx.updateData("", {
            revealBookIdx: Number(btn.dataset.bookIdx),
            revealMsgCount: 1
          });
        });
      });
      root.querySelector("#rev-next-msg")?.addEventListener("click", () => {
        ctx.updateData("", { revealMsgCount: Math.min(totalSteps, msgCount + 1) });
      });
      root.querySelector("#rev-all-book")?.addEventListener("click", () => {
        ctx.updateData("", { revealMsgCount: totalSteps });
      });
      root.querySelector("#rev-next-book")?.addEventListener("click", () => {
        ctx.updateData("", {
          revealBookIdx: Math.min(order.length - 1, bookIdx + 1),
          revealMsgCount: 1
        });
      });
      root.querySelector("#rev-replay")?.addEventListener("click", () => {
        ctx.setData("", { phase: "setup" });
      });
      root.querySelector("#rev-replay-now")?.addEventListener("click", () => {
        ctx.setData("", { phase: "setup" });
      });
    }
  }

  if (ctx.onPlayersChange) {
    ctx.onPlayersChange(() => {
      if (!latestState || !latestState.phase || latestState.phase === "setup") {
        renderSetup();
      } else if (latestState.phase === "playing") {
        updateReadyBar(latestState);
      } else if (latestState.phase === "reveal") {
        renderReveal(latestState);
      }
    });
  }

  ctx.listenData("", (data) => {
    latestState = data;

    if (!data || !data.phase || data.phase === "setup") {
      hostAdvancingKey = null;
      revealScrollKey = null;
      renderSetup();
      return;
    }

    if (data.phase === "playing") {
      const targetKey = `play_${data.matchId}_${data.step || 0}`;
      if (renderedKey !== targetKey) {
        mountPlayStep(data);
      } else {
        updateReadyBar(data);
      }
      return;
    }

    if (data.phase === "reveal") {
      renderReveal(data);
    }
  });

  activeCleanup = cleanupStep;
  loadSheetPrompts();
}

export function unmount() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
