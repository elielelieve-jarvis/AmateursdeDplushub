// =========================================================
// SOLITAIRE KLONDIKE — SOLO & DUEL MÊME DONNE EN SIMULTANÉ
// Pioche 1 ou 3 • Chrono • Indice • Annuler • Finir auto • ℹ️ Règles
// =========================================================

const SUITS = [
  { id: "s", sym: "♠", color: "b", name: "Pique" },
  { id: "h", sym: "♥", color: "r", name: "Cœur" },
  { id: "d", sym: "♦", color: "r", name: "Carreau" },
  { id: "c", sym: "♣", color: "b", name: "Trèfle" }
];
const SUIT_BY_ID = Object.fromEntries(SUITS.map((s) => [s.id, s]));
const RANK_LABELS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "V", "D", "R"];

// PRNG déterministe (Mulberry32) pour garantir exactement la même donne chez tous les joueurs
function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function buildDeal(seed) {
  const rng = mulberry32(seed);
  const deck = [];
  for (const s of SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      deck.push({
        id: `${s.id}${rank}`,
        suit: s.id,
        color: s.color,
        rank,
        faceUp: false
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  const tableau = [[], [], [], [], [], [], []];
  let cursor = 0;
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      const card = { ...deck[cursor++], faceUp: row === col };
      tableau[col].push(card);
    }
  }
  const stock = deck.slice(cursor).map((c) => ({ ...c, faceUp: false }));
  return {
    stock,
    waste: [],
    foundations: [[], [], [], []], // 0:♠ 1:♥ 2:♦ 3:♣
    tableau,
    score: 0,
    moves: 0,
    recycles: 0
  };
}

function cloneBoard(b) {
  return {
    stock: b.stock.map((c) => ({ ...c })),
    waste: b.waste.map((c) => ({ ...c })),
    foundations: b.foundations.map((f) => f.map((c) => ({ ...c }))),
    tableau: b.tableau.map((col) => col.map((c) => ({ ...c }))),
    score: b.score,
    moves: b.moves,
    recycles: b.recycles
  };
}

function foundationTotal(b) {
  return b.foundations.reduce((sum, f) => sum + f.length, 0);
}

function suitIndex(suitId) {
  return SUITS.findIndex((s) => s.id === suitId);
}

function canGoToFoundation(card, fPile, fIdx) {
  if (!card) return false;
  if (card.suit !== SUITS[fIdx].id) return false;
  if (fPile.length === 0) return card.rank === 1;
  return card.rank === fPile[fPile.length - 1].rank + 1;
}

function canGoToTableau(card, destCol) {
  if (!card) return false;
  if (destCol.length === 0) return card.rank === 13;
  const top = destCol[destCol.length - 1];
  return top.faceUp && top.color !== card.color && card.rank === top.rank - 1;
}

function canAutoCompleteBoard(b) {
  if (!b) return false;
  if (foundationTotal(b) >= 52) return false;
  if (b.stock.length > 0 || b.waste.length > 0) return false;
  return b.tableau.every((col) => col.every((c) => c.faceUp));
}

function formatChrono(ms) {
  const s = Math.max(0, Math.floor((ms || 0) / 1000));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

function rankLabel(r) {
  return RANK_LABELS[r] || String(r);
}

// --- BRUITAGES WEB AUDIO ---
function createSolAudio() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };
  const beep = (f1, f2, dur, type = "triangle", vol = 0.14, delay = 0) => {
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
    draw: () => beep(320, 440, 0.045, "triangle", 0.09),
    move: () => beep(260, 340, 0.06, "triangle", 0.12),
    flip: () => beep(380, 520, 0.06, "sine", 0.11),
    found: (rank = 1) => beep(420 + rank * 38, 520 + rank * 44, 0.1, "sine", 0.14),
    recycle: () => beep(220, 180, 0.09, "triangle", 0.1),
    hint: () => beep(640, 820, 0.1, "sine", 0.1),
    err: () => beep(170, 130, 0.09, "sawtooth", 0.1),
    win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => beep(f, f, 0.22, "triangle", 0.16, i * 0.085))
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createSolAudio();

  let latestState = null;
  let allRecords = {};
  let currentMatchId = null;
  let publishedMatchId = null;

  // Config Lobby Hôte
  let cfgDraw = 1;    // 1 | 3
  let cfgTimeSec = 0; // 0 | 180 | 300 | 600

  // État local du plateau joueur
  let board = null;
  let undoStack = [];
  let selected = null; // { zone: "waste"|"found"|"tab", col?: number, index?: number }
  let hintState = null; // { from: {...}, to: {...} | "stock" }
  let localStatus = "playing"; // "playing" | "won" | "gave_up" | "timeout"
  let localFinishMs = 0;
  let lastClickKey = "";
  let lastClickAt = 0;
  let autoCompleteTimer = null;
  let clockInterval = null;
  let finishCheckTimer = null;
  let lastBoardMatchId = null;

  function storageKey(matchId) {
    return `dplus_sol_${matchId}_${ctx.myId}`;
  }

  function saveLocalBoard() {
    if (!currentMatchId || !board) return;
    try {
      sessionStorage.setItem(storageKey(currentMatchId), JSON.stringify({
        board,
        localStatus,
        localFinishMs
      }));
    } catch {}
  }

  function loadLocalBoard(matchId) {
    try {
      const raw = sessionStorage.getItem(storageKey(matchId));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.board && Array.isArray(parsed.board.tableau)) return parsed;
    } catch {}
    return null;
  }

  function clearLocalBoard(matchId) {
    try { sessionStorage.removeItem(storageKey(matchId)); } catch {}
  }

  function avatarMiniHTML(p, size = 22) {
    if (!p) return "";
    const src = ctx.safeAvatar ? ctx.safeAvatar(p.avatar) : "";
    const col = p.color || "#22c55e";
    if (!src) {
      return `<span style="width:${size}px;height:${size}px;border-radius:50%;border:1.5px solid ${col};background:${col}33;display:inline-flex;align-items:center;justify-content:center;font-size:0.62rem;font-weight:900;flex-shrink:0;">${ctx.esc((p.name || "?").slice(0, 2).toUpperCase())}</span>`;
    }
    return `<img src="${src}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;border:1.5px solid ${col};object-fit:cover;background:#090b14;flex-shrink:0;" />`;
  }

  container.innerHTML = `
    <style>
      #sol-root { display: flex; flex-direction: column; gap: 12px; width: 100%; }
      .sol-card { display: flex; flex-direction: column; gap: 13px; }
      .sol-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
      .sol-topbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }

      .sol-info-btn {
        width: 34px; height: 34px; border-radius: 50%; padding: 0;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 1rem; font-family: Georgia, serif;
        background: rgba(56, 189, 248, 0.16); border: 2px solid #38bdf8; color: #ffffff;
        cursor: pointer; transition: 0.14s;
      }
      .sol-info-btn:hover { background: #38bdf8; color: #090b14; transform: scale(1.06); }

      .sol-opt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
      .sol-opt-card {
        background: rgba(8, 11, 22, 0.92); border: 1px solid rgba(255,255,255,0.12);
        border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 8px;
      }
      .sol-chip {
        padding: 6px 11px; border-radius: 9px; font-size: 0.8rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .sol-chip.active { border-color: #22c55e; background: rgba(34, 197, 94, 0.22); color: #ffffff; }

      /* BARRE LIVE DES JOUEURS (MISE À JOUR SANS REDESSINER LE PLATEAU !) */
      .sol-live-bar {
        display: flex; flex-wrap: wrap; gap: 7px; align-items: center;
        padding: 8px 11px; border-radius: 12px;
        background: rgba(8, 12, 24, 0.92); border: 1px solid rgba(34, 197, 94, 0.32);
      }
      .sol-live-chip {
        display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 99px;
        background: rgba(255,255,255,0.05); border: 1.5px solid rgba(255,255,255,0.14);
        font-size: 0.78rem; font-weight: 800; color: #e2e8f0;
      }
      .sol-live-chip.me { border-color: #00d4ff; background: rgba(0, 212, 255, 0.14); }
      .sol-live-chip.won { border-color: #facc15; background: rgba(250, 204, 21, 0.2); color: #fef08a; }
      .sol-live-chip.out { opacity: 0.62; }

      /* OUTILS & MÉTRIQUES DE JEU */
      .sol-hud {
        display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
      }
      .sol-stat {
        padding: 5px 10px; border-radius: 9px; font-size: 0.82rem; font-weight: 900;
        background: rgba(10, 14, 26, 0.94); border: 1px solid rgba(255,255,255,0.15);
        font-family: ui-monospace, monospace; color: #f8fafc;
      }

      /* TAPIS VERT DE SOLITAIRE */
      .sol-felt {
        background: radial-gradient(circle at 50% 20%, #14532d 0%, #0b3320 65%, #072216 100%);
        border: 3px solid rgba(255, 183, 3, 0.45);
        border-radius: 16px;
        padding: 14px 12px 18px;
        box-shadow: inset 0 0 40px rgba(0,0,0,0.45), 0 12px 32px rgba(0,0,0,0.5);
        user-select: none; -webkit-user-select: none;
        --cw: clamp(42px, 11.4vw, 86px);
        --ch: calc(var(--cw) * 1.42);
      }
      @media (max-width: 560px) {
        .sol-felt { padding: 10px 6px 14px; --cw: clamp(39px, 12.6vw, 60px); }
      }

      .sol-top-row {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: clamp(4px, 0.9vw, 10px);
        margin-bottom: clamp(12px, 2vw, 20px);
        align-items: start;
      }
      .sol-tab-row {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: clamp(4px, 0.9vw, 10px);
        align-items: start;
      }
      .sol-col {
        position: relative;
        width: 100%;
        min-height: var(--ch);
      }

      .sol-slot {
        position: relative;
        width: 100%;
        aspect-ratio: 1 / 1.42;
        border-radius: 8px;
        background: rgba(0, 0, 0, 0.28);
        border: 2px dashed rgba(255, 255, 255, 0.24);
        display: flex; align-items: center; justify-content: center;
        color: rgba(255, 255, 255, 0.34);
        font-size: clamp(1.1rem, 2.8vw, 1.9rem);
        font-weight: 900;
        cursor: pointer;
        transition: border-color 0.12s, box-shadow 0.12s;
      }
      .sol-slot.stock-slot { background: rgba(0, 0, 0, 0.32); }
      .sol-slot.stock-slot:hover { border-color: #00d4ff; }
      .sol-slot.valid-dest {
        border-style: solid; border-color: #4ade80;
        background: rgba(34, 197, 94, 0.24);
        box-shadow: 0 0 16px rgba(74, 222, 128, 0.65);
      }
      .sol-slot.hint-hl {
        border-style: solid; border-color: #facc15;
        box-shadow: 0 0 18px rgba(250, 204, 21, 0.9);
      }

      /* CARTES JOUABLES */
      .sol-playing-card {
        position: absolute;
        left: 0;
        width: 100%;
        aspect-ratio: 1 / 1.42;
        border-radius: 8px;
        box-sizing: border-box;
        background: linear-gradient(160deg, #ffffff 0%, #f1f5f9 100%);
        border: 1.5px solid #94a3b8;
        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.42);
        cursor: pointer;
        transition: box-shadow 0.1s, transform 0.1s;
        overflow: hidden;
      }
      .sol-playing-card.red   { color: #dc2626; }
      .sol-playing-card.black { color: #0f172a; }
      .sol-playing-card.back {
        background:
          repeating-linear-gradient(45deg, #1e3a8a 0px, #1e3a8a 6px, #1d4ed8 6px, #1d4ed8 12px);
        border: 2px solid #93c5fd;
        cursor: default;
      }
      .sol-playing-card.back::after {
        content: ""; position: absolute; inset: 4px;
        border: 1px solid rgba(186, 230, 253, 0.45); border-radius: 4px;
      }
      .sol-playing-card.static-card { position: relative; }
      .sol-playing-card.selected {
        border: 2.5px solid #00d4ff;
        box-shadow: 0 0 0 2px rgba(0, 212, 255, 0.45), 0 0 18px rgba(0, 212, 255, 0.85);
        z-index: 40;
        transform: translateY(-2px);
      }
      .sol-playing-card.valid-dest {
        border: 2.5px solid #4ade80;
        box-shadow: 0 0 16px rgba(74, 222, 128, 0.82);
      }
      .sol-playing-card.hint-hl {
        border: 2.5px solid #facc15;
        box-shadow: 0 0 20px rgba(250, 204, 21, 0.95);
        animation: solPulse 0.65s infinite alternate;
      }
      @keyframes solPulse { from { transform: scale(1); } to { transform: scale(1.04); } }

      .sol-corner {
        position: absolute; top: 3px; left: 4px; right: 4px;
        display: flex; justify-content: space-between; align-items: center;
        font-weight: 900; line-height: 1;
        font-size: clamp(0.68rem, 1.55vw, 1.05rem);
      }
      .sol-center-sym {
        position: absolute; left: 50%; top: 56%; transform: translate(-50%, -50%);
        font-size: clamp(1.15rem, 3.2vw, 2.3rem);
        line-height: 1; opacity: 0.92;
      }
      .sol-center-face {
        position: absolute; left: 50%; top: 58%; transform: translate(-50%, -50%);
        font-size: clamp(0.95rem, 2.5vw, 1.75rem);
        font-weight: 900; line-height: 1;
      }

      /* DÉFAUSSE (WASTE) AVEC EVENTAIL 1 OU 3 CARTES */
      .sol-waste-zone {
        position: relative; width: 100%; aspect-ratio: 1 / 1.42;
      }
      .sol-waste-fan {
        position: absolute; top: 0; width: 100%; height: 100%;
      }
      .sol-stock-badge {
        position: absolute; bottom: -6px; right: -4px; z-index: 6;
        background: #0f172a; color: #facc15; border: 1.5px solid #facc15;
        font-size: 0.64rem; font-weight: 900; padding: 1px 5px; border-radius: 99px;
      }

      .sol-banner {
        padding: 11px 14px; border-radius: 12px; text-align: center; font-weight: 800; font-size: 0.88rem;
        background: rgba(250, 204, 21, 0.14); border: 1.5px solid #facc15; color: #fef08a;
        display: flex; justify-content: center; align-items: center; gap: 10px; flex-wrap: wrap;
      }

      /* PODIUM & HALL OF FAME */
      .sol-res-row {
        display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;
        padding: 10px 14px; border-radius: 12px;
        background: rgba(8, 12, 24, 0.92); border: 1.5px solid rgba(255,255,255,0.12);
      }
      .sol-res-row.top1 { border-color: #ffb703; background: rgba(255, 183, 3, 0.13); }
      .sol-hof {
        background: rgba(8, 11, 22, 0.88); border: 1px solid rgba(34, 197, 94, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px;
      }
      .sol-hof-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 0.84rem; padding: 5px 9px; border-radius: 8px; background: rgba(255,255,255,0.04);
      }

      /* MODALE ℹ️ RÈGLES */
      .sol-modal-bg {
        position: fixed; inset: 0; z-index: 980;
        background: rgba(4, 7, 16, 0.84); backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .sol-modal-bg.hidden { display: none; }
      .sol-modal-box {
        width: 100%; max-width: 650px; max-height: 88vh; overflow-y: auto;
        display: flex; flex-direction: column; gap: 11px;
      }
      .sol-rule-item {
        padding: 10px 12px; border-radius: 10px; background: rgba(255,255,255,0.04);
        border-left: 3px solid var(--rc, #22c55e); font-size: 0.84rem; color: #e2e8f0; line-height: 1.42;
      }
      .sol-rule-item strong { display: block; color: var(--rc, #22c55e); margin-bottom: 3px; font-size: 0.9rem; }
    </style>

    <div id="sol-root"></div>

    <div id="sol-rules-modal" class="sol-modal-bg hidden">
      <div class="card sol-modal-box">
        <div class="sol-topbar">
          <h3 style="margin:0;color:#22c55e;">ℹ️ Règles exactes — Solitaire (Klondike)</h3>
          <button type="button" id="sol-rules-close" class="btn-ghost btn-mini">✕ Fermer</button>
        </div>

        <div class="sol-rule-item" style="--rc:#22c55e;">
          <strong>🎯 1. But du jeu</strong>
          Trier les 52 cartes dans les <strong>4 Fondations</strong> en haut à droite (<strong>♠ Pique, ♥ Cœur, ♦ Carreau, ♣ Trèfle</strong>), dans l'ordre croissant de l'<strong>As (A)</strong> jusqu'au <strong>Roi (R)</strong>. (Notation française : <strong>V</strong> = Valet, <strong>D</strong> = Dame, <strong>R</strong> = Roi.)
        </div>

        <div class="sol-rule-item" style="--rc:#38bdf8;">
          <strong>🃏 2. Colonnes du Tableau (7 colonnes)</strong>
          • Tu peux empiler une carte (ou un paquet de cartes déjà retournées) sur une autre colonne si elle est de <strong>couleur opposée</strong> (rouge sur noir ou noir sur rouge) et de <strong>rang juste inférieur</strong> (ex. 8♠ sur 9♥).<br/>
          • Une <strong>colonne vide</strong> ne peut accueillir qu'un <strong>Roi (R)</strong> (seul ou avec sa suite).<br/>
          • Dès qu'une carte face cachée est libérée, elle se retourne automatiquement.
        </div>

        <div class="sol-rule-item" style="--rc:#facc15;">
          <strong>🔄 3. La Pioche (1 carte ou 3 cartes)</strong>
          • <strong>Mode Pioche 1 :</strong> chaque clic retourne 1 carte jouable.<br/>
          • <strong>Mode Pioche 3 :</strong> chaque clic retourne 3 cartes en éventail — seule la carte tout à droite est jouable.<br/>
          • Quand la pioche est vide, clique dessus pour recycler la défausse dans l'ordre.
        </div>

        <div class="sol-rule-item" style="--rc:#c084fc;">
          <strong>📱 4. Commandes rapides (PC & Téléphone)</strong>
          • <strong>1 clic</strong> sur une carte → sélectionne la carte (les destinations légales s'illuminent en vert).<br/>
          • <strong>2ᵉ clic sur la même carte</strong> (ou double-clic) → l'envoie automatiquement sur la meilleure case (Fondation prioritaire, sinon Tableau).<br/>
          • Tu peux aussi utiliser <strong>💡 Indice</strong>, <strong>↩ Annuler</strong> et <strong>✨ Finir auto</strong> dès que la pioche est vide et toutes les cartes retournées.
        </div>

        <div class="sol-rule-item" style="--rc:#fb923c;">
          <strong>⚔️ 5. Duel même donne & Calcul des points</strong>
          En multi, tous les joueurs reçoivent <strong>exactement le même mélange de 52 cartes</strong> !<br/>
          • Défausse → Tableau : <strong>+5 pts</strong> • Vers Fondation : <strong>+10 pts</strong> • Retourner une carte cachée : <strong>+5 pts</strong><br/>
          • Fondation → Tableau : <strong>−15 pts</strong> • Recycler la pioche : <strong>−15 pts</strong> (Pioche 1) / <strong>−20 pts</strong> (Pioche 3, 1ᵉʳ tour gratuit)<br/>
          • Victoire (52/52) : <strong>+200 pts</strong> + bonus rapidité jusqu'à <strong>+150 pts</strong> (min 0 pt).
        </div>
      </div>
    </div>
  `;

  const root = container.querySelector("#sol-root");
  const rulesModal = container.querySelector("#sol-rules-modal");

  container.querySelector("#sol-rules-close").addEventListener("click", () => rulesModal.classList.add("hidden"));
  rulesModal.addEventListener("click", (e) => { if (e.target === rulesModal) rulesModal.classList.add("hidden"); });

  function stopTimers() {
    if (autoCompleteTimer) { clearInterval(autoCompleteTimer); autoCompleteTimer = null; }
    if (clockInterval) { clearInterval(clockInterval); clockInterval = null; }
    if (finishCheckTimer) { clearTimeout(finishCheckTimer); finishCheckTimer = null; }
  }

  // --- SYNCHRO DE MA PROGRESSION VERS FIREBASE (TRÈS LÉGÈRE) ---
  function pushMyProgress() {
    if (!latestState || latestState.phase !== "playing" || !board) return;
    const fTot = foundationTotal(board);
    ctx.setData(`progress/${ctx.myId}`, {
      id: ctx.myId,
      name: ctx.myPseudo,
      color: ctx.myColor,
      avatar: ctx.myAvatar || "",
      score: Math.max(0, Math.round(board.score || 0)),
      foundation: fTot,
      moves: board.moves || 0,
      status: localStatus,
      finishMs: localFinishMs || 0,
      ts: serverNow()
    });
    saveLocalBoard();
  }

  function updateLiveBarOnly() {
    const bar = root.querySelector("#sol-live-bar");
    if (!bar || !latestState) return;
    const progList = Object.values(latestState.progress || {}).sort((a, b) => {
      if (a.status === "won" && b.status !== "won") return -1;
      if (b.status === "won" && a.status !== "won") return 1;
      if ((b.foundation || 0) !== (a.foundation || 0)) return (b.foundation || 0) - (a.foundation || 0);
      return (b.score || 0) - (a.score || 0);
    });
    bar.innerHTML = progList.length > 0
      ? progList.map((p) => {
          const isMe = p.id === ctx.myId;
          const isWon = p.status === "won";
          const isOut = p.status === "gave_up" || p.status === "timeout";
          const badge = isWon ? `🏆 ${formatChrono(p.finishMs)}` : (p.status === "gave_up" ? "🏳️" : (p.status === "timeout" ? "⏱️" : `${p.foundation || 0}/52`));
          return `
            <span class="sol-live-chip ${isMe ? "me" : ""} ${isWon ? "won" : ""} ${isOut ? "out" : ""}">
              ${avatarMiniHTML(p, 20)}
              <strong style="color:${p.color || "#fff"};">${ctx.esc(p.name)}</strong>
              <span style="color:#facc15;">${p.score || 0} pts</span>
              <small style="color:#94a3b8;">${badge}</small>
            </span>
          `;
        }).join("")
      : `<span style="font-size:0.78rem;color:#94a3b8;">Aucun joueur actif...</span>`;
  }

  function checkVictoryNow() {
    if (!board || localStatus !== "playing") return;
    if (foundationTotal(board) === 52) {
      stopAutoComplete();
      localStatus = "won";
      const elapsedMs = Math.max(1000, serverNow() - (latestState?.startedAt || serverNow()));
      localFinishMs = elapsedMs;
      const elapsedSec = elapsedMs / 1000;
      const speedBonus = Math.max(0, Math.min(150, Math.round(150 * Math.max(0, 1 - elapsedSec / 360))));
      board.score += 200 + speedBonus;
      selected = null;
      hintState = null;
      fx.win();
      pushMyProgress();
      renderBoardView();
    }
  }

  function stopAutoComplete() {
    if (autoCompleteTimer) { clearInterval(autoCompleteTimer); autoCompleteTimer = null; }
  }

  // --- ACTIONS DE JEU LOCALES ---
  function pushUndo() {
    if (!board) return;
    undoStack.push(cloneBoard(board));
    if (undoStack.length > 40) undoStack.shift();
  }

  function drawFromStock() {
    if (!board || localStatus !== "playing") return;
    stopAutoComplete();
    selected = null;
    hintState = null;
    pushUndo();

    if (board.stock.length === 0) {
      if (board.waste.length === 0) return;
      board.recycles += 1;
      board.stock = [...board.waste].reverse().map((c) => ({ ...c, faceUp: false }));
      board.waste = [];
      const drawMode = latestState?.drawMode || 1;
      const pen = drawMode === 1 ? 15 : (board.recycles > 1 ? 20 : 0);
      board.score = Math.max(0, board.score - pen);
      board.moves += 1;
      fx.recycle();
    } else {
      const count = Math.min(latestState?.drawMode || 1, board.stock.length);
      for (let i = 0; i < count; i++) {
        const card = board.stock.pop();
        card.faceUp = true;
        board.waste.push(card);
      }
      board.moves += 1;
      fx.draw();
    }
    pushMyProgress();
    renderBoardView();
  }

  function revealTopIfHidden(colIdx) {
    const col = board.tableau[colIdx];
    if (col.length > 0 && !col[col.length - 1].faceUp) {
      col[col.length - 1].faceUp = true;
      board.score += 5;
      fx.flip();
    }
  }

  function moveSelectionToFoundation(sel, fIdx) {
    if (!board || !sel || localStatus !== "playing") return false;
    let card = null;
    if (sel.zone === "waste") {
      if (board.waste.length === 0) return false;
      card = board.waste[board.waste.length - 1];
    } else if (sel.zone === "tab") {
      const col = board.tableau[sel.col];
      if (!col || sel.index !== col.length - 1) return false;
      card = col[sel.index];
    } else {
      return false;
    }

    if (!canGoToFoundation(card, board.foundations[fIdx], fIdx)) return false;
    pushUndo();

    if (sel.zone === "waste") board.waste.pop();
    else {
      board.tableau[sel.col].pop();
      revealTopIfHidden(sel.col);
    }
    board.foundations[fIdx].push({ ...card, faceUp: true });
    board.score += 10;
    board.moves += 1;
    selected = null;
    hintState = null;
    fx.found(card.rank);
    pushMyProgress();
    checkVictoryNow();
    renderBoardView();
    return true;
  }

  function moveSelectionToTableau(sel, destColIdx) {
    if (!board || !sel || localStatus !== "playing") return false;
    const destCol = board.tableau[destColIdx];
    if (!destCol) return false;
    if (sel.zone === "tab" && sel.col === destColIdx) return false;

    let movingCards = [];
    if (sel.zone === "waste") {
      if (board.waste.length === 0) return false;
      movingCards = [board.waste[board.waste.length - 1]];
    } else if (sel.zone === "found") {
      const fPile = board.foundations[sel.col];
      if (!fPile || fPile.length === 0) return false;
      movingCards = [fPile[fPile.length - 1]];
    } else if (sel.zone === "tab") {
      const src = board.tableau[sel.col];
      if (!src || sel.index < 0 || sel.index >= src.length || !src[sel.index].faceUp) return false;
      movingCards = src.slice(sel.index);
    }

    if (movingCards.length === 0 || !canGoToTableau(movingCards[0], destCol)) return false;
    pushUndo();

    if (sel.zone === "waste") {
      board.waste.pop();
      board.score += 5;
    } else if (sel.zone === "found") {
      board.foundations[sel.col].pop();
      board.score = Math.max(0, board.score - 15);
    } else {
      board.tableau[sel.col].splice(sel.index);
      revealTopIfHidden(sel.col);
    }

    movingCards.forEach((c) => destCol.push({ ...c, faceUp: true }));
    board.moves += 1;
    selected = null;
    hintState = null;
    fx.move();
    pushMyProgress();
    renderBoardView();
    return true;
  }

  function trySmartAutoMove(sel) {
    if (!board || !sel || localStatus !== "playing") return false;
    // 1. Si carte unique (waste ou sommet colonne) -> priorité absolue Fondation
    if (sel.zone === "waste" && board.waste.length > 0) {
      const c = board.waste[board.waste.length - 1];
      const fIdx = suitIndex(c.suit);
      if (canGoToFoundation(c, board.foundations[fIdx], fIdx)) {
        return moveSelectionToFoundation(sel, fIdx);
      }
      // Sinon meilleure colonne non-vide, puis vide (pour Roi)
      for (let dc = 0; dc < 7; dc++) {
        if (board.tableau[dc].length > 0 && canGoToTableau(c, board.tableau[dc])) {
          return moveSelectionToTableau(sel, dc);
        }
      }
      for (let dc = 0; dc < 7; dc++) {
        if (board.tableau[dc].length === 0 && canGoToTableau(c, board.tableau[dc])) {
          return moveSelectionToTableau(sel, dc);
        }
      }
      return false;
    }

    if (sel.zone === "tab") {
      const col = board.tableau[sel.col];
      if (!col || sel.index < 0 || sel.index >= col.length || !col[sel.index].faceUp) return false;
      const bottomCard = col[sel.index];
      if (sel.index === col.length - 1) {
        const fIdx = suitIndex(bottomCard.suit);
        if (canGoToFoundation(bottomCard, board.foundations[fIdx], fIdx)) {
          return moveSelectionToFoundation(sel, fIdx);
        }
      }
      // Tableau non-vide d'abord
      for (let dc = 0; dc < 7; dc++) {
        if (dc === sel.col) continue;
        if (board.tableau[dc].length > 0 && canGoToTableau(bottomCard, board.tableau[dc])) {
          return moveSelectionToTableau(sel, dc);
        }
      }
      // Colonne vide (évite de déplacer un Roi déjà seul en bas de sa colonne !)
      if (bottomCard.rank === 13 && sel.index > 0) {
        for (let dc = 0; dc < 7; dc++) {
          if (dc !== sel.col && board.tableau[dc].length === 0) {
            return moveSelectionToTableau(sel, dc);
          }
        }
      }
    }
    return false;
  }

  function computeHint() {
    if (!board || localStatus !== "playing") return null;
    // 1. Vers Fondation (tableau top puis waste)
    for (let c = 0; c < 7; c++) {
      const col = board.tableau[c];
      if (col.length === 0) continue;
      const top = col[col.length - 1];
      const fIdx = suitIndex(top.suit);
      if (canGoToFoundation(top, board.foundations[fIdx], fIdx)) {
        return { from: { zone: "tab", col: c, index: col.length - 1 }, to: { zone: "found", col: fIdx } };
      }
    }
    if (board.waste.length > 0) {
      const top = board.waste[board.waste.length - 1];
      const fIdx = suitIndex(top.suit);
      if (canGoToFoundation(top, board.foundations[fIdx], fIdx)) {
        return { from: { zone: "waste" }, to: { zone: "found", col: fIdx } };
      }
    }
    // 2. Déplacement tableau qui découvre une carte cachée (prioritaire)
    for (let c = 0; c < 7; c++) {
      const col = board.tableau[c];
      const firstUp = col.findIndex((card) => card.faceUp);
      if (firstUp < 0) continue;
      const card = col[firstUp];
      if (firstUp === 0 && card.rank === 13) continue; // inutile de bouger un Roi en bas de colonne
      for (let dc = 0; dc < 7; dc++) {
        if (dc === c) continue;
        if (firstUp === 0 && board.tableau[dc].length === 0) continue;
        if (canGoToTableau(card, board.tableau[dc])) {
          return { from: { zone: "tab", col: c, index: firstUp }, to: { zone: "tab", col: dc } };
        }
      }
    }
    // 3. Défausse -> Tableau
    if (board.waste.length > 0) {
      const top = board.waste[board.waste.length - 1];
      for (let dc = 0; dc < 7; dc++) {
        if (canGoToTableau(top, board.tableau[dc])) {
          return { from: { zone: "waste" }, to: { zone: "tab", col: dc } };
        }
      }
    }
    // 4. Pioche
    if (board.stock.length > 0 || board.waste.length > 0) {
      return { from: "stock", to: null };
    }
    return null;
  }

  function startAutoComplete() {
    if (!board || autoCompleteTimer || !canAutoCompleteBoard(board)) return;
    autoCompleteTimer = setInterval(() => {
      if (!board || localStatus !== "playing") { stopAutoComplete(); return; }
      for (let c = 0; c < 7; c++) {
        const col = board.tableau[c];
        if (col.length === 0) continue;
        const top = col[col.length - 1];
        const fIdx = suitIndex(top.suit);
        if (canGoToFoundation(top, board.foundations[fIdx], fIdx)) {
          moveSelectionToFoundation({ zone: "tab", col: c, index: col.length - 1 }, fIdx);
          return;
        }
      }
      stopAutoComplete();
    }, 80);
  }

  // --- DÉMARRAGE / REJOINDRE UNE PARTIE ---
  async function startNewMatch() {
    if (!ctx.isHost()) return;
    const online = Object.values(ctx.getPlayers());
    if (online.length < 1) return;

    const now = serverNow();
    const seed = Math.floor(Math.random() * 2147483000) + 1;
    const roster = {};
    const progress = {};
    online.forEach((p) => {
      roster[p.id] = { id: p.id, name: p.name, color: p.color, avatar: p.avatar || "" };
      progress[p.id] = {
        id: p.id, name: p.name, color: p.color, avatar: p.avatar || "",
        score: 0, foundation: 0, moves: 0, status: "playing", finishMs: 0, ts: now
      };
    });

    publishedMatchId = null;
    await ctx.setData("", {
      matchId: now,
      phase: "playing",
      seed,
      drawMode: cfgDraw,
      timeSec: cfgTimeSec,
      startedAt: now,
      endsAt: cfgTimeSec > 0 ? (now + cfgTimeSec * 1000) : 0,
      roster,
      progress
    });
  }

  function joinOngoingDeal() {
    if (!latestState || latestState.phase !== "playing") return;
    board = buildDeal(latestState.seed || 1);
    undoStack = [];
    selected = null;
    hintState = null;
    localStatus = "playing";
    localFinishMs = 0;
    lastBoardMatchId = latestState.matchId;
    pushMyProgress();
    renderBoardView();
  }

  function publishFinalScores(st) {
    if (!ctx.isHost() || !st?.matchId || publishedMatchId === st.matchId) return;
    publishedMatchId = st.matchId;

    const progList = Object.values(st.progress || {}).sort((a, b) => {
      if (a.status === "won" && b.status !== "won") return -1;
      if (b.status === "won" && a.status !== "won") return 1;
      if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
      return (b.foundation || 0) - (a.foundation || 0);
    });
    if (progList.length === 0) return;

    const top = progList[0];
    const isDuel = progList.length > 1;
    const awardWin = (p) => isDuel ? (p.id === top.id && (p.score > 0 || p.status === "won")) : (p.status === "won");

    // 1. Hall of Fame local
    if (ctx.saveRecord && top.score > 0) {
      const key = top.name.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 22) || top.id;
      const prev = allRecords[key];
      if (!prev || top.score > (prev.score || 0)) {
        ctx.saveRecord("solitaire", key, {
          name: top.name,
          color: top.color,
          score: top.score,
          foundation: top.foundation || 0,
          drawMode: st.drawMode || 1,
          scoreLabel: `${top.score} pts (${top.foundation || 0}/52)`,
          sortValue: top.score,
          ts: serverNow()
        });
      }
    }

    // 2. Passerelle vers le Grand Tableau du Hub (scores.js)
    ctx.publishScore?.(st.matchId, progList.map((p) => ({
      name: p.name,
      color: p.color,
      pts: p.score || 0,
      best: p.score || 0,
      wins: awardWin(p) ? 1 : 0,
      games: 1
    })), {
      title: `🃏 ${top.name}${top.status === "won" ? " 🏆" : ""}`,
      scoreLabel: `${top.score || 0} pts (${top.foundation || 0}/52)`,
      detail: `Pioche ${st.drawMode || 1} • ` + progList.slice(0, 4).map((p) => `${p.name}: ${p.score || 0} pts`).join(" / "),
      sortValue: top.score || 0
    });
  }

  // --- CONSTRUCTION HTML D'UNE CARTE ---
  function cardHTML(card, { extraCls = "", attrs = "", topPx = null, leftStyle = "" } = {}) {
    if (!card.faceUp) {
      const posStyle = topPx !== null ? `top:${topPx}px;` : leftStyle;
      return `<div class="sol-playing-card back ${extraCls}" style="${posStyle}"></div>`;
    }
    const sm = SUIT_BY_ID[card.suit];
    const colCls = card.color === "r" ? "red" : "black";
    const rl = rankLabel(card.rank);
    const isFace = card.rank >= 11;
    const faceGlyph = card.rank === 11 ? "🥷" : (card.rank === 12 ? "👸" : (card.rank === 13 ? "🤴" : ""));
    const posStyle = topPx !== null ? `top:${topPx}px;` : leftStyle;

    return `
      <div class="sol-playing-card ${colCls} ${extraCls}" style="${posStyle}" ${attrs}>
        <div class="sol-corner">
          <span>${rl}</span>
          <span>${sm.sym}</span>
        </div>
        ${isFace
          ? `<div class="sol-center-face">${faceGlyph}<div style="font-size:0.65em;text-align:center;">${sm.sym}</div></div>`
          : `<div class="sol-center-sym">${sm.sym}</div>`}
      </div>
    `;
  }

  function isSelectedMatch(zone, col, index) {
    if (!selected || selected.zone !== zone) return false;
    if (zone === "waste") return true;
    if (zone === "found") return selected.col === col;
    return selected.col === col && index >= selected.index;
  }

  function isHintFrom(zone, col, index) {
    if (!hintState || !hintState.from || hintState.from === "stock") return false;
    const f = hintState.from;
    if (f.zone !== zone) return false;
    if (zone === "waste") return true;
    return f.col === col && index >= f.index;
  }

  function isHintTo(zone, col) {
    if (!hintState || !hintState.to) return false;
    return hintState.to.zone === zone && hintState.to.col === col;
  }

  function getSelectedLeadCard() {
    if (!selected || !board) return null;
    if (selected.zone === "waste") return board.waste[board.waste.length - 1] || null;
    if (selected.zone === "found") return board.foundations[selected.col]?.[board.foundations[selected.col].length - 1] || null;
    if (selected.zone === "tab") return board.tableau[selected.col]?.[selected.index] || null;
    return null;
  }

  function canSelectedGoSingleToFound() {
    if (!selected || !board) return false;
    if (selected.zone === "waste") return board.waste.length > 0;
    if (selected.zone === "tab") {
      const col = board.tableau[selected.col];
      return Boolean(col && selected.index === col.length - 1);
    }
    return false;
  }

  // --- RENDU DU PLATEAU ACTIF ---
  function renderBoardView() {
    const st = latestState;
    if (!st || st.phase !== "playing") return;
    const isHost = ctx.isHost();
    const amParticipant = Boolean(st.progress?.[ctx.myId]);

    if (!amParticipant || !board) {
      root.innerHTML = `
        <div class="card sol-card" style="text-align:center;">
          <div class="sol-topbar">
            <strong style="color:#22c55e;">🃏 Solitaire — Donne en cours</strong>
            <button type="button" id="sol-btn-rules" class="sol-info-btn" title="Règles exactes">i</button>
          </div>
          <div id="sol-live-bar" class="sol-live-bar"></div>
          <p class="subtitle">Une partie est en cours sur la même donne (Pioche ${st.drawMode || 1}). Tu peux rejoindre instantanément !</p>
          <div class="sol-row" style="justify-content:center;">
            <button type="button" id="sol-join-mid" class="btn-primary">🎮 REJOINDRE CETTE DONNE</button>
            ${isHost ? `<button type="button" id="sol-force-end" class="btn-ghost">🏁 Clôturer la manche</button>` : ""}
          </div>
        </div>
      `;
      updateLiveBarOnly();
      root.querySelector("#sol-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
      root.querySelector("#sol-join-mid")?.addEventListener("click", joinOngoingDeal);
      root.querySelector("#sol-force-end")?.addEventListener("click", () => ctx.updateData("", { phase: "ended" }));
      return;
    }

    const isMobile = window.innerWidth <= 560;
    const downGap = isMobile ? 10 : 14;
    const upGap = isMobile ? 21 : 27;

    const leadCard = getSelectedLeadCard();
    const canFound = canSelectedGoSingleToFound();
    const showAutoBtn = localStatus === "playing" && canAutoCompleteBoard(board);
    const fTot = foundationTotal(board);
    const elapsedDisp = localStatus === "won"
      ? formatChrono(localFinishMs)
      : (st.timeSec > 0 ? formatChrono(Math.max(0, (st.endsAt || 0) - serverNow())) : formatChrono(serverNow() - (st.startedAt || serverNow())));

    // 1. Rangée supérieure : Pioche | Défausse | Vide | 4 Fondations
    const stockEmpty = board.stock.length === 0;
    const stockHint = hintState?.from === "stock" ? "hint-hl" : "";
    const stockHtml = `
      <div class="sol-slot stock-slot ${stockHint}" id="sol-stock">
        ${stockEmpty
          ? (board.waste.length > 0 ? "↺" : "")
          : `<div class="sol-playing-card back static-card" style="cursor:pointer;"></div><span class="sol-stock-badge">${board.stock.length}</span>`}
      </div>
    `;

    // Défausse (1 ou 3 cartes visibles en éventail)
    const drawMode = st.drawMode || 1;
    const wStart = drawMode === 3 ? Math.max(0, board.waste.length - 3) : Math.max(0, board.waste.length - 1);
    const visWaste = board.waste.slice(wStart);
    let wasteHtml = `<div class="sol-waste-zone">`;
    if (visWaste.length === 0) {
      wasteHtml += `<div class="sol-slot" style="cursor:default;"></div>`;
    } else {
      visWaste.forEach((card, i) => {
        const isTop = i === visWaste.length - 1;
        const offsetPct = drawMode === 3 ? i * 24 : 0;
        const selCls = isTop && isSelectedMatch("waste") ? "selected" : "";
        const hCls = isTop && isHintFrom("waste") ? "hint-hl" : "";
        const attrs = isTop && localStatus === "playing" ? `data-zone="waste"` : "";
        wasteHtml += cardHTML(card, {
          extraCls: `${selCls} ${hCls}`,
          attrs,
          leftStyle: `left:${offsetPct}%;z-index:${i + 1};${!isTop ? "cursor:default;filter:brightness(0.9);" : ""}`
        });
      });
    }
    wasteHtml += `</div>`;

    // 4 Fondations (♠ ♥ ♦ ♣)
    const foundHtml = board.foundations.map((fPile, fIdx) => {
      const sm = SUITS[fIdx];
      const validDest = localStatus === "playing" && canFound && canGoToFoundation(leadCard, fPile, fIdx);
      const hTo = isHintTo("found", fIdx);
      const topCard = fPile.length > 0 ? fPile[fPile.length - 1] : null;
      const isSel = isSelectedMatch("found", fIdx);
      return `
        <div class="sol-slot ${validDest ? "valid-dest" : ""} ${hTo ? "hint-hl" : ""}" data-found-slot="${fIdx}" style="color:${sm.color === "r" ? "rgba(248,113,113,0.45)" : "rgba(226,232,240,0.4)"};">
          ${topCard
            ? cardHTML(topCard, {
                extraCls: `static-card ${isSel ? "selected" : ""} ${validDest ? "valid-dest" : ""} ${hTo ? "hint-hl" : ""}`,
                attrs: `data-zone="found" data-col="${fIdx}"`
              })
            : sm.sym}
        </div>
      `;
    }).join("");

    // 2. Les 7 colonnes du Tableau
    let maxColBottom = 150;
    const tabHtml = board.tableau.map((col, cIdx) => {
      const validEmpty = localStatus === "playing" && col.length === 0 && leadCard && canGoToTableau(leadCard, col);
      const hToEmpty = col.length === 0 && isHintTo("tab", cIdx);

      let y = 0;
      const cardsStr = col.map((card, rIdx) => {
        const isTop = rIdx === col.length - 1;
        const selCls = isSelectedMatch("tab", cIdx, rIdx) ? "selected" : "";
        const hFrom = isHintFrom("tab", cIdx, rIdx) ? "hint-hl" : "";
        const validDest = localStatus === "playing" && isTop && leadCard && selected?.col !== cIdx && canGoToTableau(leadCard, col) && !(selected?.zone === "tab" && selected.col === cIdx);
        const hTo = isTop && isHintTo("tab", cIdx);
        const attrs = card.faceUp && localStatus === "playing" ? `data-zone="tab" data-col="${cIdx}" data-idx="${rIdx}"` : "";

        const curTop = y;
        y += card.faceUp ? upGap : downGap;
        return cardHTML(card, {
          extraCls: `${selCls} ${validDest ? "valid-dest" : ""} ${hFrom || hTo ? "hint-hl" : ""}`,
          attrs,
          topPx: curTop
        });
      }).join("");

      if (col.length > 0) {
        maxColBottom = Math.max(maxColBottom, y + (isMobile ? 74 : 118));
      }

      return `
        <div class="sol-col" data-tab-col="${cIdx}" style="min-height:${Math.max(120, y + (isMobile ? 72 : 110))}px;">
          ${col.length === 0
            ? `<div class="sol-slot ${validEmpty ? "valid-dest" : ""} ${hToEmpty ? "hint-hl" : ""}" data-tab-empty="${cIdx}">R</div>`
            : cardsStr}
        </div>
      `;
    }).join("");

    const statusBanner = localStatus === "won"
      ? `<div class="sol-banner" style="border-color:#22c55e;background:rgba(34,197,94,0.18);color:#86efac;">🏆 BRAVO ! Tu as terminé le Solitaire en ${formatChrono(localFinishMs)} (${board.score} pts) ! ${Object.keys(st.progress || {}).length > 1 ? "En attente des autres..." : ""}</div>`
      : (localStatus === "gave_up"
          ? `<div class="sol-banner" style="border-color:#94a3b8;background:rgba(148,163,184,0.12);color:#cbd5e1;">🏳️ Abandonné (${board.score} pts • ${fTot}/52) — tu observes les autres finir.</div>`
          : (localStatus === "timeout"
              ? `<div class="sol-banner" style="border-color:#f97316;background:rgba(249,115,22,0.16);color:#fed7aa;">⏱️ Temps écoulé ! Score figé : ${board.score} pts (${fTot}/52).</div>`
              : ""));

    root.innerHTML = `
      <div class="card sol-card" style="gap:10px;">
        <div class="sol-topbar">
          <div class="sol-row">
            <span class="sol-stat" style="color:#facc15;">⭐ ${board.score} pts</span>
            <span class="sol-stat" style="color:#4ade80;">🃏 ${fTot}/52</span>
            <span class="sol-stat" id="sol-clk" style="color:${st.timeSec > 0 ? "#00d4ff" : "#cbd5e1"};">${st.timeSec > 0 ? "⏳" : "⏱️"} ${elapsedDisp}</span>
            <span class="sol-stat" style="color:#94a3b8;">Coups : ${board.moves}</span>
          </div>
          <div class="sol-row">
            ${localStatus === "playing" ? `
              <button type="button" id="sol-undo" class="btn-ghost btn-mini" ${undoStack.length === 0 ? "disabled" : ""}>↩ Annuler</button>
              <button type="button" id="sol-hint" class="btn-ghost btn-mini" style="border-color:#facc15;color:#fde047;">💡 Indice</button>
              ${showAutoBtn ? `<button type="button" id="sol-auto" class="btn-primary btn-mini" style="background:linear-gradient(135deg,#22c55e,#00d4ff);">✨ Finir auto</button>` : ""}
              <button type="button" id="sol-giveup" class="btn-ghost btn-mini" style="color:#fca5a5;border-color:rgba(239,68,68,0.4);">🏳️ Stop</button>
            ` : ""}
            <button type="button" id="sol-btn-rules" class="sol-info-btn" title="Règles exactes">i</button>
            ${isHost ? `<button type="button" id="sol-host-end" class="btn-ghost btn-mini" title="Afficher le podium final pour tout le monde">🏁 Finir manche</button>` : ""}
          </div>
        </div>

        <div id="sol-live-bar" class="sol-live-bar"></div>
        ${statusBanner}

        <div class="sol-felt">
          <div class="sol-top-row">
            ${stockHtml}
            ${wasteHtml}
            <div></div>
            ${foundHtml}
          </div>
          <div class="sol-tab-row" style="min-height:${maxColBottom}px;">
            ${tabHtml}
          </div>
        </div>
      </div>
    `;

    updateLiveBarOnly();

    // Événements barre d'outils
    root.querySelector("#sol-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
    root.querySelector("#sol-host-end")?.addEventListener("click", () => {
      stopAutoComplete();
      if (ctx.isHost()) ctx.updateData("", { phase: "ended" });
    });
    root.querySelector("#sol-undo")?.addEventListener("click", () => {
      if (undoStack.length === 0 || localStatus !== "playing") return;
      stopAutoComplete();
      board = undoStack.pop();
      selected = null;
      hintState = null;
      fx.recycle();
      pushMyProgress();
      renderBoardView();
    });
    root.querySelector("#sol-hint")?.addEventListener("click", () => {
      hintState = computeHint();
      fx.hint();
      renderBoardView();
    });
    root.querySelector("#sol-auto")?.addEventListener("click", startAutoComplete);
    root.querySelector("#sol-giveup")?.addEventListener("click", () => {
      if (!confirm("Arrêter cette donne et figer ton score actuel ?")) return;
      stopAutoComplete();
      localStatus = "gave_up";
      selected = null;
      hintState = null;
      pushMyProgress();
      renderBoardView();
    });

    if (localStatus !== "playing") return;

    // Clic Pioche
    root.querySelector("#sol-stock")?.addEventListener("click", drawFromStock);

    // Clic sur une Fondation (destination vide ou dessus de pile)
    root.querySelectorAll("[data-found-slot]").forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.target.closest("[data-zone='found']")) return;
        const fIdx = Number(el.dataset.foundSlot);
        if (selected && canSelectedGoSingleToFound()) {
          if (moveSelectionToFoundation(selected, fIdx)) return;
        }
        selected = null;
        renderBoardView();
      });
    });

    // Clic sur colonne vide du tableau
    root.querySelectorAll("[data-tab-empty]").forEach((el) => {
      el.addEventListener("click", () => {
        const cIdx = Number(el.dataset.tabEmpty);
        if (selected && moveSelectionToTableau(selected, cIdx)) return;
        selected = null;
        renderBoardView();
      });
    });

    // Clic sur n'importe quelle carte jouable (sélection / déplacement / double-clic auto)
    root.querySelectorAll("[data-zone]").forEach((cardEl) => {
      cardEl.addEventListener("click", (e) => {
        e.stopPropagation();
        const zone = cardEl.dataset.zone;
        const col = cardEl.dataset.col !== undefined ? Number(cardEl.dataset.col) : undefined;
        const idx = cardEl.dataset.idx !== undefined ? Number(cardEl.dataset.idx) : undefined;
        const clickedSel = zone === "waste" ? { zone: "waste" } : { zone, col, index: idx };
        const cKey = `${zone}_${col ?? ""}_${idx ?? ""}`;
        const now = performance.now();
        const isDbl = lastClickKey === cKey && (now - lastClickAt < 400);
        lastClickKey = cKey;
        lastClickAt = now;

        // 1. Re-clic ou double-clic sur la même carte -> auto-move intelligent !
        const sameSelected = selected && selected.zone === zone && selected.col === col && selected.index === idx;
        if (isDbl || sameSelected) {
          if (trySmartAutoMove(clickedSel)) return;
          selected = null;
          fx.err();
          renderBoardView();
          return;
        }

        // 2. Si une autre carte est déjà sélectionnée -> tente de la poser ici !
        if (selected) {
          if (zone === "tab") {
            const tabCol = board.tableau[col];
            if (tabCol && idx === tabCol.length - 1 && moveSelectionToTableau(selected, col)) return;
          } else if (zone === "found") {
            if (canSelectedGoSingleToFound() && moveSelectionToFoundation(selected, col)) return;
          }
        }

        // 3. Sinon on sélectionne simplement la carte cliquée
        selected = clickedSel;
        hintState = null;
        renderBoardView();
      });
    });
  }

  // --- RENDU GLOBAL (LOBBY / PARTIE / PODIUM) ---
  function renderScreen() {
    const st = latestState;
    const isHost = ctx.isHost();

    // 1. LOBBY
    if (!st || !st.phase || st.phase === "setup") {
      stopAutoComplete();
      board = null;
      undoStack = [];
      selected = null;
      hintState = null;
      lastBoardMatchId = null;

      const nbPlayers = Object.keys(ctx.getPlayers()).length;
      const hof = Object.values(allRecords || {}).filter((r) => r && r.score > 0).sort((a, b) => (b.score || 0) - (a.score || 0));

      root.innerHTML = `
        <div class="card sol-card">
          <div class="sol-topbar">
            <div>
              <strong style="color:#22c55e;font-size:1.1rem;">🃏 SOLITAIRE KLONDIKE — SOLO & DUEL MÊME DONNE</strong>
              <div style="font-size:0.78rem;color:#94a3b8;">Tout le monde reçoit exactement le même mélange de 52 cartes — le meilleur score / chrono rafle la mise !</div>
            </div>
            <button type="button" id="sol-btn-rules" class="sol-info-btn" title="Règles exactes">i</button>
          </div>

          ${isHost ? `
            <div class="sol-opt-grid">
              <div class="sol-opt-card">
                <strong style="font-size:0.85rem;color:#ffb703;">🔄 Mode de pioche</strong>
                <div class="sol-row">
                  <button type="button" class="sol-chip ${cfgDraw === 1 ? "active" : ""}" data-draw="1">🃏 Pioche 1 (Classique)</button>
                  <button type="button" class="sol-chip ${cfgDraw === 3 ? "active" : ""}" data-draw="3">🔥 Pioche 3 (Hardcore)</button>
                </div>
              </div>

              <div class="sol-opt-card">
                <strong style="font-size:0.85rem;color:#ffb703;">⏱️ Limite de temps</strong>
                <div class="sol-row">
                  ${[{ s: 0, l: "∞ Libre" }, { s: 180, l: "3 min" }, { s: 300, l: "5 min" }, { s: 600, l: "10 min" }].map((t) => `
                    <button type="button" class="sol-chip ${cfgTimeSec === t.s ? "active" : ""}" data-time="${t.s}">${t.l}</button>
                  `).join("")}
                </div>
              </div>
            </div>

            <button type="button" id="sol-start" class="btn-primary" style="background:linear-gradient(135deg,#16a34a,#0ea5e9);">
              🃏 DISTRIBUER LA DONNE (${nbPlayers} joueur${nbPlayers > 1 ? "s" : ""} • Pioche ${cfgDraw}${cfgTimeSec > 0 ? ` • ${cfgTimeSec / 60} min` : ""})
            </button>
          ` : `
            <div style="text-align:center;padding:22px 10px;">
              <div style="font-size:2.4rem;margin-bottom:6px;">🃏</div>
              <h3>En attente de l'hôte (👑)...</h3>
              <p class="subtitle">Prépare-toi, tous les joueurs recevront exactement la même donne !</p>
            </div>
          `}

          <div class="sol-hof">
            <strong style="color:#22c55e;font-size:0.9rem;">🏆 Meilleurs Scores Solitaire (All-Time)</strong>
            ${hof.length > 0 ? hof.slice(0, 8).map((r, i) => `
              <div class="sol-hof-row">
                <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`))} <strong style="color:${r.color || "#fff"};">${ctx.esc(r.name)}</strong> <small style="color:#94a3b8;">• Pioche ${r.drawMode || 1}</small></span>
                <strong style="color:#ffb703;">${ctx.esc(r.scoreLabel || `${r.score} pts`)}</strong>
              </div>
            `).join("") : `<div style="font-size:0.8rem;color:#94a3b8;">Aucun score enregistré — à toi d'inaugurer le tapis vert !</div>`}
          </div>
        </div>
      `;

      root.querySelector("#sol-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
      if (isHost) {
        root.querySelectorAll("[data-draw]").forEach((b) => b.addEventListener("click", () => { cfgDraw = Number(b.dataset.draw); renderScreen(); }));
        root.querySelectorAll("[data-time]").forEach((b) => b.addEventListener("click", () => { cfgTimeSec = Number(b.dataset.time); renderScreen(); }));
        root.querySelector("#sol-start")?.addEventListener("click", startNewMatch);
      }
      return;
    }

    // 2. PARTIE EN COURS
    if (st.phase === "playing") {
      if (lastBoardMatchId !== st.matchId) {
        lastBoardMatchId = st.matchId;
        const amRoster = Boolean(st.roster?.[ctx.myId] || st.progress?.[ctx.myId]);
        if (amRoster) {
          const restored = loadLocalBoard(st.matchId);
          if (restored) {
            board = restored.board;
            localStatus = restored.localStatus || "playing";
            localFinishMs = restored.localFinishMs || 0;
          } else {
            board = buildDeal(st.seed || 1);
            localStatus = "playing";
            localFinishMs = 0;
          }
          undoStack = [];
          selected = null;
          hintState = null;
          renderBoardView();
          pushMyProgress();
        } else {
          board = null;
          renderBoardView();
        }
      } else {
        // Ne redessine PAS le tapis quand un autre joueur joue — met à jour uniquement le bandeau live !
        updateLiveBarOnly();
      }
      return;
    }

    // 3. PODIUM FINAL
    if (st.phase === "ended") {
      stopAutoComplete();
      if (st.matchId) clearLocalBoard(st.matchId);
      publishFinalScores(st);

      const progList = Object.values(st.progress || {}).sort((a, b) => {
        if (a.status === "won" && b.status !== "won") return -1;
        if (b.status === "won" && a.status !== "won") return 1;
        if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
        return (b.foundation || 0) - (a.foundation || 0);
      });

      root.innerHTML = `
        <div class="card sol-card" style="text-align:center;">
          <div class="badge" style="margin:0 auto;">🃏 PIOC. ${st.drawMode || 1} • MÊME DONNE</div>
          <h2 style="margin:0;color:#ffb703;font-size:1.7rem;">🏆 Classement du Solitaire</h2>

          <div style="display:flex;flex-direction:column;gap:8px;text-align:left;">
            ${progList.map((p, i) => {
              const medal = i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`));
              const statusTxt = p.status === "won"
                ? `🏆 Terminé en ${formatChrono(p.finishMs)}`
                : (p.status === "gave_up" ? "🏳️ Abandon" : (p.status === "timeout" ? "⏱️ Temps écoulé" : `${p.foundation || 0}/52`));
              return `
                <div class="sol-res-row ${i === 0 ? "top1" : ""}">
                  <div class="sol-row">
                    <span style="font-size:1.15rem;font-weight:900;">${medal}</span>
                    ${avatarMiniHTML(p, 32)}
                    <div>
                      <div style="font-weight:900;color:${p.color || "#fff"};">${ctx.esc(p.name)}</div>
                      <small style="color:#94a3b8;">${statusTxt} • ${p.foundation || 0}/52 cartes • ${p.moves || 0} coups</small>
                    </div>
                  </div>
                  <strong style="font-size:1.2rem;color:#ffb703;font-family:ui-monospace,monospace;">${p.score || 0} pts</strong>
                </div>
              `;
            }).join("")}
          </div>

          ${isHost ? `
            <div class="sol-row" style="justify-content:center;margin-top:6px;">
              <button type="button" id="sol-replay" class="btn-primary">🔄 NOUVELLE DONNE</button>
              <button type="button" id="sol-setup" class="btn-ghost">⚙️ Changer mode / chrono</button>
            </div>
          ` : `<p class="hint">En attente de l'hôte (👑) pour distribuer une nouvelle donne...</p>`}
        </div>
      `;

      root.querySelector("#sol-replay")?.addEventListener("click", startNewMatch);
      root.querySelector("#sol-setup")?.addEventListener("click", () => ctx.setData("", { phase: "setup" }));
    }
  }

  // --- HORLOGE & VÉRIFICATION FIN DE PARTIE ---
  clockInterval = setInterval(() => {
    const st = latestState;
    if (!st || st.phase !== "playing") return;
    const now = serverNow();

    const clkEl = root.querySelector("#sol-clk");
    if (clkEl && board) {
      if (localStatus === "won") {
        clkEl.textContent = `🏆 ${formatChrono(localFinishMs)}`;
      } else if (st.timeSec > 0) {
        const rem = Math.max(0, (st.endsAt || 0) - now);
        clkEl.textContent = `⏳ ${formatChrono(rem)}`;
        clkEl.style.color = rem <= 30000 ? "#ef4444" : "#00d4ff";
        if (rem <= 0 && localStatus === "playing") {
          stopAutoComplete();
          localStatus = "timeout";
          selected = null;
          hintState = null;
          pushMyProgress();
          renderBoardView();
        }
      } else {
        clkEl.textContent = `⏱️ ${formatChrono(now - (st.startedAt || now))}`;
      }
    }

    // L'hôte ferme automatiquement quand le chrono expire (avec petite marge de synchro) ou quand tout le monde a fini
    if (ctx.isHost()) {
      const online = ctx.getPlayers();
      const progList = Object.values(st.progress || {}).filter((p) => online[p.id] || p.status !== "playing");
      const allDone = progList.length > 0 && progList.every((p) => p.status && p.status !== "playing");
      const timeExpired = st.timeSec > 0 && now >= (st.endsAt || 0) + 700;

      if ((allDone || timeExpired) && !finishCheckTimer) {
        finishCheckTimer = setTimeout(() => {
          finishCheckTimer = null;
          if (latestState?.phase === "playing") ctx.updateData("", { phase: "ended" });
        }, 450);
      }
    }
  }, 250);

  // --- ÉCOUTES FIREBASE ---
  if (ctx.listenRecords) {
    ctx.listenRecords("solitaire", (recs) => {
      allRecords = recs || {};
      if (!latestState || !latestState.phase || latestState.phase === "setup") renderScreen();
    });
  }

  const unsubPlayers = ctx.onPlayersChange?.(() => {
    if (!latestState || !latestState.phase || latestState.phase === "setup") renderScreen();
    else updateLiveBarOnly();
  });

  ctx.listenData("", (data) => {
    latestState = data;
    if (!data || !data.phase || data.phase === "setup") {
      currentMatchId = null;
      publishedMatchId = null;
    } else if (data.matchId !== currentMatchId) {
      currentMatchId = data.matchId;
    }
    renderScreen();
  });

  activeCleanup = () => {
    stopTimers();
    if (typeof unsubPlayers === "function") unsubPlayers();
  };

  renderScreen();
}

export function unmount() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
