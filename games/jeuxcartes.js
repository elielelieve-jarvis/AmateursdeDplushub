// =========================================================
// JEUX DE CARTES — PACK 4 CLASSIQUES FRANÇAIS SUR TAPIS VERT
// 👑 Président (Trouduc) • ⚔️ Bataille • 🃏 Valet de Pique • ♣️ Belote 2v2
// =========================================================

const SUITS = [
  { id: "s", sym: "♠", color: "b", name: "Pique" },
  { id: "h", sym: "♥", color: "r", name: "Cœur" },
  { id: "d", sym: "♦", color: "r", name: "Carreau" },
  { id: "c", sym: "♣", color: "b", name: "Trèfle" }
];
const SUIT_BY_ID = Object.fromEntries(SUITS.map((s) => [s.id, s]));

const RANKS_52 = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const RANKS_32 = ["7", "8", "9", "10", "J", "Q", "K", "A"];
const RANK_FR = { "A": "A", "K": "R", "Q": "D", "J": "V" };

// Ordres de force par jeu
const PRES_POWER = { "3": 0, "4": 1, "5": 2, "6": 3, "7": 4, "8": 5, "9": 6, "10": 7, "J": 8, "Q": 9, "K": 10, "A": 11, "2": 12 };
const BAT_POWER  = { "2": 0, "3": 1, "4": 2, "5": 3, "6": 4, "7": 5, "8": 6, "9": 7, "10": 8, "J": 9, "Q": 10, "K": 11, "A": 12 };
const BEL_TRUMP_RANK = { "7": 0, "8": 1, "Q": 2, "K": 3, "10": 4, "A": 5, "9": 6, "J": 7 };
const BEL_PLAIN_RANK = { "7": 0, "8": 1, "9": 2, "J": 3, "Q": 4, "K": 5, "10": 6, "A": 7 };
const BEL_TRUMP_PTS  = { "7": 0, "8": 0, "Q": 3, "K": 4, "10": 10, "A": 11, "9": 14, "J": 20 };
const BEL_PLAIN_PTS  = { "7": 0, "8": 0, "9": 0, "J": 2, "Q": 3, "K": 4, "10": 10, "A": 11 };

const GAMES_META = {
  president: {
    id: "president", icon: "👑", name: "Président (Trouduc)",
    sub: "3 à 8 joueurs • Simples, paires, brelans & 2 nettoyeur"
  },
  bataille: {
    id: "bataille", icon: "⚔️", name: "Bataille",
    sub: "2 à 6 joueurs • Duel simultané & Batailles explosives"
  },
  valetpique: {
    id: "valetpique", icon: "🃏", name: "Valet de Pique",
    sub: "2 à 6 joueurs • Pioche chez ton voisin & évite le V♠"
  },
  belote: {
    id: "belote", icon: "♣️", name: "Belote Classique",
    sub: "2v2 (4 joueurs) • 32 cartes, atout, coupe & Belote-Rebelote"
  }
};

const BOT_POOL = [
  { name: "Bot_Valet",  color: "#f97316" },
  { name: "Bot_Dame",   color: "#38bdf8" },
  { name: "Bot_Roi",    color: "#ec4899" },
  { name: "Bot_As",     color: "#a855f7" },
  { name: "Bot_Atout",  color: "#22c55e" }
];

function rLabel(r) { return RANK_FR[r] || r; }

function cardLabelFr(c) {
  if (!c) return "";
  return `${rLabel(c.r)}${SUIT_BY_ID[c.s]?.sym || ""}`;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck(ranks = RANKS_52, excludeFn = null) {
  const deck = [];
  for (const s of SUITS) {
    for (const r of ranks) {
      if (excludeFn && excludeFn(s.id, r)) continue;
      deck.push({ id: `${s.id}_${r}`, s: s.id, r });
    }
  }
  return shuffle(deck);
}

// Supprime toutes les paires de même rang dans une main (Valet de Pique)
function stripAllPairs(hand) {
  const byRank = {};
  (hand || []).forEach((c) => {
    if (!byRank[c.r]) byRank[c.r] = [];
    byRank[c.r].push(c);
  });
  const kept = [];
  const dropped = [];
  Object.values(byRank).forEach((arr) => {
    const pairs = Math.floor(arr.length / 2);
    for (let i = 0; i < pairs * 2; i++) dropped.push(arr[i]);
    for (let i = pairs * 2; i < arr.length; i++) kept.push(arr[i]);
  });
  return { kept: shuffle(kept), dropped };
}

// --- MOTEUR BELOTE ---
function beloteCardPts(card, trump) {
  return card.s === trump ? (BEL_TRUMP_PTS[card.r] || 0) : (BEL_PLAIN_PTS[card.r] || 0);
}

function beloteBeats(c1, c2, leadSuit, trump) {
  if (c1.s === trump && c2.s !== trump) return true;
  if (c2.s === trump && c1.s !== trump) return false;
  if (c1.s === trump && c2.s === trump) return BEL_TRUMP_RANK[c1.r] > BEL_TRUMP_RANK[c2.r];
  if (c1.s === leadSuit && c2.s !== leadSuit) return true;
  if (c2.s === leadSuit && c1.s !== leadSuit) return false;
  if (c1.s === leadSuit && c2.s === leadSuit) return BEL_PLAIN_RANK[c1.r] > BEL_PLAIN_RANK[c2.r];
  return false;
}

function beloteWinningPlay(trick, trump) {
  if (!Array.isArray(trick) || trick.length === 0) return null;
  const leadSuit = trick[0].card.s;
  let best = trick[0];
  for (let i = 1; i < trick.length; i++) {
    if (beloteBeats(trick[i].card, best.card, leadSuit, trump)) best = trick[i];
  }
  return best;
}

function beloteLegalCards(hand, trick, trump, myTeam) {
  if (!Array.isArray(hand) || hand.length === 0) return [];
  if (!Array.isArray(trick) || trick.length === 0) return hand;

  const leadSuit = trick[0].card.s;
  const sameSuit = hand.filter((c) => c.s === leadSuit);

  if (leadSuit === trump) {
    if (sameSuit.length > 0) {
      const maxT = Math.max(...trick.filter((p) => p.card.s === trump).map((p) => BEL_TRUMP_RANK[p.card.r]), -1);
      const higher = sameSuit.filter((c) => BEL_TRUMP_RANK[c.r] > maxT);
      return higher.length > 0 ? higher : sameSuit;
    }
    return hand;
  }

  if (sameSuit.length > 0) return sameSuit;

  const curWin = beloteWinningPlay(trick, trump);
  if (curWin && curWin.team === myTeam) return hand; // Partenaire maître -> défausse libre !

  const trumps = hand.filter((c) => c.s === trump);
  if (trumps.length > 0) {
    const oppTrumps = trick.filter((p) => p.card.s === trump).map((p) => BEL_TRUMP_RANK[p.card.r]);
    if (oppTrumps.length > 0) {
      const maxT = Math.max(...oppTrumps);
      const higher = trumps.filter((c) => BEL_TRUMP_RANK[c.r] > maxT);
      return higher.length > 0 ? higher : trumps;
    }
    return trumps;
  }
  return hand;
}

function beloteHandSuitStrength(hand, suit) {
  let sc = 0;
  let trumpCnt = 0;
  for (const c of hand) {
    if (c.s === suit) {
      trumpCnt++;
      sc += BEL_TRUMP_PTS[c.r] + 4;
    } else if (c.r === "A") {
      sc += 9;
    } else if (c.r === "10") {
      sc += 4;
    }
  }
  return sc + (trumpCnt >= 3 ? 12 : 0);
}

// Placement dynamique des adversaires autour de la table ovale
function computeSeats(opponents) {
  const n = opponents.length;
  if (n === 0) return [];
  let degs = [];
  if (n === 1) degs = [270];
  else if (n === 2) degs = [212, 328];
  else if (n === 3) degs = [180, 270, 360];
  else {
    const start = n >= 6 ? 168 : 176;
    const end = n >= 6 ? 372 : 364;
    for (let i = 0; i < n; i++) degs.push(start + ((end - start) * i) / (n - 1));
  }
  return opponents.map((p, idx) => {
    const rad = (degs[idx] * Math.PI) / 180;
    return {
      player: p,
      xPct: 50 + 41.5 * Math.cos(rad),
      yPct: 50 + 37.5 * Math.sin(rad)
    };
  });
}

// Rendu HTML d'une vraie carte française (A, 2..10, V, D, R + ♠ ♥ ♦ ♣)
function renderCardHTML(card, { extraCls = "", attrs = "", style = "", mini = false, trumpSuit = null } = {}) {
  if (!card) return "";
  const sm = SUIT_BY_ID[card.s] || SUITS[0];
  const colCls = sm.color === "r" ? "red" : "black";
  const rl = rLabel(card.r);
  const isFace = card.r === "J" || card.r === "Q" || card.r === "K";
  const faceGlyph = card.r === "J" ? "🥷" : (card.r === "Q" ? "👸" : (card.r === "K" ? "🤴" : ""));
  const isTrump = trumpSuit && card.s === trumpSuit;

  return `
    <div class="jc-card ${colCls} ${mini ? "mini" : ""} ${isTrump ? "is-trump" : ""} ${extraCls}" style="${style}" ${attrs}>
      <div class="jc-corner tl"><span>${rl}</span><span>${sm.sym}</span></div>
      <div class="jc-center">
        ${isFace ? `<span class="jc-face-ico">${faceGlyph}</span><span class="jc-face-sym">${sm.sym}</span>` : `<span class="jc-big-sym">${sm.sym}</span>`}
      </div>
      <div class="jc-corner br"><span>${rl}</span><span>${sm.sym}</span></div>
      ${isTrump ? `<span class="jc-trump-star" title="Atout">★</span>` : ""}
    </div>
  `;
}

function renderCardBackHTML({ extraCls = "", attrs = "", style = "" } = {}) {
  return `<div class="jc-back ${extraCls}" style="${style}" ${attrs}><span>A+</span></div>`;
}

function renderOpponentFanHTML(count, { clickablePick = false, targetPid = "" } = {}) {
  const n = Math.max(0, Number(count) || 0);
  if (n === 0) return `<div class="jc-opp-fan empty">🏆 0</div>`;

  const shown = Math.min(n, clickablePick ? n : 18);
  const cardW = clickablePick ? 26 : 18;
  const maxW = clickablePick ? 175 : 112;
  const overlap = shown <= 1 ? 0 : Math.min(-3, Math.floor((maxW - cardW) / (shown - 1)) - cardW);
  const maxAng = Math.min(24, (shown - 1) * 3.1);

  let html = `<div class="jc-opp-fan ${clickablePick ? "pickable-fan" : ""}">`;
  for (let i = 0; i < shown; i++) {
    const ratio = shown <= 1 ? 0 : (i / (shown - 1)) * 2 - 1;
    const rot = (ratio * maxAng).toFixed(1);
    const lift = Math.round((1 - ratio * ratio) * 4);
    const ml = i === 0 ? 0 : overlap;
    html += `<div class="jc-mini-back ${clickablePick ? "pickable" : ""}"
                  ${clickablePick ? `data-vp-pick="${targetPid}:${i}" title="Piocher cette carte"` : ""}
                  style="margin-left:${ml}px;transform:rotate(${rot}deg) translateY(${-lift}px);"></div>`;
  }
  html += `</div>`;
  return html;
}

// --- BRUITAGES WEB AUDIO ---
function createCardAudio() {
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
    o.type = type; o.frequency.setValueAtTime(f1, now);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(40, f2), now + dur);
    g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g); g.connect(a.destination);
    o.start(now); o.stop(now + dur + 0.02);
  };
  return {
    play: () => beep(320, 480, 0.065, "triangle", 0.13),
    select: () => beep(500, 660, 0.04, "sine", 0.08),
    pass: () => beep(240, 180, 0.08, "sine", 0.09),
    pair: () => { beep(523, 659, 0.09, "triangle", 0.14, 0); beep(784, 1046, 0.13, "triangle", 0.14, 0.07); },
    war: () => { beep(220, 440, 0.16, "sawtooth", 0.16, 0); beep(330, 660, 0.18, "sawtooth", 0.16, 0.12); },
    bomb: () => { beep(440, 880, 0.12, "triangle", 0.16, 0); beep(880, 1320, 0.15, "triangle", 0.15, 0.08); },
    belote: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, f, 0.16, "triangle", 0.16, i * 0.06)),
    fail: () => { beep(260, 160, 0.2, "sawtooth", 0.15, 0); beep(190, 110, 0.25, "sawtooth", 0.15, 0.16); },
    win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => beep(f, f, 0.24, "triangle", 0.18, i * 0.09))
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createCardAudio();

  let latestState = null;
  let allRecords = {};
  let publishedMatchId = null;

  // Config Lobby Hôte
  let cfgMode = "president"; // "president" | "bataille" | "valetpique" | "belote"
  let cfgBots = 0;           // 0 = Auto
  let cfgBatDeck = 32;       // 32 (Express) | 52 (Classique)
  let cfgBelTarget = 501;    // 1 (1 Manche) | 501 | 1001

  // UI locale
  let selectedIds = [];      // Président multi-cartes
  let lastLogIdPlayed = null;
  let botTimer = null;
  let resolveTimer = null;
  let actionLock = false;

  function avatarHTML(p, size = 26) {
    if (!p) return "";
    if (p.isBot) {
      return `<span class="jc-av-bot" style="width:${size}px;height:${size}px;border-color:${p.color || "#38bdf8"};">🤖</span>`;
    }
    const src = ctx.safeAvatar ? ctx.safeAvatar(p.avatar) : "";
    const col = p.color || "#38bdf8";
    if (!src) {
      return `<span class="jc-av-fb" style="width:${size}px;height:${size}px;border-color:${col};background:${col}44;">${ctx.esc((p.name || "?").slice(0, 2).toUpperCase())}</span>`;
    }
    return `<img class="jc-av-img" src="${src}" alt="" style="width:${size}px;height:${size}px;border-color:${col};" />`;
  }

  container.innerHTML = `
    <style>
      .jc-shell { position: relative; width: 100%; display: flex; flex-direction: column; gap: 10px; }
      .jc-shell:fullscreen { background: #070b14; padding: 10px 14px; height: 100vh; overflow-y: auto; }
      .jc-shell:fullscreen .jc-table-stage { min-height: 58vh; }

      #jc-root { display: flex; flex-direction: column; gap: 10px; width: 100%; }
      .jc-card-box { display: flex; flex-direction: column; gap: 11px; }
      .jc-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
      .jc-topbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }

      .jc-info-btn {
        width: 34px; height: 34px; border-radius: 50%; padding: 0;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 1rem; font-family: Georgia, serif;
        background: rgba(56, 189, 248, 0.16); border: 2px solid #38bdf8; color: #ffffff;
        cursor: pointer; transition: 0.14s;
      }
      .jc-info-btn:hover { background: #38bdf8; color: #090b14; transform: scale(1.06); }

      .jc-chip {
        padding: 6px 11px; border-radius: 9px; font-size: 0.79rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .jc-chip.active { border-color: #22c55e; background: rgba(34, 197, 94, 0.24); color: #ffffff; }

      /* LOBBY SÉLECTEUR DES 4 JEUX DE CARTES */
      .jc-modes-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; }
      .jc-mode-card {
        padding: 12px; border-radius: 13px; text-align: left; cursor: pointer;
        background: rgba(10, 14, 26, 0.94); border: 2px solid rgba(255,255,255,0.14);
        color: #f8fafc; display: flex; flex-direction: column; gap: 5px; transition: 0.14s;
      }
      .jc-mode-card:hover { border-color: #facc15; transform: translateY(-2px); }
      .jc-mode-card.active {
        border-color: #22c55e;
        background: linear-gradient(155deg, rgba(34, 197, 94, 0.2), rgba(10, 14, 26, 0.96));
        box-shadow: 0 0 20px rgba(34, 197, 94, 0.28);
      }

      .jc-av-img, .jc-av-fb, .jc-av-bot {
        border-radius: 50%; flex-shrink: 0; object-fit: cover;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 0.64rem; color: #ffffff;
        border: 2px solid #38bdf8; background: #090b14;
      }
      .jc-av-bot { font-size: 0.88rem; background: rgba(168, 85, 247, 0.25); }

      /* === ARÈNE TABLE DE CARTES OVALE === */
      .jc-arena {
        position: relative; border-radius: 20px;
        background: radial-gradient(circle at 50% 45%, #1e293b 0%, #0b101d 76%, #060911 100%);
        border: 2px solid rgba(255, 255, 255, 0.14);
        padding: 12px; display: flex; flex-direction: column; gap: 10px;
        overflow: hidden; user-select: none; -webkit-user-select: none;
      }
      .jc-table-stage {
        position: relative; width: 100%; min-height: clamp(380px, 54vh, 520px);
        display: flex; align-items: center; justify-content: center;
      }
      .jc-table-oval {
        position: absolute; left: 7%; right: 7%; top: 10%; bottom: 8%;
        border-radius: 999px;
        background: radial-gradient(ellipse at 50% 45%, #166534 0%, #0f4c29 60%, #083019 100%);
        border: 11px solid #5c3314; outline: 2.5px solid #d4a36a;
        box-shadow: inset 0 0 55px rgba(0,0,0,0.55), 0 18px 46px rgba(0,0,0,0.72);
      }

      /* CENTRE DU TAPIS */
      .jc-center-zone {
        position: relative; z-index: 6;
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
        max-width: 72%; text-align: center;
      }
      .jc-center-cards {
        display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap;
        min-height: 108px;
      }

      /* SIÈGES AUTOUR DE LA TABLE */
      .jc-seat {
        position: absolute; transform: translate(-50%, -50%);
        z-index: 8; display: flex; flex-direction: column; align-items: center; gap: 4px;
        padding: 6px 9px; border-radius: 13px;
        background: rgba(9, 13, 26, 0.92); border: 2px solid rgba(255,255,255,0.16);
        box-shadow: 0 8px 20px rgba(0,0,0,0.6);
        min-width: 114px; max-width: 175px;
        transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s;
      }
      .jc-seat.cur {
        border-color: #facc15;
        background: linear-gradient(160deg, rgba(250, 204, 21, 0.22), rgba(9, 13, 26, 0.96));
        box-shadow: 0 0 0 3px rgba(250, 204, 21, 0.5), 0 0 26px rgba(250, 204, 21, 0.65);
        transform: translate(-50%, -50%) scale(1.06);
        z-index: 12;
      }
      .jc-seat.pick-target {
        border-color: #38bdf8;
        box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.55), 0 0 26px rgba(56, 189, 248, 0.7);
        z-index: 14;
      }
      .jc-seat.passed, .jc-seat.done { opacity: 0.62; }

      .jc-seat-top { display: flex; align-items: center; gap: 5px; justify-content: center; width: 100%; }
      .jc-seat-name {
        font-size: 0.76rem; font-weight: 900; color: #f8fafc;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 82px;
      }
      .jc-cnt-pill {
        padding: 1px 6px; border-radius: 99px; font-size: 0.7rem; font-weight: 900;
        background: rgba(255,255,255,0.12); color: #facc15; font-family: ui-monospace, monospace;
      }

      /* ÉVENTAILS DE DOS DE CARTES */
      .jc-opp-fan { display: flex; align-items: flex-end; justify-content: center; padding: 5px 4px 2px; min-height: 32px; }
      .jc-opp-fan.pickable-fan { padding: 8px 6px 4px; min-height: 46px; }
      .jc-mini-back {
        width: 18px; height: 26px; border-radius: 4px; flex-shrink: 0;
        background: repeating-linear-gradient(45deg, #1e3a8a 0px, #1e3a8a 4px, #1d4ed8 4px, #1d4ed8 8px);
        border: 1.5px solid #e0f2fe; box-shadow: -1px 2px 4px rgba(0,0,0,0.65);
        transition: transform 0.14s, box-shadow 0.14s;
      }
      .jc-mini-back.pickable {
        width: 26px; height: 38px; cursor: pointer; border: 2px solid #facc15;
        box-shadow: 0 3px 8px rgba(0,0,0,0.75);
      }
      .jc-mini-back.pickable:hover {
        transform: translateY(-10px) scale(1.18) !important;
        z-index: 30;
        box-shadow: 0 0 18px #facc15;
      }

      /* === VRAIES CARTES FRANÇAISES === */
      .jc-card {
        position: relative;
        width: clamp(62px, 8vw, 82px); height: clamp(92px, 11.8vw, 120px);
        border-radius: 9px; flex-shrink: 0;
        background: linear-gradient(160deg, #ffffff 0%, #f1f5f9 100%);
        border: 2px solid #cbd5e1;
        box-shadow: 0 6px 14px rgba(0, 0, 0, 0.55);
        display: flex; align-items: center; justify-content: center;
        font-weight: 900; overflow: hidden;
        transition: transform 0.14s ease, box-shadow 0.14s ease, filter 0.14s ease, border-color 0.14s ease;
      }
      .jc-card.mini { width: 58px; height: 86px; }
      .jc-card.red { color: #dc2626; }
      .jc-card.black { color: #0f172a; }
      .jc-card.is-trump {
        border-color: #facc15;
        background: linear-gradient(160deg, #fffbeb 0%, #fef3c7 100%);
      }
      .jc-trump-star {
        position: absolute; top: 2px; right: 3px; font-size: 0.68rem; color: #d97706;
      }
      .jc-corner {
        position: absolute; display: flex; flex-direction: column; align-items: center; line-height: 0.95;
        font-size: clamp(0.76rem, 1.3vw, 0.96rem);
      }
      .jc-corner.tl { top: 4px; left: 5px; }
      .jc-corner.br { bottom: 4px; right: 5px; transform: rotate(180deg); }
      .jc-center { display: flex; flex-direction: column; align-items: center; line-height: 1; }
      .jc-big-sym { font-size: clamp(1.6rem, 3.1vw, 2.3rem); }
      .jc-face-ico { font-size: clamp(1.15rem, 2.2vw, 1.65rem); }
      .jc-face-sym { font-size: clamp(0.85rem, 1.5vw, 1.15rem); }

      .jc-back {
        width: clamp(62px, 8vw, 82px); height: clamp(92px, 11.8vw, 120px);
        border-radius: 9px; flex-shrink: 0;
        background: repeating-linear-gradient(45deg, #1e3a8a 0px, #1e3a8a 6px, #1d4ed8 6px, #1d4ed8 12px);
        border: 3px solid #f8fafc; box-shadow: 0 6px 14px rgba(0,0,0,0.55);
        display: flex; align-items: center; justify-content: center;
      }
      .jc-back span {
        font-weight: 900; font-size: 1rem; color: #fef08a;
        background: rgba(15, 23, 42, 0.82); padding: 3px 8px; border-radius: 99px;
        border: 1.5px solid #facc15;
      }

      /* MA MAIN EN BAS */
      .jc-my-dock {
        position: relative; z-index: 9;
        padding: 10px 12px 12px; border-radius: 15px;
        background: rgba(8, 12, 24, 0.94); border: 2px solid rgba(255,255,255,0.14);
        display: flex; flex-direction: column; gap: 9px;
        transition: border-color 0.2s, box-shadow 0.2s;
      }
      .jc-my-dock.cur {
        border-color: #facc15;
        box-shadow: 0 0 0 2px rgba(250, 204, 21, 0.35), 0 0 26px rgba(250, 204, 21, 0.35);
      }
      .jc-hand-fan {
        display: flex; align-items: flex-end; justify-content: center;
        overflow-x: auto; padding: 20px 12px 6px; min-height: 132px;
      }
      .jc-hand-fan .jc-card { cursor: default; }
      .jc-hand-fan .jc-card.dim { filter: brightness(0.55) saturate(0.7); cursor: not-allowed; }
      .jc-hand-fan .jc-card.playable { cursor: pointer; }
      .jc-hand-fan .jc-card.playable:hover {
        transform: translateY(-16px) scale(1.08) !important; z-index: 40 !important;
        box-shadow: 0 14px 26px rgba(0,0,0,0.75), 0 0 18px #38bdf8;
      }
      .jc-hand-fan .jc-card.selected {
        border-color: #facc15; transform: translateY(-20px) scale(1.07) !important; z-index: 45 !important;
        box-shadow: 0 14px 26px rgba(0,0,0,0.8), 0 0 24px rgba(250, 204, 21, 0.95);
      }
      .jc-hand-fan .jc-card.vp-danger {
        border-color: #ef4444; box-shadow: 0 0 16px rgba(239, 68, 68, 0.75);
      }

      .jc-log-strip {
        padding: 7px 12px; border-radius: 10px; text-align: center;
        background: rgba(6, 9, 18, 0.86); border: 1px solid rgba(255,255,255,0.1);
        font-size: 0.82rem; font-weight: 800; color: #e2e8f0;
      }

      /* BELOTE SCOREBOARD & ENCHÈRES */
      .jc-bel-hud {
        display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
        padding: 8px 12px; border-radius: 11px;
        background: rgba(8, 12, 24, 0.92); border: 1px solid rgba(255,255,255,0.14);
        font-size: 0.82rem; font-weight: 800;
      }
      .jc-trick-slot {
        display: flex; flex-direction: column; align-items: center; gap: 3px;
      }
      .jc-trick-slot small { font-size: 0.68rem; font-weight: 900; color: #e2e8f0; text-shadow: 0 1px 4px #000; }

      .jc-hof {
        background: rgba(8, 11, 22, 0.88); border: 1px solid rgba(34, 197, 94, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px;
      }
      .jc-hof-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 0.84rem; padding: 5px 9px; border-radius: 8px; background: rgba(255,255,255,0.04);
      }

      /* MODALE ℹ️ RÈGLES */
      .jc-modal-bg {
        position: fixed; inset: 0; z-index: 1260;
        background: rgba(4, 7, 16, 0.84); backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .jc-shell:fullscreen .jc-modal-bg { position: absolute; }
      .jc-modal-bg.hidden { display: none; }
      .jc-modal-box {
        width: 100%; max-width: 650px; max-height: 88vh; overflow-y: auto;
        display: flex; flex-direction: column; gap: 11px;
      }
      .jc-rule-item {
        padding: 10px 12px; border-radius: 10px; background: rgba(255,255,255,0.04);
        border-left: 3.5px solid var(--rc, #22c55e); font-size: 0.83rem; color: #e2e8f0; line-height: 1.44;
      }
      .jc-rule-item strong { display: block; color: var(--rc, #22c55e); margin-bottom: 3px; font-size: 0.9rem; }
    </style>

    <div id="jc-shell" class="jc-shell">
      <div id="jc-root"></div>

      <!-- MODALE ℹ️ RÈGLES DES 4 JEUX -->
      <div id="jc-rules-modal" class="jc-modal-bg hidden">
        <div class="card jc-modal-box">
          <div class="jc-topbar">
            <h3 style="margin:0;color:#22c55e;">ℹ️ Règles — Pack Jeux de Cartes</h3>
            <button type="button" id="jc-rules-close" class="btn-ghost btn-mini">✕ Fermer</button>
          </div>

          <div class="jc-rule-item" style="--rc:#facc15;">
            <strong>👑 1. Président (Trouduc)</strong>
            • Ordre croissant : <strong>3, 4, 5, 6, 7, 8, 9, 10, V, D, R, A, 2</strong> (le <strong>2</strong> est la carte la plus forte).<br/>
            • Le premier joueur pose 1, 2, 3 ou 4 cartes de même valeur. Les suivants doivent poser le <strong>même nombre de cartes</strong> de valeur <strong>supérieure ou égale</strong> (ou passer).<br/>
            • Poser un <strong>2</strong> (ou un carré, ou quand tout le monde passe) <strong>vide le tapis</strong> et te redonne la main !<br/>
            • Le 1ᵉʳ fini devient <strong>👑 Président</strong>, le dernier est <strong>🚽 Trouduc</strong>. À la manche suivante, le Trouduc donne automatiquement ses <strong>2 meilleures cartes</strong> au Président contre ses 2 plus faibles !
          </div>

          <div class="jc-rule-item" style="--rc:#ef4444;">
            <strong>⚔️ 2. Bataille</strong>
            • Chaque joueur retourne la carte du dessus de son paquet. La <strong>plus haute carte</strong> (2 → A) remporte toutes les cartes du tapis.<br/>
            • En cas d'égalité en tête → <strong>🔥 BATAILLE !</strong> Les joueurs à égalité posent 1 carte face cachée + 1 face visible jusqu'à ce qu'un vainqueur rafle tout le pactole. Le dernier avec des cartes gagne !
          </div>

          <div class="jc-rule-item" style="--rc:#c084fc;">
            <strong>🃏 3. Valet de Pique (Pouilleux)</strong>
            • On retire les Valets de ♥, ♦ et ♣ : il ne reste que le <strong>V♠ (Valet de Pique)</strong> sans paire !<br/>
            • Toutes les paires (même chiffre/figure) sont défaussées automatiquement.<br/>
            • À ton tour, clique sur une carte face cachée dans l'éventail de ton voisin pour la piocher. Le dernier joueur qui reste avec le <strong>V♠</strong> en main a perdu !
          </div>

          <div class="jc-rule-item" style="--rc:#38bdf8;">
            <strong>♣️ 4. Belote Classique (2v2 · 32 cartes)</strong>
            • <strong>Enchères :</strong> 5 cartes + 1 retourne au centre. <strong>Tour 1 :</strong> prends à la couleur de la retourne (ou passe). <strong>Tour 2 :</strong> choisis une autre couleur d'atout (ou passe → nouvelle donne).<br/>
            • <strong>Points Atout :</strong> V (20), 9 (14), A (11), 10 (10), R (4), D (3), 8 (0), 7 (0).<br/>
            • <strong>Points Hors Atout :</strong> A (11), 10 (10), R (4), D (3), V (2), 9/8/7 (0).<br/>
            • <strong>Règles de jeu :</strong> obligation de fournir la couleur demandée ; si tu n'en as pas, obligation de <strong>couper à l'atout</strong> (sauf si ton partenaire est maître du pli) et de <strong>surcouper</strong> si possible.<br/>
            • <strong>Bonus :</strong> Dernier pli = <strong>+10 (Dix de Der)</strong> • Roi + Dame d'atout = <strong>+20 (Belote-Rebelote)</strong> • Tous les plis = <strong>Capot (252 pts)</strong>. L'équipe qui prend doit faire plus de la moitié des points, sinon elle est <strong>dedans (162 pts aux adversaires)</strong> !
          </div>
        </div>
      </div>
    </div>
  `;

  const shellEl = container.querySelector("#jc-shell");
  const root = container.querySelector("#jc-root");
  const rulesModal = container.querySelector("#jc-rules-modal");

  container.querySelector("#jc-rules-close").addEventListener("click", () => rulesModal.classList.add("hidden"));
  rulesModal.addEventListener("click", (e) => { if (e.target === rulesModal) rulesModal.classList.add("hidden"); });

  function toggleFullscreen() {
    if (!document.fullscreenElement) shellEl.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  function cloneState(st) { return JSON.parse(JSON.stringify(st)); }

  function canControlPlayer(st, pid) {
    if (!st || !pid) return false;
    if (pid === ctx.myId) return true;
    const p = st.players?.[pid];
    if (p && !p.isBot && !ctx.getPlayers()[pid] && ctx.isHost()) return true;
    return false;
  }

  // =========================================================
  // DÉMARRAGE DES 4 JEUX
  // =========================================================
  function buildRoster(minPlayers, maxPlayers, forceExact4 = false) {
    const humans = Object.values(ctx.getPlayers()).slice(0, maxPlayers);
    const playersObj = {};
    const order = [];

    humans.forEach((p) => {
      playersObj[p.id] = { id: p.id, name: p.name, color: p.color, avatar: p.avatar || "", isBot: false };
      order.push(p.id);
    });

    let neededBots = 0;
    if (forceExact4) {
      neededBots = Math.max(0, 4 - order.length);
    } else if (cfgBots > 0) {
      neededBots = Math.min(maxPlayers - order.length, cfgBots);
    } else if (order.length < minPlayers) {
      neededBots = minPlayers - order.length;
    }

    for (let i = 0; i < neededBots; i++) {
      const bp = BOT_POOL[i % BOT_POOL.length];
      const bid = `jcbot_${i + 1}`;
      playersObj[bid] = { id: bid, name: bp.name, color: bp.color, avatar: "", isBot: true };
      order.push(bid);
    }
    return { playersObj, order };
  }

  async function startModeGame(preserveRoles = null) {
    if (!ctx.isHost()) return;
    const now = serverNow();
    publishedMatchId = null;
    selectedIds = [];
    clearTimeout(botTimer);
    clearTimeout(resolveTimer);

    // --- 1. PRÉSIDENT (TROUDUC) ---
    if (cfgMode === "president") {
      const { playersObj, order } = preserveRoles
        ? { playersObj: preserveRoles.players, order: preserveRoles.order }
        : buildRoster(3, 8, false);
      const shuffledOrder = preserveRoles ? [...order] : shuffle(order);
      const deck = buildDeck(RANKS_52);
      const hands = {};
      shuffledOrder.forEach((id) => { hands[id] = []; });
      deck.forEach((c, idx) => hands[shuffledOrder[idx % shuffledOrder.length]].push(c));

      let startIdx = 0;
      let swapLog = "";

      if (preserveRoles?.finishOrder?.length >= 2) {
        const fo = preserveRoles.finishOrder;
        const presId = fo[0];
        const trouId = fo[fo.length - 1];
        const giveCount = fo.length >= 4 ? 2 : 1;
        // Trouduc donne ses meilleures cartes, Président renvoie ses plus faibles
        hands[trouId].sort((a, b) => PRES_POWER[b.r] - PRES_POWER[a.r]);
        hands[presId].sort((a, b) => PRES_POWER[a.r] - PRES_POWER[b.r]);
        const bestFromTrou = hands[trouId].splice(0, giveCount);
        const worstFromPres = hands[presId].splice(0, giveCount);
        hands[presId].push(...bestFromTrou);
        hands[trouId].push(...worstFromPres);
        startIdx = Math.max(0, shuffledOrder.indexOf(trouId));
        swapLog = ` 👑 Échange : ${playersObj[trouId].name} (Trouduc) donne ${bestFromTrou.map(cardLabelFr).join(" ")} à ${playersObj[presId].name} (Président) !`;
      } else {
        // Qui a le 3 de Trèfle commence
        const holder = shuffledOrder.findIndex((id) => hands[id].some((c) => c.s === "c" && c.r === "3"));
        if (holder >= 0) startIdx = holder;
      }

      await ctx.setData("", {
        matchId: now,
        mode: "president",
        phase: "playing",
        order: shuffledOrder,
        players: playersObj,
        hands,
        prevRoles: preserveRoles?.roles || {},
        turnIndex: startIdx,
        pile: [],
        pileCount: 0,
        pileRank: null,
        lastPlayPid: null,
        passedIds: [],
        finishOrder: [],
        lastLog: {
          id: `lg_${now}`,
          sound: "play",
          text: `👑 Président lancé (${shuffledOrder.length} joueurs) !${swapLog} ${playersObj[shuffledOrder[startIdx]].name} entame.`
        }
      });
      return;
    }

    // --- 2. BATAILLE ---
    if (cfgMode === "bataille") {
      const { playersObj, order } = buildRoster(2, 6, false);
      const ranks = cfgBatDeck === 32 ? RANKS_32 : RANKS_52;
      const deck = buildDeck(ranks);
      const stacks = {};
      order.forEach((id) => { stacks[id] = []; });
      deck.forEach((c, i) => stacks[order[i % order.length]].push(c));

      await ctx.setData("", {
        matchId: now,
        mode: "bataille",
        phase: "playing",
        batDeckSize: cfgBatDeck,
        order,
        players: playersObj,
        stacks,
        step: "ready",      // "ready" | "reveal" | "war_ready"
        contenders: [...order],
        flipped: {},        // { pid: card }
        warPot: [],
        roundNum: 1,
        winnerId: null,
        lastLog: {
          id: `lg_${now}`,
          sound: "play",
          text: `⚔️ Bataille (${ranks.length * 4} cartes) ! Cliquez sur « Retourner ma carte » !`
        }
      });
      return;
    }

    // --- 3. VALET DE PIQUE (POUILLEUX) ---
    if (cfgMode === "valetpique") {
      const { playersObj, order } = buildRoster(2, 6, false);
      const shuffledOrder = shuffle(order);
      // 49 cartes : on retire J♥, J♦, J♣ -> seul J♠ reste célibataire !
      const deck = buildDeck(RANKS_52, (s, r) => r === "J" && s !== "s");
      const hands = {};
      shuffledOrder.forEach((id) => { hands[id] = []; });
      deck.forEach((c, i) => hands[shuffledOrder[i % shuffledOrder.length]].push(c));

      let totalDropped = 0;
      const safeOrder = [];
      shuffledOrder.forEach((id) => {
        const res = stripAllPairs(hands[id]);
        hands[id] = res.kept;
        totalDropped += res.dropped.length / 2;
        if (hands[id].length === 0) safeOrder.push(id);
      });

      const alive = shuffledOrder.filter((id) => hands[id].length > 0);
      const startIdx = shuffledOrder.indexOf(alive[0] || shuffledOrder[0]);

      await ctx.setData("", {
        matchId: now,
        mode: "valetpique",
        phase: alive.length <= 1 ? "ended" : "playing",
        order: shuffledOrder,
        players: playersObj,
        hands,
        safeOrder,
        loserId: alive.length === 1 ? alive[0] : null,
        turnIndex: startIdx >= 0 ? startIdx : 0,
        lastPair: null,
        lastLog: {
          id: `lg_${now}`,
          sound: "pair",
          text: `🃏 Valet de Pique ! ${totalDropped} paires défaussées au départ. ${playersObj[shuffledOrder[startIdx]].name} pioche chez son voisin !`
        }
      });
      return;
    }

    // --- 4. BELOTE CLASSIQUE (2v2 · 4 JOUEURS) ---
    if (cfgMode === "belote") {
      const { playersObj, order } = buildRoster(4, 4, true);
      // Équipes alternées autour de la table : 0 & 2 = Équipe A (🟠), 1 & 3 = Équipe B (🩵)
      order.forEach((pid, idx) => {
        playersObj[pid].team = idx % 2 === 0 ? "A" : "B";
      });
      const dealState = createBeloteDealState({
        matchId: now,
        order,
        playersObj,
        dealerIdx: 0,
        targetScore: cfgBelTarget,
        teamScore: { A: 0, B: 0 },
        dealNum: 1
      });
      await ctx.setData("", dealState);
    }
  }

  function createBeloteDealState({ matchId, order, playersObj, dealerIdx, targetScore, teamScore, dealNum }) {
    const deck = buildDeck(RANKS_32);
    const hands = {};
    order.forEach((pid) => { hands[pid] = deck.splice(0, 5); });
    const retourne = deck.pop();
    const firstBidder = (dealerIdx + 1) % 4;
    const now = serverNow();

    return {
      matchId,
      mode: "belote",
      phase: "playing",
      belPhase: "bid1", // "bid1" | "bid2" | "play" | "deal_summary"
      order,
      players: playersObj,
      dealerIdx,
      turnIndex: firstBidder,
      bidPasses: 0,
      hands,
      talon: deck, // 11 cartes restantes
      retourne,
      trump: null,
      takerId: null,
      takerTeam: null,
      trick: [],
      trickNum: 1,
      dealPts: { A: 0, B: 0 },
      tricksWon: { A: 0, B: 0 },
      beloteHolder: null, // pid qui possède R+D d'atout
      beloteCount: 0,     // 0 -> 1 (Belote!) -> 2 (Rebelote +20!)
      beloteTeam: null,
      teamScore,
      targetScore,
      dealNum,
      dealSummary: null,
      winnerTeam: null,
      lastLog: {
        id: `lg_${now}`,
        sound: "play",
        text: `♣️ Donne #${dealNum} — Retourne : ${cardLabelFr(retourne)}. ${playersObj[order[firstBidder]].name} parle (Tour 1).`
      }
    };
  }

  // =========================================================
  // ACTIONS : 👑 PRÉSIDENT (TROUDUC)
  // =========================================================
  function presidentPlayableGroups(hand, st) {
    const reqCount = st.pileCount || 0;
    const minPow = st.pileRank ? PRES_POWER[st.pileRank] : -1;
    const byRank = {};
    (hand || []).forEach((c) => {
      if (!byRank[c.r]) byRank[c.r] = [];
      byRank[c.r].push(c);
    });
    const res = [];
    Object.entries(byRank).forEach(([r, cards]) => {
      if (reqCount === 0) {
        for (let k = 1; k <= cards.length; k++) res.push({ r, cards: cards.slice(0, k) });
      } else if (cards.length >= reqCount && PRES_POWER[r] >= minPow) {
        res.push({ r, cards: cards.slice(0, reqCount) });
      }
    });
    return res;
  }

  function presidentNextActiveIdx(st, fromIdx, skipPassed = true) {
    const n = st.order.length;
    const finished = new Set(st.finishOrder || []);
    const passed = new Set(st.passedIds || []);
    for (let step = 1; step <= n; step++) {
      const idx = (fromIdx + step) % n;
      const pid = st.order[idx];
      if (finished.has(pid)) continue;
      if (skipPassed && passed.has(pid)) continue;
      return idx;
    }
    return -1;
  }

  async function presPlayCards(cards, byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.mode !== "president" || st0.phase !== "playing" || !cards?.length) return;
    const pid = st0.order[st0.turnIndex];
    if (!byBot && (actionLock || !canControlPlayer(st0, pid))) return;

    const r = cards[0].r;
    if (!cards.every((c) => c.r === r)) return;
    if (st0.pileCount > 0 && cards.length !== st0.pileCount) return;
    if (st0.pileRank && PRES_POWER[r] < PRES_POWER[st0.pileRank]) return;

    if (!byBot) { actionLock = true; setTimeout(() => { actionLock = false; }, 220); }
    selectedIds = [];

    const st = cloneState(st0);
    const idSet = new Set(cards.map((c) => c.id));
    st.hands[pid] = (st.hands[pid] || []).filter((c) => !idSet.has(c.id));
    st.pile = cards;
    st.pileCount = cards.length;
    st.pileRank = r;
    st.lastPlayPid = pid;
    if (!Array.isArray(st.finishOrder)) st.finishOrder = [];
    if (!Array.isArray(st.passedIds)) st.passedIds = [];

    const p = st.players[pid];
    const now = serverNow();
    let msg = `👑 ${p.name} pose ${cards.map(cardLabelFr).join(" ")}`;
    let snd = "play";

    if (st.hands[pid].length === 0 && !st.finishOrder.includes(pid)) {
      st.finishOrder.push(pid);
      msg += ` — 🏁 FINI #${st.finishOrder.length} !`;
      snd = "win";
    }

    // Fin de manche si 1 seul joueur encore en jeu
    const remaining = st.order.filter((id) => !st.finishOrder.includes(id));
    if (remaining.length <= 1) {
      if (remaining.length === 1) st.finishOrder.push(remaining[0]);
      st.phase = "ended";
      st.lastLog = { id: `lg_${now}`, sound: "win", text: `🏆 Manche terminée ! ${st.players[st.finishOrder[0]].name} est PRÉSIDENT !` };
      await ctx.setData("", st);
      return;
    }

    // Un 2 (ou un carré de 4 cartes) vide le tas et redonne la main !
    const clearsPile = r === "2" || cards.length === 4;
    if (clearsPile) {
      st.pile = [];
      st.pileCount = 0;
      st.pileRank = null;
      st.passedIds = [];
      snd = "bomb";
      if (!st.finishOrder.includes(pid)) {
        st.turnIndex = st.order.indexOf(pid);
        msg += ` 💥 TAPIS VIDÉ — ${p.name} relance !`;
      } else {
        st.turnIndex = presidentNextActiveIdx(st, st.turnIndex, false);
        msg += ` 💥 TAPIS VIDÉ !`;
      }
    } else {
      const nxt = presidentNextActiveIdx(st, st.turnIndex, true);
      if (nxt === -1 || st.order[nxt] === pid) {
        st.pile = [];
        st.pileCount = 0;
        st.pileRank = null;
        st.passedIds = [];
        st.turnIndex = presidentNextActiveIdx(st, st.turnIndex, false);
      } else {
        st.turnIndex = nxt;
      }
    }

    st.lastLog = { id: `lg_${now}`, sound: snd, text: msg };
    await ctx.setData("", st);
  }

  async function presPass(byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.mode !== "president" || st0.phase !== "playing" || !st0.pileCount) return;
    const pid = st0.order[st0.turnIndex];
    if (!byBot && (actionLock || !canControlPlayer(st0, pid))) return;

    selectedIds = [];
    const st = cloneState(st0);
    if (!Array.isArray(st.passedIds)) st.passedIds = [];
    if (!st.passedIds.includes(pid)) st.passedIds.push(pid);

    const activeNotPassed = st.order.filter((id) => !(st.finishOrder || []).includes(id) && !st.passedIds.includes(id));
    const now = serverNow();

    // Si tout le monde sauf le dernier poseur (ou tous) a passé -> tapis vidé !
    if (activeNotPassed.length === 0 || (activeNotPassed.length === 1 && activeNotPassed[0] === st.lastPlayPid)) {
      const leadId = activeNotPassed[0] || st.order[presidentNextActiveIdx(st, st.turnIndex, false)];
      st.pile = [];
      st.pileCount = 0;
      st.pileRank = null;
      st.passedIds = [];
      st.turnIndex = Math.max(0, st.order.indexOf(leadId));
      st.lastLog = {
        id: `lg_${now}`,
        sound: "pass",
        text: `⏭️ ${st.players[pid].name} passe — pli remporté par ${st.players[leadId]?.name || "?"} qui relance !`
      };
    } else {
      st.turnIndex = presidentNextActiveIdx(st, st.turnIndex, true);
      st.lastLog = {
        id: `lg_${now}`,
        sound: "pass",
        text: `⏭️ ${st.players[pid].name} passe.`
      };
    }
    await ctx.setData("", st);
  }

  // =========================================================
  // ACTIONS : ⚔️ BATAILLE
  // =========================================================
  async function batFlipMyCard(pidOverride = null) {
    const st0 = latestState;
    if (!st0 || st0.mode !== "bataille" || st0.phase !== "playing") return;
    if (st0.step !== "ready" && st0.step !== "war_ready") return;
    const pid = pidOverride || ctx.myId;
    const contenders = Array.isArray(st0.contenders) ? st0.contenders : [];
    if (!contenders.includes(pid) || st0.flipped?.[pid]) return;

    const myStack = Array.isArray(st0.stacks?.[pid]) ? [...st0.stacks[pid]] : [];
    if (myStack.length === 0) return;

    const st = cloneState(st0);
    if (!st.flipped) st.flipped = {};
    if (!Array.isArray(st.warPot)) st.warPot = [];

    // En cas de BATAILLE : 1 carte face cachée (si >= 2 cartes) + 1 face visible
    if (st.step === "war_ready" && st.stacks[pid].length >= 2) {
      st.warPot.push(st.stacks[pid].shift());
    }
    const faceCard = st.stacks[pid].shift();
    st.flipped[pid] = faceCard;

    const allFlipped = contenders.every((id) => Boolean(st.flipped[id]) || (st.stacks?.[id]?.length || 0) === 0);
    if (allFlipped) {
      st.step = "reveal";
    }
    await ctx.setData("", st);
  }

  async function resolveBatailleReveal() {
    const st0 = latestState;
    if (!ctx.isHost() || !st0 || st0.mode !== "bataille" || st0.phase !== "playing" || st0.step !== "reveal") return;

    const st = cloneState(st0);
    const flippedEntries = Object.entries(st.flipped || {}).filter(([, c]) => Boolean(c));
    if (flippedEntries.length === 0) return;

    const pot = [...(st.warPot || []), ...flippedEntries.map(([, c]) => c)];
    const maxPow = Math.max(...flippedEntries.map(([, c]) => BAT_POWER[c.r]));
    const winners = flippedEntries.filter(([, c]) => BAT_POWER[c.r] === maxPow).map(([id]) => id);
    const now = serverNow();

    // Égalité -> BATAILLE ! (parmi ceux qui ont encore au moins 1 carte)
    if (winners.length > 1) {
      const canFight = winners.filter((id) => (st.stacks?.[id]?.length || 0) > 0);
      if (canFight.length >= 2) {
        st.warPot = pot;
        st.contenders = canFight;
        st.flipped = {};
        st.step = "war_ready";
        st.lastLog = {
          id: `lg_${now}`,
          sound: "war",
          text: `🔥 BATAILLE ! (${canFight.map((id) => st.players[id].name).join(" vs ")}) — ${pot.length} cartes en jeu !`
        };
        await ctx.setData("", st);
        return;
      }
    }

    const winId = winners[0];
    if (!Array.isArray(st.stacks[winId])) st.stacks[winId] = [];
    st.stacks[winId].push(...shuffle(pot));

    const alive = st.order.filter((id) => (st.stacks?.[id]?.length || 0) > 0);
    st.warPot = [];
    st.flipped = {};
    st.roundNum = (st.roundNum || 1) + 1;

    if (alive.length <= 1) {
      st.phase = "ended";
      st.winnerId = alive[0] || winId;
      st.step = "ended";
      st.lastLog = {
        id: `lg_${now}`,
        sound: "win",
        text: `🏆 ${st.players[st.winnerId].name} rafle tout le paquet et GAGNE LA BATAILLE !`
      };
    } else {
      st.contenders = alive;
      st.step = "ready";
      st.lastLog = {
        id: `lg_${now}`,
        sound: "play",
        text: `⚔️ ${st.players[winId].name} remporte le pli (+${pot.length} cartes) !`
      };
    }
    await ctx.setData("", st);
  }

  // =========================================================
  // ACTIONS : 🃏 VALET DE PIQUE (POUILLEUX)
  // =========================================================
  function vpFindDonorId(st, drawerPid) {
    const order = st.order || [];
    const idx = order.indexOf(drawerPid);
    for (let step = 1; step < order.length; step++) {
      const cand = order[(idx + step) % order.length];
      if ((st.hands?.[cand]?.length || 0) > 0) return cand;
    }
    return null;
  }

  async function vpPickFromNeighbor(donorPid, cardIndex, byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.mode !== "valetpique" || st0.phase !== "playing") return;
    const pid = st0.order[st0.turnIndex];
    if (!byBot && (actionLock || !canControlPlayer(st0, pid))) return;

    const realDonor = vpFindDonorId(st0, pid);
    if (!realDonor || realDonor !== donorPid) return;
    const donorHand0 = st0.hands?.[donorPid] || [];
    if (donorHand0.length === 0) return;

    if (!byBot) { actionLock = true; setTimeout(() => { actionLock = false; }, 260); }

    const st = cloneState(st0);
    const pickIdx = Math.max(0, Math.min(st.hands[donorPid].length - 1, Number(cardIndex) || 0));
    const [picked] = st.hands[donorPid].splice(pickIdx, 1);
    if (!Array.isArray(st.hands[pid])) st.hands[pid] = [];
    st.hands[pid].push(picked);

    const { kept, dropped } = stripAllPairs(st.hands[pid]);
    st.hands[pid] = kept;

    if (!Array.isArray(st.safeOrder)) st.safeOrder = [];
    if (st.hands[donorPid].length === 0 && !st.safeOrder.includes(donorPid)) st.safeOrder.push(donorPid);
    if (st.hands[pid].length === 0 && !st.safeOrder.includes(pid)) st.safeOrder.push(pid);

    const alive = st.order.filter((id) => (st.hands?.[id]?.length || 0) > 0);
    const now = serverNow();

    if (alive.length <= 1) {
      const loserId = alive[0] || pid;
      st.phase = "ended";
      st.loserId = loserId;
      st.lastPair = dropped.length >= 2 ? dropped.slice(0, 2) : null;
      st.lastLog = {
        id: `lg_${now}`,
        sound: "fail",
        text: `🤡 POUILLEUX ! ${st.players[loserId].name} reste avec le ♠ Valet de Pique !`
      };
      await ctx.setData("", st);
      return;
    }

    // Prochain joueur actif dans l'ordre
    let nextIdx = st.turnIndex;
    for (let step = 1; step <= st.order.length; step++) {
      const ci = (st.turnIndex + step) % st.order.length;
      if ((st.hands?.[st.order[ci]]?.length || 0) > 0) { nextIdx = ci; break; }
    }
    st.turnIndex = nextIdx;
    st.lastPair = dropped.length >= 2 ? dropped.slice(0, 2) : null;
    st.lastLog = {
      id: `lg_${now}`,
      sound: dropped.length >= 2 ? "pair" : "play",
      text: dropped.length >= 2
        ? `✨ ${st.players[pid].name} pioche chez ${st.players[donorPid].name} et défausse une paire de ${rLabel(dropped[0].r)} !`
        : `🃏 ${st.players[pid].name} pioche 1 carte chez ${st.players[donorPid].name}...`
    };
    await ctx.setData("", st);
  }

  // =========================================================
  // ACTIONS : ♣️ BELOTE CLASSIQUE (2v2)
  // =========================================================
  async function beloteBid(takeSuit = null, byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.mode !== "belote" || st0.phase !== "playing") return;
    if (st0.belPhase !== "bid1" && st0.belPhase !== "bid2") return;
    const pid = st0.order[st0.turnIndex];
    if (!byBot && (actionLock || !canControlPlayer(st0, pid))) return;

    const st = cloneState(st0);
    const p = st.players[pid];
    const now = serverNow();

    if (takeSuit) {
      // Contrat pris ! Distribue le reste du talon (preneur = retourne + 2, autres = 3)
      st.trump = takeSuit;
      st.takerId = pid;
      st.takerTeam = p.team;
      st.belPhase = "play";
      st.turnIndex = (st.dealerIdx + 1) % 4;

      const talon = Array.isArray(st.talon) ? [...st.talon] : [];
      if (st.retourne) st.hands[pid].push(st.retourne);
      st.order.forEach((id) => {
        const need = id === pid ? 2 : 3;
        for (let k = 0; k < need; k++) {
          if (talon.length > 0) st.hands[id].push(talon.pop());
        }
      });
      st.talon = [];
      st.retourne = null;

      // Détecte Belote-Rebelote (Roi + Dame d'atout dans une même main)
      st.beloteHolder = null;
      st.beloteCount = 0;
      st.beloteTeam = null;
      st.order.forEach((id) => {
        const h = st.hands[id] || [];
        if (h.some((c) => c.s === takeSuit && c.r === "K") && h.some((c) => c.s === takeSuit && c.r === "Q")) {
          st.beloteHolder = id;
          st.beloteTeam = st.players[id].team;
        }
      });

      const sm = SUIT_BY_ID[takeSuit];
      st.lastLog = {
        id: `lg_${now}`,
        sound: "bomb",
        text: `♣️ ${p.name} PREND à ${sm.sym} ${sm.name} ! ${st.players[st.order[st.turnIndex]].name} entame le 1ᵉʳ pli.`
      };
      await ctx.setData("", st);
      return;
    }

    // Passe
    st.bidPasses = (st.bidPasses || 0) + 1;
    if (st.belPhase === "bid1" && st.bidPasses >= 4) {
      st.belPhase = "bid2";
      st.bidPasses = 0;
      st.turnIndex = (st.dealerIdx + 1) % 4;
      st.lastLog = {
        id: `lg_${now}`,
        sound: "pass",
        text: `⏭️ Personne ne prend à la retourne — Tour 2 (atout libre) ! ${st.players[st.order[st.turnIndex]].name} parle.`
      };
      await ctx.setData("", st);
      return;
    }

    if (st.belPhase === "bid2" && st.bidPasses >= 4) {
      // Personne n'a pris aux 2 tours -> nouvelle donne au donneur suivant !
      const fresh = createBeloteDealState({
        matchId: st.matchId,
        order: st.order,
        playersObj: st.players,
        dealerIdx: (st.dealerIdx + 1) % 4,
        targetScore: st.targetScore,
        teamScore: st.teamScore,
        dealNum: (st.dealNum || 1) + 1
      });
      fresh.lastLog.text = `🔄 Personne n'a pris — nouvelle donne ! Retourne : ${cardLabelFr(fresh.retourne)}.`;
      await ctx.setData("", fresh);
      return;
    }

    st.turnIndex = (st.turnIndex + 1) % 4;
    st.lastLog = {
      id: `lg_${now}`,
      sound: "pass",
      text: `⏭️ ${p.name} passe — à ${st.players[st.order[st.turnIndex]].name}.`
    };
    await ctx.setData("", st);
  }

  async function belotePlayCard(card, byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.mode !== "belote" || st0.phase !== "playing" || st0.belPhase !== "play") return;
    if ((st0.trick || []).length >= 4) return;
    const pid = st0.order[st0.turnIndex];
    if (!byBot && (actionLock || !canControlPlayer(st0, pid))) return;

    const hand0 = st0.hands?.[pid] || [];
    const p = st0.players[pid];
    const legal = beloteLegalCards(hand0, st0.trick || [], st0.trump, p.team);
    if (!legal.some((c) => c.id === card.id)) return;

    if (!byBot) { actionLock = true; setTimeout(() => { actionLock = false; }, 220); }

    const st = cloneState(st0);
    st.hands[pid] = (st.hands[pid] || []).filter((c) => c.id !== card.id);
    if (!Array.isArray(st.trick)) st.trick = [];
    st.trick.push({ pid, team: p.team, card });

    const now = serverNow();
    let msg = `♣️ ${p.name} joue ${cardLabelFr(card)}`;
    let snd = "play";

    // Annonce automatique Belote / Rebelote !
    if (st.beloteHolder === pid && card.s === st.trump && (card.r === "K" || card.r === "Q")) {
      st.beloteCount = (st.beloteCount || 0) + 1;
      if (st.beloteCount === 1) { msg += " — 📣 BELOTE !"; snd = "belote"; }
      else if (st.beloteCount === 2) { msg += " — 📣 REBELOTE (+20 pts) !"; snd = "belote"; }
    }

    if (st.trick.length < 4) {
      st.turnIndex = (st.turnIndex + 1) % 4;
    } else {
      const winPlay = beloteWinningPlay(st.trick, st.trump);
      msg += ` → Pli pour ${st.players[winPlay.pid].name} !`;
    }
    st.lastLog = { id: `lg_${now}`, sound: snd, text: msg };
    await ctx.setData("", st);
  }

  async function resolveBeloteTrick() {
    const st0 = latestState;
    if (!ctx.isHost() || !st0 || st0.mode !== "belote" || st0.phase !== "playing" || st0.belPhase !== "play") return;
    if (!Array.isArray(st0.trick) || st0.trick.length < 4) return;

    const st = cloneState(st0);
    const winPlay = beloteWinningPlay(st.trick, st.trump);
    const winTeam = winPlay.team;
    const isLastTrick = (st.trickNum || 1) >= 8;
    const pts = st.trick.reduce((s, pl) => s + beloteCardPts(pl.card, st.trump), 0) + (isLastTrick ? 10 : 0);

    st.dealPts[winTeam] = (st.dealPts[winTeam] || 0) + pts;
    st.tricksWon[winTeam] = (st.tricksWon[winTeam] || 0) + 1;
    st.trick = [];

    const now = serverNow();

    if (!isLastTrick) {
      st.trickNum = (st.trickNum || 1) + 1;
      st.turnIndex = st.order.indexOf(winPlay.pid);
      st.lastLog = {
        id: `lg_${now}`,
        sound: "play",
        text: `✨ ${st.players[winPlay.pid].name} (${winTeam === "A" ? "🟠 Éq.1" : "🩵 Éq.2"}) remporte le pli (+${pts} pts) et entame !`
      };
      await ctx.setData("", st);
      return;
    }

    // Fin de la donne (8 plis joués) -> calcul officiel contrat / chute / capot / Belote
    const takerT = st.takerTeam;
    const defT = takerT === "A" ? "B" : "A";
    const belBonusA = (st.beloteCount >= 2 && st.beloteTeam === "A") ? 20 : 0;
    const belBonusB = (st.beloteCount >= 2 && st.beloteTeam === "B") ? 20 : 0;
    const belBonus = { A: belBonusA, B: belBonusB };

    let scoreA = 0, scoreB = 0;
    let verdict = "";

    if (st.tricksWon.A === 8) {
      scoreA = 252 + belBonusA; scoreB = belBonusB;
      verdict = `🔥 CAPOT de l'Équipe 1 (+${scoreA} pts) !`;
    } else if (st.tricksWon.B === 8) {
      scoreB = 252 + belBonusB; scoreA = belBonusA;
      verdict = `🔥 CAPOT de l'Équipe 2 (+${scoreB} pts) !`;
    } else {
      const takerTotal = st.dealPts[takerT] + belBonus[takerT];
      const defTotal = st.dealPts[defT] + belBonus[defT];
      if (takerTotal > defTotal) {
        scoreA = st.dealPts.A + belBonusA;
        scoreB = st.dealPts.B + belBonusB;
        verdict = `✅ Contrat réussi pour ${takerT === "A" ? "Équipe 1" : "Équipe 2"} (${scoreA} – ${scoreB}) !`;
      } else {
        // CHUTE (DEDANS) !
        if (takerT === "A") { scoreA = belBonusA; scoreB = 162 + belBonusB; }
        else { scoreB = belBonusB; scoreA = 162 + belBonusA; }
        verdict = `💥 DEDANS ! ${takerT === "A" ? "Équipe 1" : "Équipe 2"} chute — 162 pts aux défenseurs !`;
      }
    }

    st.teamScore.A = (st.teamScore.A || 0) + scoreA;
    st.teamScore.B = (st.teamScore.B || 0) + scoreB;
    st.dealSummary = { scoreA, scoreB, verdict };

    const target = st.targetScore || 501;
    const finishedMatch = target <= 1 || st.teamScore.A >= target || st.teamScore.B >= target;

    if (finishedMatch && st.teamScore.A !== st.teamScore.B) {
      st.phase = "ended";
      st.belPhase = "ended";
      st.winnerTeam = st.teamScore.A > st.teamScore.B ? "A" : "B";
      st.lastLog = { id: `lg_${now}`, sound: "win", text: `🏆 ${verdict} VICTOIRE FINALE ${st.winnerTeam === "A" ? "ÉQUIPE 1" : "ÉQUIPE 2"} !` };
    } else {
      st.belPhase = "deal_summary";
      st.lastLog = { id: `lg_${now}`, sound: "pair", text: verdict };
    }
    await ctx.setData("", st);
  }

  async function nextBeloteDeal() {
    const st = latestState;
    if (!ctx.isHost() || !st || st.mode !== "belote") return;
    const fresh = createBeloteDealState({
      matchId: st.matchId,
      order: st.order,
      playersObj: st.players,
      dealerIdx: (st.dealerIdx + 1) % 4,
      targetScore: st.targetScore,
      teamScore: st.teamScore,
      dealNum: (st.dealNum || 1) + 1
    });
    await ctx.setData("", fresh);
  }

  // =========================================================
  // PILOTAGE DES BOTS IA & RÉSOLUTIONS AUTO CÔTÉ HÔTE
  // =========================================================
  function scheduleHostAutomation(st) {
    clearTimeout(botTimer);
    clearTimeout(resolveTimer);
    if (!ctx.isHost() || !st || st.phase !== "playing") return;

    // 1. PRÉSIDENT BOT
    if (st.mode === "president") {
      const pid = st.order?.[st.turnIndex];
      const p = st.players?.[pid];
      if (!p || !p.isBot) return;
      botTimer = setTimeout(() => {
        const s = latestState;
        if (!s || s.phase !== "playing" || s.order?.[s.turnIndex] !== pid) return;
        const groups = presidentPlayableGroups(s.hands?.[pid] || [], s);
        if (groups.length === 0) { presPass(true); return; }
        // Pose le plus petit coup possible (privilégie les paires/brelans quand il entame)
        groups.sort((a, b) => (s.pileCount === 0 ? (b.cards.length - a.cards.length) : 0) || (PRES_POWER[a.r] - PRES_POWER[b.r]));
        presPlayCards(groups[0].cards, true);
      }, 780);
      return;
    }

    // 2. BATAILLE BOTS + RÉSOLUTION DU PLI
    if (st.mode === "bataille") {
      if (st.step === "reveal") {
        resolveTimer = setTimeout(() => resolveBatailleReveal(), 1150);
        return;
      }
      if (st.step === "ready" || st.step === "war_ready") {
        const pendingBot = (st.contenders || []).find((id) => st.players?.[id]?.isBot && !st.flipped?.[id] && (st.stacks?.[id]?.length || 0) > 0);
        if (pendingBot) {
          botTimer = setTimeout(() => batFlipMyCard(pendingBot), 520);
        }
      }
      return;
    }

    // 3. VALET DE PIQUE BOT
    if (st.mode === "valetpique") {
      const pid = st.order?.[st.turnIndex];
      const p = st.players?.[pid];
      if (!p || !p.isBot) return;
      botTimer = setTimeout(() => {
        const s = latestState;
        if (!s || s.phase !== "playing" || s.order?.[s.turnIndex] !== pid) return;
        const donor = vpFindDonorId(s, pid);
        const len = s.hands?.[donor]?.length || 0;
        if (donor && len > 0) {
          vpPickFromNeighbor(donor, Math.floor(Math.random() * len), true);
        }
      }, 850);
      return;
    }

    // 4. BELOTE BOTS + RÉSOLUTION DES PLIS DE 4 CARTES
    if (st.mode === "belote") {
      if (st.belPhase === "play" && (st.trick || []).length >= 4) {
        resolveTimer = setTimeout(() => resolveBeloteTrick(), 1350);
        return;
      }
      if (st.belPhase === "deal_summary") return;

      const pid = st.order?.[st.turnIndex];
      const p = st.players?.[pid];
      if (!p || !p.isBot) return;

      botTimer = setTimeout(() => {
        const s = latestState;
        if (!s || s.phase !== "playing" || s.order?.[s.turnIndex] !== pid) return;
        const hand = s.hands?.[pid] || [];

        if (s.belPhase === "bid1") {
          const ret = s.retourne;
          const str = beloteHandSuitStrength([...hand, ret], ret.s);
          beloteBid(str >= 40 ? ret.s : null, true);
        } else if (s.belPhase === "bid2") {
          const otherSuits = SUITS.map((x) => x.id).filter((id) => id !== s.retourne?.s);
          let bestS = null, bestStr = 0;
          otherSuits.forEach((su) => {
            const sc = beloteHandSuitStrength(hand, su);
            if (sc > bestStr) { bestStr = sc; bestS = su; }
          });
          beloteBid(bestStr >= 38 ? bestS : null, true);
        } else if (s.belPhase === "play") {
          const legal = beloteLegalCards(hand, s.trick || [], s.trump, p.team);
          if (legal.length === 0) return;
          // Choisit une carte sensée : si maître ou peut gagner le pli joue fort, sinon défausse petit
          const sorted = [...legal].sort((a, b) => beloteCardPts(b, s.trump) - beloteCardPts(a, s.trump));
          const curWin = beloteWinningPlay(s.trick || [], s.trump);
          let pick = sorted[sorted.length - 1];
          if (!curWin) {
            pick = sorted[0];
          } else if (curWin.team !== p.team) {
            const leadSuit = s.trick[0].card.s;
            const winners = legal.filter((c) => beloteBeats(c, curWin.card, leadSuit, s.trump));
            if (winners.length > 0) {
              pick = winners.sort((a, b) => beloteCardPts(a, s.trump) - beloteCardPts(b, s.trump))[0];
            }
          }
          belotePlayCard(pick, true);
        }
      }, 820);
    }
  }

  // --- PUBLICATION DES SCORES DANS LE HUB ---
  function publishEndScore(st) {
    if (!ctx.isHost() || !st?.matchId || publishedMatchId === st.matchId) return;
    publishedMatchId = st.matchId;

    const humans = (st.order || []).map((id) => st.players?.[id]).filter((p) => p && !p.isBot);
    if (humans.length === 0) return;

    let winnerIds = new Set();
    let title = "♠️ Jeux de Cartes";
    let scoreLabel = "Victoire";
    let detail = GAMES_META[st.mode]?.name || "";

    if (st.mode === "president") {
      const presId = st.finishOrder?.[0];
      if (presId) winnerIds.add(presId);
      title = `👑 ${st.players[presId]?.name || "?"} (Président)`;
      scoreLabel = "Président";
    } else if (st.mode === "bataille") {
      if (st.winnerId) winnerIds.add(st.winnerId);
      title = `⚔️ ${st.players[st.winnerId]?.name || "?"}`;
      scoreLabel = `${st.roundNum || 1} plis`;
    } else if (st.mode === "valetpique") {
      st.order.forEach((id) => { if (id !== st.loserId) winnerIds.add(id); });
      title = `🃏 ${st.players[st.loserId]?.name || "?"} est Pouilleux !`;
      scoreLabel = "Valet de Pique";
    } else if (st.mode === "belote") {
      st.order.forEach((id) => { if (st.players[id]?.team === st.winnerTeam) winnerIds.add(id); });
      const winNames = st.order.filter((id) => winnerIds.has(id)).map((id) => st.players[id].name).join(" & ");
      title = `♣️ ${winNames || (st.winnerTeam === "A" ? "Équipe 1" : "Équipe 2")}`;
      scoreLabel = `${st.teamScore.A} – ${st.teamScore.B}`;
    }

    ctx.publishScore?.(st.matchId, humans.map((h) => ({
      name: h.name,
      color: h.color,
      pts: winnerIds.has(h.id) ? 1 : 0,
      wins: winnerIds.has(h.id) ? 1 : 0,
      games: 1
    })), { title, scoreLabel, detail, sortValue: serverNow() });

    if (ctx.saveRecord) {
      humans.filter((h) => winnerIds.has(h.id)).forEach((w) => {
        const key = w.name.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 22) || w.id;
        const prev = allRecords[key] || { wins: 0 };
        const nextWins = (prev.wins || 0) + 1;
        ctx.saveRecord("jeuxcartes", key, {
          name: w.name, color: w.color, wins: nextWins,
          scoreLabel: `${nextWins} victoire${nextWins > 1 ? "s" : ""}`,
          sortValue: nextWins, ts: serverNow()
        });
      });
    }
  }

  // =========================================================
  // RENDU PRINCIPAL (LOBBY + LES 4 JEUX)
  // =========================================================
  function render() {
    const st = latestState;
    const isHost = ctx.isHost();

    if (st?.lastLog?.id && st.lastLog.id !== lastLogIdPlayed) {
      lastLogIdPlayed = st.lastLog.id;
      const snd = st.lastLog.sound;
      if (snd && typeof fx[snd] === "function") fx[snd]();
    }

    // === PHASE 1 : LOBBY DE SÉLECTION DU JEU ===
    if (!st || !st.phase || st.phase === "setup") {
      clearTimeout(botTimer);
      clearTimeout(resolveTimer);
      selectedIds = [];

      const humans = Object.values(ctx.getPlayers());
      const hof = Object.values(allRecords || {}).filter((r) => r && r.wins > 0).sort((a, b) => (b.wins || 0) - (a.wins || 0));
      const m = GAMES_META[cfgMode] || GAMES_META.president;

      root.innerHTML = `
        <div class="card jc-card-box">
          <div class="jc-topbar">
            <div>
              <strong style="color:#22c55e;font-size:1.15rem;">♠️ JEUX DE CARTES — PACK 4 CLASSIQUES</strong>
              <div style="font-size:0.78rem;color:#94a3b8;">Choisis ton jeu de cartes et installe-toi autour du tapis vert !</div>
            </div>
            <div class="jc-row">
              <button type="button" id="jc-fs-btn" class="btn-ghost btn-mini">⛶ Plein écran</button>
              <button type="button" id="jc-btn-rules" class="jc-info-btn" title="Règles des 4 jeux">i</button>
            </div>
          </div>

          ${isHost ? `
            <div class="jc-modes-grid">
              ${Object.values(GAMES_META).map((gm) => `
                <button type="button" class="jc-mode-card ${cfgMode === gm.id ? "active" : ""}" data-mode="${gm.id}">
                  <div style="font-size:1.55rem;line-height:1;">${gm.icon}</div>
                  <strong style="font-size:0.94rem;">${gm.name}</strong>
                  <small style="font-size:0.74rem;color:#94a3b8;line-height:1.3;">${gm.sub}</small>
                </button>
              `).join("")}
            </div>

            <div class="jc-row" style="justify-content:space-between;padding:10px 12px;border-radius:12px;background:rgba(8,12,24,0.92);border:1px solid rgba(255,255,255,0.12);">
              ${cfgMode === "bataille" ? `
                <div class="jc-row">
                  <strong style="font-size:0.79rem;color:#ffb703;">🃏 Paquet :</strong>
                  <button type="button" class="jc-chip ${cfgBatDeck === 32 ? "active" : ""}" data-bdeck="32">32 cartes (Express)</button>
                  <button type="button" class="jc-chip ${cfgBatDeck === 52 ? "active" : ""}" data-bdeck="52">52 cartes (Classique)</button>
                </div>
              ` : (cfgMode === "belote" ? `
                <div class="jc-row">
                  <strong style="font-size:0.79rem;color:#ffb703;">🎯 Objectif Belote :</strong>
                  <button type="button" class="jc-chip ${cfgBelTarget === 1 ? "active" : ""}" data-btarg="1">1 Manche Express</button>
                  <button type="button" class="jc-chip ${cfgBelTarget === 501 ? "active" : ""}" data-btarg="501">501 pts</button>
                  <button type="button" class="jc-chip ${cfgBelTarget === 1001 ? "active" : ""}" data-btarg="1001">1001 pts</button>
                </div>
              ` : `<span style="font-size:0.8rem;color:#cbd5e1;">👥 <strong>${humans.length}</strong> joueur${humans.length > 1 ? "s" : ""} présent${humans.length > 1 ? "s" : ""}</span>`)}

              ${cfgMode !== "belote" ? `
                <div class="jc-row">
                  <strong style="font-size:0.79rem;color:#ffb703;">🤖 Bots :</strong>
                  ${[0, 1, 2, 3, 4].map((b) => `<button type="button" class="jc-chip ${cfgBots === b ? "active" : ""}" data-bots="${b}">${b === 0 ? "Auto" : `+${b}`}</button>`).join("")}
                </div>
              ` : `<small style="color:#94a3b8;">Bots auto-ajoutés pour être 4 (2v2)</small>`}
            </div>

            <button type="button" id="jc-start" class="btn-primary" style="background:linear-gradient(135deg,#16a34a,#0284c7);padding:12px;font-size:0.96rem;">
              ${m.icon} LANCER : ${m.name.toUpperCase()}
            </button>
          ` : `
            <div style="text-align:center;padding:22px 10px;">
              <div style="font-size:2.4rem;margin-bottom:6px;">♠️♥️♦️♣️</div>
              <h3>En attente de l'hôte (👑)...</h3>
              <p class="subtitle">L'hôte choisit le jeu de cartes (Président, Bataille, Valet de Pique ou Belote).</p>
            </div>
          `}

          <div class="jc-hof">
            <strong style="color:#22c55e;font-size:0.9rem;">🏆 Rois du Tapis Vert (All-Time)</strong>
            ${hof.length > 0 ? hof.slice(0, 8).map((r, i) => `
              <div class="jc-hof-row">
                <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`))} <strong style="color:${r.color || "#fff"};">${ctx.esc(r.name)}</strong></span>
                <strong style="color:#facc15;">${r.wins} victoire${r.wins > 1 ? "s" : ""}</strong>
              </div>
            `).join("") : `<div style="font-size:0.8rem;color:#94a3b8;">Aucune victoire enregistrée encore — à toi de distribuer !</div>`}
          </div>
        </div>
      `;

      root.querySelector("#jc-fs-btn")?.addEventListener("click", toggleFullscreen);
      root.querySelector("#jc-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
      if (isHost) {
        root.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { cfgMode = b.dataset.mode; render(); }));
        root.querySelectorAll("[data-bots]").forEach((b) => b.addEventListener("click", () => { cfgBots = Number(b.dataset.bots); render(); }));
        root.querySelectorAll("[data-bdeck]").forEach((b) => b.addEventListener("click", () => { cfgBatDeck = Number(b.dataset.bdeck); render(); }));
        root.querySelectorAll("[data-btarg]").forEach((b) => b.addEventListener("click", () => { cfgBelTarget = Number(b.dataset.btarg); render(); }));
        root.querySelector("#jc-start")?.addEventListener("click", () => startModeGame(null));
      }
      return;
    }

    // === PHASE 2 & 3 : TABLE EN DIRECT ===
    const isEnded = st.phase === "ended";
    if (isEnded) publishEndScore(st);

    const gm = GAMES_META[st.mode] || GAMES_META.president;
    const order = Array.isArray(st.order) ? st.order : [];
    const amIn = order.includes(ctx.myId);
    const myIdx = amIn ? order.indexOf(ctx.myId) : 0;
    const rotated = myIdx > 0 ? [...order.slice(myIdx), ...order.slice(0, myIdx)] : [...order];
    const oppIds = amIn ? rotated.slice(1) : rotated;
    const seats = computeSeats(oppIds.map((id) => st.players?.[id]).filter(Boolean));

    const curPid = st.mode === "bataille" ? null : order[st.turnIndex];
    const isMyTurn = !isEnded && curPid && canControlPlayer(st, curPid);

    // --- CONTENU SPÉCIFIQUE PAR JEU (SIÈGES, CENTRE & MA MAIN) ---
    let seatsHtml = "";
    let centerHtml = "";
    let myDockHtml = "";
    let extraTopHtml = "";

    // =========================================================
    // 1. VUE PRÉSIDENT (TROUDUC)
    // =========================================================
    if (st.mode === "president") {
      const finished = st.finishOrder || [];
      const passed = st.passedIds || [];
      const myHand = [...(st.hands?.[ctx.myId] || [])].sort((a, b) => PRES_POWER[a.r] - PRES_POWER[b.r]);
      const myMap = new Map(myHand.map((c) => [c.id, c]));
      if (!isMyTurn) selectedIds = [];
      else selectedIds = selectedIds.filter((id) => myMap.has(id));

      const roleBadgeOf = (pid) => {
        const fi = finished.indexOf(pid);
        if (fi === 0) return "👑 Président";
        if (fi === order.length - 1) return "🚽 Trouduc";
        if (fi > 0) return `🏁 #${fi + 1}`;
        return st.prevRoles?.[pid] || "";
      };

      seatsHtml = seats.map(({ player: p, xPct, yPct }) => {
        const cnt = (st.hands?.[p.id] || []).length;
        const isCur = !isEnded && p.id === curPid;
        const isPassed = passed.includes(p.id);
        const isDone = finished.includes(p.id);
        const rTxt = roleBadgeOf(p.id);
        return `
          <div class="jc-seat ${isCur ? "cur" : ""} ${isPassed ? "passed" : ""} ${isDone ? "done" : ""}" style="left:${xPct.toFixed(1)}%;top:${yPct.toFixed(1)}%;">
            <div class="jc-seat-top">
              ${avatarHTML(p, 24)}
              <span class="jc-seat-name" style="color:${p.color};">${ctx.esc(p.name)}</span>
              <span class="jc-cnt-pill">${cnt}</span>
            </div>
            ${renderOpponentFanHTML(cnt)}
            ${rTxt ? `<small style="font-size:0.66rem;font-weight:900;color:#facc15;">${rTxt}</small>` : (isPassed ? `<small style="font-size:0.66rem;color:#94a3b8;">⏭️ Passé</small>` : "")}
          </div>
        `;
      }).join("");

      const pileCards = Array.isArray(st.pile) ? st.pile : [];
      centerHtml = `
        <div class="jc-center-cards">
          ${pileCards.length > 0
            ? pileCards.map((c, i) => renderCardHTML(c, { style: `margin-left:${i === 0 ? 0 : -18}px;transform:rotate(${(i - (pileCards.length - 1) / 2) * 7}deg);` })).join("")
            : `<div style="padding:14px 20px;border-radius:12px;border:2px dashed rgba(255,255,255,0.28);color:#bbf7d0;font-weight:800;font-size:0.84rem;">Tapis libre — ${ctx.esc(st.players?.[curPid]?.name || "?")} entame !</div>`}
        </div>
        ${st.pileCount > 0 ? `<span class="role-badge" style="background:rgba(8,12,24,0.9);border-color:#facc15;color:#fef08a;">À battre : ${st.pileCount} × ${rLabel(st.pileRank)} (ou +)</span>` : ""}
      `;

      // Validité de la sélection courante
      const selCards = selectedIds.map((id) => myMap.get(id)).filter(Boolean);
      const canSubmitSel = isMyTurn && selCards.length > 0 &&
        selCards.every((c) => c.r === selCards[0].r) &&
        (st.pileCount === 0 || (selCards.length === st.pileCount && PRES_POWER[selCards[0].r] >= PRES_POWER[st.pileRank]));

      if (amIn) {
        const ov = myHand.length > 10 ? Math.max(-34, Math.floor((600 - 76) / myHand.length) - 76) : -8;
        myDockHtml = `
          <div class="jc-my-dock ${isMyTurn ? "cur" : ""}">
            <div class="jc-topbar">
              <div class="jc-row">
                ${avatarHTML(st.players[ctx.myId], 26)}
                <strong style="color:${st.players[ctx.myId]?.color};">${ctx.esc(ctx.myPseudo)}</strong>
                <span class="jc-cnt-pill">${myHand.length} carte${myHand.length > 1 ? "s" : ""}</span>
                ${isMyTurn ? `<span class="role-badge" style="border-color:#facc15;color:#fef08a;">🎯 TON TOUR</span>` : ""}
              </div>
              <div class="jc-row">
                ${isMyTurn ? `
                  <button type="button" id="jc-pres-play" class="btn-primary btn-mini" ${canSubmitSel ? "" : "disabled"}>
                    🚀 Poser ${selCards.length > 0 ? `(${selCards.length} × ${rLabel(selCards[0].r)})` : ""}
                  </button>
                  ${st.pileCount > 0 ? `<button type="button" id="jc-pres-pass" class="btn-ghost btn-mini">⏭️ Passer</button>` : ""}
                ` : ""}
              </div>
            </div>
            <div class="jc-hand-fan">
              ${myHand.map((c, idx) => {
                const isSel = selectedIds.includes(c.id);
                const rankOk = !st.pileRank || PRES_POWER[c.r] >= PRES_POWER[st.pileRank];
                const cntOk = !st.pileCount || myHand.filter((x) => x.r === c.r).length >= st.pileCount;
                const ok = isMyTurn && rankOk && cntOk;
                return renderCardHTML(c, {
                  extraCls: `${isSel ? "selected" : (ok ? "playable" : "dim")}`,
                  attrs: ok ? `data-pres-cid="${c.id}"` : "",
                  style: `margin-left:${idx === 0 ? 0 : ov}px;z-index:${idx + 1};`
                });
              }).join("") || `<strong style="color:#4ade80;">🏁 Tu as terminé !</strong>`}
            </div>
          </div>
        `;
      }
    }

    // =========================================================
    // 2. VUE BATAILLE
    // =========================================================
    else if (st.mode === "bataille") {
      const contenders = st.contenders || [];
      const flipped = st.flipped || {};

      seatsHtml = seats.map(({ player: p, xPct, yPct }) => {
        const cnt = (st.stacks?.[p.id] || []).length;
        const isCont = contenders.includes(p.id);
        const hasFlip = Boolean(flipped[p.id]);
        return `
          <div class="jc-seat ${isCont && !hasFlip && !isEnded ? "cur" : ""} ${cnt === 0 ? "done" : ""}" style="left:${xPct.toFixed(1)}%;top:${yPct.toFixed(1)}%;">
            <div class="jc-seat-top">
              ${avatarHTML(p, 24)}
              <span class="jc-seat-name" style="color:${p.color};">${ctx.esc(p.name)}</span>
              <span class="jc-cnt-pill">${cnt}</span>
            </div>
            <small style="font-size:0.7rem;color:${hasFlip ? "#4ade80" : "#94a3b8"};font-weight:800;">
              ${cnt === 0 ? "💀 Éliminé" : (hasFlip ? "✓ Carte posée" : (isCont ? "⏳ Retourne..." : "En repos"))}
            </small>
          </div>
        `;
      }).join("");

      const flippedList = Object.entries(flipped).filter(([, c]) => Boolean(c));
      centerHtml = `
        ${(st.warPot || []).length > 0 ? `<span class="role-badge" style="background:rgba(220,38,38,0.85);border-color:#fef08a;color:#fff;">🔥 BATAILLE — ${st.warPot.length} cartes en pot !</span>` : ""}
        <div class="jc-center-cards">
          ${flippedList.length > 0
            ? flippedList.map(([pid, card]) => `
                <div class="jc-trick-slot">
                  ${renderCardHTML(card)}
                  <small style="color:${st.players?.[pid]?.color || "#fff"};">${ctx.esc(st.players?.[pid]?.name || "?")}</small>
                </div>
              `).join("")
            : `<div style="color:#bbf7d0;font-weight:800;font-size:0.86rem;">Pli #${st.roundNum || 1} — Retournez vos cartes !</div>`}
        </div>
      `;

      const myCnt = (st.stacks?.[ctx.myId] || []).length;
      const canFlipMe = !isEnded && amIn && contenders.includes(ctx.myId) && !flipped[ctx.myId] && myCnt > 0 && (st.step === "ready" || st.step === "war_ready");
      if (amIn) {
        myDockHtml = `
          <div class="jc-my-dock ${canFlipMe ? "cur" : ""}">
            <div class="jc-row" style="justify-content:space-between;">
              <div class="jc-row">
                ${renderCardBackHTML({ style: "width:48px;height:70px;" })}
                <div>
                  <div style="font-weight:900;color:${st.players?.[ctx.myId]?.color};">${ctx.esc(ctx.myPseudo)}</div>
                  <div style="font-size:0.84rem;color:#facc15;font-weight:900;">Ton paquet : ${myCnt} carte${myCnt > 1 ? "s" : ""}</div>
                </div>
              </div>
              <div class="jc-row">
                ${canFlipMe ? `
                  <button type="button" id="jc-bat-flip" class="btn-primary" style="background:linear-gradient(135deg,#ef4444,#f59e0b);padding:11px 20px;">
                    ${st.step === "war_ready" ? "🔥 POSER MA CARTE DE BATAILLE !" : "⚔️ RETOURNER MA CARTE"}
                  </button>
                ` : `<span style="font-size:0.82rem;color:#94a3b8;font-weight:800;">${myCnt === 0 ? "💀 Plus de cartes..." : (st.step === "reveal" ? "⏳ Résolution du pli..." : "✓ En attente des autres...")}</span>`}
              </div>
            </div>
          </div>
        `;
      }
    }

    // =========================================================
    // 3. VUE VALET DE PIQUE (POUILLEUX)
    // =========================================================
    else if (st.mode === "valetpique") {
      const donorId = isMyTurn ? vpFindDonorId(st, curPid) : null;
      const myHand = st.hands?.[ctx.myId] || [];

      seatsHtml = seats.map(({ player: p, xPct, yPct }) => {
        const cnt = (st.hands?.[p.id] || []).length;
        const isCur = !isEnded && p.id === curPid;
        const isMyDonor = !isEnded && isMyTurn && p.id === donorId;
        return `
          <div class="jc-seat ${isCur ? "cur" : ""} ${isMyDonor ? "pick-target" : ""} ${cnt === 0 ? "done" : ""}" style="left:${xPct.toFixed(1)}%;top:${yPct.toFixed(1)}%;">
            <div class="jc-seat-top">
              ${avatarHTML(p, 24)}
              <span class="jc-seat-name" style="color:${p.color};">${ctx.esc(p.name)}</span>
              <span class="jc-cnt-pill">${cnt}</span>
            </div>
            ${renderOpponentFanHTML(cnt, { clickablePick: isMyDonor, targetPid: p.id })}
            ${isMyDonor ? `<small style="font-size:0.68rem;font-weight:900;color:#7dd3fc;">👆 Pioche une carte ici !</small>` : (cnt === 0 ? `<small style="font-size:0.66rem;color:#4ade80;font-weight:900;">✅ Sauvé !</small>` : "")}
          </div>
        `;
      }).join("");

      const lp = Array.isArray(st.lastPair) ? st.lastPair : [];
      centerHtml = `
        <div class="jc-center-cards">
          ${lp.length >= 2
            ? lp.map((c, i) => renderCardHTML(c, { style: `margin-left:${i === 0 ? 0 : -14}px;transform:rotate(${i === 0 ? -8 : 8}deg);` })).join("")
            : `<div style="padding:14px 20px;border-radius:12px;border:2px dashed rgba(255,255,255,0.28);color:#bbf7d0;font-weight:800;font-size:0.84rem;">Défausse des paires</div>`}
        </div>
        ${isMyTurn && donorId ? `<span class="role-badge" style="background:rgba(14,165,233,0.88);border-color:#fef08a;color:#fff;">👆 Clique sur une carte cachée de ${ctx.esc(st.players[donorId]?.name || "?")} !</span>` : ""}
      `;

      if (amIn) {
        const ov = myHand.length > 9 ? -22 : 4;
        myDockHtml = `
          <div class="jc-my-dock ${isMyTurn ? "cur" : ""}">
            <div class="jc-topbar">
              <div class="jc-row">
                ${avatarHTML(st.players[ctx.myId], 26)}
                <strong style="color:${st.players[ctx.myId]?.color};">${ctx.esc(ctx.myPseudo)}</strong>
                <span class="jc-cnt-pill">${myHand.length} carte${myHand.length > 1 ? "s" : ""}</span>
                ${myHand.some((c) => c.s === "s" && c.r === "J") ? `<span class="role-badge" style="border-color:#ef4444;color:#fca5a5;">⚠️ Tu as le Valet de Pique !</span>` : ""}
              </div>
              <small style="color:#94a3b8;font-weight:800;">${isMyTurn ? `🎯 Pioche une carte chez ${ctx.esc(st.players[donorId]?.name || "ton voisin")}` : `Tour de ${ctx.esc(st.players[curPid]?.name || "?")}`}</small>
            </div>
            <div class="jc-hand-fan">
              ${myHand.map((c, i) => renderCardHTML(c, {
                extraCls: c.s === "s" && c.r === "J" ? "vp-danger" : "",
                style: `margin-left:${i === 0 ? 0 : ov}px;z-index:${i + 1};`
              })).join("") || `<strong style="color:#4ade80;">✅ Plus aucune carte — tu es sauvé !</strong>`}
            </div>
          </div>
        `;
      }
    }

    // =========================================================
    // 4. VUE BELOTE CLASSIQUE (2v2)
    // =========================================================
    else if (st.mode === "belote") {
      const trumpSm = st.trump ? SUIT_BY_ID[st.trump] : null;
      const teamA = order.filter((id) => st.players[id]?.team === "A").map((id) => st.players[id].name).join(" & ");
      const teamB = order.filter((id) => st.players[id]?.team === "B").map((id) => st.players[id].name).join(" & ");

      extraTopHtml = `
        <div class="jc-bel-hud">
          <span style="color:#fb923c;">🟠 Éq. 1 (${ctx.esc(teamA)}) : <strong style="color:#fff;">${st.teamScore?.A || 0}</strong> <small style="color:#94a3b8;">(donne : ${st.dealPts?.A || 0})</small></span>
          <span style="color:#facc15;">
            ${trumpSm ? `Atout : <strong style="color:${trumpSm.color === "r" ? "#f87171" : "#fff"};">${trumpSm.sym} ${trumpSm.name}</strong> (Preneur : ${ctx.esc(st.players[st.takerId]?.name || "?")})` : `Enchères (${st.belPhase === "bid1" ? "Tour 1" : "Tour 2"})`}
          </span>
          <span style="color:#38bdf8;">🩵 Éq. 2 (${ctx.esc(teamB)}) : <strong style="color:#fff;">${st.teamScore?.B || 0}</strong> <small style="color:#94a3b8;">(donne : ${st.dealPts?.B || 0})</small></span>
        </div>
      `;

      seatsHtml = seats.map(({ player: p, xPct, yPct }) => {
        const cnt = (st.hands?.[p.id] || []).length;
        const isCur = !isEnded && st.belPhase !== "deal_summary" && p.id === curPid;
        const teamDot = p.team === "A" ? "🟠" : "🩵";
        return `
          <div class="jc-seat ${isCur ? "cur" : ""}" style="left:${xPct.toFixed(1)}%;top:${yPct.toFixed(1)}%;">
            <div class="jc-seat-top">
              <span>${teamDot}</span>
              ${avatarHTML(p, 24)}
              <span class="jc-seat-name" style="color:${p.color};">${ctx.esc(p.name)}</span>
              <span class="jc-cnt-pill">${cnt}</span>
            </div>
            ${renderOpponentFanHTML(cnt)}
            ${st.takerId === p.id ? `<small style="font-size:0.66rem;font-weight:900;color:#facc15;">★ Preneur</small>` : ""}
          </div>
        `;
      }).join("");

      if (st.belPhase === "bid1" || st.belPhase === "bid2") {
        const ret = st.retourne;
        const retSm = ret ? SUIT_BY_ID[ret.s] : SUITS[0];
        centerHtml = `
          <div style="font-size:0.78rem;font-weight:900;color:#fef08a;">RETOURNE (${st.belPhase === "bid1" ? "TOUR 1" : "TOUR 2"})</div>
          <div class="jc-center-cards">
            ${renderCardBackHTML({ style: "transform:rotate(-6deg);" })}
            ${renderCardHTML(ret, { style: "transform:rotate(5deg);" })}
          </div>
          ${isMyTurn ? (
            st.belPhase === "bid1" ? `
              <div class="jc-row" style="justify-content:center;">
                <button type="button" class="btn-primary btn-mini" data-bel-take="${ret.s}" style="background:linear-gradient(135deg,#16a34a,#0284c7);">
                  ✋ Prendre à ${retSm.sym} ${retSm.name}
                </button>
                <button type="button" id="jc-bel-pass" class="btn-ghost btn-mini">⏭️ Passer</button>
              </div>
            ` : `
              <div class="jc-row" style="justify-content:center;">
                ${SUITS.filter((x) => x.id !== ret.s).map((su) => `
                  <button type="button" class="btn-primary btn-mini" data-bel-take="${su.id}" style="background:${su.color === "r" ? "#dc2626" : "#1e293b"};border:1.5px solid #fff;">
                    ${su.sym} ${su.name}
                  </button>
                `).join("")}
                <button type="button" id="jc-bel-pass" class="btn-ghost btn-mini">⏭️ Passer</button>
              </div>
            `
          ) : `<small style="color:#bbf7d0;font-weight:800;">⏳ ${ctx.esc(st.players?.[curPid]?.name || "?")} réfléchit...</small>`}
        `;
      } else if (st.belPhase === "deal_summary" && st.dealSummary) {
        centerHtml = `
          <div class="card" style="background:rgba(8,12,24,0.95);border:2px solid #facc15;padding:14px 18px;gap:8px;">
            <strong style="color:#facc15;font-size:1rem;">Fin de la Donne #${st.dealNum}</strong>
            <div style="font-size:0.86rem;font-weight:800;">${ctx.esc(st.dealSummary.verdict)}</div>
            <div style="font-size:0.84rem;color:#cbd5e1;">
              🟠 Éq.1 : +${st.dealSummary.scoreA} (Total <strong>${st.teamScore.A}</strong>) •
              🩵 Éq.2 : +${st.dealSummary.scoreB} (Total <strong>${st.teamScore.B}</strong>)
            </div>
            ${isHost ? `<button type="button" id="jc-bel-nextdeal" class="btn-primary btn-mini">▶ Donne suivante</button>` : `<small style="color:#94a3b8;">En attente de l'hôte...</small>`}
          </div>
        `;
      } else {
        const trick = Array.isArray(st.trick) ? st.trick : [];
        centerHtml = `
          <div style="font-size:0.74rem;font-weight:900;color:#bbf7d0;">PLI ${st.trickNum || 1} / 8</div>
          <div class="jc-center-cards">
            ${trick.length > 0
              ? trick.map((pl) => `
                  <div class="jc-trick-slot">
                    ${renderCardHTML(pl.card, { trumpSuit: st.trump })}
                    <small style="color:${st.players?.[pl.pid]?.color || "#fff"};">${ctx.esc(st.players?.[pl.pid]?.name || "?")}</small>
                  </div>
                `).join("")
              : `<div style="color:#bbf7d0;font-weight:800;font-size:0.84rem;">${ctx.esc(st.players?.[curPid]?.name || "?")} entame le pli !</div>`}
          </div>
        `;
      }

      if (amIn) {
        const me = st.players[ctx.myId];
        const suitOrd = { s: 0, h: 1, c: 2, d: 3 };
        const myHand = [...(st.hands?.[ctx.myId] || [])].sort((a, b) => {
          if (a.s !== b.s) return suitOrd[a.s] - suitOrd[b.s];
          const pA = a.s === st.trump ? BEL_TRUMP_RANK[a.r] : BEL_PLAIN_RANK[a.r];
          const pB = b.s === st.trump ? BEL_TRUMP_RANK[b.r] : BEL_PLAIN_RANK[b.r];
          return pB - pA;
        });
        const legalIds = (st.belPhase === "play" && isMyTurn && (st.trick || []).length < 4)
          ? new Set(beloteLegalCards(myHand, st.trick || [], st.trump, me.team).map((c) => c.id))
          : new Set();

        myDockHtml = `
          <div class="jc-my-dock ${isMyTurn && st.belPhase === "play" ? "cur" : ""}">
            <div class="jc-topbar">
              <div class="jc-row">
                <span>${me?.team === "A" ? "🟠" : "🩵"}</span>
                ${avatarHTML(me, 26)}
                <strong style="color:${me?.color};">${ctx.esc(ctx.myPseudo)}</strong>
                <span class="jc-cnt-pill">${myHand.length} carte${myHand.length > 1 ? "s" : ""}</span>
                ${st.beloteHolder === ctx.myId ? `<span class="role-badge" style="border-color:#facc15;color:#fef08a;">👑 Tu as la Belote (+20) !</span>` : ""}
              </div>
              <small style="color:${isMyTurn ? "#facc15" : "#94a3b8"};font-weight:900;">
                ${isMyTurn ? (st.belPhase === "play" ? "🎯 Clique sur une carte éclairée pour jouer" : "🎯 À toi de parler !") : `Tour de ${ctx.esc(st.players?.[curPid]?.name || "?")}`}
              </small>
            </div>
            <div class="jc-hand-fan">
              ${myHand.map((c, idx) => {
                const canP = legalIds.has(c.id);
                const cls = st.belPhase === "play" && isMyTurn ? (canP ? "playable" : "dim") : "";
                return renderCardHTML(c, {
                  extraCls: cls,
                  attrs: canP ? `data-bel-cid="${c.id}"` : "",
                  style: `margin-left:${idx === 0 ? 0 : -10}px;z-index:${idx + 1};`,
                  trumpSuit: st.trump
                });
              }).join("")}
            </div>
          </div>
        `;
      }
    }

    // --- BANDEAU PODIUM SI PARTIE TERMINÉE ---
    let podiumHtml = "";
    if (isEnded) {
      let winHeading = "🏆 PARTIE TERMINÉE !";
      let subRows = "";
      if (st.mode === "president") {
        const fo = st.finishOrder || [];
        winHeading = `👑 ${ctx.esc(st.players?.[fo[0]]?.name?.toUpperCase() || "?")} EST PRÉSIDENT !`;
        subRows = fo.map((id, i) => {
          const title = i === 0 ? "👑 Président" : (i === fo.length - 1 ? "🚽 Trouduc" : (i === 1 && fo.length >= 4 ? "🥈 Vice-Président" : (i === fo.length - 2 && fo.length >= 4 ? "💩 Vice-Trouduc" : `#${i + 1}`)));
          return `<div class="jc-hof-row"><span><strong>${title}</strong></span><strong style="color:${st.players[id]?.color};">${ctx.esc(st.players[id]?.name || "?")}</strong></div>`;
        }).join("");
      } else if (st.mode === "bataille") {
        winHeading = `⚔️ VICTOIRE DE ${ctx.esc(st.players?.[st.winnerId]?.name?.toUpperCase() || "?")} !`;
      } else if (st.mode === "valetpique") {
        winHeading = `🤡 ${ctx.esc(st.players?.[st.loserId]?.name?.toUpperCase() || "?")} EST LE POUILLEUX (V♠) !`;
      } else if (st.mode === "belote") {
        const wNames = order.filter((id) => st.players[id]?.team === st.winnerTeam).map((id) => st.players[id].name).join(" & ");
        winHeading = `♣️ VICTOIRE ${st.winnerTeam === "A" ? "🟠 ÉQUIPE 1" : "🩵 ÉQUIPE 2"} (${ctx.esc(wNames)}) !`;
        subRows = `<div style="font-size:1rem;font-weight:900;color:#facc15;">Score final : 🟠 ${st.teamScore.A} – ${st.teamScore.B} 🩵</div>`;
      }

      podiumHtml = `
        <div class="card" style="text-align:center;border:2px solid #22c55e;background:rgba(10,16,30,0.96);gap:9px;">
          <h2 style="margin:0;color:#facc15;">${winHeading}</h2>
          ${subRows ? `<div style="display:flex;flex-direction:column;gap:5px;max-width:440px;width:100%;margin:0 auto;">${subRows}</div>` : ""}
          ${isHost ? `
            <div class="jc-row" style="justify-content:center;margin-top:4px;">
              ${st.mode === "president" ? `<button type="button" id="jc-pres-nextround" class="btn-primary">👑 Manche suivante (avec échanges)</button>` : ""}
              <button type="button" id="jc-replay" class="btn-primary">🔄 Rejouer</button>
              <button type="button" id="jc-to-setup" class="btn-ghost">♠️ Changer de jeu</button>
            </div>
          ` : `<p class="hint">En attente de l'hôte (👑)...</p>`}
        </div>
      `;
    }

    root.innerHTML = `
      <div class="card jc-card-box" style="padding:11px 13px;">
        <div class="jc-topbar">
          <div class="jc-row">
            <strong style="color:#22c55e;font-size:1.05rem;">${gm.icon} ${gm.name}</strong>
            ${!amIn ? `<span class="role-badge" style="color:#7dd3fc;">👀 SPECTATEUR</span>` : ""}
          </div>
          <div class="jc-row">
            <button type="button" id="jc-fs-btn" class="btn-ghost btn-mini">⛶ ${document.fullscreenElement === shellEl ? "Quitter plein écran" : "Plein écran"}</button>
            <button type="button" id="jc-btn-rules" class="jc-info-btn" title="Règles exactes">i</button>
            ${isHost ? `<button type="button" id="jc-top-setup" class="btn-ghost btn-mini">♠️ Changer de jeu</button>` : ""}
          </div>
        </div>

        ${podiumHtml}
        ${extraTopHtml}

        <div class="jc-arena">
          <div class="jc-table-stage">
            <div class="jc-table-oval"></div>
            ${seatsHtml}
            <div class="jc-center-zone">${centerHtml}</div>
          </div>

          <div class="jc-log-strip">${ctx.esc(st.lastLog?.text || "")}</div>
          ${myDockHtml}
        </div>
      </div>
    `;

    scheduleHostAutomation(st);

    // --- ÉVÉNEMENTS COMMUNS ---
    root.querySelector("#jc-fs-btn")?.addEventListener("click", toggleFullscreen);
    root.querySelector("#jc-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
    root.querySelector("#jc-top-setup")?.addEventListener("click", () => {
      if (confirm("Retourner au choix des jeux de cartes ?")) ctx.updateData("", { phase: "setup" });
    });
    root.querySelector("#jc-to-setup")?.addEventListener("click", () => ctx.updateData("", { phase: "setup" }));
    root.querySelector("#jc-replay")?.addEventListener("click", () => { cfgMode = st.mode; startModeGame(null); });

    // --- ÉVÉNEMENTS PRÉSIDENT ---
    root.querySelector("#jc-pres-nextround")?.addEventListener("click", () => {
      cfgMode = "president";
      const fo = st.finishOrder || [];
      const roles = {};
      fo.forEach((id, i) => {
        roles[id] = i === 0 ? "👑 Président" : (i === fo.length - 1 ? "🚽 Trouduc" : "");
      });
      startModeGame({ players: st.players, order: st.order, finishOrder: fo, roles });
    });
    if (st.mode === "president" && isMyTurn) {
      const myHand = st.hands?.[ctx.myId] || [];
      const byId = new Map(myHand.map((c) => [c.id, c]));
      root.querySelectorAll("[data-pres-cid]").forEach((el) => {
        el.addEventListener("click", () => {
          const cid = el.dataset.presCid;
          const card = byId.get(cid);
          if (!card) return;
          if (selectedIds.includes(cid)) {
            selectedIds = selectedIds.filter((x) => x !== cid);
          } else {
            const first = selectedIds.length > 0 ? byId.get(selectedIds[0]) : null;
            if (!first || first.r !== card.r) {
              // Auto-sélectionne le nombre requis s'il y a déjà un tas (ex. 2 cartes sur une paire)
              const sameRank = myHand.filter((x) => x.r === card.r);
              if (st.pileCount > 1 && sameRank.length >= st.pileCount) {
                selectedIds = [cid, ...sameRank.filter((x) => x.id !== cid).slice(0, st.pileCount - 1).map((x) => x.id)];
              } else {
                selectedIds = [cid];
              }
            } else {
              if (!st.pileCount || selectedIds.length < st.pileCount) {
                selectedIds = [...selectedIds, cid];
              }
            }
          }
          fx.select();
          render();
        });
      });
      root.querySelector("#jc-pres-play")?.addEventListener("click", () => {
        const cards = selectedIds.map((id) => byId.get(id)).filter(Boolean);
        if (cards.length > 0) presPlayCards(cards, false);
      });
      root.querySelector("#jc-pres-pass")?.addEventListener("click", () => presPass(false));
    }

    // --- ÉVÉNEMENTS BATAILLE ---
    root.querySelector("#jc-bat-flip")?.addEventListener("click", () => batFlipMyCard(ctx.myId));

    // --- ÉVÉNEMENTS VALET DE PIQUE ---
    root.querySelectorAll("[data-vp-pick]").forEach((el) => {
      el.addEventListener("click", () => {
        const [donorPid, idxStr] = el.dataset.vpPick.split(":");
        vpPickFromNeighbor(donorPid, Number(idxStr), false);
      });
    });

    // --- ÉVÉNEMENTS BELOTE ---
    root.querySelectorAll("[data-bel-take]").forEach((b) => {
      b.addEventListener("click", () => beloteBid(b.dataset.belTake, false));
    });
    root.querySelector("#jc-bel-pass")?.addEventListener("click", () => beloteBid(null, false));
    root.querySelector("#jc-bel-nextdeal")?.addEventListener("click", nextBeloteDeal);
    if (st.mode === "belote" && st.belPhase === "play" && isMyTurn) {
      const byId = new Map((st.hands?.[ctx.myId] || []).map((c) => [c.id, c]));
      root.querySelectorAll("[data-bel-cid]").forEach((el) => {
        el.addEventListener("click", () => {
          const card = byId.get(el.dataset.belCid);
          if (card) belotePlayCard(card, false);
        });
      });
    }
  }

  const onFsChange = () => render();
  document.addEventListener("fullscreenchange", onFsChange);
  const unsubPlayers = ctx.onPlayersChange?.(() => render());

  if (ctx.listenRecords) {
    ctx.listenRecords("jeuxcartes", (recs) => {
      allRecords = recs || {};
      if (!latestState || !latestState.phase || latestState.phase === "setup") render();
    });
  }

  ctx.listenData("", (data) => {
    latestState = data;
    if (!data || !data.phase || data.phase === "setup") {
      publishedMatchId = null;
      lastLogIdPlayed = null;
    }
    render();
  });

  activeCleanup = () => {
    clearTimeout(botTimer);
    clearTimeout(resolveTimer);
    document.removeEventListener("fullscreenchange", onFsChange);
    if (document.fullscreenElement === shellEl) { try { document.exitFullscreen(); } catch {} }
    if (typeof unsubPlayers === "function") unsubPlayers();
  };

  render();
}

export function unmount() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
}
