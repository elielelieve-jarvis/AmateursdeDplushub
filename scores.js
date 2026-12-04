import {
  ref,
  set,
  onValue,
  runTransaction
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

// Jeux disposant d'un tableau des scores (Pictionary exclu volontairement)
export const SCORED_GAMES = [
  {
    id: "imposteur",
    title: "L'Imposteur",
    icon: "🕵️",
    unit: "pts",
    lowerIsBetter: false,
    defaultOpenInGame: true,
    scoringHint: "Civil +1 pt • Imposteur +2 pts • Mr. White +3 pts"
  },
  {
    id: "zombies",
    title: "Zombies 3D",
    icon: "🧟",
    unit: "kills",
    lowerIsBetter: false,
    defaultOpenInGame: false,
    scoringHint: "Meilleure manche All-Time & total kills"
  },
  {
    id: "bowroyale",
    title: "Bow Royale 3D",
    icon: "🏹",
    unit: "pts",
    lowerIsBetter: false,
    defaultOpenInGame: false,
    scoringHint: "Victoires (+3 pts) & kills / points PvE"
  },
  {
    id: "reflex",
    title: "Test Réflexe",
    icon: "⚡",
    unit: "ms",
    lowerIsBetter: true,
    defaultOpenInGame: true,
    scoringHint: "Temps de réaction le plus rapide (ms) & victoires"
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

function sortPlayersForGame(playersObj, gameId) {
  const meta = SCORED_GAME_MAP[gameId];
  const arr = Object.values(playersObj || {});
  if (meta?.lowerIsBetter) {
    return arr.sort((a, b) => {
      const ba = typeof a.best === "number" && a.best > 0 ? a.best : Infinity;
      const bb = typeof b.best === "number" && b.best > 0 ? b.best : Infinity;
      if (ba !== bb) return ba - bb;
      return (b.wins || 0) - (a.wins || 0);
    });
  }
  if (gameId === "zombies") {
    return arr.sort((a, b) => (b.best || 0) - (a.best || 0) || (b.kills || 0) - (a.kills || 0));
  }
  return arr.sort((a, b) => (b.pts || 0) - (a.pts || 0) || (b.wins || 0) - (a.wins || 0) || (b.kills || 0) - (a.kills || 0));
}

function sortSessionMvp(playersObj) {
  return Object.values(playersObj || {}).sort(
    (a, b) => (b.totalPts || 0) - (a.totalPts || 0) || (b.wins || 0) - (a.wins || 0)
  );
}

function formatPlayerMetric(p, gameId) {
  if (!p) return "—";
  if (gameId === "reflex") {
    const bestTxt = typeof p.best === "number" && p.best > 0 ? `${Math.round(p.best)} ms` : "—";
    return p.wins ? `${bestTxt} (${p.wins}🏆)` : bestTxt;
  }
  if (gameId === "zombies") {
    const waveTxt = p.best ? `M.${p.best}` : "";
    const kTxt = `${p.kills || 0} kills`;
    return waveTxt ? `${waveTxt} • ${kTxt}` : kTxt;
  }
  if (gameId === "bowroyale") {
    return `${p.pts || 0} pts${p.wins ? ` • ${p.wins}🏆` : ""}`;
  }
  return `${p.pts || 0} pts (${p.wins || 0}🏆)`;
}

function injectScoreStyles() {
  if (document.getElementById("dplus-scores-css")) return;
  const st = document.createElement("style");
  st.id = "dplus-scores-css";
  st.textContent = `
    /* Encart permanent du Lobby */
    .sc-lobby-strip {
      display: flex; flex-direction: column; gap: 12px;
      margin-bottom: 18px;
    }
    .sc-lobby-head {
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;
    }
    .sc-lobby-cards {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 10px;
    }
    .sc-mini-card {
      background: rgba(8, 12, 24, 0.9);
      border: 1px solid rgba(255, 255, 255, 0.13);
      border-top: 3px solid var(--sc-accent, #ffb703);
      border-radius: 12px; padding: 10px 12px;
      display: flex; flex-direction: column; gap: 4px;
      cursor: pointer; transition: 0.15s;
    }
    .sc-mini-card:hover { border-color: #fb5607; transform: translateY(-1px); }
    .sc-mini-title { font-size: 0.78rem; font-weight: 800; color: #94a3b8; display: flex; justify-content: space-between; }
    .sc-mini-champ { font-size: 0.94rem; font-weight: 900; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sc-mini-val { font-size: 0.8rem; font-weight: 800; color: #00d4ff; }

    /* Tableau des scores permanent DANS le jeu */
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
      padding: 5px 11px; border-radius: 8px; font-size: 0.8rem; font-weight: 800;
      background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.15);
      color: #cbd5e1; transition: 0.12s;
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
    .sc-row-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .sc-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
    .sc-name { font-weight: 800; color: #f8fafc; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sc-sub { font-size: 0.74rem; color: #94a3b8; }
    .sc-val { font-weight: 900; color: #00d4ff; flex-shrink: 0; text-align: right; }

    /* Podium visuel */
    .sc-podium-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px;
    }
    .sc-podium-card {
      background: rgba(10, 14, 28, 0.92); border: 1px solid rgba(255,255,255,0.12);
      border-radius: 13px; padding: 12px; display: flex; flex-direction: column; gap: 8px;
    }
    .sc-podium-head {
      display: flex; justify-content: space-between; align-items: center;
      border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 6px;
      font-weight: 900; color: #ffb703; font-size: 0.92rem;
    }

    /* Modale Grand Tableau */
    .sc-modal-backdrop {
      position: fixed; inset: 0; z-index: 1000;
      background: rgba(4, 6, 14, 0.85); backdrop-filter: blur(8px);
      display: flex; align-items: center; justify-content: center; padding: 16px;
    }
    .sc-modal-backdrop.hidden { display: none; }
    .sc-modal-box {
      width: 100%; max-width: 820px; max-height: 88vh;
      display: flex; flex-direction: column; gap: 12px;
    }
    .sc-modal-scroll {
      overflow-y: auto; display: flex; flex-direction: column; gap: 12px; padding-right: 4px;
    }
    .sc-empty { text-align: center; padding: 16px; color: #94a3b8; font-size: 0.84rem; }
  `;
  document.head.appendChild(st);
}

export function createScoreManager({ db, esc, getRoomCode, isHost }) {
  injectScoreStyles();

  let allTimeData = {};
  let legacyLeaderboards = {};
  let sessionsData = {};
  let currentSessionId = null;
  let roomSessionUnsub = null;

  // Vues actives à rafraîchir automatiquement
  let lobbyContainer = null;
  let gamePanelContainer = null;
  let gamePanelGameId = null;
  let gamePanelTab = "session"; // "session" | "alltime" | "history"
  let gamePanelExpanded = true;

  let modalEl = null;
  let modalTab = "overview"; // "overview" | "session" | "history" | gameId
  let selectedHistorySessionId = null;

  // Écoutes globales Firebase (légères et permanentes)
  onValue(ref(db, "scoresV2/allTime"), (snap) => {
    allTimeData = snap.val() || {};
    refreshAllViews();
  });

  onValue(ref(db, "scoresV2/sessions"), (snap) => {
    sessionsData = snap.val() || {};
    refreshAllViews();
  });

  // Compatibilité avec les anciens records (ex: leaderboards/zombies)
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
    const lower = SCORED_GAME_MAP[gameId]?.lowerIsBetter;
    return merged.sort((a, b) => {
      const va = a.sortValue ?? a.score ?? 0;
      const vb = b.sortValue ?? b.score ?? 0;
      return lower ? (va - vb) : (vb - va);
    });
  }

  function getAllTimeHeadline(gameId) {
    const meta = SCORED_GAME_MAP[gameId];
    const records = getMergedRecords(gameId);
    const rankedPlayers = sortPlayersForGame(allTimeData[gameId]?.players, gameId);

    if (gameId === "zombies" && records.length > 0) {
      return { champ: records[0].title || "Record", val: records[0].scoreLabel || "—" };
    }
    if (gameId === "reflex" && rankedPlayers.length > 0 && rankedPlayers[0].best > 0) {
      return { champ: rankedPlayers[0].name, val: `${Math.round(rankedPlayers[0].best)} ms` };
    }
    if (rankedPlayers.length > 0) {
      return { champ: rankedPlayers[0].name, val: formatPlayerMetric(rankedPlayers[0], gameId) };
    }
    if (records.length > 0) {
      return { champ: records[0].title || "Record", val: records[0].scoreLabel || "—" };
    }
    return { champ: "Aucun record", val: meta?.scoringHint ? "À battre !" : "—" };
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

  /**
   * Enregistre un match dans la soirée en cours + les records All-Time.
   * payload = {
   *   matchKey?: string,          // évite tout double comptage
   *   record?: { title, scoreLabel, detail?, sortValue },
   *   players: [{ name, color, pts?, wins?, kills?, best?, games? }]
   * }
   */
  async function recordMatch(gameId, payload) {
    const meta = SCORED_GAME_MAP[gameId];
    if (!meta || !payload) return;

    const now = Date.now();
    const matchKey = payload.matchKey ? String(payload.matchKey).replace(/[^a-zA-Z0-9_-]/g, "_") : `m_${now}_${Math.random().toString(36).slice(2, 5)}`;
    const playersArr = Array.isArray(payload.players) ? payload.players : [];
    const sessionId = await ensureActiveSessionId();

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

      if (!s.players) s.players = {};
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

        // Cumul global de la soirée (tous jeux confondus)
        const gp = s.players[pk] || { name: p.name, color: p.color || "#00d4ff", totalPts: 0, wins: 0, gamesPlayed: 0 };
        gp.name = p.name;
        if (p.color) gp.color = p.color;
        gp.totalPts = (gp.totalPts || 0) + addPts + (gameId === "reflex" ? addWins : 0);
        gp.wins = (gp.wins || 0) + addWins;
        gp.gamesPlayed = (gp.gamesPlayed || 0) + addGames;
        s.players[pk] = gp;

        // Cumul soirée pour CE jeu
        const curP = gNode.players[pk] || { name: p.name, color: p.color || "#00d4ff", pts: 0, wins: 0, kills: 0, games: 0, best: null };
        curP.name = p.name;
        if (p.color) curP.color = p.color;
        curP.pts = (curP.pts || 0) + addPts;
        curP.wins = (curP.wins || 0) + addWins;
        curP.kills = (curP.kills || 0) + addKills;
        curP.games = (curP.games || 0) + addGames;
        if (typeof p.best === "number" && p.best > 0) {
          if (curP.best === null || curP.best === undefined) curP.best = p.best;
          else if (meta.lowerIsBetter) curP.best = Math.min(curP.best, p.best);
          else curP.best = Math.max(curP.best, p.best);
        }
        gNode.players[pk] = curP;
      });

      if (payload.record) {
        const prevBest = gNode.bestMatch;
        const better = !prevBest
          || (meta.lowerIsBetter
            ? (payload.record.sortValue < prevBest.sortValue)
            : (payload.record.sortValue > prevBest.sortValue));
        if (better) {
          gNode.bestMatch = { ...payload.record, ts: now };
        }
      }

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
        const ap = node.players[pk] || { name: p.name, color: p.color || "#00d4ff", pts: 0, wins: 0, kills: 0, games: 0, best: null };
        ap.name = p.name;
        if (p.color) ap.color = p.color;
        ap.pts = (ap.pts || 0) + (Number(p.pts) || 0);
        ap.wins = (ap.wins || 0) + (Number(p.wins) || 0);
        ap.kills = (ap.kills || 0) + (Number(p.kills) || 0);
        ap.games = (ap.games || 0) + (typeof p.games === "number" ? p.games : 1);
        if (typeof p.best === "number" && p.best > 0) {
          if (ap.best === null || ap.best === undefined) ap.best = p.best;
          else if (meta.lowerIsBetter) ap.best = Math.min(ap.best, p.best);
          else ap.best = Math.max(ap.best, p.best);
        }
        ap.updatedAt = now;
        node.players[pk] = ap;
      });

      if (payload.record) {
        node.records[matchKey] = { ...payload.record, ts: now };
        // Conserve les 30 meilleurs records pour rester léger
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
    const mvpList = activeSession ? sortSessionMvp(activeSession.players) : [];
    const mvp = mvpList[0] || null;

    lobbyContainer.innerHTML = `
      <div class="card sc-lobby-strip">
        <div class="sc-lobby-head">
          <div>
            <h3 style="color:#ffb703; margin:0; font-size:1rem;">🏆 Records All-Time & Soirée en cours</h3>
            <div style="font-size:0.78rem; color:#94a3b8; margin-top:2px;">
              ${activeSession
                ? `🔥 ${esc(activeSession.label)} — ${mvp ? `Leader soirée : <strong style="color:${mvp.color || "#00d4ff"}">${esc(mvp.name)}</strong> (${mvp.totalPts} pts • ${mvp.wins}🏆)` : "Aucune manche terminée encore"}`
                : "🔥 Nouvelle soirée prête à démarrer !"}
            </div>
          </div>
          <button type="button" id="sc-open-grand" class="btn-ghost" style="border-color:rgba(255,183,3,0.55);color:#ffb703;font-weight:800;padding:6px 12px;font-size:0.84rem;">
            📊 Grand Tableau & Podiums
          </button>
        </div>

        <div class="sc-lobby-cards">
          ${SCORED_GAMES.map((g) => {
            const hl = getAllTimeHeadline(g.id);
            return `
              <div class="sc-mini-card" data-sc-open-tab="${g.id}" style="--sc-accent:${g.id === "imposteur" ? "#ff006e" : (g.id === "zombies" ? "#22c55e" : (g.id === "bowroyale" ? "#fb5607" : "#00d4ff"))}">
                <div class="sc-mini-title"><span>${g.icon} ${g.title}</span><span>ALL-TIME</span></div>
                <div class="sc-mini-champ">🥇 ${esc(hl.champ)}</div>
                <div class="sc-mini-val">${esc(hl.val)}</div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    lobbyContainer.querySelector("#sc-open-grand")?.addEventListener("click", () => openModal("overview"));
    lobbyContainer.querySelectorAll("[data-sc-open-tab]").forEach((card) => {
      card.addEventListener("click", () => openModal(card.dataset.scOpenTab));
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
        tabBody = `<div class="sc-empty">Aucune manche enregistrée sur <strong>${meta.title}</strong> pour cette soirée.<br/><small>${meta.scoringHint}</small></div>`;
      } else {
        tabBody = `
          <div style="font-size:0.76rem;color:#94a3b8;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
            <span>🔥 ${esc(activeSession.label)} • ${sessionGame.matchesCount || 0} manche(s)</span>
            <span>${meta.scoringHint}</span>
          </div>
          <div class="sc-rows">
            ${sessionRanked.map((p, i) => `
              <div class="sc-row ${i === 0 ? "top1" : ""}">
                <div class="sc-row-left">
                  <span>${medalFor(i)}</span>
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

    const sessionLeader = sessionRanked[0];

    gamePanelContainer.innerHTML = `
      <div class="sc-ingame-wrap">
        <div class="sc-ingame-bar" id="sc-ig-toggle">
          <div class="sc-ingame-summary">
            <span>📊 <strong>Scores ${meta.icon}</strong></span>
            <span>🔥 Soirée : <strong>${sessionLeader ? `${esc(sessionLeader.name)} (${esc(formatPlayerMetric(sessionLeader, gamePanelGameId))})` : "—"}</strong></span>
            <span>🏆 All-Time : <strong style="color:#00d4ff;">${esc(headline.champ)} (${esc(headline.val)})</strong></span>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" id="sc-ig-grand" class="btn-ghost btn-mini" style="color:#ffb703;border-color:rgba(255,183,3,0.4);">🏆 Grand Tableau</button>
            <span style="font-size:0.8rem;color:#94a3b8;font-weight:800;">${gamePanelExpanded ? "▲ Masquer" : "▼ Ouvrir"}</span>
          </div>
        </div>

        <div class="sc-ingame-body ${gamePanelExpanded ? "" : "collapsed"}">
          <div class="sc-tabs">
            <button type="button" class="sc-tab ${gamePanelTab === "session" ? "active" : ""}" data-ig-tab="session">🔥 Soirée</button>
            <button type="button" class="sc-tab ${gamePanelTab === "alltime" ? "active" : ""}" data-ig-tab="alltime">🏆 All-Time</button>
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
  // VUE C : GRAND TABLEAU & PODIUMS (MODALE)
  // ==========================================
  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement("div");
    modalEl.className = "sc-modal-backdrop hidden";
    modalEl.innerHTML = `
      <div class="card sc-modal-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <h2 style="color:#ffb703;font-size:1.25rem;margin:0;">🏆 Grand Tableau des Scores & Podiums</h2>
          <div style="display:flex;gap:8px;align-items:center;">
            <button type="button" id="sc-new-session" class="btn-ghost btn-mini hidden" title="Archive la soirée actuelle et repart à zéro">🔄 Nouvelle soirée</button>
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
      if (confirm("Archiver la soirée en cours (elle restera dans Anciennes soirées) et démarrer un nouveau compteur de soirée ?")) {
        await startNewSession();
      }
    });
    return modalEl;
  }

  function renderModal() {
    if (!modalEl || modalEl.classList.contains("hidden")) return;
    const tabsEl = modalEl.querySelector("#sc-modal-tabs");
    const bodyEl = modalEl.querySelector("#sc-modal-body");
    const newSessBtn = modalEl.querySelector("#sc-new-session");
    newSessBtn.classList.toggle("hidden", !isHost());

    const tabs = [
      { id: "overview", label: "🏆 Podiums All-Time" },
      { id: "session", label: "🔥 Récap Soirée" },
      { id: "history", label: "📜 Anciennes soirées" },
      ...SCORED_GAMES.map((g) => ({ id: g.id, label: `${g.icon} ${g.title}` }))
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

    // 1. VUE GLOBALE : PODIUM ALL-TIME DE CHAQUE JEU
    if (modalTab === "overview") {
      bodyEl.innerHTML = `
        <div class="sc-podium-grid">
          ${SCORED_GAMES.map((g) => {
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
                    <div style="color:#94a3b8;font-size:0.7rem;font-weight:800;">MEILLEUR RECORD</div>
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

    // 2. RÉCAP DE LA SOIRÉE EN COURS (TOUS JEUX CONFONDUS + PAR JEU)
    if (modalTab === "session") {
      if (!activeSession || (!activeSession.players && !activeSession.byGame)) {
        bodyEl.innerHTML = `<div class="sc-empty">Aucune partie scorée n'a encore été terminée durant cette soirée.</div>`;
        return;
      }
      const mvp = sortSessionMvp(activeSession.players);
      const playedGames = SCORED_GAMES.filter((g) => activeSession.byGame?.[g.id]);

      bodyEl.innerHTML = `
        <div class="sc-podium-card">
          <div class="sc-podium-head">
            <span>🔥 MVP — ${esc(activeSession.label)}</span>
            <span style="font-size:0.74rem;color:#94a3b8;">Salon ${esc(activeSession.roomCode || "")}</span>
          </div>
          <div class="sc-rows">
            ${mvp.map((p, i) => `
              <div class="sc-row ${i === 0 ? "top1" : ""}">
                <div class="sc-row-left">
                  <span>${medalFor(i)}</span>
                  <span class="sc-dot" style="background:${p.color || "#00d4ff"}"></span>
                  <span class="sc-name">${esc(p.name)}</span>
                  <span class="sc-sub">(${p.gamesPlayed || 0} manches)</span>
                </div>
                <div class="sc-val">${p.totalPts || 0} pts • ${p.wins || 0}🏆</div>
              </div>
            `).join("")}
          </div>
        </div>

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
                      <div class="sc-row-left"><span>${medalFor(i)}</span><span class="sc-name">${esc(p.name)}</span></div>
                      <div class="sc-val">${esc(formatPlayerMetric(p, g.id))}</div>
                    </div>
                  `).join("")}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
      return;
    }

    // 3. ANCIENNES SOIRÉES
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
      const chosenMvp = sortSessionMvp(chosen.players);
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
            <span>👑 Classement général — ${esc(chosen.label)}</span>
            <span style="font-size:0.74rem;color:#94a3b8;">Salon ${esc(chosen.roomCode || "")}</span>
          </div>
          <div class="sc-rows">
            ${chosenMvp.length > 0 ? chosenMvp.map((p, i) => `
              <div class="sc-row ${i === 0 ? "top1" : ""}">
                <div class="sc-row-left">
                  <span>${medalFor(i)}</span>
                  <span class="sc-dot" style="background:${p.color || "#00d4ff"}"></span>
                  <span class="sc-name">${esc(p.name)}</span>
                </div>
                <div class="sc-val">${p.totalPts || 0} pts • ${p.wins || 0}🏆</div>
              </div>
            `).join("") : `<div class="sc-empty">Aucune manche scorée sur cette session.</div>`}
          </div>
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
                        <div class="sc-row-left"><span>${medalFor(i)}</span><span class="sc-name">${esc(p.name)}</span></div>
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

  function openModal(tab = "overview") {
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
    mountLobbyDashboard,
    mountGamePanel,
    unmountGamePanel,
    openModal
  };
}
