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

// --- CATALOGUE DES CARTOUCHES ---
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
    desc: "Un mot secret, un intrus parmi vous. Packs personnalisés Sheets.",
    ready: true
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

// --- OPTIONS DE LA MASCOTTE ---
const MASCOT_PARTS = {
  skin: [
    { name: "Clair", fill: "#f6c9a0", shade: "#e0a575" },
    { name: "Hâlé", fill: "#d99b66", shade: "#b87a46" },
    { name: "Foncé", fill: "#8d5524", shade: "#6b3e17" },
    { name: "Glacier", fill: "#38bdf8", shade: "#0284c7" },
    { name: "Soleil", fill: "#fb923c", shade: "#ea580c" },
    { name: "Alien", fill: "#4ade80", shade: "#16a34a" },
    { name: "Fantôme", fill: "#e2e8f0", shade: "#94a3b8" },
    { name: "Néon", fill: "#c084fc", shade: "#7e22ce" }
  ],
  hair: [
    { name: "Casquette D+" },
    { name: "Bonnet Trail" },
    { name: "Piques" },
    { name: "Crête Punk" },
    { name: "Bandeau Ninja" },
    { name: "Coupe Bol" },
    { name: "Cheveux Longs" },
    { name: "Chauve" }
  ],
  eyes: [
    { name: "Lunettes Trail" },
    { name: "Classiques" },
    { name: "Visière Cyber" },
    { name: "Masque Ski" },
    { name: "Rondes" },
    { name: "Vénère" },
    { name: "Fou" },
    { name: "Clin d'œil" }
  ],
  mouth: [
    { name: "Sourire" },
    { name: "Moustache" },
    { name: "Barbe" },
    { name: "Blasé" },
    { name: "Langue" },
    { name: "Choc" },
    { name: "Maléfique" },
    { name: "Dent cassée" }
  ]
};

// --- ÉTAT LOCAL ---
let myId = "p_" + Math.random().toString(36).slice(2, 10);
let myPseudo = localStorage.getItem("dplus_pseudo") || "";
let myColor = localStorage.getItem("dplus_color") || "#fb5607";
let myAvatar = "";
let roomCode = localStorage.getItem("dplus_room") || "DPLUS";

let avatarMode = "mascot"; // "mascot" ou "draw"
let mascotState = (() => {
  try {
    const saved = JSON.parse(localStorage.getItem("dplus_mascot"));
    if (saved && typeof saved.skin === "number") return saved;
  } catch {}
  return {
    skin: Math.floor(Math.random() * 3),
    hair: Math.floor(Math.random() * MASCOT_PARTS.hair.length),
    eyes: Math.floor(Math.random() * MASCOT_PARTS.eyes.length),
    mouth: Math.floor(Math.random() * MASCOT_PARTS.mouth.length)
  };
})();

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
const inputPseudo = document.getElementById("input-pseudo");
const inputRoom = document.getElementById("input-room");
const elRoom = document.getElementById("display-room");
const elPlayersList = document.getElementById("players-list");
const elPlayerCount = document.getElementById("player-count");
const elHostBadge = document.getElementById("host-status-badge");
const elLobbyInst = document.getElementById("lobby-instruction");
const elGamesGrid = document.getElementById("games-grid");
const elGameTitle = document.getElementById("active-game-title");
const elGameStage = document.getElementById("game-stage");
const btnBackLobby = document.getElementById("btn-back-lobby");

// Pré-remplissage depuis le navigateur
if (myPseudo) inputPseudo.value = myPseudo;
if (roomCode) inputRoom.value = roomCode;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

const safeAvatar = (url) =>
  (typeof url === "string" && url.startsWith("data:image/png;base64,")) ? url : "";

function showScreen(name) {
  Object.entries(screens).forEach(([k, el]) => el.classList.toggle("active", k === name));
}

// ==========================================
// STUDIO AVATAR : 1. GÉNÉRATEUR DE MASCOTTE
// ==========================================
const mascotCanvas = document.getElementById("mascot-canvas");
const mCtx = mascotCanvas.getContext("2d");

function renderMascot() {
  const c = mCtx;
  const W = mascotCanvas.width;
  const H = mascotCanvas.height;
  const skin = MASCOT_PARTS.skin[mascotState.skin];

  // Fond sombre + halo de la couleur néon choisie
  c.clearRect(0, 0, W, H);
  const bg = c.createRadialGradient(W / 2, H / 2, 12, W / 2, H / 2, 95);
  bg.addColorStop(0, myColor + "55");
  bg.addColorStop(1, "#090b14");
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  // Épaules / Maillot D+
  c.fillStyle = myColor;
  c.beginPath();
  c.ellipse(80, 158, 52, 34, 0, Math.PI, 0);
  c.fill();
  c.strokeStyle = "rgba(255,255,255,0.35)";
  c.lineWidth = 2;
  c.stroke();

  // Cou
  c.fillStyle = skin.shade;
  c.fillRect(68, 114, 24, 20);

  // Cheveux longs (arrière-plan)
  if (mascotState.hair === 6) {
    c.fillStyle = "#1e1b4b";
    c.beginPath();
    c.roundRect(30, 48, 100, 88, 30);
    c.fill();
  }

  // Oreilles
  c.fillStyle = skin.shade;
  c.beginPath();
  c.arc(36, 84, 10, 0, Math.PI * 2);
  c.arc(124, 84, 10, 0, Math.PI * 2);
  c.fill();

  // Tête
  c.fillStyle = skin.fill;
  c.beginPath();
  c.arc(80, 82, 44, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "rgba(0,0,0,0.28)";
  c.lineWidth = 3;
  c.stroke();

  // --- BOUCHE / BARBE ---
  const m = mascotState.mouth;
  c.strokeStyle = "#18181b";
  c.fillStyle = "#18181b";
  c.lineWidth = 3.5;
  c.lineCap = "round";

  if (m === 0) { // Sourire
    c.beginPath(); c.arc(80, 95, 14, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  } else if (m === 1) { // Moustache
    c.beginPath();
    c.moveTo(80, 96); c.quadraticCurveTo(66, 89, 58, 99); c.quadraticCurveTo(70, 103, 80, 99);
    c.quadraticCurveTo(90, 103, 102, 99); c.quadraticCurveTo(94, 89, 80, 96);
    c.fill();
    c.beginPath(); c.moveTo(72, 107); c.lineTo(88, 107); c.stroke();
  } else if (m === 2) { // Barbe
    c.fillStyle = "#27272a";
    c.beginPath(); c.arc(80, 88, 42, 0.12 * Math.PI, 0.88 * Math.PI); c.fill();
    c.strokeStyle = "#ffffff";
    c.beginPath(); c.arc(80, 98, 10, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  } else if (m === 3) { // Blasé
    c.beginPath(); c.moveTo(67, 103); c.lineTo(93, 101); c.stroke();
  } else if (m === 4) { // Langue
    c.beginPath(); c.arc(80, 96, 13, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
    c.fillStyle = "#ff006e";
    c.beginPath(); c.ellipse(86, 108, 6, 9, 0.15, 0, Math.PI * 2); c.fill();
  } else if (m === 5) { // Choc
    c.beginPath(); c.ellipse(80, 103, 8, 11, 0, 0, Math.PI * 2); c.fill();
  } else if (m === 6) { // Maléfique
    c.fillStyle = "#ffffff";
    c.beginPath(); c.moveTo(64, 98); c.quadraticCurveTo(80, 115, 96, 98); c.closePath(); c.fill(); c.stroke();
  } else if (m === 7) { // Dent cassée
    c.fillStyle = "#18181b";
    c.beginPath(); c.roundRect(66, 97, 28, 14, 6); c.fill();
    c.fillStyle = "#ffffff";
    c.fillRect(70, 97, 7, 6);
    c.fillRect(84, 97, 7, 6);
  }

  // --- YEUX / LUNETTES ---
  const e = mascotState.eyes;
  if (e === 0) { // Lunettes Trail (Pit Viper gradient)
    const g = c.createLinearGradient(44, 68, 116, 86);
    g.addColorStop(0, "#ffb703"); g.addColorStop(0.5, "#ff006e"); g.addColorStop(1, "#00d4ff");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(42, 68); c.lineTo(118, 68); c.lineTo(114, 86); c.lineTo(86, 86);
    c.lineTo(80, 79); c.lineTo(74, 86); c.lineTo(46, 86); c.closePath();
    c.fill();
    c.strokeStyle = "#ffffff"; c.lineWidth = 2.5; c.stroke();
  } else if (e === 1) { // Classiques
    c.fillStyle = "#ffffff";
    c.beginPath(); c.arc(64, 77, 8, 0, Math.PI * 2); c.arc(96, 77, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#111827";
    c.beginPath(); c.arc(65, 77, 4.2, 0, Math.PI * 2); c.arc(97, 77, 4.2, 0, Math.PI * 2); c.fill();
  } else if (e === 2) { // Visière Cyber
    c.fillStyle = "#090b14";
    c.beginPath(); c.roundRect(42, 67, 76, 18, 8); c.fill();
    c.strokeStyle = "#00d4ff"; c.lineWidth = 3; c.stroke();
    c.strokeStyle = "#ff006e"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(50, 76); c.lineTo(110, 76); c.stroke();
  } else if (e === 3) { // Masque Ski
    c.fillStyle = "#1e293b";
    c.beginPath(); c.roundRect(40, 62, 80, 28, 12); c.fill();
    const g = c.createLinearGradient(46, 66, 114, 86);
    g.addColorStop(0, "#00d4ff"); g.addColorStop(1, "#4f46e5");
    c.fillStyle = g;
    c.beginPath(); c.roundRect(46, 66, 68, 20, 8); c.fill();
  } else if (e === 4) { // Lunettes Rondes
    c.fillStyle = "#111827";
    c.beginPath(); c.arc(64, 77, 4, 0, Math.PI * 2); c.arc(96, 77, 4, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#ffb703"; c.lineWidth = 3;
    c.beginPath(); c.arc(64, 77, 12, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(96, 77, 12, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(76, 77); c.lineTo(84, 77); c.stroke();
  } else if (e === 5) { // Vénère
    c.fillStyle = "#ffffff";
    c.beginPath(); c.arc(64, 79, 7, 0, Math.PI * 2); c.arc(96, 79, 7, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ff006e";
    c.beginPath(); c.arc(65, 79, 3.5, 0, Math.PI * 2); c.arc(95, 79, 3.5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#111827"; c.lineWidth = 4;
    c.beginPath(); c.moveTo(52, 67); c.lineTo(74, 74); c.moveTo(108, 67); c.lineTo(86, 74); c.stroke();
  } else if (e === 6) { // Fou
    c.fillStyle = "#ffffff";
    c.beginPath(); c.arc(63, 77, 10, 0, Math.PI * 2); c.arc(97, 77, 6.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#111827";
    c.beginPath(); c.arc(66, 75, 3, 0, Math.PI * 2); c.arc(95, 79, 3.5, 0, Math.PI * 2); c.fill();
  } else if (e === 7) { // Clin d'œil
    c.fillStyle = "#111827";
    c.beginPath(); c.arc(64, 77, 5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#111827"; c.lineWidth = 3.5;
    c.beginPath(); c.arc(96, 78, 8, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  }

  // --- CHEVEUX / COUVRE-CHEFS ---
  const h = mascotState.hair;
  if (h === 0) { // Casquette D+
    c.fillStyle = "#1e293b";
    c.beginPath(); c.arc(80, 58, 43, Math.PI, 0); c.fill();
    c.fillStyle = "#fb5607";
    c.beginPath(); c.ellipse(90, 56, 46, 9, 0.04, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ffb703";
    c.font = "bold 14px sans-serif"; c.textAlign = "center";
    c.fillText("A+", 80, 44);
  } else if (h === 1) { // Bonnet Trail
    const g = c.createLinearGradient(40, 20, 120, 60);
    g.addColorStop(0, "#00d4ff"); g.addColorStop(1, "#5b21b6");
    c.fillStyle = g;
    c.beginPath(); c.arc(80, 56, 44, Math.PI, 0); c.fill();
    c.fillStyle = "#ff006e";
    c.beginPath(); c.arc(80, 14, 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#0f172a";
    c.beginPath(); c.roundRect(35, 48, 90, 14, 6); c.fill();
  } else if (h === 2) { // Piques
    c.fillStyle = "#18181b";
    c.beginPath();
    c.moveTo(38, 60); c.lineTo(48, 30); c.lineTo(62, 46); c.lineTo(78, 20);
    c.lineTo(94, 45); c.lineTo(112, 28); c.lineTo(122, 60);
    c.quadraticCurveTo(80, 46, 38, 60);
    c.fill();
  } else if (h === 3) { // Crête Punk
    c.fillStyle = "#ff006e";
    c.beginPath();
    c.moveTo(68, 46); c.lineTo(72, 12); c.lineTo(80, 26); c.lineTo(88, 10); c.lineTo(92, 46);
    c.closePath(); c.fill();
  } else if (h === 4) { // Bandeau Ninja
    c.fillStyle = "#ff006e";
    c.beginPath(); c.roundRect(35, 48, 90, 14, 5); c.fill();
    c.fillStyle = "#cbd5e1";
    c.beginPath(); c.roundRect(66, 50, 28, 10, 3); c.fill();
  } else if (h === 5) { // Coupe Bol
    c.fillStyle = "#451a03";
    c.beginPath(); c.arc(80, 62, 45, Math.PI * 1.02, -0.02 * Math.PI); c.fill();
  } else if (h === 6) { // Mèche Cheveux Longs
    c.fillStyle = "#1e1b4b";
    c.beginPath(); c.arc(80, 58, 45, Math.PI, 0); c.fill();
  }

  // Mise à jour des libellés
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
  if (drawHistory.length > 0) {
    dCtx.putImageData(drawHistory.pop(), 0, 0);
  }
});

document.getElementById("btn-draw-clear").addEventListener("click", resetDrawCanvas);

// Changement d'onglet Mascotte / Dessin
document.querySelectorAll(".studio-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    avatarMode = tab.dataset.tab;
    document.querySelectorAll(".studio-tab").forEach((t) => t.classList.toggle("active", t === tab));
    document.getElementById("panel-mascot").classList.toggle("active", avatarMode === "mascot");
    document.getElementById("panel-draw").classList.toggle("active", avatarMode === "draw");
  });
});

// Exporte un PNG compact 96x96 pour Firebase
function exportAvatarPNG() {
  const source = (avatarMode === "draw" && hasDrawn) ? drawCanvas : mascotCanvas;
  const tmp = document.createElement("canvas");
  tmp.width = 96;
  tmp.height = 96;
  tmp.getContext("2d").drawImage(source, 0, 0, 96, 96);
  return tmp.toDataURL("image/png");
}

// Sélection de couleur néon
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

// Rendu initial de la mascotte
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
  onDisconnect(playerRef).remove();

  await set(playerRef, {
    id: myId,
    name: myPseudo,
    color: myColor,
    avatar: myAvatar,
    joinedAt: Date.now()
  });

  elRoom.textContent = roomCode;
  showScreen("lobby");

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
  showScreen("login");
}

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

    const ctx = {
      myId,
      myPseudo,
      myColor,
      myAvatar,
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
