// --- BRUITAGES WEB AUDIO ---
function createAudioFX() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };
  return {
    countdownBeep(isArmed = false) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(isArmed ? 660 : 480, now);
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (isArmed ? 0.18 : 0.12));
      o.connect(g); g.connect(a.destination);
      o.start(now); o.stop(now + 0.2);
    },
    flash() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(1040, now);
      o.frequency.exponentialRampToValueAtTime(1480, now + 0.12);
      g.gain.setValueAtTime(0.26, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      o.connect(g); g.connect(a.destination);
      o.start(now); o.stop(now + 0.17);
    },
    clickOk() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(760, now);
      o.frequency.exponentialRampToValueAtTime(1120, now + 0.08);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      o.connect(g); g.connect(a.destination);
      o.start(now); o.stop(now + 0.11);
    },
    falseStart() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(170, now);
      o.frequency.exponentialRampToValueAtTime(85, now + 0.24);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      o.connect(g); g.connect(a.destination);
      o.start(now); o.stop(now + 0.27);
    }
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  const fx = createAudioFX();

  let latestState = null;
  let currentRoundId = null;
  let recordedRoundId = null;
  let closingRoundId = null;

  // État local de la manche en cours
  let localStage = "idle"; // "idle" | "countdown" | "armed" | "flash" | "submitted" | "ended"
  let lastCountdownSec = null;
  let localFlashPerf = 0;
  let localResult = null;
  let rafId = null;

  function avatarMarkup(avatar, color, size = 30) {
    const src = ctx.safeAvatar ? ctx.safeAvatar(avatar) : "";
    if (!src) return "";
    return `<img src="${src}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;border:2px solid ${color};object-fit:cover;background:#0b0d18;flex-shrink:0;" />`;
  }

  container.innerHTML = `
    <style>
      #rfx-root { display: flex; flex-direction: column; gap: 14px; }
      .rfx-card { display: flex; flex-direction: column; gap: 14px; }

      .rfx-pad {
        position: relative;
        min-height: 290px;
        border-radius: 18px;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 10px; padding: 24px; text-align: center;
        user-select: none; -webkit-user-select: none; touch-action: manipulation;
        cursor: pointer;
        border: 2px solid rgba(255, 255, 255, 0.16);
        background: rgba(10, 14, 28, 0.92);
        transition: background 0.08s, border-color 0.08s, box-shadow 0.08s;
      }

      .rfx-pad.stage-countdown {
        cursor: default;
        border-color: #ffb703;
        background: radial-gradient(circle at center, rgba(255, 183, 3, 0.18), rgba(10, 14, 28, 0.96));
        box-shadow: 0 0 28px rgba(255, 183, 3, 0.2);
      }
      .rfx-pad.stage-armed {
        border-color: #ef4444;
        background: radial-gradient(circle at center, rgba(239, 68, 68, 0.24), rgba(20, 8, 14, 0.96));
        box-shadow: 0 0 28px rgba(239, 68, 68, 0.25);
      }
      .rfx-pad.stage-flash {
        border-color: #22c55e;
        background: radial-gradient(circle at center, #22c55e, #059669);
        box-shadow: 0 0 55px rgba(34, 197, 94, 0.85);
        color: #03150a;
      }
      .rfx-pad.stage-done-ok {
        cursor: default;
        border-color: #00d4ff;
        background: radial-gradient(circle at center, rgba(0, 212, 255, 0.18), rgba(10, 14, 28, 0.95));
      }
      .rfx-pad.stage-done-fail {
        cursor: default;
        border-color: #ff006e;
        background: radial-gradient(circle at center, rgba(255, 0, 110, 0.22), rgba(24, 8, 18, 0.96));
      }

      .rfx-cd-num {
        font-size: 5.5rem; font-weight: 900; line-height: 1;
        color: #ffb703;
        text-shadow: 0 0 30px rgba(255, 183, 3, 0.75);
        animation: rfxPop 0.38s ease-out;
      }
      @keyframes rfxPop {
        from { transform: scale(1.45); opacity: 0.35; }
        to { transform: scale(1); opacity: 1; }
      }

      .rfx-big-title { font-size: 2.1rem; font-weight: 900; letter-spacing: 1px; }
      .rfx-sub { font-size: 0.94rem; color: #cbd5e1; max-width: 440px; }
      .rfx-pad.stage-flash .rfx-sub { color: #052e16; font-weight: 800; }

      .rfx-time-hero {
        font-size: 3.4rem; font-weight: 900; color: #00d4ff;
        text-shadow: 0 0 22px rgba(0, 212, 255, 0.6);
      }

      .rfx-results-list { display: flex; flex-direction: column; gap: 7px; }
      .rfx-res-row {
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
        padding: 9px 13px; border-radius: 11px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-left: 4px solid var(--p-color, #00d4ff);
      }
      .rfx-res-row.winner {
        border-color: rgba(255, 183, 3, 0.65);
        background: rgba(255, 183, 3, 0.1);
      }
      .rfx-res-left { display: flex; align-items: center; gap: 9px; font-weight: 800; }
      .rfx-res-val { font-weight: 900; font-size: 0.98rem; color: #00d4ff; }
      .rfx-res-val.fail { color: #ff006e; }
      .rfx-res-val.wait { color: #94a3b8; font-size: 0.84rem; }

      .rfx-actions { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    </style>

    <div id="rfx-root">
      <div class="card rfx-card">
        <div id="rfx-pad" class="rfx-pad"></div>
        <div id="rfx-actions" class="rfx-actions"></div>
        <div id="rfx-results" class="rfx-results-list"></div>
      </div>
    </div>
  `;

  const padEl = container.querySelector("#rfx-pad");
  const actionsEl = container.querySelector("#rfx-actions");
  const resultsEl = container.querySelector("#rfx-results");

  // --- LANCEMENT / RELANCE AVEC DÉCOMPTE 3, 2, 1 ---
  async function startRound() {
    if (!ctx.isHost()) return;
    const currentPlayers = Object.values(ctx.getPlayers());
    if (currentPlayers.length < 1) return;

    const roster = {};
    currentPlayers.forEach((p) => {
      roster[p.id] = {
        id: p.id,
        name: p.name,
        color: p.color,
        avatar: p.avatar || ""
      };
    });

    const now = serverNow();
    const countdownMs = 3100;
    const waitDelayMs = 1800 + Math.floor(Math.random() * 3400); // 1.8s à 5.2s après le "1"

    await ctx.setData("", {
      roundId: now,
      phase: "running",
      countdownEndAt: now + countdownMs,
      flashAt: now + countdownMs + waitDelayMs,
      roster,
      results: null
    });
  }

  function sortResults(state) {
    const roster = state?.roster || {};
    const results = state?.results || {};
    const rows = Object.values(roster).map((p) => {
      const r = results[p.id] || null;
      return {
        ...p,
        submitted: Boolean(r),
        falseStart: Boolean(r?.falseStart),
        time: typeof r?.time === "number" ? r.time : null
      };
    });

    rows.sort((a, b) => {
      const rank = (x) => {
        if (x.submitted && !x.falseStart && x.time !== null) return 0;
        if (x.submitted && x.falseStart) return 2;
        return 1;
      };
      const ra = rank(a), rb = rank(b);
      if (ra !== rb) return ra - rb;
      if (ra === 0) return a.time - b.time;
      return 0;
    });
    return rows;
  }

  async function finishRound(state) {
    if (!ctx.isHost() || !state || state.phase !== "running") return;
    if (closingRoundId === state.roundId) return;
    closingRoundId = state.roundId;

    await ctx.updateData("", { phase: "ended" });
  }

  function maybeRecordScores(state) {
    if (!ctx.isHost() || !ctx.recordMatch) return;
    if (!state || state.phase !== "ended" || !state.roundId) return;
    if (recordedRoundId === state.roundId) return;
    recordedRoundId = state.roundId;

    const sorted = sortResults(state);
    const valid = sorted.filter((r) => r.submitted && !r.falseStart && r.time > 0);
    if (valid.length === 0) return;

    const winner = valid[0];
    const playersPayload = sorted.map((r) => {
      const isWin = r.id === winner.id;
      const validTime = (!r.falseStart && r.time > 0) ? r.time : null;
      return {
        name: r.name,
        color: r.color,
        pts: 0,
        wins: isWin ? 1 : 0,
        best: validTime,
        games: 1
      };
    });

    ctx.recordMatch("reflex", {
      matchKey: `rfx_${state.roundId}`,
      players: playersPayload,
      record: {
        title: `⚡ ${winner.name}`,
        scoreLabel: `${winner.time} ms`,
        detail: `Manche à ${sorted.length} joueur${sorted.length > 1 ? "s" : ""}`,
        sortValue: winner.time
      }
    });
  }

  async function handleReactionInput() {
    if (!latestState || latestState.phase !== "running") return;
    if (!latestState.roster?.[ctx.myId]) return;
    if (localResult || latestState.results?.[ctx.myId]) return;

    // Pendant le 3-2-1 : on ignore les clics pour éviter les faux départs par surprise
    if (localStage === "countdown") return;

    if (localStage === "armed") {
      localResult = { falseStart: true, time: null };
      localStage = "submitted";
      fx.falseStart();
      renderPad();
      await ctx.setData(`results/${ctx.myId}`, {
        id: ctx.myId,
        name: ctx.myPseudo,
        color: ctx.myColor,
        falseStart: true,
        time: null,
        ts: serverNow()
      });
      return;
    }

    if (localStage === "flash") {
      const rt = Math.max(1, Math.round(performance.now() - localFlashPerf));
      localResult = { falseStart: false, time: rt };
      localStage = "submitted";
      fx.clickOk();
      renderPad();
      await ctx.setData(`results/${ctx.myId}`, {
        id: ctx.myId,
        name: ctx.myPseudo,
        color: ctx.myColor,
        falseStart: false,
        time: rt,
        ts: serverNow()
      });
    }
  }

  function renderPad() {
    const state = latestState;
    padEl.className = "rfx-pad";

    if (!state || !state.phase || state.phase === "idle") {
      padEl.innerHTML = `
        <div style="font-size:2.8rem;">⚡</div>
        <div class="rfx-big-title" style="color:#ffb703;">TEST RÉFLEXE</div>
        <div class="rfx-sub">
          Clique (ou appuie sur <strong>Espace</strong>) le plus vite possible dès que l'écran passe au <strong>VERT NÉON</strong>.
          Un décompte <strong>3, 2, 1</strong> prévient tout le monde avant le départ !
        </div>
      `;
      return;
    }

    const inRoster = Boolean(state.roster?.[ctx.myId]);

    if (state.phase === "ended") {
      const sorted = sortResults(state);
      const winner = sorted.find((r) => r.submitted && !r.falseStart && r.time > 0);
      if (winner) {
        padEl.classList.add("stage-done-ok");
        padEl.innerHTML = `
          <div style="font-size:0.85rem;font-weight:800;letter-spacing:1.5px;color:#ffb703;">🏆 VAINQUEUR DE LA MANCHE</div>
          <div class="rfx-big-title" style="color:${winner.color};">${ctx.esc(winner.name)}</div>
          <div class="rfx-time-hero">${winner.time} ms</div>
          <div class="rfx-sub">Score enregistré dans le tableau permanent (Soirée & All-Time) !</div>
        `;
      } else {
        padEl.classList.add("stage-done-fail");
        padEl.innerHTML = `
          <div style="font-size:2.4rem;">💀</div>
          <div class="rfx-big-title" style="color:#ff006e;">AUCUN TEMPS VALIDE !</div>
          <div class="rfx-sub">Tout le monde a fait un faux départ (ou n'a pas cliqué).</div>
        `;
      }
      return;
    }

    // Manche en cours
    if (localStage === "countdown") {
      padEl.classList.add("stage-countdown");
      padEl.innerHTML = `
        <div style="font-size:0.9rem;font-weight:800;letter-spacing:2px;color:#ffb703;">PRÉPARE-TOI...</div>
        <div id="rfx-cd-num" class="rfx-cd-num">${lastCountdownSec || 3}</div>
        <div class="rfx-sub">Main sur la souris ou <strong>Espace</strong> — ne clique qu'au flash vert !</div>
      `;
      return;
    }

    if (!inRoster) {
      padEl.innerHTML = `
        <div style="font-size:2.2rem;">👀</div>
        <div class="rfx-big-title">Manche en cours</div>
        <div class="rfx-sub">Tu participeras dès la prochaine relance !</div>
      `;
      return;
    }

    const res = localResult || state.results?.[ctx.myId];
    if (res) {
      if (res.falseStart) {
        padEl.classList.add("stage-done-fail");
        padEl.innerHTML = `
          <div style="font-size:2.4rem;">🚨</div>
          <div class="rfx-big-title" style="color:#ff006e;">FAUX DÉPART !</div>
          <div class="rfx-sub">Trop pressé ! Attends les résultats des autres joueurs...</div>
        `;
      } else {
        padEl.classList.add("stage-done-ok");
        padEl.innerHTML = `
          <div style="font-size:0.85rem;font-weight:800;color:#94a3b8;">TON TEMPS</div>
          <div class="rfx-time-hero">${res.time} ms</div>
          <div class="rfx-sub">En attente des autres joueurs...</div>
        `;
      }
      return;
    }

    if (localStage === "armed") {
      padEl.classList.add("stage-armed");
      padEl.innerHTML = `
        <div style="font-size:2.2rem;">🔴</div>
        <div class="rfx-big-title" style="color:#fca5a5;">ATTENDS LE FLASH VERT...</div>
        <div class="rfx-sub">Ne clique pas encore !</div>
      `;
      return;
    }

    if (localStage === "flash") {
      padEl.classList.add("stage-flash");
      padEl.innerHTML = `
        <div style="font-size:2.8rem;">⚡</div>
        <div class="rfx-big-title">CLIQUE MAINTENANT !</div>
        <div class="rfx-sub">CLIC OU BARRE ESPACE !</div>
      `;
    }
  }

  function renderActionsAndResults() {
    const state = latestState;
    const isHost = ctx.isHost();

    if (!state || !state.phase || state.phase === "idle") {
      actionsEl.innerHTML = isHost
        ? `<button type="button" id="rfx-start" class="btn-primary" style="flex:1;">⚡ LANCER LA MANCHE (3-2-1)</button>`
        : `<p class="hint" style="width:100%;text-align:center;">En attente que l'hôte (👑) lance le décompte...</p>`;
      resultsEl.innerHTML = "";
    } else if (state.phase === "running") {
      actionsEl.innerHTML = isHost
        ? `
          <button type="button" id="rfx-close" class="btn-ghost btn-mini">⏹️ Clôturer la manche</button>
          <button type="button" id="rfx-restart" class="btn-ghost btn-mini">🔄 Relancer (3-2-1)</button>
        `
        : "";
    } else {
      actionsEl.innerHTML = isHost
        ? `<button type="button" id="rfx-restart" class="btn-primary" style="flex:1;">🔄 RELANCER UNE MANCHE (3-2-1)</button>`
        : `<p class="hint" style="width:100%;text-align:center;">En attente que l'hôte (👑) relance le décompte 3-2-1...</p>`;
    }

    actionsEl.querySelector("#rfx-start")?.addEventListener("click", startRound);
    actionsEl.querySelector("#rfx-restart")?.addEventListener("click", startRound);
    actionsEl.querySelector("#rfx-close")?.addEventListener("click", () => finishRound(latestState));

    if (!state || !state.roster) {
      resultsEl.innerHTML = "";
      return;
    }

    const sorted = sortResults(state);
    const firstValidId = sorted.find((r) => r.submitted && !r.falseStart && r.time > 0)?.id || null;

    resultsEl.innerHTML = sorted.map((r, i) => {
      const isWin = state.phase === "ended" && r.id === firstValidId;
      let valHtml = `<span class="rfx-res-val wait">⏳ En cours...</span>`;
      if (r.submitted) {
        valHtml = r.falseStart
          ? `<span class="rfx-res-val fail">🚨 Faux départ</span>`
          : `<span class="rfx-res-val">${r.time} ms</span>`;
      } else if (state.phase === "ended") {
        valHtml = `<span class="rfx-res-val fail">⏱️ Trop lent</span>`;
      }
      const medal = (r.submitted && !r.falseStart)
        ? (i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`)))
        : "•";

      return `
        <div class="rfx-res-row ${isWin ? "winner" : ""}" style="--p-color:${r.color}">
          <div class="rfx-res-left">
            <span>${medal}</span>
            ${avatarMarkup(r.avatar, r.color, 28)}
            <span style="color:${r.color};">${ctx.esc(r.name)}${r.id === ctx.myId ? " <small style='color:#94a3b8'>(toi)</small>" : ""}</span>
          </div>
          ${valHtml}
        </div>
      `;
    }).join("");
  }

  // --- BOUCLE TEMPS RÉEL (DÉCOMPTE 3-2-1 + FLASH EXACT + CLÔTURE AUTO HÔTE) ---
  function tick() {
    rafId = requestAnimationFrame(tick);
    const st = latestState;
    if (!st || st.phase !== "running") return;

    const now = serverNow();
    const cdEnd = st.countdownEndAt || 0;
    const flashAt = st.flashAt || 0;
    const hasSubmitted = Boolean(localResult || st.results?.[ctx.myId]);

    if (now < cdEnd) {
      const sec = Math.max(1, Math.ceil((cdEnd - now) / 1000));
      if (localStage !== "countdown" || lastCountdownSec !== sec) {
        localStage = "countdown";
        lastCountdownSec = sec;
        fx.countdownBeep(false);
        renderPad();
      }
    } else if (now < flashAt) {
      if (!hasSubmitted && localStage !== "armed") {
        localStage = "armed";
        fx.countdownBeep(true);
        renderPad();
      }
    } else {
      if (!hasSubmitted && localStage !== "flash") {
        localStage = "flash";
        localFlashPerf = performance.now();
        fx.flash();
        renderPad();
      }
    }

    // L'hôte clôt automatiquement dès que tous les joueurs connectés ont répondu (ou 8s après le flash)
    if (ctx.isHost() && st.phase === "running") {
      const connected = ctx.getPlayers();
      const rosterIds = Object.keys(st.roster || {});
      const activeIds = rosterIds.filter((pid) => connected[pid]);
      const tracked = activeIds.length > 0 ? activeIds : rosterIds;
      const results = st.results || {};
      const allDone = tracked.length > 0 && tracked.every((pid) => Boolean(results[pid]));
      const timedOut = now > flashAt + 8000;

      if ((allDone && now > cdEnd + 200) || timedOut) {
        finishRound(st);
      }
    }
  }

  // --- ÉVÉNEMENTS CLIC / TACTILE / CLAVIER ---
  const onPadDown = (e) => {
    if (e.button && e.button !== 0) return;
    handleReactionInput();
  };
  const onKeyDown = (e) => {
    if (e.code === "Space" && !e.repeat) {
      if (latestState?.phase === "running") {
        e.preventDefault();
        handleReactionInput();
      }
    }
  };

  padEl.addEventListener("pointerdown", onPadDown);
  window.addEventListener("keydown", onKeyDown);

  if (ctx.onPlayersChange) {
    ctx.onPlayersChange(() => {
      renderActionsAndResults();
    });
  }

  ctx.listenData("", (data) => {
    latestState = data;

    if (!data || !data.phase || data.phase === "idle") {
      currentRoundId = null;
      localStage = "idle";
      localResult = null;
      lastCountdownSec = null;
      renderPad();
      renderActionsAndResults();
      return;
    }

    if (data.roundId && data.roundId !== currentRoundId) {
      currentRoundId = data.roundId;
      closingRoundId = null;
      localResult = data.results?.[ctx.myId] || null;
      localStage = localResult ? "submitted" : "countdown";
      lastCountdownSec = null;
      localFlashPerf = 0;
    }

    if (data.phase === "ended") {
      localStage = "ended";
      maybeRecordScores(data);
    }

    renderPad();
    renderActionsAndResults();
  });

  rafId = requestAnimationFrame(tick);

  activeCleanup = () => {
    cancelAnimationFrame(rafId);
    padEl.removeEventListener("pointerdown", onPadDown);
    window.removeEventListener("keydown", onKeyDown);
  };
}

export function unmount() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
