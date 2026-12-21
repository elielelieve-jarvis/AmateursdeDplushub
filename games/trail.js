// =========================================================
// COURSE DE TRAIL 2D — MARTELAGE 2 JAMBES, SAUTS DOUBLE-TOUCHE & AVATARS
// =========================================================

const CW = 800;
const CH = 360;
const PX_PER_M = 34; // 1 mètre = 34 pixels (env. 18 m de visibilité devant soi)

const MAPS = {
  piste: {
    id: "piste",
    icon: "🏟️",
    name: "Piste d'Athlé",
    sub: "Sans sauts — pur duel de vitesse & cadence sur tartan rouge.",
    accent: "#ef4444",
    allowJump: false,
    obsDensity: 0,
    slopeAmp: 0,
    skyTop: "#1d4ed8",
    skyBot: "#93c5fd",
    groundTop: "#dc2626",
    groundBot: "#991b1b"
  },
  chill: {
    id: "chill",
    icon: "🌲",
    name: "Trail Chill",
    sub: "Sentier de la Montagne Noire : petites bosses, flaques, racines & rondins.",
    accent: "#22c55e",
    allowJump: true,
    obsDensity: 1,
    slopeAmp: 1.0,
    skyTop: "#0f2942",
    skyBot: "#38bdf8",
    groundTop: "#65a30d",
    groundBot: "#57361a"
  },
  cabo: {
    id: "cabo",
    icon: "⛰️",
    name: "Trail Cabossé",
    sub: "Gros D+ de montagne, rochers, troncs, torrents & grosses gamelles !",
    accent: "#f97316",
    allowJump: true,
    obsDensity: 2,
    slopeAmp: 1.9,
    skyTop: "#1e1b4b",
    skyBot: "#fb923c",
    groundTop: "#64748b",
    groundBot: "#334155"
  }
};

const DISTANCES = [
  { m: 100, label: "⚡ 100m Sprint" },
  { m: 200, label: "🏃 200m Classique" },
  { m: 350, label: "🏔️ 350m Ultra D+" }
];

const OBSTACLE_TYPES = {
  mud:    { icon: "💦", label: "Flaque",  w: 1.5, h: 0.35, effect: "slow", col: "#78350f" },
  root:   { icon: "🌿", label: "Racines", w: 1.1, h: 0.45, effect: "slow", col: "#854d0e" },
  log:    { icon: "🪵", label: "Tronc",   w: 1.1, h: 0.65, effect: "fall", col: "#92400e" },
  rock:   { icon: "🪨", label: "Rocher",  w: 1.2, h: 0.72, effect: "fall", col: "#94a3b8" },
  stream: { icon: "🌊", label: "Torrent", w: 1.7, h: 0.50, effect: "fall", col: "#0284c7" },
  marmot: { icon: "🦫", label: "Marmotte",w: 0.9, h: 0.58, effect: "fall", col: "#b45309" }
};

const BOT_LIST = [
  { name: "Bot_Kilian", color: "#38bdf8", tps: 9.6, jumpSkill: 0.88 },
  { name: "Bot_Ludo",   color: "#facc15", tps: 8.6, jumpSkill: 0.80 },
  { name: "Bot_Gégé",   color: "#f472b6", tps: 7.4, jumpSkill: 0.62 }
];

// --- PROFIL DE TERRAIN 2D DÉTERMINISTE (IDENTIQUE POUR TOUS LES JOUEURS) ---
function terrainElevationPx(xMeters, mapId) {
  if (mapId === "piste") return 0;
  const amp = mapId === "cabo" ? 1.9 : 1.0;
  // Renvoie une élévation en pixels (positif = plus haut sur l'écran)
  const h =
    Math.sin(xMeters * 0.048) * 26 * amp +
    Math.sin(xMeters * 0.115 + 1.1) * 12 * amp +
    (mapId === "cabo" ? Math.sin(xMeters * 0.24) * 5 : 0);
  return h;
}

function terrainSlope(xMeters, mapId) {
  if (mapId === "piste") return 0;
  const h1 = terrainElevationPx(xMeters - 0.5, mapId);
  const h2 = terrainElevationPx(xMeters + 0.5, mapId);
  return (h2 - h1) / 34; // pente positive en montée, négative en descente
}

function generateObstacles(mapId, distanceM) {
  const m = MAPS[mapId] || MAPS.chill;
  if (!m.allowJump || m.obsDensity <= 0) return [];

  const list = [];
  const types = mapId === "cabo"
    ? ["rock", "log", "stream", "root", "marmot", "mud"]
    : ["mud", "root", "log", "mud", "root"];

  let curX = 16;
  const minGap = mapId === "cabo" ? 10.5 : 16.5;
  const maxGap = mapId === "cabo" ? 17.5 : 26.0;
  let idx = 0;

  while (curX < distanceM - 10) {
    const tKey = types[Math.floor(Math.random() * types.length)];
    list.push({
      id: `ob_${idx++}`,
      type: tKey,
      x: Math.round(curX * 10) / 10
    });
    curX += minGap + Math.random() * (maxGap - minGap);
  }
  return list;
}

// --- BRUITAGES WEB AUDIO ---
function createTrailAudio() {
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
  const noise = (dur, freq, vol = 0.24) => {
    const a = ensure(); if (!a) return;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    const src = a.createBufferSource(); src.buffer = buf;
    const flt = a.createBiquadFilter(); flt.type = "bandpass"; flt.frequency.value = freq;
    const g = a.createGain();
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    src.connect(flt); flt.connect(g); g.connect(a.destination);
    src.start();
  };
  return {
    step: (isLeft) => beep(isLeft ? 150 : 185, 85, 0.045, "triangle", 0.08),
    wrongStep: () => beep(110, 75, 0.07, "sawtooth", 0.09),
    jump: () => beep(260, 620, 0.14, "sine", 0.17),
    clean: () => beep(660, 990, 0.11, "triangle", 0.12),
    slow: () => { noise(0.16, 650, 0.2); beep(210, 110, 0.15, "sawtooth", 0.14); },
    fall: () => { noise(0.28, 380, 0.32); beep(280, 60, 0.32, "sawtooth", 0.2); },
    cd: (isGo) => isGo
      ? (noise(0.24, 1200, 0.35), beep(880, 880, 0.24, "square", 0.18))
      : beep(520, 520, 0.12, "sine", 0.18),
    finish: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, f, 0.22, "triangle", 0.18, i * 0.08))
  };
}

function formatChrono(ms) {
  if (!ms || ms <= 0) return "0.00s";
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(2)}s`;
  const m = Math.floor(sec / 60);
  const rem = (sec % 60).toFixed(2).padStart(5, "0");
  return `${m}:${rem}`;
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createTrailAudio();

  // Config Lobby Hôte
  let cfgMap = "chill";
  let cfgDist = 200;
  let cfgBots = null; // null = auto (+2 bots en solo pour tester direct avec d'autres coureurs)

  let latestState = null;
  let allRecords = {};
  let currentMatchId = null;
  let engine = null;
  let publishedMatchId = null;

  container.innerHTML = `
    <style>
      .tl-shell { display: flex; flex-direction: column; gap: 12px; width: 100%; }
      .tl-shell:fullscreen { background: #050814; padding: 10px 14px; overflow-y: auto; }
      #tl-root { display: flex; flex-direction: column; gap: 13px; width: 100%; }

      .tl-card { display: flex; flex-direction: column; gap: 13px; }
      .tl-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

      .tl-map-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(215px, 1fr)); gap: 10px; }
      .tl-map-btn {
        padding: 13px; border-radius: 13px; text-align: left; cursor: pointer;
        background: rgba(10, 14, 26, 0.94); border: 2px solid rgba(255,255,255,0.14);
        color: #f8fafc; transition: 0.14s;
      }
      .tl-map-btn:hover { border-color: var(--mc); transform: translateY(-2px); }
      .tl-map-btn.active {
        border-color: var(--mc);
        background: color-mix(in srgb, var(--mc) 20%, rgba(10, 14, 26, 0.96));
        box-shadow: 0 0 18px color-mix(in srgb, var(--mc) 32%, transparent);
      }
      .tl-map-btn strong { display: block; font-size: 0.98rem; margin-bottom: 3px; }
      .tl-map-btn small { color: #94a3b8; font-size: 0.77rem; line-height: 1.3; display: block; }

      .tl-opt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
      .tl-opt-card {
        background: rgba(8, 11, 22, 0.92); border: 1px solid rgba(255,255,255,0.12);
        border-radius: 12px; padding: 11px; display: flex; flex-direction: column; gap: 8px;
      }
      .tl-chip {
        padding: 6px 11px; border-radius: 9px; font-size: 0.8rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .tl-chip.active { border-color: #38bdf8; background: rgba(56, 189, 248, 0.22); color: #ffffff; }

      /* SAS DE DÉPART (PRÊT + INSTRUCTIONS TOUCHES) */
      .tl-ready-box {
        display: flex; flex-direction: column; gap: 14px; text-align: center; align-items: center;
      }
      .tl-controls-banner {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px;
        width: 100%; text-align: left;
      }
      .tl-ctrl-card {
        padding: 12px 14px; border-radius: 12px;
        background: rgba(8, 12, 24, 0.94); border: 1.5px solid var(--cc, #00d4ff);
        display: flex; flex-direction: column; gap: 4px;
      }
      .tl-ctrl-card strong { color: var(--cc, #00d4ff); font-size: 0.9rem; }
      .tl-ctrl-card span { color: #e2e8f0; font-size: 0.82rem; line-height: 1.35; }
      .tl-kbd {
        display: inline-block; padding: 2px 7px; border-radius: 6px; font-weight: 900;
        background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.28); color: #ffb703;
      }

      .tl-ready-list { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
      .tl-ready-chip {
        display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px; border-radius: 99px;
        background: rgba(255,255,255,0.05); border: 1.5px solid rgba(255,255,255,0.16);
        font-size: 0.84rem; font-weight: 800; color: #cbd5e1;
      }
      .tl-ready-chip.ok { border-color: #22c55e; background: rgba(34, 197, 94, 0.2); color: #ffffff; }

      /* BARRE DE PROGRESSION LIVE DES COUREURS */
      .tl-prog-bar {
        position: relative; width: 100%; height: 34px; border-radius: 99px;
        background: rgba(8, 12, 24, 0.92); border: 1.5px solid rgba(255,255,255,0.16);
        padding: 0 18px; display: flex; align-items: center; overflow: hidden;
      }
      .tl-prog-track {
        position: relative; width: 100%; height: 6px; border-radius: 99px;
        background: rgba(255,255,255,0.12);
      }
      .tl-prog-pin {
        position: absolute; top: 50%; transform: translate(-50%, -50%);
        width: 26px; height: 26px; border-radius: 50%; border: 2px solid #fff;
        background: #090b14; overflow: hidden; transition: left 0.08s linear;
        display: flex; align-items: center; justify-content: center;
        font-size: 0.65rem; font-weight: 900; color: #fff;
      }
      .tl-prog-pin img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .tl-prog-pin.me { z-index: 5; box-shadow: 0 0 12px #00d4ff; transform: translate(-50%, -50%) scale(1.12); }

      /* HUD MÉTRIQUES */
      .tl-hud-row {
        display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
      }
      .tl-stat-pill {
        padding: 5px 11px; border-radius: 9px; font-size: 0.82rem; font-weight: 900;
        background: rgba(10, 14, 26, 0.92); border: 1px solid rgba(255,255,255,0.16);
        font-family: ui-monospace, monospace;
      }

      /* CANVAS 2D DE COURSE */
      .tl-stage-wrap {
        position: relative; width: 100%; aspect-ratio: 20 / 9; max-height: 48vh; min-height: 210px;
        border-radius: 15px; overflow: hidden; background: #070b16;
        border: 2px solid rgba(56, 189, 248, 0.45); box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        user-select: none; -webkit-user-select: none;
      }
      .tl-canvas { width: 100%; height: 100%; display: block; }

      /* OVERLAY DÉCOMPTE 3-2-1 GO */
      .tl-cd-ov {
        position: absolute; inset: 0; pointer-events: none; z-index: 6;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        background: rgba(5, 8, 18, 0.42);
      }
      .tl-cd-ov.hidden { display: none; }
      .tl-cd-num {
        font-size: 5.5rem; font-weight: 900; line-height: 1; color: #ffb703;
        text-shadow: 0 0 34px rgba(255, 183, 3, 0.85), 0 4px 16px #000;
        animation: tlPop 0.38s ease-out;
      }
      @keyframes tlPop { from { transform: scale(1.55); opacity: 0.25; } to { transform: scale(1); opacity: 1; } }

      /* PÉDALES GAUCHE / DROITE (PC + MULTI-TOUCH TÉLÉPHONE) */
      .tl-pedals {
        display: grid; grid-template-columns: 1fr 1fr; gap: 12px; width: 100%;
        touch-action: none; user-select: none; -webkit-user-select: none;
      }
      .tl-pedal {
        min-height: 82px; padding: 14px 12px; border-radius: 16px; cursor: pointer;
        background: linear-gradient(180deg, rgba(18, 25, 45, 0.96), rgba(9, 13, 24, 0.98));
        border: 2.5px solid var(--pc, #00d4ff); color: #f8fafc;
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
        font-weight: 900; font-size: 1.05rem; transition: transform 0.05s, background 0.06s;
        touch-action: none; -webkit-tap-highlight-color: transparent;
      }
      .tl-pedal small { font-size: 0.74rem; color: #94a3b8; font-weight: 800; }
      .tl-pedal.next-cue {
        box-shadow: 0 0 22px color-mix(in srgb, var(--pc) 42%, transparent);
        border-color: #facc15;
      }
      .tl-pedal.pressed {
        transform: scale(0.95) translateY(3px);
        background: color-mix(in srgb, var(--pc) 34%, #0f172a);
        box-shadow: 0 0 26px color-mix(in srgb, var(--pc) 65%, transparent);
      }
      .tl-pedal.jump-flash {
        background: linear-gradient(135deg, rgba(34, 197, 94, 0.45), rgba(250, 204, 21, 0.35)) !important;
        border-color: #4ade80 !important;
      }
      .tl-jump-hint {
        text-align: center; font-size: 0.78rem; color: #94a3b8; font-weight: 700; margin-top: -4px;
      }

      /* PODIUM & HALL OF FAME */
      .tl-res-row {
        display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;
        padding: 10px 14px; border-radius: 12px;
        background: rgba(8, 12, 24, 0.92); border: 1.5px solid rgba(255,255,255,0.12);
      }
      .tl-res-row.top1 { border-color: #ffb703; background: rgba(255, 183, 3, 0.13); }
      .tl-hof {
        background: rgba(8, 11, 22, 0.88); border: 1px solid rgba(56, 189, 248, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px;
      }
      .tl-hof-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 0.84rem; padding: 5px 9px; border-radius: 8px; background: rgba(255,255,255,0.04);
      }
    </style>
    <div id="tl-shell" class="tl-shell"><div id="tl-root"></div></div>
  `;

  const shellEl = container.querySelector("#tl-shell");
  const root = container.querySelector("#tl-root");

  function toggleFullscreen() {
    if (!document.fullscreenElement) shellEl.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  function destroyEngine() {
    if (engine) { engine.destroy(); engine = null; }
  }

  function avatarMiniHTML(p, size = 26) {
    const src = ctx.safeAvatar ? ctx.safeAvatar(p?.avatar) : "";
    const col = p?.color || "#38bdf8";
    if (!src) {
      return `<span style="width:${size}px;height:${size}px;border-radius:50%;border:2px solid ${col};background:${col}33;display:inline-flex;align-items:center;justify-content:center;font-size:0.68rem;font-weight:900;flex-shrink:0;">${ctx.esc((p?.name || "?").slice(0, 2).toUpperCase())}</span>`;
    }
    return `<img src="${src}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;border:2px solid ${col};object-fit:cover;background:#090b14;flex-shrink:0;" />`;
  }

  function effectiveBotCount() {
    const nbHumans = Object.keys(ctx.getPlayers()).length;
    if (cfgBots !== null) return cfgBots;
    return nbHumans === 1 ? 2 : 0;
  }

  // Passage au sas de départ ("Prêt")
  async function goToReadyGate() {
    if (!ctx.isHost()) return;
    const humans = Object.values(ctx.getPlayers());
    if (humans.length < 1) return;

    const nbBots = effectiveBotCount();
    const roster = {};
    const readyMap = {};
    const runners = {};

    humans.forEach((p, idx) => {
      roster[p.id] = { id: p.id, name: p.name, color: p.color, avatar: p.avatar || "", isBot: false, lane: idx };
      readyMap[p.id] = false;
      runners[p.id] = { x: 0, jumpY: 0, speed: 0, stride: 0, state: "idle", falls: 0, finishMs: 0, ts: serverNow() };
    });

    for (let i = 0; i < nbBots; i++) {
      const b = BOT_LIST[i % BOT_LIST.length];
      const bid = `bot_${i + 1}`;
      roster[bid] = { id: bid, name: b.name, color: b.color, avatar: "", isBot: true, tps: b.tps, jumpSkill: b.jumpSkill, lane: humans.length + i };
      readyMap[bid] = true;
      runners[bid] = { x: 0, jumpY: 0, speed: 0, stride: 0, state: "idle", falls: 0, finishMs: 0, ts: serverNow() };
    }

    const obstacles = generateObstacles(cfgMap, cfgDist);
    const now = serverNow();

    await ctx.setData("", {
      matchId: now,
      phase: "ready",
      mapId: cfgMap,
      distanceM: cfgDist,
      goAt: 0,
      roster,
      ready: readyMap,
      obstacles,
      runners
    });
  }

  async function launchCountdownOnHost() {
    if (!ctx.isHost() || !latestState || latestState.phase !== "ready") return;
    await ctx.updateData("", {
      phase: "racing",
      goAt: serverNow() + 3150
    });
  }

  function publishTrailScores(st) {
    if (!ctx.isHost() || !st?.matchId || publishedMatchId === st.matchId) return;
    publishedMatchId = st.matchId;

    const mapInfo = MAPS[st.mapId] || MAPS.chill;
    const roster = st.roster || {};
    const runners = st.runners || {};

    const ranked = Object.values(roster).map((p) => {
      const r = runners[p.id] || {};
      return {
        ...p,
        x: r.x || 0,
        finishMs: r.finishMs || 0,
        falls: r.falls || 0
      };
    }).sort((a, b) => {
      if (a.finishMs > 0 && b.finishMs > 0) return a.finishMs - b.finishMs;
      if (a.finishMs > 0) return -1;
      if (b.finishMs > 0) return 1;
      return b.x - a.x;
    });

    const humans = ranked.filter((r) => !r.isBot);
    if (humans.length === 0) return;

    const overallWinId = ranked[0]?.id;

    // 1. Hall of Fame local (meilleur chrono par parcours & distance)
    if (ctx.saveRecord && ranked[0] && !ranked[0].isBot && ranked[0].finishMs > 0) {
      const w = ranked[0];
      const recKey = `${st.mapId}_${st.distanceM}_${w.name.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 18)}`;
      const prev = allRecords[recKey];
      if (!prev || w.finishMs < (prev.finishMs || Infinity)) {
        ctx.saveRecord("trail", recKey, {
          name: w.name,
          color: w.color,
          mapId: st.mapId,
          mapLabel: `${mapInfo.icon} ${mapInfo.name} (${st.distanceM}m)`,
          finishMs: w.finishMs,
          scoreLabel: formatChrono(w.finishMs),
          sortValue: w.finishMs,
          ts: serverNow()
        });
      }
    }

    // 2. Grand Tableau du Hub (scores.js)
    ctx.publishScore?.(st.matchId, humans.map((h) => ({
      name: h.name,
      color: h.color,
      pts: h.id === overallWinId ? 1 : 0,
      wins: h.id === overallWinId ? 1 : 0,
      games: 1
    })), {
      title: `${mapInfo.icon} ${ranked[0]?.name || "?"} (${st.distanceM}m)`,
      scoreLabel: ranked[0]?.finishMs ? formatChrono(ranked[0].finishMs) : "Terminé",
      detail: `${mapInfo.name} • ` + ranked.slice(0, 4).map((r) => `${r.name}: ${r.finishMs ? formatChrono(r.finishMs) : `${Math.round(r.x)}m`}`).join(" / "),
      sortValue: ranked[0]?.finishMs ? Math.round(1000000 - ranked[0].finishMs) : 1
    });
  }

  // =========================================================
  // MOTEUR 2D DE COURSE DE TRAIL (60 FPS + MULTI-TOUCH + AVATARS)
  // =========================================================
  function startRaceEngine(initialState) {
    destroyEngine();

    const mapInfo = MAPS[initialState.mapId] || MAPS.chill;
    const distanceM = initialState.distanceM || 200;
    const obstacles = Array.isArray(initialState.obstacles) ? initialState.obstacles : [];
    const roster = initialState.roster || {};
    const amInRoster = Boolean(roster[ctx.myId]);
    const goAt = initialState.goAt || (serverNow() + 3150);

    root.innerHTML = `
      <div class="tl-hud-row">
        <div class="tl-row">
          <span class="tl-stat-pill" style="color:${mapInfo.accent};">${mapInfo.icon} ${mapInfo.name} • ${distanceM}m</span>
          <span id="tl-chrono" class="tl-stat-pill" style="color:#ffb703;">⏱️ 0.00s</span>
          <span id="tl-speed" class="tl-stat-pill" style="color:#00d4ff;">0 km/h</span>
          <span id="tl-dist" class="tl-stat-pill" style="color:#4ade80;">0 / ${distanceM}m</span>
          ${mapInfo.id !== "piste" ? `<span id="tl-dplus" class="tl-stat-pill" style="color:#facc15;">⛰️ 0m D+</span>` : ""}
        </div>
        <div class="tl-row">
          <button type="button" id="tl-fs" class="btn-ghost btn-mini">⛶ Plein écran</button>
          ${ctx.isHost() ? `<button type="button" id="tl-force-end" class="btn-ghost btn-mini">🏁 Terminer</button>` : ""}
        </div>
      </div>

      <div class="tl-prog-bar">
        <div id="tl-prog-track" class="tl-prog-track"></div>
      </div>

      <div class="tl-stage-wrap">
        <canvas id="tl-canvas" class="tl-canvas" width="${CW}" height="${CH}"></canvas>
        <div id="tl-cd-ov" class="tl-cd-ov">
          <div style="font-size:0.95rem;font-weight:900;color:#ffffff;letter-spacing:2px;text-shadow:0 2px 8px #000;">À VOS MARQUES...</div>
          <div id="tl-cd-num" class="tl-cd-num">3</div>
        </div>
      </div>

      ${amInRoster ? `
        <div class="tl-pedals">
          <button type="button" id="tl-btn-left" class="tl-pedal next-cue" style="--pc:#00d4ff;">
            <span>🦵 JAMBE GAUCHE</span>
            <small>Touche <strong>Q</strong> ou <strong>←</strong></small>
          </button>
          <button type="button" id="tl-btn-right" class="tl-pedal" style="--pc:#fb5607;">
            <span>JAMBE DROITE 🦵</span>
            <small>Touche <strong>D</strong> ou <strong>→</strong></small>
          </button>
        </div>
        <div class="tl-jump-hint">
          ${mapInfo.allowJump
            ? `💡 Alterne <strong>GAUCHE ↔ DROITE</strong> le plus vite possible • Appuie sur <strong>LES 2 EN MÊME TEMPS</strong> pour sauter les obstacles 🦘`
            : `🔥 Piste d'athlé sans sauts : <strong>TABASSE GAUCHE ↔ DROITE EN ALTERNANCE</strong> comme un fou !`}
        </div>
      ` : `<p class="hint" style="text-align:center;">Mode spectateur — tu suis la course en direct !</p>`}
    `;

    const canvas = root.querySelector("#tl-canvas");
    const g = canvas.getContext("2d");
    const progTrack = root.querySelector("#tl-prog-track");
    const chronoEl = root.querySelector("#tl-chrono");
    const speedEl = root.querySelector("#tl-speed");
    const distEl = root.querySelector("#tl-dist");
    const dplusEl = root.querySelector("#tl-dplus");
    const cdOv = root.querySelector("#tl-cd-ov");
    const cdNum = root.querySelector("#tl-cd-num");
    const btnLeft = root.querySelector("#tl-btn-left");
    const btnRight = root.querySelector("#tl-btn-right");

    // Préchargement des images d'avatars de tous les coureurs
    const avatarImgs = {};
    Object.values(roster).forEach((p) => {
      const src = ctx.safeAvatar ? ctx.safeAvatar(p.avatar) : "";
      if (src) {
        const img = new Image();
        img.src = src;
        avatarImgs[p.id] = img;
      }
    });

    // État physique local des coureurs
    const runners = {};
    const totalCount = Math.max(1, Object.keys(roster).length);
    Object.values(roster).forEach((p, idx) => {
      runners[p.id] = {
        ...p,
        laneIdx: idx,
        x: 0,
        targetX: 0,
        jumpY: 0,
        targetJumpY: 0,
        vy: 0,
        speed: 0,
        stride: 0,
        lastLeg: null,
        state: "idle", // idle | run | jump | slow | fall | finished
        stumbleUntil: 0,
        fallUntil: 0,
        falls: 0,
        dPlus: 0,
        finishMs: 0,
        passedObs: new Set(),
        // Pour les bots IA (simulés par l'hôte)
        botNextTapAt: 0
      };
    });

    // Épingles d'avatars sur la barre de progression en haut
    const progPins = {};
    Object.values(roster).forEach((p) => {
      const el = document.createElement("div");
      el.className = `tl-prog-pin ${p.id === ctx.myId ? "me" : ""}`;
      el.style.borderColor = p.color || "#fff";
      const src = ctx.safeAvatar ? ctx.safeAvatar(p.avatar) : "";
      el.innerHTML = src ? `<img src="${src}" alt="" />` : ctx.esc((p.name || "?").slice(0, 2).toUpperCase());
      el.style.left = "0%";
      progTrack.appendChild(el);
      progPins[p.id] = el;
    });

    // Particules & popups flottants
    const particles = [];
    const popups = [];
    let cameraX = -3;
    let raceStarted = false;
    let lastCdLabel = null;
    let lastNetSync = 0;
    let lastBotSync = 0;
    let firstFinisherAt = 0;
    let endedTriggered = false;

    // État des 2 jambes (clavier + multi-touch)
    const keyDown = { L: false, R: false };
    const leftPointers = new Set();
    const rightPointers = new Set();
    let lastDownAt = { L: -9999, R: -9999 };
    let bothDownSince = 0;
    let jumpConsumed = false;
    let lastTapWasLeg = null;

    function isSideDown(side) {
      return side === "L"
        ? (keyDown.L || leftPointers.size > 0)
        : (keyDown.R || rightPointers.size > 0);
    }

    function addPopup(xM, yOff, text, col = "#facc15") {
      popups.push({ x: xM, yOff, text, col, life: 0.78, maxLife: 0.78 });
    }

    function spawnDust(xM, yOff, col, count = 8) {
      for (let i = 0; i < count; i++) {
        particles.push({
          x: xM,
          yOff: yOff + Math.random() * 0.25,
          vx: (Math.random() - 0.65) * 4.5,
          vy: 1.5 + Math.random() * 3.8,
          col,
          sz: 3 + Math.random() * 3,
          life: 0.32 + Math.random() * 0.25
        });
      }
    }

    function refreshPedalVisuals() {
      if (!btnLeft || !btnRight) return;
      const lDown = isSideDown("L");
      const rDown = isSideDown("R");
      btnLeft.classList.toggle("pressed", lDown);
      btnRight.classList.toggle("pressed", rDown);

      const me = runners[ctx.myId];
      const nextIsL = !me?.lastLeg || me.lastLeg === "R";
      btnLeft.classList.toggle("next-cue", raceStarted && me?.state !== "finished" && nextIsL);
      btnRight.classList.toggle("next-cue", raceStarted && me?.state !== "finished" && !nextIsL);
    }

    function flashJumpPedals() {
      if (!btnLeft || !btnRight) return;
      btnLeft.classList.add("jump-flash");
      btnRight.classList.add("jump-flash");
      setTimeout(() => {
        btnLeft.classList.remove("jump-flash");
        btnRight.classList.remove("jump-flash");
      }, 220);
    }

    function tryJump(r, nowPerf) {
      if (!mapInfo.allowJump || !raceStarted || r.finishMs > 0) return false;
      if (nowPerf < r.fallUntil) return false;
      if (r.jumpY > 0.08) return false; // déjà en l'air
      r.vy = 8.4;
      r.jumpY = 0.09;
      r.state = "jump";
      if (r.id === ctx.myId) {
        fx.jump();
        flashJumpPedals();
        addPopup(r.x, 1.35, "🦘 SAUT !", "#4ade80");
      }
      spawnDust(r.x, 0, "#e2e8f0", 8);
      return true;
    }

    function applyLegStep(r, side, nowPerf) {
      if (!raceStarted || r.finishMs > 0) return;
      if (nowPerf < r.fallUntil) return;

      if (r.lastLeg === side) {
        // Même jambe deux fois de suite -> quasi aucun boost !
        r.speed = Math.min(15.5, r.speed + 0.12);
        if (r.id === ctx.myId) {
          fx.wrongStep();
          addPopup(r.x, 1.35, "⚠️ ALTERNE !", "#f97316");
        }
        return;
      }

      r.lastLeg = side;
      r.stride += 1;
      const inAirFactor = r.jumpY > 0.05 ? 0.35 : 1.0;
      const slowFactor = nowPerf < r.stumbleUntil ? 0.45 : 1.0;
      r.speed = Math.min(15.5, r.speed + 1.45 * inAirFactor * slowFactor);

      if (r.id === ctx.myId) {
        fx.step(side === "L");
      }
      if (r.jumpY <= 0.05) {
        spawnDust(r.x - 0.25, 0, mapInfo.id === "piste" ? "#fca5a5" : "#d6b88d", 3);
      }
    }

    function handleLocalPress(side) {
      const now = performance.now();
      const me = runners[ctx.myId];
      if (!me || !amInRoster) return;

      const other = side === "L" ? "R" : "L";
      lastDownAt[side] = now;

      if (isSideDown(L_OR_R(other)) && isSideDown(side)) {
        if (!bothDownSince) bothDownSince = now;
        // Double appui simultané (< 75ms entre les 2 touches) -> SAUT !
        if (mapInfo.allowJump && !jumpConsumed && (now - lastDownAt[other] <= 75)) {
          jumpConsumed = true;
          tryJump(me, now);
          refreshPedalVisuals();
          return;
        }
      }

      if (!raceStarted) {
        if (me.id === ctx.myId) fx.wrongStep();
        refreshPedalVisuals();
        return;
      }

      applyLegStep(me, side, now);
      lastTapWasLeg = side;
      refreshPedalVisuals();
    }

    function L_OR_R(s) { return s; }

    function handleLocalRelease() {
      if (!isSideDown("L") || !isSideDown("R")) {
        bothDownSince = 0;
        jumpConsumed = false;
      }
      refreshPedalVisuals();
    }

    // Physique commune pour un coureur simulé localement (mon perso ou un Bot)
    function stepRunner(r, dt, nowPerf, sNow) {
      if (r.finishMs > 0) {
        r.speed = Math.max(0, r.speed - 14 * dt);
        r.x += r.speed * dt;
        r.state = "finished";
        return;
      }

      const prevX = r.x;
      const slope = terrainSlope(r.x, mapInfo.id);

      // Gravité du saut
      if (r.jumpY > 0 || r.vy > 0) {
        r.vy -= 24 * dt;
        r.jumpY += r.vy * dt;
        if (r.jumpY <= 0) {
          r.jumpY = 0;
          r.vy = 0;
          if (r.state === "jump") r.state = "run";
        }
      }

      // Freinage aérodynamique + pente D+
      const fallDrag = nowPerf < r.fallUntil ? 9.5 : 0;
      const slopeDrag = Math.max(0, slope) * 3.8 - Math.max(0, -slope) * 1.4;
      const drag = 1.6 + 0.135 * r.speed * r.speed + slopeDrag + fallDrag;
      r.speed = Math.max(0, r.speed - drag * dt);

      r.x += r.speed * dt;

      // Cumul D+ réel (en montée uniquement)
      if (r.x > prevX && mapInfo.id !== "piste") {
        const dH = terrainElevationPx(r.x, mapInfo.id) - terrainElevationPx(prevX, mapInfo.id);
        if (dH > 0) r.dPlus += dH * 0.18;
      }

      // État visuel
      if (nowPerf < r.fallUntil) r.state = "fall";
      else if (r.jumpY > 0.05) r.state = "jump";
      else if (nowPerf < r.stumbleUntil) r.state = "slow";
      else r.state = r.speed > 0.35 ? "run" : "idle";

      // Collisions avec les obstacles
      if (mapInfo.allowJump && obstacles.length > 0) {
        for (const ob of obstacles) {
          if (r.passedObs.has(ob.id)) continue;
          const meta = OBSTACLE_TYPES[ob.type] || OBSTACLE_TYPES.rock;
          const halfW = meta.w * 0.48;

          if (r.x >= ob.x - halfW && r.x <= ob.x + halfW) {
            if (r.jumpY < meta.h) {
              r.passedObs.add(ob.id);
              if (meta.effect === "fall") {
                r.falls = (r.falls || 0) + 1;
                r.fallUntil = nowPerf + 920;
                r.speed = Math.min(r.speed * 0.25, 2.2);
                r.state = "fall";
                spawnDust(r.x, 0.2, "#fb923c", 14);
                if (r.id === ctx.myId) {
                  fx.fall();
                  addPopup(r.x, 1.5, `💥 GAMELLE (${meta.label}) !`, "#ef4444");
                }
              } else {
                r.stumbleUntil = nowPerf + 650;
                r.speed *= 0.42;
                r.state = "slow";
                spawnDust(r.x, 0.1, meta.col, 10);
                if (r.id === ctx.myId) {
                  fx.slow();
                  addPopup(r.x, 1.4, `💦 RALENTI (${meta.label}) !`, "#facc15");
                }
              }
            }
          } else if (r.x > ob.x + halfW) {
            r.passedObs.add(ob.id);
            if (r.jumpY > 0.15) {
              r.speed = Math.min(15.5, r.speed + 0.55);
              if (r.id === ctx.myId) {
                fx.clean();
                addPopup(r.x, 1.6, "✨ CLEAN !", "#22c55e");
              }
            }
          }
        }
      }

      // Ligne d'arrivée !
      if (r.x >= distanceM) {
        r.x = distanceM;
        r.finishMs = Math.max(100, sNow - goAt);
        r.state = "finished";
        if (r.id === ctx.myId) {
          fx.finish();
          addPopup(r.x, 1.8, `🏁 ${formatChrono(r.finishMs)} !`, "#ffb703");
          syncRunnerNow(r);
        }
      }
    }

    function stepBotAI(bot, nowPerf, dt, sNow) {
      if (!raceStarted || bot.finishMs > 0) return;

      // Anticipe l'obstacle devant lui et saute selon sa stat jumpSkill
      if (mapInfo.allowJump && bot.jumpY <= 0.02 && nowPerf > bot.fallUntil) {
        const nextOb = obstacles.find((o) => o.x > bot.x && o.x - bot.x < 2.2 && !bot.passedObs.has(o.id));
        if (nextOb && !nextOb._botChecked) {
          nextOb._botChecked = true;
          if (Math.random() < (bot.jumpSkill || 0.78)) {
            tryJump(bot, nowPerf);
          }
        }
      }

      // Alterne gauche/droite à son rythme (avec petite variation humaine)
      if (nowPerf >= bot.botNextTapAt && nowPerf > bot.fallUntil) {
        const tps = (bot.tps || 8.5) * (0.85 + Math.random() * 0.3);
        bot.botNextTapAt = nowPerf + 1000 / tps;
        applyLegStep(bot, bot.lastLeg === "L" ? "R" : "L", nowPerf);
      }

      stepRunner(bot, dt, nowPerf, sNow);
    }

    function syncRunnerNow(r) {
      ctx.updateData(`runners/${r.id}`, {
        x: Math.round(r.x * 100) / 100,
        jumpY: Math.round(r.jumpY * 100) / 100,
        speed: Math.round(r.speed * 10) / 10,
        stride: r.stride,
        state: r.state,
        falls: r.falls || 0,
        finishMs: r.finishMs || 0,
        ts: serverNow()
      });
    }

    function checkHostFinish(sNow) {
      if (!ctx.isHost() || endedTriggered) return;
      const all = Object.values(runners);
      const finishedCount = all.filter((r) => r.finishMs > 0).length;

      if (finishedCount > 0 && !firstFinisherAt) firstFinisherAt = sNow;

      const allDone = finishedCount === all.length;
      const graceExpired = firstFinisherAt > 0 && (sNow - firstFinisherAt >= 12000);

      if (allDone || graceExpired) {
        endedTriggered = true;
        // Sauvegarde finale de tous les bots avant de clore
        const patch = { phase: "ended" };
        all.forEach((r) => {
          if (r.isBot) {
            patch[`runners/${r.id}`] = {
              x: Math.round(r.x * 100) / 100,
              jumpY: 0,
              speed: 0,
              stride: r.stride,
              state: r.finishMs > 0 ? "finished" : "idle",
              falls: r.falls || 0,
              finishMs: r.finishMs || 0,
              ts: sNow
            };
          }
        });
        ctx.updateData("", patch);
      }
    }

    // --- DESSIN DU DÉCOR 2D + OBSTACLES + COUREURS AVEC GROSSES TÊTES D'AVATARS ---
    function groundScreenY(xMeters, laneIdx = 0) {
      const base = mapInfo.id === "piste"
        ? (236 + (laneIdx - (totalCount - 1) / 2) * 18)
        : (252 - terrainElevationPx(xMeters, mapInfo.id));
      return base;
    }

    function drawBackground(camX, tSec) {
      // Ciel dégradé
      const grad = g.createLinearGradient(0, 0, 0, CH);
      grad.addColorStop(0, mapInfo.skyTop);
      grad.addColorStop(0.75, mapInfo.skyBot);
      grad.addColorStop(1, mapInfo.groundBot);
      g.fillStyle = grad;
      g.fillRect(0, 0, CW, CH);

      if (mapInfo.id === "piste") {
        // Tribunes du stade en parallaxe
        g.fillStyle = "#1e293b";
        g.fillRect(0, 125, CW, 76);
        g.fillStyle = "#0f172a";
        g.fillRect(0, 188, CW, 14);
        // Spectateurs colorés qui sautillent
        const crowdOff = (camX * 8) % 24;
        for (let sx = -crowdOff; sx < CW + 24; sx += 16) {
          for (let row = 0; row < 3; row++) {
            const hop = Math.sin(tSec * 7 + sx + row * 2) > 0.35 ? -3 : 0;
            g.fillStyle = ["#facc15", "#ef4444", "#38bdf8", "#22c55e", "#f472b6"][Math.abs(Math.floor(sx + row)) % 5];
            g.fillRect(Math.round(sx), 138 + row * 16 + hop, 7, 9);
          }
        }
        // Tartan rouge + lignes blanches de couloirs
        g.fillStyle = "#b91c1c";
        g.fillRect(0, 198, CW, CH - 198);
        g.fillStyle = "#dc2626";
        g.fillRect(0, 202, CW, 92);
        g.strokeStyle = "rgba(255,255,255,0.65)";
        g.lineWidth = 2;
        for (let ly = 204; ly <= 294; ly += 18) {
          g.beginPath(); g.moveTo(0, ly); g.lineTo(CW, ly); g.stroke();
        }
      } else {
        // Montagnes en parallaxe (Montagne Noire / Alpes)
        const pOff = (camX * 4) % 400;
        g.fillStyle = mapInfo.id === "cabo" ? "#312e81" : "#1e3a5f";
        g.beginPath();
        g.moveTo(0, CH);
        for (let i = -1; i <= 3; i++) {
          const bx = i * 400 - pOff;
          g.lineTo(bx + 90, mapInfo.id === "cabo" ? 72 : 112);
          g.lineTo(bx + 210, mapInfo.id === "cabo" ? 145 : 165);
          g.lineTo(bx + 310, mapInfo.id === "cabo" ? 56 : 96);
          g.lineTo(bx + 400, 155);
        }
        g.lineTo(CW, CH);
        g.fill();

        // Émetteur rouge & blanc clin d'œil Pic de Nore sur Trail Chill !
        if (mapInfo.id === "chill") {
          const towerX = 310 - pOff;
          if (towerX > -20 && towerX < CW + 20) {
            g.fillStyle = "#e2e8f0"; g.fillRect(towerX - 2, 66, 4, 30);
            g.fillStyle = "#ef4444"; g.fillRect(towerX - 2, 72, 4, 6); g.fillRect(towerX - 2, 84, 4, 6);
          }
        }

        // Sapins défilants au second plan
        const treeOff = (camX * 14) % 120;
        for (let tx = -treeOff; tx < CW + 120; tx += 120) {
          const ty = 195 + Math.sin(tx * 0.05) * 14;
          g.fillStyle = "#451a03";
          g.fillRect(tx - 3, ty, 6, 22);
          g.fillStyle = mapInfo.id === "cabo" ? "#1e293b" : "#14532d";
          g.beginPath(); g.moveTo(tx, ty - 34); g.lineTo(tx - 18, ty + 4); g.lineTo(tx + 18, ty + 4); g.fill();
        }

        // Sol vallonné 2D continu suivant terrainElevationPx
        g.beginPath();
        g.moveTo(0, CH);
        for (let sx = 0; sx <= CW; sx += 10) {
          const mx = camX + sx / PX_PER_M;
          const gy = groundScreenY(mx, 0);
          g.lineTo(sx, gy);
        }
        g.lineTo(CW, CH);
        g.closePath();
        g.fillStyle = mapInfo.groundBot;
        g.fill();

        // Bordure d'herbe / sentier caillouteux
        g.beginPath();
        for (let sx = 0; sx <= CW; sx += 10) {
          const mx = camX + sx / PX_PER_M;
          const gy = groundScreenY(mx, 0);
          if (sx === 0) g.moveTo(sx, gy);
          else g.lineTo(sx, gy);
        }
        g.strokeStyle = mapInfo.groundTop;
        g.lineWidth = 10;
        g.stroke();
      }

      // Bornes kilométriques tous les 25m + Lignes Départ & Arrivée
      for (let m = 0; m <= distanceM; m += 25) {
        const sx = (m - camX) * PX_PER_M;
        if (sx < -30 || sx > CW + 30) continue;
        const gy = groundScreenY(m, 0);

        if (m === 0 || m === distanceM) {
          // Arche Départ / Arrivée damier !
          g.fillStyle = "#f8fafc";
          g.fillRect(sx - 4, gy - 110, 8, 110);
          g.fillStyle = m === 0 ? "#22c55e" : "#ffb703";
          g.fillRect(sx - 34, gy - 122, 68, 22);
          g.fillStyle = "#090b14";
          g.font = "900 12px monospace";
          g.textAlign = "center";
          g.fillText(m === 0 ? "DÉPART" : "🏁 ARRIVÉE", sx, gy - 107);
          // Damier au sol
          for (let k = 0; k < 5; k++) {
            g.fillStyle = k % 2 === 0 ? "#ffffff" : "#0f172a";
            g.fillRect(sx - 5, gy + k * 8, 10, 8);
          }
        } else {
          // Pancarte distance
          g.fillStyle = "#f8fafc";
          g.fillRect(sx - 1, gy - 34, 2, 34);
          g.fillStyle = "rgba(15, 23, 42, 0.85)";
          g.fillRect(sx - 18, gy - 48, 36, 16);
          g.fillStyle = "#facc15";
          g.font = "bold 10px monospace";
          g.textAlign = "center";
          g.fillText(`${m}m`, sx, gy - 37);
        }
      }
    }

    function drawObstacles(camX) {
      for (const ob of obstacles) {
        const sx = (ob.x - camX) * PX_PER_M;
        if (sx < -50 || sx > CW + 50) continue;
        const meta = OBSTACLE_TYPES[ob.type] || OBSTACLE_TYPES.rock;
        const gy = groundScreenY(ob.x, 0);
        const wPx = meta.w * PX_PER_M;
        const hPx = meta.h * PX_PER_M;

        g.save();
        if (ob.type === "mud" || ob.type === "stream") {
          g.fillStyle = ob.type === "stream" ? "#0284c7" : "#78350f";
          g.beginPath();
          g.ellipse(sx, gy + 2, wPx * 0.55, 10, 0, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = ob.type === "stream" ? "#7dd3fc" : "#a16207";
          g.lineWidth = 2;
          g.stroke();
        } else if (ob.type === "rock") {
          g.fillStyle = "#64748b";
          g.beginPath();
          g.moveTo(sx - wPx / 2, gy + 3);
          g.lineTo(sx - wPx * 0.25, gy - hPx);
          g.lineTo(sx + wPx * 0.22, gy - hPx * 0.9);
          g.lineTo(sx + wPx / 2, gy + 3);
          g.closePath();
          g.fill();
          g.strokeStyle = "#cbd5e1"; g.lineWidth = 2; g.stroke();
        } else if (ob.type === "log") {
          g.fillStyle = "#78350f";
          g.fillRect(sx - wPx / 2, gy - hPx * 0.78, wPx, hPx * 0.8);
          g.fillStyle = "#d97706";
          g.beginPath(); g.arc(sx + wPx / 2 - 4, gy - hPx * 0.38, hPx * 0.36, 0, Math.PI * 2); g.fill();
        } else {
          // Racines / Marmotte
          g.fillStyle = meta.col;
          g.beginPath();
          g.arc(sx, gy - hPx * 0.45, wPx * 0.42, Math.PI, 0);
          g.fill();
        }

        // Badge icône + alerte saut si obstacle dangereux
        g.font = "16px sans-serif";
        g.textAlign = "center";
        g.fillText(meta.icon, sx, gy - hPx - 8);
        if (meta.effect === "fall") {
          g.fillStyle = "#ef4444";
          g.font = "900 9px monospace";
          g.fillText("SAUTE!", sx, gy - hPx - 24);
        }
        g.restore();
      }
    }

    function drawRunner(r, camX, tSec) {
      const sx = (r.x - camX) * PX_PER_M;
      if (sx < -70 || sx > CW + 70) return;

      const depthOffset = mapInfo.id === "piste" ? 0 : ((r.laneIdx % 3) - 1) * 5;
      const baseY = groundScreenY(r.x, r.laneIdx) + depthOffset;
      const footY = baseY - r.jumpY * PX_PER_M;
      const isFalling = r.state === "fall";
      const isSlow = r.state === "slow";
      const isMe = r.id === ctx.myId;

      // Ombre au sol
      g.fillStyle = "rgba(0,0,0,0.35)";
      const shadowScale = Math.max(0.4, 1 - r.jumpY * 0.35);
      g.beginPath();
      g.ellipse(sx, baseY + 2, 16 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
      g.fill();

      g.save();
      g.translate(sx, footY);

      if (isFalling) {
        // Rétamé la tête dans la boue !
        g.translate(0, -8);
        g.rotate(Math.PI * 0.46);
      } else {
        const lean = Math.min(0.26, r.speed * 0.02);
        const bounce = r.state === "run" ? Math.abs(Math.sin(r.stride * 1.45)) * 4 : 0;
        g.translate(0, -bounce);
        g.rotate(lean);
      }

      const swing = r.state === "jump"
        ? 0.9
        : (r.state === "run" || r.state === "slow" ? Math.sin(r.stride * 1.45) * 0.95 : 0.15);

      const drawLeg = (angle, isBack) => {
        g.save();
        g.translate(0, -24);
        g.rotate(angle);
        g.strokeStyle = isBack ? "#1e293b" : "#0f172a";
        g.lineWidth = 6;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, 20);
        g.stroke();
        // Chaussure de trail flash
        g.fillStyle = isBack ? "#cbd5e1" : "#facc15";
        g.fillRect(-3, 18, 12, 5);
        g.restore();
      };

      // Jambe arrière
      drawLeg(-swing, true);

      // Torse + petit sac d'hydratation sur les maps Trail
      if (mapInfo.id !== "piste") {
        g.fillStyle = "#1e293b";
        g.fillRect(-13, -46, 8, 18);
      }
      g.fillStyle = r.color || "#00d4ff";
      g.beginPath();
      g.roundRect(-8, -48, 16, 26, 6);
      g.fill();
      g.strokeStyle = "#ffffff";
      g.lineWidth = 1.5;
      g.stroke();

      // Jambe avant
      drawLeg(swing, false);

      // Bras animé
      g.save();
      g.translate(0, -42);
      g.rotate(-swing * 0.85);
      g.strokeStyle = "#f5c29b";
      g.lineWidth = 5;
      g.lineCap = "round";
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 15); g.stroke();
      g.restore();

      // GROSSE TÊTE D'AVATAR CIRCULAIRE !
      const headR = 20;
      const headY = -64;
      g.save();
      g.beginPath();
      g.arc(0, headY, headR, 0, Math.PI * 2);
      g.closePath();
      g.clip();

      const img = avatarImgs[r.id];
      if (img && img.complete && img.naturalWidth > 0) {
        g.drawImage(img, -headR, headY - headR, headR * 2, headR * 2);
      } else {
        g.fillStyle = r.color || "#38bdf8";
        g.fillRect(-headR, headY - headR, headR * 2, headR * 2);
        g.fillStyle = "#ffffff";
        g.font = "900 14px sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText((r.name || "?").slice(0, 2).toUpperCase(), 0, headY + 1);
      }
      g.restore();

      // Bordure colorée autour de l'avatar
      g.beginPath();
      g.arc(0, headY, headR, 0, Math.PI * 2);
      g.strokeStyle = isMe ? "#ffffff" : (r.color || "#00d4ff");
      g.lineWidth = isMe ? 3 : 2;
      g.stroke();

      g.restore();

      // Étoiles qui tournent au-dessus de la tête si gamelle !
      if (isFalling) {
        for (let k = 0; k < 3; k++) {
          const ang = tSec * 8 + k * 2.1;
          g.fillStyle = "#facc15";
          g.font = "13px sans-serif";
          g.textAlign = "center";
          g.fillText("⭐", sx + Math.cos(ang) * 20, footY - 38 + Math.sin(ang) * 5);
        }
      }

      // Étiquette pseudo
      g.font = "900 11px 'Segoe UI', sans-serif";
      g.textAlign = "center";
      const label = isMe ? `▼ ${r.name}` : r.name;
      const yLbl = isFalling ? footY - 52 : footY - 92;
      g.fillStyle = "rgba(8, 12, 24, 0.78)";
      const tw = g.measureText(label).width + 10;
      g.fillRect(sx - tw / 2, yLbl - 11, tw, 15);
      g.fillStyle = isSlow ? "#facc15" : (isMe ? "#ffffff" : (r.color || "#cbd5e1"));
      g.fillText(label, sx, yLbl);
    }

    // --- ÉVÉNEMENTS CLAVIER & MULTI-TOUCH ---
    const onKeyDown = (e) => {
      if (["ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (e.code === "KeyA" || e.code === "ArrowLeft") {
        keyDown.L = true;
        handleLocalPress("L");
      } else if (e.code === "KeyD" || e.code === "ArrowRight") {
        keyDown.R = true;
        handleLocalPress("R");
      }
    };
    const onKeyUp = (e) => {
      if (e.code === "KeyA" || e.code === "ArrowLeft") {
        keyDown.L = false;
        handleLocalRelease();
      } else if (e.code === "KeyD" || e.code === "ArrowRight") {
        keyDown.R = false;
        handleLocalRelease();
      }
    };

    function bindPedal(btn, side, ptrSet) {
      if (!btn) return;
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        try { btn.setPointerCapture(e.pointerId); } catch {}
        ptrSet.add(e.pointerId);
        handleLocalPress(side);
      });
      const release = (e) => {
        if (!ptrSet.has(e.pointerId)) return;
        ptrSet.delete(e.pointerId);
        handleLocalRelease();
      };
      btn.addEventListener("pointerup", release);
      btn.addEventListener("pointercancel", release);
    }

    bindPedal(btnLeft, "L", leftPointers);
    bindPedal(btnRight, "R", rightPointers);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    root.querySelector("#tl-fs")?.addEventListener("click", toggleFullscreen);
    root.querySelector("#tl-force-end")?.addEventListener("click", () => {
      if (ctx.isHost()) ctx.updateData("", { phase: "ended" });
    });

    // --- SYNCHRO FIREBASE DES AUTRES COUREURS ---
    function handleStateUpdate(st) {
      if (!st || !st.runners) return;
      Object.entries(st.runners).forEach(([pid, rr]) => {
        const r = runners[pid];
        if (!r || !rr) return;
        const isLocal = pid === ctx.myId || (r.isBot && ctx.isHost());
        if (!isLocal) {
          r.targetX = rr.x ?? r.x;
          r.targetJumpY = rr.jumpY ?? 0;
          r.speed = rr.speed ?? 0;
          r.stride = rr.stride ?? r.stride;
          r.state = rr.state || "idle";
          r.falls = rr.falls || 0;
          if (rr.finishMs > 0) r.finishMs = rr.finishMs;
        }
      });
    }

    // --- BOUCLE 60 FPS ---
    let rafId = null;
    let prevT = performance.now();

    function loop(now) {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.045, (now - prevT) / 1000);
      prevT = now;
      const tSec = now / 1000;
      const sNow = serverNow();

      // 1. Décompte 3, 2, 1, GO ! synchronisé sur l'horloge serveur
      const remGo = goAt - sNow;
      if (remGo > 0) {
        const sec = Math.ceil(remGo / 1000);
        const lbl = String(sec);
        if (lastCdLabel !== lbl) {
          lastCdLabel = lbl;
          cdNum.textContent = lbl;
          cdNum.style.color = sec === 1 ? "#ef4444" : "#ffb703";
          cdNum.style.animation = "none";
          void cdNum.offsetWidth;
          cdNum.style.animation = "";
          fx.cd(false);
        }
      } else if (!raceStarted) {
        raceStarted = true;
        cdNum.textContent = "GO !";
        cdNum.style.color = "#22c55e";
        fx.cd(true);
        setTimeout(() => cdOv.classList.add("hidden"), 550);
        refreshPedalVisuals();
      }

      // 2. Détection de maintien simultané (>= 85ms) pour saut ultra-fiable même si pouces décalés
      const me = runners[ctx.myId];
      if (raceStarted && amInRoster && me && mapInfo.allowJump && isSideDown("L") && isSideDown("R")) {
        if (!bothDownSince) bothDownSince = now;
        if (!jumpConsumed && now - bothDownSince >= 85) {
          jumpConsumed = true;
          tryJump(me, now);
        }
      }

      // 3. Mise à jour physique locale + bots + interpolation adversaires
      if (raceStarted) {
        if (me && amInRoster) {
          stepRunner(me, dt, now, sNow);
          if (now - lastNetSync >= 75) {
            lastNetSync = now;
            syncRunnerNow(me);
          }
        }

        if (ctx.isHost()) {
          let botUpdated = false;
          Object.values(runners).forEach((r) => {
            if (!r.isBot) return;
            stepBotAI(r, now, dt, sNow);
            if (now - lastBotSync >= 90) {
              syncRunnerNow(r);
              botUpdated = true;
            }
          });
          if (botUpdated) lastBotSync = now;
          checkHostFinish(sNow);
        }

        Object.values(runners).forEach((r) => {
          if (r.id === ctx.myId || (r.isBot && ctx.isHost())) return;
          r.x += (r.targetX - r.x) * Math.min(1, dt * 13);
          r.jumpY += (r.targetJumpY - r.jumpY) * Math.min(1, dt * 16);
        });
      }

      // Caméra suit le joueur local (ou le leader si spectateur)
      const camTarget = amInRoster && me
        ? me
        : Object.values(runners).sort((a, b) => b.x - a.x)[0];
      const desiredCamX = (camTarget ? camTarget.x : 0) - 5.2;
      cameraX += (desiredCamX - cameraX) * Math.min(1, dt * 10);

      // Particules & popups
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        p.vy -= 14 * dt;
        p.x += p.vx * dt;
        p.yOff = Math.max(0, p.yOff + p.vy * dt);
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].life -= dt;
        popups[i].yOff += 1.2 * dt;
        if (popups[i].life <= 0) popups.splice(i, 1);
      }

      // --- RENDU CANVAS ---
      drawBackground(cameraX, tSec);
      drawObstacles(cameraX);

      // Dessine les coureurs (les autres d'abord, moi au premier plan !)
      const drawOrder = Object.values(runners).sort((a, b) => {
        if (a.id === ctx.myId) return 1;
        if (b.id === ctx.myId) return -1;
        return a.laneIdx - b.laneIdx;
      });
      drawOrder.forEach((r) => drawRunner(r, cameraX, tSec));

      // Particules & textes flottants
      particles.forEach((p) => {
        const sx = (p.x - cameraX) * PX_PER_M;
        const sy = groundScreenY(p.x, 0) - p.yOff * PX_PER_M;
        g.fillStyle = p.col;
        g.fillRect(sx, sy, p.sz, p.sz);
      });
      popups.forEach((pp) => {
        const sx = (pp.x - cameraX) * PX_PER_M;
        const sy = groundScreenY(pp.x, 0) - pp.yOff * PX_PER_M - 30;
        g.save();
        g.globalAlpha = Math.max(0, Math.min(1, pp.life / (pp.maxLife * 0.6)));
        g.font = "900 13px monospace";
        g.textAlign = "center";
        g.fillStyle = "#090b14";
        g.fillText(pp.text, sx + 1, sy + 1);
        g.fillStyle = pp.col;
        g.fillText(pp.text, sx, sy);
        g.restore();
      });

      // Mise à jour HUD + barre de progression live
      if (raceStarted) {
        const refRunner = amInRoster && me ? me : camTarget;
        const elapsed = refRunner?.finishMs > 0 ? refRunner.finishMs : Math.max(0, sNow - goAt);
        chronoEl.textContent = `⏱️ ${formatChrono(elapsed)}`;
        speedEl.textContent = `${Math.round((refRunner?.speed || 0) * 3.6)} km/h`;
        distEl.textContent = `${Math.min(distanceM, Math.round(refRunner?.x || 0))} / ${distanceM}m`;
        if (dplusEl) dplusEl.textContent = `⛰️ ${Math.round(refRunner?.dPlus || 0)}m D+`;
      }
      Object.values(runners).forEach((r) => {
        const pin = progPins[r.id];
        if (pin) {
          const pct = Math.max(0, Math.min(100, (r.x / distanceM) * 100));
          pin.style.left = `${pct.toFixed(1)}%`;
        }
      });
    }

    handleStateUpdate(initialState);
    rafId = requestAnimationFrame(loop);

    engine = {
      onStateUpdate: handleStateUpdate,
      destroy() {
        cancelAnimationFrame(rafId);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
      }
    };
  }

  // =========================================================
  // RENDU DES ÉCRANS (SETUP / SAS PRÊT / PODIUM)
  // =========================================================
  function renderScreen() {
    const st = latestState || { phase: "setup" };
    const isHost = ctx.isHost();

    // 1. LOBBY DE CONFIGURATION
    if (!st.phase || st.phase === "setup") {
      destroyEngine();
      const nbHumans = Object.keys(ctx.getPlayers()).length;
      const nbBots = effectiveBotCount();
      const hof = Object.values(allRecords || {}).filter((r) => r && r.finishMs > 0).sort((a, b) => a.finishMs - b.finishMs);

      root.innerHTML = `
        <div class="card tl-card">
          <div class="tl-hud-row">
            <strong style="color:#38bdf8;font-size:1.08rem;">🏃‍♂️ COURSE DE TRAIL — 2 JAMBES, 0 PITIÉ</strong>
            <button type="button" id="tl-setup-fs" class="btn-ghost btn-mini">⛶ Plein écran</button>
          </div>

          ${isHost ? `
            <h3 style="color:#ffb703;margin:0;">1. Choisis le parcours (${nbHumans} joueur${nbHumans > 1 ? "s" : ""})</h3>
            <div class="tl-map-grid">
              ${Object.values(MAPS).map((m) => `
                <button type="button" class="tl-map-btn ${cfgMap === m.id ? "active" : ""}" style="--mc:${m.accent};" data-map="${m.id}">
                  <strong>${m.icon} ${m.name}</strong>
                  <small>${m.sub}</small>
                </button>
              `).join("")}
            </div>

            <div class="tl-opt-grid">
              <div class="tl-opt-card">
                <strong style="font-size:0.84rem;color:#ffb703;">📏 Distance de la course</strong>
                <div class="tl-row">
                  ${DISTANCES.map((d) => `
                    <button type="button" class="tl-chip ${cfgDist === d.m ? "active" : ""}" data-dist="${d.m}">${d.label}</button>
                  `).join("")}
                </div>
              </div>

              <div class="tl-opt-card">
                <strong style="font-size:0.84rem;color:#ffb703;">🤖 Coureurs Bots (pour tester solo ou compléter)</strong>
                <div class="tl-row">
                  ${[0, 1, 2, 3].map((b) => `
                    <button type="button" class="tl-chip ${nbBots === b ? "active" : ""}" data-bots="${b}">${b === 0 ? "0 bot" : `+${b} bot${b > 1 ? "s" : ""}`}</button>
                  `).join("")}
                </div>
              </div>
            </div>

            <button type="button" id="tl-to-ready" class="btn-primary" style="background:linear-gradient(135deg,#0ea5e9,#22c55e);">
              🏁 ALLER SUR LA LIGNE DE DÉPART (${MAPS[cfgMap].icon} ${MAPS[cfgMap].name.toUpperCase()} • ${cfgDist}m)
            </button>
          ` : `
            <div style="text-align:center;padding:22px 10px;">
              <div style="font-size:2.5rem;margin-bottom:6px;">🏃‍♂️</div>
              <h3>En attente de l'hôte (👑)...</h3>
              <p class="subtitle">L'hôte choisit la map (Piste d'athlé, Trail Chill ou Trail Cabossé) et la distance.</p>
            </div>
          `}

          <div class="tl-hof">
            <strong style="color:#38bdf8;font-size:0.9rem;">🏆 Meilleurs Chronos All-Time</strong>
            ${hof.length > 0 ? hof.slice(0, 8).map((r, i) => `
              <div class="tl-hof-row">
                <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`))} <strong style="color:${r.color || "#fff"};">${ctx.esc(r.name)}</strong> <small style="color:#94a3b8;">• ${ctx.esc(r.mapLabel || "")}</small></span>
                <strong style="color:#ffb703;">${ctx.esc(r.scoreLabel || formatChrono(r.finishMs))}</strong>
              </div>
            `).join("") : `<div style="font-size:0.8rem;color:#94a3b8;">Aucun chrono encore enregistré — chauffe tes pouces !</div>`}
          </div>
        </div>
      `;

      root.querySelector("#tl-setup-fs")?.addEventListener("click", toggleFullscreen);
      if (isHost) {
        root.querySelectorAll("[data-map]").forEach((b) => b.addEventListener("click", () => { cfgMap = b.dataset.map; renderScreen(); }));
        root.querySelectorAll("[data-dist]").forEach((b) => b.addEventListener("click", () => { cfgDist = Number(b.dataset.dist); renderScreen(); }));
        root.querySelectorAll("[data-bots]").forEach((b) => b.addEventListener("click", () => { cfgBots = Number(b.dataset.bots); renderScreen(); }));
        root.querySelector("#tl-to-ready")?.addEventListener("click", goToReadyGate);
      }
      return;
    }

    // 2. SAS DE DÉPART (INSTRUCTIONS TOUCHES + CHACUN CLIQUE "PRÊT")
    if (st.phase === "ready") {
      destroyEngine();
      const mapInfo = MAPS[st.mapId] || MAPS.chill;
      const rosterList = Object.values(st.roster || {});
      const readyMap = st.ready || {};
      const amInRoster = Boolean(st.roster?.[ctx.myId]);
      const amReady = Boolean(readyMap[ctx.myId]);

      // Dès que tous les humains connectés du roster sont prêts, l'hôte lance le 3-2-1 GO !
      const connected = ctx.getPlayers();
      const activeHumans = rosterList.filter((p) => !p.isBot && connected[p.id]);
      const allReady = activeHumans.length > 0 && activeHumans.every((p) => Boolean(readyMap[p.id]));
      if (isHost && allReady) {
        launchCountdownOnHost();
        return;
      }

      root.innerHTML = `
        <div class="card tl-ready-box">
          <div class="badge" style="margin:0;">${mapInfo.icon} ${mapInfo.name.toUpperCase()} • ${st.distanceM || 200}m</div>
          <h2 style="margin:0;color:#ffb703;">🏁 Sur la ligne de départ !</h2>
          <p class="subtitle" style="margin:0;">Le décompte <strong>3, 2, 1, GO !</strong> démarre dès que tout le monde a cliqué sur <strong>PRÊT</strong>.</p>

          <div class="tl-controls-banner">
            <div class="tl-ctrl-card" style="--cc:#00d4ff;">
              <strong>💻 Sur PC (Clavier)</strong>
              <span>Martèle en alternance <span class="tl-kbd">Q</span> / <span class="tl-kbd">←</span> (Jambe Gauche) et <span class="tl-kbd">D</span> / <span class="tl-kbd">→</span> (Jambe Droite).</span>
            </div>
            <div class="tl-ctrl-card" style="--cc:#fb5607;">
              <strong>📱 Sur Téléphone</strong>
              <span>Tapote en alternance les 2 gros boutons <strong>GAUCHE</strong> et <strong>DROITE</strong> en bas de l'écran.</span>
            </div>
            <div class="tl-ctrl-card" style="--cc:${mapInfo.allowJump ? "#22c55e" : "#ef4444"};">
              <strong>${mapInfo.allowJump ? "🦘 Sauter les obstacles" : "🔥 Zéro obstacle !"}</strong>
              <span>${mapInfo.allowJump
                ? `Appuie sur <strong>LES 2 TOUCHES EN MÊME TEMPS</strong> pour sauter ! Sinon ralenti ou gamelle.`
                : `Piste d'athlé plate sans sauts : concentre-toi à 100 % sur la cadence alternée !`}</span>
            </div>
          </div>

          <div class="tl-ready-list">
            ${rosterList.map((p) => {
              const ok = Boolean(readyMap[p.id]);
              return `
                <span class="tl-ready-chip ${ok ? "ok" : ""}">
                  ${avatarMiniHTML(p, 24)}
                  <span>${ctx.esc(p.name)}</span>
                  <span>${ok ? "✅ PRÊT" : "⏳"}</span>
                </span>
              `;
            }).join("")}
          </div>

          <div class="tl-row" style="justify-content:center;">
            ${amInRoster ? `
              <button type="button" id="tl-btn-ready" class="btn-primary" style="min-width:240px;background:${amReady ? "linear-gradient(135deg,#16a34a,#22c55e)" : "linear-gradient(135deg,#ffb703,#fb5607)"};">
                ${amReady ? "✅ TU ES PRÊT ! (En attente...)" : "⚡ JE SUIS PRÊT !"}
              </button>
            ` : `<span class="hint">Mode spectateur</span>`}
            ${isHost ? `<button type="button" id="tl-force-go" class="btn-ghost">⚡ Forcer le 3-2-1</button>` : ""}
            ${isHost ? `<button type="button" id="tl-back-cfg" class="btn-ghost">← Changer map</button>` : ""}
          </div>
        </div>
      `;

      root.querySelector("#tl-btn-ready")?.addEventListener("click", () => {
        fx.clean();
        ctx.setData(`ready/${ctx.myId}`, !amReady);
      });
      root.querySelector("#tl-force-go")?.addEventListener("click", launchCountdownOnHost);
      root.querySelector("#tl-back-cfg")?.addEventListener("click", () => ctx.setData("", { phase: "setup" }));
      return;
    }

    // 3. COURSE EN DIRECT (MOTEUR 2D)
    if (st.phase === "racing") {
      if (!engine || currentMatchId !== st.matchId) {
        currentMatchId = st.matchId;
        startRaceEngine(st);
      } else {
        engine.onStateUpdate(st);
      }
      return;
    }

    // 4. PODIUM FINAL
    if (st.phase === "ended") {
      destroyEngine();
      publishTrailScores(st);

      const mapInfo = MAPS[st.mapId] || MAPS.chill;
      const roster = st.roster || {};
      const runners = st.runners || {};

      const ranked = Object.values(roster).map((p) => {
        const r = runners[p.id] || {};
        return { ...p, x: r.x || 0, finishMs: r.finishMs || 0, falls: r.falls || 0 };
      }).sort((a, b) => {
        if (a.finishMs > 0 && b.finishMs > 0) return a.finishMs - b.finishMs;
        if (a.finishMs > 0) return -1;
        if (b.finishMs > 0) return 1;
        return b.x - a.x;
      });

      root.innerHTML = `
        <div class="card tl-card" style="text-align:center;">
          <div class="badge" style="margin:0 auto;">${mapInfo.icon} ${mapInfo.name.toUpperCase()} • ${st.distanceM || 200}m</div>
          <h2 style="margin:0;color:#ffb703;font-size:1.75rem;">🏁 Podium de la Course !</h2>

          <div style="display:flex;flex-direction:column;gap:8px;text-align:left;">
            ${ranked.map((r, i) => {
              const medal = i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`));
              const avgKmh = r.finishMs > 0 ? Math.round(((st.distanceM || 200) / (r.finishMs / 1000)) * 3.6) : 0;
              return `
                <div class="tl-res-row ${i === 0 ? "top1" : ""}">
                  <div class="tl-row">
                    <span style="font-size:1.15rem;font-weight:900;">${medal}</span>
                    ${avatarMiniHTML(r, 34)}
                    <div>
                      <div style="font-weight:900;color:${r.color};">${ctx.esc(r.name)}</div>
                      <small style="color:#94a3b8;">
                        ${r.finishMs > 0 ? `Moy. ${avgKmh} km/h` : `${Math.round(r.x)}m parcourus`}
                        ${mapInfo.allowJump ? ` • 💥 ${r.falls} gamelle${r.falls > 1 ? "s" : ""}` : ""}
                      </small>
                    </div>
                  </div>
                  <strong style="font-size:1.15rem;color:${i === 0 ? "#ffb703" : "#00d4ff"};font-family:ui-monospace,monospace;">
                    ${r.finishMs > 0 ? formatChrono(r.finishMs) : "DNF"}
                  </strong>
                </div>
              `;
            }).join("")}
          </div>

          ${isHost ? `
            <div class="tl-row" style="justify-content:center;margin-top:6px;">
              <button type="button" id="tl-replay" class="btn-primary">🔄 REVANCHE (LIGNE DE DÉPART)</button>
              <button type="button" id="tl-setup" class="btn-ghost">⚙️ Changer de map / distance</button>
            </div>
          ` : `<p class="hint">En attente de l'hôte (👑) pour relancer...</p>`}
        </div>
      `;

      root.querySelector("#tl-replay")?.addEventListener("click", goToReadyGate);
      root.querySelector("#tl-setup")?.addEventListener("click", () => ctx.setData("", { phase: "setup" }));
    }
  }

  // --- ÉCOUTES FIREBASE ---
  if (ctx.listenRecords) {
    ctx.listenRecords("trail", (recs) => {
      allRecords = recs || {};
      if (!latestState || !latestState.phase || latestState.phase === "setup") renderScreen();
    });
  }

  const unsubPlayers = ctx.onPlayersChange?.(() => {
    if (!latestState || !latestState.phase || latestState.phase === "setup" || latestState.phase === "ready") {
      renderScreen();
    }
  });

  ctx.listenData("", (data) => {
    latestState = data;
    if (!data || !data.phase || data.phase === "setup") {
      currentMatchId = null;
      publishedMatchId = null;
    }
    renderScreen();
  });

  activeCleanup = () => {
    destroyEngine();
    if (typeof unsubPlayers === "function") unsubPlayers();
    if (document.fullscreenElement === shellEl) { try { document.exitFullscreen(); } catch {} }
  };

  renderScreen();
}

export function unmount() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
}
