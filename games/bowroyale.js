import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

// --- PARAMÈTRES GÉNÉRAUX ---
const ARENA_HALF = 52;
const PLAYER_RADIUS = 0.55;
const PLAYER_HEIGHT = 1.8;
const EYE_STAND = 1.54;
const EYE_CROUCH = 1.02;
const STEP_HEIGHT = 0.65;
const GRAVITY = 22;
const ARROW_GRAVITY = 18;
const MAX_SHIELD = 50;
const BUFF_DURATION_MS = 12000;
const PICKUP_RESPAWN_DM_MS = 25000;
const MAX_PAINT_DOTS_PER_PLAYER = 140;

const PAINT_COLORS = [
  { name: "Rouge", hex: "#ef4444" },
  { name: "Jaune", hex: "#facc15" },
  { name: "Bleu Cyan", hex: "#06b6d4" },
  { name: "Vert Fluo", hex: "#22c55e" },
  { name: "Rose", hex: "#ec4899" },
  { name: "Orange", hex: "#f97316" },
  { name: "Blanc", hex: "#ffffff" },
  { name: "Noir", hex: "#111827" }
];

const SPAWN_POINTS = [
  { x: -36, y: 0.2, z: -36, yaw: -2.35 },
  { x: 36, y: 0.2, z: -36, yaw: 2.35 },
  { x: 36, y: 0.2, z: 36, yaw: 0.78 },
  { x: -36, y: 0.2, z: 36, yaw: -0.78 },
  { x: 0, y: 0.2, z: -42, yaw: Math.PI },
  { x: 0, y: 0.2, z: 42, yaw: 0 },
  { x: -42, y: 0.2, z: 0, yaw: -Math.PI / 2 },
  { x: 42, y: 0.2, z: 0, yaw: Math.PI / 2 },
  { x: -20, y: 0.2, z: -18, yaw: -2.3 },
  { x: 20, y: 0.2, z: 18, yaw: 0.8 }
];

// 7 loots stratégiques répartis sur la map (3 Shield, 2 Speed, 2 Dégâts x2)
const INITIAL_PICKUPS = [
  { id: "pk_shield_nw", type: "shield", x: -26, y: 0, z: -25 },     // Intérieur cabane Nord-Ouest
  { id: "pk_shield_se", type: "shield", x: 26, y: 0, z: 25 },       // Intérieur cabane Sud-Est
  { id: "pk_shield_mid", type: "shield", x: 0, y: 7.2, z: 0 },      // 2e étage tour centrale
  { id: "pk_speed_n", type: "speed", x: 0, y: 9.25, z: -27 },       // Plateforme haute Nord
  { id: "pk_speed_s", type: "speed", x: 0, y: 9.25, z: 27 },        // Plateforme haute Sud
  { id: "pk_dmg_top", type: "damage", x: 0, y: 10.4, z: 0 },        // Sommet tour centrale (3e étage)
  { id: "pk_dmg_bot", type: "damage", x: 0, y: 0, z: 0 }            // RDC sous la tour centrale
];

const PICKUP_META = {
  shield: { label: "🛡️ SHIELD +50", color: "#38bdf8", hex: 0x38bdf8 },
  speed:  { label: "⚡ VITESSE",     color: "#22c55e", hex: 0x22c55e },
  damage: { label: "🔥 DÉGÂTS x2",   color: "#f97316", hex: 0xf97316 }
};

// --- TEXTURES PROCÉDURALES ---
function createGrassTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#5c9e49";
  g.fillRect(0, 0, 256, 256);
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
  g.fillStyle = "#9aa0a6";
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

function createGlassTexture() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(180, 236, 255, 0.24)";
  g.fillRect(0, 0, 256, 256);

  g.strokeStyle = "rgba(255, 255, 255, 0.42)";
  g.lineWidth = 14;
  g.beginPath();
  g.moveTo(22, 110); g.lineTo(110, 22);
  g.moveTo(46, 152); g.lineTo(152, 46);
  g.moveTo(148, 234); g.lineTo(234, 148);
  g.stroke();

  g.strokeStyle = "rgba(255, 255, 255, 0.22)";
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(28, 228); g.lineTo(228, 28);
  g.stroke();

  g.strokeStyle = "rgba(30, 41, 59, 0.92)";
  g.lineWidth = 14;
  g.strokeRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(226, 232, 240, 0.8)";
  g.lineWidth = 3;
  g.strokeRect(8, 8, 240, 240);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createJumpPadTexture(isSuper = false) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = isSuper ? "#0f172a" : "#1e293b";
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = isSuper ? "#06b6d4" : "#f97316";
  g.lineWidth = 8;
  g.strokeRect(8, 8, 112, 112);
  g.fillStyle = isSuper ? "#38bdf8" : "#facc15";
  for (let i = 0; i < 3; i++) {
    const y = 28 + i * 28;
    g.beginPath();
    g.moveTo(26, y + 18); g.lineTo(64, y); g.lineTo(102, y + 18);
    g.lineTo(92, y + 26); g.lineTo(64, y + 12); g.lineTo(36, y + 26);
    g.closePath();
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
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

function createPaintDotTexture() {
  const c = document.createElement("canvas");
  c.width = 64; c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 4, 32, 32, 29);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.58, "rgba(255,255,255,0.92)");
  grad.addColorStop(0.82, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);

  g.fillStyle = "rgba(255,255,255,0.75)";
  const specs = [[10, 18, 2.2], [52, 14, 1.8], [54, 46, 2.4], [14, 50, 2], [24, 8, 1.6], [42, 55, 1.9]];
  specs.forEach(([x, y, r]) => {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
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

function createPickupLabelSprite(type) {
  const meta = PICKUP_META[type] || PICKUP_META.shield;
  const c = document.createElement("canvas");
  c.width = 256; c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(15, 23, 42, 0.86)";
  g.beginPath(); g.roundRect(12, 8, 232, 48, 14); g.fill();
  g.strokeStyle = meta.color;
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = "#ffffff";
  g.font = "900 23px 'Segoe UI', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(meta.label, 128, 33);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sprite.scale.set(2.1, 0.52, 1);
  return sprite;
}

function createPickupMesh(pk) {
  const meta = PICKUP_META[pk.type] || PICKUP_META.shield;
  const group = new THREE.Group();
  group.position.set(pk.x, pk.y, pk.z);

  // Socle lumineux discret au sol
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.68, 24),
    new THREE.MeshBasicMaterial({ color: meta.hex, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);

  // Objet flottant en rotation (forme distincte par bonus)
  let coreGeo;
  if (pk.type === "shield") coreGeo = new THREE.OctahedronGeometry(0.46, 0);
  else if (pk.type === "speed") coreGeo = new THREE.ConeGeometry(0.42, 0.85, 5);
  else coreGeo = new THREE.DodecahedronGeometry(0.44, 0);

  const core = new THREE.Mesh(
    coreGeo,
    new THREE.MeshLambertMaterial({ color: meta.hex, emissive: meta.hex, emissiveIntensity: 0.45 })
  );
  core.position.y = 0.95;
  core.castShadow = true;
  group.add(core);

  // Étiquette flottante lisible de loin
  const label = createPickupLabelSprite(pk.type);
  label.position.y = 1.85;
  group.add(label);

  group.userData = { core, ring, baseY: 0.95, type: pk.type };
  return group;
}

function createNameTagSprite(name, color) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 84;
  const g = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const update = (hp, shield = 0) => {
    g.clearRect(0, 0, 256, 84);
    g.fillStyle = "rgba(15, 23, 42, 0.8)";
    g.beginPath(); g.roundRect(14, 4, 228, 72, 14); g.fill();
    g.strokeStyle = shield > 0 ? "#38bdf8" : (color || "#ffffff");
    g.lineWidth = 3;
    g.stroke();

    g.fillStyle = "#ffffff";
    g.font = "800 22px sans-serif";
    g.textAlign = "center";
    g.fillText((name || "Joueur").slice(0, 14), 128, 30);

    // Barre de Shield (bleu cyan) au-dessus de la vie si > 0
    const sRatio = Math.max(0, Math.min(1, shield / MAX_SHIELD));
    g.fillStyle = "rgba(56, 189, 248, 0.2)";
    g.fillRect(34, 40, 188, 9);
    if (sRatio > 0) {
      g.fillStyle = "#38bdf8";
      g.fillRect(34, 40, 188 * sRatio, 9);
    }

    // Barre de Vie
    const ratio = Math.max(0, Math.min(1, hp / 100));
    g.fillStyle = "rgba(255,255,255,0.2)";
    g.fillRect(34, 53, 188, 12);
    g.fillStyle = ratio > 0.5 ? "#22c55e" : (ratio > 0.25 ? "#f59e0b" : "#ef4444");
    g.fillRect(34, 53, 188 * ratio, 12);
    tex.needsUpdate = true;
  };
  update(100, 0);

  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.15, 0.7, 1);
  sprite.userData.updateStats = update;
  return sprite;
}

// --- BRUITAGES PROCÉDURAUX ---
function createAudioFX() {
  let ac = null;
  let lastSpraySfx = 0;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };

  return {
    bowShoot(power, boosted = false) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = boosted ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime((boosted ? 240 : 175) + power * 130, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.18);
      gain.gain.setValueAtTime(boosted ? 0.25 : 0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.2);
    },
    hitMarker(headshot) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = headshot ? "sine" : "square";
      osc.frequency.setValueAtTime(headshot ? 1150 : 680, now);
      osc.frequency.exponentialRampToValueAtTime(headshot ? 1680 : 380, now + 0.09);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.12);
    },
    pickup(type) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const notes = type === "shield" ? [440, 660] : (type === "speed" ? [520, 880] : [330, 660, 990]);
      notes.forEach((freq, i) => {
        const osc = a.createOscillator();
        const gain = a.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.065);
        gain.gain.setValueAtTime(0.2, now + i * 0.065);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.16);
        osc.connect(gain); gain.connect(a.destination);
        osc.start(now + i * 0.065); osc.stop(now + i * 0.065 + 0.17);
      });
    },
    hurt(hitShield = false) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = hitShield ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(hitShield ? 420 : 140, now);
      osc.frequency.exponentialRampToValueAtTime(hitShield ? 160 : 48, now + 0.2);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.23);
    },
    jumpPad(isSuper = false) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(isSuper ? 220 : 180, now);
      osc.frequency.exponentialRampToValueAtTime(isSuper ? 880 : 640, now + 0.24);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.27);
    },
    glassHit() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1950, now);
      osc.frequency.exponentialRampToValueAtTime(1200, now + 0.11);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.14);
    },
    sprayTick() {
      const tNow = performance.now();
      if (tNow - lastSpraySfx < 130) return;
      lastSpraySfx = tNow;
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const bufferSize = Math.floor(a.sampleRate * 0.13);
      const buffer = a.createBuffer(1, bufferSize, a.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.35;
      const noise = a.createBufferSource();
      noise.buffer = buffer;
      const filter = a.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(3600, now);
      const gain = a.createGain();
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      noise.connect(filter); filter.connect(gain); gain.connect(a.destination);
      noise.start(now); noise.stop(now + 0.14);
    },
    thud() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.08);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain); gain.connect(a.destination);
      osc.start(now); osc.stop(now + 0.1);
    }
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  let hostMode = "dm";
  let hostStormDuration = 75;
  let latestState = null;
  let currentMatchId = null;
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
        display: flex; flex-wrap: wrap; gap: 7px; font-size: 0.78rem; color: #cbd5e1;
      }
      .br-key {
        padding: 4px 8px; border-radius: 7px;
        background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.18);
      }
      .br-key strong { color: #ffb703; }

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

      .hud-layer {
        position: absolute; inset: 0; pointer-events: none;
        font-family: 'Segoe UI', system-ui, sans-serif;
      }

      /* Légère vignette de visée au clic droit */
      .aim-vignette {
        position: absolute; inset: 0; pointer-events: none;
        background: radial-gradient(circle at center, transparent 54%, rgba(5, 10, 22, 0.55) 100%);
        opacity: 0; transition: opacity 0.12s;
      }
      .aim-vignette.show { opacity: 1; }

      .crosshair {
        position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
        width: 36px; height: 36px;
      }
      .ch-dot {
        position: absolute; top: 50%; left: 50%; width: 4px; height: 4px;
        background: #ffffff; border-radius: 50%; transform: translate(-50%, -50%);
        box-shadow: 0 0 3px #000;
      }
      .crosshair.aiming .ch-dot { background: #facc15; width: 5px; height: 5px; }
      .ch-line {
        position: absolute; background: #ffffff; box-shadow: 0 0 3px rgba(0,0,0,0.85);
        transition: transform 0.05s;
      }
      .crosshair.aiming .ch-line { background: #facc15; }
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

      .charge-wrap {
        position: absolute; top: calc(50% + 28px); left: 50%; transform: translateX(-50%);
        width: 74px; height: 7px; border-radius: 99px;
        background: rgba(0,0,0,0.55); border: 1px solid rgba(255,255,255,0.4);
        opacity: 0; overflow: hidden; transition: opacity 0.08s;
      }
      .charge-wrap.show { opacity: 1; }
      .charge-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #facc15, #ef4444); }

      .hud-top-left {
        position: absolute; top: 12px; left: 12px;
        display: flex; flex-direction: column; gap: 6px;
      }
      .hud-pill {
        background: rgba(15, 23, 42, 0.78); color: #ffffff;
        padding: 6px 12px; border-radius: 9px; font-size: 0.84rem; font-weight: 700;
        border: 1px solid rgba(255,255,255,0.18); backdrop-filter: blur(4px);
        display: inline-flex; align-items: center; gap: 7px;
      }
      .paint-swatch-dot {
        width: 14px; height: 14px; border-radius: 50%;
        border: 2px solid #ffffff; display: inline-block; flex-shrink: 0;
      }

      /* Buffs actifs (Vitesse / Dégâts x2) */
      .hud-buffs {
        position: absolute; top: 12px; left: 50%; transform: translateX(-50%);
        display: flex; gap: 8px; flex-wrap: wrap; justify-content: center;
      }
      .buff-badge {
        padding: 5px 12px; border-radius: 99px; font-size: 0.82rem; font-weight: 900;
        background: rgba(15, 23, 42, 0.88); color: #ffffff;
        border: 1.5px solid var(--bc, #facc15);
        box-shadow: 0 0 14px var(--bc, #facc15);
      }

      .hud-top-right {
        position: absolute; top: 12px; right: 12px;
        display: flex; flex-direction: column; align-items: flex-end; gap: 6px;
      }
      .killfeed-item {
        background: rgba(15, 23, 42, 0.78); color: #f8fafc;
        padding: 4px 10px; border-radius: 7px; font-size: 0.78rem; font-weight: 700;
        border-left: 3px solid #f59e0b;
      }

      .hud-bottom-left {
        position: absolute; bottom: 14px; left: 14px;
        background: rgba(15, 23, 42, 0.84); padding: 10px 14px; border-radius: 12px;
        border: 1px solid rgba(255,255,255,0.2); min-width: 210px;
        display: flex; flex-direction: column; gap: 6px;
      }
      .hp-label { display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 800; }
      .hp-bar { width: 100%; height: 10px; background: rgba(255,255,255,0.16); border-radius: 99px; overflow: hidden; }
      .hp-fill { height: 100%; width: 100%; background: #22c55e; transition: width 0.12s; }
      .shield-bar { width: 100%; height: 8px; background: rgba(56, 189, 248, 0.18); border-radius: 99px; overflow: hidden; }
      .shield-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #0ea5e9, #38bdf8); transition: width 0.12s; }

      .hud-bottom-right {
        position: absolute; bottom: 14px; right: 14px;
        display: flex; flex-direction: column; align-items: flex-end; gap: 6px;
      }

      .spectator-banner {
        position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%);
        background: rgba(15, 23, 42, 0.88); color: #f8fafc;
        padding: 10px 18px; border-radius: 14px;
        border: 1.5px solid #00d4ff; box-shadow: 0 0 18px rgba(0, 212, 255, 0.3);
        text-align: center; display: none; flex-direction: column; gap: 3px;
        min-width: 280px;
      }
      .spectator-banner.show { display: flex; }
      .spec-title { font-weight: 900; font-size: 0.95rem; color: #00d4ff; }
      .spec-sub { font-size: 0.78rem; color: #cbd5e1; }

      .hud-toast {
        position: absolute; top: 22%; left: 50%; transform: translateX(-50%);
        background: rgba(15, 23, 42, 0.88); color: #facc15;
        padding: 7px 16px; border-radius: 99px; font-weight: 900; font-size: 0.95rem;
        border: 1px solid rgba(250, 204, 21, 0.5);
        opacity: 0; transition: opacity 0.18s;
      }
      .hud-toast.show { opacity: 1; }

      .hurt-vignette {
        position: absolute; inset: 0; pointer-events: none;
        box-shadow: inset 0 0 90px rgba(239, 68, 68, 0.85);
        opacity: 0; transition: opacity 0.15s;
      }
      .hurt-vignette.shield-hit { box-shadow: inset 0 0 85px rgba(56, 189, 248, 0.85); }
      .hurt-vignette.show { opacity: 1; }

      .fps-overlay {
        position: absolute; inset: 0;
        background: rgba(10, 14, 24, 0.72); backdrop-filter: blur(5px);
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 14px; padding: 20px; text-align: center; z-index: 5;
      }
      .fps-overlay.hidden { display: none; }
      .fps-overlay-box {
        background: rgba(15, 23, 42, 0.95); border: 1.5px solid rgba(255,255,255,0.22);
        border-radius: 16px; padding: 22px 26px; max-width: 460px; width: 100%;
        display: flex; flex-direction: column; gap: 12px;
      }
      .ov-actions { display: flex; flex-direction: column; gap: 8px; }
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

  // --- LANCEMENT / RELANCE D'UNE PARTIE PAR L'HÔTE ---
  async function startMatch(overrideMode = null, overrideStormDur = null) {
    if (!ctx.isHost()) return;
    const targetMode = overrideMode || hostMode;
    const targetStormDur = overrideStormDur || hostStormDuration;
    const currentPlayers = Object.values(ctx.getPlayers());

    if (targetMode === "br" && currentPlayers.length < 2) {
      alert("Il faut au moins 2 joueurs connectés pour relancer un Battle Royale. Retour aux réglages !");
      await ctx.setData("", { phase: "setup" });
      return;
    }

    hostMode = targetMode;
    hostStormDuration = targetStormDur;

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
        hp: 100, shield: 0, alive: true, crouch: false, drawing: 0,
        ts: Date.now()
      };
    });

    const pickups = {};
    INITIAL_PICKUPS.forEach((pk) => {
      pickups[pk.id] = { ...pk, taken: false, respawnAt: 0 };
    });

    await ctx.setData("", {
      matchId: Date.now(),
      phase: "playing",
      mode: targetMode,
      startTime: Date.now(),
      storm: {
        startRadius: 58,
        endRadius: 4,
        delaySec: 12,
        durationSec: targetStormDur
      },
      roster,
      playersState,
      pickups,
      shots: null,
      hits: null,
      paint: null,
      killfeed: null,
      winnerId: null
    });
  }

  // --- CONSTRUCTION DE L'ARÈNE 3D ---
  function buildArena(scene) {
    const colliders = [];
    const taggableMeshes = [];
    const targetZones = [];
    const jumpPads = [];

    const grassMat = new THREE.MeshLambertMaterial({ map: createGrassTexture() });
    const woodMat = new THREE.MeshLambertMaterial({ map: createWoodTexture() });
    const stoneMat = new THREE.MeshLambertMaterial({ map: createStoneTexture() });
    const glassMat = new THREE.MeshLambertMaterial({
      map: createGlassTexture(),
      transparent: true,
      opacity: 1.0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const jumpPadMat = new THREE.MeshLambertMaterial({ map: createJumpPadTexture(false) });
    const superJumpPadMat = new THREE.MeshLambertMaterial({ map: createJumpPadTexture(true) });
    const darkWoodMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
    const plankMat = new THREE.MeshLambertMaterial({ color: 0x9c6b3f });
    const rockMat = new THREE.MeshLambertMaterial({ color: 0x7a8086 });
    const leafMat1 = new THREE.MeshLambertMaterial({ color: 0x2d6a36 });
    const leafMat2 = new THREE.MeshLambertMaterial({ color: 0x3b8445 });
    const bushMat = new THREE.MeshLambertMaterial({ color: 0x2c7838 });
    const targetMat = new THREE.MeshLambertMaterial({ map: createTargetTexture() });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 2), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    taggableMeshes.push(ground);

    function addBox(x, y, z, w, h, d, mat, taggable = true) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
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

    function addGlass(x, y, z, w, h, d) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat);
      mesh.position.set(x, y + h / 2, z);
      mesh.userData.isGlass = true;
      scene.add(mesh);
      colliders.push({
        minX: x - w / 2, maxX: x + w / 2,
        minY: y, maxY: y + h,
        minZ: z - d / 2, maxZ: z + d / 2
      });
      taggableMeshes.push(mesh);
      return mesh;
    }

    function addJumpPad(x, y, z, power = 16.5, isSuper = false) {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.22, 2.3),
        isSuper ? superJumpPadMat : jumpPadMat
      );
      base.position.set(x, y + 0.11, z);
      base.receiveShadow = true;
      scene.add(base);
      jumpPads.push({ x, y, z, radius: 1.4, power, isSuper });
    }

    function addCabin(cx, cz) {
      const W = 7.4, D = 7.4, H = 3.1, T = 0.55;
      addBox(cx, H, cz, W + 0.4, 0.45, D + 0.4, plankMat);
      addGlass(cx, H + 0.45, cz + (cz < 0 ? 3.2 : -3.2), 3.6, 1.5, 0.22);

      addBox(cx - 2.4, 0, cz - D / 2, 2.6, H, T, woodMat);
      addBox(cx + 2.4, 0, cz - D / 2, 2.6, H, T, woodMat);
      addBox(cx, 2.35, cz - D / 2, 2.2, H - 2.35, T, woodMat);

      addBox(cx - 2.4, 0, cz + D / 2, 2.6, H, T, woodMat);
      addBox(cx + 2.4, 0, cz + D / 2, 2.6, H, T, woodMat);
      addBox(cx, 2.35, cz + D / 2, 2.2, H - 2.35, T, woodMat);

      addBox(cx - W / 2, 0, cz, T, 1.15, D, stoneMat);
      addBox(cx - W / 2, 2.25, cz, T, H - 2.25, D, stoneMat);
      addBox(cx - W / 2, 1.15, cz - 2.35, T, 1.1, 2.7, stoneMat);
      addBox(cx - W / 2, 1.15, cz + 2.35, T, 1.1, 2.7, stoneMat);

      addBox(cx + W / 2, 0, cz, T, 0.8, D, stoneMat);
      addBox(cx + W / 2, 2.6, cz, T, H - 2.6, D, stoneMat);
      addBox(cx + W / 2, 0.8, cz - 2.9, T, 1.8, 1.6, stoneMat);
      addBox(cx + W / 2, 0.8, cz + 2.9, T, 1.8, 1.6, stoneMat);
      addGlass(cx + W / 2, 0.8, cz, 0.22, 1.8, 4.2);

      addBox(cx + W / 2 + 1.1, 0, cz - 2.2, 1.6, 1.2, 1.6, woodMat);
      addBox(cx + W / 2 + 1.1, 0, cz - 0.3, 1.6, 2.3, 1.6, woodMat);
    }

    function addWatchtower(tx, tz) {
      const H1 = 5.4;
      const H2 = 9.2;
      const dirX = tx < 0 ? 1 : -1;
      const dirZ = tz < 0 ? 1 : -1;

      addBox(tx - 2.8, 0, tz - 2.8, 0.55, H1, 0.55, darkWoodMat);
      addBox(tx + 2.8, 0, tz - 2.8, 0.55, H1, 0.55, darkWoodMat);
      addBox(tx - 2.8, 0, tz + 2.8, 0.55, H1, 0.55, darkWoodMat);
      addBox(tx + 2.8, 0, tz + 2.8, 0.55, H1, 0.55, darkWoodMat);
      addBox(tx, H1, tz, 6.8, 0.45, 6.8, plankMat);
      addBox(tx - 3.1, H1 + 0.45, tz, 0.35, 1.0, 3.2, woodMat);
      addBox(tx + 3.1, H1 + 0.45, tz, 0.35, 1.0, 3.2, woodMat);

      const topX = tx - dirX * 1.4;
      const topZ = tz - dirZ * 1.4;
      addBox(topX - 1.8, H1 + 0.45, topZ - 1.8, 0.4, H2 - (H1 + 0.45), 0.4, darkWoodMat);
      addBox(topX + 1.8, H1 + 0.45, topZ - 1.8, 0.4, H2 - (H1 + 0.45), 0.4, darkWoodMat);
      addBox(topX - 1.8, H1 + 0.45, topZ + 1.8, 0.4, H2 - (H1 + 0.45), 0.4, darkWoodMat);
      addBox(topX + 1.8, H1 + 0.45, topZ + 1.8, 0.4, H2 - (H1 + 0.45), 0.4, darkWoodMat);
      addBox(topX, H2, topZ, 4.6, 0.4, 4.6, plankMat);

      addGlass(topX + dirX * 2.1, H2 + 0.4, topZ, 0.22, 1.75, 2.8);
      addGlass(topX, H2 + 0.4, topZ + dirZ * 2.1, 2.8, 1.75, 0.22);

      addJumpPad(tx + dirX * 1.8, H1 + 0.45, tz + dirZ * 1.8, 14.5, false);

      addBox(tx + dirX * 4.7, 0, tz + 2.2, 1.8, 1.3, 1.8, woodMat);
      addBox(tx + dirX * 5.4, 0, tz - 0.4, 1.8, 2.6, 1.8, woodMat);
      addBox(tx + dirX * 4.7, 0, tz - 3.0, 1.8, 4.0, 1.8, woodMat);
      addJumpPad(tx + dirX * 0.6, 0, tz + dirZ * 5.4, 16.8, false);
    }

    function addSkyDeck(sx, sz, faceSignZ) {
      const H = 8.8;
      addBox(sx - 3.2, 0, sz - 2.0, 0.75, H, 0.75, stoneMat);
      addBox(sx + 3.2, 0, sz - 2.0, 0.75, H, 0.75, stoneMat);
      addBox(sx - 3.2, 0, sz + 2.0, 0.75, H, 0.75, stoneMat);
      addBox(sx + 3.2, 0, sz + 2.0, 0.75, H, 0.75, stoneMat);
      addBox(sx - 2.6, 0, sz, 2.2, 2.8, 0.9, stoneMat);
      addBox(sx + 2.6, 0, sz, 2.2, 2.8, 0.9, stoneMat);
      addGlass(sx, 0, sz, 3.0, 2.6, 0.22);

      addBox(sx, H, sz, 8.2, 0.45, 5.4, plankMat);
      addGlass(sx, H + 0.45, sz + faceSignZ * 2.5, 4.2, 1.85, 0.22);
      addJumpPad(sx, 0, sz + faceSignZ * 6.0, 22.0, true);
    }

    function addBush(bx, bz, s = 1.0) {
      const g = new THREE.Group();
      const parts = [
        [0, 0.85, 0, 1.35], [-0.75, 0.65, 0.4, 0.95], [0.75, 0.65, -0.35, 0.95],
        [0.2, 0.7, 0.7, 0.9], [-0.3, 1.25, -0.2, 0.85]
      ];
      parts.forEach(([px, py, pz, r]) => {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r * s, 0), bushMat);
        m.position.set(px * s, py * s, pz * s);
        m.castShadow = true;
        g.add(m);
      });
      g.position.set(bx, 0, bz);
      scene.add(g);
    }

    const wallH = 8.0;
    addBox(0, 0, -ARENA_HALF, ARENA_HALF * 2 + 2, wallH, 2, stoneMat);
    addBox(0, 0, ARENA_HALF, ARENA_HALF * 2 + 2, wallH, 2, stoneMat);
    addBox(-ARENA_HALF, 0, 0, 2, wallH, ARENA_HALF * 2, stoneMat);
    addBox(ARENA_HALF, 0, 0, 2, wallH, ARENA_HALF * 2, stoneMat);

    // Tour centrale 3 étages
    addBox(-4.2, 0, -4.2, 1.4, 3.2, 1.4, stoneMat);
    addBox(4.2, 0, -4.2, 1.4, 3.2, 1.4, stoneMat);
    addBox(-4.2, 0, 4.2, 1.4, 3.2, 1.4, stoneMat);
    addBox(4.2, 0, 4.2, 1.4, 3.2, 1.4, stoneMat);
    addGlass(-4.2, 0, 0, 0.22, 3.0, 4.2);
    addGlass(4.2, 0, 0, 0.22, 3.0, 4.2);

    addBox(0, 3.2, 0, 10.0, 0.5, 10.0, stoneMat);
    addBox(-4.6, 3.7, -3.4, 0.7, 1.15, 2.6, woodMat);
    addBox(4.6, 3.7, 3.4, 0.7, 1.15, 2.6, woodMat);
    addBox(-3.4, 3.7, 4.6, 2.6, 1.15, 0.7, woodMat);
    addBox(3.4, 3.7, -4.6, 2.6, 1.15, 0.7, woodMat);

    for (let i = 0; i < 6; i++) {
      const stepH = (i + 1) * (3.7 / 6);
      addBox(0, 0, -5.7 - (5 - i) * 1.15, 3.2, stepH, 1.2, woodMat);
      addBox(0, 0, 5.7 + (5 - i) * 1.15, 3.2, stepH, 1.2, woodMat);
    }

    addBox(-2.2, 3.7, -2.2, 0.45, 3.1, 0.45, darkWoodMat);
    addBox(2.2, 3.7, -2.2, 0.45, 3.1, 0.45, darkWoodMat);
    addBox(-2.2, 3.7, 2.2, 0.45, 3.1, 0.45, darkWoodMat);
    addBox(2.2, 3.7, 2.2, 0.45, 3.1, 0.45, darkWoodMat);
    addBox(0, 6.8, 0, 5.4, 0.4, 5.4, plankMat);
    addBox(3.6, 3.7, -0.8, 1.5, 1.2, 1.5, woodMat);
    addBox(3.6, 3.7, 1.0, 1.5, 2.3, 1.5, woodMat);

    addBox(-2.3, 7.2, -2.3, 0.35, 2.8, 0.35, darkWoodMat);
    addBox(2.3, 7.2, -2.3, 0.35, 2.8, 0.35, darkWoodMat);
    addBox(-2.3, 7.2, 2.3, 0.35, 2.8, 0.35, darkWoodMat);
    addBox(2.3, 7.2, 2.3, 0.35, 2.8, 0.35, darkWoodMat);
    addBox(0, 10.0, 0, 5.8, 0.4, 5.8, plankMat);
    addGlass(0, 10.4, -2.75, 2.8, 1.8, 0.22);
    addGlass(0, 10.4, 2.75, 2.8, 1.8, 0.22);
    addGlass(-2.75, 10.4, 0, 0.22, 1.8, 2.8);
    addGlass(2.75, 10.4, 0, 0.22, 1.8, 2.8);

    addJumpPad(-3.4, 3.7, 0, 18.8, true);

    addBox(-11.8, 3.3, 0, 9.6, 0.4, 2.4, plankMat);
    addBox(11.8, 3.3, 0, 9.6, 0.4, 2.4, plankMat);
    addGlass(-11.8, 3.7, -1.1, 4.4, 1.4, 0.2);
    addGlass(11.8, 3.7, 1.1, 4.4, 1.4, 0.2);

    addBox(-19.2, 0, 0, 4.8, 3.6, 5.6, stoneMat);
    addBox(19.2, 0, 0, 4.8, 3.6, 5.6, stoneMat);
    addJumpPad(-19.2, 0, 5.6, 16.0, false);
    addJumpPad(19.2, 0, -5.6, 16.0, false);

    addBox(-24.8, 0, 0, 1.1, 7.4, 1.1, stoneMat);
    addBox(-24.8, 7.4, 0, 4.4, 0.45, 5.0, plankMat);
    addGlass(-22.7, 7.85, 0, 0.22, 1.75, 2.8);
    addJumpPad(-19.2, 3.6, -1.4, 15.2, false);

    addBox(24.8, 0, 0, 1.1, 7.4, 1.1, stoneMat);
    addBox(24.8, 7.4, 0, 4.4, 0.45, 5.0, plankMat);
    addGlass(22.7, 7.85, 0, 0.22, 1.75, 2.8);
    addJumpPad(19.2, 3.6, 1.4, 15.2, false);

    addSkyDeck(0, -27, 1);
    addSkyDeck(0, 27, -1);

    addCabin(-26, -25);
    addCabin(26, 25);

    addWatchtower(26, -25);
    addWatchtower(-26, 25);

    addBox(-13, 0, -13, 1.2, 2.6, 1.2, stoneMat);
    addGlass(-10.4, 0, -13, 4.0, 2.4, 0.22);
    addBox(13, 0, 13, 1.2, 2.6, 1.2, stoneMat);
    addGlass(10.4, 0, 13, 4.0, 2.4, 0.22);

    addBox(-12, 0, 13, 2.8, 2.0, 1.6, rockMat);
    addBox(12, 0, -13, 2.8, 2.0, 1.6, rockMat);
    addBox(-36, 0, 0, 1.3, 3.2, 8.5, stoneMat);
    addBox(36, 0, 0, 1.3, 3.2, 8.5, stoneMat);

    const bushSpots = [
      [-14, -22, 1.15], [14, 22, 1.15], [-16, 18, 1.1], [16, -18, 1.1],
      [-32, -12, 1.2], [32, 12, 1.2], [-8, -36, 1.1], [8, 36, 1.1],
      [-36, 16, 1.15], [36, -16, 1.15]
    ];
    bushSpots.forEach(([x, z, s]) => addBush(x, z, s));

    const targets = [
      { x: -16, z: -36, rotY: 0 },
      { x: 16, z: 36, rotY: Math.PI },
      { x: -36, z: 10, rotY: Math.PI / 2 },
      { x: 36, z: -10, rotY: -Math.PI / 2 }
    ];
    targets.forEach((t) => {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.2, 0.25), darkWoodMat);
      stand.position.set(t.x, 1.1, t.z);
      stand.castShadow = true;
      scene.add(stand);

      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.24, 20), targetMat);
      disc.rotation.x = Math.PI / 2;
      disc.rotation.z = t.rotY;
      disc.position.set(t.x, 2.1, t.z);
      disc.castShadow = true;
      scene.add(disc);
      taggableMeshes.push(disc);

      targetZones.push({ x: t.x, y: 2.1, z: t.z, r: 1.15, mesh: disc });
    });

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
      [-45, -45, 1.2], [-42, -16, 1.05], [-45, 16, 1.15], [-43, 44, 1.1],
      [45, -45, 1.15], [42, -14, 1.05], [45, 18, 1.2], [43, 45, 1.1],
      [-16, -45, 1.1], [16, -45, 1.0], [-16, 45, 1.15], [16, 45, 1.05],
      [-38, -28, 0.95], [38, 28, 0.95], [-6, -39, 0.9], [6, 39, 0.9],
      [-39, 32, 1.0], [39, -32, 1.0]
    ];
    treeSpots.forEach(([x, z, s]) => addPineTree(x, z, s));

    return { colliders, taggableMeshes, targetZones, jumpPads };
  }

  // --- JOUEUR 3D DISTANT ---
  function createRemotePlayerMesh(info) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshLambertMaterial({ color: info.color || "#fb5607" });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.24), pantsMat);
    legL.position.set(-0.16, 0.34, 0);
    legL.castShadow = true;
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.24), pantsMat);
    legR.position.set(0.16, 0.34, 0);
    legR.castShadow = true;
    group.add(legL, legR);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.68, 0.34), bodyMat);
    torso.position.set(0, 1.02, 0);
    torso.castShadow = true;
    group.add(torso);

    const faceTex = createAvatarFaceTexture(info.avatar, info.name, info.color);
    const sideMat = new THREE.MeshLambertMaterial({ color: info.color || "#334155" });
    const faceMat = new THREE.MeshBasicMaterial({ map: faceTex });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.54), [sideMat, sideMat, sideMat, sideMat, sideMat, faceMat]);
    head.position.set(0, 1.62, 0);
    head.castShadow = true;
    group.add(head);

    const bowWood = new THREE.MeshLambertMaterial({ color: 0x7c4a21 });
    const bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 6, 12, Math.PI), bowWood);
    bowArc.position.set(0.38, 1.12, -0.35);
    bowArc.rotation.y = Math.PI / 2;
    bowArc.rotation.z = -Math.PI / 2;
    group.add(bowArc);

    const tag = createNameTagSprite(info.name, info.color);
    tag.position.set(0, 2.34, 0);
    group.add(tag);

    group.userData = {
      legL, legR, tag,
      targetPos: new THREE.Vector3(),
      targetYaw: 0,
      walkPhase: 0,
      crouching: false,
      hp: 100,
      shield: 0
    };
    return group;
  }

  // --- ARC 1ÈRE PERSONNE ---
  function createFirstPersonBow() {
    const bowGroup = new THREE.Group();
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b });
    const gripMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const stringMat = new THREE.LineBasicMaterial({ color: 0xf8fafc });

    const limb = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 8, 18, Math.PI), woodMat);
    limb.rotation.y = Math.PI / 2;
    limb.rotation.z = -Math.PI / 2;
    bowGroup.add(limb);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 8), gripMat);
    grip.position.set(0, 0, -0.36);
    bowGroup.add(grip);

    const stringGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.36, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.36, 0)
    ]);
    bowGroup.add(new THREE.Line(stringGeo, stringMat));

    const tipMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const nockedArrow = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.74, 6),
      new THREE.MeshLambertMaterial({ color: 0xffe4b5 })
    );
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = -0.36;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.1, 6), tipMat);
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = -0.75;
    nockedArrow.add(shaft, tip);
    bowGroup.add(nockedArrow);

    bowGroup.position.set(0.34, -0.25, -0.52);
    bowGroup.rotation.set(0.04, 0.08, -0.06);

    bowGroup.userData = {
      setDraw(charge, aiming, dmgBoosted) {
        const pull = charge * 0.28;
        const posAttr = stringGeo.attributes.position;
        posAttr.setXYZ(1, 0, 0, pull);
        posAttr.needsUpdate = true;
        nockedArrow.position.z = pull;
        tipMat.color.setHex(dmgBoosted ? 0xf97316 : 0xfacc15);

        const baseX = aiming ? 0.22 : 0.34;
        const baseY = aiming ? -0.19 : -0.25;
        const baseZ = aiming ? -0.44 : -0.52;
        bowGroup.position.set(baseX - charge * 0.08, baseY + charge * 0.04, baseZ + charge * 0.05);
      }
    };
    return bowGroup;
  }

  // --- FLÈCHE HAUTE VISIBILITÉ ---
  function createArrowMesh(color, boosted = false) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(boosted ? 0.045 : 0.036, boosted ? 0.045 : 0.036, 1.3, 6),
      new THREE.MeshBasicMaterial({ color: boosted ? 0xfde047 : 0xfef3c7 })
    );
    shaft.rotation.x = Math.PI / 2;

    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(boosted ? 0.095 : 0.075, 0.26, 6),
      new THREE.MeshBasicMaterial({ color: boosted ? 0xf97316 : 0xfacc15 })
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.74;

    const fletchMat = new THREE.MeshBasicMaterial({
      color: boosted ? "#f97316" : (color || "#ff006e"),
      side: THREE.DoubleSide
    });
    const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.038, 0.34), fletchMat);
    f1.position.z = -0.5;
    const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.3, 0.34), fletchMat);
    f2.position.z = -0.5;

    g.add(shaft, tip, f1, f2);
    return g;
  }

  // --- MOTEUR FPS TEMPS RÉEL ---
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
          <span class="br-key"><strong>C</strong> Accroupir</span>
          <span class="br-key"><strong>Clic G</strong> Arc</span>
          <span class="br-key"><strong>Clic D</strong> Viser / Zoom</span>
          <span class="br-key"><strong>R</strong> Annuler tir</span>
          <span class="br-key"><strong>T / Y</strong> Bombe</span>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" id="fps-fullscreen" class="btn-ghost btn-mini">⛶ Plein écran</button>
          <button type="button" id="fps-toolbar-rematch" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">🔄 Nouvelle partie</button>
          <button type="button" id="fps-toolbar-setup" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">⚙️ Réglages</button>
        </div>
      </div>

      <div id="fps-wrap" class="fps-wrap">
        <div id="fps-canvas-host" class="fps-canvas-host"></div>

        <div class="hud-layer">
          <div id="aim-vignette" class="aim-vignette"></div>
          <div id="hurt-vignette" class="hurt-vignette"></div>

          <div class="hud-top-left">
            <div class="hud-pill" id="hud-mode-info">🏹 ${mode === "br" ? "BATTLE ROYALE" : "MATCH À MORT"}</div>
            <div class="hud-pill" id="hud-storm-info" style="${mode === "br" ? "" : "display:none;"}">🌪️ Zone : 58m</div>
          </div>

          <div class="hud-buffs" id="hud-buffs"></div>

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

          <div class="hud-bottom-left" id="hud-hp-box">
            <div class="hp-label" style="color:#38bdf8;">
              <span>🛡️ SHIELD</span>
              <span id="hud-shield-text">0 / ${MAX_SHIELD}</span>
            </div>
            <div class="shield-bar"><div class="shield-fill" id="hud-shield-fill"></div></div>
            <div class="hp-label" style="margin-top:2px;">
              <span id="hud-status-label">❤️ SANTÉ</span>
              <span id="hud-hp-text">100 / 100</span>
            </div>
            <div class="hp-bar"><div class="hp-fill" id="hud-hp-fill"></div></div>
          </div>

          <div class="spectator-banner" id="hud-spec-banner">
            <div class="spec-title" id="spec-title">👁️ MODE SPECTATEUR</div>
            <div class="spec-sub" id="spec-sub">[Clic] Joueur suivant • [F] Caméra libre</div>
          </div>

          <div class="hud-bottom-right">
            <div class="hud-pill" id="hud-kills-pill">🎯 Kills : 0</div>
            <div class="hud-pill" id="hud-paint-pill">
              <span class="paint-swatch-dot" id="hud-paint-dot" style="background:${PAINT_COLORS[0].hex};"></span>
              <span id="hud-paint-text">[T] Bombe • [Y] ${PAINT_COLORS[0].name}</span>
            </div>
          </div>
        </div>

        <div id="fps-overlay" class="fps-overlay">
          <div class="fps-overlay-box">
            <h2 id="ov-title" style="color:#ffb703;">🏹 Prêt au combat ?</h2>
            <p id="ov-sub" style="color:#cbd5e1; font-size:0.88rem;">
              <strong>Clic Droit</strong> pour viser (zoom + précision), ramasse les <strong>🛡️ Shields</strong>, <strong>⚡ Vitesse</strong> et <strong>🔥 Dégâts x2</strong> sur la map !
            </p>
            <label id="ov-sens-row" style="display:flex; align-items:center; justify-content:space-between; gap:10px; color:#f8fafc; font-size:0.84rem;">
              Sensibilité souris :
              <input id="fps-sens" type="range" min="0.5" max="3.0" step="0.1" value="${localStorage.getItem("dplus_fps_sens") || "1.3"}" style="width:160px; padding:0;" />
            </label>
            <div class="ov-actions">
              <button type="button" id="fps-play-btn" class="btn-primary">CLIQUE POUR JOUER</button>
              <button type="button" id="fps-ov-rematch" class="btn-primary hidden">🔄 NOUVELLE PARTIE</button>
              <button type="button" id="fps-ov-setup" class="btn-ghost hidden">⚙️ Changer de mode / Réglages</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const wrap = root.querySelector("#fps-wrap");
    const hostEl = root.querySelector("#fps-canvas-host");
    const overlay = root.querySelector("#fps-overlay");
    const ovTitle = root.querySelector("#ov-title");
    const ovSub = root.querySelector("#ov-sub");
    const ovSensRow = root.querySelector("#ov-sens-row");
    const playBtn = root.querySelector("#fps-play-btn");
    const ovRematchBtn = root.querySelector("#fps-ov-rematch");
    const ovSetupBtn = root.querySelector("#fps-ov-setup");
    const toolbarRematchBtn = root.querySelector("#fps-toolbar-rematch");
    const toolbarSetupBtn = root.querySelector("#fps-toolbar-setup");
    const sensSlider = root.querySelector("#fps-sens");

    const aimVignette = root.querySelector("#aim-vignette");
    const hudModeInfo = root.querySelector("#hud-mode-info");
    const hudStormInfo = root.querySelector("#hud-storm-info");
    const hudBuffs = root.querySelector("#hud-buffs");
    const hudKillfeed = root.querySelector("#hud-killfeed");
    const hudCrosshair = root.querySelector("#hud-crosshair");
    const hudHitmarker = root.querySelector("#hud-hitmarker");
    const hudChargeWrap = root.querySelector("#hud-charge-wrap");
    const hudChargeFill = root.querySelector("#hud-charge-fill");
    const hudToast = root.querySelector("#hud-toast");
    const hurtVignette = root.querySelector("#hurt-vignette");
    const hudHpBox = root.querySelector("#hud-hp-box");
    const hudHpFill = root.querySelector("#hud-hp-fill");
    const hudHpText = root.querySelector("#hud-hp-text");
    const hudShieldFill = root.querySelector("#hud-shield-fill");
    const hudShieldText = root.querySelector("#hud-shield-text");
    const hudStatusLabel = root.querySelector("#hud-status-label");
    const hudKillsPill = root.querySelector("#hud-kills-pill");
    const hudPaintDot = root.querySelector("#hud-paint-dot");
    const hudPaintText = root.querySelector("#hud-paint-text");
    const hudSpecBanner = root.querySelector("#hud-spec-banner");
    const specTitle = root.querySelector("#spec-title");
    const specSub = root.querySelector("#spec-sub");

    const chTop = root.querySelector("#ch-top");
    const chBot = root.querySelector("#ch-bot");
    const chLeft = root.querySelector("#ch-left");
    const chRight = root.querySelector("#ch-right");

    // --- SCÈNE THREE.JS ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x9bd3ef, 55, 155);

    const camera = new THREE.PerspectiveCamera(75, hostEl.clientWidth / hostEl.clientHeight, 0.1, 240);
    camera.rotation.order = "YXZ";
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    hostEl.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xdff4ff, 0x4c7c3e, 0.88);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff5dc, 1.05);
    sun.position.set(42, 72, 28);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 180;
    sun.shadow.camera.left = -64;
    sun.shadow.camera.right = 64;
    sun.shadow.camera.top = 64;
    sun.shadow.camera.bottom = -64;
    scene.add(sun);

    const { colliders, taggableMeshes, targetZones, jumpPads } = buildArena(scene);
    const fpBow = createFirstPersonBow();
    camera.add(fpBow);

    // Création des meshes de loot 3D
    const pickupMeshes = new Map();
    const pickupStates = new Map(); // id -> { ...data }
    const localPickupLock = new Map(); // id -> timestamp anti double-ramassage

    INITIAL_PICKUPS.forEach((pk) => {
      const m = createPickupMesh(pk);
      scene.add(m);
      pickupMeshes.set(pk.id, m);
      pickupStates.set(pk.id, { ...pk, taken: false, respawnAt: 0 });
    });

    const paintDotTex = createPaintDotTexture();
    const paintDotGeo = new THREE.PlaneGeometry(0.46, 0.46);
    const paintDotMats = PAINT_COLORS.map((col) => new THREE.MeshBasicMaterial({
      map: paintDotTex,
      color: col.hex,
      transparent: true,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      depthWrite: false
    }));

    let stormWall = null;
    let stormRing = null;
    if (mode === "br") {
      stormWall = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, 52, 48, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xef4444, transparent: true, opacity: 0.22,
          side: THREE.DoubleSide, depthWrite: false
        })
      );
      stormWall.position.y = 26;
      scene.add(stormWall);

      stormRing = new THREE.Mesh(
        new THREE.RingGeometry(0.985, 1.0, 64),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
      );
      stormRing.rotation.x = -Math.PI / 2;
      stormRing.position.y = 0.06;
      scene.add(stormRing);
    }

    // --- ÉTAT LOCAL ---
    const pos = new THREE.Vector3(myInitial.x || 0, myInitial.y || 0.2, myInitial.z || 36);
    let vy = 0;
    let yaw = myInitial.yaw || 0;
    let pitch = 0;
    let onGround = false;
    let isCrouching = false;
    let currentEyeHeight = EYE_STAND;

    let myHp = amInRoster ? 100 : 0;
    let myShield = 0;
    let myAlive = amInRoster;
    let respawnAt = 0;
    let speedBoostUntil = 0;
    let dmgBoostUntil = 0;

    let sensitivity = parseFloat(sensSlider.value) || 1.3;
    let isLocked = false;
    let matchEnded = false;

    let specMode = "follow";
    let specTargetId = null;
    let currentAliveIds = [];

    let isAiming = false;
    let isCharging = false;
    let chargeStart = 0;
    let currentCharge = 0;
    let lastShotTime = 0;

    let paintColorIdx = 0;
    let paintSlot = 0;
    let lastPaintTime = 0;
    let lastPaintPos = null;

    let lastJumpPadTime = 0;
    let stormTickAccum = 0;
    let lastNetSync = 0;
    let lastBuffHudKey = "";

    const keys = {};
    const remoteMeshes = new Map();
    const activeArrows = [];
    const impactRings = [];
    const seenShots = new Set();
    const seenHits = new Set();
    const paintMeshes = new Map();
    const raycaster = new THREE.Raycaster();

    let toastTimer = null;
    let hitmarkerTimer = null;
    let hurtTimer = null;

    function showToast(msg, color = "#facc15") {
      hudToast.textContent = msg;
      hudToast.style.color = color;
      hudToast.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => hudToast.classList.remove("show"), 1650);
    }

    function triggerHitmarker(headshot) {
      hudHitmarker.classList.toggle("headshot", headshot);
      hudHitmarker.classList.add("show");
      fx.hitMarker(headshot);
      clearTimeout(hitmarkerTimer);
      hitmarkerTimer = setTimeout(() => hudHitmarker.classList.remove("show"), 180);
    }

    function flashHurt(shieldHit = false) {
      hurtVignette.classList.toggle("shield-hit", shieldHit);
      hurtVignette.classList.add("show");
      clearTimeout(hurtTimer);
      hurtTimer = setTimeout(() => hurtVignette.classList.remove("show"), 220);
    }

    function updatePaintHud() {
      const c = PAINT_COLORS[paintColorIdx];
      hudPaintDot.style.background = c.hex;
      hudPaintText.textContent = `[T] Bombe • [Y] ${c.name}`;
    }
    updatePaintHud();

    function updateBuffsHud(nowPerf) {
      const spSec = Math.max(0, Math.ceil((speedBoostUntil - nowPerf) / 1000));
      const dmSec = Math.max(0, Math.ceil((dmgBoostUntil - nowPerf) / 1000));
      const key = `${spSec}_${dmSec}`;
      if (key === lastBuffHudKey) return;
      lastBuffHudKey = key;

      const pills = [];
      if (spSec > 0) pills.push(`<span class="buff-badge" style="--bc:#22c55e;">⚡ VITESSE ${spSec}s</span>`);
      if (dmSec > 0) pills.push(`<span class="buff-badge" style="--bc:#f97316;">🔥 DÉGÂTS x2 ${dmSec}s</span>`);
      hudBuffs.innerHTML = pills.join("");
    }

    function syncHostOverlayControls(st) {
      const isHost = ctx.isHost();
      toolbarRematchBtn.classList.toggle("hidden", !isHost);
      toolbarSetupBtn.classList.toggle("hidden", !isHost);

      if (matchEnded) {
        const winner = st?.winnerId ? st.roster?.[st.winnerId] : null;
        ovTitle.textContent = winner
          ? `🏆 VICTOIRE DE ${winner.name.toUpperCase()} !`
          : "🏆 FIN DU BATTLE ROYALE !";
        ovSub.innerHTML = isHost
          ? "Tu as la 👑 couronne : relance directement une nouvelle partie ou change de mode."
          : "En attente que l'hôte (👑) lance une nouvelle partie...";
        ovSensRow.style.display = "none";
        playBtn.classList.add("hidden");
        ovRematchBtn.classList.toggle("hidden", !isHost);
        ovSetupBtn.classList.toggle("hidden", !isHost);
        overlay.classList.remove("hidden");
      } else {
        ovSensRow.style.display = "flex";
        playBtn.classList.remove("hidden");
        ovRematchBtn.classList.add("hidden");
        ovSetupBtn.classList.toggle("hidden", !isHost);
      }
    }

    function getSpectatableIds() {
      return currentAliveIds.filter((id) => id !== ctx.myId && remoteMeshes.get(id)?.visible);
    }

    function cycleSpectatorTarget(dir = 1) {
      const list = getSpectatableIds();
      if (list.length === 0) {
        specMode = "free";
        specTargetId = null;
        updateSpectatorHud();
        return;
      }
      specMode = "follow";
      const idx = list.indexOf(specTargetId);
      const nextIdx = idx === -1 ? 0 : (idx + dir + list.length) % list.length;
      specTargetId = list[nextIdx];
      updateSpectatorHud();
    }

    function updateSpectatorHud() {
      const showSpec = !myAlive && (mode === "br" || !amInRoster);
      hudSpecBanner.classList.toggle("show", showSpec);
      hudHpBox.style.display = showSpec ? "none" : "";
      hudCrosshair.style.display = showSpec ? "none" : "";

      if (!showSpec) return;

      const list = getSpectatableIds();
      if (specMode === "follow" && (!specTargetId || !list.includes(specTargetId))) {
        specTargetId = list[0] || null;
        if (!specTargetId) specMode = "free";
      }

      if (specMode === "follow" && specTargetId) {
        const info = latestState?.roster?.[specTargetId];
        const rMesh = remoteMeshes.get(specTargetId);
        const hp = rMesh?.userData?.hp ?? 100;
        const sh = rMesh?.userData?.shield ?? 0;
        const shTxt = sh > 0 ? ` • 🛡️ ${Math.round(sh)}` : "";
        specTitle.textContent = `👁️ SUIVI : ${info?.name || "Joueur"} (❤️ ${Math.round(hp)}${shTxt})`;
        specSub.textContent = `[Clic G / D] Changer de joueur (${list.length} en vie) • [F] Caméra libre`;
      } else {
        specTitle.textContent = "👁️ SPECTATEUR — CAMÉRA LIBRE";
        specSub.textContent = list.length > 0
          ? "[ZQSD] Voler • [Espace/Shift] Monter/Descendre • [Clic] Suivre un joueur"
          : "[ZQSD] Voler • [Espace/Shift] Monter/Descendre";
      }
    }

    function updateHpHud() {
      hudShieldText.textContent = `${Math.max(0, Math.round(myShield))} / ${MAX_SHIELD}`;
      hudShieldFill.style.width = `${Math.max(0, Math.min(100, (myShield / MAX_SHIELD) * 100))}%`;

      if (!myAlive) {
        hudStatusLabel.textContent = mode === "br" ? "👻 SPECTATEUR" : "⏳ RÉAPPARITION...";
        hudHpText.textContent = "0 / 100";
        hudHpFill.style.width = "0%";
        fpBow.visible = false;
      } else {
        hudStatusLabel.textContent = isCrouching ? "🥷 ACCROUPI" : "❤️ SANTÉ";
        hudHpText.textContent = `${Math.max(0, Math.round(myHp))} / 100`;
        hudHpFill.style.width = `${Math.max(0, Math.min(100, myHp))}%`;
        hudHpFill.style.background = myHp > 50 ? "#22c55e" : (myHp > 25 ? "#f59e0b" : "#ef4444");
        fpBow.visible = true;
      }
      updateSpectatorHud();
    }
    updateHpHud();

    // --- COLLISIONS AABB JOUEUR ---
    function overlapsHorizontal(px, pz, py, box) {
      const h = isCrouching ? 1.25 : PLAYER_HEIGHT;
      if (py + h <= box.minY + 0.05) return false;
      if (py >= box.maxY - 0.02) return false;
      return (
        px + PLAYER_RADIUS > box.minX &&
        px - PLAYER_RADIUS < box.maxX &&
        pz + PLAYER_RADIUS > box.minZ &&
        pz - PLAYER_RADIUS < box.maxZ
      );
    }

    function moveWithCollisions(dx, dz, dt) {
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

      const prevY = pos.y;
      const curH = isCrouching ? 1.25 : PLAYER_HEIGHT;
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

        if (vy <= 0 && prevY >= b.maxY - 0.16 && nextY <= b.maxY) {
          nextY = b.maxY;
          vy = 0;
          onGround = true;
        } else if (vy > 0 && prevY + curH <= b.minY + 0.14 && nextY + curH >= b.minY) {
          nextY = b.minY - curH;
          vy = 0;
        }
      }
      pos.y = nextY;
    }

    // --- SYNCHRO POSITION FIREBASE ---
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
        shield: Math.round(myShield),
        alive: myAlive,
        crouch: isCrouching,
        drawing: isCharging ? Math.round(currentCharge * 100) / 100 : 0,
        ts: Date.now()
      });
    }

    // --- RAMASSAGE DU LOOT ---
    function isPickupAvailable(pk, nowDate) {
      if (!pk) return false;
      if (!pk.taken) return true;
      return mode === "dm" && pk.respawnAt > 0 && nowDate >= pk.respawnAt;
    }

    function collectPickup(pk, nowPerf) {
      const nowDate = Date.now();
      if (pk.type === "shield" && myShield >= MAX_SHIELD) return;

      localPickupLock.set(pk.id, nowPerf + 1200);
      const respawnAt = mode === "dm" ? nowDate + PICKUP_RESPAWN_DM_MS : 0;

      // Mise à jour optimiste locale
      pk.taken = true;
      pk.respawnAt = respawnAt;

      ctx.updateData(`pickups/${pk.id}`, {
        taken: true,
        respawnAt,
        takenBy: ctx.myId
      });

      fx.pickup(pk.type);

      if (pk.type === "shield") {
        myShield = Math.min(MAX_SHIELD, myShield + MAX_SHIELD);
        updateHpHud();
        syncMyState(true);
        showToast("🛡️ SHIELD +50 RAMASSÉ !", "#38bdf8");
      } else if (pk.type === "speed") {
        speedBoostUntil = nowPerf + BUFF_DURATION_MS;
        updateBuffsHud(nowPerf);
        showToast("⚡ BONUS VITESSE (12s) !", "#22c55e");
      } else if (pk.type === "damage") {
        dmgBoostUntil = nowPerf + BUFF_DURATION_MS;
        updateBuffsHud(nowPerf);
        showToast("🔥 DÉGÂTS x2 (12s) !", "#f97316");
      }
    }

    // --- ANNEAU D'IMPACT VISUEL ---
    function spawnImpactRing(point, normal, colorHex, big = false) {
      const geo = new THREE.RingGeometry(big ? 0.14 : 0.08, big ? 0.34 : 0.2, 20);
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      const n = normal ? normal.clone().normalize() : new THREE.Vector3(0, 1, 0);
      mesh.position.copy(point).addScaledVector(n, 0.04);
      mesh.lookAt(mesh.position.clone().add(n));
      scene.add(mesh);
      impactRings.push({ mesh, bornAt: performance.now(), duration: big ? 4500 : 2800 });
    }

    // --- TIR À L'ARC ---
    function fireArrow(charge) {
      const now = Date.now();
      if (now - lastShotTime < 260) return;
      lastShotTime = now;

      const hasDmgBoost = performance.now() < dmgBoostUntil;
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      const origin = camera.position.clone().addScaledVector(dir, 0.45);
      const speed = 22 + charge * 48;
      const baseDmg = Math.round(20 + charge * 55);
      const dmg = hasDmgBoost ? baseDmg * 2 : baseDmg;
      const shotId = `s_${ctx.myId}_${now}_${Math.random().toString(36).slice(2, 5)}`;

      const shotData = {
        id: shotId,
        ownerId: ctx.myId,
        ownerName: ctx.myPseudo,
        color: hasDmgBoost ? "#f97316" : ctx.myColor,
        boosted: hasDmgBoost,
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
      fx.bowShoot(charge, hasDmgBoost);
      ctx.setData(`shots/${shotId}`, shotData);
    }

    function spawnArrowLocal(s) {
      if (seenShots.has(s.id)) return;
      seenShots.add(s.id);

      const mesh = createArrowMesh(s.color, Boolean(s.boosted));
      mesh.position.set(s.x, s.y, s.z);
      scene.add(mesh);

      const startVec = new THREE.Vector3(s.x, s.y, s.z);
      const trailPoints = [startVec.clone(), startVec.clone()];
      const trailGeo = new THREE.BufferGeometry().setFromPoints(trailPoints);
      const trailMat = new THREE.LineBasicMaterial({
        color: s.boosted ? 0xf97316 : (s.color || 0xffffff),
        transparent: true,
        opacity: 0.94
      });
      const trailLine = new THREE.Line(trailGeo, trailMat);
      scene.add(trailLine);

      activeArrows.push({
        id: s.id,
        ownerId: s.ownerId,
        ownerName: s.ownerName,
        color: s.boosted ? "#f97316" : (s.color || "#facc15"),
        boosted: Boolean(s.boosted),
        dmg: s.dmg || 35,
        mesh,
        trailLine,
        trailPoints,
        originPos: startVec.clone(),
        pos: startVec.clone(),
        vel: new THREE.Vector3(s.vx, s.vy, s.vz),
        stuck: false,
        stuckAt: 0,
        bornAt: performance.now()
      });
    }

    // --- BOMBE DE PEINTURE LIBRE ---
    function placePaintDotMesh(key, d) {
      if (paintMeshes.has(key)) {
        const old = paintMeshes.get(key);
        if (old.userData.ts === d.ts) return;
        scene.remove(old);
        paintMeshes.delete(key);
      }
      const cIdx = Math.abs(Number(d.c) || 0) % paintDotMats.length;
      const mesh = new THREE.Mesh(paintDotGeo, paintDotMats[cIdx]);
      const normal = new THREE.Vector3(d.nx, d.ny, d.nz).normalize();
      const p = new THREE.Vector3(d.x, d.y, d.z).addScaledVector(normal, 0.025 + (d.o2 || 0));
      mesh.position.copy(p);
      mesh.lookAt(p.clone().add(normal));
      mesh.rotateZ(d.rot || 0);
      mesh.userData.ts = d.ts;
      scene.add(mesh);
      paintMeshes.set(key, mesh);
    }

    function trySprayContinuous(nowPerf) {
      if (!myAlive || !isLocked || matchEnded) return;
      if (nowPerf - lastPaintTime < 55) return;

      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      raycaster.far = 9.5;
      const hits = raycaster.intersectObjects(taggableMeshes, false);
      if (hits.length === 0) return;

      const hit = hits[0];
      if (lastPaintPos && nowPerf - lastPaintTime < 350 && hit.point.distanceTo(lastPaintPos) < 0.14) {
        return;
      }

      lastPaintTime = nowPerf;
      lastPaintPos = hit.point.clone();
      fx.sprayTick();

      const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
      const slot = paintSlot % MAX_PAINT_DOTS_PER_PLAYER;
      paintSlot++;
      const key = `${ctx.myId}_${slot}`;
      const dotData = {
        c: paintColorIdx,
        x: Math.round(hit.point.x * 100) / 100,
        y: Math.round(hit.point.y * 100) / 100,
        z: Math.round(hit.point.z * 100) / 100,
        nx: Math.round(normal.x * 1000) / 1000,
        ny: Math.round(normal.y * 1000) / 1000,
        nz: Math.round(normal.z * 1000) / 1000,
        rot: Math.round(Math.random() * 628) / 100,
        o2: (slot % 10) * 0.0015,
        ts: Date.now()
      };

      placePaintDotMesh(key, dotData);
      ctx.setData(`paint/${key}`, dotData);
    }

    function syncPaintFromFirebase(paintObj) {
      const data = paintObj || {};
      const keysSet = new Set(Object.keys(data));
      for (const [k, mesh] of paintMeshes.entries()) {
        if (!keysSet.has(k)) {
          scene.remove(mesh);
          paintMeshes.delete(k);
        }
      }
      for (const [k, d] of Object.entries(data)) {
        placePaintDotMesh(k, d);
      }
    }

    // --- DÉGÂTS (SHIELD ABSORBE LES FLÈCHES AVANT LA VIE ; LA TEMPÊTE TAPE LA VIE) ---
    function applyDamageToMe(dmg, fromId, fromName, headshot, bypassShield = false) {
      if (!myAlive || matchEnded) return;

      let remaining = dmg;
      let absorbedByShield = false;
      if (!bypassShield && myShield > 0) {
        const absorbed = Math.min(myShield, remaining);
        myShield = Math.max(0, myShield - absorbed);
        remaining -= absorbed;
        absorbedByShield = true;
      }

      if (remaining > 0) {
        myHp = Math.max(0, myHp - remaining);
      }

      flashHurt(absorbedByShield && remaining === 0);
      fx.hurt(absorbedByShield && remaining === 0);
      updateHpHud();

      if (myHp <= 0) {
        myAlive = false;
        myShield = 0;
        speedBoostUntil = 0;
        dmgBoostUntil = 0;
        isCharging = false;
        isAiming = false;
        isCrouching = false;
        currentCharge = 0;
        hudChargeWrap.classList.remove("show");
        aimVignette.classList.remove("show");
        hudCrosshair.classList.remove("aiming");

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
          specMode = "follow";
          cycleSpectatorTarget(1);
          showToast(`💀 Éliminé ! Mode Spectateur activé`, "#00d4ff");
        }
        updateHpHud();
      }
      syncMyState(true);
    }

    // --- SYNCHRO FIREBASE ---
    function handleStateUpdate(st) {
      if (!st) return;

      const pStates = st.playersState || {};
      const connected = ctx.getPlayers();
      const aliveIds = [];

      Object.entries(st.roster || {}).forEach(([pid, info]) => {
        const ps = pStates[pid];
        const isOnline = Boolean(connected[pid]);
        if (ps && ps.alive && isOnline) aliveIds.push(pid);

        if (pid === ctx.myId) return;

        if (!ps || !ps.alive || !isOnline) {
          if (remoteMeshes.has(pid)) remoteMeshes.get(pid).visible = false;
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
        rMesh.userData.crouching = Boolean(ps.crouch);
        rMesh.userData.hp = ps.hp ?? 100;
        rMesh.userData.shield = ps.shield ?? 0;
        rMesh.userData.tag.userData.updateStats(ps.hp ?? 100, ps.shield ?? 0);
      });

      // Synchronisation de l'état des loots
      const remotePickups = st.pickups || {};
      for (const [id, remotePk] of Object.entries(remotePickups)) {
        if (pickupStates.has(id)) {
          const cur = pickupStates.get(id);
          cur.taken = Boolean(remotePk.taken);
          cur.respawnAt = remotePk.respawnAt || 0;
        }
      }

      currentAliveIds = aliveIds;
      if (!myAlive) updateSpectatorHud();

      if (mode === "br") {
        hudModeInfo.textContent = `🏹 BATTLE ROYALE • ${aliveIds.length} survivant${aliveIds.length > 1 ? "s" : ""}`;
      } else {
        hudModeInfo.textContent = `🏹 MATCH À MORT • ${aliveIds.length} en arène`;
      }

      if (mode === "br" && ctx.isHost() && st.phase === "playing") {
        const totalRoster = Object.keys(st.roster || {}).length;
        if (totalRoster >= 2 && aliveIds.length <= 1) {
          ctx.updateData("", {
            phase: "ended",
            winnerId: aliveIds[0] || null
          });
        }
      }

      Object.values(st.shots || {}).forEach((s) => {
        if (Date.now() - (s.ts || 0) < 10000) spawnArrowLocal(s);
      });

      Object.values(st.hits || {}).forEach((h) => {
        if (seenHits.has(h.id)) return;
        seenHits.add(h.id);
        if (h.toId === ctx.myId && Date.now() - (h.ts || 0) < 6000) {
          applyDamageToMe(h.dmg, h.fromId, h.fromName, h.headshot, false);
        }
      });

      syncPaintFromFirebase(st.paint);

      const kfList = Object.values(st.killfeed || {}).sort((a, b) => (b.ts || 0) - (a.ts || 0));
      const myKills = kfList.filter((k) => k.killerId === ctx.myId && k.victimId !== ctx.myId).length;
      hudKillsPill.textContent = `🎯 Kills : ${myKills}`;

      hudKillfeed.innerHTML = kfList.slice(0, 5).map((k) => `
        <div class="killfeed-item">
          ${ctx.esc(k.killerName)} ${k.headshot ? "🎯💥" : "🏹"} ${ctx.esc(k.victimName)}
        </div>
      `).join("");

      if (st.phase === "ended" && !matchEnded) {
        matchEnded = true;
        isAiming = false;
        isCharging = false;
        if (document.pointerLockElement) {
          try { document.exitPointerLock(); } catch {}
        }
      }
      syncHostOverlayControls(st);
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
        isAiming = false;
        currentCharge = 0;
        hudChargeWrap.classList.remove("show");
        aimVignette.classList.remove("show");
        hudCrosshair.classList.remove("aiming");
        Object.keys(keys).forEach((k) => { keys[k] = false; });
      }
    };

    const onMouseMove = (e) => {
      if (!isLocked) return;
      // En mode visée (clic droit), la sensibilité diminue proportionnellement au zoom
      const aimFactor = isAiming ? (camera.fov / 75) * 0.72 : 1.0;
      const factor = 0.0018 * sensitivity * aimFactor;
      yaw -= e.movementX * factor;
      pitch -= e.movementY * factor;
      pitch = Math.max(-Math.PI / 2 + 0.08, Math.min(Math.PI / 2 - 0.08, pitch));
    };

    const onMouseDown = (e) => {
      if (!isLocked || matchEnded) return;

      if (!myAlive && (mode === "br" || !amInRoster)) {
        if (e.button === 0) cycleSpectatorTarget(1);
        else if (e.button === 2) cycleSpectatorTarget(-1);
        return;
      }

      if (!myAlive) return;
      if (e.button === 0) {
        isCharging = true;
        chargeStart = performance.now();
      } else if (e.button === 2) {
        isAiming = true;
      }
    };

    const onMouseUp = (e) => {
      if (e.button === 2) {
        isAiming = false;
      }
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

      // Annuler une flèche bandée (R)
      if (e.code === "KeyR" && !e.repeat && isCharging) {
        isCharging = false;
        currentCharge = 0;
        hudChargeWrap.classList.remove("show");
      }

      if (e.code === "KeyY" && !e.repeat) {
        paintColorIdx = (paintColorIdx + 1) % PAINT_COLORS.length;
        updatePaintHud();
        showToast(`🎨 Couleur bombe : ${PAINT_COLORS[paintColorIdx].name}`, PAINT_COLORS[paintColorIdx].hex);
      }

      if (e.code === "KeyC" && !e.repeat && myAlive) {
        isCrouching = !isCrouching;
        updateHpHud();
      }

      if (e.code === "KeyF" && !e.repeat && !myAlive && (mode === "br" || !amInRoster)) {
        if (specMode === "follow") {
          specMode = "free";
          pos.copy(camera.position).add(new THREE.Vector3(0, -EYE_STAND, 0));
          updateSpectatorHud();
        } else {
          cycleSpectatorTarget(1);
        }
      }
    };

    const onKeyUp = (e) => {
      keys[e.code] = false;
      if (e.code === "KeyT") lastPaintPos = null;
    };

    const onResize = () => {
      if (!hostEl.clientWidth || !hostEl.clientHeight) return;
      camera.aspect = hostEl.clientWidth / hostEl.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    };

    const triggerQuickRematch = () => {
      if (!ctx.isHost()) return;
      startMatch(mode, latestState?.storm?.durationSec || hostStormDuration);
    };
    const triggerGoSetup = () => {
      if (!ctx.isHost()) return;
      ctx.setData("", { phase: "setup" });
    };

    playBtn.addEventListener("click", requestLock);
    ovRematchBtn.addEventListener("click", triggerQuickRematch);
    ovSetupBtn.addEventListener("click", triggerGoSetup);
    toolbarRematchBtn.addEventListener("click", triggerQuickRematch);
    toolbarSetupBtn.addEventListener("click", triggerGoSetup);

    renderer.domElement.addEventListener("click", () => { if (!isLocked && !matchEnded) requestLock(); });
    sensSlider.addEventListener("input", () => {
      sensitivity = parseFloat(sensSlider.value) || 1.3;
      localStorage.setItem("dplus_fps_sens", String(sensitivity));
    });
    root.querySelector("#fps-fullscreen")?.addEventListener("click", () => {
      if (!document.fullscreenElement) wrap.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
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
      const nowDate = Date.now();

      if (mode === "dm" && amInRoster && !myAlive && respawnAt > 0 && now >= respawnAt) {
        const sp = SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
        pos.set(sp.x, sp.y, sp.z);
        vy = 0;
        yaw = sp.yaw;
        pitch = 0;
        myHp = 100;
        myShield = 0;
        myAlive = true;
        isCrouching = false;
        respawnAt = 0;
        updateHpHud();
        syncMyState(true);
      }

      const hasSpeedBoost = now < speedBoostUntil;
      const hasDmgBoost = now < dmgBoostUntil;
      updateBuffsHud(now);

      const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
      const strafe = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);

      const fxVec = -Math.sin(yaw);
      const fzVec = -Math.cos(yaw);
      const rxVec = Math.cos(yaw);
      const rzVec = -Math.sin(yaw);

      let mx = fxVec * fwd + rxVec * strafe;
      let mz = fzVec * fwd + rzVec * strafe;
      const mLen = Math.hypot(mx, mz);
      if (mLen > 0) { mx /= mLen; mz /= mLen; }

      if (myAlive) {
        const speedMult = hasSpeedBoost ? 1.45 : 1.0;
        const baseSpeed = (isCrouching ? 4.2 : ((isCharging || isAiming) ? 4.5 : ((keys.ShiftLeft || keys.ShiftRight) ? 10.2 : 7.6))) * speedMult;
        if (keys.Space && onGround) {
          vy = 9.2;
          onGround = false;
          isCrouching = false;
          updateHpHud();
        }
        moveWithCollisions(mx * baseSpeed * dt, mz * baseSpeed * dt, dt);

        if (now - lastJumpPadTime > 420) {
          for (const pad of jumpPads) {
            if (Math.hypot(pos.x - pad.x, pos.z - pad.z) <= pad.radius && Math.abs(pos.y - pad.y) <= 0.85) {
              vy = pad.power;
              onGround = false;
              lastJumpPadTime = now;
              fx.jumpPad(pad.isSuper);
              break;
            }
          }
        }

        const targetEye = isCrouching ? EYE_CROUCH : EYE_STAND;
        currentEyeHeight += (targetEye - currentEyeHeight) * Math.min(1, dt * 14);
        camera.position.set(pos.x, pos.y + currentEyeHeight, pos.z);
        camera.rotation.y = yaw;
        camera.rotation.x = pitch;

        if (keys.KeyT) {
          trySprayContinuous(now);
        }
      } else {
        const followTarget = (specMode === "follow" && specTargetId) ? remoteMeshes.get(specTargetId) : null;
        if (followTarget && followTarget.visible) {
          const anchor = followTarget.position.clone().add(new THREE.Vector3(0, 2.2, 0));
          const camDist = 5.4;
          const ox = Math.sin(yaw) * Math.cos(pitch) * camDist;
          const oy = -Math.sin(pitch) * camDist;
          const oz = Math.cos(yaw) * Math.cos(pitch) * camDist;
          camera.position.set(
            Math.max(-ARENA_HALF + 1, Math.min(ARENA_HALF - 1, anchor.x + ox)),
            Math.max(1.2, anchor.y + oy),
            Math.max(-ARENA_HALF + 1, Math.min(ARENA_HALF - 1, anchor.z + oz))
          );
          camera.lookAt(anchor);
        } else {
          const flySpeed = 16;
          pos.x = Math.max(-ARENA_HALF, Math.min(ARENA_HALF, pos.x + mx * flySpeed * dt));
          pos.z = Math.max(-ARENA_HALF, Math.min(ARENA_HALF, pos.z + mz * flySpeed * dt));
          if (keys.Space) pos.y = Math.min(36, pos.y + flySpeed * dt);
          if (keys.ShiftLeft || keys.ShiftRight) pos.y = Math.max(1.0, pos.y - flySpeed * dt);
          camera.position.set(pos.x, pos.y + EYE_STAND, pos.z);
          camera.rotation.y = yaw;
          camera.rotation.x = pitch;
        }
      }

      // Animation & détection de ramassage des loots
      for (const [id, pk] of pickupStates.entries()) {
        const mesh = pickupMeshes.get(id);
        if (!mesh) continue;
        const avail = isPickupAvailable(pk, nowDate);
        mesh.visible = avail;
        if (!avail) continue;

        mesh.userData.core.rotation.y += dt * 2.1;
        mesh.userData.core.position.y = mesh.userData.baseY + Math.sin(now * 0.004 + pk.x) * 0.16;

        if (myAlive && !matchEnded && (localPickupLock.get(id) || 0) < now) {
          const distXZ = Math.hypot(pos.x - pk.x, pos.z - pk.z);
          const distY = Math.abs((pos.y + 0.9) - (pk.y + 0.95));
          if (distXZ <= 1.45 && distY <= 1.55) {
            collectPickup(pk, now);
          }
        }
      }

      if (isCharging && myAlive) {
        currentCharge = Math.min(1, (now - chargeStart) / 850);
        hudChargeWrap.classList.add("show");
        hudChargeFill.style.width = `${Math.round(currentCharge * 100)}%`;
      } else {
        currentCharge = 0;
      }

      // Zoom combiné Clic Droit (visée) + Tension d'arc
      const aimingActive = myAlive && isAiming;
      aimVignette.classList.toggle("show", aimingActive);
      hudCrosshair.classList.toggle("aiming", aimingActive);

      let targetFov = 75;
      if (aimingActive) {
        targetFov = 42 - currentCharge * 10; // Zoom 42° -> 32° en visant
      } else if (myAlive && isCharging) {
        targetFov = 75 - currentCharge * 13;
      } else if (myAlive && hasSpeedBoost && mLen > 0) {
        targetFov = 82; // Effet sensation vitesse
      }
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 13);
      camera.updateProjectionMatrix();

      const spread = aimingActive
        ? Math.round(5 - currentCharge * 3)
        : Math.round(10 - currentCharge * 6);
      chTop.style.transform = `translate(-50%, ${-spread}px)`;
      chBot.style.transform = `translate(-50%, ${spread}px)`;
      chLeft.style.transform = `translate(${-spread}px, -50%)`;
      chRight.style.transform = `translate(${spread}px, -50%)`;

      const walkBob = (myAlive && onGround && mLen > 0 && !aimingActive) ? Math.sin(now * 0.012) * 0.014 : 0;
      fpBow.userData.setDraw(currentCharge, aimingActive, hasDmgBoost);
      fpBow.position.y += walkBob;

      // Tempête Battle Royale (tape directement la vie)
      if (mode === "br" && stormWall && latestState?.storm) {
        const s = latestState.storm;
        const elapsed = Math.max(0, (nowDate - (latestState.startTime || nowDate)) / 1000);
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
            applyDamageToMe(8, "storm", "La Tempête", false, true);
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
        let diff = rMesh.userData.targetYaw - rMesh.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        rMesh.rotation.y += diff * Math.min(1, dt * 14);

        const targetScaleY = rMesh.userData.crouching ? 0.72 : 1.0;
        rMesh.scale.y += (targetScaleY - rMesh.scale.y) * Math.min(1, dt * 14);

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

      // Anneaux d'impact
      for (let i = impactRings.length - 1; i >= 0; i--) {
        const r = impactRings[i];
        const age = now - r.bornAt;
        if (age >= r.duration) {
          scene.remove(r.mesh);
          r.mesh.geometry.dispose();
          r.mesh.material.dispose();
          impactRings.splice(i, 1);
        } else {
          const t = age / r.duration;
          r.mesh.material.opacity = 1 - t;
          const sc = 1 + t * 0.45;
          r.mesh.scale.set(sc, sc, 1);
        }
      }

      // Physique & traînées des flèches
      for (let i = activeArrows.length - 1; i >= 0; i--) {
        const a = activeArrows[i];
        if (now - a.bornAt > 20000) {
          scene.remove(a.mesh);
          if (a.trailLine) {
            scene.remove(a.trailLine);
            a.trailLine.geometry.dispose();
            a.trailLine.material.dispose();
          }
          activeArrows.splice(i, 1);
          continue;
        }

        if (a.stuck) {
          if (a.trailLine) {
            const stuckAge = now - a.stuckAt;
            if (stuckAge > 1600) {
              scene.remove(a.trailLine);
              a.trailLine.geometry.dispose();
              a.trailLine.material.dispose();
              a.trailLine = null;
            } else {
              a.trailLine.material.opacity = 0.9 * (1 - stuckAge / 1600);
            }
          }
          continue;
        }

        const prevPos = a.pos.clone();
        a.vel.y -= ARROW_GRAVITY * dt;
        a.pos.addScaledVector(a.vel, dt);

        if (a.trailLine) {
          a.trailPoints.push(a.pos.clone());
          if (a.trailPoints.length > 18) a.trailPoints.shift();
          a.trailLine.geometry.dispose();
          a.trailLine.geometry = new THREE.BufferGeometry().setFromPoints(a.trailPoints);
        }

        const seg = a.pos.clone().sub(prevPos);
        const segLen = seg.length();
        if (segLen < 0.0001) continue;
        const segDir = seg.clone().divideScalar(segLen);

        raycaster.set(prevPos, segDir);
        raycaster.far = segLen + 0.08;
        const wallHits = raycaster.intersectObjects(taggableMeshes, false);
        const wallHit = wallHits.length > 0 ? wallHits[0] : null;
        const maxCheckDist = wallHit ? wallHit.distance : segLen;

        let hitSomething = false;
        if (a.ownerId === ctx.myId) {
          for (const [pid, rMesh] of remoteMeshes.entries()) {
            if (!rMesh.visible) continue;
            const rp = rMesh.position;
            const scaleY = rMesh.scale.y || 1;

            const headCenter = new THREE.Vector3(rp.x, rp.y + 1.62 * scaleY, rp.z);
            const tHead = Math.max(0, Math.min(maxCheckDist, headCenter.clone().sub(prevPos).dot(segDir)));
            const closestHead = prevPos.clone().addScaledVector(segDir, tHead);

            const bodyCenter = new THREE.Vector3(rp.x, rp.y + 0.9 * scaleY, rp.z);
            const tBody = Math.max(0, Math.min(maxCheckDist, bodyCenter.clone().sub(prevPos).dot(segDir)));
            const closestBody = prevPos.clone().addScaledVector(segDir, tBody);

            const isHead = closestHead.distanceTo(headCenter) <= 0.46;
            const isBody = !isHead &&
              Math.hypot(closestBody.x - rp.x, closestBody.z - rp.z) <= 0.58 &&
              closestBody.y >= rp.y && closestBody.y <= rp.y + 1.45 * scaleY;

            if (isHead || isBody) {
              const finalDmg = isHead ? Math.round(a.dmg * 1.65) : a.dmg;
              const distM = Math.round(a.originPos.distanceTo(closestHead));
              triggerHitmarker(isHead);
              if (isHead) {
                showToast(`🎯 HEADSHOT ${distM}m ! -${finalDmg}${a.boosted ? " 🔥" : ""}`, "#ef4444");
              } else if (a.boosted) {
                showToast(`🔥 DÉGÂTS x2 ! -${finalDmg}`, "#f97316");
              }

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
              if (a.trailLine) {
                scene.remove(a.trailLine);
                a.trailLine.geometry.dispose();
                a.trailLine.material.dispose();
              }
              activeArrows.splice(i, 1);
              hitSomething = true;
              break;
            }
          }
          if (hitSomething) continue;

          for (const tz of targetZones) {
            const tc = new THREE.Vector3(tz.x, tz.y, tz.z);
            const tProj = Math.max(0, Math.min(maxCheckDist, tc.clone().sub(prevPos).dot(segDir)));
            const closest = prevPos.clone().addScaledVector(segDir, tProj);
            const dCenter = closest.distanceTo(tc);
            if (dCenter <= tz.r) {
              const bullseye = dCenter <= 0.34;
              const distM = Math.round(a.originPos.distanceTo(closest));
              triggerHitmarker(bullseye);
              showToast(
                bullseye ? `🎯 PLEIN MILLE ! (${distM}m • ${a.dmg} dmg)` : `🏹 Cible touchée ! (${distM}m • ${a.dmg} dmg)`,
                bullseye ? "#facc15" : "#22c55e"
              );
              a.stuck = true;
              a.stuckAt = now;
              a.mesh.position.copy(closest);
              a.mesh.lookAt(closest.clone().add(a.vel));
              spawnImpactRing(closest, segDir.clone().negate(), bullseye ? "#facc15" : "#22c55e", true);
              hitSomething = true;
              break;
            }
          }
          if (hitSomething) continue;
        }

        if (wallHit || a.pos.y <= 0.04) {
          a.stuck = true;
          a.stuckAt = now;
          const isGlass = Boolean(wallHit?.object?.userData?.isGlass);
          const impactPoint = wallHit ? wallHit.point : new THREE.Vector3(a.pos.x, 0.04, a.pos.z);
          const impactNormal = wallHit
            ? wallHit.face.normal.clone().transformDirection(wallHit.object.matrixWorld)
            : new THREE.Vector3(0, 1, 0);
          a.mesh.position.copy(impactPoint);
          a.mesh.lookAt(impactPoint.clone().add(a.vel));
          spawnImpactRing(impactPoint, impactNormal, isGlass ? "#38bdf8" : a.color, isGlass);
          if (a.ownerId === ctx.myId) {
            if (isGlass) {
              fx.glassHit();
              showToast("🪟 Bloqué par la vitre !", "#38bdf8");
            } else {
              fx.thud();
            }
          }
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
        paintDotGeo.dispose();
        paintDotTex.dispose();
        paintDotMats.forEach((m) => m.dispose());
        renderer.dispose();
        scene.clear();
      }
    };
  }

  // --- ÉCRAN DE CONFIGURATION ---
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
          <span class="br-key"><strong>C</strong> Accroupir</span>
          <span class="br-key"><strong>Clic G</strong> Arc</span>
          <span class="br-key"><strong>Clic D</strong> Viser / Zoom</span>
          <span class="br-key"><strong>R</strong> Annuler tir</span>
          <span class="br-key"><strong>T / Y</strong> Bombe libre</span>
        </div>

        ${isHost ? `
          <h3 style="color:#ffb703;">Choisis le mode de l'arène 3D (${nbPlayers} joueur${nbPlayers > 1 ? "s" : ""})</h3>

          <div class="br-mode-row">
            <button type="button" class="br-mode-btn ${hostMode === "dm" ? "active" : ""}" data-mode="dm">
              <strong>🏹 Échauffement / Match à mort</strong>
              <small>Réapparition auto (3s), loots qui réapparaissent toutes les 25s, vitres et tags libres.</small>
            </button>
            <button type="button" class="br-mode-btn ${hostMode === "br" ? "active" : ""}" data-mode="br">
              <strong>🌪️ Battle Royale (2+ joueurs)</strong>
              <small>Une vie, 7 loots uniques (🛡️ Shield, ⚡ Vitesse, 🔥 Dégâts x2), tempête et mode Spectateur.</small>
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
            <p class="subtitle" style="margin-top:6px;">L'hôte prépare l'arène 3D (loots, hauteurs, vitres pare-flèches et visée zoom).</p>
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
      root.querySelector("#br-launch")?.addEventListener("click", () => startMatch());
    }
  }

  if (ctx.onPlayersChange) {
    ctx.onPlayersChange(() => {
      if (!latestState || !latestState.phase || latestState.phase === "setup") {
        renderSetup();
      } else if (engine) {
        engine.onStateUpdate(latestState);
      }
    });
  }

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
