// =========================================================
// LE JEU DE LA BISCOTTE V1 — RYTHME, SURCHAUFFE, TUE-L'AMOUR & DÉGUSTATION
// =========================================================

const CHAOS_PRESETS = {
  doux:     { id: "doux",     icon: "🧈", label: "Beurre Doux",       desc: "Peu d'interruptions, pur duel de poignet", eventMinMs: 7500, eventMaxMs: 11000, sabotages: 1, heatGain: 7.5 },
  standard: { id: "standard", icon: "🥐", label: "Biscotte Classique", desc: "L'équilibre parfait entre sueur et mauvaise foi", eventMinMs: 4800, eventMaxMs: 7800, sabotages: 1, heatGain: 9.2 },
  enfer:    { id: "enfer",    icon: "🔥", label: "Enfer du Poignet",  desc: "Crampes faciles, pluies de Tue-l'Amour & 2 sabotages", eventMinMs: 3200, eventMaxMs: 5500, sabotages: 2, heatGain: 11.2 }
};

const FREEZE_EVENTS = [
  { icon: "👵", title: "MAMIE TOQUE À LA PORTE !", sub: "NE BOUGE PLUS pendant 2 secondes !", durMs: 2100 },
  { icon: "🐕", title: "LE CHIEN TE FIXE EN SILENCE...", sub: "Fais le mort jusqu'à ce qu'il parte !", durMs: 2000 },
  { icon: "👀", title: "CONTACT VISUEL AVEC TON POTE !", sub: "Gêne absolue : lâche tout 2 secondes !", durMs: 1900 },
  { icon: "🚪", title: "BRUIT DE CLÉS DANS LA SERRURE !", sub: "Figé ! Ne touche plus à rien !", durMs: 2100 }
];

const POPUP_EVENTS = [
  { icon: "📞", title: "APPEL ENTRANT : MAMAN", sub: "« Allô mon chéri, tu fais quoi ? »", btn: "Raccrocher vite !", taps: 2 },
  { icon: "🧾", title: "PENSÉE INTRUSIVE : DÉCLARATION D'IMPÔTS", sub: "La concentration chute brutalement.", btn: "Chasser la pensée", taps: 2 },
  { icon: "🦟", title: "MOUSTIQUE SUR L'ÉPAULE !", sub: "Il te pique pile au mauvais moment.", btn: "Écraser (CLAP !)", taps: 3 },
  { icon: "🤡", title: "FLASHBACK GÊNANT DE 2016", sub: "Ce moment où tu as dit « Merci vous aussi » au serveur.", btn: "Oublier !", taps: 2 },
  { icon: "🧊", title: "COUP DE VENT GLACIAL", sub: "Quelqu'un a laissé la fenêtre ouverte !", btn: "Fermer la fenêtre", taps: 2 },
  { icon: "📱", title: "NOTIF : « BATTERIE À 1% »", sub: "Panique à bord, faut fermer l'alerte !", btn: "OK j'ai vu !", taps: 1 }
];

const TAUNTS = [
  { icon: "😂", text: "BON APPÉTIT !" },
  { icon: "🥐", text: "MÂCHE BIEN !" },
  { icon: "🤢", text: "AVALE TOUT !" },
  { icon: "👏", text: "UN VRAI CHEF !" },
  { icon: "🤡", text: "POIGNET EN CARTON !" }
];

const SPLAT_SHAPES = [
  "M 0,-18 C 11,-20 20,-9 17,2 C 21,11 9,21 -2,17 C -14,21 -22,9 -16,-2 C -21,-13 -9,-19 0,-18 Z",
  "M -3,-19 C 9,-22 23,-13 19,0 C 24,10 13,20 2,16 C -8,22 -22,14 -19,1 C -23,-10 -14,-17 -3,-19 Z",
  "M 2,-17 C 15,-19 21,-6 16,4 C 19,14 8,21 -4,16 C -15,19 -23,8 -17,-4 C -19,-14 -7,-20 2,-17 Z"
];

// Positions des 5 coups de dents lors de la phase de dégustation
const BITE_HOLES = [
  { cx: 76,  cy: 74,  r: 42 },
  { cx: 244, cy: 78,  r: 45 },
  { cx: 94,  cy: 150, r: 48 },
  { cx: 228, cy: 148, r: 52 },
  { cx: 160, cy: 112, r: 95 }
];

function createBiscotteAudio() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };
  const tone = (f, dur = 0.1, type = "triangle", vol = 0.16, delay = 0, slideTo = null) => {
    const a = ensure(); if (!a) return;
    const now = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, now);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g); g.connect(a.destination);
    o.start(now); o.stop(now + dur + 0.02);
  };
  const noiseBurst = (dur = 0.14, freq = 1400, vol = 0.22) => {
    const a = ensure(); if (!a) return;
    const len = Math.max(1, Math.floor(a.sampleRate * dur));
    const buf = a.createBuffer(1, len, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
    const src = a.createBufferSource();
    src.buffer = buf;
    const filt = a.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.value = freq;
    filt.Q.value = 1.2;
    const g = a.createGain();
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    src.connect(filt); filt.connect(g); g.connect(a.destination);
    src.start();
  };

  return {
    stroke: (isUp, turbo) => tone(isUp ? (turbo ? 540 : 420) : (turbo ? 410 : 310), 0.055, "triangle", 0.12, 0, isUp ? 620 : 250),
    stumble: () => tone(170, 0.09, "sawtooth", 0.1, 0, 110),
    cramp: () => { tone(240, 0.16, "sawtooth", 0.18, 0, 120); tone(150, 0.24, "sawtooth", 0.16, 0.12, 85); },
    alert: () => { tone(880, 0.08, "square", 0.12, 0); tone(660, 0.11, "square", 0.12, 0.09); },
    splat: () => {
      noiseBurst(0.18, 720, 0.24);
      tone(320, 0.18, "sine", 0.22, 0, 760);
      tone(760, 0.15, "triangle", 0.16, 0.11, 1040);
    },
    crunch: (isLast) => {
      noiseBurst(0.2, 1750, 0.28);
      noiseBurst(0.14, 950, 0.22);
      if (isLast) {
        tone(220, 0.25, "sine", 0.18, 0.18, 420);
        tone(392, 0.18, "triangle", 0.18, 0.35, 294);
        tone(294, 0.35, "sawtooth", 0.14, 0.5, 165);
      }
    },
    beep: (isGo) => tone(isGo ? 920 : 520, isGo ? 0.24 : 0.11, "sine", 0.2),
    taunt: () => tone(520 + Math.random() * 260, 0.11, "triangle", 0.13, 0, 740),
    fanfare: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, "triangle", 0.18, i * 0.08))
  };
}

function seededSplatPos(idx) {
  const presets = [
    { x: 160, y: 112, rot: 12,  scale: 1.15 },
    { x: 114, y: 94,  rot: -24, scale: 1.0 },
    { x: 208, y: 126, rot: 38,  scale: 1.05 },
    { x: 124, y: 132, rot: -15, scale: 0.96 },
    { x: 200, y: 90,  rot: 22,  scale: 1.02 },
    { x: 158, y: 84,  rot: -40, scale: 0.92 },
    { x: 162, y: 140, rot: 18,  scale: 0.95 },
    { x: 96,  y: 114, rot: 50,  scale: 0.88 }
  ];
  const base = presets[idx % presets.length];
  const jitterX = (Math.random() - 0.5) * 14;
  const jitterY = (Math.random() - 0.5) * 10;
  return {
    x: Math.round(base.x + jitterX),
    y: Math.round(base.y + jitterY),
    rot: Math.round(base.rot + (Math.random() - 0.5) * 30),
    scale: Number((base.scale + (Math.random() - 0.5) * 0.15).toFixed(2)),
    shape: idx % SPLAT_SHAPES.length
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const esc = (s) => (ctx.esc ? ctx.esc(s) : String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));
  const fx = createBiscotteAudio();

  // Config hôte
  let cfgRounds = 3;
  let cfgChaos = "standard";

  // État réseau & local
  let latestState = null;
  let allRecords = {};
  let currentMatchId = null;
  let renderedViewKey = null;
  let publishedMatchId = null;
  let lastCdShown = null;
  let lastSplatCount = 0;
  let lastTauntTs = 0;
  let lastBiteCount = 0;
  let hostResolveLock = null;

  // État local temps réel de la manche en cours
  let localRoundKey = null;
  let localProg = 0;
  let localHeat = 0;
  let expectedDir = "up"; // "up" | "down"
  let crampUntil = 0;
  let activeEvent = null; // { type: "freeze"|"popup", ... }
  let nextEventAt = 0;
  let sabotagesLeft = 1;
  let seenSabotageIds = new Set();
  let lastSyncAt = 0;
  let localFinished = false;
  let lastTickTs = performance.now();
  let feedbackMsg = "";
  let feedbackColor = "#38bdf8";
  let feedbackUntil = 0;
  let touchStartY = null;

  function avatarMarkup(avatar, color, size = 30) {
    const src = ctx.safeAvatar ? ctx.safeAvatar(avatar) : "";
    if (!src) {
      return `<span style="width:${size}px;height:${size}px;border-radius:50%;background:${color};display:inline-flex;align-items:center;justify-content:center;font-size:${Math.round(size * 0.48)}px;font-weight:900;color:#060a14;flex-shrink:0;">🥐</span>`;
    }
    return `<img src="${src}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;border:2px solid ${color};object-fit:cover;background:#090b14;flex-shrink:0;" />`;
  }

  function setLocalFeedback(msg, color = "#38bdf8", ms = 1100) {
    feedbackMsg = msg;
    feedbackColor = color;
    feedbackUntil = performance.now() + ms;
  }

  function resetLocalRound(roundKey, chaosId) {
    const preset = CHAOS_PRESETS[chaosId] || CHAOS_PRESETS.standard;
    localRoundKey = roundKey;
    localProg = 0;
    localHeat = 0;
    expectedDir = "up";
    crampUntil = 0;
    activeEvent = null;
    sabotagesLeft = preset.sabotages;
    seenSabotageIds = new Set();
    lastSyncAt = 0;
    localFinished = false;
    lastSplatCount = 0;
    lastBiteCount = 0;
    feedbackMsg = "";
    const now = performance.now();
    nextEventAt = now + preset.eventMinMs + Math.random() * (preset.eventMaxMs - preset.eventMinMs);
  }

  function spawnRandomEvent(sourceName = "") {
    if (localFinished || activeEvent) return;
    fx.alert();
    const isFreeze = Math.random() < 0.42;
    if (isFreeze) {
      const tpl = FREEZE_EVENTS[Math.floor(Math.random() * FREEZE_EVENTS.length)];
      activeEvent = {
        type: "freeze",
        icon: tpl.icon,
        title: tpl.title,
        sub: sourceName ? `😈 Envoyé par ${sourceName} — ${tpl.sub}` : tpl.sub,
        endsAt: performance.now() + tpl.durMs
      };
    } else {
      const tpl = POPUP_EVENTS[Math.floor(Math.random() * POPUP_EVENTS.length)];
      activeEvent = {
        type: "popup",
        icon: tpl.icon,
        title: tpl.title,
        sub: sourceName ? `😈 Sabotage de ${sourceName} ! ${tpl.sub}` : tpl.sub,
        btn: tpl.btn,
        tapsLeft: tpl.taps
      };
    }
    renderEventOverlay();
    syncProgressToFirebase(true);
  }

  function getLocalStatusTag() {
    if (localFinished) return "safe";
    if (activeEvent) return activeEvent.type === "freeze" ? "freeze" : "popup";
    if (performance.now() < crampUntil) return "cramp";
    if (localHeat >= 55 && localHeat <= 88) return "turbo";
    return "run";
  }

  function syncProgressToFirebase(force = false) {
    if (!latestState || latestState.phase !== "playing") return;
    if (!latestState.roster?.[ctx.myId]) return;
    const nowPerf = performance.now();
    if (!force && nowPerf - lastSyncAt < 210) return;
    lastSyncAt = nowPerf;

    const rIdx = latestState.roundIndex || 0;
    const payload = {
      prog: Math.min(100, Math.round(localProg)),
      status: getLocalStatusTag(),
      ts: serverNow()
    };

    if (localFinished) {
      const existing = latestState.rounds?.[rIdx]?.prog?.[ctx.myId];
      if (!existing?.finishedAt) {
        const currentFinishedCount = Object.values(latestState.rounds?.[rIdx]?.prog || {}).filter((p) => p?.finishedAt).length;
        payload.finishedAt = serverNow();
        payload.splat = seededSplatPos(currentFinishedCount);
      } else {
        payload.finishedAt = existing.finishedAt;
        payload.splat = existing.splat;
      }
    }

    ctx.setData(`rounds/${rIdx}/prog/${ctx.myId}`, payload);
  }

  function handleStroke(dir) {
    if (!latestState || latestState.phase !== "playing") return;
    if (!latestState.roster?.[ctx.myId] || localFinished) return;

    const now = performance.now();

    // Si un événement Freeze est actif -> PIÉGÉ !
    if (activeEvent?.type === "freeze") {
      fx.cramp();
      localProg = Math.max(0, localProg - 14);
      localHeat = Math.max(0, localHeat - 25);
      activeEvent = null;
      renderEventOverlay();
      setLocalFeedback("💥 GRILLÉ ! -14% de progression !", "#ef4444", 1500);
      shakePlayArea();
      syncProgressToFirebase(true);
      return;
    }

    // Si popup bloquant actif -> impossible de pomper
    if (activeEvent?.type === "popup") {
      fx.stumble();
      return;
    }

    // Si crampe active -> bloqué
    if (now < crampUntil) {
      fx.stumble();
      return;
    }

    const preset = CHAOS_PRESETS[latestState.chaos] || CHAOS_PRESETS.standard;

    if (dir !== expectedDir) {
      fx.stumble();
      localHeat = Math.min(100, localHeat + 5);
      setLocalFeedback("↕️ Alterne HAUT et BAS !", "#facc15", 650);
      return;
    }

    expectedDir = dir === "up" ? "down" : "up";
    const inTurbo = localHeat >= 55 && localHeat <= 88;
    const gain = inTurbo ? 3.55 : 2.35;

    localProg = Math.min(100, localProg + gain);
    localHeat = Math.min(100, localHeat + preset.heatGain);
    fx.stroke(dir === "up", inTurbo);

    // Effet visuel de secousse sur le pad
    const biscCard = root.querySelector(".bisc-arena-plate");
    if (biscCard) {
      biscCard.style.transform = dir === "up" ? "translateY(-3px) scale(1.015)" : "translateY(3px) scale(0.99)";
    }

    if (inTurbo && localProg < 100) {
      setLocalFeedback("🔥 ZONE TURBO ! (×1.5)", "#fb923c", 450);
    }

    // Surchauffe = CRAMPE !
    if (localHeat >= 100 && localProg < 100) {
      crampUntil = now + 2200;
      localProg = Math.max(0, localProg - 4);
      fx.cramp();
      setLocalFeedback("⚡ CRAMPE DU POIGNET ! Repos forcé 2.2s !", "#ef4444", 2100);
      shakePlayArea();
      syncProgressToFirebase(true);
      return;
    }

    // Victoire / Sauvé !
    if (localProg >= 100) {
      localProg = 100;
      localFinished = true;
      activeEvent = null;
      renderEventOverlay();
      fx.splat();
      setLocalFeedback("💦 SAUVÉ ! Tu ne mangeras pas la biscotte !", "#22c55e", 2800);
      syncProgressToFirebase(true);
      return;
    }

    syncProgressToFirebase(false);
  }

  function handleSendSabotage() {
    if (!latestState || latestState.phase !== "playing" || sabotagesLeft <= 0) return;
    if (!latestState.roster?.[ctx.myId]) return;

    const rIdx = latestState.roundIndex || 0;
    const progMap = latestState.rounds?.[rIdx]?.prog || {};
    const candidates = Object.values(latestState.roster || {})
      .filter((p) => p.id !== ctx.myId && !progMap[p.id]?.finishedAt)
      .sort((a, b) => (progMap[b.id]?.prog || 0) - (progMap[a.id]?.prog || 0));

    if (candidates.length === 0) {
      setLocalFeedback("Plus personne à saboter !", "#94a3b8", 900);
      return;
    }

    const target = candidates[0]; // Vise le leader encore en course !
    sabotagesLeft -= 1;
    const me = latestState.roster[ctx.myId];
    const sabId = `${ctx.myId}_${Date.now()}`;
    fx.taunt();
    setLocalFeedback(`😈 Tue-l'Amour envoyé sur ${target.name} !`, "#c084fc", 1500);

    ctx.setData(`rounds/${rIdx}/sabotages/${sabId}`, {
      fromId: ctx.myId,
      fromName: me?.name || "Un traitre",
      targetId: target.id,
      ts: serverNow()
    });
    updateDynamicPlayUI();
  }

  function shakePlayArea() {
    const el = root.querySelector("#bisc-play-card");
    if (!el) return;
    el.classList.remove("bisc-shake");
    void el.offsetWidth;
    el.classList.add("bisc-shake");
  }

  // --- ACTIONS HÔTE ---
  async function startGame() {
    if (!ctx.isHost()) return;
    const players = Object.values(ctx.getPlayers());
    if (players.length < 1) return;

    const roster = {};
    const stats = {};
    players.forEach((p) => {
      roster[p.id] = { id: p.id, name: p.name, color: p.color, avatar: p.avatar || "" };
      stats[p.id] = { eaten: 0, wins: 0, totalTimeMs: 0, finishes: 0 };
    });

    const now = serverNow();
    hostResolveLock = null;
    lastCdShown = null;
    publishedMatchId = null;

    await ctx.setData("", {
      matchId: now,
      phase: "countdown",
      totalRounds: cfgRounds,
      roundIndex: 0,
      chaos: cfgChaos,
      roster,
      stats,
      cdEndsAt: now + 3050,
      roundStartedAt: 0,
      rounds: null
    });
  }

  async function hostStartPlayingRound() {
    if (!ctx.isHost() || !latestState || latestState.phase !== "countdown") return;
    const now = serverNow();
    await ctx.updateData("", {
      phase: "playing",
      roundStartedAt: now,
      cdEndsAt: 0
    });
  }

  async function hostCheckRoundEnd(state) {
    if (!ctx.isHost() || !state || state.phase !== "playing") return;
    const rIdx = state.roundIndex || 0;
    const lockKey = `${state.matchId}_${rIdx}`;
    if (hostResolveLock === lockKey) return;

    const rosterList = Object.values(state.roster || {});
    const connected = ctx.getPlayers();
    const activePlayers = rosterList.filter((p) => connected[p.id]);
    const pool = activePlayers.length > 0 ? activePlayers : rosterList;
    const progMap = state.rounds?.[rIdx]?.prog || {};

    const finished = pool
      .filter((p) => Boolean(progMap[p.id]?.finishedAt))
      .sort((a, b) => (progMap[a.id].finishedAt || 0) - (progMap[b.id].finishedAt || 0));

    // Solo : fini dès que le joueur unique arrive à 100%
    if (pool.length === 1) {
      if (finished.length < 1) return;
      hostResolveLock = lockKey;
      const p = finished[0];
      const elapsed = Math.max(500, (progMap[p.id].finishedAt || serverNow()) - (state.roundStartedAt || serverNow()));
      const nextStats = structuredClone(state.stats || {});
      const cur = nextStats[p.id] || { eaten: 0, wins: 0, totalTimeMs: 0, finishes: 0 };
      cur.wins += 1;
      cur.finishes += 1;
      cur.totalTimeMs += elapsed;
      nextStats[p.id] = cur;

      await ctx.updateData("", {
        phase: "round_end",
        stats: nextStats,
        [`rounds/${rIdx}/summary`]: {
          solo: true,
          order: [{ id: p.id, name: p.name, color: p.color, timeMs: elapsed }],
          loserId: "",
          winnerId: p.id
        }
      });
      return;
    }

    // Multijoueur : dès que N-1 joueurs ont fini, le dernier mange !
    if (finished.length < pool.length - 1) return;
    hostResolveLock = lockKey;

    const finishedIds = new Set(finished.map((p) => p.id));
    let loser = pool.find((p) => !finishedIds.has(p.id));
    let safeFinishers = [...finished];

    // Cas rarissime où tout le monde finit au même tick : le dernier timestamp perd
    if (!loser) {
      loser = safeFinishers.pop();
    }

    const winner = safeFinishers[0];
    const startTs = state.roundStartedAt || serverNow();
    const nextStats = structuredClone(state.stats || {});

    safeFinishers.forEach((p, idx) => {
      const cur = nextStats[p.id] || { eaten: 0, wins: 0, totalTimeMs: 0, finishes: 0 };
      const elapsed = Math.max(500, (progMap[p.id]?.finishedAt || serverNow()) - startTs);
      if (idx === 0) cur.wins += 1;
      cur.finishes += 1;
      cur.totalTimeMs += elapsed;
      nextStats[p.id] = cur;
    });

    if (loser) {
      const cur = nextStats[loser.id] || { eaten: 0, wins: 0, totalTimeMs: 0, finishes: 0 };
      cur.eaten += 1;
      nextStats[loser.id] = cur;
    }

    const order = safeFinishers.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      timeMs: Math.max(500, (progMap[p.id]?.finishedAt || serverNow()) - startTs)
    }));

    await ctx.updateData("", {
      phase: "shame",
      stats: nextStats,
      [`rounds/${rIdx}/bites`]: 0,
      [`rounds/${rIdx}/summary`]: {
        solo: false,
        order,
        loserId: loser?.id || "",
        loserName: loser?.name || "",
        winnerId: winner?.id || ""
      }
    });
  }

  async function hostFinishShamePhase() {
    if (!ctx.isHost() || !latestState || latestState.phase !== "shame") return;
    await ctx.updateData("", { phase: "round_end" });
  }

  async function hostNextRoundOrEnd() {
    if (!ctx.isHost() || !latestState || latestState.phase !== "round_end") return;
    const nextIdx = (latestState.roundIndex || 0) + 1;
    if (nextIdx >= (latestState.totalRounds || 1)) {
      await ctx.updateData("", { phase: "ended" });
      publishFinalScores(latestState);
      return;
    }
    hostResolveLock = null;
    lastCdShown = null;
    await ctx.updateData("", {
      phase: "countdown",
      roundIndex: nextIdx,
      cdEndsAt: serverNow() + 3050,
      roundStartedAt: 0
    });
  }

  function publishFinalScores(st) {
    if (!ctx.isHost() || !st?.matchId || publishedMatchId === st.matchId) return;
    publishedMatchId = st.matchId;

    const rosterList = Object.values(st.roster || {});
    const stats = st.stats || {};
    const ranked = rosterList.map((p) => {
      const s = stats[p.id] || { eaten: 0, wins: 0, totalTimeMs: 0, finishes: 0 };
      const avgMs = s.finishes > 0 ? Math.round(s.totalTimeMs / s.finishes) : 99999;
      // Score : favorise 0 biscotte mangée + vitesse + victoires
      const pts = Math.max(0, 1000 - s.eaten * 350 + s.wins * 180 + Math.max(0, 150 - Math.round(avgMs / 250)));
      return { ...p, ...s, avgMs, pts };
    }).sort((a, b) => (a.eaten - b.eaten) || (b.wins - a.wins) || (a.avgMs - b.avgMs));

    if (ranked.length === 0) return;

    if (ctx.saveRecord) {
      ranked.forEach((r) => {
        if (r.finishes <= 0) return;
        const cleanKey = r.name.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 24) || r.id;
        const prev = allRecords[cleanKey];
        if (!prev || r.avgMs < (prev.bestAvgMs || 999999)) {
          ctx.saveRecord("biscotte", cleanKey, {
            name: r.name,
            color: r.color,
            bestAvgMs: r.avgMs,
            eatenTotal: (prev?.eatenTotal || 0) + r.eaten,
            scoreLabel: `${(r.avgMs / 1000).toFixed(2)}s / biscotte`,
            sortValue: Math.max(1, 60000 - r.avgMs),
            ts: Date.now()
          });
        }
      });
    }

    const winner = ranked[0];
    const bigLoser = ranked[ranked.length - 1];
    ctx.publishScore?.(st.matchId, ranked.map((r, i) => ({
      name: r.name,
      color: r.color,
      pts: r.pts,
      best: r.pts,
      wins: i === 0 ? 1 : 0,
      games: 1
    })), {
      title: `🥐 ${winner.name} épargné !`,
      scoreLabel: `${winner.eaten} biscotte${winner.eaten > 1 ? "s" : ""} mangée${winner.eaten > 1 ? "s" : ""}`,
      detail: ranked.length > 1 ? `🍽️ Grand Dégustateur : ${bigLoser.name} (${bigLoser.eaten})` : `Chrono : ${(winner.avgMs / 1000).toFixed(2)}s`,
      sortValue: winner.pts
    });
  }

  // --- SVG BISCOTTE + NAPPAGES + MORSURES ---
  function buildBiscotteSVG(splats = [], bites = 0) {
    const dots = [];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        dots.push(`<circle cx="${86 + col * 25}" cy="${74 + row * 25}" r="2.7" fill="#a86424" opacity="0.65"></circle>`);
      }
    }

    const biteCircles = BITE_HOLES.slice(0, Math.max(0, Math.min(5, bites)))
      .map((b) => `<circle cx="${b.cx}" cy="${b.cy}" r="${b.r}" fill="black"></circle>`)
      .join("");

    const splatMarkup = splats.map((sp) => {
      const d = SPLAT_SHAPES[sp.shape % SPLAT_SHAPES.length];
      return `
        <g transform="translate(${sp.x}, ${sp.y}) rotate(${sp.rot}) scale(${sp.scale})">
          <path d="${d}" fill="#fffdf7" stroke="rgba(203, 213, 225, 0.75)" stroke-width="1.4" opacity="0.95"></path>
          <ellipse cx="-5" cy="-6" rx="5" ry="2.5" fill="#ffffff" opacity="0.9" transform="rotate(-20)"></ellipse>
          <circle cx="0" cy="2" r="3.5" fill="${sp.color}" opacity="0.85"></circle>
        </g>
      `;
    }).join("");

    return `
      <svg class="bisc-svg" viewBox="0 0 320 220" aria-label="La Biscotte">
        <defs>
          <radialGradient id="biscPlateGrad" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stop-color="#1e293b" />
            <stop offset="78%" stop-color="#0f172a" />
            <stop offset="100%" stop-color="#334155" />
          </radialGradient>
          <linearGradient id="biscCrustGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#d98a36" />
            <stop offset="100%" stop-color="#9a5318" />
          </linearGradient>
          <linearGradient id="biscInnerGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f6c77c" />
            <stop offset="100%" stop-color="#e3a452" />
          </linearGradient>
          <mask id="bisc-bite-mask">
            <rect x="0" y="0" width="320" height="220" fill="white"></rect>
            ${biteCircles}
          </mask>
        </defs>

        <!-- Assiette -->
        <ellipse cx="160" cy="116" rx="146" ry="92" fill="url(#biscPlateGrad)" stroke="rgba(255,255,255,0.2)" stroke-width="3"></ellipse>
        <ellipse cx="160" cy="116" rx="116" ry="70" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="1.5"></ellipse>

        <!-- Miettes si croquée -->
        ${bites > 0 ? `
          <g fill="#eab364" opacity="0.85">
            <circle cx="72" cy="164" r="3"></circle><circle cx="88" cy="176" r="2"></circle>
            <circle cx="242" cy="168" r="3.2"></circle><circle cx="220" cy="52" r="2.2"></circle>
            <circle cx="152" cy="182" r="2.5"></circle><circle cx="110" cy="54" r="2.4"></circle>
          </g>
        ` : ""}

        <!-- Biscotte + Nappages (masqués par les morsures) -->
        <g mask="url(#bisc-bite-mask)">
          <rect x="60" y="50" width="200" height="124" rx="22" fill="url(#biscCrustGrad)" stroke="#7c3f10" stroke-width="4"></rect>
          <rect x="68" y="58" width="184" height="108" rx="16" fill="url(#biscInnerGrad)"></rect>
          ${dots.join("")}
          <g id="bisc-splats-layer">${splatMarkup}</g>
        </g>
      </svg>
    `;
  }

  function collectRoundSplats(state, rIdx) {
    const progMap = state?.rounds?.[rIdx]?.prog || {};
    const roster = state?.roster || {};
    return Object.entries(progMap)
      .filter(([, v]) => v && v.finishedAt && v.splat)
      .sort((a, b) => (a[1].finishedAt || 0) - (b[1].finishedAt || 0))
      .map(([pid, v]) => ({
        ...v.splat,
        color: roster[pid]?.color || "#00d4ff",
        name: roster[pid]?.name || ""
      }));
  }

  container.innerHTML = `
    <style>
      #bisc-root { display: flex; flex-direction: column; gap: 14px; }
      .bisc-box { display: flex; flex-direction: column; gap: 13px; }
      .bisc-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

      .bisc-preset-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 9px; }
      .bisc-preset-btn {
        padding: 11px; border-radius: 12px; text-align: left;
        background: rgba(10, 14, 26, 0.92); border: 1.5px solid rgba(255,255,255,0.14);
        color: #f8fafc; cursor: pointer; transition: 0.14s;
      }
      .bisc-preset-btn.active {
        border-color: #f59e0b; background: rgba(245, 158, 11, 0.18);
        box-shadow: 0 0 16px rgba(245, 158, 11, 0.25);
      }
      .bisc-preset-btn strong { display: block; font-size: 0.92rem; margin-bottom: 3px; }
      .bisc-preset-btn small { color: #94a3b8; font-size: 0.74rem; line-height: 1.25; display: block; }

      .bisc-chip {
        padding: 6px 12px; border-radius: 9px; font-size: 0.8rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .bisc-chip.active {
        border-color: #f59e0b; color: #fff; background: rgba(245, 158, 11, 0.24);
      }

      /* ARÈNE CENTRALE */
      .bisc-arena {
        position: relative; display: flex; flex-direction: column; align-items: center; gap: 12px;
        padding: 14px; border-radius: 16px;
        background: radial-gradient(circle at center, rgba(245, 158, 11, 0.12), rgba(7, 10, 20, 0.96));
        border: 1.5px solid rgba(245, 158, 11, 0.35);
      }
      .bisc-arena-plate { transition: transform 0.06s ease-out; width: 100%; max-width: 310px; }
      .bisc-svg { display: block; width: 100%; height: auto; filter: drop-shadow(0 12px 24px rgba(0,0,0,0.55)); }

      /* JOUEURS AUTOUR DE LA BISCOTTE */
      .bisc-circle-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 8px; width: 100%;
      }
      .bisc-p-card {
        display: flex; flex-direction: column; gap: 5px; padding: 8px 10px; border-radius: 11px;
        background: rgba(10, 15, 30, 0.9); border: 1.5px solid rgba(255,255,255,0.12);
        transition: 0.15s;
      }
      .bisc-p-card.safe   { border-color: #22c55e; background: rgba(34, 197, 94, 0.15); }
      .bisc-p-card.cramp  { border-color: #ef4444; background: rgba(239, 68, 68, 0.16); }
      .bisc-p-card.turbo  { border-color: #fb923c; box-shadow: 0 0 12px rgba(251, 146, 60, 0.28); }
      .bisc-p-bar-bg { width: 100%; height: 7px; border-radius: 99px; background: rgba(255,255,255,0.1); overflow: hidden; }
      .bisc-p-bar-fill { height: 100%; width: 0%; border-radius: 99px; transition: width 0.15s linear; }

      /* JAUGES PERSONNELLES (PROGRESSION + SURCHAUFFE) */
      .bisc-gauges { display: flex; flex-direction: column; gap: 8px; width: 100%; max-width: 560px; margin: 0 auto; }
      .bisc-meter-label { display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 800; color: #cbd5e1; }
      .bisc-prog-track { width: 100%; height: 18px; border-radius: 99px; background: rgba(255,255,255,0.1); overflow: hidden; border: 1px solid rgba(255,255,255,0.18); }
      .bisc-prog-fill {
        height: 100%; width: 0%; border-radius: 99px;
        background: linear-gradient(90deg, #00d4ff, #22c55e);
        transition: width 0.06s linear;
      }
      .bisc-heat-track {
        position: relative; width: 100%; height: 14px; border-radius: 99px;
        background: rgba(255,255,255,0.08); overflow: hidden; border: 1px solid rgba(255,255,255,0.16);
      }
      .bisc-heat-zone {
        position: absolute; top: 0; bottom: 0; left: 55%; width: 33%;
        background: rgba(251, 146, 60, 0.28); border-left: 2px dashed #fb923c; border-right: 2px dashed #ef4444;
        pointer-events: none;
      }
      .bisc-heat-fill {
        height: 100%; width: 0%; background: linear-gradient(90deg, #38bdf8, #facc15 60%, #ef4444 95%);
        transition: width 0.05s linear;
      }

      /* CONTRÔLES TACTILES HAUT / BAS */
      .bisc-controls-wrap {
        position: relative; width: 100%; max-width: 560px; margin: 0 auto;
        display: flex; flex-direction: column; gap: 10px;
      }
      .bisc-pads { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; touch-action: manipulation; }
      .bisc-pad-btn {
        padding: 24px 12px; border-radius: 15px; font-size: 1.15rem; font-weight: 900;
        background: rgba(15, 23, 42, 0.95); border: 2.5px solid rgba(255,255,255,0.16);
        color: #94a3b8; cursor: pointer; user-select: none; touch-action: manipulation;
        transition: transform 0.06s, border-color 0.1s, background 0.1s;
      }
      .bisc-pad-btn.target {
        border-color: #22c55e; color: #ffffff;
        background: linear-gradient(180deg, rgba(34, 197, 94, 0.34), rgba(15, 23, 42, 0.95));
        box-shadow: 0 0 22px rgba(34, 197, 94, 0.35);
      }
      .bisc-pad-btn:active { transform: scale(0.96); }
      .bisc-pad-btn:disabled { opacity: 0.45; cursor: not-allowed; }

      .bisc-feedback {
        min-height: 22px; text-align: center; font-weight: 900; font-size: 0.92rem;
      }

      /* OVERLAY TUE-L'AMOUR */
      .bisc-event-overlay {
        position: absolute; inset: -6px; z-index: 20; border-radius: 16px;
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
        padding: 16px; text-align: center;
        background: rgba(9, 11, 22, 0.95); border: 2.5px solid #ef4444;
        box-shadow: 0 0 32px rgba(239, 68, 68, 0.55);
        animation: biscPop 0.2s ease-out;
      }
      .bisc-event-overlay.freeze { border-color: #facc15; box-shadow: 0 0 32px rgba(250, 204, 21, 0.45); }
      @keyframes biscPop { from { transform: scale(0.92); opacity: 0.3; } to { transform: scale(1); opacity: 1; } }

      .bisc-shake { animation: biscShake 0.28s; }
      @keyframes biscShake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-7px); } 75% { transform: translateX(7px); } }

      /* DÉCOMPTE 3-2-1 */
      .bisc-cd-card {
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
        padding: 48px 20px; text-align: center; border-radius: 16px;
        background: radial-gradient(circle at center, rgba(245, 158, 11, 0.2), rgba(8, 12, 24, 0.96));
        border: 2px solid rgba(245, 158, 11, 0.5);
      }
      .bisc-cd-num {
        font-size: 5.5rem; font-weight: 900; line-height: 1; color: #fbbf24;
        text-shadow: 0 0 30px rgba(245, 158, 11, 0.8), 0 4px 16px #000;
      }

      /* PHASE DÉGUSTATION (WALK OF SHAME) */
      .bisc-shame-banner {
        padding: 12px 16px; border-radius: 13px; text-align: center;
        background: rgba(239, 68, 68, 0.18); border: 2px solid #ef4444;
      }
      .bisc-taunt-toast {
        min-height: 28px; text-align: center; font-weight: 900; font-size: 1rem; color: #facc15;
      }

      .bisc-res-row {
        display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;
        padding: 10px 14px; border-radius: 12px;
        background: rgba(8, 12, 24, 0.92); border: 1.5px solid rgba(255,255,255,0.12);
      }
      .bisc-res-row.top1  { border-color: #22c55e; background: rgba(34, 197, 94, 0.12); }
      .bisc-res-row.loser { border-color: #ef4444; background: rgba(239, 68, 68, 0.14); }
      .bisc-hof-box {
        background: rgba(8, 12, 24, 0.88); border: 1px solid rgba(245, 158, 11, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px;
      }
      .bisc-hof-row {
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
        padding: 6px 10px; border-radius: 8px; background: rgba(255,255,255,0.04); font-size: 0.84rem;
      }
    </style>
    <div id="bisc-root"></div>
  `;

  const root = container.querySelector("#bisc-root");

  function renderEventOverlay() {
    const slot = root.querySelector("#bisc-event-slot");
    if (!slot) return;
    if (!activeEvent) {
      slot.innerHTML = "";
      return;
    }

    if (activeEvent.type === "freeze") {
      const rem = Math.max(0, (activeEvent.endsAt - performance.now()) / 1000).toFixed(1);
      slot.innerHTML = `
        <div class="bisc-event-overlay freeze">
          <div style="font-size:2.4rem;">${activeEvent.icon}</div>
          <strong style="color:#facc15;font-size:1.05rem;">${esc(activeEvent.title)}</strong>
          <div style="font-size:0.84rem;color:#e2e8f0;">${esc(activeEvent.sub)}</div>
          <div id="bisc-freeze-rem" style="font-size:1.3rem;font-weight:900;color:#fff;">${rem}s</div>
        </div>
      `;
    } else {
      slot.innerHTML = `
        <div class="bisc-event-overlay">
          <div style="font-size:2.3rem;">${activeEvent.icon}</div>
          <strong style="color:#fca5a5;font-size:1.02rem;">${esc(activeEvent.title)}</strong>
          <div style="font-size:0.84rem;color:#e2e8f0;">${esc(activeEvent.sub)}</div>
          <button type="button" id="bisc-dismiss-ev" class="btn-primary" style="margin-top:4px;padding:10px 18px;">
            ${esc(activeEvent.btn)} (${activeEvent.tapsLeft})
          </button>
        </div>
      `;
      slot.querySelector("#bisc-dismiss-ev")?.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (!activeEvent || activeEvent.type !== "popup") return;
        activeEvent.tapsLeft -= 1;
        fx.stroke(true, false);
        if (activeEvent.tapsLeft <= 0) {
          activeEvent = null;
          setLocalFeedback("💨 Alerte chassée ! Reprends le rythme !", "#22c55e", 900);
          syncProgressToFirebase(true);
        }
        renderEventOverlay();
      });
    }
  }

  function updateDynamicPlayUI() {
    if (!latestState || latestState.phase !== "playing") return;
    const now = performance.now();
    const rIdx = latestState.roundIndex || 0;
    const progMap = latestState.rounds?.[rIdx]?.prog || {};

    // Barres personnelles
    const pFill = root.querySelector("#bisc-my-prog");
    const pTxt = root.querySelector("#bisc-my-prog-txt");
    const hFill = root.querySelector("#bisc-my-heat");
    const hTxt = root.querySelector("#bisc-my-heat-txt");
    if (pFill) pFill.style.width = `${Math.min(100, localProg).toFixed(1)}%`;
    if (pTxt) pTxt.textContent = `${Math.round(localProg)}%`;
    if (hFill) hFill.style.width = `${Math.min(100, localHeat).toFixed(1)}%`;
    if (hTxt) {
      if (now < crampUntil) hTxt.textContent = `⚡ CRAMPE (${((crampUntil - now) / 1000).toFixed(1)}s)`;
      else if (localHeat >= 55 && localHeat <= 88) hTxt.textContent = "🔥 ZONE TURBO (×1.5)";
      else if (localHeat > 88) hTxt.textContent = "🚨 DANGER CRAMPE !";
      else hTxt.textContent = "Cadence normale";
    }

    // Boutons Haut / Bas
    const btnUp = root.querySelector("#bisc-btn-up");
    const btnDown = root.querySelector("#bisc-btn-down");
    const locked = localFinished || now < crampUntil || Boolean(activeEvent?.type === "popup");
    if (btnUp && btnDown) {
      btnUp.disabled = locked;
      btnDown.disabled = locked;
      btnUp.classList.toggle("target", !locked && expectedDir === "up");
      btnDown.classList.toggle("target", !locked && expectedDir === "down");
    }

    // Bouton Sabotage
    const sabBtn = root.querySelector("#bisc-sabotage-btn");
    if (sabBtn) {
      const remainingTargets = Object.keys(latestState.roster || {}).filter((id) => id !== ctx.myId && !progMap[id]?.finishedAt).length;
      sabBtn.disabled = sabotagesLeft <= 0 || remainingTargets === 0;
      sabBtn.textContent = sabotagesLeft > 0
        ? `😈 Envoyer un Tue-l'Amour au leader (${sabotagesLeft})`
        : "😈 Sabotage épuisé";
    }

    // Feedback texte
    const fbEl = root.querySelector("#bisc-feedback");
    if (fbEl) {
      if (now < feedbackUntil) {
        fbEl.textContent = feedbackMsg;
        fbEl.style.color = feedbackColor;
      } else if (localFinished) {
        fbEl.textContent = "✅ SAUVÉ ! Profite du spectacle en attendant le perdant...";
        fbEl.style.color = "#22c55e";
      } else {
        fbEl.textContent = "";
      }
    }

    // Timer freeze si actif
    const fRem = root.querySelector("#bisc-freeze-rem");
    if (fRem && activeEvent?.type === "freeze") {
      fRem.textContent = `${Math.max(0, (activeEvent.endsAt - now) / 1000).toFixed(1)}s`;
    }

    // Biscotte SVG (nappages en direct)
    const splats = collectRoundSplats(latestState, rIdx);
    if (splats.length !== lastSplatCount) {
      if (splats.length > lastSplatCount) fx.splat();
      lastSplatCount = splats.length;
      const plate = root.querySelector("#bisc-plate-host");
      if (plate) plate.innerHTML = buildBiscotteSVG(splats, 0);
    }

    // Cartes joueurs autour de la biscotte
    const circleHost = root.querySelector("#bisc-circle-grid");
    if (circleHost) {
      const rosterList = Object.values(latestState.roster || {});
      circleHost.innerHTML = rosterList.map((p) => {
        const isMe = p.id === ctx.myId;
        const net = progMap[p.id] || {};
        const val = isMe ? Math.round(localProg) : (net.prog || 0);
        const st = isMe ? getLocalStatusTag() : (net.finishedAt ? "safe" : (net.status || "run"));
        let badge = `${val}%`;
        let cls = "bisc-p-card";
        if (st === "safe") { cls += " safe"; badge = "✅ SAUVÉ"; }
        else if (st === "cramp") { cls += " cramp"; badge = "⚡ CRAMPE"; }
        else if (st === "freeze") { badge = "👵 PLANQUÉ"; }
        else if (st === "popup") { badge = "📞 DISTRAIT"; }
        else if (st === "turbo") { cls += " turbo"; badge = `🔥 ${val}%`; }

        return `
          <div class="${cls}">
            <div class="bisc-row" style="justify-content:space-between;gap:6px;">
              <div class="bisc-row" style="gap:6px;min-width:0;">
                ${avatarMarkup(p.avatar, p.color, 24)}
                <strong style="font-size:0.82rem;color:${p.color};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.name)}</strong>
              </div>
              <small style="font-weight:900;font-size:0.75rem;color:#f8fafc;">${badge}</small>
            </div>
            <div class="bisc-p-bar-bg">
              <div class="bisc-p-bar-fill" style="width:${Math.min(100, val)}%;background:${st === "safe" ? "#22c55e" : p.color};"></div>
            </div>
          </div>
        `;
      }).join("");
    }
  }

  // --- RENDU PRINCIPAL ---
  function render() {
    const state = latestState || { phase: "setup" };
    const isHost = ctx.isHost();

    // PHASE 1 : CONFIGURATION
    if (!state.phase || state.phase === "setup") {
      renderedViewKey = null;
      const nbPlayers = Object.keys(ctx.getPlayers()).length;
      const hofList = Object.values(allRecords || {})
        .filter((r) => r && typeof r.bestAvgMs === "number")
        .sort((a, b) => a.bestAvgMs - b.bestAvgMs);

      root.innerHTML = `
        <div class="card bisc-box">
          <div style="text-align:center;">
            <div style="max-width:210px;margin:0 auto 4px;">${buildBiscotteSVG([], 0)}</div>
            <h2 style="color:#fbbf24;font-size:1.65rem;margin-bottom:4px;">🥐 Le Jeu de la Biscotte</h2>
            <p class="subtitle">Alterne HAUT / BAS dans la Zone Turbo, survis aux Tue-l'Amour... et surtout, <strong>ne finis pas dernier</strong>.</p>
          </div>

          ${isHost ? `
            <strong style="color:#fbbf24;font-size:0.88rem;">🔥 Niveau de chaos (${nbPlayers} joueur${nbPlayers > 1 ? "s" : ""})</strong>
            <div class="bisc-preset-grid">
              ${Object.values(CHAOS_PRESETS).map((p) => `
                <button type="button" class="bisc-preset-btn ${cfgChaos === p.id ? "active" : ""}" data-chaos="${p.id}">
                  <strong>${p.icon} ${p.label}</strong>
                  <small>${p.desc}</small>
                </button>
              `).join("")}
            </div>

            <div class="bisc-row" style="justify-content:space-between;background:rgba(8,12,24,0.88);padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,0.12);">
              <strong style="font-size:0.84rem;color:#cbd5e1;">🥐 Nombre de biscottes (manches)</strong>
              <div class="bisc-row">
                ${[1, 3, 5].map((n) => `
                  <button type="button" class="bisc-chip ${cfgRounds === n ? "active" : ""}" data-rounds="${n}">${n} ${n > 1 ? "Biscottes" : "Biscotte"}</button>
                `).join("")}
              </div>
            </div>

            <button type="button" id="bisc-start" class="btn-primary">
              🥐 POSER LA BISCOTTE AU CENTRE (${nbPlayers === 1 ? "MODE SOLO CHRONO" : `${nbPlayers} JOUEURS`})
            </button>
          ` : `
            <div style="text-align:center;padding:14px;">
              <h3>En attente de l'hôte...</h3>
              <p class="subtitle">Échauffe ton poignet pendant que l'hôte sort le paquet de biscottes.</p>
            </div>
          `}

          <div class="bisc-hof-box">
            <strong style="color:#fbbf24;font-size:0.92rem;">⚡ Poignets les plus rapides (All-Time)</strong>
            ${hofList.length > 0 ? hofList.slice(0, 8).map((r, i) => {
              const medal = i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`));
              return `
                <div class="bisc-hof-row">
                  <span>${medal} <strong style="color:${r.color || "#fff"};">${esc(r.name)}</strong></span>
                  <strong style="color:#22c55e;">${esc(r.scoreLabel || `${(r.bestAvgMs / 1000).toFixed(2)}s`)}</strong>
                </div>
              `;
            }).join("") : `<div style="font-size:0.82rem;color:#94a3b8;">Personne n'a encore osé poser la première biscotte.</div>`}
          </div>
        </div>
      `;

      if (isHost) {
        root.querySelectorAll("[data-chaos]").forEach((b) => b.addEventListener("click", () => { cfgChaos = b.dataset.chaos; render(); }));
        root.querySelectorAll("[data-rounds]").forEach((b) => b.addEventListener("click", () => { cfgRounds = Number(b.dataset.rounds); render(); }));
        root.querySelector("#bisc-start")?.addEventListener("click", startGame);
      }
      return;
    }

    const rIdx = state.roundIndex || 0;
    const totalRounds = state.totalRounds || 1;
    const roster = state.roster || {};
    const amInRoster = Boolean(roster[ctx.myId]);

    // PHASE 2 : DÉCOMPTE 3-2-1
    if (state.phase === "countdown") {
      renderedViewKey = null;
      const remSec = Math.max(1, Math.min(3, Math.ceil(((state.cdEndsAt || 0) - serverNow()) / 1000)));
      root.innerHTML = `
        <div class="card bisc-box">
          <div class="bisc-cd-card">
            <div style="font-size:0.9rem;font-weight:900;color:#fbbf24;letter-spacing:1.5px;">BISCOTTE ${rIdx + 1} / ${totalRounds}</div>
            <div id="bisc-cd-num" class="bisc-cd-num">${remSec}</div>
            <div style="font-size:0.9rem;color:#cbd5e1;font-weight:800;">Placez-vous en cercle ! Alternez ⬆️ / ⬇️ (ou Z/S, ↑/↓)</div>
          </div>
        </div>
      `;
      return;
    }

    // PHASE 3 : COURSE EN DIRECT
    if (state.phase === "playing") {
      const viewKey = `play_${state.matchId}_${rIdx}`;
      if (localRoundKey !== viewKey) {
        resetLocalRound(viewKey, state.chaos);
      }

      // Réception de sabotages ciblant ce joueur
      const sabs = state.rounds?.[rIdx]?.sabotages || {};
      Object.entries(sabs).forEach(([sabId, s]) => {
        if (seenSabotageIds.has(sabId)) return;
        seenSabotageIds.add(sabId);
        if (s && s.targetId === ctx.myId && !localFinished) {
          spawnRandomEvent(s.fromName || "Un pote");
        }
      });

      // Vérif hôte de fin de manche
      hostCheckRoundEnd(state);

      if (renderedViewKey === viewKey) {
        updateDynamicPlayUI();
        return;
      }
      renderedViewKey = viewKey;

      const splats = collectRoundSplats(state, rIdx);
      lastSplatCount = splats.length;

      root.innerHTML = `
        <div id="bisc-play-card" class="card bisc-box">
          <div class="bisc-row" style="justify-content:space-between;">
            <span class="role-badge">🥐 BISCOTTE ${rIdx + 1} / ${totalRounds}</span>
            <span style="font-size:0.8rem;color:#fbbf24;font-weight:800;">${CHAOS_PRESETS[state.chaos]?.icon || "🥐"} ${CHAOS_PRESETS[state.chaos]?.label || ""}</span>
          </div>

          <div class="bisc-arena">
            <div id="bisc-plate-host" class="bisc-arena-plate">${buildBiscotteSVG(splats, 0)}</div>
            <div id="bisc-circle-grid" class="bisc-circle-grid"></div>
          </div>

          ${amInRoster ? `
            <div class="bisc-gauges">
              <div>
                <div class="bisc-meter-label">
                  <span>💦 Progression</span>
                  <span id="bisc-my-prog-txt" style="color:#22c55e;">0%</span>
                </div>
                <div class="bisc-prog-track"><div id="bisc-my-prog" class="bisc-prog-fill"></div></div>
              </div>
              <div>
                <div class="bisc-meter-label">
                  <span>🌡️ Cadence / Risque de crampe</span>
                  <span id="bisc-my-heat-txt" style="color:#fb923c;">Cadence normale</span>
                </div>
                <div class="bisc-heat-track">
                  <div class="bisc-heat-zone"></div>
                  <div id="bisc-my-heat" class="bisc-heat-fill"></div>
                </div>
              </div>
            </div>

            <div id="bisc-feedback" class="bisc-feedback"></div>

            <div class="bisc-controls-wrap">
              <div id="bisc-event-slot"></div>
              <div class="bisc-pads" id="bisc-swipe-zone">
                <button type="button" id="bisc-btn-up" class="bisc-pad-btn target">⬆️ MONTER</button>
                <button type="button" id="bisc-btn-down" class="bisc-pad-btn">⬇️ DESCENDRE</button>
              </div>
              ${Object.keys(roster).length > 1 ? `
                <button type="button" id="bisc-sabotage-btn" class="btn-ghost" style="border-color:#c084fc;color:#e9d5ff;font-weight:800;">
                  😈 Envoyer un Tue-l'Amour au leader (${sabotagesLeft})
                </button>
              ` : ""}
            </div>
          ` : `<p class="hint" style="text-align:center;">Mode spectateur — regarde-les suer autour de l'assiette.</p>`}
        </div>
      `;

      const bindPad = (id, dir) => {
        const el = root.querySelector(id);
        if (!el) return;
        el.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          handleStroke(dir);
          updateDynamicPlayUI();
        });
      };
      bindPad("#bisc-btn-up", "up");
      bindPad("#bisc-btn-down", "down");

      // Support glisser haut/bas sur la zone tactile
      const swipeZone = root.querySelector("#bisc-swipe-zone");
      if (swipeZone) {
        swipeZone.addEventListener("touchstart", (e) => {
          if (e.touches[0]) touchStartY = e.touches[0].clientY;
        }, { passive: true });
        swipeZone.addEventListener("touchmove", (e) => {
          if (touchStartY === null || !e.touches[0]) return;
          const dy = e.touches[0].clientY - touchStartY;
          if (Math.abs(dy) >= 34) {
            handleStroke(dy < 0 ? "up" : "down");
            touchStartY = e.touches[0].clientY;
            updateDynamicPlayUI();
          }
        }, { passive: true });
      }

      root.querySelector("#bisc-sabotage-btn")?.addEventListener("click", handleSendSabotage);
      renderEventOverlay();
      updateDynamicPlayUI();
      return;
    }

    // PHASE 4 : LA DÉGUSTATION (WALK OF SHAME)
    if (state.phase === "shame") {
      const roundObj = state.rounds?.[rIdx] || {};
      const summary = roundObj.summary || {};
      const loserId = summary.loserId || "";
      const loser = roster[loserId] || { name: summary.loserName || "Le dernier", color: "#ef4444", avatar: "" };
      const bites = Number(roundObj.bites || 0);
      const isLoser = ctx.myId === loserId;
      const splats = collectRoundSplats(state, rIdx);
      const taunt = roundObj.taunt || null;

      if (bites > lastBiteCount) {
        lastBiteCount = bites;
        fx.crunch(bites >= 5);
      }
      if (taunt && taunt.ts && taunt.ts !== lastTauntTs) {
        lastTauntTs = taunt.ts;
        fx.taunt();
      }

      if (isHost && bites >= 5) {
        setTimeout(() => hostFinishShamePhase(), 1200);
      }

      const shameKey = `shame_${state.matchId}_${rIdx}_${bites}`;
      if (renderedViewKey === shameKey) {
        const tEl = root.querySelector("#bisc-taunt-toast");
        if (tEl && taunt) tEl.textContent = `${taunt.by} : ${taunt.text}`;
        return;
      }
      renderedViewKey = shameKey;

      root.innerHTML = `
        <div class="card bisc-box">
          <div class="bisc-shame-banner">
            <div style="font-size:0.8rem;font-weight:900;color:#fca5a5;letter-spacing:1.5px;">🚨 MOMENT DE VÉRITÉ 🚨</div>
            <div class="bisc-row" style="justify-content:center;margin-top:6px;">
              ${avatarMarkup(loser.avatar, loser.color, 36)}
              <h2 style="color:${loser.color};font-size:1.5rem;">${esc(loser.name)} MANGE LA BISCOTTE !</h2>
            </div>
            <p class="subtitle" style="margin-top:4px;">${bites >= 5 ? "🤢 TOUT AVALÉ ! Quel courage légendaire." : `Encore ${5 - bites} bouchée${5 - bites > 1 ? "s" : ""} à avaler...`}</p>
          </div>

          <div class="bisc-arena">
            <div class="bisc-arena-plate">${buildBiscotteSVG(splats, bites)}</div>
            <div id="bisc-taunt-toast" class="bisc-taunt-toast">
              ${taunt ? `${esc(taunt.by)} : ${esc(taunt.text)}` : "Les vainqueurs observent en silence..."}
            </div>
          </div>

          ${isLoser && bites < 5 ? `
            <button type="button" id="bisc-bite-btn" class="btn-primary" style="font-size:1.15rem;padding:16px;background:linear-gradient(90deg,#ef4444,#f97316);">
              👄 CROQUER LA BISCOTTE (${bites}/5)
            </button>
          ` : (!isLoser && bites < 5 ? `
            <div class="bisc-row" style="justify-content:center;">
              ${TAUNTS.map((t, idx) => `
                <button type="button" class="bisc-chip" data-taunt="${idx}">${t.icon} ${t.text}</button>
              `).join("")}
            </div>
          ` : "")}

          ${isHost && bites < 5 ? `
            <div class="bisc-row" style="justify-content:center;">
              <button type="button" id="bisc-skip-shame" class="btn-ghost btn-mini">⏭️ Passer la dégustation</button>
            </div>
          ` : ""}
        </div>
      `;

      root.querySelector("#bisc-bite-btn")?.addEventListener("click", () => {
        if (bites >= 5) return;
        ctx.setData(`rounds/${rIdx}/bites`, bites + 1);
      });
      root.querySelectorAll("[data-taunt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const t = TAUNTS[Number(btn.dataset.taunt)];
          const me = roster[ctx.myId];
          ctx.setData(`rounds/${rIdx}/taunt`, {
            by: me?.name || "Public",
            text: `${t.icon} ${t.text}`,
            ts: serverNow()
          });
        });
      });
      root.querySelector("#bisc-skip-shame")?.addEventListener("click", hostFinishShamePhase);
      return;
    }

    // PHASE 5 : BILAN DE MANCHE
    if (state.phase === "round_end") {
      renderedViewKey = null;
      const summary = state.rounds?.[rIdx]?.summary || {};
      const order = summary.order || [];
      const loser = summary.loserId ? roster[summary.loserId] : null;
      const stats = state.stats || {};
      const standings = Object.values(roster).map((p) => ({
        ...p,
        eaten: stats[p.id]?.eaten || 0,
        wins: stats[p.id]?.wins || 0
      })).sort((a, b) => (a.eaten - b.eaten) || (b.wins - a.wins));

      root.innerHTML = `
        <div class="card bisc-box">
          <div style="text-align:center;">
            <span class="role-badge">FIN DE LA BISCOTTE ${rIdx + 1} / ${totalRounds}</span>
            <h2 style="color:#fbbf24;margin-top:8px;">
              ${summary.solo
                ? `⚡ Chrono : ${((order[0]?.timeMs || 0) / 1000).toFixed(2)}s !`
                : `🥐 ${esc(loser?.name || "Le dernier")} a tout digéré !`}
            </h2>
          </div>

          <div style="display:flex;flex-direction:column;gap:7px;">
            ${order.map((o, i) => `
              <div class="bisc-res-row ${i === 0 ? "top1" : ""}">
                <div class="bisc-row">
                  <strong>${i === 0 ? "⚡ #1" : `#${i + 1}`}</strong>
                  ${avatarMarkup(roster[o.id]?.avatar, o.color, 26)}
                  <strong style="color:${o.color};">${esc(o.name)}</strong>
                  <small style="color:#86efac;">SAUVÉ</small>
                </div>
                <strong style="color:#00d4ff;">${(o.timeMs / 1000).toFixed(2)}s</strong>
              </div>
            `).join("")}
            ${loser ? `
              <div class="bisc-res-row loser">
                <div class="bisc-row">
                  <strong>🥐</strong>
                  ${avatarMarkup(loser.avatar, loser.color, 26)}
                  <strong style="color:${loser.color};">${esc(loser.name)}</strong>
                </div>
                <strong style="color:#fca5a5;">A MANGÉ LA BISCOTTE</strong>
              </div>
            ` : ""}
          </div>

          <div class="bisc-hof-box">
            <strong style="color:#cbd5e1;font-size:0.86rem;">📊 Compteur de Biscottes avalées</strong>
            ${standings.map((p) => `
              <div class="bisc-hof-row">
                <strong style="color:${p.color};">${esc(p.name)}</strong>
                <span>${p.eaten === 0 ? "🛡️ 0 mangée (Invaincu)" : `🥐 ${p.eaten} avalée${p.eaten > 1 ? "s" : ""}`} • ⚡ ${p.wins} top 1</span>
              </div>
            `).join("")}
          </div>

          ${isHost ? `
            <button type="button" id="bisc-next-round" class="btn-primary">
              ${rIdx + 1 < totalRounds ? "🥐 SORTIR LA BISCOTTE SUIVANTE" : "🏆 VOIR LE PODIUM FINAL"}
            </button>
          ` : `<p class="hint" style="text-align:center;">En attente de l'hôte...</p>`}
        </div>
      `;

      root.querySelector("#bisc-next-round")?.addEventListener("click", hostNextRoundOrEnd);
      return;
    }

    // PHASE 6 : PODIUM FINAL
    if (state.phase === "ended") {
      if (renderedViewKey !== `end_${state.matchId}`) {
        renderedViewKey = `end_${state.matchId}`;
        fx.fanfare();
      }
      const stats = state.stats || {};
      const ranked = Object.values(roster).map((p) => {
        const s = stats[p.id] || { eaten: 0, wins: 0, totalTimeMs: 0, finishes: 0 };
        const avg = s.finishes > 0 ? (s.totalTimeMs / s.finishes / 1000).toFixed(2) : "-";
        return { ...p, ...s, avg };
      }).sort((a, b) => (a.eaten - b.eaten) || (b.wins - a.wins) || ((a.totalTimeMs / (a.finishes || 1)) - (b.totalTimeMs / (b.finishes || 1))));

      root.innerHTML = `
        <div class="card bisc-box" style="text-align:center;">
          <div class="badge" style="margin:0 auto;">🥐 FIN DU PAQUET (${totalRounds} BISCOTTE${totalRounds > 1 ? "S" : ""})</div>
          <h2 style="color:#fbbf24;font-size:1.75rem;">🏆 Podium de la Biscotte</h2>

          <div style="display:flex;flex-direction:column;gap:8px;text-align:left;">
            ${ranked.map((r, i) => {
              const isWorst = ranked.length > 1 && i === ranked.length - 1;
              const medal = isWorst ? "🍽️" : (i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`)));
              return `
                <div class="bisc-res-row ${i === 0 ? "top1" : (isWorst ? "loser" : "")}">
                  <div class="bisc-row">
                    <span style="font-size:1.2rem;font-weight:900;">${medal}</span>
                    ${avatarMarkup(r.avatar, r.color, 34)}
                    <div>
                      <div style="font-weight:900;color:${r.color};">${esc(r.name)} ${isWorst ? "<small style='color:#fca5a5;'>(Gourmet Officiel)</small>" : ""}</div>
                      <small style="color:#94a3b8;">⚡ ${r.wins}× premier • Moyenne : ${r.avg}s</small>
                    </div>
                  </div>
                  <strong style="color:${r.eaten === 0 ? "#4ade80" : "#fca5a5"};">
                    ${r.eaten === 0 ? "0 mangée" : `🥐 ${r.eaten} avalée${r.eaten > 1 ? "s" : ""}`}
                  </strong>
                </div>
              `;
            }).join("")}
          </div>

          ${isHost ? `
            <div class="bisc-row" style="justify-content:center;margin-top:6px;">
              <button type="button" id="bisc-replay" class="btn-primary">🔄 REFAIRE UN PAQUET</button>
              <button type="button" id="bisc-setup" class="btn-ghost">⚙️ Changer options</button>
            </div>
          ` : `<p class="hint">En attente de l'hôte...</p>`}
        </div>
      `;

      root.querySelector("#bisc-replay")?.addEventListener("click", startGame);
      root.querySelector("#bisc-setup")?.addEventListener("click", () => ctx.setData("", { phase: "setup" }));
    }
  }

  // --- CONTRÔLES CLAVIER ---
  const onKeyDown = (e) => {
    if (e.repeat) return;
    if (!latestState || latestState.phase !== "playing") return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    if (["ArrowUp", "KeyW", "KeyZ", "ArrowLeft", "KeyQ", "KeyA"].includes(e.code)) {
      e.preventDefault();
      handleStroke("up");
      updateDynamicPlayUI();
    } else if (["ArrowDown", "KeyS", "ArrowRight", "KeyD"].includes(e.code)) {
      e.preventDefault();
      handleStroke("down");
      updateDynamicPlayUI();
    }
  };
  window.addEventListener("keydown", onKeyDown);

  // --- BOUCLE TEMPS RÉEL (REFROIDISSEMENT, ÉVÉNEMENTS, DÉCOMPTE) ---
  const tickInterval = setInterval(() => {
    const nowPerf = performance.now();
    const dt = Math.min(0.2, (nowPerf - lastTickTs) / 1000);
    lastTickTs = nowPerf;

    if (!latestState) return;

    if (latestState.phase === "countdown") {
      const remMs = (latestState.cdEndsAt || 0) - serverNow();
      const sec = Math.max(0, Math.ceil(remMs / 1000));
      const lbl = sec > 0 ? String(sec) : "GO!";
      const cdEl = root.querySelector("#bisc-cd-num");

      if (lastCdShown !== lbl) {
        lastCdShown = lbl;
        if (cdEl) {
          cdEl.textContent = lbl;
          cdEl.style.color = sec === 0 ? "#22c55e" : "#fbbf24";
        }
        fx.beep(sec === 0);
      }

      if (remMs <= 0 && ctx.isHost()) {
        hostStartPlayingRound();
      }
      return;
    }

    if (latestState.phase === "playing" && latestState.roster?.[ctx.myId]) {
      const preset = CHAOS_PRESETS[latestState.chaos] || CHAOS_PRESETS.standard;

      // Refroidissement continu du poignet
      if (localHeat > 0) {
        const coolRate = nowPerf < crampUntil ? 44 : 26;
        localHeat = Math.max(0, localHeat - coolRate * dt);
      }

      // Fin d'un événement Freeze réussi (le joueur est resté sage)
      if (activeEvent?.type === "freeze" && nowPerf >= activeEvent.endsAt) {
        activeEvent = null;
        if (!localFinished) {
          localProg = Math.min(99, localProg + 4);
          setLocalFeedback("😎 Sang-froid impeccable ! +4%", "#22c55e", 1100);
        }
        renderEventOverlay();
        syncProgressToFirebase(true);
      }

      // Déclenchement aléatoire d'un Tue-l'Amour
      if (!localFinished && !activeEvent && localProg > 14 && localProg < 93 && nowPerf >= nextEventAt) {
        nextEventAt = nowPerf + preset.eventMinMs + Math.random() * (preset.eventMaxMs - preset.eventMinMs);
        spawnRandomEvent("");
      }

      updateDynamicPlayUI();
    }
  }, 50);

  if (ctx.listenRecords) {
    ctx.listenRecords("biscotte", (recs) => {
      allRecords = recs || {};
      if (!latestState || !latestState.phase || latestState.phase === "setup") render();
    });
  }

  if (ctx.onPlayersChange) {
    ctx.onPlayersChange(() => {
      if (!latestState || !latestState.phase || latestState.phase === "setup") render();
    });
  }

  ctx.listenData("", (data) => {
    latestState = data;
    if (data?.matchId && data.matchId !== currentMatchId) {
      currentMatchId = data.matchId;
      renderedViewKey = null;
      localRoundKey = null;
      hostResolveLock = null;
      lastCdShown = null;
      lastSplatCount = 0;
      lastBiteCount = 0;
      lastTauntTs = 0;
    }
    if (data?.phase !== "countdown") lastCdShown = null;
    render();
  });

  activeCleanup = () => {
    clearInterval(tickInterval);
    window.removeEventListener("keydown", onKeyDown);
  };

  render();
}

export function unmount() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
