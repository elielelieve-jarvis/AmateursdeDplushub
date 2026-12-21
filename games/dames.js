// =========================================================
// JEU DE DAMES — DAMES INTERNATIONALES (10x10) & EXPRESS (8x8)
// Prise majoritaire, rafles, dames volantes, Bot IA, camps flexibles & ℹ️ Règles
// =========================================================

const SIDE_META = {
  w: { id: "w", name: "Blancs", icon: "⚪", color: "#f8fafc", accent: "#38bdf8", border: "#94a3b8" },
  b: { id: "b", name: "Noirs",  icon: "⚫", color: "#1e293b", accent: "#f97316", border: "#475569" }
};

function createInitialBoard(N = 10) {
  const rows = N === 10 ? 4 : 3;
  const arr = new Array(N * N).fill(".");
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if ((r + c) % 2 === 1) {
        if (r < rows) arr[r * N + c] = "b";
        else if (r >= N - rows) arr[r * N + c] = "w";
      }
    }
  }
  return arr.join("");
}

function isMine(ch, side) {
  return side === "w" ? (ch === "w" || ch === "W") : (ch === "b" || ch === "B");
}

function isEnemy(ch, side) {
  return side === "w" ? (ch === "b" || ch === "B") : (ch === "w" || ch === "W");
}

function isKing(ch) {
  return ch === "W" || ch === "B";
}

function countPieces(board) {
  let w = 0, b = 0, wK = 0, bK = 0;
  for (let i = 0; i < board.length; i++) {
    const ch = board[i];
    if (ch === "w") w++;
    else if (ch === "W") { w++; wK++; }
    else if (ch === "b") b++;
    else if (ch === "B") { b++; bK++; }
  }
  return { w, b, wK, bK };
}

// --- MOTEUR DES COUPS LÉGAUX (PRISE OBLIGATOIRE + MAJORITAIRE + DAMES VOLANTES) ---
function findCapturesFrom(board, N, pos, piece, side, capturedSet) {
  const r = Math.floor(pos / N);
  const c = pos % N;
  const king = isKing(piece);
  const results = [];
  const dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  if (!king) {
    for (const [dr, dc] of dirs) {
      const mr = r + dr, mc = c + dc;
      const lr = r + 2 * dr, lc = c + 2 * dc;
      if (lr >= 0 && lr < N && lc >= 0 && lc < N) {
        const mIdx = mr * N + mc;
        const lIdx = lr * N + lc;
        if (!capturedSet.has(mIdx) && isEnemy(board[mIdx], side) && board[lIdx] === ".") {
          const nextCap = new Set(capturedSet);
          nextCap.add(mIdx);
          const nextBoard = board.slice(0, pos) + "." + board.slice(pos + 1);
          const nb = nextBoard.slice(0, lIdx) + piece + nextBoard.slice(lIdx + 1);
          const sub = findCapturesFrom(nb, N, lIdx, piece, side, nextCap);
          if (sub.length > 0) {
            for (const s of sub) {
              results.push({ steps: [lIdx, ...s.steps], captured: [mIdx, ...s.captured] });
            }
          } else {
            results.push({ steps: [lIdx], captured: [mIdx] });
          }
        }
      }
    }
  } else {
    for (const [dr, dc] of dirs) {
      let cr = r + dr, cc = c + dc;
      let enemyIdx = -1;
      while (cr >= 0 && cr < N && cc >= 0 && cc < N) {
        const idx = cr * N + cc;
        const ch = board[idx];
        if (ch === ".") {
          if (enemyIdx !== -1) {
            const nextCap = new Set(capturedSet);
            nextCap.add(enemyIdx);
            const nextBoard = board.slice(0, pos) + "." + board.slice(pos + 1);
            const nb = nextBoard.slice(0, idx) + piece + nextBoard.slice(idx + 1);
            const sub = findCapturesFrom(nb, N, idx, piece, side, nextCap);
            if (sub.length > 0) {
              for (const s of sub) {
                results.push({ steps: [idx, ...s.steps], captured: [enemyIdx, ...s.captured] });
              }
            } else {
              results.push({ steps: [idx], captured: [enemyIdx] });
            }
          }
        } else if (isEnemy(ch, side) && !capturedSet.has(idx) && enemyIdx === -1) {
          enemyIdx = idx;
        } else {
          break;
        }
        cr += dr;
        cc += dc;
      }
    }
  }

  return results;
}

function getAllLegalMoves(board, N, side) {
  const allCaps = [];
  let maxCap = 0;

  for (let i = 0; i < board.length; i++) {
    const ch = board[i];
    if (!isMine(ch, side)) continue;
    const paths = findCapturesFrom(board, N, i, ch, side, new Set());
    for (const p of paths) {
      const k = p.captured.length;
      if (k > maxCap) maxCap = k;
      allCaps.push({ from: i, steps: p.steps, captured: p.captured });
    }
  }

  if (maxCap > 0) {
    return {
      moves: allCaps.filter((m) => m.captured.length === maxCap),
      mustCapture: maxCap
    };
  }

  const moves = [];
  for (let i = 0; i < board.length; i++) {
    const ch = board[i];
    if (!isMine(ch, side)) continue;
    const r = Math.floor(i / N), c = i % N;
    if (!isKing(ch)) {
      const dr = side === "w" ? -1 : 1;
      for (const dc of [-1, 1]) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < N && nc >= 0 && nc < N && board[nr * N + nc] === ".") {
          moves.push({ from: i, steps: [nr * N + nc], captured: [] });
        }
      }
    } else {
      for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        let nr = r + dr, nc = c + dc;
        while (nr >= 0 && nr < N && nc >= 0 && nc < N && board[nr * N + nc] === ".") {
          moves.push({ from: i, steps: [nr * N + nc], captured: [] });
          nr += dr;
          nc += dc;
        }
      }
    }
  }

  return { moves, mustCapture: 0 };
}

function applyMoveOnBoard(board, N, move) {
  const arr = board.split("");
  const piece = arr[move.from];
  const dest = move.steps[move.steps.length - 1];
  arr[move.from] = ".";
  for (const capIdx of move.captured || []) arr[capIdx] = ".";

  const destRow = Math.floor(dest / N);
  let finalPiece = piece;
  let promoted = false;
  if (piece === "w" && destRow === 0) { finalPiece = "W"; promoted = true; }
  else if (piece === "b" && destRow === N - 1) { finalPiece = "B"; promoted = true; }

  arr[dest] = finalPiece;
  return { board: arr.join(""), promoted, movedMan: !isKing(piece) };
}

// --- BOT IA TACTIQUE (ÉVALUATION MATÉRIEL + RÉPONSE ADVERSE) ---
function evaluateBoard(board, N, side) {
  let score = 0;
  for (let i = 0; i < board.length; i++) {
    const ch = board[i];
    if (ch === ".") continue;
    const r = Math.floor(i / N), c = i % N;
    const centerBonus = (N / 2 - Math.abs(c - (N - 1) / 2)) * 0.12;
    let val = 0;
    if (ch === "w") val = 10 + (N - 1 - r) * 0.28 + centerBonus;
    else if (ch === "W") val = 32 + centerBonus * 1.4;
    else if (ch === "b") val = -(10 + r * 0.28 + centerBonus);
    else if (ch === "B") val = -(32 + centerBonus * 1.4);
    score += side === "w" ? val : -val;
  }
  return score;
}

function chooseBotMove(board, N, side) {
  const { moves } = getAllLegalMoves(board, N, side);
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  const opp = side === "w" ? "b" : "w";
  let best = moves[0];
  let bestScore = -Infinity;

  for (const mv of moves) {
    const res = applyMoveOnBoard(board, N, mv);
    const oppRes = getAllLegalMoves(res.board, N, opp);
    let sc;
    if (oppRes.moves.length === 0) {
      sc = 9999; // Victoire immédiate !
    } else {
      // Pire réponse adverse (minimax profondeur 2)
      let worstReply = Infinity;
      const sample = oppRes.moves.length > 18 ? oppRes.moves.slice(0, 18) : oppRes.moves;
      for (const om of sample) {
        const afterOpp = applyMoveOnBoard(res.board, N, om);
        const ev = evaluateBoard(afterOpp.board, N, side);
        if (ev < worstReply) worstReply = ev;
      }
      sc = worstReply + (res.promoted ? 6 : 0) + Math.random() * 0.45;
    }
    if (sc > bestScore) { bestScore = sc; best = mv; }
  }
  return best;
}

// --- BRUITAGES WEB AUDIO ---
function createDamesAudio() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };
  const beep = (f1, f2, dur, type = "triangle", vol = 0.16, delay = 0) => {
    const a = ensure(); if (!a) return;
    const now = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, now);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), now + dur);
    g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g); g.connect(a.destination);
    o.start(now); o.stop(now + dur + 0.02);
  };
  return {
    move: () => beep(240, 160, 0.06, "triangle", 0.16),
    capture: () => { beep(420, 180, 0.11, "sawtooth", 0.18, 0); beep(560, 260, 0.1, "triangle", 0.14, 0.07); },
    king: () => [523, 659, 784].forEach((f, i) => beep(f, f, 0.18, "sine", 0.16, i * 0.07)),
    win: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, f, 0.25, "triangle", 0.18, i * 0.09))
  };
}

function formatClock(ms) {
  const s = Math.max(0, Math.ceil((ms || 0) / 1000));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createDamesAudio();

  let latestState = null;
  let publishedMatchId = null;
  let lastMoveSoundId = null;
  let selectedFrom = -1;
  let pendingSteps = []; // Étapes intermédiaires d'une rafle en cours de clic
  let manualFlip = null;
  let teamsModalOpen = false;
  let botTimer = null;
  let clockInterval = null;

  function avatarChipHTML(p, size = 22) {
    if (!p) return "";
    const src = ctx.safeAvatar ? ctx.safeAvatar(p.avatar) : "";
    const col = p.color || "#38bdf8";
    if (!src) {
      return `<span style="width:${size}px;height:${size}px;border-radius:50%;border:1.5px solid ${col};background:${col}33;display:inline-flex;align-items:center;justify-content:center;font-size:0.62rem;font-weight:900;flex-shrink:0;">${ctx.esc((p.name || "?").slice(0, 2).toUpperCase())}</span>`;
    }
    return `<img src="${src}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;border:1.5px solid ${col};object-fit:cover;background:#090b14;flex-shrink:0;" />`;
  }

  container.innerHTML = `
    <style>
      #dm-root { display: flex; flex-direction: column; gap: 13px; }
      .dm-card { display: flex; flex-direction: column; gap: 13px; }
      .dm-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
      .dm-topbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }

      .dm-info-btn {
        width: 34px; height: 34px; border-radius: 50%; padding: 0;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 1rem; font-family: Georgia, serif;
        background: rgba(56, 189, 248, 0.16); border: 2px solid #38bdf8; color: #ffffff;
        cursor: pointer; transition: 0.14s;
      }
      .dm-info-btn:hover { background: #38bdf8; color: #090b14; transform: scale(1.06); }

      .dm-sides-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 10px; }
      .dm-side-card {
        background: rgba(10, 14, 26, 0.94); border: 2px solid var(--sc);
        border-radius: 13px; padding: 12px; display: flex; flex-direction: column; gap: 8px;
      }
      .dm-members-wrap { display: flex; flex-wrap: wrap; gap: 5px; min-height: 28px; align-items: center; }
      .dm-member-pill {
        display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; border-radius: 99px;
        background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.18);
        font-size: 0.76rem; font-weight: 800; color: #f8fafc;
      }
      .dm-chip {
        padding: 5px 10px; border-radius: 8px; font-size: 0.78rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .dm-chip.active { border-color: #facc15; background: rgba(250, 204, 21, 0.22); color: #ffffff; }

      /* ZONE DE JEU : DAMIER + PANNEAU */
      .dm-game-layout {
        display: grid; grid-template-columns: minmax(0, 560px) minmax(240px, 1fr); gap: 14px;
        align-items: start;
      }
      @media (max-width: 860px) { .dm-game-layout { grid-template-columns: 1fr; } }

      .dm-board-shell {
        width: 100%; max-width: 560px; margin: 0 auto; aspect-ratio: 1 / 1;
        border-radius: 14px; overflow: hidden;
        border: 3px solid #78350f; box-shadow: 0 14px 36px rgba(0,0,0,0.58);
        display: grid; user-select: none; -webkit-user-select: none;
      }
      .dm-sq {
        position: relative; display: flex; align-items: center; justify-content: center;
      }
      .dm-sq.light { background: #e7d5b5; }
      .dm-sq.dark  { background: #5c3a21; }
      .dm-sq.last-hl { box-shadow: inset 0 0 0 99px rgba(250, 204, 21, 0.34); }
      .dm-sq.sel-hl  { box-shadow: inset 0 0 0 3px #00d4ff, inset 0 0 0 99px rgba(0, 212, 255, 0.25); }
      .dm-sq.dest-hl { cursor: pointer; }
      .dm-sq.dest-hl::after {
        content: ""; width: 42%; height: 42%; border-radius: 50%;
        background: rgba(34, 197, 94, 0.85); border: 2px solid #ffffff;
        box-shadow: 0 0 12px rgba(34, 197, 94, 0.8);
        animation: dmPulse 0.7s infinite alternate;
      }
      .dm-sq.dest-cap::after {
        background: rgba(239, 68, 68, 0.9); box-shadow: 0 0 14px rgba(239, 68, 68, 0.85);
      }
      @keyframes dmPulse { from { transform: scale(0.85); } to { transform: scale(1.12); } }

      .dm-piece {
        width: 78%; height: 78%; border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        position: relative; transition: transform 0.12s;
      }
      .dm-piece.w {
        background: radial-gradient(circle at 35% 30%, #ffffff, #cbd5e1);
        border: 2.5px solid #475569;
        box-shadow: 0 3px 6px rgba(0,0,0,0.45), inset 0 0 0 3px rgba(255,255,255,0.65);
      }
      .dm-piece.b {
        background: radial-gradient(circle at 35% 30%, #475569, #0f172a);
        border: 2.5px solid #020617;
        box-shadow: 0 3px 6px rgba(0,0,0,0.6), inset 0 0 0 3px rgba(148,163,184,0.28);
      }
      .dm-piece.movable {
        cursor: pointer;
        box-shadow: 0 0 0 2.5px #38bdf8, 0 0 14px rgba(56, 189, 248, 0.75);
      }
      .dm-piece.must-cap {
        cursor: pointer;
        box-shadow: 0 0 0 3px #facc15, 0 0 16px rgba(250, 204, 21, 0.85);
      }
      .dm-piece.captured-preview { opacity: 0.35; filter: grayscale(1); }
      .dm-piece.captured-preview::after {
        content: "✕"; position: absolute; color: #ef4444; font-weight: 900; font-size: 1.2rem;
      }
      .dm-crown { font-size: clamp(0.85rem, 2.2vw, 1.35rem); line-height: 1; filter: drop-shadow(0 1px 2px #000); }

      /* PANNEAU LATÉRAL */
      .dm-side-panel { display: flex; flex-direction: column; gap: 10px; }
      .dm-player-banner {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        padding: 10px 12px; border-radius: 12px;
        background: rgba(10, 14, 26, 0.94); border: 2px solid rgba(255,255,255,0.12);
      }
      .dm-player-banner.active { border-color: #facc15; box-shadow: 0 0 16px rgba(250, 204, 21, 0.22); }
      .dm-clock {
        font-family: ui-monospace, monospace; font-size: 1.12rem; font-weight: 900;
        padding: 4px 10px; border-radius: 8px; background: rgba(0,0,0,0.45); color: #f8fafc;
      }
      .dm-clock.low { color: #ef4444; }
      .dm-status-box {
        padding: 11px 13px; border-radius: 12px; text-align: center; font-size: 0.86rem; font-weight: 800;
        background: rgba(8, 12, 24, 0.92); border: 1.5px solid rgba(56, 189, 248, 0.35); color: #e2e8f0;
      }
      .dm-status-box.cap { border-color: #facc15; color: #fef08a; background: rgba(250, 204, 21, 0.12); }

      /* MODALES */
      .dm-modal-bg {
        position: fixed; inset: 0; z-index: 980;
        background: rgba(4, 7, 16, 0.84); backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .dm-modal-bg.hidden { display: none; }
      .dm-modal-box {
        width: 100%; max-width: 660px; max-height: 88vh; overflow-y: auto;
        display: flex; flex-direction: column; gap: 12px;
      }
      .dm-rule-item {
        padding: 10px 12px; border-radius: 10px; background: rgba(255,255,255,0.04);
        border-left: 3px solid var(--rc, #38bdf8); font-size: 0.84rem; color: #e2e8f0; line-height: 1.42;
      }
      .dm-rule-item strong { display: block; color: var(--rc, #38bdf8); margin-bottom: 3px; font-size: 0.9rem; }
    </style>

    <div id="dm-root"></div>

    <!-- MODALE ℹ️ RÈGLES EXACTES DES DAMES -->
    <div id="dm-rules-modal" class="dm-modal-bg hidden">
      <div class="card dm-modal-box">
        <div class="dm-topbar">
          <h3 style="margin:0;color:#38bdf8;">ℹ️ Règles exactes — Jeu de Dames</h3>
          <button type="button" id="dm-rules-close" class="btn-ghost btn-mini">✕ Fermer</button>
        </div>

        <div class="dm-rule-item" style="--rc:#38bdf8;">
          <strong>♟️ 1. Déplacement des pions</strong>
          On joue uniquement sur les <strong>cases foncées</strong> (damier 10×10 classique = 20 pions par camp, ou 8×8 Express = 12 pions). Les Blancs commencent. Un pion avance d'<strong>1 case en diagonale vers l'avant</strong>.
        </div>

        <div class="dm-rule-item" style="--rc:#ef4444;">
          <strong>💥 2. Prise (y compris en arrière !) & Rafles</strong>
          Un pion peut <strong>manger un pion adverse en avant OU en arrière</strong> en sautant par-dessus vers la case vide juste derrière. Si après une prise il peut en faire une autre, il <strong>doit enchaîner la rafle</strong> dans le même tour (sans sauter deux fois le même pion).
        </div>

        <div class="dm-rule-item" style="--rc:#facc15;">
          <strong>⚖️ 3. Prise obligatoire & Prise majoritaire</strong>
          <strong>Manger est toujours obligatoire !</strong> De plus, si plusieurs prises sont possibles, tu es obligé de jouer celle qui capture le <strong>plus grand nombre de pions adverses</strong> (les pions jouables s'illuminent en doré).
        </div>

        <div class="dm-rule-item" style="--rc:#c084fc;">
          <strong>👑 4. La Dame volante & Promotion</strong>
          Un pion qui <strong>termine</strong> son tour sur la dernière rangée adverse devient une <strong>👑 Dame</strong> (s'il ne fait qu'y passer au milieu d'une rafle, il reste pion). La Dame se déplace et saute <strong>à n'importe quelle distance en diagonale</strong> et peut s'arrêter sur n'importe quelle case libre après le pion sauté.
        </div>

        <div class="dm-rule-item" style="--rc:#22c55e;">
          <strong>🏆 5. Victoire & Égalité</strong>
          Tu gagnes si ton adversaire n'a <strong>plus aucun pion</strong>, s'il est <strong>bloqué sans coup légal</strong>, s'il abandonne ou si sa pendule atteint 0. Match nul si les deux camps acceptent ou après 25 coups sans prise ni avancée de pion.
        </div>
      </div>
    </div>

    <!-- MODALE 👥 CAMPS EN DIRECT -->
    <div id="dm-teams-modal" class="dm-modal-bg hidden">
      <div class="card dm-modal-box">
        <div class="dm-topbar">
          <h3 style="margin:0;color:#ffb703;">👥 Camps en direct (Drop-in / Drop-out)</h3>
          <button type="button" id="dm-teams-close" class="btn-ghost btn-mini">✕ Fermer</button>
        </div>
        <p class="subtitle" style="margin:0;">Rejoins les Blancs ou les Noirs à tout moment (plusieurs joueurs peuvent jouer ensemble dans le même camp) ou active le Bot IA si quelqu'un quitte.</p>
        <div id="dm-teams-body"></div>
      </div>
    </div>
  `;

  const root = container.querySelector("#dm-root");
  const rulesModal = container.querySelector("#dm-rules-modal");
  const teamsModal = container.querySelector("#dm-teams-modal");
  const teamsBody = container.querySelector("#dm-teams-body");

  container.querySelector("#dm-rules-close").addEventListener("click", () => rulesModal.classList.add("hidden"));
  rulesModal.addEventListener("click", (e) => { if (e.target === rulesModal) rulesModal.classList.add("hidden"); });

  container.querySelector("#dm-teams-close").addEventListener("click", () => {
    teamsModalOpen = false;
    teamsModal.classList.add("hidden");
  });
  teamsModal.addEventListener("click", (e) => {
    if (e.target === teamsModal) { teamsModalOpen = false; teamsModal.classList.add("hidden"); }
  });

  function buildDefaultSides() {
    const humans = Object.values(ctx.getPlayers());
    const sides = {
      w: { isBot: false, members: {} },
      b: { isBot: false, members: {} }
    };
    if (humans.length <= 1) {
      if (humans[0]) sides.w.members[humans[0].id] = true;
      sides.b.isBot = true;
    } else {
      humans.forEach((p, idx) => {
        sides[idx % 2 === 0 ? "w" : "b"].members[p.id] = true;
      });
    }
    return sides;
  }

  async function ensureSetupOnHost() {
    if (!ctx.isHost()) return;
    if (latestState && latestState.sides) return;
    await ctx.setData("", {
      phase: "setup",
      boardSize: 10,
      timeSec: 0, // 0 = libre, 300 = 5m, 600 = 10m
      sides: buildDefaultSides()
    });
  }

  function getOnlineMembers(st, sideId) {
    const online = ctx.getPlayers();
    const m = st?.sides?.[sideId]?.members || {};
    return Object.keys(m).filter((pid) => m[pid] && online[pid]).map((pid) => online[pid]);
  }

  function canIControlSide(st, sideId) {
    if (!st || !sideId) return false;
    const s = st.sides?.[sideId];
    if (!s || s.isBot) return false;
    if (s.members?.[ctx.myId]) return true;
    // Sécurité anti-blocage si le camp n'a plus personne connecté
    if (getOnlineMembers(st, sideId).length === 0 && ctx.isHost()) return true;
    return false;
  }

  async function startGame() {
    if (!ctx.isHost() || !latestState) return;
    const N = latestState.boardSize === 8 ? 8 : 10;
    const timeSec = latestState.timeSec || 0;
    const now = serverNow();
    publishedMatchId = null;
    selectedFrom = -1;
    pendingSteps = [];

    await ctx.setData("", {
      matchId: now,
      phase: "playing",
      boardSize: N,
      timeSec,
      sides: latestState.sides || buildDefaultSides(),
      board: createInitialBoard(N),
      turn: "w",
      moveCount: 0,
      quietMoves: 0,
      wMs: timeSec > 0 ? timeSec * 1000 : 0,
      bMs: timeSec > 0 ? timeSec * 1000 : 0,
      turnStartedAt: now,
      lastFrom: -1,
      lastTo: -1,
      lastCaptured: [],
      drawOfferBy: null,
      winner: null, // "w" | "b" | "draw"
      endReason: "",
      lastLog: { id: `dm_${now}`, sound: "move", text: "⚪ Les Blancs commencent !" }
    });
  }

  async function commitMove(move, byBot = false) {
    const st = latestState;
    if (!st || st.phase !== "playing" || !move) return;
    const turn = st.turn || "w";
    if (!byBot && !canIControlSide(st, turn)) return;
    if (byBot && !ctx.isHost()) return;

    const N = st.boardSize || 10;
    const now = serverNow();
    const elapsed = st.timeSec > 0 ? Math.max(0, now - (st.turnStartedAt || now)) : 0;
    let wMs = st.wMs || 0;
    let bMs = st.bMs || 0;
    if (st.timeSec > 0) {
      if (turn === "w") wMs = Math.max(0, wMs - elapsed);
      else bMs = Math.max(0, bMs - elapsed);
    }

    const res = applyMoveOnBoard(st.board, N, move);
    const nextTurn = turn === "w" ? "b" : "w";
    const capCount = (move.captured || []).length;
    const quietMoves = (capCount > 0 || res.movedMan) ? 0 : (st.quietMoves || 0) + 1;
    const oppCheck = getAllLegalMoves(res.board, N, nextTurn);
    const counts = countPieces(res.board);

    const actor = byBot ? `🤖 Bot ${SIDE_META[turn].name}` : ctx.myPseudo;
    let sound = res.promoted ? "king" : (capCount > 0 ? "capture" : "move");
    let text = capCount > 0
      ? `💥 ${actor} (${SIDE_META[turn].icon}) capture ${capCount} pion${capCount > 1 ? "s" : ""} !`
      : `${SIDE_META[turn].icon} ${actor} a joué.`;
    if (res.promoted) text += " 👑 Promotion en Dame !";

    let phase = "playing";
    let winner = null;
    let endReason = "";

    if ((nextTurn === "w" && counts.w === 0) || (nextTurn === "b" && counts.b === 0)) {
      phase = "ended";
      winner = turn;
      endReason = "Tous les pions adverses capturés !";
      sound = "win";
      text = `🏆 Victoire des ${SIDE_META[turn].name} (${endReason})`;
    } else if (oppCheck.moves.length === 0) {
      phase = "ended";
      winner = turn;
      endReason = `Les ${SIDE_META[nextTurn].name} sont bloqués (aucun coup légal) !`;
      sound = "win";
      text = `🏆 Victoire des ${SIDE_META[turn].name} !`;
    } else if (quietMoves >= 50) {
      phase = "ended";
      winner = "draw";
      endReason = "Match nul (25 tours sans prise ni avancée de pion).";
      text = "🤝 Match nul !";
    }

    selectedFrom = -1;
    pendingSteps = [];

    await ctx.updateData("", {
      board: res.board,
      turn: nextTurn,
      moveCount: (st.moveCount || 0) + 1,
      quietMoves,
      wMs,
      bMs,
      turnStartedAt: now,
      lastFrom: move.from,
      lastTo: move.steps[move.steps.length - 1],
      lastCaptured: move.captured || [],
      drawOfferBy: null,
      phase,
      winner,
      endReason,
      lastLog: { id: `dm_${now}`, sound, text }
    });
  }

  function publishDamesScore(st) {
    if (!ctx.isHost() || !st?.matchId || !st.winner || publishedMatchId === st.matchId) return;
    publishedMatchId = st.matchId;

    const online = ctx.getPlayers();
    const seen = new Set();
    const payload = [];

    ["w", "b"].forEach((sid) => {
      const m = st.sides?.[sid]?.members || {};
      Object.keys(m).forEach((pid) => {
        if (!m[pid] || seen.has(pid) || !online[pid]) return;
        seen.add(pid);
        const p = online[pid];
        const won = st.winner === sid;
        payload.push({
          name: p.name,
          color: p.color,
          pts: won ? 1 : 0,
          wins: won ? 1 : 0,
          games: 1
        });
      });
    });

    if (payload.length === 0) return;

    const winNames = payload.filter((p) => p.wins > 0).map((p) => p.name).join(" & ");
    const title = st.winner === "draw"
      ? "🤝 Match nul aux Dames"
      : `⚫ ${winNames || SIDE_META[st.winner].name} (${SIDE_META[st.winner].icon})`;

    ctx.publishScore?.(st.matchId, payload, {
      title,
      scoreLabel: `${st.boardSize || 10}×${st.boardSize || 10} • ${st.moveCount || 0} coups`,
      detail: st.endReason || "",
      sortValue: serverNow()
    });
  }

  function renderTeamsModal() {
    if (!teamsModalOpen || !latestState) return;
    const st = latestState;
    const isHost = ctx.isHost();

    teamsBody.innerHTML = `
      <div class="dm-sides-grid">
        ${["w", "b"].map((sid) => {
          const sm = SIDE_META[sid];
          const sObj = st.sides?.[sid] || { isBot: false, members: {} };
          const mem = getOnlineMembers(st, sid);
          const amIn = Boolean(sObj.members?.[ctx.myId]);
          return `
            <div class="dm-side-card" style="--sc:${sm.accent};">
              <div class="dm-topbar">
                <strong style="color:${sm.accent};">${sm.icon} ${sm.name}</strong>
                ${sObj.isBot ? `<span class="role-badge" style="font-size:0.68rem;">🤖 BOT IA</span>` : ""}
              </div>
              <div class="dm-members-wrap">
                ${mem.length > 0
                  ? mem.map((p) => `<span class="dm-member-pill">${avatarChipHTML(p, 18)} ${ctx.esc(p.name)}</span>`).join("")
                  : `<span style="font-size:0.76rem;color:#94a3b8;">${sObj.isBot ? "Piloté par le Bot IA" : "Personne (libre)"}</span>`}
              </div>
              <div class="dm-row">
                <button type="button" class="dm-chip ${amIn ? "active" : ""}" data-live-side="${sid}">
                  ${amIn ? "✓ Quitter ce camp" : `+ Rejoindre les ${sm.name}`}
                </button>
                ${isHost ? `
                  <button type="button" class="dm-chip ${sObj.isBot ? "active" : ""}" data-live-bot="${sid}">
                    🤖 Bot ${sObj.isBot ? "ON" : "OFF"}
                  </button>
                ` : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    teamsBody.querySelectorAll("[data-live-side]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.dataset.liveSide;
        const amIn = Boolean(latestState?.sides?.[sid]?.members?.[ctx.myId]);
        const patch = { [`sides/${sid}/members/${ctx.myId}`]: amIn ? null : true };
        if (!amIn && latestState?.sides?.[sid]?.isBot) patch[`sides/${sid}/isBot`] = false;
        ctx.updateData("", patch);
      });
    });
    teamsBody.querySelectorAll("[data-live-bot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.dataset.liveBot;
        const cur = Boolean(latestState?.sides?.[sid]?.isBot);
        ctx.updateData("", { [`sides/${sid}/isBot`]: !cur });
      });
    });
  }

  // --- RENDU PRINCIPAL ---
  function render() {
    const st = latestState;
    const isHost = ctx.isHost();

    if (st?.lastLog?.id && st.lastLog.id !== lastMoveSoundId) {
      lastMoveSoundId = st.lastLog.id;
      const snd = st.lastLog.sound;
      if (snd && typeof fx[snd] === "function") fx[snd]();
    }

    if (teamsModalOpen) renderTeamsModal();

    // PHASE 1 : LOBBY
    if (!st || !st.phase || st.phase === "setup") {
      clearTimeout(botTimer);
      selectedFrom = -1;
      pendingSteps = [];

      const sides = st?.sides || buildDefaultSides();
      const boardSize = st?.boardSize || 10;
      const timeSec = st?.timeSec || 0;

      root.innerHTML = `
        <div class="card dm-card">
          <div class="dm-topbar">
            <div>
              <strong style="color:#facc15;font-size:1.1rem;">⚫ JEU DE DAMES — CLASSIQUE FRANÇAIS</strong>
              <div style="font-size:0.78rem;color:#94a3b8;">Prise obligatoire majoritaire, prise arrière, rafles & dames volantes !</div>
            </div>
            <button type="button" id="dm-btn-rules" class="dm-info-btn" title="Règles exactes">i</button>
          </div>

          <div class="dm-sides-grid">
            ${["w", "b"].map((sid) => {
              const sm = SIDE_META[sid];
              const sObj = sides[sid] || { isBot: false, members: {} };
              const mem = getOnlineMembers({ sides }, sid);
              const amIn = Boolean(sObj.members?.[ctx.myId]);
              return `
                <div class="dm-side-card" style="--sc:${sm.accent};">
                  <div class="dm-topbar">
                    <strong style="color:${sm.accent};font-size:0.98rem;">${sm.icon} Camp ${sm.name}</strong>
                    ${sObj.isBot ? `<span class="role-badge" style="font-size:0.7rem;">🤖 BOT IA</span>` : ""}
                  </div>
                  <div class="dm-members-wrap">
                    ${mem.length > 0
                      ? mem.map((p) => `<span class="dm-member-pill">${avatarChipHTML(p, 18)} ${ctx.esc(p.name)}</span>`).join("")
                      : `<span style="font-size:0.76rem;color:#94a3b8;">${sObj.isBot ? "Bot IA prêt" : "Clique pour rejoindre (ou active Bot)"}</span>`}
                  </div>
                  <div class="dm-row">
                    <button type="button" class="dm-chip ${amIn ? "active" : ""}" data-join-side="${sid}">
                      ${amIn ? "✓ Dans ce camp" : `+ Rejoindre`}
                    </button>
                    ${isHost ? `
                      <button type="button" class="dm-chip ${sObj.isBot ? "active" : ""}" data-set-bot="${sid}">
                        🤖 Bot ${sObj.isBot ? "ON" : "OFF"}
                      </button>
                    ` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>

          ${isHost ? `
            <div class="dm-row" style="justify-content:space-between;padding:10px 12px;border-radius:12px;background:rgba(8,12,24,0.88);border:1px solid rgba(255,255,255,0.12);">
              <div class="dm-row">
                <strong style="font-size:0.8rem;color:#ffb703;">📏 Damier :</strong>
                <button type="button" class="dm-chip ${boardSize === 10 ? "active" : ""}" data-sz="10">10×10 Classique (20 pions)</button>
                <button type="button" class="dm-chip ${boardSize === 8 ? "active" : ""}" data-sz="8">8×8 Express (12 pions)</button>
              </div>
              <div class="dm-row">
                <strong style="font-size:0.8rem;color:#ffb703;">⏱️ Pendule :</strong>
                ${[{ s: 0, l: "∞ Libre" }, { s: 300, l: "5 min" }, { s: 600, l: "10 min" }].map((c) => `
                  <button type="button" class="dm-chip ${timeSec === c.s ? "active" : ""}" data-tm="${c.s}">${c.l}</button>
                `).join("")}
              </div>
            </div>

            <button type="button" id="dm-start" class="btn-primary" style="background:linear-gradient(135deg,#38bdf8,#f97316);">
              ⚫ LANCER LA PARTIE DE DAMES (${boardSize}×${boardSize})
            </button>
          ` : `<p class="hint" style="text-align:center;">Choisis ton camp ci-dessus ! En attente de l'hôte (👑)...</p>`}
        </div>
      `;

      root.querySelector("#dm-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
      root.querySelectorAll("[data-join-side]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sid = btn.dataset.joinSide;
          const other = sid === "w" ? "b" : "w";
          const amIn = Boolean(latestState?.sides?.[sid]?.members?.[ctx.myId]);
          const patch = { [`sides/${sid}/members/${ctx.myId}`]: amIn ? null : true };
          if (!amIn) {
            patch[`sides/${other}/members/${ctx.myId}`] = null;
            if (latestState?.sides?.[sid]?.isBot) patch[`sides/${sid}/isBot`] = false;
          }
          ctx.updateData("", patch);
        });
      });

      if (isHost) {
        root.querySelectorAll("[data-set-bot]").forEach((b) => b.addEventListener("click", () => {
          const sid = b.dataset.setBot;
          const cur = Boolean(latestState?.sides?.[sid]?.isBot);
          ctx.updateData("", { [`sides/${sid}/isBot`]: !cur });
        }));
        root.querySelectorAll("[data-sz]").forEach((b) => b.addEventListener("click", () => ctx.updateData("", { boardSize: Number(b.dataset.sz) })));
        root.querySelectorAll("[data-tm]").forEach((b) => b.addEventListener("click", () => ctx.updateData("", { timeSec: Number(b.dataset.tm) })));
        root.querySelector("#dm-start")?.addEventListener("click", startGame);
      }
      return;
    }

    // PHASE 2 & 3 : PARTIE EN COURS OU TERMINÉE
    const N = st.boardSize || 10;
    const isEnded = st.phase === "ended";
    if (isEnded) publishDamesScore(st);

    const turn = st.turn || "w";
    const turnObj = st.sides?.[turn] || {};
    const canAct = !isEnded && canIControlSide(st, turn);
    const { moves: allLegal, mustCapture } = !isEnded ? getAllLegalMoves(st.board, N, turn) : { moves: [], mustCapture: 0 };

    // Orientation auto : Noirs en bas si je joue uniquement Noirs
    const amW = Boolean(st.sides?.w?.members?.[ctx.myId]);
    const amB = Boolean(st.sides?.b?.members?.[ctx.myId]);
    const flipped = manualFlip !== null ? manualFlip : (amB && !amW);

    // Pilotage automatique du Bot IA côté Hôte
    clearTimeout(botTimer);
    if (!isEnded && isHost && turnObj.isBot) {
      botTimer = setTimeout(() => {
        if (!latestState || latestState.phase !== "playing" || latestState.turn !== turn) return;
        const mv = chooseBotMove(latestState.board, latestState.boardSize || 10, turn);
        if (mv) commitMove(mv, true);
      }, 720);
    }

    // Calcul des cases jouables & de la prévisualisation de rafle en cours
    const movableFromSet = new Set(allLegal.map((m) => m.from));
    if (selectedFrom !== -1 && !movableFromSet.has(selectedFrom)) {
      selectedFrom = -1;
      pendingSteps = [];
    }

    const matchingMoves = selectedFrom === -1 ? [] : allLegal.filter((m) => {
      if (m.from !== selectedFrom) return false;
      for (let i = 0; i < pendingSteps.length; i++) {
        if (m.steps[i] !== pendingSteps[i]) return false;
      }
      return true;
    });

    const nextStepTargets = new Set();
    const directFinalMap = new Map();
    const previewCaptured = new Set();

    matchingMoves.forEach((m) => {
      if (m.steps[pendingSteps.length] !== undefined) {
        nextStepTargets.add(m.steps[pendingSteps.length]);
      }
      const fin = m.steps[m.steps.length - 1];
      if (!directFinalMap.has(fin)) directFinalMap.set(fin, []);
      directFinalMap.get(fin).push(m);
      for (let i = 0; i < pendingSteps.length; i++) {
        if (m.captured[i] !== undefined) previewCaptured.add(m.captured[i]);
      }
    });

    // Plateau visuel (avec le pion déplacé temporairement pendant une rafle multi-sauts)
    const displayArr = st.board.split("");
    let activePos = selectedFrom;
    if (selectedFrom !== -1 && pendingSteps.length > 0) {
      const movingPiece = displayArr[selectedFrom];
      displayArr[selectedFrom] = ".";
      activePos = pendingSteps[pendingSteps.length - 1];
      displayArr[activePos] = movingPiece;
    }

    // Construction des cases du damier
    let squaresHtml = "";
    for (let vr = 0; vr < N; vr++) {
      for (let vc = 0; vc < N; vc++) {
        const r = flipped ? (N - 1 - vr) : vr;
        const c = flipped ? (N - 1 - vc) : vc;
        const idx = r * N + c;
        const isDark = (r + c) % 2 === 1;
        const ch = displayArr[idx];

        const isLast = idx === st.lastFrom || idx === st.lastTo;
        const isSel = idx === activePos && selectedFrom !== -1;
        const isNextDest = canAct && nextStepTargets.has(idx);
        const isUniqueDirectEnd = canAct && !isNextDest && directFinalMap.has(idx) && directFinalMap.get(idx).length === 1;
        const isClickableDest = isNextDest || isUniqueDirectEnd;

        let pieceHtml = "";
        if (ch !== ".") {
          const sideCls = (ch === "w" || ch === "W") ? "w" : "b";
          const isCapPrev = previewCaptured.has(idx);
          const isMov = canAct && pendingSteps.length === 0 && movableFromSet.has(idx);
          const pCls = `dm-piece ${sideCls} ${isCapPrev ? "captured-preview" : ""} ${isMov ? (mustCapture > 0 ? "must-cap" : "movable") : ""}`;
          pieceHtml = `<div class="${pCls}">${isKing(ch) ? `<span class="dm-crown">👑</span>` : ""}</div>`;
        }

        const sqCls = `dm-sq ${isDark ? "dark" : "light"} ${isLast ? "last-hl" : ""} ${isSel ? "sel-hl" : ""} ${isClickableDest ? `dest-hl ${mustCapture > 0 ? "dest-cap" : ""}` : ""}`;
        squaresHtml += `<div class="${sqCls}" data-sq="${idx}">${pieceHtml}</div>`;
      }
    }

    const counts = countPieces(st.board);
    const now = serverNow();
    const curElapsed = (!isEnded && st.timeSec > 0) ? Math.max(0, now - (st.turnStartedAt || now)) : 0;
    const wDispMs = st.timeSec > 0 ? Math.max(0, (st.wMs || 0) - (turn === "w" ? curElapsed : 0)) : 0;
    const bDispMs = st.timeSec > 0 ? Math.max(0, (st.bMs || 0) - (turn === "b" ? curElapsed : 0)) : 0;

    const topSide = flipped ? "w" : "b";
    const botSide = flipped ? "b" : "w";

    const renderBanner = (sid) => {
      const sm = SIDE_META[sid];
      const sObj = st.sides?.[sid] || {};
      const mem = getOnlineMembers(st, sid);
      const cnt = sid === "w" ? counts.w : counts.b;
      const kCnt = sid === "w" ? counts.wK : counts.bK;
      const ms = sid === "w" ? wDispMs : bDispMs;
      const names = sObj.isBot ? "🤖 Bot IA" : (mem.map((p) => p.name).join(", ") || "Camp libre");
      return `
        <div class="dm-player-banner ${!isEnded && turn === sid ? "active" : ""}">
          <div style="min-width:0;">
            <div style="font-weight:900;color:${sm.accent};font-size:0.9rem;">${sm.icon} ${sm.name} • ${ctx.esc(names)}</div>
            <small style="color:#94a3b8;">${cnt} pion${cnt > 1 ? "s" : ""}${kCnt > 0 ? ` (dont ${kCnt} 👑)` : ""}</small>
          </div>
          ${st.timeSec > 0 ? `<span id="dm-clk-${sid}" class="dm-clock ${ms < 30000 ? "low" : ""}">${formatClock(ms)}</span>` : ""}
        </div>
      `;
    };

    const mySideForActions = amW ? "w" : (amB ? "b" : null);

    root.innerHTML = `
      <div class="card dm-card">
        <div class="dm-topbar">
          <div class="dm-row">
            <strong style="color:#facc15;">⚫ Jeu de Dames (${N}×${N})</strong>
            <span class="role-badge" style="font-size:0.72rem;">Coup #${st.moveCount || 0}</span>
          </div>
          <div class="dm-row">
            <button type="button" id="dm-flip" class="btn-ghost btn-mini">🔄 Retourner</button>
            <button type="button" id="dm-btn-teams" class="btn-ghost btn-mini">👥 Camps</button>
            <button type="button" id="dm-btn-rules" class="dm-info-btn" title="Règles exactes">i</button>
            ${isHost ? `<button type="button" id="dm-to-setup" class="btn-ghost btn-mini">⚙️ Lobby</button>` : ""}
          </div>
        </div>

        <div class="dm-game-layout">
          <div class="dm-board-shell" style="grid-template-columns:repeat(${N},1fr);grid-template-rows:repeat(${N},1fr);">
            ${squaresHtml}
          </div>

          <div class="dm-side-panel">
            ${renderBanner(topSide)}

            ${isEnded ? `
              <div class="dm-status-box cap" style="padding:16px;">
                <div style="font-size:2.2rem;">${st.winner === "draw" ? "🤝" : "🏆"}</div>
                <div style="font-size:1.15rem;color:#ffb703;margin:4px 0;">
                  ${st.winner === "draw" ? "MATCH NUL !" : `VICTOIRE DES ${SIDE_META[st.winner].name.toUpperCase()} !`}
                </div>
                <div style="font-size:0.82rem;color:#cbd5e1;font-weight:600;">${ctx.esc(st.endReason || "")}</div>
                ${isHost ? `
                  <div class="dm-row" style="justify-content:center;margin-top:10px;">
                    <button type="button" id="dm-replay" class="btn-primary">🔄 REVANCHE</button>
                    <button type="button" id="dm-end-setup" class="btn-ghost">⚙️ Réglages</button>
                  </div>
                ` : `<p class="hint" style="margin-top:8px;">En attente de l'hôte (👑)...</p>`}
              </div>
            ` : `
              <div class="dm-status-box ${mustCapture > 0 ? "cap" : ""}">
                ${mustCapture > 0
                  ? `💥 PRISE OBLIGATOIRE (${mustCapture} pion${mustCapture > 1 ? "s" : ""}) — Tour des ${SIDE_META[turn].icon} ${SIDE_META[turn].name}`
                  : `Tour des ${SIDE_META[turn].icon} ${SIDE_META[turn].name} ${canAct ? "(À toi !)" : ""}`}
                ${pendingSteps.length > 0 ? `
                  <div style="margin-top:7px;">
                    <span style="color:#4ade80;font-size:0.78rem;">Rafle en cours (${pendingSteps.length}/${mustCapture}) — clique sur la suite !</span>
                    <button type="button" id="dm-cancel-rafle" class="btn-ghost btn-mini" style="margin-left:6px;">↩ Annuler</button>
                  </div>
                ` : ""}
              </div>
            `}

            ${renderBanner(botSide)}

            <div style="padding:9px 11px;border-radius:10px;background:rgba(6,9,18,0.9);border:1px solid rgba(255,255,255,0.1);font-size:0.78rem;color:#cbd5e1;">
              ${ctx.esc(st.lastLog?.text || "")}
            </div>

            ${!isEnded && mySideForActions ? `
              <div class="dm-row" style="justify-content:center;">
                ${st.drawOfferBy && st.drawOfferBy !== mySideForActions ? `
                  <button type="button" id="dm-accept-draw" class="btn-primary btn-mini">🤝 Accepter la nulle</button>
                ` : `
                  <button type="button" id="dm-offer-draw" class="btn-ghost btn-mini" ${st.drawOfferBy === mySideForActions ? "disabled" : ""}>
                    ${st.drawOfferBy === mySideForActions ? "🤝 Nulle proposée..." : "🤝 Proposer nulle"}
                  </button>
                `}
                <button type="button" id="dm-resign" class="btn-ghost btn-mini" style="color:#fca5a5;border-color:rgba(239,68,68,0.45);">🏳️ Abandonner</button>
              </div>
            ` : ""}
          </div>
        </div>
      </div>
    `;

    root.querySelector("#dm-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
    root.querySelector("#dm-btn-teams")?.addEventListener("click", () => {
      teamsModalOpen = true;
      renderTeamsModal();
      teamsModal.classList.remove("hidden");
    });
    root.querySelector("#dm-flip")?.addEventListener("click", () => { manualFlip = !flipped; render(); });
    root.querySelector("#dm-to-setup")?.addEventListener("click", () => ctx.updateData("", { phase: "setup" }));
    root.querySelector("#dm-end-setup")?.addEventListener("click", () => ctx.updateData("", { phase: "setup" }));
    root.querySelector("#dm-replay")?.addEventListener("click", startGame);
    root.querySelector("#dm-cancel-rafle")?.addEventListener("click", () => { selectedFrom = -1; pendingSteps = []; render(); });

    root.querySelector("#dm-offer-draw")?.addEventListener("click", () => {
      if (mySideForActions) ctx.updateData("", { drawOfferBy: mySideForActions });
    });
    root.querySelector("#dm-accept-draw")?.addEventListener("click", () => {
      ctx.updateData("", {
        phase: "ended", winner: "draw", endReason: "Match nul par accord mutuel.",
        lastLog: { id: `dm_${serverNow()}`, sound: "move", text: "🤝 Match nul accepté !" }
      });
    });
    root.querySelector("#dm-resign")?.addEventListener("click", () => {
      if (!mySideForActions) return;
      if (!confirm("Abandonner cette partie de Dames ?")) return;
      const winSide = mySideForActions === "w" ? "b" : "w";
      ctx.updateData("", {
        phase: "ended", winner: winSide, endReason: `Abandon des ${SIDE_META[mySideForActions].name}.`,
        lastLog: { id: `dm_${serverNow()}`, sound: "win", text: `🏳️ Les ${SIDE_META[mySideForActions].name} abandonnent — victoire ${SIDE_META[winSide].icon} !` }
      });
    });

    // Interactions clics sur le damier
    if (canAct) {
      root.querySelectorAll("[data-sq]").forEach((el) => {
        el.addEventListener("click", () => {
          const sq = Number(el.dataset.sq);

          // 1. Clic sur une destination valide de la rafle / du coup
          if (selectedFrom !== -1 && nextStepTargets.has(sq)) {
            const nextPending = [...pendingSteps, sq];
            const exact = matchingMoves.find((m) => m.steps.length === nextPending.length && m.steps[nextPending.length - 1] === sq);
            if (exact) {
              commitMove(exact, false);
            } else {
              pendingSteps = nextPending;
              fx.capture();
              render();
            }
            return;
          }

          // 2. Raccourci : clic direct sur la case d'arrivée d'une rafle unique
          if (selectedFrom !== -1 && directFinalMap.has(sq) && directFinalMap.get(sq).length === 1) {
            commitMove(directFinalMap.get(sq)[0], false);
            return;
          }

          // 3. Sélectionner / changer le pion actif (si aucune étape intermédiaire en cours)
          if (pendingSteps.length === 0 && movableFromSet.has(sq)) {
            selectedFrom = selectedFrom === sq ? -1 : sq;
            pendingSteps = [];
            render();
            return;
          }

          // 4. Clic ailleurs -> désélection
          if (selectedFrom !== -1) {
            selectedFrom = -1;
            pendingSteps = [];
            render();
          }
        });
      });
    }
  }

  // Horloge 250ms (pendule live + détection timeout côté Hôte)
  clockInterval = setInterval(() => {
    const st = latestState;
    if (!st || st.phase !== "playing" || !st.timeSec) return;
    const turn = st.turn || "w";
    const elapsed = Math.max(0, serverNow() - (st.turnStartedAt || serverNow()));
    const rem = Math.max(0, (turn === "w" ? st.wMs : st.bMs) - elapsed);
    const el = root.querySelector(`#dm-clk-${turn}`);
    if (el) {
      el.textContent = formatClock(rem);
      el.classList.toggle("low", rem < 30000);
    }
    if (rem <= 0 && ctx.isHost()) {
      const winSide = turn === "w" ? "b" : "w";
      ctx.updateData("", {
        phase: "ended",
        winner: winSide,
        wMs: turn === "w" ? 0 : st.wMs,
        bMs: turn === "b" ? 0 : st.bMs,
        endReason: `Temps écoulé pour les ${SIDE_META[turn].name} !`,
        lastLog: { id: `dm_${serverNow()}`, sound: "win", text: `⏱️ Temps écoulé ! Victoire des ${SIDE_META[winSide].name} !` }
      });
    }
  }, 250);

  const unsubPlayers = ctx.onPlayersChange?.(() => render());

  ctx.listenData("", (data) => {
    latestState = data;
    if (!data || !data.sides) {
      ensureSetupOnHost();
    }
    render();
  });

  activeCleanup = () => {
    clearTimeout(botTimer);
    clearInterval(clockInterval);
    if (typeof unsubPlayers === "function") unsubPlayers();
  };

  render();
}

export function unmount() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
}
