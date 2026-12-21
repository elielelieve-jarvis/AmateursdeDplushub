// =========================================================
// VOCAL NATIF WEBRTC P2P + PROXIMITÉ 3D + PARTAGE AUDIO SPOTIFY
// Zéro serveur payant (signalisation Firebase RTDB) • Spatialisation HRTF
// =========================================================
import {
  ref,
  set,
  update,
  remove,
  push,
  onValue,
  onDisconnect
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const RTC_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" }
  ]
};

function makePairKey(idA, idB) {
  return idA < idB ? `${idA}__${idB}` : `${idB}__${idA}`;
}

function setAudioParam(param, val, ctx) {
  if (!param) return;
  try {
    if (typeof param.setTargetAtTime === "function") {
      param.setTargetAtTime(val, ctx.currentTime, 0.03);
    } else {
      param.value = val;
    }
  } catch {}
}

function injectVoiceStyles() {
  if (document.getElementById("dplus-voice-css")) return;
  const st = document.createElement("style");
  st.id = "dplus-voice-css";
  st.textContent = `
    .voc-nav-btn {
      display: inline-flex; align-items: center; gap: 6px;
      border-color: rgba(34, 197, 94, 0.55) !important;
      color: #bbf7d0 !important; font-weight: 800 !important;
    }
    .voc-nav-btn.connected {
      border-color: #22c55e !important;
      background: rgba(34, 197, 94, 0.2) !important;
      color: #ffffff !important;
      box-shadow: 0 0 14px rgba(34, 197, 94, 0.34);
    }
    .voc-nav-btn.muted {
      border-color: #ef4444 !important;
      background: rgba(239, 68, 68, 0.2) !important;
      color: #fecaca !important;
    }
    .voc-dot {
      width: 8px; height: 8px; border-radius: 50%; background: #22c55e;
      box-shadow: 0 0 8px #22c55e;
    }
    .voc-dot.talking { transform: scale(1.35); background: #4ade80; box-shadow: 0 0 12px #4ade80; }
    .voc-dot.muted { background: #ef4444; box-shadow: 0 0 8px #ef4444; }

    .voc-drawer {
      position: fixed; top: 64px; right: 14px; z-index: 1055;
      width: min(390px, calc(100vw - 24px));
      max-height: calc(100vh - 82px);
      display: flex; flex-direction: column; gap: 10px;
      background: rgba(9, 13, 26, 0.97); backdrop-filter: blur(10px);
      border: 1.5px solid rgba(34, 197, 94, 0.55);
      border-radius: 16px; padding: 14px;
      box-shadow: 0 20px 52px rgba(0, 0, 0, 0.74);
      overflow-y: auto;
      transition: opacity 0.16s ease, transform 0.16s ease;
    }
    .voc-drawer.closed {
      opacity: 0; pointer-events: none; transform: translateY(-10px) scale(0.97);
    }
    .voc-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .voc-row { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; }

    .voc-mode-banner {
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
      padding: 8px 11px; border-radius: 11px; font-size: 0.78rem; font-weight: 800;
      background: rgba(56, 189, 248, 0.1); border: 1px solid rgba(56, 189, 248, 0.3); color: #bae6fd;
    }
    .voc-mode-banner.spatial {
      background: rgba(34, 197, 94, 0.14); border-color: rgba(34, 197, 94, 0.48); color: #bbf7d0;
    }

    .voc-controls {
      display: grid; grid-template-columns: 1fr 1fr; gap: 8px;
    }
    .voc-ctrl-btn {
      padding: 9px 10px; border-radius: 11px; font-weight: 900; font-size: 0.82rem;
      background: rgba(255,255,255,0.06); border: 1.5px solid rgba(255,255,255,0.16);
      color: #f8fafc; cursor: pointer; transition: 0.12s;
    }
    .voc-ctrl-btn.off {
      background: rgba(239, 68, 68, 0.22); border-color: #ef4444; color: #fecaca;
    }
    .voc-ctrl-btn.on {
      background: rgba(34, 197, 94, 0.2); border-color: #22c55e; color: #ffffff;
    }

    .voc-share-box {
      padding: 9px 11px; border-radius: 11px;
      background: rgba(168, 85, 247, 0.1); border: 1px solid rgba(168, 85, 247, 0.35);
      display: flex; flex-direction: column; gap: 7px; font-size: 0.77rem; color: #e9d5ff;
    }
    .voc-share-box input[type="range"] { flex: 1; padding: 0; accent-color: #a855f7; }

    .voc-peers-list { display: flex; flex-direction: column; gap: 7px; }
    .voc-peer {
      display: flex; flex-direction: column; gap: 6px;
      padding: 8px 10px; border-radius: 11px;
      background: rgba(255,255,255,0.04); border: 1.5px solid rgba(255,255,255,0.1);
      transition: border-color 0.1s, box-shadow 0.1s;
    }
    .voc-peer.talking {
      border-color: #22c55e;
      box-shadow: 0 0 14px rgba(34, 197, 94, 0.32);
      background: rgba(34, 197, 94, 0.08);
    }
    .voc-peer-top {
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
    }
    .voc-av {
      width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0;
      object-fit: cover; border: 2px solid var(--vc, #22c55e); background: #090b14;
      display: inline-flex; align-items: center; justify-content: center;
      font-size: 0.66rem; font-weight: 900; color: #ffffff;
    }
    .voc-peer-vol {
      display: flex; align-items: center; gap: 8px; font-size: 0.72rem; color: #94a3b8;
    }
    .voc-peer-vol input[type="range"] { flex: 1; padding: 0; accent-color: #22c55e; }
    .voc-err {
      padding: 8px 10px; border-radius: 10px; font-size: 0.77rem; font-weight: 800;
      background: rgba(239, 68, 68, 0.18); border: 1px solid #ef4444; color: #fecaca;
      display: none;
    }
    .voc-err.show { display: block; }
  `;
  document.head.appendChild(st);
}

export function createVoiceManager({ db, esc, safeAvatar, getMyInfo, isHost }) {
  injectVoiceStyles();

  let roomCode = null;
  let drawerOpen = false;
  let joined = false;
  let muted = false;
  let deafened = false;
  let proximityAllowedByHost = true;
  let errorMsg = "";

  // Contexte Web Audio & flux sortant mixé (Micro + Onglet Spotify optionnel)
  let audioCtx = null;
  let micStream = null;
  let micGain = null;
  let micAnalyser = null;
  let tabStream = null;
  let tabGain = null;
  let tabVolume = 45; // % par défaut pour ne pas couvrir les voix
  let mixDest = null;
  let myEpoch = 0;

  // Spatialisation 3D (alimentée par les jeux 3D via ctx.voice)
  let proxConfig = {
    enabled: false,
    refDistance: 5,
    maxDistance: 30,
    label: "Global"
  };
  let mySpatial = { x: 0, y: 0, z: 0, yaw: 0, alive: true };
  const peerSpatials = new Map(); // peerId -> { x, y, z, alive }

  // Peers Firebase & connexions WebRTC actives
  let remotePeersMeta = {}; // snapshot de rooms/${roomCode}/voice/peers
  const peerConns = new Map(); // peerId -> { pc, epoch, signalUnsub, audioEl, gainNode, pannerNode, analyser, remoteEpoch, pendingIce, connected, talking }
  const peerVolumes = new Map(); // peerId -> 0..200 (défaut 100)

  let peersUnsub = null;
  let configUnsub = null;
  let meterInterval = null;
  let navButtons = [];
  let myTalking = false;

  // --- INTERFACE TIROIR PERSISTANT ---
  const drawer = document.createElement("div");
  drawer.className = "voc-drawer closed";
  drawer.innerHTML = `
    <div class="voc-head">
      <strong style="color:#4ade80;font-size:0.96rem;">🎙️ Vocal du Salon</strong>
      <div class="voc-row">
        <button type="button" id="voc-prox-toggle" class="btn-ghost btn-mini" style="display:none;"></button>
        <button type="button" id="voc-close" class="btn-ghost btn-mini">✕</button>
      </div>
    </div>

    <div id="voc-err" class="voc-err"></div>
    <div id="voc-mode-banner" class="voc-mode-banner"></div>

    <div id="voc-join-wrap">
      <button type="button" id="voc-join-btn" class="btn-primary" style="width:100%;background:linear-gradient(135deg,#16a34a,#0ea5e9);">
        🎙️ REJOINDRE LE VOCAL
      </button>
      <p style="margin:6px 0 0;font-size:0.74rem;color:#94a3b8;text-align:center;">
        Reste connecté quand tu changes de jeu • Proximité 3D auto sur les jeux 3D.
      </p>
    </div>

    <div id="voc-active-wrap" style="display:none;flex-direction:column;gap:9px;">
      <div class="voc-controls">
        <button type="button" id="voc-mute-btn" class="voc-ctrl-btn on">🎤 Micro ON</button>
        <button type="button" id="voc-deaf-btn" class="voc-ctrl-btn on">🎧 Casque ON</button>
      </div>

      <div id="voc-share-box" class="voc-share-box" style="display:none;">
        <div class="voc-head">
          <strong id="voc-share-lbl">🎵 Partager Spotify / Audio d'onglet</strong>
          <button type="button" id="voc-share-btn" class="btn-ghost btn-mini">Partager</button>
        </div>
        <div id="voc-share-vol-row" class="voc-row" style="display:none;">
          <span>Vol. musique :</span>
          <input id="voc-share-vol" type="range" min="0" max="100" value="${tabVolume}" />
          <span id="voc-share-vol-lbl" style="min-width:32px;text-align:right;">${tabVolume}%</span>
        </div>
      </div>

      <button type="button" id="voc-leave-btn" class="btn-ghost btn-mini" style="border-color:rgba(239,68,68,0.5);color:#fca5a5;">
        📞 Quitter le vocal
      </button>
    </div>

    <div style="display:flex;flex-direction:column;gap:6px;">
      <strong style="font-size:0.78rem;color:#cbd5e1;">👥 Connectés en vocal (<span id="voc-count">0</span>)</strong>
      <div id="voc-peers-list" class="voc-peers-list"></div>
    </div>
  `;
  document.body.appendChild(drawer);

  const elErr = drawer.querySelector("#voc-err");
  const elModeBanner = drawer.querySelector("#voc-mode-banner");
  const elProxToggle = drawer.querySelector("#voc-prox-toggle");
  const elJoinWrap = drawer.querySelector("#voc-join-wrap");
  const elActiveWrap = drawer.querySelector("#voc-active-wrap");
  const elJoinBtn = drawer.querySelector("#voc-join-btn");
  const elLeaveBtn = drawer.querySelector("#voc-leave-btn");
  const elMuteBtn = drawer.querySelector("#voc-mute-btn");
  const elDeafBtn = drawer.querySelector("#voc-deaf-btn");
  const elShareBox = drawer.querySelector("#voc-share-box");
  const elShareLbl = drawer.querySelector("#voc-share-lbl");
  const elShareBtn = drawer.querySelector("#voc-share-btn");
  const elShareVolRow = drawer.querySelector("#voc-share-vol-row");
  const elShareVol = drawer.querySelector("#voc-share-vol");
  const elShareVolLbl = drawer.querySelector("#voc-share-vol-lbl");
  const elCount = drawer.querySelector("#voc-count");
  const elPeersList = drawer.querySelector("#voc-peers-list");

  const supportsTabAudio = Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === "function");

  function showError(msg) {
    errorMsg = msg || "";
    elErr.textContent = errorMsg;
    elErr.classList.toggle("show", Boolean(errorMsg));
  }

  function isProximityActive() {
    return Boolean(proxConfig.enabled && proximityAllowedByHost);
  }

  // --- MISE À JOUR AUDIO SPATIAL 3D (LISTENER + PEERS) ---
  function applyListenerToAudioCtx() {
    if (!audioCtx) return;
    const L = audioCtx.listener;
    if (!L) return;
    const prox = isProximityActive();
    const x = prox ? mySpatial.x : 0;
    const y = prox ? mySpatial.y : 0;
    const z = prox ? mySpatial.z : 0;
    const fx = prox ? -Math.sin(mySpatial.yaw || 0) : 0;
    const fz = prox ? -Math.cos(mySpatial.yaw || 0) : -1;

    try {
      if (L.positionX) {
        setAudioParam(L.positionX, x, audioCtx);
        setAudioParam(L.positionY, y, audioCtx);
        setAudioParam(L.positionZ, z, audioCtx);
        setAudioParam(L.forwardX, fx, audioCtx);
        setAudioParam(L.forwardY, 0, audioCtx);
        setAudioParam(L.forwardZ, fz, audioCtx);
        setAudioParam(L.upX, 0, audioCtx);
        setAudioParam(L.upY, 1, audioCtx);
        setAudioParam(L.upZ, 0, audioCtx);
      } else if (typeof L.setPosition === "function") {
        L.setPosition(x, y, z);
        L.setOrientation(fx, 0, fz, 0, 1, 0);
      }
    } catch {}
  }

  function applyPeerAudioParams(peerId, entry) {
    if (!audioCtx || !entry) return;
    const userVol = (peerVolumes.get(peerId) ?? 100) / 100;
    const sp = peerSpatials.get(peerId);
    const prox = isProximityActive();

    // Isolation des fantômes : un joueur vivant n'entend pas un joueur mort !
    const peerDead = sp && sp.alive === false;
    const blockedByDeath = prox && mySpatial.alive && peerDead;

    let finalGain = deafened || blockedByDeath ? 0 : userVol;

    if (entry.pannerNode) {
      try {
        if (prox && sp) {
          entry.pannerNode.panningModel = "HRTF";
          entry.pannerNode.distanceModel = "linear";
          entry.pannerNode.refDistance = Math.max(1, proxConfig.refDistance || 5);
          entry.pannerNode.maxDistance = Math.max(8, proxConfig.maxDistance || 30);
          entry.pannerNode.rolloffFactor = 1;
          if (entry.pannerNode.positionX) {
            setAudioParam(entry.pannerNode.positionX, sp.x || 0, audioCtx);
            setAudioParam(entry.pannerNode.positionY, sp.y || 0, audioCtx);
            setAudioParam(entry.pannerNode.positionZ, sp.z || 0, audioCtx);
          } else if (typeof entry.pannerNode.setPosition === "function") {
            entry.pannerNode.setPosition(sp.x || 0, sp.y || 0, sp.z || 0);
          }
          // Coupe nette au-delà de maxDistance
          const dist = Math.hypot((sp.x || 0) - mySpatial.x, (sp.y || 0) - mySpatial.y, (sp.z || 0) - mySpatial.z);
          if (dist >= entry.pannerNode.maxDistance) finalGain = 0;
        } else {
          // Mode Global : zéro atténuation, son centré net
          entry.pannerNode.panningModel = "equalpower";
          entry.pannerNode.distanceModel = "linear";
          entry.pannerNode.rolloffFactor = 0;
          if (entry.pannerNode.positionX) {
            setAudioParam(entry.pannerNode.positionX, 0, audioCtx);
            setAudioParam(entry.pannerNode.positionY, 0, audioCtx);
            setAudioParam(entry.pannerNode.positionZ, 0, audioCtx);
          } else if (typeof entry.pannerNode.setPosition === "function") {
            entry.pannerNode.setPosition(0, 0, 0);
          }
        }
      } catch {}
    }

    if (entry.gainNode) {
      setAudioParam(entry.gainNode.gain, finalGain, audioCtx);
    }
  }

  function refreshAllSpatialAudio() {
    applyListenerToAudioCtx();
    peerConns.forEach((entry, pid) => applyPeerAudioParams(pid, entry));
  }

  // --- GESTION D'UNE CONNEXION WEBRTC PAR PAIR ---
  function closePeerConnection(peerId) {
    const entry = peerConns.get(peerId);
    if (!entry) return;
    if (entry.signalUnsub) { try { entry.signalUnsub(); } catch {} }
    if (entry.pc) { try { entry.pc.close(); } catch {} }
    if (entry.sourceNode) { try { entry.sourceNode.disconnect(); } catch {} }
    if (entry.gainNode) { try { entry.gainNode.disconnect(); } catch {} }
    if (entry.pannerNode) { try { entry.pannerNode.disconnect(); } catch {} }
    if (entry.analyser) { try { entry.analyser.disconnect(); } catch {} }
    if (entry.audioEl) {
      try { entry.audioEl.srcObject = null; entry.audioEl.remove(); } catch {}
    }
    peerConns.delete(peerId);
  }

  function setupRemoteAudioPipeline(peerId, entry, stream) {
    if (!audioCtx || !stream) return;

    // Astuce obligatoire Chromium/Chrome : attacher le flux à un <audio muted> pour réveiller le flux WebRTC
    if (entry.audioEl) { try { entry.audioEl.remove(); } catch {} }
    const hiddenAudio = document.createElement("audio");
    hiddenAudio.autoplay = true;
    hiddenAudio.playsInline = true;
    hiddenAudio.muted = true;
    hiddenAudio.srcObject = stream;
    hiddenAudio.style.display = "none";
    document.body.appendChild(hiddenAudio);
    hiddenAudio.play?.().catch(() => {});
    entry.audioEl = hiddenAudio;

    try {
      if (entry.sourceNode) entry.sourceNode.disconnect();
      const src = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const gainNode = audioCtx.createGain();
      const pannerNode = audioCtx.createPanner();

      src.connect(analyser);
      analyser.connect(gainNode);
      gainNode.connect(pannerNode);
      pannerNode.connect(audioCtx.destination);

      entry.sourceNode = src;
      entry.analyser = analyser;
      entry.gainNode = gainNode;
      entry.pannerNode = pannerNode;
      entry.fftBuf = new Uint8Array(analyser.frequencyBinCount);

      applyPeerAudioParams(peerId, entry);
    } catch {}
  }

  async function ensurePeerConnection(peerId, peerMeta) {
    const me = getMyInfo();
    if (!joined || !roomCode || !mixDest || !me?.id || peerId === me.id) return;

    const remoteEpoch = peerMeta?.epoch || 1;
    const existing = peerConns.get(peerId);
    if (existing && existing.remoteEpoch === remoteEpoch) return;
    if (existing) closePeerConnection(peerId);

    const isOfferer = me.id < peerId;
    const pairKey = makePairKey(me.id, peerId);
    const sigBasePath = `rooms/${roomCode}/voice/signals/${pairKey}`;
    const pairTag = isOfferer ? `${myEpoch}_${remoteEpoch}` : `${remoteEpoch}_${myEpoch}`;

    const pc = new RTCPeerConnection(RTC_CONFIG);
    const entry = {
      pc,
      remoteEpoch,
      pairTag,
      isOfferer,
      connected: false,
      talking: false,
      offerApplied: false,
      answerApplied: false,
      seenIce: new Set(),
      pendingIce: [],
      signalUnsub: null,
      audioEl: null,
      sourceNode: null,
      gainNode: null,
      pannerNode: null,
      analyser: null,
      fftBuf: null
    };
    peerConns.set(peerId, entry);

    // Ajoute la piste audio mixée sortante (Micro + Spotify optionnel)
    const outStream = mixDest.stream;
    outStream.getAudioTracks().forEach((track) => pc.addTrack(track, outStream));

    pc.ontrack = (ev) => {
      const stream = ev.streams?.[0] || new MediaStream([ev.track]);
      setupRemoteAudioPipeline(peerId, entry, stream);
    };

    pc.onconnectionstatechange = () => {
      entry.connected = pc.connectionState === "connected";
      renderPeersList();
    };

    pc.onicecandidate = (ev) => {
      if (!ev.candidate || !joined || !roomCode) return;
      const candRef = push(ref(db, `${sigBasePath}/ice/${me.id}`));
      set(candRef, { tag: pairTag, cand: ev.candidate.toJSON() }).catch(() => {});
    };

    const sigRef = ref(db, sigBasePath);
    try { onDisconnect(sigRef).remove(); } catch {}

    // L'appelant (id le plus petit) nettoie l'ancien canal et envoie l'offre fraîche
    if (isOfferer) {
      try {
        await remove(sigRef);
        const offer = await pc.createOffer({ offerToReceiveAudio: true });
        await pc.setLocalDescription(offer);
        await set(ref(db, `${sigBasePath}/offer`), {
          tag: pairTag,
          from: me.id,
          sdp: { type: offer.type, sdp: offer.sdp }
        });
      } catch {}
    }

    // Écoute des réponses SDP et des candidats ICE
    entry.signalUnsub = onValue(sigRef, async (snap) => {
      const data = snap.val();
      if (!data || !joined || peerConns.get(peerId) !== entry) return;

      // 1. Callee reçoit l'offre
      if (!isOfferer && data.offer && data.offer.tag === pairTag && !entry.offerApplied) {
        entry.offerApplied = true;
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(data.offer.sdp));
          for (const c of entry.pendingIce) {
            await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
          }
          entry.pendingIce = [];
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await set(ref(db, `${sigBasePath}/answer`), {
            tag: pairTag,
            from: me.id,
            sdp: { type: answer.type, sdp: answer.sdp }
          });
        } catch {}
      }

      // 2. Offerer reçoit la réponse
      if (isOfferer && data.answer && data.answer.tag === pairTag && !entry.answerApplied) {
        entry.answerApplied = true;
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(data.answer.sdp));
          for (const c of entry.pendingIce) {
            await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
          }
          entry.pendingIce = [];
        } catch {}
      }

      // 3. Candidats ICE de l'autre pair
      const remoteIceObj = data.ice?.[peerId] || {};
      for (const [k, item] of Object.entries(remoteIceObj)) {
        if (!item || item.tag !== pairTag || entry.seenIce.has(k)) continue;
        entry.seenIce.add(k);
        if (pc.remoteDescription && pc.remoteDescription.type) {
          pc.addIceCandidate(new RTCIceCandidate(item.cand)).catch(() => {});
        } else {
          entry.pendingIce.push(item.cand);
        }
      }
    });
  }

  function reconcilePeers() {
    const me = getMyInfo();
    const myId = me?.id;
    const activeIds = new Set(Object.keys(remotePeersMeta || {}));

    // Ferme les connexions des joueurs partis du vocal
    for (const pid of Array.from(peerConns.keys())) {
      if (!joined || !activeIds.has(pid) || pid === myId) {
        closePeerConnection(pid);
      }
    }

    // Ouvre les connexions vers les nouveaux joueurs en vocal
    if (joined) {
      Object.entries(remotePeersMeta || {}).forEach(([pid, meta]) => {
        if (pid !== myId && meta) {
          ensurePeerConnection(pid, meta);
        }
      });
    }

    renderUI();
  }

  // --- REJOINDRE / QUITTER LE VOCAL ---
  async function joinVoice() {
    if (joined || !roomCode) return;
    showError("");

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showError("Ton navigateur ne supporte pas le micro (vérifie que tu es bien en HTTPS).");
      return;
    }

    elJoinBtn.disabled = true;
    elJoinBtn.textContent = "⏳ Connexion micro...";

    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") await audioCtx.resume();

      micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });

      mixDest = audioCtx.createMediaStreamDestination();
      const micSrc = audioCtx.createMediaStreamSource(micStream);
      micGain = audioCtx.createGain();
      micGain.gain.value = muted ? 0 : 1;
      micAnalyser = audioCtx.createAnalyser();
      micAnalyser.fftSize = 256;

      micSrc.connect(micAnalyser);
      micAnalyser.connect(micGain);
      micGain.connect(mixDest);

      const me = getMyInfo();
      myEpoch = Date.now();
      joined = true;

      const peerRef = ref(db, `rooms/${roomCode}/voice/peers/${me.id}`);
      await onDisconnect(peerRef).remove();
      await set(peerRef, {
        id: me.id,
        name: me.name || "Joueur",
        color: me.color || "#22c55e",
        avatar: me.avatar || "",
        muted,
        deafened,
        sharingTab: false,
        epoch: myEpoch
      });

      startMeterLoop();
      refreshAllSpatialAudio();
      reconcilePeers();
    } catch (err) {
      showError("Impossible d'accéder au micro : autorise le micro dans la barre d'adresse du navigateur !");
      await cleanupLocalAudio();
    } finally {
      elJoinBtn.disabled = false;
      elJoinBtn.textContent = "🎙️ REJOINDRE LE VOCAL";
      renderUI();
    }
  }

  async function stopTabShare() {
    if (tabGain) { try { tabGain.disconnect(); } catch {} tabGain = null; }
    if (tabStream) {
      tabStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      tabStream = null;
    }
    if (joined && roomCode) {
      const me = getMyInfo();
      update(ref(db, `rooms/${roomCode}/voice/peers/${me.id}`), { sharingTab: false }).catch(() => {});
    }
    renderUI();
  }

  async function toggleTabShare() {
    if (!joined || !audioCtx || !mixDest) return;
    if (tabStream) {
      await stopTabShare();
      return;
    }
    showError("");
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });
      const audioTracks = stream.getAudioTracks();
      // On coupe immédiatement la vidéo (inutile) pour n'envoyer que l'audio de Spotify !
      stream.getVideoTracks().forEach((vt) => vt.stop());

      if (audioTracks.length === 0) {
        showError("Pense à cocher « Partager également l'audio de l'onglet » dans la fenêtre du navigateur !");
        return;
      }

      tabStream = new MediaStream(audioTracks);
      const tabSrc = audioCtx.createMediaStreamSource(tabStream);
      tabGain = audioCtx.createGain();
      tabGain.gain.value = (tabVolume / 100) * 0.75;
      tabSrc.connect(tabGain);
      tabGain.connect(mixDest);

      audioTracks[0].addEventListener("ended", () => stopTabShare());

      const me = getMyInfo();
      update(ref(db, `rooms/${roomCode}/voice/peers/${me.id}`), { sharingTab: true }).catch(() => {});
      renderUI();
    } catch {
      // Annulé par l'utilisateur
    }
  }

  async function cleanupLocalAudio() {
    stopMeterLoop();
    await stopTabShare();
    if (micStream) {
      micStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      micStream = null;
    }
    micGain = null;
    micAnalyser = null;
    mixDest = null;
    myTalking = false;
  }

  async function leaveVoice() {
    const wasJoined = joined;
    joined = false;
    for (const pid of Array.from(peerConns.keys())) {
      closePeerConnection(pid);
    }
    await cleanupLocalAudio();
    if (wasJoined && roomCode) {
      const me = getMyInfo();
      const peerRef = ref(db, `rooms/${roomCode}/voice/peers/${me.id}`);
      try { await onDisconnect(peerRef).cancel(); } catch {}
      await remove(peerRef).catch(() => {});
    }
    renderUI();
  }

  // --- DÉTECTION DE PAROLE EN TEMPS RÉEL (HALO VERT) ---
  function computeRms(analyser, buf) {
    if (!analyser || !buf) return 0;
    analyser.getByteTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) {
      const n = (buf[i] - 128) / 128;
      sum += n * n;
    }
    return Math.sqrt(sum / buf.length);
  }

  function startMeterLoop() {
    stopMeterLoop();
    const myBuf = micAnalyser ? new Uint8Array(micAnalyser.frequencyBinCount) : null;
    meterInterval = setInterval(() => {
      if (!joined) return;
      const me = getMyInfo();
      const myRms = (!muted && !deafened && micAnalyser) ? computeRms(micAnalyser, myBuf) : 0;
      const nextMyTalk = myRms > 0.032;
      if (nextMyTalk !== myTalking) {
        myTalking = nextMyTalk;
        updateNavButtons();
        const myRow = elPeersList.querySelector(`[data-vpeer="${me.id}"]`);
        if (myRow) myRow.classList.toggle("talking", myTalking);
      }

      peerConns.forEach((entry, pid) => {
        if (!entry.analyser || !entry.fftBuf) return;
        const rms = computeRms(entry.analyser, entry.fftBuf);
        const isTalk = !deafened && rms > 0.025;
        if (isTalk !== entry.talking) {
          entry.talking = isTalk;
          const row = elPeersList.querySelector(`[data-vpeer="${pid}"]`);
          if (row) row.classList.toggle("talking", isTalk);
        }
      });
    }, 110);
  }

  function stopMeterLoop() {
    if (meterInterval) { clearInterval(meterInterval); meterInterval = null; }
  }

  // --- RENDU UI ---
  function updateNavButtons() {
    const count = Object.keys(remotePeersMeta || {}).length;
    navButtons.forEach((btn) => {
      btn.classList.toggle("connected", joined && !muted && !deafened);
      btn.classList.toggle("muted", joined && (muted || deafened));
      if (joined) {
        const dotCls = (muted || deafened) ? "muted" : (myTalking ? "talking" : "");
        const icon = deafened ? "🔕" : (muted ? "🔇" : "🎙️");
        btn.innerHTML = `<span class="voc-dot ${dotCls}"></span> ${icon} Vocal (${count})`;
      } else {
        btn.innerHTML = count > 0 ? `🎙️ Vocal (${count})` : `🎙️ Vocal`;
      }
    });
  }

  function renderPeersList() {
    const me = getMyInfo();
    const list = Object.values(remotePeersMeta || {}).sort((a, b) => (a.epoch || 0) - (b.epoch || 0));
    elCount.textContent = String(list.length);

    if (list.length === 0) {
      elPeersList.innerHTML = `<div style="text-align:center;color:#64748b;font-size:0.78rem;padding:12px 6px;">Personne en vocal — clique sur Rejoindre !</div>`;
      return;
    }

    const prox = isProximityActive();
    elPeersList.innerHTML = list.map((p) => {
      const isMe = p.id === me?.id;
      const conn = peerConns.get(p.id);
      const isTalk = isMe ? myTalking : Boolean(conn?.talking);
      const sp = peerSpatials.get(p.id);
      const distTxt = (prox && !isMe && sp)
        ? `📍 ${Math.round(Math.hypot((sp.x || 0) - mySpatial.x, (sp.y || 0) - mySpatial.y, (sp.z || 0) - mySpatial.z))}m`
        : "";
      const av = safeAvatar ? safeAvatar(p.avatar) : "";
      const avHtml = av
        ? `<img class="voc-av" style="--vc:${p.color || "#22c55e"};" src="${av}" alt="" />`
        : `<span class="voc-av" style="--vc:${p.color || "#22c55e"};">${esc((p.name || "?").slice(0, 2).toUpperCase())}</span>`;

      const statusBits = [];
      if (p.deafened) statusBits.push("🔕");
      else if (p.muted) statusBits.push("🔇");
      if (p.sharingTab) statusBits.push("🎵");
      if (prox && sp && sp.alive === false) statusBits.push("👻");
      if (distTxt) statusBits.push(distTxt);
      if (!isMe && joined) statusBits.push(conn?.connected ? "🟢" : "⏳");

      const volVal = peerVolumes.get(p.id) ?? 100;

      return `
        <div class="voc-peer ${isTalk ? "talking" : ""}" data-vpeer="${p.id}">
          <div class="voc-peer-top">
            <div class="voc-row" style="gap:7px;min-width:0;">
              ${avHtml}
              <strong style="font-size:0.82rem;color:${p.color || "#fff"};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:140px;">
                ${esc(p.name || "Joueur")}${isMe ? " (toi)" : ""}
              </strong>
            </div>
            <span style="font-size:0.74rem;color:#cbd5e1;font-weight:800;">${statusBits.join(" ")}</span>
          </div>
          ${!isMe && joined ? `
            <div class="voc-peer-vol">
              <span>🔊</span>
              <input type="range" min="0" max="200" value="${volVal}" data-pvol="${p.id}" />
              <span data-pvol-lbl="${p.id}" style="min-width:34px;text-align:right;">${volVal}%</span>
            </div>
          ` : ""}
        </div>
      `;
    }).join("");

    elPeersList.querySelectorAll("[data-pvol]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const pid = inp.dataset.pvol;
        const val = Number(inp.value) || 0;
        peerVolumes.set(pid, val);
        const lbl = elPeersList.querySelector(`[data-pvol-lbl="${pid}"]`);
        if (lbl) lbl.textContent = `${val}%`;
        const entry = peerConns.get(pid);
        if (entry) applyPeerAudioParams(pid, entry);
      });
    });
  }

  function renderUI() {
    const prox = isProximityActive();
    elModeBanner.classList.toggle("spatial", prox);
    if (prox) {
      elModeBanner.innerHTML = `<span>📡 Proximité 3D active (${esc(proxConfig.label)})</span><span>Portée ${proxConfig.maxDistance}m</span>`;
    } else if (proxConfig.enabled && !proximityAllowedByHost) {
      elModeBanner.innerHTML = `<span>🌐 Mode Global forcé par l'hôte</span><span>Proximité OFF</span>`;
    } else {
      elModeBanner.innerHTML = `<span>🌐 Vocal Global du salon</span><span>Tout le monde s'entend</span>`;
    }

    if (isHost() && roomCode) {
      elProxToggle.style.display = "";
      elProxToggle.textContent = proximityAllowedByHost ? "📡 3D : ON" : "🌐 3D : OFF";
    } else {
      elProxToggle.style.display = "none";
    }

    elJoinWrap.style.display = joined ? "none" : "block";
    elActiveWrap.style.display = joined ? "flex" : "none";

    elMuteBtn.textContent = muted ? "🔇 Micro MUTÉ" : "🎤 Micro ON";
    elMuteBtn.className = `voc-ctrl-btn ${muted ? "off" : "on"}`;
    elDeafBtn.textContent = deafened ? "🔕 Sourdine ON" : "🎧 Casque ON";
    elDeafBtn.className = `voc-ctrl-btn ${deafened ? "off" : "on"}`;

    elShareBox.style.display = (joined && supportsTabAudio) ? "flex" : "none";
    elShareBtn.textContent = tabStream ? "⏹️ Couper partage" : "🎵 Partager onglet";
    elShareLbl.textContent = tabStream ? "🎵 Audio d'onglet diffusé en direct !" : "🎵 Diffuser Spotify / Onglet PC";
    elShareVolRow.style.display = tabStream ? "flex" : "none";

    renderPeersList();
    updateNavButtons();
  }

  // --- ÉVÉNEMENTS ---
  drawer.querySelector("#voc-close").addEventListener("click", () => {
    drawerOpen = false;
    drawer.classList.add("closed");
  });

  elJoinBtn.addEventListener("click", joinVoice);
  elLeaveBtn.addEventListener("click", leaveVoice);

  elMuteBtn.addEventListener("click", () => {
    muted = !muted;
    if (!muted && deafened) deafened = false;
    if (micGain && audioCtx) setAudioParam(micGain.gain, muted ? 0 : 1, audioCtx);
    if (joined && roomCode) {
      const me = getMyInfo();
      update(ref(db, `rooms/${roomCode}/voice/peers/${me.id}`), { muted, deafened }).catch(() => {});
    }
    refreshAllSpatialAudio();
    renderUI();
  });

  elDeafBtn.addEventListener("click", () => {
    deafened = !deafened;
    if (deafened) muted = true;
    if (micGain && audioCtx) setAudioParam(micGain.gain, muted ? 0 : 1, audioCtx);
    if (joined && roomCode) {
      const me = getMyInfo();
      update(ref(db, `rooms/${roomCode}/voice/peers/${me.id}`), { muted, deafened }).catch(() => {});
    }
    refreshAllSpatialAudio();
    renderUI();
  });

  elProxToggle.addEventListener("click", () => {
    if (!isHost() || !roomCode) return;
    set(ref(db, `rooms/${roomCode}/voice/config/proximityAllowed`), !proximityAllowedByHost);
  });

  elShareBtn.addEventListener("click", toggleTabShare);
  elShareVol.addEventListener("input", () => {
    tabVolume = Number(elShareVol.value) || 0;
    elShareVolLbl.textContent = `${tabVolume}%`;
    if (tabGain && audioCtx) setAudioParam(tabGain.gain, (tabVolume / 100) * 0.75, audioCtx);
  });

  function closeDrawer() {
    drawerOpen = false;
    drawer.classList.add("closed");
  }

  function toggleDrawer() {
    drawerOpen = !drawerOpen;
    drawer.classList.toggle("closed", !drawerOpen);
    if (drawerOpen) renderUI();
  }

  // --- API EXPOSÉE AUX CARTOUCHES DE JEUX 3D (ctx.voice) ---
  let lastSpatialHudUpdate = 0;
  const gameApi = {
    enableProximity({ refDistance = 5, maxDistance = 30, label = "Jeu 3D" } = {}) {
      proxConfig = { enabled: true, refDistance, maxDistance, label };
      peerSpatials.clear();
      mySpatial.alive = true;
      refreshAllSpatialAudio();
      renderUI();
    },
    disableProximity() {
      proxConfig = { enabled: false, refDistance: 5, maxDistance: 30, label: "Global" };
      peerSpatials.clear();
      mySpatial = { x: 0, y: 0, z: 0, yaw: 0, alive: true };
      refreshAllSpatialAudio();
      renderUI();
    },
    updateListener(x, y, z, yaw = 0, alive = true) {
      mySpatial.x = Number(x) || 0;
      mySpatial.y = Number(y) || 0;
      mySpatial.z = Number(z) || 0;
      mySpatial.yaw = Number(yaw) || 0;
      const aliveChanged = mySpatial.alive !== Boolean(alive);
      mySpatial.alive = Boolean(alive);
      applyListenerToAudioCtx();
      if (aliveChanged) refreshAllSpatialAudio();
      const now = performance.now();
      if (drawerOpen && isProximityActive() && now - lastSpatialHudUpdate > 450) {
        lastSpatialHudUpdate = now;
        renderPeersList();
      }
    },
    updatePeerPosition(peerId, x, y, z, alive = true) {
      if (!peerId) return;
      peerSpatials.set(peerId, {
        x: Number(x) || 0,
        y: Number(y) || 0,
        z: Number(z) || 0,
        alive: Boolean(alive)
      });
      const entry = peerConns.get(peerId);
      if (entry) applyPeerAudioParams(peerId, entry);
    }
  };

  return {
    attachButton(parentEl, insertFirst = true) {
      if (!parentEl) return null;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-ghost voc-nav-btn";
      btn.textContent = "🎙️ Vocal";
      btn.addEventListener("click", toggleDrawer);
      if (insertFirst && parentEl.firstChild) parentEl.insertBefore(btn, parentEl.firstChild);
      else parentEl.appendChild(btn);
      navButtons.push(btn);
      updateNavButtons();
      return btn;
    },
    connectRoom(code) {
      this.disconnectRoom();
      roomCode = code;
      if (!code) return;
      peersUnsub = onValue(ref(db, `rooms/${code}/voice/peers`), (snap) => {
        remotePeersMeta = snap.val() || {};
        reconcilePeers();
      });
      configUnsub = onValue(ref(db, `rooms/${code}/voice/config/proximityAllowed`), (snap) => {
        const val = snap.val();
        proximityAllowedByHost = val === null ? true : Boolean(val);
        refreshAllSpatialAudio();
        renderUI();
      });
    },
    disconnectRoom() {
      if (peersUnsub) { peersUnsub(); peersUnsub = null; }
      if (configUnsub) { configUnsub(); configUnsub = null; }
      leaveVoice();
      roomCode = null;
      remotePeersMeta = {};
      gameApi.disableProximity();
      closeDrawer();
      updateNavButtons();
    },
    closeDrawer,
    toggleDrawer,
    refreshPermissions: renderUI,
    getGameApi: () => gameApi
  };
}
