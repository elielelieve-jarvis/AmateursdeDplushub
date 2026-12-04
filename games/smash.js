// =========================================================
// SMASH / STREET FIGHTER PIXEL-ART 2D — TRAILEURS VS POKÉMONS
// =========================================================

const W = 640;
const H = 360;
const GRAVITY = 1260;
const MAX_FALL = 640;
const BLAST = { left: -120, right: W + 120, top: -180, bottom: H + 110 };

// --- 8 COMBATTANTS PIXEL-ART (4 TRAILEURS / RUNNERS + 4 POKÉMONS) ---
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
    normal: { name: "Bâtons Carbone", dmg: 8, kb: 170, range: 46, cd: 260, col: "#e2e8f0" },
    special: { name: "Dash Piolet D+", type: "updash", dmg: 13, kb: 245, cd: 950, col: "#38bdf8" },
    superMove: { name: "AVALANCHE DE L'EVEREST", type: "avalanche", dmg: 30, kb: 430, col: "#bae6fd" },
    palette: {
      ".": null,
      "h": "#ef4444", // Bandeau / casquette trail
      "k": "#1e293b", // Cheveux / contours
      "s": "#f5c29b", // Peau
      "w": "#f8fafc", // Maillot blanc NNormal
      "b": "#0ea5e9", // Sac trail bleu
      "p": "#0f172a", // Short noir
      "c": "#facc15"  // Chaussures trail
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
    jump: 440,
    maxJumps: 2,
    weight: 1.22,
    normal: { name: "Coup de Flasque", dmg: 12, kb: 220, range: 44, cd: 350, col: "#38bdf8" },
    special: { name: "Ravito Soupe", type: "lob", dmg: 16, kb: 270, cd: 1050, col: "#f59e0b" },
    superMove: { name: "TEMPO HARDROCK 100", type: "quake", dmg: 34, kb: 470, col: "#facc15" },
    palette: {
      ".": null,
      "g": "#cbd5e1", // Cheveux / barbe poivre et sel
      "l": "#0f172a", // Lunettes sport
      "s": "#f0b78f", // Peau
      "b": "#2563eb", // Maillot Hoka bleu
      "y": "#facc15", // Bandes jaunes
      "f": "#38bdf8", // Flasques
      "p": "#1e293b", // Short
      "o": "#fb5607"  // Chaussures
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
    normal: { name: "Pointes d'Athlé", dmg: 7, kb: 160, range: 44, cd: 210, col: "#fb7185" },
    special: { name: "Glissade Finish", type: "slide", dmg: 14, kb: 260, cd: 900, col: "#38bdf8" },
    superMove: { name: "RECORD D'EUROPE 27'07", type: "blitz", dmg: 32, kb: 440, col: "#f43f5e" },
    palette: {
      ".": null,
      "y": "#fde047", // Cheveux blonds
      "s": "#f6c6a0", // Peau
      "b": "#1d4ed8", // Débardeur Bleu France
      "w": "#ffffff", // Blanc
      "r": "#ef4444", // Rouge
      "p": "#1e3a8a", // Short
      "n": "#ff006e"  // Pointes néon roses
    },
    sprite: [
      "...yyyyyy...",
      "..yyyyyyyy..",
      "...ssssss...",
      "...sk..ks...",
      "....ssss....",
      "..sbbwwrrs..",
      "..sbbwwrrs..",
      "..sbbbbbbS..".toLowerCase(),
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
    special: { name: "Starting-Block", type: "dash", dmg: 14, kb: 255, cd: 850, col: "#facc15" },
    superMove: { name: "POSE TO DI WORLD", type: "boltstorm", dmg: 34, kb: 460, col: "#fde047" },
    palette: {
      ".": null,
      "k": "#111827", // Cheveux
      "s": "#6b3e26", // Peau
      "y": "#facc15", // Maillot Jamaïque jaune
      "g": "#16a34a", // Bandes vertes
      "p": "#090b14", // Cuissard noir
      "o": "#fbbf24"  // Pointes or
    },
    sprite: [
      "....kkkk....",
      "...kkkkkk...",
      "...ssssss...",
      "...sk..ks...",
      "....ssss....",
      "..syyggyyS..".toLowerCase(),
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
    special: { name: "Boule Élek", type: "proj", dmg: 12, kb: 215, cd: 680, col: "#facc15" },
    superMove: { name: "FATAL-FOUDRE", type: "thunder", dmg: 32, kb: 455, col: "#fef08a" },
    palette: {
      ".": null,
      "k": "#0f172a", // Bout oreilles / yeux
      "y": "#facc15", // Corps jaune
      "r": "#ef4444", // Joues rouges
      "b": "#92400e", // Base queue
      "o": "#eab308"  // Ombre jaune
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
    jump: 450,
    maxJumps: 3, // Ailes : 3 sauts !
    weight: 1.15,
    normal: { name: "Griffe Acier", dmg: 11, kb: 210, range: 48, cd: 310, col: "#fdba74" },
    special: { name: "Lance-Flammes", type: "flame", dmg: 14, kb: 235, cd: 780, col: "#fb5607" },
    superMove: { name: "DÉFLAGRATION", type: "fireblast", dmg: 35, kb: 485, col: "#ff5500" },
    palette: {
      ".": null,
      "o": "#f97316", // Corps orange
      "c": "#fef3c7", // Ventre crème
      "t": "#0d9488", // Intérieur ailes sarcelle
      "k": "#0f172a", // Yeux
      "f": "#facc15", // Flamme jaune
      "r": "#ef4444"  // Flamme rouge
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
    normal: { name: "Gifle Psy", dmg: 9, kb: 195, range: 50, cd: 270, col: "#d8b4fe" },
    special: { name: "Ball'Ombre", type: "shadowball", dmg: 15, kb: 255, cd: 820, col: "#a855f7" },
    superMove: { name: "FRAPPE PSY COSMIQUE", type: "psynova", dmg: 34, kb: 475, col: "#c084fc" },
    palette: {
      ".": null,
      "w": "#e2e8f0", // Corps blanc-lilas
      "v": "#9333ea", // Queue & ventre violet
      "p": "#c084fc", // Éclat psy
      "k": "#1e1b4b"  // Yeux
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
    speed: 185,
    jump: 425,
    maxJumps: 2,
    weight: 1.48, // Ultra lourd !
    normal: { name: "Baffe Poids Lourd", dmg: 15, kb: 260, range: 46, cd: 420, col: "#99f6e4" },
    special: { name: "Plaquage Sismique", type: "slam", dmg: 18, kb: 310, cd: 1100, col: "#2dd4bf" },
    superMove: { name: "MÉTÉORITE TITAN", type: "meteor", dmg: 38, kb: 520, col: "#14b8a6" },
    palette: {
      ".": null,
      "t": "#0f766e", // Bleu-canard
      "c": "#fef3c7", // Ventre / visage crème
      "k": "#0f172a", // Yeux fermés
      "p": "#d97706"  // Dessous pieds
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

// --- 3 TERRAINS SIMPLES (2-3 PLATEFORMES + FOND ANIMÉ QUI BOUGE) ---
const STAGES = {
  nore: {
    id: "nore",
    icon: "🏔️",
    name: "Pic de Nore",
    desc: "3 plateformes classiques (Battlefield) — nuages mobiles & émetteur de la Montagne Noire.",
    main: { x: 110, y: 274, w: 420, h: 24 },
    plats: [
      { x: 145, y: 204, w: 105 },
      { x: 390, y: 204, w: 105 },
      { x: 265, y: 140, w: 110 }
    ]
  },
  stade: {
    id: "stade",
    icon: "🏟️",
    name: "Stade Olympique",
    desc: "2 grandes plateformes — projecteurs en mouvement & tribunes pixel qui vibrent.",
    main: { x: 96, y: 278, w: 448, h: 24 },
    plats: [
      { x: 138, y: 192, w: 130 },
      { x: 372, y: 192, w: 130 }
    ]
  },
  indigo: {
    id: "indigo",
    icon: "🌌",
    name: "Arène Indigo",
    desc: "2 plateformes flottantes qui glissent lentement dans un ciel galactique animé.",
    main: { x: 120, y: 276, w: 400, h: 24 },
    plats: [
      { x: 150, y: 198, w: 110, moveX: 38, spd: 1.1, phase: 0 },
      { x: 380, y: 156, w: 110, moveX: 44, spd: 0.9, phase: Math.PI }
    ]
  }
};

// --- BRUITAGES RÉTRO 8-BITS / 16-BITS (WEB AUDIO) ---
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
    hit: (heavy = false) => { noise(heavy ? 0.16 : 0.09, heavy ? 420 : 900, heavy ? 0.28 : 0.18); sq(heavy ? 180 : 320, 55, heavy ? 0.16 : 0.09, "sawtooth", 0.18); },
    special: () => { sq(320, 740, 0.16, "triangle", 0.18); sq(520, 960, 0.12, "square", 0.1, 0.04); },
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

// --- RENDU PIXEL-ART DES SPRITES ---
function drawPixelFighter(g, def, cx, bottomY, facing, opts = {}) {
  const px = opts.pixelSize || 3;
  const rows = def.sprite;
  const cols = rows[0].length;
  const w = cols * px;
  const h = rows.length * px;
  const walkBob = opts.walking ? Math.sin(opts.animT * 18) * 2 : 0;
  const tilt = opts.sliding ? 0.45 * facing : (opts.dashing ? 0.22 * facing : 0);

  g.save();
  g.translate(Math.round(cx), Math.round(bottomY + walkBob));
  if (tilt) g.rotate(tilt);
  if (facing < 0) g.scale(-1, 1);

  const flashWhite = Boolean(opts.flash);
  const startX = -Math.round(w / 2);
  const startY = -h;

  for (let r = 0; r < rows.length; r++) {
    const line = rows[r];
    for (let c = 0; c < cols; c++) {
      const ch = line[c];
      const col = def.palette[ch];
      if (!col) continue;
      // Animation subtile des jambes quand le perso court
      let yOff = 0;
      if (opts.walking && r >= 10) {
        const step = Math.sin(opts.animT * 18) > 0;
        if ((c < 6 && step) || (c >= 6 && !step)) yOff = -px;
      }
      g.fillStyle = flashWhite ? "#ffffff" : col;
      g.fillRect(startX + c * px, startY + r * px + yOff, px, px);
    }
  }

  // Petit détail visuel d'attaque normale (coup de bâton / griffe / éclair)
  if (opts.attackFlash) {
    g.fillStyle = def.normal.col || "#ffffff";
    g.fillRect(Math.round(w * 0.35), -Math.round(h * 0.65), 18, 6);
    g.fillStyle = "#ffffff";
    g.fillRect(Math.round(w * 0.45), -Math.round(h * 0.62), 14, 3);
  }

  g.restore();
}

function renderPortraitDataUrl(fighterId) {
  const def = FIGHTERS[fighterId] || FIGHTERS.kilian;
  const c = document.createElement("canvas");
  c.width = 48; c.height = 48;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  drawPixelFighter(g, def, 24, 46, 1, { pixelSize: 3 });
  return c.toDataURL();
}

let activeCleanup = null;

export function mount(container, ctx) {
  const serverNow = () => (typeof ctx.now === "function" ? ctx.now() : Date.now());
  let latestState = null;
  let allRecords = {};
  let currentMatchId = null;
  let engine = null;

  // Config Lobby Hôte
  let cfgStage = "nore";
  let cfgStocks = 3;
  let cfgBots = null; // null = auto (1 bot si tu es tout seul pour tester direct)
  let myPick = "kilian";

  const portraitCache = {};
  FIGHTER_ORDER.forEach((id) => { portraitCache[id] = renderPortraitDataUrl(id); });

  container.innerHTML = `
    <style>
      .sm-shell { display: flex; flex-direction: column; gap: 12px; width: 100%; }
      .sm-shell:fullscreen { background: #05070e; padding: 10px 14px; overflow-y: auto; }
      .sm-shell:fullscreen .sm-stage-wrap { max-width: none; height: calc(100vh - 150px); }
      #sm-root { display: flex; flex-direction: column; gap: 14px; width: 100%; }

      .sm-card { display: flex; flex-direction: column; gap: 14px; }
      .sm-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

      /* GRILLE DE SÉLECTION DES COMBATTANTS */
      .sm-roster-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px;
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
      .sm-moves-mini { font-size: 0.72rem; color: #cbd5e1; line-height: 1.3; }
      .sm-moves-mini strong { color: #ffb703; }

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

      /* ZONE DE COMBAT PIXEL-ART */
      .sm-toolbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
      .sm-keys { display: flex; flex-wrap: wrap; gap: 6px; font-size: 0.74rem; color: #cbd5e1; }
      .sm-key { padding: 3px 8px; border-radius: 7px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16); }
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

      /* CARTES HUD BAS D'ÉCRAN (STYLE SMASH BROS) */
      .sm-hud-strip {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 10px;
      }
      .sm-f-card {
        background: rgba(10, 14, 26, 0.94); border: 2px solid var(--fc, #38bdf8);
        border-radius: 12px; padding: 8px 10px; display: flex; flex-direction: column; gap: 5px;
      }
      .sm-f-card.ko { opacity: 0.4; filter: grayscale(0.9); }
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

    allEntries.forEach((e, idx) => {
      const sx = spawnXs[idx % spawnXs.length];
      roster[e.id] = {
        id: e.id, name: e.name, color: e.color, charId: e.charId, isBot: e.isBot
      };
      fightersInit[e.id] = {
        x: sx, y: 210, vx: 0, vy: 0,
        facing: sx < W / 2 ? 1 : -1,
        dmg: 0, stocks: cfgStocks, kos: 0,
        superPct: 0, shieldHp: 100, shielding: false,
        stunUntil: 0, invulnUntil: 0,
        attackFlashUntil: 0, animState: "idle",
        alive: true, ts: Date.now()
      };
    });

    const now = serverNow();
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
    const myCharDef = FIGHTERS[roster[ctx.myId]?.charId] || FIGHTERS.kilian;

    root.innerHTML = `
      <div class="sm-toolbar">
        <div class="sm-keys">
          <span class="sm-key"><strong>Q / D</strong> ou <strong>← / →</strong> Bouger</span>
          <span class="sm-key"><strong>Z / Espace / ↑</strong> Double Saut</span>
          <span class="sm-key"><strong>S / ↓</strong> Descendre</span>
          <span class="sm-key"><strong>J / Clic G</strong> Normale</span>
          <span class="sm-key"><strong>K / Clic D</strong> Spéciale</span>
          <span class="sm-key"><strong>L / E</strong> 🔥 SUPER (100%)</span>
          <span class="sm-key"><strong>Shift / B</strong> 🛡️ Shield</span>
        </div>
        <div style="display:flex;gap:8px;">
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

    // État physique local des combattants (on simule localement le sien + les bots si hôte)
    const fighters = {};
    Object.entries(roster).forEach(([pid, rInfo]) => {
      const fInit = initialState.fighters?.[pid] || { x: 320, y: 180, facing: 1, stocks: initialState.stocksInit || 3 };
      fighters[pid] = {
        id: pid,
        ...rInfo,
        def: FIGHTERS[rInfo.charId] || FIGHTERS.kilian,
        x: fInit.x, y: fInit.y, vx: 0, vy: 0,
        targetX: fInit.x, targetY: fInit.y,
        facing: fInit.facing || 1,
        dmg: fInit.dmg || 0,
        stocks: fInit.stocks ?? (initialState.stocksInit || 3),
        kos: fInit.kos || 0,
        superPct: fInit.superPct || 0,
        shieldHp: fInit.shieldHp ?? 100,
        shielding: false,
        jumpsLeft: (FIGHTERS[rInfo.charId] || FIGHTERS.kilian).maxJumps,
        onGround: false,
        dropThruUntil: 0,
        hitstunUntil: 0,
        shieldBreakUntil: 0,
        invulnUntil: 0,
        normalCdUntil: 0,
        specialCdUntil: 0,
        attackFlashUntil: 0,
        dashUntil: 0,
        slideUntil: 0,
        flashWhiteUntil: 0,
        lastHitBy: null,
        lastHitAt: 0,
        alive: fInit.alive !== false,
        animT: 0,
        aiThinkAt: 0
      };
    });

    const projectiles = [];
    const particles = [];
    const koBeams = [];
    const seenHits = new Set();
    const seenVfx = new Set();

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

    // Étoiles / nuages pour le fond animé qui bouge
    const bgStars = Array.from({ length: 42 }, () => ({
      x: Math.random() * W, y: Math.random() * 210,
      spd: 6 + Math.random() * 20, sz: Math.random() < 0.35 ? 2 : 1
    }));
    const bgClouds = Array.from({ length: 6 }, (_, i) => ({
      x: i * 120 + Math.random() * 40, y: 28 + (i % 3) * 38, w: 46 + (i % 3) * 18, spd: 8 + (i % 3) * 5
    }));

    const keys = {};
    let jumpJustPressed = false;
    let downJustPressed = false;
    let lastDownTap = 0;

    function getStagePlats(tSec) {
      return stage.plats.map((p) => {
        const ox = p.moveX ? Math.sin(tSec * (p.spd || 1) + (p.phase || 0)) * p.moveX : 0;
        return { x: p.x + ox, y: p.y, w: p.w };
      });
    }

    function spawnParticles(x, y, col, count = 12, spd = 190) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = (0.3 + Math.random() * 0.85) * spd;
        particles.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
          col, sz: Math.random() < 0.4 ? 4 : 2, life: 0.25 + Math.random() * 0.3
        });
      }
    }

    function broadcastVfx(payload) {
      const vid = `vf_${ctx.myId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      seenVfx.add(vid);
      ctx.setData(`vfx/${vid}`, { ...payload, id: vid, fromId: ctx.myId, ts: Date.now() });
    }

    function sendHit(targetId, fromId, dmg, kbX, kbY, isSuper = false, fxCol = "#ffb703") {
      const target = fighters[targetId];
      if (!target || !target.alive) return;
      const isLocalTarget = targetId === ctx.myId || (target.isBot && ctx.isHost());
      if (isLocalTarget) {
        applyIncomingHit(target, fromId, dmg, kbX, kbY, isSuper, fxCol);
      } else {
        const hid = `ht_${fromId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        seenHits.add(hid);
        ctx.setData(`hits/${hid}`, {
          id: hid, targetId, fromId,
          dmg: Math.round(dmg), kbX: Math.round(kbX), kbY: Math.round(kbY),
          isSuper, fxCol, ts: Date.now()
        });
      }
    }

    function applyIncomingHit(f, fromId, dmg, kbX, kbY, isSuper, fxCol) {
      const now = performance.now();
      if (!f.alive || now < f.invulnUntil) return;

      // Shield basique : bloque 100% des dégâts (sauf si le shield casse !)
      if (f.shielding && f.shieldHp > 0 && now > f.shieldBreakUntil) {
        f.shieldHp -= dmg * (isSuper ? 2.8 : 1.7);
        f.vx += Math.sign(kbX || 1) * 90;
        fx.shield();
        spawnParticles(f.x, f.y - 22, "#38bdf8", 8, 120);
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

      // Formule d'éjection Smash Bros : plus le % est élevé, plus tu voles !
      f.dmg = Math.min(999, f.dmg + dmg);
      f.superPct = Math.min(100, f.superPct + dmg * 0.75);
      f.lastHitBy = fromId;
      f.lastHitAt = now;

      const scale = (0.72 + Math.pow(f.dmg / 68, 1.32)) / (f.def.weight || 1);
      f.vx = kbX * scale;
      f.vy = Math.min(-110, kbY * scale);
      f.onGround = false;
      f.hitstunUntil = now + Math.min(680, 140 + dmg * 8 + f.dmg * 1.4);
      f.flashWhiteUntil = now + 140;

      fx.hit(dmg >= 14 || isSuper);
      hitstopUntil = now + (isSuper ? 85 : (dmg >= 14 ? 42 : 18));
      shakeAmt = Math.max(shakeAmt, isSuper ? 14 : (dmg >= 14 ? 7 : 3.5));
      spawnParticles(f.x, f.y - 22, fxCol || "#ffb703", isSuper ? 24 : 12, isSuper ? 280 : 180);

      // Bonus jauge SUPER pour l'attaquant si local
      const att = fighters[fromId];
      if (att && (fromId === ctx.myId || (att.isBot && ctx.isHost())) && !isSuper) {
        att.superPct = Math.min(100, att.superPct + dmg * 1.25);
      }
    }

    // --- EXÉCUTION DES ATTAQUES (NORMALE, SPÉCIALE, SUPER) ---
    function doNormalAttack(f, now) {
      if (now < f.normalCdUntil || now < f.hitstunUntil || now < f.shieldBreakUntil || f.shielding) return;
      const n = f.def.normal;
      f.normalCdUntil = now + n.cd;
      f.attackFlashUntil = now + 130;
      f.vx += f.facing * 55;
      fx.hit(false);

      const hitX = f.x + f.facing * (n.range * 0.65);
      const hitY = f.y - 22;
      spawnParticles(hitX, hitY, n.col, 5, 90);

      Object.values(fighters).forEach((t) => {
        if (t.id === f.id || !t.alive) return;
        const dx = t.x - hitX;
        const dy = (t.y - 22) - hitY;
        if (Math.abs(dx) < n.range * 0.72 && Math.abs(dy) < 34) {
          sendHit(t.id, f.id, n.dmg, f.facing * n.kb, -n.kb * 0.65, false, n.col);
        }
      });
    }

    function spawnLocalProjectile(p) {
      projectiles.push(p);
    }

    function doSpecialAttack(f, now) {
      if (now < f.specialCdUntil || now < f.hitstunUntil || now < f.shieldBreakUntil || f.shielding) return;
      const sp = f.def.special;
      f.specialCdUntil = now + sp.cd;
      f.attackFlashUntil = now + 220;
      fx.special();

      if (sp.type === "updash") {
        // Kilian : Dash Piolet diagonal vers le haut (attaque + recovery !)
        f.vx = f.facing * 320;
        f.vy = -420;
        f.dashUntil = now + 260;
        f.onGround = false;
        spawnParticles(f.x, f.y - 20, sp.col, 14, 160);
        Object.values(fighters).forEach((t) => {
          if (t.id === f.id || !t.alive) return;
          if (Math.hypot(t.x - f.x, t.y - f.y) < 62) {
            sendHit(t.id, f.id, sp.dmg, f.facing * sp.kb * 0.8, -sp.kb, false, sp.col);
          }
        });
      } else if (sp.type === "dash" || sp.type === "slide") {
        // Bolt (Starting-Block) & Gressier (Glissade Genoux Finish)
        f.vx = f.facing * (sp.type === "dash" ? 470 : 390);
        if (sp.type === "slide") f.slideUntil = now + 320;
        else f.dashUntil = now + 260;
        spawnParticles(f.x, f.y - 10, sp.col, 14, 180);
        Object.values(fighters).forEach((t) => {
          if (t.id === f.id || !t.alive) return;
          const inFront = (t.x - f.x) * f.facing >= -14 && Math.abs(t.x - f.x) < 92;
          if (inFront && Math.abs(t.y - f.y) < 42) {
            sendHit(t.id, f.id, sp.dmg, f.facing * sp.kb, -sp.kb * 0.82, false, sp.col);
          }
        });
      } else if (sp.type === "slam") {
        // Ronflex : saut + écrasement onde de choc
        f.vy = -340;
        f.vx = f.facing * 180;
        f.onGround = false;
        setTimeout(() => {
          if (!f.alive || matchEnded) return;
          f.vy = 560;
          spawnParticles(f.x, f.y, sp.col, 16, 210);
          Object.values(fighters).forEach((t) => {
            if (t.id === f.id || !t.alive) return;
            if (Math.hypot(t.x - f.x, t.y - f.y) < 88) {
              sendHit(t.id, f.id, sp.dmg, Math.sign(t.x - f.x || f.facing) * sp.kb, -sp.kb * 0.85, false, sp.col);
            }
          });
        }, 190);
      } else {
        // Projectiles (Soupe Pommeret, Boule Élek Pikachu, Lance-Flammes Dracaufeu, Ball'Ombre Mewtwo)
        const isLob = sp.type === "lob";
        const isFlame = sp.type === "flame";
        const isShadow = sp.type === "shadowball";
        const pObj = {
          ownerId: f.id,
          x: f.x + f.facing * 20,
          y: f.y - 24,
          vx: f.facing * (isLob ? 240 : (isShadow ? 260 : 350)),
          vy: isLob ? -290 : 0,
          grav: isLob ? 760 : 0,
          r: isShadow ? 13 : (isFlame ? 11 : 9),
          dmg: sp.dmg,
          kb: sp.kb,
          col: sp.col,
          life: isFlame ? 0.55 : 1.5,
          canDamage: true
        };
        spawnLocalProjectile(pObj);
        broadcastVfx({
          kind: "proj", ownerId: f.id, x: pObj.x, y: pObj.y,
          vx: pObj.vx, vy: pObj.vy, grav: pObj.grav, r: pObj.r, col: pObj.col, life: pObj.life
        });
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
            dmg: sup.dmg,
            kb: sup.kb,
            col: sup.col,
            life: 1.4,
            isSuper: true,
            canDamage: true
          });
        }
      } else if (sup.type === "blitz") {
        // Gressier : téléportation vers l'ennemi le plus proche + combo finish !
        const enemies = Object.values(fighters).filter((t) => t.id !== f.id && t.alive);
        const tgt = enemies.sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
        if (tgt) {
          f.x = tgt.x - f.facing * 24;
          f.y = tgt.y;
          f.slideUntil = now + 380;
          sendHit(tgt.id, f.id, sup.dmg, f.facing * sup.kb, -sup.kb * 0.85, true, sup.col);
        }
      } else if (sup.type === "meteor") {
        // Ronflex : bond géant + écrasement massif
        f.vy = -520;
        setTimeout(() => {
          if (!f.alive || matchEnded) return;
          f.vy = 640;
          shakeAmt = 18;
          Object.values(fighters).forEach((t) => {
            if (t.id === f.id || !t.alive) return;
            if (Math.hypot(t.x - f.x, t.y - f.y) < 190) {
              sendHit(t.id, f.id, sup.dmg, Math.sign(t.x - f.x || 1) * sup.kb, -sup.kb * 0.9, true, sup.col);
            }
          });
        }, 280);
      } else {
        // Onde de choc / Foudre / Vortex Psy / Bolt Storm
        const radius = sup.type === "boltstorm" ? 320 : (sup.type === "psynova" ? 195 : 165);
        Object.values(fighters).forEach((t) => {
          if (t.id === f.id || !t.alive) return;
          const dist = Math.hypot(t.x - f.x, t.y - f.y);
          if (dist < radius) {
            const dirX = Math.sign(t.x - f.x || f.facing);
            sendHit(t.id, f.id, sup.dmg, dirX * sup.kb, -sup.kb * 0.9, true, sup.col);
          }
        });
      }
    }

    // --- PHYSIQUE D'UN COMBATTANT (LOCAL OU BOT) ---
    function stepFighterPhysics(f, input, dt, now, plats) {
      if (!f.alive) return;
      f.animT += dt;
      f.superPct = Math.min(100, f.superPct + dt * 2.2);

      const stunned = now < f.hitstunUntil || now < f.shieldBreakUntil;

      // Shield basique
      if (input.shield && !stunned && f.onGround && f.shieldHp > 8) {
        f.shielding = true;
        f.shieldHp = Math.max(0, f.shieldHp - 26 * dt);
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
          f.dropThruUntil = now + 240;
          if (!f.onGround && f.vy < 320) f.vy = 360;
        }
        if (input.superBtn) doSuperAttack(f, now);
        else if (input.specialBtn) doSpecialAttack(f, now);
        else if (input.normalBtn) doNormalAttack(f, now);
      } else {
        f.vx *= Math.pow(f.onGround ? 0.01 : 0.45, dt);
      }

      const prevY = f.y;
      f.vy = Math.min(MAX_FALL, f.vy + GRAVITY * dt);
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.onGround = false;

      // Sol principal du terrain
      const m = stage.main;
      if (f.x > m.x - 10 && f.x < m.x + m.w + 10) {
        if (f.vy >= 0 && prevY <= m.y + 8 && f.y >= m.y) {
          f.y = m.y;
          f.vy = 0;
          f.onGround = true;
          f.jumpsLeft = f.def.maxJumps;
        }
      }

      // Plateformes flottantes (traversables par dessous ou avec Bas)
      if (!f.onGround && f.vy >= 0 && now > f.dropThruUntil) {
        for (const p of plats) {
          if (f.x > p.x - 6 && f.x < p.x + p.w + 6 && prevY <= p.y + 6 && f.y >= p.y) {
            f.y = p.y;
            f.vy = 0;
            f.onGround = true;
            f.jumpsLeft = f.def.maxJumps;
            break;
          }
        }
      }

      // Vérification sortie des limites (KO !)
      if (f.x < BLAST.left || f.x > BLAST.right || f.y > BLAST.bottom || f.y < BLAST.top) {
        f.stocks = Math.max(0, f.stocks - 1);
        fx.ko();
        shakeAmt = 18;
        const bx = Math.max(20, Math.min(W - 20, f.x));
        const by = Math.max(20, Math.min(H - 20, f.y));
        koBeams.push({ x: bx - 18, y: 0, w: 36, h: H, col: f.color, life: 0.45, maxLife: 0.45 });
        spawnParticles(bx, by, f.color, 28, 300);
        broadcastVfx({ kind: "ko", x: bx, y: by, col: f.color, victimName: f.name });

        // Crédite le KO au dernier attaquant (< 7s)
        if (f.lastHitBy && now - f.lastHitAt < 7000 && fighters[f.lastHitBy]) {
          const killer = fighters[f.lastHitBy];
          killer.kos = (killer.kos || 0) + 1;
          if (ctx.isHost()) ctx.setData(`fighters/${killer.id}/kos`, killer.kos);
        }

        if (f.stocks > 0) {
          f.x = W / 2 + (Math.random() - 0.5) * 100;
          f.y = 75;
          f.vx = 0;
          f.vy = 0;
          f.dmg = 0;
          f.shieldHp = 100;
          f.invulnUntil = now + 2200;
          f.hitstunUntil = 0;
          f.shieldBreakUntil = 0;
          f.jumpsLeft = f.def.maxJumps;
          bannerText = `💥 KO ! ${f.name.toUpperCase()} (${f.stocks} vies)`;
          bannerCol = "#ff006e";
          bannerUntil = now + 1300;
        } else {
          f.alive = false;
          bannerText = `💀 ${f.name.toUpperCase()} ÉLIMINÉ !`;
          bannerCol = "#ef4444";
          bannerUntil = now + 1500;
        }
        syncFighterNow(f);
      }
    }

    // --- IA DES BOTS (HÔTE UNIQUEMENT) ---
    function computeBotInput(bot, now) {
      const inp = { moveX: 0, jump: false, dropThru: false, shield: false, normalBtn: false, specialBtn: false, superBtn: false };
      const m = stage.main;

      // 1. Recovery prioritaire s'il est hors du terrain !
      if (bot.x < m.x + 15 || bot.x > m.x + m.w - 15 || bot.y > m.y + 12) {
        inp.moveX = bot.x < W / 2 ? 1 : -1;
        if (bot.vy > 40 && bot.jumpsLeft > 0) inp.jump = true;
        else if (bot.y > m.y + 10 && bot.def.special.type === "updash" && now > bot.specialCdUntil) inp.specialBtn = true;
        return inp;
      }

      // 2. Choisit la cible vivante la plus proche
      const targets = Object.values(fighters).filter((t) => t.id !== bot.id && t.alive);
      if (targets.length === 0) return inp;
      const tgt = targets.sort((a, b) => Math.hypot(a.x - bot.x, a.y - bot.y) - Math.hypot(b.x - bot.x, b.y - bot.y))[0];
      const dx = tgt.x - bot.x;
      const dy = tgt.y - bot.y;
      const dist = Math.hypot(dx, dy);

      if (Math.abs(dx) > 28) inp.moveX = dx > 0 ? 1 : -1;
      if (dy < -42 && bot.onGround && Math.random() < 0.08) inp.jump = true;
      if (dy > 48 && bot.onGround && bot.y < m.y - 10 && Math.random() < 0.05) inp.dropThru = true;

      // Shield occasionnel si l'ennemi attaque tout près
      if (dist < 56 && now < tgt.attackFlashUntil && bot.shieldHp > 35 && Math.random() < 0.35) {
        inp.shield = true;
        return inp;
      }

      if (bot.superPct >= 100 && dist < 210 && Math.random() < 0.08) {
        bot.facing = dx >= 0 ? 1 : -1;
        inp.superBtn = true;
      } else if (dist < 52 && Math.abs(dy) < 34) {
        bot.facing = dx >= 0 ? 1 : -1;
        if (Math.random() < 0.14) inp.normalBtn = true;
      } else if (dist > 65 && dist < 260 && Math.abs(dy) < 42 && Math.random() < 0.03) {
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
        kos: f.kos || 0,
        superPct: Math.round(f.superPct),
        shieldHp: Math.round(f.shieldHp),
        shielding: f.shielding,
        stunned: performance.now() < f.shieldBreakUntil,
        invuln: performance.now() < f.invulnUntil,
        attacking: performance.now() < f.attackFlashUntil,
        sliding: performance.now() < f.slideUntil,
        alive: f.alive,
        ts: Date.now()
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
              sortValue: Date.now()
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
                ts: Date.now()
              });
            }
          }
        }
      }
    }

    // --- SYNCHRO FIREBASE ---
    function handleStateUpdate(st) {
      if (!st) return;

      // Met à jour les combattants distants (autres joueurs humains + bots si je ne suis pas hôte)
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
          f.kos = rf.kos || 0;
          f.superPct = rf.superPct || 0;
          f.shieldHp = rf.shieldHp ?? 100;
          f.shielding = Boolean(rf.shielding);
          f.alive = rf.alive !== false;
          if (rf.attacking) f.attackFlashUntil = performance.now() + 120;
          if (rf.sliding) f.slideUntil = performance.now() + 140;
          if (rf.invuln) f.invulnUntil = performance.now() + 150;
          if (rf.stunned) f.shieldBreakUntil = performance.now() + 150;
        } else if (typeof rf.kos === "number" && rf.kos > f.kos) {
          f.kos = rf.kos;
        }
      });

      // Coups reçus via Firebase
      if (st.hits) {
        const clean = {};
        let dirty = false;
        Object.entries(st.hits).forEach(([hk, h]) => {
          if (!h) return;
          if (Date.now() - (h.ts || 0) > 4000 && ctx.isHost()) { clean[`hits/${hk}`] = null; dirty = true; return; }
          if (seenHits.has(h.id)) return;
          const target = fighters[h.targetId];
          const isMine = h.targetId === ctx.myId || (target?.isBot && ctx.isHost());
          if (isMine) {
            seenHits.add(h.id);
            applyIncomingHit(target, h.fromId, h.dmg, h.kbX, h.kbY, h.isSuper, h.fxCol);
            ctx.setData(`hits/${hk}`, null);
          }
        });
        if (dirty) ctx.updateData("", clean);
      }

      // VFX distants (projectiles, supers, KO)
      if (st.vfx) {
        Object.entries(st.vfx).forEach(([vk, v]) => {
          if (!v || seenVfx.has(v.id)) return;
          seenVfx.add(v.id);
          if (Date.now() - (v.ts || 0) > 2500) return;
          if (v.kind === "proj") {
            spawnLocalProjectile({
              ownerId: v.ownerId, x: v.x, y: v.y, vx: v.vx, vy: v.vy,
              grav: v.grav || 0, r: v.r || 9, col: v.col || "#facc15", life: v.life || 1.2, canDamage: false
            });
          } else if (v.kind === "super") {
            triggerSuperVisual(v.type, v.x, v.y, v.facing, v.col, v.title);
          } else if (v.kind === "ko") {
            fx.ko();
            shakeAmt = 14;
            koBeams.push({ x: v.x - 18, y: 0, w: 36, h: H, col: v.col, life: 0.42, maxLife: 0.42 });
            spawnParticles(v.x, v.y, v.col, 24, 260);
          }
        });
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

    // --- DESSIN DU FOND ANIMÉ + TERRAIN + PERSONNAGES ---
    function drawAnimatedBackground(tSec) {
      if (stage.id === "nore") {
        // Ciel crépuscule Montagne Noire + nuages qui bougent + Pic de Nore et son émetteur clignotant !
        const grad = g.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, "#0b1026");
        grad.addColorStop(0.55, "#1e1b4b");
        grad.addColorStop(1, "#431407");
        g.fillStyle = grad;
        g.fillRect(0, 0, W, H);

        // Étoiles qui scintillent
        bgStars.forEach((s) => {
          g.fillStyle = Math.sin(tSec * 3 + s.x) > 0 ? "#fef08a" : "#94a3b8";
          g.fillRect(Math.floor(s.x), Math.floor(s.y), s.sz, s.sz);
        });

        // Nuages pixelisés qui défilent
        g.fillStyle = "rgba(255, 183, 3, 0.16)";
        bgClouds.forEach((cl) => {
          const cx = ((cl.x + tSec * cl.spd) % (W + 120)) - 60;
          g.fillRect(Math.floor(cx), cl.y, cl.w, 10);
          g.fillRect(Math.floor(cx + 8), cl.y - 6, cl.w - 16, 6);
        });

        // Silhouettes des sommets en parallaxe
        g.fillStyle = "#171c33";
        g.beginPath();
        g.moveTo(0, H); g.lineTo(95, 195); g.lineTo(210, 260); g.lineTo(320, 155);
        g.lineTo(445, 250); g.lineTo(560, 188); g.lineTo(W, 240); g.lineTo(W, H);
        g.fill();

        // Émetteur rouge & blanc du Pic de Nore au sommet central !
        g.fillStyle = "#e2e8f0"; g.fillRect(318, 122, 4, 34);
        g.fillStyle = "#ef4444"; g.fillRect(318, 128, 4, 6); g.fillRect(318, 140, 4, 6);
        if (Math.sin(tSec * 5) > 0) {
          g.fillStyle = "#ff0044";
          g.fillRect(317, 118, 6, 4);
        }
      } else if (stage.id === "stade") {
        // Stade Olympique nocturne avec projecteurs qui balayent & foule qui saute
        const grad = g.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, "#050b1a");
        grad.addColorStop(1, "#1e293b");
        g.fillStyle = grad;
        g.fillRect(0, 0, W, H);

        // Faisceaux de projecteurs mobiles
        for (let i = 0; i < 4; i++) {
          const baseX = 70 + i * 165;
          const sway = Math.sin(tSec * 1.4 + i * 1.3) * 90;
          g.fillStyle = i % 2 === 0 ? "rgba(56, 189, 248, 0.08)" : "rgba(250, 204, 21, 0.08)";
          g.beginPath();
          g.moveTo(baseX - 10, 0); g.lineTo(baseX + 10, 0);
          g.lineTo(baseX + sway + 70, H); g.lineTo(baseX + sway - 70, H);
          g.fill();
        }

        // Tribunes pixelisées avec foule qui rebondit
        g.fillStyle = "#0f172a";
        g.fillRect(0, 225, W, 135);
        for (let x = 8; x < W; x += 12) {
          const hop = Math.sin(tSec * 8 + x) > 0.3 ? -3 : 0;
          g.fillStyle = ["#ef4444", "#38bdf8", "#facc15", "#22c55e", "#f472b6"][x % 5];
          g.fillRect(x, 238 + hop, 5, 6);
          g.fillRect(x + 4, 256 - hop, 5, 6);
        }
      } else {
        // Arène Indigo : espace galactique en défilement + nébuleuse qui pulse
        const grad = g.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, "#09051a");
        grad.addColorStop(0.5, "#1e1042");
        grad.addColorStop(1, "#081c2e");
        g.fillStyle = grad;
        g.fillRect(0, 0, W, H);

        // Nébuleuse pulsante
        const nr = 88 + Math.sin(tSec * 1.5) * 14;
        g.fillStyle = "rgba(192, 132, 252, 0.12)";
        g.beginPath(); g.arc(W / 2, 145, nr, 0, Math.PI * 2); g.fill();
        g.fillStyle = "rgba(0, 212, 255, 0.09)";
        g.beginPath(); g.arc(W / 2 + Math.cos(tSec) * 30, 145, nr * 0.65, 0, Math.PI * 2); g.fill();

        // Étoiles filantes en parallaxe
        bgStars.forEach((s) => {
          const sx = ((s.x - tSec * s.spd) % W + W) % W;
          g.fillStyle = s.sz > 1 ? "#00d4ff" : "#e2e8f0";
          g.fillRect(Math.floor(sx), Math.floor(s.y), s.sz * 2, s.sz);
        });
      }
    }

    function drawStagePlatforms(plats) {
      // Plateforme principale
      const m = stage.main;
      g.fillStyle = "#1e293b";
      g.fillRect(m.x, m.y, m.w, m.h);
      g.fillStyle = stage.id === "stade" ? "#dc2626" : (stage.id === "indigo" ? "#9333ea" : "#22c55e");
      g.fillRect(m.x, m.y, m.w, 6);
      g.fillStyle = "rgba(255,255,255,0.22)";
      g.fillRect(m.x, m.y, m.w, 2);
      // Dessous rocheux/néon
      g.fillStyle = "#0f172a";
      g.fillRect(m.x + 18, m.y + m.h, m.w - 36, 12);

      // Plateformes flottantes (2 ou 3)
      plats.forEach((p) => {
        const px = Math.round(p.x), py = Math.round(p.y);
        g.fillStyle = "#334155";
        g.fillRect(px, py, p.w, 8);
        g.fillStyle = "#00d4ff";
        g.fillRect(px, py, p.w, 3);
      });
    }

    function updateHudStrip() {
      hudStrip.innerHTML = Object.values(fighters).map((f) => {
        const pctCol = f.dmg >= 120 ? "#ef4444" : (f.dmg >= 75 ? "#f97316" : (f.dmg >= 40 ? "#facc15" : "#f8fafc"));
        const hearts = f.stocks > 0 ? "❤️".repeat(Math.min(7, f.stocks)) : "💀 KO";
        const supReady = f.superPct >= 100;
        return `
          <div class="sm-f-card ${f.alive ? "" : "ko"}" style="--fc:${f.color};">
            <div class="sm-f-top">
              <div style="display:flex;align-items:center;gap:7px;min-width:0;">
                <img src="${portraitCache[f.charId]}" style="width:30px;height:30px;image-rendering:pixelated;border-radius:6px;background:rgba(0,0,0,0.45);" />
                <div style="min-width:0;">
                  <div style="font-weight:900;font-size:0.82rem;color:${f.color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ctx.esc(f.name)}</div>
                  <div style="font-size:0.7rem;color:#94a3b8;">${f.def.name} • ${hearts}</div>
                </div>
              </div>
              <span class="sm-pct" style="color:${pctCol};">${Math.round(f.dmg)}%</span>
            </div>
            <div class="sm-super-bar">
              <div class="sm-super-fill ${supReady ? "ready" : ""}" style="width:${Math.min(100, Math.round(f.superPct))}%;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:0.68rem;font-weight:800;color:${supReady ? "#facc15" : "#94a3b8"};">
              <span>${supReady ? "🔥 SUPER PRÊT [L/E] !" : `SUPER ${Math.round(f.superPct)}%`}</span>
              <span>🛡️ ${Math.round(f.shieldHp)}%</span>
            </div>
          </div>
        `;
      }).join("");
    }

    // --- CONTRÔLES CLAVIER + SOURIS ---
    let pendingNormal = false, pendingSpecial = false, pendingSuper = false;

    const onKeyDown = (e) => {
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
      if (!keys[e.code]) {
        if (e.code === "KeyW" || e.code === "Space" || e.code === "ArrowUp") jumpJustPressed = true;
        if (e.code === "KeyS" || e.code === "ArrowDown") {
          const now = performance.now();
          if (now - lastDownTap < 260) downJustPressed = true;
          else downJustPressed = true;
          lastDownTap = now;
        }
        if (e.code === "KeyJ") pendingNormal = true;
        if (e.code === "KeyK") pendingSpecial = true;
        if (e.code === "KeyL" || e.code === "KeyE") pendingSuper = true;
      }
      keys[e.code] = true;
    };
    const onKeyUp = (e) => { keys[e.code] = false; };
    const onCanvasDown = (e) => {
      if (matchEnded) return;
      if (e.button === 0) pendingNormal = true;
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
        // 1. Mon propre combattant (zéro latence)
        const me = fighters[ctx.myId];
        if (me && me.alive && amInRoster) {
          const moveX = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
          const shield = Boolean(keys.ShiftLeft || keys.ShiftRight || keys.KeyB);
          stepFighterPhysics(me, {
            moveX, jump: jumpJustPressed, dropThru: downJustPressed,
            shield, normalBtn: pendingNormal, specialBtn: pendingSpecial, superBtn: pendingSuper
          }, dt, now, plats);
          if (now - lastNetSync >= 55) {
            lastNetSync = now;
            syncFighterNow(me);
          }
        }
        jumpJustPressed = false; downJustPressed = false;
        pendingNormal = false; pendingSpecial = false; pendingSuper = false;

        // 2. Bots IA (simulés par l'hôte)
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
                sendHit(f.id, p.ownerId, p.dmg, Math.sign(p.vx || 1) * p.kb, -p.kb * 0.72, Boolean(p.isSuper), p.col);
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

      // Particules & faisceaux KO
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        p.vy += 420 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0) particles.splice(i, 1);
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
      drawStagePlatforms(plats);

      // Faisceaux KO / Éclairs géants
      koBeams.forEach((b) => {
        g.save();
        g.globalAlpha = Math.max(0, b.life / b.maxLife) * 0.85;
        g.fillStyle = b.col;
        g.fillRect(b.x, b.y, b.w, b.h);
        g.fillStyle = "#ffffff";
        g.fillRect(b.x + b.w * 0.3, b.y, b.w * 0.4, b.h);
        g.restore();
      });

      // Combattants pixel-art
      Object.values(fighters).forEach((f) => {
        if (!f.alive) return;
        if (now < f.invulnUntil && Math.floor(now / 65) % 2 === 0) return; // clignote en invulnérable

        // Ombre au sol
        g.fillStyle = "rgba(0,0,0,0.35)";
        g.fillRect(Math.round(f.x - 14), Math.round(f.y - 3), 28, 5);

        // Aura néon quand la SUPER ATTAQUE est à 100% !
        if (f.superPct >= 100) {
          g.strokeStyle = Math.floor(now / 120) % 2 === 0 ? "#facc15" : "#ff006e";
          g.lineWidth = 2;
          g.strokeRect(Math.round(f.x - 21), Math.round(f.y - 46), 42, 46);
        }

        drawPixelFighter(g, f.def, f.x, f.y, f.facing, {
          pixelSize: 3,
          walking: f.onGround && Math.abs(f.vx) > 25,
          animT: f.animT,
          sliding: now < f.slideUntil,
          dashing: now < f.dashUntil,
          flash: now < f.flashWhiteUntil,
          attackFlash: now < f.attackFlashUntil
        });

        // Bulle Shield basique pixelisée
        if (f.shielding && f.shieldHp > 0) {
          const rad = 14 + (f.shieldHp / 100) * 16;
          g.save();
          g.fillStyle = "rgba(56, 189, 248, 0.28)";
          g.strokeStyle = f.shieldHp < 30 ? "#ef4444" : "#38bdf8";
          g.lineWidth = 3;
          g.beginPath(); g.arc(Math.round(f.x), Math.round(f.y - 22), rad, 0, Math.PI * 2); g.fill(); g.stroke();
          g.restore();
        }

        // Étoiles de Shield Break (étourdi)
        if (now < f.shieldBreakUntil) {
          for (let k = 0; k < 3; k++) {
            const ang = tSec * 7 + k * 2.1;
            g.fillStyle = "#facc15";
            g.fillRect(Math.round(f.x + Math.cos(ang) * 16 - 2), Math.round(f.y - 50 + Math.sin(ang) * 4), 4, 4);
          }
        }

        // Petit label joueur au-dessus de la tête
        g.fillStyle = f.color;
        g.font = "bold 10px monospace";
        g.textAlign = "center";
        g.fillText(f.id === ctx.myId ? `▼ ${f.name}` : f.name, Math.round(f.x), Math.round(f.y - 50));
      });

      // Projectiles pixelisés
      projectiles.forEach((p) => {
        g.fillStyle = p.col;
        g.fillRect(Math.round(p.x - p.r), Math.round(p.y - p.r), p.r * 2, p.r * 2);
        g.fillStyle = "#ffffff";
        g.fillRect(Math.round(p.x - p.r * 0.45), Math.round(p.y - p.r * 0.45), p.r * 0.9, p.r * 0.9);
      });

      // Particules d'impact
      particles.forEach((p) => {
        g.fillStyle = p.col;
        g.fillRect(Math.round(p.x), Math.round(p.y), p.sz, p.sz);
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

      // Bannière cinématique (FIGHT / KO / SUPER ATTAQUE !)
      if (now < bannerUntil && bannerText) {
        g.fillStyle = "rgba(6, 9, 20, 0.78)";
        g.fillRect(0, 42, W, 30);
        g.fillStyle = bannerCol;
        g.font = "900 16px monospace";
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
  // LOBBY : CHOIX DU COMBATTANT (TRAILEURS & POKÉMONS) + TERRAIN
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
          <strong style="color:#ff006e;font-size:1.05rem;">🥊 SMASH PIXEL 2D — TRAILEURS VS POKÉMONS</strong>
          <button type="button" id="sm-setup-fs" class="btn-ghost btn-mini">⛶ Plein écran</button>
        </div>

        <h3 style="color:#ffb703;">1. Choisis ton combattant (chacun choisit le sien en direct)</h3>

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
                  <div>👊 ${f.normal.name}</div>
                  <div>⚡ ${f.special.name}</div>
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
              <strong style="font-size:0.84rem;color:#ffb703;">🗺️ Terrain (2–3 plateformes + fond animé)</strong>
              <div class="sm-row">
                ${Object.values(STAGES).map((st) => `
                  <button type="button" class="sm-chip ${cfgStage === st.id ? "active" : ""}" data-st="${st.id}">${st.icon} ${st.name}</button>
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
