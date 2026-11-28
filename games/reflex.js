let hostTimer = null;

export function mount(container, ctx) {
  let localRoundId = null;
  let goTimestamp = null;
  let hasClicked = false;
  let currentPhase = "idle";

  container.innerHTML = `
    <div class="card" style="text-align:center; display:flex; flex-direction:column; gap:18px;">
      <div id="rfx-pad" style="
        height: 220px; border-radius: 14px; display: flex; flex-direction: column;
        align-items: center; justify-content: center; cursor: pointer; user-select: none;
        background: rgba(168, 85, 247, 0.12); border: 2px solid #a855f7;
        transition: background 0.08s, border-color 0.08s;
      ">
        <div id="rfx-msg" style="font-size:1.6rem; font-weight:800;">EN ATTENTE DE L'HÔTE</div>
        <div id="rfx-sub" style="color:#9ca3af; margin-top:6px;">Prépare ton doigt sur la souris...</div>
      </div>

      <button id="rfx-start" class="btn-primary hidden">LANCER UNE MANCHE</button>

      <div style="text-align:left;">
        <h3 style="margin-bottom:10px; color:#c084fc;">Classement de la manche</h3>
        <ul id="rfx-scores" class="players-list"></ul>
      </div>
    </div>
  `;

  const pad = container.querySelector("#rfx-pad");
  const msg = container.querySelector("#rfx-msg");
  const sub = container.querySelector("#rfx-sub");
  const btnStart = container.querySelector("#rfx-start");
  const scoresEl = container.querySelector("#rfx-scores");

  // Lancement par l'hôte
  btnStart.addEventListener("click", async () => {
    if (!ctx.isHost()) return;
    if (hostTimer) clearTimeout(hostTimer);

    const roundId = Date.now();
    await ctx.setData("", { phase: "waiting", roundId, results: null });

    // Délai aléatoire entre 2 et 5 secondes avant le flash
    const delay = 2000 + Math.random() * 3000;
    hostTimer = setTimeout(() => {
      ctx.updateData("", { phase: "go" });
    }, delay);
  });

  // Clic du joueur sur la zone
  pad.addEventListener("pointerdown", () => {
    if (hasClicked) return;

    if (currentPhase === "waiting") {
      hasClicked = true;
      ctx.setData(`results/${ctx.myId}`, {
        name: ctx.myPseudo,
        color: ctx.myColor,
        falseStart: true,
        ms: 99999
      });
    } else if (currentPhase === "go" && goTimestamp) {
      hasClicked = true;
      const ms = Math.round(performance.now() - goTimestamp);
      ctx.setData(`results/${ctx.myId}`, {
        name: ctx.myPseudo,
        color: ctx.myColor,
        falseStart: false,
        ms
      });
    }
  });

  // Écoute de l'état de la manche en temps réel
  ctx.listenData("", (data) => {
    const state = data || { phase: "idle" };
    currentPhase = state.phase;

    // Nouvelle manche détectée : on réinitialise le chrono local
    if (state.roundId && state.roundId !== localRoundId) {
      localRoundId = state.roundId;
      hasClicked = false;
      goTimestamp = null;
    }

    // Bouton visible uniquement pour l'hôte hors phase d'attente
    btnStart.classList.toggle("hidden", !ctx.isHost() || state.phase === "waiting");

    if (state.phase === "idle") {
      pad.style.background = "rgba(168, 85, 247, 0.12)";
      pad.style.borderColor = "#a855f7";
      msg.textContent = ctx.isHost() ? "PRÊT À LANCER ?" : "EN ATTENTE DE L'HÔTE...";
      sub.textContent = "Dès que la zone passe en cyan, clique le plus vite possible !";
    } else if (state.phase === "waiting") {
      pad.style.background = "rgba(244, 63, 94, 0.2)";
      pad.style.borderColor = "#f43f5e";
      msg.textContent = hasClicked ? "FAUX DÉPART !" : "ATTENDS LE FLASH...";
      sub.textContent = hasClicked ? "Trop impatient, tu es grillé." : "Ne clique surtout pas encore.";
    } else if (state.phase === "go") {
      if (!goTimestamp) goTimestamp = performance.now();
      pad.style.background = "rgba(34, 211, 238, 0.35)";
      pad.style.borderColor = "#22d3ee";
      msg.textContent = hasClicked ? "ENREGISTRÉ !" : "⚡ CLIQUE MAINTENANT ! ⚡";
      sub.textContent = hasClicked ? "Regarde le classement en dessous." : "GO GO GO !";
    }

    // Rendu du classement en direct
    const results = Object.values(state.results || {}).sort((a, b) => a.ms - b.ms);
    if (results.length === 0) {
      scoresEl.innerHTML = `<li style="color:#9ca3af; font-size:0.9rem;">Aucun clic enregistré pour cette manche.</li>`;
    } else {
      const medals = ["🥇", "🥈", "🥉"];
      scoresEl.innerHTML = results.map((r, i) => {
        const badge = r.falseStart ? "❌" : (medals[i] || `#${i + 1}`);
        const score = r.falseStart
          ? `<span style="color:#f43f5e; font-weight:700;">FAUX DÉPART</span>`
          : `<span style="color:#22d3ee; font-weight:700;">${r.ms} ms</span>`;
        return `
          <li class="player-item" style="--p-color:${r.color}">
            <span>${badge} ${ctx.esc(r.name)}</span>
            ${score}
          </li>`;
      }).join("");
    }
  });
}

export function unmount() {
  if (hostTimer) {
    clearTimeout(hostTimer);
    hostTimer = null;
  }
}
