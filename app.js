// ==========================================
// CONNEXION FIREBASE & GESTION DU SALON
// ==========================================
const savedSessionId = sessionStorage.getItem("dplus_myId");
if (savedSessionId) {
  myId = savedSessionId;
} else {
  sessionStorage.setItem("dplus_myId", myId);
}

let serverTimeOffset = 0;
onValue(ref(db, ".info/serverTimeOffset"), (snap) => {
  serverTimeOffset = snap.val() || 0;
});

let roomUnsubs = [];
let connectedUnsub = null;
let isInRoom = false;
let hostLoaded = false;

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

  // Auto-réinscription immédiate si un téléphone ou Wi-Fi fait une micro-coupure
  connectedUnsub = onValue(ref(db, ".info/connected"), async (snap) => {
    if (!isInRoom || snap.val() !== true) return;
    const pRef = ref(db, `rooms/${roomCode}/players/${myId}`);
    try {
      await onDisconnect(pRef).remove();
      await set(pRef, myPlayerPayload);
    } catch {}
  });

  elRoom.textContent = roomCode;
  showScreen("lobby");

  // 3 écoutes légères (ne télécharge plus jamais les dessins/gameData en double)
  const notifyRoomUpdate = () => {
    ensureValidHost();
    renderLobby();
    renderRoomBar();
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
  elGamePlayerCount.textContent = list.length;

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
    const cartridge = await import(`./games/${targetGameId}.js?v=${Date.now()}`);
    activeCartridge = cartridge;

    const ctx = {
      myId,
      myPseudo,
      myColor,
      myAvatar,
      esc,
      safeAvatar,
      now: () => Date.now() + serverTimeOffset,
      isHost: () => hostId === myId,
      getPlayers: () => players,
      onPlayersChange: (cb) => { playerListeners.push(cb); },
      setData: (subPath, val) => set(ref(db, `rooms/${roomCode}/gameData${subPath ? "/" + subPath : ""}`), val),
      updateData: (subPath, val) => update(ref(db, `rooms/${roomCode}/gameData${subPath ? "/" + subPath : ""}`), val),
      listenData: (subPath, callback) => {
        const unsub = onValue(ref(db, `rooms/${roomCode}/gameData${subPath ? "/" + subPath : ""}`), (s) => callback(s.val()));
        gameUnsubs.push(unsub);
        return unsub;
      },
      saveRecord: (gameId, recordId, payload) => set(ref(db, `leaderboards/${gameId}/${recordId}`), payload),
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
  if (activeCartridge && typeof activeCartridge.unmount === "function") {
    activeCartridge.unmount();
  }
  activeCartridge = null;
  elGameStage.innerHTML = "";
}
