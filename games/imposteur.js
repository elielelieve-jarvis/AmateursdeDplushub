// Lien CSV publié de l'onglet "Imposteur" (AmateursdeDplushub)
const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vT4LWHM3O6ZfApnqkWHXrUUUo1po4Ex-tN4pBRuh78ii8zl7pcvUiaNooxLeqPJ_V0uGE-QAER22PuY/pub?gid=0&single=true&output=csv";

// Secours utilisé uniquement si le Sheet est injoignable
const FALLBACK_WORDS = [
  { category: "Facile", civil: "Croissant", impostor: "Chocolatine" },
  { category: "Facile", civil: "Burger", impostor: "Tacos" },
  { category: "Moyen", civil: "Ski", impostor: "Snowboard" },
  { category: "Difficile", civil: "Paradoxe", impostor: "Oxymore" },
  { category: "AD+", civil: "Trail", impostor: "Marathon" },
  { category: "Brainrot", civil: "Sigma", impostor: "GigaChad" },
  { category: "WTF", civil: "Pet silencieux", impostor: "Pet foireux" }
];

// Parseur CSV (gère virgules et guillemets dans les cellules)
function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ",") { row.push(cell.trim()); cell = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && next === "\n") i++;
        row.push(cell.trim());
        if (row.some((c) => c !== "")) rows.push(row);
        row = []; cell = "";
      } else cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== "")) rows.push(row);
  }

  const catLabels = new Map();
  return rows
    .slice(1)
    .filter((r) => r[1] && r[2]) // Exige Civil (col B) ET Imposteur (col C)
    .map((r) => {
      const rawCat = (r[0] || "Général").trim();
      const key = rawCat.toLowerCase();
      if (!catLabels.has(key)) catLabels.set(key, rawCat);
      return {
        category: catLabels.get(key),
        civil: r[1].trim(),
        impostor: r[2].trim()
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

// Comparaison souple pour Mr. White (ignore majuscules, accents, articles, pluriels basiques)
function normalizeWord(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’\-_.,!?]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripFrenchArticle(s) {
  return s.replace(/^(le|la|les|l|un|une|des|du|de la|de l)\s+/i, "").trim();
}

function isWordMatch(guess, target) {
  const g = normalizeWord(guess);
  const t = normalizeWord(target);
  if (!g || !t) return false;
  if (g === t) return true;
  const gClean = stripFrenchArticle(g);
  const tClean = stripFrenchArticle(t);
  if (gClean === tClean) return true;
  const sing = (w) => w.replace(/[sx]$/g, "");
  return sing(gClean) === sing(tClean);
}

// Vérifie qui a gagné après élimination
function computeWinner(roster) {
  const alive = Object.values(roster).filter((p) => p.alive);
  const aliveCiv = alive.filter((p) => p.role === "civil").length;
  const aliveImp = alive.filter((p) => p.role === "impostor").length;
  const aliveWhite = alive.filter((p) => p.role === "white").length;
  const aliveIntruders = aliveImp + aliveWhite;

  if (aliveIntruders === 0) return "civils";
  if (aliveCiv <= 1) {
    if (aliveImp > 0 && aliveWhite > 0) return "intruders";
    if (aliveImp > 0) return "impostors";
    return "mr_white_survive";
  }
  return null;
}

let activeCleanup = null;

export function mount(container, ctx) {
  let wordsPool = [...FALLBACK_WORDS];
  let availableCategories = [];
  let selectedCategories = new Set();
  let sheetStatus = "Chargement du Google Sheet...";

  let hostImpCount = 1;
  let hostWhiteCount = 0;
  let usedCivils = new Set();

  let currentRoundId = null;
  let wordRevealed = false;
  let latestState = null;
  let draftClue = "";
  let draftWhiteGuess = "";
  let autoResolveTimer = null;
  let autoResolvedKey = null;

  function syncCategories() {
    availableCategories = [...new Set(wordsPool.map((w) => w.category))];
    for (const c of [...selectedCategories]) {
      if (!availableCategories.includes(c)) selectedCategories.delete(c);
    }
    if (selectedCategories.size === 0) {
      availableCategories.forEach((c) => selectedCategories.add(c));
    }
  }

  function getEligibleWords(catFilter = null) {
    return wordsPool.filter((w) => {
      const inCat = catFilter ? w.category === catFilter : selectedCategories.has(w.category);
      return inCat && w.civil && w.impostor;
    });
  }

  function getMaxIntruders(nbPlayers) {
    if (nbPlayers <= 1) return 0;
    if (nbPlayers <= 3) return 1;
    return Math.floor(nbPlayers / 2);
  }

  function clampRoleCounts(nbPlayers) {
    const maxTotal = getMaxIntruders(nbPlayers);
    if (maxTotal === 0) return;

    while (hostImpCount + hostWhiteCount > maxTotal) {
      if (hostWhiteCount > 0) hostWhiteCount--;
      else if (hostImpCount > 0) hostImpCount--;
    }
    if (hostImpCount + hostWhiteCount === 0) {
      hostImpCount = 1;
    }
  }

  function getCluesList(state, playerId) {
    const raw = state?.clues?.[playerId];
    if (!raw) return [];
    return Object.values(raw).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  }

  function avatarMarkup(avatar, color, size = 38) {
    const src = ctx.safeAvatar ? ctx.safeAvatar(avatar) : "";
    if (!src) return "";
    return `<img src="${src}" alt="" style="width:${size}px;height:${size}px;border-radius:10px;border:2px solid ${color};object-fit:cover;background:#0b0d18;flex-shrink:0;" />`;
  }

  // Logo avatar d'un votant affiché dans la case du suspect
  function voterAvatarChip(voter, isLocked) {
    const src = ctx.safeAvatar ? ctx.safeAvatar(voter.avatar) : "";
    const borderCol = isLocked ? "#22c55e" : voter.color;
    const statusTxt = isLocked ? "vote validé" : "en cours de choix";
    const inner = src
      ? `<img src="${src}" alt="${ctx.esc(voter.name)}" class="voter-av-img" />`
      : `<span class="voter-av-fallback" style="background:${voter.color};">${ctx.esc(voter.name.slice(0, 2).toUpperCase())}</span>`;

    return `
      <span class="voter-av-chip ${isLocked ? "locked" : ""}" style="--v-col:${borderCol};" title="${ctx.esc(voter.name)} (${statusTxt})">
        ${inner}
        ${isLocked ? `<span class="voter-av-check">✓</span>` : ""}
      </span>
    `;
  }

  syncCategories();

  container.innerHTML = `
    <style>
      #imp-root { display: flex; flex-direction: column; gap: 18px; }
      .imp-box { display: flex; flex-direction: column; gap: 14px; }
      .imp-row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }

      .imp-status-pill {
        font-size: 0.8rem; padding: 6px 12px; border-radius: 9px;
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12);
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
      }

      /* Sélecteurs de rôles */
      .roles-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px;
      }
      .role-card {
        background: rgba(8, 11, 22, 0.92);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 12px; padding: 14px;
        display: flex; flex-direction: column; gap: 10px;
      }
      .role-card-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .role-stepper { display: flex; align-items: center; gap: 8px; }
      .step-btn {
        width: 30px; height: 30px; border-radius: 8px;
        border: 1px solid rgba(251, 86, 7, 0.5);
        background: rgba(251, 86, 7, 0.14); color: #ffb703;
        font-size: 1.05rem; font-weight: 800;
      }
      .step-btn:hover:not(:disabled) { background: #fb5607; color: #fff; }
      .step-btn:disabled { opacity: 0.3; cursor: not-allowed; }
      .step-val { min-width: 22px; text-align: center; font-weight: 900; font-size: 1.15rem; }

      .role-summary {
        display: flex; gap: 10px; flex-wrap: wrap;
        padding: 10px 14px; border-radius: 10px;
        background: rgba(0, 212, 255, 0.07);
        border: 1px solid rgba(0, 212, 255, 0.25);
        font-size: 0.88rem; font-weight: 700;
      }

      /* Catégories */
      .cat-grid { display: flex; flex-wrap: wrap; gap: 8px; }
      .cat-pill {
        padding: 8px 14px; border-radius: 99px; font-size: 0.86rem; font-weight: 600;
        background: rgba(12, 12, 26, 0.9); border: 1px solid rgba(255, 255, 255, 0.18);
        color: #94a3b8; transition: 0.15s; display: inline-flex; align-items: center; gap: 6px;
      }
      .cat-pill:hover { border-color: #fb5607; color: #f8fafc; }
      .cat-pill.selected {
        background: rgba(251, 86, 7, 0.22); border-color: #fb5607;
        color: #ffffff; box-shadow: 0 0 12px rgba(251, 86, 7, 0.32);
      }
      .cat-count {
        font-size: 0.74rem; padding: 1px 6px; border-radius: 99px;
        background: rgba(255, 255, 255, 0.12); color: #ffb703;
      }

      /* Carte mot secret */
      .secret-card {
        background:
          linear-gradient(145deg, rgba(16, 18, 36, 0.96), rgba(9, 11, 22, 0.98)) padding-box,
          linear-gradient(135deg, #ffb703, #fb5607, #ff006e, #00d4ff) border-box;
        border: 2px solid transparent; border-radius: 16px; padding: 20px;
        text-align: center; cursor: pointer; user-select: none;
        box-shadow: 0 0 24px rgba(251, 86, 7, 0.18); transition: transform 0.15s;
      }
      .secret-card:hover { transform: scale(1.01); }
      .secret-word {
        font-size: 2rem; font-weight: 900; letter-spacing: 1px;
        color: #00d4ff; text-shadow: 0 0 16px rgba(0, 212, 255, 0.55); margin: 8px 0;
      }
      .secret-white {
        color: #f8fafc; text-shadow: 0 0 18px rgba(255, 255, 255, 0.75);
      }

      /* Zone de tour en cours */
      .turn-banner {
        display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;
        padding: 12px 16px; border-radius: 12px;
        background: rgba(251, 86, 7, 0.12); border: 1px solid rgba(251, 86, 7, 0.45);
      }
      .turn-banner.my-turn {
        background: rgba(0, 212, 255, 0.14); border-color: #00d4ff;
        box-shadow: 0 0 18px rgba(0, 212, 255, 0.25);
      }

      .clue-form {
        display: flex; gap: 10px; flex-wrap: wrap; align-items: stretch;
        padding: 14px; border-radius: 12px;
        background: rgba(0, 212, 255, 0.08); border: 1.5px solid #00d4ff;
      }
      .clue-form input { flex: 1; min-width: 190px; }

      /* Plateau des cartes joueurs + mots écrits */
      .board-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(225px, 1fr)); gap: 12px;
      }
      .player-board-card {
        background: rgba(8, 11, 22, 0.92);
        border: 1.5px solid rgba(255, 255, 255, 0.12);
        border-top: 3px solid var(--p-color, #00d4ff);
        border-radius: 14px; padding: 12px;
        display: flex; flex-direction: column; gap: 10px;
        transition: 0.15s;
      }
      .player-board-card.active-speaker {
        border-color: #00d4ff;
        box-shadow: 0 0 20px rgba(0, 212, 255, 0.28);
        transform: translateY(-2px);
      }
      .player-board-card.dead { opacity: 0.42; filter: grayscale(0.7); }

      .pb-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .pb-identity { display: flex; align-items: center; gap: 9px; min-width: 0; }
      .pb-name { font-weight: 800; font-size: 0.96rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .pb-badge {
        font-size: 0.7rem; font-weight: 800; padding: 2px 7px; border-radius: 99px; flex-shrink: 0;
      }
      .pb-badge-turn { background: rgba(0, 212, 255, 0.2); color: #00d4ff; border: 1px solid #00d4ff; }
      .pb-badge-dead { background: rgba(255, 0, 110, 0.2); color: #ff7eb3; }

      .clues-list { display: flex; flex-wrap: wrap; gap: 6px; min-height: 28px; align-items: flex-start; }
      .clue-tag {
        font-size: 0.84rem; font-weight: 700; padding: 4px 10px; border-radius: 8px;
        background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.14);
        color: #f8fafc; word-break: break-word;
      }
      .clue-tag small { color: #94a3b8; font-weight: 600; margin-right: 4px; font-size: 0.72rem; }
      .clue-empty { font-size: 0.78rem; color: #64748b; font-style: italic; }

      /* === VOTE LIVE VISUEL (AVATARS + COMPTEUR + VERT VALIDÉ) === */
      .vote-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(235px, 1fr)); gap: 12px;
      }
      .vote-btn {
        padding: 13px; border-radius: 14px; background: rgba(12, 15, 28, 0.94);
        border: 2px solid rgba(255, 255, 255, 0.14); color: white;
        text-align: left; display: flex; flex-direction: column; gap: 10px;
        transition: border-color 0.15s, background 0.15s, box-shadow 0.15s, transform 0.12s;
      }
      .vote-btn:hover:not(:disabled) { border-color: #fb5607; transform: translateY(-2px); }
      .vote-btn.voted {
        border-color: #ff006e; background: rgba(255, 0, 110, 0.14);
        box-shadow: 0 0 18px rgba(255, 0, 110, 0.3);
      }
      /* Joueur ayant validé son vote -> apparaît en VERT */
      .vote-btn.player-validated {
        border-color: #22c55e;
        background: linear-gradient(155deg, rgba(34, 197, 94, 0.2), rgba(10, 22, 18, 0.94));
        box-shadow: 0 0 20px rgba(34, 197, 94, 0.28);
      }
      .vote-btn.player-validated.voted {
        border-color: #22c55e;
        box-shadow: 0 0 0 2px rgba(255, 0, 110, 0.75), 0 0 22px rgba(34, 197, 94, 0.35);
      }
      .vote-btn:disabled { cursor: default; opacity: 0.92; }

      .vote-state-pill {
        font-size: 0.7rem; font-weight: 800; padding: 3px 8px; border-radius: 99px; flex-shrink: 0;
        background: rgba(255, 255, 255, 0.07); color: #94a3b8; border: 1px solid rgba(255, 255, 255, 0.14);
      }
      .vote-state-pill.ready {
        background: rgba(34, 197, 94, 0.22); color: #4ade80; border-color: #22c55e;
      }
      .vote-state-pill.picking {
        background: rgba(250, 204, 21, 0.16); color: #facc15; border-color: rgba(250, 204, 21, 0.5);
      }

      /* Zone des votes reçus (compteur + avatars des votants) */
      .voters-tray {
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
        padding: 8px 10px; border-radius: 10px;
        background: rgba(4, 7, 16, 0.72); border: 1px solid rgba(255, 255, 255, 0.1);
        min-height: 44px;
      }
      .voters-tray.has-votes {
        background: rgba(255, 0, 110, 0.1); border-color: rgba(255, 0, 110, 0.38);
      }
      .voters-avatars { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
      .vote-count-badge {
        font-size: 0.78rem; font-weight: 900; padding: 3px 9px; border-radius: 99px;
        background: rgba(255, 255, 255, 0.08); color: #94a3b8; white-space: nowrap;
      }
      .vote-count-badge.hot {
        background: #ff006e; color: #ffffff; box-shadow: 0 0 12px rgba(255, 0, 110, 0.55);
      }

      .voter-av-chip {
        position: relative; width: 32px; height: 32px; border-radius: 50%;
        border: 2px solid var(--v-col, #00d4ff); display: inline-flex;
        align-items: center; justify-content: center; background: #0b0d18;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
      }
      .voter-av-chip.locked {
        border-color: #22c55e; box-shadow: 0 0 10px rgba(34, 197, 94, 0.65);
      }
      .voter-av-img {
        width: 100%; height: 100%; border-radius: 50%; object-fit: cover; display: block;
      }
      .voter-av-fallback {
        width: 100%; height: 100%; border-radius: 50%; display: flex; align-items: center;
        justify-content: center; font-size: 0.68rem; font-weight: 900; color: #fff;
      }
      .voter-av-check {
        position: absolute; bottom: -3px; right: -3px; width: 14px; height: 14px;
        border-radius: 50%; background: #22c55e; color: #052e16;
        font-size: 0.62rem; font-weight: 900; display: flex; align-items: center; justify-content: center;
        border: 1.5px solid #090b14;
      }

      .vote-confirm-bar {
        display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;
        padding: 12px 14px; border-radius: 12px;
        background: rgba(15, 23, 42, 0.85); border: 1.5px solid rgba(255, 255, 255, 0.16);
      }
      .vote-confirm-bar.confirmed {
        background: rgba(34, 197, 94, 0.14); border-color: #22c55e;
      }

      /* Boîte Mr. White */
      .white-guess-box {
        padding: 20px; border-radius: 14px;
        background: linear-gradient(145deg, rgba(30, 41, 59, 0.92), rgba(15, 23, 42, 0.96));
        border: 2px solid #ffffff;
        box-shadow: 0 0 28px rgba(255, 255, 255, 0.22);
        display: flex; flex-direction: column; gap: 12px; text-align: center;
      }
    </style>
    <div id="imp-root"></div>
  `;

  const root = container.querySelector("#imp-root");

  async function loadSheetWords() {
    sheetStatus = "Chargement du Google Sheet...";
    render();

    try {
      const sep = SHEET_CSV_URL.includes("?") ? "&" : "?";
      let res = await fetch(`${SHEET_CSV_URL}${sep}t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) {
        res = await fetch(SHEET_CSV_URL, { cache: "no-store" });
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const parsed = parseCSV(text);

      if (parsed.length === 0) throw new Error("Aucune paire Civil + Imposteur trouvée (colonnes B et C)");

      wordsPool = parsed;
      selectedCategories.clear();
      syncCategories();
      sheetStatus = `✅ Sheet connecté : ${parsed.length} paires réparties dans ${availableCategories.length} thème(s)`;
    } catch (err) {
      wordsPool = [...FALLBACK_WORDS];
      syncCategories();
      sheetStatus = `⚠️ Erreur Sheet (${err.message}) — liste de secours utilisée`;
    }
    render();
  }

  // Lancement de la partie par l'hôte
  async function startRound() {
    if (!ctx.isHost()) return;

    const currentPlayers = Object.values(ctx.getPlayers());
    if (currentPlayers.length < 2) {
      alert("Il faut au moins 2 joueurs connectés pour lancer !");
      return;
    }

    clampRoleCounts(currentPlayers.length);

    const eligible = getEligibleWords();
    if (eligible.length === 0) {
      alert("Aucune paire disponible dans les thèmes sélectionnés !");
      return;
    }

    let fresh = eligible.filter((w) => !usedCivils.has(w.civil));
    if (fresh.length === 0) {
      usedCivils.clear();
      fresh = eligible;
    }
    const chosen = fresh[Math.floor(Math.random() * fresh.length)];
    usedCivils.add(chosen.civil);

    const shuffledIds = shuffle(currentPlayers.map((p) => p.id));
    const impostorIds = new Set(shuffledIds.slice(0, hostImpCount));
    const whiteIds = new Set(shuffledIds.slice(hostImpCount, hostImpCount + hostWhiteCount));

    const roster = {};
    currentPlayers.forEach((p) => {
      let role = "civil";
      if (impostorIds.has(p.id)) role = "impostor";
      else if (whiteIds.has(p.id)) role = "white";

      roster[p.id] = {
        id: p.id,
        name: p.name,
        color: p.color,
        avatar: p.avatar || "",
        alive: true,
        role
      };
    });

    // Mr. White ne commence jamais en premier si possible
    const speakOrder = shuffle(currentPlayers.map((p) => p.id));
    if (roster[speakOrder[0]]?.role === "white") {
      const nonWhiteIdx = speakOrder.findIndex((id) => roster[id]?.role !== "white");
      if (nonWhiteIdx > 0) {
        [speakOrder[0], speakOrder[nonWhiteIdx]] = [speakOrder[nonWhiteIdx], speakOrder[0]];
      }
    }

    autoResolvedKey = null;
    clearTimeout(autoResolveTimer);

    await ctx.setData("", {
      roundId: Date.now(),
      phase: "playing",
      category: chosen.category,
      civilWord: chosen.civil,
      impostorWord: chosen.impostor,
      roster,
      speakOrder,
      turnCursor: 0,
      roundNumber: 1,
      completedFullRound: false,
      clues: null,
      votes: null,
      voteLocked: null,
      lastEliminated: null,
      guessingWhiteId: null,
      lastMrWhiteAttempt: null,
      winner: null
    });
  }

  // Envoi d'un indice par le joueur dont c'est le tour
  async function submitClue(rawWord) {
    if (!latestState || latestState.phase !== "playing") return;
    const word = rawWord.trim();
    if (!word) return;

    const roster = latestState.roster || {};
    const me = roster[ctx.myId];
    if (!me || !me.alive) return;

    const aliveOrder = (latestState.speakOrder || []).filter((id) => roster[id]?.alive);
    const currentSpeakerId = aliveOrder[latestState.turnCursor % aliveOrder.length];
    if (currentSpeakerId !== ctx.myId) return;

    if (me.role !== "white") {
      const mySecret = me.role === "impostor" ? latestState.impostorWord : latestState.civilWord;
      if (isWordMatch(word, mySecret)) {
        alert("Interdit d'écrire ton propre mot secret !");
        return;
      }
    }

    const clueKey = `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nextRawCursor = (latestState.turnCursor || 0) + 1;
    const finishedLap = nextRawCursor >= aliveOrder.length;

    draftClue = "";
    await ctx.updateData("", {
      [`clues/${ctx.myId}/${clueKey}`]: {
        word,
        round: latestState.roundNumber || 1,
        ts: Date.now()
      },
      turnCursor: finishedLap ? 0 : nextRawCursor,
      roundNumber: (latestState.roundNumber || 1) + (finishedLap ? 1 : 0),
      completedFullRound: Boolean(latestState.completedFullRound || finishedLap)
    });
  }

  async function skipCurrentTurn() {
    if (!ctx.isHost() || !latestState || latestState.phase !== "playing") return;
    const roster = latestState.roster || {};
    const aliveOrder = (latestState.speakOrder || []).filter((id) => roster[id]?.alive);
    if (aliveOrder.length === 0) return;

    const nextRawCursor = (latestState.turnCursor || 0) + 1;
    const finishedLap = nextRawCursor >= aliveOrder.length;

    await ctx.updateData("", {
      turnCursor: finishedLap ? 0 : nextRawCursor,
      roundNumber: (latestState.roundNumber || 1) + (finishedLap ? 1 : 0),
      completedFullRound: Boolean(latestState.completedFullRound || finishedLap)
    });
  }

  async function resolveVotes() {
    if (!ctx.isHost() || !latestState || latestState.phase !== "voting") return;
    clearTimeout(autoResolveTimer);

    const roster = latestState.roster || {};
    const votes = latestState.votes || {};

    const tally = {};
    Object.entries(votes).forEach(([voterId, targetId]) => {
      if (roster[voterId]?.alive && roster[targetId]?.alive) {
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

    if (eliminatedId && updatedRoster[eliminatedId]?.role === "white") {
      await ctx.updateData("", {
        roster: updatedRoster,
        voteLocked: null,
        lastEliminated: eliminatedId,
        guessingWhiteId: eliminatedId,
        lastMrWhiteAttempt: null,
        phase: "mr_white_guess"
      });
      return;
    }

    const winner = computeWinner(updatedRoster);
    await ctx.updateData("", {
      roster: updatedRoster,
      voteLocked: null,
      lastEliminated: eliminatedId,
      guessingWhiteId: null,
      lastMrWhiteAttempt: null,
      winner,
      phase: winner ? "ended" : "vote_result"
    });
  }

  async function submitMrWhiteGuess(rawGuess, forcedSkip = false) {
    if (!latestState || latestState.phase !== "mr_white_guess") return;
    const whitePlayer = latestState.roster?.[latestState.guessingWhiteId];
    if (!whitePlayer) return;

    const guess = forcedSkip ? "" : rawGuess.trim();
    if (!forcedSkip && !guess) return;

    const success = !forcedSkip && isWordMatch(guess, latestState.civilWord);
    draftWhiteGuess = "";

    const attempt = {
      name: whitePlayer.name,
      guess: forcedSkip ? "(abandon)" : guess,
      success
    };

    if (success) {
      await ctx.updateData("", {
        phase: "ended",
        winner: "mr_white_guess",
        guessingWhiteId: null,
        lastMrWhiteAttempt: attempt
      });
    } else {
      const winner = computeWinner(latestState.roster || {});
      await ctx.updateData("", {
        phase: winner ? "ended" : "vote_result",
        winner,
        guessingWhiteId: null,
        lastMrWhiteAttempt: attempt
      });
    }
  }

  function render() {
    const state = latestState || { phase: "setup" };
    const isHost = ctx.isHost();

    // PHASE 1 : CONFIGURATION
    if (!state.phase || state.phase === "setup") {
      const nbPlayers = Object.keys(ctx.getPlayers()).length;
      clampRoleCounts(nbPlayers);

      const maxIntruders = getMaxIntruders(nbPlayers);
      const totalIntruders = hostImpCount + hostWhiteCount;
      const civilCount = Math.max(0, nbPlayers - totalIntruders);
      const eligibleCount = getEligibleWords().length;
      const canLaunch = nbPlayers >= 2 && totalIntruders >= 1 && civilCount >= 1 && eligibleCount > 0;

      root.innerHTML = `
        <div class="card imp-box">
          <div class="imp-status-pill">
            <span>${ctx.esc(sheetStatus)}</span>
            <button id="imp-reload" class="btn-ghost" style="padding:4px 10px; font-size:0.78rem;">↻ Actualiser</button>
          </div>

          ${isHost ? `
            <h3 style="color:#ffb703;">Composition des rôles</h3>

            <div class="roles-grid">
              <div class="role-card">
                <div class="role-card-top">
                  <div>
                    <strong>🕵️ Imposteur(s)</strong>
                    <div style="font-size:0.76rem; color:#94a3b8;">Ont un mot proche des Civils</div>
                  </div>
                  <div class="role-stepper">
                    <button type="button" class="step-btn" id="imp-minus" ${hostImpCount <= 0 || (hostImpCount === 1 && hostWhiteCount === 0) ? "disabled" : ""}>−</button>
                    <span class="step-val" style="color:#ff006e;">${hostImpCount}</span>
                    <button type="button" class="step-btn" id="imp-plus" ${totalIntruders >= maxIntruders ? "disabled" : ""}>+</button>
                  </div>
                </div>
              </div>

              <div class="role-card">
                <div class="role-card-top">
                  <div>
                    <strong>👻 Mr. White</strong>
                    <div style="font-size:0.76rem; color:#94a3b8;">Aucun mot — doit deviner s'il sort</div>
                  </div>
                  <div class="role-stepper">
                    <button type="button" class="step-btn" id="white-minus" ${hostWhiteCount <= 0 || (hostWhiteCount === 1 && hostImpCount === 0) ? "disabled" : ""}>−</button>
                    <span class="step-val" style="color:#ffffff;">${hostWhiteCount}</span>
                    <button type="button" class="step-btn" id="white-plus" ${totalIntruders >= maxIntruders ? "disabled" : ""}>+</button>
                  </div>
                </div>
              </div>
            </div>

            <div class="role-summary">
              <span style="color:#00d4ff;">👤 ${civilCount} Civil${civilCount > 1 ? "s" : ""}</span>
              <span>•</span>
              <span style="color:#ff006e;">🕵️ ${hostImpCount} Imposteur${hostImpCount > 1 ? "s" : ""}</span>
              <span>•</span>
              <span style="color:#f8fafc;">👻 ${hostWhiteCount} Mr. White</span>
              <span style="margin-left:auto; color:#94a3b8; font-weight:600;">(${nbPlayers} joueur${nbPlayers > 1 ? "s" : ""} dans la room)</span>
            </div>

            <div>
              <div class="imp-row" style="justify-content:space-between; margin-bottom:8px;">
                <label style="margin:0;">Thèmes actifs :</label>
                <div class="imp-row" style="gap:6px;">
                  <button type="button" id="cat-all" class="btn-ghost" style="padding:3px 9px; font-size:0.75rem;">Tout cocher</button>
                  <button type="button" id="cat-none" class="btn-ghost" style="padding:3px 9px; font-size:0.75rem;">Tout décocher</button>
                </div>
              </div>
              <div class="cat-grid">
                ${availableCategories.map((cat, idx) => {
                  const isSel = selectedCategories.has(cat);
                  const count = getEligibleWords(cat).length;
                  return `
                    <button type="button" class="cat-pill ${isSel ? "selected" : ""}" data-cat-idx="${idx}">
                      <span>${isSel ? "✓" : "+"} ${ctx.esc(cat)}</span>
                      <span class="cat-count">${count}</span>
                    </button>
                  `;
                }).join("")}
              </div>
            </div>

            <button type="button" id="imp-launch" class="btn-primary" ${canLaunch ? "" : "disabled"}>
              ${nbPlayers < 2
                ? "ATTENDS AU MOINS 2 JOUEURS POUR LANCER"
                : (eligibleCount === 0
                    ? "SÉLECTIONNE AU MOINS UN THÈME"
                    : `LANCER LA MANCHE (${eligibleCount} paires dispo)`)}
            </button>
          ` : `
            <div style="text-align:center; padding:28px 10px;">
              <div style="font-size:2.4rem; margin-bottom:10px;">🕵️</div>
              <h3>En attente de l'hôte...</h3>
              <p class="subtitle" style="margin-top:6px;">L'hôte choisit le nombre d'Imposteurs, de Mr. White et les thèmes.</p>
            </div>
          `}
        </div>
      `;

      root.querySelector("#imp-reload")?.addEventListener("click", loadSheetWords);
      if (isHost) {
        root.querySelector("#imp-minus")?.addEventListener("click", () => {
          if (hostImpCount > 0 && hostImpCount + hostWhiteCount > 1) { hostImpCount--; render(); }
        });
        root.querySelector("#imp-plus")?.addEventListener("click", () => {
          if (hostImpCount + hostWhiteCount < maxIntruders) { hostImpCount++; render(); }
        });
        root.querySelector("#white-minus")?.addEventListener("click", () => {
          if (hostWhiteCount > 0 && hostImpCount + hostWhiteCount > 1) { hostWhiteCount--; render(); }
        });
        root.querySelector("#white-plus")?.addEventListener("click", () => {
          if (hostImpCount + hostWhiteCount < maxIntruders) { hostWhiteCount++; render(); }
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
        root.querySelector("#imp-launch")?.addEventListener("click", startRound);
      }
      return;
    }

    const roster = state.roster || {};
    const me = roster[ctx.myId];
    const alivePlayers = Object.values(roster).filter((p) => p.alive);

    // PHASE 2 : MOT SECRET + INDICES TOUR PAR TOUR
    if (state.phase === "playing") {
      const aliveOrder = (state.speakOrder || []).filter((id) => roster[id]?.alive);
      const currentSpeakerId = aliveOrder.length > 0
        ? aliveOrder[(state.turnCursor || 0) % aliveOrder.length]
        : null;
      const currentSpeaker = currentSpeakerId ? roster[currentSpeakerId] : null;
      const isMyTurn = currentSpeakerId === ctx.myId;

      let secretHTML = "";
      if (!me) {
        secretHTML = `<p style="color:#94a3b8;">Tu as rejoint en cours de manche (spectateur).</p>`;
      } else if (!wordRevealed) {
        secretHTML = `
          <div style="font-size:1.7rem;">👁️</div>
          <div style="font-weight:800; font-size:1.1rem; margin-top:4px;">Clique pour afficher ton mot secret</div>
          <small style="color:#94a3b8;">Thème : ${ctx.esc(state.category)}</small>
        `;
      } else if (me.role === "white") {
        secretHTML = `
          <div style="font-size:0.8rem; letter-spacing:2px; color:#ffb703;">TON RÔLE SECRET</div>
          <div class="secret-word secret-white">👻 TU ES MR. WHITE</div>
          <div style="color:#cbd5e1; font-size:0.9rem;">Tu n'as aucun mot ! Lis les indices des autres pour bluffer et deviner le mot des Civils.</div>
        `;
      } else {
        const myWord = me.role === "impostor" ? state.impostorWord : state.civilWord;
        secretHTML = `
          <div style="font-size:0.8rem; letter-spacing:2px; color:#ffb703;">TON MOT SECRET (clique pour cacher)</div>
          <div class="secret-word">${ctx.esc(myWord)}</div>
          <div style="color:#94a3b8; font-size:0.85rem;">Thème : <strong style="color:#f8fafc;">${ctx.esc(state.category)}</strong></div>
        `;
      }

      const boardHTML = (state.speakOrder || []).map((pid, idx) => {
        const p = roster[pid];
        if (!p) return "";
        const isSpeaking = p.alive && pid === currentSpeakerId;
        const clues = getCluesList(state, pid);
        const cluesHTML = clues.length > 0
          ? clues.map((c) => `<span class="clue-tag"><small>T${c.round}</small>${ctx.esc(c.word)}</span>`).join("")
          : `<span class="clue-empty">Aucun mot écrit pour l'instant</span>`;

        const badge = !p.alive
          ? `<span class="pb-badge pb-badge-dead">💀 Éliminé</span>`
          : (isSpeaking ? `<span class="pb-badge pb-badge-turn">✍️ À son tour</span>` : `<span style="font-size:0.75rem;color:#64748b;">#${idx + 1}</span>`);

        return `
          <div class="player-board-card ${isSpeaking ? "active-speaker" : ""} ${p.alive ? "" : "dead"}" style="--p-color:${p.color}">
            <div class="pb-head">
              <div class="pb-identity">
                ${avatarMarkup(p.avatar, p.color, 36)}
                <span class="pb-name" style="color:${p.color};">${ctx.esc(p.name)}</span>
              </div>
              ${badge}
            </div>
            <div class="clues-list">${cluesHTML}</div>
          </div>
        `;
      }).join("");

      root.innerHTML = `
        <div class="secret-card" id="imp-secret-card">${secretHTML}</div>

        <div class="card imp-box">
          <div class="turn-banner ${isMyTurn ? "my-turn" : ""}">
            <div>
              <span class="role-badge" style="margin-right:8px;">TOUR ${state.roundNumber || 1}</span>
              ${currentSpeaker
                ? (isMyTurn
                    ? `<strong style="color:#00d4ff;">✍️ C'est à TOI d'écrire un mot !</strong>`
                    : `En attente du mot de <strong style="color:${currentSpeaker.color};">${ctx.esc(currentSpeaker.name)}</strong>...`)
                : "Tour terminé"}
            </div>
            ${isHost && currentSpeaker && !isMyTurn ? `
              <button type="button" id="imp-skip-turn" class="btn-ghost btn-mini">⏭️ Passer son tour</button>
            ` : ""}
          </div>

          ${isMyTurn ? `
            <form id="imp-clue-form" class="clue-form">
              <input
                id="imp-clue-input"
                type="text"
                maxlength="32"
                placeholder="Écris ton indice pour ce tour..."
                value="${ctx.esc(draftClue)}"
                autocomplete="off"
                required
              />
              <button type="submit" class="btn-primary" style="padding:10px 20px;">ENVOYER</button>
            </form>
          ` : ""}

          <div class="board-grid">${boardHTML}</div>

          ${isHost ? `
            <div class="imp-row" style="margin-top:6px;">
              <button
                type="button"
                id="imp-go-vote"
                class="btn-primary"
                style="flex:1; ${state.completedFullRound ? "background:linear-gradient(135deg,#10b981,#00d4ff);" : ""}"
              >
                ${state.completedFullRound ? "🗳️ PASSER AU VOTE (tour complet effectué)" : "🗳️ PASSER AU VOTE MAINTENANT"}
              </button>
              <button type="button" id="imp-abort" class="btn-ghost">Changer de mot</button>
            </div>
          ` : `<p class="hint" style="color:#00d4ff;">Tous les mots restent affichés. L'hôte lancera le vote quand vous aurez fait assez de tours.</p>`}
        </div>
      `;

      root.querySelector("#imp-secret-card")?.addEventListener("click", () => {
        wordRevealed = !wordRevealed;
        render();
      });

      const clueInput = root.querySelector("#imp-clue-input");
      if (clueInput) {
        clueInput.focus();
        clueInput.setSelectionRange(clueInput.value.length, clueInput.value.length);
        clueInput.addEventListener("input", (e) => { draftClue = e.target.value; });
      }
      root.querySelector("#imp-clue-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        submitClue(clueInput ? clueInput.value : "");
      });

      root.querySelector("#imp-skip-turn")?.addEventListener("click", skipCurrentTurn);
      root.querySelector("#imp-go-vote")?.addEventListener("click", () => {
        autoResolvedKey = null;
        ctx.updateData("", { phase: "voting", votes: null, voteLocked: null });
      });
      root.querySelector("#imp-abort")?.addEventListener("click", () => {
        ctx.setData("", { phase: "setup" });
      });
      return;
    }

    // PHASE 3 : VOTE LIVE VISUEL (AVATARS + COMPTEUR + VERT VALIDÉ + PASSAGE AUTO)
    if (state.phase === "voting") {
      const votes = state.votes || {};
      const voteLocked = state.voteLocked || {};
      const myVote = votes[ctx.myId] || null;
      const myLocked = Boolean(voteLocked[ctx.myId] && myVote);
      const canVote = Boolean(me && me.alive);

      // Recense qui vote pour qui (uniquement parmi les joueurs en vie)
      const votersByTarget = {};
      alivePlayers.forEach((p) => { votersByTarget[p.id] = []; });
      alivePlayers.forEach((voter) => {
        const tgt = votes[voter.id];
        if (tgt && votersByTarget[tgt]) {
          votersByTarget[tgt].push(voter);
        }
      });

      const validatedCount = alivePlayers.filter((p) => Boolean(voteLocked[p.id] && votes[p.id])).length;
      const allValidated = alivePlayers.length > 0 && validatedCount >= alivePlayers.length;
      const myTargetPlayer = myVote ? roster[myVote] : null;

      root.innerHTML = `
        <div class="card imp-box">
          <div class="panel-header">
            <h3>🗳️ Qui sort du groupe ?</h3>
            <span class="role-badge" style="${allValidated ? "background:rgba(34,197,94,0.25);color:#4ade80;border-color:#22c55e;" : ""}">
              ✅ ${validatedCount} / ${alivePlayers.length} validés
            </span>
          </div>

          <p class="hint">
            ${canVote
              ? (myLocked
                  ? "Ton vote est validé (en vert) ! Passage automatique dès que tout le monde est en vert."
                  : "Clique sur un suspect (ton logo apparaît dans sa case en direct), puis valide ton vote pour passer en vert.")
              : "Tu es éliminé ou spectateur, observe les votes en direct."}
          </p>

          <div class="vote-grid">
            ${alivePlayers.map((p) => {
              const isSelected = myVote === p.id;
              const isSelf = p.id === ctx.myId;
              const isPlayerValidated = Boolean(voteLocked[p.id] && votes[p.id]);
              const isPlayerPicking = Boolean(votes[p.id] && !voteLocked[p.id]);

              const votersForMe = votersByTarget[p.id] || [];
              const vCount = votersForMe.length;
              const clues = getCluesList(state, p.id);
              const cluesHTML = clues.length > 0
                ? clues.map((c) => `<span class="clue-tag"><small>T${c.round}</small>${ctx.esc(c.word)}</span>`).join("")
                : `<span class="clue-empty">Aucun mot</span>`;

              const statusPill = isPlayerValidated
                ? `<span class="vote-state-pill ready">✅ Validé</span>`
                : (isPlayerPicking
                    ? `<span class="vote-state-pill picking">🎯 Hésite</span>`
                    : `<span class="vote-state-pill">⏳ En attente</span>`);

              const votersAvatarsHTML = vCount > 0
                ? votersForMe.map((v) => voterAvatarChip(v, Boolean(voteLocked[v.id]))).join("")
                : `<span style="font-size:0.74rem;color:#64748b;">Aucun vote</span>`;

              return `
                <button
                  type="button"
                  class="vote-btn ${isSelected ? "voted" : ""} ${isPlayerValidated ? "player-validated" : ""}"
                  data-target="${p.id}"
                  ${(!canVote || isSelf || myLocked) ? "disabled" : ""}
                >
                  <div class="pb-head" style="width:100%;">
                    <div class="pb-identity">
                      ${avatarMarkup(p.avatar, isPlayerValidated ? "#22c55e" : p.color, 34)}
                      <span class="pb-name" style="color:${isPlayerValidated ? "#4ade80" : p.color};">
                        ${ctx.esc(p.name)}${isSelf ? " <small style='color:#94a3b8'>(toi)</small>" : ""}
                      </span>
                    </div>
                    ${statusPill}
                  </div>

                  <div class="clues-list">${cluesHTML}</div>

                  <div class="voters-tray ${vCount > 0 ? "has-votes" : ""}">
                    <div class="voters-avatars">${votersAvatarsHTML}</div>
                    <span class="vote-count-badge ${vCount > 0 ? "hot" : ""}">
                      🗳️ ${vCount} vote${vCount > 1 ? "s" : ""}
                    </span>
                  </div>
                </button>
              `;
            }).join("")}
          </div>

          ${canVote ? `
            <div class="vote-confirm-bar ${myLocked ? "confirmed" : ""}">
              <div style="font-size:0.88rem; font-weight:700;">
                ${myLocked
                  ? `<span style="color:#4ade80;">✅ Vote validé contre <strong style="color:${myTargetPlayer?.color || "#fff"};">${ctx.esc(myTargetPlayer?.name || "")}</strong></span>`
                  : (myTargetPlayer
                      ? `Cible sélectionnée : <strong style="color:${myTargetPlayer.color};">${ctx.esc(myTargetPlayer.name)}</strong>`
                      : `<span style="color:#94a3b8;">Sélectionne un suspect ci-dessus pour pouvoir valider</span>`)}
              </div>
              <div class="imp-row" style="gap:8px;">
                ${myLocked ? `
                  <button type="button" id="imp-unlock-vote" class="btn-ghost btn-mini" ${allValidated ? "disabled" : ""}>↩ Modifier mon vote</button>
                ` : `
                  <button type="button" id="imp-lock-vote" class="btn-primary" style="padding:9px 18px; background:linear-gradient(135deg,#22c55e,#10b981);" ${myVote ? "" : "disabled"}>
                    ✅ VALIDER MON VOTE
                  </button>
                `}
              </div>
            </div>
          ` : ""}

          ${isHost ? `
            <div class="imp-row" style="margin-top:4px;">
              <button type="button" id="imp-close-vote" class="btn-ghost" style="flex:1; ${allValidated ? "border-color:#22c55e;color:#4ade80;" : ""}">
                ${allValidated ? "✅ Tout le monde est en vert — dépouillement..." : "⚡ Forcer le passage à la suite (si AFK)"}
              </button>
              <button type="button" id="imp-back-clues" class="btn-ghost">↩ Faire un tour de plus</button>
            </div>
          ` : ""}
        </div>
      `;

      root.querySelectorAll(".vote-btn[data-target]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!canVote || myLocked) return;
          ctx.setData(`votes/${ctx.myId}`, btn.dataset.target);
        });
      });

      root.querySelector("#imp-lock-vote")?.addEventListener("click", () => {
        if (!canVote || !myVote) return;
        ctx.setData(`voteLocked/${ctx.myId}`, true);
      });

      root.querySelector("#imp-unlock-vote")?.addEventListener("click", () => {
        if (!canVote || allValidated) return;
        ctx.setData(`voteLocked/${ctx.myId}`, null);
      });

      root.querySelector("#imp-close-vote")?.addEventListener("click", resolveVotes);
      root.querySelector("#imp-back-clues")?.addEventListener("click", () => {
        clearTimeout(autoResolveTimer);
        ctx.updateData("", { phase: "playing", votes: null, voteLocked: null });
      });

      // Passage automatique dès que tout le monde est en vert !
      if (isHost && allValidated) {
        const voteKey = `${state.roundId}_${state.roundNumber}_${alivePlayers.length}`;
        if (autoResolvedKey !== voteKey) {
          autoResolvedKey = voteKey;
          clearTimeout(autoResolveTimer);
          autoResolveTimer = setTimeout(() => {
            if (latestState?.phase === "voting") resolveVotes();
          }, 550);
        }
      }
      return;
    }

    // PHASE 4 : TENTATIVE DE MR. WHITE
    if (state.phase === "mr_white_guess") {
      const whitePlayer = roster[state.guessingWhiteId];
      const amIWhite = ctx.myId === state.guessingWhiteId;

      root.innerHTML = `
        <div class="card imp-box">
          <div class="white-guess-box">
            <div style="font-size:2.6rem;">👻</div>
            <h2 style="font-size:1.6rem;">
              <span style="color:${whitePlayer?.color || "#fff"};">${ctx.esc(whitePlayer?.name || "Un joueur")}</span> était <span style="color:#ffb703;">MR. WHITE</span> !
            </h2>

            ${amIWhite ? `
              <p style="color:#cbd5e1;">Tu as été démasqué, mais tu as une <strong>dernière chance</strong> : trouve le mot exact des Civils pour voler la victoire !</p>
              <form id="white-guess-form" class="clue-form" style="border-color:#ffb703; background:rgba(255,183,3,0.1);">
                <input
                  id="white-guess-input"
                  type="text"
                  maxlength="40"
                  placeholder="Tape le mot des Civils ici..."
                  value="${ctx.esc(draftWhiteGuess)}"
                  autocomplete="off"
                  required
                />
                <button type="submit" class="btn-primary" style="padding:10px 20px;">TENTER LE HOLD-UP</button>
              </form>
            ` : `
              <p style="color:#cbd5e1;">Silence radio sur Discord ! <strong>${ctx.esc(whitePlayer?.name || "Mr. White")}</strong> est en train de tenter de deviner le mot des Civils...</p>
              ${isHost ? `
                <button type="button" id="white-skip" class="btn-ghost btn-mini" style="align-self:center;">Forcer l'abandon (si déconnecté)</button>
              ` : ""}
            `}
          </div>
        </div>
      `;

      const wgInput = root.querySelector("#white-guess-input");
      if (wgInput) {
        wgInput.focus();
        wgInput.addEventListener("input", (e) => { draftWhiteGuess = e.target.value; });
      }
      root.querySelector("#white-guess-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        submitMrWhiteGuess(wgInput ? wgInput.value : "", false);
      });
      root.querySelector("#white-skip")?.addEventListener("click", () => {
        submitMrWhiteGuess("", true);
      });
      return;
    }

    // PHASE 5 & 6 : RÉSULTAT DU VOTE OU FIN DE MANCHE
    if (state.phase === "vote_result" || state.phase === "ended") {
      const elim = state.lastEliminated ? roster[state.lastEliminated] : null;
      const votes = state.votes || {};
      const isEnded = state.phase === "ended";
      const mwAttempt = state.lastMrWhiteAttempt;

      const roleLabel = (r) => r === "impostor" ? "🕵️ IMPOSTEUR" : (r === "white" ? "👻 MR. WHITE" : "👤 CIVIL");
      const roleColor = (r) => r === "impostor" ? "#ff006e" : (r === "white" ? "#ffb703" : "#00d4ff");

      let winTitle = "";
      let winColor = "#10b981";
      if (state.winner === "civils") { winTitle = "🏆 VICTOIRE DES CIVILS !"; winColor = "#10b981"; }
      else if (state.winner === "impostors") { winTitle = "😈 VICTOIRE DES IMPOSTEURS !"; winColor = "#ff006e"; }
      else if (state.winner === "mr_white_guess") { winTitle = "👻 HOLD-UP ! MR. WHITE A TROUVÉ LE MOT !"; winColor = "#ffb703"; }
      else if (state.winner === "mr_white_survive") { winTitle = "👻 VICTOIRE DE MR. WHITE !"; winColor = "#ffb703"; }
      else if (state.winner === "intruders") { winTitle = "😈 VICTOIRE DES INTRUS !"; winColor = "#fb5607"; }

      const voteDetails = Object.entries(votes).map(([voterId, targetId]) => {
        const v = roster[voterId];
        const t = roster[targetId];
        if (!v || !t) return "";
        return `<li class="player-item" style="--p-color:${v.color}">
          <span><strong>${ctx.esc(v.name)}</strong> a voté contre <strong style="color:${t.color}">${ctx.esc(t.name)}</strong></span>
        </li>`;
      }).join("");

      const fullRolesHTML = isEnded ? Object.values(roster).map((p) => {
        const clues = getCluesList(state, p.id).map((c) => ctx.esc(c.word)).join(", ") || "—";
        return `
          <li class="player-item" style="--p-color:${p.color}">
            <div class="player-left">
              ${avatarMarkup(p.avatar, p.color, 34)}
              <div>
                <div>${ctx.esc(p.name)} ${p.alive ? "" : "<small style='color:#94a3b8'>(éliminé)</small>"}</div>
                <small style="color:#94a3b8; font-weight:400;">Mots : ${clues}</small>
              </div>
            </div>
            <span style="font-weight:800; font-size:0.82rem; color:${roleColor(p.role)};">${roleLabel(p.role)}</span>
          </li>`;
      }).join("") : "";

      root.innerHTML = `
        <div class="card imp-box" style="text-align:center;">
          ${isEnded ? `
            <div class="badge" style="margin:0 auto;">FIN DE LA MANCHE</div>
            <h2 style="font-size:1.75rem; color:${winColor};">${winTitle}</h2>
          ` : `<h2>Résultat du vote</h2>`}

          <div style="padding:14px; border-radius:12px; background:rgba(255,255,255,0.05); display:flex; flex-direction:column; gap:6px;">
            ${elim ? `
              <p style="font-size:1.12rem;">
                <strong style="color:${elim.color};">${ctx.esc(elim.name)}</strong> a été éliminé(e) !
              </p>
              <p style="font-weight:800; color:${roleColor(elim.role)};">
                Son rôle : ${roleLabel(elim.role)}
              </p>
            ` : `<p style="font-size:1.1rem; color:#ffb703;">⚖️ Égalité ! Personne n'est éliminé sur ce tour.</p>`}

            ${mwAttempt ? `
              <p style="margin-top:4px; font-size:0.95rem; color:${mwAttempt.success ? "#ffb703" : "#ff7eb3"};">
                👻 Tentative de ${ctx.esc(mwAttempt.name)} : <strong>« ${ctx.esc(mwAttempt.guess)} »</strong> → ${mwAttempt.success ? "EXACT !" : "Raté !"}
              </p>
            ` : ""}
          </div>

          ${isEnded ? `
            <div style="padding:16px; border-radius:12px; border:1px solid #fb5607; background:rgba(251,86,7,0.1); display:flex; flex-direction:column; gap:6px;">
              <div style="font-size:0.82rem; color:#94a3b8;">Thème : ${ctx.esc(state.category)}</div>
              <div>Mot des Civils : <strong style="color:#00d4ff; font-size:1.25rem;">${ctx.esc(state.civilWord)}</strong></div>
              <div>Mot des Imposteurs : <strong style="color:#ff006e; font-size:1.25rem;">${ctx.esc(state.impostorWord)}</strong></div>
            </div>

            <div style="text-align:left;">
              <h4 style="color:#ffb703; margin-bottom:8px;">Révélation des rôles & indices :</h4>
              <ul class="players-list">${fullRolesHTML}</ul>
            </div>
          ` : ""}

          ${voteDetails ? `
            <div style="text-align:left;">
              <h4 style="color:#94a3b8; margin-bottom:8px;">Détail du dernier vote :</h4>
              <ul class="players-list">${voteDetails}</ul>
            </div>
          ` : ""}

          ${isHost ? (isEnded
            ? `<button type="button" id="imp-replay" class="btn-primary">🔄 REJOUER UNE MANCHE</button>`
            : `<button type="button" id="imp-continue" class="btn-primary">▶️ CONTINUER LA PARTIE (NOUVEAU TOUR D'INDICES)</button>`
          ) : `<p class="hint">En attente de l'hôte...</p>`}
        </div>
      `;

      root.querySelector("#imp-replay")?.addEventListener("click", () => {
        ctx.setData("", { phase: "setup" });
      });
      root.querySelector("#imp-continue")?.addEventListener("click", () => {
        autoResolvedKey = null;
        ctx.updateData("", {
          phase: "playing",
          turnCursor: 0,
          roundNumber: (state.roundNumber || 1) + 1,
          completedFullRound: false,
          votes: null,
          voteLocked: null,
          lastEliminated: null,
          lastMrWhiteAttempt: null
        });
      });
    }
  }

  if (ctx.onPlayersChange) {
    ctx.onPlayersChange(() => {
      if (!latestState || !latestState.phase || latestState.phase === "setup") {
        render();
      }
    });
  }

  ctx.listenData("", (data) => {
    latestState = data;
    if (data?.roundId && data.roundId !== currentRoundId) {
      currentRoundId = data.roundId;
      wordRevealed = false;
      draftClue = "";
      draftWhiteGuess = "";
      autoResolvedKey = null;
      clearTimeout(autoResolveTimer);
    }
    if (data?.phase !== "voting") {
      clearTimeout(autoResolveTimer);
    }
    render();
  });

  activeCleanup = () => {
    clearTimeout(autoResolveTimer);
  };

  loadSheetWords();
}

export function unmount() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
