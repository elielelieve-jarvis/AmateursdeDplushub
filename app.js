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

// Ta configuration Firebase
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

// --- CATALOGUE DES CARTOUCHES ---
// Pour ajouter un jeu plus tard : 1 fichier dans games/ + 1 ligne ici.
const GAMES_CATALOG = [
  {
    id: "reflex",
    title: "Test Réflexe",
    icon: "⚡",
    desc: "Clique dès le flash néon. Le plus rapide rafle la mise.",
    ready: true
  },
  {
    id: "imposteur",
    title: "L'Imposteur",
    icon: "🕵️",
    desc: "Un mot secret, un intrus parmi vous. (Prochaine étape + Sheets)",
    ready: false
  },
  {
    id: "pictionary",
    title: "Pictionary Live",
    icon: "🎨",
    desc: "Dessine en temps réel pendant que le vocal devine.",
    ready: false
  },
  {
    id: "shooter2d",
    title: "Arène Shooter 2D",
    icon: "🔫",
    desc: "Duel nerveux en vue du dessus de 2 à 10 joueurs.",
    ready: false
  }
];

// --- ÉTAT LOCAL ---
let myId = "p_" + Math.random().toString(36).slice(2, 10);
let myPseudo = "";
let myColor = "#a855f7";
let roomCode = "";
let players = {};
let hostId = null;
let currentGameId = null;
let activeCartridge = null;
let roomUnsub = null;
let gameUnsubs = [];

// --- RÉFÉRENCES DOM ---
const screens = {
  login: document.getElementById("screen-login"),
  lobby: document.getElementById("screen-lobby"),
  game: document.getElementById("screen-game")
};
const elRoom = document.getElementById("display-room");
const elPlayersList = document.getElementById("players-list");
const elPlayerCount = document.getElementById("player-count");
const elHostBadge = document.getElementById("host-status-badge");
const elLobbyInst = document.getElementById("lobby-instruction");
const elGamesGrid = document.getElementById("games-grid");
const elGameTitle = document.getElementById("active-game-title");
const elGameStage = document.getElementById("game-stage");
const btnBackLobby = document.getElementById("btn-back-lobby");

// Sécurité anti-HTML dans les pseudos
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

function showScreen(name) {
  Object.entries(screens).forEach(([k, el]) => el.classList.toggle("active", k === name));
}

// Sélection de couleur
document.querySelectorAll(".color-dot").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".color-dot").forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    myColor = btn.dataset.color;
  });
});

// Connexion au salon
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  myPseudo = document.getElementById("input-pseudo").value.trim();
  roomCode = document.getElementById("input-room").value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "") || "DPLUS";
  if (!myPseudo) return;

  await joinRoom();
});

document.getElementById("btn-leave").addEventListener("click", leaveRoom);
btnBackLobby.addEventListener("click", () => {
  if (hostId === myId) {
    update(ref(db, `rooms/${roomCode}`), { activeGame: null, gameData: null });
  }
});

async function joinRoom() {
  const playerRef = ref(db, `rooms/${roomCode}/players/${myId}`);

  // Suppression automatique si le joueur ferme l'onglet ou perd sa connexion
  onDisconnect(playerRef).remove();

  await set(playerRef, {
    id: myId,
    name: myPseudo,
    color: myColor,
    joinedAt: Date.now()
  });

  elRoom.textContent = roomCode;
  showScreen("lobby");

  // Écoute temps réel de tout le salon
  const roomRef = ref(db, `rooms/${roomCode}`);
  roomUnsub = onValue(roomRef, (snap) => {
    const data = snap.val() || {};
    players = data.players || {};
    hostId = data.hostId || null;

    ensureValidHost();
    renderLobby();
    syncActiveGame(data.activeGame || null);
  });
}

async function leaveRoom() {
  unmountCurrentGame();
  if (roomUnsub) { roomUnsub(); roomUnsub = null; }
  if (roomCode) {
    await remove(ref(db, `rooms/${roomCode}/players/${myId}`));
  }
  roomCode = "";
  showScreen("login");
}

// Si l'hôte a quitté, le joueur le plus ancien récupère la couronne
function ensureValidHost() {
  const list = Object.values(players).sort((a, b) => a.joinedAt - b.joinedAt);
  if (list.length === 0) return;

  if (!hostId || !players[hostId]) {
    if (list[0].id === myId) {
      update(ref(db, `rooms/${roomCode}`), { hostId: myId });
    }
  }
}

function renderLobby() {
  const isHost = hostId === myId;
  const list = Object.values(players).sort((a, b) => a.joinedAt - b.joinedAt);

  elPlayerCount.textContent = list.length;
  elHostBadge.textContent = isHost ? "👑 HÔTE" : "JOUEUR";
  elLobbyInst.textContent = isHost
    ? "Clique sur un jeu pour lancer la partie !"
    : "En attente que l'hôte choisisse un jeu...";
  btnBackLobby.classList.toggle("hidden", !isHost);

  // Affichage des joueurs
  elPlayersList.innerHTML = list.map((p) => {
    const crown = p.id === hostId ? "👑 " : "";
    const meTag = p.id === myId ? " <small style='color:#9ca3af'>(toi)</small>" : "";
    const passBtn = (isHost && p.id !== myId)
      ? `<button class="btn-crown" data-pass="${p.id}">Passer 👑</button>`
      : "";
    return `
      <li class="player-item" style="--p-color:${p.color}">
        <span class="player-left">${crown}${esc(p.name)}${meTag}</span>
        ${passBtn}
      </li>`;
  }).join("");

  elPlayersList.querySelectorAll(".btn-crown").forEach((btn) => {
    btn.addEventListener("click", () => {
      update(ref(db, `rooms/${roomCode}`), { hostId: btn.dataset.pass });
    });
  });

  // Affichage de la bibliothèque de jeux
  elGamesGrid.innerHTML = GAMES_CATALOG.map((g) => {
    const cls = g.ready ? `playable ${isHost ? "host-can-click" : ""}` : "locked";
    const tag = g.ready
      ? `<span class="game-tag tag-ready">JOUABLE</span>`
      : `<span class="game-tag tag-soon">BIENTÔT</span>`;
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
  elGameTitle.textContent = meta ? `${meta.icon} ${meta.title}` : targetGameId;
  elGameStage.innerHTML = `<div class="card" style="text-align:center">Chargement de la cartouche...</div>`;
  showScreen("game");

  try {
    const cartridge = await import(`./games/${targetGameId}.js`);
    activeCartridge = cartridge;

    // Boîte à outils fournie à chaque cartouche de jeu
    const ctx = {
      myId,
      myPseudo,
      myColor,
      esc,
      isHost: () => hostId === myId,
      getPlayers: () => players,
      setData: (subPath, val) => set(ref(db, `rooms/${roomCode}/gameData${subPath ? "/" + subPath : ""}`), val),
      updateData: (subPath, val) => update(ref(db, `rooms/${roomCode}/gameData${subPath ? "/" + subPath : ""}`), val),
      listenData: (subPath, callback) => {
        const unsub = onValue(ref(db, `rooms/${roomCode}/gameData${subPath ? "/" + subPath : ""}`), (s) => callback(s.val()));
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
  if (activeCartridge && typeof activeCartridge.unmount === "function") {
    activeCartridge.unmount();
  }
  activeCartridge = null;
  elGameStage.innerHTML = "";
}
