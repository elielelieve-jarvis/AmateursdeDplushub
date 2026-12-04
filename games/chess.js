// =========================================================
// BAR À ÉCHECS — MULTI-PLATEAUX LIVE (JUSQU'À 8 TABLES)
// =========================================================

const MAX_TABLES = 8;
const START_BOARD = "rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR";

const TIME_MODES = [
  { sec: 0,   label: "∞ Sans temps" },
  { sec: 180, label: "⚡ 3 min" },
  { sec: 300, label: "🔥 5 min" },
  { sec: 600, label: "⏱️ 10 min" },
  { sec: 900, label: "🏛️ 15 min" }
];

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// --- PIÈCES SVG NETTES (IDENTIQUES PC & MOBILE) ---
function pieceSVG(code) {
  if (!code || code === ".") return "";
  const isW = code === code.toUpperCase();
  const type = code.toLowerCase();
  const fill = isW ? "#f8fafc" : "#18181b";
  const stroke = isW ? "#0f172a" : "#e2e8f0";
  const accent = isW ? "#cbd5e1" : "#64748b";

  const shapes = {
    p: `<path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"/>`,
    r: `<path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/>`,
    n: `<path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/><circle cx="15" cy="15.5" r="1.2" fill="${stroke}" stroke="none"/>`,
    b: `<path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/><path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" fill="none" stroke="${accent}" stroke-width="1.6"/>`,
    q: `<circle cx="6" cy="12" r="2.6"/><circle cx="14" cy="9" r="2.6"/><circle cx="22.5" cy="8" r="2.6"/><circle cx="31" cy="9" r="2.6"/><circle cx="39" cy="12" r="2.6"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/>`,
    k: `<path d="M22.5 11.63V6M20 8h5" fill="none" stroke="${stroke}" stroke-width="2.2"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/><path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0" fill="none" stroke="${accent}" stroke-width="1.5"/>`
  };

  return `
    <svg class="ch-piece-svg" viewBox="0 0 45 45" aria-hidden="true">
      <g fill="${fill}" stroke="${stroke}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        ${shapes[type] || ""}
      </g>
    </svg>
  `;
}

// --- MOTEUR D'ÉCHECS COMPLET (ZÉRO DÉPENDANCE) ---
const pieceColor = (p) => (!p || p === "." ? null : (p === p.toUpperCase() ? "w" : "b"));
const inBounds = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

function isSquareAttacked(board, sq, byColor) {
  const r = Math.floor(sq / 8);
  const c = sq % 8;

  // Pions
  const pawnChar = byColor === "w" ? "P" : "p";
  const pawnRow = byColor === "w" ? r + 1 : r - 1;
  if (inBounds(pawnRow, c - 1) && board[pawnRow * 8 + c - 1] === pawnChar) return true;
  if (inBounds(pawnRow, c + 1) && board[pawnRow * 8 + c + 1] === pawnChar) return true;

  // Cavaliers
  const knightChar = byColor === "w" ? "N" : "n";
  const kJumps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  for (const [dr, dc] of kJumps) {
    const nr = r + dr, nc = c + dc;
    if (inBounds(nr, nc) && board[nr * 8 + nc] === knightChar) return true;
  }

  // Roi adjacent
  const kingChar = byColor === "w" ? "K" : "k";
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && board[nr * 8 + nc] === kingChar) return true;
    }
  }

  // Diagonales (Fou / Dame)
  const bChar = byColor === "w" ? "B" : "b";
  const qChar = byColor === "w" ? "Q" : "q";
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr * 8 + nc];
      if (p !== ".") {
        if (p === bChar || p === qChar) return true;
        break;
      }
      nr += dr; nc += dc;
    }
  }

  // Lignes / Colonnes (Tour / Dame)
  const rChar = byColor === "w" ? "R" : "r";
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr * 8 + nc];
      if (p !== ".") {
        if (p === rChar || p === qChar) return true;
        break;
      }
      nr += dr; nc += dc;
    }
  }
  return false;
}

function findKing(board, color) {
  return board.indexOf(color === "w" ? "K" : "k");
}

function isInCheck(board, color) {
  const kSq = findKing(board, color);
  if (kSq < 0) return false;
  return isSquareAttacked(board, kSq, color === "w" ? "b" : "w");
}

function applyMoveOnState(state, move, promoPiece = "q") {
  const arr = state.board.split("");
  const piece = arr[move.from];
  const color = pieceColor(piece);
  const type = piece.toLowerCase();
  const captured = arr[move.to];
  let didCapture = captured !== ".";

  arr[move.from] = ".";

  // Prise en passant
  if (move.isEp) {
    const capSq = Math.floor(move.from / 8) * 8 + (move.to % 8);
    arr[capSq] = ".";
    didCapture = true;
  }

  // Roque
  if (move.castle === "K") { arr[63] = "."; arr[61] = "R"; }
  else if (move.castle === "Q") { arr[56] = "."; arr[59] = "R"; }
  else if (move.castle === "k") { arr[7] = "."; arr[5] = "r"; }
  else if (move.castle === "q") { arr[0] = "."; arr[3] = "r"; }

  // Promotion
  if (move.isPromo) {
    const pCode = (promoPiece || "q").toLowerCase();
    arr[move.to] = color === "w" ? pCode.toUpperCase() : pCode;
  } else {
    arr[move.to] = piece;
  }

  // Droits de roque
  let castling = state.castling || "";
  if (move.from === 60) castling = castling.replace(/[KQ]/g, "");
  if (move.from === 4) castling = castling.replace(/[kq]/g, "");
  if (move.from === 63 || move.to === 63) castling = castling.replace("K", "");
  if (move.from === 56 || move.to === 56) castling = castling.replace("Q", "");
  if (move.from === 7 || move.to === 7) castling = castling.replace("k", "");
  if (move.from === 0 || move.to === 0) castling = castling.replace("q", "");

  // Case en passant
  const ep = (type === "p" && Math.abs(move.to - move.from) === 16)
    ? (move.from + move.to) / 2
    : -1;

  return {
    board: arr.join(""),
    turn: color === "w" ? "b" : "w",
    castling,
    ep,
    didCapture
  };
}

function generateLegalMovesForSquare(state, from) {
  const board = state.board;
  const piece = board[from];
  const color = pieceColor(piece);
  if (!color || color !== state.turn) return [];

  const opp = color === "w" ? "b" : "w";
  const type = piece.toLowerCase();
  const r = Math.floor(from / 8);
  const c = from % 8;
  const pseudo = [];

  if (type === "p") {
    const dir = color === "w" ? -1 : 1;
    const startRow = color === "w" ? 6 : 1;
    const promoRow = color === "w" ? 0 : 7;

    const r1 = r + dir;
    if (inBounds(r1, c) && board[r1 * 8 + c] === ".") {
      pseudo.push({ from, to: r1 * 8 + c, isPromo: r1 === promoRow });
      const r2 = r + dir * 2;
      if (r === startRow && board[r2 * 8 + c] === ".") {
        pseudo.push({ from, to: r2 * 8 + c });
      }
    }
    for (const dc of [-1, 1]) {
      const nc = c + dc;
      if (!inBounds(r1, nc)) continue;
      const to = r1 * 8 + nc;
      if (pieceColor(board[to]) === opp) {
        pseudo.push({ from, to, isPromo: r1 === promoRow, isCap: true });
      } else if (to === state.ep) {
        pseudo.push({ from, to, isEp: true, isCap: true });
      }
    }
  } else if (type === "n") {
    for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
      const nr = r + dr, nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const to = nr * 8 + nc;
      if (pieceColor(board[to]) !== color) pseudo.push({ from, to, isCap: board[to] !== "." });
    }
  } else if (type === "b" || type === "r" || type === "q") {
    const dirs = [];
    if (type !== "r") dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    if (type !== "b") dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    for (const [dr, dc] of dirs) {
      let nr = r + dr, nc = c + dc;
      while (inBounds(nr, nc)) {
        const to = nr * 8 + nc;
        const tCol = pieceColor(board[to]);
        if (tCol === color) break;
        pseudo.push({ from, to, isCap: tCol === opp });
        if (tCol === opp) break;
        nr += dr; nc += dc;
      }
    }
  } else if (type === "k") {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const to = nr * 8 + nc;
        if (pieceColor(board[to]) !== color) pseudo.push({ from, to, isCap: board[to] !== "." });
      }
    }
    const castling = state.castling || "";
    if (color === "w" && from === 60 && !isSquareAttacked(board, 60, "b")) {
      if (castling.includes("K") && board[63] === "R" && board[61] === "." && board[62] === "." &&
          !isSquareAttacked(board, 61, "b") && !isSquareAttacked(board, 62, "b")) {
        pseudo.push({ from: 60, to: 62, castle: "K" });
      }
      if (castling.includes("Q") && board[56] === "R" && board[57] === "." && board[58] === "." && board[59] === "." &&
          !isSquareAttacked(board, 59, "b") && !isSquareAttacked(board, 58, "b")) {
        pseudo.push({ from: 60, to: 58, castle: "Q" });
      }
    } else if (color === "b" && from === 4 && !isSquareAttacked(board, 4, "w")) {
      if (castling.includes("k") && board[7] === "r" && board[5] === "." && board[6] === "." &&
          !isSquareAttacked(board, 5, "w") && !isSquareAttacked(board, 6, "w")) {
        pseudo.push({ from: 4, to: 6, castle: "k" });
      }
      if (castling.includes("q") && board[0] === "r" && board[1] === "." && board[2] === "." && board[3] === "." &&
          !isSquareAttacked(board, 3, "w") && !isSquareAttacked(board, 2, "w")) {
        pseudo.push({ from: 4, to: 2, castle: "q" });
      }
    }
  }

  return pseudo.filter((mv) => {
    const next = applyMoveOnState(state, mv, "q");
    return !isInCheck(next.board, color);
  });
}

function hasAnyLegalMove(state) {
  for (let i = 0; i < 64; i++) {
    if (pieceColor(state.board[i]) === state.turn) {
      if (generateLegalMovesForSquare(state, i).length > 0) return true;
    }
  }
  return false;
}

function isInsufficientMaterial(board) {
  const pieces = [];
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (p !== "." && p !== "K" && p !== "k") pieces.push(p.toLowerCase());
  }
  if (pieces.length === 0) return true;
  if (pieces.length === 1 && (pieces[0] === "b" || pieces[0] === "n")) return true;
  return false;
}

function computeMaterialDiff(board) {
  let w = 0, b = 0;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (p === ".") continue;
    const val = PIECE_VALUES[p.toLowerCase()] || 0;
    if (p === p.toUpperCase()) w += val;
    else b += val;
  }
  return { w: w - b, b: b - w };
}

function formatClock(ms, timeSec) {
  if (!timeSec || timeSec <= 0) return "∞";
  const clamped = Math.max(0, ms);
  const totalSec = Math.ceil(clamped / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  if (clamped < 10000 && clamped > 0) {
    const tenths = Math.floor((clamped % 1000) / 100);
    return `0:${String(Math.floor(clamped / 1000)).padStart(2, "0")}.${tenths}`;
  }
  return `${min}:${String(sec).padStart(2, "0")}`;
}

// --- BRUITAGES WEB AUDIO ---
function createChessAudio() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };
  return {
    move(isCap = false, isCheck = false) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.type = isCap ? "triangle" : "sine";
      o.frequency.setValueAtTime(isCap ? 260 : 190, now);
      o.frequency.exponentialRampToValueAtTime(isCap ? 90 : 75, now + 0.065);
      g.gain.setValueAtTime(isCap ? 0.28 : 0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      o.connect(g); g.connect(a.destination); o.start(now); o.stop(now + 0.08);
      if (isCheck) {
        const o2 = a.createOscillator(), g2 = a.createGain();
        o2.type = "sawtooth"; o2.frequency.setValueAtTime(640, now + 0.03);
        o2.frequency.exponentialRampToValueAtTime(480, now + 0.16);
        g2.gain.setValueAtTime(0.14, now + 0.03); g2.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        o2.connect(g2); g2.connect(a.destination); o2.start(now + 0.03); o2.stop(now + 0.19);
      }
    },
    end(won = true) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const notes = won ? [523, 659, 784, 1046] : [392, 349, 311, 262];
      notes.forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = "triangle"; o.frequency.setValueAtTime(f, now + i * 0.09);
        g.gain.setValueAtTime(0.16, now + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.26);
        o.connect(g); g.connect(a.destination);
        o.start(now + i * 0.09); o.stop(now + i * 0.09 + 0.28);
      });
    }
  };
}

function makeFreshTable(num, timeSec = 300) {
  return {
    id: `t${num}`,
    num,
    status: "waiting",
    timeSec,
    white: null,
    black: null,
    board: START_BOARD,
    turn: "w",
    castling: "KQkq",
    ep: -1,
    lastFrom: -1,
    lastTo: -1,
    moveCount: 0,
    whiteMs: timeSec * 1000,
    blackMs: timeSec * 1000,
    turnStartedAt: 0,
    drawOfferBy: null,
    winner: null,
    endReason: "",
    roundId: 0
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createChessAudio();

  let tablesMap = {};
  let viewMode = "bar"; // "bar" | "focus"
  let focusedTableId = null;
  let manualFlip = {};
  let selectedSq = { tableId: null, sq: -1 };
  let pendingPromo = null; // { tableId, move }
  let initializedRoom = false;

  const recordedRoundIds = new Set();
  const prevMoveCounts = new Map();
  const prevStatuses = new Map();
  let toastTimer = null;

  function avatarMarkup(avatar, color, size = 26) {
    const src = ctx.safeAvatar ? ctx.safeAvatar(avatar) : "";
    if (!src) return `<span class="ch-av-dot" style="width:${size}px;height:${size}px;background:${color};"></span>`;
    return `<img class="ch-av-img" src="${src}" alt="" style="width:${size}px;height:${size}px;border-color:${color};" />`;
  }

  container.innerHTML = `
    <style>
      #ch-root { display: flex; flex-direction: column; gap: 14px; position: relative; }

      .ch-topbar {
        display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;
        background: rgba(12, 16, 30, 0.9); border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 14px; padding: 10px 14px;
      }
      .ch-top-left { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .ch-status-pill {
        font-size: 0.78rem; font-weight: 800; padding: 4px 10px; border-radius: 99px;
        background: rgba(0, 212, 255, 0.14); border: 1px solid rgba(0, 212, 255, 0.45); color: #7dd3fc;
      }
      .ch-status-pill.playing {
        background: rgba(34, 197, 94, 0.16); border-color: rgba(34, 197, 94, 0.55); color: #86efac;
      }
      .ch-top-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

      .ch-toast {
        position: fixed; top: 82px; left: 50%; transform: translateX(-50%); z-index: 90;
        background: rgba(10, 14, 28, 0.96); color: #ffb703; border: 1.5px solid #ffb703;
        padding: 8px 18px; border-radius: 99px; font-weight: 800; font-size: 0.88rem;
        box-shadow: 0 8px 28px rgba(0,0,0,0.55); opacity: 0; pointer-events: none; transition: opacity 0.18s;
      }
      .ch-toast.show { opacity: 1; }

      /* GRILLE MULTI-PLATEAUX (BAR À JEUX) */
      .ch-bar-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(310px, 1fr));
        gap: 14px;
        align-items: start;
      }

      /* VUE FOCUS + MINI-PLATEAUX LIVE À CÔTÉ */
      .ch-focus-layout {
        display: grid;
        grid-template-columns: minmax(320px, 560px) minmax(240px, 1fr);
        gap: 16px;
        align-items: start;
        justify-content: center;
      }
      @media (max-width: 900px) {
        .ch-focus-layout { grid-template-columns: 1fr; }
      }
      .ch-side-rail {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
        gap: 12px;
      }

      /* CARTE D'UNE TABLE */
      .ch-table-card {
        background: rgba(12, 16, 30, 0.92);
        border: 1.5px solid rgba(255, 255, 255, 0.14);
        border-radius: 16px; padding: 12px;
        display: flex; flex-direction: column; gap: 9px;
        transition: border-color 0.15s, box-shadow 0.15s;
      }
      .ch-table-card.my-table {
        border-color: rgba(0, 212, 255, 0.65);
        box-shadow: 0 0 22px rgba(0, 212, 255, 0.16);
      }
      .ch-table-card.my-turn {
        border-color: #22c55e;
        box-shadow: 0 0 24px rgba(34, 197, 94, 0.25);
      }
      .ch-table-card.mini-card { padding: 9px; gap: 6px; cursor: pointer; }
      .ch-table-card.mini-card:hover { border-color: #ffb703; }

      .ch-t-head {
        display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap;
      }
      .ch-t-title { font-weight: 900; font-size: 0.94rem; color: #f8fafc; display: flex; align-items: center; gap: 6px; }
      .ch-badge {
        font-size: 0.68rem; font-weight: 900; padding: 2px 7px; border-radius: 99px;
        text-transform: uppercase; letter-spacing: 0.4px;
      }
      .ch-badge.waiting { background: rgba(250, 204, 21, 0.15); color: #facc15; border: 1px solid rgba(250, 204, 21, 0.45); }
      .ch-badge.playing { background: rgba(34, 197, 94, 0.16); color: #4ade80; border: 1px solid rgba(34, 197, 94, 0.5); }
      .ch-badge.ended   { background: rgba(192, 132, 252, 0.18); color: #d8b4fe; border: 1px solid rgba(192, 132, 252, 0.5); }

      .ch-time-row { display: flex; flex-wrap: wrap; gap: 4px; }
      .ch-time-chip {
        font-size: 0.72rem; font-weight: 800; padding: 3px 8px; border-radius: 8px;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.14);
        color: #cbd5e1; cursor: pointer;
      }
      .ch-time-chip.active {
        background: rgba(251, 86, 7, 0.24); border-color: #fb5607; color: #ffffff;
      }

      /* BARRE JOUEUR (BLANCS / NOIRS) */
      .ch-seat-bar {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        padding: 6px 9px; border-radius: 10px;
        background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08);
        min-height: 40px;
      }
      .ch-seat-bar.active-turn {
        background: rgba(34, 197, 94, 0.14); border-color: rgba(34, 197, 94, 0.55);
      }
      .ch-seat-left { display: flex; align-items: center; gap: 7px; min-width: 0; font-weight: 800; font-size: 0.84rem; }
      .ch-seat-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 150px; }
      .ch-av-img { border-radius: 50%; border: 2px solid #fff; object-fit: cover; background: #090b14; flex-shrink: 0; }
      .ch-av-dot { border-radius: 50%; display: inline-block; flex-shrink: 0; }
      .ch-mat-adv { font-size: 0.72rem; color: #94a3b8; font-weight: 800; }

      .ch-clock {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 0.94rem; font-weight: 900; padding: 3px 9px; border-radius: 8px;
        background: rgba(5, 8, 18, 0.88); border: 1px solid rgba(255,255,255,0.16);
        color: #e2e8f0; min-width: 62px; text-align: center;
      }
      .ch-clock.running { border-color: #22c55e; color: #ffffff; }
      .ch-clock.low { border-color: #ef4444; color: #fca5a5; animation: chPulse 0.8s infinite; }
      @keyframes chPulse { 50% { background: rgba(220, 38, 38, 0.45); } }

      .ch-sit-btn {
        font-size: 0.78rem; font-weight: 800; padding: 5px 10px; border-radius: 8px;
        background: rgba(0, 212, 255, 0.14); border: 1px solid rgba(0, 212, 255, 0.45);
        color: #e0f2fe; cursor: pointer;
      }
      .ch-sit-btn:hover { background: rgba(0, 212, 255, 0.28); }
      .ch-leave-seat {
        font-size: 0.72rem; font-weight: 800; padding: 3px 8px; border-radius: 7px;
        background: rgba(255, 0, 110, 0.14); border: 1px solid rgba(255, 0, 110, 0.4);
        color: #fda4af; cursor: pointer;
      }

      /* PLATEAU D'ÉCHECS 8x8 */
      .ch-board-wrap { position: relative; width: 100%; aspect-ratio: 1 / 1; border-radius: 10px; overflow: hidden; border: 2px solid rgba(255,255,255,0.18); }
      .ch-board {
        display: grid; grid-template-columns: repeat(8, 1fr); grid-template-rows: repeat(8, 1fr);
        width: 100%; height: 100%; user-select: none;
      }
      .ch-sq {
        position: relative; display: flex; align-items: center; justify-content: center;
        cursor: pointer; touch-action: manipulation;
      }
      .ch-sq.light { background: #cbd5e1; }
      .ch-sq.dark  { background: #475569; }
      .ch-sq.last-move { box-shadow: inset 0 0 0 99px rgba(250, 204, 21, 0.36); }
      .ch-sq.selected  { box-shadow: inset 0 0 0 99px rgba(0, 212, 255, 0.46); }
      .ch-sq.in-check  { box-shadow: inset 0 0 18px 4px rgba(239, 68, 68, 0.92); }

      .ch-sq.legal-dot::after {
        content: ""; position: absolute; width: 30%; height: 30%; border-radius: 50%;
        background: rgba(14, 165, 233, 0.82); box-shadow: 0 0 6px rgba(0,0,0,0.45);
      }
      .ch-sq.legal-cap::after {
        content: ""; position: absolute; inset: 7%; border-radius: 50%;
        border: 4px solid rgba(239, 68, 68, 0.85); pointer-events: none;
      }

      .ch-piece-svg { width: 88%; height: 88%; pointer-events: none; filter: drop-shadow(0 2px 2px rgba(0,0,0,0.38)); }
      .ch-coord-r {
        position: absolute; top: 2px; left: 3px; font-size: 0.56rem; font-weight: 900;
        opacity: 0.65; pointer-events: none; color: #0f172a;
      }
      .ch-sq.dark .ch-coord-r, .ch-sq.dark .ch-coord-f { color: #e2e8f0; }
      .ch-coord-f {
        position: absolute; bottom: 1px; right: 3px; font-size: 0.56rem; font-weight: 900;
        opacity: 0.65; pointer-events: none; color: #0f172a;
      }
      .mini-card .ch-coord-r, .mini-card .ch-coord-f { display: none; }

      /* OVERLAYS PROMOTION & FIN DE PARTIE */
      .ch-promo-ov {
        position: absolute; inset: 0; z-index: 6;
        background: rgba(6, 10, 22, 0.84); backdrop-filter: blur(4px);
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px;
      }
      .ch-promo-grid { display: flex; gap: 10px; }
      .ch-promo-btn {
        width: 58px; height: 58px; border-radius: 12px; padding: 6px;
        background: rgba(255,255,255,0.12); border: 2px solid #ffb703; cursor: pointer;
        display: flex; align-items: center; justify-content: center;
      }
      .ch-promo-btn:hover { background: rgba(255, 183, 3, 0.3); transform: scale(1.06); }

      .ch-banner {
        padding: 8px 10px; border-radius: 10px; font-size: 0.82rem; font-weight: 800;
        text-align: center; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      }
      .ch-banner.end { background: rgba(192, 132, 252, 0.16); border: 1px solid rgba(192, 132, 252, 0.5); color: #f3e8ff; }
      .ch-banner.draw { background: rgba(250, 204, 21, 0.16); border: 1px solid rgba(250, 204, 21, 0.55); color: #fef08a; }

      .ch-t-foot { display: flex; gap: 6px; flex-wrap: wrap; justify-content: space-between; align-items: center; }
      .ch-mini-btn {
        font-size: 0.74rem; font-weight: 800; padding: 4px 9px; border-radius: 8px;
        background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.16);
        color: #e2e8f0; cursor: pointer;
      }
      .ch-mini-btn:hover { border-color: #00d4ff; color: #fff; }
      .ch-mini-btn.danger { border-color: rgba(239, 68, 68, 0.45); color: #fca5a5; }
    </style>

    <div id="ch-root">
      <div id="ch-toast" class="ch-toast"></div>
      <div id="ch-topbar" class="ch-topbar"></div>
      <div id="ch-stage"></div>
    </div>
  `;

  const toastEl = container.querySelector("#ch-toast");
  const topbarEl = container.querySelector("#ch-topbar");
  const stageEl = container.querySelector("#ch-stage");

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2300);
  }

  function getSortedTables() {
    return Object.values(tablesMap || {})
      .filter((t) => t && t.id)
      .sort((a, b) => (a.num || 0) - (b.num || 0));
  }

  function findMySeat() {
    for (const t of getSortedTables()) {
      if (t.white?.id === ctx.myId) return { table: t, side: "w" };
      if (t.black?.id === ctx.myId) return { table: t, side: "b" };
    }
    return null;
  }

  function getLiveClocks(t) {
    if (!t.timeSec || t.timeSec <= 0) return { w: 0, b: 0 };
    let w = t.whiteMs ?? t.timeSec * 1000;
    let b = t.blackMs ?? t.timeSec * 1000;
    if (t.status === "playing" && t.turnStartedAt) {
      const elapsed = Math.max(0, serverNow() - t.turnStartedAt);
      if (t.turn === "w") w = Math.max(0, w - elapsed);
      else b = Math.max(0, b - elapsed);
    }
    return { w, b };
  }

  // --- ACTIONS FIREBASE SUR LES TABLES ---
  async function addNewTable() {
    const existing = getSortedTables();
    if (existing.length >= MAX_TABLES) {
      showToast(`Maximum ${MAX_TABLES} plateaux simultanés atteint !`);
      return;
    }
    const usedNums = new Set(existing.map((t) => t.num));
    let nextNum = 1;
    while (usedNums.has(nextNum) && nextNum <= MAX_TABLES) nextNum++;
    const fresh = makeFreshTable(nextNum, 300);
    await ctx.setData(`tables/${fresh.id}`, fresh);
    showToast(`♟️ Table #${nextNum} ajoutée au bar !`);
  }

  async function removeEmptyTable(tid) {
    const list = getSortedTables();
    const t = tablesMap[tid];
    if (!t || list.length <= 1) return;
    if (t.status === "playing") return;
    if (focusedTableId === tid) { focusedTableId = null; viewMode = "bar"; }
    await ctx.setData(`tables/${tid}`, null);
  }

  async function sitAtTable(tid, side) {
    const target = tablesMap[tid];
    if (!target || target.status !== "waiting") return;
    const seatKey = side === "w" ? "white" : "black";
    const otherKey = side === "w" ? "black" : "white";
    if (target[seatKey]) return;

    const mySeat = findMySeat();
    if (mySeat) {
      if (mySeat.table.status === "playing") {
        showToast(`Termine ou abandonne d'abord ta partie sur la Table #${mySeat.table.num} !`);
        return;
      }
      // Si déjà assis en face sur la même table ou sur une autre table en attente, on libère l'ancien siège
      const oldKey = mySeat.side === "w" ? "white" : "black";
      await ctx.setData(`tables/${mySeat.table.id}/${oldKey}`, null);
    }

    if (target[otherKey]?.id === ctx.myId) {
      // Déjà libéré ci-dessus, on s'installe sur le nouveau côté
    }

    await ctx.setData(`tables/${tid}/${seatKey}`, {
      id: ctx.myId,
      name: ctx.myPseudo,
      color: ctx.myColor,
      avatar: ctx.myAvatar || ""
    });
  }

  async function leaveSeat(tid, side) {
    const t = tablesMap[tid];
    if (!t || t.status === "playing") return;
    const seatKey = side === "w" ? "white" : "black";
    await ctx.setData(`tables/${tid}/${seatKey}`, null);
  }

  async function setTableTime(tid, timeSec) {
    const t = tablesMap[tid];
    if (!t || t.status !== "waiting") return;
    await ctx.updateData(`tables/${tid}`, {
      timeSec,
      whiteMs: timeSec * 1000,
      blackMs: timeSec * 1000
    });
  }

  async function startTableGame(tid) {
    const t = tablesMap[tid];
    if (!t || t.status !== "waiting") return;
    if (!t.white || !t.black) {
      showToast("Il faut 2 joueurs assis pour lancer cette table !");
      return;
    }
    const now = serverNow();
    await ctx.updateData(`tables/${tid}`, {
      status: "playing",
      board: START_BOARD,
      turn: "w",
      castling: "KQkq",
      ep: -1,
      lastFrom: -1,
      lastTo: -1,
      moveCount: 0,
      whiteMs: (t.timeSec || 0) * 1000,
      blackMs: (t.timeSec || 0) * 1000,
      turnStartedAt: now,
      drawOfferBy: null,
      winner: null,
      endReason: "",
      roundId: now
    });
  }

  async function rematchTable(tid) {
    const t = tablesMap[tid];
    if (!t || t.status !== "ended" || !t.white || !t.black) return;
    const now = serverNow();
    // Inverse Blancs et Noirs pour la revanche !
    await ctx.updateData(`tables/${tid}`, {
      status: "playing",
      white: t.black,
      black: t.white,
      board: START_BOARD,
      turn: "w",
      castling: "KQkq",
      ep: -1,
      lastFrom: -1,
      lastTo: -1,
      moveCount: 0,
      whiteMs: (t.timeSec || 0) * 1000,
      blackMs: (t.timeSec || 0) * 1000,
      turnStartedAt: now,
      drawOfferBy: null,
      winner: null,
      endReason: "",
      roundId: now
    });
  }

  async function resetTableToWaiting(tid) {
    const t = tablesMap[tid];
    if (!t) return;
    await ctx.setData(`tables/${tid}`, makeFreshTable(t.num, t.timeSec ?? 300));
  }

  async function finishTable(tid, winner, endReason) {
    const t = tablesMap[tid];
    if (!t || t.status !== "playing") return;
    const clocks = getLiveClocks(t);
    await ctx.updateData(`tables/${tid}`, {
      status: "ended",
      winner,
      endReason,
      whiteMs: clocks.w,
      blackMs: clocks.b,
      drawOfferBy: null
    });
  }

  async function executeMove(tid, move, promoPiece = "q") {
    const t = tablesMap[tid];
    if (!t || t.status !== "playing") return;
    const mySide = t.white?.id === ctx.myId ? "w" : (t.black?.id === ctx.myId ? "b" : null);
    if (!mySide || t.turn !== mySide) return;

    const clocks = getLiveClocks(t);
    if (t.timeSec > 0 && ((mySide === "w" && clocks.w <= 0) || (mySide === "b" && clocks.b <= 0))) {
      await finishTable(tid, mySide === "w" ? "b" : "w", "Temps écoulé");
      return;
    }

    const next = applyMoveOnState(t, move, promoPiece);
    const now = serverNow();
    const nextInCheck = isInCheck(next.board, next.turn);
    const hasMoves = hasAnyLegalMove(next);

    let status = "playing";
    let winner = null;
    let endReason = "";

    if (!hasMoves) {
      status = "ended";
      if (nextInCheck) {
        winner = mySide;
        endReason = "Échec et mat";
      } else {
        winner = "draw";
        endReason = "Pat (match nul)";
      }
    } else if (isInsufficientMaterial(next.board)) {
      status = "ended";
      winner = "draw";
      endReason = "Matériel insuffisant";
    }

    selectedSq = { tableId: null, sq: -1 };
    pendingPromo = null;

    await ctx.updateData(`tables/${tid}`, {
      board: next.board,
      turn: next.turn,
      castling: next.castling,
      ep: next.ep,
      lastFrom: move.from,
      lastTo: move.to,
      moveCount: (t.moveCount || 0) + 1,
      whiteMs: clocks.w,
      blackMs: clocks.b,
      turnStartedAt: now,
      drawOfferBy: null,
      status,
      winner,
      endReason
    });
  }

  // Enregistrement automatique dans le Tableau des scores (Hôte, une fois par roundId)
  function maybePublishEndedTables() {
    if (!ctx.isHost() || !ctx.publishScore) return;
    for (const t of getSortedTables()) {
      if (t.status !== "ended" || !t.roundId || !t.white || !t.black) continue;
      const key = `${t.id}_${t.roundId}`;
      if (recordedRoundIds.has(key)) continue;
      recordedRoundIds.add(key);

      const wWon = t.winner === "w";
      const bWon = t.winner === "b";
      const playersPayload = [
        { name: t.white.name, color: t.white.color, pts: wWon ? 1 : 0, wins: wWon ? 1 : 0, games: 1 },
        { name: t.black.name, color: t.black.color, pts: bWon ? 1 : 0, wins: bWon ? 1 : 0, games: 1 }
      ];
      const winnerName = wWon ? t.white.name : (bWon ? t.black.name : "Match nul");
      ctx.publishScore(key, playersPayload, {
        title: `♟️ ${t.white.name} vs ${t.black.name}`,
        scoreLabel: t.winner === "draw" ? "Match nul" : `Victoire ${winnerName}`,
        detail: `${t.endReason} (${t.moveCount || 0} coups)`,
        sortValue: Date.now()
      });
    }
  }

  // --- INTERACTION CLIC SUR CASE ---
  function handleSquareClick(tid, sq) {
    const t = tablesMap[tid];
    if (!t || t.status !== "playing") return;
    const mySide = t.white?.id === ctx.myId ? "w" : (t.black?.id === ctx.myId ? "b" : null);
    if (!mySide || t.turn !== mySide) return;

    if (selectedSq.tableId === tid && selectedSq.sq >= 0) {
      const legal = generateLegalMovesForSquare(t, selectedSq.sq);
      const chosen = legal.find((m) => m.to === sq);
      if (chosen) {
        if (chosen.isPromo) {
          pendingPromo = { tableId: tid, move: chosen };
          renderAll();
        } else {
          executeMove(tid, chosen);
        }
        return;
      }
    }

    if (pieceColor(t.board[sq]) === mySide) {
      selectedSq = { tableId: tid, sq };
    } else {
      selectedSq = { tableId: null, sq: -1 };
    }
    renderAll();
  }

  // --- RENDU D'UNE CARTE TABLE ---
  function renderSeatBar(t, side, isMini) {
    const player = side === "w" ? t.white : t.black;
    const isTurn = t.status === "playing" && t.turn === side;
    const clocks = getLiveClocks(t);
    const ms = side === "w" ? clocks.w : clocks.b;
    const isLow = t.timeSec > 0 && isTurn && ms < 30000;
    const mat = computeMaterialDiff(t.board)[side];
    const sideIcon = side === "w" ? "⬜" : "⬛";
    const sideName = side === "w" ? "Blancs" : "Noirs";
    const isMe = player?.id === ctx.myId;
    const connected = ctx.getPlayers();
    const isOffline = player && !connected[player.id];

    let leftHtml = "";
    if (player) {
      leftHtml = `
        <div class="ch-seat-left">
          <span>${sideIcon}</span>
          ${avatarMarkup(player.avatar, player.color, isMini ? 20 : 26)}
          <span class="ch-seat-name" style="color:${player.color};">
            ${ctx.esc(player.name)}${isMe ? " <small style='color:#94a3b8'>(toi)</small>" : ""}${isOffline ? " <small style='color:#ef4444'>(off)</small>" : ""}
          </span>
          ${mat > 0 && !isMini ? `<span class="ch-mat-adv">+${mat}</span>` : ""}
        </div>
      `;
    } else if (t.status === "waiting" && !isMini) {
      leftHtml = `
        <button type="button" class="ch-sit-btn" data-act="sit" data-tid="${t.id}" data-side="${side}">
          🪑 Prendre les ${sideName}
        </button>
      `;
    } else {
      leftHtml = `<span style="font-size:0.78rem;color:#64748b;">${sideIcon} Place libre</span>`;
    }

    let rightHtml = "";
    if (t.status === "waiting" && player && !isMini && (isMe || (ctx.isHost() && isOffline))) {
      rightHtml = `<button type="button" class="ch-leave-seat" data-act="leave" data-tid="${t.id}" data-side="${side}">Quitter</button>`;
    } else {
      rightHtml = `
        <span class="ch-clock ${isTurn ? "running" : ""} ${isLow ? "low" : ""}" data-clock-tid="${t.id}" data-clock-side="${side}">
          ${formatClock(ms, t.timeSec)}
        </span>
      `;
    }

    return `<div class="ch-seat-bar ${isTurn ? "active-turn" : ""}">${leftHtml}${rightHtml}</div>`;
  }

  function renderTableCard(t, isMini = false) {
    const mySide = t.white?.id === ctx.myId ? "w" : (t.black?.id === ctx.myId ? "b" : null);
    const isMyTurn = Boolean(mySide && t.status === "playing" && t.turn === mySide);
    const defaultFlip = mySide === "b";
    const flipped = Boolean(manualFlip[t.id] ? !defaultFlip : defaultFlip);

    const topSide = flipped ? "w" : "b";
    const botSide = flipped ? "b" : "w";

    const legalTargets = new Map();
    if (!isMini && mySide && t.status === "playing" && t.turn === mySide && selectedSq.tableId === t.id && selectedSq.sq >= 0) {
      for (const mv of generateLegalMovesForSquare(t, selectedSq.sq)) {
        legalTargets.set(mv.to, mv);
      }
    }

    const checkKingSq = (t.status === "playing" && isInCheck(t.board, t.turn)) ? findKing(t.board, t.turn) : -1;
    const files = "abcdefgh";
    let squaresHtml = "";

    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = flipped ? 7 - vr : vr;
        const c = flipped ? 7 - vc : vc;
        const sq = r * 8 + c;
        const isLight = (r + c) % 2 === 0;
        const mv = legalTargets.get(sq);
        const cls = [
          "ch-sq",
          isLight ? "light" : "dark",
          (sq === t.lastFrom || sq === t.lastTo) ? "last-move" : "",
          (!isMini && selectedSq.tableId === t.id && selectedSq.sq === sq) ? "selected" : "",
          (sq === checkKingSq) ? "in-check" : "",
          mv ? (mv.isCap ? "legal-cap" : "legal-dot") : ""
        ].filter(Boolean).join(" ");

        const coordR = vc === 0 ? `<span class="ch-coord-r">${8 - r}</span>` : "";
        const coordF = vr === 7 ? `<span class="ch-coord-f">${files[c]}</span>` : "";

        squaresHtml += `
          <div class="${cls}" data-sq="${sq}" data-board-tid="${t.id}">
            ${coordR}${coordF}${pieceSVG(t.board[sq])}
          </div>
        `;
      }
    }

    const promoHtml = (!isMini && pendingPromo && pendingPromo.tableId === t.id && mySide) ? `
      <div class="ch-promo-ov">
        <div style="font-weight:900;color:#ffb703;font-size:0.95rem;">👑 Promotion du pion</div>
        <div class="ch-promo-grid">
          ${["q", "r", "b", "n"].map((p) => {
            const code = mySide === "w" ? p.toUpperCase() : p;
            return `<button type="button" class="ch-promo-btn" data-promo="${p}" data-tid="${t.id}">${pieceSVG(code)}</button>`;
          }).join("")}
        </div>
      </div>
    ` : "";

    const badgeText = t.status === "waiting" ? "En attente" : (t.status === "playing" ? "En cours" : "Terminée");
    const timeLabel = TIME_MODES.find((m) => m.sec === (t.timeSec || 0))?.label || `${Math.round(t.timeSec / 60)} min`;
    const canEditSettings = t.status === "waiting" && (Boolean(mySide) || ctx.isHost() || (!t.white && !t.black));
    const canLaunch = t.status === "waiting" && Boolean(t.white && t.black) && (Boolean(mySide) || ctx.isHost());

    let extraBanner = "";
    if (!isMini && t.status === "playing" && t.drawOfferBy && mySide && t.drawOfferBy !== mySide) {
      extraBanner = `
        <div class="ch-banner draw">
          <span>🤝 Ton adversaire propose match nul !</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="ch-mini-btn" style="border-color:#22c55e;color:#86efac;" data-act="accept-draw" data-tid="${t.id}">Accepter</button>
            <button type="button" class="ch-mini-btn danger" data-act="decline-draw" data-tid="${t.id}">Refuser</button>
          </div>
        </div>
      `;
    } else if (!isMini && t.status === "ended") {
      const resLabel = t.winner === "draw"
        ? `🤝 Match nul — ${ctx.esc(t.endReason)}`
        : `🏆 Victoire ${ctx.esc(t.winner === "w" ? (t.white?.name || "Blancs") : (t.black?.name || "Noirs"))} — ${ctx.esc(t.endReason)}`;
      extraBanner = `<div class="ch-banner end"><span>${resLabel}</span></div>`;
    }

    let footHtml = "";
    if (!isMini) {
      if (t.status === "waiting") {
        footHtml = `
          <div class="ch-time-row">
            ${TIME_MODES.map((m) => `
              <button type="button" class="ch-time-chip ${(t.timeSec || 0) === m.sec ? "active" : ""}"
                data-act="time" data-tid="${t.id}" data-sec="${m.sec}" ${canEditSettings ? "" : "disabled"}>
                ${m.label}
              </button>
            `).join("")}
          </div>
          <div class="ch-t-foot">
            ${canLaunch
              ? `<button type="button" class="btn-primary" style="flex:1;padding:8px 12px;font-size:0.86rem;" data-act="start" data-tid="${t.id}">▶ LANCER LA PARTIE</button>`
              : `<span style="font-size:0.78rem;color:#94a3b8;">${t.white || t.black ? "En attente d'un 2ᵉ joueur..." : "Choisis Blancs ou Noirs pour t'asseoir"}</span>`
            }
            ${getSortedTables().length > 1 && !t.white && !t.black
              ? `<button type="button" class="ch-mini-btn danger" data-act="delete-table" data-tid="${t.id}">🗑️</button>`
              : ""
            }
          </div>
        `;
      } else if (t.status === "playing") {
        footHtml = `
          <div class="ch-t-foot">
            <span style="font-size:0.76rem;color:#94a3b8;">
              ${timeLabel} • Coup #${Math.floor((t.moveCount || 0) / 2) + 1} • Trait aux <strong>${t.turn === "w" ? "Blancs" : "Noirs"}</strong>
            </span>
            <div style="display:flex;gap:6px;">
              ${mySide ? `
                <button type="button" class="ch-mini-btn" data-act="offer-draw" data-tid="${t.id}" ${t.drawOfferBy === mySide ? "disabled" : ""}>
                  ${t.drawOfferBy === mySide ? "⏳ Nulle proposée" : "🤝 Nulle"}
                </button>
                <button type="button" class="ch-mini-btn danger" data-act="resign" data-tid="${t.id}">🏳️ Abandonner</button>
              ` : ""}
              ${!mySide && ctx.isHost() ? `<button type="button" class="ch-mini-btn danger" data-act="reset" data-tid="${t.id}">🧹 Réinit.</button>` : ""}
            </div>
          </div>
        `;
      } else {
        footHtml = `
          <div class="ch-t-foot">
            ${(mySide || ctx.isHost()) && t.white && t.black
              ? `<button type="button" class="btn-primary" style="flex:1;padding:8px 12px;font-size:0.84rem;" data-act="rematch" data-tid="${t.id}">🔄 Revanche (inverser)</button>`
              : ""
            }
            ${(mySide || ctx.isHost())
              ? `<button type="button" class="ch-mini-btn" data-act="reset" data-tid="${t.id}">🧹 Libérer la table</button>`
              : `<span style="font-size:0.76rem;color:#94a3b8;">Partie terminée</span>`
            }
          </div>
        `;
      }
    }

    return `
      <div class="ch-table-card ${mySide ? "my-table" : ""} ${isMyTurn ? "my-turn" : ""} ${isMini ? "mini-card" : ""}" ${isMini ? `data-act="focus" data-tid="${t.id}"` : ""}>
        <div class="ch-t-head">
          <div class="ch-t-title">
            <span>Table #${t.num}</span>
            <span class="ch-badge ${t.status}">${badgeText}</span>
          </div>
          ${!isMini ? `
            <div style="display:flex;gap:5px;">
              <button type="button" class="ch-mini-btn" data-act="flip" data-tid="${t.id}" title="Retourner le plateau">⇅</button>
              ${viewMode === "bar"
                ? `<button type="button" class="ch-mini-btn" data-act="focus" data-tid="${t.id}">🔍 Focus</button>`
                : `<button type="button" class="ch-mini-btn" data-act="bar-view">🏛️ Tous</button>`
              }
            </div>
          ` : `<span style="font-size:0.7rem;color:#94a3b8;">${timeLabel}</span>`}
        </div>

        ${renderSeatBar(t, topSide, isMini)}

        <div class="ch-board-wrap">
          <div class="ch-board">${squaresHtml}</div>
          ${promoHtml}
        </div>

        ${renderSeatBar(t, botSide, isMini)}
        ${extraBanner}
        ${footHtml}
      </div>
    `;
  }

  function renderAll() {
    const list = getSortedTables();
    const mySeat = findMySeat();
    const nbPlaying = list.filter((t) => t.status === "playing").length;

    const statusText = mySeat
      ? `♟️ Table #${mySeat.table.num} (${mySeat.side === "w" ? "Blancs" : "Noirs"}) — ${mySeat.table.status === "playing" ? "En jeu" : "Assis"}`
      : `👀 Mode Spectateur (${nbPlaying} partie${nbPlaying > 1 ? "s" : ""} en cours)`;

    topbarEl.innerHTML = `
      <div class="ch-top-left">
        <strong style="color:#ffb703;font-size:0.98rem;">🏛️ Bar à Échecs</strong>
        <span class="ch-status-pill ${mySeat?.table.status === "playing" ? "playing" : ""}">${statusText}</span>
      </div>
      <div class="ch-top-actions">
        <button type="button" class="btn-ghost btn-mini" id="ch-btn-bar" style="${viewMode === "bar" ? "border-color:#00d4ff;color:#00d4ff;" : ""}">
          🏛️ Tous les plateaux (${list.length})
        </button>
        ${mySeat ? `
          <button type="button" class="btn-ghost btn-mini" id="ch-btn-myboard" style="${viewMode === "focus" && focusedTableId === mySeat.table.id ? "border-color:#22c55e;color:#4ade80;" : ""}">
            🔍 Ma table (#${mySeat.table.num})
          </button>
        ` : ""}
        <button type="button" class="btn-ghost btn-mini" id="ch-btn-add" ${list.length >= MAX_TABLES ? "disabled" : ""}>
          ➕ Nouveau plateau (${list.length}/${MAX_TABLES})
        </button>
      </div>
    `;

    topbarEl.querySelector("#ch-btn-bar")?.addEventListener("click", () => {
      viewMode = "bar"; renderAll();
    });
    topbarEl.querySelector("#ch-btn-myboard")?.addEventListener("click", () => {
      if (mySeat) { focusedTableId = mySeat.table.id; viewMode = "focus"; renderAll(); }
    });
    topbarEl.querySelector("#ch-btn-add")?.addEventListener("click", addNewTable);

    if (list.length === 0) {
      stageEl.innerHTML = `<div class="card" style="text-align:center;">Mise en place des plateaux du bar...</div>`;
      return;
    }

    if (viewMode === "focus" && focusedTableId && tablesMap[focusedTableId]) {
      const mainTable = tablesMap[focusedTableId];
      const others = list.filter((t) => t.id !== focusedTableId);
      stageEl.innerHTML = `
        <div class="ch-focus-layout">
          <div>${renderTableCard(mainTable, false)}</div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:0.86rem;color:#cbd5e1;">👀 Autres plateaux en direct (${others.length})</strong>
              <button type="button" class="ch-mini-btn" data-act="bar-view">Tout voir en grand</button>
            </div>
            ${others.length > 0
              ? `<div class="ch-side-rail">${others.map((ot) => renderTableCard(ot, true)).join("")}</div>`
              : `<div class="card" style="text-align:center;color:#94a3b8;font-size:0.84rem;">Aucune autre table ouverte — clique sur <strong>➕ Nouveau plateau</strong> pour en ouvrir une !</div>`
            }
          </div>
        </div>
      `;
    } else {
      viewMode = "bar";
      stageEl.innerHTML = `<div class="ch-bar-grid">${list.map((t) => renderTableCard(t, false)).join("")}</div>`;
    }
  }

  // Délégation d'événements unique sur stageEl (zéro fuite mémoire)
  const onStageClick = (e) => {
    const promoBtn = e.target.closest("[data-promo]");
    if (promoBtn && pendingPromo && pendingPromo.tableId === promoBtn.dataset.tid) {
      executeMove(pendingPromo.tableId, pendingPromo.move, promoBtn.dataset.promo);
      return;
    }

    const actBtn = e.target.closest("[data-act]");
    if (actBtn) {
      const act = actBtn.dataset.act;
      const tid = actBtn.dataset.tid;
      if (act === "sit") sitAtTable(tid, actBtn.dataset.side);
      else if (act === "leave") leaveSeat(tid, actBtn.dataset.side);
      else if (act === "time") setTableTime(tid, Number(actBtn.dataset.sec));
      else if (act === "start") startTableGame(tid);
      else if (act === "rematch") rematchTable(tid);
      else if (act === "reset") resetTableToWaiting(tid);
      else if (act === "delete-table") removeEmptyTable(tid);
      else if (act === "flip") { manualFlip[tid] = !manualFlip[tid]; renderAll(); }
      else if (act === "focus") { focusedTableId = tid; viewMode = "focus"; renderAll(); }
      else if (act === "bar-view") { viewMode = "bar"; renderAll(); }
      else if (act === "resign") {
        const t = tablesMap[tid];
        if (!t) return;
        const mySide = t.white?.id === ctx.myId ? "w" : (t.black?.id === ctx.myId ? "b" : null);
        if (mySide) finishTable(tid, mySide === "w" ? "b" : "w", "Abandon");
      } else if (act === "offer-draw") {
        const t = tablesMap[tid];
        const mySide = t?.white?.id === ctx.myId ? "w" : (t?.black?.id === ctx.myId ? "b" : null);
        if (mySide) ctx.updateData(`tables/${tid}`, { drawOfferBy: mySide });
      } else if (act === "accept-draw") {
        finishTable(tid, "draw", "Accord mutuel");
      } else if (act === "decline-draw") {
        ctx.updateData(`tables/${tid}`, { drawOfferBy: null });
      }
      return;
    }

    const sqEl = e.target.closest("[data-sq]");
    if (sqEl && !e.target.closest(".mini-card")) {
      handleSquareClick(sqEl.dataset.boardTid, Number(sqEl.dataset.sq));
    }
  };
  stageEl.addEventListener("click", onStageClick);

  // --- HORLOGE LIVE 200ms (SANS RE-RENDER DU PLATEAU) ---
  const clockInterval = setInterval(() => {
    for (const t of getSortedTables()) {
      if (t.status !== "playing" || !t.timeSec) continue;
      const clocks = getLiveClocks(t);
      const wEl = stageEl.querySelector(`[data-clock-tid="${t.id}"][data-clock-side="w"]`);
      const bEl = stageEl.querySelector(`[data-clock-tid="${t.id}"][data-clock-side="b"]`);
      if (wEl) {
        wEl.textContent = formatClock(clocks.w, t.timeSec);
        wEl.classList.toggle("low", t.turn === "w" && clocks.w < 30000);
      }
      if (bEl) {
        bEl.textContent = formatClock(clocks.b, t.timeSec);
        bEl.classList.toggle("low", t.turn === "b" && clocks.b < 30000);
      }

      // Chute du drapeau (temps écoulé)
      const isParticipantOrHost = ctx.isHost() || t.white?.id === ctx.myId || t.black?.id === ctx.myId;
      if (isParticipantOrHost) {
        if (t.turn === "w" && clocks.w <= 0) finishTable(t.id, "b", "Temps écoulé");
        else if (t.turn === "b" && clocks.b <= 0) finishTable(t.id, "w", "Temps écoulé");
      }
    }
  }, 200);

  // --- ÉCOUTE FIREBASE ---
  ctx.listenData("", (data) => {
    // Auto-création des tables de départ par l'hôte (adapté au nombre de joueurs connectés, min 2, max 8)
    if ((!data || !data.tables) && ctx.isHost() && !initializedRoom) {
      initializedRoom = true;
      const nbPlayers = Math.max(2, Object.keys(ctx.getPlayers()).length);
      const initialCount = Math.min(MAX_TABLES, Math.max(2, Math.ceil(nbPlayers / 2)));
      const tables = {};
      for (let i = 1; i <= initialCount; i++) {
        tables[`t${i}`] = makeFreshTable(i, 300);
      }
      ctx.setData("tables", tables);
      return;
    }

    tablesMap = data?.tables || {};

    // Bruitages & auto-focus quand ta table démarre
    for (const t of getSortedTables()) {
      const mySide = t.white?.id === ctx.myId ? "w" : (t.black?.id === ctx.myId ? "b" : null);
      const prevSt = prevStatuses.get(t.id);
      const prevMc = prevMoveCounts.get(t.id) ?? t.moveCount ?? 0;

      if (prevSt === "waiting" && t.status === "playing" && mySide) {
        focusedTableId = t.id;
        viewMode = "focus";
        fx.move(false, false);
      }
      if (t.status === "playing" && (t.moveCount || 0) > prevMc && (mySide || focusedTableId === t.id)) {
        fx.move(false, isInCheck(t.board, t.turn));
      }
      if (prevSt === "playing" && t.status === "ended" && mySide) {
        fx.end(t.winner === mySide || t.winner === "draw");
      }

      prevStatuses.set(t.id, t.status);
      prevMoveCounts.set(t.id, t.moveCount || 0);
    }

    maybePublishEndedTables();
    renderAll();
  });

  if (ctx.onPlayersChange) {
    ctx.onPlayersChange(() => renderAll());
  }

  activeCleanup = () => {
    clearInterval(clockInterval);
    clearTimeout(toastTimer);
    stageEl.removeEventListener("click", onStageClick);
  };
}

export function unmount() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
