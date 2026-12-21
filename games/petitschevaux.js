// =========================================================
// LES PETITS CHEVAUX — PLATEAU FRANÇAIS CLASSIQUE 15x15
// Équipes flexibles (multi-couleurs, co-op, bots, drop-in/out) + Bouton ℹ️ Règles
// =========================================================

const TEAM_ORDER = ["yellow", "blue", "red", "green"];

const TEAMS_META = {
  yellow: {
    id: "yellow", name: "Jaune", icon: "🟡",
    color: "#facc15", dark: "#a16207", light: "#fef08a", text: "#0f172a",
    startIdx: 0,
    stableBox: { r: 0, c: 0 },
    stableSlots: [[1.6, 1.6], [1.6, 3.4], [3.4, 1.6], [3.4, 3.4]],
    stairs: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]]
  },
  blue: {
    id: "blue", name: "Bleu", icon: "🔵",
    color: "#38bdf8", dark: "#0369a1", light: "#bae6fd", text: "#0f172a",
    startIdx: 14,
    stableBox: { r: 0, c: 9 },
    stableSlots: [[1.6, 10.6], [1.6, 12.4], [3.4, 10.6], [3.4, 12.4]],
    stairs: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]]
  },
  red: {
    id: "red", name: "Rouge", icon: "🔴",
    color: "#ef4444", dark: "#991b1b", light: "#fecaca", text: "#ffffff",
    startIdx: 28,
    stableBox: { r: 9, c: 9 },
    stableSlots: [[10.6, 10.6], [10.6, 12.4], [12.4, 10.6], [12.4, 12.4]],
    stairs: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]]
  },
  green: {
    id: "green", name: "Vert", icon: "🟢",
    color: "#22c55e", dark: "#15803d", light: "#bbf7d0", text: "#0f172a",
    startIdx: 42,
    stableBox: { r: 9, c: 0 },
    stableSlots: [[10.6, 1.6], [10.6, 3.4], [12.4, 1.6], [12.4, 3.4]],
    stairs: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]]
  }
};

// Parcours extérieur exact (56 cases consécutives dans le sens horaire, départ Jaune en [6,0])
const TRACK = (() => {
  const t = [];
  for (let c = 0; c <= 6; c++) t.push([6, c]);       // 0..6
  for (let r = 5; r >= 0; r--) t.push([r, 6]);       // 7..12
  t.push([0, 7]);                                    // 13 (pied escalier Bleu)
  for (let r = 0; r <= 6; r++) t.push([r, 8]);       // 14..20 (14 = départ Bleu)
  for (let c = 9; c <= 14; c++) t.push([6, c]);      // 21..26
  t.push([7, 14]);                                   // 27 (pied escalier Rouge)
  for (let c = 14; c >= 8; c--) t.push([8, c]);      // 28..34 (28 = départ Rouge)
  for (let r = 9; r <= 14; r++) t.push([r, 8]);      // 35..40
  t.push([14, 7]);                                   // 41 (pied escalier Vert)
  for (let r = 14; r >= 8; r--) t.push([r, 6]);      // 42..48 (42 = départ Vert)
  for (let c = 5; c >= 0; c--) t.push([8, c]);       // 49..54
  t.push([7, 0]);                                    // 55 (pied escalier Jaune)
  return t;
})();

const DICE_PIPS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]]
};

function renderDiceSVG(val, rolling = false) {
  const pts = DICE_PIPS[val] || DICE_PIPS[6];
  return `
    <svg viewBox="0 0 100 100" class="pc-dice-svg ${rolling ? "rolling" : ""}">
      <rect x="6" y="6" width="88" height="88" rx="18" fill="#f8fafc" stroke="#cbd5e1" stroke-width="4"/>
      ${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9.5" fill="${val === 6 ? "#ef4444" : "#0f172a"}"/>`).join("")}
    </svg>
  `;
}

// --- BRUITAGES WEB AUDIO ---
function createHorseAudio() {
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
    o.type = type;
    o.frequency.setValueAtTime(f1, now);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g); g.connect(a.destination);
    o.start(now); o.stop(now + dur + 0.02);
  };
  return {
    roll: () => [0, 0.06, 0.12, 0.18].forEach((d, i) => beep(240 + i * 70, 180, 0.05, "square", 0.08, d)),
    move: () => { beep(290, 380, 0.07, "triangle", 0.14, 0); beep(380, 440, 0.07, "triangle", 0.12, 0.07); },
    exit: () => { beep(392, 523, 0.1, "triangle", 0.16, 0); beep(523, 659, 0.14, "triangle", 0.16, 0.08); },
    eat: () => { beep(520, 140, 0.22, "sawtooth", 0.2, 0); beep(240, 90, 0.18, "square", 0.14, 0.14); },
    stair: () => { beep(523, 659, 0.1, "sine", 0.18, 0); beep(659, 784, 0.14, "sine", 0.18, 0.08); },
    home: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, f, 0.18, "triangle", 0.17, i * 0.07)),
    nope: () => beep(190, 130, 0.16, "sawtooth", 0.14),
    win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => beep(f, f, 0.24, "triangle", 0.18, i * 0.1))
  };
}

// --- MOTEUR DES RÈGLES OFFICIELLES DES PETITS CHEVAUX ---
function toAbsIdx(teamId, rel) {
  return (TEAMS_META[teamId].startIdx + rel) % 56;
}

function getHorsesOnTrack(st, absIdx) {
  const res = [];
  for (const tid of TEAM_ORDER) {
    const arr = st.horses?.[tid] || [];
    arr.forEach((h, idx) => {
      if (h && h.state === "track" && toAbsIdx(tid, h.rel) === absIdx) {
        res.push({ teamId: tid, horseIdx: idx, horse: h });
      }
    });
  }
  return res;
}

function isEnemyBarrage(st, myTeamId, absIdx) {
  const occ = getHorsesOnTrack(st, absIdx).filter((o) => o.teamId !== myTeamId);
  const counts = {};
  for (const o of occ) {
    counts[o.teamId] = (counts[o.teamId] || 0) + 1;
    if (counts[o.teamId] >= 2) return true;
  }
  return false;
}

function isFriendlyFull(st, myTeamId, absIdx) {
  const occ = getHorsesOnTrack(st, absIdx).filter((o) => o.teamId === myTeamId);
  return occ.length >= 2;
}

function hasFriendlyOnStair(st, myTeamId, step, ignoreHorseIdx = -1) {
  const arr = st.horses?.[myTeamId] || [];
  return arr.some((h, idx) => idx !== ignoreHorseIdx && h && h.state === "stair" && h.step === step);
}

function getLegalMoves(st, teamId, dice) {
  const horses = st.horses?.[teamId] || [];
  const stairRule = st.stairRule || "classic";
  const moves = [];

  horses.forEach((h, idx) => {
    if (!h || h.state === "home") return;

    // 1. SORTIE D'ÉCURIE (il faut un 6)
    if (h.state === "stable") {
      if (dice !== 6) return;
      const startAbs = toAbsIdx(teamId, 0);
      if (isFriendlyFull(st, teamId, startAbs) || isEnemyBarrage(st, teamId, startAbs)) return;
      const enemies = getHorsesOnTrack(st, startAbs).filter((o) => o.teamId !== teamId);
      moves.push({
        horseIdx: idx,
        kind: "exit",
        destState: "track",
        destRel: 0,
        destAbs: startAbs,
        captures: enemies,
        formsBarrage: getHorsesOnTrack(st, startAbs).some((o) => o.teamId === teamId),
        label: "Sortir de l'écurie"
      });
      return;
    }

    // 2. SUR LE PARCOURS EXTÉRIEUR (56 cases)
    if (h.state === "track") {
      // Pied de l'escalier (rel === 55)
      if (h.rel === 55) {
        if (stairRule === "classic") {
          if (dice === 1 && !hasFriendlyOnStair(st, teamId, 1, idx)) {
            moves.push({
              horseIdx: idx,
              kind: "climb",
              destState: "stair",
              destStep: 1,
              captures: [],
              label: "Monter sur la marche 1"
            });
          }
        } else {
          // Mode escalier rapide : entre directement sur la marche [dice] si libre sur le chemin
          let blocked = false;
          for (let s = 1; s <= dice; s++) {
            if (hasFriendlyOnStair(st, teamId, s, idx)) { blocked = true; break; }
          }
          if (!blocked) {
            moves.push({
              horseIdx: idx,
              kind: "climb",
              destState: "stair",
              destStep: dice,
              captures: [],
              label: `Monter sur la marche ${dice}`
            });
          }
        }
        return;
      }

      // Avance normale ou rebond au pied de l'escalier
      const pathRels = [];
      let cur = h.rel;
      let dir = 1;
      for (let step = 0; step < dice; step++) {
        if (cur === 55) dir = -1;
        cur += dir;
        pathRels.push(cur);
      }

      // Vérifie qu'aucun Double/Barrage adverse ne bloque le passage (cases intermédiaires)
      for (let i = 0; i < pathRels.length - 1; i++) {
        const midAbs = toAbsIdx(teamId, pathRels[i]);
        if (isEnemyBarrage(st, teamId, midAbs)) return;
      }

      const targetRel = pathRels[pathRels.length - 1];
      const targetAbs = toAbsIdx(teamId, targetRel);
      if (isEnemyBarrage(st, teamId, targetAbs) || isFriendlyFull(st, teamId, targetAbs)) return;

      const enemies = getHorsesOnTrack(st, targetAbs).filter((o) => o.teamId !== teamId);
      const bounced = h.rel + dice > 55;
      moves.push({
        horseIdx: idx,
        kind: bounced ? "bounce" : "move",
        destState: "track",
        destRel: targetRel,
        destAbs: targetAbs,
        captures: enemies,
        formsBarrage: getHorsesOnTrack(st, targetAbs).some((o) => o.teamId === teamId),
        label: bounced ? "Avancer + rebond" : (targetRel === 55 ? "Arriver au pied de l'escalier !" : `Avancer de ${dice}`)
      });
      return;
    }

    // 3. DANS L'ESCALIER (marches 1 à 6 -> Centre)
    if (h.state === "stair") {
      if (stairRule === "classic") {
        if (h.step < 6) {
          const needed = h.step + 1;
          if (dice === needed && !hasFriendlyOnStair(st, teamId, needed, idx)) {
            moves.push({
              horseIdx: idx,
              kind: "stair",
              destState: "stair",
              destStep: needed,
              captures: [],
              label: `Monter sur la marche ${needed}`
            });
          }
        } else if (h.step === 6 && dice === 6) {
          moves.push({
            horseIdx: idx,
            kind: "home",
            destState: "home",
            captures: [],
            label: "🏆 Rentrer au centre !"
          });
        }
      } else {
        // Mode escalier rapide
        let cur = h.step;
        let dir = 1;
        let blocked = false;
        let hitHome = false;
        for (let s = 0; s < dice; s++) {
          if (cur === 6 && dir === 1) {
            if (s === dice - 1) { hitHome = true; cur = 7; break; }
            else dir = -1;
          }
          cur += dir;
          if (cur < 1) { cur = 1; dir = 1; }
          if (hasFriendlyOnStair(st, teamId, cur, idx)) { blocked = true; break; }
        }
        if (blocked) return;
        if (hitHome) {
          moves.push({
            horseIdx: idx,
            kind: "home",
            destState: "home",
            captures: [],
            label: "🏆 Rentrer au centre !"
          });
        } else if (cur !== h.step) {
          moves.push({
            horseIdx: idx,
            kind: "stair",
            destState: "stair",
            destStep: cur,
            captures: [],
            label: `Marche ${cur}`
          });
        }
      }
    }
  });

  return moves;
}

function chooseBotMove(st, teamId, moves) {
  if (!moves || moves.length === 0) return null;
  // Priorité tactique : rentrer au centre > manger un adversaire > monter l'escalier > sortir d'écurie > avancer le plus proche de l'arrivée
  const scoreMove = (m) => {
    let sc = 0;
    if (m.destState === "home") sc += 500;
    if (m.captures && m.captures.length > 0) sc += 260;
    if (m.destState === "stair") sc += 180 + (m.destStep || 0) * 15;
    if (m.kind === "exit") sc += 135;
    if (m.destState === "track") {
      sc += (m.destRel || 0) * 2;
      if (m.destRel === 55) sc += 90;
      if (m.formsBarrage) sc += 45;
      if (m.kind === "bounce") sc -= 35;
    }
    return sc + Math.random() * 6;
  };
  return [...moves].sort((a, b) => scoreMove(b) - scoreMove(a))[0];
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createHorseAudio();

  let latestState = null;
  let publishedMatchId = null;
  let lastLogIdPlayed = null;
  let rulesOpen = false;
  let teamsDrawerOpen = false;
  let hoveredHorseIdx = -1;
  let diceAnimUntil = 0;
  let botTimer = null;
  let passTimer = null;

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
      #pc-root { display: flex; flex-direction: column; gap: 13px; position: relative; }
      .pc-card { display: flex; flex-direction: column; gap: 13px; }
      .pc-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

      .pc-topbar {
        display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
      }
      .pc-info-btn {
        width: 34px; height: 34px; border-radius: 50%; padding: 0;
        display: inline-flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 1rem; font-family: Georgia, serif;
        background: rgba(56, 189, 248, 0.16); border: 2px solid #38bdf8; color: #ffffff;
        cursor: pointer; transition: 0.14s;
      }
      .pc-info-btn:hover { background: #38bdf8; color: #090b14; transform: scale(1.06); }

      /* LOBBY ÉQUIPES FLEXIBLES */
      .pc-teams-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
      .pc-team-card {
        background: rgba(10, 14, 26, 0.94); border: 2px solid var(--tc);
        border-radius: 13px; padding: 11px; display: flex; flex-direction: column; gap: 8px;
        transition: opacity 0.14s;
      }
      .pc-team-card.disabled { opacity: 0.45; border-style: dashed; }
      .pc-team-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
      .pc-members-wrap { display: flex; flex-wrap: wrap; gap: 5px; min-height: 28px; align-items: center; }
      .pc-member-pill {
        display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; border-radius: 99px;
        background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.18);
        font-size: 0.76rem; font-weight: 800; color: #f8fafc;
      }
      .pc-chip {
        padding: 5px 10px; border-radius: 8px; font-size: 0.77rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .pc-chip.active { border-color: #facc15; background: rgba(250, 204, 21, 0.22); color: #ffffff; }

      /* ZONE DE JEU : PLATEAU + PANNEAU CONTRÔLE */
      .pc-game-layout {
        display: grid; grid-template-columns: minmax(0, 560px) minmax(240px, 1fr); gap: 14px;
        align-items: start;
      }
      @media (max-width: 860px) { .pc-game-layout { grid-template-columns: 1fr; } }

      .pc-board-shell {
        width: 100%; max-width: 560px; margin: 0 auto; aspect-ratio: 1 / 1;
        border-radius: 16px; overflow: hidden;
        background: #141926; border: 3px solid rgba(255, 183, 3, 0.55);
        box-shadow: 0 14px 36px rgba(0,0,0,0.55);
      }
      .pc-board-svg { width: 100%; height: 100%; display: block; user-select: none; }

      .pc-horse-group { cursor: default; transition: transform 0.14s ease; }
      .pc-horse-group.movable { cursor: pointer; }
      .pc-horse-ring {
        fill: none; stroke: #ffffff; stroke-width: 0.12;
        animation: pcPulse 0.75s ease-in-out infinite alternate;
      }
      @keyframes pcPulse {
        from { stroke-opacity: 0.35; stroke-width: 0.08; }
        to   { stroke-opacity: 1; stroke-width: 0.17; }
      }
      .pc-dest-hint {
        fill: rgba(250, 204, 21, 0.35); stroke: #facc15; stroke-width: 0.11;
        cursor: pointer; animation: pcPulse 0.7s infinite alternate;
      }

      /* PANNEAU LATÉRAL (DÉ, TOUR, JOURNAL) */
      .pc-side {
        display: flex; flex-direction: column; gap: 11px;
      }
      .pc-turn-box {
        padding: 14px; border-radius: 14px; text-align: center;
        background: rgba(10, 14, 26, 0.94); border: 2px solid var(--tc, #facc15);
        display: flex; flex-direction: column; align-items: center; gap: 10px;
      }
      .pc-dice-svg { width: 72px; height: 72px; filter: drop-shadow(0 6px 12px rgba(0,0,0,0.5)); }
      .pc-dice-svg.rolling { animation: pcSpin 0.25s linear infinite; }
      @keyframes pcSpin { 0% { transform: rotate(0deg) scale(1.06); } 100% { transform: rotate(360deg) scale(1.06); } }

      .pc-move-list { display: flex; flex-direction: column; gap: 6px; width: 100%; }
      .pc-move-btn {
        padding: 8px 10px; border-radius: 9px; text-align: left; font-size: 0.82rem; font-weight: 800;
        background: rgba(255,255,255,0.07); border: 1.5px solid var(--tc, #38bdf8); color: #ffffff;
        cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 6px;
      }
      .pc-move-btn:hover { background: color-mix(in srgb, var(--tc, #38bdf8) 28%, #0f172a); }

      .pc-standings {
        background: rgba(8, 12, 24, 0.9); border: 1px solid rgba(255,255,255,0.12);
        border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 6px;
      }
      .pc-st-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        padding: 5px 8px; border-radius: 8px; background: rgba(255,255,255,0.04); font-size: 0.8rem;
        border-left: 3px solid var(--tc);
      }
      .pc-st-row.cur { background: rgba(255,255,255,0.11); box-shadow: inset 0 0 0 1px var(--tc); }

      .pc-log-box {
        background: rgba(6, 9, 18, 0.9); border: 1px solid rgba(255,255,255,0.1);
        border-radius: 10px; padding: 9px 11px; font-size: 0.78rem; color: #cbd5e1;
        min-height: 44px; line-height: 1.35;
      }

      /* MODALES (ℹ️ RÈGLES & 👥 ÉQUIPES EN COURS DE PARTIE) */
      .pc-modal-bg {
        position: fixed; inset: 0; z-index: 980;
        background: rgba(4, 7, 16, 0.84); backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .pc-modal-bg.hidden { display: none; }
      .pc-modal-box {
        width: 100%; max-width: 680px; max-height: 88vh; overflow-y: auto;
        display: flex; flex-direction: column; gap: 12px;
      }
      .pc-rule-item {
        padding: 10px 12px; border-radius: 10px; background: rgba(255,255,255,0.04);
        border-left: 3px solid var(--rc, #38bdf8); font-size: 0.84rem; color: #e2e8f0; line-height: 1.42;
      }
      .pc-rule-item strong { display: block; color: var(--rc, #38bdf8); margin-bottom: 3px; font-size: 0.9rem; }
    </style>

    <div id="pc-root"></div>

    <!-- MODALE ℹ️ RÈGLES OFFICIELLES -->
    <div id="pc-rules-modal" class="pc-modal-bg hidden">
      <div class="card pc-modal-box">
        <div class="pc-topbar">
          <h3 style="margin:0;color:#38bdf8;">ℹ️ Règles exactes — Les Petits Chevaux</h3>
          <button type="button" id="pc-rules-close" class="btn-ghost btn-mini">✕ Fermer</button>
        </div>

        <div class="pc-rule-item" style="--rc:#facc15;">
          <strong>🎲 1. Sortir de l'écurie & Règle du 6</strong>
          Il faut faire un <strong>6</strong> pour sortir un cheval sur sa case départ (flèche de sa couleur).
          Tout <strong>6</strong> te permet de <strong>rejouer immédiatement</strong> — sauf si tu fais <strong>3 six d'affilée</strong> : excès de vitesse, ton 3ᵉ lancer est annulé et la main passe !
        </div>

        <div class="pc-rule-item" style="--rc:#22c55e;">
          <strong>🦘 2. Quand a-t-on le droit de sauter ?</strong>
          • <strong>Sur le parcours extérieur :</strong> tu peux toujours <strong>sauter par-dessus un cheval isolé</strong> (allié ou adversaire).<br/>
          • <strong>INTERDIT de sauter</strong> par-dessus un <strong>Double adverse (🛡️ Barrage)</strong> : il bloque complètement la route.<br/>
          • <strong>Dans l'escalier (marches 1 à 6) :</strong> interdit de sauter par-dessus un de tes propres chevaux déjà sur une marche.
        </div>

        <div class="pc-rule-item" style="--rc:#c084fc;">
          <strong>🛡️ 3. Règle des Doubles (Barrages)</strong>
          Lorsque <strong>2 chevaux de la même équipe</strong> sont sur la même case du parcours extérieur, ils forment un <strong>🛡️ Barrage</strong> : aucun adversaire ne peut les sauter ni les manger ! (Maximum 2 chevaux de la même couleur par case.)
        </div>

        <div class="pc-rule-item" style="--rc:#ef4444;">
          <strong>💥 4. Manger un adversaire (Capture)</strong>
          Si ton cheval atterrit <strong>pile sur un cheval adverse isolé</strong> sur le parcours extérieur (même sur sa case départ ou au pied de son escalier), tu le <strong>manges</strong> : il retourne immédiatement dans son écurie ! Une fois monté sur l'escalier (marches 1 à 6), un cheval est à l'abri.
        </div>

        <div class="pc-rule-item" style="--rc:#00d4ff;">
          <strong>🏁 5. Comment faire la fin (Pied de l'escalier → Marches 1 à 6 → 🏆 Centre)</strong>
          • <strong>Arrivée au pied de l'escalier :</strong> il faut tomber <strong>pile</strong> dessus. Si ton dé est trop grand, ton cheval <strong>rebondit en arrière</strong> du surplus (ex. à 2 cases du pied avec un 5 : +2 puis −3).<br/>
          • <strong>Mode Classique Français (défaut) :</strong> on monte marche par marche au <strong>chiffre exact</strong> : fais <strong>1</strong> pour la marche 1, <strong>2</strong> pour la marche 2, …, <strong>6</strong> pour la marche 6, puis un dernier <strong>6</strong> pour rentrer au centre 🏆 !<br/>
          • <strong>Mode Escalier Rapide (option lobby) :</strong> n'importe quel dé fait avancer dans l'escalier (rebond si tu dépasses le centre).<br/>
          La première équipe qui rentre <strong>tous ses chevaux au centre</strong> remporte la partie !
        </div>

        <div class="pc-rule-item" style="--rc:#fb923c;">
          <strong>👥 6. Équipes flexibles (2, 3, 4 ou 5+ joueurs)</strong>
          Un joueur peut contrôler <strong>plusieurs couleurs</strong> (ex. 2 équipes chacun à 2 joueurs), ou <strong>plusieurs joueurs peuvent partager la même couleur</strong> (chacun peut lancer le dé et bouger les chevaux de son équipe). Le bouton <strong>👥 Équipes</strong> reste utilisable en pleine partie si quelqu'un arrive ou part !
        </div>
      </div>
    </div>

    <!-- MODALE 👥 GESTION DES ÉQUIPES EN PLEINE PARTIE -->
    <div id="pc-teams-modal" class="pc-modal-bg hidden">
      <div class="card pc-modal-box">
        <div class="pc-topbar">
          <h3 style="margin:0;color:#ffb703;">👥 Équipes en direct (Drop-in / Drop-out)</h3>
          <button type="button" id="pc-teams-close" class="btn-ghost btn-mini">✕ Fermer</button>
        </div>
        <p class="subtitle" style="margin:0;">Rejoins ou quitte n'importe quelle équipe active sans interrompre la partie ! L'hôte peut aussi activer/couper un Bot IA si quelqu'un est parti.</p>
        <div id="pc-teams-modal-body"></div>
      </div>
    </div>
  `;

  const root = container.querySelector("#pc-root");
  const rulesModal = container.querySelector("#pc-rules-modal");
  const teamsModal = container.querySelector("#pc-teams-modal");
  const teamsModalBody = container.querySelector("#pc-teams-modal-body");

  container.querySelector("#pc-rules-close").addEventListener("click", () => {
    rulesOpen = false;
    rulesModal.classList.add("hidden");
  });
  rulesModal.addEventListener("click", (e) => {
    if (e.target === rulesModal) { rulesOpen = false; rulesModal.classList.add("hidden"); }
  });

  container.querySelector("#pc-teams-close").addEventListener("click", () => {
    teamsDrawerOpen = false;
    teamsModal.classList.add("hidden");
  });
  teamsModal.addEventListener("click", (e) => {
    if (e.target === teamsModal) { teamsDrawerOpen = false; teamsModal.classList.add("hidden"); }
  });

  function openRules() {
    rulesOpen = true;
    rulesModal.classList.remove("hidden");
  }

  function openTeamsDrawer() {
    teamsDrawerOpen = true;
    renderTeamsModal();
    teamsModal.classList.remove("hidden");
  }

  // --- CONFIGURATION INITIALE AUTO DES ÉQUIPES SELON LE NOMBRE DE JOUEURS ---
  function buildDefaultLobbyTeams() {
    const humans = Object.values(ctx.getPlayers());
    const teams = {
      yellow: { enabled: false, isBot: false, members: {} },
      blue:   { enabled: false, isBot: false, members: {} },
      red:    { enabled: false, isBot: false, members: {} },
      green:  { enabled: false, isBot: false, members: {} }
    };

    if (humans.length <= 1) {
      teams.yellow.enabled = true;
      if (humans[0]) teams.yellow.members[humans[0].id] = true;
      teams.red.enabled = true;
      teams.red.isBot = true;
    } else if (humans.length === 2) {
      // 2 joueurs : face à face (Jaune vs Rouge)
      teams.yellow.enabled = true;
      teams.yellow.members[humans[0].id] = true;
      teams.red.enabled = true;
      teams.red.members[humans[1].id] = true;
    } else if (humans.length === 3) {
      teams.yellow.enabled = true; teams.yellow.members[humans[0].id] = true;
      teams.blue.enabled = true;   teams.blue.members[humans[1].id] = true;
      teams.red.enabled = true;    teams.red.members[humans[2].id] = true;
    } else {
      TEAM_ORDER.forEach((tid) => { teams[tid].enabled = true; });
      humans.forEach((p, idx) => {
        teams[TEAM_ORDER[idx % 4]].members[p.id] = true;
      });
    }
    return teams;
  }

  async function ensureSetupStateOnHost() {
    if (!ctx.isHost()) return;
    if (latestState && latestState.teams) return;
    await ctx.setData("", {
      phase: "setup",
      horsesPerTeam: 4,
      stairRule: "classic", // "classic" | "fast"
      teams: buildDefaultLobbyTeams()
    });
  }

  function applyPreset(preset) {
    if (!ctx.isHost()) return;
    const humans = Object.values(ctx.getPlayers());
    const teams = {
      yellow: { enabled: false, isBot: false, members: {} },
      blue:   { enabled: false, isBot: false, members: {} },
      red:    { enabled: false, isBot: false, members: {} },
      green:  { enabled: false, isBot: false, members: {} }
    };

    if (preset === "auto") {
      ctx.updateData("", { teams: buildDefaultLobbyTeams() });
      return;
    }

    if (preset === "two_each" && humans.length === 2) {
      // À 2 joueurs : chacun contrôle 2 couleurs en diagonale !
      teams.yellow = { enabled: true, isBot: false, members: { [humans[0].id]: true } };
      teams.red    = { enabled: true, isBot: false, members: { [humans[0].id]: true } };
      teams.blue   = { enabled: true, isBot: false, members: { [humans[1].id]: true } };
      teams.green  = { enabled: true, isBot: false, members: { [humans[1].id]: true } };
    } else if (preset === "all4_bots") {
      TEAM_ORDER.forEach((tid) => { teams[tid].enabled = true; });
      humans.forEach((p, i) => { teams[TEAM_ORDER[i % 4]].members[p.id] = true; });
      TEAM_ORDER.forEach((tid) => {
        if (Object.keys(teams[tid].members).length === 0) teams[tid].isBot = true;
      });
    }
    ctx.updateData("", { teams });
  }

  function getActiveTeamIds(st = latestState) {
    return TEAM_ORDER.filter((tid) => st?.teams?.[tid]?.enabled);
  }

  function getOnlineMembersOfTeam(st, tid) {
    const online = ctx.getPlayers();
    const m = st?.teams?.[tid]?.members || {};
    return Object.keys(m).filter((pid) => m[pid] && online[pid]).map((pid) => online[pid]);
  }

  function canIControlTeam(st, tid) {
    if (!st || !tid) return false;
    const t = st.teams?.[tid];
    if (!t || !t.enabled) return false;
    if (t.members?.[ctx.myId]) return true;
    // Si l'équipe n'a plus aucun membre humain connecté et n'est pas en Bot, l'hôte peut la jouer pour ne jamais bloquer !
    const onlineMembers = getOnlineMembersOfTeam(st, tid);
    if (!t.isBot && onlineMembers.length === 0 && ctx.isHost()) return true;
    return false;
  }

  // --- LANCEMENT DE LA PARTIE ---
  async function startGame() {
    if (!ctx.isHost() || !latestState) return;
    const activeTeams = getActiveTeamIds(latestState);
    if (activeTeams.length < 2) {
      alert("Active au moins 2 équipes pour lancer la partie !");
      return;
    }

    const horsesPerTeam = latestState.horsesPerTeam || 4;
    const stairRule = latestState.stairRule || "classic";
    const horses = {};
    TEAM_ORDER.forEach((tid) => {
      if (!latestState.teams?.[tid]?.enabled) {
        horses[tid] = [];
        return;
      }
      horses[tid] = Array.from({ length: horsesPerTeam }, () => ({ state: "stable", rel: 0, step: 0 }));
    });

    const firstTeam = activeTeams[Math.floor(Math.random() * activeTeams.length)];
    const now = serverNow();
    publishedMatchId = null;

    await ctx.setData("", {
      matchId: now,
      phase: "playing",
      horsesPerTeam,
      stairRule,
      teams: latestState.teams,
      horses,
      turnTeam: firstTeam,
      turnStep: "roll", // "roll" | "move"
      dice: null,
      consecutiveSixes: 0,
      winnerTeam: null,
      lastLog: {
        id: `log_${now}`,
        sound: "exit",
        text: `🎲 C'est parti ! L'équipe ${TEAMS_META[firstTeam].icon} ${TEAMS_META[firstTeam].name} commence !`
      }
    });
  }

  function nextActiveTeam(st, currentTid) {
    const active = getActiveTeamIds(st);
    if (active.length === 0) return currentTid;
    const idx = active.indexOf(currentTid);
    return active[(idx + 1) % active.length];
  }

  // --- ACTIONS DE TOUR : LANCER LE DÉ & DÉPLACER UN CHEVAL ---
  async function rollDice(forcedByBot = false) {
    const st = latestState;
    if (!st || st.phase !== "playing" || st.turnStep !== "roll") return;
    const tid = st.turnTeam;
    if (!forcedByBot && !canIControlTeam(st, tid)) return;
    if (forcedByBot && !ctx.isHost()) return;

    const val = 1 + Math.floor(Math.random() * 6);
    const tMeta = TEAMS_META[tid];
    const now = serverNow();
    const actorName = forcedByBot ? `🤖 Bot ${tMeta.name}` : ctx.myPseudo;

    // Règle des 3 six d'affilée
    if (val === 6 && (st.consecutiveSixes || 0) >= 2) {
      const nxt = nextActiveTeam(st, tid);
      await ctx.updateData("", {
        dice: 6,
        turnTeam: nxt,
        turnStep: "roll",
        consecutiveSixes: 0,
        lastLog: {
          id: `log_${now}`,
          sound: "nope",
          text: `🚨 3 six d'affilée pour ${actorName} (${tMeta.icon}) ! Excès de vitesse — tour de ${TEAMS_META[nxt].icon} ${TEAMS_META[nxt].name} !`
        }
      });
      return;
    }

    const legal = getLegalMoves(st, tid, val);
    if (legal.length === 0) {
      const nxt = nextActiveTeam(st, tid);
      await ctx.updateData("", {
        dice: val,
        turnTeam: nxt,
        turnStep: "roll",
        consecutiveSixes: 0,
        lastLog: {
          id: `log_${now}`,
          sound: "nope",
          text: `🎲 ${actorName} (${tMeta.icon}) fait ${val} — aucun coup possible. À ${TEAMS_META[nxt].icon} ${TEAMS_META[nxt].name} !`
        }
      });
      return;
    }

    await ctx.updateData("", {
      dice: val,
      turnStep: "move",
      consecutiveSixes: val === 6 ? (st.consecutiveSixes || 0) + 1 : 0,
      lastLog: {
        id: `log_${now}`,
        sound: "roll",
        text: `🎲 ${actorName} (${tMeta.icon}) fait ${val} ! Choisis un cheval à déplacer.`
      }
    });
  }

  async function executeMove(move, forcedByBot = false) {
    const st = latestState;
    if (!st || st.phase !== "playing" || st.turnStep !== "move" || !move) return;
    const tid = st.turnTeam;
    if (!forcedByBot && !canIControlTeam(st, tid)) return;
    if (forcedByBot && !ctx.isHost()) return;

    const horses = JSON.parse(JSON.stringify(st.horses || {}));
    const tHorses = horses[tid] || [];
    const h = tHorses[move.horseIdx];
    if (!h) return;

    const tMeta = TEAMS_META[tid];
    const actorName = forcedByBot ? `🤖 Bot ${tMeta.name}` : ctx.myPseudo;
    const now = serverNow();
    let sound = "move";
    let msg = "";

    // Applique la destination
    if (move.destState === "track") {
      h.state = "track";
      h.rel = move.destRel;
      h.step = 0;
      if (move.kind === "exit") {
        sound = "exit";
        msg = `🐴 ${actorName} (${tMeta.icon}) sort un cheval de l'écurie !`;
      } else if (move.kind === "bounce") {
        msg = `↩️ ${actorName} (${tMeta.icon}) rebondit devant l'escalier !`;
      } else {
        msg = `🐴 ${actorName} (${tMeta.icon}) avance de ${st.dice}.`;
      }
    } else if (move.destState === "stair") {
      h.state = "stair";
      h.step = move.destStep;
      sound = "stair";
      msg = `🪜 ${actorName} (${tMeta.icon}) grimpe sur la marche ${move.destStep} !`;
    } else if (move.destState === "home") {
      h.state = "home";
      h.step = 7;
      sound = "home";
      msg = `🏆 ${actorName} (${tMeta.icon}) rentre un cheval au centre !`;
    }

    // Applique les captures éventuelles
    if (move.captures && move.captures.length > 0) {
      move.captures.forEach((cap) => {
        if (horses[cap.teamId]?.[cap.horseIdx]) {
          horses[cap.teamId][cap.horseIdx] = { state: "stable", rel: 0, step: 0 };
        }
      });
      const victimMeta = TEAMS_META[move.captures[0].teamId];
      sound = "eat";
      msg = `💥 ${actorName} (${tMeta.icon}) MANGE un cheval ${victimMeta.icon} ${victimMeta.name} ! Retour à l'écurie !`;
    } else if (move.formsBarrage) {
      msg += ` 🛡️ Barrage formé !`;
    }

    // Vérifie si l'équipe vient de rentrer tous ses chevaux !
    const allHome = tHorses.length > 0 && tHorses.every((x) => x.state === "home");
    if (allHome) {
      await ctx.updateData("", {
        horses,
        phase: "ended",
        winnerTeam: tid,
        turnStep: "roll",
        lastLog: {
          id: `log_${now}`,
          sound: "win",
          text: `🏆 VICTOIRE DE L'ÉQUIPE ${tMeta.icon} ${tMeta.name.toUpperCase()} !`
        }
      });
      return;
    }

    // Si dé === 6 -> l'équipe rejoue ! Sinon on passe à l'équipe suivante.
    const replay = st.dice === 6;
    const nxtTeam = replay ? tid : nextActiveTeam(st, tid);
    if (replay) msg += ` 🎲 6 = ${tMeta.icon} rejoue !`;

    hoveredHorseIdx = -1;
    await ctx.updateData("", {
      horses,
      turnTeam: nxtTeam,
      turnStep: "roll",
      consecutiveSixes: replay ? (st.consecutiveSixes || 1) : 0,
      lastLog: { id: `log_${now}`, sound, text: msg }
    });
  }

  function publishWinToHub(st) {
    if (!ctx.isHost() || !st?.matchId || !st.winnerTeam || publishedMatchId === st.matchId) return;
    publishedMatchId = st.matchId;

    const online = ctx.getPlayers();
    const winMeta = TEAMS_META[st.winnerTeam];
    const winMembers = st.teams?.[st.winnerTeam]?.members || {};
    const seen = new Set();
    const playersPayload = [];

    getActiveTeamIds(st).forEach((tid) => {
      const m = st.teams?.[tid]?.members || {};
      Object.keys(m).forEach((pid) => {
        if (!m[pid] || seen.has(pid) || !online[pid]) return;
        seen.add(pid);
        const p = online[pid];
        const isWin = Boolean(winMembers[pid]);
        playersPayload.push({
          name: p.name,
          color: p.color,
          pts: isWin ? 1 : 0,
          wins: isWin ? 1 : 0,
          games: 1
        });
      });
    });

    if (playersPayload.length === 0) return;

    const winnersNames = playersPayload.filter((p) => p.wins > 0).map((p) => p.name).join(" & ");
    ctx.publishScore?.(st.matchId, playersPayload, {
      title: `🐴 ${winnersNames || `Équipe ${winMeta.name}`} (${winMeta.icon})`,
      scoreLabel: `Victoire ${st.horsesPerTeam || 4} chevaux`,
      detail: `${st.stairRule === "fast" ? "Escalier rapide" : "Règle classique"}`,
      sortValue: serverNow()
    });
  }

  // --- RENDU SVG DU PLATEAU 15x15 CLASSIQUE ---
  function renderBoardSVG(st, legalMoves, canAct) {
    const legalByHorse = new Map();
    legalMoves.forEach((m) => legalByHorse.set(m.horseIdx, m));

    let svg = `<svg viewBox="0 0 15 15" class="pc-board-svg">`;
    // Fond boisé sombre élégant
    svg += `<rect x="0" y="0" width="15" height="15" fill="#182032"/>`;

    // 1. Les 4 écuries dans les coins (6x6)
    TEAM_ORDER.forEach((tid) => {
      const tm = TEAMS_META[tid];
      const active = Boolean(st.teams?.[tid]?.enabled);
      const { r, c } = tm.stableBox;
      svg += `
        <rect x="${c + 0.15}" y="${r + 0.15}" width="5.7" height="5.7" rx="0.55"
          fill="${tm.color}" fill-opacity="${active ? "0.22" : "0.06"}"
          stroke="${tm.color}" stroke-opacity="${active ? "0.95" : "0.28"}" stroke-width="0.12"/>
        <text x="${c + 3}" y="${r + 0.85}" text-anchor="middle" fill="${tm.light}" fill-opacity="${active ? "0.95" : "0.35"}" font-size="0.52" font-weight="900" font-family="sans-serif">
          ${tm.name.toUpperCase()}
        </text>
      `;
      tm.stableSlots.forEach(([sr, sc]) => {
        svg += `<circle cx="${sc + 0.5}" cy="${sr + 0.5}" r="0.52" fill="#0f172a" stroke="${tm.color}" stroke-opacity="${active ? "0.8" : "0.25"}" stroke-width="0.08"/>`;
      });
    });

    // 2. Les 56 cases du parcours extérieur
    const startMap = { 0: "yellow", 14: "blue", 28: "red", 42: "green" };
    const entryMap = { 55: "yellow", 13: "blue", 27: "red", 41: "green" };

    TRACK.forEach(([r, c], idx) => {
      let fill = "#e2e8f0";
      let stroke = "#64748b";
      let arrow = "";
      if (startMap[idx]) {
        const tm = TEAMS_META[startMap[idx]];
        fill = tm.color;
        stroke = tm.dark;
        const sym = { yellow: "→", blue: "↓", red: "←", green: "↑" }[startMap[idx]];
        arrow = `<text x="${c + 0.5}" y="${r + 0.67}" text-anchor="middle" fill="${tm.text}" font-size="0.55" font-weight="900">${sym}</text>`;
      } else if (entryMap[idx]) {
        const tm = TEAMS_META[entryMap[idx]];
        fill = tm.light;
        stroke = tm.dark;
        const sym = { yellow: "▶", blue: "▼", red: "◀", green: "▲" }[entryMap[idx]];
        arrow = `<text x="${c + 0.5}" y="${r + 0.64}" text-anchor="middle" fill="${tm.dark}" font-size="0.38" font-weight="900">${sym}</text>`;
      }
      svg += `<rect x="${c + 0.06}" y="${r + 0.06}" width="0.88" height="0.88" rx="0.16" fill="${fill}" stroke="${stroke}" stroke-width="0.06"/>${arrow}`;
    });

    // 3. Les 4 escaliers colorés numérotés 1 à 6
    TEAM_ORDER.forEach((tid) => {
      const tm = TEAMS_META[tid];
      tm.stairs.forEach(([r, c], sIdx) => {
        const num = sIdx + 1;
        svg += `
          <rect x="${c + 0.06}" y="${r + 0.06}" width="0.88" height="0.88" rx="0.18"
            fill="${tm.color}" fill-opacity="0.85" stroke="${tm.dark}" stroke-width="0.07"/>
          <text x="${c + 0.5}" y="${r + 0.67}" text-anchor="middle" fill="${tm.text}" font-size="0.48" font-weight="900" font-family="sans-serif">${num}</text>
        `;
      });
    });

    // 4. Case centrale (Coupe d'arrivée 7,7)
    svg += `
      <rect x="7.03" y="7.03" width="0.94" height="0.94" rx="0.22" fill="#ffb703" stroke="#ffffff" stroke-width="0.09"/>
      <text x="7.5" y="7.71" text-anchor="middle" font-size="0.62">🏆</text>
    `;

    // 5. Surbrillance de la case de destination du coup légal (au survol ou s'il n'y a qu'un seul coup)
    const previewMove = canAct && st.turnStep === "move"
      ? (legalByHorse.get(hoveredHorseIdx) || (legalMoves.length === 1 ? legalMoves[0] : null))
      : null;

    if (previewMove) {
      let dr = 7, dc = 7;
      if (previewMove.destState === "track") {
        [dr, dc] = TRACK[previewMove.destAbs];
      } else if (previewMove.destState === "stair") {
        [dr, dc] = TEAMS_META[st.turnTeam].stairs[previewMove.destStep - 1];
      }
      svg += `<rect class="pc-dest-hint" data-exec-horse="${previewMove.horseIdx}" x="${dc + 0.05}" y="${dr + 0.05}" width="0.9" height="0.9" rx="0.2"/>`;
    }

    // 6. Regroupement des chevaux par case pour décaler proprement les Doubles (🛡️)
    const cellGroups = new Map();
    const addToCell = (key, item) => {
      if (!cellGroups.has(key)) cellGroups.set(key, []);
      cellGroups.get(key).push(item);
    };

    TEAM_ORDER.forEach((tid) => {
      const tm = TEAMS_META[tid];
      const arr = st.horses?.[tid] || [];
      arr.forEach((h, hIdx) => {
        if (!h) return;
        if (h.state === "stable") {
          const [sr, sc] = tm.stableSlots[hIdx % 4];
          addToCell(`st_${tid}_${hIdx}`, { tid, hIdx, h, cx: sc + 0.5, cy: sr + 0.5 });
        } else if (h.state === "track") {
          const absIdx = toAbsIdx(tid, h.rel);
          const [tr, tc] = TRACK[absIdx];
          addToCell(`tr_${absIdx}`, { tid, hIdx, h, cx: tc + 0.5, cy: tr + 0.5 });
        } else if (h.state === "stair") {
          const [sr, sc] = tm.stairs[Math.max(0, Math.min(5, (h.step || 1) - 1))];
          addToCell(`sr_${tid}_${h.step}`, { tid, hIdx, h, cx: sc + 0.5, cy: sr + 0.5 });
        } else if (h.state === "home") {
          const off = { yellow: [-0.22, -0.2], blue: [0.22, -0.2], red: [0.22, 0.22], green: [-0.22, 0.22] }[tid];
          addToCell(`hm_${tid}`, { tid, hIdx, h, cx: 7.5 + off[0], cy: 7.5 + off[1] });
        }
      });
    });

    // Dessin de tous les chevaux (avec badge 🛡️ si Double/Barrage sur le parcours !)
    cellGroups.forEach((items, key) => {
      const isTrackCell = key.startsWith("tr_");
      const isBarrage = isTrackCell && items.length >= 2 && items[0].tid === items[1].tid;

      items.forEach((it, idx) => {
        const tm = TEAMS_META[it.tid];
        let ox = 0, oy = 0, rad = 0.36;
        if (key.startsWith("hm_")) {
          rad = 0.19;
          ox = (idx - (items.length - 1) / 2) * 0.12;
        } else if (items.length >= 2) {
          rad = 0.29;
          ox = idx === 0 ? -0.17 : 0.17;
          oy = idx === 0 ? -0.12 : 0.12;
        }

        const isMovable = canAct && st.turnStep === "move" && it.tid === st.turnTeam && legalByHorse.has(it.hIdx);
        const px = (it.cx + ox).toFixed(2);
        const py = (it.cy + oy).toFixed(2);

        svg += `
          <g class="pc-horse-group ${isMovable ? "movable" : ""}" ${isMovable ? `data-pick-horse="${it.hIdx}"` : ""}>
            ${isMovable ? `<circle class="pc-horse-ring" cx="${px}" cy="${py}" r="${(rad + 0.13).toFixed(2)}"/>` : ""}
            <circle cx="${px}" cy="${py}" r="${rad}" fill="${tm.color}" stroke="#090b14" stroke-width="0.08"/>
            <circle cx="${px}" cy="${py}" r="${(rad * 0.78).toFixed(2)}" fill="none" stroke="#ffffff" stroke-opacity="0.65" stroke-width="0.04"/>
            <text x="${px}" y="${(Number(py) + rad * 0.42).toFixed(2)}" text-anchor="middle" font-size="${(rad * 1.18).toFixed(2)}">🐴</text>
          </g>
        `;
      });

      if (isBarrage) {
        const cx = items[0].cx, cy = items[0].cy;
        svg += `<text x="${cx}" y="${(cy - 0.32).toFixed(2)}" text-anchor="middle" font-size="0.34">🛡️</text>`;
      }
    });

    svg += `</svg>`;
    return svg;
  }

  // --- MODALE DE GESTION DES ÉQUIPES EN COURS DE PARTIE ---
  function renderTeamsModal() {
    if (!teamsDrawerOpen || !latestState) return;
    const st = latestState;
    const isHost = ctx.isHost();
    const online = ctx.getPlayers();
    const activeTeams = getActiveTeamIds(st);

    teamsModalBody.innerHTML = `
      <div class="pc-teams-grid">
        ${activeTeams.map((tid) => {
          const tm = TEAMS_META[tid];
          const t = st.teams[tid];
          const members = Object.keys(t.members || {}).filter((pid) => t.members[pid] && online[pid]).map((pid) => online[pid]);
          const amIn = Boolean(t.members?.[ctx.myId]);
          return `
            <div class="pc-team-card" style="--tc:${tm.color};">
              <div class="pc-team-head">
                <strong style="color:${tm.color};">${tm.icon} Équipe ${tm.name}</strong>
                ${t.isBot ? `<span class="role-badge" style="font-size:0.68rem;">🤖 BOT</span>` : ""}
              </div>
              <div class="pc-members-wrap">
                ${members.length > 0
                  ? members.map((p) => `<span class="pc-member-pill">${avatarChipHTML(p, 18)} ${ctx.esc(p.name)}</span>`).join("")
                  : `<span style="font-size:0.74rem;color:#94a3b8;">${t.isBot ? "Pilotée par l'IA" : "Personne (l'hôte peut jouer ou activer Bot)"}</span>`}
              </div>
              <div class="pc-row">
                <button type="button" class="pc-chip ${amIn ? "active" : ""}" data-live-toggle-me="${tid}">
                  ${amIn ? "✓ Quitter" : "+ Rejoindre"}
                </button>
                ${isHost ? `
                  <button type="button" class="pc-chip ${t.isBot ? "active" : ""}" data-live-bot="${tid}">
                    🤖 ${t.isBot ? "Couper Bot" : "Mettre Bot"}
                  </button>
                ` : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    teamsModalBody.querySelectorAll("[data-live-toggle-me]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tid = btn.dataset.liveToggleMe;
        const amIn = Boolean(latestState?.teams?.[tid]?.members?.[ctx.myId]);
        const patch = { [`teams/${tid}/members/${ctx.myId}`]: amIn ? null : true };
        if (!amIn && latestState?.teams?.[tid]?.isBot) {
          patch[`teams/${tid}/isBot`] = false;
        }
        ctx.updateData("", patch);
      });
    });

    teamsModalBody.querySelectorAll("[data-live-bot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tid = btn.dataset.liveBot;
        const cur = Boolean(latestState?.teams?.[tid]?.isBot);
        ctx.updateData("", { [`teams/${tid}/isBot`]: !cur });
      });
    });
  }

  // --- RENDU PRINCIPAL ---
  function render() {
    const st = latestState;
    const isHost = ctx.isHost();

    // Joue le bruitage associé au dernier événement
    if (st?.lastLog?.id && st.lastLog.id !== lastLogIdPlayed) {
      lastLogIdPlayed = st.lastLog.id;
      const snd = st.lastLog.sound;
      if (snd === "roll") { diceAnimUntil = performance.now() + 260; fx.roll(); }
      else if (snd && typeof fx[snd] === "function") fx[snd]();
    }

    if (teamsDrawerOpen) renderTeamsModal();

    // PHASE 1 : LOBBY DE CONFIGURATION FLEXIBLE
    if (!st || !st.phase || st.phase === "setup") {
      clearTimeout(botTimer);
      clearTimeout(passTimer);
      const online = ctx.getPlayers();
      const onlineList = Object.values(online);
      const teams = st?.teams || buildDefaultLobbyTeams();
      const horsesPerTeam = st?.horsesPerTeam || 4;
      const stairRule = st?.stairRule || "classic";
      const activeCount = TEAM_ORDER.filter((tid) => teams[tid]?.enabled).length;

      root.innerHTML = `
        <div class="card pc-card">
          <div class="pc-topbar">
            <div>
              <strong style="color:#facc15;font-size:1.1rem;">🐴 LES PETITS CHEVAUX — CLASSIQUE FRANÇAIS</strong>
              <div style="font-size:0.78rem;color:#94a3b8;">2, 3, 4 ou 5+ joueurs : prends 1 ou 2 couleurs, ou mettez-vous à plusieurs dans la même équipe !</div>
            </div>
            <button type="button" id="pc-btn-rules" class="pc-info-btn" title="Voir les règles exactes">i</button>
          </div>

          ${isHost ? `
            <div class="pc-row">
              <span style="font-size:0.78rem;color:#94a3b8;font-weight:800;">⚡ Préréglages rapides :</span>
              <button type="button" class="pc-chip" data-preset="auto">🎯 Auto (${onlineList.length} joueur${onlineList.length > 1 ? "s" : ""})</button>
              ${onlineList.length === 2 ? `<button type="button" class="pc-chip" data-preset="two_each">✌️ 2 couleurs chacun (4 écuries)</button>` : ""}
              <button type="button" class="pc-chip" data-preset="all4_bots">🤖 Compléter les 4 écuries avec Bots</button>
            </div>
          ` : ""}

          <div class="pc-teams-grid">
            ${TEAM_ORDER.map((tid) => {
              const tm = TEAMS_META[tid];
              const t = teams[tid] || { enabled: false, isBot: false, members: {} };
              const members = Object.keys(t.members || {}).filter((pid) => t.members[pid] && online[pid]).map((pid) => online[pid]);
              const amIn = Boolean(t.members?.[ctx.myId]);
              return `
                <div class="pc-team-card ${t.enabled ? "" : "disabled"}" style="--tc:${tm.color};">
                  <div class="pc-team-head">
                    <strong style="color:${tm.color};">${tm.icon} ${tm.name}</strong>
                    ${isHost ? `
                      <button type="button" class="pc-chip ${t.enabled ? "active" : ""}" style="padding:3px 8px;font-size:0.72rem;" data-toggle-en="${tid}">
                        ${t.enabled ? "✓ Active" : "Désactivée"}
                      </button>
                    ` : `<span style="font-size:0.72rem;color:${t.enabled ? "#4ade80" : "#64748b"};font-weight:800;">${t.enabled ? "Active" : "Off"}</span>`}
                  </div>

                  <div class="pc-members-wrap">
                    ${members.length > 0
                      ? members.map((p) => `<span class="pc-member-pill">${avatarChipHTML(p, 18)} ${ctx.esc(p.name)}</span>`).join("")
                      : `<span style="font-size:0.74rem;color:#94a3b8;">${t.isBot ? "🤖 Pilotée par un Bot IA" : "Clique sur Rejoindre (ou active Bot)"}</span>`}
                  </div>

                  ${t.enabled ? `
                    <div class="pc-row">
                      <button type="button" class="pc-chip ${amIn ? "active" : ""}" data-join-team="${tid}">
                        ${amIn ? "✓ Dans l'équipe (Quitter)" : "+ Rejoindre"}
                      </button>
                      ${isHost ? `
                        <button type="button" class="pc-chip ${t.isBot ? "active" : ""}" data-toggle-bot="${tid}">
                          🤖 Bot ${t.isBot ? "ON" : "OFF"}
                        </button>
                      ` : ""}
                    </div>
                  ` : ""}
                </div>
              `;
            }).join("")}
          </div>

          ${isHost ? `
            <div class="pc-row" style="justify-content:space-between;padding:10px 12px;border-radius:12px;background:rgba(8,12,24,0.88);border:1px solid rgba(255,255,255,0.12);">
              <div class="pc-row">
                <strong style="font-size:0.8rem;color:#ffb703;">🐴 Chevaux :</strong>
                ${[2, 4].map((n) => `<button type="button" class="pc-chip ${horsesPerTeam === n ? "active" : ""}" data-hpt="${n}">${n} chevaux ${n === 2 ? "(Express)" : "(Classique)"}</button>`).join("")}
              </div>
              <div class="pc-row">
                <strong style="font-size:0.8rem;color:#ffb703;">🪜 Escalier :</strong>
                <button type="button" class="pc-chip ${stairRule === "classic" ? "active" : ""}" data-sr="classic">Classique (1→6 exact)</button>
                <button type="button" class="pc-chip ${stairRule === "fast" ? "active" : ""}" data-sr="fast">Rapide</button>
              </div>
            </div>

            <button type="button" id="pc-start" class="btn-primary" style="background:linear-gradient(135deg,#f59e0b,#ef4444);" ${activeCount < 2 ? "disabled" : ""}>
              ${activeCount < 2 ? "ACTIVE AU MOINS 2 ÉQUIPES" : `🐴 LANCER LA PARTIE (${activeCount} ÉCURIES • ${horsesPerTeam} CHEVAUX)`}
            </button>
          ` : `<p class="hint" style="text-align:center;">Rejoins une ou plusieurs couleurs ci-dessus ! En attente de l'hôte (👑)...</p>`}
        </div>
      `;

      root.querySelector("#pc-btn-rules")?.addEventListener("click", openRules);

      root.querySelectorAll("[data-join-team]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tid = btn.dataset.joinTeam;
          const amIn = Boolean(latestState?.teams?.[tid]?.members?.[ctx.myId]);
          const patch = { [`teams/${tid}/members/${ctx.myId}`]: amIn ? null : true };
          if (!amIn && latestState?.teams?.[tid]?.isBot) patch[`teams/${tid}/isBot`] = false;
          ctx.updateData("", patch);
        });
      });

      if (isHost) {
        root.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => applyPreset(b.dataset.preset)));
        root.querySelectorAll("[data-toggle-en]").forEach((b) => b.addEventListener("click", () => {
          const tid = b.dataset.toggleEn;
          const cur = Boolean(latestState?.teams?.[tid]?.enabled);
          ctx.updateData("", { [`teams/${tid}/enabled`]: !cur });
        }));
        root.querySelectorAll("[data-toggle-bot]").forEach((b) => b.addEventListener("click", () => {
          const tid = b.dataset.toggleBot;
          const cur = Boolean(latestState?.teams?.[tid]?.isBot);
          ctx.updateData("", { [`teams/${tid}/isBot`]: !cur });
        }));
        root.querySelectorAll("[data-hpt]").forEach((b) => b.addEventListener("click", () => {
          ctx.updateData("", { horsesPerTeam: Number(b.dataset.hpt) });
        }));
        root.querySelectorAll("[data-sr]").forEach((b) => b.addEventListener("click", () => {
          ctx.updateData("", { stairRule: b.dataset.sr });
        }));
        root.querySelector("#pc-start")?.addEventListener("click", startGame);
      }
      return;
    }

    // PHASE 2 & 3 : PARTIE EN COURS OU TERMINÉE
    const isEnded = st.phase === "ended";
    if (isEnded) publishWinToHub(st);

    const turnTid = st.turnTeam || getActiveTeamIds(st)[0] || "yellow";
    const turnMeta = TEAMS_META[turnTid];
    const turnTeamObj = st.teams?.[turnTid] || {};
    const turnMembers = getOnlineMembersOfTeam(st, turnTid);
    const canAct = !isEnded && !turnTeamObj.isBot && canIControlTeam(st, turnTid);
    const legalMoves = (!isEnded && st.turnStep === "move" && st.dice) ? getLegalMoves(st, turnTid, st.dice) : [];
    const activeTeams = getActiveTeamIds(st);

    // Pilotage automatique des Bots IA côté Hôte
    clearTimeout(botTimer);
    if (!isEnded && isHost && turnTeamObj.isBot) {
      botTimer = setTimeout(() => {
        if (!latestState || latestState.phase !== "playing" || latestState.turnTeam !== turnTid) return;
        if (latestState.turnStep === "roll") {
          rollDice(true);
        } else if (latestState.turnStep === "move") {
          const bMoves = getLegalMoves(latestState, turnTid, latestState.dice);
          const pick = chooseBotMove(latestState, turnTid, bMoves);
          if (pick) executeMove(pick, true);
        }
      }, st.turnStep === "roll" ? 750 : 900);
    }

    root.innerHTML = `
      <div class="card pc-card">
        <div class="pc-topbar">
          <div class="pc-row">
            <strong style="color:#facc15;">🐴 Les Petits Chevaux</strong>
            <span class="role-badge" style="font-size:0.72rem;">${st.stairRule === "fast" ? "⚡ Escalier rapide" : "🪜 Règle classique 1→6"}</span>
          </div>
          <div class="pc-row">
            <button type="button" id="pc-btn-teams" class="btn-ghost btn-mini">👥 Équipes</button>
            <button type="button" id="pc-btn-rules" class="pc-info-btn" title="Règles exactes">i</button>
            ${isHost ? `<button type="button" id="pc-to-setup" class="btn-ghost btn-mini">⚙️ Lobby</button>` : ""}
          </div>
        </div>

        <div class="pc-game-layout">
          <div class="pc-board-shell">
            ${renderBoardSVG(st, legalMoves, canAct)}
          </div>

          <div class="pc-side">
            ${isEnded ? (() => {
              const wm = TEAMS_META[st.winnerTeam] || turnMeta;
              const wMembers = getOnlineMembersOfTeam(st, st.winnerTeam);
              return `
                <div class="pc-turn-box" style="--tc:${wm.color};">
                  <div style="font-size:2.8rem;">🏆</div>
                  <h2 style="margin:0;color:${wm.color};">VICTOIRE ${wm.icon} ${wm.name.toUpperCase()} !</h2>
                  <div class="pc-row" style="justify-content:center;">
                    ${wMembers.map((p) => `<span class="pc-member-pill">${avatarChipHTML(p, 20)} ${ctx.esc(p.name)}</span>`).join("")}
                  </div>
                  ${isHost ? `
                    <div class="pc-row" style="justify-content:center;margin-top:4px;">
                      <button type="button" id="pc-replay" class="btn-primary">🔄 REVANCHE</button>
                      <button type="button" id="pc-end-setup" class="btn-ghost">⚙️ Changer équipes</button>
                    </div>
                  ` : `<p class="hint">En attente de l'hôte (👑)...</p>`}
                </div>
              `;
            })() : `
              <div class="pc-turn-box" style="--tc:${turnMeta.color};">
                <div style="font-size:0.78rem;color:#94a3b8;font-weight:800;letter-spacing:1px;">TOUR EN COURS</div>
                <div style="font-size:1.2rem;font-weight:900;color:${turnMeta.color};">
                  ${turnMeta.icon} Équipe ${turnMeta.name} ${turnTeamObj.isBot ? "🤖" : ""}
                </div>
                ${turnMembers.length > 0 ? `
                  <div class="pc-row" style="justify-content:center;">
                    ${turnMembers.map((p) => `<span class="pc-member-pill">${avatarChipHTML(p, 18)} ${ctx.esc(p.name)}</span>`).join("")}
                  </div>
                ` : (!turnTeamObj.isBot ? `<small style="color:#fca5a5;">Aucun joueur connecté dans cette équipe — clique sur 👥 Équipes !</small>` : "")}

                ${renderDiceSVG(st.dice || 6, performance.now() < diceAnimUntil)}

                ${st.turnStep === "roll" ? (
                  canAct
                    ? `<button type="button" id="pc-roll-btn" class="btn-primary" style="width:100%;background:linear-gradient(135deg,${turnMeta.color},#fb5607);color:#090b14;">🎲 LANCER LE DÉ</button>`
                    : `<div style="font-size:0.84rem;color:#94a3b8;font-weight:700;">${turnTeamObj.isBot ? "🤖 Le Bot réfléchit..." : "⏳ En attente du lancer..."}</div>`
                ) : (
                  canAct ? `
                    <div style="font-size:0.82rem;color:#facc15;font-weight:800;">Clique sur un cheval brillant ou choisis ici :</div>
                    <div class="pc-move-list">
                      ${legalMoves.map((m) => `
                        <button type="button" class="pc-move-btn" style="--tc:${turnMeta.color};" data-exec-horse="${m.horseIdx}">
                          <span>🐴 Cheval #${m.horseIdx + 1} — ${ctx.esc(m.label)}</span>
                          <span>${m.captures?.length ? "💥" : (m.destState === "home" ? "🏆" : (m.formsBarrage ? "🛡️" : "→"))}</span>
                        </button>
                      `).join("")}
                    </div>
                  ` : `<div style="font-size:0.84rem;color:#94a3b8;font-weight:700;">Dé : <strong>${st.dice}</strong> — choix du cheval...</div>`
                )}

                ${isHost && !turnTeamObj.isBot && !canAct ? `
                  <button type="button" id="pc-skip-turn" class="btn-ghost btn-mini" style="margin-top:2px;">⏭️ Passer le tour (AFK)</button>
                ` : ""}
              </div>
            `}

            <div class="pc-log-box">
              ${ctx.esc(st.lastLog?.text || "En attente du premier lancer...")}
            </div>

            <div class="pc-standings">
              <strong style="font-size:0.8rem;color:#ffb703;">🏁 Progression des écuries</strong>
              ${activeTeams.map((tid) => {
                const tm = TEAMS_META[tid];
                const arr = st.horses?.[tid] || [];
                const homeCnt = arr.filter((h) => h.state === "home").length;
                const stairCnt = arr.filter((h) => h.state === "stair").length;
                const mem = getOnlineMembersOfTeam(st, tid);
                const label = st.teams[tid]?.isBot ? "🤖 Bot" : (mem.map((p) => p.name).join(", ") || "Libre");
                return `
                  <div class="pc-st-row ${tid === turnTid && !isEnded ? "cur" : ""}" style="--tc:${tm.color};">
                    <span><strong style="color:${tm.color};">${tm.icon} ${tm.name}</strong> <small style="color:#94a3b8;">(${ctx.esc(label)})</small></span>
                    <strong style="color:#facc15;">🏆 ${homeCnt}/${arr.length}${stairCnt > 0 ? ` • 🪜${stairCnt}` : ""}</strong>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        </div>
      </div>
    `;

    root.querySelector("#pc-btn-rules")?.addEventListener("click", openRules);
    root.querySelector("#pc-btn-teams")?.addEventListener("click", openTeamsDrawer);
    root.querySelector("#pc-to-setup")?.addEventListener("click", () => ctx.updateData("", { phase: "setup" }));
    root.querySelector("#pc-end-setup")?.addEventListener("click", () => ctx.updateData("", { phase: "setup" }));
    root.querySelector("#pc-replay")?.addEventListener("click", startGame);
    root.querySelector("#pc-roll-btn")?.addEventListener("click", () => rollDice(false));
    root.querySelector("#pc-skip-turn")?.addEventListener("click", () => {
      const nxt = nextActiveTeam(st, turnTid);
      ctx.updateData("", {
        turnTeam: nxt,
        turnStep: "roll",
        consecutiveSixes: 0,
        lastLog: { id: `log_${serverNow()}`, sound: "nope", text: `⏭️ Tour passé par l'hôte — à ${TEAMS_META[nxt].icon} ${TEAMS_META[nxt].name} !` }
      });
    });

    // Clic sur un cheval brillant sur le plateau OU sur le bouton de coup
    if (canAct && st.turnStep === "move") {
      const byIdx = new Map(legalMoves.map((m) => [m.horseIdx, m]));
      root.querySelectorAll("[data-pick-horse]").forEach((el) => {
        const hIdx = Number(el.dataset.pickHorse);
        el.addEventListener("mouseenter", () => {
          if (hoveredHorseIdx !== hIdx) { hoveredHorseIdx = hIdx; render(); }
        });
        el.addEventListener("click", () => {
          const mv = byIdx.get(hIdx);
          if (mv) executeMove(mv, false);
        });
      });
      root.querySelectorAll("[data-exec-horse]").forEach((el) => {
        const hIdx = Number(el.dataset.execHorse);
        el.addEventListener("mouseenter", () => {
          if (hoveredHorseIdx !== hIdx) { hoveredHorseIdx = hIdx; render(); }
        });
        el.addEventListener("click", () => {
          const mv = byIdx.get(hIdx);
          if (mv) executeMove(mv, false);
        });
      });
    }
  }

  // --- ÉCOUTES FIREBASE ---
  const unsubPlayers = ctx.onPlayersChange?.(() => {
    render();
  });

  ctx.listenData("", (data) => {
    latestState = data;
    if (!data || !data.teams) {
      ensureSetupStateOnHost();
    }
    render();
  });

  activeCleanup = () => {
    clearTimeout(botTimer);
    clearTimeout(passTimer);
    if (typeof unsubPlayers === "function") unsubPlayers();
  };

  render();
}

export function unmount() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
