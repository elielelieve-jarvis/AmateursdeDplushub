// =========================================================
// UNO CLASSIQUE MULTIJOUEUR — TABLE RONDE ILLIMITÉE
// +2 sur +2 • +4 sur +4 uniquement • Cartes volantes • Éventail réel • UNO / Contre-UNO
// =========================================================

const COLORS = ["R", "B", "G", "Y"];
const COLOR_META = {
  R: { id: "R", name: "Rouge", hex: "#dc2626", dark: "#991b1b", light: "#fca5a5" },
  B: { id: "B", name: "Bleu",  hex: "#2563eb", dark: "#1e40af", light: "#93c5fd" },
  G: { id: "G", name: "Vert",  hex: "#16a34a", dark: "#166534", light: "#86efac" },
  Y: { id: "Y", name: "Jaune", hex: "#eab308", dark: "#a16207", light: "#fef08a" },
  W: { id: "W", name: "Joker", hex: "#111827", dark: "#030712", light: "#f8fafc" }
};

const COLOR_SORT_ORDER = { R: 0, B: 1, G: 2, Y: 3, W: 4 };
const VAL_SORT_ORDER = {
  "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9,
  "skip": 10, "rev": 11, "+2": 12, "wild": 13, "+4": 14
};

const BOT_PROFILES = [
  { name: "Bot_Trafic",  color: "#f97316" },
  { name: "Bot_UnoMax",  color: "#38bdf8" },
  { name: "Bot_Pioche",  color: "#ec4899" },
  { name: "Bot_Joker",   color: "#a855f7" }
];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Construit N paquets officiels de 108 cartes (auto-adapté au nombre de joueurs !)
function buildUnoDeck(copies = 1, seedTag = "") {
  const deck = [];
  let seq = 0;
  const tag = seedTag || Math.random().toString(36).slice(2, 6);
  for (let cp = 0; cp < copies; cp++) {
    for (const c of COLORS) {
      deck.push({ id: `u_${tag}_${seq++}`, c, v: "0" });
      const vals = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "skip", "rev", "+2"];
      for (const v of vals) {
        deck.push({ id: `u_${tag}_${seq++}`, c, v });
        deck.push({ id: `u_${tag}_${seq++}`, c, v });
      }
    }
    for (let k = 0; k < 4; k++) {
      deck.push({ id: `u_${tag}_${seq++}`, c: "W", v: "wild" });
      deck.push({ id: `u_${tag}_${seq++}`, c: "W", v: "+4" });
    }
  }
  return shuffle(deck);
}

function cardPointValue(card) {
  if (!card) return 0;
  if (card.v === "wild" || card.v === "+4") return 50;
  if (card.v === "skip" || card.v === "rev" || card.v === "+2") return 20;
  return Number(card.v) || 0;
}

function cardGlyph(v) {
  if (v === "skip") return "⊘";
  if (v === "rev") return "⇄";
  if (v === "wild") return "🌈";
  return v;
}

function cardNameFr(card) {
  if (!card) return "";
  const col = COLOR_META[card.c]?.name || "";
  if (card.v === "wild") return "Change Couleur";
  if (card.v === "+4") return "+4 Joker";
  if (card.v === "+2") return `+2 ${col}`;
  if (card.v === "skip") return `Passer ${col}`;
  if (card.v === "rev") return `Inversion ${col}`;
  return `${card.v} ${col}`;
}

function sortHand(hand) {
  return [...(hand || [])].sort((a, b) => {
    const dc = (COLOR_SORT_ORDER[a.c] ?? 9) - (COLOR_SORT_ORDER[b.c] ?? 9);
    if (dc !== 0) return dc;
    return (VAL_SORT_ORDER[a.v] ?? 99) - (VAL_SORT_ORDER[b.v] ?? 99);
  });
}

// RÈGLE EXACTE DEMANDÉE :
// - Si pénalité +2 en cours -> SEULEMENT un +2 peut se superposer
// - Si pénalité +4 en cours -> SEULEMENT un +4 peut se superposer
// - Sinon : Joker/Wild/+4 toujours jouable, ou même couleur active, ou même valeur
function canPlayCard(card, st) {
  if (!card || !st || !st.topCard) return false;
  const pDraw = st.pendingDraw || 0;
  if (pDraw > 0) {
    if (st.pendingDrawType === "+2") return card.v === "+2";
    if (st.pendingDrawType === "+4") return card.v === "+4";
    return false;
  }
  if (card.c === "W") return true;
  if (card.c === st.activeColor) return true;
  if (card.v === st.topCard.v) return true;
  return false;
}

// Placement dynamique des adversaires autour de la table ovale (sens horaire depuis la gauche)
function computeOpponentSeats(opponents) {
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
  const rx = n >= 7 ? 43 : 41.5;
  const ry = n >= 7 ? 38 : 37;
  const cy = 50;

  return opponents.map((p, idx) => {
    const rad = (degs[idx] * Math.PI) / 180;
    return {
      player: p,
      xPct: 50 + rx * Math.cos(rad),
      yPct: cy + ry * Math.sin(rad),
      deg: degs[idx]
    };
  });
}

// Rendu HTML d'une vraie carte UNO face visible
function renderUnoCardHTML(card, { extraCls = "", attrs = "", style = "" } = {}) {
  if (!card) return "";
  const cm = COLOR_META[card.c] || COLOR_META.W;
  const glyph = cardGlyph(card.v);
  const corner = card.v === "wild" ? "W" : glyph;
  const isWild = card.c === "W";

  const centerContent = card.v === "wild"
    ? `<div class="uno-wild-quad"><span></span><span></span><span></span><span></span></div>`
    : (card.v === "+4"
        ? `<div class="uno-p4-mini"><i style="background:#dc2626"></i><i style="background:#2563eb"></i><i style="background:#eab308"></i><i style="background:#16a34a"></i></div><span class="uno-p4-txt">+4</span>`
        : `<span class="uno-center-val ${card.v.length > 1 ? "sm" : ""}">${glyph}</span>`);

  return `
    <div class="uno-card ${isWild ? "is-wild" : ""} ${extraCls}" style="--cc:${cm.hex};--cd:${cm.dark};${style}" ${attrs}>
      <span class="uno-idx tl">${corner}</span>
      <div class="uno-oval">${centerContent}</div>
      <span class="uno-idx br">${corner}</span>
    </div>
  `;
}

// Rendu de l'éventail RÉEL de N cartes (dos UNO) d'un adversaire
function renderRealOpponentFan(count, compact = false) {
  const n = Math.max(0, Number(count) || 0);
  if (n === 0) return `<div class="uno-opp-fan empty">🏆 0</div>`;

  const cardW = compact ? 15 : 19;
  const maxFanW = compact ? 92 : 122;
  const overlap = n <= 1 ? 0 : Math.min(-4, Math.floor((maxFanW - cardW) / (n - 1)) - cardW);
  const maxAngle = Math.min(28, (n - 1) * 3.4);

  let html = `<div class="uno-opp-fan ${n === 1 ? "is-uno" : ""}">`;
  for (let i = 0; i < n; i++) {
    const ratio = n <= 1 ? 0 : (i / (n - 1)) * 2 - 1; // -1 .. +1
    const rot = (ratio * maxAngle).toFixed(1);
    const lift = Math.round((1 - ratio * ratio) * 4);
    const ml = i === 0 ? 0 : overlap;
    html += `<div class="uno-mini-back ${compact ? "sm" : ""}" style="margin-left:${ml}px;transform:rotate(${rot}deg) translateY(${-lift}px);"><span>U</span></div>`;
  }
  html += `</div>`;
  return html;
}

// --- BRUITAGES WEB AUDIO ---
function createUnoAudio() {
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
    play: () => beep(320, 520, 0.075, "triangle", 0.14),
    draw: (i = 0) => beep(260 + (i % 5) * 30, 390 + (i % 5) * 30, 0.055, "sine", 0.11),
    stack: () => { beep(440, 660, 0.1, "sawtooth", 0.16, 0); beep(660, 880, 0.14, "sawtooth", 0.17, 0.08); },
    skip: () => beep(240, 140, 0.14, "square", 0.13),
    rev: () => { beep(360, 620, 0.1, "sine", 0.13, 0); beep(620, 360, 0.11, "sine", 0.13, 0.09); },
    uno: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, f, 0.16, "triangle", 0.17, i * 0.06)),
    caught: () => { beep(620, 220, 0.22, "sawtooth", 0.2, 0); beep(580, 180, 0.25, "sawtooth", 0.2, 0.2); },
    win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => beep(f, f, 0.24, "triangle", 0.18, i * 0.09))
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createUnoAudio();

  let latestState = null;
  let allRecords = {};
  let publishedMatchId = null;

  // Config Lobby Hôte
  let cfgStartCards = 7;
  let cfgBots = 0; // 0 = Auto (ajoute 2 bots si solo)

  // UI locale
  let pendingWildCard = null;
  let lastEventAnimId = null;
  let botTimer = null;
  let actionLock = false;

  function avatarHTML(p, size = 30) {
    if (!p) return "";
    if (p.isBot) {
      return `<span class="uno-av-bot" style="width:${size}px;height:${size}px;border-color:${p.color || "#38bdf8"};">🤖</span>`;
    }
    const src = ctx.safeAvatar ? ctx.safeAvatar(p.avatar) : "";
    const col = p.color || "#38bdf8";
    if (!src) {
      return `<span class="uno-av-fb" style="width:${size}px;height:${size}px;border-color:${col};background:${col}44;">${ctx.esc((p.name || "?").slice(0, 2).toUpperCase())}</span>`;
    }
    return `<img class="uno-av-img" src="${src}" alt="" style="width:${size}px;height:${size}px;border-color:${col};" />`;
  }

  container.innerHTML = `
    <style>
      .uno-shell {
        position: relative; width: 100%; display: flex; flex-direction: column; gap: 10px;
      }
      .uno-shell:fullscreen {
        background: #070b14; padding: 10px 14px; height: 100vh; overflow-y: auto;
      }
      .uno-shell:fullscreen .uno-table-stage {
        min-height: 60vh;
      }

      #uno-root { display: flex; flex-direction: column; gap: 10px; width: 100%; }
      .uno-card-panel { display: flex; flex-direction: column; gap: 11px; }
      .uno-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
      .uno-topbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }

      .uno-info-btn {
        width: 34px; height: 34px; border-radius: 50%; padding: 0;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 1rem; font-family: Georgia, serif;
        background: rgba(56, 189, 248, 0.16); border: 2px solid #38bdf8; color: #ffffff;
        cursor: pointer; transition: 0.14s;
      }
      .uno-info-btn:hover { background: #38bdf8; color: #090b14; transform: scale(1.06); }

      .uno-chip {
        padding: 6px 11px; border-radius: 9px; font-size: 0.8rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .uno-chip.active { border-color: #ef4444; background: rgba(239, 68, 68, 0.25); color: #ffffff; }

      .uno-av-img, .uno-av-fb, .uno-av-bot {
        border-radius: 50%; flex-shrink: 0; object-fit: cover;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 0.68rem; color: #ffffff;
        border: 2px solid #38bdf8; background: #090b14;
      }
      .uno-av-bot { font-size: 0.92rem; background: rgba(168, 85, 247, 0.25); }

      /* === ARÈNE TABLE RONDE DE UNO === */
      .uno-arena {
        position: relative;
        border-radius: 20px;
        background: radial-gradient(circle at 50% 44%, #1f2937 0%, #0b101d 78%, #060911 100%);
        border: 2px solid rgba(255, 255, 255, 0.14);
        padding: 12px 12px 14px;
        display: flex; flex-direction: column; gap: 10px;
        overflow: hidden;
        user-select: none; -webkit-user-select: none;
      }

      /* Plateau ovale (tapis vert feutre + rebord bois chaleureux) */
      .uno-table-stage {
        position: relative;
        width: 100%;
        min-height: clamp(390px, 56vh, 540px);
        display: flex; align-items: center; justify-content: center;
      }
      .uno-table-oval {
        position: absolute;
        left: 7%; right: 7%; top: 10%; bottom: 8%;
        border-radius: 999px;
        background:
          radial-gradient(ellipse at 50% 45%, #166534 0%, #0f4c29 60%, #083019 100%);
        border: 11px solid #5c3314;
        outline: 2.5px solid #d4a36a;
        box-shadow:
          inset 0 0 55px rgba(0, 0, 0, 0.55),
          inset 0 0 0 2px rgba(254, 240, 138, 0.22),
          0 18px 46px rgba(0, 0, 0, 0.72);
      }

      /* Anneau directionnel animé au milieu du tapis */
      .uno-dir-ring {
        position: absolute; left: 50%; top: 52%; transform: translate(-50%, -50%);
        width: clamp(220px, 44%, 340px); height: clamp(145px, 44%, 225px);
        border-radius: 999px;
        border: 2.5px dashed color-mix(in srgb, var(--ac, #facc15) 55%, transparent);
        pointer-events: none;
        box-shadow: 0 0 26px color-mix(in srgb, var(--ac, #facc15) 22%, transparent);
        transition: border-color 0.25s ease;
      }
      .uno-dir-badge {
        position: absolute; top: -13px; left: 50%; transform: translateX(-50%);
        padding: 2px 10px; border-radius: 99px;
        background: rgba(8, 12, 24, 0.92); border: 1.5px solid var(--ac, #facc15);
        color: #f8fafc; font-size: 0.7rem; font-weight: 900; white-space: nowrap;
        box-shadow: 0 3px 10px rgba(0,0,0,0.5);
      }

      /* CENTRE DU TAPIS : PIOCHE + DÉFAUSSE */
      .uno-center-piles {
        position: relative; z-index: 6;
        display: flex; align-items: center; justify-content: center; gap: clamp(18px, 4vw, 38px);
        margin-top: 16px;
      }

      /* PIOCHE PHYSIQUE (PAQUET EMPILÉ) */
      .uno-deck-wrap {
        position: relative; display: flex; flex-direction: column; align-items: center; gap: 5px;
      }
      .uno-deck-stack {
        position: relative;
        width: clamp(66px, 8.8vw, 84px); height: clamp(98px, 13vw, 124px);
        cursor: default; transition: transform 0.14s ease;
      }
      .uno-deck-stack.can-draw { cursor: pointer; }
      .uno-deck-stack.can-draw:hover { transform: translateY(-4px) scale(1.04); }
      .uno-deck-stack.must-draw {
        animation: unoPulseDeck 0.72s ease-in-out infinite alternate;
      }
      @keyframes unoPulseDeck {
        from { filter: drop-shadow(0 0 8px rgba(239, 68, 68, 0.7)); transform: scale(1); }
        to   { filter: drop-shadow(0 0 22px rgba(250, 204, 21, 0.95)); transform: scale(1.07); }
      }
      .uno-deck-layer {
        position: absolute; inset: 0; border-radius: 10px;
        background: #0f172a; border: 2.5px solid #f8fafc;
        box-shadow: 0 4px 10px rgba(0,0,0,0.55);
      }
      .uno-card-back-face {
        position: absolute; inset: 0; border-radius: 10px;
        background: linear-gradient(155deg, #18181b 0%, #09090b 100%);
        border: 3px solid #ffffff;
        box-shadow: 0 6px 14px rgba(0, 0, 0, 0.6);
        display: flex; align-items: center; justify-content: center; overflow: hidden;
      }
      .uno-card-back-face::before {
        content: ""; width: 84%; height: 76%; border-radius: 50%;
        background: linear-gradient(145deg, #ef4444, #b91c1c);
        transform: rotate(-24deg);
        box-shadow: inset 0 0 0 2px rgba(254, 240, 138, 0.35);
      }
      .uno-card-back-face span {
        position: absolute; font-weight: 900; font-style: italic; letter-spacing: 0.5px;
        font-size: clamp(0.95rem, 1.8vw, 1.28rem); color: #facc15;
        transform: rotate(-20deg);
        text-shadow: -2px 2px 0 #111827, 2px -1px 0 #7f1d1d;
      }
      .uno-deck-count {
        padding: 2px 9px; border-radius: 99px; font-size: 0.72rem; font-weight: 900;
        background: rgba(8, 12, 24, 0.9); border: 1.5px solid rgba(255,255,255,0.28); color: #e2e8f0;
        font-family: ui-monospace, monospace;
      }
      .uno-stack-alert {
        position: absolute; top: -18px; left: 50%; transform: translateX(-50%); z-index: 10;
        padding: 3px 10px; border-radius: 99px; white-space: nowrap;
        background: linear-gradient(135deg, #ef4444, #f97316); border: 2px solid #fef08a;
        color: #ffffff; font-weight: 900; font-size: 0.78rem;
        box-shadow: 0 0 18px rgba(239, 68, 68, 0.85);
        animation: unoBounce 0.6s infinite alternate;
      }
      @keyframes unoBounce { from { transform: translate(-50%, 0); } to { transform: translate(-50%, -4px); } }

      /* DÉFAUSSE AU CENTRE */
      .uno-discard-wrap {
        position: relative; display: flex; flex-direction: column; align-items: center; gap: 5px;
      }
      .uno-discard-pile {
        position: relative;
        width: clamp(68px, 9vw, 86px); height: clamp(100px, 13.2vw, 126px);
      }
      .uno-discard-pile .uno-card {
        position: absolute; inset: 0; width: 100%; height: 100%; cursor: default;
      }
      .uno-color-pill {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 2px 10px; border-radius: 99px; font-size: 0.72rem; font-weight: 900;
        background: rgba(8, 12, 24, 0.92); border: 2px solid var(--ac, #fff); color: #ffffff;
        box-shadow: 0 0 12px color-mix(in srgb, var(--ac, #fff) 45%, transparent);
      }
      .uno-color-dot {
        width: 10px; height: 10px; border-radius: 50%; background: var(--ac, #fff);
        box-shadow: 0 0 8px var(--ac, #fff);
      }

      /* === CARTE UNO FACE VISIBLE === */
      .uno-card {
        position: relative;
        width: clamp(64px, 8.2vw, 84px); height: clamp(96px, 12.2vw, 124px);
        border-radius: 10px;
        background: linear-gradient(155deg, var(--cc) 0%, var(--cd) 100%);
        border: 3.5px solid #ffffff;
        box-shadow: 0 6px 14px rgba(0, 0, 0, 0.55);
        display: flex; align-items: center; justify-content: center;
        color: #ffffff; font-weight: 900; overflow: hidden; flex-shrink: 0;
        transition: transform 0.14s ease, box-shadow 0.14s ease, filter 0.14s ease;
      }
      .uno-oval {
        width: 82%; height: 74%; border-radius: 50%;
        background: rgba(255, 255, 255, 0.94);
        transform: rotate(-22deg);
        display: flex; align-items: center; justify-content: center;
        box-shadow: inset 0 0 0 2px rgba(0, 0, 0, 0.12);
        position: relative; overflow: hidden;
      }
      .uno-card.is-wild .uno-oval { background: #18181b; box-shadow: inset 0 0 0 2px rgba(255,255,255,0.22); }
      .uno-center-val {
        transform: rotate(22deg);
        font-size: clamp(1.55rem, 3vw, 2.2rem); line-height: 1;
        color: var(--cc);
        text-shadow: 2px 2px 0 rgba(0, 0, 0, 0.25);
      }
      .uno-center-val.sm { font-size: clamp(1.25rem, 2.4vw, 1.75rem); }
      .uno-idx {
        position: absolute; font-size: clamp(0.72rem, 1.25vw, 0.92rem); line-height: 1;
        color: #ffffff; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.85); z-index: 2;
      }
      .uno-idx.tl { top: 4px; left: 5px; }
      .uno-idx.br { bottom: 4px; right: 5px; transform: rotate(180deg); }

      .uno-wild-quad {
        width: 100%; height: 100%; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr;
      }
      .uno-wild-quad span:nth-child(1) { background: #dc2626; }
      .uno-wild-quad span:nth-child(2) { background: #2563eb; }
      .uno-wild-quad span:nth-child(3) { background: #eab308; }
      .uno-wild-quad span:nth-child(4) { background: #16a34a; }

      .uno-p4-mini {
        position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
        transform: rotate(22deg); opacity: 0.92;
      }
      .uno-p4-mini i {
        width: 14px; height: 22px; border-radius: 3px; border: 1.5px solid #fff;
        margin-left: -6px; display: block;
      }
      .uno-p4-mini i:first-child { margin-left: 0; }
      .uno-p4-txt {
        position: relative; z-index: 2; transform: rotate(22deg);
        font-size: clamp(1.15rem, 2.2vw, 1.55rem); color: #ffffff;
        text-shadow: 0 2px 6px #000, 0 0 4px #000;
      }

      /* === SIÈGES DES ADVERSAIRES AUTOUR DE LA TABLE === */
      .uno-seat {
        position: absolute; transform: translate(-50%, -50%);
        z-index: 8; display: flex; flex-direction: column; align-items: center; gap: 4px;
        padding: 6px 9px; border-radius: 13px;
        background: rgba(9, 13, 26, 0.92); border: 2px solid rgba(255, 255, 255, 0.16);
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.6);
        min-width: 112px; max-width: 160px;
        transition: border-color 0.18s, box-shadow 0.18s, transform 0.18s;
      }
      .uno-seat.compact { padding: 4px 7px; min-width: 92px; max-width: 128px; }
      .uno-seat.cur {
        border-color: #facc15;
        background: linear-gradient(160deg, rgba(250, 204, 21, 0.22), rgba(9, 13, 26, 0.96));
        box-shadow: 0 0 0 3px rgba(250, 204, 21, 0.45), 0 0 24px rgba(250, 204, 21, 0.6);
        transform: translate(-50%, -50%) scale(1.06);
        z-index: 12;
      }
      .uno-seat-top {
        display: flex; align-items: center; gap: 6px; width: 100%; justify-content: center;
      }
      .uno-seat-name {
        font-size: 0.76rem; font-weight: 900; color: #f8fafc;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 78px;
      }
      .uno-seat-cnt {
        padding: 1px 6px; border-radius: 99px; font-size: 0.7rem; font-weight: 900;
        background: rgba(255,255,255,0.12); color: #facc15; font-family: ui-monospace, monospace;
      }
      .uno-seat-cnt.uno { background: #dc2626; color: #ffffff; animation: unoPulseDeck 0.7s infinite alternate; }

      /* VRAI ÉVENTAIL DE DOS DE CARTES POUR CHAQUE JOUEUR */
      .uno-opp-fan {
        display: flex; align-items: flex-end; justify-content: center;
        padding: 5px 4px 2px; min-height: 33px;
      }
      .uno-mini-back {
        width: 19px; height: 28px; border-radius: 4px; flex-shrink: 0;
        background: linear-gradient(155deg, #18181b, #09090b);
        border: 1.5px solid #f8fafc;
        box-shadow: -1px 2px 4px rgba(0,0,0,0.65);
        display: flex; align-items: center; justify-content: center;
        position: relative;
      }
      .uno-mini-back.sm { width: 15px; height: 22px; border-width: 1px; }
      .uno-mini-back span {
        font-size: 0.48rem; font-weight: 900; font-style: italic;
        color: #facc15; background: #dc2626; border-radius: 50%;
        padding: 1px 3px; line-height: 1; transform: rotate(-18deg);
      }
      .uno-opp-fan.is-uno .uno-mini-back {
        border-color: #facc15; box-shadow: 0 0 10px rgba(239, 68, 68, 0.9);
      }

      .uno-counter-btn {
        padding: 3px 8px; border-radius: 99px; font-size: 0.68rem; font-weight: 900;
        background: linear-gradient(135deg, #ef4444, #f97316); border: 1.5px solid #fef08a;
        color: #ffffff; cursor: pointer; white-space: nowrap;
        animation: unoPulseDeck 0.6s infinite alternate;
      }

      /* === MA MAIN EN BAS DE LA TABLE === */
      .uno-my-dock {
        position: relative; z-index: 9;
        padding: 10px 12px 12px; border-radius: 15px;
        background: rgba(8, 12, 24, 0.92); border: 2px solid rgba(255, 255, 255, 0.14);
        display: flex; flex-direction: column; gap: 9px;
        transition: border-color 0.2s, box-shadow 0.2s;
      }
      .uno-my-dock.cur {
        border-color: #facc15;
        box-shadow: 0 0 24px rgba(250, 204, 21, 0.32), inset 0 0 0 1px rgba(250, 204, 21, 0.35);
      }
      .uno-hand-fan {
        display: flex; align-items: flex-end; justify-content: center;
        overflow-x: auto; padding: 18px 10px 6px; min-height: 132px;
      }
      .uno-hand-fan .uno-card {
        cursor: not-allowed; filter: brightness(0.62) saturate(0.75);
      }
      .uno-hand-fan .uno-card.playable {
        cursor: pointer; filter: none;
        box-shadow: 0 8px 18px rgba(0, 0, 0, 0.6), 0 0 14px color-mix(in srgb, var(--cc) 55%, transparent);
      }
      .uno-hand-fan .uno-card.playable:hover {
        transform: translateY(-18px) scale(1.1) !important;
        z-index: 40 !important;
        box-shadow: 0 16px 28px rgba(0, 0, 0, 0.75), 0 0 22px #facc15;
      }
      .uno-hand-fan .uno-card.drawn-hl {
        outline: 3px solid #facc15;
      }

      .uno-shout-btn {
        padding: 7px 16px; border-radius: 99px; font-size: 0.9rem; font-weight: 900; font-style: italic;
        background: linear-gradient(135deg, #dc2626, #f59e0b); border: 2.5px solid #fef08a;
        color: #ffffff; cursor: pointer;
        box-shadow: 0 0 22px rgba(239, 68, 68, 0.8);
        animation: unoPulseDeck 0.6s infinite alternate;
      }

      .uno-log-strip {
        padding: 7px 12px; border-radius: 10px; text-align: center;
        background: rgba(6, 9, 18, 0.85); border: 1px solid rgba(255,255,255,0.1);
        font-size: 0.82rem; font-weight: 800; color: #e2e8f0;
      }

      /* === COUCHE FX CARTES VOLANTES === */
      #uno-fx-layer {
        position: fixed; inset: 0; pointer-events: none; z-index: 1200; overflow: hidden;
      }
      .uno-shell:fullscreen #uno-fx-layer { position: absolute; }
      .uno-fly-card {
        position: absolute; pointer-events: none; will-change: transform, opacity;
      }
      .uno-fly-banner {
        position: absolute; left: 50%; top: 44%; transform: translate(-50%, -50%);
        padding: 9px 22px; border-radius: 99px;
        background: rgba(8, 12, 24, 0.94); border: 2.5px solid #facc15;
        color: #ffffff; font-weight: 900; font-size: 1.25rem; white-space: nowrap;
        box-shadow: 0 10px 30px rgba(0,0,0,0.75), 0 0 26px rgba(250, 204, 21, 0.65);
        animation: unoBannerPop 1.35s ease-out forwards;
      }
      @keyframes unoBannerPop {
        0%   { opacity: 0; transform: translate(-50%, -35%) scale(0.72); }
        18%  { opacity: 1; transform: translate(-50%, -50%) scale(1.08); }
        78%  { opacity: 1; transform: translate(-50%, -54%) scale(1); }
        100% { opacity: 0; transform: translate(-50%, -70%) scale(0.95); }
      }

      /* MODALES (ROUE COULEUR & ℹ️ RÈGLES — DANS .uno-shell POUR PLEIN ÉCRAN) */
      .uno-modal-bg {
        position: fixed; inset: 0; z-index: 1260;
        background: rgba(4, 7, 16, 0.82); backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .uno-shell:fullscreen .uno-modal-bg { position: absolute; }
      .uno-modal-bg.hidden { display: none; }
      .uno-modal-box {
        width: 100%; max-width: 620px; max-height: 88vh; overflow-y: auto;
        display: flex; flex-direction: column; gap: 11px;
      }
      .uno-rule-item {
        padding: 10px 12px; border-radius: 10px; background: rgba(255,255,255,0.04);
        border-left: 3.5px solid var(--rc, #ef4444); font-size: 0.84rem; color: #e2e8f0; line-height: 1.44;
      }
      .uno-rule-item strong { display: block; color: var(--rc, #ef4444); margin-bottom: 3px; font-size: 0.9rem; }

      .uno-color-wheel {
        display: grid; grid-template-columns: 1fr 1fr; gap: 10px; width: 250px; height: 250px; margin: 6px auto;
      }
      .uno-cw-btn {
        border: 3px solid #ffffff; cursor: pointer; font-weight: 900; font-size: 1rem; color: #ffffff;
        text-shadow: 0 2px 6px rgba(0,0,0,0.65); transition: transform 0.12s, box-shadow 0.12s;
      }
      .uno-cw-btn:hover { transform: scale(1.05); box-shadow: 0 0 24px #ffffff; }
      .uno-cw-btn.R { background: linear-gradient(135deg, #ef4444, #b91c1c); border-radius: 90px 12px 12px 12px; }
      .uno-cw-btn.B { background: linear-gradient(135deg, #3b82f6, #1d4ed8); border-radius: 12px 90px 12px 12px; }
      .uno-cw-btn.Y { background: linear-gradient(135deg, #facc15, #ca8a04); border-radius: 12px 12px 12px 90px; color: #111827; text-shadow: none; }
      .uno-cw-btn.G { background: linear-gradient(135deg, #22c55e, #15803d); border-radius: 12px 12px 90px 12px; }

      .uno-hof {
        background: rgba(8, 11, 22, 0.88); border: 1px solid rgba(239, 68, 68, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px;
      }
      .uno-hof-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 0.84rem; padding: 5px 9px; border-radius: 8px; background: rgba(255,255,255,0.04);
      }
    </style>

    <div id="uno-shell" class="uno-shell">
      <div id="uno-root"></div>
      <div id="uno-fx-layer"></div>

      <!-- MODALE ℹ️ RÈGLES EXACTES -->
      <div id="uno-rules-modal" class="uno-modal-bg hidden">
        <div class="card uno-modal-box">
          <div class="uno-topbar">
            <h3 style="margin:0;color:#ef4444;">ℹ️ Règles exactes — UNO D+</h3>
            <button type="button" id="uno-rules-close" class="btn-ghost btn-mini">✕ Fermer</button>
          </div>

          <div class="uno-rule-item" style="--rc:#22c55e;">
            <strong>🎯 1. But du jeu & Tour de jeu</strong>
            Être le premier à poser <strong>toutes ses cartes</strong>. À ton tour, pose une carte de la <strong>même couleur active</strong>, du <strong>même chiffre/symbole</strong>, ou un <strong>Joker (Change Couleur / +4)</strong>. Si tu ne peux pas (ou ne veux pas) jouer, clique sur la <strong>Pioche</strong> pour tirer 1 carte (si elle est jouable, tu peux la poser tout de suite !).
          </div>

          <div class="uno-rule-item" style="--rc:#ef4444;">
            <strong>🔥 2. Règle officielle de superposition (+2 et +4)</strong>
            • <strong>Les +2 se superposent sur les +2 :</strong> si tu reçois un +2 (ou +4, +6… issu de +2), tu peux poser un autre <strong>+2</strong> (de n'importe quelle couleur) pour transférer le total au joueur suivant.<br/>
            • <strong>Les +4 ne se superposent QUE sur des +4 :</strong> impossible de poser un +4 sur un +2, ni un +2 sur un +4 ! Si tu reçois un +4, seul un autre <strong>+4</strong> te sauve (sinon tu pioches tout le cumul et tu passes ton tour).
          </div>

          <div class="uno-rule-item" style="--rc:#38bdf8;">
            <strong>⚡ 3. Cartes Spéciales</strong>
            • <strong>⊘ Passer :</strong> le joueur suivant saute son tour.<br/>
            • <strong>⇄ Inversion :</strong> change le sens de rotation de la table <em>(à 2 joueurs, l'Inversion agit comme un Passer et te fait rejouer)</em>.<br/>
            • <strong>🌈 Change Couleur :</strong> jouable hors pénalité, te permet de choisir la nouvelle couleur active.<br/>
            • <strong>+4 Joker :</strong> fait piocher 4 cartes au suivant (cumulable uniquement avec un autre +4) et te laisse choisir la couleur.
          </div>

          <div class="uno-rule-item" style="--rc:#facc15;">
            <strong>📣 4. Cri « UNO ! » & Contre-UNO (+2 cartes)</strong>
            Quand tu passes à <strong>1 seule carte</strong>, appuie sur le bouton <strong>UNO !</strong> (tu peux même pré-appuyer quand tu as 2 cartes à ton tour). Si un autre joueur clique sur <strong>🚨 CONTRE-UNO !</strong> avant toi, tu pioches immédiatement <strong>+2 cartes de pénalité</strong> !
          </div>

          <div class="uno-rule-item" style="--rc:#c084fc;">
            <strong>👥 5. Joueurs illimités</strong>
            Tout le salon peut s'asseoir autour de la table ! Le nombre de paquets de 108 cartes s'adapte automatiquement selon le nombre de joueurs, et la défausse est remélangée automatiquement si la pioche se vide.
          </div>
        </div>
      </div>

      <!-- MODALE ROUE DES 4 COULEURS (JOKER / +4) -->
      <div id="uno-color-modal" class="uno-modal-bg hidden">
        <div class="card uno-modal-box" style="max-width:340px;text-align:center;">
          <h3 style="margin:0;color:#facc15;">🌈 Choisis la nouvelle couleur</h3>
          <div class="uno-color-wheel">
            <button type="button" class="uno-cw-btn R" data-pick-col="R">ROUGE</button>
            <button type="button" class="uno-cw-btn B" data-pick-col="B">BLEU</button>
            <button type="button" class="uno-cw-btn Y" data-pick-col="Y">JAUNE</button>
            <button type="button" class="uno-cw-btn G" data-pick-col="G">VERT</button>
          </div>
          <button type="button" id="uno-color-cancel" class="btn-ghost btn-mini">Annuler</button>
        </div>
      </div>
    </div>
  `;

  const shellEl = container.querySelector("#uno-shell");
  const root = container.querySelector("#uno-root");
  const fxLayer = container.querySelector("#uno-fx-layer");
  const rulesModal = container.querySelector("#uno-rules-modal");
  const colorModal = container.querySelector("#uno-color-modal");

  container.querySelector("#uno-rules-close").addEventListener("click", () => rulesModal.classList.add("hidden"));
  rulesModal.addEventListener("click", (e) => { if (e.target === rulesModal) rulesModal.classList.add("hidden"); });

  container.querySelector("#uno-color-cancel").addEventListener("click", () => {
    pendingWildCard = null;
    colorModal.classList.add("hidden");
  });
  colorModal.querySelectorAll("[data-pick-col]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const chosen = btn.dataset.pickCol;
      const card = pendingWildCard;
      pendingWildCard = null;
      colorModal.classList.add("hidden");
      if (card) executePlayCard(card, chosen, false);
    });
  });

  function toggleFullscreen() {
    if (!document.fullscreenElement) shellEl.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  // =========================================================
  // ANIMATIONS DE CARTES VOLANTES (PIOCHE <-> JOUEURS <-> DÉFAUSSE)
  // =========================================================
  function getAnchorCenter(key) {
    let el = null;
    if (key === "deck") el = root.querySelector("#uno-deck-anchor");
    else if (key === "discard") el = root.querySelector("#uno-discard-anchor");
    else if (key === ctx.myId) el = root.querySelector("#uno-my-dock");
    else if (key) el = root.querySelector(`[data-uno-seat="${key}"]`);
    if (!el) el = root.querySelector("#uno-table-stage");
    if (!el) return null;

    const r = el.getBoundingClientRect();
    const isFs = document.fullscreenElement === shellEl;
    const base = isFs ? shellEl.getBoundingClientRect() : { left: 0, top: 0 };
    return {
      cx: r.left - base.left + r.width / 2,
      cy: r.top - base.top + r.height / 2
    };
  }

  function showCenterBanner(text, borderCol = "#facc15") {
    const el = document.createElement("div");
    el.className = "uno-fly-banner";
    el.style.borderColor = borderCol;
    el.textContent = text;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  }

  function flyCardVisual({ fromKey, toKey, card = null, faceUp = false, delay = 0, dur = 420 }) {
    setTimeout(() => {
      const fromPt = getAnchorCenter(fromKey);
      const toPt = getAnchorCenter(toKey);
      if (!fromPt || !toPt) return;

      const wrap = document.createElement("div");
      wrap.className = "uno-fly-card";
      wrap.style.width = "62px";
      wrap.style.height = "92px";
      if (faceUp && card) {
        wrap.innerHTML = renderUnoCardHTML(card, { style: "width:62px;height:92px;" });
      } else {
        wrap.innerHTML = `<div class="uno-card-back-face"><span>UNO</span></div>`;
      }
      fxLayer.appendChild(wrap);

      const startT = performance.now();
      const midX = (fromPt.cx + toPt.cx) / 2 + (Math.random() - 0.5) * 34;
      const midY = Math.min(fromPt.cy, toPt.cy) - 48;
      const rotEnd = (Math.random() - 0.5) * 26;

      const step = (now) => {
        const u = Math.min(1, (now - startT) / dur);
        const ease = 1 - Math.pow(1 - u, 2.2);
        const inv = 1 - ease;
        const x = inv * inv * fromPt.cx + 2 * inv * ease * midX + ease * ease * toPt.cx;
        const y = inv * inv * fromPt.cy + 2 * inv * ease * midY + ease * ease * toPt.cy;
        const sc = 0.72 + Math.sin(ease * Math.PI) * 0.34;
        const rot = rotEnd * ease;
        const alpha = u > 0.86 ? (1 - u) / 0.14 : 1;
        wrap.style.transform = `translate(${x - 31}px, ${y - 46}px) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(2)})`;
        wrap.style.opacity = String(alpha);
        if (u < 1) requestAnimationFrame(step);
        else wrap.remove();
      };
      requestAnimationFrame(step);
    }, delay);
  }

  function playEventFX(ev) {
    if (!ev || !ev.id) return;
    if (ev.type === "play" && ev.card) {
      flyCardVisual({ fromKey: ev.actorId, toKey: "discard", card: ev.card, faceUp: true, dur: 380 });
      if (ev.card.v === "+2" || ev.card.v === "+4") {
        fx.stack();
        showCenterBanner(`💥 +${ev.pendingTotal || (ev.card.v === "+4" ? 4 : 2)} EN COURS !`, "#ef4444");
      } else if (ev.card.v === "skip") {
        fx.skip();
        showCenterBanner("⊘ TOUR PASSÉ !", "#38bdf8");
      } else if (ev.card.v === "rev") {
        fx.rev();
        showCenterBanner("⇄ SENS INVERSÉ !", "#a855f7");
      } else {
        fx.play();
      }
      if (ev.shoutedUno) {
        setTimeout(() => {
          fx.uno();
          showCenterBanner(`📣 UNO — ${ev.actorName} !`, "#facc15");
        }, 260);
      }
    } else if (ev.type === "draw" || ev.type === "penalty" || ev.type === "counter_uno") {
      const cnt = Math.max(1, Math.min(16, ev.count || 1));
      for (let i = 0; i < cnt; i++) {
        flyCardVisual({ fromKey: "deck", toKey: ev.targetId, faceUp: false, delay: i * 105, dur: 410 });
        setTimeout(() => fx.draw(i), i * 105);
      }
      if (ev.type === "counter_uno") {
        fx.caught();
        showCenterBanner(`🚨 CONTRE-UNO ! +2 pour ${ev.targetName}`, "#ef4444");
      } else if (ev.type === "penalty" && cnt >= 2) {
        showCenterBanner(`📥 ${ev.targetName} pioche +${cnt} cartes !`, "#f97316");
      }
    } else if (ev.type === "uno") {
      fx.uno();
      showCenterBanner(`📣 UNO ! (${ev.actorName})`, "#facc15");
    } else if (ev.type === "win") {
      fx.win();
      showCenterBanner(`🏆 VICTOIRE DE ${ev.actorName} !`, "#22c55e");
    }
  }

  // =========================================================
  // LOGIQUE MÉTIER UNO (ETAT ATOMIQUE FIREBASE)
  // =========================================================
  function cloneState(st) { return JSON.parse(JSON.stringify(st)); }

  function pullCardsFromDeck(st, count) {
    if (!Array.isArray(st.deck)) st.deck = [];
    if (!Array.isArray(st.discard)) st.discard = [];
    const pulled = [];

    for (let i = 0; i < count; i++) {
      if (st.deck.length === 0) {
        if (st.discard.length > 1) {
          const top = st.discard.pop();
          st.deck = shuffle(st.discard);
          st.discard = [top];
        } else {
          // Paquet de secours si toute la table tient 100+ cartes en main
          st.deck = buildUnoDeck(1, `ref_${Date.now().toString(36)}`);
        }
      }
      if (st.deck.length > 0) pulled.push(st.deck.pop());
    }
    return pulled;
  }

  function advanceTurnIndex(st, steps = 1) {
    const n = (st.order || []).length;
    if (n === 0) return 0;
    const dir = st.direction === -1 ? -1 : 1;
    return (((st.turnIndex || 0) + dir * steps) % n + n) % n;
  }

  function canActForCurrentPlayer(st) {
    if (!st || st.phase !== "playing") return false;
    const curId = st.order?.[st.turnIndex];
    if (curId === ctx.myId) return true;
    const curP = st.players?.[curId];
    if (curP && !curP.isBot && !ctx.getPlayers()[curId] && ctx.isHost()) return true;
    return false;
  }

  async function startGame() {
    if (!ctx.isHost()) return;
    const humans = Object.values(ctx.getPlayers());
    const playersObj = {};
    const order = [];

    humans.forEach((p) => {
      playersObj[p.id] = {
        id: p.id, name: p.name, color: p.color, avatar: p.avatar || "",
        isBot: false, unoSafe: false
      };
      order.push(p.id);
    });

    const nbBots = cfgBots > 0 ? cfgBots : (humans.length < 2 ? 2 : 0);
    for (let i = 0; i < nbBots; i++) {
      const bp = BOT_PROFILES[i % BOT_PROFILES.length];
      const bid = `ubot_${i + 1}`;
      playersObj[bid] = {
        id: bid, name: bp.name, color: bp.color, avatar: "",
        isBot: true, unoSafe: false
      };
      order.push(bid);
    }

    if (order.length < 2) {
      alert("Il faut au moins 2 joueurs autour de la table (ou ajoute un Bot IA) !");
      return;
    }

    const shuffledOrder = shuffle(order);
    const copies = Math.max(1, Math.ceil((shuffledOrder.length * cfgStartCards + 35) / 108));
    const deck = buildUnoDeck(copies, String(serverNow()).slice(-4));

    const hands = {};
    shuffledOrder.forEach((pid) => {
      hands[pid] = [];
      for (let k = 0; k < cfgStartCards; k++) {
        if (deck.length > 0) hands[pid].push(deck.pop());
      }
    });

    // Première carte de la défausse = toujours un chiffre classique (0-9)
    let firstIdx = deck.findIndex((c) => c.c !== "W" && /^[0-9]$/.test(c.v));
    if (firstIdx < 0) firstIdx = deck.length - 1;
    const firstCard = deck.splice(firstIdx, 1)[0];
    const now = serverNow();

    publishedMatchId = null;
    lastEventAnimId = null;
    pendingWildCard = null;
    colorModal.classList.add("hidden");

    await ctx.setData("", {
      matchId: now,
      phase: "playing",
      order: shuffledOrder,
      players: playersObj,
      hands,
      deck,
      discard: [firstCard],
      topCard: firstCard,
      activeColor: firstCard.c === "W" ? "R" : firstCard.c,
      direction: 1,
      turnIndex: 0,
      pendingDraw: 0,
      pendingDrawType: null,
      drawnCardId: null,
      winnerId: null,
      lastLog: `🎴 Nouvelle manche (${shuffledOrder.length} joueurs • ${copies} paquet${copies > 1 ? "s" : ""}) ! ${playersObj[shuffledOrder[0]].name} commence.`,
      lastEvent: { id: `start_${now}`, type: "start", ts: now }
    });
  }

  async function executePlayCard(card, chosenColor = null, byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing" || !card) return;
    if (!byBot && (actionLock || !canActForCurrentPlayer(st0))) return;

    const pid = st0.order?.[st0.turnIndex];
    const p = st0.players?.[pid];
    if (!p) return;
    if (byBot && !p.isBot) return;

    const hand0 = Array.isArray(st0.hands?.[pid]) ? st0.hands[pid] : [];
    const cardIdx = hand0.findIndex((c) => c.id === card.id);
    if (cardIdx < 0 || !canPlayCard(card, st0)) return;

    // Si carte Joker / +4 jouée par humain sans couleur encore choisie -> ouvre la roue des couleurs
    if (!byBot && card.c === "W" && !chosenColor) {
      pendingWildCard = card;
      colorModal.classList.remove("hidden");
      return;
    }

    if (!byBot) {
      actionLock = true;
      setTimeout(() => { actionLock = false; }, 260);
    }

    const st = cloneState(st0);
    const hand = st.hands[pid] || [];
    const [played] = hand.splice(cardIdx, 1);
    st.hands[pid] = hand;

    if (!Array.isArray(st.discard)) st.discard = [];
    st.discard.push(played);
    if (st.discard.length > 60) {
      // Garde l'historique raisonnable si énorme partie
      const extra = st.discard.splice(0, st.discard.length - 40);
      st.deck = shuffle([...(st.deck || []), ...extra]);
    }
    st.topCard = played;
    st.drawnCardId = null;

    const nextColor = played.c === "W" ? (COLORS.includes(chosenColor) ? chosenColor : "R") : played.c;
    st.activeColor = nextColor;
    const now = serverNow();

    // Vérification UNO ! (pré-cri si le joueur avait cliqué UNO à 2 cartes)
    let shoutedUno = false;
    if (hand.length === 1) {
      if (st.players[pid].preUno) {
        st.players[pid].unoSafe = true;
        st.players[pid].preUno = false;
        shoutedUno = true;
      } else if (p.isBot && Math.random() < 0.78) {
        st.players[pid].unoSafe = true;
        shoutedUno = true;
      } else {
        st.players[pid].unoSafe = false;
      }
    } else {
      st.players[pid].unoSafe = false;
      st.players[pid].preUno = false;
    }

    // Victoire immédiate à 0 carte !
    if (hand.length === 0) {
      st.phase = "ended";
      st.winnerId = pid;
      st.pendingDraw = 0;
      st.pendingDrawType = null;
      st.lastLog = `🏆 ${p.name} pose sa dernière carte (${cardNameFr(played)}) et REMPORTE LA MANCHE !`;
      st.lastEvent = { id: `ev_${now}`, type: "win", actorId: pid, actorName: p.name, card: played, ts: now };
      await ctx.setData("", st);
      return;
    }

    // Effets des cartes spéciales
    let step = 1;
    let extraTxt = "";

    if (played.v === "+2") {
      st.pendingDraw = (st.pendingDraw || 0) + 2;
      st.pendingDrawType = "+2";
      extraTxt = ` 🔥 Cumul : +${st.pendingDraw} cartes (+2 pour contrer) !`;
    } else if (played.v === "+4") {
      st.pendingDraw = (st.pendingDraw || 0) + 4;
      st.pendingDrawType = "+4";
      extraTxt = ` 💥 Cumul : +${st.pendingDraw} cartes (+4 pour contrer) • Couleur : ${COLOR_META[nextColor].name} !`;
    } else if (played.v === "skip") {
      step = 2;
      const skippedId = st.order[advanceTurnIndex(st, 1)];
      extraTxt = ` ⊘ ${st.players[skippedId]?.name || "?"} passe son tour !`;
    } else if (played.v === "rev") {
      if (st.order.length === 2) {
        step = 2;
        extraTxt = ` ⇄ Inversion (à 2 joueurs = rejoue !)`;
      } else {
        st.direction = st.direction === -1 ? 1 : -1;
        extraTxt = ` ⇄ Sens inversé !`;
      }
    } else if (played.v === "wild") {
      extraTxt = ` 🌈 Nouvelle couleur : ${COLOR_META[nextColor].name} !`;
    }

    st.turnIndex = advanceTurnIndex(st, step);
    st.lastLog = `🃏 ${p.name} joue ${cardNameFr(played)}.${extraTxt}`;
    st.lastEvent = {
      id: `ev_${now}_${Math.random().toString(36).slice(2, 5)}`,
      type: "play",
      actorId: pid,
      actorName: p.name,
      card: played,
      chosenColor: nextColor,
      pendingTotal: st.pendingDraw || 0,
      shoutedUno,
      ts: now
    };

    await ctx.setData("", st);
  }

  async function executeDrawAction(byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing") return;
    if (!byBot && (actionLock || !canActForCurrentPlayer(st0))) return;

    const pid = st0.order?.[st0.turnIndex];
    const p = st0.players?.[pid];
    if (!p) return;
    if (byBot && !p.isBot) return;

    if (!byBot) {
      actionLock = true;
      setTimeout(() => { actionLock = false; }, 280);
    }

    const st = cloneState(st0);
    if (!Array.isArray(st.hands[pid])) st.hands[pid] = [];
    const now = serverNow();

    // Cas 1 : Subir une pénalité accumulée (+2, +4, +6, +8...)
    if ((st.pendingDraw || 0) > 0) {
      const qty = st.pendingDraw;
      const drawn = pullCardsFromDeck(st, qty);
      st.hands[pid].push(...drawn);
      st.players[pid].unoSafe = false;
      st.players[pid].preUno = false;
      st.pendingDraw = 0;
      st.pendingDrawType = null;
      st.drawnCardId = null;
      st.turnIndex = advanceTurnIndex(st, 1);
      st.lastLog = `📥 ${p.name} encaisse +${drawn.length} cartes de la pioche !`;
      st.lastEvent = {
        id: `ev_${now}_${Math.random().toString(36).slice(2, 5)}`,
        type: "penalty",
        targetId: pid,
        targetName: p.name,
        count: drawn.length,
        ts: now
      };
      await ctx.setData("", st);
      return;
    }

    // Cas 2 : Pioche normale de 1 carte (si déjà pioché ce tour -> impossible de repiocher)
    if (st.drawnCardId) return;

    const drawn = pullCardsFromDeck(st, 1);
    if (drawn.length === 0) return;
    const card = drawn[0];
    st.hands[pid].push(card);
    st.players[pid].unoSafe = false;
    st.players[pid].preUno = false;

    const playableRightAway = canPlayCard(card, st);
    if (playableRightAway && !p.isBot) {
      // Le joueur humain peut jouer la carte piochée tout de suite ou passer
      st.drawnCardId = card.id;
      st.lastLog = `📥 ${p.name} pioche 1 carte — elle est jouable tout de suite !`;
    } else {
      st.drawnCardId = null;
      st.turnIndex = advanceTurnIndex(st, 1);
      st.lastLog = `📥 ${p.name} pioche 1 carte et passe son tour.`;
    }

    st.lastEvent = {
      id: `ev_${now}_${Math.random().toString(36).slice(2, 5)}`,
      type: "draw",
      targetId: pid,
      targetName: p.name,
      count: 1,
      ts: now
    };
    await ctx.setData("", st);
  }

  async function executePassAfterDraw() {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing" || !st0.drawnCardId) return;
    if (!canActForCurrentPlayer(st0)) return;
    const st = cloneState(st0);
    const pid = st.order[st.turnIndex];
    st.drawnCardId = null;
    st.turnIndex = advanceTurnIndex(st, 1);
    st.lastLog = `⏭️ ${st.players[pid]?.name || "?"} garde sa carte et passe son tour.`;
    await ctx.setData("", st);
  }

  async function actionShoutUno() {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing") return;
    const myHand = st0.hands?.[ctx.myId] || [];
    const isMyTurn = st0.order?.[st0.turnIndex] === ctx.myId;
    const now = serverNow();

    if (myHand.length === 1 && !st0.players?.[ctx.myId]?.unoSafe) {
      await ctx.updateData("", {
        [`players/${ctx.myId}/unoSafe`]: true,
        lastLog: `📣 ${ctx.myPseudo} crie UNO !`,
        lastEvent: { id: `ev_${now}`, type: "uno", actorId: ctx.myId, actorName: ctx.myPseudo, ts: now }
      });
    } else if (myHand.length === 2 && isMyTurn) {
      await ctx.updateData("", {
        [`players/${ctx.myId}/preUno`]: true,
        lastLog: `📣 ${ctx.myPseudo} annonce UNO avant de poser !`,
        lastEvent: { id: `ev_${now}`, type: "uno", actorId: ctx.myId, actorName: ctx.myPseudo, ts: now }
      });
    }
  }

  async function actionCounterUno(targetPid) {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing" || !targetPid || targetPid === ctx.myId) return;
    const tHand = st0.hands?.[targetPid] || [];
    const tp = st0.players?.[targetPid];
    if (!tp || tHand.length !== 1 || tp.unoSafe) return;

    const st = cloneState(st0);
    const drawn = pullCardsFromDeck(st, 2);
    st.hands[targetPid].push(...drawn);
    st.players[targetPid].unoSafe = false;
    const now = serverNow();
    st.lastLog = `🚨 CONTRE-UNO ! ${ctx.myPseudo} attrape ${tp.name} (+2 cartes de pénalité) !`;
    st.lastEvent = {
      id: `ev_${now}_${Math.random().toString(36).slice(2, 5)}`,
      type: "counter_uno",
      actorId: ctx.myId,
      targetId: targetPid,
      targetName: tp.name,
      count: drawn.length,
      ts: now
    };
    await ctx.setData("", st);
  }

  // --- BOT IA ---
  function scheduleBotTurn(st) {
    clearTimeout(botTimer);
    if (!ctx.isHost() || !st || st.phase !== "playing") return;
    const curId = st.order?.[st.turnIndex];
    const curP = st.players?.[curId];
    if (!curP || !curP.isBot) return;

    botTimer = setTimeout(() => {
      const s = latestState;
      if (!s || s.phase !== "playing" || s.order?.[s.turnIndex] !== curId) return;
      const hand = Array.isArray(s.hands?.[curId]) ? s.hands[curId] : [];
      const playable = hand.filter((c) => canPlayCard(c, s));

      if (playable.length === 0) {
        executeDrawAction(true);
        return;
      }

      // Privilégie les cartes non-Joker et les actions (+2, skip, rev) avant les Jokers
      const ranked = [...playable].sort((a, b) => {
        const score = (c) => {
          if (c.v === "+2") return 50;
          if (c.v === "skip" || c.v === "rev") return 40;
          if (c.c !== "W") return 30 + (Number(c.v) || 0);
          if (c.v === "wild") return 15;
          return 10; // garde +4 en dernier recours
        };
        return score(b) - score(a);
      });
      const pick = ranked[0];
      let chosenCol = null;
      if (pick.c === "W") {
        const counts = { R: 0, B: 0, G: 0, Y: 0 };
        hand.forEach((c) => { if (c.id !== pick.id && counts[c.c] !== undefined) counts[c.c]++; });
        chosenCol = COLORS.sort((a, b) => counts[b] - counts[a])[0] || "R";
      }
      executePlayCard(pick, chosenCol, true);
    }, 920);
  }

  function publishWinScore(st) {
    if (!ctx.isHost() || !st?.matchId || !st.winnerId || publishedMatchId === st.matchId) return;
    publishedMatchId = st.matchId;

    const winP = st.players?.[st.winnerId];
    const humans = (st.order || []).map((id) => st.players?.[id]).filter((p) => p && !p.isBot);
    if (humans.length === 0) return;

    // Points gagnés selon les cartes restantes dans les mains des autres joueurs (barème UNO officiel)
    let roundPts = 0;
    (st.order || []).forEach((pid) => {
      if (pid === st.winnerId) return;
      (st.hands?.[pid] || []).forEach((c) => { roundPts += cardPointValue(c); });
    });

    ctx.publishScore?.(st.matchId, humans.map((h) => ({
      name: h.name,
      color: h.color,
      pts: h.id === st.winnerId ? 1 : 0,
      wins: h.id === st.winnerId ? 1 : 0,
      games: 1
    })), {
      title: `🎴 ${winP?.name || "?"}`,
      scoreLabel: `+${roundPts} pts (${(st.order || []).length} joueurs)`,
      detail: (st.order || []).map((id) => `${st.players[id]?.name}: ${(st.hands?.[id] || []).length}🃏`).join(" • "),
      sortValue: roundPts
    });

    if (ctx.saveRecord && winP && !winP.isBot) {
      const key = winP.name.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 22) || winP.id;
      const prev = allRecords[key] || { wins: 0 };
      const nextWins = (prev.wins || 0) + 1;
      ctx.saveRecord("uno", key, {
        name: winP.name,
        color: winP.color,
        wins: nextWins,
        scoreLabel: `${nextWins} victoire${nextWins > 1 ? "s" : ""}`,
        sortValue: nextWins,
        ts: serverNow()
      });
    }
  }

  // =========================================================
  // RENDU PRINCIPAL (LOBBY / TABLE / PODIUM)
  // =========================================================
  function render() {
    const st = latestState;
    const isHost = ctx.isHost();

    // PHASE 1 : LOBBY
    if (!st || !st.phase || st.phase === "setup") {
      clearTimeout(botTimer);
      pendingWildCard = null;
      colorModal.classList.add("hidden");

      const humans = Object.values(ctx.getPlayers());
      const totalWithBots = humans.length + (cfgBots > 0 ? cfgBots : (humans.length < 2 ? 2 : 0));
      const decksUsed = Math.max(1, Math.ceil((totalWithBots * cfgStartCards + 35) / 108));
      const hof = Object.values(allRecords || {}).filter((r) => r && r.wins > 0).sort((a, b) => (b.wins || 0) - (a.wins || 0));

      root.innerHTML = `
        <div class="card uno-card-panel">
          <div class="uno-topbar">
            <div>
              <strong style="color:#ef4444;font-size:1.15rem;">🎴 UNO — TABLE MULTIJOUEUR ILLIMITÉE</strong>
              <div style="font-size:0.78rem;color:#94a3b8;">+2 sur +2 • +4 sur +4 uniquement • Tous les joueurs assis autour de la table !</div>
            </div>
            <div class="uno-row">
              <button type="button" id="uno-fs-btn" class="btn-ghost btn-mini">⛶ Plein écran</button>
              <button type="button" id="uno-btn-rules" class="uno-info-btn" title="Règles exactes">i</button>
            </div>
          </div>

          <div class="uno-row" style="padding:10px 12px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);">
            <strong style="font-size:0.8rem;color:#facc15;">👥 Autour de la table (${humans.length}) :</strong>
            ${humans.map((p) => `
              <span style="display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:99px;background:rgba(255,255,255,0.08);font-size:0.8rem;font-weight:800;">
                ${avatarHTML(p, 22)}
                <span style="color:${p.color};">${ctx.esc(p.name)}</span>
              </span>
            `).join("")}
          </div>

          ${isHost ? `
            <div class="uno-row" style="justify-content:space-between;padding:11px 13px;border-radius:12px;background:rgba(8,12,24,0.92);border:1px solid rgba(255,255,255,0.12);">
              <div class="uno-row">
                <strong style="font-size:0.8rem;color:#ffb703;">🃏 Cartes de départ :</strong>
                ${[5, 7, 10].map((n) => `<button type="button" class="uno-chip ${cfgStartCards === n ? "active" : ""}" data-sc="${n}">${n} cartes</button>`).join("")}
              </div>
              <div class="uno-row">
                <strong style="font-size:0.8rem;color:#ffb703;">🤖 Bots :</strong>
                ${[0, 1, 2, 3, 4].map((b) => `<button type="button" class="uno-chip ${cfgBots === b ? "active" : ""}" data-bots="${b}">${b === 0 ? "Auto" : `+${b}`}</button>`).join("")}
              </div>
            </div>

            <button type="button" id="uno-start" class="btn-primary" style="background:linear-gradient(135deg,#dc2626,#f59e0b,#16a34a);padding:12px;font-size:0.96rem;">
              🎴 DISTRIBUER LES CARTES (${totalWithBots} JOUEURS • ${decksUsed} PAQUET${decksUsed > 1 ? "S" : ""})
            </button>
          ` : `<p class="hint" style="text-align:center;">En attente de l'hôte (👑) pour distribuer les cartes...</p>`}

          <div class="uno-hof">
            <strong style="color:#ef4444;font-size:0.9rem;">🏆 Champions UNO (All-Time)</strong>
            ${hof.length > 0 ? hof.slice(0, 8).map((r, i) => `
              <div class="uno-hof-row">
                <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`))} <strong style="color:${r.color || "#fff"};">${ctx.esc(r.name)}</strong></span>
                <strong style="color:#facc15;">${r.wins} victoire${r.wins > 1 ? "s" : ""}</strong>
              </div>
            `).join("") : `<div style="font-size:0.8rem;color:#94a3b8;">Aucune victoire enregistrée encore — à toi de distribuer !</div>`}
          </div>
        </div>
      `;

      root.querySelector("#uno-fs-btn")?.addEventListener("click", toggleFullscreen);
      root.querySelector("#uno-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
      if (isHost) {
        root.querySelectorAll("[data-sc]").forEach((b) => b.addEventListener("click", () => { cfgStartCards = Number(b.dataset.sc); render(); }));
        root.querySelectorAll("[data-bots]").forEach((b) => b.addEventListener("click", () => { cfgBots = Number(b.dataset.bots); render(); }));
        root.querySelector("#uno-start")?.addEventListener("click", startGame);
      }
      return;
    }

    // PHASE 2 & 3 : TABLE EN DIRECT OU PODIUM
    const isEnded = st.phase === "ended";
    if (isEnded) publishWinScore(st);

    const order = Array.isArray(st.order) ? st.order : [];
    const curPid = order[st.turnIndex] || order[0];
    const curP = st.players?.[curPid];
    const amInGame = order.includes(ctx.myId);
    const isMyTurn = !isEnded && canActForCurrentPlayer(st);
    const actCol = COLOR_META[st.activeColor] || COLOR_META.R;

    // Rotation de l'ordre autour de la table pour que JE sois toujours assis en bas !
    const myIdx = amInGame ? order.indexOf(ctx.myId) : 0;
    const rotated = myIdx > 0 ? [...order.slice(myIdx), ...order.slice(0, myIdx)] : [...order];
    const opponentsIds = amInGame ? rotated.slice(1) : rotated;
    const seats = computeOpponentSeats(opponentsIds.map((id) => st.players[id]).filter(Boolean));
    const compactSeats = opponentsIds.length >= 6;

    // Sièges adverses autour de l'ovale avec VRAI ÉVENTAIL DE CARTES
    const seatsHtml = seats.map(({ player: p, xPct, yPct }) => {
      const cnt = (st.hands?.[p.id] || []).length;
      const isCur = !isEnded && p.id === curPid;
      const canCounter = !isEnded && amInGame && cnt === 1 && !p.unoSafe && p.id !== ctx.myId;
      return `
        <div class="uno-seat ${isCur ? "cur" : ""} ${compactSeats ? "compact" : ""}"
             style="left:${xPct.toFixed(1)}%;top:${yPct.toFixed(1)}%;"
             data-uno-seat="${p.id}">
          <div class="uno-seat-top">
            ${avatarHTML(p, compactSeats ? 22 : 26)}
            <span class="uno-seat-name" style="color:${p.color};">${ctx.esc(p.name)}</span>
            <span class="uno-seat-cnt ${cnt === 1 ? "uno" : ""}">${cnt}</span>
          </div>
          ${renderRealOpponentFan(cnt, compactSeats)}
          ${canCounter ? `<button type="button" class="uno-counter-btn" data-counter-uno="${p.id}">🚨 CONTRE-UNO !</button>` : ""}
          ${cnt === 1 && p.unoSafe ? `<span style="font-size:0.65rem;font-weight:900;color:#facc15;">📣 UNO !</span>` : ""}
        </div>
      `;
    }).join("");

    // Défausse (les 4 dernières cartes empilées avec angles naturels)
    const discardArr = Array.isArray(st.discard) ? st.discard : (st.topCard ? [st.topCard] : []);
    const visibleDiscard = discardArr.slice(-4);
    const discardHtml = visibleDiscard.map((card, i) => {
      const isTop = i === visibleDiscard.length - 1;
      const seedAng = ((card.id?.charCodeAt(card.id.length - 1) || i) * 19 % 25) - 12;
      const rot = isTop ? Math.round(seedAng * 0.4) : seedAng;
      return renderUnoCardHTML(card, {
        style: `transform:rotate(${rot}deg);z-index:${i + 1};${!isTop ? "filter:brightness(0.75);" : ""}`
      });
    }).join("");

    // Pioche physique (épaisseur réelle selon le nombre de cartes restantes)
    const deckCount = (st.deck || []).length;
    const deckLayers = Math.min(5, Math.max(1, Math.ceil(deckCount / 18)));
    const canDrawNow = isMyTurn && !st.drawnCardId;
    const mustTakeStack = isMyTurn && (st.pendingDraw || 0) > 0;
    let deckLayersHtml = "";
    for (let l = deckLayers - 1; l >= 1; l--) {
      deckLayersHtml += `<div class="uno-deck-layer" style="transform:translate(${-l * 2}px, ${l * 2}px);"></div>`;
    }
    deckLayersHtml += `<div class="uno-card-back-face"><span>UNO</span></div>`;

    // Ma main en bas
    const myHandRaw = amInGame ? (st.hands?.[ctx.myId] || []) : [];
    const myHand = sortHand(myHandRaw);
    const myOverlap = myHand.length > 9 ? Math.max(-36, Math.floor((620 - 80) / myHand.length) - 80) : (myHand.length > 6 ? -12 : 4);
    const myMe = st.players?.[ctx.myId];

    const canClickUnoBtn = !isEnded && amInGame && (
      (myHand.length === 1 && !myMe?.unoSafe) ||
      (myHand.length === 2 && isMyTurn && !myMe?.preUno)
    );

    const myHandHtml = myHand.map((card, idx) => {
      const playable = isMyTurn && canPlayCard(card, st) && (!st.drawnCardId || st.drawnCardId === card.id);
      const isDrawnHl = st.drawnCardId === card.id;
      const ratio = myHand.length <= 1 ? 0 : (idx / (myHand.length - 1)) * 2 - 1;
      const rot = myHand.length > 3 ? (ratio * Math.min(10, myHand.length * 0.9)).toFixed(1) : "0";
      const ml = idx === 0 ? 0 : myOverlap;
      return renderUnoCardHTML(card, {
        extraCls: `${playable ? "playable" : ""} ${isDrawnHl ? "drawn-hl" : ""}`,
        attrs: playable ? `data-play-cid="${card.id}"` : "",
        style: `margin-left:${ml}px;transform:rotate(${rot}deg);z-index:${idx + 1};`
      });
    }).join("");

    // Podium si manche terminée
    let podiumHtml = "";
    if (isEnded) {
      const winP = st.players?.[st.winnerId];
      const ranked = order.map((pid) => ({
        p: st.players[pid],
        cnt: (st.hands?.[pid] || []).length,
        pts: (st.hands?.[pid] || []).reduce((s, c) => s + cardPointValue(c), 0)
      })).sort((a, b) => a.cnt - b.cnt || a.pts - b.pts);

      podiumHtml = `
        <div class="card" style="text-align:center;border:2px solid #22c55e;background:rgba(10,16,30,0.96);gap:10px;">
          <div style="font-size:2.4rem;">🏆</div>
          <h2 style="margin:0;color:#facc15;">VICTOIRE DE ${ctx.esc(winP?.name?.toUpperCase() || "?")} !</h2>
          <div style="display:flex;flex-direction:column;gap:5px;max-width:460px;width:100%;margin:0 auto;">
            ${ranked.map((r, i) => `
              <div class="uno-hof-row">
                <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`))} <strong style="color:${r.p?.color};">${ctx.esc(r.p?.name || "?")}</strong></span>
                <strong style="color:${i === 0 ? "#4ade80" : "#cbd5e1"};">${r.cnt === 0 ? "🏆 0 carte !" : `${r.cnt} carte${r.cnt > 1 ? "s" : ""} (${r.pts} pts)`}</strong>
              </div>
            `).join("")}
          </div>
          ${isHost ? `
            <div class="uno-row" style="justify-content:center;margin-top:4px;">
              <button type="button" id="uno-replay" class="btn-primary">🔄 REJOUER UNE MANCHE</button>
              <button type="button" id="uno-to-setup" class="btn-ghost">⚙️ Changer options</button>
            </div>
          ` : `<p class="hint">En attente de l'hôte (👑) pour relancer...</p>`}
        </div>
      `;
    }

    root.innerHTML = `
      <div class="card uno-card-panel" style="padding:11px 13px;">
        <div class="uno-topbar">
          <div class="uno-row">
            <strong style="color:#ef4444;font-size:1.05rem;">🎴 UNO</strong>
            <span class="role-badge" style="color:${actCol.light};border-color:${actCol.hex};">
              ${st.direction === 1 ? "↻ Sens horaire" : "↺ Sens antihoraire"}
            </span>
            ${!amInGame ? `<span class="role-badge" style="color:#7dd3fc;">👀 SPECTATEUR</span>` : ""}
          </div>
          <div class="uno-row">
            ${isHost && !isEnded && !curP?.isBot && !isMyTurn ? `<button type="button" id="uno-skip-afk" class="btn-ghost btn-mini">⏭️ Passer AFK</button>` : ""}
            <button type="button" id="uno-fs-btn" class="btn-ghost btn-mini">⛶ ${document.fullscreenElement === shellEl ? "Quitter plein écran" : "Plein écran"}</button>
            <button type="button" id="uno-btn-rules" class="uno-info-btn" title="Règles exactes">i</button>
            ${isHost ? `<button type="button" id="uno-top-setup" class="btn-ghost btn-mini">⚙️ Lobby</button>` : ""}
          </div>
        </div>

        ${podiumHtml}

        <div class="uno-arena">
          <div class="uno-table-stage" id="uno-table-stage">
            <div class="uno-table-oval"></div>

            <div class="uno-dir-ring" style="--ac:${actCol.hex};">
              <span class="uno-dir-badge">${st.direction === 1 ? "↻ SENS HORAIRE" : "↺ SENS INVERSE"}</span>
            </div>

            ${seatsHtml}

            <div class="uno-center-piles">
              <div class="uno-deck-wrap">
                ${(st.pendingDraw || 0) > 0 ? `<div class="uno-stack-alert">🔥 +${st.pendingDraw} (${st.pendingDrawType})</div>` : ""}
                <div id="uno-deck-anchor"
                     class="uno-deck-stack ${canDrawNow ? "can-draw" : ""} ${mustTakeStack ? "must-draw" : ""}"
                     title="${canDrawNow ? ((st.pendingDraw || 0) > 0 ? `Cliquer pour piocher +${st.pendingDraw} cartes` : "Cliquer pour piocher 1 carte") : "Pioche"}">
                  ${deckLayersHtml}
                </div>
                <span class="uno-deck-count">Pioche : ${deckCount}</span>
              </div>

              <div class="uno-discard-wrap">
                <div id="uno-discard-anchor" class="uno-discard-pile">
                  ${discardHtml}
                </div>
                <span class="uno-color-pill" style="--ac:${actCol.hex};">
                  <span class="uno-color-dot"></span>
                  <span>${actCol.name}</span>
                </span>
              </div>
            </div>
          </div>

          <div class="uno-log-strip">${ctx.esc(st.lastLog || "")}</div>

          ${amInGame ? `
            <div id="uno-my-dock" class="uno-my-dock ${isMyTurn ? "cur" : ""}">
              <div class="uno-topbar">
                <div class="uno-row">
                  ${avatarHTML(myMe, 28)}
                  <strong style="color:${myMe?.color || "#fff"};">${ctx.esc(myMe?.name || ctx.myPseudo)}</strong>
                  <span class="uno-seat-cnt ${myHand.length === 1 ? "uno" : ""}">${myHand.length} carte${myHand.length > 1 ? "s" : ""}</span>
                  ${isMyTurn ? `<span class="role-badge" style="background:rgba(250,204,21,0.22);border-color:#facc15;color:#fef08a;">🎯 C'EST TON TOUR</span>` : `<small style="color:#94a3b8;">Tour de <strong style="color:${curP?.color || "#fff"};">${ctx.esc(curP?.name || "?")}</strong></small>`}
                </div>

                <div class="uno-row">
                  ${canClickUnoBtn ? `<button type="button" id="uno-shout-btn" class="uno-shout-btn">📣 UNO !</button>` : ""}
                  ${myMe?.preUno && myHand.length === 2 ? `<span style="font-size:0.76rem;font-weight:900;color:#4ade80;">✓ UNO pré-annoncé !</span>` : ""}
                  ${isMyTurn && (st.pendingDraw || 0) > 0 ? `
                    <button type="button" id="uno-take-stack" class="btn-primary btn-mini" style="background:linear-gradient(135deg,#dc2626,#ea580c);">
                      📥 Piocher +${st.pendingDraw} cartes
                    </button>
                  ` : ""}
                  ${isMyTurn && !(st.pendingDraw > 0) && !st.drawnCardId ? `
                    <button type="button" id="uno-draw-btn" class="btn-ghost btn-mini" style="border-color:#38bdf8;color:#bae6fd;">
                      📥 Piocher 1 carte
                    </button>
                  ` : ""}
                  ${isMyTurn && st.drawnCardId ? `
                    <button type="button" id="uno-pass-btn" class="btn-primary btn-mini">
                      ⏭️ Garder & Passer
                    </button>
                  ` : ""}
                </div>
              </div>

              <div class="uno-hand-fan">
                ${myHandHtml || `<span style="color:#4ade80;font-weight:900;">🏆 Plus aucune carte !</span>`}
              </div>
            </div>
          ` : ""}
        </div>
      </div>
    `;

    // Déclenche l'animation de cartes volantes sur chaque nouvel événement !
    if (st.lastEvent?.id && st.lastEvent.id !== lastEventAnimId) {
      lastEventAnimId = st.lastEvent.id;
      if (serverNow() - (st.lastEvent.ts || 0) < 7000) {
        requestAnimationFrame(() => playEventFX(st.lastEvent));
      }
    }

    scheduleBotTurn(st);

    // Événements
    root.querySelector("#uno-fs-btn")?.addEventListener("click", toggleFullscreen);
    root.querySelector("#uno-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
    root.querySelector("#uno-top-setup")?.addEventListener("click", () => {
      if (confirm("Retourner au lobby UNO ?")) ctx.updateData("", { phase: "setup" });
    });
    root.querySelector("#uno-to-setup")?.addEventListener("click", () => ctx.updateData("", { phase: "setup" }));
    root.querySelector("#uno-replay")?.addEventListener("click", startGame);

    root.querySelector("#uno-shout-btn")?.addEventListener("click", actionShoutUno);
    root.querySelectorAll("[data-counter-uno]").forEach((b) => {
      b.addEventListener("click", () => actionCounterUno(b.dataset.counterUno));
    });

    if (canDrawNow) {
      root.querySelector("#uno-deck-anchor")?.addEventListener("click", () => executeDrawAction(false));
      root.querySelector("#uno-draw-btn")?.addEventListener("click", () => executeDrawAction(false));
      root.querySelector("#uno-take-stack")?.addEventListener("click", () => executeDrawAction(false));
    }
    root.querySelector("#uno-pass-btn")?.addEventListener("click", executePassAfterDraw);

    root.querySelector("#uno-skip-afk")?.addEventListener("click", () => {
      if (!ctx.isHost() || !latestState) return;
      const nxt = advanceTurnIndex(latestState, 1);
      ctx.updateData("", {
        turnIndex: nxt,
        drawnCardId: null,
        lastLog: `⏭️ Tour passé (AFK) — à ${latestState.players[latestState.order[nxt]]?.name || "?"} !`
      });
    });

    if (isMyTurn) {
      const handMap = new Map(myHand.map((c) => [c.id, c]));
      root.querySelectorAll("[data-play-cid]").forEach((el) => {
        el.addEventListener("click", () => {
          const card = handMap.get(el.dataset.playCid);
          if (card) executePlayCard(card, null, false);
        });
      });
    }
  }

  const onFsChange = () => render();
  document.addEventListener("fullscreenchange", onFsChange);
  const unsubPlayers = ctx.onPlayersChange?.(() => render());

  if (ctx.listenRecords) {
    ctx.listenRecords("uno", (recs) => {
      allRecords = recs || {};
      if (!latestState || !latestState.phase || latestState.phase === "setup") render();
    });
  }

  ctx.listenData("", (data) => {
    latestState = data;
    if (!data || !data.phase || data.phase === "setup") {
      publishedMatchId = null;
      lastEventAnimId = null;
    }
    render();
  });

  activeCleanup = () => {
    clearTimeout(botTimer);
    document.removeEventListener("fullscreenchange", onFsChange);
    if (document.fullscreenElement === shellEl) { try { document.exitFullscreen(); } catch {} }
    if (typeof unsubPlayers === "function") unsubPlayers();
  };

  render();
}

export function unmount() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
}
