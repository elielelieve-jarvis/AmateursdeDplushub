import {
  ref,
  set,
  remove,
  onValue,
  runTransaction
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// =========================================================
// CATALOGUE COMPLET DES JEUX CLASSÉS (EXISTANTS + À VENIR)
// rankingMode:
//  - "pts"             : cumul de points (Imposteur, Bow Royale PvP, Île)
//  - "best"            : meilleur score sur une manche (Test QI, Géo, Solitaire)
//  - "best_low"        : temps le plus bas en ms (Test Réflexe)
//  - "best_then_kills" : meilleure manche puis kills (Zombies 3D)
//  - "wins"            : nombre de victoires (Échecs, Biscotte, Loup-Garou, Trail, etc.)
//  - "wins_then_kills" : victoires puis KO/éliminations (Smash 2D, Murder 3D)
// =========================================================
export const SCORED_GAMES = [
  {
    id: "tournoi",
    title: "Mode Tournoi",
    icon: "👑",
    accent: "#ffb703",
    unit: "trophées",
    rankingMode: "wins",
    isTournament: true,
    lowerIsBetter: false,
    defaultOpenInGame: true,
    scoringHint: "Chaque tournoi gagné rapporte +1 🏆 Trophée Tournoi & +4 pts olympiques"
  },
  {
    id: "zombies",
    title: "Zombies 3D",
    icon: "🧟",
    accent: "#22c55e",
    unit: "manche",
    rankingMode: "best_then_kills",
    lowerIsBetter: false,
    defaultOpenInGame: false,
    scoringHint: "Meilleure manche atteinte & total kills"
  },
  {
    id: "bowroyale",
    title: "Bow Royale 3D",
    icon: "🏹",
    accent: "#fb5607",
    unit: "pts",
    rankingMode: "pts",
    lowerIsBetter: false,
    defaultOpenInGame: false,
    scoringHint: "PvP classé : victoires (+3 pts) & kills"
  },
  {
    id: "smash",
    title: "Smash 2D",
    icon: "🥊",
    accent: "#ff006e",
    unit: "victoires",
    rankingMode: "wins_then_kills",
    killLabel: "KO",
    lowerIsBetter: false,
    defaultOpenInGame: false,
    scoringHint: "Victoires en arène & total KO"
  },
  {
    id: "murder",
    title: "Murder 3D",
    icon: "🔪",
    accent: "#ef4444",
    unit: "victoires",
    rankingMode: "wins_then_kills",
    killLabel: "élim.",
    lowerIsBetter: false,
    defaultOpenInGame: false,
    scoringHint: "Victoires (Tueur ou Innocents) & éliminations"
  },
  {
    id: "imposteur",
    title: "L'Imposteur",
    icon: "🕵️",
    accent: "#ff006e",
    unit: "pts",
    rankingMode: "pts",
    lowerIsBetter: false,
    defaultOpenInGame: true,
    scoringHint: "Civil +1 pt • Imposteur +2 pts • Mr. White +3 pts"
  },
  {
    id: "loupgarou",
    title: "Loup-Garou",
    icon: "🐺",
    accent: "#a855f7",
    unit: "victoires",
    rankingMode: "wins",
    lowerIsBetter: false,
    defaultOpenInGame: true,
    scoringHint: "Victoires de camp (Village ou Loups)"
  },
  {
    id: "testqi",
    title: "Test de QI",
    icon: "🧠",
    accent: "#00d4ff",
    unit: "QI",
    rankingMode: "best",
    lowerIsBetter: false,
    defaultOpenInGame: true,
    scoringHint: "Meilleur QI certifié de la soirée & All-Time"
  },
  {
    id: "geographie",
    title: "Géographie",
    icon: "🌍",
    accent: "#10b981",
    unit: "pts",
    rankingMode: "best",
    lowerIsBetter: false,
    defaultOpenInGame: true,
    scoringHint: "Meilleur score de manche (Carte, Drapeaux, Capitales)"
  },
  {
    id: "chess",
    title: "Échecs",
    icon: "♟️",
    accent: "#cbd5e1",
    unit: "victoires",
    rankingMode: "wins",
    lowerIsBetter: false,
    defaultOpenInGame: false,
    scoringHint: "Victoires sur les tables du Bar à Échecs"
  },
  {
    id: "reflex",
    title: "Test Réflexe",
    icon: "⚡",
    accent: "#facc15",
    unit: "ms",
    rankingMode: "best_low",
    lowerIsBetter: true,
    defaultOpenInGame: true,
    scoringHint: "Temps de réaction le plus rapide (ms) & victoires"
  },
  {
    id: "biscotte",
    title: "La Biscotte",
    icon: "🥐",
    accent: "#f59e0b",
    unit: "victoires",
    rankingMode: "wins",
    lowerIsBetter: false,
    defaultOpenInGame: true,
    scoringHint: "Victoires & survies sans finir dernier"
  },
  {
    id: "trail",
    title: "Course de Trail",
    icon: "🏃‍♂️",
    accent: "#38bdf8",
    unit: "victoires",
    rankingMode: "wins",
    lowerIsBetter: false,
    defaultOpenInGame: true,
    scoringHint: "Victoires au sommet & meilleur chrono"
  },
  {
    id: "petitschevaux",
    title: "Petits Chevaux",
    icon: "🐴",
    accent: "#f97316",
    unit: "victoires",
    rankingMode: "wins",
    lowerIsBetter: false,
    defaultOpenInGame: false,
    scoringHint: "Victoires de plateau Ludo"
  },
  {
    id: "dames",
    title: "Jeu de Dames",
    icon: "⚫",
    accent: "#94a3b8",
    unit: "victoires",
    rankingMode: "wins",
    lowerIsBetter: false,
    defaultOpenInGame: false,
    scoringHint: "Victoires en duel de Dames"
  },
  {
    id: "solitaire",
    title: "Solitaire",
    icon: "🃏",
    accent: "#22c55e",
    unit: "pts",
    rankingMode: "best",
    lowerIsBetter: false,
    defaultOpenInGame: false,
    scoringHint: "Meilleur score & duels même donne"
  },
  {
    id: "monopoly",
    title: "Monopoly D+",
    icon: "🎩",
    accent: "#eab308",
    unit: "victoires",
    rankingMode: "wins",
    lowerIsBetter: false,
    defaultOpenInGame: false,
    scoringHint: "Victoires capitalistes & faillites provoquées"
  },
  {
    id: "ileminijeux",
    title: "Île Mini-Jeux",
    icon: "🏝️",
    accent: "#06b6d4",
    unit: "étoiles",
    rankingMode: "pts",
    lowerIsBetter: false,
    defaultOpenInGame: true,
    scoringHint: "Étoiles collectées sur l'île"
  },
  {
    id: "hideandseek",
    title: "Hide & Seek",
    icon: "🙈",
    accent: "#c084fc",
    unit: "victoires",
    rankingMode: "wins",
    lowerIsBetter: false,
    defaultOpenInGame: false,
    scoringHint: "Victoires Cache-Cache 3D"
  }
];

export const SCORED_GAME_MAP = Object.fromEntries(SCORED_GAMES.map((g) => [g.id, g]));

// Une session de soirée reste continue même après minuit (expire après 8h d'inactivité)
const SESSION_IDLE_LIMIT_MS = 8 * 60 * 60 * 1000;

function playerKey(name) {
  return String(name || "joueur")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 24) || "joueur";
}

function formatSessionLabel(ts) {
  const d = new Date(ts);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  return `Soirée du ${dd}/${mm}/${yyyy} (${hh}h)`;
}

function formatShortDate(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

function medalFor(index) {
  if (index === 0) return "🥇";
  if (index === 1) return "🥈";
  if (index === 2) return "🥉";
  return `#${index + 1}`;
}

function getGameMeta(gameId) {
  return SCORED_GAME_MAP[gameId] || {
    id: gameId,
    title: gameId,
    icon: "🎮",
    accent: "#00d4ff",
    unit: "pts",
    rankingMode: "pts",
    lowerIsBetter: false,
    defaultOpenInGame: false,
    scoringHint: "Points & victoires"
  };
}

function getPrimaryMetricValue(p, gameId) {
  if (!p) return 0;
  const meta = getGameMeta(gameId);
  const mode = meta.rankingMode || "pts";
  if (mode === "best_low") {
    return typeof p.best === "number" && p.best > 0 ? p.best : Infinity;
  }
  if (mode === "best" || mode === "best_then_kills") {
    return typeof p.best === "number" && p.best > 0 ? p.best : (p.pts || 0);
  }
  if (mode === "wins" || mode === "wins_then_kills") {
    return (p.wins || 0) > 0 ? p.wins : (p.pts || 0);
  }
  return p.pts || 0;
}

function hasPositiveMetric(p, gameId) {
  const meta = getGameMeta(gameId);
  const v = getPrimaryMetricValue(p, gameId);
  if (meta.rankingMode === "best_low") return Number.isFinite(v) && v > 0;
  return v > 0;
}

function sortPlayersForGame(playersObj, gameId) {
  const meta = getGameMeta(gameId);
  const mode = meta.rankingMode || "pts";
  const arr = Object.values(playersObj || {}).filter((p) => p && p.name);

  if (mode === "best_low") {
    return arr.sort((a, b) => {
      const va = getPrimaryMetricValue(a, gameId);
      const vb = getPrimaryMetricValue(b, gameId);
      if (va !== vb) return va - vb;
      return (b.wins || 0) - (a.wins || 0);
    });
  }
  if (mode === "best_then_kills") {
    return arr.sort((a, b) =>
      getPrimaryMetricValue(b, gameId) - getPrimaryMetricValue(a, gameId) ||
      (b.kills || 0) - (a.kills || 0) ||
      (b.wins || 0) - (a.wins || 0)
    );
  }
  if (mode === "best") {
    return arr.sort((a, b) =>
      getPrimaryMetricValue(b, gameId) - getPrimaryMetricValue(a, gameId) ||
      (b.wins || 0) - (a.wins || 0) ||
      (b.pts || 0) - (a.pts || 0)
    );
  }
  if (mode === "wins_then_kills") {
    return arr.sort((a, b) =>
      (b.wins || 0) - (a.wins || 0) ||
      (b.kills || 0) - (a.kills || 0) ||
      (b.pts || 0) - (a.pts || 0)
    );
  }
  if (mode === "wins") {
    return arr.sort((a, b) =>
      getPrimaryMetricValue(b, gameId) - getPrimaryMetricValue(a, gameId) ||
      (b.pts || 0) - (a.pts || 0) ||
      (a.games || 999) - (b.games || 999)
    );
  }
  return arr.sort((a, b) =>
    (b.pts || 0) - (a.pts || 0) ||
    (b.wins || 0) - (a.wins || 0) ||
    (b.kills || 0) - (a.kills || 0)
  );
}

function formatPlayerMetric(p, gameId) {
  if (!p) return "—";
  const meta = getGameMeta(gameId);
  const mode = meta.rankingMode || "pts";

  if (gameId === "reflex") {
    const bestTxt = typeof p.best === "number" && p.best > 0 ? `${Math.round(p.best)} ms` : "—";
    return p.wins ? `${bestTxt} (${p.wins}🏆)` : bestTxt;
  }
  if (gameId === "testqi") {
    const val = Math.round(getPrimaryMetricValue(p, gameId));
    return `${val} QI${p.wins ? ` • ${p.wins}🏆` : ""}`;
  }
  if (gameId === "zombies") {
    const waveTxt = p.best ? `M.${p.best}` : "";
    const kTxt = `${p.kills || 0} kills`;
    return waveTxt ? `${waveTxt} • ${kTxt}` : kTxt;
  }
  if (gameId === "tournoi") {
    const w = p.wins || p.pts || 0;
    return `${w} 👑 tournoi${w > 1 ? "s" : ""}`;
  }
  if (mode === "best") {
    const val = Math.round(getPrimaryMetricValue(p, gameId));
    return `${val} ${meta.unit}${p.wins ? ` • ${p.wins}🏆` : ""}`;
  }
  if (mode === "wins_then_kills") {
    const kLbl = meta.killLabel || "kills";
    return `${p.wins || 0}🏆 • ${p.kills || 0} ${kLbl}`;
  }
  if (mode === "wins") {
    const w = p.wins || p.pts || 0;
    return `${w}🏆${p.games ? ` / ${p.games} part.` : ""}`;
  }
  if (gameId === "ileminijeux") {
    return `${p.pts || 0} ⭐${p.wins ? ` • ${p.wins}🏆` : ""}`;
  }
  return `${p.pts || 0} ${meta.unit}${p.wins ? ` • ${p.wins}🏆` : ""}`;
}

// =========================================================
// CALCUL ÉQUILIBRÉ DES TROPHÉES MULTI-JEUX (SOIRÉE OU ALL-TIME)
// - 1 jeu joué = 1 Trophée 🏆 attribué au #1 de ce jeu
// - 1 Tournoi gagné = +1 Trophée 👑 cumulable (+4 pts olympiques)
// - Départage par Points Olympiques : 🥇 3 pts • 🥈 2 pts • 🥉 1 pt par jeu
// =========================================================
function computeBalancedStandings(byGameObj) {
  const board = {};
  const trophiesList = []; // Détail de chaque trophée attribué

  const ensurePlayer = (pk, src) => {
    if (!board[pk]) {
      board[pk] = {
        key: pk,
        name: src.name,
        color: src.color || "#00d4ff",
        trophies: 0,
        tournamentTrophies: 0,
        olympicPts: 0,
        gold: 0,
        silver: 0,
        bronze: 0,
        gamesWon: 0,
        gamesPlayed: 0,
        distinctGames: 0,
        badges: []
      };
    } else {
      board[pk].name = src.name;
      if (src.color) board[pk].color = src.color;
    }
    return board[pk];
  };

  Object.entries(byGameObj || {}).forEach(([gameId, gNode]) => {
    const playersMap = gNode?.players || gNode;
    if (!playersMap || typeof playersMap !== "object") return;

    const meta = getGameMeta(gameId);
    const ranked = sortPlayersForGame(playersMap, gameId);
    if (ranked.length === 0) return;

    // Enregistre participation & victoires de manches
    ranked.forEach((p) => {
      const pk = playerKey(p.name);
      const entry = ensurePlayer(pk, p);
      entry.distinctGames += 1;
      entry.gamesPlayed += p.games || 1;
      entry.gamesWon += p.wins || 0;
    });

    // Cas spécial : MODE TOURNOI -> chaque tournoi gagné = +1 Trophée 👑 (+4 pts olympiques)
    if (meta.isTournament) {
      ranked.forEach((p) => {
        const w = p.wins || p.pts || 0;
        if (w <= 0) return;
        const pk = playerKey(p.name);
        const entry = ensurePlayer(pk, p);
        entry.trophies += w;
        entry.tournamentTrophies += w;
        entry.olympicPts += w * 4;
        entry.gold += w;
        for (let i = 0; i < w; i++) {
          entry.badges.push({ icon: "👑", label: "Tournoi", gameId });
        }
        trophiesList.push({
          gameId,
          icon: "👑",
          title: `Tournoi (×${w})`,
          accent: meta.accent,
          holders: [p.name],
          holderColor: p.color || "#ffb703",
          metric: `${w} tournoi${w > 1 ? "s" : ""} gagné${w > 1 ? "s" : ""}`
        });
      });
      return;
    }

    // Jeux classiques : 1 seul Trophée 🏆 pour le #1 (ou ex-aequo #1), + Points Olympiques (3 / 2 / 1)
    const top = ranked[0];
    if (!hasPositiveMetric(top, gameId)) return;

    const topVal = getPrimaryMetricValue(top, gameId);
    const winners = ranked.filter((p) => getPrimaryMetricValue(p, gameId) === topVal);

    winners.forEach((w) => {
      const pk = playerKey(w.name);
      const entry = ensurePlayer(pk, w);
      entry.trophies += 1;
      entry.olympicPts += 3;
      entry.gold += 1;
      entry.badges.push({ icon: meta.icon, label: meta.title, gameId });
    });

    trophiesList.push({
      gameId,
      icon: meta.icon,
      title: meta.title,
      accent: meta.accent || "#00d4ff",
      holders: winners.map((w) => w.name),
      holderColor: winners[0].color || "#00d4ff",
      metric: formatPlayerMetric(winners[0], gameId)
    });

    // Médailles d'Argent (2 pts) et de Bronze (1 pt) pour récompenser la polyvalence
    const nonWinners = ranked.filter((p) => getPrimaryMetricValue(p, gameId) !== topVal);
    if (nonWinners[0]) {
      const sVal = getPrimaryMetricValue(nonWinners[0], gameId);
      const silvers = nonWinners.filter((p) => getPrimaryMetricValue(p, gameId) === sVal);
      silvers.forEach((p) => {
        const entry = ensurePlayer(playerKey(p.name), p);
        entry.olympicPts += 2;
        entry.silver += 1;
      });
      const rest = nonWinners.filter((p) => getPrimaryMetricValue(p, gameId) !== sVal);
      if (rest[0]) {
        const bVal = getPrimaryMetricValue(rest[0], gameId);
        rest.filter((p) => getPrimaryMetricValue(p, gameId) === bVal).forEach((p) => {
          const entry = ensurePlayer(playerKey(p.name), p);
          entry.olympicPts += 1;
          entry.bronze += 1;
        });
      }
    }
  });

  const standings = Object.values(board).sort((a, b) =>
    b.trophies - a.trophies ||
    b.olympicPts - a.olympicPts ||
    b.gamesWon - a.gamesWon ||
    b.distinctGames - a.distinctGames
  );

  return { standings, trophiesList };
}

function injectScoreStyles() {
  if (document.getElementById("dplus-scores-css")) return;
  const st = document.createElement("style");
  st.id = "dplus-scores-css";
  st.textContent = `
    .sc-lobby-strip {
      display: flex; flex-direction: column; gap: 12px;
      margin-bottom: 18px;
    }
    .sc-lobby-head {
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;
    }
    .sc-trophy-strip {
      display: flex; flex-wrap: wrap; gap: 7px; align-items: center;
    }
    .sc-trophy-pill {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 4px 10px; border-radius: 99px; font-size: 0.78rem; font-weight: 800;
      background: rgba(255, 183, 3, 0.11); border: 1px solid var(--tc, rgba(255, 183, 3, 0.45));
      color: #f8fafc; cursor: pointer; transition: 0.12s;
    }
    .sc-trophy-pill:hover { transform: translateY(-1px); background: rgba(255, 183, 3, 0.22); }
    .sc-lobby-cards {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 9px;
    }
    .sc-mini-card {
      background: rgba(8, 12, 24, 0.9);
      border: 1px solid rgba(255, 255, 255, 0.13);
      border-top: 3px solid var(--sc-accent, #ffb703);
      border-radius: 12px; padding: 9px 11px;
      display: flex; flex-direction: column; gap: 3px;
      cursor: pointer; transition: 0.15s;
    }
    .sc-mini-card:hover { border-color: #fb5607; transform: translateY(-1px); }
    .sc-mini-title { font-size: 0.74rem; font-weight: 800; color: #94a3b8; display: flex; justify-content: space-between; gap: 6px; }
    .sc-mini-champ { font-size: 0.9rem; font-weight: 900; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sc-mini-val { font-size: 0.78rem; font-weight: 800; color: #00d4ff; }

    .sc-ingame-wrap {
      background: rgba(8, 11, 22, 0.92);
      border: 1px solid rgba(255, 183, 3, 0.35);
      border-radius: 14px;
      overflow: hidden;
      margin-bottom: 12px;
    }
    .sc-ingame-bar {
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
      padding: 8px 14px;
      background: linear-gradient(90deg, rgba(251,86,7,0.12), rgba(0,212,255,0.08));
      cursor: pointer; user-select: none;
    }
    .sc-ingame-summary {
      display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
      font-size: 0.82rem; font-weight: 700; color: #e2e8f0;
    }
    .sc-ingame-summary strong { color: #ffb703; }
    .sc-ingame-body {
      padding: 12px 14px; border-top: 1px solid rgba(255,255,255,0.1);
      display: flex; flex-direction: column; gap: 10px;
    }
    .sc-ingame-body.collapsed { display: none; }

    .sc-tabs { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
    .sc-tab {
      padding: 5px 10px; border-radius: 8px; font-size: 0.78rem; font-weight: 800;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.15);
      color: #cbd5e1; transition: 0.12s; cursor: pointer;
    }
    .sc-tab.active {
      background: rgba(251, 86, 7, 0.24); border-color: #fb5607; color: #ffffff;
      box-shadow: 0 0 10px rgba(251, 86, 7, 0.3);
    }

    .sc-rows { display: flex; flex-direction: column; gap: 6px; }
    .sc-row {
      display: flex; justify-content: space-between; align-items: center; gap: 10px;
      padding: 7px 11px; border-radius: 9px;
      background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);
      font-size: 0.84rem;
    }
    .sc-row.top1 { border-color: rgba(255, 183, 3, 0.55); background: rgba(255, 183, 3, 0.08); }
    .sc-row-left { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }
    .sc-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
    .sc-name { font-weight: 800; color: #f8fafc; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sc-sub { font-size: 0.74rem; color: #94a3b8; }
    .sc-val { font-weight: 900; color: #00d4ff; flex-shrink: 0; text-align: right; }
    .sc-badges-inline { display: inline-flex; gap: 3px; flex-wrap: wrap; font-size: 0.88rem; }

    .sc-podium-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(255px, 1fr)); gap: 11px;
    }
    .sc-podium-card {
      background: rgba(10, 14, 28, 0.92); border: 1px solid rgba(255,255,255,0.12);
      border-radius: 13px; padding: 12px; display: flex; flex-direction: column; gap: 8px;
    }
    .sc-podium-head {
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
      border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 6px;
      font-weight: 900; color: #ffb703; font-size: 0.9rem;
    }
    .sc-rule-note {
      font-size: 0.76rem; color: #cbd5e1; padding: 8px 11px; border-radius: 9px;
      background: rgba(0, 212, 255, 0.08); border: 1px solid rgba(0, 212, 255, 0.25);
    }
    .sc-danger-btn {
      border-color: rgba(239, 68, 68, 0.6) !important; color: #fca5a5 !important;
    }
    .sc-danger-btn:hover { background: rgba(239, 68, 68, 0.22) !important; color: #ffffff !important; }

    .sc-modal-backdrop {
      position: fixed; inset: 0; z-index: 1000;
      background: rgba(4, 6, 14, 0.85); backdrop-filter: blur(8px);
      display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .sc-modal-backdrop.hidden { display: none; }
    .sc-modal-box {
      width: 100%; max-width: 880px; max-height: 89vh;
      display: flex; flex-direction: column; gap: 12px;
    }
    .sc-modal-scroll {
      overflow-y: auto; display: flex; flex-direction: column; gap: 12px; padding-right: 4px;
    }
    .sc-empty { text-align: center; padding: 16px; color: #94a3b8; font-size: 0.84rem; }
  `;
  document.head.appendChild(st);
}

export function createScoreManager({ db, esc, getRoomCode, isHost, featuredGames = null }) {
  injectScoreStyles();

  const featuredSet = Array.isArray(featuredGames) ? new Set(featuredGames) : null;

  let allTimeData = {};
  let legacyLeaderboards = {};
  let sessionsData = {};
  let currentSessionId = null;
  let roomSessionUnsub = null;

  let lobbyContainer = null;
  let gamePanelContainer = null;
  let gamePanelGameId = null;
  let gamePanelTab = "session";
  let gamePanelExpanded = true;

  let modalEl = null;
  let modalTab = "session"; // "session" | "overview" | "history" | gameId
  let selectedHistorySessionId = null;

  onValue(ref(db, "scoresV2/allTime"), (snap) => {
    allTimeData = snap.val() || {};
    refreshAllViews();
  });

  onValue(ref(db, "scoresV2/sessions"), (snap) => {
    sessionsData = snap.val() || {};
    refreshAllViews();
  });

  onValue(ref(db, "leaderboards"), (snap) => {
    legacyLeaderboards = snap.val() || {};
    refreshAllViews();
  });

  function connectRoom(roomCode) {
    if (roomSessionUnsub) { roomSessionUnsub(); roomSessionUnsub = null; }
    currentSessionId = null;
    if (!roomCode) return;
    roomSessionUnsub = onValue(ref(db, `rooms/${roomCode}/currentSessionId`), (snap) => {
      currentSessionId = snap.val() || null;
      refreshAllViews();
    });
  }

  function disconnectRoom() {
    if (roomSessionUnsub) { roomSessionUnsub(); roomSessionUnsub = null; }
    currentSessionId = null;
  }

  function getActiveSession() {
    if (currentSessionId && sessionsData[currentSessionId]) {
      const s = sessionsData[currentSessionId];
      if (Date.now() - (s.updatedAt || s.startedAt || 0) <= SESSION_IDLE_LIMIT_MS) {
        return s;
      }
    }
    return null;
  }

  function getSortedSessions() {
    return Object.values(sessionsData || {})
      .filter((s) => s && (s.players || s.byGame))
      .sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
  }

  function getMergedRecords(gameId) {
    const v2 = Object.values(allTimeData[gameId]?.records || {});
    const leg = Object.values(legacyLeaderboards[gameId] || {});
    const seen = new Set();
    const merged = [];
    [...v2, ...leg].forEach((r) => {
      if (!r) return;
      const key = `${r.ts || ""}_${r.title || ""}_${r.scoreLabel || ""}`;
      if (seen.has(key)) return;
      seen.add(key);
      merged.push(r);
    });
    const lower = getGameMeta(gameId).lowerIsBetter;
    return merged.sort((a, b) => {
      const va = a.sortValue ?? a.score ?? 0;
      const vb = b.sortValue ?? b.score ?? 0;
      return lower ? (va - vb) : (vb - va);
    });
  }

  function hasAnyDataForGame(gameId) {
    const hasPlayers = Object.keys(allTimeData[gameId]?.players || {}).length > 0;
    const hasRecs = getMergedRecords(gameId).length > 0;
    const active = getActiveSession();
    const inSession = Boolean(active?.byGame?.[gameId]);
    return hasPlayers || hasRecs || inSession;
  }

  function getVisibleGamesList() {
    return SCORED_GAMES.filter((g) => !featuredSet || featuredSet.has(g.id) || hasAnyDataForGame(g.id));
  }

  function getAllTimeHeadline(gameId) {
    const meta = getGameMeta(gameId);
    const records = getMergedRecords(gameId);
    const rankedPlayers = sortPlayersForGame(allTimeData[gameId]?.players, gameId);

    if (gameId === "zombies" && records.length > 0) {
      return { champ: records[0].title || "Record", val: records[0].scoreLabel || "—", hasData: true };
    }
    if (rankedPlayers.length > 0 && hasPositiveMetric(rankedPlayers[0], gameId)) {
      return { champ: rankedPlayers[0].name, val: formatPlayerMetric(rankedPlayers[0], gameId), hasData: true };
    }
    if (records.length > 0) {
      return { champ: records[0].title || "Record", val: records[0].scoreLabel || "—", hasData: true };
    }
    return { champ: "À prendre", val: "Aucun record", hasData: false };
  }

  async function ensureActiveSessionId() {
    const rc = getRoomCode();
    const active = getActiveSession();
    if (active) return active.id;

    const now = Date.now();
    const newId = `sess_${now}_${Math.random().toString(36).slice(2, 5)}`;
    const payload = {
      id: newId,
      roomCode: rc || "DPLUS",
      label: formatSessionLabel(now),
      startedAt: now,
      updatedAt: now
    };
    await set(ref(db, `scoresV2/sessions/${newId}`), payload);
    if (rc) {
      await set(ref(db, `rooms/${rc}/currentSessionId`), newId);
    }
    currentSessionId = newId;
    return newId;
  }

  async function startNewSession() {
    if (!isHost()) return;
    const rc = getRoomCode();
    const now = Date.now();
    const newId = `sess_${now}_${Math.random().toString(36).slice(2, 5)}`;
    await set(ref(db, `scoresV2/sessions/${newId}`), {
      id: newId,
      roomCode: rc || "DPLUS",
      label: formatSessionLabel(now),
      startedAt: now,
      updatedAt: now
    });
    if (rc) {
      await set(ref(db, `rooms/${rc}/currentSessionId`), newId);
    }
    currentSessionId = newId;
    refreshAllViews();
  }

  // Réinitialisation complète (All-Time + Soirées + anciens leaderboards) — Hôte uniquement
  async function resetAllScores() {
    if (!isHost()) return;
    const rc = getRoomCode();
    await Promise.all([
      remove(ref(db, "scoresV2")),
      remove(ref(db, "leaderboards")),
      rc ? remove(ref(db, `rooms/${rc}/currentSessionId`)) : Promise.resolve()
    ]);
    allTimeData = {};
    legacyLeaderboards = {};
    sessionsData = {};
    currentSessionId = null;
    selectedHistorySessionId = null;
    refreshAllViews();
  }

  /**
   * Enregistre une manche dans la soirée en cours + les records All-Time.
   * Compatible avec tous les jeux existants et futurs (y compris Mode Tournoi).
   */
  async function recordMatch(gameId, payload) {
    if (!gameId || !payload) return;
    const meta = getGameMeta(gameId);

    const now = Date.now();
    const matchKey = payload.matchKey
      ? String(payload.matchKey).replace(/[^a-zA-Z0-9_-]/g, "_")
      : `m_${now}_${Math.random().toString(36).slice(2, 5)}`;
    const playersArr = Array.isArray(payload.players) ? payload.players : [];
    const sessionId = await ensureActiveSessionId();

    const extractBest = (p) => {
      if (typeof p.best === "number" && p.best > 0) return p.best;
      if (meta.rankingMode === "best" && typeof p.pts === "number" && p.pts > 0) return p.pts;
      return null;
    };

    // 1. Mise à jour transactionnelle de la SOIRÉE EN COURS
    let wasAlreadyRecorded = false;
    await runTransaction(ref(db, `scoresV2/sessions/${sessionId}`), (cur) => {
      const s = cur || {
        id: sessionId,
        roomCode: getRoomCode() || "DPLUS",
        label: formatSessionLabel(now),
        startedAt: now,
        updatedAt: now
      };
      if (!s.recordedMatches) s.recordedMatches = {};
      if (s.recordedMatches[matchKey]) {
        wasAlreadyRecorded = true;
        return s;
      }
      s.recordedMatches[matchKey] = now;
      s.updatedAt = now;

      if (!s.byGame) s.byGame = {};
      if (!s.byGame[gameId]) s.byGame[gameId] = { matchesCount: 0, players: {} };
      const gNode = s.byGame[gameId];
      if (!gNode.players) gNode.players = {};
      gNode.matchesCount = (gNode.matchesCount || 0) + 1;

      playersArr.forEach((p) => {
        if (!p || !p.name) return;
        const pk = playerKey(p.name);
        const addPts = Number(p.pts) || 0;
        const addWins = Number(p.wins) || 0;
        const addKills = Number(p.kills) || 0;
        const addGames = typeof p.games === "number" ? p.games : 1;
        const candBest = extractBest(p);

        const curP = gNode.players[pk] || {
          name: p.name, color: p.color || "#00d4ff",
          pts: 0, wins: 0, kills: 0, games: 0, best: null
        };
        curP.name = p.name;
        if (p.color) curP.color = p.color;
        curP.pts = (curP.pts || 0) + addPts;
        curP.wins = (curP.wins || 0) + addWins;
        curP.kills = (curP.kills || 0) + addKills;
        curP.games = (curP.games || 0) + addGames;
        if (candBest !== null) {
          if (curP.best === null || curP.best === undefined) curP.best = candBest;
          else if (meta.lowerIsBetter) curP.best = Math.min(curP.best, candBest);
          else curP.best = Math.max(curP.best, candBest);
        }
        gNode.players[pk] = curP;
      });

      if (payload.record) {
        const prevBest = gNode.bestMatch;
        const better = !prevBest || (
          meta.lowerIsBetter
            ? (payload.record.sortValue < prevBest.sortValue)
            : (payload.record.sortValue > prevBest.sortValue)
        );
        if (better) {
          gNode.bestMatch = { ...payload.record, ts: now };
        }
      }

      // Recalcule un résumé équilibré des trophées de la soirée stocké dans s.players
      const { standings } = computeBalancedStandings(s.byGame);
      s.players = {};
      standings.forEach((st) => {
        s.players[st.key] = {
          name: st.name,
          color: st.color,
          trophies: st.trophies,
          olympicPts: st.olympicPts,
          wins: st.gamesWon,
          gamesPlayed: st.gamesPlayed
        };
      });

      return s;
    });

    if (wasAlreadyRecorded) return;

    // 2. Mise à jour transactionnelle des STATS ALL-TIME DU JEU
    await runTransaction(ref(db, `scoresV2/allTime/${gameId}`), (cur) => {
      const node = cur || { players: {}, records: {} };
      if (!node.players) node.players = {};
      if (!node.records) node.records = {};

      playersArr.forEach((p) => {
        if (!p || !p.name) return;
        const pk = playerKey(p.name);
        const candBest = extractBest(p);
        const ap = node.players[pk] || {
          name: p.name, color: p.color || "#00d4ff",
          pts: 0, wins: 0, kills: 0, games: 0, best: null
        };
        ap.name = p.name;
        if (p.color) ap.color = p.color;
        ap.pts = (ap.pts || 0) + (Number(p.pts) || 0);
        ap.wins = (ap.wins || 0) + (Number(p.wins) || 0);
        ap.kills = (ap.kills || 0) + (Number(p.kills) || 0);
        ap.games = (ap.games || 0) + (typeof p.games === "number" ? p.games : 1);
        if (candBest !== null) {
          if (ap.best === null || ap.best === undefined) ap.best = candBest;
          else if (meta.lowerIsBetter) ap.best = Math.min(ap.best, candBest);
          else ap.best = Math.max(ap.best, candBest);
        }
        ap.updatedAt = now;
        node.players[pk] = ap;
      });

      if (payload.record) {
        node.records[matchKey] = { ...payload.record, ts: now };
        const entries = Object.entries(node.records).sort(([, a], [, b]) => {
          const va = a.sortValue ?? 0;
          const vb = b.sortValue ?? 0;
          return meta.lowerIsBetter ? (va - vb) : (vb - va);
        });
        if (entries.length > 30) {
          node.records = Object.fromEntries(entries.slice(0, 30));
        }
      }

      return node;
    });
  }

  // ==========================================
  // VUE A : BANDEAU PERMANENT DU LOBBY
  // ==========================================
  function renderLobbyDashboard() {
    if (!lobbyContainer) return;
    const activeSession = getActiveSession();
    const sessionCalc = activeSession?.byGame
      ? computeBalancedStandings(activeSession.byGame)
      : { standings: [], trophiesList: [] };

    const leader = sessionCalc.standings[0] || null;
    const visibleGames = getVisibleGamesList();
    // Sur le lobby, on privilégie les jeux qui ont déjà un record (ou les 6 premiers jeux prêts)
    const withData = visibleGames.filter((g) => getAllTimeHeadline(g.id).hasData);
    const lobbyCards = withData.length > 0 ? withData.slice(0, 8) : visibleGames.slice(0, 6);

    lobbyContainer.innerHTML = `
      <div class="card sc-lobby-strip">
        <div class="sc-lobby-head">
          <div>
            <h3 style="color:#ffb703; margin:0; font-size:1rem;">🏆 Trophées de la Soirée & Records All-Time</h3>
            <div style="font-size:0.79rem; color:#94a3b8; margin-top:2px;">
              ${activeSession && leader
                ? `🔥 ${esc(activeSession.label)} — Leader : <strong style="color:${leader.color}">${esc(leader.name)}</strong> (${leader.trophies} 🏆 • ${leader.olympicPts} pts olymp.)`
                : "🔥 Nouvelle soirée — 1 jeu dominé = 1 🏆 Trophée • 1 Tournoi gagné = +1 👑"}
            </div>
          </div>
          <button type="button" id="sc-open-grand" class="btn-ghost" style="border-color:rgba(255,183,3,0.55);color:#ffb703;font-weight:800;padding:6px 12px;font-size:0.84rem;">
            📊 Grand Tableau & Trophées
          </button>
        </div>

        ${sessionCalc.trophiesList.length > 0 ? `
          <div class="sc-trophy-strip">
            <span style="font-size:0.74rem;font-weight:800;color:#94a3b8;">Ce soir :</span>
            ${sessionCalc.trophiesList.map((t) => `
              <span class="sc-trophy-pill" data-sc-open-tab="${t.gameId}" style="--tc:${t.accent};" title="${esc(t.title)} : ${esc(t.metric)}">
                <span>${t.icon}</span>
                <strong style="color:${t.holderColor};">${esc(t.holders.join(" & "))}</strong>
                <small style="color:#94a3b8;">(${esc(t.metric)})</small>
              </span>
            `).join("")}
          </div>
        ` : ""}

        <div class="sc-lobby-cards">
          ${lobbyCards.map((g) => {
            const hl = getAllTimeHeadline(g.id);
            return `
              <div class="sc-mini-card" data-sc-open-tab="${g.id}" style="--sc-accent:${g.accent || "#00d4ff"}">
                <div class="sc-mini-title"><span>${g.icon} ${g.title}</span><span>ALL-TIME</span></div>
                <div class="sc-mini-champ">${hl.hasData ? "🥇 " : ""}${esc(hl.champ)}</div>
                <div class="sc-mini-val">${esc(hl.val)}</div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    lobbyContainer.querySelector("#sc-open-grand")?.addEventListener("click", () => {
      openModal(sessionCalc.standings.length > 0 ? "session" : "overview");
    });
    lobbyContainer.querySelectorAll("[data-sc-open-tab]").forEach((el) => {
      el.addEventListener("click", () => openModal(el.dataset.scOpenTab));
    });
  }

  function mountLobbyDashboard(containerEl) {
    lobbyContainer = containerEl;
    renderLobbyDashboard();
  }

  // ==========================================
  // VUE B : TABLEAU PERMANENT DANS CHAQUE JEU
  // ==========================================
  function renderGamePanel() {
    if (!gamePanelContainer || !gamePanelGameId) return;
    const meta = SCORED_GAME_MAP[gamePanelGameId];
    if (!meta) {
      gamePanelContainer.innerHTML = "";
      return;
    }

    const activeSession = getActiveSession();
    const sessionGame = activeSession?.byGame?.[gamePanelGameId] || null;
    const sessionRanked = sortPlayersForGame(sessionGame?.players, gamePanelGameId);
    const allTimeRanked = sortPlayersForGame(allTimeData[gamePanelGameId]?.players, gamePanelGameId);
    const allTimeRecords = getMergedRecords(gamePanelGameId);
    const headline = getAllTimeHeadline(gamePanelGameId);

    const pastSessions = getSortedSessions().filter((s) => s.id !== activeSession?.id && s.byGame?.[gamePanelGameId]);

    let tabBody = "";
    if (gamePanelTab === "session") {
      if (sessionRanked.length === 0) {
        tabBody = `<div class="sc-empty">Aucune manche enregistrée sur <strong>${meta.title}</strong> ce soir — le 1er rafle le 🏆 Trophée ${meta.icon} !<br/><small>${meta.scoringHint}</small></div>`;
      } else {
        tabBody = `
          <div style="font-size:0.76rem;color:#94a3b8;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
            <span>🔥 ${esc(activeSession.label)} • ${sessionGame.matchesCount || 0} manche(s) • Détenteur du 🏆 ${meta.icon}</span>
            <span>${meta.scoringHint}</span>
          </div>
          <div class="sc-rows">
            ${sessionRanked.map((p, i) => `
              <div class="sc-row ${i === 0 ? "top1" : ""}">
                <div class="sc-row-left">
                  <span>${i === 0 && hasPositiveMetric(p, gamePanelGameId) ? "🏆" : medalFor(i)}</span>
                  <span class="sc-dot" style="background:${p.color || "#00d4ff"}"></span>
                  <span class="sc-name">${esc(p.name)}</span>
                  <span class="sc-sub">(${p.games || 0} partie${(p.games || 0) > 1 ? "s" : ""})</span>
                </div>
                <div class="sc-val">${esc(formatPlayerMetric(p, gamePanelGameId))}</div>
              </div>
            `).join("")}
          </div>
        `;
      }
    } else if (gamePanelTab === "alltime") {
      const playersHtml = allTimeRanked.length > 0
        ? allTimeRanked.slice(0, 8).map((p, i) => `
            <div class="sc-row ${i === 0 ? "top1" : ""}">
              <div class="sc-row-left">
                <span>${medalFor(i)}</span>
                <span class="sc-dot" style="background:${p.color || "#00d4ff"}"></span>
                <span class="sc-name">${esc(p.name)}</span>
                <span class="sc-sub">(${p.games || 0} parties)</span>
              </div>
              <div class="sc-val">${esc(formatPlayerMetric(p, gamePanelGameId))}</div>
            </div>
          `).join("")
        : "";

      const recordsHtml = allTimeRecords.length > 0
        ? `
          <div style="font-size:0.78rem;font-weight:800;color:#ffb703;margin-top:4px;">🏅 Meilleures performances All-Time</div>
          ${allTimeRecords.slice(0, 5).map((r, i) => `
            <div class="sc-row ${i === 0 ? "top1" : ""}">
              <div class="sc-row-left">
                <span>${medalFor(i)}</span>
                <div style="min-width:0;">
                  <div class="sc-name">${esc(r.title || "Record")}</div>
                  ${r.detail ? `<div class="sc-sub">${esc(r.detail)}</div>` : ""}
                </div>
              </div>
              <div class="sc-val">${esc(r.scoreLabel || "")}<div class="sc-sub">${formatShortDate(r.ts)}</div></div>
            </div>
          `).join("")}
        `
        : "";

      tabBody = (playersHtml || recordsHtml)
        ? `<div class="sc-rows">${playersHtml}${recordsHtml}</div>`
        : `<div class="sc-empty">Aucun record All-Time sur ${meta.title} pour l'instant !</div>`;
    } else {
      if (pastSessions.length === 0) {
        tabBody = `<div class="sc-empty">Aucune ancienne soirée enregistrée sur ${meta.title}.</div>`;
      } else {
        tabBody = `<div class="sc-rows">
          ${pastSessions.slice(0, 8).map((s) => {
            const gNode = s.byGame[gamePanelGameId];
            const top = sortPlayersForGame(gNode.players, gamePanelGameId);
            const podiumTxt = top.slice(0, 3).map((p, i) => `${medalFor(i)} ${p.name} (${formatPlayerMetric(p, gamePanelGameId)})`).join("  •  ");
            return `
              <div class="sc-row">
                <div style="min-width:0;">
                  <div class="sc-name">📅 ${esc(s.label)} <span class="sc-sub">(${gNode.matchesCount || 0} manches)</span></div>
                  <div class="sc-sub" style="margin-top:3px;color:#cbd5e1;">${esc(podiumTxt || "—")}</div>
                </div>
              </div>
            `;
          }).join("")}
        </div>`;
      }
    }

    const sessionLeader = sessionRanked[0] && hasPositiveMetric(sessionRanked[0], gamePanelGameId) ? sessionRanked[0] : null;

    gamePanelContainer.innerHTML = `
      <div class="sc-ingame-wrap">
        <div class="sc-ingame-bar" id="sc-ig-toggle">
          <div class="sc-ingame-summary">
            <span>📊 <strong>Scores ${meta.icon}</strong></span>
            <span>🏆 Trophée soir : <strong>${sessionLeader ? `${esc(sessionLeader.name)} (${esc(formatPlayerMetric(sessionLeader, gamePanelGameId))})` : "À prendre"}</strong></span>
            <span>⭐ All-Time : <strong style="color:#00d4ff;">${esc(headline.champ)}${headline.hasData ? ` (${esc(headline.val)})` : ""}</strong></span>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" id="sc-ig-grand" class="btn-ghost btn-mini" style="color:#ffb703;border-color:rgba(255,183,3,0.4);">🏆 Grand Tableau</button>
            <span style="font-size:0.8rem;color:#94a3b8;font-weight:800;">${gamePanelExpanded ? "▲ Masquer" : "▼ Ouvrir"}</span>
          </div>
        </div>

        <div class="sc-ingame-body ${gamePanelExpanded ? "" : "collapsed"}">
          <div class="sc-tabs">
            <button type="button" class="sc-tab ${gamePanelTab === "session" ? "active" : ""}" data-ig-tab="session">🏆 Trophée Soirée</button>
            <button type="button" class="sc-tab ${gamePanelTab === "alltime" ? "active" : ""}" data-ig-tab="alltime">⭐ All-Time</button>
            <button type="button" class="sc-tab ${gamePanelTab === "history" ? "active" : ""}" data-ig-tab="history">📜 Anciennes soirées (${pastSessions.length})</button>
          </div>
          ${tabBody}
        </div>
      </div>
    `;

    gamePanelContainer.querySelector("#sc-ig-toggle")?.addEventListener("click", (e) => {
      if (e.target.closest("#sc-ig-grand")) return;
      gamePanelExpanded = !gamePanelExpanded;
      renderGamePanel();
    });
    gamePanelContainer.querySelector("#sc-ig-grand")?.addEventListener("click", (e) => {
      e.stopPropagation();
      openModal(gamePanelGameId);
    });
    gamePanelContainer.querySelectorAll("[data-ig-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        gamePanelTab = btn.dataset.igTab;
        renderGamePanel();
      });
    });
  }

  function mountGamePanel(containerEl, gameId) {
    gamePanelContainer = containerEl;
    gamePanelGameId = SCORED_GAME_MAP[gameId] ? gameId : null;
    if (!gamePanelGameId) {
      if (containerEl) containerEl.innerHTML = "";
      return;
    }
    gamePanelTab = "session";
    gamePanelExpanded = Boolean(SCORED_GAME_MAP[gameId].defaultOpenInGame);
    renderGamePanel();
  }

  function unmountGamePanel() {
    if (gamePanelContainer) gamePanelContainer.innerHTML = "";
    gamePanelContainer = null;
    gamePanelGameId = null;
  }

  // ==========================================
  // VUE C : GRAND TABLEAU & TROPHÉES (MODALE)
  // ==========================================
  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.className = "sc-modal-backdrop hidden";
    modalEl.innerHTML = `
      <div class="card sc-modal-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <h2 style="color:#ffb703;font-size:1.22rem;margin:0;">🏆 Grand Tableau — Trophées & Podiums</h2>
          <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
            <button type="button" id="sc-new-session" class="btn-ghost btn-mini hidden" title="Archive la soirée actuelle et lance une nouvelle course aux trophées">🔄 Nouvelle soirée</button>
            <button type="button" id="sc-reset-all" class="btn-ghost btn-mini sc-danger-btn hidden" title="Efface définitivement tous les scores, soirées et records All-Time">🗑️ Reset Total</button>
            <button type="button" id="sc-modal-close" class="btn-ghost" style="padding:5px 12px;">✕ Fermer</button>
          </div>
        </div>
        <div id="sc-modal-tabs" class="sc-tabs"></div>
        <div id="sc-modal-body" class="sc-modal-scroll"></div>
      </div>
    `;
    document.body.appendChild(modalEl);

    modalEl.querySelector("#sc-modal-close").addEventListener("click", () => modalEl.classList.add("hidden"));
    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) modalEl.classList.add("hidden");
    });
    modalEl.querySelector("#sc-new-session").addEventListener("click", async () => {
      if (!isHost()) return;
      if (confirm("Archiver la soirée en cours (elle restera visible dans Anciennes soirées) et démarrer une nouvelle soirée à zéro ?")) {
        await startNewSession();
      }
    });
    modalEl.querySelector("#sc-reset-all").addEventListener("click", async () => {
      if (!isHost()) return;
      if (confirm("⚠️ RÉINITIALISER TOUS LES SCORES ?\n\nCela supprime définitivement toutes les soirées, tous les trophées et tous les records All-Time de tous les jeux.")) {
        if (confirm("Confirmation finale : tout remettre à zéro pour repartir sur du propre ?")) {
          await resetAllScores();
        }
      }
    });
    return modalEl;
  }

  function renderBalancedRowsHTML(standings) {
    if (standings.length === 0) {
      return `<div class="sc-empty">Aucun trophée distribué pour l'instant.</div>`;
    }
    return standings.map((p, i) => `
      <div class="sc-row ${i === 0 ? "top1" : ""}">
        <div class="sc-row-left">
          <span>${medalFor(i)}</span>
          <span class="sc-dot" style="background:${p.color || "#00d4ff"}"></span>
          <span class="sc-name">${esc(p.name)}</span>
          <span class="sc-badges-inline">${p.badges.map((b) => `<span title="${esc(b.label)}">${b.icon}</span>`).join("")}</span>
        </div>
        <div class="sc-val">
          <span style="color:#ffb703;">${p.trophies} 🏆</span>
          <span class="sc-sub" style="margin-left:6px;">${p.olympicPts} pts olymp.</span>
        </div>
      </div>
    `).join("");
  }

  function renderModal() {
    if (!modalEl || modalEl.classList.contains("hidden")) return;
    const tabsEl = modalEl.querySelector("#sc-modal-tabs");
    const bodyEl = modalEl.querySelector("#sc-modal-body");
    const host = isHost();
    modalEl.querySelector("#sc-new-session").classList.toggle("hidden", !host);
    modalEl.querySelector("#sc-reset-all").classList.toggle("hidden", !host);

    const visibleGames = getVisibleGamesList();
    const tabs = [
      { id: "session", label: "🔥 Trophées Soirée" },
      { id: "overview", label: "🏆 Panthéon All-Time" },
      { id: "history", label: "📜 Anciennes soirées" },
      ...visibleGames.map((g) => ({ id: g.id, label: `${g.icon} ${g.title}` }))
    ];

    tabsEl.innerHTML = tabs.map((t) => `
      <button type="button" class="sc-tab ${modalTab === t.id ? "active" : ""}" data-m-tab="${t.id}">${t.label}</button>
    `).join("");

    tabsEl.querySelectorAll("[data-m-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        modalTab = btn.dataset.mTab;
        renderModal();
      });
    });

    const activeSession = getActiveSession();

    // 1. SOIRÉE EN COURS (ÉQUILIBRÉE PAR TROPHÉES MULTI-JEUX)
    if (modalTab === "session") {
      if (!activeSession || !activeSession.byGame) {
        bodyEl.innerHTML = `
          <div class="sc-rule-note">
            ⚖️ <strong>Système Équilibré Multi-Jeux :</strong> chaque jeu joué dans la soirée attribue <strong>1 🏆 Trophée</strong> à son n° 1 (peu importe l'échelle de points du jeu). Chaque <strong>👑 Tournoi</strong> gagné ajoute <strong>+1 🏆</strong>. En cas d'égalité, les <strong>Points Olympiques</strong> (🥇 3 pts • 🥈 2 pts • 🥉 1 pt par jeu) départagent !
          </div>
          <div class="sc-empty">Aucune partie classée terminée sur cette soirée pour le moment.</div>
        `;
        return;
      }

      const { standings, trophiesList } = computeBalancedStandings(activeSession.byGame);
      const playedGames = SCORED_GAMES.filter((g) => activeSession.byGame?.[g.id]);

      bodyEl.innerHTML = `
        <div class="sc-rule-note">
          ⚖️ <strong>Barème de la Soirée :</strong> 1 jeu dominé = <strong>1 🏆</strong> • 1 Tournoi gagné = <strong>+1 👑</strong> • Départage aux <strong>Points Olympiques</strong> (🥇 3 • 🥈 2 • 🥉 1 sur chaque jeu).
        </div>

        <div class="sc-podium-card">
          <div class="sc-podium-head">
            <span>🔥 Classement Général — ${esc(activeSession.label)}</span>
            <span style="font-size:0.74rem;color:#94a3b8;">${playedGames.length} jeu${playedGames.length > 1 ? "x" : ""} joué${playedGames.length > 1 ? "s" : ""}</span>
          </div>
          <div class="sc-rows">${renderBalancedRowsHTML(standings)}</div>
        </div>

        ${trophiesList.length > 0 ? `
          <div class="sc-podium-card">
            <div class="sc-podium-head"><span>🏅 Trophées en jeu ce soir (${trophiesList.length})</span></div>
            <div class="sc-trophy-strip">
              ${trophiesList.map((t) => `
                <span class="sc-trophy-pill" style="--tc:${t.accent};" data-jump-game="${t.gameId}">
                  <span>${t.icon} ${esc(t.title)} :</span>
                  <strong style="color:${t.holderColor};">${esc(t.holders.join(" & "))}</strong>
                  <small style="color:#94a3b8;">(${esc(t.metric)})</small>
                </span>
              `).join("")}
            </div>
          </div>
        ` : ""}

        <div class="sc-podium-grid">
          ${playedGames.map((g) => {
            const gn = activeSession.byGame[g.id];
            const r = sortPlayersForGame(gn.players, g.id);
            return `
              <div class="sc-podium-card">
                <div class="sc-podium-head">
                  <span>${g.icon} ${g.title}</span>
                  <span style="font-size:0.72rem;color:#94a3b8;">${gn.matchesCount || 0} manche(s)</span>
                </div>
                <div class="sc-rows">
                  ${r.map((p, i) => `
                    <div class="sc-row ${i === 0 ? "top1" : ""}">
                      <div class="sc-row-left">
                        <span>${i === 0 && hasPositiveMetric(p, g.id) ? "🏆" : medalFor(i)}</span>
                        <span class="sc-name">${esc(p.name)}</span>
                      </div>
                      <div class="sc-val">${esc(formatPlayerMetric(p, g.id))}</div>
                    </div>
                  `).join("")}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;

      bodyEl.querySelectorAll("[data-jump-game]").forEach((el) => {
        el.addEventListener("click", () => { modalTab = el.dataset.jumpGame; renderModal(); });
      });
      return;
    }

    // 2. PANTHÉON ALL-TIME (MULTI-JEUX + PODIUM DE CHAQUE JEU)
    if (modalTab === "overview") {
      const allTimeCalc = computeBalancedStandings(allTimeData);
      const cardsGames = visibleGames.filter((g) => hasAnyDataForGame(g.id));
      const shownGames = cardsGames.length > 0 ? cardsGames : visibleGames.slice(0, 8);

      bodyEl.innerHTML = `
        <div class="sc-podium-card">
          <div class="sc-podium-head">
            <span>👑 Panthéon Multi-Jeux All-Time (Couronnes par jeu)</span>
            <span style="font-size:0.74rem;color:#94a3b8;">${allTimeCalc.trophiesList.length} couronne(s) en jeu</span>
          </div>
          <div class="sc-rows">${renderBalancedRowsHTML(allTimeCalc.standings.slice(0, 10))}</div>
        </div>

        <div class="sc-podium-grid">
          ${shownGames.map((g) => {
            const ranked = sortPlayersForGame(allTimeData[g.id]?.players, g.id).slice(0, 3);
            const recs = getMergedRecords(g.id);
            const topRec = recs[0] || null;
            return `
              <div class="sc-podium-card">
                <div class="sc-podium-head">
                  <span>${g.icon} ${g.title}</span>
                  <span style="font-size:0.72rem;color:#94a3b8;">ALL-TIME</span>
                </div>
                ${topRec ? `
                  <div style="font-size:0.78rem;padding:6px 9px;border-radius:8px;background:rgba(0,212,255,0.08);border:1px solid rgba(0,212,255,0.28);">
                    <div style="color:#94a3b8;font-size:0.68rem;font-weight:800;">MEILLEUR RECORD</div>
                    <strong style="color:#fff;">${esc(topRec.title || "Record")}</strong>
                    <div style="color:#00d4ff;font-weight:900;">${esc(topRec.scoreLabel || "")}</div>
                  </div>
                ` : ""}
                <div class="sc-rows">
                  ${ranked.length > 0 ? ranked.map((p, i) => `
                    <div class="sc-row ${i === 0 ? "top1" : ""}">
                      <div class="sc-row-left">
                        <span>${medalFor(i)}</span>
                        <span class="sc-dot" style="background:${p.color || "#00d4ff"}"></span>
                        <span class="sc-name">${esc(p.name)}</span>
                      </div>
                      <div class="sc-val">${esc(formatPlayerMetric(p, g.id))}</div>
                    </div>
                  `).join("") : `<div class="sc-empty" style="padding:10px;">Aucune partie enregistrée</div>`}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
      return;
    }

    // 3. ANCIENNES SOIRÉES (AVEC LEURS TROPHÉES)
    if (modalTab === "history") {
      const allSess = getSortedSessions();
      if (allSess.length === 0) {
        bodyEl.innerHTML = `<div class="sc-empty">Aucune soirée archivée pour l'instant.</div>`;
        return;
      }
      if (!selectedHistorySessionId || !sessionsData[selectedHistorySessionId]) {
        selectedHistorySessionId = allSess[0].id;
      }
      const chosen = sessionsData[selectedHistorySessionId] || allSess[0];
      const chosenCalc = computeBalancedStandings(chosen.byGame || {});
      const chosenGames = SCORED_GAMES.filter((g) => chosen.byGame?.[g.id]);

      bodyEl.innerHTML = `
        <div class="sc-tabs">
          ${allSess.slice(0, 12).map((s) => `
            <button type="button" class="sc-tab ${s.id === chosen.id ? "active" : ""}" data-hist-id="${s.id}">
              ${s.id === activeSession?.id ? "🔥 " : "📅 "}${esc(s.label)}
            </button>
          `).join("")}
        </div>

        <div class="sc-podium-card">
          <div class="sc-podium-head">
            <span>👑 Palmarès Trophées — ${esc(chosen.label)}</span>
            <span style="font-size:0.74rem;color:#94a3b8;">Salon ${esc(chosen.roomCode || "")}</span>
          </div>
          <div class="sc-rows">${renderBalancedRowsHTML(chosenCalc.standings)}</div>
        </div>

        ${chosenGames.length > 0 ? `
          <div class="sc-podium-grid">
            ${chosenGames.map((g) => {
              const gn = chosen.byGame[g.id];
              const r = sortPlayersForGame(gn.players, g.id);
              return `
                <div class="sc-podium-card">
                  <div class="sc-podium-head"><span>${g.icon} ${g.title}</span><span style="font-size:0.72rem;color:#94a3b8;">${gn.matchesCount || 0} manche(s)</span></div>
                  <div class="sc-rows">
                    ${r.map((p, i) => `
                      <div class="sc-row ${i === 0 ? "top1" : ""}">
                        <div class="sc-row-left"><span>${i === 0 && hasPositiveMetric(p, g.id) ? "🏆" : medalFor(i)}</span><span class="sc-name">${esc(p.name)}</span></div>
                        <div class="sc-val">${esc(formatPlayerMetric(p, g.id))}</div>
                      </div>
                    `).join("")}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        ` : ""}
      `;

      bodyEl.querySelectorAll("[data-hist-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedHistorySessionId = btn.dataset.histId;
          renderModal();
        });
      });
      return;
    }

    // 4. DÉTAIL D'UN JEU SPÉCIFIQUE
    const meta = SCORED_GAME_MAP[modalTab];
    if (meta) {
      const ranked = sortPlayersForGame(allTimeData[meta.id]?.players, meta.id);
      const recs = getMergedRecords(meta.id);
      bodyEl.innerHTML = `
        <div style="font-size:0.82rem;color:#94a3b8;">${meta.icon} <strong>${meta.title}</strong> — ${meta.scoringHint}</div>
        <div class="sc-podium-grid">
          <div class="sc-podium-card">
            <div class="sc-podium-head"><span>🏆 Classement Joueurs All-Time</span></div>
            <div class="sc-rows">
              ${ranked.length > 0 ? ranked.slice(0, 15).map((p, i) => `
                <div class="sc-row ${i === 0 ? "top1" : ""}">
                  <div class="sc-row-left">
                    <span>${medalFor(i)}</span>
                    <span class="sc-dot" style="background:${p.color || "#00d4ff"}"></span>
                    <span class="sc-name">${esc(p.name)}</span>
                    <span class="sc-sub">(${p.games || 0})</span>
                  </div>
                  <div class="sc-val">${esc(formatPlayerMetric(p, meta.id))}</div>
                </div>
              `).join("") : `<div class="sc-empty">Aucun joueur classé</div>`}
            </div>
          </div>

          <div class="sc-podium-card">
            <div class="sc-podium-head"><span>🏅 Records de Parties All-Time</span></div>
            <div class="sc-rows">
              ${recs.length > 0 ? recs.slice(0, 15).map((r, i) => `
                <div class="sc-row ${i === 0 ? "top1" : ""}">
                  <div class="sc-row-left">
                    <span>${medalFor(i)}</span>
                    <div style="min-width:0;">
                      <div class="sc-name">${esc(r.title || "Record")}</div>
                      ${r.detail ? `<div class="sc-sub">${esc(r.detail)}</div>` : ""}
                    </div>
                  </div>
                  <div class="sc-val">${esc(r.scoreLabel || "")}<div class="sc-sub">${formatShortDate(r.ts)}</div></div>
                </div>
              `).join("") : `<div class="sc-empty">Aucun record individuel encore</div>`}
            </div>
          </div>
        </div>
      `;
    }
  }

  function openModal(tab = "session") {
    ensureModal();
    modalTab = tab;
    modalEl.classList.remove("hidden");
    renderModal();
  }

  function refreshAllViews() {
    renderLobbyDashboard();
    renderGamePanel();
    renderModal();
  }

  return {
    connectRoom,
    disconnectRoom,
    recordMatch,
    startNewSession,
    resetAllScores,
    mountLobbyDashboard,
    mountGamePanel,
    unmountGamePanel,
    openModal
  };
}
