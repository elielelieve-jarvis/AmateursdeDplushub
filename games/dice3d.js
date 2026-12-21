// =========================================================
// MOTEUR DÉS 3D TRANSPARENT SUR LE PLATEAU (VUE DE HAUT — 1 OU 2 DÉS)
// Lancer Pokéball direct sur la map • Vraies ombres 3D • Synchro live pour tous
// =========================================================
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js";

const DIE_SIZE = 1.48;
const DIE_HALF = DIE_SIZE / 2;
const BOUND_X = 4.35;
const BOUND_Z_MIN = -4.15;
const BOUND_Z_MAX = 4.35;

// PRNG déterministe pour que toute la table voie exactement les mêmes rebonds
function mulberry32(seed) {
  let t = (seed >>> 0) || 1;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

// Ordre matériaux Three.js BoxGeometry : [+X, -X, +Y, -Y, +Z, -Z] -> [3, 4, 1, 6, 2, 5]
const FACE_EULERS = {
  1: [0, 0, 0],
  6: [Math.PI, 0, 0],
  2: [-Math.PI / 2, 0, 0],
  5: [Math.PI / 2, 0, 0],
  3: [0, 0, Math.PI / 2],
  4: [0, 0, -Math.PI / 2]
};

const PIP_COORDS = {
  1: [[0.5, 0.5]],
  2: [[0.27, 0.27], [0.73, 0.73]],
  3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
  4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
  5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]],
  6: [[0.28, 0.23], [0.72, 0.23], [0.28, 0.5], [0.72, 0.5], [0.28, 0.77], [0.72, 0.77]]
};

let cachedFaceMats = null;

function createDieFaceTexture(val) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");

  g.fillStyle = "#cfc6b6";
  g.fillRect(0, 0, 256, 256);

  const grad = g.createRadialGradient(108, 96, 18, 128, 128, 152);
  grad.addColorStop(0, "#fffdf9");
  grad.addColorStop(0.75, "#f6f0e4");
  grad.addColorStop(1, "#e2d7c3");
  g.fillStyle = grad;
  g.beginPath();
  g.roundRect(14, 14, 228, 228, 34);
  g.fill();

  g.strokeStyle = "rgba(100, 88, 70, 0.34)";
  g.lineWidth = 4;
  g.stroke();

  const isSix = val === 6;
  const pipRadius = val === 1 ? 28 : 22;
  (PIP_COORDS[val] || []).forEach(([nx, ny]) => {
    const x = nx * 256;
    const y = ny * 256;

    g.fillStyle = isSix ? "#7f1d1d" : "#020617";
    g.beginPath();
    g.arc(x, y, pipRadius, 0, Math.PI * 2);
    g.fill();

    const pGrad = g.createRadialGradient(x + 4, y + 5, 2, x, y, pipRadius);
    if (isSix) {
      pGrad.addColorStop(0, "#fb7185");
      pGrad.addColorStop(0.55, "#dc2626");
      pGrad.addColorStop(1, "#991b1b");
    } else {
      pGrad.addColorStop(0, "#334155");
      pGrad.addColorStop(0.6, "#0f172a");
      pGrad.addColorStop(1, "#020617");
    }
    g.fillStyle = pGrad;
    g.beginPath();
    g.arc(x + 1.5, y + 1.5, pipRadius - 2, 0, Math.PI * 2);
    g.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function getDieMaterials() {
  if (cachedFaceMats) return cachedFaceMats;
  const order = [3, 4, 1, 6, 2, 5];
  cachedFaceMats = order.map((val) =>
    new THREE.MeshStandardMaterial({
      map: createDieFaceTexture(val),
      roughness: 0.24,
      metalness: 0.05
    })
  );
  return cachedFaceMats;
}

// --- BRUITAGES RÉALISTES ---
function createDiceAudio() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };

  return {
    grab() {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(240, now);
      o.frequency.exponentialRampToValueAtTime(390, now + 0.06);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      o.connect(g); g.connect(a.destination);
      o.start(now); o.stop(now + 0.08);
    },
    whoosh(power = 0.7) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const dur = 0.17;
      const len = Math.floor(a.sampleRate * dur);
      const buf = a.createBuffer(1, len, a.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
      const src = a.createBufferSource(); src.buffer = buf;
      const flt = a.createBiquadFilter();
      flt.type = "bandpass";
      flt.frequency.setValueAtTime(420, now);
      flt.frequency.exponentialRampToValueAtTime(1450 + power * 650, now + dur);
      const g = a.createGain();
      g.gain.setValueAtTime(0.15 * Math.max(0.5, power), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt); flt.connect(g); g.connect(a.destination);
      src.start(now);
    },
    clack(strength = 0.6, pitchMul = 1.0) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const vol = Math.min(0.28, Math.max(0.04, strength * 0.24));
      const o = a.createOscillator(), g = a.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime((520 + Math.random() * 140) * pitchMul, now);
      o.frequency.exponentialRampToValueAtTime(125 * pitchMul, now + 0.055);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      o.connect(g); g.connect(a.destination);
      o.start(now); o.stop(now + 0.065);

      const len = Math.floor(a.sampleRate * 0.032);
      const buf = a.createBuffer(1, len, a.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
      const src = a.createBufferSource(); src.buffer = buf;
      const flt = a.createBiquadFilter(); flt.type = "bandpass"; flt.frequency.value = 1850 * pitchMul;
      const ng = a.createGain();
      ng.gain.setValueAtTime(vol * 0.72, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      src.connect(flt); flt.connect(ng); ng.connect(a.destination);
      src.start(now);
    },
    reveal(special = false) {
      const a = ensure(); if (!a) return;
      const now = a.currentTime;
      const notes = special ? [587, 784, 1175] : [523, 659];
      notes.forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(f, now + i * 0.065);
        g.gain.setValueAtTime(0.15, now + i * 0.065);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.22);
        o.connect(g); g.connect(a.destination);
        o.start(now + i * 0.065); o.stop(now + i * 0.065 + 0.24);
      });
    }
  };
}

function injectDice3DStyles() {
  if (document.getElementById("dplus-dice3d-css")) return;
  const st = document.createElement("style");
  st.id = "dplus-dice3d-css";
  st.textContent = `
    .d3d-overlay {
      position: absolute; inset: 0; z-index: 35;
      pointer-events: none; overflow: hidden; border-radius: inherit;
      transition: opacity 0.2s ease, box-shadow 0.2s ease;
      opacity: 0;
    }
    .d3d-overlay.visible { opacity: 1; }
    .d3d-overlay.interactive {
      pointer-events: auto;
      cursor: grab;
      touch-action: none; user-select: none; -webkit-user-select: none;
      box-shadow: inset 0 0 0 3px var(--d3d-ac, #facc15), inset 0 0 42px rgba(0, 0, 0, 0.36);
    }
    .d3d-overlay.dragging { cursor: grabbing; }
    .d3d-overlay canvas.d3d-webgl {
      position: absolute; inset: 0; width: 100%; height: 100%; display: block; pointer-events: none;
    }
    .d3d-overlay canvas.d3d-trail {
      position: absolute; inset: 0; width: 100%; height: 100%; display: block; pointer-events: none; z-index: 2;
    }

    /* HUD minimaliste transparent au-dessus du plateau */
    .d3d-top-pill {
      position: absolute; top: 10px; left: 50%; transform: translateX(-50%);
      z-index: 4; pointer-events: none;
      padding: 5px 14px; border-radius: 99px;
      background: rgba(8, 12, 24, 0.86); backdrop-filter: blur(4px);
      border: 1.5px solid var(--d3d-ac, #facc15);
      color: #f8fafc; font-weight: 900; font-size: 0.78rem; white-space: nowrap;
      box-shadow: 0 4px 18px rgba(0,0,0,0.55);
    }
    .d3d-top-pill.hidden { display: none; }

    .d3d-spin-tag {
      position: absolute; top: 44px; right: 10px; z-index: 4; pointer-events: none;
      padding: 3px 9px; border-radius: 99px; font-size: 0.72rem; font-weight: 900;
      background: rgba(168, 85, 247, 0.32); border: 1.5px solid #c084fc; color: #f5d0fe;
      opacity: 0; transition: opacity 0.12s;
    }
    .d3d-spin-tag.show { opacity: 1; }

    .d3d-arrow {
      position: absolute; bottom: 26%; left: 50%; transform: translateX(-50%);
      z-index: 3; pointer-events: none; font-size: 1.75rem; line-height: 1;
      filter: drop-shadow(0 0 12px rgba(250, 204, 21, 0.9));
      animation: d3dSwipeUp 1.05s ease-in-out infinite;
    }
    .d3d-arrow.hidden { display: none; }
    @keyframes d3dSwipeUp {
      0% { transform: translate(-50%, 12px); opacity: 0.2; }
      60% { transform: translate(-50%, -18px); opacity: 1; }
      100% { transform: translate(-50%, -26px); opacity: 0; }
    }

    .d3d-actions {
      position: absolute; bottom: 10px; right: 10px; z-index: 5;
      display: flex; gap: 6px; align-items: center;
      pointer-events: auto;
    }
    .d3d-actions.hidden { display: none; }
    .d3d-act-btn {
      padding: 5px 11px; border-radius: 99px; font-size: 0.74rem; font-weight: 900; cursor: pointer;
      background: rgba(10, 14, 26, 0.9); border: 1.5px solid rgba(255,255,255,0.28); color: #f8fafc;
      box-shadow: 0 4px 12px rgba(0,0,0,0.5);
    }
    .d3d-act-btn.primary {
      background: linear-gradient(135deg, #facc15, #fb5607); border-color: #fef08a; color: #090b14;
    }

    .d3d-result-pill {
      position: absolute; bottom: 14px; left: 50%; z-index: 5; pointer-events: none;
      padding: 7px 18px; border-radius: 99px;
      background: rgba(8, 12, 24, 0.94); border: 2px solid #facc15;
      color: #ffffff; font-weight: 900; font-size: 1.06rem; white-space: nowrap;
      box-shadow: 0 8px 26px rgba(0,0,0,0.7), 0 0 22px rgba(250, 204, 21, 0.45);
      opacity: 0; transform: translate(-50%, 14px) scale(0.86);
      transition: opacity 0.18s, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .d3d-result-pill.show { opacity: 1; transform: translate(-50%, 0) scale(1); }
    .d3d-result-pill.special {
      border-color: #ff006e;
      background: linear-gradient(135deg, rgba(220, 38, 38, 0.95), rgba(249, 115, 22, 0.95));
      box-shadow: 0 0 32px rgba(239, 68, 68, 0.78);
    }
  `;
  document.head.appendChild(st);
}

// Génère un lancer aléatoire complet (pour Bots ou Lancer rapide)
export function makeRandomDiceThrow(count = 1, rollerName = "", rollerColor = "#facc15") {
  const n = count === 2 ? 2 : 1;
  const randBytes = new Uint32Array(n + 2);
  if (window.crypto?.getRandomValues) window.crypto.getRandomValues(randBytes);
  else for (let i = 0; i < randBytes.length; i++) randBytes[i] = Math.floor(Math.random() * 0xffffffff);

  const values = [];
  for (let i = 0; i < n; i++) values.push((randBytes[i] % 6) + 1);
  const seed = (randBytes[n] ^ Date.now()) >>> 0;

  return {
    id: `d3d_${Date.now()}_${(randBytes[n + 1] % 99999).toString(36)}`,
    count: n,
    values,
    rollerName,
    rollerColor,
    flick: {
      seed,
      vx: Math.round(((Math.random() - 0.5) * 7.5) * 100) / 100,
      vy: Math.round((7.4 + Math.random() * 3.0) * 100) / 100,
      vz: Math.round((-11.8 - Math.random() * 5.2) * 100) / 100,
      curve: Math.round(((Math.random() - 0.5) * 2.4) * 100) / 100,
      startX: Math.round(((Math.random() - 0.5) * 1.8) * 100) / 100
    },
    ts: Date.now()
  };
}

// =========================================================
// SURCOUCHE 3D TRANSPARENTE POSÉE DIRECTEMENT SUR LE PLATEAU
// =========================================================
export function createDice3DOverlay() {
  injectDice3DStyles();
  const fx = createDiceAudio();

  const overlayEl = document.createElement("div");
  overlayEl.className = "d3d-overlay";
  overlayEl.innerHTML = `
    <canvas class="d3d-trail" id="d3d-trail"></canvas>
    <div class="d3d-top-pill hidden" id="d3d-top-pill"></div>
    <div class="d3d-spin-tag" id="d3d-spin">🌀 EFFET COURBE</div>
    <div class="d3d-arrow hidden" id="d3d-arrow">⬆️</div>
    <div class="d3d-actions hidden" id="d3d-actions">
      <button type="button" class="d3d-act-btn primary" id="d3d-quick">⚡ Lancer rapide</button>
      <button type="button" class="d3d-act-btn" id="d3d-cancel" title="Fermer la zone de lancer">✕</button>
    </div>
    <div class="d3d-result-pill" id="d3d-result"></div>
  `;

  const trailCanvas = overlayEl.querySelector("#d3d-trail");
  const trailCtx = trailCanvas.getContext("2d");
  const topPill = overlayEl.querySelector("#d3d-top-pill");
  const spinTag = overlayEl.querySelector("#d3d-spin");
  const arrowEl = overlayEl.querySelector("#d3d-arrow");
  const actionsEl = overlayEl.querySelector("#d3d-actions");
  const quickBtn = overlayEl.querySelector("#d3d-quick");
  const cancelBtn = overlayEl.querySelector("#d3d-cancel");
  const resultPill = overlayEl.querySelector("#d3d-result");

  // --- SCÈNE THREE.JS TRANSPARENTE VUE DE HAUT ---
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 60);
  camera.position.set(0, 14.5, 2.2);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "d3d-webgl";
  overlayEl.insertBefore(renderer.domElement, overlayEl.firstChild);

  // Éclairage naturel venant du dessus + ombre douce portée SUR le plateau !
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334155, 1.1));

  const sun = new THREE.DirectionalLight(0xfffbeb, 1.9);
  sun.position.set(2.5, 16, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 28;
  sun.shadow.camera.left = -6.5;
  sun.shadow.camera.right = 6.5;
  sun.shadow.camera.top = 6.5;
  sun.shadow.camera.bottom = -6.5;
  sun.shadow.bias = -0.001;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x7dd3fc, 0.55);
  rim.position.set(-5, 8, -4);
  scene.add(rim);

  // Sol 100% transparent qui ne rend QUE l'ombre portée des dés sur la map !
  const shadowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.ShadowMaterial({ opacity: 0.44 })
  );
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  // Halo lumineux sous les dés quand prêts à être attrapés
  const launchRing = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.35, 32),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
  );
  launchRing.rotation.x = -Math.PI / 2;
  launchRing.position.set(0, 0.04, 3.05);
  launchRing.visible = false;
  scene.add(launchRing);

  // 2 dés 3D pré-instanciés
  const dieGeo = new THREE.BoxGeometry(DIE_SIZE, DIE_SIZE, DIE_SIZE);
  const dieMats = getDieMaterials();
  const diceMeshes = [0, 1].map(() => {
    const m = new THREE.Mesh(dieGeo, dieMats);
    m.castShadow = true;
    m.receiveShadow = true;
    m.visible = false;
    scene.add(m);
    return m;
  });

  // --- ÉTAT INTERNE ---
  let hostBoardEl = null;
  let mode = "idle"; // "idle" | "ready" | "throwing" | "reveal"
  let activeCount = 1;
  let currentCallbacks = {};
  let seenThrowIds = new Set();
  let rafId = null;
  let hideTimer = null;

  // Gestes Pokéball
  let dragging = false;
  let pointerHistory = [];
  let grabOffsetX = 0;
  let grabOffsetZ = 0;
  let spinEnergy = 0;
  let lastDragAngle = null;
  let trailPoints = [];

  // Simulation physique déterministe
  let simDice = [];
  let simElapsed = 0;
  let simDuration = 1.62;
  let simValues = [6];
  let simMeta = null;
  let settleSoundPlayed = false;

  function resizeToHost() {
    if (!hostBoardEl) return;
    const w = hostBoardEl.clientWidth || 520;
    const h = hostBoardEl.clientHeight || 520;
    const aspect = w / Math.max(1, h);
    camera.aspect = aspect;
    camera.fov = aspect < 0.95 ? 50 : 44;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    trailCanvas.width = w;
    trailCanvas.height = h;
  }

  function makeTargetQuaternion(val, spinY) {
    const [rx, ry, rz] = FACE_EULERS[val] || FACE_EULERS[1];
    const qFace = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "XYZ"));
    const qY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spinY);
    return qY.multiply(qFace);
  }

  function buildSimForThrow(count, values, flick) {
    const rng = mulberry32(flick?.seed || Date.now());
    const n = count === 2 ? 2 : 1;
    const baseVx = Number(flick?.vx) || 0;
    const baseVy = Math.max(5.5, Math.min(13.5, Number(flick?.vy) || 8.5));
    const baseVz = Math.min(-7.0, Math.max(-19.5, Number(flick?.vz) || -13.0));
    const curve = Number(flick?.curve) || 0;
    const startX = Math.max(-2.6, Math.min(2.6, Number(flick?.startX) || 0));

    simDice = [];
    for (let i = 0; i < n; i++) {
      const spreadX = n === 2 ? (i === 0 ? -0.95 : 0.95) : 0;
      const val = Math.max(1, Math.min(6, Number(values[i]) || 1));
      const finalSpinY = (rng() - 0.5) * Math.PI * 2;
      const qTarget = makeTargetQuaternion(val, finalSpinY);

      const teaseAxisAngle = rng() * Math.PI * 2;
      const teaseAxis = new THREE.Vector3(Math.cos(teaseAxisAngle), 0, Math.sin(teaseAxisAngle)).normalize();
      const teaseMaxRad = THREE.MathUtils.degToRad(30 + rng() * 9);
      const qTease = new THREE.Quaternion().setFromAxisAngle(teaseAxis, teaseMaxRad).multiply(qTarget.clone());

      const qStart = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(rng() * 6.28, rng() * 6.28, rng() * 6.28)
      );

      simDice.push({
        idx: i,
        val,
        x: Math.max(-BOUND_X + 0.3, Math.min(BOUND_X - 0.3, startX + spreadX)),
        y: 1.7 + i * 0.25,
        z: 3.3 + (n === 2 ? (i === 0 ? 0.14 : -0.14) : 0),
        vx: baseVx + (n === 2 ? (i === 0 ? -1.55 : 1.55) : 0) + (rng() - 0.5) * 2.4,
        vy: baseVy + (rng() - 0.5) * 1.6,
        vz: baseVz + (rng() - 0.5) * 2.2,
        curve: curve * (i === 0 ? 1 : 0.8),
        wx: (baseVz * 0.85) + (rng() - 0.5) * 7.5,
        wy: curve * 5.2 + (rng() - 0.5) * 8.5,
        wz: (-baseVx * 0.82) + (rng() - 0.5) * 7.5,
        q: qStart,
        qTumbleEnd: null,
        qTarget,
        qTease,
        teaseAxis,
        teaseMaxRad,
        pitchMul: i === 0 ? 1.0 : 1.13
      });
    }

    simElapsed = 0;
    simDuration = 1.62;
    simValues = values.slice(0, n);
    settleSoundPlayed = false;
  }

  function stepBallisticPhysics(dt) {
    const GRAV = -28;
    const FLOOR_REST = 0.52;
    const WALL_REST = 0.74;

    for (const d of simDice) {
      d.vy += GRAV * dt;
      if (d.y > DIE_HALF + 0.12) d.vx += d.curve * 4.6 * dt;

      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;

      // Rebond sur le plateau
      if (d.y <= DIE_HALF) {
        d.y = DIE_HALF;
        if (Math.abs(d.vy) > 1.45) {
          fx.clack(Math.min(1, Math.abs(d.vy) / 11), d.pitchMul);
          d.vy = -d.vy * FLOOR_REST;
          d.vx *= 0.82;
          d.vz *= 0.82;
          d.wx *= 0.78;
          d.wy *= 0.78;
          d.wz *= 0.78;
        } else {
          d.vy = 0;
          d.vx *= Math.pow(0.08, dt);
          d.vz *= Math.pow(0.08, dt);
        }
      }

      // Ricochets sur les 4 bords du plateau
      if (d.x < -BOUND_X) {
        d.x = -BOUND_X;
        d.vx = Math.abs(d.vx) * WALL_REST;
        fx.clack(Math.min(1, Math.abs(d.vx) / 9), d.pitchMul * 0.9);
      } else if (d.x > BOUND_X) {
        d.x = BOUND_X;
        d.vx = -Math.abs(d.vx) * WALL_REST;
        fx.clack(Math.min(1, Math.abs(d.vx) / 9), d.pitchMul * 0.9);
      }
      if (d.z < BOUND_Z_MIN) {
        d.z = BOUND_Z_MIN;
        d.vz = Math.abs(d.vz) * WALL_REST;
        fx.clack(Math.min(1, Math.abs(d.vz) / 9), d.pitchMul * 0.92);
      } else if (d.z > BOUND_Z_MAX) {
        d.z = BOUND_Z_MAX;
        d.vz = -Math.abs(d.vz) * WALL_REST;
        fx.clack(Math.min(1, Math.abs(d.vz) / 9), d.pitchMul * 0.92);
      }

      const speed = Math.hypot(d.wx, d.wy, d.wz);
      if (speed > 0.01) {
        const axis = new THREE.Vector3(d.wx / speed, d.wy / speed, d.wz / speed);
        d.q.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, speed * dt)).normalize();
      }
    }

    // Choc élastique entre les 2 dés
    if (simDice.length === 2) {
      const a = simDice[0], b = simDice[1];
      const dx = b.x - a.x, dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      const minDist = DIE_SIZE * 1.24;
      if (dist < minDist) {
        const nx = dist > 0.001 ? dx / dist : 1;
        const nz = dist > 0.001 ? dz / dist : 0;
        const overlap = (minDist - dist) * 0.52;
        a.x -= nx * overlap; a.z -= nz * overlap;
        b.x += nx * overlap; b.z += nz * overlap;
        const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
        if (vn < 0) {
          const imp = -vn * 0.85;
          a.vx -= nx * imp; a.vz -= nz * imp;
          b.vx += nx * imp; b.vz += nz * imp;
          if (Math.abs(vn) > 1.2) fx.clack(Math.min(1, Math.abs(vn) / 8), 1.35);
        }
      }
    }
  }

  function updateSimAnimation(dt) {
    simElapsed += dt;
    const pNorm = Math.min(1, simElapsed / simDuration);

    if (pNorm < 0.56) {
      for (let s = 0; s < 2; s++) stepBallisticPhysics(dt / 2);
      simDice.forEach((d, i) => {
        diceMeshes[i].position.set(d.x, d.y, d.z);
        diceMeshes[i].quaternion.copy(d.q);
      });
      return;
    }

    for (const d of simDice) {
      if (!d.qTumbleEnd) d.qTumbleEnd = d.q.clone();
      d.x = Math.max(-BOUND_X, Math.min(BOUND_X, d.x + d.vx * dt));
      d.z = Math.max(BOUND_Z_MIN, Math.min(BOUND_Z_MAX, d.z + d.vz * dt));
      d.vx *= Math.pow(0.015, dt);
      d.vz *= Math.pow(0.015, dt);
    }

    if (simDice.length === 2) {
      const a = simDice[0], b = simDice[1];
      const dx = b.x - a.x, dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      const minD = DIE_SIZE * 1.28;
      if (dist < minD) {
        const nx = dist > 0.001 ? dx / dist : 1;
        const nz = dist > 0.001 ? dz / dist : 0;
        const push = (minD - dist) * 0.5;
        a.x = Math.max(-BOUND_X, Math.min(BOUND_X, a.x - nx * push));
        b.x = Math.max(-BOUND_X, Math.min(BOUND_X, b.x + nx * push));
        a.z = Math.max(BOUND_Z_MIN, Math.min(BOUND_Z_MAX, a.z - nz * push));
        b.z = Math.max(BOUND_Z_MIN, Math.min(BOUND_Z_MAX, b.z + nz * push));
      }
    }

    // Phase suspens d'arête (le dé hésite penché sur un bord)
    if (pNorm < 0.78) {
      const u = (pNorm - 0.56) / 0.22;
      const ease = 1 - Math.pow(1 - u, 2.4);
      simDice.forEach((d, i) => {
        const qNow = d.qTumbleEnd.clone().slerp(d.qTease, ease);
        const theta = d.teaseMaxRad * ease;
        const lift = DIE_HALF * (Math.cos(theta) + Math.sin(Math.abs(theta)) - 1);
        const yFloor = DIE_HALF + Math.max(0, lift);
        d.y += (yFloor - d.y) * Math.min(1, dt * 16);
        diceMeshes[i].position.set(d.x, Math.max(yFloor, d.y), d.z);
        diceMeshes[i].quaternion.copy(qNow);
      });
      return;
    }

    // Basculement final amorti sur la face exacte
    const u = Math.min(1, (pNorm - 0.78) / 0.22);
    if (!settleSoundPlayed && u >= 0.22) {
      settleSoundPlayed = true;
      fx.clack(0.32, 1.05);
    }
    const tiltFactor = u >= 1 ? 0 : Math.pow(1 - u, 2.2) * Math.cos(u * Math.PI * 2.5);
    simDice.forEach((d, i) => {
      const theta = tiltFactor * d.teaseMaxRad;
      const qFinal = new THREE.Quaternion().setFromAxisAngle(d.teaseAxis, theta).multiply(d.qTarget.clone());
      const lift = DIE_HALF * (Math.cos(theta) + Math.sin(Math.abs(theta)) - 1);
      diceMeshes[i].position.set(d.x, DIE_HALF + Math.max(0, lift), d.z);
      diceMeshes[i].quaternion.copy(qFinal);
    });

    if (pNorm >= 1) finishReveal();
  }

  function finishReveal() {
    mode = "reveal";
    const isDouble = activeCount === 2 && simValues[0] === simValues[1];
    const isSix = activeCount === 1 && simValues[0] === 6;
    const isSpecial = isDouble || isSix;
    const sum = simValues.reduce((a, b) => a + b, 0);

    if (activeCount === 1) {
      resultPill.textContent = isSix ? `🎲 6 ! REJOUE ! 🔥` : `🎲 ${simValues[0]}`;
    } else {
      resultPill.textContent = isDouble
        ? `🎲 ${simValues[0]} + ${simValues[1]} = ${sum} ⚡ DOUBLE !`
        : `🎲 ${simValues[0]} + ${simValues[1]} = ${sum}`;
    }
    resultPill.classList.toggle("special", isSpecial);
    resultPill.classList.add("show");
    fx.reveal(isSpecial);

    const payload = simMeta;
    const onComplete = currentCallbacks.onComplete;

    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      hideOverlay();
      if (typeof onComplete === "function") onComplete(payload);
    }, isSpecial ? 880 : 650);
  }

  function drawSwipeTrail(now) {
    trailCtx.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
    for (let i = trailPoints.length - 1; i >= 0; i--) {
      if (now - trailPoints[i].t > 240) trailPoints.splice(i, 1);
    }
    if (trailPoints.length < 2) return;
    for (let i = 1; i < trailPoints.length; i++) {
      const a = trailPoints[i - 1], b = trailPoints[i];
      const alpha = Math.max(0, 1 - (now - b.t) / 240);
      trailCtx.strokeStyle = spinEnergy > 1.2
        ? `rgba(192, 132, 252, ${alpha * 0.92})`
        : `rgba(250, 204, 21, ${alpha * 0.88})`;
      trailCtx.lineWidth = 3 + alpha * 8;
      trailCtx.lineCap = "round";
      trailCtx.beginPath();
      trailCtx.moveTo(a.x, a.y);
      trailCtx.lineTo(b.x, b.y);
      trailCtx.stroke();
    }
  }

  let prevFrameT = performance.now();
  function animate(now) {
    if (mode === "idle") return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.04, (now - prevFrameT) / 1000);
    prevFrameT = now;

    if (mode === "ready") {
      const t = now * 0.0032;
      launchRing.visible = true;
      launchRing.position.set(grabOffsetX, 0.04, 3.05 + grabOffsetZ * 0.5);
      launchRing.rotation.z = t * 0.85;

      for (let i = 0; i < activeCount; i++) {
        const m = diceMeshes[i];
        const baseSpread = activeCount === 2 ? (i === 0 ? -1.1 : 1.1) : 0;
        const bob = dragging ? 0.65 : Math.sin(t * 1.4 + i) * 0.14;
        m.position.set(baseSpread + grabOffsetX, DIE_HALF + 0.35 + bob, 3.05 + grabOffsetZ);
        if (dragging) {
          m.rotation.y += dt * (4.8 + spinEnergy * 5.2);
          m.rotation.x += dt * (2.4 + spinEnergy * 3.0);
        } else {
          m.rotation.y = t * 0.75 + i * 0.9;
          m.rotation.x = 0.45 + Math.sin(t + i) * 0.16;
        }
      }
      drawSwipeTrail(now);
    } else if (mode === "throwing") {
      launchRing.visible = false;
      drawSwipeTrail(now);
      updateSimAnimation(dt);
    } else if (mode === "reveal") {
      launchRing.visible = false;
      trailCtx.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
    }

    renderer.render(scene, camera);
  }

  function startLoop() {
    cancelAnimationFrame(rafId);
    prevFrameT = performance.now();
    rafId = requestAnimationFrame(animate);
  }

  function triggerThrowFromFlick(flick) {
    if (mode !== "ready") return;
    mode = "throwing";
    dragging = false;
    overlayEl.classList.remove("interactive", "dragging");
    arrowEl.classList.add("hidden");
    actionsEl.classList.add("hidden");
    spinTag.classList.remove("show");

    const cryptoArr = new Uint32Array(activeCount + 2);
    if (window.crypto?.getRandomValues) window.crypto.getRandomValues(cryptoArr);
    else for (let i = 0; i < cryptoArr.length; i++) cryptoArr[i] = Math.floor(Math.random() * 0xffffffff);

    const gestureHash = Math.abs(Math.round((flick.vx * 131 + flick.vz * 257 + flick.curve * 419 + flick.startX * 97) * 100));
    const seed = (cryptoArr[0] ^ gestureHash ^ Date.now()) >>> 0;
    const values = [];
    for (let i = 0; i < activeCount; i++) {
      values.push(((cryptoArr[i + 1] ^ (gestureHash + i * 7919)) >>> 0) % 6 + 1);
    }

    const throwPayload = {
      id: `d3d_${Date.now()}_${(seed % 99999).toString(36)}`,
      count: activeCount,
      values,
      rollerName: currentCallbacks.rollerName || "",
      rollerColor: currentCallbacks.rollerColor || "#facc15",
      flick: {
        seed,
        vx: Math.round(flick.vx * 100) / 100,
        vy: Math.round(flick.vy * 100) / 100,
        vz: Math.round(flick.vz * 100) / 100,
        curve: Math.round(flick.curve * 100) / 100,
        startX: Math.round(flick.startX * 100) / 100
      },
      ts: Date.now()
    };

    seenThrowIds.add(throwPayload.id);
    simMeta = throwPayload;
    topPill.textContent = `🎲 ${throwPayload.rollerName || "Toi"} lance...`;
    buildSimForThrow(activeCount, values, throwPayload.flick);
    fx.whoosh(Math.min(1, Math.abs(flick.vz) / 16));

    if (typeof currentCallbacks.onRelease === "function") {
      currentCallbacks.onRelease(throwPayload);
    }
  }

  // --- GESTES POKÉBALL DIRECTS SUR LE PLATEAU ---
  function getCoords(e) {
    const rect = overlayEl.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top, w: rect.width || 1, h: rect.height || 1 };
  }

  overlayEl.addEventListener("pointerdown", (e) => {
    if (mode !== "ready") return;
    if (e.target.closest("#d3d-actions")) return;
    e.preventDefault();
    try { overlayEl.setPointerCapture(e.pointerId); } catch {}
    dragging = true;
    overlayEl.classList.add("dragging");
    arrowEl.classList.add("hidden");
    const pt = getCoords(e);
    const now = performance.now();
    pointerHistory = [{ x: pt.x, y: pt.y, t: now }];
    trailPoints = [{ x: pt.x, y: pt.y, t: now }];
    spinEnergy = 0;
    lastDragAngle = null;
    fx.grab();
  });

  overlayEl.addEventListener("pointermove", (e) => {
    if (!dragging || mode !== "ready") return;
    e.preventDefault();
    const pt = getCoords(e);
    const now = performance.now();
    pointerHistory.push({ x: pt.x, y: pt.y, t: now });
    while (pointerHistory.length > 14 || (pointerHistory.length > 2 && now - pointerHistory[0].t > 130)) {
      pointerHistory.shift();
    }
    trailPoints.push({ x: pt.x, y: pt.y, t: now });

    const nx = (pt.x / pt.w) * 2 - 1;
    const ny = (pt.y / pt.h) * 2 - 1;
    grabOffsetX = Math.max(-2.6, Math.min(2.6, nx * 3.2));
    grabOffsetZ = Math.max(-2.0, Math.min(0.85, (ny - 0.35) * 2.4));

    if (pointerHistory.length >= 3) {
      const prev = pointerHistory[pointerHistory.length - 2];
      const dx = pt.x - prev.x, dy = pt.y - prev.y;
      if (Math.hypot(dx, dy) > 4) {
        const ang = Math.atan2(dy, dx);
        if (lastDragAngle !== null) {
          let da = ang - lastDragAngle;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          spinEnergy = Math.min(3.0, spinEnergy + Math.abs(da) * 0.45);
        }
        lastDragAngle = ang;
      }
    }
    spinTag.classList.toggle("show", spinEnergy > 1.05);
  });

  function finishDrag(e) {
    if (!dragging || mode !== "ready") return;
    dragging = false;
    overlayEl.classList.remove("dragging");
    try { overlayEl.releasePointerCapture(e.pointerId); } catch {}

    const first = pointerHistory[0];
    const last = pointerHistory[pointerHistory.length - 1];
    const dx = first && last ? (last.x - first.x) : 0;
    const dy = first && last ? (last.y - first.y) : 0;
    const dtMs = first && last ? Math.max(18, last.t - first.t) : 80;
    const dist = Math.hypot(dx, dy);

    if (dist < 18) {
      grabOffsetX = 0;
      grabOffsetZ = 0;
      arrowEl.classList.remove("hidden");
      topPill.textContent = "👆 Glisse vers le haut sur le plateau pour lancer !";
      return;
    }

    const rect = overlayEl.getBoundingClientRect();
    const vxNorm = (dx / Math.max(1, rect.width)) / (dtMs / 1000);
    const vyNorm = (-dy / Math.max(1, rect.height)) / (dtMs / 1000);
    const power = Math.max(0.45, Math.min(2.6, Math.abs(vyNorm) * 0.85 + Math.abs(vxNorm) * 0.35));
    const curveSign = dx >= 0 ? 1 : -1;

    triggerThrowFromFlick({
      vx: Math.max(-10, Math.min(10, vxNorm * 5.6)),
      vy: 6.4 + Math.min(5.2, power * 2.4),
      vz: -(9.2 + Math.min(10.5, power * 4.9)),
      curve: spinEnergy > 0.8 ? curveSign * Math.min(2.6, spinEnergy) : (vxNorm * 0.35),
      startX: grabOffsetX
    });
  }

  overlayEl.addEventListener("pointerup", finishDrag);
  overlayEl.addEventListener("pointercancel", finishDrag);

  quickBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (mode !== "ready") return;
    triggerThrowFromFlick({
      vx: (Math.random() - 0.5) * 7.2,
      vy: 7.5 + Math.random() * 2.8,
      vz: -(11.8 + Math.random() * 5.0),
      curve: (Math.random() - 0.5) * 2.2,
      startX: (Math.random() - 0.5) * 1.8
    });
  });

  cancelBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (mode === "ready") {
      const cb = currentCallbacks.onCancel;
      hideOverlay();
      if (typeof cb === "function") cb();
    }
  });

  function hideOverlay() {
    clearTimeout(hideTimer);
    cancelAnimationFrame(rafId);
    rafId = null;
    mode = "idle";
    dragging = false;
    diceMeshes[0].visible = false;
    diceMeshes[1].visible = false;
    launchRing.visible = false;
    overlayEl.classList.remove("visible", "interactive", "dragging");
    topPill.classList.add("hidden");
    arrowEl.classList.add("hidden");
    actionsEl.classList.add("hidden");
    spinTag.classList.remove("show");
    resultPill.classList.remove("show", "special");
    trailCtx.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
    renderer.clear();
  }

  function showCommon({ count = 1, label = "", accentColor = "#facc15" }) {
    clearTimeout(hideTimer);
    activeCount = count === 2 ? 2 : 1;
    diceMeshes[0].visible = true;
    diceMeshes[1].visible = activeCount === 2;
    overlayEl.style.setProperty("--d3d-ac", accentColor);
    if (label) {
      topPill.textContent = label;
      topPill.classList.remove("hidden");
    } else {
      topPill.classList.add("hidden");
    }
    resultPill.classList.remove("show", "special");
    resultPill.textContent = "";
    spinTag.classList.remove("show");
    trailPoints = [];
    grabOffsetX = 0;
    grabOffsetZ = 0;

    overlayEl.classList.add("visible");
    resizeToHost();
    startLoop();
  }

  const onWinResize = () => { if (mode !== "idle") resizeToHost(); };
  window.addEventListener("resize", onWinResize);

  return {
    /**
     * Attache (ou ré-attache sans couper l'animation) la couche 3D transparente sur le plateau courant.
     */
    attach(boardEl) {
      if (!boardEl) return;
      hostBoardEl = boardEl;
      if (getComputedStyle(boardEl).position === "static") {
        boardEl.style.position = "relative";
      }
      if (overlayEl.parentElement !== boardEl) {
        boardEl.appendChild(overlayEl);
      }
      if (mode !== "idle") resizeToHost();
    },

    /**
     * Active le lancer interactif Pokéball directement sur le plateau.
     */
    promptThrow({
      count = 1,
      title = "",
      accentColor = "#facc15",
      rollerName = "",
      rollerColor = "#facc15",
      onRelease = null,
      onComplete = null,
      onCancel = null
    } = {}) {
      currentCallbacks = { rollerName, rollerColor, onRelease, onComplete, onCancel };
      mode = "ready";
      overlayEl.classList.add("interactive");
      arrowEl.classList.remove("hidden");
      actionsEl.classList.remove("hidden");
      const label = title || (count === 2
        ? "👆 Attrape les 2 dés et lance-les sur le plateau !"
        : "👆 Attrape le dé et lance-le sur le plateau !");
      showCommon({ count, label, accentColor });
    },

    /**
     * Rejoue en direct sur le plateau le lancer d'un autre joueur ou d'un Bot.
     */
    playThrow(throwData, { title = "", onComplete = null } = {}) {
      if (!throwData || !throwData.id || !Array.isArray(throwData.values)) return false;
      if (seenThrowIds.has(throwData.id)) return false;
      seenThrowIds.add(throwData.id);

      currentCallbacks = { onComplete };
      mode = "throwing";
      overlayEl.classList.remove("interactive", "dragging");
      arrowEl.classList.add("hidden");
      actionsEl.classList.add("hidden");

      const count = throwData.count === 2 ? 2 : 1;
      simMeta = throwData;
      buildSimForThrow(count, throwData.values, throwData.flick || {});
      const label = title || `🎲 ${throwData.rollerName || "Joueur"} lance...`;
      showCommon({ count, label, accentColor: throwData.rollerColor || "#facc15" });
      fx.whoosh(0.8);
      return true;
    },

    hasSeen(id) {
      return Boolean(id && seenThrowIds.has(id));
    },

    isBusy() {
      return mode === "throwing" || mode === "reveal";
    },

    isOpen() {
      return mode !== "idle";
    },

    hide() {
      hideOverlay();
    },

    destroy() {
      hideOverlay();
      window.removeEventListener("resize", onWinResize);
      renderer.dispose();
      overlayEl.remove();
    }
  };
}

export const createDice3DTray = createDice3DOverlay;
