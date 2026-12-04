import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";
import {
  WEAPONS,
  WEAPON_BY_ID,
  createArticulatedZombie,
  animateZombieMesh,
  createFirstPersonWeaponRig
} from "../estetik/zombies_models.js";
import { MAPS, buildZombieMap } from "../estetik/zombies_maps.js";

// --- PARAMÈTRES GÉNÉRAUX ---
const PLAYER_RADIUS = 0.50;
const PLAYER_HEIGHT = 1.78;
const EYE_STAND = 1.54;
const EYE_CROUCH = 1.02;
const EYE_DOWN = 0.52;
const STEP_HEIGHT = 0.55;
const GRAVITY = 22;
const MAX_ACTIVE_ZOMBIES = 16;
const BLEEDOUT_MS = 25000;
const MAX_REPAIR_PTS_PER_WAVE = 120;

const DROP_META = {
  maxammo: { label: "📦 MUNITIONS MAX",   color: "#facc15", hex: 0xfacc15 },
  insta:   { label: "💀 MORT INSTANTANÉE", color: "#ef4444", hex: 0xef4444 },
  double:  { label: "✨ DOUBLE POINTS",    color: "#38bdf8", hex: 0x38bdf8 },
  nuke:    { label: "☢️ BOMBE NUCLÉAIRE",  color: "#22c55e", hex: 0x22c55e }
};

function createLabelSprite(text, borderCol, bg = "rgba(10,14,26,0.92)") {
  const c = document.createElement("canvas");
  c.width = 320; c.height = 66;
  const g = c.getContext("2d");
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(8, 8, 304, 50, 12); g.fill();
  g.strokeStyle = borderCol; g.lineWidth = 4; g.stroke();
  g.fillStyle = "#ffffff"; g.font = "900 20px 'Segoe UI', sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 160, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(2.5, 0.52, 1);
  return sp;
}

function createAvatarFaceTexture(avatarUrl, name, color) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = color || "#fb5607"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#ffffff"; g.font = "900 54px sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText((name || "?").slice(0, 2).toUpperCase(), 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (avatarUrl && avatarUrl.startsWith("data:image/png;base64,")) {
    const img = new Image();
    img.onload = () => { g.clearRect(0, 0, 128, 128); g.drawImage(img, 0, 0, 128, 128); tex.needsUpdate = true; };
    img.src = avatarUrl;
  }
  return tex;
}

function createRemotePlayerMesh(info) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: info.color || "#fb5607" });
  const pantsMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.24), pantsMat);
  legL.position.set(-0.15, 0.34, 0);
  const legR = legL.clone(); legR.position.x = 0.15;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.34), bodyMat);
  torso.position.set(0, 1.02, 0);
  const faceTex = createAvatarFaceTexture(info.avatar, info.name, info.color);
  const sideMat = new THREE.MeshLambertMaterial({ color: info.color || "#334155" });
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), [sideMat, sideMat, sideMat, sideMat, sideMat, new THREE.MeshBasicMaterial({ map: faceTex })]);
  head.position.set(0, 1.6, 0);
  const tag = createLabelSprite(info.name, info.color);
  tag.position.y = 2.3;
  const helpTag = createLabelSprite("🆘 À TERRE — [E] RÉANIMER", "#ef4444", "rgba(60,10,10,0.94)");
  helpTag.position.y = 1.65;
  helpTag.visible = false;
  g.add(legL, legR, torso, head, tag, helpTag);
  g.userData = { legL, legR, helpTag, targetPos: new THREE.Vector3(), targetYaw: 0, status: "alive", phase: 0 };
  return g;
}

// --- BRUITAGES WEB AUDIO ---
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
    countdownBeep(isGo = false) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(isGo ? 880 : 520, now);
      g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.25 : 0.14));
      o.connect(g); g.connect(a.destination); o.start(now); o.stop(now + (isGo ? 0.27 : 0.15));
    },
    shoot(w) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      if (w.special === "ray" || w.special === "chain" || w.special === "vortex") {
        const osc = a.createOscillator(), g = a.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(w.special === "vortex" ? 240 : 880, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.16);
        g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        osc.connect(g); g.connect(a.destination); osc.start(now); osc.stop(now + 0.18);
      } else {
        const dur = w.pel > 1 || w.splash ? 0.16 : 0.08;
        const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        const src = a.createBufferSource(); src.buffer = buf;
        const flt = a.createBiquadFilter(); flt.type = "lowpass";
        flt.frequency.setValueAtTime(w.dmg > 120 ? 1100 : 2200, now);
        const g = a.createGain();
        g.gain.setValueAtTime(w.dmg > 120 ? 0.28 : 0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(flt); flt.connect(g); g.connect(a.destination);
        src.start(now); src.stop(now + dur + 0.01);
      }
    },
    hit(head) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const osc = a.createOscillator(), g = a.createGain();
      osc.type = head ? "sine" : "triangle";
      osc.frequency.setValueAtTime(head ? 1250 : 620, now);
      osc.frequency.exponentialRampToValueAtTime(head ? 1750 : 340, now + 0.07);
      g.gain.setValueAtTime(0.14, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(g); g.connect(a.destination); osc.start(now); osc.stop(now + 0.09);
    },
    buy() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      [523, 659, 784].forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = "triangle"; o.frequency.setValueAtTime(f, now + i * 0.06);
        g.gain.setValueAtTime(0.18, now + i * 0.06); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.15);
        o.connect(g); g.connect(a.destination); o.start(now + i * 0.06); o.stop(now + i * 0.06 + 0.16);
      });
    },
    repairPlank() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "square"; o.frequency.setValueAtTime(210, now); o.frequency.exponentialRampToValueAtTime(85, now + 0.09);
      g.gain.setValueAtTime(0.2, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      o.connect(g); g.connect(a.destination); o.start(now); o.stop(now + 0.11);
    },
    woodBreak() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const buf = a.createBuffer(1, Math.floor(a.sampleRate * 0.12), a.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = a.createBufferSource(); src.buffer = buf;
      const flt = a.createBiquadFilter(); flt.type = "bandpass"; flt.frequency.setValueAtTime(750, now);
      const g = a.createGain(); g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      src.connect(flt); flt.connect(g); g.connect(a.destination); src.start(now); src.stop(now + 0.13);
    },
    wave() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      [140, 175, 130].forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = "sawtooth"; o.frequency.setValueAtTime(f, now + i * 0.22);
        g.gain.setValueAtTime(0.14, now + i * 0.22); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.22 + 0.35);
        o.connect(g); g.connect(a.destination); o.start(now + i * 0.22); o.stop(now + i * 0.22 + 0.36);
      });
    },
    hurt() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(135, now); o.frequency.exponentialRampToValueAtTime(45, now + 0.2);
      g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      o.connect(g); g.connect(a.destination); o.start(now); o.stop(now + 0.22);
    },
    knife() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const buf = a.createBuffer(1, Math.floor(a.sampleRate * 0.12), a.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = a.createBufferSource(); src.buffer = buf;
      const flt = a.createBiquadFilter(); flt.type = "bandpass"; flt.frequency.setValueAtTime(2400, now);
      const g = a.createGain(); g.gain.setValueAtTime(0.24, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      src.connect(flt); flt.connect(g); g.connect(a.destination); src.start(now); src.stop(now + 0.13);
    }
  };
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  let latestState = null;
  let allRecords = {};
  let currentMatchId = null;
  let engine = null;

  container.innerHTML = `
    <style>
      .zm-fs-shell { display: flex; flex-direction: column; gap: 12px; width: 100%; }
      .zm-fs-shell:fullscreen { background: #05070e; padding: 12px 16px; overflow-y: auto; }
      .zm-fs-shell:fullscreen .zm-wrap { height: calc(100vh - 68px); min-height: 0; border-radius: 10px; }
      #zm-root { display: flex; flex-direction: column; gap: 14px; width: 100%; }
      .zm-card { display: flex; flex-direction: column; gap: 14px; }
      .zm-map-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
      .zm-map-btn {
        padding: 14px; border-radius: 12px; text-align: left;
        background: rgba(12, 16, 30, 0.92); border: 1.5px solid rgba(255,255,255,0.16);
        color: #f8fafc; transition: 0.15s;
      }
      .zm-map-btn.active {
        border-color: #fb5607; background: rgba(251, 86, 7, 0.18);
        box-shadow: 0 0 18px rgba(251, 86, 7, 0.3);
      }
      .zm-map-btn strong { display: block; font-size: 1rem; margin-bottom: 4px; }
      .zm-map-btn small { color: #94a3b8; font-size: 0.8rem; }

      .zm-records-box {
        background: rgba(8, 12, 24, 0.85); border: 1px solid rgba(255, 183, 3, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px;
      }
      .zm-rec-row {
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
        font-size: 0.84rem; padding: 6px 10px; border-radius: 8px;
        background: rgba(255,255,255,0.04);
      }

      .zm-toolbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
      .zm-keys { display: flex; flex-wrap: wrap; gap: 6px; font-size: 0.76rem; color: #cbd5e1; }
      .zm-key { padding: 3px 8px; border-radius: 7px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16); }
      .zm-key strong { color: #ffb703; }

      .zm-wrap {
        position: relative; width: 100%; height: 68vh; min-height: 460px;
        border-radius: 16px; overflow: hidden; background: #070a12;
        border: 2px solid rgba(255,255,255,0.2); user-select: none;
      }
      .zm-canvas-host { width: 100%; height: 100%; }
      .zm-canvas-host canvas { display: block; width: 100%; height: 100%; }

      .zm-hud { position: absolute; inset: 0; pointer-events: none; font-family: 'Segoe UI', system-ui, sans-serif; }

      .zm-aim-vig {
        position: absolute; inset: 0;
        background: radial-gradient(circle at center, transparent 50%, rgba(0,0,0,0.62) 100%);
        opacity: 0; transition: opacity 0.1s;
      }
      .zm-aim-vig.show { opacity: 1; }
      .zm-hurt-vig {
        position: absolute; inset: 0;
        box-shadow: inset 0 0 110px rgba(220, 38, 38, 0.9);
        opacity: 0; transition: opacity 0.15s;
      }
      .zm-hurt-vig.show { opacity: 1; }

      .zm-crosshair {
        position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
        width: 28px; height: 28px;
      }
      .zm-ch-dot {
        position: absolute; top: 50%; left: 50%; width: 4px; height: 4px;
        background: #ffffff; border-radius: 50%; transform: translate(-50%, -50%);
        box-shadow: 0 0 3px #000;
      }
      .zm-ch-l { position: absolute; background: #ffffff; box-shadow: 0 0 3px #000; }
      .zm-crosshair.aiming .zm-ch-dot, .zm-crosshair.aiming .zm-ch-l { background: #facc15; }
      .zm-hitm {
        position: absolute; top: 50%; left: 50%; width: 24px; height: 24px;
        transform: translate(-50%, -50%) scale(0.8); opacity: 0; transition: 0.1s;
      }
      .zm-hitm.show { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
      .zm-hitm::before, .zm-hitm::after {
        content: ""; position: absolute; top: 50%; left: 50%; width: 22px; height: 3px; background: #fff;
      }
      .zm-hitm.crit::before, .zm-hitm.crit::after { background: #ef4444; }
      .zm-hitm::before { transform: translate(-50%, -50%) rotate(45deg); }
      .zm-hitm::after { transform: translate(-50%, -50%) rotate(-45deg); }

      .zm-sb {
        position: absolute; top: 12px; left: 12px;
        background: rgba(10, 14, 24, 0.84); backdrop-filter: blur(5px);
        border: 1px solid rgba(255,255,255,0.2); border-radius: 12px;
        padding: 9px 12px; min-width: 225px; display: flex; flex-direction: column; gap: 6px;
      }
      .zm-wave-row {
        display: flex; justify-content: space-between; align-items: baseline; gap: 8px;
        border-bottom: 1px solid rgba(255,255,255,0.12); padding-bottom: 5px;
      }
      .zm-wave-num { font-size: 1.35rem; font-weight: 900; color: #ef4444; text-shadow: 0 0 10px rgba(239,68,68,0.6); }
      .zm-sb-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 0.78rem; font-weight: 700; padding: 2px 5px; border-radius: 5px;
      }
      .zm-sb-row.me { background: rgba(0, 212, 255, 0.16); }
      .zm-sb-pts { color: #facc15; font-weight: 900; }

      .zm-buffs {
        position: absolute; top: 12px; left: 50%; transform: translateX(-50%);
        display: flex; gap: 8px; flex-wrap: wrap; justify-content: center;
      }
      .zm-buff-pill {
        padding: 5px 12px; border-radius: 99px; font-size: 0.82rem; font-weight: 900;
        background: rgba(15, 23, 42, 0.9); border: 1.5px solid var(--bc); box-shadow: 0 0 12px var(--bc);
      }

      .zm-prompt {
        position: absolute; bottom: 112px; left: 50%; transform: translateX(-50%);
        background: rgba(10, 14, 26, 0.92); color: #f8fafc;
        border: 1.5px solid #facc15; border-radius: 11px; padding: 8px 16px;
        font-size: 0.92rem; font-weight: 800; text-align: center;
        display: none; flex-direction: column; gap: 5px; min-width: 250px;
      }
      .zm-prompt.show { display: flex; }
      .zm-prog-bar { width: 100%; height: 8px; background: rgba(255,255,255,0.18); border-radius: 99px; overflow: hidden; }
      .zm-prog-fill { height: 100%; width: 0%; background: #38bdf8; }

      .zm-toast {
        position: absolute; top: 21%; left: 50%; transform: translateX(-50%);
        background: rgba(10, 14, 26, 0.9); color: #facc15;
        padding: 7px 16px; border-radius: 99px; font-weight: 900; font-size: 0.96rem;
        border: 1px solid rgba(250, 204, 21, 0.55); opacity: 0; transition: opacity 0.18s;
      }
      .zm-toast.show { opacity: 1; }

      .zm-bottom-left {
        position: absolute; bottom: 14px; left: 14px;
        background: rgba(10, 14, 26, 0.86); padding: 10px 14px; border-radius: 12px;
        border: 1px solid rgba(255,255,255,0.2); min-width: 210px;
        display: flex; flex-direction: column; gap: 6px;
      }
      .zm-hp-bar { width: 100%; height: 10px; background: rgba(255,255,255,0.16); border-radius: 99px; overflow: hidden; }
      .zm-hp-fill { height: 100%; width: 100%; background: #22c55e; transition: width 0.1s; }
      .zm-perks-row { display: flex; gap: 5px; flex-wrap: wrap; min-height: 22px; }
      .zm-perk-ic {
        font-size: 0.78rem; font-weight: 800; padding: 2px 7px; border-radius: 6px;
        background: rgba(255,255,255,0.1); border: 1px solid var(--pc);
      }

      .zm-bottom-right {
        position: absolute; bottom: 14px; right: 14px;
        background: rgba(10, 14, 26, 0.88); padding: 10px 14px; border-radius: 12px;
        border: 1px solid rgba(255,255,255,0.2); min-width: 245px; text-align: right;
        display: flex; flex-direction: column; gap: 4px;
      }
      .zm-wname { font-size: 0.98rem; font-weight: 900; color: #f8fafc; }
      .zm-wname.pap { color: #e879f9; text-shadow: 0 0 10px rgba(232,121,249,0.6); }
      .zm-ammo { font-size: 1.55rem; font-weight: 900; color: #facc15; line-height: 1.1; }
      .zm-slots { display: flex; justify-content: flex-end; gap: 6px; font-size: 0.74rem; color: #94a3b8; }
      .zm-slot-pill { padding: 2px 7px; border-radius: 6px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); }
      .zm-slot-pill.active { border-color: #00d4ff; color: #ffffff; background: rgba(0,212,255,0.16); }

      .zm-overlay {
        position: absolute; inset: 0; background: rgba(6, 9, 18, 0.78); backdrop-filter: blur(5px);
        display: flex; align-items: center; justify-content: center; padding: 20px; z-index: 5;
      }
      .zm-overlay.hidden { display: none; }
      .zm-ov-box {
        background: rgba(14, 19, 34, 0.96); border: 1.5px solid rgba(255,255,255,0.22);
        border-radius: 16px; padding: 22px 26px; max-width: 490px; width: 100%;
        display: flex; flex-direction: column; gap: 12px; text-align: center;
      }

      /* Compte à rebours 3, 2, 1 avant relance */
      .zm-rematch-cd {
        position: absolute; inset: 0; z-index: 15; pointer-events: none;
        background: rgba(5, 7, 15, 0.65); backdrop-filter: blur(4px);
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
      }
      .zm-rematch-cd.hidden { display: none; }
      .zm-cd-label {
        font-size: 1.05rem; font-weight: 900; letter-spacing: 2px; color: #ffb703;
        text-shadow: 0 2px 12px #000;
      }
      .zm-cd-num {
        font-size: 5.5rem; font-weight: 900; line-height: 1; color: #ef4444;
        text-shadow: 0 0 32px rgba(239, 68, 68, 0.85), 0 4px 16px #000;
        animation: zmCdPop 0.4s ease-out;
      }
      @keyframes zmCdPop {
        from { transform: scale(1.45); opacity: 0.35; }
        to { transform: scale(1); opacity: 1; }
      }
    </style>
    <div id="zm-fs-shell" class="zm-fs-shell"><div id="zm-root"></div></div>
  `;

  const fsShell = container.querySelector("#zm-fs-shell");
  const root = container.querySelector("#zm-root");

  function toggleFullscreen() {
    if (!document.fullscreenElement) fsShell.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  function getSelectedMapId() {
    const id = latestState?.lobbyMap;
    return MAPS[id] ? id : "urbain";
  }

  function destroyEngine() {
    if (engine) { engine.destroy(); engine = null; }
  }

  async function startMatch(overrideMapId = null) {
    if (!ctx.isHost()) return;
    const mapId = overrideMapId && MAPS[overrideMapId] ? overrideMapId : getSelectedMapId();
    const currentPlayers = Object.values(ctx.getPlayers());
    if (currentPlayers.length < 1) return;

    const spawnList = [
      { x: 5.0, y: 0, z: 12.0, yaw: 0 },
      { x: 2.5, y: 0, z: 12.0, yaw: 0 },
      { x: 7.5, y: 0, z: 12.0, yaw: 0 },
      { x: 5.0, y: 0, z: 9.0,  yaw: 0 },
      { x: 2.5, y: 0, z: 9.0,  yaw: 0 },
      { x: 7.5, y: 0, z: 9.0,  yaw: 0 }
    ];

    const roster = {};
    const playersState = {};
    const stats = {};
    currentPlayers.forEach((p, i) => {
      const sp = spawnList[i % spawnList.length];
      roster[p.id] = { id: p.id, name: p.name, color: p.color, avatar: p.avatar || "" };
      playersState[p.id] = {
        x: sp.x, y: sp.y, z: sp.z, yaw: sp.yaw,
        hp: 100, maxHp: 100, status: "alive", downAt: 0, ts: Date.now()
      };
      stats[p.id] = { points: 500, kills: 0, downs: 0, revives: 0 };
    });

    const waveTotal = 6 + (currentPlayers.length - 1) * 3;
    await ctx.setData("", {
      matchId: Date.now(),
      phase: "playing",
      mapId,
      lobbyMap: mapId,
      rematchAt: 0,
      rematchMapId: null,
      wave: 1,
      waveTotal,
      waveSpawned: 0,
      waveKilled: 0,
      nextWaveAt: 0,
      instaUntil: 0,
      doubleUntil: 0,
      maxAmmoPulse: 0,
      unlockedDoors: {},
      barricades: { bar_1: 5, bar_2: 5, bar_3: 5, bar_4: 5, bar_5: 5, bar_6: 5 },
      roster,
      playersState,
      stats,
      zombies: null,
      zHits: null,
      drops: null,
      tracers: null,
      revives: null
    });
  }

  // --- MOTEUR ZOMBIES 3D ---
  function startZombieEngine(initialState) {
    destroyEngine();
    const fx = createAudioFX();
    const mapId = MAPS[initialState.mapId] ? initialState.mapId : "urbain";
    const mapCfg = MAPS[mapId];
    const amInRoster = Boolean(initialState.roster?.[ctx.myId]);
    const myInit = initialState.playersState?.[ctx.myId] || { x: 5, y: 0, z: 12 };

    root.innerHTML = `
      <div class="zm-toolbar">
        <div class="zm-keys">
          <span class="zm-key"><strong>ZQSD</strong> Bouger / Échelle</span>
          <span class="zm-key"><strong>Clic G / D</strong> Tirer / Viser</span>
          <span class="zm-key"><strong>Molette / 1-2</strong> Armes</span>
          <span class="zm-key"><strong>R</strong> Recharger</span>
          <span class="zm-key"><strong>E</strong> Acheter / Réparer / Réanimer</span>
          <span class="zm-key"><strong>V</strong> Cut 🔪</span>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" id="zm-fullscreen" class="btn-ghost btn-mini">⛶ Plein écran</button>
          <button type="button" id="zm-tb-rematch" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">🔄 Relancer (3-2-1)</button>
          <button type="button" id="zm-tb-setup" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">🗺️ Cartes</button>
        </div>
      </div>

      <div class="zm-wrap">
        <div id="zm-canvas-host" class="zm-canvas-host"></div>

        <div class="zm-hud">
          <div id="zm-aim-vig" class="zm-aim-vig"></div>
          <div id="zm-hurt-vig" class="zm-hurt-vig"></div>

          <div class="zm-sb" id="zm-sb"></div>
          <div class="zm-buffs" id="zm-buffs"></div>

          <div class="zm-crosshair" id="zm-ch">
            <div class="zm-ch-dot"></div>
            <div class="zm-ch-l" style="width:2px;height:7px;left:50%;top:0;transform:translateX(-50%);"></div>
            <div class="zm-ch-l" style="width:2px;height:7px;left:50%;bottom:0;transform:translateX(-50%);"></div>
            <div class="zm-ch-l" style="height:2px;width:7px;top:50%;left:0;transform:translateY(-50%);"></div>
            <div class="zm-ch-l" style="height:2px;width:7px;top:50%;right:0;transform:translateY(-50%);"></div>
          </div>
          <div class="zm-hitm" id="zm-hitm"></div>

          <div class="zm-toast" id="zm-toast"></div>
          <div class="zm-prompt" id="zm-prompt">
            <span id="zm-prompt-txt"></span>
            <div id="zm-prog-bar" class="zm-prog-bar hidden"><div id="zm-prog-fill" class="zm-prog-fill"></div></div>
          </div>

          <div class="zm-bottom-left">
            <div style="display:flex;justify-content:space-between;font-size:0.82rem;font-weight:800;">
              <span id="zm-hp-lbl">❤️ SANTÉ</span>
              <span id="zm-hp-txt">100 / 100</span>
            </div>
            <div class="zm-hp-bar"><div id="zm-hp-fill" class="zm-hp-fill"></div></div>
            <div id="zm-perks-row" class="zm-perks-row"></div>
          </div>

          <div class="zm-bottom-right">
            <div id="zm-wname" class="zm-wname">M1911</div>
            <div id="zm-ammo" class="zm-ammo">8 / 64</div>
            <div id="zm-slots" class="zm-slots"></div>
          </div>
        </div>

        <div id="zm-overlay" class="zm-overlay">
          <div class="zm-ov-box">
            <h2 id="zm-ov-title" style="color:#ffb703;">🧟 ${ctx.esc(mapCfg.icon + " " + mapCfg.name)}</h2>
            <p id="zm-ov-sub" style="color:#cbd5e1; font-size:0.88rem;">
              Surveille les <strong>🪵 barricades (5 planches)</strong>, répare-les avec <strong>E</strong>, grimpe sur les toits via les <strong>🪜 échelles</strong> et tire tes <strong>33 armes</strong> dans la Boîte Mystère !
            </p>
            <div id="zm-ov-recap" class="hidden" style="background:rgba(255,255,255,0.05);border-radius:10px;padding:10px;text-align:left;font-size:0.84rem;"></div>
            <label id="zm-sens-row" style="display:flex;align-items:center;justify-content:space-between;gap:10px;color:#f8fafc;font-size:0.84rem;">
              Sensibilité souris :
              <input id="zm-sens" type="range" min="0.5" max="3.0" step="0.1" value="${localStorage.getItem("dplus_fps_sens") || "1.3"}" style="width:160px;padding:0;" />
            </label>
            <button type="button" id="zm-play-btn" class="btn-primary">CLIQUE POUR SURVIVRE</button>
            <button type="button" id="zm-ov-rematch" class="btn-primary hidden">🔄 REJOUER (3-2-1)</button>
            <button type="button" id="zm-ov-setup" class="btn-ghost hidden">🗺️ Changer de carte</button>
          </div>
        </div>

        <div id="zm-rematch-cd" class="zm-rematch-cd hidden">
          <div class="zm-cd-label">🔄 NOUVELLE SURVIE DANS</div>
          <div id="zm-cd-num" class="zm-cd-num">3</div>
        </div>
      </div>
    `;

    const hostEl = root.querySelector("#zm-canvas-host");
    const overlay = root.querySelector("#zm-overlay");
    const ovTitle = root.querySelector("#zm-ov-title");
    const ovSub = root.querySelector("#zm-ov-sub");
    const ovRecap = root.querySelector("#zm-ov-recap");
    const sensRow = root.querySelector("#zm-sens-row");
    const sensSlider = root.querySelector("#zm-sens");
    const playBtn = root.querySelector("#zm-play-btn");
    const ovRematch = root.querySelector("#zm-ov-rematch");
    const ovSetup = root.querySelector("#zm-ov-setup");
    const tbRematch = root.querySelector("#zm-tb-rematch");
    const tbSetup = root.querySelector("#zm-tb-setup");
    const rematchCdEl = root.querySelector("#zm-rematch-cd");
    const rematchCdNum = root.querySelector("#zm-cd-num");

    const aimVig = root.querySelector("#zm-aim-vig");
    const hurtVig = root.querySelector("#zm-hurt-vig");
    const hudSb = root.querySelector("#zm-sb");
    const hudBuffs = root.querySelector("#zm-buffs");
    const hudCh = root.querySelector("#zm-ch");
    const hudHitm = root.querySelector("#zm-hitm");
    const hudToast = root.querySelector("#zm-toast");
    const hudPrompt = root.querySelector("#zm-prompt");
    const hudPromptTxt = root.querySelector("#zm-prompt-txt");
    const hudProgBar = root.querySelector("#zm-prog-bar");
    const hudProgFill = root.querySelector("#zm-prog-fill");
    const hudHpLbl = root.querySelector("#zm-hp-lbl");
    const hudHpTxt = root.querySelector("#zm-hp-txt");
    const hudHpFill = root.querySelector("#zm-hp-fill");
    const hudPerks = root.querySelector("#zm-perks-row");
    const hudWname = root.querySelector("#zm-wname");
    const hudAmmo = root.querySelector("#zm-ammo");
    const hudSlots = root.querySelector("#zm-slots");

    // --- SCÈNE THREE.JS + MAP ESTETIK ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(mapCfg.sky);
    scene.fog = new THREE.Fog(mapCfg.fog, mapCfg.fogNear || 16, mapCfg.fogFar || 66);

    const camera = new THREE.PerspectiveCamera(75, hostEl.clientWidth / hostEl.clientHeight, 0.1, 160);
    camera.rotation.order = "YXZ";
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    hostEl.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(mapCfg.ambientSky, mapCfg.ambientGround, 1.25));
    const dirLight = new THREE.DirectionalLight(mapCfg.sunCol, mapCfg.sunInt || 0.65);
    dirLight.position.set(22, 36, 18);
    scene.add(dirLight);

    const builtMap = buildZombieMap(scene, mapId);
    const {
      mapBounds, colliders, worldMeshes, doorObjects,
      barricadeObjects, stations, ladders, navNodes, animatedProps
    } = builtMap;

    const navNodeById = new Map(navNodes.map((n) => [n.id, n]));

    // Armes 1re personne (33 modèles 3D uniques)
    const fpGun = createFirstPersonWeaponRig();
    camera.add(fpGun);

    function makeWeaponSlot(wId, pap = false) {
      const def = WEAPON_BY_ID[wId] || WEAPONS[0];
      const magMax = pap ? Math.ceil(def.mag * 1.5) : def.mag;
      const resMax = pap ? Math.ceil(def.res * 1.5) : def.res;
      return { id: def.id, pap, ammo: magMax, reserve: resMax, magMax, resMax };
    }

    let weaponSlots = [makeWeaponSlot("m1911", false)];
    let activeSlot = 0;
    const curSlot = () => weaponSlots[activeSlot] || weaponSlots[0];
    const curDef = () => WEAPON_BY_ID[curSlot().id] || WEAPONS[0];

    // --- ÉTAT DU JOUEUR LOCAL ---
    const pos = new THREE.Vector3(myInit.x ?? 5, myInit.y ?? 0, myInit.z ?? 12);
    let vy = 0, yaw = myInit.yaw || 0, pitch = 0, onGround = true, isCrouching = false, curEye = EYE_STAND;
    let myHp = 100, myMaxHp = 100, myStatus = amInRoster ? "alive" : "dead";
    let downAt = 0, lastHitAt = 0, invulnUntil = 0;
    let myPoints = 500, myKills = 0, myDowns = 0, myRevives = 0;
    let repairPtsThisWave = 0;
    let perks = { revive: false, jugg: false, double: false, speed: false, stamina: false };
    let soloRevivesUsed = 0;

    let sensitivity = parseFloat(sensSlider.value) || 1.3;
    let isLocked = false, isAiming = false, isLeftDown = false, matchEnded = false;
    let lastFireAt = 0, reloadUntil = 0, reloadDur = 1000, gunRecoil = 0, flashUntil = 0;
    let knifeProg = 0, lastKnifeAt = 0;
    let lastMaxAmmoPulse = 0, lastSeenWave = 1, lastNetSync = 0, lastHostSimSync = 0;
    let reviveHoldTime = 0, reviveTargetId = null;
    let repairHoldTime = 0, repairTargetId = null, isRepairingNow = false;
    let recordSaved = false;

    // Compte à rebours 3-2-1 de relance
    let rematchAt = 0, rematchMapId = null, rematchFired = false, lastCdShown = null;

    // État barricades local (miroir de Firebase)
    const barricadeCounts = { bar_1: 5, bar_2: 5, bar_3: 5, bar_4: 5, bar_5: 5, bar_6: 5 };

    const keys = {};
    const remoteMeshes = new Map();
    const zombieMeshes = new Map();
    const dropMeshes = new Map();
    const tracersFX = [];
    const explosionsFX = [];
    const seenTracers = new Set();
    const seenZHits = new Set();
    const seenRevives = new Set();
    const raycaster = new THREE.Raycaster();

    // Simulation horde (Hôte uniquement)
    const hostZombies = new Map();
    let hostWave = 1, hostWaveTotal = initialState.waveTotal || 6, hostWaveSpawned = 0, hostWaveKilled = 0;
    let hostNextSpawnAt = performance.now() + 2000, hostNextWaveAt = 0;

    let toastTimer = null, hitmTimer = null, hurtTimer = null;
    function showToast(msg, col = "#facc15") {
      hudToast.textContent = msg; hudToast.style.color = col;
      hudToast.classList.add("show");
      clearTimeout(toastTimer); toastTimer = setTimeout(() => hudToast.classList.remove("show"), 1900);
    }
    function triggerHitm(crit) {
      hudHitm.classList.toggle("crit", crit); hudHitm.classList.add("show");
      fx.hit(crit);
      clearTimeout(hitmTimer); hitmTimer = setTimeout(() => hudHitm.classList.remove("show"), 140);
    }
    function flashHurt() {
      hurtVig.classList.add("show");
      clearTimeout(hurtTimer); hurtTimer = setTimeout(() => hurtVig.classList.remove("show"), 260);
    }

    function updateWeaponUI() {
      const s = curSlot(), d = curDef();
      fpGun.userData.applyWeapon(d, s.pap);
      hudWname.textContent = `${s.pap ? "✨ " : ""}${d.name}${s.pap ? " PaP" : ""} (${d.cat})`;
      hudWname.classList.toggle("pap", s.pap);
      hudAmmo.textContent = performance.now() < reloadUntil ? "RECHARGEMENT..." : `${s.ammo} / ${s.reserve}`;
      hudAmmo.style.color = s.ammo <= Math.ceil(s.magMax * 0.25) ? "#ef4444" : "#facc15";
      hudSlots.innerHTML = weaponSlots.map((sl, i) => {
        const wd = WEAPON_BY_ID[sl.id];
        return `<span class="zm-slot-pill ${i === activeSlot ? "active" : ""}">[${i + 1}] ${ctx.esc(wd.name)}${sl.pap ? " ✨" : ""}</span>`;
      }).join("");
    }

    function updateHpPerksUI() {
      myMaxHp = perks.jugg ? 250 : 100;
      if (myStatus === "down") {
        const rem = Math.max(0, Math.ceil((BLEEDOUT_MS - (Date.now() - downAt)) / 1000));
        hudHpLbl.textContent = `🆘 À TERRE (${rem}s)`;
        hudHpTxt.textContent = "RAMPANT";
        hudHpFill.style.width = `${(rem / 25) * 100}%`;
        hudHpFill.style.background = "#ef4444";
      } else if (myStatus === "dead") {
        hudHpLbl.textContent = "💀 SPECTATEUR";
        hudHpTxt.textContent = "Prochaine manche";
        hudHpFill.style.width = "0%";
      } else {
        hudHpLbl.textContent = isCrouching ? "🥷 ACCROUPI" : "❤️ SANTÉ";
        hudHpTxt.textContent = `${Math.round(myHp)} / ${myMaxHp}`;
        hudHpFill.style.width = `${Math.max(0, Math.min(100, (myHp / myMaxHp) * 100))}%`;
        hudHpFill.style.background = myHp > myMaxHp * 0.5 ? "#22c55e" : (myHp > myMaxHp * 0.25 ? "#f59e0b" : "#ef4444");
      }
      const pList = [];
      if (perks.revive) pList.push(`<span class="zm-perk-ic" style="--pc:#38bdf8;">💙 Revive</span>`);
      if (perks.jugg) pList.push(`<span class="zm-perk-ic" style="--pc:#ef4444;">❤️ 250 HP</span>`);
      if (perks.double) pList.push(`<span class="zm-perk-ic" style="--pc:#f97316;">🔥 Dégâts x2</span>`);
      if (perks.speed) pList.push(`<span class="zm-perk-ic" style="--pc:#10b981;">🔄 Recharge</span>`);
      if (perks.stamina) pList.push(`<span class="zm-perk-ic" style="--pc:#22c55e;">⚡ Vitesse</span>`);
      hudPerks.innerHTML = pList.join("");
    }

    function syncMyStats() {
      if (!amInRoster) return;
      ctx.updateData(`stats/${ctx.myId}`, {
        points: Math.round(myPoints), kills: myKills, downs: myDowns, revives: myRevives
      });
    }

    function addPoints(amount) {
      const mult = (latestState?.doubleUntil || 0) > Date.now() ? 2 : 1;
      myPoints += Math.round(amount * mult);
      syncMyStats();
    }

    function spendPoints(cost) {
      if (myPoints < cost) { showToast(`❌ Pas assez de points (${cost} pts requis)`, "#ef4444"); return false; }
      myPoints -= cost;
      syncMyStats();
      return true;
    }

    function syncMyPose(force = false) {
      if (!amInRoster || matchEnded) return;
      const now = performance.now();
      if (!force && now - lastNetSync < 75) return;
      lastNetSync = now;
      ctx.updateData(`playersState/${ctx.myId}`, {
        x: Math.round(pos.x * 100) / 100,
        y: Math.round(pos.y * 100) / 100,
        z: Math.round(pos.z * 100) / 100,
        yaw: Math.round(yaw * 1000) / 1000,
        hp: Math.round(myHp), maxHp: myMaxHp, status: myStatus, downAt, ts: Date.now()
      });
    }

    function switchWeapon(idx) {
      if (weaponSlots.length < 2) return;
      const next = (idx + weaponSlots.length) % weaponSlots.length;
      if (next === activeSlot) return;
      activeSlot = next;
      reloadUntil = 0;
      updateWeaponUI();
    }

    function startReload() {
      const s = curSlot(), d = curDef();
      if (performance.now() < reloadUntil || s.ammo >= s.magMax || s.reserve <= 0) return;
      reloadDur = (perks.speed ? d.rel * 0.5 : d.rel) * 1000;
      reloadUntil = performance.now() + reloadDur;
      updateWeaponUI();
    }

    function spawnTracer(from, to, color) {
      const geo = new THREE.BufferGeometry().setFromPoints([from.clone(), to.clone()]);
      const mat = new THREE.LineBasicMaterial({ color: color || "#facc15", transparent: true, opacity: 0.95 });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      tracersFX.push({ line, bornAt: performance.now(), dur: 110 });
    }

    function spawnExplosion(pt, radius, color) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(1, 12, 10),
        new THREE.MeshBasicMaterial({ color: color || "#f97316", transparent: true, opacity: 0.72 })
      );
      m.position.copy(pt); m.scale.set(0.3, 0.3, 0.3);
      scene.add(m);
      explosionsFX.push({ mesh: m, radius, bornAt: performance.now(), dur: 320 });
    }

    // --- TIR HITSCAN ---
    function sendZombieDamage(zId, dmg, headshot, special, pullPos = null) {
      const hid = `zh_${ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      ctx.setData(`zHits/${hid}`, {
        id: hid, zId, fromId: ctx.myId, dmg: Math.round(dmg),
        headshot: Boolean(headshot), special: special || null,
        px: pullPos ? Math.round(pullPos.x * 10) / 10 : null,
        pz: pullPos ? Math.round(pullPos.z * 10) / 10 : null,
        ts: Date.now()
      });
    }

    function fireWeapon() {
      const nowPerf = performance.now();
      if (!isLocked || matchEnded || myStatus === "dead" || nowPerf < reloadUntil || isRepairingNow) return;

      const isDowned = myStatus === "down";
      const s = curSlot();
      const d = isDowned ? WEAPON_BY_ID.m1911 : curDef();
      const rpm = d.rpm * (perks.double ? 1.2 : 1.0);
      if (nowPerf - lastFireAt < (60000 / rpm)) return;

      if (!isDowned) {
        if (s.ammo <= 0) { startReload(); return; }
        s.ammo--;
        updateWeaponUI();
        if (s.ammo === 0 && s.reserve > 0) setTimeout(startReload, 120);
      }

      lastFireAt = nowPerf;
      gunRecoil = 1.0;
      flashUntil = nowPerf + 55;
      fpGun.userData.triggerShotFlip();
      fx.shoot(d);

      const insta = (latestState?.instaUntil || 0) > Date.now();
      const baseDmg = insta ? 9999 : d.dmg * (s.pap && !isDowned ? 2.2 : 1.0) * (perks.double ? 2.0 : 1.0);
      const maxRange = d.range || 80;
      const spread = isAiming ? d.spr * 0.35 : d.spr;
      const origin = camera.position.clone();
      const baseDir = new THREE.Vector3();
      camera.getWorldDirection(baseDir);

      let firstEnd = null;
      const damagedThisShot = new Set();

      for (let p = 0; p < (d.pel || 1); p++) {
        const dir = baseDir.clone();
        dir.x += (Math.random() - 0.5) * spread * 2;
        dir.y += (Math.random() - 0.5) * spread * 2;
        dir.z += (Math.random() - 0.5) * spread * 2;
        dir.normalize();

        raycaster.set(origin, dir);
        raycaster.far = maxRange;
        const wHits = raycaster.intersectObjects(worldMeshes, false);
        const wallDist = wHits.length > 0 ? wHits[0].distance : maxRange;
        const endPt = origin.clone().addScaledVector(dir, wallDist);
        if (!firstEnd) firstEnd = endPt;

        const hits = [];
        for (const [zid, zm] of zombieMeshes.entries()) {
          if (!zm.visible) continue;
          const zp = zm.position;
          const sc = zm.userData.isBoss ? 1.46 : 1.0;
          const bodyC = new THREE.Vector3(zp.x, zp.y + 1.0 * sc, zp.z);
          const headC = new THREE.Vector3(zp.x, zp.y + 1.62 * sc, zp.z);
          const tB = bodyC.clone().sub(origin).dot(dir);
          if (tB < 0 || tB > wallDist) continue;
          const dHead = origin.clone().addScaledVector(dir, Math.max(0, headC.clone().sub(origin).dot(dir))).distanceTo(headC);
          const dBody = origin.clone().addScaledVector(dir, tB).distanceTo(bodyC);
          if (dHead <= 0.42 * sc) hits.push({ zid, dist: tB, head: true, pt: headC });
          else if (dBody <= 0.65 * sc) hits.push({ zid, dist: tB, head: false, pt: bodyC });
        }
        hits.sort((a, b) => a.dist - b.dist);

        const maxTargets = d.pierce || 1;
        let hitPt = endPt;
        for (let hIdx = 0; hIdx < Math.min(maxTargets, hits.length); hIdx++) {
          const h = hits[hIdx];
          hitPt = h.pt;
          const dmg = h.head ? baseDmg * 1.85 : baseDmg;
          triggerHitm(h.head || Boolean(d.special));
          if (!damagedThisShot.has(h.zid)) {
            damagedThisShot.add(h.zid);
            addPoints(10);
          }
          sendZombieDamage(h.zid, dmg, h.head, d.special);

          if (d.special === "chain") {
            let chainCount = 0;
            for (const [ozId, ozm] of zombieMeshes.entries()) {
              if (!ozm.visible || ozId === h.zid || chainCount >= 5) continue;
              const op = ozm.position.clone().add(new THREE.Vector3(0, 1.1, 0));
              if (op.distanceTo(h.pt) <= 8.5) {
                spawnTracer(h.pt, op, "#38bdf8");
                sendZombieDamage(ozId, baseDmg * 0.9, false, "chain");
                chainCount++;
              }
            }
          }
        }

        if (d.splash) {
          spawnExplosion(hitPt, d.splash * 0.55, d.tr);
          for (const [ozId, ozm] of zombieMeshes.entries()) {
            if (!ozm.visible) continue;
            const op = ozm.position.clone().add(new THREE.Vector3(0, 1.0, 0));
            const dist = op.distanceTo(hitPt);
            if (dist <= d.splash) {
              const factor = Math.max(0.4, 1 - dist / (d.splash + 1));
              triggerHitm(d.special === "vortex");
              sendZombieDamage(ozId, baseDmg * factor, false, d.special, d.special === "vortex" ? hitPt : null);
            }
          }
        }

        const gunOrigin = origin.clone().addScaledVector(dir, 0.7).add(new THREE.Vector3(0, -0.15, 0));
        spawnTracer(gunOrigin, hitPt, s.pap ? "#e879f9" : d.tr);
      }

      if (firstEnd && Math.random() < (d.rpm > 700 ? 0.35 : 0.9)) {
        const tid = `t_${ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 4)}`;
        ctx.setData(`tracers/${tid}`, {
          id: tid, fromId: ctx.myId,
          x1: Math.round(origin.x * 10) / 10, y1: Math.round((origin.y - 0.15) * 10) / 10, z1: Math.round(origin.z * 10) / 10,
          x2: Math.round(firstEnd.x * 10) / 10, y2: Math.round(firstEnd.y * 10) / 10, z2: Math.round(firstEnd.z * 10) / 10,
          col: s.pap ? "#e879f9" : d.tr, ts: Date.now()
        });
      }
    }

    function performKnife() {
      const nowPerf = performance.now();
      if (!isLocked || myStatus !== "alive" || matchEnded || nowPerf - lastKnifeAt < 550) return;
      lastKnifeAt = nowPerf; knifeProg = 1.0; fx.knife();
      const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
      const insta = (latestState?.instaUntil || 0) > Date.now();
      for (const [zid, zm] of zombieMeshes.entries()) {
        if (!zm.visible) continue;
        const zc = zm.position.clone().add(new THREE.Vector3(0, 1.0, 0));
        const toZ = zc.sub(camera.position);
        if (toZ.length() <= 3.3 && fwd.dot(toZ.normalize()) > 0.45) {
          triggerHitm(true);
          addPoints(15);
          sendZombieDamage(zid, insta ? 9999 : 145, true, "knife");
          break;
        }
      }
    }

    // --- INTERACTIONS [E] : RÉANIMER, RÉPARER BARRICADE, PORTES, STATIONS ---
    function findNearestInteractable() {
      if (myStatus !== "alive") return null;
      const unlocked = latestState?.unlockedDoors || {};

      // 1. Allié à terre
      for (const [pid, rm] of remoteMeshes.entries()) {
        if (rm.visible && rm.userData.status === "down") {
          if (rm.position.distanceTo(pos) <= 3.2) {
            const info = latestState?.roster?.[pid];
            return { kind: "revive", pid, name: info?.name || "Allié" };
          }
        }
      }

      // 2. Barricade à réparer (< 5 planches)
      for (const [bid, obj] of barricadeObjects.entries()) {
        const planks = barricadeCounts[bid] ?? 5;
        if (planks >= 5) continue;
        const dist = Math.hypot(pos.x - obj.def.x, pos.z - obj.def.z);
        if (dist <= 3.2 && pos.y < 1.8) {
          return { kind: "barricade", id: bid, planks, def: obj.def };
        }
      }

      // 3. Portes verrouillées
      let bestDoor = null, bestDist = 3.6;
      for (const [did, obj] of doorObjects.entries()) {
        if (unlocked[did]) continue;
        const dist = Math.hypot(pos.x - obj.def.x, pos.z - obj.def.z);
        if (dist < bestDist && pos.y < 2.2) { bestDist = dist; bestDoor = { kind: "door", def: obj.def }; }
      }
      if (bestDoor) return bestDoor;

      // 4. Stations (vérifie aussi l'altitude Y pour les machines en hauteur !)
      for (const st of stations) {
        const distXZ = Math.hypot(pos.x - st.x, pos.z - st.z);
        const distY = Math.abs(pos.y - (st.y || 0));
        if (distXZ < 3.2 && distY < 1.8) return { kind: "station", def: st };
      }
      return null;
    }

    function handleInteractTap() {
      const target = findNearestInteractable();
      if (!target || target.kind === "revive" || target.kind === "barricade") return;

      if (target.kind === "door") {
        const d = target.def;
        if (!spendPoints(d.cost)) return;
        fx.buy();
        ctx.setData(`unlockedDoors/${d.id}`, true);
        showToast(`🔓 ${d.name} débloquée !`, "#22c55e");
        return;
      }

      const st = target.def;
      if (st.type === "box") {
        if (!spendPoints(st.cost)) return;
        fx.buy();
        const heldIds = new Set(weaponSlots.map((w) => w.id));
        const pool = WEAPONS.filter((w) => w.id !== "m1911" && !heldIds.has(w.id));
        const picked = pool[Math.floor(Math.random() * pool.length)] || WEAPONS[1];
        const newSlot = makeWeaponSlot(picked.id, false);
        if (weaponSlots.length < 2) {
          weaponSlots.push(newSlot);
          activeSlot = 1;
        } else {
          weaponSlots[activeSlot] = newSlot;
        }
        reloadUntil = 0;
        updateWeaponUI();
        showToast(`🎁 BOÎTE MYSTÈRE : ${picked.name} (${picked.cat}) !`, picked.tr || "#facc15");
      } else if (st.type === "perk") {
        if (perks[st.perk]) { showToast(`✅ Tu as déjà ${st.name} !`, "#94a3b8"); return; }
        if (st.perk === "revive" && Object.keys(latestState?.roster || {}).length === 1 && soloRevivesUsed >= 3) {
          showToast("❌ Limite de 3 Quick Revive en solo atteinte", "#ef4444"); return;
        }
        if (!spendPoints(st.cost)) return;
        fx.buy();
        perks[st.perk] = true;
        if (st.perk === "jugg") { myMaxHp = 250; myHp = 250; }
        updateHpPerksUI();
        syncMyPose(true);
        showToast(`${st.icon} ${st.name} acheté !`, st.color);
      } else if (st.type === "ammo") {
        if (!spendPoints(st.cost)) return;
        fx.buy();
        weaponSlots.forEach((sl) => { sl.ammo = sl.magMax; sl.reserve = sl.resMax; });
        updateWeaponUI();
        showToast("📦 Munitions rechargées au maximum !", "#facc15");
      } else if (st.type === "pap") {
        const s = curSlot();
        if (s.pap) { showToast("✨ Cette arme est déjà Pack-a-Punch !", "#c084fc"); return; }
        if (!spendPoints(st.cost)) return;
        fx.buy();
        weaponSlots[activeSlot] = makeWeaponSlot(s.id, true);
        reloadUntil = 0;
        updateWeaponUI();
        showToast(`✨ ${curDef().name} PACK-A-PUNCH ! Dégâts x2,2 !`, "#e879f9");
      }
    }

    // --- PHYSIQUE JOUEUR 3D (ESCALIERS, BALCONS, TOITS & ÉCHELLES) ---
    function overlapsPlayerXZ(px, pz, py, box) {
      const h = isCrouching ? 1.25 : PLAYER_HEIGHT;
      if (!box.active) return false;
      if (py + h <= box.minY + 0.05) return false;
      if (py >= box.maxY - 0.02) return false;
      return (
        px + PLAYER_RADIUS > box.minX && px - PLAYER_RADIUS < box.maxX &&
        pz + PLAYER_RADIUS > box.minZ && pz - PLAYER_RADIUS < box.maxZ
      );
    }

    function findActiveLadder() {
      if (myStatus !== "alive") return null;
      for (const lad of ladders) {
        const dist = Math.hypot(pos.x - lad.x, pos.z - lad.z);
        if (dist <= 1.05 && pos.y >= lad.minY - 0.35 && pos.y <= lad.maxY + 0.15) {
          return lad;
        }
      }
      return null;
    }

    function movePlayer(dx, dz, dt, fwdInput) {
      // 1. Grimpe sur échelle interactive !
      const lad = findActiveLadder();
      if (lad && (fwdInput !== 0 || keys.Space)) {
        const climbDir = (fwdInput > 0 || keys.Space) ? 1 : -1;
        if (climbDir > 0 || pos.y > lad.minY + 0.15) {
          vy = 0;
          onGround = false;
          pos.y += climbDir * 5.2 * dt;
          // Centre légèrement sur l'échelle
          pos.x += (lad.x + lad.faceX * 0.55 - pos.x) * Math.min(1, dt * 8);
          pos.z += (lad.z + lad.faceZ * 0.55 - pos.z) * Math.min(1, dt * 8);

          if (pos.y >= lad.maxY - 0.08 && climbDir > 0) {
            // Sortie propre sur le toit / balcon !
            pos.x = lad.topX;
            pos.y = lad.maxY + 0.04;
            pos.z = lad.topZ;
            onGround = true;
          } else if (pos.y <= lad.minY) {
            pos.y = lad.minY;
            onGround = true;
          }
          return true;
        }
      }

      // 2. Déplacement X avec franchissement automatique des marches d'escalier
      let nx = pos.x + dx;
      let stepUpY = pos.y;
      for (const b of colliders) {
        if (overlapsPlayerXZ(nx, pos.z, pos.y, b)) {
          if (b.maxY - pos.y <= STEP_HEIGHT && (onGround || b.isStep)) {
            stepUpY = Math.max(stepUpY, b.maxY);
          } else {
            nx = pos.x;
            break;
          }
        }
      }
      pos.x = Math.max(mapBounds.minX, Math.min(mapBounds.maxX, nx));

      // 3. Déplacement Z avec franchissement marches
      let nz = pos.z + dz;
      for (const b of colliders) {
        if (overlapsPlayerXZ(pos.x, nz, stepUpY, b)) {
          if (b.maxY - stepUpY <= STEP_HEIGHT && (onGround || b.isStep)) {
            stepUpY = Math.max(stepUpY, b.maxY);
          } else {
            nz = pos.z;
            break;
          }
        }
      }
      pos.z = Math.max(mapBounds.minZ, Math.min(mapBounds.maxZ, nz));
      pos.y = stepUpY;

      // 4. Gravité + atterrissage sur toits / balcons / marches
      const prevY = pos.y;
      const curH = isCrouching ? 1.25 : PLAYER_HEIGHT;
      vy -= GRAVITY * dt;
      let ny = pos.y + vy * dt;
      onGround = false;

      if (ny <= 0) { ny = 0; vy = 0; onGround = true; }

      for (const b of colliders) {
        if (!b.active) continue;
        const inXZ = pos.x + PLAYER_RADIUS > b.minX && pos.x - PLAYER_RADIUS < b.maxX &&
                     pos.z + PLAYER_RADIUS > b.minZ && pos.z - PLAYER_RADIUS < b.maxZ;
        if (!inXZ) continue;

        if (vy <= 0 && prevY >= b.maxY - 0.24 && ny <= b.maxY) {
          ny = b.maxY; vy = 0; onGround = true;
        } else if (vy > 0 && prevY + curH <= b.minY + 0.16 && ny + curH >= b.minY) {
          ny = b.minY - curH; vy = 0;
        }
      }
      pos.y = ny;
      return false;
    }

    function takeZombieHit(dmg) {
      const now = Date.now();
      if (myStatus !== "alive" || matchEnded || now < invulnUntil) return;
      lastHitAt = now;
      myHp = Math.max(0, myHp - dmg);
      flashHurt(); fx.hurt();
      if (myHp <= 0) {
        myStatus = "down";
        downAt = now;
        myDowns++;
        isAiming = false;
        syncMyStats();
        const solo = Object.keys(latestState?.roster || {}).length <= 1;
        if (solo && perks.revive) {
          showToast("💙 QUICK REVIVE — Auto-réanimation en cours (4s) !", "#38bdf8");
        } else {
          showToast("🆘 TU ES À TERRE ! Un allié peut te réanimer avec [E] !", "#ef4444");
        }
      }
      updateHpPerksUI();
      syncMyPose(true);
    }

    // --- NAVIGATION PAR GRAPHE ANTI-BLOCAGE (HÔTE) ---
    function findNearestNavNode(x, y, z) {
      let best = navNodes[0], bestScore = Infinity;
      for (const n of navNodes) {
        const d = Math.hypot(n.x - x, n.z - z) + Math.abs(n.y - y) * 2.2;
        if (d < bestScore) { bestScore = d; best = n; }
      }
      return best;
    }

    function getNextPathNode(startId, goalId, unlockedDoors) {
      if (startId === goalId) return navNodeById.get(goalId);
      const queue = [startId];
      const parent = new Map([[startId, null]]);
      while (queue.length > 0) {
        const curId = queue.shift();
        if (curId === goalId) break;
        const node = navNodeById.get(curId);
        if (!node) continue;
        for (const nbId of node.links) {
          if (parent.has(nbId)) continue;
          const reqDoor = node.edgeDoors?.[nbId];
          if (reqDoor && !unlockedDoors[reqDoor]) continue;
          parent.set(nbId, curId);
          queue.push(nbId);
        }
      }
      if (!parent.has(goalId)) return null;
      let step = goalId;
      while (parent.get(step) && parent.get(step) !== startId) {
        step = parent.get(step);
      }
      return navNodeById.get(step);
    }

    function pickActiveBarricadeDef(unlockedDoors) {
      const openZones = new Set(["start"]);
      if (unlockedDoors.door_n) openZones.add("nord");
      if (unlockedDoors.door_w) openZones.add("ouest");
      if (unlockedDoors.door_e) openZones.add("est");

      const list = [];
      for (const obj of barricadeObjects.values()) {
        if (openZones.has(obj.def.zone)) list.push(obj.def);
      }
      return list[Math.floor(Math.random() * list.length)] || [...barricadeObjects.values()][0].def;
    }

    function hostTickZombies(nowPerf, dt) {
      if (!ctx.isHost() || matchEnded || !latestState) return;
      const nowDate = Date.now();
      const unlockedDoors = latestState.unlockedDoors || {};
      const pStates = latestState.playersState || {};
      const connected = ctx.getPlayers();
      const aliveTargets = Object.entries(latestState.roster || {})
        .filter(([pid]) => connected[pid] && pStates[pid]?.status === "alive")
        .map(([pid]) => ({ id: pid, x: pStates[pid].x, y: pStates[pid].y || 0, z: pStates[pid].z }));

      // Vérifie GAME OVER
      const activePlayers = Object.entries(latestState.roster || {}).filter(([pid]) => connected[pid]);
      const anyAliveOrSoloReviving = activePlayers.some(([pid]) => {
        const ps = pStates[pid];
        if (!ps) return false;
        if (ps.status === "alive") return true;
        if (activePlayers.length === 1 && ps.status === "down" && perks.revive) return true;
        return false;
      });
      if (activePlayers.length > 0 && !anyAliveOrSoloReviving) {
        triggerGameOver();
        return;
      }

      // Manche suivante
      if (hostWaveKilled >= hostWaveTotal) {
        if (!hostNextWaveAt) {
          hostNextWaveAt = nowPerf + 4200;
          ctx.updateData("", { nextWaveAt: nowDate + 4200 });
        } else if (nowPerf >= hostNextWaveAt) {
          hostWave++;
          hostWaveSpawned = 0;
          hostWaveKilled = 0;
          hostWaveTotal = 5 + hostWave * 4 + Math.max(0, activePlayers.length - 1) * 3;
          hostNextWaveAt = 0;
          hostZombies.clear();
          ctx.updateData("", {
            wave: hostWave, waveTotal: hostWaveTotal, waveSpawned: 0, waveKilled: 0,
            nextWaveAt: 0, zombies: null, zHits: null
          });
        }
        return;
      }

      // Spawn progressif DANS les cours extérieures derrière les barricades actives
      if (hostZombies.size < MAX_ACTIVE_ZOMBIES && hostWaveSpawned < hostWaveTotal && nowPerf >= hostNextSpawnAt) {
        const isBoss = (hostWave % 5 === 0) && (hostWaveSpawned === hostWaveTotal - 1);
        const barDef = pickActiveBarricadeDef(unlockedDoors);
        const baseHp = 65 + (hostWave - 1) * 38;
        const zid = `z_${hostWave}_${hostWaveSpawned}`;
        hostZombies.set(zid, {
          id: zid,
          variant: hostWaveSpawned % 2,
          barId: barDef.id,
          phase: "approach", // approach -> rip -> climb -> walk
          climbT: 0,
          ripAccum: 0,
          x: barDef.spawnPos.x + (Math.random() - 0.5) * 1.6,
          y: 0,
          z: barDef.spawnPos.z + (Math.random() - 0.5) * 1.6,
          yaw: 0,
          hp: isBoss ? Math.round(baseHp * 4.5) : baseHp,
          speed: (3.3 + Math.min(3.8, (hostWave - 1) * 0.28)) * (isBoss ? 1.12 : (0.9 + Math.random() * 0.25)),
          isBoss,
          slowUntil: 0,
          animState: "walk",
          lastCheckAt: nowPerf,
          lastCheckX: barDef.spawnPos.x,
          lastCheckZ: barDef.spawnPos.z
        });
        hostWaveSpawned++;
        hostNextSpawnAt = nowPerf + Math.max(480, 1450 - hostWave * 65);
      }

      // Mise à jour individuelle des zombies
      for (const z of hostZombies.values()) {
        const spd = z.speed * (nowDate < (z.slowUntil || 0) ? 0.32 : 1.0);
        const barObj = barricadeObjects.get(z.barId);
        const barDef = barObj?.def;

        if (z.phase === "approach" && barDef) {
          const dx = barDef.outerPos.x - z.x;
          const dz = barDef.outerPos.z - z.z;
          const dist = Math.hypot(dx, dz);
          z.yaw = Math.atan2(-dx, -dz);
          z.animState = "walk";
          if (dist <= 0.35) {
            z.x = barDef.outerPos.x;
            z.z = barDef.outerPos.z;
            z.phase = "rip";
            z.ripAccum = 0;
          } else {
            z.x += (dx / dist) * Math.min(dist, spd * dt);
            z.z += (dz / dist) * Math.min(dist, spd * dt);
          }
          continue;
        }

        if (z.phase === "rip" && barDef) {
          const planks = barricadeCounts[z.barId] ?? 5;
          const dx = barDef.x - z.x;
          const dz = barDef.z - z.z;
          z.yaw = Math.atan2(-dx, -dz);
          if (planks <= 0) {
            z.phase = "climb";
            z.climbT = 0;
            z.animState = "climb";
          } else {
            z.animState = "rip";
            z.ripAccum += dt * (nowDate < (z.slowUntil || 0) ? 0.35 : 1.0);
            const ripTime = z.isBoss ? 0.75 : 1.35;
            if (z.ripAccum >= ripTime) {
              z.ripAccum = 0;
              const nextP = Math.max(0, planks - 1);
              barricadeCounts[z.barId] = nextP;
              barObj.setPlanks(nextP);
              ctx.setData(`barricades/${z.barId}`, nextP);
              fx.woodBreak();
            }
          }
          continue;
        }

        if (z.phase === "climb" && barDef) {
          z.climbT = Math.min(1, z.climbT + dt * 1.15);
          z.animState = "climb";
          z.x = barDef.outerPos.x + (barDef.innerPos.x - barDef.outerPos.x) * z.climbT;
          z.z = barDef.outerPos.z + (barDef.innerPos.z - barDef.outerPos.z) * z.climbT;
          // Arc au-dessus du muret (0.95m)
          z.y = Math.sin(z.climbT * Math.PI) * 1.0;
          z.yaw = Math.atan2(-(barDef.innerPos.x - barDef.outerPos.x), -(barDef.innerPos.z - barDef.outerPos.z));
          if (z.climbT >= 1) {
            z.y = 0;
            z.phase = "walk";
            z.animState = "walk";
            z.lastCheckAt = nowPerf;
            z.lastCheckX = z.x;
            z.lastCheckZ = z.z;
          }
          continue;
        }

        // Phase WALK : poursuite intelligente via le graphe navNodes (escaliers, balcons, toits & portes)
        if (aliveTargets.length === 0) continue;
        let bestT = aliveTargets[0], bestD = Infinity;
        for (const t of aliveTargets) {
          const d = Math.hypot(t.x - z.x, t.z - z.z) + Math.abs(t.y - z.y);
          if (d < bestD) { bestD = d; bestT = t; }
        }

        const zNode = findNearestNavNode(z.x, z.y, z.z);
        const tNode = findNearestNavNode(bestT.x, bestT.y, bestT.z);
        let gx = bestT.x, gy = bestT.y, gz = bestT.z;

        const sameFloorClose = Math.abs(bestT.y - z.y) < 1.1 && Math.hypot(bestT.x - z.x, bestT.z - z.z) < 7.5 && zNode.id === tNode.id;
        if (!sameFloorClose && zNode && tNode) {
          const nextNode = getNextPathNode(zNode.id, tNode.id, unlockedDoors);
          if (nextNode) {
            // Si on est encore loin du nœud courant (ex: derrière un mur), on passe d'abord par zNode si besoin
            const dNext = Math.hypot(nextNode.x - z.x, nextNode.z - z.z);
            const dCur = Math.hypot(zNode.x - z.x, zNode.z - z.z);
            const wp = (dCur > 2.2 && dCur < dNext && Math.abs(zNode.y - z.y) < 1.5) ? zNode : nextNode;
            gx = wp.x; gy = wp.y; gz = wp.z;
          }
        }

        const dx = gx - z.x;
        const dy = gy - z.y;
        const dz = gz - z.z;
        const distXZ = Math.hypot(dx, dz) || 0.001;
        z.yaw = Math.atan2(-dx, -dz);

        const stepXZ = Math.min(distXZ, spd * dt);
        const vx = (dx / distXZ) * stepXZ;
        const vz = (dz / distXZ) * stepXZ;

        // Déplacement Y fluide (escaliers & échelles)
        if (Math.abs(dy) > 0.08) {
          z.y += Math.sign(dy) * Math.min(Math.abs(dy), spd * 0.9 * dt);
          z.animState = Math.abs(dy) > 0.7 ? "climb" : "walk";
        } else {
          z.y = gy;
          z.animState = "walk";
        }

        // Glissement contre les murs (ignore playerOnly et les marches franchissables)
        const hitsWall = (tx, tz) => {
          for (const b of colliders) {
            if (!b.active || b.playerOnly || b.isStep) continue;
            if (z.y >= b.maxY - 0.15 || z.y + 1.65 <= b.minY + 0.15) continue;
            if (tx + 0.42 > b.minX && tx - 0.42 < b.maxX && tz + 0.42 > b.minZ && tz - 0.42 < b.maxZ) return true;
          }
          return false;
        };

        if (!hitsWall(z.x + vx, z.z)) z.x += vx;
        if (!hitsWall(z.x, z.z + vz)) z.z += vz;
        z.x = Math.max(mapBounds.minX, Math.min(mapBounds.maxX, z.x));
        z.z = Math.max(mapBounds.minZ, Math.min(mapBounds.maxZ, z.z));

        // Chien de garde anti-blocage : si un zombie n'avance plus sur 2.4s, recentre-le proprement sur son waypoint
        if (nowPerf - z.lastCheckAt > 2400) {
          const moved = Math.hypot(z.x - z.lastCheckX, z.z - z.lastCheckZ);
          z.lastCheckAt = nowPerf;
          z.lastCheckX = z.x;
          z.lastCheckZ = z.z;
          if (moved < 0.35 && bestD > 2.2 && zNode) {
            const rescue = getNextPathNode(zNode.id, tNode.id, unlockedDoors) || zNode;
            z.x = rescue.x;
            z.y = rescue.y;
            z.z = rescue.z;
          }
        }
      }

      // Synchro groupée toutes les 190 ms
      if (nowPerf - lastHostSimSync >= 190) {
        lastHostSimSync = nowPerf;
        const zOut = {};
        for (const [id, z] of hostZombies.entries()) {
          zOut[id] = {
            id,
            v: z.variant,
            x: Math.round(z.x * 10) / 10,
            y: Math.round(z.y * 10) / 10,
            z: Math.round(z.z * 10) / 10,
            yaw: Math.round(z.yaw * 100) / 100,
            hp: Math.round(z.hp),
            st: z.animState,
            isBoss: z.isBoss,
            frozen: nowDate < (z.slowUntil || 0)
          };
        }
        ctx.updateData("", { zombies: zOut, waveSpawned: hostWaveSpawned, waveKilled: hostWaveKilled });
      }
    }

    function maybeSpawnDrop(x, y, z, force = false) {
      if (!force && Math.random() > 0.13) return;
      const types = ["maxammo", "insta", "double", "nuke"];
      const type = types[Math.floor(Math.random() * types.length)];
      const did = `dr_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      ctx.setData(`drops/${did}`, {
        id: did, type,
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        z: Math.round(z * 10) / 10,
        exp: Date.now() + 20000
      });
    }

    async function triggerGameOver() {
      if (matchEnded) return;
      await ctx.updateData("", { phase: "ended" });

      if (ctx.isHost() && !recordSaved) {
        recordSaved = true;
        const stats = latestState?.stats || {};
        const roster = latestState?.roster || {};
        const names = Object.values(roster).map((p) => p.name);
        const getKills = (pid) => (pid === ctx.myId ? Math.max(myKills, stats[pid]?.kills || 0) : (stats[pid]?.kills || 0));
        const totalKills = Object.keys(roster).reduce((s, pid) => s + getKills(pid), 0);
        const wave = latestState?.wave || hostWave;

        const recPayload = {
          mapId: mapCfg.id,
          mapName: mapCfg.name,
          wave,
          totalKills,
          title: `${mapCfg.icon} ${mapCfg.name} — ${names.join(", ")}`,
          scoreLabel: `Manche ${wave} (${totalKills} kills)`,
          detail: Object.entries(roster).map(([pid, p]) => `${p.name}: ${getKills(pid)} kills`).join(" • "),
          sortValue: wave * 100000 + totalKills,
          ts: Date.now()
        };

        if (ctx.saveRecord) {
          const recId = `zm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
          ctx.saveRecord("zombies", recId, recPayload);
        }

        if (ctx.recordMatch) {
          ctx.recordMatch("zombies", {
            matchKey: `zm_${latestState?.matchId || Date.now()}`,
            record: recPayload,
            players: Object.values(roster).map((p) => ({
              name: p.name,
              color: p.color,
              pts: wave,
              kills: getKills(p.id),
              best: wave,
              wins: wave >= 5 ? 1 : 0,
              games: 1
            }))
          });
        }
      }
    }

    // --- SYNCHRO FIREBASE ---
    function handleStateUpdate(st) {
      if (!st) return;

      // Compte à rebours 3-2-1
      rematchAt = st.rematchAt || 0;
      rematchMapId = st.rematchMapId || mapCfg.id;
      if (!rematchAt) {
        rematchCdEl.classList.add("hidden");
        lastCdShown = null;
      }

      if (st.wave && st.wave !== lastSeenWave) {
        lastSeenWave = st.wave;
        repairPtsThisWave = 0;
        fx.wave();
        showToast(`🧟 MANCHE ${st.wave}${st.wave % 5 === 0 ? " — ATTENTION BOSS !" : ""}`, "#ef4444");
        if (amInRoster && myStatus === "dead") {
          myStatus = "alive"; myHp = 100; myMaxHp = 100;
          perks = { revive: false, jugg: false, double: false, speed: false, stamina: false };
          weaponSlots = [makeWeaponSlot("m1911", false)]; activeSlot = 0;
          pos.set(5, 0, 12); myPoints = Math.max(myPoints, 500);
          updateWeaponUI(); updateHpPerksUI(); syncMyPose(true); syncMyStats();
        }
      }

      if (st.maxAmmoPulse && st.maxAmmoPulse > lastMaxAmmoPulse) {
        lastMaxAmmoPulse = st.maxAmmoPulse;
        weaponSlots.forEach((sl) => { sl.ammo = sl.magMax; sl.reserve = sl.resMax; });
        updateWeaponUI();
        showToast("📦 MUNITIONS MAX !", "#facc15");
      }

      // Portes
      const unlocked = st.unlockedDoors || {};
      for (const [did, obj] of doorObjects.entries()) {
        const isOpen = Boolean(unlocked[did]);
        obj.mesh.visible = !isOpen;
        obj.col.active = !isOpen;
      }

      // Barricades (5 planches visuelles)
      const bars = st.barricades || {};
      for (const [bid, obj] of barricadeObjects.entries()) {
        const count = typeof bars[bid] === "number" ? bars[bid] : 5;
        barricadeCounts[bid] = count;
        obj.setPlanks(count);
      }

      // Coéquipiers 3D
      const pStates = st.playersState || {};
      const connected = ctx.getPlayers();
      Object.entries(st.roster || {}).forEach(([pid, info]) => {
        if (pid === ctx.myId) return;
        const ps = pStates[pid];
        const show = Boolean(connected[pid] && ps && ps.status !== "dead");
        if (!show) { if (remoteMeshes.has(pid)) remoteMeshes.get(pid).visible = false; return; }
        let rm = remoteMeshes.get(pid);
        if (!rm) {
          rm = createRemotePlayerMesh(info);
          rm.position.set(ps.x, ps.y || 0, ps.z);
          scene.add(rm); remoteMeshes.set(pid, rm);
        }
        rm.visible = true;
        rm.userData.targetPos.set(ps.x, (ps.y || 0) + (ps.status === "down" ? -0.65 : 0), ps.z);
        rm.userData.targetYaw = ps.yaw || 0;
        rm.userData.status = ps.status;
        rm.userData.helpTag.visible = ps.status === "down";
      });

      // Réanimations reçues
      Object.values(st.revives || {}).forEach((rv) => {
        if (seenRevives.has(rv.id)) return;
        seenRevives.add(rv.id);
        if (rv.toId === ctx.myId && myStatus === "down" && Date.now() - (rv.ts || 0) < 8000) {
          myStatus = "alive"; myHp = myMaxHp; invulnUntil = Date.now() + 2500;
          updateHpPerksUI(); syncMyPose(true);
          showToast(`💙 Réanimé par ${rv.fromName} !`, "#38bdf8");
        }
      });

      // Zombies articulés 3D
      const zMap = st.zombies || {};
      const zIds = new Set(Object.keys(zMap));
      for (const [zid, zm] of zombieMeshes.entries()) {
        if (!zIds.has(zid)) { scene.remove(zm); zombieMeshes.delete(zid); }
      }
      for (const [zid, z] of Object.entries(zMap)) {
        let zm = zombieMeshes.get(zid);
        if (!zm) {
          zm = createArticulatedZombie({
            isBoss: Boolean(z.isBoss),
            mapId: mapCfg.zombieTheme || "bunker",
            variant: z.v || 0
          });
          zm.position.set(z.x, z.y || 0, z.z);
          scene.add(zm); zombieMeshes.set(zid, zm);
        }
        zm.visible = true;
        zm.userData.targetPos.set(z.x, z.y || 0, z.z);
        zm.userData.targetYaw = z.yaw || 0;
        zm.userData.state = z.st || "walk";
        zm.userData.frozen = Boolean(z.frozen);
      }

      // Traitement des dégâts zombies (Hôte uniquement)
      if (ctx.isHost() && st.phase === "playing") {
        Object.values(st.zHits || {}).forEach((h) => {
          if (seenZHits.has(h.id)) return;
          seenZHits.add(h.id);
          const z = hostZombies.get(h.zId);
          if (!z) return;
          if (h.special === "freeze" || h.special === "toxic") z.slowUntil = Date.now() + 4000;
          if (h.special === "vortex" && typeof h.px === "number" && z.phase === "walk") {
            z.x += (h.px - z.x) * 0.7; z.z += (h.pz - z.z) * 0.7;
          }
          z.hp -= (h.dmg || 30);
          if (z.hp <= 0) {
            hostZombies.delete(h.zId);
            hostWaveKilled++;
            // Ne spawn un drop que si le zombie est déjà à l'intérieur de la map !
            if (z.phase === "walk") maybeSpawnDrop(z.x, z.y, z.z, z.isBoss);
            const mult = (latestState?.doubleUntil || 0) > Date.now() ? 2 : 1;
            const bonus = (h.special === "knife" ? 130 : (h.headshot ? 100 : 60)) * (z.isBoss ? 5 : 1) * mult;
            if (h.fromId === ctx.myId) {
              myKills++; myPoints += bonus; syncMyStats();
            } else {
              const curSt = latestState?.stats?.[h.fromId] || { points: 500, kills: 0, downs: 0, revives: 0 };
              ctx.updateData(`stats/${h.fromId}`, {
                points: (curSt.points || 0) + bonus,
                kills: (curSt.kills || 0) + 1
              });
            }
          }
        });
      } else if (st.stats?.[ctx.myId]) {
        const remoteSt = st.stats[ctx.myId];
        if ((remoteSt.kills || 0) > myKills) {
          const diffPts = (remoteSt.points || 0) - myPoints;
          if (diffPts > 0) myPoints = remoteSt.points;
          myKills = remoteSt.kills;
        }
      }

      // Bonus au sol
      const dropsData = st.drops || {};
      const dIds = new Set(Object.keys(dropsData));
      for (const [did, dm] of dropMeshes.entries()) {
        if (!dIds.has(did)) { scene.remove(dm); dropMeshes.delete(did); }
      }
      for (const [did, d] of Object.entries(dropsData)) {
        if (Date.now() > (d.exp || 0)) continue;
        if (!dropMeshes.has(did)) {
          const meta = DROP_META[d.type] || DROP_META.maxammo;
          const g = new THREE.Group();
          g.position.set(d.x, (d.y || 0) + 0.85, d.z);
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: meta.hex }));
          const sp = createLabelSprite(meta.label, meta.color);
          sp.position.y = 1.0;
          g.add(orb, sp);
          g.userData = { drop: d, orb };
          scene.add(g); dropMeshes.set(did, g);
        }
      }

      Object.values(st.tracers || {}).forEach((t) => {
        if (seenTracers.has(t.id) || t.fromId === ctx.myId) return;
        seenTracers.add(t.id);
        if (Date.now() - (t.ts || 0) < 1500) {
          spawnTracer(new THREE.Vector3(t.x1, t.y1, t.z1), new THREE.Vector3(t.x2, t.y2, t.z2), t.col);
        }
      });

      // Scoreboard HUD permanent
      const remZ = Math.max(0, (st.waveTotal || 0) - (st.waveKilled || 0));
      const rosterArr = Object.values(st.roster || {});
      const rows = rosterArr.map((p) => {
        const ps = pStates[p.id] || {};
        const stP = p.id === ctx.myId ? { points: myPoints, kills: myKills } : (st.stats?.[p.id] || { points: 0, kills: 0 });
        const icon = ps.status === "down" ? "🆘" : (ps.status === "dead" ? "💀" : "🟢");
        return `
          <div class="zm-sb-row ${p.id === ctx.myId ? "me" : ""}">
            <span>${icon} ${ctx.esc(p.name)} <small style="color:#94a3b8;">(${stP.kills || 0}k)</small></span>
            <span class="zm-sb-pts">${Math.round(stP.points || 0)} pts</span>
          </div>
        `;
      }).join("");

      hudSb.innerHTML = `
        <div class="zm-wave-row">
          <span class="zm-wave-num">MANCHE ${st.wave || 1}</span>
          <span style="font-size:0.78rem;color:#cbd5e1;font-weight:700;">🧟 ${remZ} restants</span>
        </div>
        ${rows}
      `;

      const isHost = ctx.isHost();
      const cdActive = rematchAt > 0;
      tbRematch.classList.toggle("hidden", !isHost);
      tbSetup.classList.toggle("hidden", !isHost);
      tbRematch.disabled = cdActive;
      ovRematch.disabled = cdActive;

      if (st.phase === "ended" && !matchEnded) {
        matchEnded = true;
        isAiming = false; isLeftDown = false;
        if (document.pointerLockElement) { try { document.exitPointerLock(); } catch {} }
        ovTitle.textContent = `💀 GAME OVER — MANCHE ${st.wave || 1}`;
        ovSub.innerHTML = `Score enregistré dans le <strong>🏆 Grand Tableau & Records All-Time</strong> !`;
        ovRecap.innerHTML = rosterArr.map((p) => {
          const stP = st.stats?.[p.id] || {};
          return `<div style="display:flex;justify-content:space-between;padding:3px 0;">
            <strong>${ctx.esc(p.name)}</strong>
            <span>🧟 ${stP.kills || 0} kills • 💙 ${stP.revives || 0} revives • 💰 ${stP.points || 0} pts</span>
          </div>`;
        }).join("");
        ovRecap.classList.remove("hidden");
        sensRow.style.display = "none";
        playBtn.classList.add("hidden");
        ovRematch.classList.toggle("hidden", !isHost);
        ovSetup.classList.toggle("hidden", !isHost);
        overlay.classList.remove("hidden");
      }
    }

    // --- ÉVÉNEMENTS ---
    function requestLock() {
      if (matchEnded) return;
      try { const p = renderer.domElement.requestPointerLock(); if (p?.catch) p.catch(() => {}); } catch {}
    }

    const onLockChange = () => {
      isLocked = document.pointerLockElement === renderer.domElement;
      if (!matchEnded) overlay.classList.toggle("hidden", isLocked);
      if (!isLocked) { isAiming = false; isLeftDown = false; Object.keys(keys).forEach((k) => { keys[k] = false; }); }
    };
    const onMouseMove = (e) => {
      if (!isLocked) return;
      const aimFactor = isAiming ? (camera.fov / 75) * 0.72 : 1.0;
      const f = 0.0018 * sensitivity * aimFactor;
      yaw -= e.movementX * f;
      pitch = Math.max(-Math.PI / 2 + 0.08, Math.min(Math.PI / 2 - 0.08, pitch - e.movementY * f));
    };
    const onMouseDown = (e) => {
      if (!isLocked || matchEnded) return;
      if (e.button === 0) { isLeftDown = true; fireWeapon(); }
      else if (e.button === 2 && myStatus === "alive") isAiming = true;
    };
    const onMouseUp = (e) => {
      if (e.button === 0) isLeftDown = false;
      if (e.button === 2) isAiming = false;
    };
    const onWheel = (e) => {
      if (!isLocked || myStatus !== "alive") return;
      switchWeapon(activeSlot + (e.deltaY > 0 ? 1 : -1));
    };
    const onKeyDown = (e) => {
      if (!isLocked) return;
      keys[e.code] = true;
      if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
      if (e.code === "KeyR" && !e.repeat) startReload();
      if (e.code === "KeyE" && !e.repeat) handleInteractTap();
      if (e.code === "KeyV" && !e.repeat) performKnife();
      if (e.code === "KeyC" && !e.repeat && myStatus === "alive") { isCrouching = !isCrouching; updateHpPerksUI(); }
      if (e.code === "Digit1") switchWeapon(0);
      if (e.code === "Digit2") switchWeapon(1);
    };
    const onKeyUp = (e) => { keys[e.code] = false; };
    const onCtxMenu = (e) => { if (isLocked) e.preventDefault(); };
    const onResize = () => {
      if (!hostEl.clientWidth || !hostEl.clientHeight) return;
      camera.aspect = hostEl.clientWidth / hostEl.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(hostEl.clientWidth, hostEl.clientHeight);
    };

    // Compte à rebours 3, 2, 1 synchronisé avant relance
    const triggerCountdownRematch = () => {
      if (!ctx.isHost() || rematchAt > 0) return;
      ctx.updateData("", { rematchAt: serverNow() + 3100, rematchMapId: mapCfg.id });
    };
    const goSetup = () => {
      if (!ctx.isHost()) return;
      ctx.updateData("", { phase: "setup", rematchAt: 0 });
    };

    playBtn.addEventListener("click", requestLock);
    renderer.domElement.addEventListener("click", () => { if (!isLocked && !matchEnded) requestLock(); });
    sensSlider.addEventListener("input", () => {
      sensitivity = parseFloat(sensSlider.value) || 1.3;
      localStorage.setItem("dplus_fps_sens", String(sensitivity));
    });
    root.querySelector("#zm-fullscreen")?.addEventListener("click", toggleFullscreen);
    ovRematch.addEventListener("click", triggerCountdownRematch);
    tbRematch.addEventListener("click", triggerCountdownRematch);
    ovSetup.addEventListener("click", goSetup);
    tbSetup.addEventListener("click", goSetup);

    document.addEventListener("pointerlockchange", onLockChange);
    document.addEventListener("fullscreenchange", onResize);
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("mouseup", onMouseUp);
    document.addEventListener("contextmenu", onCtxMenu);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", onResize);

    // --- BOUCLE 60 FPS ---
    let rafId = null, prevT = performance.now();
    let lastZombieBiteAt = 0;

    function animate(now) {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevT) / 1000);
      prevT = now;
      const nowDate = Date.now();

      // Décors animés (moulin à vent, balise Pic de Nore)
      animatedProps.forEach((fn) => fn(dt));

      // Compte à rebours 3, 2, 1 avant relance
      if (rematchAt > 0) {
        const remMs = rematchAt - serverNow();
        const sec = Math.max(0, Math.ceil(remMs / 1000));
        rematchCdEl.classList.remove("hidden");
        const lbl = sec > 0 ? String(sec) : "GO!";
        if (lastCdShown !== lbl) {
          lastCdShown = lbl;
          rematchCdNum.textContent = lbl;
          rematchCdNum.style.animation = "none";
          void rematchCdNum.offsetWidth;
          rematchCdNum.style.animation = "";
          fx.countdownBeep(sec === 0);
        }
        if (remMs <= 0 && ctx.isHost() && !rematchFired) {
          rematchFired = true;
          startMatch(rematchMapId || mapCfg.id);
          return;
        }
      }

      if (reloadUntil > 0 && now >= reloadUntil) {
        reloadUntil = 0;
        const s = curSlot();
        const need = s.magMax - s.ammo;
        const take = Math.min(need, s.reserve);
        s.ammo += take; s.reserve -= take;
        updateWeaponUI();
      }

      if (isLeftDown && myStatus === "alive" && curDef().auto && now >= reloadUntil) {
        fireWeapon();
      }

      if (myStatus === "alive" && myHp < myMaxHp && nowDate - lastHitAt > 4000) {
        myHp = Math.min(myMaxHp, myHp + 28 * dt);
        updateHpPerksUI();
      }

      if (myStatus === "down") {
        const solo = Object.keys(latestState?.roster || {}).length <= 1;
        if (solo && perks.revive && nowDate - downAt >= 4000) {
          perks.revive = false; soloRevivesUsed++;
          myStatus = "alive"; myHp = myMaxHp; invulnUntil = nowDate + 3000;
          showToast("💙 AUTO-RÉANIMATION RÉUSSIE !", "#38bdf8");
          updateHpPerksUI(); syncMyPose(true);
        } else if (nowDate - downAt >= BLEEDOUT_MS) {
          myStatus = "dead";
          showToast("💀 Tu as succombé — retour à la manche suivante", "#ef4444");
          updateHpPerksUI(); syncMyPose(true);
        } else {
          updateHpPerksUI();
        }
      }

      const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
      const str = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      let mx = -Math.sin(yaw) * fwd + Math.cos(yaw) * str;
      let mz = -Math.cos(yaw) * fwd - Math.sin(yaw) * str;
      const mLen = Math.hypot(mx, mz);
      if (mLen > 0) { mx /= mLen; mz /= mLen; }

      let climbingLadder = false;
      if (myStatus !== "dead") {
        const wBonus = curDef().speedBonus || 1.0;
        const perkSpd = perks.stamina ? 1.35 : 1.0;
        const spd = (myStatus === "down" ? 2.2 : (isCrouching ? 4.0 : (isAiming ? 4.4 : ((keys.ShiftLeft || keys.ShiftRight) ? 9.4 : 6.8)))) * perkSpd * wBonus;
        if (keys.Space && onGround && myStatus === "alive" && !findActiveLadder()) {
          vy = perks.stamina ? 9.8 : 8.6; onGround = false; isCrouching = false;
        }
        climbingLadder = movePlayer(mx * spd * dt, mz * spd * dt, dt, fwd);
        const tgtEye = myStatus === "down" ? EYE_DOWN : (isCrouching ? EYE_CROUCH : EYE_STAND);
        curEye += (tgtEye - curEye) * Math.min(1, dt * 14);
        camera.position.set(pos.x, pos.y + curEye, pos.z);
      } else {
        camera.position.set(pos.x, 9.5, pos.z);
      }
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      // Zoom visée Clic Droit
      const aimingNow = myStatus === "alive" && isAiming && !isRepairingNow;
      aimVig.classList.toggle("show", aimingNow);
      hudCh.classList.toggle("aiming", aimingNow);
      const tgtFov = aimingNow ? (curDef().zoom || 46) : 75;
      camera.fov += (tgtFov - camera.fov) * Math.min(1, dt * 15);
      camera.updateProjectionMatrix();

      // Prompts [E] : Réanimer, Réparer barricade, Portes, Stations, ou indication Échelle
      const near = findNearestInteractable();
      isRepairingNow = false;
      if (near && isLocked && !matchEnded) {
        hudPrompt.classList.add("show");
        if (near.kind === "revive") {
          hudPromptTxt.textContent = `💙 Maintiens [E] pour réanimer ${near.name}`;
          hudProgBar.classList.remove("hidden");
          hudProgFill.style.background = "#38bdf8";
          if (keys.KeyE) {
            if (reviveTargetId !== near.pid) { reviveTargetId = near.pid; reviveHoldTime = 0; }
            reviveHoldTime += dt;
            const req = perks.revive ? 1.5 : 3.0;
            hudProgFill.style.width = `${Math.min(100, (reviveHoldTime / req) * 100)}%`;
            if (reviveHoldTime >= req) {
              reviveHoldTime = 0; reviveTargetId = null;
              myRevives++; addPoints(250); fx.buy();
              const rid = `rv_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
              ctx.setData(`revives/${rid}`, { id: rid, toId: near.pid, fromId: ctx.myId, fromName: ctx.myPseudo, ts: Date.now() });
              showToast(`💙 ${near.name} réanimé (+250 pts) !`, "#38bdf8");
            }
          } else {
            reviveHoldTime = 0; hudProgFill.style.width = "0%";
          }
        } else if (near.kind === "barricade") {
          hudPromptTxt.textContent = `🔨 Maintiens [E] pour réparer la barricade (${near.planks}/5 planches)`;
          hudProgBar.classList.remove("hidden");
          hudProgFill.style.background = "#f59e0b";
          if (keys.KeyE) {
            isRepairingNow = true;
            if (repairTargetId !== near.id) { repairTargetId = near.id; repairHoldTime = 0; }
            repairHoldTime += dt;
            const req = 0.72;
            hudProgFill.style.width = `${Math.min(100, (repairHoldTime / req) * 100)}%`;
            if (repairHoldTime >= req) {
              repairHoldTime = 0;
              const nextP = Math.min(5, (barricadeCounts[near.id] ?? 0) + 1);
              barricadeCounts[near.id] = nextP;
              barricadeObjects.get(near.id)?.setPlanks(nextP);
              ctx.setData(`barricades/${near.id}`, nextP);
              fx.repairPlank();
              if (repairPtsThisWave < MAX_REPAIR_PTS_PER_WAVE) {
                repairPtsThisWave += 10;
                addPoints(10);
              }
            }
          } else {
            repairHoldTime = 0; hudProgFill.style.width = "0%";
          }
        } else if (near.kind === "door") {
          hudProgBar.classList.add("hidden");
          hudPromptTxt.textContent = `🔒 [E] Ouvrir ${near.def.name} (${near.def.cost} pts)`;
        } else {
          hudProgBar.classList.add("hidden");
          hudPromptTxt.textContent = `${near.def.icon} [E] ${near.def.name} — ${near.def.cost} pts`;
        }
      } else if (findActiveLadder() && isLocked && !matchEnded) {
        hudPrompt.classList.add("show");
        hudProgBar.classList.add("hidden");
        hudPromptTxt.textContent = climbingLadder ? "🪜 Escalade en cours..." : "🪜 Avance [Z] ou [Espace] pour grimper l'échelle";
      } else {
        hudPrompt.classList.remove("show");
        reviveHoldTime = 0;
        repairHoldTime = 0;
      }

      // Animation arme 1re personne (33 formes + réparation + cut)
      if (gunRecoil > 0) gunRecoil = Math.max(0, gunRecoil - dt * 8);
      if (knifeProg > 0) knifeProg = Math.max(0, knifeProg - dt * 4.5);
      const relProg = reloadUntil > now ? 1 - (reloadUntil - now) / reloadDur : 0;
      const walkBob = (myStatus === "alive" && onGround && mLen > 0 && !aimingNow) ? Math.sin(now * 0.012) * 0.012 : 0;
      fpGun.userData.update(aimingNow, gunRecoil, relProg, knifeProg, now < flashUntil, walkBob, isRepairingNow, dt);

      const buffsHtml = [];
      const instaS = Math.max(0, Math.ceil(((latestState?.instaUntil || 0) - nowDate) / 1000));
      const dblS = Math.max(0, Math.ceil(((latestState?.doubleUntil || 0) - nowDate) / 1000));
      if (instaS > 0) buffsHtml.push(`<span class="zm-buff-pill" style="--bc:#ef4444;">💀 MORT INSTANTANÉE ${instaS}s</span>`);
      if (dblS > 0) buffsHtml.push(`<span class="zm-buff-pill" style="--bc:#38bdf8;">✨ DOUBLE POINTS ${dblS}s</span>`);
      hudBuffs.innerHTML = buffsHtml.join("");

      for (const [did, dm] of dropMeshes.entries()) {
        dm.userData.orb.rotation.y += dt * 2.5;
        if (myStatus === "alive" && Math.hypot(pos.x - dm.position.x, pos.z - dm.position.z) <= 1.65 && Math.abs(pos.y - (dm.position.y - 0.85)) < 1.8) {
          const d = dm.userData.drop;
          scene.remove(dm); dropMeshes.delete(did);
          ctx.setData(`drops/${did}`, null);
          fx.buy();
          if (d.type === "maxammo") {
            ctx.updateData("", { maxAmmoPulse: Date.now() });
          } else if (d.type === "insta") {
            ctx.updateData("", { instaUntil: Date.now() + 20000 });
            showToast("💀 MORT INSTANTANÉE (20s) !", "#ef4444");
          } else if (d.type === "double") {
            ctx.updateData("", { doubleUntil: Date.now() + 20000 });
            showToast("✨ DOUBLE POINTS (20s) !", "#38bdf8");
          } else if (d.type === "nuke") {
            showToast("☢️ KABOOM ! +400 PTS !", "#22c55e");
            addPoints(400);
            for (const zid of zombieMeshes.keys()) sendZombieDamage(zid, 99999, false, "nuke");
          }
        }
      }

      // IA Horde Hôte + Animation articulée locale de tous les zombies
      hostTickZombies(now, dt);

      for (const zm of zombieMeshes.values()) {
        if (!zm.visible) continue;
        zm.position.lerp(zm.userData.targetPos, Math.min(1, dt * 8));
        let diff = zm.userData.targetYaw - zm.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        zm.rotation.y += diff * Math.min(1, dt * 8);
        animateZombieMesh(zm, dt);

        if (myStatus === "alive" && now - lastZombieBiteAt > 850) {
          const reach = zm.userData.isBoss ? 2.0 : 1.45;
          if (Math.hypot(zm.position.x - pos.x, zm.position.z - pos.z) <= reach && Math.abs(zm.position.y - pos.y) < 1.55) {
            lastZombieBiteAt = now;
            takeZombieHit(zm.userData.isBoss ? 55 : 34);
          }
        }
      }

      for (const rm of remoteMeshes.values()) {
        if (!rm.visible) continue;
        rm.position.lerp(rm.userData.targetPos, Math.min(1, dt * 12));
        let d = rm.userData.targetYaw - rm.rotation.y;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        rm.rotation.y += d * Math.min(1, dt * 12);
      }

      for (let i = tracersFX.length - 1; i >= 0; i--) {
        const tr = tracersFX[i];
        const age = now - tr.bornAt;
        if (age >= tr.dur) { scene.remove(tr.line); tr.line.geometry.dispose(); tr.line.material.dispose(); tracersFX.splice(i, 1); }
        else tr.line.material.opacity = 1 - age / tr.dur;
      }
      for (let i = explosionsFX.length - 1; i >= 0; i--) {
        const ex = explosionsFX[i];
        const age = now - ex.bornAt;
        if (age >= ex.dur) { scene.remove(ex.mesh); ex.mesh.geometry.dispose(); ex.mesh.material.dispose(); explosionsFX.splice(i, 1); }
        else { const t = age / ex.dur; const sc = 0.3 + t * ex.radius; ex.mesh.scale.set(sc, sc, sc); ex.mesh.material.opacity = 0.72 * (1 - t); }
      }

      syncMyPose(false);
      renderer.render(scene, camera);
    }

    updateWeaponUI();
    updateHpPerksUI();
    handleStateUpdate(initialState);
    rafId = requestAnimationFrame(animate);

    engine = {
      onStateUpdate: handleStateUpdate,
      destroy() {
        cancelAnimationFrame(rafId);
        if (document.pointerLockElement === renderer.domElement) { try { document.exitPointerLock(); } catch {} }
        document.removeEventListener("pointerlockchange", onLockChange);
        document.removeEventListener("fullscreenchange", onResize);
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mousedown", onMouseDown);
        document.removeEventListener("mouseup", onMouseUp);
        document.removeEventListener("contextmenu", onCtxMenu);
        window.removeEventListener("wheel", onWheel);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("resize", onResize);
        clearTimeout(toastTimer); clearTimeout(hitmTimer); clearTimeout(hurtTimer);
        renderer.dispose(); scene.clear();
      }
    };
  }

  // --- ÉCRAN DE SÉLECTION DE CARTE ---
  function renderSetup() {
    destroyEngine();
    const isHost = ctx.isHost();
    const selMap = getSelectedMapId();
    const nbPlayers = Object.keys(ctx.getPlayers()).length;
    const recList = Object.values(allRecords || {}).sort((a, b) => (b.sortValue || 0) - (a.sortValue || 0));

    root.innerHTML = `
      <div class="card zm-card">
        <div class="zm-toolbar">
          <div class="zm-keys">
            <span class="zm-key"><strong>33 armes</strong> 3D uniques</span>
            <span class="zm-key"><strong>🪵 Barricades</strong> 5 planches</span>
            <span class="zm-key"><strong>🪜 Échelles</strong> & Toits</span>
            <span class="zm-key"><strong>E</strong> Acheter / Réparer / Réanimer</span>
            <span class="zm-key"><strong>V</strong> Cut 🔪</span>
          </div>
          <button type="button" id="zm-setup-fs" class="btn-ghost btn-mini">⛶ Plein écran</button>
        </div>

        <h3 style="color:#ffb703;">🗺️ Choisis la carte Zombies (${nbPlayers} survivant${nbPlayers > 1 ? "s" : ""})</h3>

        <div class="zm-map-grid">
          ${Object.values(MAPS).map((m) => `
            <button type="button" class="zm-map-btn ${selMap === m.id ? "active" : ""}" data-map="${m.id}" ${isHost ? "" : "disabled"}>
              <strong>${m.icon} ${m.name}</strong>
              <small>${m.desc}</small>
            </button>
          `).join("")}
        </div>

        <div class="zm-records-box">
          <strong style="color:#ffb703;font-size:0.9rem;">🏆 Records All-Time Zombies 3D</strong>
          ${recList.length > 0 ? recList.slice(0, 6).map((r, i) => `
            <div class="zm-rec-row">
              <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`))} <strong>${ctx.esc(r.title || "Partie")}</strong></span>
              <span style="color:#00d4ff;font-weight:900;">${ctx.esc(r.scoreLabel || "")}</span>
            </div>
          `).join("") : `<div style="font-size:0.82rem;color:#94a3b8;">Aucun record enregistré pour l'instant — sois le premier à survivre !</div>`}
        </div>

        ${isHost ? `
          <button type="button" id="zm-launch" class="btn-primary">
            🧟 LANCER SUR ${MAPS[selMap].name.toUpperCase()}
          </button>
        ` : `<p class="hint" style="text-align:center;">En attente que l'hôte (👑) choisisse la carte et lance la survie...</p>`}
      </div>
    `;

    root.querySelector("#zm-setup-fs")?.addEventListener("click", toggleFullscreen);
    if (isHost) {
      root.querySelectorAll("[data-map]").forEach((btn) => {
        btn.addEventListener("click", () => ctx.updateData("", { lobbyMap: btn.dataset.map }));
      });
      root.querySelector("#zm-launch")?.addEventListener("click", () => startMatch(selMap));
    }
  }

  if (ctx.listenRecords) {
    ctx.listenRecords("zombies", (recs) => {
      allRecords = recs || {};
      if (!latestState || !latestState.phase || latestState.phase === "setup") renderSetup();
    });
  }

  if (ctx.onPlayersChange) {
    ctx.onPlayersChange(() => {
      if (!latestState || !latestState.phase || latestState.phase === "setup") renderSetup();
      else if (engine) engine.onStateUpdate(latestState);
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
      startZombieEngine(data);
    } else {
      engine.onStateUpdate(data);
    }
  });

  activeCleanup = () => {
    destroyEngine();
    if (document.fullscreenElement === fsShell) { try { document.exitFullscreen(); } catch {} }
  };
}

export function unmount() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
}
