// 👇 COLLE LE LIEN CSV PUBLIÉ DE TON ONGLET "Imposteur" (AmateursdeDplushub) 👇
const SHEET_CSV_URL = "COLLE_TON_LIEN_CSV_ICI";

// Exemples de secours tant que le lien Sheets n'est pas collé
const FALLBACK_WORDS = [
  { category: "Facile", civil: "Croissant", impostor: "Pain au chocolat" },
  { category: "Facile", civil: "Burger", impostor: "Tacos" },
  { category: "Moyen", civil: "Ski", impostor: "Snowboard" },
  { category: "Moyen", civil: "Guitare", impostor: "Violon" },
  { category: "Difficile", civil: "Paradoxe", impostor: "Oxymore" },
  { category: "AD+", civil: "Trail", impostor: "Marathon" },
  { category: "AD+", civil: "Escalade", impostor: "Via Ferrata" },
  { category: "Brainrot", civil: "Sigma", impostor: "Alpha" }
];

// Parseur CSV robuste (gère virgules et guillemets dans les cellules)
function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cell.trim());
        cell = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && next === "\n") i++;
        row.push(cell.trim());
        if (row.some((c) => c !== "")) rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== "")) rows.push(row);
  }

  // Fusionne la casse (ex: "brainrot" et "Brainrot" -> un seul bouton)
  const catLabels = new Map();
  return rows
    .slice(1) // Ignore la ligne d'en-tête
    .filter((r) => r[1]) // Exige au moins la colonne B (Civil)
    .map((r) => {
      const rawCat = (r[0] || "Général").trim();
      const key = rawCat.toLowerCase();
      if (!catLabels.has(key)) catLabels.set(key, rawCat);
      return {
        category: catLabels.get(key),
        civil: r[1].trim(),
        impostor: (r[2] || "").trim()
      };
    });
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function mount(container, ctx) {
  let wordsPool = [...FALLBACK_WORDS];
  let availableCategories = [];
  let selectedCategories = new Set();
  let sheetStatus = "Liste de secours active (lien Sheets non configuré)";

  let hostMode = "undercover"; // "undercover" (Civil vs Imposteur) ou "classic"
  let hostImpCount = 1;
  let hostShowCat = false; // Optionnel en mode classique (utile si c'est un thème, inutile si c'est "Difficile")
  let usedCivils = new Set();

  let currentRoundId = null;
  let wordRevealed = false;
  let latestState = null;

  function syncCategories() {
    availableCategories = [...new Set(wordsPool.map((w) => w.category))];
    // Retire les anciennes catégories supprimées du Sheet
    for (const c of [...selectedCategories]) {
      if (!availableCategories.includes(c)) selectedCategories.delete(c);
    }
    // Par défaut, tout sélectionner au premier chargement
    if (selectedCategories.size === 0) {
      availableCategories.forEach((c) => selectedCategories.add(c));
    }
  }

  function getEligibleWords(catFilter = null) {
    return wordsPool.filter((w) => {
      const inCat = catFilter ? w.category === catFilter : selectedCategories.has(w.category);
      if (!inCat) return false;
      if (hostMode === "undercover") return w.impostor !== "";
      return true;
    });
  }

  syncCategories();

  container.innerHTML = `
    <style>
      #imp-root { display: flex; flex-direction: column; gap: 18px; }
      .imp-box { display: flex; flex-direction: column; gap: 14px; }
      .imp-row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
      .imp-toggle {
        flex: 1; min-width: 160px; padding: 12px; border-radius: 10px;
        background: rgba(12, 12, 26, 0.9); border: 1px solid rgba(168, 85, 247, 0.35);
        color: #f3f4f6; text-align: left; transition: 0.15s;
      }
      .imp-toggle.active {
        border-color: #22d3ee; background: rgba(34, 211, 238, 0.14);
        box-shadow: 0 0 15px rgba(34, 211, 238, 0.2);
      }
      .imp-toggle strong { display: block; font-size: 0.95rem; margin-bottom: 3px; }
      .imp-toggle small { color: #9ca3af; font-size: 0.78rem; }

      .cat-grid { display: flex; flex-wrap: wrap; gap: 8px; }
      .cat-pill {
        padding: 8px 14px; border-radius: 99px; font-size: 0.86rem; font-weight: 600;
        background: rgba(12, 12, 26, 0.9); border: 1px solid rgba(255, 255, 255, 0.18);
        color: #9ca3af; transition: 0.15s; display: inline-flex; align-items: center; gap: 6px;
      }
      .cat-pill:hover { border-color: #c084fc; color: #f3f4f6; }
      .cat-pill.selected {
        background: rgba(168, 85, 247, 0.24); border-color: #c084fc;
        color: #ffffff; box-shadow: 0 0 12px rgba(168, 85, 247, 0.35);
      }
      .cat-count {
        font-size: 0.74rem; padding: 1px 6px; border-radius: 99px;
        background: rgba(255, 255, 255, 0.1); color: #22d3ee;
      }

      .secret-card {
        background: linear-gradient(145deg, rgba(22, 16, 42, 0.95), rgba(10, 10, 22, 0.98));
        border: 2px solid #a855f7; border-radius: 16px; padding: 26px 20px;
        text-align: center; cursor: pointer; user-select: none;
        box-shadow: 0 0 25px rgba(168, 85, 247, 0.2); transition: transform 0.15s;
      }
      .secret-card:hover { transform: scale(1.01); }
      .secret-word {
        font-size: 2rem; font-weight: 900; letter-spacing: 1px;
        color: #22d3ee; text-shadow: 0 0 16px rgba(34, 211, 238, 0.6); margin: 10px 0;
      }
      .secret-impostor {
        color: #f43f5e; text-shadow: 0 0 16px rgba(244, 63, 94, 0.65);
      }
      .order-chips { display: flex; flex-wrap: wrap; gap: 8px; }
      .order-chip {
        padding: 6px 12px; border-radius: 99px; font-size: 0.85rem; font-weight: 600;
        background: rgba(255, 255, 255, 0.06); border: 1px solid var(--c, #a855f7);
      }
      .order-chip.dead { opacity: 0.35; text-decoration: line-through; }

      .vote-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 12px;
      }
      .vote-btn {
        padding: 14px; border-radius: 12px; background: rgba(16, 16, 32, 0.9);
        border: 2px solid rgba(255, 255, 255, 0.12); color: white;
        font-weight: 700; display: flex; flex-direction: column; gap: 6px; align-items: center;
      }
      .vote-btn:hover:not(:disabled) { border-color: #c084fc; }
      .vote-btn.voted {
        border-color: #f43f5e; background: rgba(244, 63, 94, 0.2);
        box-shadow: 0 0 16px rgba(244, 63, 94, 0.35);
      }
      .vote-btn:disabled { opacity: 0.4; cursor: not-allowed; }
      .imp-status-pill {
        font-size: 0.8rem; padding: 6px 12px; border-radius: 8px;
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12);
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
      }
    </style>
    <div id="imp-root"></div>
  `;

  const root = container.querySelector("#imp-root");

  async function loadSheetWords() {
    if (!SHEET_CSV_URL || SHEET_CSV_URL.includes("COLLE_TON_LIEN")) {
      sheetStatus = `Liste de secours active (${FALLBACK_WORDS.length} mots) — colle ton lien CSV dans imposteur.js`;
      syncCategories();
      render();
      return;
    }

    sheetStatus = "Chargement du Google Sheet...";
    render();

    try {
      const sep = SHEET_CSV_URL.includes("?") ? "&" : "?";
      const res = await fetch(`${SHEET_CSV_URL}${sep}t=${Date.now()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const parsed = parseCSV(text);

      if (parsed.length === 0) throw new Error("Aucun mot trouvé en colonne B");

      wordsPool = parsed;
      syncCategories();
      sheetStatus = `✅ Sheet connecté : ${parsed.length} mots répartis dans ${availableCategories.length} catégorie(s)`;
    } catch (err) {
      wordsPool = [...FALLBACK_WORDS];
      syncCategories();
      sheetStatus = `⚠️ Erreur Sheet (${err.message}) — liste de secours utilisée`;
    }
    render();
  }

  async function startRound() {
    if (!ctx.isHost()) return;

    const currentPlayers = Object.values(ctx.getPlayers());
    if (currentPlayers.length < 2) {
      alert("Il faut au moins 2 joueurs connectés pour lancer !");
      return;
    }

    const eligible = getEligibleWords();
    if (eligible.length === 0) {
      alert("Aucun mot disponible dans les catégories sélectionnées pour ce mode !");
      return;
    }

    let fresh = eligible.filter((w) => !usedCivils.has(w.civil));
    if (fresh.length === 0) {
      usedCivils.clear();
      fresh = eligible;
    }
    const chosen = fresh[Math.floor(Math.random() * fresh.length)];
    usedCivils.add(chosen.civil);

    const maxImp = Math.max(1, Math.min(hostImpCount, Math.floor(currentPlayers.length / 2)));
    const shuffledIds = shuffle(currentPlayers.map((p) => p.id));
    const impostorIds = shuffledIds.slice(0, maxImp);
    const speakOrder = shuffle(currentPlayers.map((p) => p.id));

    const roster = {};
    currentPlayers.forEach((p) => {
      roster[p.id] = {
        id: p.id,
        name: p.name,
        color: p.color,
        alive: true,
        isImpostor: impostorIds.includes(p.id)
      };
    });

    await ctx.setData("", {
      roundId: Date.now(),
      phase: "playing",
      mode: hostMode,
      showCatToImpostor: hostShowCat,
      category: chosen.category,
      civilWord: chosen.civil,
      impostorWord: chosen.impostor || "",
      roster,
      speakOrder,
      votes: null,
      lastEliminated: null,
      winner: null
    });
  }

  async function resolveVotes() {
    if (!ctx.isHost() || !latestState) return;
    const roster = latestState.roster || {};
    const votes = latestState.votes || {};

    const tally = {};
    Object.values(votes).forEach((targetId) => {
      if (roster[targetId]?.alive) {
        tally[targetId] = (tally[targetId] || 0) + 1;
      }
    });

    const entries = Object.entries(tally).sort((a, b) => b[1] - a[1]);
    let eliminatedId = null;
    if (entries.length === 1 || (entries.length > 1 && entries[0][1] > entries[1][1])) {
      eliminatedId = entries[0][0];
    }

    const updatedRoster = JSON.parse(JSON.stringify(roster));
    if (eliminatedId && updatedRoster[eliminatedId]) {
      updatedRoster[eliminatedId].alive = false;
    }

    const aliveList = Object.values(updatedRoster).filter((p) => p.alive);
    const aliveImp = aliveList.filter((p) => p.isImpostor).length;
    const aliveCiv = aliveList.length - aliveImp;

    let winner = null;
    if (aliveImp === 0) winner = "civils";
    else if (aliveCiv <= aliveImp) winner = "impostors";

    await ctx.updateData("", {
      roster: updatedRoster,
      lastEliminated: eliminatedId,
      winner,
      phase: winner ? "ended" : "vote_result"
    });
  }

  function render() {
    const state = latestState || { phase: "setup" };
    const isHost = ctx.isHost();

    // --- PHASE 1 : CONFIGURATION ---
    if (!state.phase || state.phase === "setup") {
      const nbPlayers = Object.keys(ctx.getPlayers()).length;
      const eligibleCount = getEligibleWords().length;

      root.innerHTML = `
        <div class="card imp-box">
          <div class="imp-status-pill">
            <span>${ctx.esc(sheetStatus)}</span>
            <button id="imp-reload" class="btn-ghost" style="padding:4px 10px; font-size:0.78rem;">↻ Actualiser</button>
          </div>

          ${isHost ? `
            <h3 style="color:#c084fc;">Paramètres de la partie (${nbPlayers} joueur${nbPlayers > 1 ? "s" : ""})</h3>

            <div class="imp-row">
              <button class="imp-toggle ${hostMode === "undercover" ? "active" : ""}" data-mode="undercover">
                <strong>🎭 Civil vs Imposteur (Undercover)</strong>
                <small>L'imposteur reçoit le mot de la colonne C sans savoir qu'il est intrus.</small>
              </button>
              <button class="imp-toggle ${hostMode === "classic" ? "active" : ""}" data-mode="classic">
                <strong>🕵️ Imposteur Classique</strong>
                <small>L'imposteur n'a aucun mot et doit bluffer à l'instinct.</small>
              </button>
            </div>

            <div>
              <div class="imp-row" style="justify-content:space-between; margin-bottom:8px;">
                <label style="margin:0;">Catégories actives :</label>
                <div class="imp-row" style="gap:6px;">
                  <button id="cat-all" class="btn-ghost" style="padding:3px 9px; font-size:0.75rem;">Tout cocher</button>
                  <button id="cat-none" class="btn-ghost" style="padding:3px 9px; font-size:0.75rem;">Tout décocher</button>
                </div>
              </div>
              <div class="cat-grid">
                ${availableCategories.map((cat, idx) => {
                  const isSel = selectedCategories.has(cat);
                  const count = getEligibleWords(cat).length;
                  return `
                    <button class="cat-pill ${isSel ? "selected" : ""}" data-cat-idx="${idx}">
                      <span>${isSel ? "✓" : "+"} ${ctx.esc(cat)}</span>
                      <span class="cat-count">${count}</span>
                    </button>
                  `;
                }).join("")}
              </div>
            </div>

            <div class="imp-row" style="justify-content:space-between; margin-top:4px;">
              <label style="margin:0; display:flex; align-items:center; gap:8px; color:#f3f4f6;">
                Nombre d'imposteurs :
                <select id="imp-count" style="background:#0c0c1a; color:white; border:1px solid #a855f7; padding:6px 10px; border-radius:8px;">
                  <option value="1" ${hostImpCount === 1 ? "selected" : ""}>1 imposteur</option>
                  <option value="2" ${hostImpCount === 2 ? "selected" : ""}>2 imposteurs (4+ joueurs)</option>
                </select>
              </label>

              ${hostMode === "classic" ? `
                <label style="margin:0; display:flex; align-items:center; gap:8px; color:#f3f4f6; cursor:pointer;">
                  <input id="imp-hint" type="checkbox" ${hostShowCat ? "checked" : ""} />
                  Afficher la catégorie à l'imposteur
                </label>
              ` : ""}
            </div>

            <button id="imp-launch" class="btn-primary" ${eligibleCount === 0 ? "disabled" : ""}>
              ${eligibleCount > 0
                ? `LANCER LA MANCHE (${eligibleCount} mot${eligibleCount > 1 ? "s" : ""} dispo)`
                : "SÉLECTIONNE AU MOINS UNE CATÉGORIE"}
            </button>
          ` : `
            <div style="text-align:center; padding:30px 10px;">
              <div style="font-size:2.4rem; margin-bottom:10px;">🕵️</div>
              <h3>En attente de l'hôte...</h3>
              <p class="subtitle" style="margin-top:6px;">L'hôte choisit les catégories et prépare les rôles secrets.</p>
            </div>
          `}
        </div>
      `;

      root.querySelector("#imp-reload")?.addEventListener("click", loadSheetWords);
      if (isHost) {
        root.querySelectorAll("[data-mode]").forEach((b) => {
          b.addEventListener("click", () => { hostMode = b.dataset.mode; render(); });
        });
        root.querySelectorAll("[data-cat-idx]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const cat = availableCategories[Number(btn.dataset.catIdx)];
            if (selectedCategories.has(cat)) selectedCategories.delete(cat);
            else selectedCategories.add(cat);
            render();
          });
        });
        root.querySelector("#cat-all")?.addEventListener("click", () => {
          availableCategories.forEach((c) => selectedCategories.add(c));
          render();
        });
        root.querySelector("#cat-none")?.addEventListener("click", () => {
          selectedCategories.clear();
          render();
        });
        root.querySelector("#imp-count")?.addEventListener("change", (e) => {
          hostImpCount = Number(e.target.value);
        });
        root.querySelector("#imp-hint")?.addEventListener("change", (e) => {
          hostShowCat = e.target.checked;
        });
        root.querySelector("#imp-launch")?.addEventListener("click", startRound);
      }
      return;
    }

    const roster = state.roster || {};
    const me = roster[ctx.myId];
    const alivePlayers = Object.values(roster).filter((p) => p.alive);

    // --- PHASE 2 : MOT SECRET & DÉBAT ---
    if (state.phase === "playing") {
      let secretHTML = "";
      if (!me) {
        secretHTML = `<p style="color:#9ca3af;">Tu es spectateur sur cette manche.</p>`;
      } else if (!wordRevealed) {
        secretHTML = `
          <div style="font-size:2rem;">👁️</div>
          <div style="font-weight:700; font-size:1.15rem; margin-top:6px;">Clique ici pour révéler ton mot secret</div>
          <small style="color:#9ca3af;">Pack actif : ${ctx.esc(state.category)}</small>
        `;
      } else if (state.mode === "classic" && me.isImpostor) {
        secretHTML = `
          <div style="font-size:0.85rem; letter-spacing:2px; color:#fda4af;">TON RÔLE</div>
          <div class="secret-word secret-impostor">TU ES L'IMPOSTEUR 🕵️</div>
          <div style="color:#d1d5db;">${state.showCatToImpostor ? `Catégorie : <strong style="color:#22d3ee;">${ctx.esc(state.category)}</strong>` : "Aucun indice — improvise sur le vocal !"}</div>
        `;
      } else {
        const myWord = me.isImpostor ? state.impostorWord : state.civilWord;
        secretHTML = `
          <div style="font-size:0.85rem; letter-spacing:2px; color:#c084fc;">TON MOT SECRET</div>
          <div class="secret-word">${ctx.esc(myWord)}</div>
          <div style="color:#9ca3af;">Pack : <strong style="color:#f3f4f6;">${ctx.esc(state.category)}</strong></div>
        `;
      }

      const orderHTML = (state.speakOrder || []).map((pid, idx) => {
        const p = roster[pid];
        if (!p) return "";
        return `<span class="order-chip ${p.alive ? "" : "dead"}" style="--c:${p.color}">${idx + 1}. ${ctx.esc(p.name)}</span>`;
      }).join("");

      root.innerHTML = `
        <div class="secret-card" id="imp-secret-card">${secretHTML}</div>

        <div class="card imp-box">
          <h3>🎙️ Ordre de passage sur Discord</h3>
          <div class="order-chips">${orderHTML}</div>
          <p class="hint">Chacun lâche un indice à l'oral dans l'ordre, puis débattez avant de passer au vote.</p>

          ${isHost ? `
            <div class="imp-row" style="margin-top:6px;">
              <button id="imp-go-vote" class="btn-primary" style="flex:1;">🗳️ PASSER AU VOTE</button>
              <button id="imp-abort" class="btn-ghost">Changer de mot</button>
            </div>
          ` : `<p class="hint" style="color:#22d3ee;">L'hôte déclenchera le vote dès que le débat est terminé.</p>`}
        </div>
      `;

      root.querySelector("#imp-secret-card")?.addEventListener("click", () => {
        wordRevealed = !wordRevealed;
        render();
      });
      root.querySelector("#imp-go-vote")?.addEventListener("click", () => {
        ctx.updateData("", { phase: "voting", votes: null });
      });
      root.querySelector("#imp-abort")?.addEventListener("click", () => {
        ctx.setData("", { phase: "setup" });
      });
      return;
    }

    // --- PHASE 3 : VOTE ---
    if (state.phase === "voting") {
      const votes = state.votes || {};
      const myVote = votes[ctx.myId] || null;
      const canVote = me && me.alive;
      const totalVotes = Object.keys(votes).filter((vid) => roster[vid]?.alive).length;
      const allVoted = totalVotes >= alivePlayers.length;

      root.innerHTML = `
        <div class="card imp-box">
          <div class="panel-header">
            <h3>🗳️ Qui est l'imposteur ?</h3>
            <span class="role-badge">${totalVotes} / ${alivePlayers.length} ont voté</span>
          </div>
          <p class="hint">${canVote ? "Clique sur le joueur que tu veux sortir." : "Tu es éliminé ou spectateur, attends le verdict."}</p>

          <div class="vote-grid">
            ${alivePlayers.map((p) => {
              const isSelected = myVote === p.id;
              const isSelf = p.id === ctx.myId;
              const hasVotedTag = votes[p.id] ? "✅ a voté" : "⏳ réfléchit...";
              return `
                <button class="vote-btn ${isSelected ? "voted" : ""}" data-target="${p.id}" ${(!canVote || isSelf) ? "disabled" : ""}>
                  <span style="color:${p.color}; font-size:1.05rem;">${ctx.esc(p.name)}</span>
                  <small style="color:#9ca3af; font-weight:400;">${isSelf ? "(toi)" : hasVotedTag}</small>
                </button>
              `;
            }).join("")}
          </div>

          ${isHost ? `
            <button id="imp-close-vote" class="btn-primary" style="margin-top:8px; ${allVoted ? "background:linear-gradient(135deg,#10b981,#06b6d4);" : ""}">
              ${allVoted ? "✅ TOUT LE MONDE A VOTÉ — RÉVÉLER" : "CLÔTURER ET RÉVÉLER LES VOTES"}
            </button>
          ` : ""}
        </div>
      `;

      root.querySelectorAll(".vote-btn[data-target]").forEach((btn) => {
        btn.addEventListener("click", () => {
          ctx.setData(`votes/${ctx.myId}`, btn.dataset.target);
        });
      });
      root.querySelector("#imp-close-vote")?.addEventListener("click", resolveVotes);
      return;
    }

    // --- PHASE 4 & 5 : RÉSULTATS ---
    if (state.phase === "vote_result" || state.phase === "ended") {
      const elim = state.lastEliminated ? roster[state.lastEliminated] : null;
      const votes = state.votes || {};
      const isEnded = state.phase === "ended";

      const voteDetails = Object.entries(votes).map(([voterId, targetId]) => {
        const v = roster[voterId];
        const t = roster[targetId];
        if (!v || !t) return "";
        return `<li class="player-item" style="--p-color:${v.color}">
          <span><strong>${ctx.esc(v.name)}</strong> a voté contre <strong style="color:${t.color}">${ctx.esc(t.name)}</strong></span>
        </li>`;
      }).join("");

      const impostorsList = Object.values(roster).filter((p) => p.isImpostor).map((p) => ctx.esc(p.name)).join(", ");

      root.innerHTML = `
        <div class="card imp-box" style="text-align:center;">
          ${isEnded ? `
            <div class="badge" style="margin:0 auto;">FIN DE LA MANCHE</div>
            <h2 style="font-size:1.8rem; color:${state.winner === "civils" ? "#34d399" : "#f43f5e"};">
              ${state.winner === "civils" ? "🏆 VICTOIRE DES CIVILS !" : "😈 VICTOIRE DE L'IMPOSTEUR !"}
            </h2>
          ` : `<h2>Résultat du vote</h2>`}

          <div style="padding:14px; border-radius:12px; background:rgba(255,255,255,0.05);">
            ${elim ? `
              <p style="font-size:1.15rem;">
                <strong style="color:${elim.color};">${ctx.esc(elim.name)}</strong> a été éliminé(e) !
              </p>
              <p style="margin-top:6px; font-weight:700; color:${elim.isImpostor ? "#34d399" : "#f43f5e"};">
                ${elim.isImpostor ? "C'était bien un IMPOSTEUR 🕵️ !" : "Raté... C'était un CIVIL innocent !"}
              </p>
            ` : `<p style="font-size:1.1rem; color:#fbbf24;">⚖️ Égalité ! Personne n'est éliminé sur ce tour.</p>`}
          </div>

          ${isEnded ? `
            <div style="padding:16px; border-radius:12px; border:1px solid #a855f7; background:rgba(168,85,247,0.12); display:flex; flex-direction:column; gap:6px;">
              <div style="font-size:0.85rem; color:#9ca3af;">Catégorie : ${ctx.esc(state.category)}</div>
              <div>Mot des civils : <strong style="color:#22d3ee; font-size:1.2rem;">${ctx.esc(state.civilWord)}</strong></div>
              ${state.mode === "undercover" ? `<div>Mot de l'imposteur : <strong style="color:#f43f5e; font-size:1.2rem;">${ctx.esc(state.impostorWord)}</strong></div>` : ""}
              <div style="color:#d1d5db; margin-top:4px;">Imposteur(s) : <strong>${impostorsList}</strong></div>
            </div>
          ` : ""}

          ${voteDetails ? `
            <div style="text-align:left; margin-top:6px;">
              <h4 style="color:#9ca3af; margin-bottom:8px;">Détail des votes :</h4>
              <ul class="players-list">${voteDetails}</ul>
            </div>
          ` : ""}

          ${isHost ? (isEnded
            ? `<button id="imp-replay" class="btn-primary">🔄 REJOUER UNE MANCHE</button>`
            : `<button id="imp-continue" class="btn-primary">▶️ CONTINUER LA PARTIE (TOUR SUIVANT)</button>`
          ) : `<p class="hint">En attente de l'hôte...</p>`}
        </div>
      `;

      root.querySelector("#imp-replay")?.addEventListener("click", () => {
        ctx.setData("", { phase: "setup" });
      });
      root.querySelector("#imp-continue")?.addEventListener("click", () => {
        ctx.updateData("", { phase: "playing", votes: null, lastEliminated: null });
      });
    }
  }

  ctx.listenData("", (data) => {
    latestState = data;
    if (data?.roundId && data.roundId !== currentRoundId) {
      currentRoundId = data.roundId;
      wordRevealed = false;
    }
    render();
  });

  loadSheetWords();
}

export function unmount() {}
