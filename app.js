import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref,
  set,
  update,
  remove,
  onValue,
  onDisconnect
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { createScoreManager } from "./scores.js";
import { createMusicManager } from "./music.js";
import { createVoiceManager } from "./voice.js";
import { createWindowManager } from "./workspace.js";

// Configuration Firebase
const firebaseConfig = {
  apiKey: "AIzaSyCXzGLBHbUcDlThNsRNqA4mh6qV_QN7Zag",
  authDomain: "amateurs-de-dplushub.firebaseapp.com",
  databaseURL: "https://amateurs-de-dplushub-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "amateurs-de-dplushub",
  storageBucket: "amateurs-de-dplushub.firebasestorage.app",
  messagingSenderId: "583872190273",
  appId: "1:583872190273:web:dd69041e77751ec204b3c0"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// ==========================================
// CURATION DU SYSTÈME DE CLASSEMENT
// ==========================================
const UNRANKED_GAMES = new Set(["deeptalk", "pictionary"]);

function isScoreAllowed(gameId, payload = null) {
  if (!gameId || UNRANKED_GAMES.has(gameId)) return false;

  if (gameId === "bowroyale" && payload) {
    try {
      const serialized = JSON.stringify(payload).toLowerCase();
      if (
        payload.mode === "pve" ||
        payload.subMode === "pve" ||
        payload.record?.mode === "pve" ||
        /\b(pve|chasse|hunt|bot|bots|coop)\b/i.test(serialized)
      ) {
        return false;
      }
    } catch {
      return false;
    }
  }
  return true;
}

// --- CATALOGUE DES CARTOUCHES ---
const GAMES_CATALOG = [
  // === ESPACE CHILL / SALON 3D ===
  {
    id: "deeptalk",
    title: "DeepTalk · Le Refuge",
    icon: "🏔️",
    desc: "Chalet 3D alpin en multi : balade chill, boussole du temps, constellations, studio audio nature & tableau blanc coop.",
    ready: true,
    noScore: true,
    badge: "CHILL 3D"
  },

  // === JOUABLES COMPÉTITIFS ===
  {
    id: "tournoi",
    title: "Mode Tournoi",
    icon: "🏆",
    desc: "Arbre 1v1 automatique (Échecs, Bow Royale, Smash, Géo, QI, Réflexe) avec Vie en Or, Spectateur & Killcams.",
    ready: true,
    badge: "TOURNOI",
    scoreMeta: { unit: "trophées", mode: "high" }
  },
  {
    id: "zombies",
    title: "Zombies 3D",
    icon: "🧟",
    desc: "Survie coop 3D, 3 cartes à débloquer, 33 armes en boîte mystère, atouts & records All-Time.",
    ready: true
  },
  {
    id: "bowroyale",
    title: "Bow Royale 3D",
    icon: "🏹",
    desc: "FPS 3D en forêt à l'arc : Match à mort, Équipes (classé PvP), Chasse PvE & tags libres.",
    ready: true
  },
  {
    id: "smash",
    title: "Smash / Street Fighter",
    icon: "🥊",
    desc: "Arène 2D 3 étages : Grab/Shield/Frappe, attaques 8-dir, spéciales directionnelles, ledge grab & KO.",
    ready: true,
    scoreMeta: { unit: "KO", mode: "high" }
  },
  {
    id: "trail",
    title: "Course de Trail",
    icon: "🏃‍♂️",
    desc: "Martèle les 2 jambes en alternance façon Biscotte et appuie sur les 2 touches ensemble pour sauter les obstacles.",
    ready: true,
    scoreMeta: { unit: "victoires", mode: "high" }
  },
  {
    id: "monopoly",
    title: "Monopoly D+",
    icon: "🎩",
    desc: "Plateau Parc d'Été sur table en bois, dés 3D Pokéball, 1 à 4 maisons + 3 hôtels, cagnotte & billets volants.",
    ready: true,
    scoreMeta: { unit: "victoires", mode: "high" }
  },
  {
    id: "petitschevaux",
    title: "Les Petits Chevaux",
    icon: "🐴",
    desc: "Plateau français classique 15×15, dé 3D Pokéball sur la map, équipes flexibles & sautillement case par case.",
    ready: true,
    scoreMeta: { unit: "victoires", mode: "high" }
  },
  {
    id: "dames",
    title: "Jeu de Dames",
    icon: "⚫",
    desc: "Dames françaises 10×10 & 8×8 : prise obligatoire majoritaire, rafles, dames volantes & Bot IA.",
    ready: true,
    scoreMeta: { unit: "victoires", mode: "high" }
  },
  {
    id: "solitaire",
    title: "Solitaire",
    icon: "🃏",
    desc: "Klondike classique en solo ou en duel chrono sur exactement la même donne contre les autres.",
    ready: true,
    scoreMeta: { unit: "pts", mode: "high" }
  },
  {
    id: "imposteur",
    title: "L'Imposteur",
    icon: "🕵️",
    desc: "Civils, Imposteurs & Mr. White. Indices tour par tour + packs Sheets.",
    ready: true
  },
  {
    id: "pictionary",
    title: "Pictionary Live",
    icon: "🎨",
    desc: "Gartic Phone maison avec zoom tactile, pot de peinture et idées aléatoires Sheets.",
    ready: true,
    noScore: true
  },
  {
    id: "biscotte",
    title: "Le Jeu de la Biscotte",
    icon: "🥐",
    desc: "Cadence, crampes du poignet et Tue-l'Amour. Règle unique : ne pas finir dernier.",
    ready: true
  },
  {
    id: "testqi",
    title: "Test de QI",
    icon: "🧠",
    desc: "Matrices visuelles Mensa, dominos, suites & logique — avec classement officiel des QI du groupe.",
    ready: true,
    scoreMeta: { unit: "QI", mode: "high" }
  },
  {
    id: "reflex",
    title: "Test Réflexe",
    icon: "⚡",
    desc: "Clique dès le flash néon. Le plus rapide rafle la mise.",
    ready: true
  },
  {
    id: "geographie",
    title: "Géographie Games",
    icon: "🌍",
    desc: "Capitales, drapeaux, cartes & duels géographiques chronométrés.",
    ready: true,
    scoreMeta: { unit: "pts", mode: "high" }
  },
  {
    id: "murder",
    title: "Murder",
    icon: "🔪",
    desc: "Un tueur, un shérif, des innocents : collecte les indices et survis dans le noir.",
    ready: true,
    scoreMeta: { unit: "victoires", mode: "high" }
  },
  {
    id: "chess",
    title: "Échecs (Chess)",
    icon: "♟️",
    desc: "Duels d'échecs en ligne avec pendule, coups légaux et classement Elo de la soirée.",
    ready: true,
    scoreMeta: { unit: "victoires", mode: "high" }
  },
  {
    id: "loupgarou",
    title: "Loup-Garou",
    icon: "🐺",
    desc: "Village, Loups, Voyante & Sorcière : mensonges en vocal et votes sous tension.",
    ready: true,
    scoreMeta: { unit: "victoires", mode: "high" }
  },

  // === À VENIR ===
  {
    id: "zenith",
    title: "D+ : Sur les Traces du Zénith",
    icon: "⚡",
    desc: "RPG Pokémon maison dans la Montagne Noire : explore, capture, monte ton équipe et affronte tes potes en duel.",
    ready: false,
    badge: "POKÉMON RPG",
    scoreMeta: { unit: "badges", mode: "high" }
  },
  {
    id: "billard",
    title: "Billard 8-Ball",
    icon: "🎱",
    desc: "Billard américain 1v1 physique : pleines vs rayées, effets de queue, bandes réalistes & bille noire décisive.",
    ready: false,
    scoreMeta: { unit: "victoires", mode: "high" }
  },
  {
    id: "puissance4",
    title: "Puissance 4",
    icon: "🔴",
    desc: "Alignement stratégique 1v1 en ligne avec gravité animée, chronomètre & Bot IA.",
    ready: false,
    scoreMeta: { unit: "victoires", mode: "high" }
  },
  {
    id: "uno",
    title: "UNO",
    icon: "🎴",
    desc: "Le classique briseur d'amitiés : +2, +4 empilables, Inversion, changement de couleur & bouton UNO !",
    ready: false,
    scoreMeta: { unit: "victoires", mode: "high" }
  },
  {
    id: "jeuxdes",
    title: "Jeux de Dés",
    icon: "🎲",
    desc: "Pack de classiques avec dés 3D Pokéball : Yam's (Yahtzee), 421, 5000 & duels de hasard.",
    ready: false,
    scoreMeta: { unit: "victoires", mode: "high" }
  },
  {
    id: "jeuxcartes",
    title: "Jeux de Cartes",
    icon: "♠️",
    desc: "Table de cartes multi : Président (Trouduc), Blackjack, 8 Américain & Bataille Corse.",
    ready: false,
    scoreMeta: { unit: "victoires", mode: "high" }
  },
  {
    id: "ileminijeux",
    title: "L'Île aux Mini-Jeux",
    icon: "🏝️",
    desc: "Progression sur une île façon Plato / Wii Sports remplie d'épreuves et de mini-jeux rapides.",
    ready: false,
    scoreMeta: { unit: "étoiles", mode: "high" }
  },
  {
    id: "hideandseek",
    title: "Hide & Seek",
    icon: "🙈",
    desc: "Cache-cache 3D survolté : planque-toi dans le décor avant la fin du chrono.",
    ready: false,
    scoreMeta: { unit: "victoires", mode: "high" }
  }
];

const FEATURED_RANKED_GAMES = GAMES_CATALOG
  .filter((g) => g.ready && !g.noScore && !UNRANKED_GAMES.has(g.id))
  .map((g) => g.id);

// --- PANOPLIE BRAINROT / CRINGE ---
const MASCOT_PARTS = {
  skin: [
    { name: "Humain", fill: "#f6c9a0", shade: "#dc9d6b" },
    { name: "Coup de soleil", fill: "#ff6b6b", shade: "#c92a2a" },
    { name: "Shrek Toxic", fill: "#84cc16", shade: "#4d7c0f" },
    { name: "Marron Caca", fill: "#854d0e", shade: "#573207" },
    { name: "Cadavre", fill: "#cbd5e1", shade: "#64748b" },
    { name: "Jaunisse", fill: "#facc15", shade: "#ca8a04" },
    { name: "Glacier", fill: "#38bdf8", shade: "#0284c7" },
    { name: "Néon", fill: "#c084fc", shade: "#7e22ce" }
  ],
  hair: [
    { name: "Chauve Brillant" },
    { name: "Calvitie Stade 4" },
    { name: "Étron sur le crâne" },
    { name: "Coupe Brocoli" },
    { name: "Cône de chantier" },
    { name: "Casquette A+" },
    { name: "Bonnet Trail" },
    { name: "Crête Punk" },
    { name: "Antenne Alien" },
    { name: "Coupe Bol" }
  ],
  eyes: [
    { name: "Louche à mort" },
    { name: "Cyclope Géant" },
    { name: "Yeux Explosés" },
    { name: "Zéro QI" },
    { name: "3 Yeux" },
    { name: "Chiale sa race" },
    { name: "Lunettes Trail" },
    { name: "Visière Cyber" },
    { name: "Vénère" },
    { name: "Censuré" }
  ],
  mouth: [
    { name: "Cul à la bouche" },
    { name: "Bave Dégueu" },
    { name: "Dents Pourries" },
    { name: "Langue Géante" },
    { name: "Vomi Arc-en-ciel" },
    { name: "Lèvres Botox" },
    { name: "Sourire Sigma" },
    { name: "Moustache Louche" },
    { name: "Barbe d'Ermite" },
    { name: "Choc Total" }
  ]
};

// --- ÉTAT LOCAL ---
let myId = sessionStorage.getItem("dplus_myId") || ("p_" + Math.random().toString(36).slice(2, 10));
sessionStorage.setItem("dplus_myId", myId);

let myPseudo = localStorage.getItem("dplus_pseudo") || "";
let myColor = localStorage.getItem("dplus_color") || "#fb5607";
let myAvatar = "";
let roomCode = localStorage.getItem("dplus_room") || "DPLUS";

let avatarMode = "mascot";
let mascotState = (() => {
  try {
    const saved = JSON.parse(localStorage.getItem("dplus_mascot"));
    if (saved && typeof saved.skin === "number") {
      return {
        skin: Math.abs(saved.skin) % MASCOT_PARTS.skin.length,
        hair: Math.abs(saved.hair) % MASCOT_PARTS.hair.length,
        eyes: Math.abs(saved.eyes) % MASCOT_PARTS.eyes.length,
        mouth: Math.abs(saved.mouth) % MASCOT_PARTS.mouth.length
      };
    }
  } catch {}
  return { skin: 0, hair: 0, eyes: 0, mouth: 0 };
})();

let players = {};
let hostId = null;
let currentGameId = null;
let activeCartridge = null;
let roomUnsubs = [];
let connectedUnsub = null;
let isInRoom = false;
let hostLoaded = false;
let gameUnsubs = [];
let playerListeners = [];
let serverTimeOffset = 0;

onValue(ref(db, ".info/serverTimeOffset"), (snap) => {
  serverTimeOffset = snap.val() || 0;
});

// --- RÉFÉRENCES DOM ORIGINALES ---
const screens = {
  login: document.getElementById("screen-login"),
  lobby: document.getElementById("screen-lobby"),
  game: document.getElementById("screen-game")
};
const inputPseudo = document.getElementById("input-pseudo");
const inputRoom = document.getElementById("input-room");
const elRoom = document.getElementById("display-room");
const elPlayersList = document.getElementById("players-list");
const elPlayerCount = document.getElementById("player-count");
const elGamePlayerCount = document.getElementById("game-player-count");
const elGameRoomPlayers = document.getElementById("game-room-players");
const elHostBadge = document.getElementById("host-status-badge");
const elLobbyInst = document.getElementById("lobby-instruction");
const elGamesGrid = document.getElementById("games-grid");
const elGameTitle = document.getElementById("active-game-title");
const elGameStage = document.getElementById("game-stage");
const btnBackLobby = document.getElementById("btn-back-lobby");

if (myPseudo) inputPseudo.value = myPseudo;
if (roomCode) inputRoom.value = roomCode;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

const safeAvatar = (url) =>
  (typeof url === "string" && url.startsWith("data:image/png;base64,")) ? url : "";

function showScreen(name) {
  Object.entries(screens).forEach(([k, el]) => el?.classList.toggle("active", k === name));
}

// ==========================================
// 💬 CHAT DU SALON (DANS SA FENÊTRE NÉON)
// ==========================================
function createHubChatManager({ isVisible, onUnreadChange, onToastClick }) {
  if (!document.getElementById("dplus-chat-css")) {
    const st = document.createElement("style");
    st.id = "dplus-chat-css";
    st.textContent = `
      .cht-drawer {
        display: flex; flex-direction: column; gap: 7px; height: 100%; width: 100%;
      }
      .cht-head { display: flex; justify-content: flex-end; align-items: center; gap: 6px; }
      .cht-list {
        flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 6px;
        padding: 2px;
      }
      .cht-msg {
        display: flex; gap: 7px; align-items: flex-start;
        padding: 6px 8px; border-radius: 10px;
        background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08);
      }
      .cht-msg.mine {
        background: rgba(0, 212, 255, 0.13); border-color: rgba(0, 212, 255, 0.34);
      }
      .cht-av {
        width: 24px; height: 24px; border-radius: 50%; flex-shrink: 0;
        object-fit: cover; border: 1.5px solid var(--cc, #00d4ff); background: #090b14;
        display: inline-flex; align-items: center; justify-content: center;
        font-size: 0.62rem; font-weight: 900; color: #fff;
      }
      .cht-msg-body { min-width: 0; flex: 1; }
      .cht-msg-meta {
        display: flex; justify-content: space-between; align-items: baseline; gap: 6px;
        font-size: 0.72rem; margin-bottom: 1px;
      }
      .cht-msg-text {
        font-size: 0.82rem; color: #f1f5f9; line-height: 1.32;
        word-break: break-word; white-space: pre-wrap;
      }
      .cht-react-bar { display: flex; gap: 4px; flex-wrap: wrap; }
      .cht-react-btn {
        flex: 1; min-width: 28px; padding: 3px 0; border-radius: 7px; font-size: 0.9rem;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.14);
        cursor: pointer; transition: 0.1s;
      }
      .cht-react-btn:hover { background: rgba(0, 212, 255, 0.24); transform: scale(1.08); }
      .cht-form { display: flex; gap: 6px; align-items: center; }
      .cht-form input { flex: 1; min-width: 0; font-size: 0.82rem; padding: 7px 9px; border-radius: 9px; }

      .cht-toast {
        position: fixed; bottom: 72px; right: 16px; z-index: 900;
        max-width: min(320px, calc(100vw - 32px));
        display: flex; align-items: center; gap: 8px;
        padding: 9px 13px; border-radius: 14px; cursor: pointer;
        background: rgba(9, 13, 26, 0.95); backdrop-filter: blur(8px);
        border: 1.5px solid #00d4ff; color: #f8fafc;
        box-shadow: 0 10px 30px rgba(0,0,0,0.65), 0 0 16px rgba(0, 212, 255, 0.25);
        font-size: 0.82rem;
        opacity: 0; pointer-events: none; transform: translateY(12px);
        transition: opacity 0.2s, transform 0.2s;
      }
      .cht-toast.show { opacity: 1; pointer-events: auto; transform: translateY(0); }
    `;
    document.head.appendChild(st);
  }

  let ac = null;
  let soundMuted = localStorage.getItem("dplus_chat_muted") === "1";

  function playPopSound() {
    if (soundMuted) return;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      const now = ac.currentTime;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(580, now);
      o.frequency.exponentialRampToValueAtTime(860, now + 0.065);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      o.connect(g); g.connect(ac.destination);
      o.start(now); o.stop(now + 0.08);
    } catch {}
  }

  const rootEl = document.createElement("div");
  rootEl.className = "cht-drawer";
  rootEl.innerHTML = `
    <div class="cht-head">
      <button type="button" id="cht-sound" class="btn-ghost btn-mini" title="Bip de notification">${soundMuted ? "🔕" : "🔔"}</button>
      <button type="button" id="cht-clear" class="btn-ghost btn-mini" style="display:none;" title="Vider le chat (Hôte)">🗑️</button>
    </div>
    <div id="cht-list" class="cht-list"></div>
    <div class="cht-react-bar">
      ${["😂", "🔥", "💀", "🤡", "🥐", "🏆", "💩", "👀"].map((em) => `
        <button type="button" class="cht-react-btn" data-em="${em}">${em}</button>
      `).join("")}
    </div>
    <form id="cht-form" class="cht-form">
      <input id="cht-input" type="text" maxlength="260" placeholder="Écris un message..." autocomplete="off" />
      <button type="submit" class="btn-primary btn-mini" style="padding:7px 11px;">➤</button>
    </form>
  `;

  const toastEl = document.createElement("div");
  toastEl.className = "cht-toast";
  document.body.appendChild(toastEl);

  const listEl = rootEl.querySelector("#cht-list");
  const inputEl = rootEl.querySelector("#cht-input");
  const soundBtn = rootEl.querySelector("#cht-sound");
  const clearBtn = rootEl.querySelector("#cht-clear");

  let chatRoomCode = null;
  let chatUnsub = null;
  let unread = 0;
  let seenIds = new Set();
  let initialLoaded = false;
  let toastTimer = null;
  let lastSendAt = 0;

  ["keydown", "keyup", "keypress"].forEach((ev) => {
    inputEl.addEventListener(ev, (e) => e.stopPropagation());
  });

  function showToast(msg) {
    toastEl.innerHTML = `
      <span style="font-size:1.1rem;">💬</span>
      <div style="min-width:0;overflow:hidden;">
        <div style="font-weight:900;font-size:0.75rem;color:${msg.color || "#00d4ff"};">${esc(msg.name || "Joueur")}</div>
        <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(msg.text || "")}</div>
      </div>
    `;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3600);
  }

  async function sendMessage(rawText) {
    const text = String(rawText || "").trim().slice(0, 260);
    if (!text || !chatRoomCode) return;
    const nowPerf = performance.now();
    if (nowPerf - lastSendAt < 350) return;
    lastSendAt = nowPerf;

    const ts = Date.now() + serverTimeOffset;
    const msgId = `m_${ts}_${Math.random().toString(36).slice(2, 6)}`;
    seenIds.add(msgId);
    await set(ref(db, `rooms/${chatRoomCode}/chat/${msgId}`), {
      id: msgId,
      uid: myId,
      name: myPseudo || "Joueur",
      color: myColor || "#00d4ff",
      avatar: myAvatar || "",
      text,
      ts
    });
  }

  function formatHHMM(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function renderMessages(rawObj) {
    const entries = Object.entries(rawObj || {})
      .map(([k, v]) => ({ ...(v || {}), _k: k }))
      .filter((m) => m && m.text)
      .sort((a, b) => (a.ts || 0) - (b.ts || 0));

    if (hostId === myId && entries.length > 60 && chatRoomCode) {
      const toRemove = entries.slice(0, entries.length - 60);
      const patch = {};
      toRemove.forEach((m) => { patch[m._k] = null; });
      update(ref(db, `rooms/${chatRoomCode}/chat`), patch);
    }

    const visibleNow = Boolean(isVisible?.());
    if (initialLoaded) {
      const fresh = entries.filter((m) => !seenIds.has(m.id || m._k) && m.uid !== myId);
      if (fresh.length > 0) {
        playPopSound();
        if (!visibleNow) {
          unread += fresh.length;
          showToast(fresh[fresh.length - 1]);
          onUnreadChange?.(unread);
        }
      }
    }
    entries.forEach((m) => seenIds.add(m.id || m._k));
    initialLoaded = true;

    const nearBottom = listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 65;

    if (entries.length === 0) {
      listEl.innerHTML = `<div style="text-align:center;color:#64748b;font-size:0.78rem;padding:20px 8px;">Aucun message encore — balance la première vanne !</div>`;
    } else {
      listEl.innerHTML = entries.map((m) => {
        const av = safeAvatar(m.avatar);
        const avHtml = av
          ? `<img class="cht-av" style="--cc:${m.color || "#00d4ff"};" src="${av}" alt="" />`
          : `<span class="cht-av" style="--cc:${m.color || "#00d4ff"};">${esc((m.name || "?").slice(0, 2).toUpperCase())}</span>`;
        return `
          <div class="cht-msg ${m.uid === myId ? "mine" : ""}">
            ${avHtml}
            <div class="cht-msg-body">
              <div class="cht-msg-meta">
                <strong style="color:${m.color || "#00d4ff"};">${esc(m.name || "Joueur")}</strong>
                <span style="color:#64748b;font-size:0.66rem;">${formatHHMM(m.ts)}</span>
              </div>
              <div class="cht-msg-text">${esc(m.text)}</div>
            </div>
          </div>
        `;
      }).join("");
    }

    if (nearBottom || visibleNow) listEl.scrollTop = listEl.scrollHeight;
  }

  toastEl.addEventListener("click", () => {
    toastEl.classList.remove("show");
    onToastClick?.();
  });

  soundBtn.addEventListener("click", () => {
    soundMuted = !soundMuted;
    localStorage.setItem("dplus_chat_muted", soundMuted ? "1" : "0");
    soundBtn.textContent = soundMuted ? "🔕" : "🔔";
  });

  clearBtn.addEventListener("click", () => {
    if (hostId !== myId || !chatRoomCode) return;
    if (confirm("Vider tous les messages du chat du salon ?")) {
      remove(ref(db, `rooms/${chatRoomCode}/chat`));
    }
  });

  rootEl.querySelectorAll("[data-em]").forEach((b) => {
    b.addEventListener("click", () => sendMessage(b.dataset.em));
  });

  rootEl.querySelector("#cht-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const val = inputEl.value;
    inputEl.value = "";
    sendMessage(val);
  });

  return {
    el: rootEl,
    connectRoom(code) {
      this.disconnectRoom();
      chatRoomCode = code;
      if (!code) return;
      this.refreshPermissions();
      chatUnsub = onValue(ref(db, `rooms/${code}/chat`), (snap) => {
        renderMessages(snap.val() || {});
      });
    },
    disconnectRoom() {
      if (chatUnsub) { chatUnsub(); chatUnsub = null; }
      chatRoomCode = null;
      unread = 0;
      seenIds.clear();
      initialLoaded = false;
      toastEl.classList.remove("show");
      onUnreadChange?.(0);
    },
    onWindowShown() {
      unread = 0;
      toastEl.classList.remove("show");
      onUnreadChange?.(0);
      listEl.scrollTop = listEl.scrollHeight;
    },
    refreshPermissions() {
      clearBtn.style.display = (hostId === myId && chatRoomCode) ? "" : "none";
    }
  };
}

// ==========================================
// MOTEURS GLOBAUX & FENÊTRES FLOTTANTES NÉON
// ==========================================
const windowManager = createWindowManager();

const scoreManager = createScoreManager({
  db,
  esc,
  getRoomCode: () => roomCode,
  isHost: () => hostId === myId,
  featuredGames: FEATURED_RANKED_GAMES
});

const musicManager = createMusicManager({
  db,
  esc,
  isHost: () => hostId === myId,
  getPseudo: () => myPseudo,
  now: () => Date.now() + serverTimeOffset
});

const voiceManager = createVoiceManager({
  db,
  esc,
  safeAvatar,
  getMyInfo: () => ({ id: myId, name: myPseudo, color: myColor, avatar: myAvatar }),
  isHost: () => hostId === myId
});

const chatManager = createHubChatManager({
  isVisible: () => windowManager.isWindowVisible("chat"),
  onUnreadChange: (count) => {
    windowManager.setBadge("chat", count > 0 ? (count > 9 ? "9+" : String(count)) : "");
  },
  onToastClick: () => windowManager.setWindowOpen("chat", true)
});

// 1. Fenêtre 💬 Chat du Salon
const vwInit = window.innerWidth || 1280;
windowManager.registerWindow({
  id: "chat",
  title: "Chat du Salon",
  shortTitle: "Chat",
  icon: "💬",
  color: "#00d4ff",
  contentEl: chatManager.el,
  defaultRect: { x: Math.max(16, vwInit - 365), y: 82, w: 345, h: 420, open: false },
  miniHeight: 132,
  onOpenChange: (open) => { if (open) chatManager.onWindowShown(); }
});

// 2. Fenêtre 🎵 Musique YouTube
const musDrawerEl = document.querySelector(".mus-drawer");
if (musDrawerEl) {
  musDrawerEl.classList.remove("closed");
  musDrawerEl.querySelectorAll("input").forEach((inp) => {
    ["keydown", "keyup", "keypress"].forEach((ev) => inp.addEventListener(ev, (e) => e.stopPropagation()));
  });
  windowManager.registerWindow({
    id: "music",
    title: "Jukebox YouTube",
    shortTitle: "Musique",
    icon: "🎵",
    color: "#ff006e",
    contentEl: musDrawerEl,
    defaultRect: { x: Math.max(16, vwInit - 395), y: 92, w: 375, h: 490, open: false },
    miniHeight: 122
  });
}

// 3. Fenêtre 🎙️ Vocal & Proximité 3D
const vocDrawerEl = document.querySelector(".voc-drawer");
if (vocDrawerEl) {
  vocDrawerEl.classList.remove("closed");
  windowManager.registerWindow({
    id: "voice",
    title: "Vocal & Proximité 3D",
    shortTitle: "Vocal",
    icon: "🎙️",
    color: "#22c55e",
    contentEl: vocDrawerEl,
    defaultRect: { x: 24, y: 92, w: 335, h: 400, open: false },
    miniHeight: 112,
    onOpenChange: (open) => { if (open) voiceManager.refreshPermissions(); }
  });
}

// 4. Fenêtre 🏆 Records & Trophées (au lieu du gros bandeau fixe qui mangeait le lobby)
const scoresWinContent = document.createElement("div");
scoreManager.mountLobbyDashboard(scoresWinContent);
windowManager.registerWindow({
  id: "scores",
  title: "Records & Trophées",
  shortTitle: "Records",
  icon: "🏆",
  color: "#ffb703",
  contentEl: scoresWinContent,
  defaultRect: { x: Math.max(20, Math.round((vwInit - 600) / 2)), y: 82, w: Math.min(620, vwInit - 40), h: 275, open: false },
  miniHeight: 116
});

// Branche les 4 onglets néon dans la barre du haut originale (Lobby ET En Jeu)
const lobbyTopRight = document.querySelector("#screen-lobby .topbar-right");
const gameTopRight =
  document.querySelector("#screen-game .topbar-right") ||
  btnBackLobby?.parentElement ||
  document.querySelector("#screen-game .topbar");

windowManager.attachTopbarButtons(lobbyTopRight, true);
windowManager.attachTopbarButtons(gameTopRight, true);

// Sondes invisibles pour synchroniser les pastilles Musique & Vocal sur les onglets
const hiddenProbeBox = document.createElement("div");
hiddenProbeBox.style.display = "none";
document.body.appendChild(hiddenProbeBox);

const musProbeBtn = musicManager.attachButton(hiddenProbeBox, false);
if (musProbeBtn) {
  const syncMusBadge = () => {
    if (musProbeBtn.classList.contains("blocked")) windowManager.setBadge("music", "🔊", { alert: true });
    else if (musProbeBtn.classList.contains("playing")) windowManager.setBadge("music", "▶", { green: true });
    else windowManager.setBadge("music", "");
  };
  new MutationObserver(syncMusBadge).observe(musProbeBtn, { attributes: true, childList: true, subtree: true });
}

const vocProbeBtn = voiceManager.attachButton(hiddenProbeBox, false);
if (vocProbeBtn) {
  const syncVocBadge = () => {
    const m = (vocProbeBtn.textContent || "").match(/\((\d+)\)/);
    const cnt = m ? m[1] : "";
    if (vocProbeBtn.classList.contains("muted")) windowManager.setBadge("voice", "🔇");
    else if (vocProbeBtn.classList.contains("connected")) windowManager.setBadge("voice", cnt || "ON", { green: true });
    else if (cnt && Number(cnt) > 0) windowManager.setBadge("voice", cnt, { green: true });
    else windowManager.setBadge("voice", "");
  };
  new MutationObserver(syncVocBadge).observe(vocProbeBtn, { attributes: true, childList: true, subtree: true });
}

// Encart des scores du jeu en cours (repliable au-dessus de la zone de jeu)
let elGameScoresPanel = document.getElementById("game-scores-panel");
if (!elGameScoresPanel && elGameStage) {
  elGameScoresPanel = document.createElement("div");
  elGameScoresPanel.id = "game-scores-panel";
  elGameStage.insertAdjacentElement("beforebegin", elGameScoresPanel);
}

// ==========================================
// STUDIO AVATAR : 1. GÉNÉRATEUR BRAINROT
// ==========================================
const mascotCanvas = document.getElementById("mascot-canvas");
const mCtx = mascotCanvas.getContext("2d");

function renderMascot() {
  const c = mCtx;
  const W = mascotCanvas.width;
  const H = mascotCanvas.height;
  const skin = MASCOT_PARTS.skin[mascotState.skin];

  c.clearRect(0, 0, W, H);
  const bg = c.createRadialGradient(W / 2, H / 2, 12, W / 2, H / 2, 95);
  bg.addColorStop(0, myColor + "55");
  bg.addColorStop(1, "#090b14");
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  c.fillStyle = myColor;
  c.beginPath();
  c.ellipse(80, 158, 52, 34, 0, Math.PI, 0);
  c.fill();
  c.strokeStyle = "rgba(255,255,255,0.35)";
  c.lineWidth = 2;
  c.stroke();

  c.fillStyle = skin.shade;
  c.fillRect(68, 114, 24, 20);

  c.fillStyle = skin.shade;
  c.beginPath();
  c.arc(36, 84, 10, 0, Math.PI * 2);
  c.arc(124, 84, 10, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = skin.fill;
  c.beginPath();
  c.arc(80, 82, 44, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "rgba(0,0,0,0.3)";
  c.lineWidth = 3;
  c.stroke();

  const e = mascotState.eyes;
  c.lineCap = "round";

  if (e === 0) {
    c.fillStyle = "#ffffff"; c.strokeStyle = "#111827"; c.lineWidth = 2.5;
    c.beginPath(); c.arc(62, 76, 12, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(98, 79, 10, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = "#111827";
    c.beginPath(); c.arc(70, 73, 4.5, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(91, 82, 4.5, 0, Math.PI * 2); c.fill();
  } else if (e === 1) {
    c.fillStyle = "#ffffff"; c.strokeStyle = "#111827"; c.lineWidth = 3;
    c.beginPath(); c.arc(80, 74, 21, 0, Math.PI * 2); c.fill(); c.stroke();
    c.strokeStyle = "#ef4444"; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(62, 72); c.lineTo(68, 74); c.moveTo(98, 76); c.lineTo(92, 75); c.stroke();
    c.fillStyle = "#00d4ff"; c.beginPath(); c.arc(80, 74, 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#090b14"; c.beginPath(); c.arc(80, 74, 5, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(76, 70, 2.5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#18181b"; c.lineWidth = 5;
    c.beginPath(); c.moveTo(56, 51); c.quadraticCurveTo(80, 45, 104, 51); c.stroke();
  } else if (e === 2) {
    c.fillStyle = "#fee2e2"; c.strokeStyle = "#991b1b"; c.lineWidth = 2.5;
    c.beginPath(); c.arc(62, 76, 13, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(98, 76, 13, 0, Math.PI * 2); c.fill(); c.stroke();
    c.strokeStyle = "#ef4444"; c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(50, 74); c.lineTo(57, 76); c.moveTo(68, 86); c.lineTo(65, 80);
    c.moveTo(110, 75); c.lineTo(103, 76); c.moveTo(92, 66); c.lineTo(96, 72);
    c.stroke();
    c.fillStyle = "#000000";
    c.beginPath(); c.arc(62, 76, 2.8, 0, Math.PI * 2); c.arc(98, 76, 2.8, 0, Math.PI * 2); c.fill();
  } else if (e === 3) {
    c.fillStyle = "#ffffff"; c.strokeStyle = "#111827"; c.lineWidth = 2;
    c.beginPath(); c.arc(58, 72, 10, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(102, 82, 11, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = "#111827";
    c.beginPath(); c.arc(52, 71, 3.5, 0, Math.PI * 2); c.arc(108, 84, 3.5, 0, Math.PI * 2); c.fill();
  } else if (e === 4) {
    const drawEye = (x, y, r) => {
      c.fillStyle = "#ffffff"; c.strokeStyle = "#111827"; c.lineWidth = 2;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = "#111827"; c.beginPath(); c.arc(x, y, r * 0.45, 0, Math.PI * 2); c.fill();
    };
    drawEye(62, 79, 8.5); drawEye(98, 79, 8.5); drawEye(80, 58, 9);
  } else if (e === 5) {
    c.fillStyle = "rgba(0, 212, 255, 0.78)";
    c.beginPath(); c.roundRect(56, 78, 12, 36, 6); c.roundRect(92, 78, 12, 36, 6); c.fill();
    c.fillStyle = "#ffffff"; c.strokeStyle = "#0284c7"; c.lineWidth = 2.5;
    c.beginPath(); c.arc(62, 76, 10, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(98, 76, 10, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = "#090b14";
    c.beginPath(); c.arc(62, 74, 4.5, 0, Math.PI * 2); c.arc(98, 74, 4.5, 0, Math.PI * 2); c.fill();
  } else if (e === 6) {
    const g = c.createLinearGradient(44, 68, 116, 86);
    g.addColorStop(0, "#ffb703"); g.addColorStop(0.5, "#ff006e"); g.addColorStop(1, "#00d4ff");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(42, 68); c.lineTo(118, 68); c.lineTo(114, 86); c.lineTo(86, 86);
    c.lineTo(80, 79); c.lineTo(74, 86); c.lineTo(46, 86); c.closePath();
    c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 2.5; c.stroke();
  } else if (e === 7) {
    c.fillStyle = "#090b14";
    c.beginPath(); c.roundRect(42, 67, 76, 18, 8); c.fill();
    c.strokeStyle = "#00d4ff"; c.lineWidth = 3; c.stroke();
    c.strokeStyle = "#ff006e"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(50, 76); c.lineTo(110, 76); c.stroke();
  } else if (e === 8) {
    c.fillStyle = "#ffffff";
    c.beginPath(); c.arc(64, 79, 8, 0, Math.PI * 2); c.arc(96, 79, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ff006e";
    c.beginPath(); c.arc(65, 79, 4, 0, Math.PI * 2); c.arc(95, 79, 4, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#111827"; c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(50, 66); c.lineTo(75, 74); c.moveTo(110, 66); c.lineTo(85, 74); c.stroke();
  } else if (e === 9) {
    c.fillStyle = "#000000"; c.fillRect(38, 66, 84, 22);
    c.strokeStyle = "#ff006e"; c.lineWidth = 2; c.strokeRect(38, 66, 84, 22);
    c.fillStyle = "#ffffff"; c.font = "900 11px sans-serif"; c.textAlign = "center";
    c.fillText("CENSURÉ", 80, 81);
  }

  const h = mascotState.hair;
  if (h === 0) {
    c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 4;
    c.beginPath(); c.arc(80, 82, 35, Math.PI * 1.18, Math.PI * 1.42); c.stroke();
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.moveTo(58, 43); c.lineTo(60, 49); c.lineTo(66, 51); c.lineTo(60, 53);
    c.lineTo(58, 59); c.lineTo(56, 53); c.lineTo(50, 51); c.lineTo(56, 49);
    c.closePath(); c.fill();
  } else if (h === 1) {
    c.fillStyle = "#3f3f46";
    c.beginPath();
    c.arc(38, 72, 10, 0, Math.PI * 2); c.arc(35, 81, 8, 0, Math.PI * 2);
    c.arc(122, 72, 10, 0, Math.PI * 2); c.arc(125, 81, 8, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#27272a"; c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(64, 42); c.quadraticCurveTo(80, 32, 98, 46);
    c.moveTo(68, 46); c.quadraticCurveTo(82, 38, 95, 50);
    c.stroke();
    c.strokeStyle = "rgba(255,255,255,0.65)"; c.lineWidth = 3;
    c.beginPath(); c.arc(80, 82, 34, Math.PI * 1.25, Math.PI * 1.4); c.stroke();
  } else if (h === 2) {
    c.fillStyle = "#78350f"; c.strokeStyle = "#451a03"; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(80, 44, 30, 11, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(80, 33, 21, 9, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(68, 28); c.quadraticCurveTo(82, 8, 92, 28); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = "#84cc16"; c.lineWidth = 2;
    c.beginPath();
    c.moveTo(56, 26); c.quadraticCurveTo(52, 18, 58, 12);
    c.moveTo(104, 26); c.quadraticCurveTo(108, 18, 102, 12);
    c.stroke();
  } else if (h === 3) {
    c.fillStyle = "#292524";
    const puffs = [[52,48,14],[66,38,16],[82,35,17],[98,40,15],[108,50,13],[74,48,14],[90,48,14]];
    puffs.forEach(([x,y,r]) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); });
  } else if (h === 4) {
    c.fillStyle = "#f97316";
    c.beginPath(); c.ellipse(80, 49, 38, 8, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(54, 48); c.lineTo(74, 8); c.lineTo(86, 8); c.lineTo(106, 48); c.closePath(); c.fill();
    c.fillStyle = "#f8fafc";
    c.beginPath(); c.moveTo(64, 31); c.lineTo(96, 31); c.lineTo(99, 39); c.lineTo(61, 39); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(70, 17); c.lineTo(90, 17); c.lineTo(92, 23); c.lineTo(68, 23); c.closePath(); c.fill();
  } else if (h === 5) {
    c.fillStyle = "#1e293b"; c.beginPath(); c.arc(80, 58, 43, Math.PI, 0); c.fill();
    c.fillStyle = "#fb5607"; c.beginPath(); c.ellipse(90, 56, 46, 9, 0.04, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ffb703"; c.font = "bold 14px sans-serif"; c.textAlign = "center"; c.fillText("A+", 80, 44);
  } else if (h === 6) {
    const g = c.createLinearGradient(40, 20, 120, 60);
    g.addColorStop(0, "#00d4ff"); g.addColorStop(1, "#5b21b6");
    c.fillStyle = g; c.beginPath(); c.arc(80, 56, 44, Math.PI, 0); c.fill();
    c.fillStyle = "#ff006e"; c.beginPath(); c.arc(80, 14, 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#0f172a"; c.beginPath(); c.roundRect(35, 48, 90, 14, 6); c.fill();
  } else if (h === 7) {
    c.fillStyle = "#ff006e";
    c.beginPath(); c.moveTo(68, 46); c.lineTo(72, 10); c.lineTo(80, 26); c.lineTo(88, 8); c.lineTo(92, 46); c.closePath(); c.fill();
  } else if (h === 8) {
    c.strokeStyle = "#84cc16"; c.lineWidth = 4;
    c.beginPath(); c.moveTo(80, 40); c.quadraticCurveTo(90, 22, 82, 14); c.stroke();
    c.fillStyle = "#00d4ff"; c.beginPath(); c.arc(82, 13, 8, 0, Math.PI * 2); c.fill();
  } else if (h === 9) {
    c.fillStyle = "#451a03"; c.beginPath(); c.arc(80, 62, 45, Math.PI * 1.02, -0.02 * Math.PI); c.fill();
  }

  const m = mascotState.mouth;
  c.strokeStyle = "#18181b"; c.fillStyle = "#18181b"; c.lineWidth = 3;

  if (m === 0) {
    c.fillStyle = "rgba(132, 204, 22, 0.55)";
    c.beginPath(); c.arc(106, 105, 6, 0, Math.PI * 2); c.arc(113, 101, 4.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#fda4af"; c.strokeStyle = "#9f1239"; c.lineWidth = 2.6;
    c.beginPath();
    c.arc(71, 104, 12, 0.35 * Math.PI, 1.85 * Math.PI);
    c.arc(89, 104, 12, 1.15 * Math.PI, 0.65 * Math.PI);
    c.fill(); c.stroke();
    c.beginPath(); c.moveTo(80, 95); c.lineTo(80, 114); c.stroke();
    c.fillStyle = "rgba(255,255,255,0.45)";
    c.beginPath(); c.ellipse(67, 100, 3, 2, -0.3, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(86, 100, 3, 2, -0.3, 0, Math.PI * 2); c.fill();
  } else if (m === 1) {
    c.fillStyle = "#450a0a";
    c.beginPath(); c.ellipse(80, 103, 15, 9, 0.08, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = "rgba(103, 232, 249, 0.88)"; c.strokeStyle = "#06b6d4"; c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(84, 106); c.quadraticCurveTo(94, 114, 92, 134);
    c.arc(89, 135, 4.5, 0, Math.PI); c.quadraticCurveTo(85, 118, 79, 109);
    c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.arc(90, 147, 3, 0, Math.PI * 2); c.fill();
  } else if (m === 2) {
    c.fillStyle = "#18181b"; c.beginPath(); c.roundRect(60, 96, 40, 18, 8); c.fill();
    c.fillStyle = "#fef08a";
    c.fillRect(65, 96, 7, 9); c.fillRect(80, 96, 6, 7); c.fillRect(72, 106, 8, 8);
    c.fillStyle = "#a3e635"; c.fillRect(88, 106, 6, 8);
  } else if (m === 3) {
    c.fillStyle = "#18181b"; c.beginPath(); c.ellipse(80, 101, 16, 7, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#fb7185"; c.strokeStyle = "#be123c"; c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(70, 101); c.lineTo(90, 101); c.quadraticCurveTo(96, 132, 82, 132);
    c.quadraticCurveTo(66, 132, 70, 101); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(81, 103); c.lineTo(81, 123); c.stroke();
  } else if (m === 4) {
    const cols = ["#ff006e", "#fb5607", "#ffb703", "#84cc16", "#00d4ff"];
    cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(68 + i * 5, 103, 5.5, 57); });
    c.fillStyle = "#18181b"; c.beginPath(); c.ellipse(80, 102, 14, 7, 0, 0, Math.PI * 2); c.fill();
  } else if (m === 5) {
    c.fillStyle = "#f43f5e"; c.strokeStyle = "#881337"; c.lineWidth = 2;
    c.beginPath(); c.ellipse(80, 99, 19, 8, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(80, 109, 19, 9, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = "rgba(255,255,255,0.6)";
    c.beginPath(); c.ellipse(74, 97, 5, 2, 0, 0, Math.PI * 2); c.fill();
  } else if (m === 6) {
    c.fillStyle = "#ffffff"; c.strokeStyle = "#18181b"; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(60, 97); c.lineTo(100, 97); c.quadraticCurveTo(96, 115, 80, 115); c.quadraticCurveTo(64, 115, 60, 97); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(62, 105); c.lineTo(98, 105); c.stroke();
    c.fillStyle = "#00d4ff"; c.beginPath(); c.arc(97, 98, 4, 0, Math.PI * 2); c.fill();
  } else if (m === 7) {
    c.fillStyle = "#18181b";
    c.beginPath();
    c.moveTo(80, 97); c.quadraticCurveTo(64, 90, 54, 102); c.quadraticCurveTo(68, 103, 80, 100);
    c.quadraticCurveTo(92, 103, 106, 102); c.quadraticCurveTo(96, 90, 80, 97); c.fill();
    c.beginPath(); c.moveTo(72, 109); c.quadraticCurveTo(83, 107, 90, 104); c.stroke();
  } else if (m === 8) {
    c.fillStyle = "#27272a"; c.beginPath(); c.arc(80, 90, 44, 0.08 * Math.PI, 0.92 * Math.PI); c.fill();
    c.strokeStyle = "#ffffff"; c.beginPath(); c.moveTo(70, 104); c.lineTo(90, 104); c.stroke();
  } else if (m === 9) {
    c.fillStyle = "#18181b"; c.beginPath(); c.ellipse(80, 105, 11, 14, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#f43f5e"; c.beginPath(); c.ellipse(80, 113, 6, 4, 0, 0, Math.PI * 2); c.fill();
  }

  document.getElementById("lbl-skin").textContent = MASCOT_PARTS.skin[mascotState.skin].name;
  document.getElementById("lbl-hair").textContent = MASCOT_PARTS.hair[mascotState.hair].name;
  document.getElementById("lbl-eyes").textContent = MASCOT_PARTS.eyes[mascotState.eyes].name;
  document.getElementById("lbl-mouth").textContent = MASCOT_PARTS.mouth[mascotState.mouth].name;
}

document.querySelectorAll(".ctrl-arrow").forEach((btn) => {
  btn.addEventListener("click", () => {
    const part = btn.dataset.part;
    const dir = Number(btn.dataset.dir);
    const len = MASCOT_PARTS[part].length;
    mascotState[part] = (mascotState[part] + dir + len) % len;
    localStorage.setItem("dplus_mascot", JSON.stringify(mascotState));
    renderMascot();
  });
});

document.getElementById("btn-random-mascot").addEventListener("click", () => {
  Object.keys(MASCOT_PARTS).forEach((k) => {
    mascotState[k] = Math.floor(Math.random() * MASCOT_PARTS[k].length);
  });
  localStorage.setItem("dplus_mascot", JSON.stringify(mascotState));
  renderMascot();
});

// ==========================================
// STUDIO AVATAR : 2. PAD DE DESSIN LIBRE
// ==========================================
const drawCanvas = document.getElementById("draw-canvas");
const dCtx = drawCanvas.getContext("2d");
let drawColor = "#ffffff";
let drawSize = 6;
let isDrawing = false;
let hasDrawn = false;
let drawHistory = [];

function resetDrawCanvas() {
  dCtx.fillStyle = "#0b0d18";
  dCtx.fillRect(0, 0, drawCanvas.width, drawCanvas.height);
  drawHistory = [];
  hasDrawn = false;
}
resetDrawCanvas();

function getCanvasPoint(e) {
  const rect = drawCanvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (drawCanvas.width / rect.width),
    y: (e.clientY - rect.top) * (drawCanvas.height / rect.height)
  };
}

drawCanvas.addEventListener("pointerdown", (e) => {
  drawCanvas.setPointerCapture(e.pointerId);
  drawHistory.push(dCtx.getImageData(0, 0, drawCanvas.width, drawCanvas.height));
  if (drawHistory.length > 15) drawHistory.shift();
  isDrawing = true;
  hasDrawn = true;
  const p = getCanvasPoint(e);
  dCtx.beginPath();
  dCtx.moveTo(p.x, p.y);
  dCtx.lineTo(p.x + 0.1, p.y + 0.1);
  dCtx.strokeStyle = drawColor;
  dCtx.lineWidth = drawSize;
  dCtx.lineCap = "round";
  dCtx.lineJoin = "round";
  dCtx.stroke();
});

drawCanvas.addEventListener("pointermove", (e) => {
  if (!isDrawing) return;
  const p = getCanvasPoint(e);
  dCtx.lineTo(p.x, p.y);
  dCtx.stroke();
});

const stopDrawing = () => { isDrawing = false; };
drawCanvas.addEventListener("pointerup", stopDrawing);
drawCanvas.addEventListener("pointercancel", stopDrawing);

document.querySelectorAll(".draw-swatch").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".draw-swatch").forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    drawColor = btn.dataset.dcolor;
  });
});

document.querySelectorAll(".size-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".size-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    drawSize = Number(btn.dataset.size);
  });
});

document.getElementById("btn-draw-undo").addEventListener("click", () => {
  if (drawHistory.length > 0) dCtx.putImageData(drawHistory.pop(), 0, 0);
});

document.getElementById("btn-draw-clear").addEventListener("click", resetDrawCanvas);

document.querySelectorAll(".studio-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    avatarMode = tab.dataset.tab;
    document.querySelectorAll(".studio-tab").forEach((t) => t.classList.toggle("active", t === tab));
    document.getElementById("panel-mascot").classList.toggle("active", avatarMode === "mascot");
    document.getElementById("panel-draw").classList.toggle("active", avatarMode === "draw");
  });
});

function exportAvatarPNG() {
  const source = (avatarMode === "draw" && hasDrawn) ? drawCanvas : mascotCanvas;
  const tmp = document.createElement("canvas");
  tmp.width = 96;
  tmp.height = 96;
  tmp.getContext("2d").drawImage(source, 0, 0, 96, 96);
  return tmp.toDataURL("image/png");
}

document.querySelectorAll(".color-dot").forEach((btn) => {
  btn.classList.toggle("selected", btn.dataset.color === myColor);
  btn.addEventListener("click", () => {
    document.querySelectorAll(".color-dot").forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    myColor = btn.dataset.color;
    localStorage.setItem("dplus_color", myColor);
    renderMascot();
  });
});

renderMascot();

// ==========================================
// CONNEXION FIREBASE & GESTION DU SALON
// ==========================================
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  myPseudo = inputPseudo.value.trim();
  roomCode = inputRoom.value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "") || "DPLUS";
  if (!myPseudo) return;

  localStorage.setItem("dplus_pseudo", myPseudo);
  localStorage.setItem("dplus_room", roomCode);
  myAvatar = exportAvatarPNG();
  try { sessionStorage.setItem("dplus_avatar", myAvatar); } catch {}

  await joinRoom();
});

document.getElementById("btn-leave")?.addEventListener("click", leaveRoom);
btnBackLobby?.addEventListener("click", () => {
  if (hostId === myId) {
    update(ref(db, `rooms/${roomCode}`), { activeGame: null, gameData: null });
  }
});

async function joinRoom() {
  if (connectedUnsub) { connectedUnsub(); connectedUnsub = null; }
  roomUnsubs.forEach((u) => u());
  roomUnsubs = [];

  isInRoom = true;
  hostLoaded = false;

  const myPlayerPayload = {
    id: myId,
    name: myPseudo,
    color: myColor,
    avatar: myAvatar,
    joinedAt: Date.now()
  };

  const playerRef = ref(db, `rooms/${roomCode}/players/${myId}`);
  await onDisconnect(playerRef).remove();
  await set(playerRef, myPlayerPayload);

  // Auto-réinscription immédiate après micro-coupure Wi-Fi / veille mobile
  connectedUnsub = onValue(ref(db, ".info/connected"), async (snap) => {
    if (!isInRoom || snap.val() !== true) return;
    const pRef = ref(db, `rooms/${roomCode}/players/${myId}`);
    try {
      await onDisconnect(pRef).remove();
      await set(pRef, myPlayerPayload);
    } catch {}
  });

  scoreManager.connectRoom(roomCode);
  musicManager.connectRoom(roomCode);
  voiceManager.connectRoom(roomCode);
  chatManager.connectRoom(roomCode);

  if (elRoom) elRoom.textContent = roomCode;
  showScreen("lobby");
  windowManager.setRoomActive(true);

  const notifyRoomUpdate = () => {
    ensureValidHost();
    renderLobby();
    renderRoomBar();
    musicManager.refreshPermissions();
    voiceManager.refreshPermissions();
    chatManager.refreshPermissions();
    playerListeners.forEach((cb) => cb(players, hostId));
  };

  roomUnsubs.push(
    onValue(ref(db, `rooms/${roomCode}/players`), (snap) => {
      players = snap.val() || {};
      notifyRoomUpdate();
    }),
    onValue(ref(db, `rooms/${roomCode}/hostId`), (snap) => {
      hostId = snap.val() || null;
      hostLoaded = true;
      notifyRoomUpdate();
    }),
    onValue(ref(db, `rooms/${roomCode}/activeGame`), (snap) => {
      syncActiveGame(snap.val() || null);
    })
  );
}

async function leaveRoom() {
  isInRoom = false;
  unmountCurrentGame();
  windowManager.setRoomActive(false);
  scoreManager.disconnectRoom();
  musicManager.disconnectRoom();
  voiceManager.disconnectRoom();
  chatManager.disconnectRoom();
  currentGameId = null;
  if (connectedUnsub) { connectedUnsub(); connectedUnsub = null; }
  roomUnsubs.forEach((u) => u());
  roomUnsubs = [];
  if (roomCode) {
    const playerRef = ref(db, `rooms/${roomCode}/players/${myId}`);
    try { await onDisconnect(playerRef).cancel(); } catch {}
    await remove(playerRef);
  }
  showScreen("login");
}

function ensureValidHost() {
  if (!hostLoaded) return;
  const list = Object.values(players).sort((a, b) => a.joinedAt - b.joinedAt);
  if (list.length === 0) return;

  if (!hostId || !players[hostId]) {
    if (list[0].id === myId) {
      update(ref(db, `rooms/${roomCode}`), { hostId: myId });
    }
  }
}

function renderRoomBar() {
  const list = Object.values(players).sort((a, b) => a.joinedAt - b.joinedAt);
  if (elGamePlayerCount) elGamePlayerCount.textContent = list.length;
  if (!elGameRoomPlayers) return;

  elGameRoomPlayers.innerHTML = list.map((p) => {
    const crown = p.id === hostId ? "👑 " : "";
    const meTag = p.id === myId ? " <small style='color:#94a3b8'>(toi)</small>" : "";
    const av = safeAvatar(p.avatar);
    const avHTML = av ? `<img class="room-chip-avatar" src="${av}" alt="" />` : "";
    return `
      <span class="room-chip" style="--p-color:${p.color}">
        ${avHTML}
        <span>${crown}${esc(p.name)}${meTag}</span>
      </span>`;
  }).join("");
}

function renderLobby() {
  const isHost = hostId === myId;
  const list = Object.values(players).sort((a, b) => a.joinedAt - b.joinedAt);

  if (elPlayerCount) elPlayerCount.textContent = list.length;
  if (elHostBadge) elHostBadge.textContent = isHost ? "👑 HÔTE" : "JOUEUR";
  if (elLobbyInst) {
    elLobbyInst.textContent = isHost
      ? "Clique sur un jeu pour lancer la partie !"
      : "En attente que l'hôte choisisse un jeu...";
  }
  if (btnBackLobby) btnBackLobby.classList.toggle("hidden", !isHost);

  if (elPlayersList) {
    elPlayersList.innerHTML = list.map((p) => {
      const crown = p.id === hostId ? "👑 " : "";
      const meTag = p.id === myId ? " <small style='color:#94a3b8'>(toi)</small>" : "";
      const passBtn = (isHost && p.id !== myId)
        ? `<button class="btn-crown" data-pass="${p.id}">Passer 👑</button>`
        : "";
      const av = safeAvatar(p.avatar);
      const avHTML = av ? `<img class="player-avatar" src="${av}" alt="" />` : "";
      return `
        <li class="player-item" style="--p-color:${p.color}">
          <span class="player-left">${avHTML}<span>${crown}${esc(p.name)}${meTag}</span></span>
          ${passBtn}
        </li>`;
    }).join("");

    elPlayersList.querySelectorAll(".btn-crown").forEach((btn) => {
      btn.addEventListener("click", () => {
        update(ref(db, `rooms/${roomCode}`), { hostId: btn.dataset.pass });
      });
    });
  }

  if (elGamesGrid) {
    elGamesGrid.innerHTML = GAMES_CATALOG.map((g) => {
      const cls = g.ready ? `playable ${isHost ? "host-can-click" : ""}` : "locked";
      const label = g.ready ? (g.badge || "JOUABLE") : "BIENTÔT";
      const tag = g.ready
        ? `<span class="game-tag tag-ready">${esc(label)}</span>`
        : `<span class="game-tag tag-soon">${esc(label)}</span>`;
      return `
        <div class="game-card ${cls}" data-game="${g.id}">
          <div class="game-icon">${g.icon}</div>
          <div class="game-title">${g.title}</div>
          <div class="game-desc">${g.desc}</div>
          ${tag}
        </div>`;
    }).join("");

    if (isHost) {
      elGamesGrid.querySelectorAll(".game-card.playable").forEach((card) => {
        card.addEventListener("click", () => {
          update(ref(db, `rooms/${roomCode}`), {
            activeGame: card.dataset.game,
            gameData: null
          });
        });
      });
    }
  }
}

// --- CHARGEUR DE CARTOUCHES ---
async function syncActiveGame(targetGameId) {
  if (targetGameId === currentGameId) return;

  unmountCurrentGame();
  currentGameId = targetGameId;

  if (!targetGameId) {
    showScreen("lobby");
    return;
  }

  const meta = GAMES_CATALOG.find((g) => g.id === targetGameId);
  if (elGameTitle) elGameTitle.textContent = meta ? `${meta.icon} ${meta.title}` : targetGameId;
  if (elGameStage) elGameStage.innerHTML = `<div class="card" style="text-align:center">Chargement de la cartouche...</div>`;

  if (elGameScoresPanel) {
    const hideScores = Boolean(meta?.noScore || UNRANKED_GAMES.has(targetGameId));
    elGameScoresPanel.style.display = hideScores ? "none" : "";
    if (!hideScores) {
      scoreManager.mountGamePanel(elGameScoresPanel, targetGameId);
    }
  }

  windowManager.setMobileTab("games");
  showScreen("game");

  try {
    const cartridge = await import(`./games/${targetGameId}.js?v=${Date.now()}`);
    activeCartridge = cartridge;

    const ctx = {
      myId,
      myPseudo,
      myColor,
      myAvatar,
      roomCode,
      firebaseConfig,
      gamesCatalog: GAMES_CATALOG,
      voice: voiceManager.getGameApi(),
      esc,
      safeAvatar,
      now: () => Date.now() + serverTimeOffset,
      isHost: () => hostId === myId,
      getHostId: () => hostId,
      getPlayers: () => players,
      onPlayersChange: (cb) => {
        playerListeners.push(cb);
        return () => {
          playerListeners = playerListeners.filter((fn) => fn !== cb);
        };
      },
      backToLobby: () => {
        if (hostId === myId) {
          update(ref(db, `rooms/${roomCode}`), { activeGame: null, gameData: null });
        }
      },
      setData: (subPath, val) => set(ref(db, `rooms/${roomCode}/gameData${subPath ? "/" + subPath : ""}`), val),
      updateData: (subPath, val) => update(ref(db, `rooms/${roomCode}/gameData${subPath ? "/" + subPath : ""}`), val),
      removeData: (subPath) => remove(ref(db, `rooms/${roomCode}/gameData${subPath ? "/" + subPath : ""}`)),
      onDisconnectRemove: (subPath) => onDisconnect(ref(db, `rooms/${roomCode}/gameData${subPath ? "/" + subPath : ""}`)).remove(),
      listenData: (subPath, callback) => {
        const unsub = onValue(ref(db, `rooms/${roomCode}/gameData${subPath ? "/" + subPath : ""}`), (s) => callback(s.val()));
        gameUnsubs.push(unsub);
        return unsub;
      },
      recordMatch: (gameId, payload) => {
        if (!isScoreAllowed(gameId, payload)) return;
        return scoreManager.recordMatch(gameId, payload);
      },
      openScoresModal: (tab) => scoreManager.openModal(tab),
      openMusic: () => windowManager.setWindowOpen("music", true),
      openVoice: () => windowManager.setWindowOpen("voice", true),
      openChat: () => windowManager.setWindowOpen("chat", true),
      publishScore: (roundId, playersPayload, record = null) => {
        if (hostId !== myId || !roundId) return;
        const payload = {
          matchKey: `${targetGameId}_${roundId}`,
          players: playersPayload,
          ...(record ? { record } : {})
        };
        if (!isScoreAllowed(targetGameId, payload)) return;
        scoreManager.recordMatch(targetGameId, payload);
      },
      saveRecord: (gameId, recordId, payload) => {
        if (!isScoreAllowed(gameId, { recordId, ...(payload || {}) })) return;
        return set(ref(db, `leaderboards/${gameId}/${recordId}`), payload);
      },
      listenRecords: (gameId, callback) => {
        const unsub = onValue(ref(db, `leaderboards/${gameId}`), (s) => callback(s.val() || {}));
        gameUnsubs.push(unsub);
        return unsub;
      }
    };

    cartridge.mount(elGameStage, ctx);
  } catch (err) {
    elGameStage.innerHTML = `<div class="card">Erreur de chargement du jeu : ${esc(err.message)}</div>`;
  }
}

function unmountCurrentGame() {
  gameUnsubs.forEach((u) => u());
  gameUnsubs = [];
  playerListeners = [];
  voiceManager.getGameApi().disableProximity();
  scoreManager.unmountGamePanel();
  if (elGameScoresPanel) elGameScoresPanel.style.display = "";
  if (activeCartridge && typeof activeCartridge.unmount === "function") {
    activeCartridge.unmount();
  }
  activeCartridge = null;
  if (elGameStage) elGameStage.innerHTML = "";
}
