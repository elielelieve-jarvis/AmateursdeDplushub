import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

// --- PARAMÈTRES GÉNÉRAUX ---
const ARENA_HALF = 50;
const PLAYER_RADIUS = 0.55;
const PLAYER_HEIGHT = 1.8;
const EYE_HEIGHT = 1.54;
const STEP_HEIGHT = 0.65;
const GRAVITY = 22;
const ARROW_GRAVITY = 18;
const MAX_SPRAYS_PER_PLAYER = 5;

const SPAWN_POINTS = [
  { x: -34, y: 0.2, z: -34, yaw: -2.35 },
  { x: 34, y: 0.2, z: -34, yaw: 2.35 },
  { x: 34, y: 0.2, z: 34, yaw: 0.78 },
  { x: -34, y: 0.2, z: 34, yaw: -0.78 },
  { x: 0, y: 0.2, z: -40, yaw: Math.PI },
  { x: 0, y: 0.2, z: 40, yaw: 0 },
  { x: -40, y: 0.2, z: 0, yaw: -Math.PI / 2 },
  { x: 40, y: 0.2, z: 0, yaw: Math.PI / 2 },
  { x: -20, y: 0.2, z: -18, yaw: -2.3 },
  { x: 20, y: 0.2, z: 18, yaw: 0.8 }
];

// --- TEXTURES PROCÉDURALES (FORÊT / SANDBOX LISIBLE) ---
function createGrassTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#5c9e49";
  g.fillRect(0, 0, 256, 256);
  // Damier très doux pour sentir sa vitesse de déplacement
  g.fillStyle = "rgba(255,255,255,0.045)";
  g.fillRect(0, 0, 128, 128);
  g.fillRect(128, 128, 128, 128);
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    g.fillStyle = i % 2 === 0 ? "rgba(42,84,32,0.22)" : "rgba(155,214,112,0.18)";
    g.fillRect(x, y, 3, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodTexture() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#b07d4f";
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = "#7a5230";
  g.lineWidth = 3;
  for (let y = 0; y <= 128; y += 32) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke();
  }
  g.strokeRect(4, 4, 120, 120);
  g.beginPath(); g.moveTo(4, 4); g.lineTo(124, 124); g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStoneTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#949aa1";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#6c737b";
  g.lineWidth = 3;
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
    const off = (row % 2) * 32;
    for (let x = off; x < 256; x += 64) {
      g.fillStyle = ((row + x) % 3 === 0) ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.05)";
      g.fillRect(x + 2, y + 2, 60, 28);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTargetTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  const rings = [
    [126, "#f8fafc"], [100, "#ef4444"], [74, "#f8fafc"], [48, "#ef4444"], [22, "#facc15"]
  ];
  rings.forEach(([r, col]) => {
    g.fillStyle = col;
    g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.fill();
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAvatarFaceTexture(avatarUrl, name, color) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = color || "#fb5607";
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#ffffff";
  g.font = "900 58px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText((name || "?").slice(0, 2).toUpperCase(), 64, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  if (avatarUrl && avatarUrl.startsWith("data:image/png;base64,")) {
    const img = new Image();
    img.onload = () => {
      g.clearRect(0, 0, 128, 128);
      g.drawImage(img, 0, 0, 128, 128);
      tex.needsUpdate = true;
    };
    img.src = avatarUrl;
  }
  return tex;
}

function createSprayTexture(avatarUrl, name, color) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");

  const drawFrame = (img) => {
    g.clearRect(0, 0, 256, 256);

    // Éclaboussure bombe de peinture derrière le tag
    g.save();
    g.fillStyle = color || "#fb5607";
    g.globalAlpha = 0.88;
    g.beginPath();
    g.roundRect(22, 16, 212, 196, 24);
    g.fill();
    // Coulures de peinture
    const drips = [[46, 206, 9, 34], [92, 208, 7, 22], [184, 206, 10, 40], [212, 204, 6, 26]];
    drips.forEach(([x, y, w, h]) => {
      g.beginPath(); g.roundRect(x, y, w, h, 4); g.fill();
    });
    g.restore();

    // Image de la mascotte / dessin
    g.save();
    g.beginPath();
    g.roundRect(34, 26, 188, 152, 16);
    g.clip();
    if (img) {
      g.drawImage(img, 34, 26, 188, 152);
    } else {
      g.fillStyle = "#111827";
      g.fillRect(34, 26, 188, 152);
      g.fillStyle = "#ffffff";
      g.font = "900 72px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText((name || "?").slice(0, 2).toUpperCase(), 128, 104);
    }
    g.restore();

    // Pseudo façon graffiti
    g.font = "900 24px 'Segoe UI', sans-serif";
    g.textAlign = "center";
    g.lineWidth = 6;
    g.strokeStyle = "#090b14";
    const label = (name || "D+").slice(0, 14).toUpperCase();
    g.strokeText(label, 128, 202);
    g.fillStyle = "#ffffff";
    g.fillText(label, 128, 202);
  };

  drawFrame(null);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  if (avatarUrl && avatarUrl.startsWith("data:image/png;base64,")) {
    const img = new Image();
    img.onload = () => {
      drawFrame(img);
      tex.needsUpdate = true;
    };
    img.src = avatarUrl;
  }
  return tex;
}

function createNameTagSprite(name, color) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 72;
  const g = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const update = (hp) => {
    g.clearRect(0, 0, 256, 72);
    g.fillStyle = "rgba(15, 23, 42, 0.78)";
    g.beginPath(); g.roundRect(14, 4, 228, 60, 14); g.fill();
    g.strokeStyle = color || "#ffffff";
    g.lineWidth = 3;
    g.stroke();

    g.fillStyle = "#ffffff";
    g.font = "800 22px sans-serif";
    g.textAlign = "center";
    g.fillText((name || "Joueur").slice(0, 14), 128, 31);

    // Barre de vie
    const ratio = Math.max(0, Math.min(1, hp / 100));
    g.fillStyle = "rgba(255,255,255,0.2)";
    g.fillRect(34, 42, 188, 12);
    g.fillStyle = ratio > 0.5 ? "#22c55e" : (ratio > 0.25 ? "#f59e0b" : "#ef4444");
    g.fillRect(34, 42, 188 * ratio, 12);
    tex.needsUpdate = true;
  };
  update(100);

  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.1, 0.6, 1);
  sprite.userData.updateHp = update;
  return sprite;
}

// --- BRUITAGES PROCÉDURAUX (WEB AUDIO API, ZÉRO FICHIER EXTERNE) ---
function createAudioFX() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };

  return {
    bowShoot(power) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(170 + power * 120, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.16);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.18);
    },
    hitMarker(headshot) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = headshot ? "sine" : "square";
      osc.frequency.setValueAtTime(headshot ? 1150 : 680, now);
      osc.frequency.exponentialRampToValueAtTime(headshot ? 1650 : 380, now + 0.09);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.12);
    },
    hurt() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.25);
    },
    spray() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const bufferSize = Math.floor(a.sampleRate * 0.28);
      const buffer = a.createBuffer(1, bufferSize, a.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.4;
      const noise = a.createBufferSource();
      noise.buffer = buffer;
      const filter = a.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(3400, now);
      const gain = a.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      noise.connect(filter); filter.connect(gain); gain.connect(a.destination);
      noise.start(now); noise.stop(now + 0.29);
    },
    thud() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.08);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.1);
    }
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  let hostMode = "dm"; // "dm" (Échauffement / Match à mort) ou "br" (Battle Royale)
  let hostStormDuration = 75;
  let latestState = null;
  let currentMatchId = null;

  // Engine 3D actif
  let engine = null;

  container.innerHTML = `
    <style>
      #br-root { display: flex; flex-direction: column; gap: 14px; }
      .br-card { display: flex; flex-direction: column; gap: 14px; }
      .br-mode-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
      .br-mode-btn {
        padding: 14px; border-radius: 12px; text-align: left;
        background: rgba(12, 16, 30, 0.9); border: 1.5px solid rgba(255,255,255,0.16);
        color: #f8fafc; transition: 0.15s;
      }
      .br-mode-btn.active {
        border-color: #fb5607; background: rgba(251, 86, 7, 0.18);
        box-shadow: 0 0 16px rgba(251, 86, 7, 0.28);
      }
      .br-mode-btn strong { display: block; font-size: 1rem; margin-bottom: 4px; }
      .br-mode-btn small { color: #94a3b8; font-size: 0.8rem; }

      .br-controls-help {
        display: flex; flex-wrap: wrap; gap: 8px; font-size: 0.8rem; color: #cbd5e1;
      }
      .br-key {
        padding: 4px 9px; border-radius: 7px;
        background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.18);
      }
      .br-key strong { color: #ffb703; }

      /* Viewport FPS 3D */
      .fps-wrap {
        position: relative;
        width: 100%;
        height: 68vh;
        min-height: 460px;
        border-radius: 16px;
        overflow: hidden;
        background: #87ceeb;
        border: 2px solid rgba(255,255,255,0.2);
        user-select: none;
      }
      .fps-wrap:fullscreen { height: 100vh; border-radius: 0; border: none; }
      .fps-canvas-host { width: 100%; height: 100%; }
      .fps-canvas-host canvas { display: block; width: 100%; height: 100%; }

      /* HUD en surimpression */
      .hud-layer {
        position: absolute; inset: 0; pointer-events: none;
        font-family: 'Segoe UI', system-ui, sans-serif;
      }

      /* Viseur dynamique */
      .crosshair {
        position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
        width: 36px; height: 36px;
      }
      .ch-dot {
        position: absolute; top: 50%; left: 50%; width: 4px; height: 4px;
        background: #ffffff; border-radius: 50%; transform: translate(-50%, -50%);
        box-shadow: 0 0 3px #000;
      }
      .ch-line {
        position: absolute; background: #ffffff; box-shadow: 0 0 3px rgba(0,0,0,0.85);
        transition: transform 0.05s;
      }
      .ch-top { width: 2px; height: 8px; left: 50%; top: 0; transform: translateX(-50%); }
      .ch-bot { width: 2px; height: 8px; left: 50%; bottom: 0; transform: translateX(-50%); }
      .ch-left { height: 2px; width: 8px; top: 50%; left: 0; transform: translateY(-50%); }
      .ch-right { height: 2px; width: 8px; top: 50%; right: 0; transform: translateY(-50%); }

      .hitmarker {
        position: absolute; top: 50%; left: 50%; width: 28px; height: 28px;
        transform: translate(-50%, -50%) scale(0.8);
        opacity: 0; transition: opacity 0.14s, transform 0.14s;
      }
      .hitmarker.show { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
      .hitmarker::before, .hitmarker::after {
        content: ""; position: absolute; top: 50%; left: 50%;
        width: 24px; height: 3px; background: #ffffff; box-shadow: 0 0 4px #000;
      }
      .hitmarker.headshot::before, .hitmarker.headshot::after { background: #ef4444; }
      .hitmarker::before { transform: translate(-50%, -50%) rotate(45deg); }
      .hitmarker::after { transform: translate(-50%, -50%) rotate(-45deg); }

      /* Barre de tension de l'arc */
      .charge-wrap {
        position: absolute; top: calc(50% + 28px); left: 50%; transform: translateX(-50%);
        width: 74px; height: 7px; border-radius: 99px;
        background: rgba(0,0,0,0.55); border: 1px solid rgba(255,255,255,0.4);
        opacity: 0; overflow: hidden; transition: opacity 0.08s;
      }
      .charge-wrap.show { opacity: 1; }
      .charge-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #facc15, #ef4444); }

      /* Haut gauche : infos mode + tempête */
      .hud-top-left {
        position: absolute; top: 12px; left: 12px;
        display: flex; flex-direction: column; gap: 6px;
      }
      .hud-pill {
        background: rgba(15, 23, 42, 0.78); color: #ffffff;
        padding: 6px 12px; border-radius: 9px; font-size: 0.85rem; font-weight: 700;
        border: 1px solid rgba(255,255,255,0.18); backdrop-filter: blur(4px);
      }

      /* Haut droite : killfeed + bouton plein écran */
      .hud-top-right {
        position: absolute; top: 12px; right: 12px;
        display: flex; flex-direction: column; align-items: flex-end; gap: 6px;
      }
      .killfeed-item {
        background: rgba(15, 23, 42, 0.78); color: #f8fafc;
        padding: 4px 10px; border-radius: 7px; font-size: 0.78rem; font-weight: 700;
        border-left: 3px solid #f59e0b;
      }

      /* Bas gauche : Vie & statut */
      .hud-bottom-left {
        position: absolute; bottom: 14px; left: 14px;
        background: rgba(15, 23, 42, 0.82); padding: 10px 14px; border-radius: 12px;
        border: 1px solid rgba(255,255,255,0.2); min-width: 195px;
      }
      .hp-label { display: flex; justify-content: space-between; font-size: 0.82rem; font-weight: 800; margin-bottom: 5px; }
      .hp-bar { width: 100%; height: 11px; background: rgba(255,255,255,0.16); border-radius: 99px; overflow: hidden; }
      .hp-fill { height: 100%; width: 100%; background: #22c55e; transition: width 0.12s; }

      /* Bas droite : Rappel tag & actions */
      .hud-bottom-right {
        position: absolute; bottom: 14px; right: 14px;
        display: flex; flex-direction: column; align-items: flex-end; gap: 6px;
      }

      /* Toast central (Headshot, Tag posé, Hors zone) */
      .hud-toast {
        position: absolute; top: 24%; left: 50%; transform: translateX(-50%);
        background: rgba(15, 23, 42, 0.85); color: #facc15;
        padding: 7px 16px; border-radius: 99px; font-weight: 900; font-size: 0.95rem;
        border: 1px solid rgba(250, 204, 21, 0.5);
        opacity: 0; transition: opacity 0.18s;
      }
      .hud-toast.show { opacity: 1; }

      /* Vignette dégâts / tempête */
      .hurt-vignette {
        position: absolute; inset: 0; pointer-events: none;
        box-shadow: inset 0 0 90px rgba(239, 68, 68, 0.85);
        opacity: 0; transition: opacity 0.15s;
      }
      .hurt-vignette.show { opacity: 1; }

      /* Overlay pause / verrouillage souris */
      .fps-overlay {
        position: absolute; inset: 0;
        background: rgba(10, 14, 24, 0.72); backdrop-filter: blur(5px);
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 14px; padding: 20px; text-align: center; z-index: 5;
      }
      .fps-overlay.hidden { display: none; }
      .fps-overlay-box {
        background: rgba(15, 23, 42, 0.95); border: 1.5px solid rgba(255,255,255,0.22);
        border-radius: 16px; padding: 22px 26px; max-width: 440px; width: 100%;
        display: flex; flex-direction: column; gap: 12px;
      }

      .fps-toolbar {
        display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;
      }
    </style>
    <div id="br-root"></div>
  `;

  const root = container.querySelector("#br-root");

  function destroyEngine() {
    if (engine) {
      engine.destroy();
      engine = null;
    }
  }

  // --- LANCEMENT D'UNE PARTIE PAR L'HÔTE ---
  async function startMatch() {
    if (!ctx.isHost()) return;
    const currentPlayers = Object.values(ctx.getPlayers());
    if (hostMode === "br" && currentPlayers.length < 2) {
      alert("Le mode Battle Royale demande au moins 2 joueurs. Utilise le mode Échauffement / Match à mort pour tester en solo !");
      return;
    }

    const roster = {};
    const playersState = {};
    currentPlayers.forEach((p, idx) => {
      const sp = SPAWN_POINTS[idx % SPAWN_POINTS.length];
      roster[p.id] = {
        id: p.id,
        name: p.name,
        color: p.color,
        avatar: p.avatar || ""
      };
      playersState[p.id] = {
        x: sp.x, y: sp.y, z: sp.z,
        yaw: sp.yaw, pitch: 0,
        hp: 100, alive: true, drawing: 0,
        ts: Date.now()
      };
    });

    await ctx.setData("", {
      matchId: Date.now(),
      phase: "playing",
      mode: hostMode,
      startTime: Date.now(),
      storm: {
        startRadius: 56,
        endRadius: 4,
        delaySec: 12,
        durationSec: hostStormDuration
      },
      roster,
      playersState,
      shots: null,
      hits: null,
      sprays: null,
      killfeed: null,
      winnerId: null
    });
  }

  // --- CONSTRUCTION DE L'ARÈNE 3D (FORÊT / SANDBOX) ---
  function buildArena(scene) {
    const colliders = [];
    const taggableMeshes = [];
    const targetZones = [];

    const grassMat = new THREE.MeshLambertMaterial({ map: createGrassTexture() });
    const woodMat = new THREE.MeshLambertMaterial({ map: createWoodTexture() });
    const stoneMat = new THREE.MeshLambertMaterial({ map: createStoneTexture() });
    const darkWoodMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
    const rockMat = new THREE.MeshLambertMaterial({ color: 0x7a8086 });
    const leafMat1 = new THREE.MeshLambertMaterial({ color: 0x2d6a36 });
    const leafMat2 = new THREE.MeshLambertMaterial({ color: 0x3b8445 });
    const targetMat = new THREE.MeshLambertMaterial({ map: createTargetTexture() });

    // Sol de la clairière
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 2), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    taggableMeshes.push(ground);

    // Helper pour poser un bloc solide + taggable
    function addBox(x, y, z, w, h, d, mat, taggable = true) {
      const geo = new THREE.BoxGeometry(w, h, d);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y + h / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      colliders.push({
        minX: x - w / 2, maxX: x + w / 2,
        minY: y, maxY: y + h,
        minZ: z - d / 2, maxZ: z + d / 2
      });
      if (taggable) taggableMeshes.push(mesh);
      return mesh;
    }

    // Murs d'enceinte en pierre (grands murs idéaux à taguer)
    const wallH = 6.5;
    addBox(0, 0, -ARENA_HALF, ARENA_HALF * 2 + 2, wallH, 2, stoneMat);
    addBox(0, 0, ARENA_HALF, ARENA_HALF * 2 + 2, wallH, 2, stoneMat);
    addBox(-ARENA_HALF, 0, 0, 2, wallH, ARENA_HALF * 2, stoneMat);
    addBox(ARENA_HALF, 0, 0, 2, wallH, ARENA_HALF * 2, stoneMat);

    // Tour centrale en bois / pierre (le point haut D+)
    addBox(0, 0, 0, 9, 3.2, 9, stoneMat);
    // Parapets de couverture en haut de la tour
    addBox(-4.1, 3.2, -3.2, 0.8, 1.2, 2.6, woodMat);
    addBox(4.1, 3.2, 3.2, 0.8, 1.2, 2.6, woodMat);
    addBox(-3.2, 3.2, 4.1, 2.6, 1.2, 0.8, woodMat);
    addBox(3.2, 3.2, -4.1, 2.6, 1.2, 0.8, woodMat);

    // 2 escaliers/rampes praticables pour monter sur la tour (Nord et Sud)
    for (let i = 0; i < 6; i++) {
      const stepH = (i + 1) * (3.2 / 6);
      addBox(0, 0, -5.2 - (5 - i) * 1.15, 3.2, stepH, 1.2, woodMat);
      addBox(0, 0, 5.2 + (5 - i) * 1.15, 3.2, stepH, 1.2, woodMat);
    }

    // 4 avant-postes / couvertures dans les quadrants
    const quadSpots = [
      [-22, -22], [22, -22], [22, 22], [-22, 22]
    ];
    quadSpots.forEach(([qx, qz]) => {
      // Mur en L en pierre + caisses en bois
      addBox(qx, 0, qz - 3.5, 8, 3.2, 1.2, stoneMat);
      addBox(qx + (qx < 0 ? -3.4 : 3.4), 0, qz, 1.2, 3.2, 7, stoneMat);
      addBox(qx + (qx < 0 ? 2.2 : -2.2), 0, qz + 1.8, 2.2, 1.6, 2.2, woodMat);
      addBox(qx + (qx < 0 ? 2.2 : -2.2), 1.6, qz + 1.8, 1.4, 1.4, 1.4, woodMat);
    });

    // Blocs sandbox intermédiaires (murs de couvert + caisses empilées)
    addBox(-24, 0, 0, 1.4, 3.4, 9, stoneMat);
    addBox(24, 0, 0, 1.4, 3.4, 9, stoneMat);
    addBox(0, 0, -25, 9, 3.4, 1.4, stoneMat);
    addBox(0, 0, 25, 9, 3.4, 1.4, stoneMat);

    addBox(-13, 0, -11, 2.4, 1.8, 2.4, woodMat);
    addBox(13, 0, 11, 2.4, 1.8, 2.4, woodMat);
    addBox(-13, 0, 11, 2.8, 2.2, 1.6, rockMat);
    addBox(13, 0, -11, 2.8, 2.2, 1.6, rockMat);

    // 4 cibles d'archerie pour s'entraîner (réagissent aux flèches)
    const targets = [
      { x: -16, z: -30, rotY: 0 },
      { x: 16, z: 30, rotY: Math.PI },
      { x: -30, z: 16, rotY: Math.PI / 2 },
      { x: 30, z: -16, rotY: -Math.PI / 2 }
    ];
    targets.forEach((t) => {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.2, 0.25), darkWoodMat);
      stand.position.set(t.x, 1.1, t.z);
      stand.castShadow = true;
      scene.add(stand);

      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.22, 20), targetMat);
      disc.rotation.x = Math.PI / 2;
      disc.rotation.z = t.rotY;
      disc.position.set(t.x, 2.05, t.z);
      disc.castShadow = true;
      scene.add(disc);
      taggableMeshes.push(disc);

      targetZones.push({ x: t.x, y: 2.05, z: t.z, r: 1.12, mesh: disc });
    });

    // Sapins low-poly déterministes (identiques sur tous les écrans)
    function addPineTree(x, z, scale = 1) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.45 * scale, 3 * scale, 7), darkWoodMat);
      trunk.position.set(x, 1.5 * scale, z);
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      scene.add(trunk);
      taggableMeshes.push(trunk);

      const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.3 * scale, 3.6 * scale, 7), leafMat1);
      c1.position.set(x, 3.8 * scale, z);
      c1.castShadow = true;
      scene.add(c1);

      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.7 * scale, 3.0 * scale, 7), leafMat2);
      c2.position.set(x, 5.7 * scale, z);
      c2.castShadow = true;
      scene.add(c2);

      const c3 = new THREE.Mesh(new THREE.ConeGeometry(1.05 * scale, 2.2 * scale, 7), leafMat1);
      c3.position.set(x, 7.2 * scale, z);
      c3.castShadow = true;
      scene.add(c3);

      colliders.push({
        minX: x - 0.55 * scale, maxX: x + 0.55 * scale,
        minY: 0, maxY: 4 * scale,
        minZ: z - 0.55 * scale, maxZ: z + 0.55 * scale
      });
    }

    const treeSpots = [
      [-42, -42, 1.2], [-38, -14, 1.0], [-43, 12, 1.15], [-39, 41, 1.1],
      [42, -42, 1.15], [39, -12, 1.05], [43, 15, 1.2], [40, 42, 1.1],
      [-15, -42, 1.1], [15, -42, 1.0], [-14, 42, 1.15], [16, 42, 1.05],
      [-32, -5, 0.95], [32, 6, 0.95], [-6, -34, 0.9], [7, 34, 0.9],
      [-28, -32, 1.0], [28, 32, 1.0], [-28, 30, 0.95], [29, -30, 1.0],
      [-15, 18, 0.85], [15, -18, 0.85]
    ];
    treeSpots.forEach(([x, z, s]) => addPineTree(x, z, s));

    // Quelques rochers décoratifs hors de la zone centrale
    const rocks = [
      [-34, -22, 1.6], [34, 22, 1.7], [-22, 34, 1.5], [22, -34, 1.6],
      [-10, -18, 1.2], [10, 18, 1.2]
    ];
    rocks.forEach(([x, z, s]) => {
      addBox(x, 0, z, s * 1.4, s * 0.9, s * 1.2, rockMat);
    });

    return { colliders, taggableMeshes, targetZones };
  }

  // --- CONSTRUCTION D'UN JOUEUR 3D DISTANT (AVEC SA TÊTE BRAINROT) ---
  function createRemotePlayerMesh(info) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshLambertMaterial({ color: info.color || "#fb5607" });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d });

    // Jambes
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.24), pantsMat);
    legL.position.set(-0.16, 0.34, 0);
    legL.castShadow = true;
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.24), pantsMat);
    legR.position.set(0.16, 0.34, 0);
    legR.castShadow = true;
    group.add(legL, legR);

    // Torse
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.68, 0.34), bodyMat);
    torso.position.set(0, 1.02, 0);
    torso.castShadow = true;
    group.add(torso);

    // Tête cube avec l'avatar Brainrot sur la face avant (-Z)
    const faceTex = createAvatarFaceTexture(info.avatar, info.name, info.color);
    const sideMat = new THREE.MeshLambertMaterial({ color: info.color || "#334155" });
    const faceMat = new THREE.MeshBasicMaterial({ map: faceTex });
    const headMats = [sideMat, sideMat, sideMat, sideMat, sideMat, faceMat];
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.54), headMats);
    head.position.set(0, 1.62, 0);
    head.castShadow = true;
    group.add(head);

    // Petit arc dans la main du joueur
    const bowWood = new THREE.MeshLambertMaterial({ color: 0x7c4a21 });
    const bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 6, 12, Math.PI), bowWood);
    bowArc.position.set(0.38, 1.12, -0.35);
    bowArc.rotation.y = Math.PI / 2;
    bowArc.rotation.z = -Math.PI / 2;
    group.add(bowArc);

    // Étiquette pseudo + barre de vie flottante
    const tag = createNameTagSprite(info.name, info.color);
    tag.position.set(0, 2.25, 0);
    group.add(tag);

    group.userData = { legL, legR, tag, targetPos: new THREE.Vector3(), targetYaw: 0, walkPhase: 0 };
    return group;
  }

  // --- MODÈLE D'ARC À LA PREMIÈRE PERSONNE ---
  function createFirstPersonBow() {
    const bowGroup = new THREE.Group();
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b });
    const gripMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const stringMat = new THREE.LineBasicMaterial({ color: 0xf8fafc });

    // Branche courbée de l'arc
    const limb = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 8, 18, Math.PI), woodMat);
    limb.rotation.y = Math.PI / 2;
    limb.rotation.z = -Math.PI / 2;
    bowGroup.add(limb);

    // Poignée
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 8), gripMat);
    grip.position.set(0, 0, -0.36);
    bowGroup.add(grip);

    // Corde dynamique (3 points : haut, encoche, bas)
    const stringGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.36, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.36, 0)
    ]);
    const bowString = new THREE.Line(stringGeo, stringMat);
    bowGroup.add(bowString);

    // Flèche encochée
    const nockedArrow = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.72, 6),
      new THREE.MeshLambertMaterial({ color: 0xd9a066 })
    );
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = -0.36;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.022, 0.09, 6),
      new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
    );
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = -0.74;
    nockedArrow.add(shaft, tip);
    bowGroup.add(nockedArrow);

    bowGroup.position.set(0.34, -0.25, -0.52);
    bowGroup.rotation.set(0.04, 0.08, -0.06);

    bowGroup.userData = {
      setDraw(charge) {
        const pull = charge * 0.28;
        const posAttr = stringGeo.attributes.position;
        posAttr.setXYZ(1, 0, 0, pull);
        posAttr.needsUpdate = true;
        nockedArrow.position.z = pull;
        bowGroup.position.set(0.34 - charge * 0.12, -0.25 + charge * 0.05, -0.52 + charge * 0.06);
      }
    };
    return bowGroup;
  }

  // --- CRÉATION D'UNE FLÈCHE EN VOL (+Z = POINTE) ---
  function createArrowMesh(color) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 1.0, 6),
      new THREE.MeshLambertMaterial({ color: 0xd49b63 })
    );
    shaft.rotation.x = Math.PI / 2;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.05, 0.18, 6),
      new THREE.MeshLambertMaterial({ color: 0x334155 })
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.56;
    const fletch = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.03, 0.22),
      new THREE.MeshBasicMaterial({ color: color || "#ef4444" })
    );
    fletch.position.z = -0.42;
    g.add(shaft, tip, fletch);
    return g;
  }

  // --- MOTEUR DE JEU FPS TEMPS RÉEL ---
  function startFpsEngine(initialState) {
    destroyEngine();
    const fx = createAudioFX();

    const mode = initialState.mode || "dm";
    const roster = initialState.roster || {};
    const amInRoster = Boolean(roster[ctx.myId]);
    const myInitial = initialState.playersState?.[ctx.myId] || SPAWN_POINTS[0];

    root.innerHTML = `
      <div class="fps-toolbar">
        <div class="br-controls-help">
          <span class="br-key"><strong>ZQSD</strong> Bouger</span>
          <span class="br-key"><strong>Espace</strong> Sauter</span>
          <span class="br-key"><strong>Clic Gauche</strong> Bander / Tirer</span>
          <span class="br-key"><strong>Clic Droit</strong> Annuler tir</span>
          <span class="br-key"><strong>T</strong> Taguer un mur</span>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" id="fps-fullscreen" class="btn-ghost btn-mini">⛶ Plein écran</button>
          ${ctx.isHost() ? `<button type="button" id="fps-restart" class="btn-ghost btn-mini">🔄 Nouvelle partie</button>` : ""}
        </div>
      </div>

      <div id="fps-wrap" class="fps-wrap">
        <div id="fps-canvas-host" class="fps-canvas-host"></div>

        <div class="hud-layer">
          <div id="hurt-vignette" class="hurt-vignette"></div>

          <div class="hud-top-left">
            <div class="hud-pill" id="hud-mode-info">🏹 ${mode === "br" ? "BATTLE ROYALE" : "MATCH À MORT"}</div>
            <div class="hud-pill" id="hud-storm-info" style="${mode === "br" ? "" : "display:none;"}">🌪️ Zone : 56m</div>
          </div>

          <div class="hud-top-right" id="hud-killfeed"></div>

          <div class="crosshair" id="hud-crosshair">
            <div class="ch-dot"></div>
            <div class="ch-line ch-top" id="ch-top"></div>
            <div class="ch-line ch-bot" id="ch-bot"></div>
            <div class="ch-line ch-left" id="ch-left"></div>
            <div class="ch-line ch-right" id="ch-right"></div>
          </div>
          <div class="hitmarker" id="hud-hitmarker"></div>
          <div class="charge-wrap" id="hud-charge-wrap"><div class="charge-fill" id="hud-charge-fill"></div></div>

          <div class="hud-toast" id="hud-toast"></div>

          <div class="hud-bottom-left">
            <div class="hp-label">
              <span id="hud-status-label">❤️ SANTÉ</span>
              <span id="hud-hp-text">100 / 100</span>
            </div>
            <div class="hp-bar"><div class="hp-fill" id="hud-hp-fill"></div></div>
          </div>

          <div class="hud-bottom-right">
            <div class="hud-pill" id="hud-kills-pill">🎯 Kills : 0</div>
            <div class="hud-pill" id="hud-spray-pill">🎨 [T] Taguer prêt</div>
          </div>
        </div>

        <div id="fps-overlay" class="fps-overlay">
          <div class="fps-overlay-box">
            <h2 id="ov-title" style="color:#ffb703;">🏹 Prêt au combat ?</h2>
            <p id="ov-sub" style="color:#cbd5e1; font-size:0.9rem;">
              Clique ci-dessous pour verrouiller la souris.<br/>
              Vise un mur et appuie sur <strong>T</strong> pour poser ton tag Brainrot !
            </p>
            <label style="display:flex; align-items:center; justify-content:space-between; gap:10px; color:#f8fafc; font-size:0.84rem;">
              Sensibilité souris :
              <input id="fps-sens" type="range" min="0.5" max="3.0" step="0.1" value="${localStorage.getItem("dplus_fps_sens") || "1.3"}" style="width:160px; padding:0;" />
            </label>
            <button type="button" id="fps-play-btn" class="btn-primary">CLIQUE POUR JOUER</button>
          </div>
        </div>
      </div>
    `;

    const wrap = root.querySelector("#fps-wrap");
    const hostEl = root.querySelector("#fps-canvas-host");
    const overlay = root.querySelector("#fps-overlay");
    const ovTitle = root.querySelector("#ov-title");
    const ovSub = root.querySelector("#ov-sub");
    const playBtn = root.querySelector("#fps-play-btn");
    const sensSlider = root.querySelector("#fps-sens");

    const hudModeInfo = root.querySelector("#hud-mode-info");
    const hudStormInfo = root.querySelector("#hud-storm-info");
    const hudKillfeed = root.querySelector("#hud-killfeed");
    const hudHitmarker = root.querySelector("#hud-hitmarker");
    const hudChargeWrap = root.querySelector("#hud-charge-wrap");
    const hudChargeFill = root.querySelector("#hud-charge-fill");
    const hudToast = root.querySelector("#hud-toast");
    const hurtVignette = root.querySelector("#hurt-vignette");
    const hudHpFill = root.querySelector("#hud-hp-fill");
    const hudHpText = root.querySelector("#hud-hp-text");
    const hudStatusLabel = root.querySelector("#hud-status-label");
    const hudKillsPill = root.querySelector("#hud-kills-pill");
    const hudSprayPill = root.querySelector("#hud-spray-pill");

    const chTop = root.querySelector("#ch-top");
    const chBot = root.querySelector("#ch-bot");
    const chLeft = root.querySelector("#ch-left");
    const chRight = root.querySelector("#ch-right");

    // --- SCÈNE THREE.JS ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x9bd3ef, 45, 130);

    const camera = new THREE.PerspectiveCamera(75, hostEl.clientWidth / hostEl.clientHeight, 0.1, 220);
    camera.rotation.order = "YXZ";
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    hostEl.appendChild(renderer.domElement);

    // Lumières plein jour
    const hemi = new THREE.HemisphereLight(0xdff4ff, 0x4c7c3e, 0.85);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff5dc, 1.05);
    sun.position.set(38, 64, 26);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 160;
    sun.shadow.camera.left = -60;
    sun.shadow.camera.right = 60;
    sun.shadow.camera.top = 60;
    sun.shadow.camera.bottom = -60;
    scene.add(sun);

    const { colliders, taggableMeshes, targetZones } = buildArena(scene);
    const fpBow = createFirstPersonBow();
    camera.add(fpBow);

    // Cylindre de tempête (Battle Royale uniquement)
    let stormWall = null;
    let stormRing = null;
    if (mode === "br") {
      stormWall = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, 42, 48, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xef4444, transparent: true, opacity: 0.22,
          side: THREE.DoubleSide, depthWrite: false
        })
      );
      stormWall.position.y = 21;
      scene.add(stormWall);

      stormRing = new THREE.Mesh(
        new THREE.RingGeometry(0.985, 1.0, 64),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
      );
      stormRing.rotation.x = -Math.PI / 2;
      stormRing.position.y = 0.06;
      scene.add(stormRing);
    }

    // --- ÉTAT DU JOUEUR LOCAL ---
    const pos = new THREE.Vector3(myInitial.x || 0, myInitial.y || 0.2, myInitial.z || 34);
    let vy = 0;
    let yaw = myInitial.yaw || 0;
    let pitch = 0;
    let onGround = false;
    let myHp = amInRoster ? 100 : 0;
    let myAlive = amInRoster;
    let respawnAt = 0;
    let sensitivity = parseFloat(sensSlider.value) || 1.3;
    let isLocked = false;
    let matchEnded = false;

    let isCharging = false;
    let chargeStart = 0;
    let currentCharge = 0;
    let lastShotTime = 0;
    let lastSprayTime = 0;
    let spraySlot = 0;
    let stormTickAccum = 0;
    let lastNetSync = 0;

    const keys = {};
    const remoteMeshes = new Map(); // pid -> Group
    const activeArrows = [];
    const seenShots = new Set();
    const seenHits = new Set();
    const sprayMeshes = new Map(); // sprayKey -> Mesh
    const sprayTexCache = new Map(); // ownerId -> CanvasTexture
    const raycaster = new THREE.Raycaster();

    let toastTimer = null;
    let hitmarkerTimer = null;
    let hurtTimer = null;

    function showToast(msg, color = "#facc15") {
      hudToast.textContent = msg;
      hudToast.style.color = color;
      hudToast.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => hudToast.classList.remove("show"), 1600);
    }

    function triggerHitmarker(headshot) {
      hudHitmarker.classList.toggle("headshot", headshot);
      hudHitmarker.classList.add("show");
      fx.hitMarker(headshot);
      clearTimeout(hitmarkerTimer);
      hitmarkerTimer = setTimeout(() => hudHitmarker.classList.remove("show"), 180);
    }

    function flashHurt() {
      hurtVignette.classList.add("show");
      clearTimeout(hurtTimer);
      hurtTimer = setTimeout(() => hurtVignette.classList.remove("show"), 220);
    }

    function updateHpHud() {
      if (!myAlive) {
        hudStatusLabel.textContent = mode === "br" ? "👻 SPECTATEUR" : "⏳ RÉAPPARITION...";
        hudHpText.textContent = "0 / 100";
        hudHpFill.style.width = "0%";
        fpBow.visible = false;
      } else {
        hudStatusLabel.textContent = "❤️ SANTÉ";
        hudHpText.textContent = `${Math.max(0, Math.round(myHp))} / 100`;
        hudHpFill.style.width = `${Math.max(0, Math.min(100, myHp))}%`;
        hudHpFill.style.background = myHp > 50 ? "#22c55e" : (myHp > 25 ? "#f59e0b" : "#ef4444");
        fpBow.visible = true;
      }
    }
    updateHpHud();

    // --- COLLISIONS AABB JOUEUR ---
    function overlapsHorizontal(px, pz, py, box) {
      if (py + PLAYER_HEIGHT <= box.minY + 0.05) return false;
      if (py >= box.maxY - 0.02) return false;
      return (
        px + PLAYER_RADIUS > box.minX &&
        px - PLAYER_RADIUS < box.maxX &&
        pz + PLAYER_RADIUS > box.minZ &&
        pz - PLAYER_RADIUS < box.maxZ
      );
    }

    function moveWithCollisions(dx, dz, dt) {
      // Axe X
      let nextX = pos.x + dx;
      let stepUpY = pos.y;
      for (const b of colliders) {
        if (overlapsHorizontal(nextX, pos.z, pos.y, b)) {
          if (b.maxY - pos.y <= STEP_HEIGHT && onGround) {
            stepUpY = Math.max(stepUpY, b.maxY);
          } else {
            nextX = pos.x;
            break;
          }
        }
      }
      pos.x = Math.max(-ARENA_HALF + 1.4, Math.min(ARENA_HALF - 1.4, nextX));

      // Axe Z
      let nextZ = pos.z + dz;
      for (const b of colliders) {
        if (overlapsHorizontal(pos.x, nextZ, stepUpY, b)) {
          if (b.maxY - stepUpY <= STEP_HEIGHT && onGround) {
            stepUpY = Math.max(stepUpY, b.maxY);
          } else {
            nextZ = pos.z;
            break;
          }
        }
      }
      pos.z = Math.max(-ARENA_HALF + 1.4, Math.min(ARENA_HALF - 1.4, nextZ));
      pos.y = stepUpY;

      // Axe Y (gravité + atterrissage sur sol/plateformes)
      const prevY = pos.y;
      vy -= GRAVITY * dt;
      let nextY = pos.y + vy * dt;
      onGround = false;

      if (nextY <= 0) {
        nextY = 0;
        vy = 0;
        onGround = true;
      }

      for (const b of colliders) {
        const insideXZ =
          pos.x + PLAYER_RADIUS > b.minX &&
          pos.x - PLAYER_RADIUS < b.maxX &&
          pos.z + PLAYER_RADIUS > b.minZ &&
          pos.z - PLAYER_RADIUS < b.maxZ;
        if (!insideXZ) continue;

        if (vy <= 0 && prevY >= b.maxY - 0.12 && nextY <= b.maxY) {
          nextY = b.maxY;
          vy = 0;
          onGround = true;
        } else if (vy > 0 && prevY + PLAYER_HEIGHT <= b.minY + 0.1 && nextY + PLAYER_HEIGHT >= b.minY) {
          nextY = b.minY - PLAYER_HEIGHT;
          vy = 0;
        }
      }
      pos.y = nextY;
    }

    // --- SYNCHRO POSITION FIREBASE (~15 Hz) ---
    function syncMyState(force = false) {
      if (!amInRoster || matchEnded) return;
      const now = performance.now();
      if (!force && now - lastNetSync < 65) return;
      lastNetSync = now;
      ctx.updateData(`playersState/${ctx.myId}`, {
        x: Math.round(pos.x * 100) / 100,
        y: Math.round(pos.y * 100) / 100,
        z: Math.round(pos.z * 100) / 100,
        yaw: Math.round(yaw * 1000) / 1000,
        pitch: Math.round(pitch * 1000) / 1000,
        hp: Math.round(myHp),
        alive: myAlive,
        drawing: isCharging ? Math.round(currentCharge * 100) / 100 : 0,
        ts: Date.now()
      });
    }

    // --- TIR À L'ARC ---
    function fireArrow(charge) {
      const now = Date.now();
      if (now - lastShotTime < 260) return;
      lastShotTime = now;

      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      const origin = camera.position.clone().addScaledVector(dir, 0.7);
      const speed = 22 + charge * 48;
      const dmg = Math.round(20 + charge * 55);
      const shotId = `s_${ctx.myId}_${now}_${Math.random().toString(36).slice(2, 5)}`;

      const shotData = {
        id: shotId,
        ownerId: ctx.myId,
        ownerName: ctx.myPseudo,
        color: ctx.myColor,
        x: Math.round(origin.x * 100) / 100,
        y: Math.round(origin.y * 100) / 100,
        z: Math.round(origin.z * 100) / 100,
        vx: Math.round(dir.x * speed * 100) / 100,
        vy: Math.round(dir.y * speed * 100) / 100,
        vz: Math.round(dir.z * speed * 100) / 100,
        dmg,
        ts: now
      };

      spawnArrowLocal(shotData);
      fx.bowShoot(charge);
      ctx.setData(`shots/${shotId}`, shotData);
    }

    function spawnArrowLocal(s) {
      if (seenShots.has(s.id)) return;
      seenShots.add(s.id);
      const mesh = createArrowMesh(s.color);
      mesh.position.set(s.x, s.y, s.z);
      scene.add(mesh);
      activeArrows.push({
        id: s.id,
        ownerId: s.ownerId,
        ownerName: s.ownerName,
        dmg: s.dmg || 35,
        mesh,
        pos: new THREE.Vector3(s.x, s.y, s.z),
        vel: new THREE.Vector3(s.vx, s.vy, s.vz),
        stuck: false,
        bornAt: performance.now()
      });
    }

    // --- TAGUER UN MUR (TOUCHE T) ---
    function trySprayWall() {
      if (!myAlive || !isLocked || matchEnded) return;
      const now = Date.now();
      if (now - lastSprayTime < 2200) {
        showToast("🎨 Recharge de la bombe...", "#94a3b8");
        return;
      }

      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      raycaster.far = 10.5;
      const hits = raycaster.intersectObjects(taggableMeshes, false);
      if (hits.length === 0) {
        showToast("🎨 Approche-toi d'un mur ou du sol pour taguer !", "#cbd5e1");
        return;
      }

      const hit = hits[0];
      const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
      lastSprayTime = now;
      fx.spray();
      showToast("🎨 TAG POSÉ !", "#22c55e");

      const slotKey = `${ctx.myId}_${spraySlot % MAX_SPRAYS_PER_PLAYER}`;
      spraySlot++;

      ctx.setData(`sprays/${slotKey}`, {
        key: slotKey,
        ownerId: ctx.myId,
        ownerName: ctx.myPseudo,
        color: ctx.myColor,
        x: Math.round(hit.point.x * 100) / 100,
        y: Math.round(hit.point.y * 100) / 100,
        z: Math.round(hit.point.z * 100) / 100,
        nx: Math.round(normal.x * 1000) / 1000,
        ny: Math.round(normal.y * 1000) / 1000,
        nz: Math.round(normal.z * 1000) / 1000,
        yaw: Math.round(yaw * 100) / 100,
        ts: now
      });
    }

    function syncSpraysFromFirebase(spraysObj) {
      const data = spraysObj || {};
      const currentKeys = new Set(Object.keys(data));

      // Supprime les tags remplacés
      for (const [k, mesh] of sprayMeshes.entries()) {
        if (!currentKeys.has(k) || mesh.userData.ts !== data[k].ts) {
          scene.remove(mesh);
          mesh.geometry.dispose();
          mesh.material.dispose();
          sprayMeshes.delete(k);
        }
      }

      // Crée les nouveaux tags
      for (const [k, s] of Object.entries(data)) {
        if (sprayMeshes.has(k)) continue;
        if (!sprayTexCache.has(s.ownerId)) {
          const av = latestState?.roster?.[s.ownerId]?.avatar || ctx.getPlayers()[s.ownerId]?.avatar || "";
          sprayTexCache.set(s.ownerId, createSprayTexture(av, s.ownerName, s.color));
        }
        const tex = sprayTexCache.get(s.ownerId);
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          depthWrite: false
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.65), mat);
        const normal = new THREE.Vector3(s.nx, s.ny, s.nz).normalize();
        const p = new THREE.Vector3(s.x, s.y, s.z).addScaledVector(normal, 0.035);
        mesh.position.copy(p);

        if (Math.abs(normal.y) > 0.9) {
          mesh.up.set(-Math.sin(s.yaw || 0), 0, -Math.cos(s.yaw || 0));
        } else {
          mesh.up.set(0, 1, 0);
        }
        mesh.lookAt(p.clone().add(normal));
        mesh.userData.ts = s.ts;
        scene.add(mesh);
        sprayMeshes.set(k, mesh);
      }
    }

    // --- GESTION DES DÉGÂTS & MORT ---
    function applyDamageToMe(dmg, fromId, fromName, headshot) {
      if (!myAlive || matchEnded) return;
      myHp = Math.max(0, myHp - dmg);
      flashHurt();
      fx.hurt();
      updateHpHud();

      if (myHp <= 0) {
        myAlive = false;
        isCharging = false;
        currentCharge = 0;
        hudChargeWrap.classList.remove("show");
        updateHpHud();

        const kfKey = `k_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        ctx.setData(`killfeed/${kfKey}`, {
          killerId: fromId || "storm",
          killerName: fromName || "La Tempête",
          victimId: ctx.myId,
          victimName: ctx.myPseudo,
          headshot: Boolean(headshot),
          ts: Date.now()
        });

        if (mode === "dm") {
          respawnAt = performance.now() + 3000;
          showToast(`💀 Éliminé par ${fromName || "un ennemi"} — Respawn 3s`, "#ef4444");
        } else {
          showToast(`💀 Éliminé ! Mode spectateur libre (ZQSD + Espace/Shift)`, "#ef4444");
        }
      }
      syncMyState(true);
    }

    // --- ÉCOUTE DES DONNÉES FIREBASE EN TEMPS RÉEL ---
    function handleStateUpdate(st) {
      if (!st) return;

      // 1. Positions des autres joueurs
      const pStates = st.playersState || {};
      const connected = ctx.getPlayers();
      const aliveIds = [];

      Object.entries(st.roster || {}).forEach(([pid, info]) => {
        const ps = pStates[pid];
        const isOnline = Boolean(connected[pid]);
        if (ps && ps.alive && isOnline) aliveIds.push(pid);

        if (pid === ctx.myId) return;

        if (!ps || !ps.alive || !isOnline) {
          if (remoteMeshes.has(pid)) {
            remoteMeshes.get(pid).visible = false;
          }
          return;
        }

        let rMesh = remoteMeshes.get(pid);
        if (!rMesh) {
          rMesh = createRemotePlayerMesh(info);
          rMesh.position.set(ps.x, ps.y, ps.z);
          scene.add(rMesh);
          remoteMeshes.set(pid, rMesh);
        }
        rMesh.visible = true;
        rMesh.userData.targetPos.set(ps.x, ps.y, ps.z);
        rMesh.userData.targetYaw = ps.yaw || 0;
        rMesh.userData.tag.userData.updateHp(ps.hp ?? 100);
      });

      // Compteur survivants / joueurs
      if (mode === "br") {
        hudModeInfo.textContent = `🏹 BATTLE ROYALE • ${aliveIds.length} survivant${aliveIds.length > 1 ? "s" : ""}`;
      } else {
        hudModeInfo.textContent = `🏹 MATCH À MORT • ${aliveIds.length} en arène`;
      }

      // Vérification de victoire en Battle Royale (gérée par l'hôte)
      if (mode === "br" && ctx.isHost() && st.phase === "playing") {
        const totalRoster = Object.keys(st.roster || {}).length;
        if (totalRoster >= 2 && aliveIds.length <= 1) {
          ctx.updateData("", {
            phase: "ended",
            winnerId: aliveIds[0] || null
          });
        }
      }

      // 2. Nouvelles flèches tirées
      Object.values(st.shots || {}).forEach((s) => {
        if (Date.now() - (s.ts || 0) < 10000) spawnArrowLocal(s);
      });

      // 3. Nouveaux impacts reçus
      Object.values(st.hits || {}).forEach((h) => {
        if (seenHits.has(h.id)) return;
        seenHits.add(h.id);
        if (h.toId === ctx.myId && Date.now() - (h.ts || 0) < 6000) {
          applyDamageToMe(h.dmg, h.fromId, h.fromName, h.headshot);
        }
      });

      // 4. Tags sur les murs
      syncSpraysFromFirebase(st.sprays);

      // 5. Killfeed & compteur de kills
      const kfList = Object.values(st.killfeed || {}).sort((a, b) => (b.ts || 0) - (a.ts || 0));
      const myKills = kfList.filter((k) => k.killerId === ctx.myId && k.victimId !== ctx.myId).length;
      hudKillsPill.textContent = `🎯 Kills : ${myKills}`;

      hudKillfeed.innerHTML = kfList.slice(0, 5).map((k) => `
        <div class="killfeed-item">
          ${ctx.esc(k.killerName)} ${k.headshot ? "🎯💥" : "🏹"} ${ctx.esc(k.victimName)}
        </div>
      `).join("");

      // 6. Fin de manche (Battle Royale)
      if (st.phase === "ended" && !matchEnded) {
        matchEnded = true;
        if (document.pointerLockElement) {
          try { document.exitPointerLock(); } catch {}
        }
        const winner = st.winnerId ? st.roster?.[st.winnerId] : null;
        ovTitle.textContent = winner
          ? `🏆 VICTOIRE DE ${winner.name.toUpperCase()} !`
          : "🏆 FIN DE LA MANCHE !";
        ovSub.innerHTML = ctx.isHost()
          ? "Clique sur <strong>Nouvelle partie</strong> en haut pour relancer."
          : "En attente que l'hôte relance une manche...";
        playBtn.style.display = "none";
        overlay.classList.remove("hidden");
      }
    }

    // --- CONTRÔLES SOURIS & CLAVIER ---
    function requestLock() {
      if (matchEnded) return;
      try {
        const p = renderer.domElement.requestPointerLock();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch {}
    }

    const onPointerLockChange = () => {
      isLocked = document.pointerLockElement === renderer.domElement;
      if (!matchEnded) {
        overlay.classList.toggle("hidden", isLocked);
      }
      if (!isLocked) {
        isCharging = false;
        currentCharge = 0;
        hudChargeWrap.classList.remove("show");
        Object.keys(keys).forEach((k) => { keys[k] = false; });
      }
    };

    const onMouseMove = (e) => {
      if (!isLocked) return;
      const factor = 0.0018 * sensitivity;
      yaw -= e.movementX * factor;
      pitch -= e.movementY * factor;
      pitch = Math.max(-Math.PI / 2 + 0.08, Math.min(Math.PI / 2 - 0.08, pitch));
    };

    const onMouseDown = (e) => {
      if (!isLocked || !myAlive || matchEnded) return;
      if (e.button === 0) {
        isCharging = true;
        chargeStart = performance.now();
      } else if (e.button === 2 && isCharging) {
        isCharging = false;
        currentCharge = 0;
        hudChargeWrap.classList.remove("show");
      }
    };

    const onMouseUp = (e) => {
      if (e.button === 0 && isCharging) {
        isCharging = false;
        hudChargeWrap.classList.remove("show");
        if (myAlive && currentCharge >= 0.12) {
          fireArrow(currentCharge);
        }
        currentCharge = 0;
      }
    };

    const onContextMenu = (e) => { if (isLocked) e.preventDefault(); };

    const onKeyDown = (e) => {
      if (!isLocked) return;
      keys[e.code] = true;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === "KeyT") {
        trySprayWall();
      }
    };

    const onKeyUp = (e) => {
      keys[e.code] = false;
    };

    const onResize = () => {
      if (!hostEl.clientWidth || !hostEl.clientHeight) return;
      camera.aspect = hostEl.clientWidth / hostEl.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    };

    playBtn.addEventListener("click", requestLock);
    renderer.domElement.addEventListener("click", () => { if (!isLocked && !matchEnded) requestLock(); });
    sensSlider.addEventListener("input", () => {
      sensitivity = parseFloat(sensSlider.value) || 1.3;
      localStorage.setItem("dplus_fps_sens", String(sensitivity));
    });
    root.querySelector("#fps-fullscreen")?.addEventListener("click", () => {
      if (!document.fullscreenElement) wrap.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });
    root.querySelector("#fps-restart")?.addEventListener("click", () => {
      if (ctx.isHost()) ctx.setData("", { phase: "setup" });
    });

    document.addEventListener("pointerlockchange", onPointerLockChange);
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("mouseup", onMouseUp);
    document.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", onResize);

    // --- BOUCLE 60 FPS ---
    let rafId = null;
    let prevTime = performance.now();

    function animate(now) {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      // Respawn auto en Match à mort
      if (mode === "dm" && amInRoster && !myAlive && respawnAt > 0 && now >= respawnAt) {
        const sp = SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
        pos.set(sp.x, sp.y, sp.z);
        vy = 0;
        yaw = sp.yaw;
        pitch = 0;
        myHp = 100;
        myAlive = true;
        respawnAt = 0;
        updateHpHud();
        syncMyState(true);
      }

      // Déplacement joueur ou spectateur
      const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
      const strafe = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);

      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      const rx = Math.cos(yaw);
      const rz = -Math.sin(yaw);

      let mx = fx * fwd + rx * strafe;
      let mz = fz * fwd + rz * strafe;
      const mLen = Math.hypot(mx, mz);
      if (mLen > 0) { mx /= mLen; mz /= mLen; }

      if (myAlive) {
        const speed = isCharging ? 4.4 : ((keys.ShiftLeft || keys.ShiftRight) ? 10.2 : 7.6);
        if (keys.Space && onGround) {
          vy = 9.0;
          onGround = false;
        }
        moveWithCollisions(mx * speed * dt, mz * speed * dt, dt);
        camera.position.set(pos.x, pos.y + EYE_HEIGHT, pos.z);
      } else {
        // Spectateur libre
        const flySpeed = 14;
        pos.x = Math.max(-ARENA_HALF, Math.min(ARENA_HALF, pos.x + mx * flySpeed * dt));
        pos.z = Math.max(-ARENA_HALF, Math.min(ARENA_HALF, pos.z + mz * flySpeed * dt));
        if (keys.Space) pos.y = Math.min(28, pos.y + flySpeed * dt);
        if (keys.ShiftLeft || keys.ShiftRight) pos.y = Math.max(1.5, pos.y - flySpeed * dt);
        camera.position.set(pos.x, pos.y + EYE_HEIGHT, pos.z);
      }

      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      // Animation tension de l'arc + zoom FOV + viseur
      if (isCharging && myAlive) {
        currentCharge = Math.min(1, (now - chargeStart) / 850);
        hudChargeWrap.classList.add("show");
        hudChargeFill.style.width = `${Math.round(currentCharge * 100)}%`;
      } else {
        currentCharge = 0;
      }

      const targetFov = isCharging ? (75 - currentCharge * 15) : 75;
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
      camera.updateProjectionMatrix();

      const spread = Math.round(10 - currentCharge * 6);
      chTop.style.transform = `translate(-50%, ${-spread}px)`;
      chBot.style.transform = `translate(-50%, ${spread}px)`;
      chLeft.style.transform = `translate(${-spread}px, -50%)`;
      chRight.style.transform = `translate(${spread}px, -50%)`;

      // Balancement doux de l'arc
      const walkBob = (myAlive && onGround && mLen > 0) ? Math.sin(now * 0.012) * 0.014 : 0;
      fpBow.userData.setDraw(currentCharge);
      fpBow.position.y += walkBob;

      // Statut bombe de tag
      const sprayCd = Math.max(0, 2.2 - (Date.now() - lastSprayTime) / 1000);
      hudSprayPill.textContent = sprayCd > 0 ? `🎨 Tag (${sprayCd.toFixed(1)}s)` : "🎨 [T] Taguer prêt";

      // Zone de tempête (Battle Royale)
      if (mode === "br" && stormWall && latestState?.storm) {
        const s = latestState.storm;
        const elapsed = Math.max(0, (Date.now() - (latestState.startTime || Date.now())) / 1000);
        const progress = Math.max(0, Math.min(1, (elapsed - s.delaySec) / s.durationSec));
        const curRadius = s.startRadius + (s.endRadius - s.startRadius) * progress;
        stormWall.scale.set(curRadius, 1, curRadius);
        stormRing.scale.set(curRadius, curRadius, 1);
        hudStormInfo.textContent = elapsed < s.delaySec
          ? `🌪️ Zone rétrécit dans ${Math.ceil(s.delaySec - elapsed)}s`
          : `🌪️ Rayon zone : ${Math.round(curRadius)} m`;

        if (myAlive && Math.hypot(pos.x, pos.z) > curRadius) {
          stormTickAccum += dt;
          if (stormTickAccum >= 0.8) {
            stormTickAccum = 0;
            showToast("⚠️ HORS ZONE ! Rentre au centre !", "#ef4444");
            applyDamageToMe(8, "storm", "La Tempête", false);
          }
        } else {
          stormTickAccum = 0;
        }
      }

      // Interpolation des joueurs distants
      for (const rMesh of remoteMeshes.values()) {
        if (!rMesh.visible) continue;
        const dist = rMesh.position.distanceTo(rMesh.userData.targetPos);
        rMesh.position.lerp(rMesh.userData.targetPos, Math.min(1, dt * 14));
        // Lissage angulaire
        let diff = rMesh.userData.targetYaw - rMesh.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rMesh.rotation.y += diff * Math.min(1, dt * 14);

        if (dist > 0.04) {
          rMesh.userData.walkPhase += dt * 12;
          const swing = Math.sin(rMesh.userData.walkPhase) * 0.45;
          rMesh.userData.legL.rotation.x = swing;
          rMesh.userData.legR.rotation.x = -swing;
        } else {
          rMesh.userData.legL.rotation.x *= 0.85;
          rMesh.userData.legR.rotation.x *= 0.85;
        }
      }

      // Simulation physique des flèches
      for (let i = activeArrows.length - 1; i >= 0; i--) {
        const a = activeArrows[i];
        if (now - a.bornAt > 12000) {
          scene.remove(a.mesh);
          activeArrows.splice(i, 1);
          continue;
        }
        if (a.stuck) continue;

        const prevPos = a.pos.clone();
        a.vel.y -= ARROW_GRAVITY * dt;
        a.pos.addScaledVector(a.vel, dt);

        const seg = a.pos.clone().sub(prevPos);
        const segLen = seg.length();
        if (segLen < 0.0001) continue;
        const segDir = seg.clone().divideScalar(segLen);

        // 1. Test impact sur les joueurs ennemis (géré par le tireur)
        let hitSomething = false;
        if (a.ownerId === ctx.myId) {
          for (const [pid, rMesh] of remoteMeshes.entries()) {
            if (!rMesh.visible) continue;
            const rp = rMesh.position;

            // Tête (Headshot)
            const headCenter = new THREE.Vector3(rp.x, rp.y + 1.62, rp.z);
            const tHead = Math.max(0, Math.min(segLen, headCenter.clone().sub(prevPos).dot(segDir)));
            const closestHead = prevPos.clone().addScaledVector(segDir, tHead);

            // Corps
            const bodyCenter = new THREE.Vector3(rp.x, rp.y + 0.9, rp.z);
            const tBody = Math.max(0, Math.min(segLen, bodyCenter.clone().sub(prevPos).dot(segDir)));
            const closestBody = prevPos.clone().addScaledVector(segDir, tBody);

            const isHead = closestHead.distanceTo(headCenter) <= 0.46;
            const isBody = !isHead &&
              Math.hypot(closestBody.x - rp.x, closestBody.z - rp.z) <= 0.58 &&
              closestBody.y >= rp.y && closestBody.y <= rp.y + 1.45;

            if (isHead || isBody) {
              const finalDmg = isHead ? Math.round(a.dmg * 1.65) : a.dmg;
              triggerHitmarker(isHead);
              if (isHead) showToast(`🎯 HEADSHOT ! -${finalDmg} HP`, "#ef4444");

              const hitId = `h_${ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
              ctx.setData(`hits/${hitId}`, {
                id: hitId,
                fromId: ctx.myId,
                fromName: ctx.myPseudo,
                toId: pid,
                dmg: finalDmg,
                headshot: isHead,
                ts: Date.now()
              });

              scene.remove(a.mesh);
              activeArrows.splice(i, 1);
              hitSomething = true;
              break;
            }
          }
          if (hitSomething) continue;

          // 2. Test impact sur les cibles d'entraînement en bois
          for (const tz of targetZones) {
            const tc = new THREE.Vector3(tz.x, tz.y, tz.z);
            const tProj = Math.max(0, Math.min(segLen, tc.clone().sub(prevPos).dot(segDir)));
            const closest = prevPos.clone().addScaledVector(segDir, tProj);
            const dCenter = closest.distanceTo(tc);
            if (dCenter <= tz.r) {
              const bullseye = dCenter <= 0.34;
              triggerHitmarker(bullseye);
              showToast(bullseye ? `🎯 PLEIN MILLE ! (${a.dmg} dmg)` : `🏹 Cible touchée ! (${a.dmg} dmg)`, bullseye ? "#facc15" : "#22c55e");
              a.stuck = true;
              a.mesh.position.copy(closest);
              a.mesh.lookAt(closest.clone().add(a.vel));
              hitSomething = true;
              break;
            }
          }
          if (hitSomething) continue;
        }

        // 3. Collision avec le décor / sol
        raycaster.set(prevPos, segDir);
        raycaster.far = segLen + 0.1;
        const hits = raycaster.intersectObjects(taggableMeshes, false);
        if (hits.length > 0 || a.pos.y <= 0.04) {
          a.stuck = true;
          const impactPoint = hits.length > 0 ? hits[0].point : new THREE.Vector3(a.pos.x, 0.04, a.pos.z);
          a.mesh.position.copy(impactPoint);
          a.mesh.lookAt(impactPoint.clone().add(a.vel));
          if (a.ownerId === ctx.myId) fx.thud();
          continue;
        }

        a.mesh.position.copy(a.pos);
        a.mesh.lookAt(a.pos.clone().add(a.vel));
      }

      syncMyState(false);
      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(animate);
    handleStateUpdate(initialState);

    engine = {
      onStateUpdate: handleStateUpdate,
      destroy() {
        cancelAnimationFrame(rafId);
        if (document.pointerLockElement === renderer.domElement) {
          try { document.exitPointerLock(); } catch {}
        }
        if (document.fullscreenElement === wrap) {
          try { document.exitFullscreen(); } catch {}
        }
        document.removeEventListener("pointerlockchange", onPointerLockChange);
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mousedown", onMouseDown);
        document.removeEventListener("mouseup", onMouseUp);
        document.removeEventListener("contextmenu", onContextMenu);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("resize", onResize);
        clearTimeout(toastTimer);
        clearTimeout(hitmarkerTimer);
        clearTimeout(hurtTimer);
        renderer.dispose();
        scene.clear();
      }
    };
  }

  // --- ÉCRAN DE CONFIGURATION (AVANT LANCEMENT) ---
  function renderSetup() {
    destroyEngine();
    const isHost = ctx.isHost();
    const nbPlayers = Object.keys(ctx.getPlayers()).length;
    const canLaunch = hostMode === "dm" ? nbPlayers >= 1 : nbPlayers >= 2;

    root.innerHTML = `
      <div class="card br-card">
        <div class="br-controls-help">
          <span class="br-key"><strong>ZQSD</strong> Déplacements</span>
          <span class="br-key"><strong>Espace</strong> Sauter</span>
          <span class="br-key"><strong>Clic Gauche</strong> Bander l'arc</span>
          <span class="br-key"><strong>T</strong> Taguer les murs avec ta mascotte</span>
        </div>

        ${isHost ? `
          <h3 style="color:#ffb703;">Choisis le mode de l'arène 3D (${nbPlayers} joueur${nbPlayers > 1 ? "s" : ""})</h3>

          <div class="br-mode-row">
            <button type="button" class="br-mode-btn ${hostMode === "dm" ? "active" : ""}" data-mode="dm">
              <strong>🏹 Échauffement / Match à mort</strong>
              <small>Réapparition auto (3s), cibles en bois dans la forêt. Jouable même tout seul pour tester !</small>
            </button>
            <button type="button" class="br-mode-btn ${hostMode === "br" ? "active" : ""}" data-mode="br">
              <strong>🌪️ Battle Royale (2+ joueurs)</strong>
              <small>Une seule vie, tempête qui rétrécit vers la tour centrale, caméra spectateur si tu tombes.</small>
            </button>
          </div>

          ${hostMode === "br" ? `
            <label style="display:flex; align-items:center; gap:10px; color:#f8fafc;">
              Durée de fermeture de la zone :
              <select id="br-storm-dur" style="background:#0c1020; color:white; border:1px solid #fb5607; padding:6px 10px; border-radius:8px;">
                <option value="50" ${hostStormDuration === 50 ? "selected" : ""}>Rapide (50 sec)</option>
                <option value="75" ${hostStormDuration === 75 ? "selected" : ""}>Normal (75 sec)</option>
                <option value="110" ${hostStormDuration === 110 ? "selected" : ""}>Long (110 sec)</option>
              </select>
            </label>
          ` : ""}

          <button type="button" id="br-launch" class="btn-primary" ${canLaunch ? "" : "disabled"}>
            ${canLaunch ? "🏹 ENTRER DANS LA FORÊT 3D" : "ATTENDS AU MOINS 2 JOUEURS POUR LE BATTLE ROYALE"}
          </button>
        ` : `
          <div style="text-align:center; padding:30px 10px;">
            <div style="font-size:2.5rem; margin-bottom:10px;">🏹</div>
            <h3>En attente de l'hôte...</h3>
            <p class="subtitle" style="margin-top:6px;">L'hôte prépare l'arène 3D (forêt sandbox + tags sur les murs).</p>
          </div>
        `}
      </div>
    `;

    if (isHost) {
      root.querySelectorAll("[data-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          hostMode = btn.dataset.mode;
          renderSetup();
        });
      });
      root.querySelector("#br-storm-dur")?.addEventListener("change", (e) => {
        hostStormDuration = Number(e.target.value);
      });
      root.querySelector("#br-launch")?.addEventListener("click", startMatch);
    }
  }

  // Mise à jour live du nombre de joueurs pendant la config
  if (ctx.onPlayersChange) {
    ctx.onPlayersChange(() => {
      if (!latestState || !latestState.phase || latestState.phase === "setup") {
        renderSetup();
      } else if (engine) {
        engine.onStateUpdate(latestState);
      }
    });
  }

  // Écoute Firebase
  ctx.listenData("", (data) => {
    latestState = data;
    if (!data || !data.phase || data.phase === "setup") {
      currentMatchId = null;
      renderSetup();
      return;
    }

    if (data.matchId !== currentMatchId || !engine) {
      currentMatchId = data.matchId;
      startFpsEngine(data);
    } else {
      engine.onStateUpdate(data);
    }
  });

  activeCleanup = destroyEngine;
}

export function unmount() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
