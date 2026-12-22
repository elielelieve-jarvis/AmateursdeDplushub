// =========================================================
// YAM'S (YAHTZEE) 3D — MULTIJOUEUR SUR TAPIS DE DÉS
// 5 dés 3D Pokéball • 3 essais • Verrouillage live • Grille 13 cases + Bonus • Bots IA
// =========================================================
import { createDice3DOverlay, makeRandomDiceThrow } from "./dice3d.js";

const UPPER_CATS = [
  { id: "1", label: "As (1)",     hint: "Somme des 1", icon: "⚀" },
  { id: "2", label: "Deux (2)",   hint: "Somme des 2", icon: "⚁" },
  { id: "3", label: "Trois (3)",  hint: "Somme des 3", icon: "⚂" },
  { id: "4", label: "Quatre (4)", hint: "Somme des 4", icon: "⚃" },
  { id: "5", label: "Cinq (5)",   hint: "Somme des 5", icon: "⚄" },
  { id: "6", label: "Six (6)",    hint: "Somme des 6", icon: "⚅" }
];

const LOWER_CATS = [
  { id: "brelan", label: "Brelan",       hint: "3 identiques = somme des 5 dés", icon: "🎯" },
  { id: "carre",  label: "Carré",        hint: "4 identiques = somme des 5 dés", icon: "💎" },
  { id: "full",   label: "Full",         hint: "3 + 2 identiques = 25 pts",      icon: "🏠" },
  { id: "petite", label: "Petite Suite", hint: "4 dés qui se suivent = 30 pts",  icon: "🪜" },
  { id: "grande", label: "Grande Suite", hint: "5 dés qui se suivent = 40 pts",  icon: "🚀" },
  { id: "yams",   label: "YAM'S",        hint: "5 identiques = 50 pts",          icon: "🔥" },
  { id: "chance", label: "Chance",       hint: "Somme des 5 dés (joker)",        icon: "🍀" }
];

const ALL_CATS = [...UPPER_CATS, ...LOWER_CATS];
const CAT_BY_ID = Object.fromEntries(ALL_CATS.map((c) => [c.id, c]));

const BOT_PROFILES = [
  { name: "Bot_Yams",   color: "#facc15" },
  { name: "Bot_Full",   color: "#38bdf8" },
  { name: "Bot_Chance", color: "#ec4899" }
];

const DICE_PIPS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]]
};

function dieSVG(val) {
  const pts = DICE_PIPS[val] || [];
  return `
    <svg viewBox="0 0 100 100" class="ym-die-svg">
      <rect x="5" y="5" width="90" height="90" rx="18" fill="#fffdf8" stroke="#cbd5e1" stroke-width="5"/>
      ${pts.length > 0
        ? pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10.2" fill="${val === 6 ? "#dc2626" : "#0f172a"}"/>`).join("")
        : `<text x="50" y="64" text-anchor="middle" font-size="44" font-weight="900" fill="#94a3b8">?</text>`}
    </svg>
  `;
}

// --- MOTEUR DE SCORING OFFICIEL YAM'S ---
function countFaces(dice) {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) {
    if (d >= 1 && d <= 6) counts[d]++;
  }
  return counts;
}

function isFiveOfAKind(dice) {
  if (!Array.isArray(dice) || dice.length !== 5 || dice[0] < 1) return false;
  return dice.every((d) => d === dice[0]);
}

function scoreCategory(catId, dice) {
  if (!Array.isArray(dice) || dice.length !== 5 || dice.some((d) => !d || d < 1)) return 0;
  const counts = countFaces(dice);
  const sum = dice.reduce((a, b) => a + b, 0);
  const freqs = counts.slice(1).filter((n) => n > 0).sort((a, b) => b - a);
  const uniq = new Set(dice);

  if (catId >= "1" && catId <= "6") {
    const face = Number(catId);
    return counts[face] * face;
  }
  if (catId === "brelan") return freqs[0] >= 3 ? sum : 0;
  if (catId === "carre")  return freqs[0] >= 4 ? sum : 0;
  if (catId === "full")   return (freqs[0] === 3 && freqs[1] === 2) || freqs[0] === 5 ? 25 : 0;
  if (catId === "petite") {
    const has = (arr) => arr.every((v) => uniq.has(v));
    return (has([1, 2, 3, 4]) || has([2, 3, 4, 5]) || has([3, 4, 5, 6])) ? 30 : 0;
  }
  if (catId === "grande") {
    const has = (arr) => arr.every((v) => uniq.has(v));
    return (has([1, 2, 3, 4, 5]) || has([2, 3, 4, 5, 6])) ? 40 : 0;
  }
  if (catId === "yams")   return freqs[0] === 5 ? 50 : 0;
  if (catId === "chance") return sum;
  return 0;
}

function computePlayerTotals(scoresObj = {}, yamsBonus = 0) {
  let upper = 0;
  let lower = 0;
  let filled = 0;
  for (const c of UPPER_CATS) {
    if (typeof scoresObj[c.id] === "number") {
      upper += scoresObj[c.id];
      filled++;
    }
  }
  for (const c of LOWER_CATS) {
    if (typeof scoresObj[c.id] === "number") {
      lower += scoresObj[c.id];
      filled++;
    }
  }
  const upperBonus = upper >= 63 ? 35 : 0;
  const bonusY = Number(yamsBonus) || 0;
  return {
    upper,
    upperBonus,
    lower,
    yamsBonus: bonusY,
    filled,
    total: upper + upperBonus + lower + bonusY
  };
}

// --- IA BOT YAM'S ---
function botChooseBestCategory(dice, scoresObj) {
  const open = ALL_CATS.filter((c) => typeof scoresObj[c.id] !== "number");
  if (open.length === 0) return null;

  let bestCat = open[0].id;
  let bestVal = -Infinity;

  for (const c of open) {
    const pts = scoreCategory(c.id, dice);
    let utility = pts;
    // Priorise les figures rares si réussies
    if (c.id === "yams" && pts === 50) utility += 45;
    else if (c.id === "grande" && pts === 40) utility += 22;
    else if (c.id === "petite" && pts === 30) utility += 14;
    else if (c.id === "full" && pts === 25) utility += 12;
    // Garde Chance en secours sauf gros score
    if (c.id === "chance" && pts < 22) utility -= 12;
    // Si 0 point forcé -> sacrifie en priorité As (1), Deux (2), Yam's ou Grande Suite
    if (pts === 0) {
      const sacrificePenalty = { "1": -2, "2": -4, "yams": -6, "grande": -8, "carre": -10, "3": -12, "full": -14, "petite": -15, "brelan": -16, "4": -18, "5": -20, "6": -22, "chance": -30 };
      utility = sacrificePenalty[c.id] ?? -15;
    }
    if (utility > bestVal) {
      bestVal = utility;
      bestCat = c.id;
    }
  }
  return bestCat;
}

function botDecideKeepOrScore(dice, scoresObj) {
  // Si Yam's, Grande Suite ou Full dispo -> marque direct !
  if (typeof scoresObj.yams !== "number" && scoreCategory("yams", dice) === 50) return { action: "score", cat: "yams" };
  if (typeof scoresObj.grande !== "number" && scoreCategory("grande", dice) === 40) return { action: "score", cat: "grande" };
  if (typeof scoresObj.full !== "number" && scoreCategory("full", dice) === 25) return { action: "score", cat: "full" };

  const counts = countFaces(dice);
  // Cherche une suite de 4 si Petite/Grande Suite libre
  const uniq = new Set(dice);
  if (typeof scoresObj.grande !== "number" || typeof scoresObj.petite !== "number") {
    for (const seq of [[2, 3, 4, 5], [1, 2, 3, 4], [3, 4, 5, 6]]) {
      if (seq.every((v) => uniq.has(v))) {
        const seen = new Set();
        const kept = dice.map((d) => {
          if (seq.includes(d) && !seen.has(d)) { seen.add(d); return true; }
          return false;
        });
        return { action: "reroll", kept };
      }
    }
  }

  // Sinon garde la face la plus fréquente (à égalité, la plus haute valeur dont la case haute est libre)
  let bestFace = 6;
  let bestScore = -1;
  for (let f = 1; f <= 6; f++) {
    if (counts[f] === 0) continue;
    const bonusFree = typeof scoresObj[String(f)] !== "number" ? 0.5 : 0;
    const sc = counts[f] * 10 + f * 0.4 + bonusFree;
    if (sc > bestScore) { bestScore = sc; bestFace = f; }
  }
  const kept = dice.map((d) => d === bestFace);
  if (kept.every(Boolean)) return { action: "score", cat: botChooseBestCategory(dice, scoresObj) };
  return { action: "reroll", kept };
}

// --- BRUITAGES WEB AUDIO ---
function createYamsAudio() {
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
    lock: (on) => beep(on ? 520 : 380, on ? 740 : 280, 0.05, "sine", 0.1),
    score: () => { beep(523, 659, 0.09, "triangle", 0.14, 0); beep(659, 880, 0.13, "triangle", 0.14, 0.07); },
    scratch: () => beep(210, 130, 0.14, "sawtooth", 0.11),
    yams: () => [523, 659, 784, 1046, 1318].forEach((f, i) => beep(f, f, 0.2, "triangle", 0.17, i * 0.075)),
    win: () => [523, 659, 784, 1046, 784, 1318].forEach((f, i) => beep(f, f, 0.24, "triangle", 0.18, i * 0.09))
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createYamsAudio();
  const dice3d = createDice3DOverlay();

  let latestState = null;
  let allRecords = {};
  let publishedMatchId = null;

  // Config Lobby Hôte
  let cfgBots = 0; // 0 = Auto

  // Timers & verrous locaux
  let botTimer = null;
  let staleThrowTimer = null;
  let actionLock = false;
  let lastLogIdPlayed = null;

  function avatarHTML(p, size = 24) {
    if (!p) return "";
    if (p.isBot) {
      return `<span class="ym-av-bot" style="width:${size}px;height:${size}px;border-color:${p.color || "#38bdf8"};">🤖</span>`;
    }
    const src = ctx.safeAvatar ? ctx.safeAvatar(p.avatar) : "";
    const col = p.color || "#38bdf8";
    if (!src) {
      return `<span class="ym-av-fb" style="width:${size}px;height:${size}px;border-color:${col};background:${col}44;">${ctx.esc((p.name || "?").slice(0, 2).toUpperCase())}</span>`;
    }
    return `<img class="ym-av-img" src="${src}" alt="" style="width:${size}px;height:${size}px;border-color:${col};" />`;
  }

  container.innerHTML = `
    <style>
      .ym-shell { position: relative; width: 100%; display: flex; flex-direction: column; gap: 10px; }
      .ym-shell:fullscreen { background: #070b14; padding: 12px 16px; height: 100vh; overflow-y: auto; }
      #ym-root { display: flex; flex-direction: column; gap: 11px; width: 100%; }

      .ym-card { display: flex; flex-direction: column; gap: 11px; }
      .ym-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
      .ym-topbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }

      .ym-info-btn {
        width: 34px; height: 34px; border-radius: 50%; padding: 0;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 1rem; font-family: Georgia, serif;
        background: rgba(56, 189, 248, 0.16); border: 2px solid #38bdf8; color: #ffffff;
        cursor: pointer; transition: 0.14s;
      }
      .ym-info-btn:hover { background: #38bdf8; color: #090b14; transform: scale(1.06); }

      .ym-chip {
        padding: 6px 11px; border-radius: 9px; font-size: 0.8rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .ym-chip.active { border-color: #facc15; background: rgba(250, 204, 21, 0.24); color: #ffffff; }

      .ym-av-img, .ym-av-fb, .ym-av-bot {
        border-radius: 50%; flex-shrink: 0; object-fit: cover;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 0.64rem; color: #ffffff;
        border: 2px solid #38bdf8; background: #090b14;
      }
      .ym-av-bot { font-size: 0.86rem; background: rgba(168, 85, 247, 0.25); }

      /* BANDEAU ORDRE DES TOURS */
      .ym-order-bar {
        display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6px;
        padding: 7px 10px; border-radius: 12px;
        background: rgba(8, 12, 24, 0.92); border: 1px solid rgba(255,255,255,0.12);
      }
      .ym-ord-pill {
        display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 99px;
        background: rgba(255,255,255,0.05); border: 1.5px solid rgba(255,255,255,0.14);
        font-size: 0.77rem; font-weight: 800; color: #cbd5e1; transition: 0.16s;
      }
      .ym-ord-pill.cur {
        border-color: #facc15; background: rgba(250, 204, 21, 0.22); color: #ffffff;
        box-shadow: 0 0 16px rgba(250, 204, 21, 0.45); transform: scale(1.06);
      }
      .ym-ord-pill.nxt {
        border-color: rgba(0, 212, 255, 0.65); background: rgba(0, 212, 255, 0.12); color: #e0f2fe;
      }

      /* LAYOUT PRINCIPAL : TAPIS 3D À GAUCHE + FEUILLE DE MARQUE À DROITE */
      .ym-layout {
        display: grid;
        grid-template-columns: minmax(310px, 500px) minmax(300px, 1fr);
        gap: 14px;
        align-items: start;
      }
      @media (max-width: 920px) { .ym-layout { grid-template-columns: 1fr; } }

      /* TAPIS DE LANCER EN BOIS & FEUTRE VERT (HÔTE DU DICE3D) */
      .ym-tray-col { display: flex; flex-direction: column; gap: 10px; }

      .ym-tray {
        position: relative;
        width: 100%; min-height: 375px;
        border-radius: 18px;
        background: radial-gradient(circle at 50% 42%, #156338 0%, #0d4526 65%, #072917 100%);
        border: 8px solid #5c3314;
        outline: 2px solid #d4a36a;
        box-shadow:
          inset 0 0 48px rgba(0, 0, 0, 0.55),
          0 14px 34px rgba(0, 0, 0, 0.6);
        padding: 14px 12px 16px;
        display: flex; flex-direction: column; justify-content: space-between; align-items: center; gap: 12px;
        user-select: none; -webkit-user-select: none;
        overflow: hidden;
      }

      .ym-tray-head {
        width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;
        padding: 6px 11px; border-radius: 10px;
        background: rgba(6, 12, 18, 0.72); border: 1px solid rgba(254, 240, 138, 0.25);
        font-size: 0.78rem; font-weight: 800; color: #f8fafc;
      }
      .ym-tries-dots { display: inline-flex; gap: 5px; align-items: center; }
      .ym-try-dot {
        width: 10px; height: 10px; border-radius: 50%;
        background: #22c55e; box-shadow: 0 0 8px #22c55e;
      }
      .ym-try-dot.used { background: rgba(255,255,255,0.18); box-shadow: none; }

      /* RACK DES 5 DÉS INTERACTIFS (GARDÉS vs LIBRES) */
      .ym-dice-rack {
        width: 100%;
        display: grid; grid-template-columns: repeat(5, 1fr); gap: clamp(6px, 1.4vw, 12px);
        align-items: center; justify-items: center;
        padding: 14px 4px;
      }
      .ym-die-slot {
        display: flex; flex-direction: column; align-items: center; gap: 5px;
        width: 100%; max-width: 78px;
        cursor: default; transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .ym-die-slot.clickable { cursor: pointer; }
      .ym-die-slot.clickable:hover { transform: translateY(-5px) scale(1.05); }
      .ym-die-slot.kept { transform: translateY(-12px); }

      .ym-die-box {
        width: 100%; aspect-ratio: 1 / 1; border-radius: 14px; position: relative;
        transition: box-shadow 0.16s ease, transform 0.16s ease;
      }
      .ym-die-slot.kept .ym-die-box {
        box-shadow: 0 0 0 3px #facc15, 0 0 22px rgba(250, 204, 21, 0.78);
      }
      .ym-die-slot.free-hl .ym-die-box {
        box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.65), 0 6px 14px rgba(0, 0, 0, 0.5);
      }
      .ym-die-svg { width: 100%; height: 100%; display: block; filter: drop-shadow(0 5px 8px rgba(0,0,0,0.45)); }

      .ym-die-tag {
        font-size: 0.66rem; font-weight: 900; padding: 2px 7px; border-radius: 99px;
        white-space: nowrap;
        background: rgba(8, 12, 24, 0.82); border: 1px solid rgba(255,255,255,0.2); color: #cbd5e1;
      }
      .ym-die-slot.kept .ym-die-tag {
        background: #facc15; border-color: #fef08a; color: #090b14;
      }

      .ym-tray-actions {
        width: 100%; display: flex; flex-direction: column; align-items: center; gap: 7px;
      }
      .ym-log {
        width: 100%; padding: 8px 11px; border-radius: 10px; text-align: center;
        background: rgba(8, 12, 24, 0.9); border: 1px solid rgba(255,255,255,0.12);
        font-size: 0.8rem; font-weight: 800; color: #e2e8f0;
      }

      /* === FEUILLE DE MARQUE YAM'S (TOUS LES JOUEURS CÔTE À CÔTE) === */
      .ym-sheet-wrap {
        width: 100%; overflow-x: auto;
        background: rgba(9, 13, 25, 0.96);
        border: 1.5px solid rgba(255, 255, 255, 0.14);
        border-radius: 14px;
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.5);
      }
      .ym-table {
        width: 100%; border-collapse: collapse; font-size: 0.8rem;
      }
      .ym-table th, .ym-table td {
        padding: 6px 8px; border-bottom: 1px solid rgba(255,255,255,0.08);
        border-right: 1px solid rgba(255,255,255,0.06);
        text-align: center; white-space: nowrap;
      }
      .ym-table th:first-child, .ym-table td:first-child {
        text-align: left; position: sticky; left: 0; z-index: 2;
        background: #0c1222; min-width: 132px;
      }
      .ym-table thead th {
        background: #11192e; font-weight: 900; padding: 8px 6px;
        border-bottom: 2px solid rgba(255,255,255,0.16);
      }
      .ym-table th.cur-col {
        background: linear-gradient(180deg, rgba(250, 204, 21, 0.24), rgba(17, 25, 46, 0.98));
        border-bottom-color: #facc15;
      }
      .ym-table td.cur-col {
        background: rgba(250, 204, 21, 0.05);
      }
      .ym-sec-row td {
        background: rgba(56, 189, 248, 0.12) !important;
        color: #7dd3fc; font-weight: 900; font-size: 0.72rem; letter-spacing: 0.7px;
        text-transform: uppercase; padding: 4px 8px;
      }
      .ym-sub-row td {
        background: rgba(255, 255, 255, 0.05) !important;
        font-weight: 900; color: #cbd5e1; font-family: ui-monospace, monospace;
      }
      .ym-tot-row td {
        background: linear-gradient(90deg, rgba(250, 204, 21, 0.18), rgba(249, 115, 22, 0.14)) !important;
        font-weight: 900; font-size: 0.95rem; color: #fef08a; font-family: ui-monospace, monospace;
        border-top: 2px solid #facc15;
      }

      /* Cellules cliquables (aperçu points en direct) */
      .ym-pick-btn {
        width: 100%; min-width: 52px; padding: 4px 7px; border-radius: 7px;
        font-family: ui-monospace, monospace; font-weight: 900; font-size: 0.84rem;
        cursor: pointer; transition: 0.12s;
      }
      .ym-pick-btn.pos {
        background: rgba(34, 197, 94, 0.2); border: 1.5px solid #22c55e; color: #86efac;
      }
      .ym-pick-btn.pos:hover {
        background: #22c55e; color: #052e16; transform: scale(1.07);
        box-shadow: 0 0 14px rgba(34, 197, 94, 0.75);
      }
      .ym-pick-btn.big {
        background: rgba(250, 204, 21, 0.26); border: 1.5px solid #facc15; color: #fef08a;
        box-shadow: 0 0 10px rgba(250, 204, 21, 0.35);
      }
      .ym-pick-btn.big:hover {
        background: #facc15; color: #090b14; transform: scale(1.08);
      }
      .ym-pick-btn.zero {
        background: rgba(239, 68, 68, 0.12); border: 1px dashed rgba(239, 68, 68, 0.55); color: #fca5a5;
      }
      .ym-pick-btn.zero:hover {
        background: rgba(239, 68, 68, 0.35); color: #ffffff;
      }
      .ym-scored-val { font-family: ui-monospace, monospace; font-weight: 900; color: #f8fafc; }
      .ym-scored-val.zero { color: #64748b; text-decoration: line-through; }
      .ym-scored-val.just { color: #facc15; text-shadow: 0 0 8px rgba(250, 204, 21, 0.6); }

      /* MODALE ℹ️ RÈGLES */
      .ym-modal-bg {
        position: fixed; inset: 0; z-index: 1260;
        background: rgba(4, 7, 16, 0.84); backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .ym-shell:fullscreen .ym-modal-bg { position: absolute; }
      .ym-modal-bg.hidden { display: none; }
      .ym-modal-box {
        width: 100%; max-width: 620px; max-height: 88vh; overflow-y: auto;
        display: flex; flex-direction: column; gap: 11px;
      }
      .ym-rule-item {
        padding: 10px 12px; border-radius: 10px; background: rgba(255,255,255,0.04);
        border-left: 3.5px solid var(--rc, #facc15); font-size: 0.84rem; color: #e2e8f0; line-height: 1.44;
      }
      .ym-rule-item strong { display: block; color: var(--rc, #facc15); margin-bottom: 3px; font-size: 0.9rem; }

      .ym-hof {
        background: rgba(8, 11, 22, 0.88); border: 1px solid rgba(250, 204, 21, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px;
      }
      .ym-hof-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 0.84rem; padding: 5px 9px; border-radius: 8px; background: rgba(255,255,255,0.04);
      }
    </style>

    <div id="ym-shell" class="ym-shell">
      <div id="ym-root"></div>

      <!-- MODALE ℹ️ RÈGLES YAM'S -->
      <div id="ym-rules-modal" class="ym-modal-bg hidden">
        <div class="card ym-modal-box">
          <div class="ym-topbar">
            <h3 style="margin:0;color:#facc15;">ℹ️ Règles exactes — Yam's 3D (Yahtzee)</h3>
            <button type="button" id="ym-rules-close" class="btn-ghost btn-mini">✕ Fermer</button>
          </div>

          <div class="ym-rule-item" style="--rc:#22c55e;">
            <strong>🎲 1. Déroulement d'un tour (3 essais max)</strong>
            • <strong>Essai 1 :</strong> attrape les <strong>5 dés 3D</strong> et balance-les sur le tapis !<br/>
            • Clique sur les dés que tu veux <strong>🔒 Garder</strong>, puis relance les dés libres (<strong>Essai 2</strong> et <strong>Essai 3</strong>).<br/>
            • À tout moment après le 1ᵉʳ lancer (et obligatoirement après le 3ᵉ), clique sur une case libre de ta feuille de marque pour inscrire ton score.
          </div>

          <div class="ym-rule-item" style="--rc:#38bdf8;">
            <strong>🔢 2. Section Haute (1 à 6) & Bonus +35 pts</strong>
            Chaque case additionne uniquement les dés de cette valeur (ex. trois <strong>6</strong> = <strong>18 pts</strong>).<br/>
            Si ton total de la section haute atteint au moins <strong>63 pts</strong> (l'équivalent de 3 dés sur chaque chiffre), tu remportes automatiquement le <strong>Bonus +35 pts</strong> !
          </div>

          <div class="ym-rule-item" style="--rc:#facc15;">
            <strong>🏆 3. Section Basse (Figures)</strong>
            • <strong>Brelan :</strong> 3 dés identiques → somme des 5 dés.<br/>
            • <strong>Carré :</strong> 4 dés identiques → somme des 5 dés.<br/>
            • <strong>Full :</strong> 3 d'une valeur + 2 d'une autre → <strong>25 pts</strong>.<br/>
            • <strong>Petite Suite :</strong> 4 dés qui se suivent (1-2-3-4, 2-3-4-5 ou 3-4-5-6) → <strong>30 pts</strong>.<br/>
            • <strong>Grande Suite :</strong> 5 dés qui se suivent (1-2-3-4-5 ou 2-3-4-5-6) → <strong>40 pts</strong>.<br/>
            • <strong>🔥 YAM'S :</strong> 5 dés identiques → <strong>50 pts</strong> (et <strong>+100 pts de Bonus</strong> sur chaque Yam's supplémentaire réussi dans la partie !).<br/>
            • <strong>🍀 Chance :</strong> somme des 5 dés sans condition.
          </div>

          <div class="ym-rule-item" style="--rc:#ef4444;">
            <strong>❌ 4. Barrer une case (0 pt)</strong>
            Si tes 5 dés ne te permettent pas de marquer dans les figures restantes, tu dois sacrifier une case libre en y inscrivant <strong>0</strong>. La partie se termine après <strong>13 tours</strong> quand toute la grille est remplie.
          </div>
        </div>
      </div>
    </div>
  `;

  const shellEl = container.querySelector("#ym-shell");
  const root = container.querySelector("#ym-root");
  const rulesModal = container.querySelector("#ym-rules-modal");

  container.querySelector("#ym-rules-close").addEventListener("click", () => rulesModal.classList.add("hidden"));
  rulesModal.addEventListener("click", (e) => { if (e.target === rulesModal) rulesModal.classList.add("hidden"); });

  function toggleFullscreen() {
    if (!document.fullscreenElement) shellEl.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  function canActNow(st) {
    if (!st || st.phase !== "playing") return false;
    const curId = st.order?.[st.turnIndex];
    if (curId === ctx.myId) return true;
    const curP = st.players?.[curId];
    if (curP && !curP.isBot && !ctx.getPlayers()[curId] && ctx.isHost()) return true;
    return false;
  }

  // --- DÉMARRER UNE PARTIE DE YAM'S ---
  async function startGame() {
    if (!ctx.isHost()) return;
    const humans = Object.values(ctx.getPlayers());
    const playersObj = {};
    const scores = {};
    const yamsBonuses = {};
    const order = [];

    humans.forEach((p) => {
      playersObj[p.id] = { id: p.id, name: p.name, color: p.color, avatar: p.avatar || "", isBot: false };
      scores[p.id] = {};
      yamsBonuses[p.id] = 0;
      order.push(p.id);
    });

    const nbBots = cfgBots > 0 ? cfgBots : (humans.length < 2 ? 1 : 0);
    for (let i = 0; i < nbBots; i++) {
      const bp = BOT_PROFILES[i % BOT_PROFILES.length];
      const bid = `ybot_${i + 1}`;
      playersObj[bid] = { id: bid, name: bp.name, color: bp.color, avatar: "", isBot: true };
      scores[bid] = {};
      yamsBonuses[bid] = 0;
      order.push(bid);
    }

    // Mélange l'ordre de passage
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }

    const now = serverNow();
    publishedMatchId = null;
    lastLogIdPlayed = null;
    dice3d.hide();

    await ctx.setData("", {
      matchId: now,
      phase: "playing",
      order,
      players: playersObj,
      scores,
      yamsBonuses,
      turnIndex: 0,
      roundNum: 1,
      rollsUsed: 0,
      dice: [0, 0, 0, 0, 0],
      kept: [false, false, false, false, false],
      activeThrow: null,
      lastScored: null,
      lastLog: {
        id: `lg_${now}`,
        sound: "",
        text: `🎲 Nouvelle partie de Yam's 3D ! ${playersObj[order[0]].name} ouvre le bal.`
      }
    });
  }

  // --- APPLIQUE LE RÉSULTAT DU LANCER 3D DANS FIREBASE ---
  async function applyRollOutcome(throwPayload, byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing" || (st0.rollsUsed || 0) >= 3) return;
    if (!byBot && !canActNow(st0)) return;

    const pid = st0.order?.[st0.turnIndex];
    const p = st0.players?.[pid];
    if (!p) return;

    const curDice = Array.isArray(st0.dice) && st0.dice.length === 5 ? [...st0.dice] : [0, 0, 0, 0, 0];
    const kept = Array.isArray(st0.kept) && st0.kept.length === 5 ? [...st0.kept] : [false, false, false, false, false];
    const targetIndices = Array.isArray(throwPayload?.targetIndices)
      ? throwPayload.targetIndices
      : (st0.rollsUsed === 0 ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4].filter((i) => !kept[i]));

    const vals = Array.isArray(throwPayload?.values) ? throwPayload.values : [];
    targetIndices.forEach((slotIdx, k) => {
      if (slotIdx >= 0 && slotIdx < 5) {
        curDice[slotIdx] = Math.max(1, Math.min(6, Number(vals[k]) || (1 + Math.floor(Math.random() * 6))));
      }
    });

    const nextRolls = (st0.rollsUsed || 0) + 1;
    const now = serverNow();
    const isYamsNow = isFiveOfAKind(curDice);

    await ctx.updateData("", {
      dice: curDice,
      kept: st0.rollsUsed === 0 ? [false, false, false, false, false] : kept,
      rollsUsed: nextRolls,
      activeThrow: null,
      lastLog: {
        id: `lg_${now}`,
        sound: isYamsNow ? "yams" : "",
        text: isYamsNow
          ? `🔥 INCROYABLE ! ${p.name} sort un YAM'S DE ${curDice[0]} (essai ${nextRolls}/3) !`
          : `🎲 ${p.name} (essai ${nextRolls}/3) : [ ${curDice.join(" · ")} ]`
      }
    });
  }

  // Ouvre le lancer 3D Pokéball sur le tapis pour les X dés non verrouillés !
  function openInteractiveRoll() {
    const st = latestState;
    if (!st || st.phase !== "playing" || st.activeThrow || dice3d.isOpen()) return;
    if (!canActNow(st) || (st.rollsUsed || 0) >= 3) return;

    const curPid = st.order?.[st.turnIndex];
    const curP = st.players?.[curPid];
    if (!curP) return;

    const kept = Array.isArray(st.kept) ? st.kept : [false, false, false, false, false];
    const targetIndices = (st.rollsUsed || 0) === 0
      ? [0, 1, 2, 3, 4]
      : [0, 1, 2, 3, 4].filter((i) => !kept[i]);

    if (targetIndices.length === 0) return;

    const trayEl = root.querySelector("#ym-tray");
    if (trayEl) dice3d.attach(trayEl);

    dice3d.promptThrow({
      count: targetIndices.length,
      title: `👆 ${curP.name} : balance ${targetIndices.length === 1 ? "le dé" : `les ${targetIndices.length} dés`} (essai ${(st.rollsUsed || 0) + 1}/3)`,
      accentColor: curP.color || "#facc15",
      rollerName: curP.name,
      rollerColor: curP.color || "#facc15",
      onRelease: (throwPayload) => {
        ctx.updateData("", {
          activeThrow: {
            ...throwPayload,
            playerId: curPid,
            targetIndices,
            ts: serverNow()
          }
        });
      },
      onComplete: (throwPayload) => {
        applyRollOutcome({ ...throwPayload, targetIndices }, false);
      }
    });
  }

  async function toggleKeepDie(idx) {
    const st = latestState;
    if (!st || st.phase !== "playing" || st.activeThrow || dice3d.isOpen()) return;
    if (!canActNow(st)) return;
    if ((st.rollsUsed || 0) <= 0 || (st.rollsUsed || 0) >= 3) return;

    const kept = Array.isArray(st.kept) && st.kept.length === 5 ? [...st.kept] : [false, false, false, false, false];
    kept[idx] = !kept[idx];
    fx.lock(kept[idx]);
    await ctx.updateData("", { kept });
  }

  // --- INSCRIRE LE SCORE DANS UNE CATÉGORIE ---
  async function commitScore(catId, byBot = false) {
    const st0 = latestState;
    if (!st0 || st0.phase !== "playing" || st0.activeThrow || (st0.rollsUsed || 0) <= 0) return;
    if (!byBot && (actionLock || !canActNow(st0))) return;

    const pid = st0.order?.[st0.turnIndex];
    const p = st0.players?.[pid];
    if (!p || !CAT_BY_ID[catId]) return;

    const curScores = st0.scores?.[pid] || {};
    if (typeof curScores[catId] === "number") return;

    if (!byBot) {
      actionLock = true;
      setTimeout(() => { actionLock = false; }, 280);
    }

    const dice = st0.dice || [1, 1, 1, 1, 1];
    const pts = scoreCategory(catId, dice);
    const extraYams = isFiveOfAKind(dice) && curScores.yams === 50;
    const nextYamsBonus = (st0.yamsBonuses?.[pid] || 0) + (extraYams ? 100 : 0);

    const nextScoresAll = JSON.parse(JSON.stringify(st0.scores || {}));
    if (!nextScoresAll[pid]) nextScoresAll[pid] = {};
    nextScoresAll[pid][catId] = pts;

    const nextOrder = st0.order || [];
    const nextTurnIdx = (st0.turnIndex + 1) % nextOrder.length;
    const wrappedRound = nextTurnIdx === 0;
    const nextRoundNum = wrappedRound ? (st0.roundNum || 1) + 1 : (st0.roundNum || 1);

    // Vérifie si tous les joueurs ont rempli les 13 cases
    const allFinished = nextOrder.every((id) => computePlayerTotals(nextScoresAll[id], st0.yamsBonuses?.[id]).filled >= ALL_CATS.length);
    const now = serverNow();
    const catMeta = CAT_BY_ID[catId];
    const sound = allFinished ? "win" : (catId === "yams" && pts === 50) || extraYams ? "yams" : (pts === 0 ? "scratch" : "score");

    await ctx.updateData("", {
      [`scores/${pid}/${catId}`]: pts,
      [`yamsBonuses/${pid}`]: nextYamsBonus,
      phase: allFinished ? "ended" : "playing",
      turnIndex: allFinished ? st0.turnIndex : nextTurnIdx,
      roundNum: allFinished ? 13 : Math.min(13, nextRoundNum),
      rollsUsed: 0,
      dice: [0, 0, 0, 0, 0],
      kept: [false, false, false, false, false],
      activeThrow: null,
      lastScored: { pid, catId, pts, ts: now },
      lastLog: {
        id: `lg_${now}`,
        sound,
        text: allFinished
          ? `🏆 ${p.name} termine sur ${catMeta.label} (+${pts} pts) — FIN DE LA PARTIE !`
          : (pts === 0
              ? `❌ ${p.name} barre la case ${catMeta.label} (0 pt).`
              : `✅ ${p.name} marque ${pts} pts en ${catMeta.label}${extraYams ? " (+100 BONUS YAM'S !)" : ""} !`)
      }
    });
  }

  // --- PILOTAGE BOT IA (LANCE LES VRAIS DÉS 3D !) ---
  function scheduleBotIfNeeded(st) {
    clearTimeout(botTimer);
    if (!ctx.isHost() || !st || st.phase !== "playing") return;
    if (st.activeThrow || dice3d.isOpen()) return;

    const curPid = st.order?.[st.turnIndex];
    const curP = st.players?.[curPid];
    if (!curP || !curP.isBot) return;

    botTimer = setTimeout(() => {
      const s = latestState;
      if (!s || s.phase !== "playing" || s.order?.[s.turnIndex] !== curPid || s.activeThrow || dice3d.isOpen()) return;
      const pScores = s.scores?.[curPid] || {};

      if ((s.rollsUsed || 0) === 0) {
        const targetIndices = [0, 1, 2, 3, 4];
        const botThrow = {
          ...makeRandomDiceThrow(5, curP.name, curP.color),
          playerId: curPid,
          targetIndices,
          ts: serverNow()
        };
        const trayEl = root.querySelector("#ym-tray");
        if (trayEl) dice3d.attach(trayEl);
        ctx.updateData("", { activeThrow: botThrow });
        dice3d.playThrow(botThrow, {
          title: `🎲 🤖 ${curP.name} lance les 5 dés...`,
          onComplete: () => applyRollOutcome(botThrow, true)
        });
        return;
      }

      if ((s.rollsUsed || 0) < 3) {
        const decision = botDecideKeepOrScore(s.dice, pScores);
        if (decision.action === "score" && decision.cat) {
          commitScore(decision.cat, true);
          return;
        }
        const kept = decision.kept || [false, false, false, false, false];
        const targetIndices = [0, 1, 2, 3, 4].filter((i) => !kept[i]);
        if (targetIndices.length === 0) {
          commitScore(botChooseBestCategory(s.dice, pScores), true);
          return;
        }
        const botThrow = {
          ...makeRandomDiceThrow(targetIndices.length, curP.name, curP.color),
          playerId: curPid,
          targetIndices,
          ts: serverNow()
        };
        const trayEl = root.querySelector("#ym-tray");
        if (trayEl) dice3d.attach(trayEl);
        ctx.updateData("", { kept, activeThrow: botThrow });
        dice3d.playThrow(botThrow, {
          title: `🎲 🤖 ${curP.name} relance ${targetIndices.length} dé${targetIndices.length > 1 ? "s" : ""}...`,
          onComplete: () => applyRollOutcome(botThrow, true)
        });
        return;
      }

      const bestCat = botChooseBestCategory(s.dice, pScores);
      if (bestCat) commitScore(bestCat, true);
    }, 900);
  }

  function publishFinalScores(st) {
    if (!ctx.isHost() || !st?.matchId || publishedMatchId === st.matchId) return;
    publishedMatchId = st.matchId;

    const ranked = (st.order || []).map((pid) => ({
      p: st.players[pid],
      ...computePlayerTotals(st.scores?.[pid], st.yamsBonuses?.[pid])
    })).sort((a, b) => b.total - a.total);

    if (ranked.length === 0) return;
    const top = ranked[0];
    const humans = ranked.filter((r) => r.p && !r.p.isBot);

    if (humans.length > 0) {
      ctx.publishScore?.(st.matchId, humans.map((r) => ({
        name: r.p.name,
        color: r.p.color,
        pts: r.total,
        best: r.total,
        wins: r.p.id === top.p.id ? 1 : 0,
        games: 1
      })), {
        title: `🎲 ${top.p.name}`,
        scoreLabel: `${top.total} pts (Yam's)`,
        detail: ranked.slice(0, 4).map((r) => `${r.p.name}: ${r.total} pts`).join(" • "),
        sortValue: top.total
      });
    }

    // Record All-Time (meilleur score Yam's individuel)
    if (ctx.saveRecord) {
      humans.forEach((r) => {
        const key = r.p.name.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 22) || r.p.id;
        const prev = allRecords[key];
        if (!prev || r.total > (prev.score || 0)) {
          ctx.saveRecord("jeuxdes", key, {
            name: r.p.name,
            color: r.p.color,
            score: r.total,
            scoreLabel: `${r.total} pts`,
            sortValue: r.total,
            ts: serverNow()
          });
        }
      });
    }
  }

  // --- RENDU PRINCIPAL ---
  function render() {
    const st = latestState;
    const isHost = ctx.isHost();

    if (st?.lastLog?.id && st.lastLog.id !== lastLogIdPlayed) {
      lastLogIdPlayed = st.lastLog.id;
      const snd = st.lastLog.sound;
      if (snd && typeof fx[snd] === "function") fx[snd]();
    }

    // PHASE 1 : LOBBY
    if (!st || !st.phase || st.phase === "setup") {
      clearTimeout(botTimer);
      clearTimeout(staleThrowTimer);
      dice3d.hide();

      const humans = Object.values(ctx.getPlayers());
      const totalWithBots = humans.length + (cfgBots > 0 ? cfgBots : (humans.length < 2 ? 1 : 0));
      const hof = Object.values(allRecords || {}).filter((r) => r && r.score > 0).sort((a, b) => (b.score || 0) - (a.score || 0));

      root.innerHTML = `
        <div class="card ym-card">
          <div class="ym-topbar">
            <div>
              <strong style="color:#facc15;font-size:1.15rem;">🎲 YAM'S 3D — 5 DÉS POKÉBALL & FEUILLE DE MARQUE</strong>
              <div style="font-size:0.78rem;color:#94a3b8;">3 essais par tour, garde les bons dés et remplis ta grille de 13 combinaisons !</div>
            </div>
            <div class="ym-row">
              <button type="button" id="ym-fs-btn" class="btn-ghost btn-mini">⛶ Plein écran</button>
              <button type="button" id="ym-btn-rules" class="ym-info-btn" title="Règles exactes">i</button>
            </div>
          </div>

          <div class="ym-row" style="padding:10px 12px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);">
            <strong style="font-size:0.8rem;color:#facc15;">👥 Joueurs autour du tapis (${humans.length}) :</strong>
            ${humans.map((p) => `
              <span style="display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:99px;background:rgba(255,255,255,0.08);font-size:0.8rem;font-weight:800;">
                ${avatarHTML(p, 22)}
                <span style="color:${p.color};">${ctx.esc(p.name)}</span>
              </span>
            `).join("")}
          </div>

          ${isHost ? `
            <div class="ym-row" style="justify-content:space-between;padding:11px 13px;border-radius:12px;background:rgba(8,12,24,0.92);border:1px solid rgba(255,255,255,0.12);">
              <div class="ym-row">
                <strong style="font-size:0.8rem;color:#ffb703;">🤖 Bots IA :</strong>
                ${[0, 1, 2, 3].map((b) => `<button type="button" class="ym-chip ${cfgBots === b ? "active" : ""}" data-bots="${b}">${b === 0 ? "Auto" : `+${b} Bot${b > 1 ? "s" : ""}`}</button>`).join("")}
              </div>
              <small style="color:#94a3b8;">13 manches • Bonus +35 dès 63 pts en section haute</small>
            </div>

            <button type="button" id="ym-start" class="btn-primary" style="background:linear-gradient(135deg,#16a34a,#eab308,#fb5607);padding:12px;font-size:0.96rem;">
              🎲 SORTIR LES 5 DÉS 3D (${totalWithBots} JOUEUR${totalWithBots > 1 ? "S" : ""})
            </button>
          ` : `<p class="hint" style="text-align:center;">En attente de l'hôte (👑) pour sortir les 5 dés...</p>`}

          <div class="ym-hof">
            <strong style="color:#facc15;font-size:0.9rem;">🏆 Meilleurs Scores Yam's (All-Time)</strong>
            ${hof.length > 0 ? hof.slice(0, 8).map((r, i) => `
              <div class="ym-hof-row">
                <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`))} <strong style="color:${r.color || "#fff"};">${ctx.esc(r.name)}</strong></span>
                <strong style="color:#facc15;font-family:ui-monospace,monospace;">${r.score} pts</strong>
              </div>
            `).join("") : `<div style="font-size:0.8rem;color:#94a3b8;">Aucun score enregistré — à toi d'inaugurer la feuille de marque !</div>`}
          </div>
        </div>
      `;

      root.querySelector("#ym-fs-btn")?.addEventListener("click", toggleFullscreen);
      root.querySelector("#ym-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
      if (isHost) {
        root.querySelectorAll("[data-bots]").forEach((b) => b.addEventListener("click", () => { cfgBots = Number(b.dataset.bots); render(); }));
        root.querySelector("#ym-start")?.addEventListener("click", startGame);
      }
      return;
    }

    // PHASE 2 & 3 : TAPIS 3D + FEUILLE DE MARQUE EN DIRECT
    const isEnded = st.phase === "ended";
    if (isEnded) publishFinalScores(st);

    const order = Array.isArray(st.order) ? st.order : [];
    const curPid = order[st.turnIndex] || order[0];
    const nextPid = order[(st.turnIndex + 1) % Math.max(1, order.length)];
    const curP = st.players?.[curPid];
    const isRollingNow = Boolean(st.activeThrow);
    const isMyTurn = !isEnded && !isRollingNow && canActNow(st);
    const rollsUsed = st.rollsUsed || 0;
    const dice = Array.isArray(st.dice) && st.dice.length === 5 ? st.dice : [0, 0, 0, 0, 0];
    const kept = Array.isArray(st.kept) && st.kept.length === 5 ? st.kept : [false, false, false, false, false];
    const freeCount = rollsUsed === 0 ? 5 : kept.filter((k) => !k).length;
    const canToggleKeep = isMyTurn && rollsUsed > 0 && rollsUsed < 3;
    const canScoreNow = isMyTurn && rollsUsed > 0;

    // Totaux précalculés pour chaque joueur
    const totalsMap = {};
    order.forEach((pid) => {
      totalsMap[pid] = computePlayerTotals(st.scores?.[pid], st.yamsBonuses?.[pid]);
    });

    // Bandeau ordre des tours
    const orderBarHtml = order.map((pid) => {
      const p = st.players?.[pid];
      if (!p) return "";
      const isCur = !isEnded && pid === curPid;
      const isNxt = !isEnded && pid === nextPid && nextPid !== curPid;
      return `
        <span class="ym-ord-pill ${isCur ? "cur" : ""} ${isNxt ? "nxt" : ""}">
          ${avatarHTML(p, 20)}
          <span style="color:${p.color};">${ctx.esc(p.name)}</span>
          <strong style="color:#facc15;font-family:ui-monospace,monospace;">${totalsMap[pid].total}</strong>
          ${isCur ? "<span>🎯</span>" : (isNxt ? `<small style="color:#7dd3fc;">⏭️</small>` : "")}
        </span>
      `;
    }).join("");

    // Rack des 5 dés sur le tapis vert
    const diceRackHtml = dice.map((val, idx) => {
      const isKept = rollsUsed > 0 && kept[idx];
      const tag = rollsUsed === 0 ? `Dé #${idx + 1}` : (isKept ? "🔒 GARDÉ" : (rollsUsed < 3 ? "🎲 Relancer" : "Final"));
      return `
        <div class="ym-die-slot ${canToggleKeep ? "clickable" : ""} ${isKept ? "kept" : (rollsUsed > 0 && rollsUsed < 3 ? "free-hl" : "")}"
             data-keep-idx="${idx}"
             title="${canToggleKeep ? (isKept ? "Cliquer pour déverrouiller" : "Cliquer pour garder ce dé") : ""}">
          <div class="ym-die-box">${dieSVG(val)}</div>
          <span class="ym-die-tag">${tag}</span>
        </div>
      `;
    }).join("");

    // Bouton d'action sur le tapis
    let trayActionHtml = "";
    if (isEnded) {
      const ranked = order.map((pid) => ({ p: st.players[pid], ...totalsMap[pid] })).sort((a, b) => b.total - a.total);
      trayActionHtml = `
        <div style="text-align:center;display:flex;flex-direction:column;gap:8px;width:100%;">
          <div style="font-size:1.35rem;font-weight:900;color:#fef08a;">🏆 VICTOIRE DE ${ctx.esc(ranked[0]?.p?.name?.toUpperCase() || "?")} (${ranked[0]?.total || 0} pts) !</div>
          ${isHost ? `
            <div class="ym-row" style="justify-content:center;">
              <button type="button" id="ym-replay" class="btn-primary">🔄 REJOUER</button>
              <button type="button" id="ym-end-setup" class="btn-ghost">⚙️ Changer Bots</button>
            </div>
          ` : `<small style="color:#cbd5e1;">En attente de l'hôte (👑) pour relancer...</small>`}
        </div>
      `;
    } else if (isRollingNow) {
      trayActionHtml = `<div style="font-size:0.9rem;font-weight:900;color:#fef08a;">🎲 ${ctx.esc(curP?.name || "Joueur")} lance les dés 3D sur le tapis...</div>`;
    } else if (isMyTurn) {
      if (rollsUsed === 0) {
        trayActionHtml = `
          <button type="button" id="ym-roll-btn" class="btn-primary" style="width:100%;max-width:340px;padding:12px;font-size:0.96rem;background:linear-gradient(135deg,#facc15,#fb5607);color:#090b14;">
            🎲 LANCER LES 5 DÉS (3D)
          </button>
          <small style="color:#bbf7d0;font-weight:700;">Essai 1 sur 3 — attrape et lance façon Pokéball !</small>
        `;
      } else if (rollsUsed < 3) {
        trayActionHtml = `
          <div class="ym-row" style="justify-content:center;width:100%;">
            <button type="button" id="ym-roll-btn" class="btn-primary" style="flex:1;max-width:290px;background:linear-gradient(135deg,#facc15,#fb5607);color:#090b14;" ${freeCount === 0 ? "disabled" : ""}>
              ${freeCount === 0 ? "🔒 Tous les dés sont gardés" : `🎲 RELANCER ${freeCount} DÉ${freeCount > 1 ? "S" : ""} (${3 - rollsUsed} restant${3 - rollsUsed > 1 ? "s" : ""})`}
            </button>
            ${kept.some(Boolean) ? `<button type="button" id="ym-unlock-all" class="btn-ghost btn-mini">🔓 Tout libérer</button>` : ""}
          </div>
          <small style="color:#fef08a;font-weight:800;">Clique sur les dés pour 🔒 Garder, ou clique dans la feuille de marque pour marquer !</small>
        `;
      } else {
        trayActionHtml = `
          <div style="padding:8px 14px;border-radius:10px;background:rgba(250,204,21,0.2);border:1.5px solid #facc15;color:#fef08a;font-weight:900;font-size:0.86rem;">
            ✍️ 3 essais utilisés — clique sur une case de ta colonne pour inscrire ton score !
          </div>
        `;
      }
    } else {
      trayActionHtml = `
        <div style="font-size:0.84rem;color:#bbf7d0;font-weight:800;">
          ${curP?.isBot ? `🤖 ${ctx.esc(curP.name)} réfléchit à ses dés...` : `⏳ C'est au tour de ${ctx.esc(curP?.name || "?")}`}
        </div>
      `;
    }

    // Construction de la feuille de marque (tous les joueurs en colonnes)
    const renderCatRow = (cat) => {
      const cells = order.map((pid) => {
        const val = st.scores?.[pid]?.[cat.id];
        const isCurCol = !isEnded && pid === curPid;
        const justScored = st.lastScored?.pid === pid && st.lastScored?.catId === cat.id;

        if (typeof val === "number") {
          return `<td class="${isCurCol ? "cur-col" : ""}"><span class="ym-scored-val ${val === 0 ? "zero" : ""} ${justScored ? "just" : ""}">${val}</span></td>`;
        }
        if (canScoreNow && pid === curPid) {
          const preview = scoreCategory(cat.id, dice);
          const btnCls = preview === 0 ? "zero" : (preview >= 25 ? "big" : "pos");
          return `
            <td class="cur-col">
              <button type="button" class="ym-pick-btn ${btnCls}" data-score-cat="${cat.id}" title="Inscrire ${preview} pts dans ${cat.label}">
                ${preview === 0 ? "✕ 0" : `+${preview}`}
              </button>
            </td>
          `;
        }
        return `<td class="${isCurCol ? "cur-col" : ""}" style="color:#475569;">—</td>`;
      }).join("");

      return `
        <tr>
          <td title="${ctx.esc(cat.hint)}">
            <strong>${cat.icon} ${cat.label}</strong>
          </td>
          ${cells}
        </tr>
      `;
    };

    const anyYamsBonus = order.some((pid) => (totalsMap[pid]?.yamsBonus || 0) > 0);

    const sheetHtml = `
      <div class="ym-sheet-wrap">
        <table class="ym-table">
          <thead>
            <tr>
              <th>Combinaison</th>
              ${order.map((pid) => {
                const p = st.players?.[pid];
                const isCurCol = !isEnded && pid === curPid;
                return `
                  <th class="${isCurCol ? "cur-col" : ""}">
                    <div style="display:flex;flex-direction:column;align-items:center;gap:2px;">
                      ${avatarHTML(p, 24)}
                      <span style="color:${p?.color || "#fff"};font-size:0.74rem;max-width:78px;overflow:hidden;text-overflow:ellipsis;">${ctx.esc(p?.name || "?")}</span>
                    </div>
                  </th>
                `;
              }).join("")}
            </tr>
          </thead>
          <tbody>
            <tr class="ym-sec-row"><td colspan="${order.length + 1}">Section Haute (63 pts → Bonus +35)</td></tr>
            ${UPPER_CATS.map(renderCatRow).join("")}
            <tr class="ym-sub-row">
              <td>Sous-total (≥63)</td>
              ${order.map((pid) => `<td class="${!isEnded && pid === curPid ? "cur-col" : ""}">${totalsMap[pid].upper}/63</td>`).join("")}
            </tr>
            <tr class="ym-sub-row">
              <td style="color:#4ade80;">🎁 Bonus +35</td>
              ${order.map((pid) => {
                const b = totalsMap[pid].upperBonus;
                return `<td class="${!isEnded && pid === curPid ? "cur-col" : ""}" style="color:${b > 0 ? "#4ade80" : "#64748b"};">${b > 0 ? "+35" : "0"}</td>`;
              }).join("")}
            </tr>
            <tr class="ym-sec-row"><td colspan="${order.length + 1}">Section Basse (Figures)</td></tr>
            ${LOWER_CATS.map(renderCatRow).join("")}
            ${anyYamsBonus ? `
              <tr class="ym-sub-row">
                <td style="color:#facc15;">🔥 Bonus Yam's</td>
                ${order.map((pid) => `<td style="color:#facc15;">${totalsMap[pid].yamsBonus > 0 ? `+${totalsMap[pid].yamsBonus}` : "—"}</td>`).join("")}
              </tr>
            ` : ""}
            <tr class="ym-tot-row">
              <td>🏆 TOTAL</td>
              ${order.map((pid) => `<td>${totalsMap[pid].total}</td>`).join("")}
            </tr>
          </tbody>
        </table>
      </div>
    `;

    root.innerHTML = `
      <div class="card ym-card" style="padding:11px 13px;">
        <div class="ym-topbar">
          <div class="ym-row">
            <strong style="color:#facc15;font-size:1.06rem;">🎲 Yam's 3D</strong>
            <span class="role-badge" style="font-size:0.74rem;">Manche ${Math.min(13, st.roundNum || 1)} / 13</span>
          </div>
          <div class="ym-row">
            ${isHost && !isEnded && !curP?.isBot && !isMyTurn && !isRollingNow ? `<button type="button" id="ym-skip-afk" class="btn-ghost btn-mini">⏭️ Passer AFK</button>` : ""}
            <button type="button" id="ym-fs-btn" class="btn-ghost btn-mini">⛶ ${document.fullscreenElement === shellEl ? "Quitter plein écran" : "Plein écran"}</button>
            <button type="button" id="ym-btn-rules" class="ym-info-btn" title="Règles exactes">i</button>
            ${isHost ? `<button type="button" id="ym-top-setup" class="btn-ghost btn-mini">⚙️ Lobby</button>` : ""}
          </div>
        </div>

        <div class="ym-order-bar">${orderBarHtml}</div>

        <div class="ym-layout">
          <div class="ym-tray-col">
            <div id="ym-tray" class="ym-tray">
              <div class="ym-tray-head">
                <span style="color:${curP?.color || "#facc15"};">🎯 Tour de ${ctx.esc(curP?.name || "?")}</span>
                <span class="ym-tries-dots">
                  <small style="color:#94a3b8;margin-right:3px;">Essais :</small>
                  ${[1, 2, 3].map((n) => `<span class="ym-try-dot ${rollsUsed >= n ? "used" : ""}"></span>`).join("")}
                </span>
              </div>

              <div class="ym-dice-rack">${diceRackHtml}</div>

              <div class="ym-tray-actions">${trayActionHtml}</div>
            </div>

            <div class="ym-log">${ctx.esc(st.lastLog?.text || "")}</div>
          </div>

          ${sheetHtml}
        </div>
      </div>
    `;

    // Attache la surcouche de dés 3D transparents sur le tapis vert !
    const trayEl = root.querySelector("#ym-tray");
    if (trayEl) dice3d.attach(trayEl);

    // Rejoue en direct le lancer 3D d'un autre joueur ou d'un Bot
    clearTimeout(staleThrowTimer);
    if (st.activeThrow && st.activeThrow.id && !dice3d.hasSeen(st.activeThrow.id)) {
      const age = serverNow() - (st.activeThrow.ts || 0);
      if (age < 8000) {
        const cnt = st.activeThrow.count || st.activeThrow.values?.length || 5;
        dice3d.playThrow(st.activeThrow, {
          title: `🎲 ${st.activeThrow.rollerName || "Joueur"} lance ${cnt} dé${cnt > 1 ? "s" : ""}...`
        });
      }
    }
    // Sécurité hôte anti-blocage si un joueur ferme son onglet en plein lancer 3D
    if (isHost && st.activeThrow) {
      staleThrowTimer = setTimeout(() => {
        if (latestState?.activeThrow?.id === st.activeThrow.id) {
          applyRollOutcome(latestState.activeThrow, true);
        }
      }, 6500);
    }

    scheduleBotIfNeeded(st);

    // Événements
    root.querySelector("#ym-fs-btn")?.addEventListener("click", toggleFullscreen);
    root.querySelector("#ym-btn-rules")?.addEventListener("click", () => rulesModal.classList.remove("hidden"));
    root.querySelector("#ym-top-setup")?.addEventListener("click", () => {
      if (confirm("Retourner au lobby Yam's ?")) ctx.updateData("", { phase: "setup" });
    });
    root.querySelector("#ym-end-setup")?.addEventListener("click", () => ctx.updateData("", { phase: "setup" }));
    root.querySelector("#ym-replay")?.addEventListener("click", startGame);
    root.querySelector("#ym-roll-btn")?.addEventListener("click", openInteractiveRoll);
    root.querySelector("#ym-unlock-all")?.addEventListener("click", () => {
      fx.lock(false);
      ctx.updateData("", { kept: [false, false, false, false, false] });
    });

    root.querySelector("#ym-skip-afk")?.addEventListener("click", () => {
      if (!isHost || !latestState) return;
      const curScores = latestState.scores?.[curPid] || {};
      const firstOpen = ALL_CATS.find((c) => typeof curScores[c.id] !== "number");
      if (firstOpen) {
        ctx.updateData("", {
          [`scores/${curPid}/${firstOpen.id}`]: 0,
          turnIndex: (latestState.turnIndex + 1) % order.length,
          rollsUsed: 0,
          dice: [0, 0, 0, 0, 0],
          kept: [false, false, false, false, false],
          activeThrow: null,
          lastLog: { id: `lg_${serverNow()}`, sound: "scratch", text: `⏭️ ${curP?.name} passé (AFK) — 0 en ${firstOpen.label}.` }
        });
      }
    });

    if (canToggleKeep) {
      root.querySelectorAll("[data-keep-idx]").forEach((el) => {
        el.addEventListener("click", () => toggleKeepDie(Number(el.dataset.keepIdx)));
      });
    }

    if (canScoreNow) {
      root.querySelectorAll("[data-score-cat]").forEach((btn) => {
        btn.addEventListener("click", () => commitScore(btn.dataset.scoreCat, false));
      });
    }
  }

  const onFsChange = () => render();
  document.addEventListener("fullscreenchange", onFsChange);
  const unsubPlayers = ctx.onPlayersChange?.(() => render());

  if (ctx.listenRecords) {
    ctx.listenRecords("jeuxdes", (recs) => {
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
    clearTimeout(staleThrowTimer);
    dice3d.destroy();
    document.removeEventListener("fullscreenchange", onFsChange);
    if (document.fullscreenElement === shellEl) { try { document.exitFullscreen(); } catch {} }
    if (typeof unsubPlayers === "function") unsubPlayers();
  };

  render();
}

export function unmount() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
}
