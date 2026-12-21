// =========================================================
// PUISSANCE 4 — SALON MULTI-TABLES (MODÈLE BAR À ÉCHECS)
// Plusieurs plateaux simultanés • Spectateur live • Gravité animée • Bot IA
// =========================================================

const ROWS = 6;
const COLS = 7;
const EMPTY_BOARD = ".".repeat(ROWS * COLS);

const BOT_LEVELS = {
  easy:   { id: "easy",   label: "🤖 Facile",    depth: 1, noise: 0.35, name: "Bot Débutant" },
  medium: { id: "medium", label: "🤖 Moyen",     depth: 3, noise: 0.08, name: "Bot Tactique" },
  hard:   { id: "hard",   label: "🤖 Difficile", depth: 5, noise: 0.0,  name: "Bot Master" }
};

function findDropRow(boardStr, col) {
  if (col < 0 || col >= COLS) return -1;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (boardStr[r * COLS + col] === ".") return r;
  }
  return -1;
}

function checkWinner(boardStr) {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = boardStr[r * COLS + c];
      if (ch === ".") continue;
      for (const [dr, dc] of dirs) {
        const line = [r * COLS + c];
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && boardStr[nr * COLS + nc] === ch) {
          line.push(nr * COLS + nc);
          nr += dr;
          nc += dc;
        }
        if (line.length >= 4) {
          return { winner: ch, line };
        }
      }
    }
  }
  if (!boardStr.includes(".")) return { winner: "draw", line: [] };
  return { winner: null, line: [] };
}

// --- IA MINIMAX ALPHA-BÊTA POUR PUISSANCE 4 ---
function scoreWindow(cells, me, opp) {
  let myCnt = 0, oppCnt = 0, emptyCnt = 0;
  for (const ch of cells) {
    if (ch === me) myCnt++;
    else if (ch === opp) oppCnt++;
    else emptyCnt++;
  }
  if (myCnt === 4) return 10000;
  if (myCnt === 3 && emptyCnt === 1) return 14;
  if (myCnt === 2 && emptyCnt === 2) return 4;
  if (oppCnt === 3 && emptyCnt === 1) return -18;
  if (oppCnt === 2 && emptyCnt === 2) return -3;
  return 0;
}

function evaluateBoard(arr, me) {
  const opp = me === "R" ? "Y" : "R";
  let score = 0;

  // Bonus colonne centrale (clé stratégique au Puissance 4)
  for (let r = 0; r < ROWS; r++) {
    if (arr[r * COLS + 3] === me) score += 5;
    else if (arr[r * COLS + 3] === opp) score -= 4;
  }

  // Fenêtres horizontales
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      const i = r * COLS + c;
      score += scoreWindow([arr[i], arr[i + 1], arr[i + 2], arr[i + 3]], me, opp);
    }
  }
  // Fenêtres verticales
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r <= ROWS - 4; r++) {
      const i = r * COLS + c;
      score += scoreWindow([arr[i], arr[i + 7], arr[i + 14], arr[i + 21]], me, opp);
    }
  }
  // Diagonales descendantes
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      const i = r * COLS + c;
      score += scoreWindow([arr[i], arr[i + 8], arr[i + 16], arr[i + 24]], me, opp);
    }
  }
  // Diagonales montantes
  for (let r = 3; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      const i = r * COLS + c;
      score += scoreWindow([arr[i], arr[i - 6], arr[i - 12], arr[i - 18]], me, opp);
    }
  }
  return score;
}

function chooseBotColumn(boardStr, botSide, diffKey = "medium") {
  const cfg = BOT_LEVELS[diffKey] || BOT_LEVELS.medium;
  const opp = botSide === "R" ? "Y" : "R";
  const order = [3, 2, 4, 1, 5, 0, 6];
  const validCols = order.filter((c) => findDropRow(boardStr, c) !== -1);
  if (validCols.length === 0) return -1;

  // 1. Gagne immédiatement si possible
  for (const c of validCols) {
    const r = findDropRow(boardStr, c);
    const idx = r * COLS + c;
    const next = boardStr.slice(0, idx) + botSide + boardStr.slice(idx + 1);
    if (checkWinner(next).winner === botSide) return c;
  }
  // 2. Bloque une victoire immédiate adverse
  for (const c of validCols) {
    const r = findDropRow(boardStr, c);
    const idx = r * COLS + c;
    const next = boardStr.slice(0, idx) + opp + boardStr.slice(idx + 1);
    if (checkWinner(next).winner === opp) return c;
  }

  // En mode Facile, un peu d'aléatoire humain
  if (cfg.noise > 0 && Math.random() < cfg.noise) {
    return validCols[Math.floor(Math.random() * validCols.length)];
  }

  const arr = boardStr.split("");

  function minimax(depth, alpha, beta, maximizing) {
    const res = checkWinner(arr.join(""));
    if (res.winner === botSide) return 100000 + depth;
    if (res.winner === opp) return -100000 - depth;
    if (res.winner === "draw") return 0;
    if (depth === 0) return evaluateBoard(arr, botSide);

    const avail = order.filter((c) => {
      for (let r = ROWS - 1; r >= 0; r--) if (arr[r * COLS + c] === ".") return true;
      return false;
    });

    if (maximizing) {
      let best = -Infinity;
      for (const c of avail) {
        let r = ROWS - 1;
        while (r >= 0 && arr[r * COLS + c] !== ".") r--;
        arr[r * COLS + c] = botSide;
        const val = minimax(depth - 1, alpha, beta, false);
        arr[r * COLS + c] = ".";
        if (val > best) best = val;
        if (val > alpha) alpha = val;
        if (alpha >= beta) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const c of avail) {
        let r = ROWS - 1;
        while (r >= 0 && arr[r * COLS + c] !== ".") r--;
        arr[r * COLS + c] = opp;
        const val = minimax(depth - 1, alpha, beta, true);
        arr[r * COLS + c] = ".";
        if (val < best) best = val;
        if (val < beta) beta = val;
        if (alpha >= beta) break;
      }
      return best;
    }
  }

  let bestCol = validCols[0];
  let bestVal = -Infinity;
  for (const c of validCols) {
    const r = findDropRow(boardStr, c);
    arr[r * COLS + c] = botSide;
    const val = minimax(cfg.depth - 1, -Infinity, Infinity, false) + Math.random() * 0.6;
    arr[r * COLS + c] = ".";
    if (val > bestVal) {
      bestVal = val;
      bestCol = c;
    }
  }
  return bestCol;
}

// --- BRUITAGES WEB AUDIO (CLAC PLASTIQUE + REBOND) ---
function createP4Audio() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };
  const tone = (f1, f2, dur, type = "triangle", vol = 0.16, delay = 0) => {
    const a = ensure(); if (!a) return;
    const now = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, now);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(40, f2), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g); g.connect(a.destination);
    o.start(now); o.stop(now + dur + 0.02);
  };
  return {
    drop(row = 5) {
      // Plus le jeton tombe bas, plus le délai d'impact est légèrement décalé + rebond !
      const impactDelay = 0.1 + row * 0.032;
      tone(420, 145, 0.065, "triangle", 0.2, impactDelay);
      tone(340, 175, 0.045, "triangle", 0.11, impactDelay + 0.075);
    },
    win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.22, "triangle", 0.18, i * 0.085)),
    draw: () => { tone(330, 290, 0.18, "sine", 0.14, 0); tone(290, 250, 0.24, "sine", 0.14, 0.18); },
    tick: () => tone(780, 620, 0.04, "sine", 0.07)
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createP4Audio();

  let tables = {};
  let allRecords = {};
  let activeTableId = null; // null = Salon des tables ; string = plateau ouvert

  // Options de création de table
  let cfgTurnSec = 30;      // 0 | 15 | 30
  let cfgBotDiff = "medium";

  // Animations & timers locaux
  let moveLock = false;
  let botTimer = null;
  let clockInterval = null;
  let lastTickSec = -1;
  const seenMoveIds = new Map(); // tid -> lastMoveId animé

  function avatarHTML(p, size = 26) {
    if (!p) return `<span class="p4-av-empty" style="width:${size}px;height:${size}px;">?</span>`;
    if (p.isBot) {
      return `<span class="p4-av-bot" style="width:${size}px;height:${size}px;">🤖</span>`;
    }
    const src = ctx.safeAvatar ? ctx.safeAvatar(p.avatar) : "";
    const col = p.color || "#38bdf8";
    if (!src) {
      return `<span class="p4-av-fb" style="width:${size}px;height:${size}px;border-color:${col};background:${col}33;">${ctx.esc((p.name || "?").slice(0, 2).toUpperCase())}</span>`;
    }
    return `<img class="p4-av-img" src="${src}" alt="" style="width:${size}px;height:${size}px;border-color:${col};" />`;
  }

  container.innerHTML = `
    <style>
      .p4-shell { display: flex; flex-direction: column; gap: 12px; width: 100%; }
      .p4-shell:fullscreen { background: #060913; padding: 12px 16px; height: 100vh; overflow-y: auto; }
      #p4-root { display: flex; flex-direction: column; gap: 13px; width: 100%; }

      .p4-card { display: flex; flex-direction: column; gap: 13px; }
      .p4-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
      .p4-topbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }

      .p4-av-img, .p4-av-fb, .p4-av-bot, .p4-av-empty {
        border-radius: 50%; flex-shrink: 0; object-fit: cover;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 0.68rem; color: #ffffff;
        border: 2px solid #38bdf8; background: #090b14;
      }
      .p4-av-bot { border-color: #a855f7; background: rgba(168, 85, 247, 0.22); font-size: 0.9rem; }
      .p4-av-empty { border-style: dashed; border-color: rgba(255,255,255,0.22); color: #64748b; }

      .p4-chip {
        padding: 5px 10px; border-radius: 8px; font-size: 0.78rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .p4-chip.active { border-color: #facc15; background: rgba(250, 204, 21, 0.22); color: #ffffff; }

      /* === SALON MULTI-TABLES === */
      .p4-create-bar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 12px 14px; border-radius: 13px;
        background: rgba(8, 12, 24, 0.92); border: 1.5px solid rgba(56, 189, 248, 0.35);
      }

      .p4-tables-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(265px, 1fr)); gap: 12px;
      }
      .p4-table-card {
        background: rgba(10, 14, 26, 0.95); border: 2px solid rgba(255,255,255,0.14);
        border-radius: 14px; padding: 12px; display: flex; flex-direction: column; gap: 10px;
        transition: 0.14s;
      }
      .p4-table-card.mine { border-color: #00d4ff; box-shadow: 0 0 18px rgba(0, 212, 255, 0.22); }
      .p4-table-card.waiting { border-color: rgba(250, 204, 21, 0.55); }
      .p4-table-card.ended { border-color: rgba(34, 197, 94, 0.45); }

      .p4-t-head {
        display: flex; justify-content: space-between; align-items: center; gap: 6px;
        font-size: 0.82rem; font-weight: 900;
      }
      .p4-t-vs {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        padding: 7px 9px; border-radius: 10px; background: rgba(255,255,255,0.04);
      }
      .p4-t-player {
        display: flex; align-items: center; gap: 6px; min-width: 0; font-size: 0.8rem; font-weight: 800;
      }
      .p4-t-player span.nm { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 82px; }

      /* Mini plateau live dans la carte du salon */
      .p4-mini-board {
        display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px;
        padding: 6px; border-radius: 9px;
        background: linear-gradient(180deg, #1d4ed8, #1e3a8a);
        border: 1.5px solid #3b82f6;
        max-width: 175px; width: 100%; margin: 0 auto; aspect-ratio: 7 / 6;
      }
      .p4-mini-cell {
        border-radius: 50%; background: #090e1a;
        box-shadow: inset 0 1px 2px rgba(0,0,0,0.8);
      }
      .p4-mini-cell.R { background: radial-gradient(circle at 35% 30%, #fca5a5, #ef4444 55%, #991b1b); }
      .p4-mini-cell.Y { background: radial-gradient(circle at 35% 30%, #fef08a, #facc15 55%, #b45309); }
      .p4-mini-cell.win { box-shadow: 0 0 0 2px #ffffff, 0 0 8px #ffffff; }

      /* === VUE PLATEAU EN DIRECT === */
      .p4-game-layout {
        display: grid; grid-template-columns: minmax(0, 520px) minmax(240px, 1fr); gap: 16px;
        align-items: start; justify-content: center;
      }
      @media (max-width: 840px) { .p4-game-layout { grid-template-columns: 1fr; } }

      .p4-board-stage {
        display: flex; flex-direction: column; align-items: center; gap: 4px;
        width: 100%; max-width: 520px; margin: 0 auto;
        user-select: none; -webkit-user-select: none;
      }

      /* Rangée du jeton fantôme qui glisse au-dessus des colonnes */
      .p4-hover-rail {
        width: 100%; padding: 0 12px; height: 48px;
        display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px;
        align-items: center; justify-items: center;
      }
      .p4-ghost-slot {
        width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
        opacity: 0; transform: translateY(-6px); transition: opacity 0.12s, transform 0.12s;
        pointer-events: none;
      }
      .p4-ghost-slot.show { opacity: 1; transform: translateY(0); }
      .p4-ghost-disc {
        width: 78%; aspect-ratio: 1 / 1; max-width: 44px; border-radius: 50%;
      }
      .p4-ghost-disc.R {
        background: radial-gradient(circle at 32% 28%, #fca5a5, #ef4444 52%, #b91c1c);
        box-shadow: 0 0 16px rgba(239, 68, 68, 0.7), inset 0 0 0 3px rgba(255,255,255,0.28);
      }
      .p4-ghost-disc.Y {
        background: radial-gradient(circle at 32% 28%, #fef08a, #facc15 52%, #ca8a04);
        box-shadow: 0 0 16px rgba(250, 204, 21, 0.7), inset 0 0 0 3px rgba(255,255,255,0.32);
      }

      /* Plateau plastique bleu cobalt classique */
      .p4-board-frame {
        position: relative; width: 100%; aspect-ratio: 7 / 6;
        padding: 12px; border-radius: 18px;
        background: linear-gradient(160deg, #2563eb 0%, #1d4ed8 45%, #1e3a8a 100%);
        border: 3px solid #60a5fa;
        box-shadow:
          0 16px 38px rgba(0, 0, 0, 0.65),
          inset 0 3px 6px rgba(255, 255, 255, 0.3),
          inset 0 -6px 14px rgba(15, 23, 42, 0.65);
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        grid-template-rows: repeat(6, 1fr);
        gap: clamp(5px, 1.3vw, 10px);
        overflow: hidden;
      }
      .p4-board-feet {
        width: 96%; display: flex; justify-content: space-between;
      }
      .p4-foot {
        width: 34px; height: 12px; border-radius: 0 0 10px 10px;
        background: linear-gradient(180deg, #1e3a8a, #0f172a);
        border: 2px solid #3b82f6; border-top: 0;
      }

      .p4-cell {
        position: relative; border-radius: 50%;
        background: radial-gradient(circle at 50% 55%, #070b14 60%, #111827 100%);
        box-shadow: inset 0 4px 8px rgba(0, 0, 0, 0.85), 0 1px 0 rgba(255, 255, 255, 0.22);
        display: flex; align-items: center; justify-content: center;
      }
      .p4-cell.clickable { cursor: pointer; }
      .p4-cell.col-hover {
        box-shadow: inset 0 4px 8px rgba(0,0,0,0.8), 0 0 0 2px rgba(250, 204, 21, 0.55);
      }

      .p4-disc {
        width: 100%; height: 100%; border-radius: 50%; position: relative;
      }
      .p4-disc.R {
        background: radial-gradient(circle at 32% 28%, #fca5a5 0%, #ef4444 45%, #b91c1c 88%, #7f1d1d 100%);
        box-shadow: inset 0 0 0 4px rgba(127, 29, 29, 0.4), inset 0 3px 6px rgba(255, 255, 255, 0.42);
      }
      .p4-disc.Y {
        background: radial-gradient(circle at 32% 28%, #fef9c3 0%, #facc15 48%, #ca8a04 88%, #854d0e 100%);
        box-shadow: inset 0 0 0 4px rgba(133, 77, 14, 0.35), inset 0 3px 6px rgba(255, 255, 255, 0.5);
      }
      /* Anneau moulé intérieur façon vrai jeton Puissance 4 */
      .p4-disc::after {
        content: ""; position: absolute; inset: 18%; border-radius: 50%;
        border: 2px solid rgba(255, 255, 255, 0.24);
        box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.25);
      }
      .p4-disc.last-placed {
        box-shadow: 0 0 0 2.5px rgba(255, 255, 255, 0.85), inset 0 3px 6px rgba(255,255,255,0.45);
      }
      .p4-disc.win-cell {
        animation: p4WinGlow 0.65s ease-in-out infinite alternate;
        z-index: 4;
      }
      @keyframes p4WinGlow {
        from { transform: scale(0.95); box-shadow: 0 0 0 3px #ffffff, 0 0 12px #ffffff; }
        to   { transform: scale(1.06); box-shadow: 0 0 0 4px #facc15, 0 0 24px #facc15; }
      }

      /* Animation de chute avec gravité + léger rebond */
      .p4-disc.dropping {
        animation: p4Drop var(--drop-dur, 0.38s) cubic-bezier(0.25, 0.02, 0.55, 1) forwards;
      }
      @keyframes p4Drop {
        0%   { transform: translateY(var(--drop-start, -300%)); }
        78%  { transform: translateY(0%); }
        88%  { transform: translateY(-10%); }
        96%  { transform: translateY(0%); }
        98%  { transform: translateY(-3%); }
        100% { transform: translateY(0%); }
      }

      /* Panneau latéral du duel */
      .p4-side { display: flex; flex-direction: column; gap: 10px; }
      .p4-player-box {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        padding: 10px 12px; border-radius: 12px;
        background: rgba(10, 14, 26, 0.94); border: 2px solid rgba(255,255,255,0.12);
        border-left: 5px solid var(--sc);
      }
      .p4-player-box.active {
        border-color: var(--sc);
        box-shadow: 0 0 18px color-mix(in srgb, var(--sc) 35%, transparent);
      }
      .p4-score-big {
        font-family: ui-monospace, monospace; font-size: 1.35rem; font-weight: 900; color: #facc15;
      }
      .p4-status-box {
        padding: 12px; border-radius: 12px; text-align: center;
        background: rgba(8, 12, 24, 0.92); border: 1.5px solid rgba(56, 189, 248, 0.35);
        display: flex; flex-direction: column; gap: 8px; align-items: center;
      }
      .p4-timer-pill {
        font-family: ui-monospace, monospace; font-size: 1.05rem; font-weight: 900;
        padding: 3px 12px; border-radius: 99px;
        background: rgba(0, 212, 255, 0.14); border: 1.5px solid #00d4ff; color: #ffffff;
      }
      .p4-timer-pill.low { border-color: #ef4444; background: rgba(239, 68, 68, 0.25); color: #fecaca; }

      .p4-hof {
        background: rgba(8, 11, 22, 0.88); border: 1px solid rgba(239, 68, 68, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px;
      }
      .p4-hof-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 0.84rem; padding: 5px 9px; border-radius: 8px; background: rgba(255,255,255,0.04);
      }
    </style>

    <div id="p4-shell" class="p4-shell"><div id="p4-root"></div></div>
  `;

  const shellEl = container.querySelector("#p4-shell");
  const root = container.querySelector("#p4-root");

  function toggleFullscreen() {
    if (!document.fullscreenElement) shellEl.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  function myTableEntry() {
    return Object.values(tables || {}).find(
      (t) => t && (t.red?.id === ctx.myId || t.yellow?.id === ctx.myId)
    ) || null;
  }

  function nextTableNumber() {
    const nums = Object.values(tables || {}).map((t) => Number(t?.num) || 0);
    return (nums.length > 0 ? Math.max(...nums) : 0) + 1;
  }

  // --- ACTIONS SALON (CRÉER / REJOINDRE / QUITTER / SUPPRIMER) ---
  async function createTable(vsBot = false) {
    const existing = myTableEntry();
    if (existing && existing.status === "playing") {
      if (!confirm("Tu es déjà en partie sur une autre table. La quitter pour en créer une nouvelle ?")) return;
      await leaveOrDeleteTable(existing.id);
    } else if (existing && existing.status === "waiting" && existing.red?.id === ctx.myId) {
      await ctx.removeData(`tables/${existing.id}`);
    }

    const now = serverNow();
    const tid = `t_${now}_${Math.random().toString(36).slice(2, 5)}`;
    const num = nextTableNumber();
    const meSeat = { id: ctx.myId, name: ctx.myPseudo, color: ctx.myColor, avatar: ctx.myAvatar || "", isBot: false };
    const botCfg = BOT_LEVELS[cfgBotDiff] || BOT_LEVELS.medium;
    const yellowSeat = vsBot
      ? { id: `p4bot_${tid}`, name: botCfg.name, color: "#facc15", avatar: "", isBot: true }
      : null;

    await ctx.setData(`tables/${tid}`, {
      id: tid,
      num,
      status: vsBot ? "playing" : "waiting",
      turnSec: cfgTurnSec,
      botDiff: vsBot ? cfgBotDiff : null,
      red: meSeat,
      yellow: yellowSeat,
      board: EMPTY_BOARD,
      turn: "R",
      moveCount: 0,
      lastMove: null,
      winLine: [],
      winner: null,
      endReason: "",
      scoreR: 0,
      scoreY: 0,
      roundId: now,
      scoredRoundId: 0,
      turnStartedAt: now,
      createdAt: now,
      createdBy: ctx.myId
    });

    activeTableId = tid;
    render();
  }

  async function joinTable(tid) {
    const t = tables[tid];
    if (!t || t.status !== "waiting" || t.yellow) return;
    if (t.red?.id === ctx.myId) {
      activeTableId = tid;
      render();
      return;
    }

    // Si j'étais en attente sur une autre table, on la libère
    const prev = myTableEntry();
    if (prev && prev.id !== tid && prev.status === "waiting" && prev.red?.id === ctx.myId) {
      await ctx.removeData(`tables/${prev.id}`);
    }

    const now = serverNow();
    await ctx.updateData(`tables/${tid}`, {
      yellow: { id: ctx.myId, name: ctx.myPseudo, color: ctx.myColor, avatar: ctx.myAvatar || "", isBot: false },
      status: "playing",
      turn: "R",
      board: EMPTY_BOARD,
      moveCount: 0,
      lastMove: null,
      winLine: [],
      winner: null,
      endReason: "",
      roundId: now,
      turnStartedAt: now
    });

    activeTableId = tid;
    render();
  }

  async function leaveOrDeleteTable(tid) {
    const t = tables[tid];
    if (!t) { activeTableId = null; render(); return; }
    if (t.status === "waiting" || t.status === "ended" || t.yellow?.isBot || t.red?.isBot || ctx.isHost()) {
      await ctx.removeData(`tables/${tid}`);
    } else if (t.status === "playing") {
      // Abandon en cours de partie -> victoire pour l'adversaire
      const amRed = t.red?.id === ctx.myId;
      const winSide = amRed ? "Y" : "R";
      await ctx.updateData(`tables/${tid}`, {
        status: "ended",
        winner: winSide,
        endReason: `${ctx.myPseudo} a abandonné la table.`,
        scoreR: (t.scoreR || 0) + (winSide === "R" ? 1 : 0),
        scoreY: (t.scoreY || 0) + (winSide === "Y" ? 1 : 0)
      });
    }
    if (activeTableId === tid) activeTableId = null;
    render();
  }

  async function rematchTable(tid) {
    const t = tables[tid];
    if (!t || t.status !== "ended" || !t.red || !t.yellow) return;
    const now = serverNow();
    // Alterne qui commence (Rouge ou Jaune) pour que ce soit 100% équitable !
    const nextStarter = (t.scoreR + t.scoreY) % 2 === 1 ? "Y" : "R";
    await ctx.updateData(`tables/${tid}`, {
      status: "playing",
      board: EMPTY_BOARD,
      turn: nextStarter,
      moveCount: 0,
      lastMove: null,
      winLine: [],
      winner: null,
      endReason: "",
      roundId: now,
      turnStartedAt: now
    });
  }

  // --- COUP DANS UNE COLONNE ---
  async function dropInColumn(tid, col, byBot = false) {
    const t = tables[tid];
    if (!t || t.status !== "playing") return;
    if (!byBot && moveLock) return;

    const side = t.turn;
    const actor = side === "R" ? t.red : t.yellow;
    if (!actor) return;
    if (!byBot && actor.id !== ctx.myId) return;
    if (byBot && !actor.isBot) return;

    const boardStr = t.board && t.board.length === 42 ? t.board : EMPTY_BOARD;
    const row = findDropRow(boardStr, col);
    if (row === -1) return;

    if (!byBot) {
      moveLock = true;
      setTimeout(() => { moveLock = false; }, 320);
    }

    const idx = row * COLS + col;
    const nextBoard = boardStr.slice(0, idx) + side + boardStr.slice(idx + 1);
    const res = checkWinner(nextBoard);
    const now = serverNow();

    const patch = {
      board: nextBoard,
      moveCount: (t.moveCount || 0) + 1,
      lastMove: { id: `m_${now}_${idx}`, idx, col, row, side },
      turnStartedAt: now
    };

    if (res.winner === "R" || res.winner === "Y") {
      const winPlayer = res.winner === "R" ? t.red : t.yellow;
      patch.status = "ended";
      patch.winner = res.winner;
      patch.winLine = res.line;
      patch.endReason = `${winPlayer?.name || "?"} aligne 4 jetons !`;
      patch.scoreR = (t.scoreR || 0) + (res.winner === "R" ? 1 : 0);
      patch.scoreY = (t.scoreY || 0) + (res.winner === "Y" ? 1 : 0);
    } else if (res.winner === "draw") {
      patch.status = "ended";
      patch.winner = "draw";
      patch.winLine = [];
      patch.endReason = "Grille pleine — Match nul !";
    } else {
      patch.turn = side === "R" ? "Y" : "R";
    }

    await ctx.updateData(`tables/${tid}`, patch);
  }

  // --- ENREGISTREMENT DES SCORES CÔTÉ HÔTE (POUR TOUTES LES TABLES DU SALON) ---
  function processHostScoring(tablesObj) {
    if (!ctx.isHost() || !tablesObj) return;
    Object.values(tablesObj).forEach((t) => {
      if (!t || t.status !== "ended" || !t.roundId || t.scoredRoundId === t.roundId) return;
      // Marque immédiatement pour éviter tout double envoi
      ctx.updateData(`tables/${t.id}`, { scoredRoundId: t.roundId });

      const humans = [t.red, t.yellow].filter((p) => p && !p.isBot);
      if (humans.length === 0) return;

      const winPlayer = t.winner === "R" ? t.red : (t.winner === "Y" ? t.yellow : null);

      ctx.publishScore?.(t.roundId, humans.map((h) => ({
        name: h.name,
        color: h.color,
        pts: winPlayer && winPlayer.id === h.id ? 1 : 0,
        wins: winPlayer && winPlayer.id === h.id ? 1 : 0,
        games: 1
      })), {
        title: t.winner === "draw"
          ? `🤝 Match nul (Table #${t.num})`
          : `🔴 ${winPlayer?.name || "?"} gagne Table #${t.num}`,
        scoreLabel: `${t.moveCount || 0} coups`,
        detail: `${t.red?.name || "?"} vs ${t.yellow?.name || "?"}`,
        sortValue: serverNow()
      });

      if (ctx.saveRecord && winPlayer && !winPlayer.isBot) {
        const key = winPlayer.name.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 22) || winPlayer.id;
        const prev = allRecords[key] || { wins: 0 };
        const nextWins = (prev.wins || 0) + 1;
        ctx.saveRecord("puissance4", key, {
          name: winPlayer.name,
          color: winPlayer.color,
          wins: nextWins,
          scoreLabel: `${nextWins} victoire${nextWins > 1 ? "s" : ""}`,
          sortValue: nextWins,
          ts: serverNow()
        });
      }
    });
  }

  // --- PILOTAGE DU BOT IA SUR LA TABLE OUVERTE ---
  function scheduleBotIfNeeded(t) {
    clearTimeout(botTimer);
    if (!t || t.status !== "playing") return;
    const curSeat = t.turn === "R" ? t.red : t.yellow;
    const otherSeat = t.turn === "R" ? t.yellow : t.red;
    if (!curSeat?.isBot) return;

    // Le joueur humain assis à la table (ou l'hôte par défaut) calcule le coup du bot
    const shouldDriveBot = otherSeat?.id === ctx.myId || (ctx.isHost() && !ctx.getPlayers()[otherSeat?.id]);
    if (!shouldDriveBot) return;

    botTimer = setTimeout(() => {
      const fresh = tables[t.id];
      if (!fresh || fresh.status !== "playing" || fresh.turn !== t.turn) return;
      const col = chooseBotColumn(fresh.board || EMPTY_BOARD, fresh.turn, fresh.botDiff || "medium");
      if (col >= 0) dropInColumn(t.id, col, true);
    }, 520);
  }

  // --- RENDU MINI-PLATEAU POUR LES CARTES DU SALON ---
  function renderMiniBoardHTML(t) {
    const b = t.board && t.board.length === 42 ? t.board : EMPTY_BOARD;
    const winSet = new Set(t.winLine || []);
    let cells = "";
    for (let i = 0; i < 42; i++) {
      const ch = b[i];
      const cls = ch === "R" ? "R" : (ch === "Y" ? "Y" : "");
      cells += `<div class="p4-mini-cell ${cls} ${winSet.has(i) ? "win" : ""}"></div>`;
    }
    return `<div class="p4-mini-board">${cells}</div>`;
  }

  // --- RENDU SALON DES TABLES ---
  function renderLounge() {
    clearTimeout(botTimer);
    const list = Object.values(tables || {}).filter(Boolean).sort((a, b) => (a.num || 0) - (b.num || 0));
    const myTable = myTableEntry();
    const hof = Object.values(allRecords || {}).filter((r) => r && r.wins > 0).sort((a, b) => (b.wins || 0) - (a.wins || 0));

    root.innerHTML = `
      <div class="card p4-card">
        <div class="p4-topbar">
          <div>
            <strong style="color:#ef4444;font-size:1.12rem;">🔴 PUISSANCE 4 — SALON MULTI-TABLES</strong>
            <div style="font-size:0.78rem;color:#94a3b8;">Crée ta table ou rejoins un duel ! Plusieurs parties peuvent se jouer en même temps.</div>
          </div>
          <div class="p4-row">
            ${myTable ? `<button type="button" id="p4-resume-mine" class="btn-primary btn-mini">▶ Revenir à ma Table #${myTable.num}</button>` : ""}
            <button type="button" id="p4-fs-btn" class="btn-ghost btn-mini">⛶ Plein écran</button>
          </div>
        </div>

        <div class="p4-create-bar">
          <div class="p4-row">
            <strong style="font-size:0.8rem;color:#ffb703;">⏱️ Chrono / coup :</strong>
            ${[{ s: 0, l: "∞ Libre" }, { s: 15, l: "⚡ 15s" }, { s: 30, l: "30s" }].map((c) => `
              <button type="button" class="p4-chip ${cfgTurnSec === c.s ? "active" : ""}" data-tsec="${c.s}">${c.l}</button>
            `).join("")}
            <strong style="font-size:0.8rem;color:#c084fc;margin-left:6px;">Bot :</strong>
            ${Object.values(BOT_LEVELS).map((b) => `
              <button type="button" class="p4-chip ${cfgBotDiff === b.id ? "active" : ""}" data-bdiff="${b.id}">${b.label.replace("🤖 ", "")}</button>
            `).join("")}
          </div>
          <div class="p4-row">
            <button type="button" id="p4-new-pvp" class="btn-primary btn-mini" style="background:linear-gradient(135deg,#ef4444,#f59e0b);">➕ Créer une Table 1v1</button>
            <button type="button" id="p4-new-bot" class="btn-ghost btn-mini" style="border-color:#c084fc;color:#e9d5ff;">🤖 Jouer vs Bot</button>
          </div>
        </div>

        ${list.length === 0 ? `
          <div style="text-align:center;padding:28px 12px;border-radius:14px;background:rgba(255,255,255,0.03);border:1.5px dashed rgba(255,255,255,0.14);">
            <div style="font-size:2.4rem;margin-bottom:6px;">🔴🟡</div>
            <h3 style="margin:0 0 4px;">Aucune table ouverte dans le salon</h3>
            <p class="subtitle" style="margin:0;">Clique sur <strong>➕ Créer une Table 1v1</strong> pour défier un pote, ou lance une partie contre le Bot !</p>
          </div>
        ` : `
          <div class="p4-tables-grid">
            ${list.map((t) => {
              const amIn = t.red?.id === ctx.myId || t.yellow?.id === ctx.myId;
              const statusTxt = t.status === "waiting"
                ? "⏳ En attente d'un adversaire"
                : (t.status === "ended"
                    ? (t.winner === "draw" ? "🤝 Match nul" : `🏆 ${(t.winner === "R" ? t.red : t.yellow)?.name || "?"}`)
                    : `🔴 En cours (${t.moveCount || 0} coups)`);
              const canClose = ctx.isHost() || t.createdBy === ctx.myId || t.status === "ended";
              return `
                <div class="p4-table-card ${amIn ? "mine" : ""} ${t.status}">
                  <div class="p4-t-head">
                    <span style="color:#ffb703;">Table #${t.num} ${t.turnSec ? `• ⏱️${t.turnSec}s` : ""}</span>
                    <span style="font-size:0.72rem;color:${t.status === "playing" ? "#4ade80" : "#cbd5e1"};">${ctx.esc(statusTxt)}</span>
                  </div>

                  <div class="p4-t-vs">
                    <div class="p4-t-player">
                      <span>🔴</span>
                      ${avatarHTML(t.red, 22)}
                      <span class="nm" style="color:${t.red?.color || "#fff"};">${ctx.esc(t.red?.name || "?")}</span>
                    </div>
                    <strong style="color:#facc15;font-family:ui-monospace,monospace;">${t.scoreR || 0}-${t.scoreY || 0}</strong>
                    <div class="p4-t-player" style="flex-direction:row-reverse;">
                      <span>🟡</span>
                      ${avatarHTML(t.yellow, 22)}
                      <span class="nm" style="color:${t.yellow?.color || "#94a3b8"};">${t.yellow ? ctx.esc(t.yellow.name) : "Libre"}</span>
                    </div>
                  </div>

                  ${renderMiniBoardHTML(t)}

                  <div class="p4-row" style="justify-content:space-between;">
                    ${amIn ? `
                      <button type="button" class="btn-primary btn-mini" style="flex:1;" data-open-t="${t.id}">▶ Ouvrir ma table</button>
                    ` : (t.status === "waiting" ? `
                      <button type="button" class="btn-primary btn-mini" style="flex:1;background:linear-gradient(135deg,#eab308,#f97316);color:#090b14;" data-join-t="${t.id}">⚔️ Rejoindre (🟡)</button>
                    ` : `
                      <button type="button" class="btn-ghost btn-mini" style="flex:1;border-color:#00d4ff;color:#7dd3fc;" data-open-t="${t.id}">👀 Regarder</button>
                    `)}
                    ${canClose ? `<button type="button" class="btn-ghost btn-mini" data-del-t="${t.id}" title="Fermer cette table">🗑️</button>` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        `}

        <div class="p4-hof">
          <strong style="color:#ef4444;font-size:0.9rem;">🏆 Rois du Puissance 4 (All-Time)</strong>
          ${hof.length > 0 ? hof.slice(0, 8).map((r, i) => `
            <div class="p4-hof-row">
              <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`))} <strong style="color:${r.color || "#fff"};">${ctx.esc(r.name)}</strong></span>
              <strong style="color:#facc15;">${r.wins} victoire${r.wins > 1 ? "s" : ""}</strong>
            </div>
          `).join("") : `<div style="font-size:0.8rem;color:#94a3b8;">Aucune victoire enregistrée encore — ouvre la Table #1 !</div>`}
        </div>
      </div>
    `;

    root.querySelector("#p4-fs-btn")?.addEventListener("click", toggleFullscreen);
    root.querySelector("#p4-resume-mine")?.addEventListener("click", () => {
      if (myTable) { activeTableId = myTable.id; render(); }
    });
    root.querySelectorAll("[data-tsec]").forEach((b) => b.addEventListener("click", () => { cfgTurnSec = Number(b.dataset.tsec); renderLounge(); }));
    root.querySelectorAll("[data-bdiff]").forEach((b) => b.addEventListener("click", () => { cfgBotDiff = b.dataset.bdiff; renderLounge(); }));
    root.querySelector("#p4-new-pvp")?.addEventListener("click", () => createTable(false));
    root.querySelector("#p4-new-bot")?.addEventListener("click", () => createTable(true));

    root.querySelectorAll("[data-join-t]").forEach((b) => b.addEventListener("click", () => joinTable(b.dataset.joinT)));
    root.querySelectorAll("[data-open-t]").forEach((b) => b.addEventListener("click", () => { activeTableId = b.dataset.openT; render(); }));
    root.querySelectorAll("[data-del-t]").forEach((b) => b.addEventListener("click", () => {
      const tid = b.dataset.delT;
      if (confirm("Fermer cette table ?")) ctx.removeData(`tables/${tid}`);
    }));
  }

  // --- RENDU D'UNE TABLE OUVERTE ---
  function renderTableView(t) {
    const boardStr = t.board && t.board.length === 42 ? t.board : EMPTY_BOARD;
    const amRed = t.red?.id === ctx.myId;
    const amYellow = t.yellow?.id === ctx.myId;
    const mySide = amRed ? "R" : (amYellow ? "Y" : null);
    const isMyTurn = t.status === "playing" && mySide === t.turn;
    const winSet = new Set(t.winLine || []);

    // Détermine si le dernier coup doit jouer l'animation de chute + bruitage
    let animateIdx = -1;
    let animateRow = 0;
    if (t.lastMove?.id && seenMoveIds.get(t.id) !== t.lastMove.id) {
      seenMoveIds.set(t.id, t.lastMove.id);
      animateIdx = t.lastMove.idx;
      animateRow = t.lastMove.row ?? Math.floor(animateIdx / COLS);
      fx.drop(animateRow);
      if (t.status === "ended") {
        setTimeout(() => {
          if (t.winner === "draw") fx.draw();
          else fx.win();
        }, 320);
      }
    }

    scheduleBotIfNeeded(t);

    const otherTablesCount = Object.keys(tables || {}).filter((id) => id !== t.id).length;

    // 42 cellules de la grille
    let cellsHtml = "";
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const idx = r * COLS + c;
        const ch = boardStr[idx];
        const colOpen = findDropRow(boardStr, c) !== -1;
        const clickable = isMyTurn && colOpen;
        let discHtml = "";
        if (ch === "R" || ch === "Y") {
          const isWin = winSet.has(idx);
          const isLast = t.lastMove?.idx === idx;
          const isDrop = idx === animateIdx;
          const dropStartPct = -((r + 1.45) * 116);
          const dropDur = (0.22 + r * 0.045).toFixed(2);
          const styleAttr = isDrop ? `style="--drop-start:${dropStartPct}%;--drop-dur:${dropDur}s;"` : "";
          discHtml = `<div class="p4-disc ${ch} ${isLast ? "last-placed" : ""} ${isWin ? "win-cell" : ""} ${isDrop ? "dropping" : ""}" ${styleAttr}></div>`;
        }
        cellsHtml += `<div class="p4-cell ${clickable ? "clickable" : ""}" data-col="${c}">${discHtml}</div>`;
      }
    }

    // Rail de prévisualisation au-dessus des 7 colonnes
    const ghostHtml = Array.from({ length: COLS }, (_, c) => `
      <div class="p4-ghost-slot" data-ghost="${c}">
        <div class="p4-ghost-disc ${mySide || "R"}"></div>
      </div>
    `).join("");

    const remSec = (t.status === "playing" && t.turnSec > 0)
      ? Math.max(0, Math.ceil((t.turnSec * 1000 - (serverNow() - (t.turnStartedAt || serverNow()))) / 1000))
      : null;

    const curPlayer = t.turn === "R" ? t.red : t.yellow;

    root.innerHTML = `
      <div class="card p4-card">
        <div class="p4-topbar">
          <div class="p4-row">
            <button type="button" id="p4-back-lounge" class="btn-ghost btn-mini">← Salon (${otherTablesCount + 1} table${otherTablesCount > 0 ? "s" : ""})</button>
            <strong style="color:#ffb703;">🔴 Table #${t.num}</strong>
            ${!mySide ? `<span class="role-badge" style="color:#7dd3fc;">👀 SPECTATEUR</span>` : ""}
          </div>
          <div class="p4-row">
            <button type="button" id="p4-fs-btn" class="btn-ghost btn-mini">⛶ Plein écran</button>
            ${(mySide || ctx.isHost()) ? `
              <button type="button" id="p4-leave-t" class="btn-ghost btn-mini" style="color:#fca5a5;border-color:rgba(239,68,68,0.45);">
                ${t.status === "playing" && mySide && !t.yellow?.isBot ? "🏳️ Abandonner" : "✕ Fermer table"}
              </button>
            ` : ""}
          </div>
        </div>

        <div class="p4-game-layout">
          <div class="p4-board-stage">
            <div class="p4-hover-rail" id="p4-hover-rail">${ghostHtml}</div>
            <div class="p4-board-frame" id="p4-board">${cellsHtml}</div>
            <div class="p4-board-feet"><div class="p4-foot"></div><div class="p4-foot"></div></div>
          </div>

          <div class="p4-side">
            <div class="p4-player-box ${t.status === "playing" && t.turn === "R" ? "active" : ""}" style="--sc:#ef4444;">
              <div class="p4-row" style="min-width:0;">
                ${avatarHTML(t.red, 34)}
                <div style="min-width:0;">
                  <div style="font-weight:900;color:#ef4444;font-size:0.9rem;">🔴 ${ctx.esc(t.red?.name || "?")} ${amRed ? "<small style='color:#94a3b8'>(toi)</small>" : ""}</div>
                  <small style="color:#94a3b8;">Jetons Rouges</small>
                </div>
              </div>
              <span class="p4-score-big">${t.scoreR || 0}</span>
            </div>

            <div class="p4-player-box ${t.status === "playing" && t.turn === "Y" ? "active" : ""}" style="--sc:#facc15;">
              <div class="p4-row" style="min-width:0;">
                ${avatarHTML(t.yellow, 34)}
                <div style="min-width:0;">
                  <div style="font-weight:900;color:#facc15;font-size:0.9rem;">🟡 ${t.yellow ? ctx.esc(t.yellow.name) : "En attente..."} ${amYellow ? "<small style='color:#94a3b8'>(toi)</small>" : ""}</div>
                  <small style="color:#94a3b8;">${t.yellow ? "Jetons Jaunes" : "Place libre"}</small>
                </div>
              </div>
              <span class="p4-score-big">${t.scoreY || 0}</span>
            </div>

            ${t.status === "waiting" ? `
              <div class="p4-status-box">
                <div style="font-size:1.6rem;">⏳</div>
                <strong style="color:#facc15;">En attente d'un 2ᵉ joueur...</strong>
                <small style="color:#94a3b8;">Un autre joueur peut rejoindre cette Table #${t.num} depuis le salon.</small>
                ${!amRed ? `<button type="button" id="p4-join-here" class="btn-primary">⚔️ REJOINDRE EN 🟡 JAUNE</button>` : ""}
              </div>
            ` : (t.status === "ended" ? `
              <div class="p4-status-box" style="border-color:#22c55e;">
                <div style="font-size:2.1rem;">${t.winner === "draw" ? "🤝" : "🏆"}</div>
                <strong style="font-size:1.1rem;color:#ffb703;">
                  ${t.winner === "draw" ? "MATCH NUL !" : `VICTOIRE DE ${ctx.esc((t.winner === "R" ? t.red : t.yellow)?.name?.toUpperCase() || "?")} !`}
                </strong>
                <small style="color:#cbd5e1;">${ctx.esc(t.endReason || "")}</small>
                ${mySide ? `
                  <button type="button" id="p4-rematch" class="btn-primary" style="width:100%;background:linear-gradient(135deg,#22c55e,#0ea5e9);">🔄 REVANCHE</button>
                ` : `<small style="color:#94a3b8;">En attente d'une revanche...</small>`}
              </div>
            ` : `
              <div class="p4-status-box">
                <div style="font-size:0.75rem;color:#94a3b8;font-weight:800;letter-spacing:1px;">TOUR EN COURS</div>
                <strong style="font-size:1.05rem;color:${t.turn === "R" ? "#ef4444" : "#facc15"};">
                  ${t.turn === "R" ? "🔴" : "🟡"} ${ctx.esc(curPlayer?.name || "?")} ${isMyTurn ? "(À toi !)" : ""}
                </strong>
                ${remSec !== null ? `<span id="p4-timer" class="p4-timer-pill ${remSec <= 5 ? "low" : ""}">⏱️ ${remSec}s</span>` : ""}
                <small style="color:#94a3b8;">Coup #${(t.moveCount || 0) + 1}${isMyTurn ? " — Clique sur une colonne !" : ""}</small>
              </div>
            `)}
          </div>
        </div>
      </div>
    `;

    root.querySelector("#p4-back-lounge")?.addEventListener("click", () => {
      activeTableId = null;
      render();
    });
    root.querySelector("#p4-fs-btn")?.addEventListener("click", toggleFullscreen);
    root.querySelector("#p4-join-here")?.addEventListener("click", () => joinTable(t.id));
    root.querySelector("#p4-rematch")?.addEventListener("click", () => rematchTable(t.id));
    root.querySelector("#p4-leave-t")?.addEventListener("click", () => {
      if (t.status === "playing" && mySide && !t.yellow?.isBot) {
        if (!confirm("Abandonner la partie en cours ?")) return;
      }
      leaveOrDeleteTable(t.id);
    });

    // Interactions fluides sur les 7 colonnes (hover sans re-render pour préserver l'animation de chute !)
    if (isMyTurn) {
      const boardEl = root.querySelector("#p4-board");
      const setHoverCol = (col) => {
        root.querySelectorAll(".p4-ghost-slot").forEach((g) => {
          const gc = Number(g.dataset.ghost);
          g.classList.toggle("show", gc === col && findDropRow(boardStr, gc) !== -1);
        });
        boardEl.querySelectorAll(".p4-cell").forEach((cell) => {
          const cc = Number(cell.dataset.col);
          cell.classList.toggle("col-hover", cc === col && findDropRow(boardStr, cc) !== -1);
        });
      };

      boardEl.addEventListener("pointermove", (e) => {
        const cell = e.target.closest(".p4-cell");
        if (!cell) return;
        setHoverCol(Number(cell.dataset.col));
      });
      boardEl.addEventListener("pointerleave", () => setHoverCol(-1));
      boardEl.addEventListener("click", (e) => {
        const cell = e.target.closest(".p4-cell");
        if (!cell) return;
        dropInColumn(t.id, Number(cell.dataset.col), false);
      });
    }
  }

  function render() {
    if (activeTableId && !tables[activeTableId]) {
      activeTableId = null;
    }
    if (activeTableId && tables[activeTableId]) {
      renderTableView(tables[activeTableId]);
    } else {
      renderLounge();
    }
  }

  // Horloge 250ms pour le chrono par coup + timeout auto
  clockInterval = setInterval(() => {
    if (!activeTableId || !tables[activeTableId]) return;
    const t = tables[activeTableId];
    if (t.status !== "playing" || !t.turnSec) return;

    const remMs = Math.max(0, t.turnSec * 1000 - (serverNow() - (t.turnStartedAt || serverNow())));
    const sec = Math.ceil(remMs / 1000);
    const el = root.querySelector("#p4-timer");
    if (el) {
      el.textContent = `⏱️ ${sec}s`;
      el.classList.toggle("low", sec <= 5);
    }
    if (sec <= 5 && sec > 0 && sec !== lastTickSec) {
      lastTickSec = sec;
      fx.tick();
    }

    if (remMs <= 0) {
      const loser = t.turn === "R" ? t.red : t.yellow;
      const winSide = t.turn === "R" ? "Y" : "R";
      const winnerSeat = winSide === "R" ? t.red : t.yellow;
      // L'adversaire gagnant ou l'hôte valide le timeout
      if (winnerSeat?.id === ctx.myId || ctx.isHost()) {
        ctx.updateData(`tables/${t.id}`, {
          status: "ended",
          winner: winSide,
          endReason: `Temps écoulé pour ${loser?.name || "?"} !`,
          scoreR: (t.scoreR || 0) + (winSide === "R" ? 1 : 0),
          scoreY: (t.scoreY || 0) + (winSide === "Y" ? 1 : 0)
        });
      }
    }
  }, 250);

  // --- ÉCOUTES FIREBASE ---
  if (ctx.listenRecords) {
    ctx.listenRecords("puissance4", (recs) => {
      allRecords = recs || {};
      if (!activeTableId) renderLounge();
    });
  }

  const unsubPlayers = ctx.onPlayersChange?.(() => render());

  ctx.listenData("tables", (data) => {
    tables = data || {};
    processHostScoring(tables);
    render();
  });

  activeCleanup = () => {
    clearTimeout(botTimer);
    clearInterval(clockInterval);
    if (document.fullscreenElement === shellEl) { try { document.exitFullscreen(); } catch {} }
    if (typeof unsubPlayers === "function") unsubPlayers();
  };

  render();
}

export function unmount() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
}
