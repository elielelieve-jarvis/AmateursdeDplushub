// =========================================================
// MODE TOURNOI — BRACKET 1V1 LIVE, VIE EN OR, SPECTATEUR & KILLCAM
// =========================================================

const TOURNAMENT_GAMES = [
  {
    id: "chess",
    title: "Échecs",
    icon: "♟️",
    accent: "#cbd5e1",
    desc: "Parties rapides 1v1 à la pendule (3 / 5 / 10 min). Nulle = Blitz Vie en Or 1 min !",
    defaultFormat: "oneshot",
    supportsTimed: false,
    hasChessClock: true,
    unit: "victoire"
  },
  {
    id: "smash",
    title: "Smash 2D",
    icon: "🥊",
    accent: "#ff006e",
    desc: "Duels 1v1 en arène pixel-art (Killcam vidéo ralenti capturée en direct !).",
    defaultFormat: "oneshot",
    supportsTimed: true,
    unit: "KO"
  },
  {
    id: "bowroyale",
    title: "Bow Royale 3D",
    icon: "🏹",
    accent: "#fb5607",
    desc: "Duel 1v1 à l'arc : One-Shot (1er kill / victoire) ou 5 min max de kills + Vie en Or.",
    defaultFormat: "timed",
    supportsTimed: true,
    unit: "kills"
  },
  {
    id: "geographie",
    title: "Géographie",
    icon: "🌍",
    accent: "#10b981",
    desc: "Duel de carte, drapeaux et capitales — le meilleur score avance dans l'arbre.",
    defaultFormat: "oneshot",
    supportsTimed: true,
    unit: "pts"
  },
  {
    id: "testqi",
    title: "Test de QI",
    icon: "🧠",
    accent: "#00d4ff",
    desc: "Duel de logique Mensa — le plus haut QI élimine son adversaire.",
    defaultFormat: "oneshot",
    supportsTimed: true,
    unit: "QI"
  },
  {
    id: "reflex",
    title: "Test Réflexe",
    icon: "⚡",
    accent: "#facc15",
    desc: "Duel de vitesse pure au flash néon — One-Shot ou rush chrono.",
    defaultFormat: "timed",
    supportsTimed: true,
    unit: "victoires"
  }
];

const GAME_META_MAP = Object.fromEntries(TOURNAMENT_GAMES.map((g) => [g.id, g]));
const CHESS_START_BOARD = "rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR";
const CHESS_UNICODE = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟"
};

const BOT_POOL = [
  { name: "Bot_Kilian", color: "#38bdf8" },
  { name: "Bot_Pikachu", color: "#facc15" },
  { name: "Bot_Mewtwo", color: "#c084fc" },
  { name: "Bot_Kasparov", color: "#94a3b8" },
  { name: "Bot_Zizou", color: "#22c55e" },
  { name: "Bot_Ronflex", color: "#14b8a6" },
  { name: "Bot_Bolt", color: "#fb5607" }
];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getRoundName(roundIdx, totalRounds) {
  const fromEnd = totalRounds - 1 - roundIdx;
  if (fromEnd === 0) return "🏆 GRANDE FINALE";
  if (fromEnd === 1) return "🔥 DEMI-FINALES";
  if (fromEnd === 2) return "⚔️ QUARTS DE FINALE";
  return "⚡ HUITIÈMES DE FINALE";
}

function formatMMSS(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

// --- BRUITAGES CINÉMATIQUES TOURNOI ---
function createTournoiAudio() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };
  const tone = (f1, f2, dur, type = "triangle", vol = 0.18, delay = 0) => {
    const a = ensure(); if (!a) return;
    const now = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, now);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g); g.connect(a.destination);
    o.start(now); o.stop(now + dur + 0.02);
  };
  return {
    intro() {
      [220, 277, 330, 440, 554].forEach((f, i) => tone(f, f * 1.03, 0.25, "sawtooth", 0.11, i * 0.09));
    },
    goldenFire() {
      tone(180, 740, 0.4, "sawtooth", 0.22, 0);
      tone(740, 220, 0.45, "sawtooth", 0.2, 0.4);
      tone(880, 880, 0.25, "square", 0.16, 0.85);
    },
    killcam() {
      tone(140, 520, 0.22, "triangle", 0.18, 0);
      tone(520, 392, 0.18, "square", 0.12, 0.22);
    },
    advance() {
      [440, 554, 659].forEach((f, i) => tone(f, f, 0.18, "triangle", 0.15, i * 0.08));
    },
    champion() {
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, f, i === 5 ? 0.55 : 0.2, "triangle", 0.2, i * 0.11));
    }
  };
}

// --- CONSTRUCTION DE L'ARBRE (2 À 16 JOUEURS, ZÉRO BYE VS BYE) ---
function generateBracket(participants) {
  const shuffled = shuffle(participants);
  const n = shuffled.length;
  let size = 2;
  while (size < n) size *= 2;
  const totalRounds = Math.round(Math.log2(size));

  const rounds = [];
  const matches = {};

  for (let r = 0; r < totalRounds; r++) {
    const count = size / Math.pow(2, r + 1);
    const ids = [];
    for (let m = 0; m < count; m++) {
      const id = `r${r}_m${m}`;
      ids.push(id);
      matches[id] = {
        id,
        round: r,
        index: m,
        p1: null,
        p2: null,
        s1: 0,
        s2: 0,
        status: "pending", // pending | bye | playing | done
        goldenLife: false,
        endsAt: 0,
        winnerId: null,
        nextMatchId: r + 1 < totalRounds ? `r${r + 1}_m${Math.floor(m / 2)}` : null,
        nextSlot: m % 2 === 0 ? "p1" : "p2",
        killcam: null
      };
    }
    rounds.push(ids);
  }

  const m0 = size / 2;
  for (let i = 0; i < m0; i++) {
    matches[`r0_m${i}`].p1 = shuffled[i].id;
  }

  // Répartit les adversaires restants de façon équilibrée haut/bas
  const rem = shuffled.slice(m0);
  const half = Math.max(1, Math.floor(m0 / 2));
  const order = [];
  for (let k = 0; k < half; k++) {
    order.push(k);
    if (k + half < m0) order.push(k + half);
  }
  rem.forEach((p, idx) => {
    matches[`r0_m${order[idx]}`].p2 = p.id;
  });

  // Résout les BYEs du tour 0 immédiatement
  rounds[0].forEach((mid) => {
    const mt = matches[mid];
    if (mt.p1 && !mt.p2) {
      mt.status = "bye";
      mt.winnerId = mt.p1;
      if (mt.nextMatchId) matches[mt.nextMatchId][mt.nextSlot] = mt.p1;
    }
  });

  return { size, totalRounds, rounds, matches };
}

function makeChessSeed(p1, p2, timeSec, now) {
  return {
    tables: {
      t1: {
        id: "t1",
        num: 1,
        status: "playing",
        timeSec,
        white: { id: p1.id, name: p1.name, color: p1.color, avatar: p1.avatar || "" },
        black: { id: p2.id, name: p2.name, color: p2.color, avatar: p2.avatar || "" },
        board: CHESS_START_BOARD,
        turn: "w",
        castling: "KQkq",
        ep: -1,
        lastFrom: -1,
        lastTo: -1,
        moveCount: 0,
        whiteMs: timeSec * 1000,
        blackMs: timeSec * 1000,
        turnStartedAt: now,
        drawOfferBy: null,
        winner: null,
        endReason: "",
        roundId: now
      }
    }
  };
}

function renderMiniChessBoardHTML(boardStr, lastFrom = -1, lastTo = -1) {
  const b = (boardStr && boardStr.length === 64) ? boardStr : CHESS_START_BOARD;
  let cells = "";
  for (let i = 0; i < 64; i++) {
    const r = Math.floor(i / 8), c = i % 8;
    const isLight = (r + c) % 2 === 0;
    const hl = (i === lastFrom || i === lastTo) ? "kc-ch-hl" : "";
    const ch = b[i];
    const glyph = CHESS_UNICODE[ch] || "";
    const isW = ch && ch === ch.toUpperCase() && ch !== ".";
    cells += `<div class="kc-ch-sq ${isLight ? "l" : "d"} ${hl}" style="color:${isW ? "#fff" : "#0f172a"};">${glyph}</div>`;
  }
  return `<div class="kc-chess-board">${cells}</div>`;
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createTournoiAudio();

  // Config Lobby Hôte
  let cfgGameId = "chess";
  let cfgFormat = "oneshot"; // "oneshot" | "timed"
  let cfgDurationSec = 300;  // 180 | 300 | 600
  let cfgChessSec = 300;     // 180 | 300 | 600
  let cfgBotFill = 0;        // 0 | 4 | 8

  let latestState = null;
  let currentTourneyId = null;
  let publishedChampionKey = null;

  // État vue locale
  let viewingMatchId = null;   // match monté actuellement (mon duel ou spectateur)
  let bracketDrawerOpen = false;
  let lastPhaseSeen = null;
  let lastRoundSeen = -1;
  let firedGoldenSound = new Set();

  // Gestion sous-cartouche isolée
  let mountedMatchId = null;
  let mountedGameId = null;
  let subCartridge = null;
  let subUnsubs = [];
  let subMatchDataUnsub = null;
  let subStageEl = null;

  // Enregistreur Killcam rolling buffer (capture les 8 dernières frames d'un canvas 2D actif)
  let kcFrames = [];
  let kcCaptureInterval = null;
  let kcPlaybackInterval = null;
  let kcRecapIdx = 0;
  let kcRecapCycleTimer = null;
  let confettiRaf = null;
  let botSimInterval = null;
  let clockInterval = null;
  let lastRenderedShellKey = null;

  function avatarHTML(p, size = 32, extraCls = "") {
    if (!p) return `<span class="tr-av-empty" style="width:${size}px;height:${size}px;">?</span>`;
    const src = ctx.safeAvatar ? ctx.safeAvatar(p.avatar) : "";
    const col = p.color || "#00d4ff";
    if (!src) {
      return `<span class="tr-av-fallback ${extraCls}" style="width:${size}px;height:${size}px;border-color:${col};background:${col}33;">${ctx.esc((p.name || "?").slice(0, 2).toUpperCase())}</span>`;
    }
    return `<img class="tr-av-img ${extraCls}" src="${src}" alt="" style="width:${size}px;height:${size}px;border-color:${col};" />`;
  }

  container.innerHTML = `
    <style>
      #tr-root { display: flex; flex-direction: column; gap: 14px; position: relative; }
      .tr-card { display: flex; flex-direction: column; gap: 14px; }
      .tr-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

      .tr-av-img, .tr-av-fallback, .tr-av-empty {
        border-radius: 50%; border: 2px solid #00d4ff; flex-shrink: 0;
        display: inline-flex; align-items: center; justify-content: center;
        object-fit: cover; background: #090b14; font-weight: 900; font-size: 0.72rem; color: #fff;
      }
      .tr-av-empty { border-style: dashed; border-color: rgba(255,255,255,0.22); color: #64748b; }

      /* LOBBY TOURNOI */
      .tr-hero {
        display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;
        padding: 16px 18px; border-radius: 15px;
        background: linear-gradient(135deg, rgba(255, 183, 3, 0.16), rgba(251, 86, 7, 0.12), rgba(0, 212, 255, 0.1));
        border: 1.5px solid rgba(255, 183, 3, 0.48);
      }
      .tr-cup-glow {
        font-size: 3rem; line-height: 1;
        filter: drop-shadow(0 0 18px rgba(255, 183, 3, 0.75));
        animation: trFloat 2.4s ease-in-out infinite;
      }
      @keyframes trFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }

      .tr-game-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; }
      .tr-game-btn {
        padding: 12px; border-radius: 12px; text-align: left; cursor: pointer;
        background: rgba(10, 14, 26, 0.94); border: 2px solid rgba(255,255,255,0.14);
        color: #f8fafc; transition: 0.13s;
      }
      .tr-game-btn:hover { border-color: var(--ga); transform: translateY(-2px); }
      .tr-game-btn.active {
        border-color: var(--ga);
        background: color-mix(in srgb, var(--ga) 20%, rgba(10, 14, 26, 0.96));
        box-shadow: 0 0 18px color-mix(in srgb, var(--ga) 32%, transparent);
      }
      .tr-game-btn strong { display: block; font-size: 0.96rem; margin-bottom: 3px; }
      .tr-game-btn small { color: #94a3b8; font-size: 0.75rem; line-height: 1.3; display: block; }

      .tr-opt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 10px; }
      .tr-opt-card {
        background: rgba(8, 11, 22, 0.92); border: 1px solid rgba(255,255,255,0.12);
        border-radius: 12px; padding: 12px; display: flex; flex-direction: column; gap: 8px;
      }
      .tr-chip {
        padding: 6px 11px; border-radius: 9px; font-size: 0.79rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .tr-chip.active {
        border-color: #ffb703; background: rgba(255, 183, 3, 0.22); color: #ffffff;
        box-shadow: 0 0 12px rgba(255, 183, 3, 0.25);
      }

      /* BANDEAU LIVE PERSISTANT (TOUJOURS VISIBLE PENDANT LE TOURNOI) */
      .tr-live-ribbon {
        display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;
        padding: 8px 12px; border-radius: 13px;
        background: rgba(8, 12, 24, 0.94); border: 1.5px solid rgba(255, 183, 3, 0.42);
      }
      .tr-ribbon-matches { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; flex: 1; }
      .tr-mini-pill {
        display: inline-flex; align-items: center; gap: 6px; padding: 4px 9px; border-radius: 99px;
        background: rgba(255,255,255,0.06); border: 1.5px solid rgba(255,255,255,0.14);
        font-size: 0.75rem; font-weight: 800; color: #e2e8f0; cursor: pointer; transition: 0.12s;
      }
      .tr-mini-pill:hover { border-color: #00d4ff; }
      .tr-mini-pill.mine { border-color: #00d4ff; background: rgba(0, 212, 255, 0.16); }
      .tr-mini-pill.done { border-color: rgba(34, 197, 94, 0.55); opacity: 0.85; }
      .tr-mini-pill.golden {
        border-color: #ef4444; background: rgba(239, 68, 68, 0.25); color: #fef08a;
        animation: trFirePulse 0.7s infinite alternate;
      }

      /* ARBRE DU BRACKET COMPLET */
      .tr-bracket-scroll {
        overflow-x: auto; padding: 12px 6px;
        background: radial-gradient(circle at top, rgba(255, 183, 3, 0.08), rgba(6, 9, 18, 0.94));
        border: 1.5px solid rgba(255, 255, 255, 0.14); border-radius: 16px;
      }
      .tr-bracket-cols {
        display: flex; gap: 22px; align-items: stretch; min-width: max-content; padding: 6px 10px;
      }
      .tr-b-col {
        display: flex; flex-direction: column; justify-content: space-around; gap: 14px; min-width: 235px;
      }
      .tr-b-col-title {
        text-align: center; font-size: 0.76rem; font-weight: 900; letter-spacing: 1px;
        color: #ffb703; padding: 4px 10px; border-radius: 99px;
        background: rgba(255, 183, 3, 0.12); border: 1px solid rgba(255, 183, 3, 0.35);
        margin-bottom: 6px;
      }
      .tr-match-card {
        background: rgba(12, 16, 30, 0.96); border: 1.5px solid rgba(255, 255, 255, 0.14);
        border-radius: 12px; padding: 8px; display: flex; flex-direction: column; gap: 5px;
        position: relative; transition: 0.14s;
      }
      .tr-match-card.active { border-color: #00d4ff; box-shadow: 0 0 18px rgba(0, 212, 255, 0.2); }
      .tr-match-card.golden {
        border-color: #ef4444;
        box-shadow: 0 0 24px rgba(239, 68, 68, 0.55), inset 0 0 18px rgba(251, 86, 7, 0.25);
        animation: trFirePulse 0.65s infinite alternate;
      }
      .tr-match-card.done { border-color: rgba(34, 197, 94, 0.5); }
      .tr-match-card.bye { opacity: 0.65; border-style: dashed; }

      .tr-slot {
        display: flex; align-items: center; justify-content: space-between; gap: 7px;
        padding: 5px 8px; border-radius: 8px; background: rgba(255,255,255,0.04);
      }
      .tr-slot.winner { background: rgba(34, 197, 94, 0.2); border: 1px solid rgba(34, 197, 94, 0.6); }
      .tr-slot.loser  { opacity: 0.42; text-decoration: line-through; }
      .tr-slot-left { display: flex; align-items: center; gap: 7px; min-width: 0; font-size: 0.82rem; font-weight: 800; }
      .tr-slot-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 122px; }
      .tr-slot-score {
        font-family: ui-monospace, monospace; font-size: 0.9rem; font-weight: 900;
        padding: 1px 7px; border-radius: 6px; background: rgba(0,0,0,0.45); color: #ffb703;
      }

      .tr-match-foot {
        display: flex; justify-content: space-between; align-items: center; gap: 5px; flex-wrap: wrap;
        font-size: 0.7rem; color: #94a3b8; padding-top: 2px;
      }
      .tr-b-trophy-col {
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
        min-width: 155px; padding: 14px; border-radius: 14px;
        background: radial-gradient(circle, rgba(255, 183, 3, 0.2), rgba(10, 14, 28, 0.92));
        border: 2px solid rgba(255, 183, 3, 0.55); text-align: center;
      }

      /* DUEL ACTIF + BARRE DE SCORE + FEU VIE EN OR */
      .tr-match-shell {
        display: flex; flex-direction: column; gap: 10px; padding: 10px; border-radius: 16px;
        background: rgba(8, 12, 24, 0.9); border: 2px solid rgba(0, 212, 255, 0.4);
        transition: border-color 0.2s, box-shadow 0.2s;
      }
      .tr-match-shell.golden-fire {
        border: 3px solid #ef4444;
        background: radial-gradient(circle at top, rgba(239, 68, 68, 0.22), rgba(12, 8, 10, 0.96));
        box-shadow: 0 0 38px rgba(239, 68, 68, 0.72), inset 0 0 36px rgba(251, 86, 7, 0.38);
        animation: trFirePulse 0.65s infinite alternate;
      }
      @keyframes trFirePulse {
        from { box-shadow: 0 0 18px rgba(239, 68, 68, 0.55), inset 0 0 16px rgba(251, 86, 7, 0.22); }
        to   { box-shadow: 0 0 38px rgba(250, 204, 21, 0.8), inset 0 0 32px rgba(239, 68, 68, 0.45); }
      }
      .tr-duel-bar {
        display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;
        padding: 8px 12px; border-radius: 12px; background: rgba(4, 7, 16, 0.85);
        border: 1px solid rgba(255,255,255,0.14);
      }
      .tr-duel-vs { display: flex; align-items: center; gap: 10px; font-weight: 900; font-size: 0.95rem; flex-wrap: wrap; }
      .tr-duel-score {
        font-family: ui-monospace, monospace; font-size: 1.25rem; font-weight: 900;
        padding: 3px 12px; border-radius: 10px;
        background: rgba(255, 183, 3, 0.16); border: 1px solid rgba(255, 183, 3, 0.5); color: #ffb703;
      }
      .tr-duel-clock {
        font-family: ui-monospace, monospace; font-size: 1.15rem; font-weight: 900;
        padding: 4px 12px; border-radius: 99px;
        background: rgba(0, 212, 255, 0.14); border: 1.5px solid #00d4ff; color: #ffffff;
      }
      .tr-duel-clock.golden {
        background: linear-gradient(135deg, #dc2626, #f97316); border-color: #fde047; color: #ffffff;
      }
      .tr-golden-banner {
        padding: 8px 14px; border-radius: 10px; text-align: center; font-weight: 900; font-size: 0.94rem;
        background: linear-gradient(90deg, #991b1b, #ea580c, #ca8a04, #ea580c, #991b1b);
        color: #ffffff; letter-spacing: 0.8px; text-shadow: 0 2px 6px #000;
      }

      /* TIROIR BRACKET PAR-DESSUS LE JEU (NE DÉMONTE PAS LA CARTOUCHE !) */
      .tr-drawer-backdrop {
        position: fixed; inset: 0; z-index: 950;
        background: rgba(4, 7, 16, 0.84); backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .tr-drawer-backdrop.hidden { display: none; }
      .tr-drawer-box {
        width: 100%; max-width: 1040px; max-height: 90vh; overflow-y: auto;
        display: flex; flex-direction: column; gap: 12px;
      }

      /* CINÉMATIQUE D'OUVERTURE (TIRAGE AU SORT) */
      .tr-cine-box {
        padding: 26px 18px; border-radius: 18px; text-align: center;
        background: radial-gradient(circle at top, rgba(255, 183, 3, 0.22), rgba(8, 11, 22, 0.97));
        border: 2px solid #ffb703; box-shadow: 0 0 36px rgba(255, 183, 3, 0.25);
        display: flex; flex-direction: column; align-items: center; gap: 16px;
        animation: trFadeIn 0.35s ease-out;
      }
      @keyframes trFadeIn { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }
      .tr-vs-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; width: 100%; }
      .tr-vs-card {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 12px 14px; border-radius: 13px;
        background: rgba(12, 16, 30, 0.95); border: 1.5px solid rgba(0, 212, 255, 0.45);
        animation: trSlideUp 0.45s ease-out backwards;
      }
      @keyframes trSlideUp { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }

      /* LECTEUR KILLCAM CINÉMATIQUE */
      .tr-kc-tv {
        position: relative; width: 100%; max-width: 620px; border-radius: 16px; overflow: hidden;
        background: #060812; border: 2.5px solid #ef4444;
        box-shadow: 0 0 32px rgba(239, 68, 68, 0.35);
      }
      .tr-kc-scanlines {
        position: absolute; inset: 0; pointer-events: none; z-index: 3;
        background: repeating-linear-gradient(to bottom, transparent 0px, transparent 3px, rgba(0,0,0,0.22) 4px);
      }
      .tr-kc-top {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        padding: 8px 12px; background: rgba(15, 23, 42, 0.94); border-bottom: 1px solid rgba(255,255,255,0.12);
        font-size: 0.78rem; font-weight: 900;
      }
      .tr-rec-dot {
        display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: #ef4444;
        margin-right: 6px; animation: trBlink 0.7s infinite;
      }
      @keyframes trBlink { 50% { opacity: 0.15; } }
      .tr-kc-screen {
        position: relative; min-height: 235px; padding: 16px;
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
        background: radial-gradient(circle, rgba(251, 86, 7, 0.16), #060913);
      }
      .tr-kc-img {
        width: 100%; max-height: 260px; object-fit: contain; border-radius: 8px;
        image-rendering: pixelated; border: 1px solid rgba(255,255,255,0.2);
      }
      .tr-kc-progress { width: 100%; height: 6px; background: rgba(255,255,255,0.12); }
      .tr-kc-progress-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #ef4444, #ffb703); transition: width 0.25s linear; }

      .kc-chess-board {
        display: grid; grid-template-columns: repeat(8, 1fr); width: 208px; height: 208px;
        border: 2px solid #ffb703; border-radius: 6px; overflow: hidden;
      }
      .kc-ch-sq {
        display: flex; align-items: center; justify-content: center; font-size: 1.05rem; line-height: 1;
      }
      .kc-ch-sq.l { background: #cbd5e1; }
      .kc-ch-sq.d { background: #475569; }
      .kc-ch-sq.kc-ch-hl { box-shadow: inset 0 0 0 99px rgba(250, 204, 21, 0.6); }

      /* CÉRÉMONIE FINALE DU CHAMPION */
      .tr-champ-wrap {
        position: relative; overflow: hidden; padding: 28px 18px; border-radius: 18px; text-align: center;
        background: radial-gradient(circle at center, rgba(255, 183, 3, 0.26), rgba(8, 11, 22, 0.98));
        border: 2.5px solid #ffb703; box-shadow: 0 0 46px rgba(255, 183, 3, 0.35);
        display: flex; flex-direction: column; align-items: center; gap: 14px;
      }
      .tr-confetti-canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1; }
      .tr-champ-inner { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 12px; width: 100%; }
    </style>

    <div id="tr-root"></div>
    <div id="tr-drawer" class="tr-drawer-backdrop hidden">
      <div class="card tr-drawer-box">
        <div class="tr-row" style="justify-content:space-between;">
          <h3 style="margin:0;color:#ffb703;">🏆 Bracket du Tournoi en direct</h3>
          <button type="button" id="tr-drawer-close" class="btn-ghost btn-mini">✕ Fermer</button>
        </div>
        <div id="tr-drawer-body"></div>
      </div>
    </div>
  `;

  const root = container.querySelector("#tr-root");
  const drawerEl = container.querySelector("#tr-drawer");
  const drawerBody = container.querySelector("#tr-drawer-body");

  container.querySelector("#tr-drawer-close").addEventListener("click", () => {
    bracketDrawerOpen = false;
    drawerEl.classList.add("hidden");
  });
  drawerEl.addEventListener("click", (e) => {
    if (e.target === drawerEl) { bracketDrawerOpen = false; drawerEl.classList.add("hidden"); }
  });

  // --- CAPTURE PASSIVE DES FRAMES KILLCAM (CANVAS 2D) ---
  function startKillcamRecorder(stageContainer) {
    stopKillcamRecorder();
    kcFrames = [];
    const off = document.createElement("canvas");
    off.width = 208;
    off.height = 117;
    const og = off.getContext("2d", { willReadFrequently: true });

    kcCaptureInterval = setInterval(() => {
      if (!stageContainer) return;
      const src = stageContainer.querySelector("canvas");
      if (!src || src.width === 0 || src.height === 0) return;
      try {
        og.clearRect(0, 0, off.width, off.height);
        og.drawImage(src, 0, 0, off.width, off.height);
        // Vérifie que le buffer n'est pas vide (cas WebGL sans preserveDrawingBuffer)
        const sample = og.getImageData(40, 40, 24, 24).data;
        let nonZero = 0;
        for (let i = 0; i < sample.length; i += 16) {
          if (sample[i] > 8 || sample[i + 1] > 8 || sample[i + 2] > 8) nonZero++;
        }
        if (nonZero < 3) return;
        const frame = off.toDataURL("image/jpeg", 0.42);
        kcFrames.push(frame);
        if (kcFrames.length > 8) kcFrames.shift();
      } catch {}
    }, 300);
  }

  function stopKillcamRecorder() {
    if (kcCaptureInterval) { clearInterval(kcCaptureInterval); kcCaptureInterval = null; }
  }

  function stopKillcamPlayback() {
    if (kcPlaybackInterval) { clearInterval(kcPlaybackInterval); kcPlaybackInterval = null; }
    if (kcRecapCycleTimer) { clearTimeout(kcRecapCycleTimer); kcRecapCycleTimer = null; }
  }

  function stopConfetti() {
    if (confettiRaf) { cancelAnimationFrame(confettiRaf); confettiRaf = null; }
  }

  // --- DÉMONTAGE PROPRE D'UN SOUS-JEU ---
  function unmountSubMatch() {
    stopKillcamRecorder();
    if (document.pointerLockElement) {
      try { document.exitPointerLock(); } catch {}
    }
    subUnsubs.forEach((u) => { try { u(); } catch {} });
    subUnsubs = [];
    if (subMatchDataUnsub) { try { subMatchDataUnsub(); } catch {} subMatchDataUnsub = null; }
    if (subCartridge && typeof subCartridge.unmount === "function") {
      try { subCartridge.unmount(); } catch {}
    }
    subCartridge = null;
    mountedMatchId = null;
    mountedGameId = null;
    if (subStageEl) subStageEl.innerHTML = "";
  }

  // --- HELPERS ÉTAT DU TOURNOI ---
  function getParticipantsMap(st = latestState) {
    return st?.participants || {};
  }

  function findMyActiveMatch(st = latestState) {
    if (!st || st.phase !== "playing") return null;
    const roundIds = st.rounds?.[st.currentRound] || [];
    for (const mid of roundIds) {
      const mt = st.matches?.[mid];
      if (mt && mt.status === "playing" && (mt.p1 === ctx.myId || mt.p2 === ctx.myId)) {
        return mt;
      }
    }
    return null;
  }

  // --- CRÉATION & LANCEMENT DU TOURNOI ---
  async function launchTournament() {
    if (!ctx.isHost()) return;
    const humans = Object.values(ctx.getPlayers()).map((p) => ({
      id: p.id, name: p.name, color: p.color, avatar: p.avatar || "", isBot: false
    }));

    const participantsList = [...humans];
    const desiredTotal = cfgBotFill > humans.length ? cfgBotFill : (humans.length < 2 ? 4 : humans.length);
    let bIdx = 0;
    while (participantsList.length < desiredTotal && bIdx < BOT_POOL.length) {
      const b = BOT_POOL[bIdx++];
      participantsList.push({
        id: `tbot_${bIdx}`, name: b.name, color: b.color, avatar: "", isBot: true
      });
    }

    if (participantsList.length < 2) {
      alert("Il faut au moins 2 participants (connecte un pote ou active les Bots de test) !");
      return;
    }

    const participants = {};
    participantsList.forEach((p) => { participants[p.id] = p; });

    const { size, totalRounds, rounds, matches } = generateBracket(participantsList);
    const gMeta = GAME_META_MAP[cfgGameId] || TOURNAMENT_GAMES[0];
    const effectiveFormat = gMeta.supportsTimed ? cfgFormat : "oneshot";
    const now = serverNow();

    publishedChampionKey = null;
    firedGoldenSound.clear();

    await ctx.setData("", {
      tourneyId: now,
      phase: "intro",
      gameId: cfgGameId,
      format: effectiveFormat,
      durationSec: cfgDurationSec,
      chessSec: cfgChessSec,
      size,
      totalRounds,
      currentRound: 0,
      introEndsAt: now + 4500,
      participants,
      rounds,
      matches,
      championId: null,
      runnerUpId: null
    });
  }

  // Démarre tous les matchs prêts d'un tour en simultané
  async function startRoundMatches(roundIdx) {
    if (!ctx.isHost() || !latestState) return;
    const st = latestState;
    const roundIds = st.rounds?.[roundIdx] || [];
    const participants = getParticipantsMap(st);
    const now = serverNow();
    const patch = {
      phase: "playing",
      currentRound: roundIdx,
      introEndsAt: 0
    };

    roundIds.forEach((mid) => {
      const mt = st.matches?.[mid];
      if (!mt || mt.status === "bye" || mt.status === "done") return;
      const p1 = participants[mt.p1];
      const p2 = participants[mt.p2];
      if (!p1 || !p2) return;

      patch[`matches/${mid}/status`] = "playing";
      patch[`matches/${mid}/s1`] = 0;
      patch[`matches/${mid}/s2`] = 0;
      patch[`matches/${mid}/goldenLife`] = false;
      patch[`matches/${mid}/endsAt`] = st.format === "timed" ? (now + (st.durationSec || 300) * 1000) : 0;

      // Pré-configuration propre selon le jeu choisi
      if (st.gameId === "chess") {
        patch[`matches/${mid}/gd`] = makeChessSeed(p1, p2, st.chessSec || 300, now);
      } else if (st.gameId === "bowroyale") {
        patch[`matches/${mid}/gd`] = {
          phase: "setup",
          lobbyConfig: { mode: "ffa", targetScore: st.format === "oneshot" ? 1 : 0 }
        };
      } else {
        patch[`matches/${mid}/gd`] = null;
      }
    });

    await ctx.updateData("", patch);
  }

  // Déclare le vainqueur d'un match + stocke la Killcam + propage dans l'arbre
  async function declareMatchWinner(mid, winnerId, killcamData = null) {
    const st = latestState;
    if (!st || st.phase !== "playing") return;
    const mt = st.matches?.[mid];
    if (!mt || mt.status === "done" || mt.status === "bye") return;
    if (winnerId !== mt.p1 && winnerId !== mt.p2) return;

    const participants = getParticipantsMap(st);
    const winP = participants[winnerId];
    const loseId = winnerId === mt.p1 ? mt.p2 : mt.p1;
    const loseP = participants[loseId];

    const patch = {
      [`matches/${mid}/status`]: "done",
      [`matches/${mid}/winnerId`]: winnerId,
      [`matches/${mid}/goldenLife`]: false,
      [`matches/${mid}/killcam`]: {
        winnerId,
        winnerName: winP?.name || "Vainqueur",
        winnerColor: winP?.color || "#ffb703",
        loserName: loseP?.name || "Adversaire",
        scoreText: `${mt.s1 || 0} - ${mt.s2 || 0}`,
        reason: killcamData?.reason || "Victoire décisive !",
        detail: killcamData?.detail || "",
        chessBoard: killcamData?.chessBoard || null,
        chessFrom: killcamData?.chessFrom ?? -1,
        chessTo: killcamData?.chessTo ?? -1,
        frames: (killcamData?.frames && killcamData.frames.length > 0) ? killcamData.frames : null,
        ts: serverNow()
      }
    };

    if (mt.nextMatchId) {
      patch[`matches/${mt.nextMatchId}/${mt.nextSlot}`] = winnerId;
    }

    await ctx.updateData("", patch);
  }

  async function triggerGoldenLife(mid) {
    const st = latestState;
    if (!st || st.phase !== "playing") return;
    const mt = st.matches?.[mid];
    if (!mt || mt.status !== "playing" || mt.goldenLife) return;

    const patch = { [`matches/${mid}/goldenLife`]: true };
    // Aux Échecs : en cas de nulle, relance instantanée d'un blitz 1 min avec couleurs inversées !
    if (st.gameId === "chess") {
      const participants = getParticipantsMap(st);
      const p1 = participants[mt.p1], p2 = participants[mt.p2];
      if (p1 && p2) {
        patch[`matches/${mid}/gd`] = makeChessSeed(p2, p1, 60, serverNow());
      }
    }
    await ctx.updateData("", patch);
  }

  // Vérifie côté hôte si tous les matchs du tour en cours sont terminés
  async function checkRoundCompletionOnHost(st) {
    if (!ctx.isHost() || !st || st.phase !== "playing") return;
    const roundIds = st.rounds?.[st.currentRound] || [];
    if (roundIds.length === 0) return;

    const allDone = roundIds.every((mid) => {
      const m = st.matches?.[mid];
      return m && (m.status === "done" || m.status === "bye");
    });
    if (!allDone) return;

    // Est-ce que c'était la Finale ?
    if (st.currentRound >= st.totalRounds - 1) {
      const finalMatch = st.matches?.[roundIds[0]];
      const champId = finalMatch?.winnerId || null;
      const runnerUpId = champId === finalMatch?.p1 ? finalMatch?.p2 : finalMatch?.p1;
      await ctx.updateData("", {
        phase: "round_recap",
        isFinalRecap: true,
        championId: champId,
        runnerUpId
      });
    } else {
      await ctx.updateData("", {
        phase: "round_recap",
        isFinalRecap: false
      });
    }
  }

  async function publishChampionToHub(st) {
    if (!ctx.isHost() || !st || !st.championId || publishedChampionKey === st.tourneyId) return;
    publishedChampionKey = st.tourneyId;

    const participants = Object.values(getParticipantsMap(st));
    const humans = participants.filter((p) => !p.isBot);
    if (humans.length === 0) return;

    const champ = getParticipantsMap(st)[st.championId];
    const gMeta = GAME_META_MAP[st.gameId] || { icon: "🏆", title: st.gameId };

    ctx.publishScore?.(st.tourneyId, humans.map((h) => ({
      name: h.name,
      color: h.color,
      pts: h.id === st.championId ? 1 : 0,
      wins: h.id === st.championId ? 1 : 0,
      games: 1
    })), {
      title: `👑 ${champ?.name || "Champion"} — Tournoi ${gMeta.icon} ${gMeta.title}`,
      scoreLabel: `🏆 Vainqueur (${participants.length} joueurs)`,
      detail: `${st.format === "timed" ? `Chrono ${Math.round((st.durationSec || 300) / 60)} min` : "One-Shot"} • Finale vs ${getParticipantsMap(st)[st.runnerUpId]?.name || "?"}`,
      sortValue: serverNow()
    });
  }

  // --- MONTAGE ISOLÉ D'UNE CARTOUCHE 1V1 POUR UN MATCH ---
  async function mountMatchCartridge(mid, targetEl) {
    const st = latestState;
    if (!st || !targetEl) return;
    const mt = st.matches?.[mid];
    if (!mt) return;

    if (mountedMatchId === mid && mountedGameId === st.gameId && subCartridge) return;
    unmountSubMatch();

    mountedMatchId = mid;
    mountedGameId = st.gameId;
    subStageEl = targetEl;
    targetEl.innerHTML = `<div class="card" style="text-align:center;">Chargement de l'arène 1v1...</div>`;

    const participants = getParticipantsMap(st);
    const p1 = participants[mt.p1];
    const p2 = participants[mt.p2];
    if (!p1 || !p2) return;

    // Match contre un Bot (mode test solo / entraînement)
    const isDuelist = ctx.myId === p1.id || ctx.myId === p2.id;
    const hasBot = Boolean(p1.isBot || p2.isBot);

    if (hasBot && st.gameId !== "smash") {
      targetEl.innerHTML = `
        <div class="card" style="text-align:center;padding:24px;display:flex;flex-direction:column;gap:12px;align-items:center;">
          <div style="font-size:2.4rem;">🤖</div>
          <h3 style="color:#ffb703;">Match d'entraînement contre Bot</h3>
          <p class="subtitle">
            <strong>${ctx.esc(p1.name)}</strong> vs <strong>${ctx.esc(p2.name)}</strong> sur <strong>${GAME_META_MAP[st.gameId]?.title || st.gameId}</strong>.
          </p>
          ${isDuelist || ctx.isHost() ? `
            <div class="tr-row" style="justify-content:center;">
              <button type="button" id="tr-bot-win-p1" class="btn-primary">⚡ Faire gagner ${ctx.esc(p1.name)}</button>
              <button type="button" id="tr-bot-win-p2" class="btn-ghost">🤖 Faire gagner ${ctx.esc(p2.name)}</button>
            </div>
          ` : `<p class="hint">Simulation du duel en cours...</p>`}
        </div>
      `;
      targetEl.querySelector("#tr-bot-win-p1")?.addEventListener("click", () => {
        declareMatchWinner(mid, p1.id, { reason: "Qualification (Match Bot)", detail: `${p1.name} domine le bot` });
      });
      targetEl.querySelector("#tr-bot-win-p2")?.addEventListener("click", () => {
        declareMatchWinner(mid, p2.id, { reason: "Hold-up du Bot !", detail: `${p2.name} crée la surprise` });
      });
      return;
    }

    // Qui est l'hôte technique de CE match 1v1 ? p1 (ou p2 si p1 est un bot)
    const matchHostId = !p1.isBot ? p1.id : (!p2.isBot ? p2.id : ctx.getHostId());
    const matchPlayers = {};
    if (!p1.isBot) matchPlayers[p1.id] = p1;
    if (!p2.isBot) matchPlayers[p2.id] = p2;

    const basePath = `matches/${mid}/gd`;
    let lastHandledResultKey = null;
    let lastBowKfCount = 0;
    let lastSmashKoCount = 0;
    let lastChessRoundDone = null;

    // Écouteur dédié de scoring live pour ce match (Bow Royale killfeed, Smash KOs, Chess fin de table)
    subMatchDataUnsub = ctx.listenData(basePath, (gd) => {
      if (!gd || !latestState || latestState.phase !== "playing") return;
      const curMt = latestState.matches?.[mid];
      if (!curMt || curMt.status !== "playing") return;
      const isMatchController = ctx.myId === matchHostId || ctx.isHost();

      // 1. ÉCHECS : surveille la table t1 en direct
      if (st.gameId === "chess" && gd.tables?.t1 && isMatchController) {
        const t1 = gd.tables.t1;
        if (t1.status === "ended" && t1.roundId && lastChessRoundDone !== t1.roundId) {
          lastChessRoundDone = t1.roundId;
          if (t1.winner === "draw") {
            triggerGoldenLife(mid);
          } else {
            const winPid = t1.winner === "w" ? t1.white?.id : t1.black?.id;
            if (winPid === curMt.p1 || winPid === curMt.p2) {
              const ns1 = (curMt.s1 || 0) + (winPid === curMt.p1 ? 1 : 0);
              const ns2 = (curMt.s2 || 0) + (winPid === curMt.p2 ? 1 : 0);
              ctx.updateData(`matches/${mid}`, { s1: ns1, s2: ns2 });
              declareMatchWinner(mid, winPid, {
                reason: t1.endReason || "Échec et mat",
                detail: `${t1.moveCount || 0} coups`,
                chessBoard: t1.board,
                chessFrom: t1.lastFrom,
                chessTo: t1.lastTo
              });
            }
          }
        }
      }

      // 2. BOW ROYALE : comptage live des kills dans killfeed (pour Chrono + Vie en Or + One-Shot)
      if (st.gameId === "bowroyale" && gd.killfeed && isMatchController) {
        const entries = Object.values(gd.killfeed).filter((k) => k && !k.isMob).sort((a, b) => (a.ts || 0) - (b.ts || 0));
        if (entries.length !== lastBowKfCount) {
          lastBowKfCount = entries.length;
          let k1 = 0, k2 = 0;
          entries.forEach((k) => {
            if (k.killerId === curMt.p1 && k.victimId === curMt.p2) k1++;
            else if (k.killerId === curMt.p2 && k.victimId === curMt.p1) k2++;
          });
          if (k1 !== (curMt.s1 || 0) || k2 !== (curMt.s2 || 0)) {
            ctx.updateData(`matches/${mid}`, { s1: k1, s2: k2 });
          }
          const lastKill = entries[entries.length - 1];
          const killReason = lastKill
            ? `${lastKill.killerName} ${lastKill.weapon === "knife" ? "🔪" : (lastKill.headshot ? "🎯💥" : "🏹")} ${lastKill.victimName}`
            : "Élimination décisive";

          if (curMt.goldenLife && k1 !== k2) {
            declareMatchWinner(mid, k1 > k2 ? curMt.p1 : curMt.p2, {
              reason: `🔥 VIE EN OR — ${killReason}`,
              detail: `Score final ${k1} - ${k2}`
            });
          } else if (st.format === "oneshot" && (k1 >= 1 || k2 >= 1)) {
            declareMatchWinner(mid, k1 > k2 ? curMt.p1 : curMt.p2, {
              reason: `⚡ ONE-SHOT — ${killReason}`,
              detail: `Score ${k1} - ${k2}`
            });
          }
        }
      }

      // 3. SMASH 2D : comptage live des KO pour Chrono + Vie en Or
      if (st.gameId === "smash" && gd.koEvents && isMatchController) {
        const kos = Object.values(gd.koEvents).filter(Boolean);
        if (kos.length !== lastSmashKoCount) {
          lastSmashKoCount = kos.length;
          let k1 = 0, k2 = 0;
          kos.forEach((ev) => {
            if (ev.killerId === curMt.p1) k1++;
            else if (ev.killerId === curMt.p2) k2++;
          });
          if (st.format === "timed") {
            ctx.updateData(`matches/${mid}`, { s1: k1, s2: k2 });
            if (curMt.goldenLife && k1 !== k2) {
              declareMatchWinner(mid, k1 > k2 ? curMt.p1 : curMt.p2, {
                reason: "🔥 KO EN VIE EN OR !",
                detail: `${k1} - ${k2} KO`,
                frames: [...kcFrames]
              });
            }
          }
        }
      }
    });

    // Interception générique de fin de manche (Smash, Géo, Test QI, Réflexe, Bow Royale)
    function handleInterceptedScore(matchKey, playersPayload, record) {
      const curMt = latestState?.matches?.[mid];
      if (!curMt || curMt.status !== "playing") return;
      if (lastHandledResultKey === matchKey) return;
      lastHandledResultKey = matchKey;

      const arr = Array.isArray(playersPayload) ? playersPayload : [];
      const findEntry = (p) => arr.find((e) => e && e.name && e.name.toLowerCase() === p.name.toLowerCase());
      const e1 = findEntry(p1);
      const e2 = findEntry(p2);

      const gMeta = GAME_META_MAP[st.gameId] || {};
      let v1 = 0, v2 = 0;
      if (st.gameId === "reflex") {
        // Pour Réflexe, on regarde wins ou temps le plus bas (best)
        const w1 = e1?.wins || 0, w2 = e2?.wins || 0;
        if (w1 !== w2) { v1 = w1; v2 = w2; }
        else {
          const b1 = e1?.best || 9999, b2 = e2?.best || 9999;
          v1 = b1 < b2 ? 1 : 0;
          v2 = b2 < b1 ? 1 : 0;
        }
      } else if (st.gameId === "testqi" || st.gameId === "geographie") {
        v1 = e1?.pts || e1?.best || 0;
        v2 = e2?.pts || e2?.best || 0;
      } else {
        v1 = (e1?.wins || 0) > 0 ? e1.wins : (e1?.pts || 0);
        v2 = (e2?.wins || 0) > 0 ? e2.wins : (e2?.pts || 0);
      }

      const roundWinP1 = v1 > v2;
      const roundWinP2 = v2 > v1;
      const detail = record?.scoreLabel || record?.detail || `${v1} vs ${v2} ${gMeta.unit || ""}`;

      if (st.format === "oneshot") {
        if (roundWinP1 || roundWinP2) {
          const wId = roundWinP1 ? p1.id : p2.id;
          ctx.updateData(`matches/${mid}`, { s1: v1, s2: v2 });
          declareMatchWinner(mid, wId, {
            reason: record?.title || `Victoire ${gMeta.title}`,
            detail,
            frames: [...kcFrames]
          });
        } else {
          // Égalité parfaite en One-Shot -> 🔥 VIE EN OR !
          triggerGoldenLife(mid);
        }
      } else {
        // Mode Chrono : cumule les points / victoires de manches
        const add1 = (st.gameId === "testqi" || st.gameId === "geographie") ? v1 : (roundWinP1 ? 1 : 0);
        const add2 = (st.gameId === "testqi" || st.gameId === "geographie") ? v2 : (roundWinP2 ? 1 : 0);
        const ns1 = (curMt.s1 || 0) + add1;
        const ns2 = (curMt.s2 || 0) + add2;
        ctx.updateData(`matches/${mid}`, { s1: ns1, s2: ns2 });

        if (curMt.goldenLife && ns1 !== ns2) {
          declareMatchWinner(mid, ns1 > ns2 ? p1.id : p2.id, {
            reason: "🔥 VICTOIRE EN VIE EN OR !",
            detail,
            frames: [...kcFrames]
          });
        }
      }
    }

    const subCtx = {
      ...ctx,
      isHost: () => ctx.myId === matchHostId,
      getHostId: () => matchHostId,
      getPlayers: () => matchPlayers,
      onPlayersChange: () => () => {},
      backToLobby: () => {},
      setData: (sp, val) => ctx.setData(basePath + (sp ? "/" + sp : ""), val),
      updateData: (sp, val) => ctx.updateData(basePath + (sp ? "/" + sp : ""), val),
      removeData: (sp) => ctx.removeData(basePath + (sp ? "/" + sp : "")),
      onDisconnectRemove: (sp) => ctx.onDisconnectRemove(basePath + (sp ? "/" + sp : "")),
      listenData: (sp, cb) => {
        const u = ctx.listenData(basePath + (sp ? "/" + sp : ""), cb);
        subUnsubs.push(u);
        return u;
      },
      // Intercepte les publications de score du sous-jeu pour piloter le Tournoi !
      publishScore: (roundId, playersPayload, record = null) => {
        if (ctx.myId !== matchHostId && !ctx.isHost()) return;
        handleInterceptedScore(`${mid}_${roundId}`, playersPayload, record);
      },
      recordMatch: (gId, payload) => {
        if (ctx.myId !== matchHostId && !ctx.isHost()) return;
        handleInterceptedScore(payload?.matchKey || `${mid}_${Date.now()}`, payload?.players, payload?.record);
      },
      saveRecord: () => {},
      listenRecords: (gId, cb) => {
        const u = ctx.listenRecords(gId, cb);
        subUnsubs.push(u);
        return u;
      }
    };

    try {
      const mod = await import(`./${st.gameId}.js?v=${Date.now()}`);
      if (mountedMatchId !== mid) return; // changé entre-temps
      subCartridge = mod;
      targetEl.innerHTML = "";
      mod.mount(targetEl, subCtx);
      startKillcamRecorder(targetEl);
    } catch (err) {
      targetEl.innerHTML = `<div class="card">Erreur chargement arène (${ctx.esc(st.gameId)}) : ${ctx.esc(err.message)}</div>`;
    }
  }

  // --- RENDU DU BRACKET VISUEL COMPLET (AVATARS + SCORES + SPECTATEUR) ---
  function renderBracketTreeHTML(st, compactDrawer = false) {
    const participants = getParticipantsMap(st);
    const rounds = st.rounds || [];
    const totalRounds = st.totalRounds || rounds.length;
    const champ = st.championId ? participants[st.championId] : null;
    const isHost = ctx.isHost();
    const myActive = findMyActiveMatch(st);

    const colsHtml = rounds.map((rIds, rIdx) => {
      const colTitle = getRoundName(rIdx, totalRounds);
      const cards = rIds.map((mid) => {
        const mt = st.matches?.[mid];
        if (!mt) return "";
        const p1 = mt.p1 ? participants[mt.p1] : null;
        const p2 = mt.p2 ? participants[mt.p2] : null;
        const isDone = mt.status === "done";
        const isBye = mt.status === "bye";
        const isLive = mt.status === "playing";
        const isGolden = Boolean(isLive && mt.goldenLife);
        const amInThis = mt.p1 === ctx.myId || mt.p2 === ctx.myId;
        const canSpectate = isLive && !amInThis && !myActive;

        const slotHtml = (p, score, pid) => {
          const isW = (isDone || isBye) && mt.winnerId === pid && pid;
          const isL = isDone && mt.winnerId && mt.winnerId !== pid && pid;
          return `
            <div class="tr-slot ${isW ? "winner" : ""} ${isL ? "loser" : ""}">
              <div class="tr-slot-left">
                ${avatarHTML(p, 26)}
                <span class="tr-slot-name" style="color:${p?.color || "#64748b"};">
                  ${p ? ctx.esc(p.name) : (isBye ? "Exempté (BYE)" : "En attente...")}
                </span>
              </div>
              <span class="tr-slot-score">${isBye ? "BYE" : (p ? (score ?? 0) : "—")}</span>
            </div>
          `;
        };

        let footRight = "";
        if (isLive) {
          if (amInThis && viewingMatchId !== mid) {
            footRight = `<button type="button" class="btn-primary btn-mini" data-open-match="${mid}">⚔️ Rejoindre</button>`;
          } else if (canSpectate) {
            footRight = `<button type="button" class="btn-ghost btn-mini" style="border-color:#00d4ff;color:#7dd3fc;" data-open-match="${mid}">👀 Regarder</button>`;
          } else if (viewingMatchId === mid) {
            footRight = `<span style="color:#4ade80;font-weight:900;">● Affiché</span>`;
          }
        } else if (isDone && mt.killcam) {
          footRight = `<span style="color:#4ade80;font-weight:800;">✅ Qualifié</span>`;
        }

        const hostArb = (isHost && isLive && p1 && p2) ? `
          <div class="tr-row" style="gap:4px;margin-top:3px;border-top:1px solid rgba(255,255,255,0.08);padding-top:4px;">
            <span style="font-size:0.66rem;color:#ffb703;font-weight:800;">👑 Arbitre :</span>
            <button type="button" class="tr-chip" style="padding:2px 6px;font-size:0.66rem;" data-arb-mid="${mid}" data-arb-win="${p1.id}">${ctx.esc(p1.name.slice(0, 9))} gagne</button>
            <button type="button" class="tr-chip" style="padding:2px 6px;font-size:0.66rem;" data-arb-mid="${mid}" data-arb-win="${p2.id}">${ctx.esc(p2.name.slice(0, 9))} gagne</button>
          </div>
        ` : "";

        return `
          <div class="tr-match-card ${isLive ? "active" : ""} ${isGolden ? "golden" : ""} ${isDone ? "done" : ""} ${isBye ? "bye" : ""}">
            ${slotHtml(p1, mt.s1, mt.p1)}
            ${slotHtml(p2, mt.s2, mt.p2)}
            <div class="tr-match-foot">
              <span>${isGolden ? "🔥 VIE EN OR !" : (isLive ? "🔴 En direct" : (isBye ? "⏭️ Qualifié d'office" : (isDone ? "Terminé" : "À venir")))}</span>
              ${footRight}
            </div>
            ${hostArb}
          </div>
        `;
      }).join("");

      return `<div class="tr-b-col"><div class="tr-b-col-title">${colTitle}</div>${cards}</div>`;
    }).join("");

    return `
      <div class="tr-bracket-scroll">
        <div class="tr-bracket-cols">
          ${colsHtml}
          <div class="tr-b-trophy-col">
            <div class="tr-cup-glow" style="font-size:${compactDrawer ? "2.6rem" : "3.4rem"};">🏆</div>
            <div style="font-size:0.74rem;font-weight:900;color:#ffb703;letter-spacing:1px;">COUPE DU TOURNOI</div>
            ${champ ? `
              ${avatarHTML(champ, 54)}
              <strong style="color:${champ.color};font-size:1rem;">👑 ${ctx.esc(champ.name)}</strong>
            ` : `<span style="font-size:0.78rem;color:#94a3b8;">Qui soulèvera<br/>le trophée ?</span>`}
          </div>
        </div>
      </div>
    `;
  }

  function wireBracketActions(scopeEl) {
    scopeEl.querySelectorAll("[data-open-match]").forEach((btn) => {
      btn.addEventListener("click", () => {
        viewingMatchId = btn.dataset.openMatch;
        bracketDrawerOpen = false;
        drawerEl.classList.add("hidden");
        lastRenderedShellKey = null;
        render();
      });
    });
    scopeEl.querySelectorAll("[data-arb-mid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mid = btn.dataset.arbMid;
        const wid = btn.dataset.arbWin;
        declareMatchWinner(mid, wid, { reason: "Décision de l'arbitre 👑", detail: "Validé par l'hôte" });
      });
    });
  }

  // Bandeau live permanent (mis à jour en direct sans casser la sous-cartouche !)
  function updateLiveRibbonAndBar(st) {
    const ribbonEl = root.querySelector("#tr-live-ribbon");
    if (ribbonEl && st) {
      const participants = getParticipantsMap(st);
      const rIds = st.rounds?.[st.currentRound] || [];
      const gMeta = GAME_META_MAP[st.gameId] || { icon: "🏆", title: st.gameId };
      const rName = getRoundName(st.currentRound, st.totalRounds);

      ribbonEl.innerHTML = `
        <div class="tr-row" style="gap:8px;">
          <strong style="color:#ffb703;font-size:0.84rem;">${gMeta.icon} ${rName}</strong>
        </div>
        <div class="tr-ribbon-matches">
          ${rIds.map((mid) => {
            const mt = st.matches?.[mid];
            if (!mt || mt.status === "bye") return "";
            const p1 = participants[mt.p1], p2 = participants[mt.p2];
            const isMine = mt.p1 === ctx.myId || mt.p2 === ctx.myId;
            return `
              <button type="button" class="tr-mini-pill ${isMine ? "mine" : ""} ${mt.status === "done" ? "done" : ""} ${mt.goldenLife ? "golden" : ""}" data-ribbon-mid="${mid}">
                ${avatarHTML(p1, 20)}
                <span>${mt.s1 ?? 0}-${mt.s2 ?? 0}</span>
                ${avatarHTML(p2, 20)}
                <span>${mt.goldenLife ? "🔥" : (mt.status === "done" ? "✅" : "🔴")}</span>
              </button>
            `;
          }).join("")}
        </div>
        <div class="tr-row" style="gap:6px;">
          <button type="button" id="tr-open-drawer" class="btn-ghost btn-mini" style="border-color:#ffb703;color:#ffb703;">🗺️ Arbre complet</button>
          ${viewingMatchId && !findMyActiveMatch(st) ? `<button type="button" id="tr-leave-spec" class="btn-ghost btn-mini">← Retour Bracket</button>` : ""}
        </div>
      `;

      ribbonEl.querySelector("#tr-open-drawer")?.addEventListener("click", () => {
        bracketDrawerOpen = true;
        drawerBody.innerHTML = renderBracketTreeHTML(latestState, true);
        wireBracketActions(drawerBody);
        drawerEl.classList.remove("hidden");
      });
      ribbonEl.querySelector("#tr-leave-spec")?.addEventListener("click", () => {
        viewingMatchId = null;
        unmountSubMatch();
        lastRenderedShellKey = null;
        render();
      });
      ribbonEl.querySelectorAll("[data-ribbon-mid]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const mid = btn.dataset.ribbonMid;
          const myActive = findMyActiveMatch(latestState);
          if (!myActive && latestState?.matches?.[mid]?.status === "playing") {
            viewingMatchId = mid;
            lastRenderedShellKey = null;
            render();
          } else {
            bracketDrawerOpen = true;
            drawerBody.innerHTML = renderBracketTreeHTML(latestState, true);
            wireBracketActions(drawerBody);
            drawerEl.classList.remove("hidden");
          }
        });
      });
    }

    // Met à jour la barre de score + effet FEU Vie en Or du duel affiché
    if (viewingMatchId && st?.matches?.[viewingMatchId]) {
      const mt = st.matches[viewingMatchId];
      const shell = root.querySelector("#tr-match-shell");
      const scEl = root.querySelector("#tr-duel-score");
      const gbEl = root.querySelector("#tr-golden-banner");
      const clkEl = root.querySelector("#tr-duel-clock");

      if (shell) shell.classList.toggle("golden-fire", Boolean(mt.goldenLife));
      if (scEl) scEl.textContent = `${mt.s1 ?? 0} — ${mt.s2 ?? 0}`;
      if (gbEl) gbEl.style.display = mt.goldenLife ? "block" : "none";
      if (clkEl) {
        clkEl.classList.toggle("golden", Boolean(mt.goldenLife));
        if (mt.goldenLife) clkEl.textContent = "🔥 VIE EN OR";
      }

      if (mt.goldenLife && !firedGoldenSound.has(mt.id)) {
        firedGoldenSound.add(mt.id);
        fx.goldenFire();
      }
    }

    // Rafraîchit aussi le tiroir si ouvert
    if (bracketDrawerOpen && st) {
      drawerBody.innerHTML = renderBracketTreeHTML(st, true);
      wireBracketActions(drawerBody);
    }
  }

  // --- LECTEUR KILLCAM DE FIN DE MANCHE ---
  function startKillcamCarousel(st) {
    stopKillcamPlayback();
    const rIds = (st.rounds?.[st.currentRound] || []).filter((mid) => st.matches?.[mid]?.status === "done");
    if (rIds.length === 0) return;

    const showAt = (idx) => {
      stopKillcamPlayback();
      kcRecapIdx = idx % rIds.length;
      const mid = rIds[kcRecapIdx];
      const mt = st.matches?.[mid];
      const kc = mt?.killcam;
      const hostScreen = root.querySelector("#tr-kc-screen");
      const progFill = root.querySelector("#tr-kc-prog");
      const titleEl = root.querySelector("#tr-kc-title");
      const pills = root.querySelectorAll("[data-kc-idx]");
      pills.forEach((b) => b.classList.toggle("active", Number(b.dataset.kcIdx) === kcRecapIdx));

      if (!hostScreen || !mt) return;
      const participants = getParticipantsMap(st);
      const winP = participants[mt.winnerId];
      const loseP = participants[mt.winnerId === mt.p1 ? mt.p2 : mt.p1];

      if (titleEl) {
        titleEl.textContent = `MATCH ${kcRecapIdx + 1}/${rIds.length} • ${winP?.name || "?"} vs ${loseP?.name || "?"}`;
      }
      fx.killcam();

      // 1. KILLCAM VIDÉO ANIMÉE (frames capturées sur Smash 2D / Canvas)
      if (kc?.frames && kc.frames.length > 0) {
        hostScreen.innerHTML = `
          <img id="tr-kc-vid" class="tr-kc-img" src="${kc.frames[0]}" alt="Killcam Replay" />
          <div class="tr-row" style="justify-content:center;">
            ${avatarHTML(winP, 34)}
            <strong style="color:${winP?.color || "#ffb703"};font-size:1rem;">🏆 ${ctx.esc(winP?.name || "")}</strong>
            <span style="color:#cbd5e1;font-size:0.86rem;">— ${ctx.esc(kc.reason || "")} (${ctx.esc(kc.scoreText || "")})</span>
          </div>
        `;
        let fIdx = 0;
        const imgEl = hostScreen.querySelector("#tr-kc-vid");
        kcPlaybackInterval = setInterval(() => {
          fIdx = (fIdx + 1) % kc.frames.length;
          if (imgEl) imgEl.src = kc.frames[fIdx];
          if (progFill) progFill.style.width = `${Math.round(((fIdx + 1) / kc.frames.length) * 100)}%`;
        }, 420); // ralenti cinématique !
      }
      // 2. KILLCAM ÉCHECS (échiquier final + coup gagnant illuminé)
      else if (st.gameId === "chess" && kc?.chessBoard) {
        hostScreen.innerHTML = `
          <div class="tr-row" style="justify-content:center;gap:18px;">
            ${renderMiniChessBoardHTML(kc.chessBoard, kc.chessFrom, kc.chessTo)}
            <div style="text-align:left;max-width:250px;display:flex;flex-direction:column;gap:8px;">
              <div style="font-size:0.74rem;color:#ef4444;font-weight:900;letter-spacing:1px;">♟️ COUP FINAL DÉCISIF</div>
              <div class="tr-row">${avatarHTML(winP, 42)}<strong style="font-size:1.1rem;color:${winP?.color || "#ffb703"};">${ctx.esc(winP?.name || "")}</strong></div>
              <div style="font-weight:900;color:#ffb703;">${ctx.esc(kc.reason || "Victoire")}</div>
              <small style="color:#94a3b8;">${ctx.esc(kc.detail || "")} • Élimine ${ctx.esc(loseP?.name || "")}</small>
            </div>
          </div>
        `;
        if (progFill) progFill.style.width = "100%";
      }
      // 3. KILLCAM ACTION CARD (Bow Royale, Géo, QI, Réflexe)
      else {
        hostScreen.innerHTML = `
          <div class="tr-row" style="justify-content:center;gap:18px;">
            <div style="text-align:center;">
              ${avatarHTML(winP, 64)}
              <div style="font-weight:900;color:${winP?.color || "#4ade80"};margin-top:4px;">👑 ${ctx.esc(winP?.name || "")}</div>
            </div>
            <div style="font-size:2rem;font-weight:900;color:#ffb703;">${ctx.esc(kc?.scoreText || "WIN")}</div>
            <div style="text-align:center;opacity:0.45;filter:grayscale(0.7);">
              ${avatarHTML(loseP, 50)}
              <div style="font-weight:800;font-size:0.84rem;text-decoration:line-through;margin-top:4px;">${ctx.esc(loseP?.name || "")}</div>
            </div>
          </div>
          <div style="font-size:1.05rem;font-weight:900;color:#facc15;margin-top:4px;">${ctx.esc(kc?.reason || "Victoire !")}</div>
          ${kc?.detail ? `<div style="font-size:0.84rem;color:#cbd5e1;">${ctx.esc(kc.detail)}</div>` : ""}
        `;
        if (progFill) progFill.style.width = "100%";
      }

      if (rIds.length > 1) {
        kcRecapCycleTimer = setTimeout(() => showAt(kcRecapIdx + 1), 5200);
      }
    };

    root.querySelectorAll("[data-kc-idx]").forEach((btn) => {
      btn.addEventListener("click", () => showAt(Number(btn.dataset.kcIdx)));
    });
    showAt(0);
  }

  // --- CONFETTIS FINALE DU CHAMPION ---
  function startChampionConfetti(canvasEl) {
    stopConfetti();
    if (!canvasEl) return;
    const g = canvasEl.getContext("2d");
    const resize = () => {
      canvasEl.width = canvasEl.clientWidth || 640;
      canvasEl.height = canvasEl.clientHeight || 360;
    };
    resize();
    const pieces = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvasEl.width,
      y: Math.random() * canvasEl.height - canvasEl.height,
      vx: (Math.random() - 0.5) * 90,
      vy: 75 + Math.random() * 140,
      sz: 5 + Math.random() * 6,
      rot: Math.random() * 6.28,
      vrot: (Math.random() - 0.5) * 8,
      col: ["#ffb703", "#ff006e", "#00d4ff", "#22c55e", "#facc15", "#ffffff"][Math.floor(Math.random() * 6)]
    }));
    let prev = performance.now();
    const tick = (now) => {
      confettiRaf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      g.clearRect(0, 0, canvasEl.width, canvasEl.height);
      pieces.forEach((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        if (p.y > canvasEl.height + 10) { p.y = -12; p.x = Math.random() * canvasEl.width; }
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.fillStyle = p.col;
        g.fillRect(-p.sz / 2, -p.sz / 2, p.sz, p.sz * 0.6);
        g.restore();
      });
    };
    confettiRaf = requestAnimationFrame(tick);
  }

  // --- RENDU PRINCIPAL ---
  function render() {
    const st = latestState || { phase: "setup" };
    const isHost = ctx.isHost();

    // =========================================================
    // PHASE 1 : CONFIGURATION DU TOURNOI
    // =========================================================
    if (!st.phase || st.phase === "setup") {
      unmountSubMatch();
      stopKillcamPlayback();
      stopConfetti();
      viewingMatchId = null;
      lastRenderedShellKey = null;

      const humans = Object.values(ctx.getPlayers());
      const gMeta = GAME_META_MAP[cfgGameId] || TOURNAMENT_GAMES[0];
      const totalPlanned = cfgBotFill > humans.length ? cfgBotFill : (humans.length < 2 ? 4 : humans.length);

      root.innerHTML = `
        <div class="card tr-card">
          <div class="tr-hero">
            <div class="tr-row" style="gap:14px;">
              <div class="tr-cup-glow">🏆</div>
              <div>
                <h2 style="margin:0;color:#ffb703;font-size:1.35rem;">MODE TOURNOI — COUPE DES AMATEURS DE D+</h2>
                <div style="font-size:0.84rem;color:#cbd5e1;margin-top:3px;">
                  Bracket 1v1 en direct • Vie en Or en cas d'égalité • Mode Spectateur & Killcam entre chaque manche !
                </div>
              </div>
            </div>
            <span class="role-badge">👥 ${humans.length} joueur${humans.length > 1 ? "s" : ""} connecté${humans.length > 1 ? "s" : ""}</span>
          </div>

          ${isHost ? `
            <h3 style="color:#ffb703;margin:0;">1. Choisis l'épreuve du tournoi</h3>
            <div class="tr-game-grid">
              ${TOURNAMENT_GAMES.map((g) => `
                <button type="button" class="tr-game-btn ${cfgGameId === g.id ? "active" : ""}" style="--ga:${g.accent};" data-g="${g.id}">
                  <strong>${g.icon} ${g.title}</strong>
                  <small>${g.desc}</small>
                </button>
              `).join("")}
            </div>

            <div class="tr-opt-grid">
              <div class="tr-opt-card">
                <strong style="font-size:0.85rem;color:#ffb703;">⚔️ Format des duels</strong>
                ${gMeta.hasChessClock ? `
                  <div class="tr-row">
                    ${[{ s: 180, l: "⚡ Blitz 3 min" }, { s: 300, l: "🔥 Rapide 5 min" }, { s: 600, l: "⏱️ 10 min" }].map((c) => `
                      <button type="button" class="tr-chip ${cfgChessSec === c.s ? "active" : ""}" data-chsec="${c.s}">${c.l}</button>
                    `).join("")}
                  </div>
                  <small style="color:#94a3b8;font-size:0.74rem;">En cas de match nul / pat : 🔥 Vie en Or (Blitz 1 min décisif).</small>
                ` : `
                  <div class="tr-row">
                    <button type="button" class="tr-chip ${cfgFormat === "oneshot" ? "active" : ""}" data-fmt="oneshot">⚡ One-Shot (1 victoire)</button>
                    <button type="button" class="tr-chip ${cfgFormat === "timed" ? "active" : ""}" data-fmt="timed">⏱️ Match en Temps + 🔥 Vie en Or</button>
                  </div>
                  ${cfgFormat === "timed" ? `
                    <div class="tr-row">
                      ${[{ s: 180, l: "3 min" }, { s: 300, l: "5 min" }, { s: 600, l: "10 min" }].map((d) => `
                        <button type="button" class="tr-chip ${cfgDurationSec === d.s ? "active" : ""}" data-dur="${d.s}">⏱️ ${d.l}</button>
                      `).join("")}
                    </div>
                    <small style="color:#94a3b8;font-size:0.74rem;">Le plus de ${gMeta.unit} à la fin gagne. Égalité = 🔥 <strong>VIE EN OR</strong> (prochain point gagne !)</small>
                  ` : `<small style="color:#94a3b8;font-size:0.74rem;">1 seule victoire suffit pour éliminer ton adversaire et passer au tour suivant.</small>`}
                `}
              </div>

              <div class="tr-opt-card">
                <strong style="font-size:0.85rem;color:#ffb703;">👥 Participants & 🤖 Bots de test</strong>
                <div class="tr-row">
                  <button type="button" class="tr-chip ${cfgBotFill === 0 ? "active" : ""}" data-bf="0">👥 Joueurs réels (${humans.length})</button>
                  <button type="button" class="tr-chip ${cfgBotFill === 4 ? "active" : ""}" data-bf="4">🤖 Compléter à 4</button>
                  <button type="button" class="tr-chip ${cfgBotFill === 8 ? "active" : ""}" data-bf="8">🤖 Compléter à 8</button>
                </div>
                <div class="tr-row" style="gap:6px;margin-top:2px;">
                  ${humans.map((p) => `<span class="tr-mini-pill" style="cursor:default;">${avatarHTML(p, 20)} ${ctx.esc(p.name)}</span>`).join("")}
                </div>
              </div>
            </div>

            <button type="button" id="tr-launch" class="btn-primary" style="background:linear-gradient(135deg,#ffb703,#fb5607,#ff006e);">
              🏆 TIRER AU SORT LE BRACKET (${totalPlanned} PARTICIPANTS • ${gMeta.icon} ${gMeta.title.toUpperCase()})
            </button>
          ` : `
            <div style="text-align:center;padding:24px 10px;">
              <div style="font-size:2.4rem;margin-bottom:8px;">🏆</div>
              <h3>En attente de l'hôte (👑)...</h3>
              <p class="subtitle">L'hôte choisit le jeu du tournoi et la durée des manches avant le tirage au sort du bracket.</p>
            </div>
          `}
        </div>
      `;

      if (isHost) {
        root.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => {
          cfgGameId = b.dataset.g;
          const m = GAME_META_MAP[cfgGameId];
          if (m) cfgFormat = m.defaultFormat;
          render();
        }));
        root.querySelectorAll("[data-fmt]").forEach((b) => b.addEventListener("click", () => { cfgFormat = b.dataset.fmt; render(); }));
        root.querySelectorAll("[data-dur]").forEach((b) => b.addEventListener("click", () => { cfgDurationSec = Number(b.dataset.dur); render(); }));
        root.querySelectorAll("[data-chsec]").forEach((b) => b.addEventListener("click", () => { cfgChessSec = Number(b.dataset.chsec); render(); }));
        root.querySelectorAll("[data-bf]").forEach((b) => b.addEventListener("click", () => { cfgBotFill = Number(b.dataset.bf); render(); }));
        root.querySelector("#tr-launch")?.addEventListener("click", launchTournament);
      }
      return;
    }

    const participants = getParticipantsMap(st);
    const gMeta = GAME_META_MAP[st.gameId] || TOURNAMENT_GAMES[0];

    // =========================================================
    // PHASE 2 : CINÉMATIQUE D'OUVERTURE (TIRAGE AU SORT)
    // =========================================================
    if (st.phase === "intro") {
      unmountSubMatch();
      stopKillcamPlayback();
      stopConfetti();
      if (lastPhaseSeen !== "intro") {
        lastPhaseSeen = "intro";
        fx.intro();
      }
      const r0 = st.rounds?.[0] || [];
      root.innerHTML = `
        <div class="tr-cine-box">
          <div class="tr-cup-glow" style="font-size:3.6rem;">🏆</div>
          <div class="badge" style="margin:0;">TIRAGE AU SORT OFFICIEL • ${gMeta.icon} ${gMeta.title.toUpperCase()}</div>
          <h2 style="margin:0;font-size:1.75rem;color:#ffffff;">${getRoundName(0, st.totalRounds)} — PLACE AUX DUELS !</h2>
          <p class="subtitle" style="margin:0;">
            Format : ${st.gameId === "chess" ? `Pendule ${Math.round((st.chessSec || 300) / 60)} min` : (st.format === "timed" ? `Chrono ${Math.round((st.durationSec || 300) / 60)} min + 🔥 Vie en Or` : "⚡ One-Shot")}
          </p>

          <div class="tr-vs-grid">
            ${r0.map((mid, idx) => {
              const mt = st.matches?.[mid];
              const p1 = mt?.p1 ? participants[mt.p1] : null;
              const p2 = mt?.p2 ? participants[mt.p2] : null;
              return `
                <div class="tr-vs-card" style="animation-delay:${idx * 0.14}s;">
                  <div class="tr-row">${avatarHTML(p1, 42)}<strong style="color:${p1?.color || "#fff"};">${ctx.esc(p1?.name || "?")}</strong></div>
                  <span style="font-weight:900;color:#ffb703;font-size:1.05rem;">${mt?.status === "bye" ? "⏭️" : "VS"}</span>
                  <div class="tr-row" style="flex-direction:row-reverse;">${avatarHTML(p2, 42)}<strong style="color:${p2?.color || "#94a3b8"};">${p2 ? ctx.esc(p2.name) : "Exempté"}</strong></div>
                </div>
              `;
            }).join("")}
          </div>

          ${isHost ? `<button type="button" id="tr-intro-go" class="btn-primary">▶ LANCER LES MATCHS MAINTENANT</button>` : `<p class="hint">Début des duels dans quelques secondes...</p>`}
        </div>
      `;
      root.querySelector("#tr-intro-go")?.addEventListener("click", () => startRoundMatches(0));
      return;
    }

    // =========================================================
    // PHASE 3 : TOUR EN COURS (DUEL 1V1 ISOLÉ OU BRACKET + SPECTATEUR)
    // =========================================================
    if (st.phase === "playing") {
      stopKillcamPlayback();
      stopConfetti();
      lastPhaseSeen = "playing";

      const myActive = findMyActiveMatch(st);
      if (myActive) {
        viewingMatchId = myActive.id;
      } else if (viewingMatchId && st.matches?.[viewingMatchId]?.status !== "playing") {
        // Le match que je regardais (ou que je venais de jouer) est fini -> retour sur le bracket !
        viewingMatchId = null;
        unmountSubMatch();
      }

      const shellKey = `${st.tourneyId}_r${st.currentRound}_${viewingMatchId || "bracket"}`;
      if (lastRenderedShellKey === shellKey) {
        updateLiveRibbonAndBar(st);
        if (!viewingMatchId) {
          const bHost = root.querySelector("#tr-main-bracket");
          if (bHost) { bHost.innerHTML = renderBracketTreeHTML(st, false); wireBracketActions(bHost); }
        }
        return;
      }
      lastRenderedShellKey = shellKey;

      if (viewingMatchId && st.matches?.[viewingMatchId]) {
        const mt = st.matches[viewingMatchId];
        const p1 = participants[mt.p1], p2 = participants[mt.p2];
        const amSpectator = !myActive;

        root.innerHTML = `
          <div id="tr-live-ribbon" class="tr-live-ribbon"></div>

          <div id="tr-match-shell" class="tr-match-shell ${mt.goldenLife ? "golden-fire" : ""}">
            <div class="tr-duel-bar">
              <div class="tr-duel-vs">
                ${amSpectator ? `<span class="role-badge" style="background:rgba(0,212,255,0.2);color:#7dd3fc;">👀 SPECTATEUR</span>` : ""}
                <div class="tr-row">${avatarHTML(p1, 34)}<span style="color:${p1?.color || "#fff"};">${ctx.esc(p1?.name || "")}</span></div>
                <span id="tr-duel-score" class="tr-duel-score">${mt.s1 ?? 0} — ${mt.s2 ?? 0}</span>
                <div class="tr-row"><span style="color:${p2?.color || "#fff"};">${ctx.esc(p2?.name || "")}</span>${avatarHTML(p2, 34)}</div>
              </div>

              <div class="tr-row">
                <span id="tr-duel-clock" class="tr-duel-clock ${mt.goldenLife ? "golden" : ""}">
                  ${mt.goldenLife ? "🔥 VIE EN OR" : (st.format === "timed" ? `⏱️ ${formatMMSS((mt.endsAt || 0) - serverNow())}` : (st.gameId === "chess" ? `♟️ ${Math.round((st.chessSec || 300) / 60)} min` : "⚡ ONE-SHOT"))}
                </span>
                ${isHost ? `
                  <button type="button" id="tr-force-p1" class="tr-chip" style="padding:4px 8px;font-size:0.72rem;" title="Arbitrage hôte">👑 ${ctx.esc(p1?.name?.slice(0, 8) || "J1")}</button>
                  <button type="button" id="tr-force-p2" class="tr-chip" style="padding:4px 8px;font-size:0.72rem;" title="Arbitrage hôte">👑 ${ctx.esc(p2?.name?.slice(0, 8) || "J2")}</button>
                ` : ""}
              </div>
            </div>

            <div id="tr-golden-banner" class="tr-golden-banner" style="display:${mt.goldenLife ? "block" : "none"};">
              🔥 VIE EN OR — ÉGALITÉ ! LE TOUT PROCHAIN POINT / KILL / VICTOIRE QUALIFIE ! 🔥
            </div>

            <div id="tr-sub-stage"></div>
          </div>
        `;

        root.querySelector("#tr-force-p1")?.addEventListener("click", () => {
          declareMatchWinner(mt.id, p1.id, { reason: "Arbitrage 👑", detail: `${p1.name} déclaré vainqueur` });
        });
        root.querySelector("#tr-force-p2")?.addEventListener("click", () => {
          declareMatchWinner(mt.id, p2.id, { reason: "Arbitrage 👑", detail: `${p2.name} déclaré vainqueur` });
        });

        updateLiveRibbonAndBar(st);
        const subEl = root.querySelector("#tr-sub-stage");
        mountMatchCartridge(mt.id, subEl);
      } else {
        unmountSubMatch();
        const rIds = st.rounds?.[st.currentRound] || [];
        const liveMatches = rIds.filter((id) => st.matches?.[id]?.status === "playing");

        root.innerHTML = `
          <div id="tr-live-ribbon" class="tr-live-ribbon"></div>
          <div class="card tr-card" style="text-align:center;">
            <div style="font-size:1.05rem;font-weight:900;color:#00d4ff;">
              👀 Mode Spectateur & Suivi du Bracket (${liveMatches.length} match${liveMatches.length > 1 ? "s" : ""} encore en cours)
            </div>
            <p class="subtitle" style="margin:0;">
              Clique sur <strong>👀 Regarder</strong> sur n'importe quel match en direct pour suivre la fin du duel !
            </p>
            <div id="tr-main-bracket">${renderBracketTreeHTML(st, false)}</div>
          </div>
        `;
        updateLiveRibbonAndBar(st);
        wireBracketActions(root.querySelector("#tr-main-bracket"));
      }
      return;
    }

    // =========================================================
    // PHASE 4 : CINÉMATIQUE DE FIN DE MANCHE + 🎬 KILLCAMS
    // =========================================================
    if (st.phase === "round_recap") {
      unmountSubMatch();
      stopConfetti();
      lastRenderedShellKey = null;
      viewingMatchId = null;
      bracketDrawerOpen = false;
      drawerEl.classList.add("hidden");

      const recapKey = `recap_${st.tourneyId}_${st.currentRound}`;
      if (lastPhaseSeen === recapKey) return;
      lastPhaseSeen = recapKey;
      fx.advance();

      const rIds = (st.rounds?.[st.currentRound] || []).filter((mid) => st.matches?.[mid]?.status === "done");
      const nextRoundName = st.isFinalRecap
        ? "🏆 CÉRÉMONIE DE LA COUPE"
        : getRoundName(st.currentRound + 1, st.totalRounds);

      root.innerHTML = `
        <div class="tr-cine-box">
          <div class="badge" style="margin:0;">🎬 FIN DE ${getRoundName(st.currentRound, st.totalRounds)}</div>
          <h2 style="margin:0;color:#ffb703;font-size:1.6rem;">KILLCAMS & QUALIFIÉS DU TOUR</h2>

          <div class="tr-kc-tv">
            <div class="tr-kc-scanlines"></div>
            <div class="tr-kc-top">
              <span><span class="tr-rec-dot"></span>KILLCAM REPLAY • SLOW-MO</span>
              <span id="tr-kc-title" style="color:#ffb703;">Chargement...</span>
            </div>
            <div id="tr-kc-screen" class="tr-kc-screen"></div>
            <div class="tr-kc-progress"><div id="tr-kc-prog" class="tr-kc-progress-fill"></div></div>
          </div>

          ${rIds.length > 1 ? `
            <div class="tr-row" style="justify-content:center;">
              ${rIds.map((mid, i) => {
                const w = participants[st.matches[mid]?.winnerId];
                return `<button type="button" class="tr-chip ${i === 0 ? "active" : ""}" data-kc-idx="${i}">🎬 Match ${i + 1} (${ctx.esc(w?.name || "?")})</button>`;
              }).join("")}
            </div>
          ` : ""}

          <div style="width:100%;">${renderBracketTreeHTML(st, false)}</div>

          ${isHost ? `
            <button type="button" id="tr-next-phase" class="btn-primary" style="background:linear-gradient(135deg,#22c55e,#00d4ff);">
              ▶ PASSER À : ${nextRoundName}
            </button>
          ` : `<p class="hint">En attente que l'hôte (👑) lance ${nextRoundName}...</p>`}
        </div>
      `;

      startKillcamCarousel(st);

      root.querySelector("#tr-next-phase")?.addEventListener("click", () => {
        if (st.isFinalRecap) {
          ctx.updateData("", { phase: "champion" });
        } else {
          startRoundMatches(st.currentRound + 1);
        }
      });
      return;
    }

    // =========================================================
    // PHASE 5 : CÉRÉMONIE DU CHAMPION & COUPE DU TOURNOI
    // =========================================================
    if (st.phase === "champion") {
      unmountSubMatch();
      stopKillcamPlayback();
      lastRenderedShellKey = null;

      const champKey = `champ_${st.tourneyId}`;
      if (lastPhaseSeen === champKey) return;
      lastPhaseSeen = champKey;
      fx.champion();
      publishChampionToHub(st);

      const champ = participants[st.championId];
      const runnerUp = participants[st.runnerUpId];

      root.innerHTML = `
        <div class="tr-champ-wrap">
          <canvas id="tr-confetti" class="tr-confetti-canvas"></canvas>
          <div class="tr-champ-inner">
            <div class="tr-cup-glow" style="font-size:4.4rem;">🏆</div>
            <div class="badge" style="margin:0;">VAINQUEUR DU TOURNOI ${gMeta.icon} ${gMeta.title.toUpperCase()}</div>
            <div style="margin:6px 0;">${avatarHTML(champ, 92)}</div>
            <h1 style="margin:0;font-size:2.2rem;color:${champ?.color || "#ffb703"};text-shadow:0 0 24px rgba(255,183,3,0.5);">
              👑 ${ctx.esc(champ?.name || "CHAMPION")} 👑
            </h1>
            <p style="margin:0;color:#e2e8f0;font-size:0.95rem;font-weight:700;">
              +1 👑 Trophée Tournoi ajouté au Grand Tableau de la soirée !
              ${runnerUp ? ` • 🥈 Finaliste : <strong style="color:${runnerUp.color};">${ctx.esc(runnerUp.name)}</strong>` : ""}
            </p>

            <div style="width:100%;margin-top:8px;">${renderBracketTreeHTML(st, false)}</div>

            ${isHost ? `
              <div class="tr-row" style="justify-content:center;margin-top:6px;">
                <button type="button" id="tr-replay-same" class="btn-primary">🔄 REFAIRE UN TOURNOI</button>
                <button type="button" id="tr-back-cfg" class="btn-ghost">⚙️ Changer de jeu / format</button>
              </div>
            ` : `<p class="hint">En attente de l'hôte (👑) pour un nouveau tournoi...</p>`}
          </div>
        </div>
      `;

      startChampionConfetti(root.querySelector("#tr-confetti"));
      root.querySelector("#tr-replay-same")?.addEventListener("click", launchTournament);
      root.querySelector("#tr-back-cfg")?.addEventListener("click", () => ctx.setData("", { phase: "setup" }));
    }
  }

  // --- BOUCLE HORLOGE (INTRO AUTO + CHRONO MATCH + VIE EN OR + BOTS VS BOTS) ---
  clockInterval = setInterval(() => {
    const st = latestState;
    if (!st) return;
    const now = serverNow();

    // 1. Fin auto de la cinématique d'ouverture
    if (st.phase === "intro" && ctx.isHost() && st.introEndsAt && now >= st.introEndsAt) {
      startRoundMatches(0);
      return;
    }

    if (st.phase !== "playing") return;

    // 2. Mise à jour du chrono affiché dans le duel courant
    if (viewingMatchId && st.format === "timed") {
      const mt = st.matches?.[viewingMatchId];
      const clkEl = root.querySelector("#tr-duel-clock");
      if (mt && clkEl && !mt.goldenLife) {
        const rem = Math.max(0, (mt.endsAt || 0) - now);
        clkEl.textContent = `⏱️ ${formatMMSS(rem)}`;
        clkEl.style.borderColor = rem <= 20000 ? "#ef4444" : "#00d4ff";
      }
    }

    // 3. Vérification fin de chrono & déclenchement VIE EN OR côté Hôte
    if (ctx.isHost()) {
      const rIds = st.rounds?.[st.currentRound] || [];
      for (const mid of rIds) {
        const mt = st.matches?.[mid];
        if (!mt || mt.status !== "playing") continue;

        if (st.format === "timed" && !mt.goldenLife && mt.endsAt && now >= mt.endsAt) {
          const s1 = mt.s1 || 0, s2 = mt.s2 || 0;
          if (s1 > s2) {
            declareMatchWinner(mid, mt.p1, { reason: "⏱️ Fin du temps réglementaire !", detail: `Score final ${s1} - ${s2}` });
          } else if (s2 > s1) {
            declareMatchWinner(mid, mt.p2, { reason: "⏱️ Fin du temps réglementaire !", detail: `Score final ${s1} - ${s2}` });
          } else {
            triggerGoldenLife(mid);
          }
        }
      }
    }
  }, 250);

  // Simulation vivante des matchs Bot vs Bot côté hôte (pour tester un arbre 4 ou 8 joueurs en solo)
  botSimInterval = setInterval(() => {
    const st = latestState;
    if (!ctx.isHost() || !st || st.phase !== "playing") return;
    const participants = getParticipantsMap(st);
    const rIds = st.rounds?.[st.currentRound] || [];

    for (const mid of rIds) {
      const mt = st.matches?.[mid];
      if (!mt || mt.status !== "playing") continue;
      const p1 = participants[mt.p1], p2 = participants[mt.p2];
      if (!p1?.isBot || !p2?.isBot) continue;

      const s1 = (mt.s1 || 0) + (Math.random() < 0.5 ? 1 : 0);
      const s2 = (mt.s2 || 0) + (Math.random() < 0.5 ? 1 : 0);
      if (s1 >= 3 || s2 >= 3) {
        const winId = s1 >= s2 ? p1.id : p2.id;
        ctx.updateData(`matches/${mid}`, { s1, s2 });
        declareMatchWinner(mid, winId, {
          reason: `🤖 Duel Bot terminé`,
          detail: `Score final ${s1} - ${s2}`
        });
      } else {
        ctx.updateData(`matches/${mid}`, { s1, s2 });
      }
    }
  }, 1900);

  // --- ÉCOUTE FIREBASE PRINCIPALE ---
  const playersUnsub = ctx.onPlayersChange?.(() => {
    if (!latestState || !latestState.phase || latestState.phase === "setup") render();
  });

  ctx.listenData("", (data) => {
    latestState = data;
    if (data?.tourneyId && data.tourneyId !== currentTourneyId) {
      currentTourneyId = data.tourneyId;
      viewingMatchId = null;
      lastPhaseSeen = null;
      lastRoundSeen = -1;
      lastRenderedShellKey = null;
      firedGoldenSound.clear();
    }
    if (data?.currentRound !== undefined && data.currentRound !== lastRoundSeen) {
      lastRoundSeen = data.currentRound;
      lastRenderedShellKey = null;
    }

    if (data?.phase === "playing") {
      checkRoundCompletionOnHost(data);
    }
    render();
  });

  activeCleanup = () => {
    unmountSubMatch();
    stopKillcamPlayback();
    stopConfetti();
    if (clockInterval) clearInterval(clockInterval);
    if (botSimInterval) clearInterval(botSimInterval);
    if (typeof playersUnsub === "function") playersUnsub();
  };

  render();
}

export function unmount() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
