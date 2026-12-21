// =========================================================
// SMASH / STREET FIGHTER PIXEL-ART 2D — TRAILEURS VS POKÉMONS (V2)
// Fix PvP serverNow() • Triangle Grab/Shield/Strike • 8-Dir • Ledge Grab • 3 Étages
// =========================================================

const W = 640;
const H = 360;
const GRAVITY = 1260;
const MAX_FALL = 640;
const BLAST = { left: -120, right: W + 120, top: -180, bottom: H + 110 };

// --- 8 COMBATTANTS PIXEL-ART (CHACUN AVEC 4 SPÉCIALES : NEUTRE / CÔTÉ / HAUT / BAS) ---
const FIGHTERS = {
  kilian: {
    id: "kilian",
    name: "Kilian Jornet",
    tag: "TRAIL",
    accent: "#38bdf8",
    speed: 255,
    jump: 470,
    maxJumps: 2,
    weight: 0.94,
    normal: { name: "Bâtons Carbone", dmg: 8, kb: 175, range: 46, cd: 250, col: "#e2e8f0" },
    specials: {
      neutral: { name: "Jet de Bâton",     type: "proj",     dmg: 10, kb: 195, cd: 680,  col: "#bae6fd" },
      side:    { name: "Foulée Skyrun",    type: "dash",     dmg: 13, kb: 245, cd: 860,  col: "#38bdf8" },
      up:      { name: "Dash Piolet D+",   type: "updash",   dmg: 13, kb: 250, cd: 900,  col: "#0ea5e9" },
      down:    { name: "Éboulis Alpin",    type: "twinwave", dmg: 14, kb: 260, cd: 1050, col: "#94a3b8" }
    },
    superMove: { name: "AVALANCHE DE L'EVEREST", type: "avalanche", dmg: 30, kb: 430, col: "#bae6fd" },
    palette: {
      ".": null,
      "h": "#ef4444",
      "k": "#1e293b",
      "s": "#f5c29b",
      "w": "#f8fafc",
      "b": "#0ea5e9",
      "p": "#0f172a",
      "c": "#facc15"
    },
    sprite: [
      "....hhhh....",
      "...hkkkkh...",
      "...kssssk...",
      "...ks..sk...",
      "....ssss....",
      "..bwwwwwwb..",
      "..bwwbwwwb..",
      "..swwwwwws..",
      "...pppppp...",
      "...pp..pp...",
      "...ss..ss...",
      "...ss..ss...",
      "..cc....cc..",
      "..cc....cc.."
    ]
  },

  pommeret: {
    id: "pommeret",
    name: "Ludo Pommeret",
    tag: "ULTRA",
    accent: "#facc15",
    speed: 215,
    jump: 445,
    maxJumps: 2,
    weight: 1.22,
    normal: { name: "Coup de Flasque", dmg: 12, kb: 220, range: 45, cd: 340, col: "#38bdf8" },
    specials: {
      neutral: { name: "Bol de Soupe",     type: "lob",       dmg: 15, kb: 265, cd: 920,  col: "#f59e0b" },
      side:    { name: "Tracteur Ultra",   type: "heavydash", dmg: 17, kb: 310, cd: 1050, col: "#fb5607" },
      up:      { name: "Via Ferrata",      type: "updash",    dmg: 13, kb: 245, cd: 950,  col: "#facc15" },
      down:    { name: "Pause Ravito",     type: "heal",      dmg: 8,  kb: 210, cd: 1650, col: "#4ade80" }
    },
    superMove: { name: "TEMPO HARDROCK 100", type: "quake", dmg: 34, kb: 470, col: "#facc15" },
    palette: {
      ".": null,
      "g": "#cbd5e1",
      "l": "#0f172a",
      "s": "#f0b78f",
      "b": "#2563eb",
      "y": "#facc15",
      "f": "#38bdf8",
      "p": "#1e293b",
      "o": "#fb5607"
    },
    sprite: [
      "....gggg....",
      "...gllllg...",
      "...sggggs...",
      "...sggggs...",
      "....gggg....",
      "..fbbbbbbf..",
      "..fbyyyybf..",
      "..sbbbbbbs..",
      "...pppppp...",
      "...pp..pp...",
      "...ss..ss...",
      "...ss..ss...",
      "..oo....oo..",
      "..oo....oo.."
    ]
  },

  gressier: {
    id: "gressier",
    name: "Jimmy Gressier",
    tag: "10KM",
    accent: "#fb7185",
    speed: 275,
    jump: 465,
    maxJumps: 2,
    weight: 0.90,
    normal: { name: "Pointes d'Athlé", dmg: 7, kb: 165, range: 45, cd: 205, col: "#fb7185" },
    specials: {
      neutral: { name: "Salve de Pointes", type: "burst",  dmg: 7,  kb: 155, cd: 720,  col: "#ff006e" },
      side:    { name: "Glissade Finish",  type: "slide",  dmg: 14, kb: 265, cd: 860,  col: "#38bdf8" },
      up:      { name: "Foulée Bond",      type: "updash", dmg: 12, kb: 235, cd: 880,  col: "#ef4444" },
      down:    { name: "Virage Épingle",   type: "spin",   dmg: 13, kb: 245, cd: 900,  col: "#f8fafc" }
    },
    superMove: { name: "RECORD D'EUROPE 27'07", type: "blitz", dmg: 32, kb: 440, col: "#f43f5e" },
    palette: {
      ".": null,
      "y": "#fde047",
      "s": "#f6c6a0",
      "b": "#1d4ed8",
      "w": "#ffffff",
      "r": "#ef4444",
      "p": "#1e3a8a",
      "n": "#ff006e",
      "k": "#0f172a"
    },
    sprite: [
      "...yyyyyy...",
      "..yyyyyyyy..",
      "...ssssss...",
      "...sk..ks...",
      "....ssss....",
      "..sbbwwrrs..",
      "..sbbwwrrs..",
      "..sbbbbbbs..",
      "...pppppp...",
      "...pp..pp...",
      "...ss..ss...",
      "...ss..ss...",
      "..nn....nn..",
      "..nn....nn.."
    ]
  },

  bolt: {
    id: "bolt",
    name: "Usain Bolt",
    tag: "SPRINT",
    accent: "#eab308",
    speed: 310,
    jump: 485,
    maxJumps: 2,
    weight: 0.96,
    normal: { name: "Jab 9\"58", dmg: 8, kb: 175, range: 46, cd: 200, col: "#facc15" },
    specials: {
      neutral: { name: "Éclair 9\"58",     type: "proj",     dmg: 10, kb: 200, cd: 640,  col: "#fde047" },
      side:    { name: "Starting-Block",   type: "dash",     dmg: 14, kb: 265, cd: 820,  col: "#facc15" },
      up:      { name: "Bond Foudroyant",  type: "updash",   dmg: 14, kb: 265, cd: 880,  col: "#16a34a" },
      down:    { name: "Onde Foudre",      type: "twinwave", dmg: 13, kb: 250, cd: 960,  col: "#facc15" }
    },
    superMove: { name: "POSE TO DI WORLD", type: "boltstorm", dmg: 34, kb: 460, col: "#fde047" },
    palette: {
      ".": null,
      "k": "#111827",
      "s": "#6b3e26",
      "y": "#facc15",
      "g": "#16a34a",
      "p": "#090b14",
      "o": "#fbbf24"
    },
    sprite: [
      "....kkkk....",
      "...kkkkkk...",
      "...ssssss...",
      "...sk..ks...",
      "....ssss....",
      "..syyggyys..",
      "..syyyyyys..",
      "..sygkkgys..",
      "...pppppp...",
      "...pp..pp...",
      "...ss..ss...",
      "...ss..ss...",
      "..oo....oo..",
      "..oo....oo.."
    ]
  },

  pikachu: {
    id: "pikachu",
    name: "Pikachu",
    tag: "POKÉ",
    accent: "#facc15",
    speed: 280,
    jump: 480,
    maxJumps: 2,
    weight: 0.80,
    normal: { name: "Queue de Fer", dmg: 8, kb: 175, range: 44, cd: 230, col: "#e2e8f0" },
    specials: {
      neutral: { name: "Boule Élek",       type: "proj",          dmg: 11, kb: 210, cd: 660,  col: "#facc15" },
      side:    { name: "Coud'Krâne",       type: "dash",          dmg: 14, kb: 265, cd: 860,  col: "#fde047" },
      up:      { name: "Vive-Attaque",     type: "teleport_dash", dmg: 9,  kb: 195, cd: 900,  col: "#fef08a" },
      down:    { name: "Tonnerre",         type: "thunder_self",  dmg: 18, kb: 315, cd: 1200, col: "#fef08a" }
    },
    superMove: { name: "FATAL-FOUDRE", type: "thunder", dmg: 32, kb: 455, col: "#fef08a" },
    palette: {
      ".": null,
      "k": "#0f172a",
      "y": "#facc15",
      "r": "#ef4444",
      "b": "#92400e",
      "o": "#eab308"
    },
    sprite: [
      ".k........k.",
      ".ky......yk.",
      "..yy....yy..",
      "..yyyyyyyy..",
      "..yk.yy.ky..",
      "..ryyyyyyr..",
      "...yyyyyy...",
      "..yyyyyyyyb.",
      "..yyyyyyybb.",
      "..yyyyyyby..",
      "...yyyyyy...",
      "...yo..oy...",
      "..yy....yy..",
      "............"
    ]
  },

  dracaufeu: {
    id: "dracaufeu",
    name: "Dracaufeu",
    tag: "POKÉ",
    accent: "#fb5607",
    speed: 235,
    jump: 452,
    maxJumps: 3, // Ailes : 3 sauts !
    weight: 1.15,
    normal: { name: "Griffe Acier", dmg: 11, kb: 210, range: 48, cd: 300, col: "#fdba74" },
    specials: {
      neutral: { name: "Lance-Flammes",    type: "flame",     dmg: 13, kb: 225, cd: 720,  col: "#fb5607" },
      side:    { name: "Boutefeu",         type: "heavydash", dmg: 18, kb: 330, cd: 1020, col: "#ff4400" },
      up:      { name: "Vol Draco",        type: "updash",    dmg: 14, kb: 270, cd: 920,  col: "#f97316" },
      down:    { name: "Piqué Sismique",   type: "slam",      dmg: 17, kb: 305, cd: 1080, col: "#ef4444" }
    },
    superMove: { name: "DÉFLAGRATION", type: "fireblast", dmg: 35, kb: 485, col: "#ff5500" },
    palette: {
      ".": null,
      "o": "#f97316",
      "c": "#fef3c7",
      "t": "#0d9488",
      "k": "#0f172a",
      "f": "#facc15",
      "r": "#ef4444"
    },
    sprite: [
      "...o....o...",
      "...oooooo...",
      "...okooko...",
      "....oooo....",
      ".tooooooooot",
      "ttooccccoott",
      "ttooccccoott",
      ".tooccccoot.",
      "...oooooo.rf",
      "...oo..oorff",
      "...oo..oo.r.",
      "..ooo..ooo..",
      "..cc....cc..",
      "............"
    ]
  },

  mewtwo: {
    id: "mewtwo",
    name: "Mewtwo",
    tag: "POKÉ",
    accent: "#c084fc",
    speed: 265,
    jump: 495,
    maxJumps: 2,
    weight: 0.88,
    normal: { name: "Gifle Psy", dmg: 9, kb: 195, range: 50, cd: 265, col: "#d8b4fe" },
    specials: {
      neutral: { name: "Ball'Ombre",       type: "shadowball",   dmg: 15, kb: 260, cd: 800,  col: "#a855f7" },
      side:    { name: "Choc Mental",      type: "proj_big",     dmg: 13, kb: 250, cd: 880,  col: "#d8b4fe" },
      up:      { name: "Téléportation",    type: "teleport",     dmg: 0,  kb: 0,   cd: 950,  col: "#c084fc" },
      down:    { name: "Barrière Psy",     type: "counter_wave", dmg: 12, kb: 260, cd: 1050, col: "#e879f9" }
    },
    superMove: { name: "FRAPPE PSY COSMIQUE", type: "psynova", dmg: 34, kb: 475, col: "#c084fc" },
    palette: {
      ".": null,
      "w": "#e2e8f0",
      "v": "#9333ea",
      "p": "#c084fc",
      "k": "#1e1b4b"
    },
    sprite: [
      "...w....w...",
      "...wwwwww...",
      "...wkwwkw...",
      "....wwww....",
      "...wwwwww...",
      "..pwwwwwwp..",
      "...wwvvww...",
      "...wwvvwwv..",
      "...wwvvwwvv.",
      "...ww..ww.vv",
      "...ww..ww.v.",
      "...ww..ww...",
      "..ww....ww..",
      "............"
    ]
  },

  ronflex: {
    id: "ronflex",
    name: "Ronflex",
    tag: "POKÉ",
    accent: "#14b8a6",
    speed: 190,
    jump: 440,
    maxJumps: 2,
    weight: 1.48,
    normal: { name: "Baffe Poids Lourd", dmg: 15, kb: 260, range: 47, cd: 400, col: "#99f6e4" },
    specials: {
      neutral: { name: "Coup de Bide",     type: "bump",   dmg: 14, kb: 280, cd: 820,  col: "#2dd4bf" },
      side:    { name: "Roulade",          type: "slide",  dmg: 16, kb: 300, cd: 950,  col: "#14b8a6" },
      up:      { name: "Bond du Titan",    type: "updash", dmg: 16, kb: 290, cd: 1050, col: "#5eead4" },
      down:    { name: "Plaquage Sismique",type: "slam",   dmg: 19, kb: 330, cd: 1120, col: "#2dd4bf" }
    },
    superMove: { name: "MÉTÉORITE TITAN", type: "meteor", dmg: 38, kb: 520, col: "#14b8a6" },
    palette: {
      ".": null,
      "t": "#0f766e",
      "c": "#fef3c7",
      "k": "#0f172a",
      "p": "#d97706"
    },
    sprite: [
      "..t......t..",
      "..tttttttt..",
      ".ttccccccct.",
      ".ttckcckctt.",
      ".ttccccccct.",
      "tttttttttttt",
      "ttccccccccct",
      "ttccccccccct",
      "ttccccccccct",
      "ttccccccccct",
      ".tttttttttt.",
      ".tppp..pppt.",
      ".tppp..pppt.",
      "............"
    ]
  }
};

const FIGHTER_ORDER = ["kilian", "pommeret", "gressier", "bolt", "pikachu", "dracaufeu", "mewtwo", "ronflex"];

// --- 3 ARÈNES À 3 ÉTAGES (BATTLEFIELD : SOL + 2 LATÉRALES + 1 SOMMET) ---
const STAGES = {
  nore: {
    id: "nore",
    icon: "🏔️",
    name: "Pic de Nore (3 Étages)",
    desc: "Battlefield classique à 3 étages — nuages mobiles, émetteur rouge & bords saisissables.",
    main: { x: 110, y: 280, w: 420, h: 24 },
    plats: [
      { x: 138, y: 212, w: 112 },
      { x: 390, y: 212, w: 112 },
      { x: 256, y: 144, w: 128 }
    ]
  },
  stade: {
    id: "stade",
    icon: "🏟️",
    name: "Stade Olympique (3 Étages)",
    desc: "3 étages larges — projecteurs en mouvement & foule qui saute.",
    main: { x: 96, y: 280, w: 448, h: 24 },
    plats: [
      { x: 128, y: 212, w: 126 },
      { x: 386, y: 212, w: 126 },
      { x: 262, y: 144, w: 116 }
    ]
  },
  indigo: {
    id: "indigo",
    icon: "🌌",
    name: "Arène Indigo (3 Étages)",
    desc: "3 étages dont des plateformes glissantes dans un ciel galactique animé.",
    main: { x: 120, y: 280, w: 400, h: 24 },
    plats: [
      { x: 140, y: 212, w: 108, moveX: 26, spd: 1.0, phase: 0 },
      { x: 392, y: 212, w: 108, moveX: 26, spd: 1.0, phase: Math.PI },
      { x: 264, y: 144, w: 112, moveX: 44, spd: 0.85, phase: Math.PI / 2 }
    ]
  }
};

// --- BRUITAGES RÉTRO 8-BITS / 16-BITS ---
function createSmashAudio() {
  let ac = null;
  const ensure = () => {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    return ac;
  };
  const sq = (f1, f2, dur, type = "square", vol = 0.16, delay = 0) => {
    const a = ensure(); if (!a) return;
    const now = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, now);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(25, f2), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g); g.connect(a.destination);
    o.start(now); o.stop(now + dur + 0.02);
  };
  const noise = (dur, freq, vol = 0.22) => {
    const a = ensure(); if (!a) return;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.4));
    const src = a.createBufferSource(); src.buffer = buf;
    const flt = a.createBiquadFilter(); flt.type = "bandpass"; flt.frequency.value = freq;
    const g = a.createGain(); g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    src.connect(flt); flt.connect(g); g.connect(a.destination); src.start();
  };
  return {
    jump: () => sq(220, 520, 0.11, "square", 0.11),
    ledge: () => sq(340, 620, 0.08, "triangle", 0.14),
    grab: () => { sq(420, 260, 0.08, "square", 0.14); sq(620, 380, 0.08, "triangle", 0.12, 0.05); },
    counter: () => { sq(780, 1280, 0.12, "sawtooth", 0.18); noise(0.11, 1400, 0.22); },
    hit: (heavy = false) => { noise(heavy ? 0.16 : 0.09, heavy ? 420 : 900, heavy ? 0.28 : 0.18); sq(heavy ? 180 : 320, 55, heavy ? 0.16 : 0.09, "sawtooth", 0.18); },
    special: () => { sq(320, 740, 0.16, "triangle", 0.18); sq(520, 960, 0.12, "square", 0.1, 0.04); },
    heal: () => { sq(440, 660, 0.1, "sine", 0.15); sq(660, 990, 0.16, "sine", 0.15, 0.09); },
    shield: () => sq(880, 560, 0.08, "triangle", 0.16),
    shieldBreak: () => { noise(0.32, 1800, 0.3); sq(620, 90, 0.35, "sawtooth", 0.22); },
    superFx: () => {
      [261, 329, 392, 523, 784].forEach((f, i) => sq(f, f * 1.15, 0.24, "square", 0.15, i * 0.045));
      noise(0.35, 600, 0.28);
    },
    ko: () => { noise(0.42, 320, 0.36); sq(420, 48, 0.45, "sawtooth", 0.25); },
    win: () => [523, 659, 784, 1046].forEach((f, i) => sq(f, f, 0.22, "square", 0.15, i * 0.09))
  };
}

function dirArrowLabel(dx, dy) {
  if (dx === 0 && dy < 0) return "↑";
  if (dx > 0 && dy < 0) return "↗";
  if (dx > 0 && dy === 0) return "→";
  if (dx > 0 && dy > 0) return "↘";
  if (dx === 0 && dy > 0) return "↓";
  if (dx < 0 && dy > 0) return "↙";
  if (dx < 0 && dy === 0) return "←";
  if (dx < 0 && dy < 0) return "↖";
  return "•";
}

// --- RENDU PIXEL-ART + ANIMATIONS LIÉES AUX % DE DÉGÂTS ---
function drawPixelFighter(g, def, cx, bottomY, facing, opts = {}) {
  const px = opts.pixelSize || 3;
  const rows = def.sprite;
  const cols = rows[0].length;
  const w = cols * px;
  const h = rows.length * px;
  const dmg = opts.dmg || 0;
  const animT = opts.animT || 0;

  // Fatigue visuelle selon les %
  const tired = dmg >= 80;
  const critical = dmg >= 120;
  const jitterX = critical ? Math.sin(animT * 52) * 1.4 : 0;
  const breathAmp = critical ? 2.6 : (tired ? 1.8 : 0.8);
  const idleBreath = opts.walking ? Math.sin(animT * 18) * 2 : (opts.ledgeSide ? 0 : Math.sin(animT * (critical ? 14 : (tired ? 9 : 4))) * breathAmp);
  const tilt = opts.sliding
    ? 0.45 * facing
    : (opts.dashing ? 0.22 * facing : (opts.ledgeSide ? -0.14 * facing : (critical ? 0.12 * facing : (tired ? 0.07 * facing : 0))));
  const scaleY = opts.ledgeSide ? 0.96 : (critical ? 0.93 : (tired ? 0.96 : 1));
  const redPulse = critical && Math.floor(animT * 10) % 2 === 0;

  g.save();
  g.translate(Math.round(cx + jitterX), Math.round(bottomY + idleBreath));
  if (tilt) g.rotate(tilt);
  if (scaleY !== 1) g.scale(1, scaleY);
  if (facing < 0) g.scale(-1, 1);

  const flashWhite = Boolean(opts.flash);
  const startX = -Math.round(w / 2);
  const startY = -h;

  // Contour rouge clignotant en état critique (120%+)
  if (critical && !opts.portrait) {
    g.strokeStyle = redPulse ? "#ef4444" : "#f97316";
    g.lineWidth = 2;
    g.strokeRect(startX - 2, startY - 2, w + 4, h + 4);
  }

  for (let r = 0; r < rows.length; r++) {
    const line = rows[r];
    for (let c = 0; c < cols; c++) {
      const ch = line[c];
      const col = def.palette[ch];
      if (!col) continue;
      let yOff = 0;
      if (opts.walking && r >= 10) {
        const step = Math.sin(animT * 18) > 0;
        if ((c < 6 && step) || (c >= 6 && !step)) yOff = -px;
      }
      g.fillStyle = flashWhite ? "#ffffff" : (redPulse && r % 2 === 0 ? "#fca5a5" : col);
      g.fillRect(startX + c * px, startY + r * px + yOff, px, px);
    }
  }

  // Bras accroché au bord pendant le Ledge Grab
  if (opts.ledgeSide && !opts.portrait) {
    g.fillStyle = def.palette.s || "#facc15";
    g.fillRect(Math.round(w * 0.25), -h - 8, 6, 14);
    g.fillStyle = "#facc15";
    g.fillRect(Math.round(w * 0.25) - 2, -h - 10, 10, 5);
  }

  // Main / halo violet du Grab
  if (opts.grabbing && !opts.portrait) {
    g.fillStyle = "#c084fc";
    g.fillRect(Math.round(w * 0.35), -Math.round(h * 0.62), 20, 4);
    g.fillStyle = "#ffffff";
    g.fillRect(Math.round(w * 0.35) + 16, -Math.round(h * 0.72), 6, 14);
    g.fillRect(Math.round(w * 0.35) + 20, -Math.round(h * 0.68), 4, 4);
  }

  g.restore();

  // Arc / traînée d'attaque directionnelle (8 directions exactes !)
  if (opts.attackFlash && !opts.portrait) {
    const ang = opts.slashAngle ?? (facing > 0 ? 0 : Math.PI);
    g.save();
    g.translate(Math.round(cx), Math.round(bottomY - h * 0.52));
    g.rotate(ang);
    g.fillStyle = def.normal.col || "#ffffff";
    g.fillRect(14, -7, 26, 14);
    g.fillStyle = "#ffffff";
    g.fillRect(20, -3, 22, 6);
    g.restore();
  }

  // Détails de sueur & vapeur en fonction des % (au-dessus de la tête)
  if (!opts.portrait && dmg >= 40) {
    // Gouttes de sueur bleues (40%+)
    const swPhase = (animT * 2.4) % 1;
    g.fillStyle = "#38bdf8";
    g.fillRect(Math.round(cx + facing * 13), Math.round(bottomY - h - 2 + swPhase * 12), 3, 4);
    if (dmg >= 80) {
      const sw2 = ((animT * 2.8) + 0.5) % 1;
      g.fillRect(Math.round(cx - facing * 14), Math.round(bottomY - h + 2 + sw2 * 10), 3, 4);
    }
  }
  if (!opts.portrait && critical) {
    // Alerte critique ! clignotante
    g.fillStyle = redPulse ? "#ef4444" : "#facc15";
    g.font = "900 12px monospace";
    g.textAlign = "center";
    g.fillText("!", Math.round(cx + facing * 18), Math.round(bottomY - h - 4));
  }
}

function renderPortraitDataUrl(fighterId) {
  const def = FIGHTERS[fighterId] || FIGHTERS.kilian;
  const c = document.createElement("canvas");
  c.width = 48; c.height = 48;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  drawPixelFighter(g, def, 24, 46, 1, { pixelSize: 3, portrait: true });
  return c.toDataURL();
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  let latestState = null;
  let allRecords = {};
  let currentMatchId = null;
  let engine = null;

  let cfgStage = "nore";
  let cfgStocks = 3;
  let cfgBots = null;
  let myPick = "kilian";

  const portraitCache = {};
  FIGHTER_ORDER.forEach((id) => { portraitCache[id] = renderPortraitDataUrl(id); });

  container.innerHTML = `
    <style>
      .sm-shell { display: flex; flex-direction: column; gap: 12px; width: 100%; }
      .sm-shell:fullscreen { background: #05070e; padding: 10px 14px; overflow-y: auto; }
      .sm-shell:fullscreen .sm-stage-wrap { max-width: none; height: calc(100vh - 165px); }
      #sm-root { display: flex; flex-direction: column; gap: 14px; width: 100%; }

      .sm-card { display: flex; flex-direction: column; gap: 14px; }
      .sm-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

      .sm-roster-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(195px, 1fr)); gap: 10px;
      }
      .sm-char-btn {
        padding: 10px; border-radius: 12px; text-align: left; cursor: pointer;
        background: rgba(10, 14, 26, 0.94); border: 2px solid rgba(255,255,255,0.14);
        color: #f8fafc; display: flex; flex-direction: column; gap: 6px; transition: 0.13s;
      }
      .sm-char-btn:hover { border-color: var(--ac); transform: translateY(-2px); }
      .sm-char-btn.picked {
        border-color: var(--ac);
        background: color-mix(in srgb, var(--ac) 20%, rgba(10, 14, 26, 0.96));
        box-shadow: 0 0 18px color-mix(in srgb, var(--ac) 34%, transparent);
      }
      .sm-char-head { display: flex; align-items: center; gap: 9px; }
      .sm-port {
        width: 46px; height: 46px; image-rendering: pixelated; border-radius: 9px;
        background: rgba(0,0,0,0.45); border: 1.5px solid var(--ac); flex-shrink: 0;
      }
      .sm-tag {
        font-size: 0.64rem; font-weight: 900; padding: 1px 6px; border-radius: 99px;
        background: rgba(255,255,255,0.1); color: var(--ac); display: inline-block;
      }
      .sm-moves-mini { font-size: 0.69rem; color: #cbd5e1; line-height: 1.32; }
      .sm-moves-mini strong { color: #ffb703; }

      .sm-triangle-bar {
        display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap;
        padding: 6px 12px; border-radius: 10px; font-size: 0.78rem; font-weight: 800;
        background: rgba(168, 85, 247, 0.14); border: 1px solid rgba(168, 85, 247, 0.45); color: #e9d5ff;
      }

      .sm-opt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
      .sm-opt-card {
        background: rgba(8, 11, 22, 0.92); border: 1px solid rgba(255,255,255,0.12);
        border-radius: 12px; padding: 11px; display: flex; flex-direction: column; gap: 8px;
      }
      .sm-chip {
        padding: 6px 10px; border-radius: 8px; font-size: 0.78rem; font-weight: 800;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
        color: #cbd5e1; cursor: pointer;
      }
      .sm-chip.active { border-color: #ff006e; background: rgba(255, 0, 110, 0.22); color: #ffffff; }

      .sm-toolbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
      .sm-keys { display: flex; flex-wrap: wrap; gap: 5px; font-size: 0.72rem; color: #cbd5e1; }
      .sm-key { padding: 3px 7px; border-radius: 7px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16); }
      .sm-key strong { color: #ffb703; }

      .sm-stage-wrap {
        position: relative; width: 100%; aspect-ratio: 16 / 9; max-height: 68vh;
        margin: 0 auto; border-radius: 14px; overflow: hidden;
        background: #060812; border: 2px solid rgba(255, 0, 110, 0.45);
        box-shadow: 0 12px 36px rgba(0,0,0,0.6); user-select: none;
      }
      .sm-canvas {
        width: 100%; height: 100%; display: block;
        image-rendering: pixelated; image-rendering: crisp-edges;
      }

      .sm-hud-strip {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 10px;
      }
      .sm-f-card {
        background: rgba(10, 14, 26, 0.94); border: 2px solid var(--fc, #38bdf8);
        border-radius: 12px; padding: 8px 10px; display: flex; flex-direction: column; gap: 5px;
      }
      .sm-f-card.ko { opacity: 0.4; filter: grayscale(0.9); }
      .sm-f-card.danger { border-color: #ef4444; box-shadow: 0 0 14px rgba(239, 68, 68, 0.35); }
      .sm-f-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
      .sm-pct { font-size: 1.55rem; font-weight: 900; line-height: 1; font-family: ui-monospace, monospace; }
      .sm-super-bar {
        width: 100%; height: 8px; border-radius: 99px; overflow: hidden;
        background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.18);
      }
      .sm-super-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #00d4ff, #fb5607); transition: width 0.08s; }
      .sm-super-fill.ready {
        background: linear-gradient(90deg, #facc15, #ff006e, #00d4ff);
        animation: smSuperGlow 0.55s infinite alternate;
      }
      @keyframes smSuperGlow { from { filter: brightness(1); } to { filter: brightness(1.55); } }

      .sm-end-ov {
        position: absolute; inset: 0; background: rgba(5, 7, 15, 0.84); backdrop-filter: blur(5px);
        display: flex; align-items: center; justify-content: center; padding: 18px; z-index: 6;
      }
      .sm-end-ov.hidden { display: none; }
      .sm-end-box {
        background: rgba(12, 16, 30, 0.96); border: 2px solid #ffb703; border-radius: 16px;
        padding: 20px 24px; max-width: 460px; width: 100%; text-align: center;
        display: flex; flex-direction: column; gap: 12px;
      }
      .sm-hof {
        background: rgba(8, 11, 22, 0.88); border: 1px solid rgba(255, 0, 110, 0.35);
        border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px;
      }
      .sm-hof-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 0.84rem; padding: 5px 9px; border-radius: 8px; background: rgba(255,255,255,0.04);
      }
    </style>
    <div id="sm-shell" class="sm-shell"><div id="sm-root"></div></div>
  `;

  const shellEl = container.querySelector("#sm-shell");
  const root = container.querySelector("#sm-root");

  function toggleFullscreen() {
    if (!document.fullscreenElement) shellEl.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  function destroyEngine() {
    if (engine) { engine.destroy(); engine = null; }
  }

  function effectiveBots() {
    const nbHumans = Object.keys(ctx.getPlayers()).length;
    if (cfgBots !== null) return cfgBots;
    return nbHumans === 1 ? 1 : 0;
  }

  async function startMatch() {
    if (!ctx.isHost()) return;
    const humans = Object.values(ctx.getPlayers()).slice(0, 4);
    const nbBots = Math.min(4 - humans.length, effectiveBots());
    if (humans.length + nbBots < 2) {
      alert("Il faut au moins 2 combattants (ajoute un Bot IA ou un 2ᵉ joueur) !");
      return;
    }

    const picks = latestState?.picks || {};
    const spawnXs = [190, 450, 275, 365];
    const roster = {};
    const fightersInit = {};

    const allEntries = humans.map((p) => ({
      id: p.id, name: p.name, color: p.color,
      charId: FIGHTERS[picks[p.id]] ? picks[p.id] : FIGHTER_ORDER[0],
      isBot: false
    }));

    const usedChars = new Set(allEntries.map((e) => e.charId));
    const botPool = FIGHTER_ORDER.filter((id) => !usedChars.has(id));
    for (let i = 0; i < nbBots; i++) {
      const cId = botPool[i % botPool.length] || FIGHTER_ORDER[(i + 2) % FIGHTER_ORDER.length];
      allEntries.push({
        id: `bot_${i + 1}`,
        name: `CPU ${FIGHTERS[cId].name.split(" ")[0]}`,
        color: FIGHTERS[cId].accent,
        charId: cId,
        isBot: true
      });
    }

    const now = serverNow();
    allEntries.forEach((e, idx) => {
      const sx = spawnXs[idx % spawnXs.length];
      roster[e.id] = {
        id: e.id, name: e.name, color: e.color, charId: e.charId, isBot: e.isBot
      };
      fightersInit[e.id] = {
        x: sx, y: 212, vx: 0, vy: 0,
        facing: sx < W / 2 ? 1 : -1,
        dmg: 0, stocks: cfgStocks,
        superPct: 0, shieldHp: 100, shielding: false,
        grabbing: false, ledgeSide: null,
        stunned: false, invuln: false,
        attacking: false, slashAngle: 0,
        alive: true, ts: now
      };
    });

    await ctx.setData("", {
      matchId: now,
      phase: "playing",
      stageId: cfgStage,
      stocksInit: cfgStocks,
      startedAt: now,
      endsAt: now + 180000,
      picks,
      roster,
      fighters: fightersInit,
      hits: null,
      koEvents: null,
      vfx: null,
      winnerId: null
    });
  }

  // =========================================================
  // MOTEUR DE COMBAT PIXEL-ART 2D (60 FPS)
  // =========================================================
  function startSmashEngine(initialState) {
    destroyEngine();
    const fx = createSmashAudio();
    const stage = STAGES[initialState.stageId] || STAGES.nore;
    const roster = initialState.roster || {};
    const amInRoster = Boolean(roster[ctx.myId]);

    root.innerHTML = `
      <div class="sm-toolbar">
        <div class="sm-keys">
          <span class="sm-key"><strong>ZQSD / Flèches</strong> Bouger & Viser 8-Dir</span>
          <span class="sm-key"><strong>Espace / Z</strong> Saut</span>
          <span class="sm-key"><strong>S×2</strong> Traverser</span>
          <span class="sm-key"><strong>J / Clic G</strong> Normale (8-Dir)</span>
          <span class="sm-key"><strong>K / Clic D</strong> Spéciale (4-Dir)</span>
          <span class="sm-key"><strong>G / U / Molette</strong> Grab</span>
          <span class="sm-key"><strong>Shift / B</strong> Shield</span>
          <span class="sm-key"><strong>L / E</strong> 🔥 SUPER</span>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <span class="sm-triangle-bar" style="padding:3px 9px;font-size:0.7rem;">🛡️ &gt; 👊 &gt; ✋ &gt; 🛡️</span>
          <button type="button" id="sm-fs" class="btn-ghost btn-mini">⛶ Plein écran</button>
          <button type="button" id="sm-tb-setup" class="btn-ghost btn-mini ${ctx.isHost() ? "" : "hidden"}">⚙️ Combattants</button>
        </div>
      </div>

      <div class="sm-stage-wrap">
        <canvas id="sm-canvas" class="sm-canvas" width="${W}" height="${H}"></canvas>
        <div id="sm-end-ov" class="sm-end-ov hidden">
          <div class="sm-end-box">
            <div style="font-size:2.6rem;">🏆</div>
            <h2 id="sm-end-title" style="color:#ffb703;font-size:1.7rem;">GAME SET !</h2>
            <div id="sm-end-list" style="display:flex;flex-direction:column;gap:5px;text-align:left;font-size:0.86rem;"></div>
            <div class="sm-row" style="justify-content:center;margin-top:4px;">
              <button type="button" id="sm-end-replay" class="btn-primary ${ctx.isHost() ? "" : "hidden"}">🔄 REVANCHE</button>
              <button type="button" id="sm-end-setup" class="btn-ghost ${ctx.isHost() ? "" : "hidden"}">🥊 Changer de perso</button>
            </div>
          </div>
        </div>
      </div>

      <div id="sm-hud-strip" class="sm-hud-strip"></div>
    `;

    const canvas = root.querySelector("#sm-canvas");
    const g = canvas.getContext("2d");
    g.imageSmoothingEnabled = false;
    const hudStrip = root.querySelector("#sm-hud-strip");
    const endOv = root.querySelector("#sm-end-ov");
    const endTitle = root.querySelector("#sm-end-title");
    const endList = root.querySelector("#sm-end-list");

    const fighters = {};
    Object.entries(roster).forEach(([pid, rInfo]) => {
      const fInit = initialState.fighters?.[pid] || { x: 320, y: 180, facing: 1, stocks: initialState.stocksInit || 3 };
      const def = FIGHTERS[rInfo.charId] || FIGHTERS.kilian;
      fighters[pid] = {
        id: pid,
        ...rInfo,
        def,
        x: fInit.x, y: fInit.y, vx: 0, vy: 0,
        targetX: fInit.x, targetY: fInit.y,
        facing: fInit.facing || 1,
        dmg: fInit.dmg || 0,
        stocks: fInit.stocks ?? (initialState.stocksInit || 3),
        kos: 0,
        superPct: fInit.superPct || 0,
        shieldHp: fInit.shieldHp ?? 100,
        shielding: false,
        jumpsLeft: def.maxJumps,
        onGround: false,
        upSpecialUsed: false,
        ledgeSide: null,
        ledgeGrabAt: 0,
        ledgeCooldownUntil: 0,
        dropThruUntil: 0,
        hitstunUntil: 0,
        shieldBreakUntil: 0,
        invulnUntil: 0,
        normalCdUntil: 0,
        specialCdUntil: 0,
        specialActiveUntil: 0,
        grabCdUntil: 0,
        grabbingUntil: 0,
        attackFlashUntil: 0,
        slashAngle: 0,
        dashUntil: 0,
        slideUntil: 0,
        flashWhiteUntil: 0,
        lastHitBy: null,
        lastHitAt: 0,
        alive: fInit.alive !== false,
        animT: 0,
        smokeTimer: 0
      };
    });

    const projectiles = [];
    const particles = [];
    const koBeams = [];
    const popups = [];
    const seenHits = new Set();
    const seenVfx = new Set();
    const seenKoEvents = new Set();

    let bannerText = "FIGHT !";
    let bannerCol = "#ffb703";
    let bannerUntil = performance.now() + 1200;
    let shakeAmt = 0;
    let hitstopUntil = 0;
    let matchEnded = false;
    let scorePublished = false;
    let lastNetSync = 0;
    let lastBotSync = 0;
    let lastHudDraw = 0;

    const bgStars = Array.from({ length: 42 }, () => ({
      x: Math.random() * W, y: Math.random() * 210,
      spd: 6 + Math.random() * 20, sz: Math.random() < 0.35 ? 2 : 1
    }));
    const bgClouds = Array.from({ length: 6 }, (_, i) => ({
      x: i * 120 + Math.random() * 40, y: 28 + (i % 3) * 38, w: 46 + (i % 3) * 18, spd: 8 + (i % 3) * 5
    }));

    const keys = {};
    let jumpJustPressed = false;
    let dropJustPressed = false;
    let lastDownTap = 0;

    function getStagePlats(tSec) {
      return stage.plats.map((p) => {
        const ox = p.moveX ? Math.sin(tSec * (p.spd || 1) + (p.phase || 0)) * p.moveX : 0;
        return { x: p.x + ox, y: p.y, w: p.w };
      });
    }

    function addPopup(x, y, text, col = "#facc15", life = 0.72) {
      popups.push({ x, y, text, col, life, maxLife: life });
    }

    function spawnParticles(x, y, col, count = 12, spd = 190, grav = 420) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = (0.28 + Math.random() * 0.85) * spd;
        particles.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 35,
          col, sz: Math.random() < 0.4 ? 4 : 2, life: 0.25 + Math.random() * 0.3, grav
        });
      }
    }

    function spawnSmoke(x, y, col = "#64748b", count = 2, speed = 28) {
      for (let i = 0; i < count; i++) {
        particles.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y + (Math.random() - 0.5) * 12,
          vx: (Math.random() - 0.5) * speed,
          vy: -28 - Math.random() * 34,
          col, sz: 4 + (Math.random() < 0.4 ? 2 : 0),
          life: 0.35 + Math.random() * 0.25,
          grav: -20
        });
      }
    }

    function broadcastVfx(payload) {
      const vid = `vf_${ctx.myId}_${serverNow()}_${Math.random().toString(36).slice(2, 7)}`;
      seenVfx.add(vid);
      ctx.setData(`vfx/${vid}`, { ...payload, id: vid, matchId: initialState.matchId, fromId: ctx.myId, ts: serverNow() });
    }

    function emitKoEvent(killerId, victimId) {
      const kid = `ko_${victimId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      seenKoEvents.add(kid);
      if (fighters[killerId]) fighters[killerId].kos = (fighters[killerId].kos || 0) + 1;
      ctx.setData(`koEvents/${kid}`, {
        id: kid, matchId: initialState.matchId, killerId, victimId, ts: serverNow()
      });
    }

    function sendHit(targetId, fromId, dmg, kbX, kbY, opts = {}) {
      const target = fighters[targetId];
      if (!target || !target.alive) return;
      const isLocalTarget = targetId === ctx.myId || (target.isBot && ctx.isHost());
      const payload = {
        kind: opts.kind || "strike",
        dmg: Math.round(dmg),
        kbX: Math.round(kbX),
        kbY: Math.round(kbY),
        isSuper: Boolean(opts.isSuper),
        fxCol: opts.fxCol || "#ffb703",
        label: opts.label || ""
      };

      if (isLocalTarget) {
        applyIncomingHit(target, fromId, payload);
      } else {
        const hid = `ht_${fromId}_${serverNow()}_${Math.random().toString(36).slice(2, 7)}`;
        seenHits.add(hid);
        ctx.setData(`hits/${hid}`, {
          id: hid,
          matchId: initialState.matchId,
          targetId,
          fromId,
          ...payload,
          ts: serverNow()
        });
      }
    }

    function applyIncomingHit(f, fromId, hit) {
      const now = performance.now();
      if (!f.alive || now < f.invulnUntil) return;

      const kind = hit.kind || "strike";
      let dmg = hit.dmg || 0;
      let kbX = hit.kbX || 0;
      let kbY = hit.kbY || 0;
      const isSuper = Boolean(hit.isSuper);
      const fxCol = hit.fxCol || "#ffb703";

      // --- RÈGLE TRIANGLE : GRAB vs FRAPPE vs BOUCLIER ---
      if (kind === "grab") {
        // 1. Frappe bat Grab !
        if (now < f.attackFlashUntil || now < f.specialActiveUntil) {
          fx.counter();
          addPopup(f.x, f.y - 54, "COUNTER !", "#ef4444", 0.78);
          broadcastVfx({ kind: "popup", x: f.x, y: f.y - 54, text: "COUNTER !", col: "#ef4444" });
          if (fromId && fighters[fromId]) {
            sendHit(fromId, f.id, 9, -Math.sign(kbX || f.facing) * 210, -175, {
              kind: "counter", fxCol: "#ef4444", label: "FRAPPE > GRAB"
            });
          }
          return;
        }
        // 2. Grab bat Bouclier !
        const brokeGuard = Boolean(f.shielding);
        f.shielding = false;
        f.ledgeSide = null;
        fx.grab();
        if (brokeGuard) {
          addPopup(f.x, f.y - 54, `GUARD GRAB ! ${hit.label || ""}`, "#c084fc", 0.88);
          broadcastVfx({ kind: "popup", x: f.x, y: f.y - 54, text: "GUARD GRAB !", col: "#c084fc" });
        } else {
          addPopup(f.x, f.y - 54, `GRAB ${hit.label || ""}`, "#a855f7", 0.72);
        }
      } else if (kind === "strike") {
        // 3. Bouclier bat Frappe !
        if (f.shielding && f.shieldHp > 0 && now > f.shieldBreakUntil) {
          f.shieldHp -= dmg * (isSuper ? 2.8 : 1.7);
          f.vx += Math.sign(kbX || 1) * 90;
          fx.shield();
          spawnParticles(f.x, f.y - 22, "#38bdf8", 8, 120);
          addPopup(f.x, f.y - 50, "BLOCK !", "#38bdf8", 0.48);
          if (f.shieldHp <= 0) {
            f.shieldHp = 0;
            f.shielding = false;
            f.shieldBreakUntil = now + 2200;
            f.vy = -280;
            fx.shieldBreak();
            shakeAmt = Math.max(shakeAmt, 9);
            spawnParticles(f.x, f.y - 22, "#ef4444", 18, 220);
            bannerText = `💥 SHIELD BREAK — ${f.name.toUpperCase()} !`;
            bannerCol = "#ef4444";
            bannerUntil = now + 1100;
          }
          return;
        }
        // Bonus contre un joueur surpris en train de tenter un Grab !
        if (now < f.grabbingUntil) {
          f.grabbingUntil = 0;
          dmg = Math.round(dmg * 1.35);
          kbX = Math.round(kbX * 1.25);
          kbY = Math.round(kbY * 1.2);
          fx.counter();
          addPopup(f.x, f.y - 56, "COUNTER !", "#ef4444", 0.8);
          broadcastVfx({ kind: "popup", x: f.x, y: f.y - 56, text: "COUNTER !", col: "#ef4444" });
        }
      }

      // Lâche le bord si touché pendant le ledge hang
      f.ledgeSide = null;

      // Formule d'éjection Smash Bros
      f.dmg = Math.min(999, f.dmg + dmg);
      f.superPct = Math.min(100, f.superPct + dmg * 0.72);
      f.lastHitBy = fromId;
      f.lastHitAt = now;

      const scale = (0.72 + Math.pow(f.dmg / 66, 1.32)) / (f.def.weight || 1);
      f.vx = kbX * scale;
      // Autorise les vrais Meteor Spikes vers le bas (kbY > 0) !
      f.vy = kbY > 120 ? (kbY * scale) : Math.min(-100, kbY * scale);
      f.onGround = false;
      f.hitstunUntil = now + Math.min(720, 140 + dmg * 8 + f.dmg * 1.45);
      f.flashWhiteUntil = now + 140;

      if (hit.label && kind !== "grab") {
        addPopup(f.x, f.y - 46, hit.label, fxCol, 0.56);
      }

      fx.hit(dmg >= 14 || isSuper);
      hitstopUntil = now + (isSuper ? 85 : (dmg >= 14 ? 42 : 18));
      shakeAmt = Math.max(shakeAmt, isSuper ? 14 : (dmg >= 14 ? 7 : 3.5));
      spawnParticles(f.x, f.y - 22, fxCol, isSuper ? 24 : 12, isSuper ? 280 : 180);

      // Recharge jauge SUPER de l'attaquant si local
      const att = fighters[fromId];
      if (att && (fromId === ctx.myId || (att.isBot && ctx.isHost())) && !isSuper) {
        att.superPct = Math.min(100, att.superPct + dmg * 1.2);
      }
    }

    // --- GRAB (BAT BOUCLIER, BATTU PAR FRAPPE) ---
    function doGrab(f, dirX, dirY, now) {
      if (now < f.grabCdUntil || now < f.hitstunUntil || now < f.shieldBreakUntil || f.shielding || f.ledgeSide) return;
      f.grabbingUntil = now + 280;
      f.grabCdUntil = now + 720;
      if (dirX !== 0) f.facing = dirX > 0 ? 1 : -1;
      fx.grab();

      // Orientation de projection (8 directions : défaut avant-haut)
      const tx = (dirX === 0 && dirY === 0) ? f.facing : dirX;
      const ty = (dirX === 0 && dirY === 0) ? -0.55 : dirY;
      const len = Math.hypot(tx, ty) || 1;
      const ux = tx / len, uy = ty / len;
      const label = dirArrowLabel(dirX || f.facing, dirY);

      const grabX = f.x + f.facing * 28;
      const grabY = f.y - 22;
      let hitTarget = false;

      Object.values(fighters).forEach((t) => {
        if (hitTarget || t.id === f.id || !t.alive) return;
        const dx = t.x - grabX;
        const dy = (t.y - 22) - grabY;
        if (Math.abs(dx) < 38 && Math.abs(dy) < 34) {
          hitTarget = true;
          const kb = 285;
          const kbX = ux * kb;
          const kbY = ty > 0 && !t.onGround ? kb * 1.05 : (ty > 0 ? -190 : Math.min(-150, uy * kb * 1.15));
          sendHit(t.id, f.id, 11, kbX, kbY, { kind: "grab", fxCol: "#c084fc", label });
        }
      });

      if (!hitTarget) {
        addPopup(f.x + f.facing * 18, f.y - 44, "MISS", "#94a3b8", 0.38);
      }
    }

    // --- ATTAQUE NORMALE 8 DIRECTIONS ---
    function doNormalAttack(f, dirX, dirY, now) {
      if (now < f.normalCdUntil || now < f.hitstunUntil || now < f.shieldBreakUntil || f.shielding) return;
      const n = f.def.normal;
      f.normalCdUntil = now + n.cd;
      f.attackFlashUntil = now + 150;

      // Si aucune direction maintenue -> horizontal devant
      const ax = (dirX === 0 && dirY === 0) ? f.facing : dirX;
      const ay = dirY;
      if (ax !== 0) f.facing = ax > 0 ? 1 : -1;

      const len = Math.hypot(ax, ay) || 1;
      const ux = ax / len, uy = ay / len;
      f.slashAngle = Math.atan2(uy, ux);
      f.vx += ux * 55;
      fx.hit(false);

      const hitX = f.x + ux * (n.range * 0.68);
      const hitY = (f.y - 22) + uy * (n.range * 0.68);
      spawnParticles(hitX, hitY, n.col, 6, 95);

      Object.values(fighters).forEach((t) => {
        if (t.id === f.id || !t.alive) return;
        const dx = t.x - hitX;
        const dy = (t.y - 22) - hitY;
        if (Math.abs(dx) < n.range * 0.72 && Math.abs(dy) < 35) {
          let kbX = ux * n.kb;
          let kbY = uy * n.kb;
          let lbl = "";
          if (ay > 0 && !f.onGround && t.y >= f.y - 8) {
            // Meteor Spike aérien vers le bas !
            kbX = ux * n.kb * 0.45;
            kbY = n.kb * 1.25;
            lbl = "SPIKE !";
          } else if (ay === 0) {
            kbY = -n.kb * 0.56;
          } else if (ay < 0) {
            kbY = Math.min(-n.kb * 0.92, uy * n.kb * 1.15);
          } else {
            kbX = (ax || f.facing) * n.kb * 0.58;
            kbY = -n.kb * 0.85;
          }
          sendHit(t.id, f.id, n.dmg, kbX, kbY, { kind: "strike", fxCol: n.col, label: lbl });
        }
      });
    }

    function spawnLocalProjectile(p) {
      projectiles.push(p);
    }

    // --- ATTAQUES SPÉCIALES 4 DIRECTIONS (PROPRES À CHAQUE PERSO, INCLINABLES EN DIAGONALE) ---
    function doSpecialAttack(f, dirX, dirY, now) {
      if (now < f.specialCdUntil || now < f.hitstunUntil || now < f.shieldBreakUntil || f.shielding) return;

      let slot = "neutral";
      if (dirY < 0) slot = "up";
      else if (dirY > 0) slot = "down";
      else if (dirX !== 0) slot = "side";

      // Empêche le spam infini d'Up-B en l'air avant de retoucher le sol ou un rebord
      if (slot === "up" && f.upSpecialUsed && !f.onGround) return;

      const sp = f.def.specials[slot] || f.def.specials.neutral;
      f.specialCdUntil = now + sp.cd;
      f.specialActiveUntil = now + 240;
      f.attackFlashUntil = now + 220;
      if (dirX !== 0) f.facing = dirX > 0 ? 1 : -1;
      if (slot === "up") f.upSpecialUsed = true;

      // Angle exact pour les diagonales (haut-gauche, haut-droite, bas-gauche, bas-droite)
      const diagTiltX = dirX !== 0 ? dirX : (slot === "up" ? f.facing * 0.35 : f.facing);
      const aimLen = Math.hypot(dirX || (slot === "up" ? 0 : f.facing), dirY);
      const aimUx = aimLen > 0 ? (dirX || (slot === "up" ? 0 : f.facing)) / aimLen : f.facing;
      const aimUy = aimLen > 0 ? dirY / aimLen : 0;

      f.slashAngle = Math.atan2(slot === "up" ? -1 : (slot === "down" ? 1 : 0), diagTiltX);
      addPopup(f.x, f.y - 52, sp.name, sp.col, 0.65);

      if (sp.type === "heal") {
        // Ludo Pommeret : Pause Ravito (+soin -10% + repoussement doux)
        fx.heal();
        f.dmg = Math.max(0, f.dmg - 10);
        spawnParticles(f.x, f.y - 22, "#4ade80", 16, 130, -90);
        addPopup(f.x, f.y - 68, "-10% SOUPE !", "#4ade80", 0.85);
        Object.values(fighters).forEach((t) => {
          if (t.id === f.id || !t.alive) return;
          if (Math.hypot(t.x - f.x, t.y - f.y) < 72) {
            sendHit(t.id, f.id, sp.dmg, Math.sign(t.x - f.x || f.facing) * sp.kb, -180, { kind: "strike", fxCol: sp.col });
          }
        });
        return;
      }

      fx.special();

      if (sp.type === "updash") {
        // Recovery diagonal/vertical orienté par dirX !
        const vxMul = dirX !== 0 ? dirX * 265 : f.facing * 125;
        f.vx = vxMul;
        f.vy = -440;
        f.dashUntil = now + 260;
        f.onGround = false;
        spawnParticles(f.x, f.y - 18, sp.col, 14, 170);
        Object.values(fighters).forEach((t) => {
          if (t.id === f.id || !t.alive) return;
          if (Math.hypot(t.x - f.x, t.y - f.y) < 66) {
            sendHit(t.id, f.id, sp.dmg, Math.sign(vxMul) * sp.kb * 0.72, -sp.kb * 1.05, { kind: "strike", fxCol: sp.col });
          }
        });
      } else if (sp.type === "teleport") {
        // Mewtwo : blink instantané dans la direction maintenue (défaut haut)
        const tx = dirX !== 0 ? dirX : 0;
        const ty = dirY !== 0 ? dirY : -1;
        const tl = Math.hypot(tx, ty) || 1;
        spawnParticles(f.x, f.y - 22, sp.col, 16, 190, 0);
        f.x = Math.max(20, Math.min(W - 20, f.x + (tx / tl) * 100));
        f.y = Math.max(20, Math.min(H + 10, f.y + (ty / tl) * 100));
        f.vx = (tx / tl) * 140;
        f.vy = -120;
        f.onGround = false;
        spawnParticles(f.x, f.y - 22, "#e879f9", 18, 200, 0);
        broadcastVfx({ kind: "burst", x: f.x, y: f.y - 22, col: sp.col });
      } else if (sp.type === "teleport_dash") {
        // Pikachu : Vive-Attaque zip ultra-rapide dans la direction choisie !
        const tx = dirX !== 0 ? dirX : f.facing * 0.3;
        const ty = dirY !== 0 ? dirY : -1;
        const tl = Math.hypot(tx, ty) || 1;
        f.vx = (tx / tl) * 520;
        f.vy = (ty / tl) * 470;
        f.dashUntil = now + 185;
        f.onGround = false;
        spawnParticles(f.x, f.y - 20, sp.col, 16, 200, 0);
        Object.values(fighters).forEach((t) => {
          if (t.id === f.id || !t.alive) return;
          if (Math.hypot(t.x - f.x, t.y - f.y) < 76) {
            sendHit(t.id, f.id, sp.dmg, (tx / tl) * sp.kb, (ty / tl) * sp.kb, { kind: "strike", fxCol: sp.col });
          }
        });
      } else if (sp.type === "thunder_self") {
        // Pikachu Bas-B : Tonnerre qui tombe sur Pikachu
        koBeams.push({ x: f.x - 16, y: 0, w: 32, h: f.y + 8, col: sp.col, life: 0.32, maxLife: 0.32 });
        broadcastVfx({ kind: "beam", x: f.x - 16, w: 32, h: f.y + 8, col: sp.col });
        shakeAmt = Math.max(shakeAmt, 8);
        Object.values(fighters).forEach((t) => {
          if (t.id === f.id || !t.alive) return;
          if (Math.abs(t.x - f.x) < 46 && t.y <= f.y + 26) {
            sendHit(t.id, f.id, sp.dmg, Math.sign(t.x - f.x || f.facing) * sp.kb * 0.6, -sp.kb * 1.12, { kind: "strike", fxCol: sp.col });
          }
        });
      } else if (sp.type === "dash" || sp.type === "heavydash" || sp.type === "slide") {
        const spd = sp.type === "heavydash" ? 420 : (sp.type === "slide" ? 390 : 475);
        f.vx = f.facing * spd;
        if (sp.type === "slide") f.slideUntil = now + 320;
        else f.dashUntil = now + 260;
        spawnParticles(f.x, f.y - 12, sp.col, 14, 180);
        Object.values(fighters).forEach((t) => {
          if (t.id === f.id || !t.alive) return;
          const inFront = (t.x - f.x) * f.facing >= -14 && Math.abs(t.x - f.x) < 98;
          if (inFront && Math.abs(t.y - f.y) < 44) {
            sendHit(t.id, f.id, sp.dmg, f.facing * sp.kb, -sp.kb * 0.78, { kind: "strike", fxCol: sp.col });
          }
        });
      } else if (sp.type === "slam") {
        // Plaquage Sismique / Piqué Sismique
        f.vy = f.onGround ? -320 : 580;
        f.vx = (dirX || f.facing) * (f.onGround ? 180 : 140);
        f.onGround = false;
        setTimeout(() => {
          if (!f.alive || matchEnded) return;
          f.vy = 560;
          spawnParticles(f.x, f.y, sp.col, 18, 220);
          shakeAmt = Math.max(shakeAmt, 7);
          Object.values(fighters).forEach((t) => {
            if (t.id === f.id || !t.alive) return;
            if (Math.hypot(t.x - f.x, t.y - f.y) < 94) {
              sendHit(t.id, f.id, sp.dmg, Math.sign(t.x - f.x || f.facing) * sp.kb, -sp.kb * 0.85, { kind: "strike", fxCol: sp.col });
            }
          });
        }, 160);
      } else if (sp.type === "twinwave") {
        // 2 ondes rasant le sol à gauche et à droite (ou diagonal si en l'air)
        [-1, 1].forEach((side) => {
          const pObj = {
            ownerId: f.id,
            x: f.x + side * 16, y: f.y - 12,
            vx: side * 260, vy: !f.onGround ? 190 : 0,
            grav: 0, r: 9, dmg: sp.dmg, kb: sp.kb, col: sp.col, life: 0.75, canDamage: true
          };
          spawnLocalProjectile(pObj);
          broadcastVfx({ kind: "proj", ...pObj, canDamage: false });
        });
      } else if (sp.type === "spin" || sp.type === "bump" || sp.type === "counter_wave") {
        const rad = sp.type === "counter_wave" ? 88 : (sp.type === "bump" ? 68 : 74);
        spawnParticles(f.x, f.y - 20, sp.col, 18, 190, 0);
        if (sp.type === "counter_wave") {
          // Détruit ou renvoie les projectiles adverses !
          projectiles.forEach((p) => {
            if (p.ownerId && p.ownerId !== f.id && Math.hypot(p.x - f.x, p.y - (f.y - 22)) < rad + 18) {
              p.ownerId = f.id;
              p.vx = -p.vx * 1.3;
              p.vy = -p.vy * 1.1;
              p.col = sp.col;
              p.canDamage = true;
              addPopup(p.x, p.y - 12, "RENVOI !", "#e879f9", 0.55);
            }
          });
        }
        Object.values(fighters).forEach((t) => {
          if (t.id === f.id || !t.alive) return;
          const dist = Math.hypot(t.x - f.x, t.y - f.y);
          if (dist < rad && (sp.type !== "bump" || (t.x - f.x) * f.facing >= -16)) {
            sendHit(t.id, f.id, sp.dmg, Math.sign(t.x - f.x || f.facing) * sp.kb, -sp.kb * 0.72, { kind: "strike", fxCol: sp.col });
          }
        });
      } else if (sp.type === "burst") {
        // Double projectile rapide (Jimmy Neutre)
        [0, 110].forEach((delay, idx) => {
          setTimeout(() => {
            if (!f.alive || matchEnded) return;
            const pObj = {
              ownerId: f.id, x: f.x + f.facing * 20, y: f.y - 24 + (idx ? 5 : -4),
              vx: f.facing * 390, vy: aimUy * 110, grav: 0, r: 7,
              dmg: sp.dmg, kb: sp.kb, col: sp.col, life: 1.0, canDamage: true
            };
            spawnLocalProjectile(pObj);
            broadcastVfx({ kind: "proj", ...pObj, canDamage: false });
          }, delay);
        });
      } else {
        // Projectiles standards (proj, lob, flame, shadowball, proj_big)
        const isLob = sp.type === "lob";
        const isFlame = sp.type === "flame";
        const isBig = sp.type === "shadowball" || sp.type === "proj_big";
        const spd = isLob ? 245 : (sp.type === "shadowball" ? 260 : (sp.type === "proj_big" ? 310 : 355));
        const pObj = {
          ownerId: f.id,
          x: f.x + f.facing * 20,
          y: f.y - 24,
          vx: f.facing * spd,
          vy: isLob ? -295 : (aimUy * 150),
          grav: isLob ? 760 : 0,
          r: sp.type === "proj_big" ? 16 : (isBig ? 13 : (isFlame ? 11 : 9)),
          dmg: sp.dmg,
          kb: sp.kb,
          col: sp.col,
          life: isFlame ? 0.55 : 1.5,
          canDamage: true
        };
        spawnLocalProjectile(pObj);
        broadcastVfx({ kind: "proj", ...pObj, canDamage: false });
      }
    }

    function triggerSuperVisual(type, x, y, facing, col, title) {
      fx.superFx();
      shakeAmt = Math.max(shakeAmt, 14);
      bannerText = `🔥 ${title} !`;
      bannerCol = col || "#facc15";
      bannerUntil = performance.now() + 1450;

      if (type === "avalanche") {
        for (let i = 0; i < 6; i++) {
          spawnLocalProjectile({
            ownerId: null, x: x + facing * (20 + i * 26), y: 20 + i * 28,
            vx: facing * 240, vy: 190, grav: 260, r: 16, col: "#e0f2fe", life: 1.1, canDamage: false
          });
        }
      } else if (type === "boltstorm" || type === "thunder") {
        const xs = type === "thunder" ? [x - 36, x, x + 36] : [110, 215, 320, 425, 530];
        xs.forEach((bx) => koBeams.push({ x: bx, y: 0, w: 26, h: H, col, life: 0.42, maxLife: 0.42 }));
      } else if (type === "fireblast") {
        spawnLocalProjectile({
          ownerId: null, x: x + facing * 24, y: y - 26,
          vx: facing * 320, vy: 0, grav: 0, r: 28, col: "#ff5500", life: 1.4, canDamage: false
        });
      } else {
        spawnParticles(x, y - 22, col, 36, 320);
      }
    }

    function doSuperAttack(f, now) {
      if (f.superPct < 100 || now < f.hitstunUntil || now < f.shieldBreakUntil) return;
      const sup = f.def.superMove;
      f.superPct = 0;
      f.ledgeSide = null;
      f.invulnUntil = Math.max(f.invulnUntil, now + 900);
      hitstopUntil = now + 110;

      triggerSuperVisual(sup.type, f.x, f.y, f.facing, sup.col, `${f.name.split(" ")[0]} : ${sup.name}`);
      broadcastVfx({
        kind: "super", type: sup.type, x: f.x, y: f.y, facing: f.facing,
        col: sup.col, title: `${f.name.split(" ")[0]} : ${sup.name}`
      });

      if (sup.type === "fireblast" || sup.type === "avalanche") {
        const isFire = sup.type === "fireblast";
        const count = isFire ? 1 : 4;
        for (let i = 0; i < count; i++) {
          spawnLocalProjectile({
            ownerId: f.id,
            x: f.x + f.facing * (24 + i * 24),
            y: isFire ? f.y - 26 : 30 + i * 36,
            vx: f.facing * (isFire ? 320 : 250),
            vy: isFire ? 0 : 185,
            grav: isFire ? 0 : 260,
            r: isFire ? 28 : 18,
            dmg: sup.dmg, kb: sup.kb, col: sup.col, life: 1.4, isSuper: true, canDamage: true
          });
        }
      } else if (sup.type === "blitz") {
        const enemies = Object.values(fighters).filter((t) => t.id !== f.id && t.alive);
        const tgt = enemies.sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
        if (tgt) {
          f.x = tgt.x - f.facing * 24;
          f.y = tgt.y;
          f.slideUntil = now + 380;
          sendHit(tgt.id, f.id, sup.dmg, f.facing * sup.kb, -sup.kb * 0.85, { kind: "strike", isSuper: true, fxCol: sup.col });
        }
      } else if (sup.type === "meteor") {
        f.vy = -520;
        setTimeout(() => {
          if (!f.alive || matchEnded) return;
          f.vy = 640;
          shakeAmt = 18;
          Object.values(fighters).forEach((t) => {
            if (t.id === f.id || !t.alive) return;
            if (Math.hypot(t.x - f.x, t.y - f.y) < 195) {
              sendHit(t.id, f.id, sup.dmg, Math.sign(t.x - f.x || 1) * sup.kb, -sup.kb * 0.9, { kind: "strike", isSuper: true, fxCol: sup.col });
            }
          });
        }, 280);
      } else {
        const radius = sup.type === "boltstorm" ? 320 : (sup.type === "psynova" ? 195 : 165);
        Object.values(fighters).forEach((t) => {
          if (t.id === f.id || !t.alive) return;
          if (Math.hypot(t.x - f.x, t.y - f.y) < radius) {
            sendHit(t.id, f.id, sup.dmg, Math.sign(t.x - f.x || f.facing) * sup.kb, -sup.kb * 0.9, { kind: "strike", isSuper: true, fxCol: sup.col });
          }
        });
      }
    }

    // --- PHYSIQUE D'UN COMBATTANT (AVEC LEDGE GRAB + FUMÉE % + 8-DIR) ---
    function stepFighterPhysics(f, input, dt, now, plats) {
      if (!f.alive) return;
      f.animT += dt;
      f.superPct = Math.min(100, f.superPct + dt * 2.2);

      // Émission de fumée selon les % directement dans le jeu
      if (f.dmg >= 80) {
        f.smokeTimer += dt;
        const rate = f.dmg >= 120 ? 0.08 : 0.17;
        if (f.smokeTimer >= rate) {
          f.smokeTimer = 0;
          const isStun = now < f.hitstunUntil;
          spawnSmoke(f.x, f.y - 20, f.dmg >= 120 ? (isStun ? "#ef4444" : "#334155") : "#64748b", isStun ? 2 : 1, isStun ? 45 : 22);
        }
      }

      const m = stage.main;

      // === ÉTAT ACCROCHÉ AU BORD (LEDGE HANG) ===
      if (f.ledgeSide) {
        const isLeft = f.ledgeSide === "left";
        f.x = isLeft ? m.x - 10 : m.x + m.w + 10;
        f.y = m.y + 28;
        f.vx = 0;
        f.vy = 0;
        f.facing = isLeft ? 1 : -1;

        const graceOk = now - f.ledgeGrabAt > 160;
        const timeout = now - f.ledgeGrabAt > 2400;

        if (timeout || (graceOk && (input.dropThru || input.dirY > 0))) {
          // Lâche le bord volontairement (ou timeout)
          f.ledgeSide = null;
          f.ledgeCooldownUntil = now + 520;
          f.vy = 95;
        } else if (graceOk && (input.jump || input.dirY < 0)) {
          // Saut depuis le bord !
          f.ledgeSide = null;
          f.ledgeCooldownUntil = now + 350;
          f.y = m.y;
          f.vy = -f.def.jump * 1.05;
          f.vx = f.facing * 120;
          f.invulnUntil = Math.max(f.invulnUntil, now + 220);
          fx.jump();
          spawnParticles(f.x, m.y, "#facc15", 8, 95);
        } else if (graceOk && input.moveX === f.facing) {
          // Remontée classique sur la plateforme !
          f.ledgeSide = null;
          f.x = isLeft ? m.x + 22 : m.x + m.w - 22;
          f.y = m.y;
          f.onGround = true;
          f.invulnUntil = Math.max(f.invulnUntil, now + 280);
        } else if (graceOk && (input.normalBtn || input.specialBtn)) {
          // Attaque de relevée (Getup Attack) !
          f.ledgeSide = null;
          f.x = isLeft ? m.x + 26 : m.x + m.w - 26;
          f.y = m.y;
          f.onGround = true;
          f.invulnUntil = Math.max(f.invulnUntil, now + 240);
          doNormalAttack(f, f.facing, 0, now);
        }
        return;
      }

      const stunned = now < f.hitstunUntil || now < f.shieldBreakUntil;

      // Shield basique
      if (input.shield && !stunned && f.onGround && f.shieldHp > 8) {
        f.shielding = true;
        f.shieldHp = Math.max(0, f.shieldHp - 24 * dt);
        if (f.shieldHp <= 0) {
          f.shielding = false;
          f.shieldBreakUntil = now + 2200;
          f.vy = -260;
          fx.shieldBreak();
        }
      } else {
        f.shielding = false;
        f.shieldHp = Math.min(100, f.shieldHp + 18 * dt);
      }

      if (!stunned && !f.shielding) {
        if (now > f.dashUntil && now > f.slideUntil) {
          if (input.moveX !== 0) {
            f.facing = input.moveX > 0 ? 1 : -1;
            const accel = f.onGround ? 1850 : 1200;
            f.vx += input.moveX * accel * dt;
            const maxSpd = f.def.speed;
            if (Math.abs(f.vx) > maxSpd) f.vx = Math.sign(f.vx) * maxSpd;
          } else {
            f.vx *= Math.pow(f.onGround ? 0.0005 : 0.16, dt);
          }
        }
        if (input.jump && f.jumpsLeft > 0) {
          f.vy = -f.def.jump;
          f.jumpsLeft--;
          f.onGround = false;
          fx.jump();
          spawnParticles(f.x, f.y, "#e2e8f0", 5, 80);
        }
        if (input.dropThru) {
          f.dropThruUntil = now + 250;
          if (!f.onGround && f.vy < 320) f.vy = 360;
        }
        if (input.superBtn) doSuperAttack(f, now);
        else if (input.grabBtn) doGrab(f, input.dirX, input.dirY, now);
        else if (input.specialBtn) doSpecialAttack(f, input.dirX, input.dirY, now);
        else if (input.normalBtn) doNormalAttack(f, input.dirX, input.dirY, now);
      } else {
        f.vx *= Math.pow(f.onGround ? 0.01 : 0.45, dt);
      }

      const prevY = f.y;
      f.vy = Math.min(MAX_FALL, f.vy + GRAVITY * dt);
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.onGround = false;

      // Sol principal (Étage 1)
      if (f.x > m.x - 10 && f.x < m.x + m.w + 10) {
        if (f.vy >= 0 && prevY <= m.y + 8 && f.y >= m.y) {
          f.y = m.y;
          f.vy = 0;
          f.onGround = true;
          f.jumpsLeft = f.def.maxJumps;
          f.upSpecialUsed = false;
        }
      }

      // Plateformes flottantes (Étages 2 & 3)
      if (!f.onGround && f.vy >= 0 && now > f.dropThruUntil) {
        for (const p of plats) {
          if (f.x > p.x - 6 && f.x < p.x + p.w + 6 && prevY <= p.y + 7 && f.y >= p.y) {
            f.y = p.y;
            f.vy = 0;
            f.onGround = true;
            f.jumpsLeft = f.def.maxJumps;
            f.upSpecialUsed = false;
            break;
          }
        }
      }

      // Détection d'accrochage au bord (Ledge Grab)
      if (!f.onGround && !stunned && now > f.ledgeCooldownUntil && f.vy >= -90 && !input.dropThru && input.dirY <= 0) {
        const nearY = f.y >= m.y - 6 && f.y <= m.y + 52;
        if (nearY) {
          const hitLeft = f.x >= m.x - 28 && f.x <= m.x + 8;
          const hitRight = f.x >= m.x + m.w - 8 && f.x <= m.x + m.w + 28;
          if (hitLeft || hitRight) {
            f.ledgeSide = hitLeft ? "left" : "right";
            f.x = hitLeft ? m.x - 10 : m.x + m.w + 10;
            f.y = m.y + 28;
            f.vx = 0;
            f.vy = 0;
            f.facing = hitLeft ? 1 : -1;
            f.jumpsLeft = f.def.maxJumps;
            f.upSpecialUsed = false;
            f.ledgeGrabAt = now;
            f.invulnUntil = Math.max(f.invulnUntil, now + 950);
            fx.ledge();
            addPopup(f.x, m.y - 12, "LEDGE !", "#facc15", 0.52);
            spawnParticles(hitLeft ? m.x : m.x + m.w, m.y, "#facc15", 8, 95);
            syncFighterNow(f);
            return;
          }
        }
      }

      // Sortie de zone (KO !)
      if (f.x < BLAST.left || f.x > BLAST.right || f.y > BLAST.bottom || f.y < BLAST.top) {
        f.stocks = Math.max(0, f.stocks - 1);
        fx.ko();
        shakeAmt = 18;
        const bx = Math.max(20, Math.min(W - 20, f.x));
        const by = Math.max(20, Math.min(H - 20, f.y));
        koBeams.push({ x: bx - 18, y: 0, w: 36, h: H, col: f.color, life: 0.45, maxLife: 0.45 });
        spawnParticles(bx, by, f.color, 28, 300);
        broadcastVfx({ kind: "ko", x: bx, y: by, col: f.color });

        // Enregistre le KO via koEvents (zéro conflit d'hôte, crédité même si un invité sort !)
        if (f.lastHitBy && now - f.lastHitAt < 7500 && fighters[f.lastHitBy]) {
          emitKoEvent(f.lastHitBy, f.id);
        }

        if (f.stocks > 0) {
          f.x = W / 2 + (Math.random() - 0.5) * 90;
          f.y = 70;
          f.vx = 0; f.vy = 0;
          f.dmg = 0; f.shieldHp = 100;
          f.ledgeSide = null; f.upSpecialUsed = false;
          f.invulnUntil = now + 2200;
          f.hitstunUntil = 0; f.shieldBreakUntil = 0;
          f.jumpsLeft = f.def.maxJumps;
          bannerText = `💥 KO ! ${f.name.toUpperCase()} (${f.stocks} vies)`;
          bannerCol = "#ff006e";
          bannerUntil = now + 1300;
        } else {
          f.alive = false;
          f.ledgeSide = null;
          bannerText = `💀 ${f.name.toUpperCase()} ÉLIMINÉ !`;
          bannerCol = "#ef4444";
          bannerUntil = now + 1500;
        }
        syncFighterNow(f);
      }
    }

    // --- IA DES BOTS (GERE LEDGE, GRAB, UP-B & 8 DIRECTIONS) ---
    function computeBotInput(bot, now) {
      const inp = { moveX: 0, dirX: 0, dirY: 0, jump: false, dropThru: false, shield: false, grabBtn: false, normalBtn: false, specialBtn: false, superBtn: false };
      const m = stage.main;

      if (bot.ledgeSide) {
        if (now - bot.ledgeGrabAt > 240) {
          if (Math.random() < 0.55) inp.moveX = bot.facing;
          else inp.jump = true;
        }
        return inp;
      }

      // Recovery hors plateau
      if (bot.x < m.x + 12 || bot.x > m.x + m.w - 12 || bot.y > m.y + 10) {
        const toward = bot.x < W / 2 ? 1 : -1;
        inp.moveX = toward;
        inp.dirX = toward;
        if (bot.vy > 30 && bot.jumpsLeft > 0) inp.jump = true;
        else if (bot.y > m.y + 14 && !bot.upSpecialUsed && now > bot.specialCdUntil) {
          inp.dirY = -1;
          inp.specialBtn = true;
        }
        return inp;
      }

      const targets = Object.values(fighters).filter((t) => t.id !== bot.id && t.alive);
      if (targets.length === 0) return inp;
      const tgt = targets.sort((a, b) => Math.hypot(a.x - bot.x, a.y - bot.y) - Math.hypot(b.x - bot.x, b.y - bot.y))[0];
      const dx = tgt.x - bot.x;
      const dy = tgt.y - bot.y;
      const dist = Math.hypot(dx, dy);

      if (Math.abs(dx) > 26) {
        inp.moveX = dx > 0 ? 1 : -1;
        inp.dirX = inp.moveX;
      }
      if (dy < -36) inp.dirY = -1;
      else if (dy > 38) inp.dirY = 1;

      if (dy < -48 && bot.onGround && Math.random() < 0.08) inp.jump = true;
      if (dy > 52 && bot.onGround && bot.y < m.y - 10 && Math.random() < 0.05) inp.dropThru = true;

      // Shield contre une frappe proche
      if (dist < 58 && now < tgt.attackFlashUntil && bot.shieldHp > 35 && Math.random() < 0.34) {
        inp.shield = true;
        return inp;
      }

      // Grab contre un bouclier proche !
      if (dist < 54 && tgt.shielding && Math.random() < 0.14) {
        bot.facing = dx >= 0 ? 1 : -1;
        inp.dirX = bot.facing;
        inp.dirY = Math.random() < 0.5 ? -1 : 0;
        inp.grabBtn = true;
        return inp;
      }

      if (bot.superPct >= 100 && dist < 210 && Math.random() < 0.07) {
        bot.facing = dx >= 0 ? 1 : -1;
        inp.superBtn = true;
      } else if (dist < 54 && Math.abs(dy) < 42) {
        bot.facing = dx >= 0 ? 1 : -1;
        if (Math.random() < 0.13) inp.normalBtn = true;
      } else if (dist > 60 && dist < 260 && Math.random() < 0.028) {
        bot.facing = dx >= 0 ? 1 : -1;
        inp.specialBtn = true;
      }
      return inp;
    }

    function syncFighterNow(f) {
      ctx.updateData(`fighters/${f.id}`, {
        x: Math.round(f.x), y: Math.round(f.y),
        vx: Math.round(f.vx), vy: Math.round(f.vy),
        facing: f.facing,
        dmg: Math.round(f.dmg),
        stocks: f.stocks,
        superPct: Math.round(f.superPct),
        shieldHp: Math.round(f.shieldHp),
        shielding: f.shielding,
        grabbing: performance.now() < f.grabbingUntil,
        ledgeSide: f.ledgeSide || null,
        stunned: performance.now() < f.shieldBreakUntil,
        invuln: performance.now() < f.invulnUntil,
        attacking: performance.now() < f.attackFlashUntil,
        slashAngle: Math.round((f.slashAngle || 0) * 100) / 100,
        sliding: performance.now() < f.slideUntil,
        dashing: performance.now() < f.dashUntil,
        alive: f.alive,
        ts: serverNow()
      });
    }

    async function checkHostWin() {
      if (!ctx.isHost() || matchEnded) return;
      const all = Object.values(fighters);
      const alive = all.filter((f) => f.alive && f.stocks > 0);
      const timeUp = latestState?.endsAt && serverNow() >= latestState.endsAt;

      if (alive.length <= 1 || timeUp) {
        const sorted = [...all].sort((a, b) => (b.stocks - a.stocks) || (a.dmg - b.dmg) || ((b.kos || 0) - (a.kos || 0)));
        const winner = sorted[0];
        await ctx.updateData("", { phase: "ended", winnerId: winner?.id || null });

        if (!scorePublished) {
          scorePublished = true;
          const humans = sorted.filter((f) => !f.isBot);
          if (humans.length > 0) {
            ctx.publishScore?.(initialState.matchId, humans.map((h) => ({
              name: h.name, color: h.color,
              pts: h.id === winner?.id ? 1 : 0,
              wins: h.id === winner?.id ? 1 : 0,
              kills: h.kos || 0,
              games: 1
            })), {
              title: `🥊 ${winner?.name || "?"} (${winner?.def.name || ""})`,
              scoreLabel: `${winner?.kos || 0} KO • ${stage.icon} ${stage.name}`,
              detail: sorted.map((s) => `${s.name}: ${s.stocks}v / ${s.kos || 0} KO`).join(" • "),
              sortValue: serverNow()
            });

            if (ctx.saveRecord && winner && !winner.isBot) {
              const k = winner.name.toLowerCase().replace(/[^a-z0-9]/g, "_").slice(0, 24) || winner.id;
              const prev = allRecords[k] || { wins: 0, kos: 0 };
              ctx.saveRecord("smash", k, {
                name: winner.name, color: winner.color,
                wins: (prev.wins || 0) + 1,
                kos: (prev.kos || 0) + (winner.kos || 0),
                mainChar: winner.def.name,
                scoreLabel: `${(prev.wins || 0) + 1} victoire${(prev.wins || 0) + 1 > 1 ? "s" : ""}`,
                sortValue: ((prev.wins || 0) + 1) * 100 + (prev.kos || 0) + (winner.kos || 0),
                ts: serverNow()
              });
            }
          }
        }
      }
    }

    // --- SYNCHRO FIREBASE (ANTI-IMMORTALITÉ HORLOGE SERVEUR) ---
    function handleStateUpdate(st) {
      if (!st) return;

      Object.entries(st.fighters || {}).forEach(([pid, rf]) => {
        const f = fighters[pid];
        if (!f || !rf) return;
        const isControlledLocally = pid === ctx.myId || (f.isBot && ctx.isHost());
        if (!isControlledLocally) {
          f.targetX = rf.x ?? f.x;
          f.targetY = rf.y ?? f.y;
          f.vx = rf.vx || 0;
          f.vy = rf.vy || 0;
          f.facing = rf.facing || 1;
          f.dmg = rf.dmg || 0;
          f.stocks = rf.stocks ?? f.stocks;
          f.superPct = rf.superPct || 0;
          f.shieldHp = rf.shieldHp ?? 100;
          f.shielding = Boolean(rf.shielding);
          f.ledgeSide = rf.ledgeSide || null;
          f.slashAngle = rf.slashAngle || 0;
          f.alive = rf.alive !== false;
          if (rf.attacking) f.attackFlashUntil = performance.now() + 140;
          if (rf.grabbing) f.grabbingUntil = performance.now() + 150;
          if (rf.sliding) f.slideUntil = performance.now() + 150;
          if (rf.dashing) f.dashUntil = performance.now() + 150;
          if (rf.invuln) f.invulnUntil = performance.now() + 160;
          if (rf.stunned) f.shieldBreakUntil = performance.now() + 160;
        }
      });

      // Comptage KO fiable via koEvents
      if (st.koEvents) {
        Object.entries(st.koEvents).forEach(([kk, ev]) => {
          if (!ev) return;
          const kid = ev.id || kk;
          if (seenKoEvents.has(kid)) return;
          seenKoEvents.add(kid);
          if (ev.matchId && ev.matchId !== initialState.matchId) return;
          if (ev.killerId && fighters[ev.killerId]) {
            fighters[ev.killerId].kos = (fighters[ev.killerId].kos || 0) + 1;
          }
        });
      }

      // Coups & Grabs reçus via Firebase (appliqués en priorité sans rejet sur horloge locale !)
      if (st.hits) {
        const clean = {};
        let dirty = false;
        Object.entries(st.hits).forEach(([hk, h]) => {
          if (!h) return;
          const hid = h.id || hk;
          const target = fighters[h.targetId];
          const isMine = h.targetId === ctx.myId || (target?.isBot && ctx.isHost());

          if (isMine) {
            if (seenHits.has(hid)) return;
            seenHits.add(hid);
            clean[`hits/${hk}`] = null;
            dirty = true;
            if (!h.matchId || h.matchId === initialState.matchId) {
              applyIncomingHit(target, h.fromId, h);
            }
            return;
          }

          if (ctx.isHost() && serverNow() - (h.ts || 0) > 15000) {
            clean[`hits/${hk}`] = null;
            dirty = true;
          }
        });
        if (dirty) ctx.updateData("", clean);
      }

      // VFX distants (projectiles, supers, beams, popups, KO) sur horloge serveur
      if (st.vfx) {
        const vClean = {};
        let vDirty = false;
        Object.entries(st.vfx).forEach(([vk, v]) => {
          if (!v) return;
          const vid = v.id || vk;
          const age = serverNow() - (v.ts || 0);
          if (ctx.isHost() && age > 12000) { vClean[`vfx/${vk}`] = null; vDirty = true; }
          if (seenVfx.has(vid)) return;
          seenVfx.add(vid);
          if (v.matchId && v.matchId !== initialState.matchId) return;
          if (age > 8000) return;

          if (v.kind === "proj") {
            spawnLocalProjectile({
              ownerId: v.ownerId, x: v.x, y: v.y, vx: v.vx, vy: v.vy,
              grav: v.grav || 0, r: v.r || 9, col: v.col || "#facc15", life: v.life || 1.2, canDamage: false
            });
          } else if (v.kind === "super") {
            triggerSuperVisual(v.type, v.x, v.y, v.facing, v.col, v.title);
          } else if (v.kind === "beam") {
            koBeams.push({ x: v.x, y: 0, w: v.w || 30, h: v.h || H, col: v.col || "#fef08a", life: 0.34, maxLife: 0.34 });
          } else if (v.kind === "burst") {
            spawnParticles(v.x, v.y, v.col || "#c084fc", 18, 200, 0);
          } else if (v.kind === "popup") {
            addPopup(v.x, v.y, v.text, v.col || "#facc15", 0.72);
          } else if (v.kind === "ko") {
            fx.ko();
            shakeAmt = 14;
            koBeams.push({ x: v.x - 18, y: 0, w: 36, h: H, col: v.col, life: 0.42, maxLife: 0.42 });
            spawnParticles(v.x, v.y, v.col, 24, 260);
          }
        });
        if (vDirty) ctx.updateData("", vClean);
      }

      if (st.phase === "ended" && !matchEnded) {
        matchEnded = true;
        fx.win();
        const winF = fighters[st.winnerId];
        endTitle.textContent = winF ? `🏆 VICTOIRE DE ${winF.name.toUpperCase()} !` : "🏆 FIN DU COMBAT !";
        const sorted = Object.values(fighters).sort((a, b) => (b.stocks - a.stocks) || (a.dmg - b.dmg));
        endList.innerHTML = sorted.map((f, i) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;border-radius:8px;background:rgba(255,255,255,0.05);">
            <span>${i === 0 ? "🥇" : `#${i + 1}`} <strong style="color:${f.color};">${ctx.esc(f.name)}</strong> <small style="color:#94a3b8;">(${f.def.name})</small></span>
            <span>❤️ ${f.stocks} • 💥 ${f.kos || 0} KO</span>
          </div>
        `).join("");
        endOv.classList.remove("hidden");
      }
    }

    // --- FOND ANIMÉ + PLATEAU 3 ÉTAGES + COINS LEDGE GRAB ---
    function drawAnimatedBackground(tSec) {
      if (stage.id === "nore") {
        const grad = g.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, "#0b1026");
        grad.addColorStop(0.55, "#1e1b4b");
        grad.addColorStop(1, "#431407");
        g.fillStyle = grad; g.fillRect(0, 0, W, H);

        bgStars.forEach((s) => {
          g.fillStyle = Math.sin(tSec * 3 + s.x) > 0 ? "#fef08a" : "#94a3b8";
          g.fillRect(Math.floor(s.x), Math.floor(s.y), s.sz, s.sz);
        });
        g.fillStyle = "rgba(255, 183, 3, 0.16)";
        bgClouds.forEach((cl) => {
          const cx = ((cl.x + tSec * cl.spd) % (W + 120)) - 60;
          g.fillRect(Math.floor(cx), cl.y, cl.w, 10);
          g.fillRect(Math.floor(cx + 8), cl.y - 6, cl.w - 16, 6);
        });
        g.fillStyle = "#171c33";
        g.beginPath();
        g.moveTo(0, H); g.lineTo(95, 195); g.lineTo(210, 260); g.lineTo(320, 155);
        g.lineTo(445, 250); g.lineTo(560, 188); g.lineTo(W, 240); g.lineTo(W, H);
        g.fill();

        g.fillStyle = "#e2e8f0"; g.fillRect(318, 122, 4, 34);
        g.fillStyle = "#ef4444"; g.fillRect(318, 128, 4, 6); g.fillRect(318, 140, 4, 6);
        if (Math.sin(tSec * 5) > 0) { g.fillStyle = "#ff0044"; g.fillRect(317, 118, 6, 4); }
      } else if (stage.id === "stade") {
        const grad = g.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, "#050b1a"); grad.addColorStop(1, "#1e293b");
        g.fillStyle = grad; g.fillRect(0, 0, W, H);

        for (let i = 0; i < 4; i++) {
          const baseX = 70 + i * 165;
          const sway = Math.sin(tSec * 1.4 + i * 1.3) * 90;
          g.fillStyle = i % 2 === 0 ? "rgba(56, 189, 248, 0.08)" : "rgba(250, 204, 21, 0.08)";
          g.beginPath();
          g.moveTo(baseX - 10, 0); g.lineTo(baseX + 10, 0);
          g.lineTo(baseX + sway + 70, H); g.lineTo(baseX + sway - 70, H);
          g.fill();
        }
        g.fillStyle = "#0f172a"; g.fillRect(0, 228, W, 132);
        for (let x = 8; x < W; x += 12) {
          const hop = Math.sin(tSec * 8 + x) > 0.3 ? -3 : 0;
          g.fillStyle = ["#ef4444", "#38bdf8", "#facc15", "#22c55e", "#f472b6"][x % 5];
          g.fillRect(x, 240 + hop, 5, 6);
          g.fillRect(x + 4, 258 - hop, 5, 6);
        }
      } else {
        const grad = g.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, "#09051a"); grad.addColorStop(0.5, "#1e1042"); grad.addColorStop(1, "#081c2e");
        g.fillStyle = grad; g.fillRect(0, 0, W, H);

        const nr = 88 + Math.sin(tSec * 1.5) * 14;
        g.fillStyle = "rgba(192, 132, 252, 0.12)";
        g.beginPath(); g.arc(W / 2, 145, nr, 0, Math.PI * 2); g.fill();
        g.fillStyle = "rgba(0, 212, 255, 0.09)";
        g.beginPath(); g.arc(W / 2 + Math.cos(tSec) * 30, 145, nr * 0.65, 0, Math.PI * 2); g.fill();

        bgStars.forEach((s) => {
          const sx = ((s.x - tSec * s.spd) % W + W) % W;
          g.fillStyle = s.sz > 1 ? "#00d4ff" : "#e2e8f0";
          g.fillRect(Math.floor(sx), Math.floor(s.y), s.sz * 2, s.sz);
        });
      }
    }

    function drawStagePlatforms(plats, tSec) {
      const m = stage.main;
      // Dessous rocheux / structure Battlefield
      g.fillStyle = "#0f172a";
      g.beginPath();
      g.moveTo(m.x + 10, m.y + m.h);
      g.lineTo(m.x + m.w - 10, m.y + m.h);
      g.lineTo(m.x + m.w - 48, m.y + m.h + 28);
      g.lineTo(m.x + 48, m.y + m.h + 28);
      g.closePath();
      g.fill();

      // Étage 1 : plateforme principale
      g.fillStyle = "#1e293b";
      g.fillRect(m.x, m.y, m.w, m.h);
      g.fillStyle = stage.id === "stade" ? "#dc2626" : (stage.id === "indigo" ? "#9333ea" : "#22c55e");
      g.fillRect(m.x, m.y, m.w, 6);
      g.fillStyle = "rgba(255,255,255,0.22)";
      g.fillRect(m.x, m.y, m.w, 2);

      // Rebords d'accrochage lumineux (Ledge Grab points !)
      const pulse = Math.sin(tSec * 5) > 0 ? "#facc15" : "#38bdf8";
      g.fillStyle = pulse;
      g.fillRect(m.x - 3, m.y, 7, 10);
      g.fillRect(m.x + m.w - 4, m.y, 7, 10);

      // Étages 2 et 3 : plateformes flottantes traversables
      plats.forEach((p, idx) => {
        const px = Math.round(p.x), py = Math.round(p.y);
        g.fillStyle = "#334155";
        g.fillRect(px, py, p.w, 8);
        g.fillStyle = idx === 2 ? "#facc15" : "#00d4ff";
        g.fillRect(px, py, p.w, 3);
      });
    }

    function updateHudStrip() {
      hudStrip.innerHTML = Object.values(fighters).map((f) => {
        const pctCol = f.dmg >= 120 ? "#ef4444" : (f.dmg >= 80 ? "#f97316" : (f.dmg >= 40 ? "#facc15" : "#f8fafc"));
        const hearts = f.stocks > 0 ? "❤️".repeat(Math.min(7, f.stocks)) : "💀 KO";
        const supReady = f.superPct >= 100;
        const mood = f.dmg >= 120 ? "🔥 CRIT" : (f.dmg >= 80 ? "💨 USÉ" : (f.dmg >= 40 ? "💧" : ""));
        return `
          <div class="sm-f-card ${f.alive ? "" : "ko"} ${f.dmg >= 120 ? "danger" : ""}" style="--fc:${f.color};">
            <div class="sm-f-top">
              <div style="display:flex;align-items:center;gap:7px;min-width:0;">
                <img src="${portraitCache[f.charId]}" style="width:30px;height:30px;image-rendering:pixelated;border-radius:6px;background:rgba(0,0,0,0.45);" />
                <div style="min-width:0;">
                  <div style="font-weight:900;font-size:0.82rem;color:${f.color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ctx.esc(f.name)}</div>
                  <div style="font-size:0.68rem;color:#94a3b8;">${f.def.name} • ${hearts} ${mood}</div>
                </div>
              </div>
              <span class="sm-pct" style="color:${pctCol};">${Math.round(f.dmg)}%</span>
            </div>
            <div class="sm-super-bar">
              <div class="sm-super-fill ${supReady ? "ready" : ""}" style="width:${Math.min(100, Math.round(f.superPct))}%;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:0.68rem;font-weight:800;color:${supReady ? "#facc15" : "#94a3b8"};">
              <span>${supReady ? "🔥 SUPER [L/E] !" : `SUPER ${Math.round(f.superPct)}%`}</span>
              <span>🛡️ ${Math.round(f.shieldHp)}%</span>
            </div>
          </div>
        `;
      }).join("");
    }

    // --- CONTRÔLES CLAVIER (AZERTY) + SOURIS ---
    let pendingNormal = false, pendingSpecial = false, pendingGrab = false, pendingSuper = false;

    const onKeyDown = (e) => {
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(e.code)) e.preventDefault();
      if (!keys[e.code]) {
        if (e.code === "KeyW" || e.code === "Space" || e.code === "ArrowUp") jumpJustPressed = true;
        if (e.code === "KeyS" || e.code === "ArrowDown") {
          const now = performance.now();
          if (now - lastDownTap < 290) dropJustPressed = true;
          lastDownTap = now;
        }
        if (e.code === "KeyJ") pendingNormal = true;
        if (e.code === "KeyK") pendingSpecial = true;
        if (e.code === "KeyG" || e.code === "KeyU") pendingGrab = true;
        if (e.code === "KeyL" || e.code === "KeyE") pendingSuper = true;
      }
      keys[e.code] = true;
    };
    const onKeyUp = (e) => { keys[e.code] = false; };
    const onCanvasDown = (e) => {
      if (matchEnded) return;
      if (e.button === 1) { e.preventDefault(); pendingGrab = true; }
      else if (e.button === 0) pendingNormal = true;
      else if (e.button === 2) pendingSpecial = true;
    };
    const onCtxMenu = (e) => e.preventDefault();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("mousedown", onCanvasDown);
    canvas.addEventListener("contextmenu", onCtxMenu);
    root.querySelector("#sm-fs")?.addEventListener("click", toggleFullscreen);
    root.querySelector("#sm-tb-setup")?.addEventListener("click", () => ctx.updateData("", { phase: "setup" }));
    root.querySelector("#sm-end-replay")?.addEventListener("click", startMatch);
    root.querySelector("#sm-end-setup")?.addEventListener("click", () => ctx.updateData("", { phase: "setup" }));

    // --- BOUCLE 60 FPS ---
    let rafId = null, prevT = performance.now();

    function loop(now) {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.04, (now - prevT) / 1000);
      prevT = now;
      const tSec = now / 1000;
      const plats = getStagePlats(tSec);

      if (now >= hitstopUntil && !matchEnded) {
        // 1. Combattant local (zéro latence)
        const me = fighters[ctx.myId];
        if (me && me.alive && amInRoster) {
          const dirX = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
          const dirY = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
          const shield = Boolean(keys.ShiftLeft || keys.ShiftRight || keys.KeyB);
          stepFighterPhysics(me, {
            moveX: dirX, dirX, dirY,
            jump: jumpJustPressed, dropThru: dropJustPressed,
            shield,
            grabBtn: pendingGrab,
            normalBtn: pendingNormal,
            specialBtn: pendingSpecial,
            superBtn: pendingSuper
          }, dt, now, plats);
          if (now - lastNetSync >= 55) {
            lastNetSync = now;
            syncFighterNow(me);
          }
        }
        jumpJustPressed = false; dropJustPressed = false;
        pendingNormal = false; pendingSpecial = false; pendingGrab = false; pendingSuper = false;

        // 2. Bots IA (hôte)
        if (ctx.isHost()) {
          let syncedBots = false;
          Object.values(fighters).forEach((f) => {
            if (!f.isBot || !f.alive) return;
            stepFighterPhysics(f, computeBotInput(f, now), dt, now, plats);
            if (now - lastBotSync >= 65) {
              syncFighterNow(f);
              syncedBots = true;
            }
          });
          if (syncedBots) lastBotSync = now;
          checkHostWin();
        }

        // 3. Interpolation douce des autres joueurs humains
        Object.values(fighters).forEach((f) => {
          if (f.id === ctx.myId || (f.isBot && ctx.isHost()) || !f.alive) return;
          f.x += (f.targetX - f.x) * Math.min(1, dt * 16);
          f.y += (f.targetY - f.y) * Math.min(1, dt * 16);
          f.animT += dt;
          if (f.dmg >= 80) {
            f.smokeTimer += dt;
            if (f.smokeTimer >= (f.dmg >= 120 ? 0.09 : 0.19)) {
              f.smokeTimer = 0;
              spawnSmoke(f.x, f.y - 20, f.dmg >= 120 ? "#334155" : "#64748b", 1, 22);
            }
          }
        });

        // 4. Projectiles
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const p = projectiles[i];
          p.life -= dt;
          p.vy += (p.grav || 0) * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          let hit = false;
          if (p.canDamage) {
            for (const f of Object.values(fighters)) {
              if (!f.alive || f.id === p.ownerId) continue;
              if (Math.hypot(f.x - p.x, (f.y - 22) - p.y) < p.r + 18) {
                sendHit(f.id, p.ownerId, p.dmg, Math.sign(p.vx || 1) * p.kb, -p.kb * 0.72, {
                  kind: "strike", isSuper: Boolean(p.isSuper), fxCol: p.col
                });
                spawnParticles(p.x, p.y, p.col, 10, 160);
                if (!p.isSuper) { hit = true; break; }
              }
            }
          }
          if (hit || p.life <= 0 || p.x < -60 || p.x > W + 60 || p.y > H + 60) {
            projectiles.splice(i, 1);
          }
        }
      }

      // Particules, popups & faisceaux
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        p.vy += (p.grav ?? 420) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].life -= dt;
        popups[i].y -= 28 * dt;
        if (popups[i].life <= 0) popups.splice(i, 1);
      }
      for (let i = koBeams.length - 1; i >= 0; i--) {
        koBeams[i].life -= dt;
        if (koBeams[i].life <= 0) koBeams.splice(i, 1);
      }
      shakeAmt = Math.max(0, shakeAmt - dt * 36);

      // --- RENDU CANVAS ---
      g.save();
      if (shakeAmt > 0.3) {
        g.translate((Math.random() - 0.5) * shakeAmt, (Math.random() - 0.5) * shakeAmt);
      }

      drawAnimatedBackground(tSec);
      drawStagePlatforms(plats, tSec);

      koBeams.forEach((b) => {
        g.save();
        g.globalAlpha = Math.max(0, b.life / b.maxLife) * 0.85;
        g.fillStyle = b.col; g.fillRect(b.x, b.y, b.w, b.h);
        g.fillStyle = "#ffffff"; g.fillRect(b.x + b.w * 0.3, b.y, b.w * 0.4, b.h);
        g.restore();
      });

      Object.values(fighters).forEach((f) => {
        if (!f.alive) return;
        if (now < f.invulnUntil && Math.floor(now / 65) % 2 === 0) return;

        if (!f.ledgeSide) {
          g.fillStyle = "rgba(0,0,0,0.35)";
          g.fillRect(Math.round(f.x - 14), Math.round(f.y - 3), 28, 5);
        }

        if (f.superPct >= 100) {
          g.strokeStyle = Math.floor(now / 120) % 2 === 0 ? "#facc15" : "#ff006e";
          g.lineWidth = 2;
          g.strokeRect(Math.round(f.x - 21), Math.round(f.y - 46), 42, 46);
        }

        drawPixelFighter(g, f.def, f.x, f.y, f.facing, {
          pixelSize: 3,
          dmg: f.dmg,
          walking: f.onGround && Math.abs(f.vx) > 25 && !f.ledgeSide,
          animT: f.animT,
          sliding: now < f.slideUntil,
          dashing: now < f.dashUntil,
          ledgeSide: f.ledgeSide,
          grabbing: now < f.grabbingUntil,
          flash: now < f.flashWhiteUntil,
          attackFlash: now < f.attackFlashUntil,
          slashAngle: f.slashAngle
        });

        // Bulle Shield
        if (f.shielding && f.shieldHp > 0) {
          const rad = 14 + (f.shieldHp / 100) * 16;
          g.save();
          g.fillStyle = "rgba(56, 189, 248, 0.28)";
          g.strokeStyle = f.shieldHp < 30 ? "#ef4444" : "#38bdf8";
          g.lineWidth = 3;
          g.beginPath(); g.arc(Math.round(f.x), Math.round(f.y - 22), rad, 0, Math.PI * 2); g.fill(); g.stroke();
          g.restore();
        }

        // Étoiles de Shield Break
        if (now < f.shieldBreakUntil) {
          for (let k = 0; k < 3; k++) {
            const ang = tSec * 7 + k * 2.1;
            g.fillStyle = "#facc15";
            g.fillRect(Math.round(f.x + Math.cos(ang) * 16 - 2), Math.round(f.y - 50 + Math.sin(ang) * 4), 4, 4);
          }
        }

        // Label joueur + mini indicateur % coloré
        g.fillStyle = f.color;
        g.font = "bold 10px monospace";
        g.textAlign = "center";
        g.fillText(f.id === ctx.myId ? `▼ ${f.name}` : f.name, Math.round(f.x), Math.round(f.y - 52));
      });

      projectiles.forEach((p) => {
        g.fillStyle = p.col;
        g.fillRect(Math.round(p.x - p.r), Math.round(p.y - p.r), p.r * 2, p.r * 2);
        g.fillStyle = "#ffffff";
        g.fillRect(Math.round(p.x - p.r * 0.45), Math.round(p.y - p.r * 0.45), p.r * 0.9, p.r * 0.9);
      });

      particles.forEach((p) => {
        g.fillStyle = p.col;
        g.fillRect(Math.round(p.x), Math.round(p.y), p.sz, p.sz);
      });

      // Textes flottants (BLOCK / COUNTER / GUARD GRAB / SPIKE / LEDGE / Nom du coup)
      popups.forEach((pp) => {
        g.save();
        g.globalAlpha = Math.max(0, Math.min(1, pp.life / (pp.maxLife * 0.6)));
        g.font = "900 11px monospace";
        g.textAlign = "center";
        g.fillStyle = "#090b14";
        g.fillText(pp.text, Math.round(pp.x) + 1, Math.round(pp.y) + 1);
        g.fillStyle = pp.col;
        g.fillText(pp.text, Math.round(pp.x), Math.round(pp.y));
        g.restore();
      });

      // Chronomètre haut-centre
      if (latestState?.endsAt && !matchEnded) {
        const rem = Math.max(0, Math.ceil((latestState.endsAt - serverNow()) / 1000));
        const mm = Math.floor(rem / 60), ss = rem % 60;
        g.fillStyle = "rgba(8, 12, 24, 0.72)";
        g.fillRect(W / 2 - 34, 8, 68, 20);
        g.fillStyle = rem <= 20 ? "#ef4444" : "#f8fafc";
        g.font = "bold 13px monospace";
        g.textAlign = "center";
        g.fillText(`${mm}:${String(ss).padStart(2, "0")}`, W / 2, 22);
      }

      if (now < bannerUntil && bannerText) {
        g.fillStyle = "rgba(6, 9, 20, 0.78)";
        g.fillRect(0, 42, W, 30);
        g.fillStyle = bannerCol;
        g.font = "900 15px monospace";
        g.textAlign = "center";
        g.fillText(bannerText, W / 2, 62);
      }

      g.restore();

      if (now - lastHudDraw > 90) {
        lastHudDraw = now;
        updateHudStrip();
      }
    }

    handleStateUpdate(initialState);
    updateHudStrip();
    rafId = requestAnimationFrame(loop);

    engine = {
      onStateUpdate: handleStateUpdate,
      destroy() {
        cancelAnimationFrame(rafId);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        canvas.removeEventListener("mousedown", onCanvasDown);
        canvas.removeEventListener("contextmenu", onCtxMenu);
      }
    };
  }

  // =========================================================
  // LOBBY : CHOIX DU COMBATTANT & ARÈNE 3 ÉTAGES
  // =========================================================
  function renderSetup() {
    destroyEngine();
    const isHost = ctx.isHost();
    const players = Object.values(ctx.getPlayers());
    const picks = latestState?.picks || {};
    const currentMyPick = FIGHTERS[picks[ctx.myId]] ? picks[ctx.myId] : myPick;
    const nbBots = Math.min(Math.max(0, 4 - players.length), effectiveBots());
    const totalFighters = Math.min(4, players.length) + nbBots;
    const hof = Object.values(allRecords || {}).filter((r) => r && r.wins).sort((a, b) => (b.sortValue || 0) - (a.sortValue || 0));

    root.innerHTML = `
      <div class="card sm-card">
        <div class="sm-toolbar">
          <strong style="color:#ff006e;font-size:1.05rem;">🥊 SMASH PIXEL 2D V2 — TRAILEURS VS POKÉMONS</strong>
          <div class="sm-row">
            <span class="sm-triangle-bar">🛡️ Bouclier &gt; 👊 Frappe &gt; ✋ Grab &gt; 🛡️ Bouclier</span>
            <button type="button" id="sm-setup-fs" class="btn-ghost btn-mini">⛶ Plein écran</button>
          </div>
        </div>

        <h3 style="color:#ffb703;">1. Choisis ton combattant (chacun a 4 spéciales directionnelles !)</h3>

        <div class="sm-roster-grid">
          ${FIGHTER_ORDER.map((id) => {
            const f = FIGHTERS[id];
            const pickedBy = players.filter((p) => (picks[p.id] || (p.id === ctx.myId ? currentMyPick : null)) === id);
            const isMine = currentMyPick === id;
            return `
              <button type="button" class="sm-char-btn ${isMine ? "picked" : ""}" style="--ac:${f.accent};" data-char="${id}">
                <div class="sm-char-head">
                  <img class="sm-port" src="${portraitCache[id]}" alt="${f.name}" />
                  <div>
                    <span class="sm-tag">${f.tag}</span>
                    <div style="font-weight:900;font-size:0.9rem;">${f.name}</div>
                  </div>
                </div>
                <div class="sm-moves-mini">
                  <div>👊 ${f.normal.name} (8-dir)</div>
                  <div>• ${f.specials.neutral.name}</div>
                  <div>↔ ${f.specials.side.name}</div>
                  <div>↑ ${f.specials.up.name}</div>
                  <div>↓ ${f.specials.down.name}</div>
                  <div><strong>🔥 ${f.superMove.name}</strong></div>
                </div>
                ${pickedBy.length > 0 ? `
                  <div style="font-size:0.7rem;color:#4ade80;font-weight:800;">
                    ✓ ${pickedBy.map((p) => ctx.esc(p.name)).join(", ")}
                  </div>
                ` : ""}
              </button>
            `;
          }).join("")}
        </div>

        ${isHost ? `
          <div class="sm-opt-grid">
            <div class="sm-opt-card">
              <strong style="font-size:0.84rem;color:#ffb703;">🗺️ Terrain à 3 étages + bords saisissables</strong>
              <div class="sm-row">
                ${Object.values(STAGES).map((st) => `
                  <button type="button" class="sm-chip ${cfgStage === st.id ? "active" : ""}" data-st="${st.id}">${st.icon} ${st.name.split(" (")[0]}</button>
                `).join("")}
              </div>
              <small style="color:#94a3b8;font-size:0.74rem;">${STAGES[cfgStage].desc}</small>
            </div>

            <div class="sm-opt-card">
              <strong style="font-size:0.84rem;color:#ffb703;">❤️ Vies & 🤖 Bots IA</strong>
              <div class="sm-row">
                ${[3, 5, 7].map((v) => `
                  <button type="button" class="sm-chip ${cfgStocks === v ? "active" : ""}" data-stk="${v}">❤️ ${v} vies</button>
                `).join("")}
              </div>
              <div class="sm-row">
                ${[0, 1, 2, 3].map((b) => `
                  <button type="button" class="sm-chip ${nbBots === b ? "active" : ""}" data-bot="${b}">${b === 0 ? "0 bot" : `+${b} CPU`}</button>
                `).join("")}
              </div>
            </div>
          </div>

          <button type="button" id="sm-launch" class="btn-primary" style="background:linear-gradient(135deg,#ff006e,#fb5607);" ${totalFighters < 2 ? "disabled" : ""}>
            ${totalFighters < 2 ? "AJOUTE AU MOINS 1 CPU OU UN 2ᵉ JOUEUR" : `🥊 LANCER LE COMBAT (${totalFighters} COMBATTANTS • ${STAGES[cfgStage].name.toUpperCase()})`}
          </button>
        ` : `<p class="hint" style="text-align:center;">Choisis ton perso ci-dessus ! En attente que l'hôte (👑) lance le combat...</p>`}

        <div class="sm-hof">
          <strong style="color:#ff006e;font-size:0.9rem;">🏆 Champions de l'Arène (All-Time)</strong>
          ${hof.length > 0 ? hof.slice(0, 8).map((r, i) => `
            <div class="sm-hof-row">
              <span>${i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`))} <strong style="color:${r.color || "#fff"};">${ctx.esc(r.name)}</strong> <small style="color:#94a3b8;">(${ctx.esc(r.mainChar || "")})</small></span>
              <span style="color:#ffb703;font-weight:900;">${ctx.esc(r.scoreLabel || "")} • 💥 ${r.kos || 0} KO</span>
            </div>
          `).join("") : `<div style="font-size:0.8rem;color:#94a3b8;">Aucun champion enregistré — lance un premier duel !</div>`}
        </div>
      </div>
    `;

    root.querySelector("#sm-setup-fs")?.addEventListener("click", toggleFullscreen);
    root.querySelectorAll("[data-char]").forEach((btn) => {
      btn.addEventListener("click", () => {
        myPick = btn.dataset.char;
        ctx.setData(`picks/${ctx.myId}`, myPick);
      });
    });

    if (isHost) {
      root.querySelectorAll("[data-st]").forEach((b) => b.addEventListener("click", () => { cfgStage = b.dataset.st; renderSetup(); }));
      root.querySelectorAll("[data-stk]").forEach((b) => b.addEventListener("click", () => { cfgStocks = Number(b.dataset.stk); renderSetup(); }));
      root.querySelectorAll("[data-bot]").forEach((b) => b.addEventListener("click", () => { cfgBots = Number(b.dataset.bot); renderSetup(); }));
      root.querySelector("#sm-launch")?.addEventListener("click", startMatch);
    }
  }

  if (ctx.listenRecords) {
    ctx.listenRecords("smash", (recs) => {
      allRecords = recs || {};
      if (!latestState || !latestState.phase || latestState.phase === "setup") renderSetup();
    });
  }

  if (ctx.onPlayersChange) {
    ctx.onPlayersChange(() => {
      if (!latestState || !latestState.phase || latestState.phase === "setup") renderSetup();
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
      startSmashEngine(data);
    } else {
      engine.onStateUpdate(data);
    }
  });

  activeCleanup = () => {
    destroyEngine();
    if (document.fullscreenElement === shellEl) { try { document.exitFullscreen(); } catch {} }
  };
}

export function unmount() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
}
