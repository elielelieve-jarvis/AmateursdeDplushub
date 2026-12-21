// =========================================================
// JUKEBOX YOUTUBE SYNCHRONISÉ — AMBIANCES DU SALON D+ HUB
// Vidéos & Playlists YouTube • File d'attente • Presets sauvegardés • Volume perso
// =========================================================
import {
  ref,
  set,
  update,
  remove,
  onValue
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const BUILTIN_PRESETS = [
  {
    id: "builtin_lofi",
    icon: "☕",
    name: "Salon Chill (Lofi 24/7)",
    kind: "video",
    videoId: "jfKfPfyJRdk",
    listId: "",
    builtin: true
  },
  {
    id: "builtin_synth",
    icon: "🎮",
    name: "Gaming Synthwave 24/7",
    kind: "video",
    videoId: "4xDzrJKXOOY",
    listId: "",
    builtin: true
  }
];

const QUICK_SEARCHES = [
  { icon: "🎲", label: "Salon Jeux / Jazz",    q: "jazz lounge board game background music playlist" },
  { icon: "🔪", label: "Suspense / Murder",    q: "dark mystery suspense thriller ambient music" },
  { icon: "🥊", label: "Épique / Smash",       q: "epic gaming battle soundtrack playlist" },
  { icon: "🏔️", label: "Chalet / Feu de bois", q: "cozy mountain cabin fireplace acoustic chill music" }
];

// Parse n'importe quel lien YouTube (vidéo, short, live, youtu.be, YouTube Music ou playlist)
export function parseYouTubeInput(rawInput) {
  const raw = String(rawInput || "").trim();
  if (!raw) return null;

  // ID vidéo brut (11 caractères)
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) {
    return { kind: "video", videoId: raw, listId: "" };
  }

  let url;
  try {
    url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "").replace(/^music\./, "");
  let videoId = "";
  let listId = url.searchParams.get("list") || "";

  if (host === "youtu.be") {
    videoId = url.pathname.split("/").filter(Boolean)[0] || "";
  } else if (host.includes("youtube.com")) {
    videoId = url.searchParams.get("v") || "";
    if (!videoId) {
      const parts = url.pathname.split("/").filter(Boolean);
      if (["embed", "shorts", "live", "v"].includes(parts[0]) && parts[1]) {
        videoId = parts[1];
      }
    }
  } else {
    return null;
  }

  videoId = videoId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 16);
  listId = listId.replace(/[^a-zA-Z0-9_-]/g, "");

  // Les mix automatiques YouTube ("RD...") ne sont pas supportés en embed playlist -> on lit la vidéo
  const isPlayableList = Boolean(listId && !listId.startsWith("RD") && listId.length >= 10);

  if (isPlayableList) {
    return { kind: "playlist", videoId, listId };
  }
  if (videoId && videoId.length >= 10) {
    return { kind: "video", videoId, listId: "" };
  }
  return null;
}

let ytApiPromise = null;
function loadYouTubeAPI() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === "function") prev();
      resolve(window.YT);
    };
    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      document.head.appendChild(tag);
    }
  });
  return ytApiPromise;
}

function fmtSec(s) {
  const sec = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const r = sec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function injectMusicStyles() {
  if (document.getElementById("dplus-music-css")) return;
  const st = document.createElement("style");
  st.id = "dplus-music-css";
  st.textContent = `
    .mus-nav-btn {
      display: inline-flex; align-items: center; gap: 6px;
      border-color: rgba(168, 85, 247, 0.55) !important;
      color: #e9d5ff !important; font-weight: 800 !important;
    }
    .mus-nav-btn.playing {
      border-color: #22c55e !important;
      background: rgba(34, 197, 94, 0.18) !important;
      color: #ffffff !important;
      box-shadow: 0 0 14px rgba(34, 197, 94, 0.3);
    }
    .mus-nav-btn.blocked {
      border-color: #facc15 !important;
      background: rgba(250, 204, 21, 0.22) !important;
      color: #fef08a !important;
      animation: musPulse 0.9s infinite alternate;
    }
    @keyframes musPulse { from { transform: scale(1); } to { transform: scale(1.05); } }

    .mus-eq {
      display: inline-flex; align-items: flex-end; gap: 2px; height: 12px;
    }
    .mus-eq i {
      display: block; width: 2.5px; background: #4ade80; border-radius: 2px;
      animation: musBar 0.7s ease-in-out infinite alternate;
    }
    .mus-eq i:nth-child(2) { animation-delay: 0.2s; }
    .mus-eq i:nth-child(3) { animation-delay: 0.4s; }
    @keyframes musBar { from { height: 3px; } to { height: 12px; } }

    /* Panneau Jukebox persistant (JAMAIS display:none pour ne jamais couper l'audio YouTube !) */
    .mus-drawer {
      position: fixed; top: 64px; right: 14px; z-index: 1050;
      width: min(410px, calc(100vw - 24px));
      max-height: calc(100vh - 82px);
      display: flex; flex-direction: column; gap: 11px;
      background: rgba(9, 13, 26, 0.97); backdrop-filter: blur(10px);
      border: 1.5px solid rgba(168, 85, 247, 0.55);
      border-radius: 16px; padding: 14px;
      box-shadow: 0 20px 52px rgba(0, 0, 0, 0.72);
      overflow-y: auto;
      transition: opacity 0.16s ease, transform 0.16s ease;
    }
    .mus-drawer.closed {
      opacity: 0;
      pointer-events: none;
      transform: translateY(-10px) scale(0.97);
    }

    .mus-row { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; }
    .mus-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }

    .mus-yt-wrap {
      width: 100%; aspect-ratio: 16 / 9; border-radius: 11px; overflow: hidden;
      background: #040710; border: 1px solid rgba(255,255,255,0.14);
      position: relative;
    }
    .mus-yt-wrap iframe { width: 100%; height: 100%; display: block; border: 0; }
    .mus-yt-idle {
      position: absolute; inset: 0; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 6px; padding: 14px;
      text-align: center; color: #94a3b8; font-size: 0.82rem;
      background: radial-gradient(circle, rgba(168, 85, 247, 0.16), #050812);
    }
    .mus-yt-idle.hidden { display: none; }

    .mus-now {
      display: flex; flex-direction: column; gap: 6px;
      padding: 9px 11px; border-radius: 11px;
      background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1);
    }
    .mus-track-title {
      font-weight: 900; font-size: 0.88rem; color: #f8fafc;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .mus-seek-row {
      display: flex; align-items: center; gap: 8px;
      font-size: 0.72rem; color: #94a3b8; font-family: ui-monospace, monospace;
    }
    .mus-seek-row input[type="range"] { flex: 1; padding: 0; accent-color: #a855f7; }

    .mus-vol-box {
      display: flex; align-items: center; gap: 9px;
      padding: 8px 10px; border-radius: 10px;
      background: rgba(56, 189, 248, 0.08); border: 1px solid rgba(56, 189, 248, 0.25);
      font-size: 0.78rem; font-weight: 800; color: #e0f2fe;
    }
    .mus-vol-box input[type="range"] { flex: 1; padding: 0; accent-color: #38bdf8; }

    .mus-form {
      display: flex; flex-direction: column; gap: 7px;
      padding: 10px; border-radius: 11px;
      background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.1);
    }
    .mus-form input {
      width: 100%; font-size: 0.82rem; padding: 8px 10px; border-radius: 9px;
    }

    .mus-preset-grid { display: flex; flex-wrap: wrap; gap: 6px; }
    .mus-preset-chip {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 5px 9px; border-radius: 9px; font-size: 0.75rem; font-weight: 800;
      background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
      color: #e2e8f0; cursor: pointer; transition: 0.12s;
    }
    .mus-preset-chip:hover { border-color: #a855f7; background: rgba(168, 85, 247, 0.2); color: #ffffff; }
    .mus-preset-del {
      margin-left: 3px; color: #fca5a5; font-weight: 900; padding: 0 3px;
    }
    .mus-preset-del:hover { color: #ef4444; }

    .mus-q-item {
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
      padding: 6px 9px; border-radius: 8px; background: rgba(255,255,255,0.04);
      font-size: 0.76rem; color: #e2e8f0;
    }
    .mus-alert {
      padding: 7px 10px; border-radius: 9px; font-size: 0.76rem; font-weight: 800;
      background: rgba(250, 204, 21, 0.16); border: 1px solid #facc15; color: #fef08a;
      display: none; align-items: center; justify-content: space-between; gap: 8px;
    }
    .mus-alert.show { display: flex; }
  `;
  document.head.appendChild(st);
}

export function createMusicManager({ db, esc, isHost, getPseudo, now }) {
  injectMusicStyles();

  const serverNow = () => (typeof now === "function" ? now() : Date.now());

  let roomCode = null;
  let roomMusicUnsub = null;
  let presetsUnsub = null;
  let musicState = null;
  let customPresets = {};
  let drawerOpen = false;
  let autoplayBlocked = false;
  let lastErrorMsg = "";

  // Préférences locales (strictement personnelles)
  let localVolume = (() => {
    const v = Number(localStorage.getItem("dplus_music_vol"));
    return Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 35;
  })();
  let localMuted = localStorage.getItem("dplus_music_muted") === "1";

  // Lecteur YouTube IFrame
  let ytPlayer = null;
  let ytReady = false;
  let ytLoading = false;
  let loadedTrackSig = "";
  let uiTickInterval = null;
  let navButtons = [];

  // Création du tiroir Jukebox persistant
  const drawer = document.createElement("div");
  drawer.className = "mus-drawer closed";
  drawer.innerHTML = `
    <div class="mus-head">
      <strong style="color:#c084fc;font-size:0.96rem;">🎵 Jukebox YouTube du Salon</strong>
      <div class="mus-row">
        <button type="button" id="mus-dj-toggle" class="btn-ghost btn-mini" style="display:none;"></button>
        <button type="button" id="mus-close" class="btn-ghost btn-mini">✕</button>
      </div>
    </div>

    <div id="mus-alert" class="mus-alert">
      <span id="mus-alert-txt"></span>
      <button type="button" id="mus-unlock-btn" class="btn-primary btn-mini" style="display:none;">🔊 Activer</button>
    </div>

    <div class="mus-yt-wrap">
      <div id="mus-yt-host"></div>
      <div id="mus-yt-idle" class="mus-yt-idle">
        <div style="font-size:1.9rem;">🎧</div>
        <div>Aucune musique lancée — colle un lien YouTube ou clique sur une ambiance ci-dessous !</div>
      </div>
    </div>

    <div class="mus-now">
      <div id="mus-track-title" class="mus-track-title">En attente d'une musique...</div>
      <div id="mus-track-meta" style="font-size:0.72rem;color:#94a3b8;">Synchronisé pour tout le salon</div>
      <div class="mus-seek-row">
        <span id="mus-t-cur">0:00</span>
        <input id="mus-seek" type="range" min="0" max="100" value="0" disabled />
        <span id="mus-t-dur">0:00</span>
      </div>
      <div class="mus-row" style="justify-content:center;" id="mus-transport">
        <button type="button" id="mus-prev" class="btn-ghost btn-mini" title="Précédent">⏮️</button>
        <button type="button" id="mus-playpause" class="btn-primary btn-mini" style="min-width:96px;">▶ Play</button>
        <button type="button" id="mus-next" class="btn-ghost btn-mini" title="Suivant">⏭️</button>
        <button type="button" id="mus-stop" class="btn-ghost btn-mini" title="Arrêter pour tout le salon">⏹️</button>
      </div>
    </div>

    <div class="mus-vol-box">
      <button type="button" id="mus-mute" class="btn-ghost btn-mini" style="padding:3px 8px;">${localMuted ? "🔇" : "🔊"}</button>
      <span>Mon volume :</span>
      <input id="mus-vol" type="range" min="0" max="100" value="${localVolume}" />
      <span id="mus-vol-lbl" style="min-width:34px;text-align:right;">${localVolume}%</span>
    </div>

    <div class="mus-form" id="mus-dj-form">
      <strong style="font-size:0.78rem;color:#ffb703;">🔗 Lancer une vidéo ou playlist YouTube</strong>
      <input id="mus-url-in" type="text" placeholder="Colle un lien YouTube (vidéo, live ou playlist)..." autocomplete="off" />
      <div class="mus-row">
        <button type="button" id="mus-play-now" class="btn-primary btn-mini" style="flex:1;">▶ Lancer maintenant</button>
        <button type="button" id="mus-add-queue" class="btn-ghost btn-mini">+ File d'attente</button>
        <button type="button" id="mus-save-preset" class="btn-ghost btn-mini" title="Sauvegarder en ambiance 1-clic">⭐ Sauver</button>
      </div>
    </div>

    <div style="display:flex;flex-direction:column;gap:6px;">
      <strong style="font-size:0.78rem;color:#c084fc;">✨ Ambiances 1-clic (Radios & Favoris du Hub)</strong>
      <div id="mus-presets" class="mus-preset-grid"></div>
    </div>

    <div style="display:flex;flex-direction:column;gap:5px;">
      <strong style="font-size:0.74rem;color:#94a3b8;">🔍 Trouver une playlist sur YouTube (nouvel onglet)</strong>
      <div class="mus-preset-grid">
        ${QUICK_SEARCHES.map((s) => `
          <a class="mus-preset-chip" style="text-decoration:none;" target="_blank" rel="noopener"
             href="https://www.youtube.com/results?search_query=${encodeURIComponent(s.q)}">
            ${s.icon} ${s.label} ↗
          </a>
        `).join("")}
      </div>
    </div>

    <div id="mus-queue-wrap" style="display:none;flex-direction:column;gap:5px;">
      <strong style="font-size:0.78rem;color:#38bdf8;">📜 File d'attente (<span id="mus-q-count">0</span>)</strong>
      <div id="mus-q-list" style="display:flex;flex-direction:column;gap:4px;"></div>
    </div>
  `;
  document.body.appendChild(drawer);

  const elDjToggle = drawer.querySelector("#mus-dj-toggle");
  const elAlert = drawer.querySelector("#mus-alert");
  const elAlertTxt = drawer.querySelector("#mus-alert-txt");
  const elUnlockBtn = drawer.querySelector("#mus-unlock-btn");
  const elYtIdle = drawer.querySelector("#mus-yt-idle");
  const elTrackTitle = drawer.querySelector("#mus-track-title");
  const elTrackMeta = drawer.querySelector("#mus-track-meta");
  const elTCur = drawer.querySelector("#mus-t-cur");
  const elTDur = drawer.querySelector("#mus-t-dur");
  const elSeek = drawer.querySelector("#mus-seek");
  const elPrev = drawer.querySelector("#mus-prev");
  const elPlayPause = drawer.querySelector("#mus-playpause");
  const elNext = drawer.querySelector("#mus-next");
  const elStop = drawer.querySelector("#mus-stop");
  const elMute = drawer.querySelector("#mus-mute");
  const elVol = drawer.querySelector("#mus-vol");
  const elVolLbl = drawer.querySelector("#mus-vol-lbl");
  const elDjForm = drawer.querySelector("#mus-dj-form");
  const elUrlIn = drawer.querySelector("#mus-url-in");
  const elPresets = drawer.querySelector("#mus-presets");
  const elQueueWrap = drawer.querySelector("#mus-queue-wrap");
  const elQueueCount = drawer.querySelector("#mus-q-count");
  const elQueueList = drawer.querySelector("#mus-q-list");

  function canControl() {
    if (isHost()) return true;
    return musicState?.openDj !== false;
  }

  function applyLocalVolume() {
    elMute.textContent = localMuted || localVolume === 0 ? "🔇" : "🔊";
    elVolLbl.textContent = `${localVolume}%`;
    if (ytPlayer && ytReady) {
      try {
        if (localMuted || localVolume === 0) ytPlayer.mute();
        else {
          ytPlayer.unMute();
          ytPlayer.setVolume(localVolume);
        }
      } catch {}
    }
  }

  function showAlert(msg, showUnlock = false) {
    if (!msg) {
      elAlert.classList.remove("show");
      return;
    }
    elAlertTxt.textContent = msg;
    elUnlockBtn.style.display = showUnlock ? "" : "none";
    elAlert.classList.add("show");
  }

  async function ensurePlayer() {
    if (ytPlayer && ytReady) return ytPlayer;
    if (ytLoading) return null;
    ytLoading = true;

    try {
      const YT = await loadYouTubeAPI();
      const playerVars = {
        autoplay: 1,
        controls: 1,
        rel: 0,
        modestbranding: 1,
        playsinline: 1
      };
      if (window.location.origin && window.location.origin.startsWith("http")) {
        playerVars.origin = window.location.origin;
      }

      ytPlayer = new YT.Player("mus-yt-host", {
        width: "100%",
        height: "100%",
        playerVars,
        events: {
          onReady: () => {
            ytReady = true;
            ytLoading = false;
            applyLocalVolume();
            syncPlayerToState(true);
          },
          onStateChange: (e) => {
            const code = e.data;
            if (code === 1) {
              autoplayBlocked = false;
              lastErrorMsg = "";
              showAlert("");
              applyLocalVolume();
              // Remonte automatiquement le vrai titre YouTube dans Firebase !
              const realTitle = ytPlayer?.getVideoData?.()?.title || "";
              const plIdx = musicState?.kind === "playlist" ? (ytPlayer?.getPlaylistIndex?.() ?? 0) : 0;
              if (roomCode && musicState && canControl()) {
                const patch = {};
                if (realTitle && realTitle !== musicState.title) patch.title = realTitle;
                if (musicState.kind === "playlist" && plIdx >= 0 && plIdx !== (musicState.playlistIndex || 0)) {
                  patch.playlistIndex = plIdx;
                  patch.positionSec = 0;
                  patch.updatedAt = serverNow();
                }
                if (Object.keys(patch).length > 0) {
                  update(ref(db, `rooms/${roomCode}/music`), patch);
                }
              }
              updateNavButtons();
            } else if (code === 0) {
              // Fin de la vidéo -> l'hôte passe au morceau suivant de la file ou boucle
              if (isHost() && roomCode && musicState) {
                const q = Array.isArray(musicState.queue) ? [...musicState.queue] : [];
                if (q.length > 0) {
                  const nxt = q.shift();
                  playTrackInRoom(nxt, q);
                } else if (musicState.kind === "video") {
                  update(ref(db, `rooms/${roomCode}/music`), {
                    playing: true,
                    positionSec: 0,
                    updatedAt: serverNow()
                  });
                }
              }
            }
          },
          onError: (e) => {
            const code = e.data;
            if (code === 101 || code === 150) {
              lastErrorMsg = "Cette vidéo bloque l'intégration externe (YouTube). Essaie un autre lien !";
            } else {
              lastErrorMsg = `Erreur YouTube (code ${code}) — essaie une autre vidéo ou playlist.`;
            }
            showAlert(lastErrorMsg, false);
          }
        }
      });
    } catch {
      ytLoading = false;
    }
    return ytPlayer;
  }

  function computeTargetTime(st) {
    if (!st) return 0;
    const base = Number(st.positionSec) || 0;
    if (!st.playing) return base;
    const delta = Math.max(0, (serverNow() - (st.updatedAt || serverNow())) / 1000);
    return base + delta;
  }

  async function syncPlayerToState(forceReload = false) {
    const st = musicState;
    const hasTrack = Boolean(st && (st.videoId || st.listId));
    elYtIdle.classList.toggle("hidden", hasTrack);

    if (!hasTrack) {
      loadedTrackSig = "";
      autoplayBlocked = false;
      showAlert("");
      if (ytPlayer && ytReady) {
        try { ytPlayer.stopVideo(); } catch {}
      }
      renderUI();
      return;
    }

    if (!ytPlayer) {
      await ensurePlayer();
      renderUI();
      return;
    }
    if (!ytReady) {
      renderUI();
      return;
    }

    const sig = `${st.id || ""}_${st.kind}_${st.videoId || ""}_${st.listId || ""}_${st.playlistIndex || 0}`;
    const targetSec = computeTargetTime(st);

    if (forceReload || sig !== loadedTrackSig) {
      loadedTrackSig = sig;
      lastErrorMsg = "";
      try {
        if (st.kind === "playlist" && st.listId) {
          ytPlayer.loadPlaylist({
            list: st.listId,
            listType: "playlist",
            index: st.playlistIndex || 0,
            startSeconds: Math.floor(targetSec)
          });
        } else {
          ytPlayer.loadVideoById({
            videoId: st.videoId,
            startSeconds: Math.floor(targetSec)
          });
        }
        applyLocalVolume();
        if (!st.playing) {
          setTimeout(() => { try { ytPlayer.pauseVideo(); } catch {} }, 450);
        } else {
          // Vérifie si le navigateur a bloqué l'autoplay sonore
          setTimeout(() => {
            if (!ytPlayer || !musicState?.playing) return;
            try {
              const pState = ytPlayer.getPlayerState();
              if (pState !== 1 && pState !== 3) {
                autoplayBlocked = true;
                showAlert("🔇 Ton navigateur attend un clic pour lancer le son :", true);
                updateNavButtons();
              }
            } catch {}
          }, 1400);
        }
      } catch {}
    } else {
      try {
        const pState = ytPlayer.getPlayerState();
        const dur = ytPlayer.getDuration?.() || 0;
        const cur = ytPlayer.getCurrentTime?.() || 0;

        // Resynchronise si dérive > 3.5s (hors live 24/7 où dur === 0)
        if (dur > 10 && Math.abs(cur - targetSec) > 3.5 && targetSec < dur - 2) {
          ytPlayer.seekTo(targetSec, true);
        }
        if (st.playing && pState !== 1 && pState !== 3) {
          ytPlayer.playVideo();
        } else if (!st.playing && pState === 1) {
          ytPlayer.pauseVideo();
        }
      } catch {}
    }

    renderUI();
  }

  // --- ACTIONS FIREBASE ---
  async function playTrackInRoom(item, customQueue = null) {
    if (!roomCode || !canControl() || !item) return;
    const queue = customQueue !== null ? customQueue : (Array.isArray(musicState?.queue) ? musicState.queue : []);
    const nowTs = serverNow();
    await set(ref(db, `rooms/${roomCode}/music`), {
      id: `tr_${nowTs}_${Math.random().toString(36).slice(2, 5)}`,
      kind: item.kind || (item.listId ? "playlist" : "video"),
      videoId: item.videoId || "",
      listId: item.listId || "",
      playlistIndex: item.playlistIndex || 0,
      title: item.title || item.name || "Musique YouTube",
      addedBy: getPseudo ? getPseudo() : "DJ",
      playing: true,
      positionSec: 0,
      updatedAt: nowTs,
      openDj: musicState?.openDj !== false,
      queue
    });
  }

  async function addToQueue(item) {
    if (!roomCode || !canControl() || !item) return;
    if (!musicState || (!musicState.videoId && !musicState.listId)) {
      return playTrackInRoom(item, []);
    }
    const queue = Array.isArray(musicState.queue) ? [...musicState.queue] : [];
    queue.push({
      id: `q_${serverNow()}_${Math.random().toString(36).slice(2, 5)}`,
      kind: item.kind,
      videoId: item.videoId || "",
      listId: item.listId || "",
      title: item.title || (item.kind === "playlist" ? "Playlist YouTube" : `Vidéo (${item.videoId})`),
      addedBy: getPseudo ? getPseudo() : "DJ"
    });
    await update(ref(db, `rooms/${roomCode}/music`), { queue });
  }

  async function togglePlayPause() {
    if (!roomCode || !canControl() || !musicState) return;
    const nowTs = serverNow();
    const curSec = ytPlayer && ytReady ? (ytPlayer.getCurrentTime?.() || computeTargetTime(musicState)) : computeTargetTime(musicState);
    await update(ref(db, `rooms/${roomCode}/music`), {
      playing: !musicState.playing,
      positionSec: Math.max(0, Math.floor(curSec)),
      updatedAt: nowTs
    });
  }

  async function skipNext(dir = 1) {
    if (!roomCode || !canControl() || !musicState) return;
    const queue = Array.isArray(musicState.queue) ? [...musicState.queue] : [];
    if (dir > 0 && queue.length > 0) {
      const nxt = queue.shift();
      return playTrackInRoom(nxt, queue);
    }
    if (musicState.kind === "playlist" && musicState.listId) {
      const nextIdx = Math.max(0, (musicState.playlistIndex || 0) + dir);
      await update(ref(db, `rooms/${roomCode}/music`), {
        playlistIndex: nextIdx,
        positionSec: 0,
        playing: true,
        updatedAt: serverNow()
      });
    }
  }

  async function stopMusic() {
    if (!roomCode || !canControl()) return;
    await update(ref(db, `rooms/${roomCode}/music`), {
      id: "",
      videoId: "",
      listId: "",
      title: "",
      playing: false,
      positionSec: 0,
      queue: []
    });
  }

  async function saveCurrentAsPreset() {
    if (!canControl()) return;
    const raw = elUrlIn.value.trim();
    const parsed = raw ? parseYouTubeInput(raw) : (musicState && (musicState.videoId || musicState.listId) ? {
      kind: musicState.kind, videoId: musicState.videoId, listId: musicState.listId
    } : null);

    if (!parsed) {
      showAlert("Colle d'abord un lien YouTube (ou lance une musique) avant de sauvegarder !", false);
      return;
    }

    const defaultName = (!raw && musicState?.title) ? musicState.title.slice(0, 28) : "Ambiance Salon";
    const name = prompt("Nom de cette ambiance 1-clic (ex: 🎲 Jazz Monopoly, 🔪 Murder) :", defaultName);
    if (!name || !name.trim()) return;

    const pid = `pr_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    await set(ref(db, `musicPresets/${pid}`), {
      id: pid,
      icon: parsed.kind === "playlist" ? "🎶" : "🎵",
      name: name.trim().slice(0, 32),
      kind: parsed.kind,
      videoId: parsed.videoId || "",
      listId: parsed.listId || "",
      addedBy: getPseudo ? getPseudo() : "DJ",
      ts: serverNow()
    });
    elUrlIn.value = "";
  }

  // --- RENDU UI DU TIROIR & BOUTONS NAVBAR ---
  function updateNavButtons() {
    const isPlaying = Boolean(musicState?.playing && (musicState.videoId || musicState.listId));
    navButtons.forEach((btn) => {
      btn.classList.toggle("playing", isPlaying && !localMuted && !autoplayBlocked);
      btn.classList.toggle("blocked", isPlaying && autoplayBlocked);
      if (isPlaying && autoplayBlocked) {
        btn.innerHTML = `🔊 Activer Musique`;
      } else if (isPlaying && !localMuted) {
        btn.innerHTML = `<span class="mus-eq"><i></i><i></i><i></i></span> Musique`;
      } else if (isPlaying && localMuted) {
        btn.innerHTML = `🔇 Musique`;
      } else {
        btn.innerHTML = `🎵 Musique`;
      }
    });
  }

  function renderUI() {
    const st = musicState;
    const hasTrack = Boolean(st && (st.videoId || st.listId));
    const ctrl = canControl();
    const host = isHost();

    // Bouton Mode DJ Ouvert (Hôte uniquement)
    if (host && roomCode) {
      elDjToggle.style.display = "";
      const open = st?.openDj !== false;
      elDjToggle.textContent = open ? "🎧 DJ : Tous" : "👑 DJ : Hôte seul";
    } else {
      elDjToggle.style.display = "none";
    }

    elTrackTitle.textContent = hasTrack
      ? (st.title || (st.kind === "playlist" ? "🎶 Playlist YouTube" : "🎵 Musique YouTube"))
      : "Aucune musique en cours";
    elTrackMeta.textContent = hasTrack
      ? `${st.playing ? "▶ En lecture" : "⏸ En pause"} • Lancé par ${st.addedBy || "DJ"}${st.kind === "playlist" ? ` • Piste #${(st.playlistIndex || 0) + 1}` : ""}`
      : (ctrl ? "Colle un lien YouTube ou clique sur une ambiance !" : "L'hôte (👑) pilote l'ambiance du salon.");

    elPlayPause.textContent = st?.playing ? "⏸ Pause" : "▶ Play";
    elPrev.disabled = !ctrl || !hasTrack;
    elPlayPause.disabled = !ctrl || !hasTrack;
    elNext.disabled = !ctrl || !hasTrack;
    elStop.disabled = !ctrl || !hasTrack;
    elDjForm.style.display = ctrl ? "flex" : "none";

    // Presets (intégrés + favoris sauvegardés dans Firebase)
    const allPresets = [...BUILTIN_PRESETS, ...Object.values(customPresets || {}).sort((a, b) => (b.ts || 0) - (a.ts || 0))];
    elPresets.innerHTML = allPresets.map((p) => `
      <span class="mus-preset-chip" data-play-preset="${p.id}" title="${ctrl ? "Cliquer pour lancer" : "Seul le DJ peut lancer"}">
        <span>${p.icon || "🎵"} ${esc(p.name)}</span>
        ${!p.builtin && host ? `<span class="mus-preset-del" data-del-preset="${p.id}" title="Supprimer">✕</span>` : ""}
      </span>
    `).join("");

    elPresets.querySelectorAll("[data-del-preset]").forEach((del) => {
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = del.dataset.delPreset;
        if (confirm("Supprimer cette ambiance sauvegardée ?")) {
          remove(ref(db, `musicPresets/${id}`));
        }
      });
    });

    elPresets.querySelectorAll("[data-play-preset]").forEach((chip) => {
      chip.addEventListener("click", () => {
        if (!canControl()) {
          showAlert("Seul l'hôte (👑) peut changer la musique (Mode DJ fermé).", false);
          return;
        }
        const id = chip.dataset.playPreset;
        const item = allPresets.find((x) => x.id === id);
        if (item) playTrackInRoom({ ...item, title: item.name });
      });
    });

    // File d'attente
    const queue = Array.isArray(st?.queue) ? st.queue : [];
    elQueueWrap.style.display = queue.length > 0 ? "flex" : "none";
    elQueueCount.textContent = String(queue.length);
    elQueueList.innerHTML = queue.map((q, idx) => `
      <div class="mus-q-item">
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${idx + 1}. ${esc(q.title)} <small style="color:#94a3b8;">(${esc(q.addedBy || "")})</small></span>
        ${ctrl ? `<button type="button" class="btn-ghost btn-mini" data-rm-q="${idx}" style="padding:1px 6px;">✕</button>` : ""}
      </div>
    `).join("");

    elQueueList.querySelectorAll("[data-rm-q]").forEach((b) => {
      b.addEventListener("click", () => {
        const idx = Number(b.dataset.rmQ);
        const nextQ = queue.filter((_, i) => i !== idx);
        update(ref(db, `rooms/${roomCode}/music`), { queue: nextQ });
      });
    });

    updateNavButtons();
  }

  // --- ÉVÉNEMENTS UI ---
  drawer.querySelector("#mus-close").addEventListener("click", () => {
    drawerOpen = false;
    drawer.classList.add("closed");
  });

  elUnlockBtn.addEventListener("click", () => {
    autoplayBlocked = false;
    showAlert("");
    if (ytPlayer && ytReady) {
      try {
        applyLocalVolume();
        ytPlayer.playVideo();
      } catch {}
    }
    updateNavButtons();
  });

  elDjToggle.addEventListener("click", () => {
    if (!isHost() || !roomCode) return;
    const cur = musicState?.openDj !== false;
    update(ref(db, `rooms/${roomCode}/music`), { openDj: !cur });
  });

  elPlayPause.addEventListener("click", togglePlayPause);
  elPrev.addEventListener("click", () => skipNext(-1));
  elNext.addEventListener("click", () => skipNext(1));
  elStop.addEventListener("click", stopMusic);

  elSeek.addEventListener("change", () => {
    if (!roomCode || !canControl() || !musicState) return;
    const val = Number(elSeek.value) || 0;
    update(ref(db, `rooms/${roomCode}/music`), {
      positionSec: val,
      updatedAt: serverNow()
    });
  });

  elMute.addEventListener("click", () => {
    localMuted = !localMuted;
    localStorage.setItem("dplus_music_muted", localMuted ? "1" : "0");
    applyLocalVolume();
    updateNavButtons();
  });

  elVol.addEventListener("input", () => {
    localVolume = Number(elVol.value) || 0;
    if (localVolume > 0 && localMuted) {
      localMuted = false;
      localStorage.setItem("dplus_music_muted", "0");
    }
    localStorage.setItem("dplus_music_vol", String(localVolume));
    applyLocalVolume();
    updateNavButtons();
  });

  drawer.querySelector("#mus-play-now").addEventListener("click", () => {
    const parsed = parseYouTubeInput(elUrlIn.value);
    if (!parsed) {
      showAlert("Lien YouTube invalide ! Colle une URL youtube.com ou youtu.be.", false);
      return;
    }
    showAlert("");
    elUrlIn.value = "";
    playTrackInRoom({
      ...parsed,
      title: parsed.kind === "playlist" ? "🎶 Playlist YouTube" : "🎵 Chargement du titre..."
    });
  });

  drawer.querySelector("#mus-add-queue").addEventListener("click", () => {
    const parsed = parseYouTubeInput(elUrlIn.value);
    if (!parsed) {
      showAlert("Lien YouTube invalide !", false);
      return;
    }
    showAlert("");
    elUrlIn.value = "";
    addToQueue(parsed);
  });

  drawer.querySelector("#mus-save-preset").addEventListener("click", saveCurrentAsPreset);

  elUrlIn.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      drawer.querySelector("#mus-play-now").click();
    }
  });

  // Mise à jour de la barre de temps chaque seconde
  uiTickInterval = setInterval(() => {
    if (!ytPlayer || !ytReady || !musicState || (!musicState.videoId && !musicState.listId)) return;
    try {
      const dur = ytPlayer.getDuration?.() || 0;
      const cur = ytPlayer.getCurrentTime?.() || 0;
      if (dur <= 0) {
        elTCur.textContent = "🔴 LIVE";
        elTDur.textContent = "24/7";
        elSeek.disabled = true;
        elSeek.value = 100;
      } else {
        elTCur.textContent = fmtSec(cur);
        elTDur.textContent = fmtSec(dur);
        elSeek.max = String(Math.floor(dur));
        if (document.activeElement !== elSeek) elSeek.value = String(Math.floor(cur));
        elSeek.disabled = !canControl();
      }
    } catch {}
  }, 1000);

  // Écoute des presets partagés du Hub
  presetsUnsub = onValue(ref(db, "musicPresets"), (snap) => {
    customPresets = snap.val() || {};
    renderUI();
  });

  // --- API PUBLIQUE ---
  function toggleDrawer() {
    if (autoplayBlocked && ytPlayer && ytReady) {
      elUnlockBtn.click();
    }
    drawerOpen = !drawerOpen;
    drawer.classList.toggle("closed", !drawerOpen);
    if (drawerOpen) renderUI();
  }

  function attachButton(parentEl, insertFirst = true) {
    if (!parentEl) return null;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-ghost mus-nav-btn";
    btn.textContent = "🎵 Musique";
    btn.addEventListener("click", toggleDrawer);
    if (insertFirst && parentEl.firstChild) parentEl.insertBefore(btn, parentEl.firstChild);
    else parentEl.appendChild(btn);
    navButtons.push(btn);
    updateNavButtons();
    return btn;
  }

  function connectRoom(code) {
    disconnectRoom();
    roomCode = code;
    if (!code) return;
    roomMusicUnsub = onValue(ref(db, `rooms/${code}/music`), (snap) => {
      musicState = snap.val() || null;
      syncPlayerToState(false);
    });
  }

  function disconnectRoom() {
    if (roomMusicUnsub) { roomMusicUnsub(); roomMusicUnsub = null; }
    roomCode = null;
    musicState = null;
    loadedTrackSig = "";
    drawerOpen = false;
    drawer.classList.add("closed");
    if (ytPlayer && ytReady) {
      try { ytPlayer.stopVideo(); } catch {}
    }
    updateNavButtons();
  }

  return {
    attachButton,
    connectRoom,
    disconnectRoom,
    toggleDrawer,
    refreshPermissions: renderUI
  };
}
